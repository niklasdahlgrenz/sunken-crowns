import * as THREE from 'three';
import { getRig } from '../data/figureRigs.js';
import { CAST } from '../data/spriteCast.js';
import { createCanvas, fillHoles, rasterize } from '../town/fill.js';

// Articulated 3D battle figure rig built from PR #4's body-part definitions (`src/data/figureRigs.js`).
// Slices an Overlord sprite canvas once per `(sourceImage, cacheKey)` into layered, depth-ordered body parts
// (`farLeg`, `nearLeg`, `body` with cloth/hem/weapon-hand deformers, and optional cut-out `arm`), shares `UnitView`'s
// flash/dissolve/embers/noiseMap uniforms, and drives expressive tactical battle poses (idle, braced guard, weary,
// stepping walk, coiled wind-up, sweeping strike, spell cast, and impact recoil).

const PART_BODY = 0;
const PART_FAR_LEG = 1;
const PART_NEAR_LEG = 2;
const PART_ARM = 3;

const SWAY_KINDS = { cloth: 0, hem: 1, hand: 2 };

// Clean local-Z layering facing the orthographic battle camera (+Z toward camera).
// Both legs tuck seamlessly behind `body` so `extendUnderClothes` never pokes through tunic/robe hems,
// while an explicit cut-out weapon `arm` layers cleanly in front with zero z-fighting under `alphaTest: 0.45`.
const PART_Z = {
  farLeg: -0.016,
  nearLeg: -0.008,
  body: 0.0,
  arm: 0.016,
};

// All parts share renderOrder 0 (matching `UnitView.sprite`): strictly after `silhouette` (-1) and before
// companions (+3). Because +Z faces the camera, Three.js's transparent back-to-front sort draws farther units
// completely before nearer units AND draws each unit's parts in exact order: farLeg -> nearLeg -> body -> arm.
const PART_RENDER_ORDER = 0;

// WeakMap caches: textures per (sourceImage, spriteKey:facingKey), geometries shared per rig object.
// Spawning multiple soldiers, flipping facing, or switching battles never duplicates part geometries.
const partCache = new WeakMap();
const partGeoCache = new WeakMap();

const lerp = (from, to, t) => from + (to - from) * t;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Looks up the articulated figure rig for a battle `spriteKey`, or `null` if unrigged. */
export function resolveBattleRig(spriteKey) {
  if (!spriteKey) return null;
  const figure = CAST[spriteKey]?.figure ?? spriteKey;
  return getRig(spriteKey, figure);
}

/** Returns true when `image` is a loaded, non-placeholder canvas/image/bitmap with usable dimensions. */
function isReadyImage(image) {
  if (!image || typeof document === 'undefined') return false;
  const isCanvas = typeof HTMLCanvasElement !== 'undefined' && image instanceof HTMLCanvasElement;
  const isImg = typeof HTMLImageElement !== 'undefined' && image instanceof HTMLImageElement;
  const isBitmap = typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap;
  if (!isCanvas && !isImg && !isBitmap) return false;
  if (isImg && !image.complete) return false;
  const w = image.naturalWidth || image.width || 0;
  const h = image.naturalHeight || image.height || 0;
  return w >= 2 && h >= 2;
}

// =========================================================================
// PART SLICING (ported cleanly from town/figureCut.js into per-part textures)
// =========================================================================

/** Moves pixels under `mask` into a new ImageData while removing them from `image` (watertight under alphaTest). */
function takePart(image, mask) {
  const part = new ImageData(new Uint8ClampedArray(image.data), image.width, image.height);
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] < 0.02) part.data[i * 4 + 3] = 0;
    image.data[i * 4 + 3] *= 1 - mask[i];
  }
  return part;
}

