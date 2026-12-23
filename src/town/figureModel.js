import * as THREE from 'three';
import { createCanvas, fillHoles, rasterize } from './fill.js';
import { LAND, PAINTED } from './layers.js';

// Turns one painted figure into a paper puppet: far leg, near leg, body and arm lie on one sheet of four cells, and a
// shader steps, swings and sways them. Nothing is repainted. Where a part covered another one, the picture below is
// filled in from around the gap, which shows only for a few pixels in the middle of a step.

const BODY = 0;
const FAR_LEG = 1;
const NEAR_LEG = 2;
const ARM = 3;
const CELLS = [[0, 0], [1, 0], [0, 1], [1, 1]]; // where each part lies on the sheet
const KINDS = { cloth: 0, hem: 1, hand: 2 };
const FOOT_LINE = 0.968; // every figure stands on this row of its picture

/** Moves the pixels under `mask` to a new picture. The rest keeps only what the part did not cover. */
function takePart(image, mask) {
  const part = new ImageData(new Uint8ClampedArray(image.data), image.width, image.height);
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] < 0.02) part.data[i * 4 + 3] = 0;
    image.data[i * 4 + 3] *= 1 - mask[i];
  }
  return part;
}

/** Lets a leg go on, darker, under the clothes, so that a step never opens a gap at the hem. */
function extendUnderClothes(leg, body) {
  const { width, height, data } = leg;
  const reach = Math.round(height * 0.13);
  for (let x = 0; x < width; x++) {
    let top = 0;
    while (top < height && data[(top * width + x) * 4 + 3] < 200) top++;
    const above = (top - 2) * width + x;
    if (top >= height - 4 || top < 3 || body.data[above * 4 + 3] < 120) continue; // free air above, such as a toe
    const from = ((top + 3) * width + x) * 4;
    for (let y = Math.max(0, top - reach); y < top + 2; y++) {
      const to = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) data[to + c] = data[from + c] * 0.66;
      data[to + 3] = 255;
    }
  }
}

