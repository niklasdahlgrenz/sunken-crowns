// Optional tool: takes pictures of a town as it looks in the game, in an installed Chrome, Edge or Chromium.
//
//   node tools/look-at-town.mjs <city or area id> <folder> [step ...]
//
// Steps run one after the other; numbers are percent of the town's painting:
//   put,<x>,<y>      places Tala there          walk,<x>,<y>    lets her walk there
//   put,<targetId>   places her at a door, a person or a secret
//   use,<targetId>   talks, enters, reads       press,<Key>     presses a key
//   wait,<ms>        lets the town go on        shot,<name>     saves <folder>/<cityId>-<name>.jpg
//   hour,<name>      morning, day, evening or night, at once      pass,<name>  the same as the player sees it
//   wide             shows the whole town
//   bare             hides everything but the town
//   size,<w>,<h>     as the first step: another window size
//   js,<code>        runs code; `e` is the town's engine, and what the code returns is printed
//   fps              prints the time per frame
// Without steps: five pictures from different corners of the town.

import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { launchBrowser } from '../tests/browser/driver.mjs';
import { serve } from './serve.mjs';

const PREVIEWS = {
  banaue_aerie: 'world_banaue', port_solis: 'world_solis', watchtower_outpost: 'world_watchtower',
  mina_curios: 'interior_mina', observatory_quarter: 'world_observatory', mist_hollow: 'world_mist', stormwall_bastion: 'world_stormwall',
};
const ENGINE = 'window.__tactics.ui.worldUI.walkEngine';
const [cityId = 'banaue_aerie', folder = '.', ...given] = process.argv.slice(2);
const around = [[20, 88], [80, 88], [50, 74], [20, 62], [80, 62]].flatMap(([x, y], i) => [`put,${x},${y}`, 'wait,900', `shot,${i + 1}`]);
const size = given[0]?.startsWith('size,') ? given.shift().split(',').slice(1).map(Number) : [1600, 900];
const steps = given.length ? given : around;

const server = await serve(0);
const browser = await launchBrowser({ width: size[0], height: size[1] });
// Ends by itself and closes its browser; an outside `timeout` would leave the browser running. LOOK_SECONDS allows more.
setTimeout(() => {
  console.log('Gave up: this took too long.');
  process.exit(1);
}, (process.env.LOOK_SECONDS ?? 200) * 1000).unref();
try {
  const page = await browser.newPage();
  const act = (code) => page.eval(`(async () => { const e = ${ENGINE}; ${code} })()`);
  await page.goto(`${server.url}/?preview=${PREVIEWS[cityId] ?? `area&id=${cityId}`}`);
  await page.waitFor(`!!window.__tactics?.ui?.worldUI?.walkEngine?.isComplete`, { timeout: 150_000 }); // the painting that covers the arrival goes then
  await mkdir(folder, { recursive: true });
  await page.sleep(1200);
  for (const step of steps) {
    const [name, ...rest] = step.split(',');
    if (name === 'put') {
      await act(`const [x, y] = ${JSON.stringify(rest)}; const goal = y ? { x: +x, y: +y } : e.targets.find((t) => t.id === x);
        const at = { x: goal.x, y: goal.y }; Object.assign(e.player, at, { vx: 0, vy: 0 });
        e.trail = e.trail.constructor.leadingTo(e.layout, e.player, e.player.facing); e.walk = null;
        e.companions.forEach((c, i) => { e.trail.place(c, e.player, (e.companionGaps ?? [2.7, 5])[i]); c.vx = c.vy = 0; });
        Object.assign(e.stage.shot, at); e.hush(); e.banterIn = 99;`);
    } else if (name === 'walk') await act(`e.walkTo({ x: ${rest[0]}, y: ${rest[1]} });`);
    else if (name === 'use') await act(`e.interact(e.targets.find((t) => t.id === '${rest[0]}'));`);
    else if (name === 'press') await page.press(rest[0]);
    else if (name === 'wait') await page.sleep(Number(rest[0]));
    else if (name === 'shot') await page.screenshot(path.join(folder, `${cityId}-${rest[0]}.jpg`));
    else if (name === 'js') console.log(JSON.stringify(await act(rest.join(','))));
    else if (name === 'hour' || name === 'pass') {
      // An engine without an hour has only just opened its town: everybody is where they belong.
      await act(`${name === 'hour' ? 'e.hour = null; e.camera.wake();' : ''} e.game.campaign.world.hour = '${rest[0]}'; e.refresh();`);
    } else if (name === 'wide') await act('e.camera.watch(Infinity); e.camera.cut(e.camera.getWideShot()); e.hush();');
    else if (name === 'bare') await act(`const s = document.createElement('style'); s.textContent = '.city-header-overlay, .city-controls-bar { opacity: 0 }'; document.head.append(s);`);
    else if (name === 'fps') {
      console.log(await act(`let n = 0; const from = performance.now();
        await new Promise((done) => { const next = () => (performance.now() - from > 2500 ? done() : (n++, requestAnimationFrame(next))); next(); });
        return ((performance.now() - from) / n).toFixed(1) + ' ms per frame, resolution step ' + e.stage.speed.step;`));
    } else console.error(`Unknown step: ${step}`);
  }
  const problems = [...page.log.errors, ...page.log.failed];
  console.log(problems.length ? `PROBLEMS:\n${problems.join('\n').slice(0, 2500)}` : 'No errors on the page.');
} finally {
  await browser.close();
}
process.exit(); // without waiting for connections that the browser left open
