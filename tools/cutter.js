import { createCanvas, fillHoles, rasterize } from '../src/town/fill.js';
import { heightAlong } from '../src/town/perspective.js';
import { SPAN, asList, continued, layOut, toPercent, toSheet } from '../src/town/sheet.js';
import { uncovers } from './stamp.js';
import { distanceTo, findEdge, findFine } from './matte.js';
import { patchHoles } from './patchwork.js';

// Takes a town painting apart, once and for all: everything that stands upright becomes a piece of its own with an
// exact edge; what was hidden behind it is painted in with patches of the same painting. tools/cut-town.mjs saves the
// result in assets/towns. The painting itself is only read.

const EDGE = 9; // pixels on both sides of a drawn outline in which the true edge is searched
const SEEN = 44; // pixels behind an edge that the moving camera can uncover at most
const GAP = 3; // pixels around a thing that are not trusted, because its colour has run into them
const SKY_SEEN = 100; // the same for the sky, which is much farther behind the edge of the land
const PAD = 10; // free pixels around each piece in the picture that holds them all

let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const toWhole = (shapes, { width, height }) => rasterize(continued(shapes).map((shape) => shape.map(toSheet)), width, height);

/** Whole pixels around some outlines: { x, y, w, h }. */
function boxAround(shapes, { width, height }, margin) {
  const points = shapes.flat().map(toSheet);
  const xs = points.map((p) => (p[0] / 100) * width);
  const ys = points.map((p) => (p[1] / 100) * height);
  const x = Math.max(0, Math.floor(Math.min(...xs) - margin));
  const y = Math.max(0, Math.floor(Math.min(...ys) - margin));
  return {
    x, y,
    w: Math.min(width, Math.ceil(Math.max(...xs) + margin)) - x,
    h: Math.min(height, Math.ceil(Math.max(...ys) + margin)) - y,
  };
}

function cropMask(mask, width, { x, y, w, h }) {
  const part = new mask.constructor(w * h);
  for (let row = 0; row < h; row++) part.set(mask.subarray((y + row) * width + x, (y + row) * width + x + w), row * w);
  return part;
}

/** Gives edge pixels the thing's own colour: what they show is half background. Ink and `sure` cover keep theirs. */
function cleanEdge(image, alpha, isInk, sure = 0.96) {
  const { width, height, data } = image;
  const solid = new ImageData(new Uint8ClampedArray(data), width, height);
  const isMixed = (i) => alpha[i] < sure && !isInk?.[i];
  fillHoles(solid, isMixed);
  for (let i = 0; i < alpha.length; i++) {
    if (isMixed(i)) for (let c = 0; c < 3; c++) data[i * 4 + c] = solid.data[i * 4 + c];
    data[i * 4 + 3] = Math.round(alpha[i] * 255);
  }
}

/** Paints `hole` pixels of `image` with patches from where `zone` is 1; smoothly where there are no patches to copy. */
function complete(image, hole, zone) {
  if (!hole.includes(1)) return;
  const target = hole.map((is) => (is ? 1 : 0));
  patchHoles(image, hole, zone, target, random);
}

/**
 * Joins painted-in holes to the painting around them. Beside a thing, where nothing covers it, the painting itself comes
 * back; what was painted in takes on its tone, less and less towards the middle. `near` is the distance to the thing.
 */
function blendIn(image, original, hole, near) {
  const { width, height, data } = image;
  const tone = new ImageData(width, height); // the painting minus what was painted in, halved, around 128
  const isRim = (i) => hole[i] !== 0 && near[i] > 1.8;
  for (let i = 0; i < hole.length; i++) {
    for (let c = 0; c < 3; c++) tone.data[i * 4 + c] = 128 + (original[i * 4 + c] - data[i * 4 + c]) / 2;
    tone.data[i * 4 + 3] = 255;
  }
  if (!hole.some((_, i) => isRim(i))) return;
  fillHoles(tone, (i) => !isRim(i));
  const depth = distanceTo(hole, width, height, true);
  for (let i = 0; i < hole.length; i++) {
    if (!hole[i]) continue;
    const share = 2 * Math.exp(-depth[i] / 14);
    const back = Math.min(1, Math.max(0, (near[i] - 1) / 1.4));
    for (let c = 0; c < 3; c++) {
      const k = i * 4 + c;
      const toned = data[k] + (tone.data[k] - 128) * share;
      data[k] = toned + (original[k] - toned) * back;
    }
  }
}

