// The hour of the campaign on the sky map. Its pictures are painted by day, and here the same brush strokes get the light
// of another hour: the sky and the sea of clouds one light, the islands another, and their windows give the paint its
// color back (the numbers are in data/mapHours.js, the idea is that of town/hourLight.js).
//
// Every picture is lit once, on a canvas that lies over it. After that an hour costs nothing: the browser only blends
// finished pictures, also while the light changes. The painting is done in short turns between two frames, and the next
// hour is painted ahead, because the next journey will need it. `[data-lit]` marks the pictures: "sky", "airship" or the id of a town.

import { LAMP_COLOR, MAP_HOURS, MAP_LAMPS, MAP_SKY } from '../data/mapHours.js';
import { relight } from '../town/hourLight.js';
import { createRng } from './paint.js';

const MOON = './assets/towns/moon.webp';
const MOON_MARGIN = 1.25; // its picture is that much wider than the moon
const SKY_WIDTH = 1344; // pixels, as painted
const THING_WIDTH = 288; // enough for a screen with small pixels; the paintings are 512 wide
const HORIZON = 0.59; // how far down the picture the sea of clouds meets the sky
const HOURS_KEPT = 2; // the one that is shown and the one before or after it
const TURN = 7; // milliseconds of painting before the browser may draw a frame

const clamp = (value) => Math.min(1, Math.max(0, value));
const smooth = (low, high, value) => {
  const t = clamp((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};
const mix = (from, to, share) => from + (to - from) * share;
const rgba = ([r, g, b], alpha) => `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${alpha.toFixed(3)})`;

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: Math.round(width), height: Math.round(height) });
  return canvas;
}

/** A color of `sky` in data/mapHours.js at a height of the picture, 0 is its top. */
export function skyColorAt([top, horizon, bottom], height) {
  const down = height < HORIZON ? smooth(0, HORIZON, height) : 1 - smooth(HORIZON, 1, height);
  const far = height < HORIZON ? top : bottom;
  return far.map((v, i) => mix(v, horizon[i], down));
}

/**
 * The color of a spot of the painted sky (its red, green and blue, 0..1) at a height of the picture. The red tells clouds
 * from the blue air; how bright a cloud is painted tells its lit side from its shaded one.
 */
export function lightSky([red, green, blue], height, { sky, own }) {
  const [air, shaded, lit] = sky.map((color) => skyColorAt(color, height));
  const light = brightness(red, green, blue);
  const cloud = isCloud(red);
  const bright = isLit(light);
  const brush = strokeOf(light);
  return [red, green, blue].map((v, i) => mix(mix(mix(air[i], shaded[i], cloud), lit[i], bright * cloud) * brush, v, own));
}

const brightness = (red, green, blue) => red * 0.2 + green * 0.45 + blue * 0.35;
const isCloud = (red) => smooth(...MAP_SKY.air, red);
const isLit = (light) => smooth(...MAP_SKY.lit, light);
const strokeOf = (light) => 0.8 + 0.28 * light; // what the brush left between the steps

/** 0..1, how much of a spot of the sky (in percent) belongs to one of these painted islands. */
function islandAt(x, y, islands) {
  let most = 0;
  for (const [cx, cy, rx, ry] of islands) {
    if (Math.abs(x - cx) < rx) most = Math.max(most, 1 - smooth(0.7, 1, Math.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)));
  }
  return most;
}

let turnEnds = 0; // when the browser has to come to its turn; all painting shares it

/** Awaited between two strokes: lets the browser draw a frame whenever the painting has taken long enough. */
async function rest() {
  if (performance.now() < turnEnds) return;
  await new Promise((done) => setTimeout(done));
  turnEnds = performance.now() + TURN;
}

/** `read(step)` for all 256 levels of a color. */
const tabulate = (read) => Float32Array.from({ length: 256 }, (_, level) => read(level / 255));

// ==========================================
// THE SKY
// ==========================================

