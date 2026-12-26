import { createCanvas, fillHoles, rasterize } from './fill.js';
import { enlargeFigure } from './figurePaint.js';

// Cuts the picture of a figure into legs, body, a free arm and whatever the other hand holds, and lays them out on one sheet.
// Nothing but pixels here, so that figureCutWorker.js can do it beside the game; figureModel.js moves the parts.

export const BODY = 0;
export const FAR_LEG = 1;
export const ARM = 3;
export const HELD = 4;
export const LOAD = 5;
export const COLUMNS = 3; // of the sheet, one cell per part
export const ROWS = 2;
const SPECK = 90; // pixels; smaller loose bits are left-overs of a cut

/** The box around everything a mask covers, a little wider: { left, top, width, height }. */
function getBounds(mask, size) {
  let [left, top, right, bottom] = [size, size, 0, 0];
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] < 0.02) continue;
    const x = i % size;
    const y = (i - x) / size;
    [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
  }
  const margin = Math.round(size * 0.04);
  [left, top] = [Math.max(0, left - margin), Math.max(0, top - margin)];
  return { left, top, width: Math.min(size, right + margin) - left, height: Math.min(size, bottom + margin) - top };
}

/**
 * Paints the masked part of a picture over with what surrounds it. `isSolid`: it stays opaque, and only paint counts
 * as surroundings; otherwise the air beside a figure grows into the gap as well. `shade` darkens the new paint.
 */
function paintOver(image, mask, { isSolid = false, shade = 1 } = {}) {
  const size = image.width;
  const { left, top, width, height } = getBounds(mask, size);
  if (width <= 0 || height <= 0) return;
  const crop = new ImageData(width, height);
  for (let y = 0; y < height; y++) {
    const from = ((top + y) * size + left) * 4;
    crop.data.set(image.data.subarray(from, from + width * 4), y * width * 4);
  }
  const maskAt = (i) => mask[(top + Math.floor(i / width)) * size + left + (i % width)];
  const known = isSolid ? Uint8Array.from({ length: width * height }, (_, i) => (crop.data[i * 4 + 3] > 200 ? 1 : 0)) : null;
  fillHoles(crop, (i) => maskAt(i) > 0.02 || known?.[i] === 0);
  for (let i = 0; i < width * height; i++) {
    const share = maskAt(i);
    if (share < 0.02) continue;
    const to = ((top + Math.floor(i / width)) * size + left + (i % width)) * 4;
    for (let c = 0; c < 3; c++) image.data[to + c] = crop.data[i * 4 + c] * shade;
    image.data[to + 3] = isSolid ? 255 : crop.data[i * 4 + 3];
  }
}

/** Moves the pixels under `mask` to a new picture. The rest keeps only what the part did not cover. */
function takePart(image, mask) {
  const part = new ImageData(new Uint8ClampedArray(image.data), image.width, image.height);
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] < 0.02) part.data[i * 4 + 3] = 0;
    image.data[i * 4 + 3] *= 1 - mask[i];
  }
  return part;
}

/** Removes the loose bits that a cut left behind. */
function dropSpecks({ data, width, height }) {
  const isOpen = new Uint8Array(width * height);
  for (let i = 0; i < isOpen.length; i++) isOpen[i] = data[i * 4 + 3] > 24 ? 1 : 0;
  const queue = new Int32Array(isOpen.length);
  for (let i = 0; i < isOpen.length; i++) {
    if (!isOpen[i]) continue;
    isOpen[i] = 0;
    queue[0] = i;
    let count = 1;
    for (let k = 0; k < count; k++) {
      const cur = queue[k];
      const cx = cur % width;
      if (cx > 0 && isOpen[cur - 1]) { isOpen[cur - 1] = 0; queue[count++] = cur - 1; }
      if (cx + 1 < width && isOpen[cur + 1]) { isOpen[cur + 1] = 0; queue[count++] = cur + 1; }
      if (cur >= width && isOpen[cur - width]) { isOpen[cur - width] = 0; queue[count++] = cur - width; }
      if (cur + width < isOpen.length && isOpen[cur + width]) { isOpen[cur + width] = 0; queue[count++] = cur + width; }
    }
    if (count < SPECK) for (let k = 0; k < count; k++) data[queue[k] * 4 + 3] = 0;
  }
}

