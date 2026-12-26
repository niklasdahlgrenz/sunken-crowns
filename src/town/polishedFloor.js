import * as THREE from 'three';
import { prefersReducedMotion } from '../settings.js';
import { FOOT_LINE, POSE } from './figureModel.js';
import { LAND, PAINTED } from './layerShaders.js';
import { groundPoint, heightAlong } from './perspective.js';

// A floor so smooth that it shows the people on it, and light that runs along the lines painted in it.
//
// Only a scene with `floor` has one: {
//   mirror   [[y, strength], …] how clearly people are reflected at a height of the painting, 0..1; between the given heights
//            it is interpolated. 0 where the ground is no mirror: on steps, for example
//   veins    [{ line: [[x, y], …], start }] the painted lines. A gleam enters at the first point of each one after it has
//            traveled `start` percent elsewhere (0), so that branches light up when it passes them
//   color    [r, g, b] of the light
// }
// A reflection is the puppet itself, drawn once more upside down below its feet: one more small mesh for each person.

const BLUR = 1.7; // levels of the smaller copies of a picture: polished stone shows no sharp edge
const LENGTH = 0.92; // of a reflection, compared with the person
const TINT = [0.86, 0.86, 1.06];
const WATER_TINT = [0.66, 0.92, 1]; // in the shallows, see shallows.js
const SPEED = 15; // of the light, in percent of the painting per second
const PAUSE = 150; // the way between two gleams, in percent
const VEIN = 0.34; // half the width of the light, in units of space
const GOLD = [1, 0.82, 0.46];
const toVec3 = (color) => `vec3(${color.map((value) => value.toFixed(2)).join(', ')})`;

const MIRROR_VERTEX = /* glsl */ `
  ${POSE}
  uniform vec3 uUp;
  uniform float uWade;
  varying vec2 vGround;
  void main() {
    vec2 q = placeFigure(poseFigure());
    q.y += uHop;
    vUv = uv;
    vHeight = q.y;
    // Each foot touches its own reflection, and the body goes with the near one.
    float sole = ${FOOT_LINE} - (part > 0.5 && part < 1.5 ? uFeet.y : uFeet.w);
    if (uWade > 0.0) sole = uWade; // the mirror is the surface of the water
    vec3 below = vec3(modelMatrix[3]) + (vec3(q.x, 0.0, 0.0) + uUp * (sole - (q.y - sole) * ${LENGTH.toFixed(2)})) * uSize;
    // It is seen on the floor: where the look at a point below meets the ground.
    vec3 look = below - cameraPosition;
    vec3 spot = cameraPosition + look * (cameraPosition.y / max(0.01, -look.y));
    if (uWade > 0.0) spot.x += sin(spot.z * 2.6 + uTime * 1.9) * 0.02 * uSize * (vHeight - uWade);
    vGround = spot.xz;
    gl_Position = part > 5.5 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(spot, 1.0);
  }
`;

const MIRROR_FRAGMENT = /* glsl */ `
  ${LAND}
  uniform sampler2D uSheet;
  uniform float uFade;
  uniform float uMirror;
  uniform float uWade;
  varying vec2 vUv;
  varying float vHeight;
  varying vec2 vGround;
  void main() {
    if (vHeight < uWade) discard;
    vec4 paint = texture2D(uSheet, vUv, ${BLUR.toFixed(2)});
    float share = uMirror * uFade * (1.0 - 0.8 * smoothstep(0.0, 0.95, vHeight)) * landAt(vGround);
    if (paint.a * share < 0.004) discard;
    vec3 tint = uWade > 0.0 ? ${toVec3(WATER_TINT)} : ${toVec3(TINT)};
    gl_FragColor = vec4(paint.rgb * tint, paint.a) * share;
  }
`;

const VEIN_VERTEX = /* glsl */ `
  attribute vec3 vein; // across (-1..1), how far the light has come, and 0 at both ends
  varying vec3 vVein;
  void main() {
    vVein = vein;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

const VEIN_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uUnrest;
  uniform vec3 uColor;
  uniform float uWindows; // these lines are lamps, too: they burn brighter after dark
  varying vec3 vVein;
  void main() {
    float behind = fract((uTime * ${SPEED.toFixed(1)} - vVein.y) / ${PAUSE.toFixed(1)}) * ${PAUSE.toFixed(1)}; // percent behind the gleam
    float gleam = smoothstep(0.0, 1.2, behind) * exp(-behind * 0.11) * uUnrest;
    float across = exp(-vVein.x * vVein.x * 5.0) - 0.0067;
    float a = across * vVein.z * (0.1 * uWindows * uWindows * uWindows + 0.9 * gleam);
    gl_FragColor = vec4(uColor * a, a * 0.5 * gleam);
  }
`;

/** Every line as a ribbon on the ground: one mesh for all of them. */
function createVeins(veins) {
  const position = [];
  const vein = [];
  const index = [];
  for (const { line, start = 0 } of veins) {
    let way = start;
    line.forEach(([x, y], i) => {
      const [before, after] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]].map((point) => groundPoint(...point));
      if (i > 0) way += Math.hypot(x - line[i - 1][0], y - line[i - 1][1]);
      const [dx, dz] = [after[0] - before[0], after[2] - before[2]];
      const share = VEIN / Math.hypot(dx, dz);
      const [px, , pz] = groundPoint(x, y);
      const at = position.length / 3;
      for (const side of [-1, 1]) {
        position.push(px - dz * share * side, 0, pz + dx * share * side);
        vein.push(side, way, i === 0 || i === line.length - 1 ? 0 : 1);
      }
      if (i > 0) index.push(at - 2, at - 1, at, at, at - 1, at + 1);
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('vein', new THREE.Float32BufferAttribute(vein, 3));
  geometry.setIndex(index);
  return geometry;
}

export class PolishedFloor {
  constructor({ scene, light, disposables }, { mirror = [[0, 0], [100, 0]], veins = [], color = GOLD }) {
    this.mirror = mirror;
    if (veins.length === 0) return;
    const geometry = createVeins(veins);
    const material = new THREE.ShaderMaterial({
      ...PAINTED, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uTime: light.uTime, uWindows: light.uWindows, uUnrest: { value: prefersReducedMotion() ? 0 : 1 }, uColor: { value: new THREE.Vector3(...color) } },
      vertexShader: VEIN_VERTEX, fragmentShader: VEIN_FRAGMENT,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2.8; // on the painted floor, under every shadow
    scene.add(mesh);
    disposables.push(geometry, material);
  }

  /** Shows a puppet in the floor below its feet; `y` is where it stands. */
  reflect(puppet, y) {
    puppet.reflection ??= this.addReflection(puppet);
    const strength = heightAlong(this.mirror, y);
    puppet.reflection.visible = strength > 0.01;
    puppet.uniforms.uMirror.value = strength;
  }

  addReflection(puppet) {
    puppet.uniforms.uMirror = { value: 0 };
    const mesh = new THREE.Mesh(puppet.body.geometry, new THREE.ShaderMaterial({
      ...PAINTED, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // for the lens nothing glows here
      uniforms: puppet.uniforms, vertexShader: MIRROR_VERTEX, fragmentShader: MIRROR_FRAGMENT,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 3.4; // everything that stands on the floor hides it
    puppet.add(mesh);
    return mesh;
  }
}
