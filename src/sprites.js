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
const SHEET_ROWS = [136, 648]; // the sheets keep their figures between these rows, unless a figure says otherwise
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
function cutFigure(sheet, { x0, x1, rows = SHEET_ROWS, isNeighbour, seams, maxMagenta }) {
  const strip = createCanvas(x1 - x0, sheet.height);
  const ctx = strip.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(sheet, -x0, 0);
  const [y0, y1] = rows;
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
const BACKDROP_THEMES = {
  highland: { core: '#2b7a78', mid: '#143844', edge: '#071520', glow: '#8cf5dc', accent: '#ffe284' },
  forge: { core: '#7e3120', mid: '#381518', edge: '#14080c', glow: '#ffa654', accent: '#ff7040' },
  rose: { core: '#296b4e', mid: '#133229', edge: '#081514', glow: '#ffe796', accent: '#80f5ba' },
  storm: { core: '#25568f', mid: '#12294d', edge: '#071124', glow: '#84d6ff', accent: '#c8eeff' },
  arcane: { core: '#582982', mid: '#251142', edge: '#0d061c', glow: '#d59eff', accent: '#ff90cc' },
  dawn: { core: '#8a6426', mid: '#3d2a12', edge: '#160e07', glow: '#fff0aa', accent: '#ffd26a' },
  harbor: { core: '#206887', mid: '#10314a', edge: '#071626', glow: '#7cf5ec', accent: '#ffe27c' },
  triad: { core: '#2a478c', mid: '#15224d', edge: '#080e24', glow: '#ffe17a', accent: '#82c0ff' },
  sovereign: { core: '#8a6624', mid: '#3d2b11', edge: '#171008', glow: '#fff2b2', accent: '#ffd86b' },
  imperial: { core: '#7a2224', mid: '#381016', edge: '#14060a', glow: '#ff8e5e', accent: '#ffd47e' },
  synod: { core: '#5d1c3e', mid: '#2c0d24', edge: '#100511', glow: '#e48aff', accent: '#ff82a8' },
  alchemy: { core: '#22663d', mid: '#103020', edge: '#071510', glow: '#84f5a8', accent: '#e0ff94' },
  sea: { core: '#2b5e6e', mid: '#152d3c', edge: '#09141d', glow: '#ffc272', accent: '#8ce2dc' },
  hearth: { core: '#35486e', mid: '#1b2640', edge: '#0c1222', glow: '#ffda88', accent: '#98c4ff' },
};

const PORTRAIT_THEME_BY_KEY = {
  tala: 'highland',
  kaelen: 'forge',
  astrid: 'rose',
  lucian: 'storm',
  corvus: 'arcane',
  elowen: 'dawn',
  vaan: 'harbor',
  dorian: 'triad',
  alaric: 'sovereign',
  old_tomas: 'sea',
  captain_varo: 'imperial',
  warden_malrik: 'imperial',
  archon_valerius: 'storm',
  inquisitor_vespera: 'synod',
  sovereign_echo: 'sovereign',
  drowned_queen: 'synod',
  sky_queen: 'highland',
  first_falconer: 'highland',
  tempest_harpy: 'highland',
  sky_alchemist: 'alchemy',
  storm_halberdier: 'storm',
  warlord_hadrik: 'storm',
  aether_valkyrie: 'storm',
  chrono_monk: 'triad',
  anchor_golem: 'sea',
  storm_forge_captain: 'forge',
  soldier: 'imperial',
  enemy_archer: 'imperial',
  halberdier: 'imperial',
  pikeman: 'imperial',
  imperial_sapper: 'forge',
  reaver: 'imperial',
  drowned_guard: 'sea',
  enemy_mage: 'synod',
  arcanist: 'synod',
  mist_arcanist: 'synod',
  sorceress: 'synod',
  smuggler: 'arcane',
  poacher: 'forge',
};

function getBackdropTheme(key) {
  return BACKDROP_THEMES[PORTRAIT_THEME_BY_KEY[key] || 'hearth'];
}

function hashKey(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}

/** Paints a luminous jewel-toned painterly crest backdrop behind a character portrait. */
function drawPortraitBackdrop(ctx, size, key = '') {
  const theme = getBackdropTheme(key);
  const cx = size * 0.5;
  const cy = size * 0.44;
  const base = ctx.createRadialGradient(cx, cy, size * 0.06, cx, size * 0.5, size * 0.72);
  base.addColorStop(0, theme.core);
  base.addColorStop(0.56, theme.mid);
  base.addColorStop(1, theme.edge);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Warm upper-left studio rim glow so dark and light hair both separate cleanly from the backdrop
  const rim = ctx.createRadialGradient(size * 0.3, size * 0.24, 2, size * 0.34, size * 0.3, size * 0.56);
  rim.addColorStop(0, `${theme.glow}44`);
  rim.addColorStop(0.55, `${theme.accent}16`);
  rim.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, size, size);

  // Subtle diagonal painterly light rays
  ctx.save();
  ctx.globalAlpha = 0.09;
  ctx.fillStyle = theme.glow;
  ctx.translate(cx, cy);
  ctx.rotate(-0.46);
  for (const [ox, rw] of [[-size * 0.3, size * 0.14], [size * 0.02, size * 0.11], [size * 0.28, size * 0.09]]) {
    ctx.fillRect(ox, -size, rw, size * 2);
  }
  ctx.restore();

  // Delicate engraved halo ring behind the portrait silhouette
  ctx.save();
  ctx.strokeStyle = theme.accent;
  ctx.globalAlpha = 0.16;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, size * 0.5, size * 0.43, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Soft deterministic atmospheric bokeh motes
  const seed = hashKey(key || 'portrait');
  for (let i = 0; i < 7; i++) {
    const a = ((i + 0.5) / 7) * Math.PI * 2 + seed * 4.2;
    const dist = size * (0.28 + ((i * 37) % 19) * 0.011);
    const mx = cx + Math.cos(a) * dist;
    const my = cy + Math.sin(a) * dist * 0.85;
    const mr = 2.2 + ((i * 13) % 5) * 0.8;
    const mote = ctx.createRadialGradient(mx, my, 0, mx, my, mr * 2.2);
    mote.addColorStop(0, i % 2 === 0 ? `${theme.glow}99` : `${theme.accent}88`);
    mote.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mote;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Soft recessed vignette around the portrait edge so it sits deeply inside circular & framed medallions. */
function drawPortraitVignette(ctx, size) {
  const half = size / 2;
  const vig = ctx.createRadialGradient(half, half * 0.96, size * 0.3, half, half, size * 0.56);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(0.72, 'rgba(5,9,18,0.12)');
  vig.addColorStop(1, 'rgba(5,9,18,0.52)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, size, size);
}

/**
 * Edge-connected flood-fill removal of warm studio paper backgrounds from painted portraits.
 * Starts strictly at the outer border so white collars, eyes, and bright highlights inside ink outlines stay 100% intact.
 * `wash`: how much more color than the paper a spot may have and still count as background.
 */
function keyWarmPaper(image, wash = 24) {
  const { data, width, height } = image;
  const n = width * height;
  const border = [];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  const isWarmPaperPixel = (o) => {
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    return r >= 205 && g >= 188 && b >= 152 && r >= b - 4 && r - b <= 74;
  };
  const checkBorder = (x, y) => {
    const i = y * width + x;
    const o = i * 4;
    if (!isWarmPaperPixel(o)) return;
    border.push(i);
    sumR += data[o];
    sumG += data[o + 1];
    sumB += data[o + 2];
    count++;
  };
  for (let x = 0; x < width; x++) {
    checkBorder(x, 0);
    checkBorder(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    checkBorder(0, y);
    checkBorder(width - 1, y);
  }
  const perimeter = (width + height - 2) * 2;
  if (count < perimeter * 0.16) return false; // already has a painted dark/colored backdrop

  const pr = sumR / count;
  const pg = sumG / count;
  const pb = sumB / count;
  const paperSat = Math.max(pr, pg, pb) - Math.min(pr, pg, pb);

  const bg = new Uint8Array(n);
  const queue = new Int32Array(n);
  let tail = 0;
  for (const i of border) {
    const o = i * 4;
    const diff = Math.abs(data[o] - pr) + Math.abs(data[o + 1] - pg) + Math.abs(data[o + 2] - pb);
    if (diff < 68 && !bg[i]) {
      bg[i] = 1;
      queue[tail++] = i;
    }
  }
  const dirs = [-1, 1, -width, width];
  for (let head = 0; head < tail; head++) {
    const cur = queue[head];
    const cx = cur % width;
    const cy = (cur - cx) / width;
    const co = cur * 4;
    for (let d = 0; d < 4; d++) {
      if ((d === 0 && cx === 0) || (d === 1 && cx === width - 1) || (d === 2 && cy === 0) || (d === 3 && cy === height - 1)) {
        continue;
      }
      const next = cur + dirs[d];
      if (bg[next]) continue;
      const o = next * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      const diffPaper = Math.abs(r - pr) + Math.abs(g - pg) + Math.abs(b - pb);
      const stepDiff = Math.abs(r - data[co]) + Math.abs(g - data[co + 1]) + Math.abs(b - data[co + 2]);
      if (luma > 186 && diffPaper < wash + 40 && sat <= paperSat + wash && stepDiff < 44) {
        bg[next] = 1;
        queue[tail++] = next;
      }
    }
  }

  // Clear background pixels, then softly feather & despill the 2-pixel fringe adjacent to the silhouette
  for (let i = 0; i < n; i++) {
    if (bg[i]) data[i * 4 + 3] = 0;
  }
  const fringe = new Uint8Array(n);
  for (let pass = 0; pass < 2; pass++) {
    fringe.fill(0);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const i = y * width + x;
        if (bg[i]) continue;
        if (bg[i - 1] || bg[i + 1] || bg[i - width] || bg[i + width]) fringe[i] = 1;
      }
    }
    for (let i = 0; i < n; i++) {
      if (!fringe[i]) continue;
      const o = i * 4;
      const r = data[o];
      const g = data[o + 1];
      const b = data[o + 2];
      const diff = Math.abs(r - pr) + Math.abs(g - pg) + Math.abs(b - pb);
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (diff < 88 && sat <= paperSat + 28) {
        const keep = Math.max(0, Math.min(1, (diff - 22) / 66));
        const a = Math.round(data[o + 3] * keep);
        data[o + 3] = a;
        if (a < 18) {
          bg[i] = 1;
        } else if (keep < 0.92) {
          // Un-mix warm paper halo from anti-aliased hair/outline pixels
          const inv = 1 / Math.max(0.28, keep);
          data[o] = Math.max(0, Math.min(255, Math.round((r - pr * (1 - keep)) * inv)));
          data[o + 1] = Math.max(0, Math.min(255, Math.round((g - pg * (1 - keep)) * inv)));
          data[o + 2] = Math.max(0, Math.min(255, Math.round((b - pb * (1 - keep)) * inv)));
        }
      }
    }
  }
  return true;
}

/** Head and shoulders of a sprite figure framed tightly over a rich faction/class backdrop. */
function drawBust(figure, dyes, key = '') {
  const canvas = createCanvas(PORTRAIT_SIZE);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  drawPortraitBackdrop(ctx, PORTRAIT_SIZE, key);
  if (figure.bust) {
    // Zoom slightly closer onto the face & upper shoulders so busts match painted portrait scale
    const pad = 10;
    ctx.drawImage(dyed(figure.bust, dyes), -pad, -4, PORTRAIT_SIZE + pad * 2, PORTRAIT_SIZE + pad * 2);
  }
  drawPortraitVignette(ctx, PORTRAIT_SIZE);
  return canvas;
}

/** Clears whatever does not hang together with the person: scraps of the painted wash that are left beside them. */
function keepLargestPiece({ data, width, height }) {
  const open = new Uint8Array(width * height);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) open[y * width + x] = data[(y * width + x) * 4 + 3] > 0 ? 1 : 0;
  }
  const queue = new Int32Array(open.length);
  let largest = [];
  for (let start = 0; start < open.length; start++) {
    if (!open[start]) continue;
    open[start] = 0;
    queue[0] = start;
    const size = floodFill(queue, 1, open, width);
    if (size > largest.length) largest = queue.slice(0, size);
  }
  const kept = new Uint8Array(open.length);
  for (const i of largest) kept[i] = 1;
  for (let i = 0; i < kept.length; i++) if (!kept[i]) data[i * 4 + 3] = 0;
}

