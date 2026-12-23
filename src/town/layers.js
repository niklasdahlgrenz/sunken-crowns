import * as THREE from 'three';
import { createCanvas, fillHoles, rasterize } from './fill.js';
import { ASPECT, EYE_HEIGHT, HALF_FIELD, PITCH, groundPoint, heightAlong, skyPoint, uprightPoint } from './perspective.js';

// Takes a town painting apart: whatever stands upright is lifted off from front to back, the gap behind it is filled
// from its surroundings, and every piece gets its place in space. The painted file itself is only read.

const MARGIN = 8; // percent of the painting that continues, mirrored, beyond each edge
const SPAN = 100 + 2 * MARGIN;
const SOFT_EDGE = 1.6; // pixels

const toSheet = ([x, y]) => [((x + MARGIN) / SPAN) * 100, ((y + MARGIN) / SPAN) * 100];

/** The painting with its mirrored margin. */
function layOut(painting) {
  const { naturalWidth: w, naturalHeight: h } = painting;
  const canvas = createCanvas((w * SPAN) / 100, (h * SPAN) / 100);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.translate((w * MARGIN) / 100, (h * MARGIN) / 100);
  for (const [column, flipX] of [[-1, -1], [1, -1], [0, 1]]) {
    for (const [row, flipY] of [[-1, -1], [1, -1], [0, 1]]) {
      ctx.save();
      ctx.translate((column + (flipX < 0 ? 1 : 0)) * w, (row + (flipY < 0 ? 1 : 0)) * h);
      ctx.scale(flipX, flipY);
      ctx.drawImage(painting, 0, 0);
      ctx.restore();
    }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return ctx;
}

/** The part of the sheet around an outline, in whole pixels: { x, y, w, h }. */
function boxAround(shape, { width, height }, margin) {
  const xs = shape.map((p) => (toSheet(p)[0] / 100) * width);
  const ys = shape.map((p) => (toSheet(p)[1] / 100) * height);
  const x = Math.max(0, Math.floor(Math.min(...xs) - margin));
  const y = Math.max(0, Math.floor(Math.min(...ys) - margin));
  return {
    x, y,
    w: Math.min(width, Math.ceil(Math.max(...xs) + margin)) - x,
    h: Math.min(height, Math.ceil(Math.max(...ys) + margin)) - y,
  };
}

function maskIn(box, shape, { width, height }, blur) {
  const local = shape.map((p) => {
    const [sx, sy] = toSheet(p);
    return [(((sx / 100) * width - box.x) / box.w) * 100, (((sy / 100) * height - box.y) / box.h) * 100];
  });
  return rasterize([local], box.w, box.h, blur);
}

/** Lifts an outline off the sheet: returns the piece and closes the gap it leaves. */
function lift(ctx, shape, soft = SOFT_EDGE) {
  const { canvas } = ctx;
  const box = boxAround(shape, canvas, 26);
  const image = ctx.getImageData(box.x, box.y, box.w, box.h);
  const piece = new ImageData(new Uint8ClampedArray(image.data), box.w, box.h);
  const mask = maskIn(box, shape, canvas, soft);
  for (let i = 0; i < mask.length; i++) piece.data[i * 4 + 3] = mask[i] * 255;
  const gap = maskIn(box, shape, canvas, 4);
  fillHoles(image, (i) => gap[i] > 0.015);
  ctx.putImageData(image, box.x, box.y);
  const own = createCanvas(box.w, box.h);
  own.getContext('2d').putImageData(piece, 0, 0);
  return { box, canvas: own };
}

/** Painted water that can stream: its colours go on beyond its banks, so no rock is washed along. */
function scoop(ctx, shape) {
  const { canvas } = ctx;
  const box = boxAround(shape, canvas, 30);
  const image = ctx.getImageData(box.x, box.y, box.w, box.h);
  const mask = maskIn(box, shape, canvas, 5);
  const inside = maskIn(box, shape, canvas, 0);
  fillHoles(image, (i) => inside[i] < 0.9);
  for (let i = 0; i < mask.length; i++) image.data[i * 4 + 3] = mask[i] * 255;
  return { box, image };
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

/** The town without anything that stands upright. `patchHoles` comes from tools/patchwork.js; see tools/paint-town-plate.mjs. */
export function paintPlate(painting, plan, patchHoles) {
  const ctx = layOut(painting);
  const { width, height } = ctx.canvas;
  const image = ctx.getImageData(0, 0, width, height);
  const toWhole = (shapes, blur = 0) => rasterize(shapes.map((shape) => shape.map(toSheet)), width, height, blur);
  const gaps = toWhole(plan.things.map(({ shape }) => shape), 3);
  const land = toWhole([plan.ground]);
  const water = toWhole(plan.waters.map(({ shape }) => shape), 3);
  const hole = new Uint8Array(width * height);
  const zone = new Uint8Array(width * height);
  const target = new Uint8Array(width * height);
  const [SKY, MEADOW, CLIFF] = [1, 2, 3];
  for (let i = 0; i < hole.length; i++) {
    const x = ((i % width) / width) * SPAN - MARGIN;
    const y = (Math.floor(i / width) / height) * SPAN - MARGIN;
    hole[i] = gaps[i] > 0.03 ? 1 : 0;
    target[i] = land[i] < 0.5 ? SKY : y > heightAlong(plan.rim, x) ? CLIFF : MEADOW;
    const isMirrored = x < 0 || x > 100 || y < 0 || y > 100;
    zone[i] = isMirrored || (water[i] > 0.02 && target[i] !== SKY) ? 0 : target[i];
  }
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  patchHoles(image, hole, zone, target, random);
  ctx.putImageData(image, 0, 0);
  return ctx.canvas;
}

/** A grid over a box of the sheet; `place(x, y)` tells where each painted spot lies in space. */
function createGrid({ x, y, w, h }, { width, height }, columns, rows, place, base = 100) {
  const position = [];
  const uv = [];
  const height01 = [];
  const index = [];
  const top = ((y / height) * SPAN) - MARGIN;
  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= columns; c++) {
      const px = ((x + (w * c) / columns) / width) * SPAN - MARGIN;
      const py = ((y + (h * r) / rows) / height) * SPAN - MARGIN;
      position.push(...place(px, py));
      uv.push(c / columns, r / rows);
      height01.push(Math.min(1, Math.max(0, (base - py) / Math.max(1, base - top))));
      if (r === rows || c === columns) continue;
      const i = r * (columns + 1) + c;
      index.push(i, i + columns + 1, i + 1, i + 1, i + columns + 1, i + columns + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('rise', new THREE.Float32BufferAttribute(height01, 1));
  geometry.setIndex(index);
  return geometry;
}

// ShaderMaterial flags for colours that are already multiplied by their alpha. Order comes from renderOrder alone.
export const PAINTED = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
};

const THING_VERTEX = /* glsl */ `
  attribute float rise;
  uniform float uTime;
  uniform float uSway;
  uniform vec3 uHang;     // point a bell hangs from
  uniform float uSwing;
  varying vec2 vUv;
  varying float vRise;
  void main() {
    vUv = uv;
    vRise = rise;
    vec3 p = position;
    float bend = rise * rise * uSway;
    float gust = 0.6 + 0.4 * sin(uTime * 0.33 + p.x * 0.05);
    p.x += bend * gust * (sin(uTime * 1.1 + p.x * 0.09) * 0.34 + sin(uTime * 2.7 + p.x * 0.8 + p.y * 0.7) * 0.09);
    p.y += bend * gust * sin(uTime * 2.1 + p.x * 0.9) * 0.07;
    if (uSwing > 0.0) {
      float angle = uSwing * sin(uTime * 1.9 + uHang.x) * gust;
      vec2 arm = p.xy - uHang.xy;
      p.xy = uHang.xy + vec2(arm.x * cos(angle) - arm.y * sin(angle), arm.x * sin(angle) + arm.y * cos(angle));
    }
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

const THING_FRAGMENT = /* glsl */ `
  uniform sampler2D uPaint;
  uniform vec2 uTexel;
  uniform float uHaze;
  uniform vec3 uHazeColor;
  varying vec2 vUv;
  void main() {
    vec4 paint = texture2D(uPaint, vUv);
    if (paint.a < 0.004) discard;
    // The painting is shown larger than it was painted: this keeps its lines crisp.
    vec4 around = texture2D(uPaint, vUv + vec2(uTexel.x, 0.0)) + texture2D(uPaint, vUv - vec2(uTexel.x, 0.0))
      + texture2D(uPaint, vUv + vec2(0.0, uTexel.y)) + texture2D(uPaint, vUv - vec2(0.0, uTexel.y));
    vec3 detail = paint.rgb / paint.a - around.rgb / max(around.a, 0.01);
    vec3 color = clamp(paint.rgb + detail * 0.75 * paint.a * paint.a, 0.0, 1.0);
    gl_FragColor = vec4(mix(color, uHazeColor * paint.a, uHaze), paint.a);
  }
`;

/** GLSL: how much land there is at a point of the ground plane. Beyond the cliffs a shadow falls on nothing. */
export const LAND = /* glsl */ `
  uniform sampler2D uLand;
  uniform vec4 uLandBox; // corner and size on the painting, in percent
  float landAt(vec2 ground) {
    vec2 view = vec2(-${EYE_HEIGHT.toFixed(2)}, ground.y);
    float depth = -(view.x * ${Math.sin(PITCH).toFixed(6)} + view.y * ${Math.cos(PITCH).toFixed(6)});
    float up = (view.x * ${Math.cos(PITCH).toFixed(6)} - view.y * ${Math.sin(PITCH).toFixed(6)}) / depth;
    vec2 spot = vec2(ground.x / depth / ${(HALF_FIELD * ASPECT).toFixed(6)} + 1.0, 1.0 - up / ${HALF_FIELD.toFixed(6)}) * 50.0;
    return texture2D(uLand, (spot - uLandBox.xy) / uLandBox.zw).a;
  }
`;

const SHADE_VERTEX = /* glsl */ `
  varying vec2 vGround;
  uniform vec2 uCast;
  uniform float uFloor;
  varying vec2 vUv;
  varying float vUp;
  void main() {
    vUv = uv;
    vUp = max(0.0, position.y);
    vec3 p = vec3(position.x + vUp * uCast.x, 0.0, uFloor + vUp * uCast.y);
    vGround = p.xz;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

const SHADE_FRAGMENT = /* glsl */ `
  ${LAND}
  varying vec2 vGround;
  uniform sampler2D uPaint;
  uniform vec4 uShadow;
  varying vec2 vUv;
  varying float vUp;
  void main() {
    float a = texture2D(uPaint, vUv, 3.0).a * uShadow.a * 0.62 * exp(-vUp * 0.045) * landAt(vGround);
    gl_FragColor = vec4(uShadow.rgb * a, a);
  }
`;

const FLOW_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

// Two copies of the paint slide along the current, each fading out before it has to jump back.
const FLOW_FRAGMENT = /* glsl */ `
  uniform sampler2D uPaint;
  uniform vec2 uFlow;
  uniform float uSpeed;
  uniform float uTime;
  uniform float uGlint;
  uniform vec3 uSun;
  uniform float uHaze;
  uniform vec3 uHazeColor;
  varying vec2 vUv;
  void main() {
    float cover = texture2D(uPaint, vUv).a;
    if (cover < 0.004) discard;
    float offset = sin(vUv.x * 23.0) * 0.13 + sin(vUv.y * 17.0 + vUv.x * 9.0) * 0.1;
    float t = uTime * uSpeed + offset;
    float a = fract(t), b = fract(t + 0.5);
    vec2 ripple = vec2(sin(vUv.y * 60.0 + uTime * 2.6), sin(vUv.x * 48.0 - uTime * 2.1)) * 0.0035 * uGlint;
    vec3 first = texture2D(uPaint, vUv - uFlow * (a - 0.5) + ripple).rgb;
    vec3 second = texture2D(uPaint, vUv - uFlow * (b - 0.5) + ripple).rgb;
    vec3 color = mix(first, second, abs(a * 2.0 - 1.0));
    float crest = smoothstep(0.55, 0.95, dot(color, vec3(0.333))) * uGlint;
      color += uSun * crest * (0.3 + 0.35 * sin(uTime * 2.1 + vUv.x * 37.0 + vUv.y * 51.0));
    gl_FragColor = vec4(mix(color, uHazeColor, uHaze) * cover, cover);
  }
`;

const MIST_VERTEX = /* glsl */ `
  attribute vec3 bank; // corner x, corner y, seed
  uniform float uTime;
  varying vec2 vUv;
  varying float vSeed;
  void main() {
    vUv = bank.xy * 0.5 + 0.5;
    vSeed = bank.z;
    vec3 p = position;
    p.x += sin(uTime * 0.09 + bank.z * 2.0) * 4.0;
    p.y += sin(uTime * 0.13 + bank.z) * 0.9;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

const MIST_FRAGMENT = /* glsl */ `
  uniform sampler2D uPaint;
  uniform float uTime;
  varying vec2 vUv;
  varying float vSeed;
  void main() {
    float a = texture2D(uPaint, vUv + vec2(sin(uTime * 0.07 + vSeed), 0.0) * 0.02).a * 0.62;
    vec3 color = mix(vec3(0.93, 0.8, 0.8), vec3(1.0, 0.93, 0.82), smoothstep(0.75, 0.2, vUv.y));
    gl_FragColor = vec4(color * a, a);
  }
`;

function paintBank() {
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
  return canvas;
}

/** Banks of cloud that drift past the cliffs, each at its own depth. */
function addMist(mist, light, addMesh, disposables) {
  const texture = new THREE.CanvasTexture(paintBank());
  texture.premultiplyAlpha = true;
  texture.colorSpace = THREE.NoColorSpace;
  texture.flipY = false;
  disposables.push(texture);
  const uniforms = { ...light, uPaint: { value: texture } };
  const material = new THREE.ShaderMaterial({ ...PAINTED, uniforms, vertexShader: MIST_VERTEX, fragmentShader: MIST_FRAGMENT });
  mist.forEach(({ x, y, size, base }, i) => {
    const geometry = new THREE.BufferGeometry();
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    geometry.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(corners.flatMap(([cx, cy]) => uprightPoint(x + cx * size * 0.62, y + cy * size * 0.6, base)), 3)
    );
    geometry.setAttribute('bank', new THREE.Float32BufferAttribute(corners.flatMap(([cx, cy]) => [cx, cy, i * 1.7]), 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    addMesh(geometry, material, base < 40 ? 0.5 : base + 0.1);
  });
}

/** Builds all pieces of a town into `scene`. `light` holds the uniforms the whole town shares. */
export function buildLayers(scene, painting, plate, plan, light, anisotropy) {
  const ctx = layOut(painting);
  const sheet = ctx.canvas;
  const disposables = [];
  const hazeAt = (base) => Math.min(0.3, Math.max(0, (62 - base) / 62) * 0.2);

  const addMesh = (geometry, material, order) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    scene.add(mesh);
    disposables.push(geometry, material);
    return mesh;
  };
  const addPiece = ({ box, canvas }, place, order, { columns = 12, rows = 12, base, sway = 0, swing, haze = 0 }) => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.premultiplyAlpha = true;
    finish(texture, anisotropy);
    disposables.push(texture);
    const uniforms = {
      ...light,
      uPaint: { value: texture },
      uTexel: { value: new THREE.Vector2(1 / box.w, 1 / box.h) },
      uSway: { value: sway },
      uSwing: { value: swing ? 0.11 : 0 },
      uHang: { value: new THREE.Vector3(...(swing ? uprightPoint(swing[0], swing[1], base) : [0, 0, 0])) },
      uHaze: { value: haze },
      uFloor: { value: base === undefined ? 0 : groundPoint(50, base)[2] },
    };
    const geometry = createGrid(box, sheet, columns, rows, place, base);
    addMesh(geometry, new THREE.ShaderMaterial({ ...PAINTED, uniforms, vertexShader: THING_VERTEX, fragmentShader: THING_FRAGMENT }), order);
    return { geometry, uniforms };
  };

  // Front to back: each lifted piece uncovers the next one.
  const things = [...plan.things].sort((a, b) => b.base - a.base);
  for (const { base, shape, sway, swing } of things) {
    const place = (x, y) => uprightPoint(x, y, base);
    const { geometry, uniforms } = addPiece(lift(ctx, shape), place, base, { base, sway, swing, haze: hazeAt(base) });
    if (base > 96) continue; // its shadow falls out of the picture
    const shade = new THREE.ShaderMaterial({ ...PAINTED, uniforms, vertexShader: SHADE_VERTEX, fragmentShader: SHADE_FRAGMENT });
    addMesh(geometry, shade, 3);
  }

  // The empty stage behind them was painted beforehand, with patches of the same painting.
  ctx.drawImage(plate, 0, 0, sheet.width, sheet.height);
  const { rim } = plan;
  const landPoint = (x, y) => {
    const edge = heightAlong(rim, x);
    return y > edge ? uprightPoint(x, y, edge) : groundPoint(x, y);
  };
  for (const { shape, flow, speed } of plan.waters) {
    const { box, image } = scoop(ctx, shape);
    const texture = finish(new THREE.DataTexture(image.data, box.w, box.h, THREE.RGBAFormat), anisotropy);
    disposables.push(texture);
    const uniforms = {
      ...light,
      uPaint: { value: texture },
      uFlow: { value: new THREE.Vector2(((flow[0] / SPAN) * sheet.width) / box.w, ((flow[1] / SPAN) * sheet.height) / box.h) },
      uSpeed: { value: speed },
      uGlint: { value: 1 },
      uHaze: { value: 0 },
    };
    const material = new THREE.ShaderMaterial({ ...PAINTED, uniforms, vertexShader: FLOW_VERTEX, fragmentShader: FLOW_FRAGMENT });
    addMesh(createGrid(box, sheet, 24, 32, landPoint), material, 2);
  }

  const land = lift(ctx, plan.ground, 2.4);
  const { uniforms: ground } = addPiece(land, landPoint, 1, { columns: 116, rows: 116 });
  light.uLand.value = ground.uPaint.value;
  const { x, y, w, h } = land.box;
  const toPercent = (v, size) => (v / size) * SPAN;
  light.uLandBox.value.set(
    toPercent(x, sheet.width) - MARGIN, toPercent(y, sheet.height) - MARGIN, toPercent(w, sheet.width), toPercent(h, sheet.height)
  );

  addMist(plan.mist, light, addMesh, disposables);

  // What is left is the sky. Its clouds drift, hardly noticeable.
  const texture = finish(new THREE.CanvasTexture(sheet), anisotropy);
  disposables.push(texture);
  const uniforms = {
    ...light,
    uPaint: { value: texture },
    uFlow: { value: new THREE.Vector2(0.016, -0.001) },
    uSpeed: { value: 0.022 },
    uGlint: { value: 0 },
    uHaze: { value: 0.12 },
  };
  const box = { x: 0, y: 0, w: sheet.width, h: sheet.height };
  const material = new THREE.ShaderMaterial({ ...PAINTED, uniforms, vertexShader: FLOW_VERTEX, fragmentShader: FLOW_FRAGMENT });
  addMesh(createGrid(box, sheet, 1, 1, (x, y) => skyPoint((x - 50) * 1.12 + 50, (y - 50) * 1.12 + 50)), material, 0);
  return disposables;
}