/** Deep inside a hole a smooth fill will do (2). `isBare` marks what a moving thing uncovers all the same. */
function leaveUnseen(hole, width, height, isBare = () => false) {
  const depth = distanceTo(hole, width, height, true);
  for (let i = 0; i < hole.length; i++) if (depth[i] > SEEN && !isBare(i)) hole[i] = 2;
}

/**
 * A handrail that leaves the painting goes on beyond the edge `limit`, where its mirror image would turn back: there the
 * piece shows itself once more, enlarged by `scale`, with its spot `from` moved to the spot `to` on the edge. `slant`:
 * how much it comes down on its way outward.
 */
function goOn({ box, image: { data } }, limit, { from, to, scale, slant = 0 }, { width, height }) {
  const { w, h } = box;
  const size = [width, height];
  const toBox = (spot) => toSheet(spot).map((v, k) => (v / 100) * size[k] - [box.x, box.y][k]);
  const [start, source] = [toBox(to), toBox(from)];
  const way = limit === 0 ? -1 : 1;
  // Outward from the edge, so that whatever has gone on already can go on again.
  for (let x = Math.round(start[0]); x >= 0 && x < w; x += way) {
    const fromX = source[0] + (x - start[0]) / scale[0];
    const [x0, fx] = [Math.floor(fromX), fromX - Math.floor(fromX)];
    const down = ((slant * (x - start[0])) / width) * height;
    for (let y = 0; y < h; y++) {
      const fromY = source[1] + (y - start[1] - down) / scale[1];
      const [y0, fy] = [Math.floor(fromY), fromY - Math.floor(fromY)];
      const color = [0, 0, 0];
      let cover = 0;
      for (const [dx, dy, share] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
        const [px, py] = [x0 + dx, y0 + dy];
        if (px < 0 || px >= w || py < 0 || py >= h) continue;
        const i = py * w + px;
        const part = data[i * 4 + 3] * share;
        cover += part;
        for (let c = 0; c < 3; c++) color[c] += data[i * 4 + c] * part;
      }
      const i = y * w + x;
      for (let c = 0; c < 3; c++) if (cover > 0) data[i * 4 + c] = color[c] / cover;
      data[i * 4 + 3] = cover;
    }
  }
}

function cutThing(whole, sheet, thing, taken) {
  const { width } = sheet;
  const shapes = continued(asList(thing.shape));
  const box = boxAround(shapes, sheet, 22);
  const { w, h } = box;
  const image = sheet.ctx.getImageData(box.x, box.y, w, h);
  const local = (list) => {
    const inBox = list.map((shape) => shape.map(toSheet).map(([px, py]) => [
      (((px / 100) * sheet.width - box.x) / w) * 100, (((py / 100) * sheet.height - box.y) / h) * 100,
    ]));
    return rasterize(inBox, w, h);
  };
  const rough = local(shapes);
  if (thing.holes) local(continued(asList(thing.holes))).forEach((cover, i) => (rough[i] *= 1 - cover));
  const hidden = cropMask(taken, width, box);
  const drawn = rough.map((cover) => (cover >= 0.5 ? 1 : 0));
  const edge = thing.edge ?? EDGE; // 0: exactly as drawn, for ropes and rails too thin to have an inside
  const search = () => (edge > 0 ? findEdge(image, drawn, hidden, edge) : { alpha: Float32Array.from(rough) });
  const { alpha, isInk } = thing.fine ? { alpha: findFine(image, drawn, hidden) } : search();

  // Behind nearer things the drawn outline counts, and the picture has to be made up.
  const nearHidden = distanceTo(hidden, w, h);
  const hole = new Uint8Array(w * h);
  const zone = new Uint8Array(w * h);
  for (let i = 0; i < alpha.length; i++) {
    if (nearHidden[i] <= GAP) {
      if (nearHidden[i] === 0) alpha[i] = rough[i];
      else if (!thing.fine) alpha[i] = Math.max(alpha[i], rough[i]);
      if (alpha[i] > 0) hole[i] = 1;
    } else if (alpha[i] > 0.96) zone[i] = 1;
  }
  leaveUnseen(hole, w, h);
  const original = image.data.slice();
  const open = hole.slice();
  for (const { at, from } of thing.patches ?? []) {
    const [right, down] = [Math.round((from[0] / SPAN) * width), Math.round((from[1] / SPAN) * sheet.height)];
    const { data } = sheet.ctx.getImageData(box.x + right, box.y + down, w, h);
    local([at]).forEach((cover, i) => {
      if (cover <= 0.5 || !hole[i]) return;
      for (let c = 0; c < 3; c++) image.data[i * 4 + c] = data[i * 4 + c];
      open[i] = 0;
    });
  }
  complete(image, open, zone);
  blendIn(image, original, hole, nearHidden);
  cleanEdge(image, alpha, isInk, thing.fine ? 0.8 : undefined);
  for (let row = 0; row < h; row++) {
    for (let x = 0; x < w; x++) if (alpha[row * w + x] > 0.4) taken[(box.y + row) * width + box.x + x] = 1;
  }
  const { left, right } = thing.beyond ?? {};
  if (left) goOn({ box, image }, 0, left, sheet);
  if (right) goOn({ box, image }, 100, right, sheet);
  return { box, image, alpha };
}

