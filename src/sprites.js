import * as THREE from 'three';
import { CAST, FIGURES, PAINTED_MOODS, PAINTED_PORTRAITS, SHEETS } from './data/spriteCast.js';

// The illustrated cast in painterly Overlord style. Every figure is cut out of its magenta sheet once; smooth
// painted sprites, palette variants and portraits derive from that cut the first time something asks for them.
// Only Tala's two files are loaded before the title: the rest follows in the background, most needed first.

const PAINTED_SIZE = 256; // Full-detail hand-painted Overlord sprites
const PORTRAIT_SIZE = 160;

// =========================================================================
// CUTTING FIGURES OUT OF THE MAGENTA SHEETS
// =========================================================================
const SHEET_ROWS = [136, 648]; // every sheet keeps its figures between these rows
const MIN_PART_PIXELS = 40; // smaller loose parts are specks; Prince Alaric's floating halo is larger

function createCanvas(width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

/** How magenta a pixel is; `o` is its offset in the image data. */
const magentaAt = (data, o) => Math.min(data[o], data[o + 2]) - data[o + 1];

/**
 * Adds every pixel connected to the first `tail` ones in `queue` and clears it in `open`; returns the new length.
 * The outermost pixels are never open, so the walk cannot leave the picture.
 */
function floodFill(queue, tail, open, width) {
  const steps = [-1, 1, -width, width];
  for (let head = 0; head < tail; head++) {
    for (let k = 0; k < 4; k++) {
      const i = queue[head] + steps[k];
      if (!open[i]) continue;
      open[i] = 0;
      queue[tail++] = i;
    }
  }
  return tail;
}

/** Marks the magenta around the figure and in its closed pockets, plus everything that belongs to a neighbour. */
function findBackground({ data, width, height }, isNeighbour) {
  const background = new Uint8Array(width * height);
  const open = new Uint8Array(width * height); // magenta enough to belong to the background when connected to it
  const queue = new Int32Array(width * height);
  let tail = 0;
  for (let i = 0, y = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      if (isNeighbour?.(x, y)) {
        background[i] = 1;
        queue[tail++] = i;
        continue;
      }
      const o = i * 4;
      const magenta = magentaAt(data, o);
      if (magenta <= 38 || data[o] <= 95 || data[o + 2] <= 90) continue;
      // Clear magenta counts anywhere: between limbs, inside a staff's crook, behind a bowstring.
      if (magenta > 68 && data[o] > 135 && data[o + 2] > 130) background[i] = 1;
      if (x > 0 && y > 0 && x < width - 1 && y < height - 1) open[i] = 1;
      else queue[tail++] = i;
    }
  }
  tail = floodFill(queue, tail, open, width);
  for (let k = 0; k < tail; k++) background[queue[k]] = 1;
  return background;
}

/** Cleans the outer three pixels of the figure: strongly tinted ones go, slightly tinted ones lose the magenta. */
function despillEdges({ data, width, height }, background) {
  for (let ring = 0; ring < 3; ring++) {
    const before = background.slice();
    for (let y = 1; y < height - 1; y++) {
      for (let i = y * width + 1, end = i + width - 2; i < end; i++) {
        if (before[i] || !(before[i - 1] || before[i + 1] || before[i - width] || before[i + width])) continue;
        const o = i * 4;
        const [r, g, b] = [data[o], data[o + 1], data[o + 2]];
        const magenta = magentaAt(data, o);
        if (magenta > 28 && r > 110 && b > 105) {
          background[i] = 1;
        } else if (magenta > 8 && 0.299 * r + 0.587 * g + 0.114 * b < 128) {
          data[o] = 32;
          data[o + 1] = 23;
          data[o + 2] = 18;
        } else if (magenta > 8) {
          data[o] = Math.min(r, g + 30);
          data[o + 2] = Math.min(b, g + 10);
        }
      }
    }
  }
}

function dropSpecks({ width, height }, background) {
  const open = new Uint8Array(background.length);
  for (let y = 1; y < height - 1; y++) {
    for (let i = y * width + 1, end = i + width - 2; i < end; i++) open[i] = 1 - background[i];
  }
  const queue = new Int32Array(open.length);
  for (let i = 0; i < open.length; i++) {
    if (!open[i]) continue;
    open[i] = 0;
    queue[0] = i;
    const size = floodFill(queue, 1, open, width);
    if (size < MIN_PART_PIXELS) for (let k = 0; k < size; k++) background[queue[k]] = 1;
  }
}