function drawHammer(ctx, [x, y], size) {
  const unit = size / 100;
  ctx.save();
  ctx.translate(x * unit, y * unit);
  ctx.rotate(-0.5);
  ctx.lineWidth = 1.2 * unit;
  ctx.strokeStyle = '#23160e';
  ctx.fillStyle = '#7d5230';
  ctx.beginPath();
  ctx.rect(-15 * unit, -1.3 * unit, 17 * unit, 2.8 * unit);
  ctx.fill();
  ctx.stroke();
  const steel = ctx.createLinearGradient(0, -6 * unit, 0, 6 * unit);
  steel.addColorStop(0, '#d8dde2');
  steel.addColorStop(0.5, '#8a939d');
  steel.addColorStop(1, '#4a525c');
  ctx.fillStyle = steel;
  ctx.beginPath();
  ctx.roundRect(-20 * unit, -6 * unit, 7 * unit, 12 * unit, 1.4 * unit);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Lays the parts of `source` out on one sheet. */
function cutParts(source, rig) {
  const size = source.width;
  const copy = createCanvas(size);
  const copyCtx = copy.getContext('2d', { willReadFrequently: true });
  copyCtx.drawImage(source, 0, 0);
  const body = copyCtx.getImageData(0, 0, size, size);
  if (rig?.mend) {
    const mask = rasterize(rig.mend, size, size);
    fillHoles(body, (i) => mask[i] > 0.02);
  }
  const parts = [body, null, null, null];
  if (rig?.arm) {
    const mask = rasterize([rig.arm.cut], size, size);
    parts[ARM] = takePart(body, mask);
    fillHoles(body, (i) => mask[i] > 0.02);
  }
  rig?.legs.forEach(({ cut }, i) => {
    const leg = takePart(body, rasterize([cut], size, size));
    extendUnderClothes(leg, body);
    parts[FAR_LEG + i] = leg;
  });

  const sheet = createCanvas(size * 2);
  const ctx = sheet.getContext('2d');
  parts.forEach((part, i) => part && ctx.putImageData(part, CELLS[i][0] * size, CELLS[i][1] * size));
  if (rig?.arm?.holds) {
    ctx.globalCompositeOperation = 'destination-over'; // the hand closes over the handle
    ctx.translate(CELLS[ARM][0] * size, CELLS[ARM][1] * size);
    drawHammer(ctx, rig.arm.holds.at, size);
  }
  return sheet;
}

function createGeometry(rig) {
  const position = [];
  const uv = [];
  const part = [];
  const sway = [];
  const index = [];
  const sways = (rig?.sways || []).map(({ from, to, width }) => {
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dy);
    return { from, width, length, along: [dx / length, dy / length] };
  });
  const weigh = (x, y) =>
    [0, 1, 2, 3].map((i) => {
      if (!sways[i]) return 0;
      const { from, width, length, along } = sways[i];
      const [dx, dy] = [x - from[0], y - from[1]];
      const reach = THREE.MathUtils.smoothstep((dx * along[0] + dy * along[1]) / length, 0, 1);
      const aside = Math.abs(dy * along[0] - dx * along[1]) / width;
      return reach * (1 - THREE.MathUtils.smoothstep(aside, 0.45, 1));
    });
  const addPart = (id, [left, top, right, bottom], columns, rows) => {
    const start = position.length / 3;
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= columns; c++) {
        const x = left + ((right - left) * c) / columns;
        const y = top + ((bottom - top) * r) / rows;
        position.push(x / 100, y / 100, 0);
        uv.push((x / 100 + CELLS[id][0]) / 2, (y / 100 + CELLS[id][1]) / 2);
        part.push(id);
        sway.push(...(id === BODY ? weigh(x, y) : [0, 0, 0, 0]));
        if (r === rows || c === columns) continue;
        const i = start + r * (columns + 1) + c;
        index.push(i, i + columns + 1, i + 1, i + 1, i + columns + 1, i + columns + 2);
      }
    }
  };
  rig?.legs.forEach(({ cut }, i) => {
    const xs = cut.map(([x]) => x);
    const ys = cut.map(([, y]) => y);
    addPart(FAR_LEG + i, [Math.min(...xs), Math.max(0, Math.min(...ys) - 14), Math.max(...xs), 99.6], 8, 14);
  });
  addPart(BODY, [0.4, 0.4, 99.6, 99.6], 26, 26);
  if (rig?.arm) addPart(ARM, [0.4, 0.4, 99.6, 99.6], 14, 14);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('part', new THREE.Float32BufferAttribute(part, 1));
  geometry.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 4));
  geometry.setIndex(index);
  return geometry;
}

