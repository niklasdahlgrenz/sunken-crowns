// Optional tool: cuts the moon of the town nights (src/town/nightSky.js) out of the painting it was painted on.
//
//   node tools/cut-moon.mjs

import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchBrowser } from '../tests/browser/driver.mjs';
import { serve } from './serve.mjs';

const PAINTING = '/assets/cg_mist_sanctum.jpg';
const MOON = { x: 409, y: 113.6, radius: 32.4 }; // on the painting, in pixels
const SIZE = 160; // of the picture; the moon is as wide as 0.8 of it
const GOAL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../assets/towns/moon.webp');

/** Runs in the page: the disc with a soft edge, as a data URL. */
async function cutDisc(url, { x, y, radius }, size) {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const reach = radius / 0.8;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, x - reach, y - reach, reach * 2, reach * 2, 0, 0, size, size);
  ctx.globalCompositeOperation = 'destination-in';
  const edge = ctx.createRadialGradient(size / 2, size / 2, size * 0.37, size / 2, size / 2, size * 0.405);
  edge.addColorStop(0, '#fff');
  edge.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, size, size);
  return canvas.toDataURL('image/webp', 0.92);
}

setTimeout(() => process.exit(1), 60_000).unref();
const server = await serve(0);
const browser = await launchBrowser();
try {
  const page = await browser.newPage();
  await page.goto(server.url);
  const picture = await page.eval(cutDisc, server.url + PAINTING, MOON, SIZE);
  await writeFile(GOAL, Buffer.from(picture.split(',')[1], 'base64'));
  console.log(`Wrote ${GOAL}`);
} finally {
  await browser.close();
}
process.exit();
