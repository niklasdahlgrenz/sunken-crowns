import * as THREE from 'three';
import { HALF_FIELD, groundPoint, paintedSky } from './perspective.js';

// What happens to the finished picture of a town: far and near blur softly, lights bloom, and the light of the hour
// lies over everything like a last thin wash. The paintings already carry their own light, so the wash stays thin.
//
// `evening` in the town's scene sets it for the hour of its painting, data/townHours.js for the others, and AS_PAINTED in
// hourLight.js holds what both leave out:
//   from       [x, y] the painted spot the light comes from
//   warm       what lit paint is multiplied with near that spot, close to 1; it hardly touches the whites
//   cool       what shadows are multiplied with far from it
//   rich       how strong the colours are: 1 is a touch more than on the painting, 0.9 about the same
//   spot       0 .. 1, a soft pool of light (in the colour `sun`) where Tala walks; the wide view has none
//   beams      { color, strength (0.1 .. 0.35), reach (1 is the height of the painting) } sunbeams out of `from`
//   bloom      0 .. 1, how far lights shine over their edges; only lights do, never bright paint
//   vignette   0 .. 1, how much darker the corners are
//   grain      0 .. 1, the watercolour paper under the paint
//   blur       0 .. 1, how soft the far and the near are

const PAPER = 256; // pixels per side of the tile of paper
const SPOT_GAIN = 1.6;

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
    vec4 sum = texture2D(uImage, vUv) * 0.227;
    sum += (texture2D(uImage, vUv + uStep * 1.385) + texture2D(uImage, vUv - uStep * 1.385)) * 0.316;
    sum += (texture2D(uImage, vUv + uStep * 3.231) + texture2D(uImage, vUv - uStep * 3.231)) * 0.0703;
    gl_FragColor = sum;
  }
`;

const LENS_FRAGMENT = /* glsl */ `
  uniform sampler2D uSharp;
  uniform sampler2D uSoft;    // its alpha is low where something shines, see townGlow.js
  uniform sampler2D uPaper;
  uniform float uFocus;       // height on the screen that is sharp, 0..1 from below
  uniform float uAcross;      // where Tala is from left to right, 0..1
  uniform float uClose;       // how many screens high the painting is
  uniform float uDepth;       // how strongly the rest blurs
  uniform float uIndoors;
  uniform float uTime;
  uniform float uAspect;
  uniform vec2 uFrom;         // where on the screen the light comes from
  uniform vec2 uSheet;        // how far the paper has slid along with the ground, in pixels
  uniform vec3 uWarm;
  uniform vec3 uCool;
  uniform vec3 uSun;
  uniform float uSpot;
  uniform float uRich;
  uniform vec4 uBeam;         // colour, strength
  uniform float uReach;
  uniform float uBloom;
  uniform float uVignette;
  uniform float uGrain;
  uniform float uFlash;       // distant lightning
  varying vec2 vUv;
  void main() {
    vec3 sharp = texture2D(uSharp, vUv).rgb;
    vec4 soft = texture2D(uSoft, vUv);
    float away = vUv.y - uFocus;
    float blur = smoothstep(0.24, 0.75, away) * 0.8 + smoothstep(0.24, 0.5, -away);
    vec3 color = mix(sharp, soft.rgb, clamp(blur * uDepth + uIndoors, 0.0, 1.0));

    color += soft.rgb * soft.rgb * (1.0 - soft.a) * uBloom * (1.0 - color);

    // The wash: lit paint is warm toward the light, shadows are cool away from it, and the whites of the paper stay
    // clean. Distances are those on the painting, so a spot keeps its colours when the camera comes closer.
    vec2 ray = (vUv - uFrom) * vec2(uAspect, 1.0) / uClose;
    float distance = length(ray);
    float light = dot(color, vec3(0.299, 0.587, 0.114));
    float shade = 1.0 - smoothstep(0.06, 0.34, light);
    float far = smoothstep(0.3, 1.7, distance);
    vec3 lit = mix(vec3(1.0), uWarm, 0.6 * (1.0 - far * 0.7) * (1.0 - smoothstep(0.55, 0.92, light) * 0.85));
    color *= mix(lit, mix(vec3(1.0), uCool, far), shade);
    color += vec3(0.01, 0.003, 0.02) * shade;
    color = mix(color, color * color * (3.0 - 2.0 * color), 0.16);
    color = max(vec3(0.0), mix(vec3(dot(color, vec3(0.299, 0.587, 0.114))), color, uRich));

    // The sun finds Tala: an oval on the ground, so it is wider than high.
    float near = length((vUv - vec2(uAcross, uFocus - 0.05)) * vec2(uAspect, 1.6)) / uClose;
    color += color * max(vec3(0.0), 1.0 - color) * uSun * uSpot * smoothstep(0.42, 0.0, near) * (1.0 - uIndoors);

    if (uBeam.a > 0.0) {
      float angle = atan(ray.x, -ray.y);
      float rays = sin(angle * 13.0 + uTime * 0.05) * 0.5 + sin(angle * 29.0 - uTime * 0.07) * 0.3 + sin(angle * 5.0 + 1.0) * 0.4;
      rays = smoothstep(-0.1, 1.2, rays) * smoothstep(uReach, uReach * 0.12, distance);
      color += uBeam.rgb * rays * uBeam.a * (1.0 - color) * (0.35 + light) * (1.0 - uIndoors);
    }

    color *= 1.0 + vec3(0.8, 0.85, 1.0) * uFlash;
    float corner = smoothstep(0.5, 1.0, length((vUv - 0.5) * vec2(1.0, 0.92)) * 1.25);
    color *= mix(vec3(1.0), vec3(0.56, 0.49, 0.56), corner * uVignette);
    color = mix(color, color * vec3(0.62, 0.46, 0.34) + vec3(0.05, 0.02, 0.0), uIndoors);
    color *= 1.0 + (texture2D(uPaper, (gl_FragCoord.xy + uSheet) / ${PAPER}.0).r - 0.5) * uGrain * 0.16;
    gl_FragColor = vec4(color, 1.0);
  }
