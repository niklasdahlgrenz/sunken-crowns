import { HOURS, LIGHT_FROM, TOWN_HOURS } from '../data/townHours.js';

// Which light lies on a scene at an hour, worked out from data/townHours.js. The living towns hand these numbers to
// their shaders (daylight.js). The flat stage and the picture that covers a town while it opens have no shaders, so
// gradePicture() lays the same light on a whole painting once.

/** The light of the painted hour, where the scene says nothing: every picture as it was painted. */
const AS_PAINTED = {
  lit: [1, 1, 1], dim: [1, 1, 1], vivid: 1, pale: 0, lift: [0, 0, 0],
  skyLow: [0, 0, 0], skyMiddle: [0, 0, 0], skyHigh: [0, 0, 0], skyTop: [1, 1, 1], skyOwn: 1,
  faceLit: [1, 1, 1], faceDim: [1, 1, 1], faceVivid: 1,
  air: [1, 1, 1], rim: [0, 0, 0],
  windows: 1, lamplight: 0, daylight: 1, pane: [1, 1, 1], stars: 0, moon: 0, fireflies: 1, motes: 1, birds: 1,
  // What a town may leave out of `evening`; see lens.js.
  from: [6, -8], warm: [1.03, 1.005, 0.96], cool: [0.95, 0.965, 1.03], rich: 1, spot: 0.6, beams: null, bloom: 0.7,
  vignette: 0.3, grain: 0.5, blur: 0.7, haze: [0.98, 0.84, 0.74], mist: [[1, 0.93, 0.82], [0.93, 0.8, 0.8]],
};
const BEAMS = { color: [1, 0.9, 0.68], strength: 0.16, reach: 1.5 };
const NO_BEAMS = { ...BEAMS, strength: 0 };
const OUTDOORS = { painted: 'day', sky: [0.3, 0.6, 0.9], skyBy: [0.299, 0.587, 0.114] };

export const isIndoors = (sceneId) => sceneId.startsWith('interior_');

/** Beams and banks of mist as plain fields, so that every field of a light is a number or a list of numbers. */
function flatten({ beams, mist: [mistTop, mistBottom], ...light }) {
  const { color, strength, reach } = beams ? { ...BEAMS, ...beams } : NO_BEAMS;
  return { ...light, mistTop, mistBottom, beam: [...color, strength], reach };
}

/** What a scene says about its hours. An area may follow its town with `like`; rooms have a light of their own. */
export function getHoursOf(sceneId) {
  const own = TOWN_HOURS[sceneId] ?? {};
  const kind = isIndoors(sceneId) ? { from: 'indoors' } : {};
  return { ...OUTDOORS, ...kind, ...TOWN_HOURS[own.like], ...own };
}

/** The light of a scene at an hour. `evening` is what the scene itself says about its light, see data/townScenes.js. */
export function getLight(sceneId, evening, hour) {
  const hours = getHoursOf(sceneId);
  return flatten({ ...AS_PAINTED, ...evening, ...LIGHT_FROM[hours.from ?? hours.painted][hour], ...hours[hour] });
}

const mix = (from, to, share) =>
  (typeof from === 'number' ? from + (to - from) * share : from.map((v, i) => v + (to[i] - v) * share));

const SKY_COLORS = ['skyLow', 'skyMiddle', 'skyHigh', 'skyTop'];

/** A light between two others. */
export function blendLight(from, to, share) {
  const light = Object.fromEntries(Object.keys(to).map((key) => [key, mix(from[key], to[key], share)]));
  // The colors of the sky count as much as they cover the painted one. At the painted hour they cover nothing and are black,
  // and a mere half of each would take the town through a muddy sky.
  const [before, after] = [(1 - from.skyOwn) * (1 - share), (1 - to.skyOwn) * share];
  if (before + after > 0) for (const key of SKY_COLORS) light[key] = mix(from[key], to[key], after / (before + after));
  return light;
}

/** The hours that pass from one to another, without the first: from day to morning it gets evening and night. */
export function getHoursBetween(from, to) {
  const passed = [];
  for (let i = HOURS.indexOf(from); HOURS[i] !== to; ) {
    i = (i + 1) % HOURS.length;
    passed.push(HOURS[i]);
  }
  return passed;
}

const smooth = (low, high, value) => {
  const t = Math.min(1, Math.max(0, (value - low) / (high - low)));
  return t * t * (3 - 2 * t);
};

/** One colour (0..1) in the light of an hour: RELIGHT of layerShaders.js, for pictures without a shader. */
export function relight([r, g, b], { lit, dim, vivid, pale, lift }) {
  const light = r * 0.299 + g * 0.587 + b * 0.114;
  const bright = smooth(0.1, 0.8, light);
  const faded = pale * smooth(0.45, 0.8, light);
  return [r, g, b].map((v, i) => {
    const color = Math.max(0, light + (v - light) * vivid) * (dim[i] + (lit[i] - dim[i]) * bright);
    return color + (light * 1.03 - color) * faded + lift[i];
  });
}

const LEVELS = 32; // per colour, of the table that spares relight() for every single pixel

/** Lays the light of an hour on a whole painting. Returns a canvas of the given width; the painting stays as it is. */
export function gradePicture(picture, light, width) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round((width * picture.naturalHeight) / picture.naturalWidth);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = pixels;
  const factors = tabulate(light);
  for (let i = 0; i < data.length; i += 4) {
    const at = ((data[i] >> 3) * LEVELS * LEVELS + (data[i + 1] >> 3) * LEVELS + (data[i + 2] >> 3)) * 3;
    // A factor instead of a colour keeps the finest brush strokes between two steps of the table.
    for (let k = 0; k < 3; k++) data[i + k] = (data[i + k] + 4) * factors[at + k];
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

/** What each of 32 x 32 x 32 colours is multiplied with. */
function tabulate(light) {
  const factors = new Float32Array(LEVELS ** 3 * 3);
  const toColor = (step) => (step * 8 + 4) / 255;
  for (let i = 0; i < LEVELS ** 3; i++) {
    const color = [Math.floor(i / LEVELS ** 2), Math.floor(i / LEVELS) % LEVELS, i % LEVELS].map(toColor);
    relight(color, light).forEach((v, k) => (factors[i * 3 + k] = v / (color[k] + 4 / 255)));
  }
  return factors;
}