/** Extends each leg upward in shadow beneath the clothes so wide strides never open a gap at the hem. */
function extendUnderClothes(leg, body) {
  const { width, height, data } = leg;
  const reach = Math.round(height * 0.13);
  for (let x = 0; x < width; x++) {
    let top = 0;
    while (top < height && data[(top * width + x) * 4 + 3] < 200) top++;
    const above = (top - 2) * width + x;
    if (top >= height - 4 || top < 3 || body.data[above * 4 + 3] < 120) continue;
    const from = ((top + 3) * width + x) * 4;
    for (let y = Math.max(0, top - reach); y < top + 2; y++) {
      const to = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) data[to + c] = data[from + c] * 0.66;
      data[to + 3] = 255;
    }
  }
}

/** Wraps an ImageData into an sRGB CanvasTexture matching `sprites.js` filtering & colorSpace. */
function imageDataToTexture(imageData) {
  const canvas = createCanvas(imageData.width, imageData.height);
  canvas.getContext('2d').putImageData(imageData, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** Slices `source` into individual full-UV part textures (`farLeg`, `nearLeg`, `body`, optional `arm`). */
function cutPartTextures(source, rig) {
  const width = source.naturalWidth || source.width;
  const height = source.naturalHeight || source.height;
  const copy = createCanvas(width, height);
  const ctx = copy.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, width, height);
  const body = ctx.getImageData(0, 0, width, height);

  if (rig.mend) {
    const mask = rasterize(rig.mend, width, height);
    fillHoles(body, (i) => mask[i] > 0.02);
  }

  let arm = null;
  if (rig.arm) {
    const mask = rasterize([rig.arm.cut], width, height);
    arm = takePart(body, mask);
    fillHoles(body, (i) => mask[i] > 0.02);
  }

  const legs = rig.legs.map(({ cut }) => {
    const leg = takePart(body, rasterize([cut], width, height));
    extendUnderClothes(leg, body);
    return leg;
  });

  const textures = {
    farLeg: imageDataToTexture(legs[0]),
    nearLeg: imageDataToTexture(legs[1]),
    body: imageDataToTexture(body),
  };
  if (arm) textures.arm = imageDataToTexture(arm);
  return textures;
}

/** Builds a subdivided part mesh geometry in top-down normalized canvas coords `[0..1]`. */
function createPartGeometry(partId, [left, top, right, bottom], columns, rows, weigh = null) {
  const position = [];
  const uv = [];
  const aPart = [];
  const aSway = [];
  const index = [];

  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= columns; c++) {
      const x = left + ((right - left) * c) / columns;
      const y = top + ((bottom - top) * r) / rows;
      const nx = x / 100;
      const ny = y / 100;
      position.push(nx, ny, 0);
      uv.push(nx, 1 - ny);
      aPart.push(partId);
      if (weigh) {
        const w = weigh(x, y);
        aSway.push(w[0], w[1], w[2], w[3]);
      } else {
        aSway.push(0, 0, 0, 0);
      }
      if (r === rows || c === columns) continue;
      const i = r * (columns + 1) + c;
      index.push(i, i + columns + 1, i + 1, i + 1, i + columns + 1, i + columns + 2);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('aPart', new THREE.Float32BufferAttribute(aPart, 1));
  geometry.setAttribute('aSway', new THREE.Float32BufferAttribute(aSway, 4));
  geometry.setIndex(index);
  return geometry;
}

function createPartGeometries(rig) {
  const sways = (rig.sways || []).slice(0, 4).map(({ from, to, width }) => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const length = Math.max(1e-4, Math.hypot(dx, dy));
    return { from, width: Math.max(1e-4, width), length, along: [dx / length, dy / length] };
  });

  const weigh = (x, y) => [0, 1, 2, 3].map((i) => {
    if (!sways[i]) return 0;
    const { from, width, length, along } = sways[i];
    const dx = x - from[0];
    const dy = y - from[1];
    const reach = THREE.MathUtils.smoothstep((dx * along[0] + dy * along[1]) / length, 0, 1);
    const aside = Math.abs(dy * along[0] - dx * along[1]) / width;
    return reach * (1 - THREE.MathUtils.smoothstep(aside, 0.45, 1));
  });

  const legBounds = ({ cut }) => {
    const xs = cut.map(([x]) => x);
    const ys = cut.map(([, y]) => y);
    return [
      Math.max(0.2, Math.min(...xs) - 1.5),
      Math.max(0.2, Math.min(...ys) - 14),
      Math.min(99.8, Math.max(...xs) + 1.5),
      99.8,
    ];
  };

  const geometries = {
    farLeg: createPartGeometry(PART_FAR_LEG, legBounds(rig.legs[0]), 8, 14),
    nearLeg: createPartGeometry(PART_NEAR_LEG, legBounds(rig.legs[1]), 8, 14),
    body: createPartGeometry(PART_BODY, [0.4, 0.4, 99.6, 99.6], 24, 24, weigh),
  };

  if (rig.arm) {
    const xs = rig.arm.cut.map(([x]) => x);
    const ys = rig.arm.cut.map(([, y]) => y);
    const bounds = [
      Math.max(0.4, Math.min(...xs) - 2.5),
      Math.max(0.4, Math.min(...ys) - 2.5),
      Math.min(99.6, Math.max(...xs) + 2.5),
      Math.min(99.6, Math.max(...ys) + 2.5),
    ];
    geometries.arm = createPartGeometry(PART_ARM, bounds, 12, 12);
  }

  return geometries;
}