const POSE = /* glsl */ `
  attribute float part;
  attribute vec4 sway;
  uniform float uPhase;   // half a turn per step
  uniform float uWalk;    // 0 standing .. 1 walking .. 1.5 running
  uniform float uTime;
  uniform float uTurn;    // 1 facing right .. -1 facing left
  uniform float uLean;
  uniform float uHop;
  uniform float uNod;
  uniform float uArm;     // extra turn of the arm, in radians
  uniform float uHip;
  uniform float uMiddle;
  uniform float uSwing;
  uniform vec4 uFeet;     // far foot, near foot
  uniform vec2 uPivot;
  uniform vec4 uKinds;
  uniform float uSize;
  varying vec2 vUv;
  varying float vHeight;

  vec2 turnAround(vec2 p, vec2 pivot, float angle) {
    float s = sin(angle), c = cos(angle);
    p -= pivot;
    return pivot + vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  }

  /** One leg: it swings from the hip, lifts on its way forward and rolls over heel and toe. */
  vec2 stepLeg(vec2 p, vec2 foot, float phase, float walk) {
    float swing = sin(phase), forward = cos(phase);
    float share = clamp((p.y - uHip) / (foot.y - uHip), 0.0, 1.15);
    vec2 ankle = foot - vec2(0.012, 0.05);
    float below = smoothstep(ankle.y - 0.06, ankle.y + 0.01, p.y);
    float roll = (-0.42 * max(0.0, -swing) + 0.2 * max(0.0, swing)) * walk;
    p = mix(p, turnAround(p, ankle, -roll), below);
    p.x += share * walk * ((uMiddle - foot.x) * 0.62 + swing * 0.095);
    p.y -= share * walk * max(0.0, forward) * 0.055;
    // The knee of the leg that comes forward bends out a little.
    p.x += walk * max(0.0, forward) * 0.02 * sin(share * 3.1416);
    return p;
  }

  float flutter(float kind, float weight, float order) {
    float idle = sin(uTime * 1.9 - weight * 1.8 + order * 1.7);
    float brisk = sin(uTime * 8.5 - weight * 3.2 + order);
    return idle * 0.011 + brisk * 0.012 * uWalk;
  }

  vec2 poseFigure() {
    vec2 p = position.xy;
    float walk = min(uWalk, 1.4);
    float rise = walk * 0.016 * (0.5 + 0.5 * cos(uPhase * 2.0)) + sin(uTime * 2.6) * 0.0022 * (1.0 - min(walk, 1.0));
    if (part > 0.5 && part < 2.5) {
      bool far = part < 1.5;
      p = stepLeg(p, far ? uFeet.xy : uFeet.zw, uPhase + (far ? 3.14159 : 0.0), walk);
      p.y -= rise * (1.0 - clamp((p.y - uHip) / (0.96 - uHip), 0.0, 1.0));
      return p;
    }
    float above = clamp((uHip - p.y) / uHip, 0.0, 1.0);
    vec2 drift = vec2(0.0);
    for (int i = 0; i < 4; i++) {
      float weight = sway[i];
      float kind = uKinds[i];
      if (kind < 0.5) {
        drift.x -= weight * (0.045 * walk - flutter(kind, weight, float(i)));
        drift.y -= weight * (0.022 * walk + flutter(kind, weight, float(i) + 2.0) * 0.7);
      } else if (kind < 1.5) {
        drift.x += weight * (sin(uPhase) * 0.016 * walk - 0.012 * walk + flutter(kind, weight, float(i)) * 0.4);
      } else {
        drift.y += weight * (sin(uPhase * 2.0 - 0.9) * 0.014 * walk + sin(uTime * 2.6 - 0.8) * 0.004);
        drift.x += weight * sin(uPhase) * -0.01 * walk;
      }
    }
    if (part > 2.5) p = turnAround(p, uPivot, uArm - sin(uPhase) * uSwing * walk + sin(uTime * 2.6 - 0.5) * 0.012);
    p += drift;
    // Shoulders turn against the legs; the head nods a beat after the step.
    p.x += sin(uPhase) * 0.009 * walk * above;
    p = turnAround(p, vec2(uMiddle, 0.42), uNod * smoothstep(0.44, 0.2, p.y));
    p.y -= rise;
    return p;
  }

  /** From the picture to sizes around the point where the figure stands: x to the right, y up. */
  vec2 placeFigure(vec2 p) {
    vec2 q = vec2(p.x - uMiddle, ${FOOT_LINE} - p.y);
    q.x += q.y * uLean;
    q.x *= uTurn;
    return q;
  }
`;

const FIGURE_VERTEX = /* glsl */ `
  ${POSE}
  uniform vec3 uUp;
  void main() {
    vec2 q = placeFigure(poseFigure());
    q.y += uHop;
    vUv = uv;
    vHeight = q.y;
    vec3 world = vec3(modelMatrix[3]) + (vec3(q.x, 0.0, 0.0) + uUp * q.y) * uSize;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const FIGURE_FRAGMENT = /* glsl */ `
  uniform sampler2D uSheet;
  uniform float uTurn;
  uniform float uGlow;
  uniform float uFade;
  uniform vec3 uSun;
  uniform vec3 uShade;
  varying vec2 vUv;
  varying float vHeight;
  void main() {
    vec4 paint = texture2D(uSheet, vUv);
    if (paint.a < 0.02) discard;
    // The low sun stands in the upper left and catches the edges on that side.
    float open = 1.0 - texture2D(uSheet, vUv + vec2(uTurn > 0.0 ? -0.0065 : 0.0065, -0.0055)).a;
    vec3 color = paint.rgb;
    color *= mix(uShade, vec3(1.0), smoothstep(-0.05, 0.55, vHeight));
    color += uSun * open * paint.a * (0.35 + 0.4 * smoothstep(0.2, 0.9, vHeight));
    color += vec3(1.0, 0.86, 0.5) * uGlow * paint.a;
    gl_FragColor = vec4(color, paint.a) * uFade;
  }