/** Weaves cloth across a gap: each seam joins a point above the gap with the point below it, as [x, y, x, y]. */
function mendCloth({ data, width }, seams) {
  const offset = (x, y) => (Math.round(y) * width + Math.round(x)) * 4;
  const mix = (a, b, t) => a + (b - a) * t;
  for (let k = 1; k < seams.length; k++) {
    for (let t = 0; t <= 1; t += 0.02) {
      const [ax, ay, bx, by] = seams[k].map((end, i) => mix(seams[k - 1][i], end, t));
      const above = offset(ax, ay);
      const below = offset(bx, by);
      for (let s = 0.02; s < 1; s += 0.02) {
        const o = offset(mix(ax, bx, s), mix(ay, by, s));
        for (let c = 0; c < 3; c++) data[o + c] = mix(data[above + c], data[below + c], s);
      }
    }
  }
}

/** Cuts one figure out of its sheet: a transparent strip as wide as its columns, and the box around the figure. */
function cutFigure(sheet, { x0, x1, isNeighbour, seams, maxMagenta }) {
  const strip = createCanvas(x1 - x0, sheet.height);
  const ctx = strip.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(sheet, -x0, 0);
  const [y0, y1] = SHEET_ROWS;
  const image = ctx.getImageData(0, y0, strip.width, y1 - y0);
  const { width, height } = image;
  if (seams) mendCloth(image, seams.map(([ax, ay, bx, by]) => [ax - x0, ay - y0, bx - x0, by - y0]));
  const background = findBackground(image, isNeighbour && ((x, y) => isNeighbour(x0 + x, y0 + y)));
  despillEdges(image, background);
  dropSpecks(image, background);

  const { data } = image;
  let [left, right, top, bottom] = [width, 0, height, 0];
  for (let i = 0, o = 0, y = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++, o += 4) {
      if (background[i]) {
        data[o + 3] = 0;
        continue;
      }
      const spill = maxMagenta ? magentaAt(data, o) - maxMagenta(x0 + x, y0 + y) : 0;
      if (spill > 0) {
        data[o] -= spill;
        data[o + 2] -= spill;
      }
      if (x < left) left = x;
      if (x >= right) right = x + 1;
      if (y < top) top = y;
      if (y >= bottom) bottom = y + 1;
    }
  }
  ctx.clearRect(0, 0, strip.width, strip.height);
  ctx.putImageData(image, 0, y0);
  return { strip, box: { left, right, top: y0 + top, bottom: y0 + bottom } };
}

/**
 * Draws `source`, a rectangle of the strip, into a square canvas. The result is a "picture": the canvas, the
 * position (x, y) of its corner on the sheet and the size `step` of its pixels there, so dyes know where they are.
 */
function takePicture(strip, x0, source, size, target, smooth) {
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = smooth;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(strip, source.x, source.y, source.w, source.h, target.x, target.y, target.w, target.h);
  const step = source.w / target.w;
  return { canvas, x: x0 + source.x - target.x * step, y: source.y - target.y * step, step };
}

/** The whole figure, feet on the common foot line. */
function fitFigure({ strip, box }, { x0, feet }, size, smooth) {
  const pad = smooth ? 8 : 4;
  const w = box.right - box.left;
  const h = box.bottom - box.top;
  const scale = Math.min((size - pad * 2) / w, (size - pad * 2) / h);
  const target = { w: Math.round(w * scale), h: Math.round(h * scale) };
  target.x = Math.round((size - target.w) / 2);
  target.y = size - pad - target.h;
  if (feet && smooth) {
    const room = target.x - 3;
    const shift = ((box.left + box.right) / 2 + x0 - feet) * scale;
    target.x += Math.round(Math.max(-room, Math.min(room, shift)));
  }
  return takePicture(strip, x0, { x: box.left, y: box.top, w, h }, size, target, smooth);
}

