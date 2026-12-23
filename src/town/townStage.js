import * as THREE from 'three';
import { prefersReducedMotion } from '../settings.js';
import { buildLayers } from './layers.js';
import { ParticleKit } from './particles.js';
import { ASPECT, EYE_HEIGHT, HALF_FIELD, PITCH, UP, groundPoint, toPainting } from './perspective.js';

// Draws a town in depth: the layers of its painting, whoever walks between them, the camera that follows, and the
// evening light on top. It knows nothing about the game; townEngine.js tells it what is where.

const VIEW_SHARE = 0.58; // how much of the painting's height is in view
const FOLLOW = 0.36; // how far the eye travels along with Tala: the rest is framing, so no gap opens too wide
const PLAYER_LINE = 0.6; // she stands this far down the screen
const MAX_PIXEL_RATIO = 2;
const MAX_PIXELS = 2_600_000;
const SLOW_FRAME = 21; // milliseconds
const STEPS = [1, 0.8, 0.64]; // shares of the full resolution, for slower machines

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

const SCREEN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const BLUR_FRAGMENT = /* glsl */ `
  uniform sampler2D uImage;
  uniform vec2 uStep;
  varying vec2 vUv;
  void main() {
    vec3 sum = texture2D(uImage, vUv).rgb * 0.227;
    sum += (texture2D(uImage, vUv + uStep * 1.385).rgb + texture2D(uImage, vUv - uStep * 1.385).rgb) * 0.316;
    sum += (texture2D(uImage, vUv + uStep * 3.231).rgb + texture2D(uImage, vUv - uStep * 3.231).rgb) * 0.0703;
    gl_FragColor = vec4(sum, 1.0);
  }
`;

// The lens and the light: far and near blur softly, bright spots bloom, the low sun warms one side.
const LENS_FRAGMENT = /* glsl */ `
  uniform sampler2D uSharp;
  uniform sampler2D uSoft;
  uniform float uFocus;     // height on the screen that is sharp, 0..1 from below
  uniform float uDepth;     // how strongly the rest blurs
  uniform float uIndoors;
  uniform float uTime;
  uniform float uAspect;
  uniform vec2 uSlide;      // where the camera is, so the sunbeams stay in the sky
  uniform vec3 uWarm;
  uniform vec3 uCool;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec3 sharp = texture2D(uSharp, vUv).rgb;
    vec3 soft = texture2D(uSoft, vUv).rgb;
    float away = vUv.y - uFocus;
    float blur = smoothstep(0.24, 0.75, away) * 0.8 + smoothstep(0.24, 0.5, -away);
    vec3 color = mix(sharp, soft, clamp(blur * uDepth + uIndoors, 0.0, 1.0));

    vec3 bloom = max(soft - 0.72, 0.0);
    color += bloom * vec3(1.0, 0.76, 0.52) * 0.5;

    // Evening: gold from the upper left, violet in the shade on the far side.
    float side = clamp(vUv.x * 0.62 + (1.0 - vUv.y) * 0.5, 0.0, 1.0);
    float light = dot(color, vec3(0.299, 0.587, 0.114));
    vec3 grade = mix(uWarm, uCool, smoothstep(0.35, 1.05, side) * 0.75);
    grade = mix(grade * vec3(0.86, 0.84, 1.0), grade, smoothstep(0.05, 0.6, light));
    color *= grade;
    color = mix(vec3(light) * grade, color, 1.1);
    color = mix(color, color * color * (3.0 - 2.0 * color), 0.35);

    vec2 beam = vec2((vUv.x + uSlide.x) * uAspect + 0.35, 1.35 + uSlide.y - vUv.y);
    float angle = atan(beam.x, beam.y);
    float rays = sin(angle * 17.0 + uTime * 0.05) * 0.5 + sin(angle * 31.0 - uTime * 0.07) * 0.32 + sin(angle * 7.0) * 0.4;
    rays = smoothstep(0.1, 1.1, rays) * smoothstep(1.9, 0.25, length(beam)) * (1.0 - uIndoors);
    color += vec3(1.0, 0.78, 0.45) * rays * 0.13;

    vec2 corner = (vUv - 0.5) * vec2(1.0, 0.92);
    color *= 1.0 - smoothstep(0.32, 0.86, length(corner)) * 0.5;
    color = mix(color, color * vec3(0.62, 0.46, 0.34) + vec3(0.05, 0.02, 0.0), uIndoors);
    color += (hash(gl_FragCoord.xy) - 0.5) / 160.0;
    gl_FragColor = vec4(color, 1.0);
  }
`;