`;

const SHADOW_VERTEX = /* glsl */ `
  ${POSE}
  uniform vec2 uCast;
  varying vec2 vGround;
  void main() {
    vec2 q = placeFigure(poseFigure());
    vUv = uv;
    vHeight = q.y;
    float up = max(0.0, q.y) + uHop;
    vec3 world = vec3(modelMatrix[3]) + vec3(q.x + up * uCast.x, 0.0, up * uCast.y) * uSize;
    vGround = world.xz;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const SHADOW_FRAGMENT = /* glsl */ `
  ${LAND}
  varying vec2 vGround;
  uniform sampler2D uSheet;
  uniform vec4 uShadow;
  uniform float uFade;
  varying vec2 vUv;
  varying float vHeight;
  void main() {
    float a = texture2D(uSheet, vUv, 2.0).a * uShadow.a * (1.0 - smoothstep(0.1, 1.0, vHeight) * 0.75) * uFade * landAt(vGround);
    gl_FragColor = vec4(uShadow.rgb * a, a);
  }
`;

/** What all figures drawn from the same picture share: the sheet and the mesh. */
export class FigureModel {
  constructor(image, rig, maxAnisotropy) {
    this.rig = rig;
    this.sheet = new THREE.CanvasTexture(cutParts(image, rig));
    Object.assign(this.sheet, { flipY: false, premultiplyAlpha: true, anisotropy: maxAnisotropy, colorSpace: THREE.NoColorSpace });
    this.geometry = createGeometry(rig);
  }

  dispose() {
    this.sheet.dispose();
    this.geometry.dispose();
  }
}

/** One person on the stage: the puppet and its shadow. `light` holds the uniforms that a whole town shares. */
export class Puppet {
  constructor(model, size, light) {
    const { rig, sheet, geometry } = model;
    const feet = rig ? rig.legs.map(({ foot }) => foot.map((v) => v / 100)) : [[0.5, 0.96], [0.5, 0.96]];
    this.uniforms = {
      ...light,
      uSheet: { value: sheet },
      uSize: { value: size },
      uPhase: { value: 0 },
      uWalk: { value: 0 },
      uTurn: { value: 1 },
      uLean: { value: 0 },
      uHop: { value: 0 },
      uNod: { value: 0 },
      uArm: { value: 0 },
      uGlow: { value: 0 },
      uFade: { value: 1 },
      uHip: { value: (rig?.hip ?? 70) / 100 },
      uMiddle: { value: (feet[0][0] + feet[1][0]) / 2 },
      uSwing: { value: rig?.arm?.swing ?? 0 },
      uFeet: { value: new THREE.Vector4(...feet[0], ...feet[1]) },
      uPivot: { value: new THREE.Vector2(...(rig?.arm?.pivot ?? [50, 50]).map((v) => v / 100)) },
      uKinds: { value: new THREE.Vector4(...[0, 1, 2, 3].map((i) => KINDS[rig?.sways[i]?.kind] ?? 0)) },
    };
    const { uniforms } = this;
    this.body = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({ ...PAINTED, uniforms, vertexShader: FIGURE_VERTEX, fragmentShader: FIGURE_FRAGMENT })
    );
    this.shadow = new THREE.Mesh(
      geometry,
      new THREE.ShaderMaterial({ ...PAINTED, uniforms, vertexShader: SHADOW_VERTEX, fragmentShader: SHADOW_FRAGMENT })
    );
    this.body.frustumCulled = false;
    this.shadow.frustumCulled = false;
  }

  dispose() {
    this.body.material.dispose();
    this.shadow.material.dispose();
    this.body.removeFromParent();
    this.shadow.removeFromParent();
  }
}