/** Lays a whole piece of the painted sky over clouds that were made up, with soft edges, so that no patch shows. */
function layClouds(image, painted, { at, from, soft = 2.5 }, sheet) {
  const { width, height } = sheet;
  const cover = rasterize([at.map(toSheet)], width, height, (soft / SPAN) * width);
  const [right, down] = [Math.round((from[0] / SPAN) * width), Math.round((from[1] / SPAN) * height)];
  for (let i = 0; i < cover.length; i++) {
    if (cover[i] === 0) continue;
    const [x, y] = [(i % width) + right, Math.floor(i / width) + down];
    if (x < 0 || x >= width || y < 0 || y >= height) continue;
    const source = (y * width + x) * 4;
    for (let c = 0; c < 3; c++) image.data[i * 4 + c] += (painted[source + c] - image.data[i * 4 + c]) * cover[i];
  }
}

/** The part of a piece that shows anything. */
function trim({ box, image }) {
  let [left, top, right, bottom] = [box.w, box.h, 0, 0];
  for (let y = 0; y < box.h; y++) {
    for (let x = 0; x < box.w; x++) {
      if (image.data[(y * box.w + x) * 4 + 3] < 3) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
    }
  }
  const canvas = createCanvas(Math.max(1, right - left), Math.max(1, bottom - top));
  canvas.getContext('2d').putImageData(image, -left, -top);
  return { x: box.x + left, y: box.y + top, w: canvas.width, h: canvas.height, canvas };
}

/** Lays all pieces out on one picture, tall ones first, in rows. */
function pack(pieces) {
  const area = pieces.reduce((sum, { w, h }) => sum + (w + PAD) * (h + PAD), 0);
  const width = Math.max(Math.ceil(Math.sqrt(area * 1.15)), ...pieces.map(({ w }) => w + 2 * PAD));
  let [x, y, row] = [PAD, PAD, 0];
  for (const piece of [...pieces].sort((a, b) => b.h - a.h)) {
    if (x + piece.w + PAD > width) [x, y, row] = [PAD, y + row + PAD, 0];
    piece.at = [x, y];
    x += piece.w + PAD;
    row = Math.max(row, piece.h);
  }
  const canvas = createCanvas(width, y + row + PAD);
  const ctx = canvas.getContext('2d');
  for (const { at, canvas: own } of pieces) ctx.drawImage(own, ...at);
  return canvas;
}

/**
 * Cuts a town: { pieces: canvas, land: canvas, sky: canvas, map }. `map.pieces[i]` tells for `plan.things[i]` where it
 * lies on the picture of all pieces and where it belongs on the sheet: [x, y, w, h, sheetX, sheetY]. With `only` the
 * empty stage is left out, which is quicker.
 */