/** Lets a leg go on, darker, under the clothes, so that a step never opens a gap at the hem. */
function extendUnderClothes(leg, body) {
  const { width, height, data } = leg;
  const reach = Math.round(height * 0.13);
  const tops = new Int32Array(width).fill(-1);
  for (let x = 0; x < width; x++) {
    let top = 0;
    while (top < height && data[(top * width + x) * 4 + 3] < 200) top++;
    const above = (top - 4) * width + x;
    // Free air above, such as over a toe, means that there is nothing to go on under.
    if (top >= 5 && top < height - 8 && body.data[above * 4 + 3] >= 120) tops[x] = top;
  }
  const edge = Int32Array.from(tops, (top, x) => ((top + 5) * width + x) * 4);
  const source = data.slice();
  for (let x = 0; x < width; x++) {
    if (tops[x] < 0) continue;
    // The mean of the neighbouring columns: single ones would draw stripes.
    const mean = [0, 0, 0];
    let count = 0;
    for (let k = Math.max(0, x - 9); k <= Math.min(width - 1, x + 9); k++) {
      if (tops[k] < 0) continue;
      count += 1;
      for (let c = 0; c < 3; c++) mean[c] += source[edge[k] + c];
    }
    for (let y = Math.max(0, tops[x] - reach); y < tops[x]; y++) {
      const to = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) data[to + c] = (mean[c] / count) * 0.66;
      data[to + 3] = 255;
    }
  }
}

function drawHammer(ctx, [x, y], size) {
  const unit = size / 100;
  ctx.save();
  ctx.translate(x * unit, y * unit);
  ctx.rotate(-0.5);
  ctx.lineWidth = 1.2 * unit;
  ctx.strokeStyle = '#23160e';
  ctx.fillStyle = '#7d5230';
  ctx.beginPath();
  ctx.rect(-15 * unit, -1.3 * unit, 17 * unit, 2.8 * unit);
  ctx.fill();
  ctx.stroke();
  const steel = ctx.createLinearGradient(0, -6 * unit, 0, 6 * unit);
  steel.addColorStop(0, '#d8dde2');
  steel.addColorStop(0.5, '#8a939d');
  steel.addColorStop(1, '#4a525c');
  ctx.fillStyle = steel;
  ctx.beginPath();
  ctx.roundRect(-20 * unit, -6 * unit, 7 * unit, 12 * unit, 1.4 * unit);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Lays the parts of a figure out on one sheet: { canvas, rows }. Without arm, tool and load one row is enough, and half the memory. */
export function cutFigure(source, rig, load) {
  const rows = rig?.arm || rig?.held || load ? ROWS : 1;
  const body = enlargeFigure(source, rig?.isPixelArt);
  const size = body.width;
  const maskOf = (polygons) => rasterize(polygons, size, size);
  if (rig?.erase) {
    const mask = maskOf(rig.erase);
    for (let i = 0; i < mask.length; i++) body.data[i * 4 + 3] *= 1 - mask[i];
  }
  if (rig?.mend) paintOver(body, maskOf(rig.mend), { isSolid: true });
  const parts = [body];
  for (const [id, piece] of [[HELD, rig?.held], [ARM, rig?.arm]]) {
    if (!piece) continue;
    const mask = maskOf([piece.cut]);
    parts[id] = takePart(body, mask);
    paintOver(body, mask);
  }
  rig?.legs.forEach(({ cut }, i) => {
    const mask = maskOf([cut]);
    const leg = takePart(body, mask);
    extendUnderClothes(leg, body);
    if (rig.cape) paintOver(body, mask, { shade: rig.cape });
    parts[FAR_LEG + i] = leg;
  });

  const sheet = createCanvas(size * COLUMNS, size * rows);
  const ctx = sheet.getContext('2d');
  const corner = (id) => [(id % COLUMNS) * size, Math.floor(id / COLUMNS) * size];
  parts.forEach((part, id) => {
    dropSpecks(part);
    ctx.putImageData(part, ...corner(id));
  });
  if (rig?.arm?.holds) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over'; // the hand closes over the handle
    ctx.translate(...corner(ARM));
    drawHammer(ctx, rig.arm.holds.at, size);
    ctx.restore();
  }
  if (load) {
    const [x, y] = corner(LOAD);
    const share = Math.min(size / load.width, size / load.height);
    const [w, h] = [load.width * share, load.height * share];
    ctx.drawImage(load, x + (size - w) / 2, y + size - h, w, h);
  }
  return { canvas: sheet, rows };
}