/** A person painted from head to foot, freed from the paper. Only the whole picture shows closed outlines: in a crop
 * a white apron runs into the lower edge and would be taken for paper. */
function cutWholeFigure(art, share, wash) {
  const size = Math.round(PORTRAIT_SIZE / share); // so that the crop comes out at the size of a portrait
  const canvas = createCanvas(size);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(art, 0, 0, size, size);
  const image = ctx.getImageData(0, 0, size, size);
  if (keyWarmPaper(image, wash)) {
    keepLargestPiece(image);
    ctx.putImageData(image, 0, 0);
  }
  return canvas;
}

/** The painted portrait, face-cropped and composited cleanly over its themed medallion backdrop. */
function cropArt(art, { left, top, right, bottom, wash }, key = '') {
  const fg = createCanvas(PORTRAIT_SIZE);
  const fgCtx = fg.getContext('2d', { willReadFrequently: true });
  fgCtx.imageSmoothingQuality = 'high';
  const whole = wash !== undefined;
  const source = whole ? cutWholeFigure(art, right - left, wash) : art;
  const x = Math.round(left * source.width);
  const y = Math.round(top * source.height);
  const w = Math.round((right - left) * source.width);
  const h = Math.round((bottom - top) * source.height);
  const scale = Math.max(PORTRAIT_SIZE / w, PORTRAIT_SIZE / h);
  const [dw, dh] = [w * scale, h * scale];
  fgCtx.drawImage(source, x, y, w, h, (PORTRAIT_SIZE - dw) / 2, (PORTRAIT_SIZE - dh) / 2, dw, dh);

  const image = fgCtx.getImageData(0, 0, PORTRAIT_SIZE, PORTRAIT_SIZE);
  const keyed = whole || keyWarmPaper(image);
  if (keyed && !whole) fgCtx.putImageData(image, 0, 0);

  const canvas = createCanvas(PORTRAIT_SIZE);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingQuality = 'high';
  if (keyed) drawPortraitBackdrop(ctx, PORTRAIT_SIZE, key);
  ctx.drawImage(fg, 0, 0);
  drawPortraitVignette(ctx, PORTRAIT_SIZE);
  return canvas;
}