/** Lays the light of an hour on the painted sky and its sea of clouds: lightSky() for a million spots. */
async function paintSky(picture, hour) {
  const light = MAP_HOURS[hour];
  const width = Math.min(SKY_WIDTH, picture.naturalWidth);
  const canvas = createCanvas(width, (width * picture.naturalHeight) / picture.naturalWidth);
  const { height } = canvas;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(picture, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height);
  const { data } = pixels;
  const isClear = readClearAir(data, width, height);
  const [clouds, lits, strokes] = [isCloud, isLit, strokeOf].map(tabulate);
  const { at, reach, air: glowAir, cloud: glowCloud } = light.glow;
  const { own } = light;
  const share = (1 - own) * 255;
  for (let y = 0; y < height; y++) {
    if (y % 8 === 0) await rest();
    const down = (y / height) * 100;
    const [air, shaded, lit] = light.sky.map((color) => skyColorAt(color, y / height));
    const islands = MAP_SKY.islands.filter(([, cy, , ry]) => Math.abs(down - cy) < ry);
    const below = (((down - at[1]) * height) / width) ** 2;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const [red, green, blue] = [data[i], data[i + 1], data[i + 2]];
      const across = (x / width) * 100;
      const level = Math.round(brightness(red, green, blue));
      const cloud = clouds[red];
      const bright = lits[level] * cloud;
      const away = Math.sqrt((across - at[0]) ** 2 + below) / reach;
      const glow = away < 1 ? (1 - away) ** 2 * 255 : 0;
      const land = islands.length > 0 && red < 205 && blue < red + 12 ? islandAt(across, down, islands) * (1 - cloud * 0.6) : 0;
      const soil = land && relight([red / 255, green / 255, blue / 255], light.land);
      for (let k = 0; k < 3; k++) {
        const paint = air[k] + (shaded[k] - air[k]) * cloud;
        const color = (paint + (lit[k] - paint) * bright) * strokes[level] * share + data[i + k] * own;
        const shine = glow * (glowAir[k] + (glowCloud[k] - glowAir[k]) * cloud);
        data[i + k] = land ? mix(color + shine, soil[k] * 255, land) : color + shine;
      }
    }
  }
  ctx.putImageData(pixels, 0, 0);
  if (light.lamps) lightLamps(ctx, MAP_SKY.lamps, light.lamps);
  return { canvas, isClear };
}

/** Tells where the painted air is so clear that a star can be seen in it. */
function readClearAir(data, width, height) {
  const reds = new Uint8Array(width * height);
  for (let i = 0; i < reds.length; i++) reds[i] = data[i * 4];
  const limit = MAP_SKY.air[1] * 255 * 0.72;
  return (x, y) => reds[Math.round(y) * width + Math.round(x)] < limit;
}

/** Points of light, half of them on the painting and half on a canvas of their own, which CSS lets twinkle. */
function scatterStars({ canvas, isClear }, amount) {
  const { width, height } = canvas;
  const twinkling = createCanvas(width, height);
  const layers = [canvas.getContext('2d'), twinkling.getContext('2d')];
  const random = createRng(41);
  for (let i = 0; i < MAP_SKY.stars; i++) {
    const [x, y, size, layer] = [random() * (width - 1), random() ** 1.3 * height * 0.42, random() ** 3, i % 2];
    if (!isClear(x, y)) continue;
    const ctx = layers[layer];
    const radius = 0.55 + 0.75 * size;
    const shine = amount * (0.45 + 0.55 * size) * (1 - smooth(0.2, 0.42, y / height) * 0.8);
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.6);
    light.addColorStop(0, rgba([1, 0.98, 0.92], shine));
    light.addColorStop(0.3, rgba([0.86, 0.91, 1], shine * 0.7));
    light.addColorStop(1, rgba([0.7, 0.8, 1], 0));
    ctx.fillStyle = light;
    ctx.fillRect(x - 5, y - 5, 10, 10);
  }
  return twinkling;
}

async function hangMoon({ canvas }) {
  const [x, y, size] = MAP_SKY.moon;
  const moon = await loadPicture(MOON);
  if (!moon) return;
  const width = (size / 100) * canvas.width * MOON_MARGIN;
  canvas.getContext('2d').drawImage(moon, (x / 100) * canvas.width - width / 2, (y / 100) * canvas.height - width / 2, width, width);
}

// ==========================================
// THE ISLANDS AND THE AIRSHIP
// ==========================================

const COLOR_STEPS = 32;

