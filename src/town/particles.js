import * as THREE from 'three';
import { MAYA, WHITE, drawBird, drawEagle } from './birds.js';
import { createCanvas } from './fill.js';
import { PAINTED } from './layers.js';

// Small loose things: smoke, dust, sparks, petals, leaves, stars, fog, and the birds. One draw call per group.

export const CELL = {
  puff: 0, spark: 1, petal: 2, wisp: 3, birdSit: 4, birdUp: 5, birdDown: 6, leaf: 7, blossom: 8, star: 9, streak: 10,
  gull: 11, eagle: 12, whiteSit: 13, whiteUp: 14, whiteDown: 15,
};
const CELLS = 4; // per side of the sheet
const SIZE = 128;
const INK = '#2b1a12';

function drawPuff(ctx, cx, cy, radius, alpha) {
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  glow.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
  glow.addColorStop(0.5, `rgba(255, 255, 255, ${alpha * 0.42})`);
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

/** A bird that soars far away, seen from the front, in one or two soft washes: at that size ink lines would be all. */
function drawSoaring(ctx, { back, belly, tips, fingers }) {
  const wash = (color, draw) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    draw();
    ctx.fill();
  };
  for (const side of [-1, 1]) {
    const at = (x) => 64 + side * x;
    wash(back, () => {
      ctx.moveTo(at(0), 58);
      ctx.quadraticCurveTo(at(20), 34, at(38), 42);
      ctx.quadraticCurveTo(at(52), 46, at(61), 58);
      for (let i = 1; i <= fingers; i++) {
        ctx.lineTo(at(61 - i * 5), 57 + i);
        ctx.lineTo(at(60 - i * 6), 62 + i * 2);
      }
      ctx.quadraticCurveTo(at(30), 60, at(0), 78);
    });
    wash(tips, () => {
      ctx.moveTo(at(48), 46);
      ctx.quadraticCurveTo(at(56), 49, at(61), 58);
      ctx.lineTo(at(50), 60);
    });
  }
  wash(back, () => {
    ctx.moveTo(58, 74);
    ctx.lineTo(53, 96);
    ctx.quadraticCurveTo(64, 101, 75, 96);
    ctx.lineTo(70, 74);
  });
  wash(back, () => ctx.ellipse(64, 66, 9, 16, 0, 0, 7));
  wash(belly, () => ctx.ellipse(64, 69, 6.5, 12, 0, 0, 7));
}

function drawLeaf(ctx) {
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(16, 84);
  ctx.quadraticCurveTo(28, 34, 112, 40);
  ctx.quadraticCurveTo(84, 104, 16, 84);
  ctx.fill();
  ctx.strokeStyle = 'rgba(70, 35, 20, 0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(8, 92);
  ctx.quadraticCurveTo(50, 72, 100, 46);
  ctx.stroke();
}

