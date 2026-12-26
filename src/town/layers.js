import * as THREE from 'three';
import { prefersReducedMotion } from '../settings.js';
import { enhance } from './enhance.js';
import { createCanvas, fillHoles, rasterize } from './fill.js';
import { lampAt } from './lamplight.js';
import {
  FLAT_VERTEX, FLOW_FRAGMENT, LAND_FRAGMENT, LAND_VERTEX, MIST_FRAGMENT, MIST_VERTEX, PAINTED, SHADE_FRAGMENT, SHADE_VERTEX,
  THING_FRAGMENT, THING_VERTEX,
} from './layerShaders.js';
import { ASPECT, groundPoint, heightAlong, paintedSky, uprightPoint } from './perspective.js';
import { MARGIN, SPAN, asList, continued, toPercent, toSheet } from './sheet.js';

export { LAND, PAINTED, RELIGHT_SKY } from './layerShaders.js';

// Sets a town up in space from the pieces its painting was cut into (tools/cut-town.mjs): the sky far away, the land,
// and on it everything that stands upright, each at its own depth.

// The ground lies in perspective, but between its corners a triangle is painted without: with too few of them, a floor shows
// the wrong part of the painting. This many along each side keep it within a quarter of a pixel.
export const LAND_CELLS = 56;
// Whatever stands upright was painted from above as well, so its middle does not lie halfway between top and bottom: with two
// triangles, the tower of Stormwall is 4 percent too low. This many cells from top to bottom keep it in place.
export const UPRIGHT_CELLS = 14;
const FAR_AWAY = 10; // things standing further up the painting than this belong to the sky
const CELLS = [UPRIGHT_CELLS, 48, 100]; // of a thing's grid: at least, at most, and for the whole sheet
const NO_SHADOW = 96; // the shadow of what stands this near falls out of the picture

const cutAssetCache = new Map(); // cityId -> Promise<{ map, pieces, land, sky }>
const CUT_ASSET_CACHE_MAX = 4;

/** The pictures of a cut town, and where each piece lies on them (LRU-cached across shop/tab revisits). */
export function loadCut(cityId) {
  if (cutAssetCache.has(cityId)) {
    const cached = cutAssetCache.get(cityId);
    cutAssetCache.delete(cityId);
    cutAssetCache.set(cityId, cached);
    return cached;
  }
  const place = `./assets/towns/${cityId}`;
  const load = async (name) => {
    const image = new Image();
    image.src = `${place}_${name}.webp`;
    await image.decode();
    return image;
  };
  const promise = Promise.all([
    fetch(`${place}.json`).then((answer) => answer.json()), load('pieces'), load('land'), load('sky'),
  ]).then(([map, pieces, land, sky]) => ({ map, pieces, land, sky })).catch((err) => {
    cutAssetCache.delete(cityId);
    throw err;
  });
  cutAssetCache.set(cityId, promise);
  if (cutAssetCache.size > CUT_ASSET_CACHE_MAX) {
    cutAssetCache.delete(cutAssetCache.keys().next().value);
  }
  return promise;
}

/**
 * A grid over the box [x, y, w, h] of a sheet; `place(x, y)` tells where each painted spot lies in space, `source` is
 * its box on a picture of `size` pixels. `lamps` shine on it; see lamplight.js.
 */