/** What each of 32 x 32 x 32 colors is multiplied with at an hour, so that relight() need not run for every pixel. */
async function readFactors(hour) {
  const factors = new Float32Array(COLOR_STEPS ** 3 * 3);
  const toColor = (step) => (step * 8 + 4) / 255;
  for (let i = 0; i < COLOR_STEPS ** 3; i++) {
    if (i % 512 === 0) await rest();
    const color = [Math.floor(i / COLOR_STEPS ** 2), Math.floor(i / COLOR_STEPS) % COLOR_STEPS, i % COLOR_STEPS].map(toColor);
    relight(color, MAP_HOURS[hour].land).forEach((v, k) => (factors[i * 3 + k] = v / color[k]));
  }
  return factors;
}

const factorsOf = new Map(); // hour -> promise of readFactors()

/** Lays the light of an hour on a picture that stands in front of the sky. */
async function paintThing(picture, hour) {
  if (!factorsOf.has(hour)) factorsOf.set(hour, readFactors(hour));
  const factors = await factorsOf.get(hour);
  await rest();
  const width = Math.min(THING_WIDTH, picture.naturalWidth);
  const canvas = createCanvas(width, (width * picture.naturalHeight) / picture.naturalWidth);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const { data } = pixels;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;
    const at = ((data[i] >> 3) * COLOR_STEPS ** 2 + (data[i + 1] >> 3) * COLOR_STEPS + (data[i + 2] >> 3)) * 3;
    for (let k = 0; k < 3; k++) data[i + k] *= factors[at + k];
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

/** Around a lamp the paint gets its color back, as far as the light falls, and a little of the color of the lamp. */
function lightWalls(canvas, picture, lamps, strength) {
  const pools = createCanvas(canvas.width, canvas.height);
  const ctx = pools.getContext('2d');
  const fill = (share) => {
    for (const [x, y, reach, color = LAMP_COLOR] of lamps) drawGlow(ctx, x, y, reach * 1.5, color, strength * share);
  };
  fill(0.9);
  ctx.globalCompositeOperation = 'source-in';
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'source-atop';
  fill(0.3);
  const target = canvas.getContext('2d');
  target.globalCompositeOperation = 'lighter';
  target.drawImage(pools, 0, 0);
  target.globalCompositeOperation = 'source-over';
}

function drawGlow(ctx, x, y, reach, color, strength) {
  const { width, height } = ctx.canvas;
  const [cx, cy, radius] = [(x / 100) * width, (y / 100) * height, (reach / 100) * width];
  const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  light.addColorStop(0, rgba(color, strength));
  light.addColorStop(0.35, rgba(color, strength * 0.42));
  light.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = light;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

/** The lamps themselves: a bright point and a little haze around it. */
function lightLamps(ctx, lamps, strength) {
  for (const [x, y, reach, color = LAMP_COLOR] of lamps) {
    drawGlow(ctx, x, y, reach * 0.9, color, strength * 0.42);
    drawGlow(ctx, x, y, Math.max(0.35, reach * 0.24), color.map((v) => mix(v, 1, 0.4)), strength);
  }
}

// ==========================================
// ONE HOUR OF ONE PICTURE
// ==========================================

function loadPicture(src) {
  const picture = new Image();
  picture.src = src;
  return picture.decode().then(() => picture, () => null);
}

/** Paints what lies over a picture at an hour: the picture in its light and, if there is any, what twinkles in front of it. */
async function paintLayer(img, name, hour, isLit) {
  const picture = await loadPicture(img.src);
  if (!picture) return null;
  const light = MAP_HOURS[hour];
  const layer = document.createElement('span');
  layer.className = 'map-hour-layer';
  let shining = null;
  if (name === 'sky') {
    const sky = await paintSky(picture, hour);
    if (light.stars) shining = scatterStars(sky, light.stars);
    if (light.moon) await hangMoon(sky);
    layer.append(sky.canvas);
  } else {
    const canvas = await paintThing(picture, hour);
    const lamps = MAP_LAMPS[name];
    if (light.lamps && lamps && isLit) {
      lightWalls(canvas, picture, lamps, light.lamps);
      shining = createCanvas(canvas.width, canvas.height);
      lightLamps(shining.getContext('2d'), lamps, light.lamps);
    }
    layer.append(canvas);
  }
  for (const canvas of layer.children) canvas.className = img.className;
  if (shining) {
    shining.className = `${img.className} map-shining`;
    layer.append(shining);
  }
  return layer;
}

export class SkyMap {
  constructor() {
    this.layers = new Map(); // `${hour} ${n} ${name}` -> promise of a layer
    this.recent = []; // the last hours that were shown
  }

  getLayer(img, hour, index) {
    const { lit: name } = img.dataset;
    const isLit = !img.closest('.locked');
    const key = `${hour} ${index} ${name} ${isLit}`;
    if (!this.layers.has(key)) this.layers.set(key, paintLayer(img, name, hour, isLit));
    return this.layers.get(key);
  }

  forgetOldHours(...hours) {
    this.recent = [...new Set([...hours, ...this.recent])].slice(0, HOURS_KEPT);
    for (const key of this.layers.keys()) {
      if (!this.recent.includes(key.split(' ')[0])) this.layers.delete(key);
    }
  }

  /** Paints an hour that will be shown soon, if there is nothing else to do. */
  prepare(map, hour) {
    if (!MAP_HOURS[hour]) return;
    this.forgetOldHours(map.dataset.hour, hour);
    this.getLayers(map, hour).catch(() => {}); // show() will say so
  }

  getLayers(map, hour) {
    if (!MAP_HOURS[hour]) return []; // the day, as it was painted
    return Promise.all([...map.querySelectorAll('img[data-lit]')].map((img, i) => this.getLayer(img, hour, i)));
  }

  /**
   * Shows a map (the element around all its pictures) at an hour. With `seconds` the light wanders there from what is
   * shown now. Settles as soon as every picture is ready and on its way.
   */
  async show(map, hour, seconds = 0) {
    map.dataset.wanted = hour;
    const pictures = [...map.querySelectorAll('img[data-lit]')];
    const layers = await this.getLayers(map, hour);
    if (map.dataset.wanted !== hour) return; // the hour has changed again meanwhile
    this.forgetOldHours(hour);
    map.style.setProperty('--map-turn', `${seconds}s`);
    map.dataset.hour = hour;
    pictures.forEach((img, i) => turnPicture(img, layers[i] ?? null, seconds));
  }
}

/** Blends from whatever covers a picture to `layer`, or to the picture as it was painted (null). */
function turnPicture(img, layer, seconds) {
  const covers = [...img.parentElement.querySelectorAll(':scope > .map-hour-layer')].filter((cover) => cover !== layer);
  if (layer && layer.parentElement !== img.parentElement) {
    if (covers.length) covers.at(-1).after(layer);
    else img.after(layer);
  }
  const finish = () => {
    covers.forEach((cover) => cover.remove());
    img.classList.toggle('is-covered', Boolean(layer));
  };
  if (seconds === 0) {
    finish();
    return;
  }
  const time = { duration: seconds * 1000, easing: 'ease-in-out' };
  if (layer) layer.animate({ opacity: [0, 1] }, time).finished.then(finish, () => {});
  else {
    img.classList.remove('is-covered');
    covers.forEach((cover) => cover.animate({ opacity: [1, 0] }, { ...time, fill: 'forwards' }));
    setTimeout(finish, seconds * 1000);
  }
}

// ==========================================
// A FLIGHT
// ==========================================

const FLIGHT_STEPS = 8;

/** Lets the airship of the map cross from one island to another, places in percent. Settles when it has arrived. */
export function flyShip(map, from, to, seconds) {
  const ship = map.querySelector('.ship-flight');
  const { clientWidth, clientHeight } = map;
  const [dx, dy] = [((to.x - from.x) / 100) * clientWidth, ((to.y - from.y) / 100) * clientHeight];
  const facing = dx < 0 ? -1 : 1; // it is painted sailing to the right
  const rise = Math.min(clientHeight * 0.09, Math.hypot(dx, dy) * 0.22);
  const path = Array.from({ length: FLIGHT_STEPS + 1 }, (_, i) => {
    const share = i / FLIGHT_STEPS;
    const lift = Math.sin(Math.PI * share);
    const tilt = -5 * Math.cos(Math.PI * share) + Math.sin(share * 9);
    return {
      transform: `translate(${dx * share}px, ${dy * share - rise * lift}px) scale(${facing * (0.7 + 0.3 * lift)}, ${0.7 + 0.3 * lift}) rotate(${tilt}deg)`,
      opacity: Math.min(1, lift * 5),
    };
  });
  Object.assign(ship.style, { left: `${from.x}%`, top: `${from.y}%` });
  map.classList.add('is-flying');
  return ship.animate(path, { duration: seconds * 1000, easing: 'ease-in-out', fill: 'both' }).finished.catch(() => {});
}