function drawBlossom(ctx) {
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate((i / 5) * Math.PI * 2);
    ctx.fillStyle = i % 2 ? '#f4f0f4' : '#fff';
    ctx.beginPath();
    ctx.ellipse(0, -30, 19, 25, 0, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#e8b84a';
  ctx.beginPath();
  ctx.arc(64, 64, 9, 0, 7);
  ctx.fill();
}

/** A soft point of light with four faint rays, like the stars in the paintings. */
function drawStar(ctx) {
  drawPuff(ctx, 64, 64, 34, 0.35);
  drawPuff(ctx, 64, 64, 13, 1);
  for (const [wide, high] of [[1, 0.075], [0.075, 1]]) {
    ctx.save();
    ctx.translate(64, 64);
    ctx.scale(wide, high);
    drawPuff(ctx, 0, 0, 60, 0.8);
    ctx.restore();
  }
}

function drawStreak(ctx) {
  const tail = ctx.createLinearGradient(4, 0, 118, 0);
  tail.addColorStop(0, 'rgba(255, 255, 255, 0)');
  tail.addColorStop(1, 'rgba(255, 255, 255, 0.9)');
  ctx.fillStyle = tail;
  ctx.beginPath();
  ctx.moveTo(4, 64);
  ctx.lineTo(114, 62);
  ctx.arc(114, 64, 2, -1.6, 1.6);
  ctx.fill();
  drawPuff(ctx, 113, 64, 9, 0.9);
}

/** A flat bank of fog that thins out to both sides. */
function drawWisp(ctx) {
  for (let i = 0; i < 30; i++) {
    const angle = i * 2.4;
    const reach = Math.sqrt(i / 30);
    ctx.save();
    ctx.translate(64 + Math.cos(angle) * reach * 38, 64 + Math.sin(angle) * reach * 30);
    ctx.scale(1, 1.25);
    drawPuff(ctx, 0, 0, 25 - reach * 5, 0.17);
    ctx.restore();
  }
}

let cachedParticleCanvas = null;

function paintSheet() {
  if (!cachedParticleCanvas) {
    const canvas = createCanvas(SIZE * CELLS);
    const ctx = canvas.getContext('2d');
    const paint = (cell, draw) => {
      ctx.save();
      ctx.translate((cell % CELLS) * SIZE, Math.floor(cell / CELLS) * SIZE);
      ctx.beginPath();
      ctx.rect(1, 1, SIZE - 2, SIZE - 2);
      ctx.clip();
      draw();
      ctx.restore();
    };
    paint(CELL.puff, () => {
      for (const [x, y, r] of [[64, 64, 56], [46, 58, 34], [82, 56, 36], [58, 84, 34], [80, 80, 30]]) drawPuff(ctx, x, y, r, 0.42);
    });
    paint(CELL.spark, () => {
      drawPuff(ctx, 64, 64, 60, 0.5);
      drawPuff(ctx, 64, 64, 22, 1);
    });
    paint(CELL.petal, () => {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(64, 64, 46, 22, 0.5, 0, 7);
      ctx.fill();
    });
    paint(CELL.wisp, () => drawWisp(ctx));
    paint(CELL.leaf, () => drawLeaf(ctx));
    paint(CELL.blossom, () => drawBlossom(ctx));
    paint(CELL.star, () => drawStar(ctx));
    paint(CELL.streak, () => drawStreak(ctx));
    paint(CELL.gull, () => drawSoaring(ctx, { back: '#cfd0d6', belly: '#fbf8f2', tips: '#6a6672', fingers: 0 }));
    paint(CELL.eagle, () => drawEagle(ctx));
    for (const [colors, sit, up, down] of [
      [MAYA, CELL.birdSit, CELL.birdUp, CELL.birdDown],
      [WHITE, CELL.whiteSit, CELL.whiteUp, CELL.whiteDown],
    ]) {
      paint(sit, () => drawBird(ctx, 0, colors));
      paint(up, () => drawBird(ctx, 1, colors));
      paint(down, () => drawBird(ctx, -0.62, colors));
    }
    cachedParticleCanvas = canvas;
  }
  const texture = new THREE.CanvasTexture(cachedParticleCanvas);
  texture.premultiplyAlpha = true;
  texture.flipY = false;
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

const VERTEX = /* glsl */ `
  attribute vec4 place;   // where in space, opacity
  attribute vec4 shape;   // size (negative: mirrored), spin, height compared to width (negative: upside down), cell
  attribute vec4 tint;    // colour, share of light instead of paint
  uniform float uPixels;  // pixels per unit, one unit before the eye
  varying vec2 vSheet;
  varying vec4 vTint;
  varying float vAlpha;
  varying float vDetail;
  void main() {
    vTint = tint;
    vAlpha = place.w;
    vec4 view = viewMatrix * vec4(place.xyz, 1.0);
    float pixels = uPixels / -view.z;
    float size = max(abs(shape.x), 1.5 / pixels);
    // Small pictures come from smaller copies of the sheet, but never so small that neighbours run into each other.
    vDetail = clamp(log2(${SIZE}.0 / (size * pixels)), 0.0, 3.5);
    vec2 cell = vec2(mod(shape.w, ${CELLS}.0), floor(shape.w / ${CELLS}.0));
    vSheet = (cell + vec2(position.x, -position.y) * 0.984 + 0.5) / ${CELLS}.0;
    vec2 arm = position.xy * vec2(1.0, shape.z) * size;
    float s = sin(shape.y), c = cos(shape.y);
    arm = vec2(c * arm.x - s * arm.y, s * arm.x + c * arm.y);
    view.xy += arm * vec2(shape.x < 0.0 ? -1.0 : 1.0, 1.0);
    gl_Position = place.w > 0.0 ? projectionMatrix * view : vec4(0.0, 0.0, 2.0, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uSheet;
  uniform vec3 uAir; // the light of the hour; what shines by itself does without it
  varying vec2 vSheet;
  varying vec4 vTint;
  varying float vAlpha;
  varying float vDetail;
  void main() {
    vec4 paint = textureLod(uSheet, vSheet, vDetail) * vAlpha;
    gl_FragColor = vec4(paint.rgb * vTint.rgb * mix(uAir, vec3(1.0), vTint.a), paint.a * (1.0 - vTint.a));
  }
`;

export class ParticleKit {
  /** `light` holds the uniforms the whole town shares. */
  constructor(light) {
    this.sheet = paintSheet();
    this.pixels = { value: 1 };
    this.card = new THREE.PlaneGeometry(1, 1);
    this.material = new THREE.ShaderMaterial({
      ...PAINTED,
      uniforms: { uSheet: { value: this.sheet }, uPixels: this.pixels, uAir: light.uAir },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
    });
    this.groups = [];
  }

  createGroup(scene, count, order) {
    const group = new ParticleGroup(this.card, this.material, count);
    group.points.renderOrder = order;
    scene.add(group.points);
    this.groups.push(group);
    return group;
  }

  dispose() {
    this.sheet.dispose();
    this.card.dispose();
    this.material.dispose();
    for (const group of this.groups) group.points.geometry.dispose();
  }
}

/** A fixed number of small pictures that always face the viewer. All of them are hidden at first. */
class ParticleGroup {
  constructor(card, material, count) {
    this.count = count;
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = card.index;
    geometry.setAttribute('position', card.attributes.position);
    geometry.instanceCount = count;
    for (const name of ['place', 'shape', 'tint']) {
      this[name] = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, this[name]);
    }
    this.points = new THREE.Mesh(geometry, material);
    this.points.frustumCulled = false;
    this.level = 1;
  }

  /** How visible the whole group is, 0..1: birds sleep at night, stars wait for it. */
  setLevel(level) {
    this.level = level;
    this.points.visible = level > 0.01;
  }

  /** What particle `i` looks like. `light` 1 adds its colour like a flame, 0 paints it. */
  dress(i, cell, [r, g, b], light = 0) {
    this.shape.setW(i, cell);
    this.tint.setXYZW(i, r, g, b, light);
    this.tint.needsUpdate = true;
  }

  /** Where it is right now. `stretch`: its height compared to its width. */
  move(i, x, y, z, alpha, size, spin = 0, stretch = 1) {
    this.place.setXYZW(i, x, y, z, alpha * this.level);
    this.shape.setXYZ(i, size, spin, stretch);
  }

  /** Both at once, for particles that change their picture all the time. */
  put(i, [x, y, z], color, alpha, size, cell, spin = 0, light = 0) {
    this.dress(i, cell, color, light);
    this.move(i, x, y, z, alpha, size, spin);
  }

  hide(i) {
    this.place.setW(i, 0);
  }

  commit() {
    this.place.needsUpdate = true;
    this.shape.needsUpdate = true;
  }
}
