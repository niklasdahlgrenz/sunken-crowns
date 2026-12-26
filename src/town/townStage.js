import * as THREE from 'three';
import { CITY_LAYOUTS } from '../data/cityLayouts.js';
import { prefersReducedMotion } from '../settings.js';
import { Daylight } from './daylight.js';
import { disposeEnhanceKit } from './enhance.js';
import { isIndoors } from './hourLight.js';
import { findLamps, spotOf } from './lamplight.js';
import { buildLayers } from './layers.js';
import { Lens } from './lens.js';
import { LampSwitch, addWindows } from './townGlow.js';
import { ParticleKit } from './particles.js';
import { ASPECT, EYE_HEIGHT, HALF_FIELD, PITCH, UP, groundPoint, toPainting } from './perspective.js';
import { fitView, frameOf } from './townCamera.js';

// Draws a town in depth: the layers of its painting, whoever walks between them, the camera that follows, and the
// evening light on top. It knows nothing about the game; townEngine.js tells it what is where.

const FOLLOW = 0.36; // how far the eye travels along with Tala: the rest is framing, so no gap opens too wide
const MAX_PIXEL_RATIO = 2;
const MAX_PIXELS = 2_600_000;
const SLOW_FRAME = 21; // milliseconds
const STEPS = [1, 0.8, 0.64]; // shares of the full resolution, for slower machines

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

/** The larger of two values, without a kink where one takes over from the other. */
function softMax(a, b, softness = 1.5) {
  if (b === -Infinity) return a;
  return (a + b + Math.hypot(a - b, softness)) / 2;
}

const RING_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv - 0.5;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RING_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uAlpha;
  uniform float uFill;
  varying vec2 vUv;
  void main() {
    float r = length(vUv) * 2.0;
    float ring = smoothstep(0.74, 0.86, r) * (1.0 - smoothstep(0.88, 1.0, r));
    float a = (ring + uFill * (1.0 - smoothstep(0.0, 1.0, r))) * uAlpha;
    gl_FragColor = vec4(uColor * a, a * 0.55);
  }