/** Softens the hard edge of a cut-out, which shows when a picture is as large as on its sheet. */
function feather(canvas) {
  const mask = createCanvas(canvas.width);
  const maskCtx = mask.getContext('2d', { willReadFrequently: true });
  maskCtx.globalCompositeOperation = 'lighter';
  maskCtx.globalAlpha = 0.25;
  for (const [x, y] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) maskCtx.drawImage(canvas, x, y);
  const ctx = canvas.getContext('2d');
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(mask, 0, 0);
}

/** One illustrated figure. Its pictures exist once it has been cut out of its sheet. */
class Figure {
  constructor(spec) {
    this.spec = spec;
    this.painting = null;
    this.bust = null;
    this.waiting = [];
  }

  cut(sheet) {
    const { spec } = this;
    const cut = cutFigure(sheet, spec);
    this.painting = fitFigure(cut, spec, PAINTED_SIZE, true);
    if (spec.head) {
      const [x, y, size] = spec.head;
      const source = { x: x - spec.x0, y, w: size, h: size };
      const target = { x: 0, y: 0, w: PORTRAIT_SIZE, h: PORTRAIT_SIZE };
      this.bust = takePicture(cut.strip, spec.x0, source, PORTRAIT_SIZE, target, true);
      feather(this.bust.canvas);
    }
    this.waiting.splice(0).forEach((use) => use());
  }

  /** Calls `use` as soon as the pictures are there, right away if they are. */
  whenCut(use) {
    if (this.painting) use();
    else this.waiting.push(use);
  }
}

/** The picture's canvas in the colours of the dyes. */
function dyed({ canvas, x, y, step }, dyes) {
  if (!dyes) return canvas;
  const size = canvas.width;
  const image = canvas.getContext('2d').getImageData(0, 0, size, size);
  const { data } = image;
  const rgb = [0, 0, 0];
  for (let i = 0, o = 0; i < size * size; i++, o += 4) {
    if (data[o + 3] < 20) continue;
    for (let c = 0; c < 3; c++) rgb[c] = data[o + c];
    for (const apply of dyes) apply(rgb, x + (i % size) * step, y + Math.floor(i / size) * step);
    for (let c = 0; c < 3; c++) data[o + c] = rgb[c];
  }
  const copy = createCanvas(size);
  copy.getContext('2d', { willReadFrequently: true }).putImageData(image, 0, 0);
  return copy;
}

// =========================================================================
// PAINTED SPRITE BANK (OVERLORD STYLE)
// =========================================================================
function mirror(source) {
  const canvas = createCanvas(source.width);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.translate(source.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(source, 0, 0);
  return canvas;
}

/** The white silhouette a unit shows while it is being hit. */
function whiten(source) {
  const canvas = createCanvas(source.width);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}

/** A texture that shows what `draw` returns as soon as the figure has been cut out. */
function createTexture(figure, draw, smooth) {
  const texture = new THREE.CanvasTexture(createCanvas(1));
  texture.colorSpace = THREE.SRGBColorSpace;
  if (smooth) texture.anisotropy = 4;
  else texture.magFilter = THREE.NearestFilter; // crisp close up; far away, mipmaps keep pixel rows from vanishing
  figure.whenCut(() => {
    texture.dispose(); // the GPU's copy cannot change its size
    texture.image = draw();
    texture.needsUpdate = true;
  });
  return texture;
}

/** Defines a property that is worked out on first access and then stays. */
function lazy(target, name, make) {
  Object.defineProperty(target, name, {
    configurable: true,
    enumerable: true,
    get() {
      const value = make();
      Object.defineProperty(target, name, { value, enumerable: true });
      return value;
    },
  });
}

/** One sprite bank entry: { right, left: { idle0, hit }, portraitUrl }. `draw` makes the figure as painted. */
function createEntry(figure, portrait, draw, smooth = false) {
  const entry = {
    right: {},
    left: {},
    get portraitUrl() {
      return portrait.url;
    },
    getPortraitUrl: (mood) => portrait.getUrl(mood),
  };
  let picture = null;
  for (const facing of ['right', 'left']) {
    const turned = () => {
      picture ??= draw();
      return facing === figure.spec.faces ? picture : mirror(picture);
    };
    lazy(entry[facing], 'idle0', () => createTexture(figure, turned, smooth));
    lazy(entry[facing], 'hit', () => createTexture(figure, () => whiten(turned()), smooth));
  }
  return entry;
}

/** Sprite key -> smooth painted Overlord entry. */
function createBank(figures, portraits) {
  const bank = {};
  for (const [key, { figure, dyes }] of Object.entries(CAST)) {
    const painted = figures[figure];
    const paint = () => dyed(painted.painting, dyes);
    bank[key] = createEntry(painted, portraits[key], paint, true);
  }
  return bank;
}

// =========================================================================
// PORTRAITS
// =========================================================================
/** Head and shoulders of a figure on the cream paper the heroes are painted on. */
function drawBust(figure, dyes) {
  const canvas = createCanvas(PORTRAIT_SIZE);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const middle = PORTRAIT_SIZE / 2;
  const paper = ctx.createRadialGradient(middle, middle, 0, middle, middle, PORTRAIT_SIZE * 0.7);
  paper.addColorStop(0, '#faf5e9');
  paper.addColorStop(1, '#f5ecd9');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);
  // Slightly enlarged, so the edge of the canvas cuts the figure off, not the feathering along it.
  if (figure.bust) ctx.drawImage(dyed(figure.bust, dyes), -2, -2, PORTRAIT_SIZE + 4, PORTRAIT_SIZE + 4);
  return canvas;
}