const GLOW_VERTEX = /* glsl */ `
  attribute vec4 lamp; // corner x, corner y, seed, flicker
  attribute vec3 tint;
  uniform float uTime;
  varying vec2 vCorner;
  varying vec3 vTint;
  void main() {
    vCorner = lamp.xy;
    float calm = 0.93 + 0.07 * sin(uTime * 1.3 + lamp.z * 5.0);
    float fire = 0.78 + 0.14 * sin(uTime * 9.0 + lamp.z) + 0.1 * sin(uTime * 17.0 + lamp.z * 3.0);
    vTint = tint * mix(calm, fire, lamp.w);
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

// A lit window: a bright pane in the middle and a halo around it.
const GLOW_FRAGMENT = /* glsl */ `
  varying vec2 vCorner;
  varying vec3 vTint;
  void main() {
    vec2 p = abs(vCorner) * 4.0;
    float pane = (1.0 - smoothstep(0.7, 1.15, p.x)) * (1.0 - smoothstep(0.7, 1.15, p.y));
    float halo = pow(max(0.0, 1.0 - length(vCorner)), 2.4);
    gl_FragColor = vec4(vTint * (pane * 0.5 + halo * 0.5), 0.0);
  }
`;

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
  constructor(canvas, painting, plate, plan) {
    this.canvas = canvas;
    this.plan = plan;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.renderer.autoClear = false;
    const { sun, shade, shadow, cast, warm, cool } = plan.evening;
    this.light = {
      uTime: { value: 0 },
      uUp: { value: new THREE.Vector3(...UP) },
      uSun: { value: new THREE.Vector3(...sun) },
      uShade: { value: new THREE.Vector3(...shade) },
      uShadow: { value: new THREE.Vector4(...shadow) },
      uCast: { value: new THREE.Vector2(...cast) },
      uLand: { value: null },
      uLandBox: { value: new THREE.Vector4() },
      uHazeColor: { value: new THREE.Vector3(0.98, 0.84, 0.74) },
    };
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, ASPECT, 1, 2000);
    this.camera.rotation.x = -PITCH;
    this.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.disposables = buildLayers(this.scene, painting, plate, plan, this.light, this.anisotropy);
    this.particles = new ParticleKit();
    this.addWindows(plan.windows);
    this.rings = [];

    this.shot = { x: 50, y: 60, zoom: 1 }; // what the camera frames right now
    this.indoors = 0;
    this.speed = { step: 0, frames: 0, time: 0 };
    this.setUpLens(warm, cool);
  }

  setUpLens(warm, cool) {
    const target = () => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, colorSpace: THREE.NoColorSpace });
    this.targets = { sharp: target(), softA: target(), softB: target() };
    const screen = (fragmentShader, uniforms) =>
      new THREE.ShaderMaterial({ uniforms, vertexShader: SCREEN_VERTEX, fragmentShader, depthTest: false, depthWrite: false });
    this.blur = screen(BLUR_FRAGMENT, { uImage: { value: null }, uStep: { value: new THREE.Vector2() } });
    this.lens = screen(LENS_FRAGMENT, {
      uSharp: { value: this.targets.sharp.texture },
      uSoft: { value: this.targets.softA.texture },
      uFocus: { value: 0.4 },
      uDepth: { value: 1 },
      uIndoors: { value: 0 },
      uTime: this.light.uTime,
      uAspect: { value: 1 },
      uSlide: { value: new THREE.Vector2() },
      uWarm: { value: new THREE.Vector3(...warm) },
      uCool: { value: new THREE.Vector3(...cool) },
    });
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.lens);
    this.screen.frustumCulled = false;
    this.screenScene = new THREE.Scene().add(this.screen);
    this.disposables.push(this.blur, this.lens, this.screen.geometry, ...Object.values(this.targets));
  }

  /** All lit windows of houses at the same depth share one mesh. */
  addWindows(windows) {
    for (const base of new Set(windows.map((w) => w.base))) {
      const [position, lamp, tint, index] = [[], [], [], []];
      windows.filter((w) => w.base === base).forEach(({ x, y, w, h, color = [1, 0.68, 0.28], flicker }, i) => {
        for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          position.push(...this.uprightPoint(x + cx * w * 2, y + cy * h * 2, base));
          lamp.push(cx, cy, i + x, flicker ? 1 : 0);
          tint.push(...color);
        }
        index.push(...[0, 1, 2, 0, 2, 3].map((k) => k + i * 4));
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
      geometry.setAttribute('lamp', new THREE.Float32BufferAttribute(lamp, 4));
      geometry.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3));
      geometry.setIndex(index);
      const material = new THREE.ShaderMaterial({
        uniforms: { uTime: this.light.uTime },
        vertexShader: GLOW_VERTEX,
        fragmentShader: GLOW_FRAGMENT,
        transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.frustumCulled = false;
      mesh.renderOrder = base + 0.05;
      this.scene.add(mesh);
      this.disposables.push(geometry, material);
    }
  }

  uprightPoint(x, y, base) {
    const [, , depth] = groundPoint(50, base);
    // Same sum as perspective.uprightPoint, a hair in front of the wall.
    const [px, py, pz] = groundPoint(x, y);
    const share = depth / pz;
    return [px * share, EYE_HEIGHT + (py - EYE_HEIGHT) * share, depth];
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
    const [w, h] = [Math.round(width * this.ratio), Math.round(height * this.ratio)];
    this.targets.sharp.setSize(w, h);
    for (const soft of [this.targets.softA, this.targets.softB]) soft.setSize(Math.ceil(w / 3), Math.ceil(h / 3));
    this.lens.uniforms.uAspect.value = width / height;
    const aspect = width / height / ASPECT;
    // Wide and tall windows alike stay inside the painting.
    this.viewHeight = Math.min(VIEW_SHARE, 0.97 / aspect, 0.97);
    this.viewWidth = this.viewHeight * aspect;
    this.aim();
  }

  /** Points the camera: `x`, `y` is the painted spot to follow; `zoom` 1 is the view while walking. */
  aim() {
    const { x, y, zoom } = this.shot;
    const [wide, high] = [this.viewWidth / zoom, this.viewHeight / zoom];
    // Where the frame lies on the painting, never beyond its edge.
    const middleX = clamp(x, wide * 50 + 0.5, 99.5 - wide * 50);
    const middleY = clamp(y + (0.5 - PLAYER_LINE) * high * 100, high * 50 + 0.5, 99.5 - high * 50);
    const focus = groundPoint(clamp(x, 0, 100), clamp(y, 20, 100));
    const home = groundPoint(50, 58);
    const sway = prefersReducedMotion() ? 0 : Math.sin(this.light.uTime.value * 0.23) * 0.5;
    const { camera } = this;
    const follow = FOLLOW * Math.min(1.5, zoom);
    camera.position.set((focus[0] - home[0]) * follow + sway, EYE_HEIGHT, (focus[2] - home[2]) * FOLLOW * 0.55);
    camera.updateMatrixWorld();

    // How the spot looks from the painter's eye and from here: the frame shifts so that it stays in its place.
    const [sin, cos] = [Math.sin(PITCH), Math.cos(PITCH)];
    const seen = (px, pz) => {
      const depth = EYE_HEIGHT * sin - (focus[2] - pz) * cos;
      const up = -EYE_HEIGHT * cos - (focus[2] - pz) * sin;
      return { depth, x: (focus[0] - px) / depth / (HALF_FIELD * ASPECT), y: up / depth / HALF_FIELD };
    };
    const painted = seen(0, 0);
    const now = seen(camera.position.x, camera.position.z);
    const near = now.depth / painted.depth;
    const [ax, ay] = [near / wide, near / high];
    const bx = (painted.x - (middleX / 50 - 1)) / wide;
    const by = (painted.y - (1 - middleY / 50)) / high;
    const matrix = camera.projectionMatrix.elements;
    matrix[0] = ax / (HALF_FIELD * ASPECT);
    matrix[5] = ay / HALF_FIELD;
    matrix[8] = -(bx - ax * now.x);
    matrix[9] = -(by - ay * now.y);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    this.particles.pixels.value = (matrix[5] * this.height * this.ratio) / 2;
    this.lens.uniforms.uSlide.value.set((middleX / 100 - 0.5) * 0.35, (0.5 - middleY / 100) * 0.3);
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
  render(dt, frameTime) {
    this.light.uTime.value += dt;
    this.aim();
    const { renderer, targets, lens, blur, screen } = this;
    const focus = this.toScreen(groundPoint(clamp(this.shot.x, 0, 100), clamp(this.shot.y, 20, 100)), this.focusPoint ??= {});
    lens.uniforms.uFocus.value = 1 - focus.y / this.height + 0.07;
    lens.uniforms.uDepth.value = this.speed.step === 2 ? 0 : Math.min(1.5, 0.35 + this.shot.zoom * 0.6);
    lens.uniforms.uIndoors.value = this.indoors;
    renderer.setRenderTarget(targets.sharp);
    renderer.render(this.scene, this.camera);

    screen.material = blur;
    const pass = (from, to, x, y) => {
      blur.uniforms.uImage.value = from.texture;
      blur.uniforms.uStep.value.set(x / to.width, y / to.height);
      renderer.setRenderTarget(to);
      renderer.render(this.screenScene, this.camera);
    };
    const reach = 1 + this.indoors * 1.6;
    pass(targets.sharp, targets.softB, reach, 0);
    pass(targets.softB, targets.softA, 0, reach);
    if (this.speed.step === 0) {
      pass(targets.softA, targets.softB, 1.7 * reach, 0);
      pass(targets.softB, targets.softA, 0, 1.7 * reach);
    }
    screen.material = lens;
    renderer.setRenderTarget(null);
    renderer.render(this.screenScene, this.camera);
    this.watchSpeed(frameTime);
  }

  /** Steps the resolution down when this machine needs longer than a frame for most of a second and a half. */
  watchSpeed(frameTime) {
    const { speed } = this;
    if (!(frameTime > 0) || frameTime > 200) return;
    speed.frames += 1;
    speed.time += frameTime;
    if (speed.time < 1500) return;
    const isSlow = speed.time / speed.frames > SLOW_FRAME;
    speed.frames = 0;
    speed.time = 0;
    speed.slow = isSlow ? (speed.slow ?? 0) + 1 : 0;
    if (speed.slow < 2 || speed.step >= STEPS.length - 1) return;
    speed.slow = 0;
    speed.step += 1;
    this.resize(this.width, this.height);
  }

  dispose() {
    for (const thing of this.disposables) thing.dispose();
    this.ringShape?.dispose();
    this.particles.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