export function cutTown(painting, plan, { only, log = () => {} } = {}) {
  seed = 7;
  const ctx = layOut(painting);
  const { width, height } = ctx.canvas;
  const sheet = { width, height, ctx };
  const count = width * height;
  const taken = new Uint8Array(count);

  // Front to back: whatever is nearer hides what is behind it.
  const order = plan.things.map((_, i) => i).sort((a, b) => plan.things[b].base - plan.things[a].base);
  const pieces = [];
  for (const i of order) {
    pieces[i] = trim(cutThing(ctx, sheet, plan.things[i], taken));
    log(`${plan.things[i].name ?? i}`);
  }
  const mapOf = (canvas) => ({
    sheet: [width, height], size: [canvas.width, canvas.height], pieces: pieces.map(({ at, w, h, x, y }) => [...at, w, h, x, y]),
  });
  if (only) {
    const canvas = pack(pieces);
    return { pieces: canvas, map: mapOf(canvas) };
  }
  if (plan.erase) toWhole(plan.erase, sheet).forEach((cover, i) => cover > 0.5 && (taken[i] = 1));

  // The empty stage.
  const image = ctx.getImageData(0, 0, width, height);
  const drawnLand = toWhole([plan.ground], sheet).map((cover) => (cover > 0.5 ? 1 : 0));
  const near = distanceTo(taken, width, height);
  const { alpha: land, isInk } = findEdge(image, drawnLand, taken, plan.groundEdge ?? EDGE);
  const water = toWhole((plan.waters ?? []).map(({ shape }) => shape), sheet);
  const [SKY, FLOOR, CLIFF, OWN] = [1, 2, 3, 4];
  const hole = new Uint8Array(count);
  const zone = new Uint8Array(count);
  const target = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const [x, y] = [toPercent(i % width, width), toPercent(Math.floor(i / width), height)];
    hole[i] = near[i] <= GAP ? 1 : 0;
    target[i] = land[i] < 0.5 ? SKY : y > heightAlong(plan.rim, x) ? CLIFF : FLOOR;
    const isMirrored = x < 0 || x > 100 || y < 0 || y > 100;
    const isMixed = land[i] > 0.02 && land[i] < 0.98;
    zone[i] = isMirrored || isMixed || (water[i] > 0.02 && target[i] !== SKY) ? 0 : target[i];
  }
  (plan.patches ?? []).forEach(({ at, from }, k) => {
    toWhole([from], sheet).forEach((cover, i) => cover > 0.5 && !hole[i] && (zone[i] = OWN + k));
    toWhole([at], sheet).forEach((cover, i) => cover > 0.5 && hole[i] && (target[i] = OWN + k));
  });
  const movers = plan.things.filter((thing) => uncovers(thing) || thing.beyond);
  const bare = toWhole(movers.flatMap(({ shape }) => asList(shape)).concat(plan.erase ?? []), sheet);
  leaveUnseen(hole, width, height, (i) => bare[i] > 0);
  log('the empty stage');
  const original = image.data.slice();
  patchHoles(image, hole, zone, target, random);
  // What was erased leaves nothing of itself beside it either.
  const erased = distanceTo(toWhole(plan.erase ?? [], sheet).map((cover) => (cover > 0.5 ? 1 : 0)), width, height);
  blendIn(image, original, hole, near.map((d, i) => (erased[i] <= GAP ? 0 : d)));

  // Land and sky part, and the sky goes on behind the edge of the land.
  const landImage = new ImageData(new Uint8ClampedArray(image.data), width, height);
  cleanEdge(landImage, land, isInk);
  log('the sky');
  const isLand = land.map((cover) => (cover > 0.02 ? 1 : 0));
  const fromSky = distanceTo(isLand, width, height, true);
  const behind = new Uint8Array(count);
  const skyZone = new Uint8Array(count);
  const smooth = new ImageData(new Uint8ClampedArray(image.data), width, height);
  const untrusted = distanceTo(isLand, width, height);
  fillHoles(smooth, (i) => untrusted[i] <= GAP);
  for (let i = 0; i < count; i++) {
    if (untrusted[i] > GAP) skyZone[i] = 1;
    else if (fromSky[i] < SKY_SEEN) behind[i] = 1;
    else for (let c = 0; c < 3; c++) image.data[i * 4 + c] = smooth.data[i * 4 + c];
  }
  const before = image.data.slice();
  complete(image, behind, skyZone);
  blendIn(image, before, behind, untrusted);
  for (const clouds of plan.clouds ?? []) layClouds(image, original, clouds, sheet);

  const toCanvas = (data) => {
    const canvas = createCanvas(width, height);
    canvas.getContext('2d').putImageData(data, 0, 0);
    return canvas;
  };
  const together = pack(pieces);
  return { pieces: together, land: toCanvas(landImage), sky: toCanvas(image), map: mapOf(together) };
}
