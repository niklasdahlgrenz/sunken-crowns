// Zero-dependency Chrome DevTools Protocol driver for the optional browser checks.
// Needs Node 22+ (global WebSocket) and an installed Chrome, Edge or Chromium. Set BROWSER_BIN to use another binary.
// It always starts a separate headless browser with a throwaway profile, so it never touches your own browser.

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir, totalmem } from 'node:os';
import path from 'node:path';

const CANDIDATES = [
  process.env.BROWSER_BIN,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/opt/google/chrome/chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/usr/bin/microsoft-edge',
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function findBrowser() {
  return CANDIDATES.find((bin) => bin && existsSync(bin)) || null;
}

const PROFILE = 'sunken-crowns-'; // the folders in which browsers keep their things while a test runs
const OLD = 2 * 60 * 60 * 1000; // milliseconds after which nobody can still be using one

// Every browser takes about a gigabyte. Runs that start at the same time, in this folder or in another copy of the project, wait
// for each other, so that the computer never has to page: a slot is a folder that only one of them can make.
const SLOTS = Math.max(1, Math.min(4, Math.floor(totalmem() / (7 * 2 ** 30))));

const isRunning = (pid) => {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
};

/** Waits for a free slot and returns the function that gives it back. */
async function takeSlot() {
  for (;;) {
    for (let i = 0; i < SLOTS; i++) {
      const slot = path.join(tmpdir(), `${PROFILE}slot-${i}-${process.pid}`);
      const others = (await readdir(tmpdir())).filter((name) => name.startsWith(`${PROFILE}slot-${i}-`));
      const taken = others.filter((name) => isRunning(Number(name.split('-').at(-1))));
      if (taken.length > 0) continue;
      await mkdir(slot, { recursive: true });
      await sleep(60); // somebody else may have had the same idea: the lower number stays
      const rivals = (await readdir(tmpdir())).filter((name) => name.startsWith(`${PROFILE}slot-${i}-`)).map((name) => Number(name.split('-').at(-1)));
      const free = () => rmSync(slot, { recursive: true, force: true });
      if (rivals.filter(isRunning).every((pid) => pid >= process.pid)) return free;
      free();
    }
    await sleep(700 + Math.random() * 600);
  }
}

/** Removes a few of the profiles that earlier runs had to leave behind. Nobody waits for it. */
async function sweepProfiles() {
  try {
    const names = (await readdir(tmpdir())).filter((name) => name.startsWith(PROFILE));
    let left = 4;
    for (const name of names) {
      const folder = path.join(tmpdir(), name);
      if (Date.now() - (await stat(folder)).mtimeMs < OLD) continue;
      await rm(folder, { recursive: true, force: true });
      if (--left === 0) return;
    }
  } catch {
    // somebody else was quicker
  }
}

export async function launchBrowser({ width = 1366, height = 820, args = [] } = {}) {
  const bin = findBrowser();
  if (!bin) throw new Error('No Chrome, Edge or Chromium found. Set BROWSER_BIN to its path.');
  const freeSlot = await takeSlot();
  process.once('exit', freeSlot);
  sweepProfiles();
  const profile = await mkdtemp(path.join(tmpdir(), PROFILE));
  const extraEnvArgs = process.env.BROWSER_ARGS ? process.env.BROWSER_ARGS.split(/\s+/).filter(Boolean) : [];
  const linuxGlArgs =
    process.platform === 'linux' && !args.some((a) => a.startsWith('--use-gl')) && !extraEnvArgs.some((a) => a.startsWith('--use-gl'))
      ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
      : [];
  const child = spawn(
    bin,
    [
      '--headless=new',
      '--remote-debugging-port=0',
      '--remote-debugging-pipe', // not used, but the browser quits when it breaks: none is left behind if this process dies
      `--user-data-dir=${profile}`,
      `--window-size=${width},${height}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-sync',
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--mute-audio',
      '--autoplay-policy=no-user-gesture-required',
      '--enable-precise-memory-info',
      '--js-flags=--expose-gc',
      ...linuxGlArgs,
      ...extraEnvArgs,
      ...args,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe', 'pipe', 'pipe'] }
  );
  // On Windows the helpers of a browser outlive it, and keep its memory, unless they are ended with it.
  const killChild = () => {
    if (process.platform !== 'win32' || child.exitCode !== null) child.kill();
    else spawnSync('taskkill', ['/PID', child.pid, '/T', '/F'], { stdio: 'ignore', windowsHide: true });
  };
  process.once('exit', killChild);

  const endpoint = await new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => reject(new Error(`Browser did not start: ${output.slice(-400)}`)), 30000);
    child.stderr.on('data', (chunk) => {
      output += chunk;
      const match = output.match(/DevTools listening on (ws:\/\/\S+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    });
    child.once('exit', (code) => reject(new Error(`Browser exited early (${code}): ${output.slice(-400)}`)));
  });

  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error('Could not connect to the browser'));
  });
  let nextId = 0;
  const pending = new Map();
  const listeners = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    const waiter = pending.get(message.id);
    if (waiter) {
      pending.delete(message.id);
      if (message.error) waiter.reject(new Error(message.error.message));
      else waiter.resolve(message.result);
    } else {
      listeners.forEach((fn) => fn(message));
    }
  };
  const send = (method, params = {}, sessionId = undefined) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });

  return {
    bin,
    newPage: () => openPage({ send, listeners, width, height }),
    async close() {
      const exited = new Promise((resolve) => child.once('exit', resolve));
      send('Browser.close').catch(() => {}); // it may be gone before it answers
      await Promise.race([exited, sleep(1200).then(killChild)]);
      freeSlot();
      process.removeListener('exit', killChild);
      // On a busy computer Windows may go on listing a browser that has ended, and never says so. Without this the script would
      // wait for that forever.
      socket.close();
      child.unref();
      for (const pipe of child.stdio) pipe?.destroy();
      // Windows holds on to a few files for a while after the browser is gone. Nobody should wait for that: what is left
      // over goes when another browser starts.
      await Promise.race([rm(profile, { recursive: true, force: true }).catch(() => {}), sleep(1500)]);
    },
  };
}

async function openPage({ send, listeners, width, height }) {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const call = (method, params) => send(method, params, sessionId);

  /** Everything that went wrong on the page: `errors` (console.error, exceptions) and `failed` (HTTP 4xx/5xx, network). */
  const log = { console: [], errors: [], failed: [], requests: 0 };
  listeners.push(({ sessionId: from, method, params }) => {
    if (from !== sessionId) return;
    if (method === 'Runtime.consoleAPICalled') {
      const text = params.args.map((a) => a.value ?? a.description ?? a.type).join(' ');
      log.console.push({ type: params.type, text });
      if (params.type === 'error' || params.type === 'assert') log.errors.push(`console.${params.type}: ${text}`);
    } else if (method === 'Runtime.exceptionThrown') {
      const details = params.exceptionDetails;
      log.errors.push(`exception: ${details.exception?.description || details.text}`);
    } else if (method === 'Network.responseReceived') {
      log.requests += 1;
      if (params.response.status >= 400) log.failed.push(`${params.response.status} ${params.response.url}`);
    } else if (method === 'Network.loadingFailed' && !params.canceled) {
      log.failed.push(`network: ${params.errorText}`);
    } else if (method === 'Page.javascriptDialogOpening') {
      call('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
    }
  });
  await Promise.all([call('Page.enable'), call('Runtime.enable'), call('Network.enable')]);
  await call('Emulation.setFocusEmulationEnabled', { enabled: true });
  await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });

  const page = {
    log,
    call,
    sleep,
    async goto(url) {
      await call('Page.navigate', { url });
    },
    /** Runs a function (with JSON-serialisable arguments) or an expression in the page and returns its value. */
    async eval(fnOrExpression, ...args) {
      const expression =
        typeof fnOrExpression === 'function'
          ? `(${fnOrExpression})(...${JSON.stringify(args)})`
          : fnOrExpression;
      const { result, exceptionDetails } = await call('Runtime.evaluate', {
        expression,
        awaitPromise: true,
        returnByValue: true,
        userGesture: true,
      });
      if (exceptionDetails) {
        throw new Error(`In page: ${exceptionDetails.exception?.description || exceptionDetails.text}`);
      }
      return result.value;
    },
    /** Polls an expression until it is truthy. */
    async waitFor(expression, { timeout = 35000, every = 50 } = {}) {
      const started = Date.now();
      while (Date.now() - started < timeout) {
        const value = await page.eval(expression).catch(() => null);
        if (value) return value;
        await sleep(every);
      }
      throw new Error(`Timed out waiting for: ${expression}`);
    },
    /** Another window: `touch` makes it a phone or a tablet that is used with fingers. */
    async resize({ width, height, touch = false }) {
      await call('Emulation.setTouchEmulationEnabled', { enabled: touch, maxTouchPoints: touch ? 5 : 1 });
      await call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: touch });
      await sleep(200);
    },
    async screenshot(file) {
      const png = file.endsWith('.png');
      const { data } = await call('Page.captureScreenshot', png ? { format: 'png' } : { format: 'jpeg', quality: 86 });
      await writeFile(file, Buffer.from(data, 'base64'));
      return file;
    },
    async moveMouse(x, y) {
      await call('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    },
    async clickAt(x, y, { button = 'left' } = {}) {
      await page.moveMouse(x, y);
      await call('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button, clickCount: 1 });
      await call('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button, clickCount: 1 });
    },
    /** Clicks the centre of the first element matching a selector, as a real mouse click. */
    async click(selector) {
      const point = await page.eval((sel) => {
        const el = document.querySelector(sel);
        if (!el) return null;
        el.scrollIntoView({ block: 'center', inline: 'center' });
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }, selector);
      if (!point) throw new Error(`Nothing to click for selector: ${selector}`);
      await page.clickAt(point.x, point.y);
    },
    /** Fingers that go down at the first of their points, along the others, and up again: [[{ x, y }, …], …]. */
    async slideFingers(...ways) {
      const at = (i) => ways.map((way) => way[i]);
      await call('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
      for (let i = 1; i < ways[0].length; i++) {
        await call('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i) });
        await sleep(16);
      }
      await call('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    },
    tap: (x, y) => page.slideFingers([{ x, y }]),
    async keyDown(key) {
      await call('Input.dispatchKeyEvent', { type: 'keyDown', key, code: keyCode(key) });
    },
    /** A key held down for a while on the focused element. Unlike `press` it also does what the browser does with the key. */
    async hold(key, repeats) {
      const held = { key, code: keyCode(key), windowsVirtualKeyCode: 13, text: '\r' };
      for (let i = 0; i <= repeats; i++) {
        await call('Input.dispatchKeyEvent', { type: 'keyDown', ...held, autoRepeat: i > 0 });
        await sleep(30);
      }
      await call('Input.dispatchKeyEvent', { type: 'keyUp', ...held });
    },
    async keyUp(key) {
      await call('Input.dispatchKeyEvent', { type: 'keyUp', key, code: keyCode(key) });
    },
    async press(key) {
      await page.keyDown(key);
      await page.keyUp(key);
    },
    close: () => send('Target.closeTarget', { targetId }),
  };
  return page;
}

function keyCode(key) {
  if (key === ' ') return 'Space';
  if (/^[a-z]$/i.test(key)) return `Key${key.toUpperCase()}`;
  if (/^\d$/.test(key)) return `Digit${key}`;
  return key;
}