function createGrid([x, y, w, h], [width, height], [columns, rows], place, source, size, { foot = () => 100, lamps } = {}) {
  const position = [];
  const uv = [];
  const local = [];
  const lamp = [];
  const index = [];
  const top = toPercent(y, height);
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= columns; c++) {
      const [across, down] = [c / columns, r / rows];
      const px = toPercent(x + w * across, width);
      const py = toPercent(y + h * down, height);
      const base = foot(px);
      const spot = place(px, py);
      position.push(...spot);
      if (lamps) lamp.push(...lampAt(lamps, spot));
      uv.push((source[0] + source[2] * across) / size[0], (source[1] + source[3] * down) / size[1]);
      local.push(across, down, Math.min(1, Math.max(0, (base - py) / Math.max(1, base - top))));
      if (r === rows || c === columns) continue;
      const i = r * (columns + 1) + c;
      index.push(i, i + columns + 1, i + 1, i + 1, i + columns + 1, i + columns + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('local', new THREE.Float32BufferAttribute(local, 3));
  if (lamps) geometry.setAttribute('lamp', new THREE.Float32BufferAttribute(lamp, 3));
  geometry.setIndex(index);
  return geometry;
}

/** Turns painted spots around [cx, cy] by `angle`: how one blade of a windmill becomes all of them. */
const turnAround = ([cx, cy, , narrow = 1], angle, place) => (x, y) => {
  const [ax, ay] = [((x - cx) * ASPECT) / narrow, y - cy];
  return place(
    cx + ((ax * Math.cos(angle) + ay * Math.sin(angle)) * narrow) / ASPECT, cy - ax * Math.sin(angle) + ay * Math.cos(angle)
  );
};

const seedOf = (i) => i * 1.7; // of the thing number `i` of a town, so that no two of them move alike

/** How the thing of this name goes up and down: [height, speed, seed]. For lights that hang on it. */
export function floatOf(things = [], name) {
  const i = things.findIndex((thing) => thing.name === name);
  const [height = 0, speed = 0.9] = [things[i]?.float ?? 0].flat();
  return [height, speed, seedOf(i)];
}

/** The uniforms that make a thing move; see `things` in data/townScenes.js. */
function getMotion({ sway = 0, swing, rock, spin, float, flutter, glow }, middle, seed, footAt) {
  const anchor = swing ?? spin ?? rock?.at ?? middle;
  const [height, speed] = [float].flat();
  const rhythm = rock ? rock.at[0] + rock.at[1] : seed; // what rocks around the same point moves as one: hull, sails and flag
  const held = { left: [1, 0, 0], right: [0, 1, 0], top: [0, 0, 1] }[flutter?.pin ?? 'left'];
  return {
    uSway: { value: sway },
    uHang: { value: new THREE.Vector3(...uprightPoint(anchor[0], anchor[1], footAt(anchor[0])).slice(0, 2), spin?.[3] ?? 1) },
    uTurn: {
      value: new THREE.Vector4(swing ? 0.11 : 0, rock?.angle ?? 0, ((spin?.[2] ?? 0) * Math.PI) / 30, rhythm),
    },
    uFloat: { value: new THREE.Vector2(height ?? 0, speed ?? 0.9) },
    uFlutter: { value: new THREE.Vector4(flutter?.amount ?? 0, ...held) },
    uGlow: { value: new THREE.Vector4(...(glow?.color ?? [0, 0, 0]), glow?.amount ?? 0) },
  };
}

/** Painted water that can stream: its colours go on beyond its banks, so no rock is washed along. */
function scoop(land, shape, [width, height]) {
  const outlines = continued(asList(shape)).map((outline) => outline.map(toSheet));
  const xs = outlines.flat().map((p) => (p[0] / 100) * width);
  const ys = outlines.flat().map((p) => (p[1] / 100) * height);
  const x = Math.max(0, Math.floor(Math.min(...xs) - 30));
  const y = Math.max(0, Math.floor(Math.min(...ys) - 30));
  const w = Math.min(width, Math.ceil(Math.max(...xs) + 30)) - x;
  const h = Math.min(height, Math.ceil(Math.max(...ys) + 30)) - y;
  const canvas = createCanvas(w, h);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(land, -x, -y);
  const image = ctx.getImageData(0, 0, w, h);
  const local = outlines.map((outline) => outline.map(([px, py]) => [
    (((px / 100) * width - x) / w) * 100, (((py / 100) * height - y) / h) * 100,
  ]));
  const mask = rasterize(local, w, h, 5);
  const inside = rasterize(local, w, h);
  fillHoles(image, (i) => inside[i] < 0.9 || image.data[i * 4 + 3] < 250);
  for (let i = 0; i < mask.length; i++) image.data[i * 4 + 3] = mask[i] * 255;
  return { box: [x, y, w, h], image };
}

function finish(texture, anisotropy) {
  texture.colorSpace = THREE.NoColorSpace;
  texture.flipY = false;
  texture.anisotropy = anisotropy;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

let cachedBankCanvas = null;

function paintBank() {
  if (cachedBankCanvas) return cachedBankCanvas;
  const canvas = createCanvas(256, 160);
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const angle = i * 2.4;
    const reach = Math.sqrt(i / 46);
    const [x, y, r] = [128 + Math.cos(angle) * reach * 78, 88 + Math.sin(angle) * reach * 34, 46 - reach * 22];
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
    glow.addColorStop(0.55, 'rgba(255, 255, 255, 0.09)');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  cachedBankCanvas = canvas;
  return canvas;
}

/** Banks of cloud that drift past the cliffs, each at its own depth. */
function addMist({ mist }, light, clock, addMesh, disposables) {
  const texture = new THREE.CanvasTexture(paintBank());
  texture.premultiplyAlpha = true;
  texture.colorSpace = THREE.NoColorSpace;
  texture.flipY = false;
  disposables.add(texture);
  mist.forEach(({ x, y, size, base, dense = 0.62 }, i) => {
    const uniforms = { ...light, uTime: clock, uPaint: { value: texture }, uDense: { value: dense } };
    const material = new THREE.ShaderMaterial({ ...PAINTED, uniforms, vertexShader: MIST_VERTEX, fragmentShader: MIST_FRAGMENT });
    const geometry = new THREE.BufferGeometry();
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(corners.flatMap(([cx, cy]) => uprightPoint(x + cx * size * 0.62, y + cy * size * 0.6, base)), 3)
    );
    geometry.setAttribute('bank', new THREE.Float32BufferAttribute(corners.flatMap(([cx, cy]) => [cx, cy, i * 1.7]), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    addMesh(geometry, material, base < 40 ? 0.9 : base + 0.1);
  });
}

/** Builds all pieces of a town into `scene`. `light` holds the uniforms the whole town shares. */
export function buildLayers(renderer, scene, cut, plan, light, lamps, anisotropy) {
  const { sheet, size, pieces } = cut.map;
  const disposables = new Set();
  const clock = prefersReducedMotion() ? { value: 0 } : light.uTime;
  const toTexture = (image, scale) => {
    const texture = enhance(renderer, image, { scale, anisotropy });
    disposables.add(texture);
    return texture;
  };
  const addMesh = (geometry, material, order, { cull = false } = {}) => {
    if (cull) geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = cull;
    mesh.renderOrder = order;
    scene.add(mesh);
    disposables.add(geometry);
    disposables.add(material);
  };
  const createMaterial = (uniforms, vertexShader, fragmentShader, defines = {}) =>
    new THREE.ShaderMaterial({ ...PAINTED, uniforms, vertexShader, fragmentShader, defines });
  const whole = [0, 0, ...sheet];

  // The sky. Its clouds drift, hardly noticeable.
  const { base: wall } = plan.sky ?? {};
  const [skyAt, skyCells] = wall === undefined ? [paintedSky, 1] : [(x, y) => uprightPoint(x, y, wall), CELLS[1]];
  const skyUniforms = {
    ...light,
    uTime: clock,
    uPaint: { value: toTexture(cut.sky, 1) },
    uFlow: { value: new THREE.Vector2(...(plan.sky?.drift ?? [0.016, -0.001])) },
    uSpeed: { value: 0.022 },
    uGlint: { value: 0 },
    uHaze: { value: plan.sky?.haze ?? 0.12 },
    uSkyline: { value: toSheet([0, plan.sky?.line ?? 34])[1] / 100 },
  };
  addMesh(createGrid(whole, sheet, [skyCells, skyCells], skyAt, whole, sheet), createMaterial(skyUniforms, FLAT_VERTEX, FLOW_FRAGMENT, { SKY: 1 }), 0);
  light.uSky.value = skyUniforms.uPaint.value;

  // The land: flat up to its rim, a cliff below it.
  const landPoint = (x, y) => {
    const edge = heightAlong(plan.rim, x);
    return y > edge ? uprightPoint(x, y, edge) : groundPoint(x, y);
  };
  light.uLand.value = toTexture(cut.land, 2);
  light.uLandBox.value.set(-MARGIN, -MARGIN, SPAN, SPAN);
  addMesh(
    createGrid(whole, sheet, [LAND_CELLS, LAND_CELLS], landPoint, whole, sheet, { lamps }),
    createMaterial({ ...light, uPaint: light.uLand }, LAND_VERTEX, LAND_FRAGMENT), 1
  );
  for (const { shape, flow, speed, glint = 1 } of plan.waters ?? []) {
    const { box, image } = scoop(cut.land, shape, sheet);
    const [, , w, h] = box;
    const texture = finish(new THREE.DataTexture(image.data, w, h, THREE.RGBAFormat), anisotropy);
    disposables.add(texture);
    const uniforms = {
      ...light,
      uTime: clock,
      uPaint: { value: texture },
      uFlow: { value: new THREE.Vector2(((flow[0] / SPAN) * sheet[0]) / w, ((flow[1] / SPAN) * sheet[1]) / h) },
      uSpeed: { value: speed },
      uGlint: { value: glint },
      uHaze: { value: 0 },
      uSkyline: { value: 9 },
    };
    const grid = createGrid(box, sheet, [24, 32], landPoint, [0, 0, w, h], [w, h]);
    addMesh(grid, createMaterial(uniforms, FLAT_VERTEX, FLOW_FRAGMENT), 2);
  }

  // Whatever stands upright. Its grid is fine enough for the light of a lamp to end where it should.
  const paint = { value: toTexture(cut.pieces, 2) };
  const texel = { value: new THREE.Vector2(1 / size[0], 1 / size[1]) };
  plan.things.forEach((thing, i) => {
    const { base, foot, spin, repeat = 1, shadow = true, rim = true } = thing;
    const [ax, ay, w, h, x, y] = pieces[i];
    const footAt = foot ? (px) => heightAlong(foot, px) : () => base;
    const stand = (px, py) => uprightPoint(px, py, footAt(px));
    const hasMotion = Boolean(thing.sway || thing.swing || thing.rock || spin || thing.float || thing.flutter);
    const uniforms = {
      ...light,
      ...(rim ? {} : { uRim: { value: new THREE.Vector3() } }),
      ...getMotion(thing, [toPercent(x + w / 2, sheet[0]), base], seedOf(i), footAt),
      uTime: clock,
      uClock: light.uTime,
      uPaint: paint,
      uTexel: texel,
      uShines: { value: thing.glow ? 1 : 0 },
      uHaze: { value: thing.haze ?? Math.min(0.3, Math.max(0, (62 - base) / 62) * 0.2) },
    };
    const isFar = base < FAR_AWAY;
    const material = createMaterial(uniforms, THING_VERTEX, THING_FRAGMENT);
    for (let turn = 0; turn < repeat; turn++) {
      const place = turn ? turnAround(spin, (turn * 2 * Math.PI) / repeat, stand) : stand;
      const cells = [w / sheet[0], h / sheet[1]].map((share) => Math.min(CELLS[1], Math.max(CELLS[0], Math.ceil(share * CELLS[2]))));
      const grid = createGrid([x, y, w, h], sheet, cells, place, [ax, ay, w, h], size, { foot: footAt, lamps });
      addMesh(grid, material, isFar ? 0.5 + base / 1000 : base, { cull: !hasMotion && !isFar });
      if (shadow && !isFar && base <= NO_SHADOW) {
        addMesh(grid, createMaterial(uniforms, SHADE_VERTEX, SHADE_FRAGMENT), 3);
      }
    }
  });

  if (plan.mist) addMist(plan, light, clock, addMesh, disposables);
  return [...disposables];
}