`;

export class TownStage {
  /**
   * `hour`: one of HOURS in data/townHours.js; left out, the hour of the painting. `windows`: those of the plan, or what
   * stories have made of them.
   */
  constructor(canvas, cut, plan, sceneId, hour, windows = plan.windows) {
    this.canvas = canvas;
    this.plan = plan;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.renderer.autoClear = false;
    this.daylight = new Daylight(sceneId, plan.evening, hour);
    this.light = {
      ...this.daylight.uniforms,
      uTime: { value: 0 },
      uUp: { value: new THREE.Vector3(...UP) },
      uSky: { value: null },
      uLand: { value: null },
      uLandBox: { value: new THREE.Vector4() },
      uWind: { value: plan.air?.wind ?? 1 }, // see wind.js
    };
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, ASPECT, 1, 2000);
    this.camera.rotation.x = -PITCH;
    this.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.room = isIndoors(sceneId) ? CITY_LAYOUTS[sceneId].image : null;
    this.kindled = new Map(); // spotOf(lamp) -> how brightly it burns, of those that somebody has to light
    this.arrangeLamps(windows ?? []);
    this.disposables = buildLayers(this.renderer, this.scene, cut, plan, this.light, this.lamps, this.anisotropy);
    this.particles = new ParticleKit(this.light);
    this.hangLamps();
    this.rings = [];

    this.shot = { x: 50, y: 60, zoom: 1 }; // what the camera frames right now, see townCamera.js
    this.indoors = 0;
    this.speed = { step: 0, frames: 0, time: 0 };
    this.lens = new Lens(this.renderer, this.daylight, this.light);
  }

  /**
   * The lit windows and lanterns of the scene, or other ones than before because a story has lit a lamp or put one out. What
   * they throw on the ground and on walls is worked out as the town opens and stays; people pass through the new light.
   */
  lightWindows(windows) {
    const isSame = windows.length === this.windows.length && windows.every((lamp, i) => lamp === this.windows[i]);
    if (isSame) return;
    this.arrangeLamps(windows);
    this.hangLamps();
  }

  /** What burns, and what is painted as if it did although a story has put it out: that stays dark, whoever comes to light it. */
  arrangeLamps(windows) {
    const burning = new Set(windows.map(spotOf));
    const out = (this.plan.windows ?? []).filter((lamp) => !burning.has(spotOf(lamp)));
    this.windows = windows;
    this.putOut = new Set(out.map(spotOf));
    this.lamps = findLamps({ ...this.plan, windows: [...windows, ...out] }, Boolean(this.room));
    for (const lamp of this.lamps) if (lamp.window) lamp.share = this.getShare(lamp.window);
    this.painted = [...windows, ...out];
  }

  hangLamps() {
    const { scene, plan, light, room, painted } = this;
    for (const thing of this.glows ?? []) thing.dispose();
    this.glowGroup?.removeFromParent();
    this.glowGroup = new THREE.Group();
    scene.add(this.glowGroup);
    this.lampSwitch = new LampSwitch();
    this.glows = addWindows(this.glowGroup, painted, light, { room, lampSwitch: this.lampSwitch, things: plan.things });
    for (const lamp of painted) if (this.getShare(lamp) !== 1) this.lampSwitch.set(lamp, this.getShare(lamp));
  }

  isOut(lamp) {
    return this.putOut.has(spotOf(lamp));
  }

  /** How brightly a lamp burns: 0 dark, 1 as bright as this hour has it. */
  getShare(lamp) {
    return this.isOut(lamp) ? 0 : (this.kindled.get(spotOf(lamp)) ?? 1);
  }

  /** Somebody lights a lamp of the scene, or it goes out until somebody does; see lampRound.js. */
  kindle(lamp, share) {
    this.kindled.set(spotOf(lamp), share);
    this.lampSwitch.set(lamp, this.getShare(lamp));
    for (const other of this.lamps) {
      if (other.window && spotOf(other.window) === spotOf(lamp)) other.share = this.getShare(lamp);
    }
  }

  /** Lamps, as in `windows`, suddenly burn bright at any hour, first as unsteadily as somebody laughs, until calmFlare(). */
  flareUp(lamps) {
    this.putOutFlare();
    const strength = { value: 0 };
    const group = new THREE.Group();
    this.scene.add(group);
    this.flare = { strength, group, time: 0, isOver: false, things: addWindows(group, lamps, { ...this.light, uWindows: strength }) };
  }

  calmFlare() {
    if (this.flare) this.flare.isOver = true;
  }

  putOutFlare() {
    for (const thing of this.flare?.things ?? []) thing.dispose();
    this.flare?.group.removeFromParent();
    this.flare = null;
  }

  updateFlare(dt) {
    const { flare } = this;
    if (!flare) return;
    flare.time += dt;
    const { strength, time } = flare;
    if (flare.isOver) {
      strength.value -= dt * 0.7;
      if (strength.value <= 0) this.putOutFlare();
      return;
    }
    const laugh = prefersReducedMotion() ? 0 : Math.exp(-time * 0.5) * (0.5 + 0.4 * Math.sin(time * 12));
    strength.value = Math.min(1, time / 0.35) * (1 + laugh);
  }

  /** A flat ring on the ground: { set(x, y, radius, color, alpha, fill), hide() }. */
  createRing() {
    const material = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color() }, uAlpha: { value: 0 }, uFill: { value: 0 } },
      vertexShader: RING_VERTEX,
      fragmentShader: RING_FRAGMENT,
      transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.ringShape ??= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(this.ringShape, material);
    mesh.renderOrder = 4;
    mesh.visible = false;
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    this.disposables.push(material);
    return {
      set: (x, y, radius, [r, g, b], alpha, fill = 0) => {
        mesh.visible = alpha > 0.01;
        mesh.position.set(...groundPoint(x, y));
        mesh.scale.set(radius * 2, 1, radius * 2);
        material.uniforms.uColor.value.setRGB(r, g, b, THREE.NoColorSpace);
        material.uniforms.uAlpha.value = alpha;
        material.uniforms.uFill.value = fill;
      },
      hide: () => (mesh.visible = false),
    };
  }

  // =========================================================================
  // CAMERA
  // =========================================================================
  resize(width, height) {
    this.width = width;
    this.height = height;
    const full = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO, Math.sqrt(MAX_PIXELS / (width * height)));
    this.ratio = full * STEPS[this.speed.step];
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(width, height, false);
    this.lens.resize(Math.round(width * this.ratio), Math.round(height * this.ratio));
    this.view = fitView(width, height);
    this.aim();
  }

  /** Points the camera at its shot. */
  aim() {
    const { x, y, zoom } = this.shot;
    const { wide, high, x: middleX, y: middleY } = frameOf(this.shot, this.view);
    const focus = groundPoint(clamp(x, 0, 100), clamp(y, 20, 100));
    const home = groundPoint(50, 58);
    const sway = prefersReducedMotion() ? 0 : Math.sin(this.light.uTime.value * 0.23) * 0.5;
    const { camera } = this;
    const follow = FOLLOW * Math.min(1.5, zoom);
    const eyeZ = (focus[2] - home[2]) * FOLLOW * 0.55;
    // How the spot looks from the painter's eye and from here: the frame shifts so that it stays in its place.
    const [sin, cos] = [Math.sin(PITCH), Math.cos(PITCH)];
    const depthOf = (z, pz) => EYE_HEIGHT * sin - (z - pz) * cos;
    const seen = (px, pz) => {
      const depth = depthOf(focus[2], pz);
      const up = -EYE_HEIGHT * cos - (focus[2] - pz) * sin;
      return { depth, x: (focus[0] - px) / depth / (HALF_FIELD * ASPECT), y: up / depth / HALF_FIELD };
    };
    const painted = seen(0, 0);
    const near = depthOf(focus[2], eyeZ) / painted.depth;
    const [ax, ay] = [near / wide, near / high];
    const bx = (painted.x - (middleX / 50 - 1)) / wide;

    // Going sideways, the eye uncovers at the front what lies beyond the edge of the painting. It goes only as far as the
    // near corners of the picture show the painting, or a little of its mirrored margin.
    const front = Math.min(100, middleY + high * 50);
    const beyond = 0.8 + 2.4 * clamp((wide - 0.6) / 0.35, 0, 1);
    const limitAt = (side) => {
      const corner = groundPoint(50 + side * (50 + beyond), front);
      const [here, there] = [1 / depthOf(corner[2], eyeZ), 1 / depthOf(focus[2], eyeZ)];
      if (here - there < 1e-4) return side * Infinity;
      return (corner[0] * here - focus[0] * there + ((bx - side) * HALF_FIELD * ASPECT) / ax) / (here - there);
    };
    const wanted = (focus[0] - home[0]) * follow + sway;
    camera.position.set(-softMax(-softMax(wanted, limitAt(-1)), -limitAt(1)), EYE_HEIGHT, eyeZ);
    camera.updateMatrixWorld();
    const now = seen(camera.position.x, eyeZ);
    // Coming forward, it would uncover the lower edge, where the painting runs out: the frame moves up by that much.
    const below = groundPoint(50, 98.8)[2];
    const lowest = (-EYE_HEIGHT * cos - (below - eyeZ) * sin) / depthOf(below, eyeZ) / HALF_FIELD;
    const rest = (painted.y - (1 - middleY / 50)) / high;
    const by = rest - softMax(0, ay * (lowest - now.y) + rest + 1 - 2 * (this.shot.covered ?? 0), 0.02);
    const matrix = camera.projectionMatrix.elements;
    matrix[0] = ax / (HALF_FIELD * ASPECT);
    matrix[5] = ay / HALF_FIELD;
    matrix[8] = -(bx - ax * now.x);
    matrix[9] = -(by - ay * now.y);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    this.particles.pixels.value = (matrix[5] * this.height * this.ratio) / 2;
  }

  /** Where a point in space is on the stage, in CSS pixels. */
  toScreen([x, y, z], result = {}) {
    const p = this.probe ?? (this.probe = new THREE.Vector3());
    p.set(x, y, z).project(this.camera);
    result.x = ((p.x + 1) / 2) * this.width;
    result.y = ((1 - p.y) / 2) * this.height;
    return result;
  }

  /** The ground below a pixel of the stage, in percent of the painting. */
  toGround(px, py) {
    const p = this.probe ?? (this.probe = new THREE.Vector3());
    p.set((px / this.width) * 2 - 1, 1 - (py / this.height) * 2, 0.5).unproject(this.camera).sub(this.camera.position);
    const distance = -EYE_HEIGHT / Math.min(-0.01, p.y);
    const [x, y] = toPainting([this.camera.position.x + p.x * distance, 0, this.camera.position.z + p.z * distance]);
    return { x, y };
  }

  /** Pixels of the stage per unit of space at a painted spot on the ground. */
  scaleAt(x, y) {
    const [, py, pz] = groundPoint(x, y);
    const view = (EYE_HEIGHT - py) * Math.sin(PITCH) - (pz - this.camera.position.z) * Math.cos(PITCH);
    return (this.camera.projectionMatrix.elements[5] * this.height) / 2 / view;
  }

  // =========================================================================
  // ONE FRAME
  // =========================================================================
  /**
   * Asks for the shaders of everything that hangs in the scene, also of what nobody sees yet. The driver makes them beside the
   * game; one that is first met in the middle of a walk stops the picture, for up to a second.
   */
  prepareShaders() {
    const { renderer, scene, camera, lens } = this;
    renderer.setRenderTarget(lens.targets.sharp); // a shader is made for the place that it draws to
    this.awaited = [...renderer.compile(scene, camera), ...lens.prepareShaders(camera)];
    renderer.setRenderTarget(null);
  }

  /** Whether all of them are there. A material that is gone by now has no program. */
  areShadersReady() {
    const { properties } = this.renderer;
    return this.awaited.every((material) => properties.get(material).currentProgram?.isReady() ?? true);
  }

  render(dt, frameTime, { skipSpeedWatch = false } = {}) {
    if (!skipSpeedWatch) this.watchSpeed(frameTime); // before anything is drawn: another resolution empties the canvas
    this.light.uTime.value += dt;
    this.daylight.update(dt);
    this.updateFlare(dt);
    this.aim();
    const focus = this.toScreen(groundPoint(clamp(this.shot.x, 0, 100), clamp(this.shot.y, 20, 100)), this.focusPoint ??= {});
    this.lens.render(this.scene, this.camera, {
      focus: 1 - focus.y / this.height + 0.07,
      across: focus.x / this.width,
      depth: this.speed.step === 2 ? 0 : Math.min(1.5, 0.35 + this.shot.zoom * 0.6),
      indoors: this.indoors,
      isFast: this.speed.step === 0,
    });
  }

  /** Steps resolution down when genuinely slow, and steps back up when frames stay comfortably fast. */
  watchSpeed(frameTime) {
    const { speed } = this;
    if (!(frameTime > 0) || frameTime > 200) return;
    speed.frames += 1;
    speed.time += frameTime;
    if (speed.time < 1500) return;
    const avg = speed.time / speed.frames;
    speed.frames = 0;
    speed.time = 0;
    if (avg > SLOW_FRAME + 3) {
      speed.slow = (speed.slow ?? 0) + 1;
      speed.fast = 0;
      if (speed.slow >= 2 && speed.step < STEPS.length - 1) {
        speed.slow = 0;
        speed.step += 1;
        this.resize(this.width, this.height);
      }
    } else if (avg < 18 && speed.step > 0) {
      speed.fast = (speed.fast ?? 0) + 1;
      speed.slow = 0;
      if (speed.fast >= 3) {
        speed.fast = 0;
        speed.step -= 1;
        this.resize(this.width, this.height);
      }
    } else {
      speed.slow = 0;
      speed.fast = 0;
    }
  }

  dispose() {
    this.putOutFlare();
    for (const thing of [...this.disposables, ...this.glows]) thing.dispose();
    this.ringShape?.dispose();
    this.particles.dispose();
    this.lens.dispose();
    disposeEnhanceKit(this.renderer);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