/** A portrait for HTML. `url` always works: until the best picture is there it leads to the best one so far. */
class Portrait {
  constructor(draw, moods = {}, key = '') {
    this.draw = draw;
    this.moods = moods; // mood -> crop of its painting
    this.key = key;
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
      const face = new Portrait(this.draw, {}, this.key);
      this.faces[mood] = face;
      loadImage(crop.art).then((art) => {
        const canvas = cropArt(art, crop, this.key);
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
    if (outdated.startsWith('blob:') && typeof URL?.revokeObjectURL === 'function') {
      setTimeout(() => URL.revokeObjectURL(outdated), 1000);
    }
  }
}

function createPortraits(figures) {
  const portraits = {};
  for (const [key, { figure, dyes }] of Object.entries(CAST)) {
    const portrait = new Portrait(() => drawBust(figures[figure], dyes, key), PAINTED_MOODS[key], key);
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
    const canvas = cropArt(art, crop, key);
    portraits[key].improve(() => canvas);
  }
}

/** Runs background jobs one by one with bounded retries on transient connection hiccups. */
async function workOff(jobs) {
  const queue = jobs.map((fn) => ({ fn, tries: 0 }));
  while (queue.length > 0) {
    const item = queue.shift();
    try {
      await item.fn();
    } catch (error) {
      console.warn(error);
      item.tries += 1;
      if (item.tries < 3) {
        queue.push(item);
        await pause(item.tries * 1000);
      }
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
    if (!sheetJobs.has(name)) {
      const job = cutSheet(name, figures, onStep).catch((err) => {
        sheetJobs.delete(name);
        throw err;
      });
      sheetJobs.set(name, job);
    }
    return sheetJobs.get(name);
  };
  const artJobs = new Map();
  const ensureArt = (file) => {
    if (!artJobs.has(file)) {
      const job = hangPortraits(file, portraits).catch((err) => {
        artJobs.delete(file);
        throw err;
      });
      artJobs.set(file, job);
    }
    return artJobs.get(file);
  };

  const requestedKeys = new Set();
  /** Immediately prepares the sheets & painted portraits for the given sprite keys before showing dialogue or combat. */
  Object.defineProperty(bank, 'ensureReady', {
    value: async (spriteKeys = []) => {
      const sheets = new Set();
      const arts = new Set();
      for (const key of spriteKeys) {
        requestedKeys.add(key);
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
  Object.defineProperty(bank, 'ensureKey', {
    value: (key) => {
      if (!key || requestedKeys.has(key) || !CAST[key]) return;
      requestedKeys.add(key);
      const figName = CAST[key].figure;
      const sheetName = figName && FIGURES[figName]?.sheet;
      if (sheetName && !sheetJobs.has(sheetName)) ensureSheet(sheetName).catch(() => {});
      const art = PAINTED_PORTRAITS[key]?.art;
      if (art && !artJobs.has(art)) ensureArt(art).catch(() => {});
    },
  });

  const later = [
    () => ensureSheet('hybrid'),
    () => ensureSheet('overlord'),
    () => ensureSheet('partyB'),
    () => ensureSheet('vaan'),
    () => ensureSheet('dorian'),
    () => ensureSheet('classic'),
    () => ensureSheet('old_tomas'),
    () => ensureArt('portrait_old_tomas.jpg'),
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
  ];
  const talaHangs = ensureArt('art_tala.jpg').catch(() => later.push(() => ensureArt('art_tala.jpg')));
  await ensureSheet('partyA', onProgress);
  await talaHangs;
  workOff(later);
  return bank;
}
