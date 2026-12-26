import * as THREE from 'three';
import { prefersReducedMotion } from '../settings.js';
import { createCanvas } from './fill.js';
import { spotOf } from './lamplight.js';
import { LAND, floatOf } from './layers.js';
import { UP, groundPoint, uprightPoint } from './perspective.js';
import { GLASS_MARGIN, findGlass } from './windowGlass.js';
import { WIND } from './wind.js';

// What shines in a town: lit windows, lanterns, hearths, crystals, and flames that move over painted fires.
//
// `windows` in the town's scene: [{
//   x, y, w, h  the middle and the size of the painted pane or lamp, in percent; lamps may leave out `w` and `h`
//   base        the `base` of the house or post it belongs to
//   wall        the `base` of a wall with a `foot` line; `base` is then the ground right below the window
//   slope       of a window in such a wall: how much lower its right edge is than its left one, in percent
//   kind        'window' (default) a warm room, now and then somebody walks past the lamp
//               'lantern' round, breathes slowly     'hearth' round, flickers     'crystal' cool, a gleam climbs in it
//   color       [r, g, b]
//   glow        strength, 1
//   reach       how far it shines around itself, in units (somebody is 5.4 units tall)
//   glass       [x, y, w, h] of the painted glass of a lamp that somebody lights (lampRound.js), if it is not the box above
//   on          name of the floating thing it hangs on, to go up and down with it
//   pool        radius of the light it throws on the ground below, in units; none if left out. A street lamp has 8
//   shine       how far it lights whatever is around it after dark, in units, if not as far as others of its kind: for a
//               lamp on a high post, whose light would end above everybody's head
//   late        true: dark on a painting of the evening, and lit only at night
// }]
// Fires with real flames are not windows: see `air.fires` in townAir.js, which bring their glow and pool along.
//
// Whatever shines also takes away from the picture's alpha, which nothing else uses: that is how lens.js knows where
// the light is, and lets only that bloom.

const KINDS = {
  window: { id: 0, color: [1, 0.66, 0.26], reach: 1.6 },
  lantern: { id: 1, color: [1, 0.72, 0.34], reach: 3.4 },
  hearth: { id: 2, color: [1, 0.5, 0.18], reach: 3.6 },
  crystal: { id: 3, color: [0.42, 0.9, 1], reach: 6 },
  pane: { id: 4, color: [1, 0.95, 0.8], reach: 1.6 }, // the window of a room, seen from inside: the day shines through it
};
const DEFAULT_SIZE = 1.2; // of a lantern, percent of the painting
const POOL_STRENGTH = 0.24; // how much brighter the ground is in the middle of a pool

const SHINING = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.CustomBlending,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
};

// How bright a light is at this moment. `kind` as in KINDS; uUnrest is small for players who asked for less motion.
const BEAT = /* glsl */ `
  uniform float uUnrest;
  float beatOf(float kind, float seed, float time) {
    if (kind > 3.5) kind = 0.0;
    if (kind > 2.5) return 0.82 + 0.18 * sin(time * 0.8 + seed);
    if (kind > 1.5) {
      float flicker = sin(time * 5.3 + seed) * 0.4 + sin(time * 8.9 + seed * 2.3) * 0.35 + sin(time * 13.7 + seed * 4.1) * 0.25;
      return 0.86 + uUnrest * flicker * 0.14;
    }
    if (kind > 0.5) return 0.9 + 0.1 * sin(time * 1.1 + seed) * (0.7 + 0.3 * sin(time * 0.43 + seed * 3.0));
    return 0.95 + 0.05 * sin(time * 0.7 + seed);
  }
`;

