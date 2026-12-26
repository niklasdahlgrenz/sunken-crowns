import { createCanvas } from './fill.js';
import { ASPECT } from './perspective.js';

// Which part of a painted window is glass? The data of a room only knows a box around each window. In it the glass is what
// shines brightest between the bars, but plaster can be brighter still. What tells them apart is that every pane ends at
// its frame, while a wall goes on beyond whatever part of it is looked at.

const WIDTH = 1024; // pixels of the painting while it is searched
const MARGIN = 1.6; // how much larger than a window's box the part is that is searched
const SLACK = 1.15; // how much larger than its box a window may really be
const CLEAR = 20; // steps of brightness that a pane may be darker than most glass of its window
const EDGE = 60; // and its outermost pixels, which already mix with the frame

const smooth = (value) => {
  const share = Math.min(1, Math.max(0, value));
  return share * share * (3 - 2 * share);
};

/**
 * How much of each pixel (0..1) of a picture is glass. `lights` is its brightness, 0..255, row by row; `box` is the
 * window's [left, top, right, bottom] in it, in pixels.
 */
export function pickGlass(lights, width, height, [left, top, right, bottom]) {
  const inBox = lights.filter((_, i) => {
    const [x, y] = [i % width, Math.floor(i / width)];
    return x >= left && x < right && y >= top && y < bottom;
  });
  const glass = [...inBox].sort((a, b) => a - b)[Math.floor(inBox.length * 0.75)];
  const [middleX, middleY] = [(left + right) / 2, (top + bottom) / 2];
  const result = new Float32Array(lights.length);
  const isSeen = new Uint8Array(lights.length);
  const neighbors = (i) => {
    const x = i % width;
    return [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width];
  };
  for (let start = 0; start < lights.length; start++) {
    if (isSeen[start] || lights[start] < glass - CLEAR) continue;
    // Everything bright that hangs together: a pane, a piece of wall, a lamp.
    const patch = [start];
    isSeen[start] = 1;
    let [sumX, sumY, isWall] = [0, 0, false];
    for (const i of patch) { // grows while it is walked through
      sumX += i % width;
      sumY += Math.floor(i / width);
      for (const next of neighbors(i)) {
        if (next < 0 || next >= lights.length) isWall = true;
        else if (!isSeen[next] && lights[next] >= glass - CLEAR) {
          isSeen[next] = 1;
          patch.push(next);
        }
      }
    }
    const isInside = Math.abs(sumX / patch.length - middleX) < ((right - left) / 2) * SLACK
      && Math.abs(sumY / patch.length - middleY) < ((bottom - top) / 2) * SLACK;
    if (isWall || !isInside) continue;
    for (const i of patch) {
      result[i] = 1;
      for (const next of neighbors(i)) result[next] = Math.max(result[next], smooth((lights[next] - glass + EDGE) / (EDGE - CLEAR)));
    }
  }
  return result;
}

/** A picture whose alpha is the glass of the given windows of a room's painting. */
export function findGlass(painting, windows) {
  const canvas = createCanvas(WIDTH, WIDTH / ASPECT);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const [unitX, unitY] = [canvas.width / 100, canvas.height / 100];
  ctx.drawImage(painting, 0, 0, canvas.width, canvas.height);
  const pictures = windows.map(({ x, y, w, h }) => {
    const [wide, high] = [Math.round(w * MARGIN * unitX), Math.round(h * MARGIN * unitY)];
    const [left, top] = [Math.round(x * unitX - wide / 2), Math.round(y * unitY - high / 2)];
    const picture = ctx.getImageData(left, top, wide, high);
    const { data } = picture;
    const lights = Array.from({ length: wide * high }, (_, i) => data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11);
    const [insetX, insetY] = [(wide * (1 - 1 / MARGIN)) / 2, (high * (1 - 1 / MARGIN)) / 2];
    pickGlass(lights, wide, high, [insetX, insetY, wide - insetX, high - insetY]).forEach((share, i) => (data[i * 4 + 3] = share * 255));
    return { picture, left, top };
  });
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const { picture, left, top } of pictures) {
    const canvasOfOne = createCanvas(picture.width, picture.height);
    canvasOfOne.getContext('2d').putImageData(picture, 0, 0);
    ctx.drawImage(canvasOfOne, left, top); // windows side by side may overlap here
  }
  return canvas;
}

export { MARGIN as GLASS_MARGIN };
