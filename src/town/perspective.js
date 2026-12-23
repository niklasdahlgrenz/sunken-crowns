// The space behind a town painting. The painter looked down at the town at an angle; this file knows where that eye
// was, so every painted spot gets a place in space: x to the right, y up, z toward the viewer.
//
// The angles fit the size people have on the flat stage (depthScaleAt in cityWalkEngine.js): somebody at the front
// is 1.6 times as large as somebody at the upper houses. One unit is one percent of the painting's width at its middle.

export const PITCH = Math.PI / 6;
export const HALF_FIELD = Math.tan(Math.PI / 12); // half the painting's height, one unit before the eye
export const ASPECT = 16 / 9;
export const EYE_HEIGHT = 52.5;
const FAR = 620; // the sky

const SIN = Math.sin(PITCH);
const COS = Math.cos(PITCH);

export const UP = [0, COS, -SIN]; // "up" on the painting

/** The direction in which the painter saw a spot (percent of the painting). Its length along the view is 1. */
function lookAt(x, y) {
  const across = (x / 50 - 1) * HALF_FIELD * ASPECT;
  const up = (1 - y / 50) * HALF_FIELD;
  return [across, up * COS - SIN, -(up * SIN + COS)];
}

const along = (direction, distance) => [
  direction[0] * distance,
  EYE_HEIGHT + direction[1] * distance,
  direction[2] * distance,
];

/** Where a painted spot lies when it is on the ground. */
export function groundPoint(x, y) {
  const direction = lookAt(x, y);
  return along(direction, -EYE_HEIGHT / direction[1]);
}

/** Where a painted spot lies on something that stands upright on the ground at `base`. */
export function uprightPoint(x, y, base) {
  const direction = lookAt(x, y);
  return along(direction, groundPoint(50, base)[2] / direction[2]);
}

export function skyPoint(x, y) {
  return along(lookAt(x, y), FAR);
}

/** The way back: the painted spot (percent) of a point in space. */
export function toPainting([x, y, z]) {
  const height = y - EYE_HEIGHT;
  const depth = -(height * SIN + z * COS);
  const up = (height * COS - z * SIN) / depth;
  return [(x / depth / (HALF_FIELD * ASPECT) + 1) * 50, (1 - up / HALF_FIELD) * 50];
}

/** The y of a line of points [x, y] from left to right, at `x`. */
export function heightAlong(line, x) {
  let k = 1;
  while (k < line.length - 1 && line[k][0] < x) k++;
  const [[x0, y0], [x1, y1]] = [line[k - 1], line[k]];
  return y0 + (y1 - y0) * Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
}
