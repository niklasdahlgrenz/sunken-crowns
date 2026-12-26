// Optional walkthrough in a real browser: npm run test:browser
// Opens every screen, presses the real buttons, plays every battle, and fails on any console error or failed request.
//
// Usage: node tests/browser/smoke.mjs [scenario ...] [--shots=<folder>] [--list]
// Needs Node 22+ and an installed Chrome, Edge or Chromium (or BROWSER_BIN=<path to one>).

import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { serve } from '../../tools/serve.mjs';
import { launchBrowser } from './driver.mjs';
import battle from './scenarios/battle.mjs';
import openWorld from './scenarios/openWorld.mjs';
import playtestLab from './scenarios/playtestLab.mjs';
import smallWindows from './scenarios/smallWindows.mjs';
import stories from './scenarios/stories.mjs';
import triad from './scenarios/triad.mjs';
import voyage from './scenarios/voyage.mjs';

const PARALLEL = Number(process.env.SMOKE_PARALLEL) || 2;
const SCENARIOS = { ...openWorld, ...stories, ...triad, ...battle, ...voyage, ...smallWindows, ...playtestLab };

async function run(browser, name, shotsDir) {
  const server = await serve(0); // its own port, so its own origin and its own save slots
  const page = await browser.newPage();
  const shot = (label) => shotsDir && page.screenshot(path.join(shotsDir, `${label}.jpg`));
  const started = Date.now();
  let failure = null;
  try {
    await SCENARIOS[name]({ page, url: server.url, shot });
    assert.deepEqual(page.log.errors, [], 'no console errors');
    assert.deepEqual(page.log.failed, [], 'no failed requests');
  } catch (error) {
    failure = [error.message, ...page.log.errors, ...page.log.failed].join('\n    ');
    await Promise.resolve(shot(`failed-${name}`)).catch(() => {});
  }
  await page.close();
  await server.close();
  console.log(`${failure ? 'FAIL' : ' ok '} ${name} (${((Date.now() - started) / 1000).toFixed(1)} s)`);
  if (failure) console.log(`    ${failure}`);
  return !failure;
}

const args = process.argv.slice(2);
const names = args.filter((arg) => !arg.startsWith('--'));
const shotsDir = args.find((arg) => arg.startsWith('--shots='))?.slice('--shots='.length);
const unknown = names.filter((name) => !Object.hasOwn(SCENARIOS, name));

if (args.includes('--list') || unknown.length > 0) {
  if (unknown.length > 0) console.error(`Unknown scenario: ${unknown.join(', ')}`);
  console.log(`Scenarios: ${Object.keys(SCENARIOS).join(', ')}`);
  process.exit(unknown.length > 0 ? 1 : 0);
}

if (shotsDir) await mkdir(shotsDir, { recursive: true });
const browser = await launchBrowser();
const queue = names.length > 0 ? names : Object.keys(SCENARIOS);
let passed = true;
try {
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      while (queue.length > 0) passed = (await run(browser, queue.shift(), shotsDir)) && passed;
    })
  );
} finally {
  await browser.close();
}
process.exitCode = passed ? 0 : 1;