`;

let cachedPaperPixels = null;

/** A tile of rough watercolour paper, lit from one side. It repeats without a seam (pixels cached once). */
function pressPaper() {
  if (!cachedPaperPixels) {
    let seed = 11;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const height = new Float32Array(PAPER * PAPER);
    for (const [cells, share] of [[32, 0.5], [64, 0.7], [128, 0.55]]) {
      const knots = Float32Array.from({ length: cells * cells }, random);
      const step = PAPER / cells;
      for (let y = 0; y < PAPER; y++) {
        for (let x = 0; x < PAPER; x++) {
          const [cx, cy] = [Math.floor(x / step), Math.floor(y / step)];
          const [fx, fy] = [x / step - cx, y / step - cy];
          const at = (dx, dy) => knots[((cy + dy) % cells) * cells + ((cx + dx) % cells)];
          const top = at(0, 0) + (at(1, 0) - at(0, 0)) * fx;
          const bottom = at(0, 1) + (at(1, 1) - at(0, 1)) * fx;
          height[y * PAPER + x] += (top + (bottom - top) * fy) * share;
        }
      }
    }
    cachedPaperPixels = new Uint8Array(PAPER * PAPER);
    for (let y = 0; y < PAPER; y++) {
      for (let x = 0; x < PAPER; x++) {
        const next = height[((y + 1) % PAPER) * PAPER + ((x + 1) % PAPER)];
        cachedPaperPixels[y * PAPER + x] = 128 + (height[y * PAPER + x] - next) * 150 + (random() - 0.5) * 26;
      }
    }
  }
  const paper = new THREE.DataTexture(cachedPaperPixels, PAPER, PAPER, THREE.RedFormat);
  paper.wrapS = paper.wrapT = THREE.RepeatWrapping;
  paper.needsUpdate = true;
  return paper;
}

export class Lens {
  /** `light` holds the uniforms the whole town shares, those of its `daylight` among them. */
  constructor(renderer, daylight, light) {
    this.renderer = renderer;
    this.daylight = daylight;
    this.anchor = new THREE.Vector3(...groundPoint(50, 58));
    this.probe = new THREE.Vector3();
    const target = () => new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, colorSpace: THREE.NoColorSpace });
    this.targets = { sharp: target(), softA: target(), softB: target() };
    this.paper = pressPaper();
    const screen = (fragmentShader, uniforms) =>
      new THREE.ShaderMaterial({ uniforms, vertexShader: SCREEN_VERTEX, fragmentShader, depthTest: false, depthWrite: false });
    this.blur = screen(BLUR_FRAGMENT, { uImage: { value: null }, uStep: { value: new THREE.Vector2() } });
    this.glass = screen(LENS_FRAGMENT, {
      uSharp: { value: this.targets.sharp.texture },
      uSoft: { value: this.targets.softA.texture },
      uPaper: { value: this.paper },
      uFocus: { value: 0.4 },
      uAcross: { value: 0.5 },
      uClose: { value: 1 },
      uDepth: { value: 1 },
      uIndoors: { value: 0 },
      uTime: light.uTime,
      uAspect: { value: 1 },
      uFrom: { value: new THREE.Vector2() },
      uSheet: { value: new THREE.Vector2() },
      uWarm: light.uWarm,
      uCool: light.uCool,
      uSun: light.uSun,
      uSpot: { value: 0 },
      uRich: light.uRich,
      uBeam: light.uBeam,
      uReach: light.uReach,
      uBloom: light.uBloom,
      uVignette: light.uVignette,
      uGrain: light.uGrain,
      uFlash: { value: 0 },
    });
    this.screen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.glass);
    this.screen.frustumCulled = false;
    this.screenScene = new THREE.Scene().add(this.screen);
  }

  /** See TownStage.prepareShaders(). Returns the materials. */
  prepareShaders(camera) {
    const { renderer, targets, blur, glass, screen, screenScene } = this;
    return [[blur, targets.softA], [glass, null]].map(([material, target]) => {
      screen.material = material;
      renderer.setRenderTarget(target);
      renderer.compile(screenScene, camera);
      return material;
    });
  }

  /** In device pixels. */
  resize(width, height) {
    this.targets.sharp.setSize(width, height);
    for (const soft of [this.targets.softA, this.targets.softB]) soft.setSize(Math.ceil(width / 3), Math.ceil(height / 3));
    this.glass.uniforms.uAspect.value = width / height;
  }

  /** Lightning far away brightens the town a little. `strength`: 0..1. */
  flash(strength) {
    this.glass.uniforms.uFlash.value = strength * 0.08;
  }

  /** Keeps the light in its place in the painted sky, and the paper's grain on the ground, while the camera moves. */
  follow(camera) {
    const { uFrom, uSheet, uClose, uSpot } = this.glass.uniforms;
    const { width, height } = this.targets.sharp;
    const { from, spot } = this.daylight.now;
    const { x, y } = this.probe.fromArray(paintedSky(...from)).project(camera);
    uFrom.value.set((x + 1) / 2, (y + 1) / 2);
    uClose.value = camera.projectionMatrix.elements[5] * HALF_FIELD;
    uSpot.value = spot * SPOT_GAIN * THREE.MathUtils.smoothstep(uClose.value, 1.1, 1.7);
    this.probe.copy(this.anchor).project(camera);
    uSheet.value.set(-Math.round((this.probe.x * width) / 2) % PAPER, -Math.round((this.probe.y * height) / 2) % PAPER);
  }

  /**
   * `focus`: the height on the screen that is sharp, 0..1 from below; `across`: where Tala is from left to right;
   * `depth`: how strongly the rest blurs.
   */
  render(scene, camera, { focus, across, depth, indoors, isFast }) {
    const { renderer, targets, glass, blur, screen } = this;
    this.follow(camera);
    glass.uniforms.uFocus.value = focus;
    glass.uniforms.uAcross.value = across;
    glass.uniforms.uDepth.value = depth * this.daylight.now.blur;
    glass.uniforms.uIndoors.value = indoors;
    renderer.setRenderTarget(targets.sharp);
    renderer.render(scene, camera);

    screen.material = blur;
    const pass = (from, to, x, y) => {
      blur.uniforms.uImage.value = from.texture;
      blur.uniforms.uStep.value.set(x / to.width, y / to.height);
      renderer.setRenderTarget(to);
      renderer.render(this.screenScene, camera);
    };
    const reach = 1 + indoors * 1.6;
    pass(targets.sharp, targets.softB, reach, 0);
    pass(targets.softB, targets.softA, 0, reach);
    if (isFast) {
      pass(targets.softA, targets.softB, 1.7 * reach, 0);
      pass(targets.softB, targets.softA, 0, 1.7 * reach);
    }
    screen.material = glass;
    renderer.setRenderTarget(null);
    renderer.render(this.screenScene, camera);
  }

  dispose() {
    for (const thing of [this.blur, this.glass, this.paper, this.screen.geometry, ...Object.values(this.targets)]) thing.dispose();
  }
}