/** The painted portrait, cover-fitted into the square. */
function cropArt(art, { left, top, right, bottom }) {
  const canvas = createCanvas(PORTRAIT_SIZE);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  const x = Math.round(left * art.width);
  const y = Math.round(top * art.height);
  const w = Math.round((right - left) * art.width);
  const h = Math.round((bottom - top) * art.height);
  const scale = Math.max(PORTRAIT_SIZE / w, PORTRAIT_SIZE / h);
  const [dw, dh] = [w * scale, h * scale];
  ctx.drawImage(art, x, y, w, h, (PORTRAIT_SIZE - dw) / 2, (PORTRAIT_SIZE - dh) / 2, dw, dh);
  return canvas;
}

/** A portrait for HTML. `url` always works: until the best picture is there it leads to the best one so far. */
class Portrait {
  constructor(draw, moods = {}) {
    this.draw = draw;
    this.moods = moods; // mood -> crop of its painting
    this.faces = {}; // mood -> Portrait
    this.image = null; // holding on to the decoded image lets re-rendered HTML show it in the same frame
  }

  get url() {
    if (!this.image) {
      const png = atob(this.draw().toDataURL().split(',')[1]);
      const bytes = Uint8Array.from(png, (char) => char.charCodeAt(0));
      this.image = new Image();
      this.image.src = URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
    }
    return this.image.src;
  }

  /** The face for a mood. Its painting is fetched when a story first asks; until then the usual face stands in. */
  getUrl(mood) {
    const crop = this.moods[mood];
    if (!crop) return this.url;
    if (!this.faces[mood]) {
      const face = new Portrait(this.draw);
      this.faces[mood] = face;
      loadImage(crop.art).then((art) => {
        const canvas = cropArt(art, crop);
        face.improve(() => canvas);
      }, (error) => {
        console.warn(error);
        delete this.faces[mood]; // the next line in this mood tries again
      });
    }
    return this.faces[mood].url;
  }

  /** Draws the portrait again, better than before; images on the page that show the old one follow. */
  improve(draw = this.draw) {
    const outdated = this.image?.src;
    this.draw = draw;
    this.image = null;
    if (!outdated) return;
    const fresh = this.url;
    for (const img of document.querySelectorAll('img')) {
      if (img.src === outdated) img.src = fresh;
    }
  }
}

function createPortraits(figures) {
  const portraits = {};
  for (const [key, { figure, dyes }] of Object.entries(CAST)) {
    const portrait = new Portrait(() => drawBust(figures[figure], dyes), PAINTED_MOODS[key]);
    figures[figure].whenCut(() => portrait.improve());
    portraits[key] = portrait;
  }
  return portraits;
}

// =========================================================================
// LOADING
// =========================================================================
const pause = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

async function loadImage(file) {
  const image = new Image();
  image.src = `./assets/${file}`;
  await image.decode().catch(() => {
    throw new Error(`Could not load assets/${file}`);
  });
  return image;
}

