// Paints over holes with patches of the same picture, so that grass goes on as grass and cloud as cloud. Too slow for
// the game: tools/paint-town-plate.mjs uses it once per town and saves the result.

import { fillHoles } from '../src/town/fill.js';

const RADIUS = 3; // patches are 7 x 7 pixels
const NEARBY = 0.35; // how much a patch from far away has to be better, in squared colour steps per pixel of distance

function shrink({ width, height, rgb, zone, hole }) {
  const [w, h] = [Math.floor(width / 2), Math.floor(height / 2)];
  const next = { width: w, height: h, rgb: new Float32Array(w * h * 3), zone: new Uint8Array(w * h), hole: new Uint8Array(w * h) };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const to = y * w + x;
      const sum = [0, 0, 0];
      for (const from of [2 * y * width + 2 * x, 2 * y * width + 2 * x + 1, (2 * y + 1) * width + 2 * x, (2 * y + 1) * width + 2 * x + 1]) {
        next.zone[to] = Math.max(next.zone[to], zone[from]);
        if (hole[from]) next.hole[to] = 1;
        for (let c = 0; c < 3; c++) sum[c] += rgb[from * 3 + c];
      }
      for (let c = 0; c < 3; c++) next.rgb[to * 3 + c] = sum[c] / 4;
    }
  }
  return next;
}

/** Pixels whose whole patch is known and lies in one zone. Zone 0 is never copied from. */
function findSources({ width, height, zone, hole }) {
  const usable = new Uint8Array(width * height);
  for (let y = RADIUS; y < height - RADIUS; y++) {
    for (let x = RADIUS; x < width - RADIUS; x++) {
      const own = zone[y * width + x];
      let isGood = own > 0;
      for (let dy = -RADIUS; isGood && dy <= RADIUS; dy++) {
        for (let dx = -RADIUS; dx <= RADIUS; dx++) {
          const i = (y + dy) * width + x + dx;
          if (hole[i] || zone[i] !== own) {
            isGood = false;
            break;
          }
        }
      }
      if (isGood) usable[y * width + x] = own;
    }
  }
  return usable;
}

function fillLevel(level, match, rounds, random, step) {
  const { width, height, rgb, zone, hole, target } = level;
  const usable = findSources(level);
  const pools = {};
  for (let i = 0; i < usable.length; i++) if (usable[i]) (pools[usable[i]] ??= []).push(i);
  const holes = [];
  for (let y = RADIUS; y < height - RADIUS; y++) {
    for (let x = RADIUS; x < width - RADIUS; x++) if (hole[y * width + x]) holes.push(y * width + x);
  }
  const wanted = (i) => target[i] || zone[i];

  const distance = (a, b, limit) => {
    const [ax, ay, bx, by] = [a % width, (a / width) | 0, b % width, (b / width) | 0];
    let sum = Math.hypot(ax - bx, ay - by) * NEARBY * 49 * step;
    for (let dy = -RADIUS; dy <= RADIUS; dy++) {
      let p = (a + dy * width - RADIUS) * 3;
      let q = (b + dy * width - RADIUS) * 3;
      for (let k = 0; k < (2 * RADIUS + 1) * 3; k++, p++, q++) {
        const d = rgb[p] - rgb[q];
        sum += d * d;
      }
      if (sum > limit) return Infinity;
    }
    return sum;
  };
  const cost = new Float64Array(width * height);
  const tryMatch = (i, candidate) => {
    if (candidate < 0 || candidate >= usable.length || usable[candidate] !== wanted(i)) return;
    const d = distance(i, candidate, cost[i]);
    if (d < cost[i]) {
      cost[i] = d;
      match[i] = candidate;
    }
  };

  for (const i of holes) {
    if (usable[match[i]] === wanted(i) && match[i] > 0) continue;
    const pool = pools[wanted(i)];
    match[i] = pool[Math.floor(random() * pool.length)];
  }
  for (let round = 0; round < rounds; round++) {
    for (const i of holes) cost[i] = distance(i, match[i], Infinity);
    for (let pass = 0; pass < 4; pass++) {
      const isForward = pass % 2 === 0;
      const back = isForward ? -1 : 1;
      for (let k = 0; k < holes.length; k++) {
        const i = holes[isForward ? k : holes.length - 1 - k];
        if (hole[i + back]) tryMatch(i, match[i + back] - back);
        if (hole[i + back * width]) tryMatch(i, match[i + back * width] - back * width);
        for (let reach = Math.max(width, height) / 2; reach >= 1; reach /= 2.4) {
          const x = (match[i] % width) + Math.round((random() * 2 - 1) * reach);
          const y = ((match[i] / width) | 0) + Math.round((random() * 2 - 1) * reach);
          if (x >= 0 && x < width && y >= 0 && y < height) tryMatch(i, y * width + x);
        }
      }
    }
    // Every pixel becomes the mean of what the patches around it propose, good matches counting most.
    const sum = new Float32Array(width * height * 3);
    const weight = new Float32Array(width * height);
    for (const i of holes) {
      const share = 1 / (1 + (cost[i] / 49 / 60) ** 2);
      for (let dy = -RADIUS; dy <= RADIUS; dy++) {
        for (let dx = -RADIUS; dx <= RADIUS; dx++) {
          const to = i + dy * width + dx;
          if (!hole[to]) continue;
          const from = match[i] + dy * width + dx;
          const w = share * Math.exp(-(dx * dx + dy * dy) / 3);
          weight[to] += w;
          for (let c = 0; c < 3; c++) sum[to * 3 + c] += rgb[from * 3 + c] * w;
        }
      }
    }
    for (const i of holes) if (weight[i] > 0) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = sum[i * 3 + c] / weight[i];
  }
}