// How strongly a light shines at this hour. Lamps are lit one after the other: each waits for its own moment.
// `kindled` is 1, or how brightly somebody has lit this one: see LampSwitch and lampRound.js.
const LIT = /* glsl */ `
  attribute float kindled;
  attribute float late; // 1 for what is lit only where uWindows is above 1, at night
  uniform float uWindows;
  uniform float uDaylight;
  float litAt(float seed, float kind) {
    if (kind > 3.5) return uDaylight;
    float turn = fract(seed * 0.618);
    vec2 lit = mix(vec2(0.0, 0.4) + turn * 0.6, vec2(1.0, 1.2) + turn * 0.12, late);
    return kindled * uWindows * smoothstep(lit.x, lit.y, uWindows);
  }
`;

// A lamp on a floating thing goes up and down with it, as in MOVED of layerShaders.js.
const FLOATING = /* glsl */ `
  attribute vec3 floats; // height, speed, seed
  uniform float uFloatTime;
  vec3 floating(vec3 p) {
    return vec3(p.x, p.y + floats.x * sin(uFloatTime * floats.y + floats.z), p.z);
  }
`;

const GLOW_VERTEX = /* glsl */ `
  attribute vec4 lamp; // place on the card, seed, kind
  attribute vec4 pane; // half its size, how far it shines, strength
  attribute vec3 tint;
  uniform float uTime;
  ${LIT}
  varying vec4 vLamp;
  varying vec4 vPane;
  varying vec3 vTint;
  ${BEAT}
  ${FLOATING}
  void main() {
    vLamp = lamp;
    vPane = pane;
    vTint = tint * beatOf(lamp.w, lamp.z, uTime) * pane.w * litAt(lamp.z, lamp.w);
    gl_Position = projectionMatrix * viewMatrix * vec4(floating(position), 1.0);
  }
`;

const GLOW_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec4 vLamp;
  varying vec4 vPane;
  varying vec3 vTint;
  void main() {
    vec2 p = vLamp.xy;
    float kind = vLamp.w > 3.5 ? 0.0 : vLamp.w; // a pane looks like a window
    float small = min(vPane.x, vPane.y);
    // Windows are panes with soft corners; the other lights are round.
    float corner = small * (kind < 0.5 ? 0.25 : 1.0);
    vec2 q = abs(p) - vPane.xy + corner;
    float away = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
    float inside = smoothstep(small * 0.35, -small * 0.45, away);
    float halo = pow(max(0.0, 1.0 - max(away, 0.0) / vPane.z), 3.0);
    float glass;
    if (kind < 0.5) {
      // The lamp in the room stands low, and now and then somebody walks past it.
      vec2 room = p / vPane.xy;
      float person = fract(uTime * 0.045 + vLamp.z * 0.37) * 14.0 - 3.0;
      glass = (0.42 - 0.16 * room.y - 0.1 * room.x * room.x) * (1.0 - 0.45 * exp(-pow(room.x - person, 2.0) * 3.0));
      halo *= 0.3;
    } else if (kind < 1.5) {
      glass = 0.36;
      halo *= 0.42;
    } else if (kind < 2.5) {
      glass = 0.42;
      halo *= 0.48;
    } else {
      // A gleam climbs through the crystal.
      float gleam = fract(uTime * 0.11 + vLamp.z) * 3.6 - 1.8;
      glass = 0.07 + 0.26 * exp(-pow((p.y + p.x * 0.5) / vPane.y - gleam, 2.0) * 9.0);
      halo *= 0.3;
    }
    vec3 light = vTint * max(inside * glass, 0.0) + vTint * halo;
    gl_FragColor = vec4(light, inside * glass * 1.3 + halo * 0.25);
  }
`;

// In most paintings the lamps already burn. The glass of one that nobody has lit yet is dulled, or it would look lit.
const UNLIT_VERTEX = /* glsl */ `
  attribute vec2 glass; // -1..1 from edge to edge
  attribute float kindled;
  uniform float uWindows;
  varying vec2 vGlass;
  varying float vDark;
  ${FLOATING}
  void main() {
    vGlass = glass;
    vDark = clamp(1.0 - kindled, 0.0, 1.0) * uWindows;
    gl_Position = projectionMatrix * viewMatrix * vec4(floating(position), 1.0);
  }