/** Cuts out all figures of one sheet, with a pause after each so the page stays responsive. */
async function cutSheet(name, figures, onStep = () => {}) {
  const sheet = await createImageBitmap(await loadImage(SHEETS[name])); // decoded once for all its figures
  const cast = Object.values(figures).filter(({ spec }) => spec.sheet === name);
  for (const [i, figure] of cast.entries()) {
    figure.cut(sheet);
    onStep((i + 1) / cast.length);
    await pause();
  }
  sheet.close();
}

/** Replaces the busts of those who have a painted portrait in this file. */
async function hangPortraits(file, portraits) {
  const art = await loadImage(file);
  for (const [key, crop] of Object.entries(PAINTED_PORTRAITS)) {
    if (crop.art !== file) continue;
    const canvas = cropArt(art, crop);
    portraits[key].improve(() => canvas);
  }
}

/** Makes a bank's textures and portraits ahead of their first use. */
async function warmUp(bank) {
  for (const entry of Object.values(bank)) {
    void [entry.right.idle0, entry.left.idle0, entry.portraitUrl]; // reading them makes them
    await pause();
  }
}

/** Runs the jobs one by one. A job that fails, because the connection hiccuped, gets another turn later. */
async function workOff(jobs) {
  for (let failures = 0; jobs.length > 0; ) {
    const job = jobs.shift();
    try {
      await job();
    } catch (error) {
      console.warn(error);
      jobs.push(job);
      failures++;
      await pause(failures * 1000);
    }
  }
}

/**
 * Loads the illustrated Overlord cast and returns sprite key -> entry. Resolves when Tala is ready: the title shows
 * her portrait and the screen after it her figure. The rest follows in the background, most needed first.
 */
export async function loadOverlordSprites(onProgress = () => {}) {
  const figures = {};
  for (const [name, spec] of Object.entries(FIGURES)) figures[name] = new Figure(spec);
  const portraits = createPortraits(figures);
  const bank = createBank(figures, portraits);

  const sheetJobs = new Map();
  const ensureSheet = (name, onStep) => {
    if (!sheetJobs.has(name)) sheetJobs.set(name, cutSheet(name, figures, onStep));
    return sheetJobs.get(name);
  };
  const artJobs = new Map();
  const ensureArt = (file) => {
    if (!artJobs.has(file)) artJobs.set(file, hangPortraits(file, portraits));
    return artJobs.get(file);
  };

  /** Immediately prepares the sheets & painted portraits for the given sprite keys before showing dialogue or combat. */
  Object.defineProperty(bank, 'ensureReady', {
    value: async (spriteKeys = []) => {
      const sheets = new Set();
      const arts = new Set();
      for (const key of spriteKeys) {
        const figName = CAST[key]?.figure;
        const sheetName = figName && FIGURES[figName]?.sheet;
        if (sheetName) sheets.add(sheetName);
        if (PAINTED_PORTRAITS[key]?.art) arts.add(PAINTED_PORTRAITS[key].art);
      }
      await Promise.all([
        ...[...sheets].map((s) => ensureSheet(s).catch(() => {})),
        ...[...arts].map((f) => ensureArt(f).catch(() => {})),
      ]);
    },
  });

  const later = [
    () => ensureSheet('old_tomas'),
    () => ensureArt('portrait_old_tomas.jpg'),
    () => ensureSheet('hybrid'),
    () => ensureSheet('overlord'),
    () => ensureSheet('partyB'),
    () => ensureSheet('vaan'),
    () => ensureSheet('dorian'),
    () => ensureSheet('classic'),
    () => ensureArt('art_kaelen.jpg'),
    () => ensureArt('art_astrid_lucian.jpg'),
    () => ensureArt('art_corvus_elowen.jpg'),
    () => ensureArt('art_vaan.jpg'),
    () => ensureArt('art_alaric.jpg'),
    () => ensureArt('portrait_varo.jpg'),
    () => ensureArt('portrait_malrik.jpg'),
    () => ensureArt('portrait_vance.jpg'),
    () => ensureArt('portrait_valerius.jpg'),
    () => ensureArt('portrait_vespera.jpg'),
    () => warmUp(bank),
  ];
  const talaHangs = ensureArt('art_tala.jpg').catch(() => later.push(() => ensureArt('art_tala.jpg')));
  await ensureSheet('partyA', onProgress);
  await talaHangs;
  workOff(later);
  return bank;
}
