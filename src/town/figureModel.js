import * as THREE from 'three';
import { prefersReducedMotion } from '../settings.js';
import { ARM, BODY, COLUMNS, FAR_LEG, HELD, LOAD, ROWS } from './figureCut.js';
import { LAND, PAINTED } from './layers.js';
import { UP, groundPoint, heightAlong } from './perspective.js';

// Turns one painted figure into a paper puppet: legs, body, a free arm and whatever the other hand holds lie on one
// sheet, and a shader steps, swings and sways them. Nothing is repainted. Where a part covered another one, the
// picture below is filled in from around the gap, which shows only for a few pixels in the middle of a step.

const CONTACT = 6; // the soft dark spot under the feet, part of the shadow only
const KINDS = { cloth: 0, hem: 1, hand: 2 };
export const FOOT_LINE = 0.968; // every figure stands on this row of its picture

const MAX_SWING = 0.15; // of a figure's height: how far a foot swings to either side

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

/** Units of space per percent of the painting's width, at a height of the painting. */
const getUnitsPerPercent = (y) => groundPoint(51, y)[0] - groundPoint(50, y)[0];

export const PEOPLE_SIZE = 5.4; // the height of a figure's picture, in units of space

/** How large people are where the painting's houses are larger or smaller: `people` is [[y, factor], ...] of a scene. */
export function getPeopleFactor(people, y) {
  if (!people?.length) return 1;
  return people.length === 1 ? people[0][1] : heightAlong(people, y);
}

function createGeometry(rig, load, sheetRows = ROWS) {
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
  // A held thing is stiff: all of it moves like the hand.
  const handWeights = rig?.held ? weigh(...rig.held.hand) : null;
  /** Adds a part that lies at `box` of the picture. `place` turns its corners into where they are shown. */
  const addPart = (id, [left, top, right, bottom], columns, rows, place = (x, y) => [x, y]) => {
    const start = position.length / 3;
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= columns; c++) {
        const x = left + ((right - left) * c) / columns;
        const y = top + ((bottom - top) * r) / rows;
        const [px, py] = place(x, y);
        position.push(px / 100, py / 100, 0);
        uv.push((x / 100 + (id % COLUMNS)) / COLUMNS, (y / 100 + Math.floor(id / COLUMNS)) / sheetRows);
        part.push(id);
        sway.push(...(id === BODY ? weigh(x, y) : id === HELD ? handWeights : [0, 0, 0, 0]));
        if (r === rows || c === columns) continue;
        const i = start + r * (columns + 1) + c;
        index.push(i, i + columns + 1, i + 1, i + 1, i + columns + 1, i + columns + 2);
      }
    }
  };
  const around = (cut, room) => {
    const xs = cut.map(([x]) => x);
    const ys = cut.map(([, y]) => y);
    return [Math.max(0.4, Math.min(...xs)), Math.max(0.4, Math.min(...ys) - room), Math.min(99.6, Math.max(...xs)), Math.min(99.6, Math.max(...ys))];
  };
  rig?.legs.forEach(({ cut }, i) => addPart(FAR_LEG + i, around(cut, 14), 8, 14));
  addPart(BODY, [0.4, 0.4, 99.6, 99.6], 26, 26);
  if (rig?.held) addPart(HELD, around(rig.held.cut, 0), 1, 1);
  if (load) {
    const { at, width } = load;
    addPart(LOAD, [0, 0, 100, 100], 1, 1, (x, y) => [at[0] + ((x - 50) / 100) * width, at[1] + ((y - 100) / 100) * width]);
  }
  if (rig?.arm) addPart(ARM, rig.arm.holds ? [0.4, 0.4, 99.6, 99.6] : around(rig.arm.cut, 0), 8, 8);
  addPart(CONTACT, [0, 0, 100, 100], 1, 1);

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('part', new THREE.Float32BufferAttribute(part, 1));
  geometry.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 4));
  geometry.setIndex(index);
  return geometry;
}