/** Retrieves or builds cached sliced textures & shared part geometries for `(sourceImage, spriteKey, facingKey)`. */
function getCachedParts(sourceImage, spriteKey, rig, facingKey = 'right') {
  let byKey = partCache.get(sourceImage);
  if (!byKey) {
    byKey = new Map();
    partCache.set(sourceImage, byKey);
  }
  const cacheKey = `${spriteKey}:${facingKey}`;
  let entry = byKey.get(cacheKey);
  if (!entry) {
    let geometries = partGeoCache.get(rig);
    if (!geometries) {
      geometries = createPartGeometries(rig);
      partGeoCache.set(rig, geometries);
    }
    entry = {
      textures: cutPartTextures(sourceImage, rig),
      geometries,
    };
    byKey.set(cacheKey, entry);
  }
  return entry;
}

// =========================================================================
// ARTICULATED VERTEX & FRAGMENT SHADER PATCH
// =========================================================================

const ARTICULATED_VERTEX_PARS = /* glsl */ `
  attribute float aPart;
  attribute vec4 aSway;

  uniform float uArtTime;
  uniform float uArtPhase;
  uniform float uTurn;
  uniform float uWalk;
  uniform float uStride;
  uniform float uHip;
  uniform float uMiddle;
  uniform vec4 uFeet;
  uniform vec2 uArmPivot;
  uniform float uArmSwing;
  uniform vec4 uKinds;
  uniform float uBreath;
  uniform float uWind;
  uniform float uStance;
  uniform float uCrouch;
  uniform float uTorsoShift;
  uniform float uTorsoTwist;
  uniform float uHeadNod;
  uniform float uArmAngle;
  uniform vec2 uHandOffset;
  uniform vec3 uClothForce;
  uniform float uLeadFoot;
  uniform float uShear;

  vec2 artTurnAround(vec2 p, vec2 pivot, float angle) {
    float s = sin(angle);
    float c = cos(angle);
    p -= pivot;
    return pivot + vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  }

  vec2 artStepLeg(vec2 p, vec2 foot, float phase, float walk) {
    float denom = max(0.08, foot.y - uHip);
    float share = clamp((p.y - uHip) / denom, 0.0, 1.15);

    if (walk > 0.001) {
      float swing = sin(phase);
      float forward = cos(phase);
      vec2 ankle = foot - vec2(0.012, 0.05);
      float below = smoothstep(ankle.y - 0.06, ankle.y + 0.01, p.y);
      float roll = (-0.42 * max(0.0, -swing) + 0.22 * max(0.0, swing)) * walk;
      p = mix(p, artTurnAround(p, ankle, -roll), below);
      p.x += share * walk * ((uMiddle - foot.x) * 0.58 + swing * 0.105);
      p.y -= share * walk * max(0.0, forward) * 0.062;
      p.x += walk * max(0.0, forward) * 0.022 * sin(clamp(share, 0.0, 1.0) * 3.14159265);
    }

    float footSide = foot.x >= uMiddle ? 1.0 : -1.0;
    float stanceShift = share * footSide * uStance * 0.036;
    float lungeShift = share * max(0.0, footSide) * uLeadFoot * 0.032;
    p.x += (stanceShift + lungeShift) * (1.0 - walk * 0.7);

    float upper = 1.0 - clamp(share, 0.0, 1.0);
    p.y += uCrouch * upper;
    p.x += max(0.0, uCrouch) * 0.45 * sin(clamp(share, 0.0, 1.0) * 3.14159265);
    return p;
  }

  float artFlutter(float weight, float order) {
    float windAmp = min(uWind, 2.0);
    float freqScale = 1.0 + max(0.0, windAmp - 1.0) * 0.35;
    float idle = sin(uArtTime * 2.2 * freqScale + uArtPhase - weight * 2.1 + order * 1.7);
    float gust = sin(uArtTime * 4.7 * freqScale + uArtPhase * 1.6 - weight * 3.4 + order * 2.3) * 0.45;
    float brisk = sin(uArtTime * 9.0 + uArtPhase - weight * 3.2 + order) * uWalk * min(1.0, windAmp);
    return (idle + gust) * 0.010 * windAmp + brisk * 0.014;
  }

  vec3 poseArticulatedVertex() {
    vec2 p = position.xy;
    float walk = clamp(uWalk, 0.0, 1.35);
    float walkBob = walk * 0.018 * (0.5 + 0.5 * cos(uStride * 2.0));

    if (aPart > 0.5 && aPart < 2.5) {
      bool isFar = aPart < 1.5;
      vec2 foot = isFar ? uFeet.xy : uFeet.zw;
      p = artStepLeg(p, foot, uStride + (isFar ? 3.14159265 : 0.0), walk);
      float legUpper = 1.0 - clamp((p.y - uHip) / max(0.08, 0.96 - uHip), 0.0, 1.0);
      p.y -= walkBob * legUpper;
    } else {
      float above = clamp((uHip - p.y) / max(0.2, uHip), 0.0, 1.0);
      float chest = sin(above * 3.14159265);

      vec2 drift = vec2(0.0);
      if (aPart < 0.5) {
        float gustPulse = 0.65 + 0.35 * sin(uArtTime * 2.9 + uArtPhase);
        float galePush = min(max(0.0, uWind - 1.0), 1.15) * 0.018 * gustPulse;
        for (int i = 0; i < 4; i++) {
          float weight = aSway[i];
          if (weight <= 0.0001) continue;
          float kind = uKinds[i];
          float fl = artFlutter(weight, float(i));
          if (kind < 0.5) {
            float billowWave = sin(uArtTime * 10.5 + uArtPhase - weight * 3.5 + float(i) * 1.4) * uClothForce.z;
            drift.x += weight * (uClothForce.x - 0.052 * walk - galePush + fl + billowWave * 0.026);
            drift.y += weight * (uClothForce.y - 0.024 * walk - galePush * 0.35 + fl * 0.65 - abs(billowWave) * 0.018);
          } else if (kind < 1.5) {
            drift.x += weight * (sin(uStride) * 0.020 * walk - 0.014 * walk - galePush * 0.45 + uClothForce.x * 0.32 + fl * 0.45);
            drift.y += weight * (uClothForce.y * 0.25 - abs(sin(uStride)) * 0.008 * walk);
          } else {
            float walkHandX = -sin(uStride) * 0.024 * walk;
            float walkHandY = sin(uStride * 2.0 - 0.9) * 0.016 * walk;
            float idleHandY = uBreath * 0.008 * (1.0 - min(walk, 1.0));
            drift.x += weight * (uHandOffset.x + walkHandX);
            drift.y += weight * (uHandOffset.y + walkHandY - idleHandY);
          }
        }
      }

      if (aPart > 2.5) {
        float walkArm = -sin(uStride) * max(uArmSwing, 0.16) * walk;
        float idleArm = sin(uArtTime * 2.6 + uArtPhase - 0.5) * 0.016 * (1.0 - min(walk, 1.0)) * min(1.0, uWind);
        p = artTurnAround(p, uArmPivot, uArmAngle + walkArm + idleArm);
      }

      p += drift;

      // Anatomical torso breathing: feet stay planted while chest subtly expands & lifts
      p.x = uMiddle + (p.x - uMiddle) * (1.0 + chest * uBreath * 0.036);
      p.y -= above * uBreath * 0.016;

      // Combat torso drive, twist & walk shoulder counter-swing
      p.x = uMiddle + (p.x - uMiddle) * (1.0 - abs(uTorsoTwist) * 0.11 * above);
      p.x += (uTorsoShift + uTorsoTwist * 0.032 + sin(uStride) * 0.011 * walk) * above;

      // Head nod / battle flinch
      p = artTurnAround(p, vec2(uMiddle, 0.42), uHeadNod * smoothstep(0.45, 0.20, p.y));

      p.y += uCrouch - walkBob;
    }

    float localX = (p.x - 0.5) * uTurn;
    float localY = 1.0 - p.y;
    float h = clamp(localY, 0.0, 1.0);
    localX += pow(h, 1.35) * uShear;

    return vec3(localX, localY, position.z);
  }
`;

