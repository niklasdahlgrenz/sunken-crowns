// Optional tool, only for whoever adds a town: paints the empty stage behind a town's houses, trees and people.
//
//   node tools/paint-town-plate.mjs banaue_aerie
//
// Reads the town's painting and its outlines in src/data/townScenes.js, and writes assets/towns/<cityId>_plate.jpg.
// The painting itself is never changed. Needs an installed Chrome, Edge or Chromium, like the browser checks.

import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../tests/browser/driver.mjs';
import { serve } from './serve.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cityId = process.argv[2] || 'banaue_aerie';
const server = await serve(0);
const browser = await launchBrowser({ width: 900, height: 600 });
try {
  const page = await browser.newPage();
  await page.goto(`${server.url}/index.html`);
  const data = await page.eval(async (id) => {
    const { paintPlate } = await import('/src/town/layers.js');
    const { TOWN_SCENES } = await import('/src/data/townScenes.js');
    const { CITY_LAYOUTS } = await import('/src/data/cityLayouts.js');
    const { patchHoles } = await import('/tools/patchwork.js');
    const painting = new Image();
    painting.src = CITY_LAYOUTS[id].image;
    await painting.decode();
    const canvas = paintPlate(painting, TOWN_SCENES[id], patchHoles);
    return canvas.toDataURL('image/jpeg', 0.9).split(',')[1];
  }, cityId);
  const file = path.join(root, 'assets', 'towns', `${cityId}_plate.jpg`);
  await writeFile(file, Buffer.from(data, 'base64'));
  console.log(`Painted ${path.relative(root, file)}`);
} finally {
  await browser.close();
  await server.close();
}