// =========================================================================
// MOVING THE PARTS
// =========================================================================
export const POSE = /* glsl */ `
  attribute float part;
  attribute vec4 sway;
  uniform float uPhase;   // half a turn per step
  uniform float uWalk;    // 0 standing .. 1 walking .. 1.4 running
  uniform vec2 uStride;   // how far the feet swing: across the picture, and toward the viewer
  uniform float uTime;
  uniform float uBreath;  // people do not breathe in step
  uniform float uTurn;    // 1 facing right .. -1 facing left
  uniform float uLean;
  uniform float uHop;
  uniform float uNod;
  uniform float uArm;     // extra turn of the free arm, in radians
  uniform float uHeld;    // extra turn of what the other hand holds
  uniform float uHip;
  uniform float uMiddle;
  uniform vec2 uSwing;    // how far the arm and the held thing swing while walking
  uniform vec4 uFeet;     // far foot, near foot
  uniform vec2 uPivot;
  uniform vec2 uHand;
  uniform vec4 uKinds;
  uniform float uSize;
  uniform float uLoad;    // 1 while something is carried
  varying vec2 vUv;
  varying float vHeight;

  vec2 turnAround(vec2 p, vec2 pivot, float angle) {
    float s = sin(angle), c = cos(angle);
    p -= pivot;
    return pivot + vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  }

  /** One leg: its foot stays on the ground on the way back, lifts on the way forward and rolls over heel and toe. */
  vec2 stepLeg(vec2 p, vec2 foot, float phase, float walk) {
    float swing = 0.9 * (sin(phase) - sin(3.0 * phase) / 9.0), forward = cos(phase);
    float share = clamp((p.y - uHip) / (foot.y - uHip), 0.0, 1.15);
    vec2 ankle = foot - vec2(0.012, 0.05);
    float below = smoothstep(ankle.y - 0.06, ankle.y + 0.01, p.y);
    float roll = (-0.42 * max(0.0, -swing) + 0.2 * max(0.0, swing)) * walk * smoothstep(0.02, 0.1, uStride.x);
    p = mix(p, turnAround(p, ankle, -roll), below);
    p.x += share * (walk * (uMiddle - foot.x) * 0.62 + swing * uStride.x);
    p.y += share * (swing * uStride.y - walk * max(0.0, forward) * 0.055);
    // The knee of the leg that comes forward bends out a little.
    p.x += walk * max(0.0, forward) * 0.02 * sin(share * 3.1416);
    return p;
  }

  float flutter(float weight, float order) {
    float idle = sin(uTime * 1.9 + uBreath - weight * 1.8 + order * 1.7);
    float brisk = sin(uTime * 8.5 + uBreath - weight * 3.2 + order);
    return idle * 0.011 + brisk * 0.012 * uWalk;
  }

  /** Where a point of the upper body goes: soft parts trail, shoulders turn against the legs, the head nods late. */
  vec2 moveBody(vec2 p, vec4 weights, float walk, float rise) {
    vec2 drift = vec2(0.0);
    for (int i = 0; i < 4; i++) {
      float weight = weights[i];
      float kind = uKinds[i];
      if (kind < 0.5) {
        drift.x -= weight * (0.045 * walk - flutter(weight, float(i)));
        drift.y -= weight * (0.022 * walk + flutter(weight, float(i) + 2.0) * 0.7);
      } else if (kind < 1.5) {
        drift.x += weight * (sin(uPhase) * 0.016 * walk - 0.012 * walk + flutter(weight, float(i)) * 0.4);
      } else {
        drift.y += weight * (sin(uPhase * 2.0 - 0.9) * 0.014 * walk + sin(uTime * 2.6 + uBreath - 0.8) * 0.004);
        drift.x += weight * sin(uPhase) * -0.01 * walk;
      }
    }
    float above = clamp((uHip - p.y) / uHip, 0.0, 1.0);
    float head = smoothstep(0.44, 0.2, p.y) * (1.0 - smoothstep(0.2, 0.32, abs(p.x - uMiddle)));
    p += drift;
    p.x += sin(uPhase) * 0.009 * walk * above;
    p = turnAround(p, vec2(uMiddle, 0.42), uNod * head);
    p.y -= rise;
    return p;
  }

  vec2 poseFigure() {
    vec2 p = position.xy;
    float walk = min(uWalk, 1.4);
    float breath = sin(uTime * 2.6 + uBreath);
    float rise = walk * 0.016 * (0.5 + 0.5 * cos(uPhase * 2.0)) + breath * 0.0022 * (1.0 - min(walk, 1.0));
    if (part > 0.5 && part < 2.5) {
      bool far = part < 1.5;
      p = stepLeg(p, far ? uFeet.xy : uFeet.zw, uPhase + (far ? 3.14159 : 0.0), walk);
      p.y -= rise * (1.0 - clamp((p.y - uHip) / (0.96 - uHip), 0.0, 1.0));
      return p;
    }
    if (part > 4.5) return uLoad > 0.5 ? p + vec2(sin(uPhase) * 0.005 * walk, -rise) : vec2(uMiddle, 0.5);
    if (part > 3.5) {
      p = turnAround(p, uHand, uHeld + sin(uPhase) * uSwing.y * walk);
      return p + moveBody(uHand, sway, walk, rise) - uHand;
    }
    if (part > 2.5) p = turnAround(p, uPivot, uArm - sin(uPhase) * uSwing.x * walk + sin(uTime * 2.6 + uBreath - 0.5) * 0.012);
    return moveBody(p, sway, walk, rise);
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
  varying float vAcross;
  void main() {
    vec2 q = placeFigure(poseFigure());
    q.y += uHop;
    vUv = uv;
    vHeight = q.y;
    vAcross = q.x;
    vec3 world = vec3(modelMatrix[3]) + (vec3(q.x, 0.0, 0.0) + uUp * q.y) * uSize;
    gl_Position = part > 5.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const FIGURE_FRAGMENT = /* glsl */ `
  uniform sampler2D uSheet;
  uniform float uTurn;
  uniform float uGlow;
  uniform float uFade;
  uniform vec3 uSun;
  uniform vec3 uShade;
  uniform float uTime;
  uniform float uWade; // how deep somebody stands in water, in sizes; see shallows.js
  uniform vec3 uFaceLit;     // the light of the hour, a little kinder to people than to houses
  uniform vec3 uFaceDim;
  uniform float uFaceVivid;
  uniform vec3 uLamp;        // what the lamps around throw on this person, see lamplight.js
  uniform float uLamplight;
  varying vec2 vUv;
  varying float vHeight;
  varying float vAcross;
  void main() {
    vec4 paint = texture2D(uSheet, vUv);
    if (paint.a < 0.02) discard;
    // The low sun stands in the upper left and catches the edges on that side, but not where an arm lies before the body:
    // the first cell of the sheet shows whether the body is there.
    vec2 beside = vUv + vec2(uTurn > 0.0 ? -0.0043 : 0.0043, -0.0055);
    vec2 pixels = vec2(textureSize(uSheet, 0));
    vec2 cells = vec2(${COLUMNS}.0, floor(${COLUMNS}.0 * pixels.y / pixels.x + 0.5));
    vec2 cell = floor(vUv * cells);
    float cover = texture2D(uSheet, beside).a;
    if (cell.x + cell.y * cells.x < ${LOAD}.0 - 0.5) cover = max(cover, texture2D(uSheet, beside - cell / cells).a);
    float open = 1.0 - cover;
    float light = dot(paint.rgb, vec3(0.299, 0.587, 0.114));
    vec3 color = max(vec3(0.0), mix(vec3(light), paint.rgb, uFaceVivid));
    color *= mix(uFaceDim, uFaceLit, smoothstep(0.1, 0.7, light / paint.a));
    color += paint.rgb * uLamp * uLamplight * (0.55 + 0.45 * smoothstep(0.0, 0.5, vHeight));
    color *= mix(uShade, vec3(1.0), smoothstep(-0.05, 0.55, vHeight));
    color += uSun * open * paint.a * (0.35 + 0.4 * smoothstep(0.2, 0.9, vHeight));
    color += vec3(1.0, 0.86, 0.5) * uGlow * paint.a;
    float seen = 1.0;
    if (uWade > 0.0) {
      // The water closes around the legs. Little is seen below its surface, and light runs along the line where they meet.
      float surface = uWade + sin(vAcross * 44.0 + uTime * 2.3) * 0.004 + sin(vAcross * 19.0 - uTime * 1.4) * 0.004;
      float under = smoothstep(-0.005, 0.005, surface - vHeight);
      float line = smoothstep(0.009, 0.001, abs(vHeight - surface));
      seen -= under * mix(0.55, 0.85, smoothstep(0.0, 0.08, surface - vHeight));
      color = mix(color, color * vec3(0.5, 0.8, 0.86), under) + vec3(0.2, 0.32, 0.34) * line * paint.a;
    }
    gl_FragColor = vec4(color, paint.a) * uFade * seen;
  }