function patchArticulatedMaterial(shader) {
  Object.assign(shader.uniforms, this.userData.uniforms);
  shader.vertexShader = `${ARTICULATED_VERTEX_PARS}\n${shader.vertexShader}`.replace(
    '#include <begin_vertex>',
    'vec3 transformed = poseArticulatedVertex();'
  );
  shader.fragmentShader = `
    uniform vec4 flash;
    uniform float dissolve;
    uniform vec3 embers;
    uniform sampler2D noiseMap;
    ${shader.fragmentShader}`.replace(
    '#include <alphatest_fragment>',
    `#include <alphatest_fragment>
    diffuseColor.rgb = mix(diffuseColor.rgb, flash.rgb, flash.a);
    if (dissolve > 0.0) {
      float grain = texture2D(noiseMap, vMapUv * 1.6).r * 0.7 + vMapUv.y * 0.3;
      if (grain < dissolve) discard;
      diffuseColor.rgb += embers * (1.0 - smoothstep(dissolve, dissolve + 0.12, grain)) * 2.4;
    }`
  );
}

// =========================================================================
// ARTICULATED BATTLE RIG
// =========================================================================

export class ArticulatedBattleRig {
  constructor(texture, spriteKey, rig, { uniforms = null, tint = 0xffffff, facing = 'right', phase = 0 } = {}) {
    this.spriteKey = spriteKey;
    this.rig = rig;
    this.facing = facing === 'left' ? 'left' : 'right';
    this.sourceImage = texture.image;
    this.group = new THREE.Group();
    this.group.rotation.order = 'YXZ';
    this.meshes = {};
    this.materials = [];

    const feet = rig.legs.map(({ foot }) => [foot[0] / 100, foot[1] / 100]);
    const middle = (feet[0][0] + feet[1][0]) / 2;

    // Shared effect uniforms from UnitView (or safe defaults for standalone usage)
    this.sharedUniforms = {
      flash: uniforms?.flash ?? { value: new THREE.Vector4(1, 1, 1, 0) },
      dissolve: uniforms?.dissolve ?? { value: 0 },
      embers: uniforms?.embers ?? { value: new THREE.Color(0xffc45c) },
      noiseMap: uniforms?.noiseMap ?? { value: null },
      uShear: uniforms?.uShear ?? { value: 0 },
    };

    this.rigUniforms = {
      uArtTime: { value: 0 },
      uArtPhase: { value: phase },
      uTurn: { value: this.facing === 'right' ? 1 : -1 },
      uWalk: { value: 0 },
      uStride: { value: 0 },
      uHip: { value: (rig.hip ?? 66) / 100 },
      uMiddle: { value: middle },
      uFeet: { value: new THREE.Vector4(feet[0][0], feet[0][1], feet[1][0], feet[1][1]) },
      uArmPivot: { value: new THREE.Vector2((rig.arm?.pivot?.[0] ?? 50) / 100, (rig.arm?.pivot?.[1] ?? 50) / 100) },
      uArmSwing: { value: rig.arm?.swing ?? 0.13 },
      uKinds: { value: new THREE.Vector4(...[0, 1, 2, 3].map((i) => SWAY_KINDS[rig.sways?.[i]?.kind] ?? 0)) },
      uBreath: { value: 0 },
      uWind: { value: 1 },
      uStance: { value: 0 },
      uCrouch: { value: 0 },
      uTorsoShift: { value: 0 },
      uTorsoTwist: { value: 0 },
      uHeadNod: { value: 0 },
      uArmAngle: { value: 0 },
      uHandOffset: { value: new THREE.Vector2(0, 0) },
      uClothForce: { value: new THREE.Vector3(0, 0, 0) },
      uLeadFoot: { value: 0 },
    };

    this.allUniforms = { ...this.sharedUniforms, ...this.rigUniforms };

    // Smoothly damped pose state (preserves momentum & freezes crisply during hit-stop when dt === 0)
    this.state = {
      walk: 0,
      stance: 0,
      crouch: 0,
      torsoShift: 0,
      torsoTwist: 0,
      headNod: 0,
      armAngle: 0,
      handX: 0,
      handY: 0,
      clothTrail: 0,
      clothLift: 0,
      clothBillow: 0,
      leadFoot: 0,
    };

    const cached = getCachedParts(this.sourceImage, spriteKey, rig, 'right');
    for (const partName of Object.keys(cached.geometries)) {
      const material = new THREE.MeshBasicMaterial({
        map: cached.textures[partName],
        transparent: true,
        alphaTest: 0.45,
        side: THREE.DoubleSide,
        forceSinglePass: true,
        color: tint,
        userData: { uniforms: this.allUniforms },
      });
      material.onBeforeCompile = patchArticulatedMaterial;
      material.customProgramCacheKey = () => 'unit-articulated-rig-v1';

      const mesh = new THREE.Mesh(cached.geometries[partName], material);
      mesh.position.z = PART_Z[partName] ?? 0;
      mesh.renderOrder = PART_RENDER_ORDER;
      mesh.frustumCulled = false;

      this.group.add(mesh);
      this.meshes[partName] = mesh;
      this.materials.push(material);
    }
  }