`;

const UNLIT_FRAGMENT = /* glsl */ `
  varying vec2 vGlass;
  varying float vDark;
  void main() {
    vec2 square = vGlass * vGlass;
    float glass = 1.0 - smoothstep(0.85, 1.25, sqrt(length(square))); // a box with round corners
    gl_FragColor = vec4(mix(vec3(1.0), vec3(0.46, 0.48, 0.64), glass * vDark), 1.0);
  }
`;

const POOL_VERTEX = /* glsl */ `
  attribute vec4 lamp; // place on the ground, seed, kind
  attribute vec3 tint;
  uniform float uTime;
  ${LIT}
  varying vec2 vAway;
  varying vec2 vGround;
  varying vec3 vTint;
  ${BEAT}
  void main() {
    vAway = lamp.xy;
    vGround = position.xz;
    vTint = tint * beatOf(lamp.w, lamp.z, uTime) * litAt(lamp.z, lamp.w);
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

const POOL_FRAGMENT = /* glsl */ `
  ${LAND}
  varying vec2 vAway;
  varying vec2 vGround;
  varying vec3 vTint;
  void main() {
    float fade = max(0.0, 1.0 - length(vAway));
    gl_FragColor = vec4(vTint * fade * fade * (3.0 - 2.0 * fade) * landAt(vGround), 0.0);
  }
`;

// After dark the glass of a room's window shows the night: it is multiplied with the colour of the hour. Which part of the
// painted window is glass, and not a bar or the wall around it, says a picture made by windowGlass.js.
const PANE_VERTEX = /* glsl */ `
  attribute vec2 place; // on the painting, 0..1
  varying vec2 vPlace;
  void main() {
    vPlace = place;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

const PANE_FRAGMENT = /* glsl */ `
  uniform vec3 uPane;
  uniform sampler2D uGlass;
  varying vec2 vPlace;
  void main() {
    gl_FragColor = vec4(mix(vec3(1.0), uPane, texture2D(uGlass, vPlace).a), 1.0);
  }
`;

/** Lets single lamps of a town burn brighter, darker or not at all, besides what the hour does with all of them. */
export class LampSwitch {
  constructor() {
    this.cards = new Map(); // spotOf(lamp) -> [{ attribute, first }], its glow and the pool of light on the ground
    this.veils = []; // what dulls the painted light of lamps that are out, drawn only while there are any
    this.out = new Set();
  }

  /** `geometry` has one card for each of the lamps, in this order. */
  connect(geometry, lamps) {
    const attribute = geometry.getAttribute('kindled');
    lamps.forEach((lamp, i) => {
      const spot = spotOf(lamp);
      this.cards.set(spot, [...(this.cards.get(spot) ?? []), { attribute, first: i * 4 }]);
    });
  }

  /** `share`: 0 dark, 1 as bright as this hour has it. */
  set(lamp, share) {
    const spot = spotOf(lamp);
    for (const { attribute, first } of this.cards.get(spot) ?? []) {
      for (let k = 0; k < 4; k++) attribute.setX(first + k, share);
      attribute.needsUpdate = true;
    }
    if (share < 1) this.out.add(spot);
    else this.out.delete(spot);
    for (const veil of this.veils) veil.visible = this.out.size > 0;
  }
}

/** Cards in space that share one draw call. `cards`: [{ corners: [[x, y, z], ...], [attribute]: (cx, cy) => [...] }] */
function buildCards(cards, attributes) {
  const geometry = new THREE.BufferGeometry();
  const index = cards.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((k) => k + i * 4));
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [name, size] of Object.entries(attributes)) {
    const values = cards.flatMap((card) => corners.flatMap(([cx, cy]) => card[name](cx, cy)));
    geometry.setAttribute(name, new THREE.Float32BufferAttribute(values, size));
  }
  geometry.setIndex(index);
  return geometry;
}

function showCards(scene, geometry, material, order) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  scene.add(mesh);
  return mesh;
}

/** The same for cards that always show. Returns the geometry, which has to be disposed of. */
function addCards(scene, geometry, material, order) {
  showCards(scene, geometry, material, order);
  return geometry;
}

/** Groups things by their base, so that everything at one depth is drawn at once and hidden by whoever stands before it. */
function groupByBase(things) {
  const groups = new Map();
  for (const thing of things) {
    const base = thing.wall ?? thing.base;
    groups.set(base, [...(groups.get(base) ?? []), thing]);
  }
  return groups;
}

/** Half the size of a painted box in units of space, as it looks from the front. */
function measure(x, y, w, h, base) {
  const [left] = uprightPoint(x - w / 2, y, base);
  const [right] = uprightPoint(x + w / 2, y, base);
  const high = uprightPoint(x, y - h / 2, base)[1] - uprightPoint(x, y + h / 2, base)[1];
  return [(right - left) / 2, (high * UP[1]) / 2];
}

/** How far a card in a slanting wall rises per unit to the right. */
const getLean = ({ h, slope = 0 }, [wide, high]) => (slope ? -(slope / h) * (high / wide) : 0);

/** The glass of the windows in a room, see PANE_FRAGMENT. `image` is the address of the room's painting. */
function addPanes(scene, panes, light, image) {
  if (panes.length === 0) return [];
  const glass = new THREE.CanvasTexture(createCanvas(1, 1)); // none, until the painting is there
  glass.flipY = false;
  const painting = new Image();
  painting.src = image;
  painting.decode().then(() => {
    glass.dispose();
    glass.image = findGlass(painting, panes);
    glass.needsUpdate = true;
  }, () => {});
  const material = new THREE.ShaderMaterial({
    ...SHINING, uniforms: { ...light, uGlass: { value: glass } }, vertexShader: PANE_VERTEX, fragmentShader: PANE_FRAGMENT,
    blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendDstAlpha: THREE.OneFactor,
  });
  const disposables = [material, glass];
  for (const [base, group] of groupByBase(panes)) {
    const cards = group.map(({ x, y, w, h, base: foot }) => {
      const place = (cx, cy) => [x + (cx * w * GLASS_MARGIN) / 2, y - (cy * h * GLASS_MARGIN) / 2];
      return {
        position: (cx, cy) => uprightPoint(...place(cx, cy), foot),
        place: (cx, cy) => place(cx, cy).map((v) => v / 100),
      };
    });
    disposables.push(addCards(scene, buildCards(cards, { position: 3, place: 2 }), material, base + 0.04));
  }
  return disposables;
}

/**
 * Lights of a scene (`windows` in data/townScenes.js). For a room, `room` is the address of its painting. `lampSwitch` gets
 * hold of all of them. `things` are those of the scene, for lights that hang on one. Returns what has to be disposed of.
 */
export function addWindows(scene, windows = [], light, { room = null, lampSwitch = null, things = [] } = {}) {
  if (room) windows = windows.map((lamp) => ({ ...lamp, kind: (lamp.kind ?? 'window') === 'window' ? 'pane' : lamp.kind }));
  const isStill = prefersReducedMotion();
  const uniforms = { ...light, uUnrest: { value: isStill ? 0.15 : 1 }, uFloatTime: isStill ? { value: 0 } : light.uTime };
  // Light over paint like on a photograph exposed twice: it never burns out.
  const material = new THREE.ShaderMaterial({
    ...SHINING, uniforms, vertexShader: GLOW_VERTEX, fragmentShader: GLOW_FRAGMENT,
    blendSrc: THREE.OneMinusDstColorFactor, blendDst: THREE.OneFactor,
  });
  const unlit = new THREE.ShaderMaterial({
    ...SHINING, uniforms, vertexShader: UNLIT_VERTEX, fragmentShader: UNLIT_FRAGMENT,
    blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendDstAlpha: THREE.OneFactor,
  });
  const disposables = [material, unlit];
  for (const [base, group] of groupByBase(windows)) {
    const cards = group.map((lamp, i) => {
      const { x, y, w = DEFAULT_SIZE, h = w * 1.78, kind = 'window', glow = 1 } = lamp;
      const { id, color, reach } = KINDS[kind];
      const [middleX, middleY, z] = uprightPoint(x, y, lamp.base);
      const half = measure(x, y, w, h, lamp.base);
      const lean = getLean(lamp, half);
      const far = (lamp.reach ?? reach) * glow ** 0.5;
      const [wide, high] = [half[0] + far, half[1] + far];
      const [glassX, glassY, glassWide, glassHigh] = lamp.glass ?? [x, y, w, h];
      const [paneX, paneY] = uprightPoint(glassX, glassY, lamp.base);
      const floats = floatOf(things, lamp.on);
      const paneHalf = measure(glassX, glassY, glassWide, glassHigh, lamp.base);
      return {
        position: (cx, cy) => [middleX + cx * wide, middleY + (cy * high + cx * wide * lean) / UP[1], z],
        lamp: (cx, cy) => [cx * wide, cy * high, i * 2.7 + x, id],
        pane: () => [...half, far, glow],
        tint: () => lamp.color ?? color,
        glass: (cx, cy) => [(cx * wide + middleX - paneX) / paneHalf[0], (cy * high + (middleY - paneY) * UP[1]) / paneHalf[1]],
        floats: () => floats,
        kindled: () => [1],
        late: () => [lamp.late ? 1 : 0],
      };
    });
    const geometry = buildCards(cards, { position: 3, lamp: 4, pane: 4, tint: 3, glass: 2, floats: 3, kindled: 1, late: 1 });
    if (lampSwitch) {
      lampSwitch.connect(geometry, group);
      const veil = showCards(scene, geometry, unlit, base + 0.04);
      veil.visible = false;
      lampSwitch.veils.push(veil);
    }
    disposables.push(addCards(scene, geometry, material, base + 0.05));
  }
  const panes = windows.filter(({ kind }) => kind === 'pane');
  return [...disposables, ...addPanes(scene, panes, light, room), ...addPools(scene, windows.filter(({ pool }) => pool > 0), uniforms, lampSwitch)];
}

/** The light that lamps and fires throw on the ground around them. */
function addPools(scene, lamps, uniforms, lampSwitch) {
  if (lamps.length === 0) return [];
  const cards = lamps.map(({ x, y, base, pool, kind = 'window', color = KINDS[kind].color, glow = 1, late = false }, i) => {
    const [middle] = uprightPoint(x, y, base);
    const z = groundPoint(50, base)[2] + pool * 0.12;
    return {
      position: (cx, cy) => [middle + cx * pool, 0, z - cy * pool],
      lamp: (cx, cy) => [cx, cy, i * 2.7 + x, KINDS[kind].id],
      tint: () => color.map((c) => c * glow * POOL_STRENGTH),
      kindled: () => [1],
      late: () => [late ? 1 : 0],
    };
  });
  // The paint of the ground itself gets brighter, so every stone stays visible.
  const material = new THREE.ShaderMaterial({
    ...SHINING, uniforms, vertexShader: POOL_VERTEX, fragmentShader: POOL_FRAGMENT,
    blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor,
  });
  const geometry = buildCards(cards, { position: 3, lamp: 4, tint: 3, kindled: 1, late: 1 });
  lampSwitch?.connect(geometry, lamps);
  return [material, addCards(scene, geometry, material, 3.2)];
}

const FLAME_VERTEX = /* glsl */ `
  attribute vec3 flame; // place on the card (x in half widths, y in heights), seed
  uniform float uTime;
  varying vec3 vFlame;
  varying float vLean;
  ${WIND}
  void main() {
    vFlame = flame;
    vLean = windAt(position.x, uTime);
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

// Tongues of fire in the colours of the paintings: deep orange, amber and a pale heart, with soft wet edges.
const FLAME_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uUnrest;
  varying vec3 vFlame;
  varying float vLean;
  float hash(vec2 p) {
    vec3 q = fract(p.xyx * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }
  // One tongue that grows from \`foot\`: above 0 inside of it, about 1 in its middle.
  float tongue(vec2 p, float foot, float high, float wide, float seed, float t) {
    high *= 0.86 + 0.2 * noise(vec2(t * 1.3, seed));
    float up = p.y / high;
    float bend = (noise(vec2(up * 1.4 - t * 1.25, seed + 7.0)) - 0.5) * 1.3 + (noise(vec2(up * 3.4 - t * 2.4, seed)) - 0.5) * 0.5;
    float across = (p.x - foot - (bend + vLean * 0.4) * up * up) / wide;
    return 2.1 * sqrt(clamp(up + 0.12, 0.0, 1.0)) * max(0.0, 1.0 - up) - abs(across);
  }
  void main() {
    vec2 p = vFlame.xy;
    float seed = vFlame.z;
    float t = uTime * mix(0.2, 1.0, uUnrest) + seed * 3.7;
    float heat = tongue(p, 0.02, 1.0, 0.72, seed, t);
    heat = max(heat, tongue(p, -0.42, 0.66, 0.5, seed + 3.1, t * 1.13));
    heat = max(heat, tongue(p, 0.44, 0.58, 0.5, seed + 5.7, t * 0.94));
    // Gaps climb faster than the flame and tear its edges and tips.
    float gaps = noise(vec2(p.x * 2.6 + seed, p.y * 3.0 - t * 2.9)) * 0.65 + noise(vec2(p.x * 6.0, p.y * 6.5 - t * 4.2)) * 0.35;
    heat -= gaps * (0.12 + 0.62 * clamp(p.y, 0.0, 1.0));
    float cover = smoothstep(0.0, 0.3, heat) * smoothstep(-0.1, 0.08, p.y);
    float heart = heat - p.y * 0.75;
    vec3 color = mix(vec3(0.87, 0.33, 0.1), vec3(0.98, 0.54, 0.15), smoothstep(0.08, 0.36, heat));
    color = mix(color, vec3(1.0, 0.78, 0.32), smoothstep(0.14, 0.44, heart));
    color = mix(color, vec3(1.0, 0.93, 0.68), smoothstep(0.42, 0.78, heart));
    cover *= 0.94 - 0.4 * clamp(p.y, 0.0, 1.0);
    gl_FragColor = vec4(color * cover, cover * 0.88);
  }
`;

/** Living flames over painted fires: `x`, `y` is the foot of the painted flame, `size` its height, `w` its width. */
export function addFlames(scene, fires, light) {
  const uniforms = { ...light, uUnrest: { value: prefersReducedMotion() ? 0.15 : 1 } };
  const material = new THREE.ShaderMaterial({
    ...SHINING, uniforms, vertexShader: FLAME_VERTEX, fragmentShader: FLAME_FRAGMENT,
    blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const disposables = [material];
  for (const [base, group] of groupByBase(fires)) {
    const cards = group.map(({ x, y, w, size }, i) => {
      const foot = uprightPoint(x, y, base);
      const [half, halfHigh] = measure(x, y - size / 2, w, size, base);
      const high = (halfHigh * 2) / UP[1];
      return {
        position: (cx, cy) => [foot[0] + cx * half * 1.9, foot[1] + (cy < 0 ? -0.1 : 1.25) * high, foot[2]],
        flame: (cx, cy) => [cx * 1.9, cy < 0 ? -0.1 : 1.25, i * 5.3 + x],
      };
    });
    disposables.push(addCards(scene, buildCards(cards, { position: 3, flame: 3 }), material, base + 0.06));
  }
  return disposables;
}