`;

const SHADOW_VERTEX = /* glsl */ `
  ${POSE}
  uniform vec2 uCast;
  varying vec2 vGround;
  varying float vContact;
  void main() {
    vUv = uv;
    vec3 world = vec3(modelMatrix[3]);
    vContact = part > 5.5 ? 1.0 : 0.0;
    if (part > 5.5) {
      // Between the feet: the far one stands farther back on the ground than the near one.
      vec2 spot = position.xy * 2.0 - 1.0;
      float back = (${FOOT_LINE} - (uFeet.y + uFeet.w) * 0.5) * 2.0;
      float reach = abs(uFeet.x - uFeet.z) * 0.5 * (1.0 - 0.5 * min(uWalk, 1.0)) + 0.13;
      world += vec3(spot.x * reach, 0.0, spot.y * 0.15 - back) * uSize * (1.0 - uHop * 2.0);
      vUv = spot;
      vHeight = 0.0;
    } else {
      vec2 q = placeFigure(poseFigure());
      vHeight = q.y;
      float up = max(0.0, q.y) + uHop;
      world += vec3(q.x + up * uCast.x, 0.0, up * uCast.y) * uSize;
    }
    vGround = world.xz;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  }
`;

const SHADOW_FRAGMENT = /* glsl */ `
  ${LAND}
  varying vec2 vGround;
  varying float vContact;
  uniform sampler2D uSheet;
  uniform vec4 uShadow;
  uniform float uFade;
  varying vec2 vUv;
  varying float vHeight;
  void main() {
    float thrown = texture2D(uSheet, vUv, 3.0).a * (1.0 - smoothstep(0.1, 1.0, vHeight) * 0.75);
    float a = vContact > 0.5 ? 0.8 * smoothstep(1.0, 0.1, length(vUv)) : thrown;
    a *= uShadow.a * uFade * landAt(vGround);
    gl_FragColor = vec4(uShadow.rgb * a, a);
  }