  /** Instantaneously switches mirrored facing (`'right'` | `'left'`) with zero re-slicing. */
  setFacing(facing) {
    this.facing = facing === 'left' ? 'left' : 'right';
    this.rigUniforms.uTurn.value = this.facing === 'right' ? 1 : -1;
  }

  /** Swaps to cached sliced part textures when the underlying canonical sprite image or facing changes. */
  setFacingTexture(texture, facing = this.facing) {
    this.setFacing(facing);
    const image = texture?.image;
    if (!isReadyImage(image) || image === this.sourceImage) return;
    this.sourceImage = image;
    const cached = getCachedParts(image, this.spriteKey, this.rig, 'right');
    for (const [partName, mesh] of Object.entries(this.meshes)) {
      const nextTex = cached.textures[partName];
      if (!nextTex || mesh.material.map === nextTex) continue;
      mesh.material.map = nextTex;
      mesh.material.needsUpdate = true;
    }
  }

  /** Applies the active lighting preset tint uniformly across every articulated body part. */
  setTint(hex) {
    for (const material of this.materials) material.color.setHex(hex);
  }

  /** Advances articulated battle kinematics for idle, walk, windup, strike, cast, and recoil poses. */
  updatePose({
    clock = 0,
    dt = 0,
    realDt = dt,
    actionState = 'idle',
    stridePhase = 0,
    swingProgress = 0,
    wind = 1,
    weary = false,
    hasAegis = false,
    hasTaunt = false,
    side = null,
    reduced = false,
  } = {}) {
    const u = this.rigUniforms;
    u.uArtTime.value = clock;
    if (side === 1 || side === -1) {
      this.facing = side > 0 ? 'right' : 'left';
      u.uTurn.value = side;
    }

    const k = clamp01(swingProgress);
    const windLevel = reduced ? 0 : Math.max(0, wind);
    const braced = hasAegis || hasTaunt;
    const pace = weary ? 4.8 : braced ? 2.4 : 2.9;
    const rawBreath = reduced ? 0 : Math.sin(clock * pace + u.uArtPhase.value);
    const breathScale = weary ? 1.6 : braced ? 0.65 : 1.0;

    let targetWalk = 0;
    let targetStance = 0;
    let targetCrouch = 0;
    let targetTorsoShift = 0;
    let targetTorsoTwist = 0;
    let targetHeadNod = 0;
    let targetArmAngle = 0;
    let targetHandX = 0;
    let targetHandY = 0;
    let targetClothTrail = 0;
    let targetClothLift = 0;
    let targetClothBillow = 0;
    let targetLeadFoot = 0;
    let rate = 12;

    switch (actionState) {
      case 'walk': {
        targetWalk = 1;
        targetCrouch = 0.012;
        targetTorsoShift = 0.022;
        targetHeadNod = reduced ? 0 : Math.sin(stridePhase * 2 - 0.6) * 0.016;
        targetClothTrail = -0.022;
        targetClothBillow = reduced ? 0 : 0.22;
        rate = 16;
        break;
      }
      case 'windup': {
        const coil = 1 - (1 - k) ** 2;
        targetStance = 0.55 * coil;
        targetCrouch = 0.042 * coil;
        targetTorsoShift = -0.038 * coil;
        targetTorsoTwist = -0.55 * coil;
        targetHeadNod = -0.05 * coil;
        targetArmAngle = 0.44 * coil;
        targetHandX = -0.068 * coil;
        targetHandY = -0.028 * coil;
        targetClothTrail = -0.072 * coil;
        targetClothLift = -0.026 * coil;
        targetClothBillow = reduced ? 0 : 0.35 * coil;
        rate = 20;
        break;
      }
      case 'strike': {
        const snap = 1 - (1 - k) ** 3;
        targetStance = 0.72;
        targetCrouch = 0.026;
        targetLeadFoot = snap;
        targetTorsoShift = lerp(-0.025, 0.056, snap);
        targetTorsoTwist = Math.sin(snap * Math.PI * 0.85) * 0.9;
        targetHeadNod = 0.04 * snap;
        targetArmAngle = lerp(0.32, -0.56, snap);
        targetHandX = lerp(-0.045, 0.098, snap);
        targetHandY = -0.028 * Math.sin(k * Math.PI) + 0.032 * snap;
        targetClothTrail = lerp(-0.065, 0.042, snap);
        targetClothLift = -0.018 * Math.sin(k * Math.PI);
        targetClothBillow = reduced ? 0 : 0.65 * Math.sin(k * Math.PI);
        rate = 30;
        break;
      }
      case 'cast': {
        const lift = 1 - (1 - k) ** 2;
        const hum = reduced ? 0 : Math.sin(clock * 16 + u.uArtPhase.value) * 0.006 * lift;
        targetStance = 0.24 * lift;
        targetCrouch = -0.022 * lift;
        targetTorsoShift = -0.014 * lift;
        targetHeadNod = -0.08 * lift;
        targetArmAngle = -0.46 * lift;
        targetHandX = 0.020 * lift;
        targetHandY = -0.078 * lift + hum;
        targetClothTrail = -0.048 * lift;
        targetClothLift = -0.055 * lift;
        targetClothBillow = reduced ? 0 : 0.95 * lift;
        rate = 15;
        break;
      }
      case 'recoil': {
        const jolt = Math.sin(Math.min(1, 0.25 + k * 0.75) * Math.PI * 0.65);
        targetStance = 0.45 * jolt;
        targetCrouch = 0.032 * jolt;
        targetTorsoShift = -0.058 * jolt;
        targetTorsoTwist = -0.45 * jolt;
        targetHeadNod = 0.16 * jolt;
        targetArmAngle = 0.36 * jolt;
        targetHandX = -0.062 * jolt;
        targetHandY = -0.036 * jolt;
        targetClothTrail = -0.088 * jolt;
        targetClothLift = -0.042 * jolt;
        targetClothBillow = reduced ? 0 : 0.75 * jolt;
        rate = 32;
        break;
      }
      default: {
        // idle: poised, braced guard (Aegis/Taunt), or weary low-HP droop
        if (braced) {
          targetStance = 0.36;
          targetCrouch = 0.024;
          targetTorsoShift = 0.014;
          targetArmAngle = -0.14;
          targetHandX = 0.024;
          targetHandY = -0.014;
        } else if (weary) {
          targetCrouch = 0.022;
          targetTorsoShift = 0.016;
          targetHeadNod = 0.08 + rawBreath * 0.03;
          targetArmAngle = 0.08;
          targetHandY = 0.016;
        }
        rate = 11;
        break;
      }
    }

    // Smoothly approach pose targets on battle time `dt` (attack strikes freeze at peak during hit-stop,
    // while incoming `recoil` snaps in immediately on `realDt` alongside impact shiver & flash).
    const stepDt = dt > 0 ? dt : actionState === 'recoil' ? realDt * 0.5 : 0;
    if (stepDt > 0) {
      const blend = reduced ? 1 : 1 - Math.exp(-stepDt * rate);
      const s = this.state;
      s.walk = lerp(s.walk, targetWalk, blend);
      s.stance = lerp(s.stance, targetStance, blend);
      s.crouch = lerp(s.crouch, targetCrouch, blend);
      s.torsoShift = lerp(s.torsoShift, targetTorsoShift, blend);
      s.torsoTwist = lerp(s.torsoTwist, targetTorsoTwist, blend);
      s.headNod = lerp(s.headNod, targetHeadNod, blend);
      s.armAngle = lerp(s.armAngle, targetArmAngle, blend);
      s.handX = lerp(s.handX, targetHandX, blend);
      s.handY = lerp(s.handY, targetHandY, blend);
      s.clothTrail = lerp(s.clothTrail, targetClothTrail, blend);
      s.clothLift = lerp(s.clothLift, targetClothLift, blend);
      s.clothBillow = lerp(s.clothBillow, targetClothBillow, blend);
      s.leadFoot = lerp(s.leadFoot, targetLeadFoot, blend);
    }

    const s = this.state;
    u.uWalk.value = s.walk;
    u.uStride.value = stridePhase;
    u.uBreath.value = rawBreath * breathScale * (1 - Math.min(1, s.walk) * 0.65);
    u.uWind.value = windLevel;
    u.uStance.value = s.stance;
    u.uCrouch.value = s.crouch;
    u.uTorsoShift.value = s.torsoShift;
    u.uTorsoTwist.value = s.torsoTwist;
    u.uHeadNod.value = s.headNod;
    u.uArmAngle.value = s.armAngle;
    u.uHandOffset.value.set(s.handX, s.handY);
    u.uClothForce.value.set(s.clothTrail, s.clothLift, s.clothBillow);
    u.uLeadFoot.value = s.leadFoot;
  }

  dispose() {
    this.group.removeFromParent();
    for (const material of this.materials) material.dispose();
    this.materials = [];
    this.meshes = {};
  }
}

/**
 * Safely creates an `ArticulatedBattleRig` when `spriteKey` has a rig in `figureRigs.js` and `texture.image` is a
 * loaded canvas/image/bitmap with non-zero dimensions; otherwise returns `null` so `UnitView` falls back seamlessly.
 */
export function createArticulatedBattleRig(texture, spriteKey, options = {}) {
  const rig = resolveBattleRig(spriteKey);
  if (!rig || rig.legs?.length !== 2 || !isReadyImage(texture?.image)) return null;
  return new ArticulatedBattleRig(texture, spriteKey, rig, options);
}
