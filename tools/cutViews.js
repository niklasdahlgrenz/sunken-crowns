import { CITY_LAYOUTS } from '../src/data/cityLayouts.js';
import { loadTownScene } from '../src/data/townScenes.js';
import { createCanvas } from '../src/town/fill.js';
import { asList, layOut, toPercent } from '../src/town/sheet.js';
import { stampOf } from './stamp.js';
import { cutTown } from './cutter.js';

// The part of tools/cut-town.mjs that runs in the browser: cuts, encodes, and draws pictures for checking.

const BACKDROP = '#ff00c8'; // no painting uses this colour, so every leftover shows
const LINES = ['#ff2a2a', '#1560ff', '#00a843', '#c300ff', '#ff8a00', '#00a5b8'];

async function load(cityId) {
  const painting = new Image();
  painting.src = CITY_LAYOUTS[cityId].image;
  await painting.decode();
  return painting;
}

const encode = (canvas, type, quality) => canvas.toDataURL(type, quality);

function onBackdrop(picture) {
  const canvas = createCanvas(picture.width, picture.height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = BACKDROP;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(picture, 0, 0);
  return canvas;
}

function trace(ctx, shape, place) {
  ctx.beginPath();
  for (const point of shape) ctx.lineTo(...place(point));
  ctx.closePath();
  ctx.stroke();
}

/** Part of the painting, enlarged, with a grid in percent, the walkable ground (dashed) and all outlines. */
export async function viewCrop(cityId, [x0, y0, x1, y1]) {
  const painting = await load(cityId);
  const { width, height } = layOut(painting).canvas;
  const px = (x) => ((x + 8) / 116) * width;
  const py = (y) => ((y + 8) / 116) * height;
  const zoom = Math.min(1600 / (px(x1) - px(x0)), 1100 / (py(y1) - py(y0)));
  const place = ([x, y]) => [(px(x) - px(x0)) * zoom, (py(y) - py(y0)) * zoom];
  const canvas = createCanvas(...place([x1, y1]));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(layOut(painting).canvas, -px(x0) * zoom, -py(y0) * zoom, width * zoom, height * zoom);
  const wide = x1 - x0;
  const step = wide > 60 ? 10 : wide > 30 ? 5 : wide > 12 ? 2 : 1;
  ctx.font = 'bold 15px sans-serif';
  ctx.lineWidth = 1;
  const write = (text, x, y) => {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = '#000';
    ctx.fillText(text, x, y);
    ctx.lineWidth = 1;
  };
  for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.moveTo(place([x, y0])[0], 0);
    ctx.lineTo(place([x, y0])[0], canvas.height);
    ctx.stroke();
    write(x, place([x, 0])[0] + 2, 14);
  }
  for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) {
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, place([0, y])[1]);
    ctx.lineTo(canvas.width, place([0, y])[1]);
    ctx.stroke();
    write(y, 2, place([0, y])[1] - 3);
  }
  ctx.setLineDash([7, 6]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  for (const shape of CITY_LAYOUTS[cityId].ground) trace(ctx, shape, place);
  ctx.setLineDash([]);
  const plan = await loadTownScene(cityId);
  if (!plan) return encode(canvas, 'image/jpeg', 0.9);
  plan.things.forEach(({ name, base, shape, holes }, i) => {
    ctx.strokeStyle = LINES[i % LINES.length];
    for (const line of asList(shape)) trace(ctx, line, place);
    if (holes) for (const line of asList(holes)) trace(ctx, line, place);
    const [x, y] = place(asList(shape)[0][0]);
    write(`${name ?? i} (${base})`, Math.min(canvas.width - 90, Math.max(2, x)), Math.min(canvas.height - 6, Math.max(28, y)));
  });
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffe600';
  trace(ctx, plan.ground, place);
  return encode(canvas, 'image/jpeg', 0.9);
}

export async function cutAndView(cityId, { look, only }) {
  const painting = await load(cityId);
  const plan = await loadTownScene(cityId);
  const { pieces, land, sky, map } = cutTown(painting, plan, { only });
  const files = only ? {} : {
    [`${cityId}_pieces.webp`]: encode(pieces, 'image/webp', 0.94),
    [`${cityId}_land.webp`]: encode(land, 'image/webp', 0.94),
    [`${cityId}_sky.webp`]: encode(sky, 'image/webp', 0.93),
    [`${cityId}.json`]: `${JSON.stringify({ stamp: stampOf(plan), ...map })}\n`,
  };
  const views = {};
  if (look && !only) {
    views[`${cityId}-pieces.jpg`] = encode(onBackdrop(pieces), 'image/jpeg', 0.9);
    views[`${cityId}-land.jpg`] = encode(onBackdrop(land), 'image/jpeg', 0.9);
    views[`${cityId}-sky.jpg`] = encode(sky, 'image/jpeg', 0.9);
  }
  for (const wish of only ?? []) {
    const i = plan.things.findIndex(({ name }, k) => name === wish || String(k) === wish);
    if (i < 0) throw new Error(`${cityId} has no thing called ${wish}`);
    const [ax, ay, w, h, sx, sy] = map.pieces[i];
    const zoom = Math.min(4, 760 / w, 900 / h);
    const canvas = createCanvas(w * zoom * 2 + 20, h * zoom);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = BACKDROP;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(pieces, ax, ay, w, h, 0, 0, w * zoom, h * zoom);
    ctx.drawImage(layOut(painting).canvas, sx, sy, w, h, w * zoom + 20, 0, w * zoom, h * zoom);
    ctx.strokeStyle = '#ff2a2a';
    const [width, height] = map.sheet;
    const place = ([x, y]) => [
      w * zoom + 20 + ((x - toPercent(sx, width)) / 116) * width * zoom, ((y - toPercent(sy, height)) / 116) * height * zoom,
    ];
    for (const line of asList(plan.things[i].shape)) trace(ctx, line, place);
    if (plan.things[i].holes) for (const line of asList(plan.things[i].holes)) trace(ctx, line, place);
    views[`${cityId}-only-${wish}.jpg`] = encode(canvas, 'image/jpeg', 0.9);
  }
  const empty = map.pieces.flatMap(([, , w, h], i) => (Math.min(w, h) < 3 ? [plan.things[i].name ?? i] : []));
  return { files, views, empty, seconds: Math.round(performance.now() / 1000) };
}