`;

/** What all figures drawn from the same picture share: the sheet and the mesh. */
export class FigureModel {
  /**
   * `cut` comes from figureCutter.js. `load`: { picture, at, width }, something carried: a canvas, where its foot is and its
   * width, in percent.
   */
  constructor({ canvas, rows }, rig, maxAnisotropy, load = null) {
    this.rig = rig;
    this.sheet = new THREE.CanvasTexture(canvas);
    Object.assign(this.sheet, { flipY: false, premultiplyAlpha: true, anisotropy: maxAnisotropy, colorSpace: THREE.NoColorSpace });
    this.geometry = createGeometry(rig, load, rows);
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
    const point = (place) => new THREE.Vector2(...(place ?? [50, 50]).map((v) => v / 100));
    this.reach = MAX_SWING * (rig?.stride ?? 1);
    this.uniforms = {
      ...light,
      uSheet: { value: sheet },
      uSize: { value: size },
      uLamp: { value: new THREE.Vector3() },
      uPhase: { value: 0 },
      uWalk: { value: 0 },
      uStride: { value: new THREE.Vector2() },
      uBreath: { value: Math.random() * 6.28 },
      uTurn: { value: 1 },
      uLean: { value: 0 },
      uHop: { value: 0 },
      uNod: { value: 0 },
      uArm: { value: 0 },
      uHeld: { value: 0 },
      uLoad: { value: 1 },
      uGlow: { value: 0 },
      uFade: { value: 1 },
      uWade: { value: 0 },
      uHip: { value: (rig?.hip ?? 70) / 100 },
      uMiddle: { value: (feet[0][0] + feet[1][0]) / 2 },
      uSwing: { value: new THREE.Vector2(rig?.arm?.swing ?? 0, rig?.held?.swing ?? 0) },
      uFeet: { value: new THREE.Vector4(...feet[0], ...feet[1]) },
      uPivot: { value: point(rig?.arm?.pivot) },
      uHand: { value: point(rig?.held?.hand) },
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
    this.meshes = [this.body, this.shadow];
    for (const mesh of this.meshes) mesh.frustumCulled = false;
    this.stride = 0;
    this.speed = 0; // in sizes per second
    this.nod = 0;
    this.turn = null;
  }

  /** One more picture of the same person, such as a reflection: it goes where the puppet goes. */
  add(mesh) {
    this.meshes.push(mesh);
    mesh.position.copy(this.body.position);
    this.body.parent.add(mesh);
  }

  /**
   * Shows a Figure of cityWalkEngine.js as it is now, `size` units high. Besides its own fields it may have `arm`,
   * `held`, `nod` (in radians) and `bend` (a share of its height): what workers do with arms, tool, head and back.
   */
  follow(figure, dt, size) {
    const { uniforms: u, body } = this;
    const ease = (from, to, rate) => from + (to - from) * Math.min(1, dt * rate);
    const facing = figure.facing === 'right' ? 1 : -1;
    const [x, y, z] = groundPoint(figure.x, figure.y);
    const [dx, dz] = this.turn === null ? [0, 0] : [x - body.position.x, z - body.position.z];
    this.turn ??= facing;
    const distance = Math.hypot(dx, dz) / size;
    const isWalking = figure.moving && distance < 1; // more than that is a jump to another place
    if (dt > 0) this.speed = ease(this.speed, isWalking ? distance / dt : 0, 12);

    // Faster people take longer steps. Their feet swing as far as short legs can; a hop makes up for the rest.
    const step = clamp(0.12 + 0.14 * this.speed, 0.18, 0.62);
    figure.stepLength = (step * size) / getUnitsPerPercent(figure.y);
    u.uWalk.value = ease(u.uWalk.value, isWalking ? clamp(0.55 + 0.17 * this.speed, 0.7, 1.35) : 0, 9);
    const swing = Math.min(this.reach, step / 2) * Math.min(1, u.uWalk.value * 1.2);
    const stride = u.uStride.value;
    const across = distance > 0 ? Math.abs(dx) / size / distance : 1;
    const down = distance > 0 ? dz / size / distance : 0;
    stride.x = ease(stride.x, isWalking ? swing * (0.35 + 0.65 * across) : 0, 12);
    stride.y = ease(stride.y, isWalking ? swing * 0.4 * down : 0, 12);
    if (figure.stride > this.stride) u.uPhase.value += (figure.stride - this.stride) * Math.PI;
    this.stride = figure.stride;

    this.turn = ease(this.turn, facing, 15);
    u.uTurn.value = Math.abs(this.turn) < 0.08 ? (this.turn < 0 ? -0.08 : 0.08) : this.turn;
    const haste = u.uWalk.value > 1.1 ? 0.13 : 0.035 * u.uWalk.value;
    u.uLean.value = ease(u.uLean.value, haste + (figure.bend ?? 0), 8);
    u.uHop.value = prefersReducedMotion() ? 0 : Math.sin((figure.greetingLeft / 0.38) * Math.PI) * 0.1;
    this.nod = ease(this.nod, figure.nod ?? 0, 14);
    u.uNod.value = this.nod + Math.sin(u.uPhase.value * 2 - 0.6) * 0.012 * u.uWalk.value;
    u.uArm.value = ease(u.uArm.value, figure.arm ?? 0, 26);
    u.uHeld.value = ease(u.uHeld.value, figure.held ?? 0, 20);
    u.uLoad.value = figure.isLoaded === false ? 0 : 1;
    u.uFade.value = figure.shownAs ?? 1;
    u.uSize.value = size;
    for (const mesh of this.meshes) mesh.position.set(x, y, z);
  }

  /** Higher up than the ground, by so many units: on a branch or a roof. A shadow would fall somewhere else. */
  raise(height) {
    this.shadow.visible = height === 0;
    if (height === 0) return;
    this.body.position.y += UP[1] * height;
    this.body.position.z += UP[2] * height;
  }

  dispose() {
    for (const mesh of this.meshes) {
      mesh.material.dispose();
      mesh.removeFromParent();
    }
  }
}