/**
 * Fills `image` (ImageData) where `hole` is 1. `zone` tells which pixels belong together (1, 2, …; 0 is no source);
 * `target` says from which zone each hole is filled. The search starts from a smooth fill in the zone's own colours.
 */
export function patchHoles(image, hole, zone, target, random = Math.random) {
  const { width, height, data } = image;
  for (const own of new Set(target)) {
    const start = new ImageData(new Uint8ClampedArray(data), width, height);
    fillHoles(start, (i) => hole[i] === 1 || zone[i] !== own);
    for (let i = 0; i < hole.length; i++) {
      if (hole[i] && target[i] === own) for (let c = 0; c < 3; c++) data[i * 4 + c] = start.data[i * 4 + c];
    }
  }
  const rgb = new Float32Array(width * height * 3);
  for (let i = 0; i < width * height; i++) for (let c = 0; c < 3; c++) rgb[i * 3 + c] = data[i * 4 + c];
  const levels = [{ width, height, rgb, zone, hole, target }];
  while (levels.length < 4) {
    const last = levels.at(-1);
    const next = shrink(last);
    next.target = shrink({ ...last, zone: last.target }).zone;
    levels.push(next);
  }
  let match = null;
  for (let k = levels.length - 1; k >= 0; k--) {
    const level = levels[k];
    const own = new Int32Array(level.width * level.height).fill(-1);
    const above = levels[k + 1];
    for (let y = 0; match && y < level.height; y++) {
      for (let x = 0; x < level.width; x++) {
        const i = y * level.width + x;
        const from = Math.min(above.height - 1, y >> 1) * above.width + Math.min(above.width - 1, x >> 1);
        if (!level.hole[i] || match[from] < 0) continue;
        const [mx, my] = [(match[from] % above.width) * 2 + (x & 1), ((match[from] / above.width) | 0) * 2 + (y & 1)];
        own[i] = Math.min(level.height - 1, my) * level.width + Math.min(level.width - 1, mx);
        for (let c = 0; c < 3; c++) level.rgb[i * 3 + c] = above.rgb[from * 3 + c];
      }
    }
    fillLevel(level, own, [2, 3, 6, 10][k], random, 2 ** k);
    match = own;
  }
  for (let i = 0; i < width * height; i++) if (hole[i]) for (let c = 0; c < 3; c++) data[i * 4 + c] = rgb[i * 3 + c];
}
