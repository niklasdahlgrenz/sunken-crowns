import * as THREE from 'three';
import { createCanvas } from './fill.js';
import { PAINTED } from './layers.js';

// Small loose things: smoke, dust, sparks, petals, spray, and the birds. One draw call per group.

export const CELL = { puff: 0, spark: 1, petal: 2, birdSit: 4, birdUp: 5, birdDown: 6, bank: 3 };
const CELLS = 4; // per side of the sheet
const SIZE = 128;

function drawPuff(ctx, cx, cy, radius, alpha) {
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  glow.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
  glow.addColorStop(0.5, `rgba(255, 255, 255, ${alpha * 0.42})`);
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

/** A little brown maya, the rice bird of the terraces, in the ink and wash of the painting. */
function drawBird(ctx, wing) {
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#2b1a12';
  const shape = (color, draw) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    draw();
    ctx.fill();
    ctx.stroke();
  };
  if (wing !== 0) {
    shape('#6b3f22', () => {
      ctx.moveTo(70, 66);
      ctx.quadraticCurveTo(52, 66 - wing * 34, 26, 66 - wing * 52);
      ctx.quadraticCurveTo(34, 66 - wing * 14, 48, 72);
    });
  }
  shape('#7d4b28', () => {
    ctx.moveTo(38, 74);
    ctx.lineTo(12, 80);
    ctx.lineTo(16, 88);
    ctx.lineTo(44, 86);
  });
  shape('#a5683a', () => ctx.ellipse(62, 76, 27, 18, -0.16, 0, 7));
  shape('#5a3018', () => ctx.arc(87, 60, 13, 0, 7));
  shape('#d9a441', () => {
    ctx.moveTo(98, 56);
    ctx.lineTo(111, 62);
    ctx.lineTo(98, 66);
  });
  ctx.fillStyle = '#f0ddbb';
  ctx.beginPath();
  ctx.ellipse(66, 84, 17, 7, -0.1, 0, 7);
  ctx.fill();
  ctx.fillStyle = '#120b08';
  ctx.beginPath();
  ctx.arc(90, 57, 2.6, 0, 7);
  ctx.fill();
  if (wing === 0) {
    shape('#7d4b28', () => ctx.ellipse(54, 73, 18, 9, 0.12, 0, 7));
    ctx.beginPath();
    ctx.moveTo(60, 93);
    ctx.lineTo(58, 104);
    ctx.moveTo(69, 93);
    ctx.lineTo(70, 104);
    ctx.stroke();
  } else {
    shape('#8b5530', () => {
      ctx.moveTo(74, 70);
      ctx.quadraticCurveTo(72, 70 - wing * 40, 48, 68 - wing * 58);
      ctx.quadraticCurveTo(46, 68 - wing * 18, 52, 78);
    });
  }
}

function paintSheet() {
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
  paint(CELL.bank, () => {
    for (let i = 0; i < 26; i++) {
      const angle = i * 2.4;
      const reach = Math.sqrt(i / 26) * 34;
      drawPuff(ctx, 64 + Math.cos(angle) * reach, 68 + Math.sin(angle) * reach * 0.55, 26 - i * 0.3, 0.3);
    }
  });
  paint(CELL.birdSit, () => drawBird(ctx, 0));
  paint(CELL.birdUp, () => drawBird(ctx, 1));
  paint(CELL.birdDown, () => drawBird(ctx, -0.62));
  const texture = new THREE.CanvasTexture(canvas);
  texture.premultiplyAlpha = true;
  texture.flipY = false;
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

const VERTEX = /* glsl */ `
  attribute vec4 tint;
  attribute vec4 look;    // size (negative: mirrored), cell, spin, share of light instead of paint
  uniform float uPixels;  // pixels per unit, one unit before the eye
  varying vec4 vTint;
  varying vec4 vLook;
  void main() {
    vTint = tint;
    vLook = look;
    vec4 view = viewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = tint.a <= 0.0 ? 0.0 : max(1.5, abs(look.x) * uPixels / -view.z);
  }
`;

const FRAGMENT = /* glsl */ `
  uniform sampler2D uSheet;
  varying vec4 vTint;
  varying vec4 vLook;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    if (vLook.x < 0.0) p.x = -p.x;
    float s = sin(vLook.z), c = cos(vLook.z);
    p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    if (max(abs(p.x), abs(p.y)) > 0.492) discard;
    vec2 cell = vec2(mod(vLook.y, 4.0), floor(vLook.y / 4.0));
    vec4 paint = texture2D(uSheet, (cell + p + 0.5) / 4.0) * vTint.a;
    gl_FragColor = vec4(paint.rgb * vTint.rgb, paint.a * (1.0 - vLook.w));
  }
`;

export class ParticleKit {
  constructor() {
    this.sheet = paintSheet();
    this.pixels = { value: 1 };
    this.material = new THREE.ShaderMaterial({
      ...PAINTED,
      uniforms: { uSheet: { value: this.sheet }, uPixels: this.pixels },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
    });
    this.groups = [];
  }

  createGroup(scene, count, order) {
    const group = new ParticleGroup(this.material, count);
    group.points.renderOrder = order;
    scene.add(group.points);
    this.groups.push(group);
    return group;
  }

  dispose() {
    this.sheet.dispose();
    this.material.dispose();
    for (const group of this.groups) group.points.geometry.dispose();
  }
}

class ParticleGroup {
  constructor(material, count) {
    this.count = count;
    this.position = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    this.tint = new THREE.BufferAttribute(new Float32Array(count * 4), 4);
    this.look = new THREE.BufferAttribute(new Float32Array(count * 4), 4);
    const geometry = new THREE.BufferGeometry();
    for (const name of ['position', 'tint', 'look']) {
      this[name].setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute(name, this[name]);
    }
    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
  }

  /** Shows particle `i` at a point in space. `light` 1 adds its colour like a flame, 0 paints it. */
  put(i, [x, y, z], [r, g, b], alpha, size, cell, spin = 0, light = 0) {
    this.position.setXYZ(i, x, y, z);
    this.tint.setXYZW(i, r, g, b, alpha);
    this.look.setXYZW(i, size, cell, spin, light);
  }

  hide(i) {
    this.tint.setW(i, 0);
  }

  commit() {
    this.position.needsUpdate = true;
    this.tint.needsUpdate = true;
    this.look.needsUpdate = true;
  }
}
