import * as THREE from 'three';
import { ASPECT, EYE_HEIGHT, HALF_FIELD, PITCH } from './perspective.js';
import { WIND } from './wind.js';

// How the pieces of a town are painted and moved: see layers.js.

// ShaderMaterial flags for colours that are already multiplied by their alpha. Order comes from renderOrder alone.
export const PAINTED = {
  transparent: true,
  depthTest: false,
  depthWrite: false,
  side: THREE.DoubleSide,
  blending: THREE.CustomBlending,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
};

/** GLSL: how much land there is at a point of the ground plane. Beyond the cliffs a shadow falls on nothing. */
export const LAND = /* glsl */ `
  uniform sampler2D uLand;
  uniform vec4 uLandBox; // corner and size on the painting, in percent
  float landAt(vec2 ground) {
    vec2 view = vec2(-${EYE_HEIGHT.toFixed(2)}, ground.y);
    float depth = -(view.x * ${Math.sin(PITCH).toFixed(6)} + view.y * ${Math.cos(PITCH).toFixed(6)});
    float up = (view.x * ${Math.cos(PITCH).toFixed(6)} - view.y * ${Math.sin(PITCH).toFixed(6)}) / depth;
    vec2 spot = vec2(ground.x / depth / ${(HALF_FIELD * ASPECT).toFixed(6)} + 1.0, 1.0 - up / ${HALF_FIELD.toFixed(6)}) * 50.0;
    return texture2D(uLand, (spot - uLandBox.xy) / uLandBox.zw).a;
  }
`;

/** GLSL: the paint in the light of the hour. Its bright and its dark parts change on their own; see hourLight.js. */
export const RELIGHT = /* glsl */ `
  uniform vec3 uLit;
  uniform vec3 uDim;
  uniform vec4 uLift;  // colour, and how strong the colours of the paint are
  uniform float uPale; // how much of the tint of the brightest paint goes: white sails and clouds under another sun
  vec3 relight(vec4 paint) {
    float light = dot(paint.rgb, vec3(0.299, 0.587, 0.114));
    float bright = smoothstep(0.1, 0.8, light / max(paint.a, 0.02));
    vec3 color = max(vec3(0.0), mix(vec3(light), paint.rgb, uLift.a));
    color *= mix(uDim, uLit, bright);
    color = mix(color, vec3(light * 1.03), uPale * smoothstep(0.45, 0.8, light / max(paint.a, 0.02)));
    return color + uLift.rgb * paint.a;
  }
`;

// Everything a thing can do: trees sway, bells swing, ships rock, wheels turn, crystals float, flags flutter.
const MOVED = /* glsl */ `
  attribute vec3 local;   // across and down the thing, 0..1, and how high above its foot
  uniform float uTime;
  uniform float uSway;
  uniform vec3 uHang;     // the point it hangs from or turns around, and how narrow the wheel is painted
  uniform vec4 uTurn;     // swing, rock (radians), spin (radians per second), seed
  uniform vec2 uFloat;    // height, speed
  uniform vec4 uFlutter;  // amount, and which edge is held: left, right, top
  ${WIND}
  vec3 moved(vec3 p) {
    float wind = windAt(p.x, uTime);
    float gust = abs(wind);
    float bend = local.z * local.z * uSway;
    p.x += bend * wind * 0.16 + bend * gust * (sin(uTime * 1.1 + p.x * 0.09) * 0.34 + sin(uTime * 2.7 + p.x * 0.8 + p.y * 0.7) * 0.09);
    p.y += bend * gust * sin(uTime * 2.1 + p.x * 0.9) * 0.07;
    if (uFlutter.x > 0.0) {
      float reach = dot(uFlutter.yzw, vec3(local.x, 1.0 - local.x, local.y));
      float wave = sin(uTime * 4.6 * (0.8 + 0.2 * gust) - reach * 6.0 + local.y * 1.3 + uTurn.w) * uFlutter.x * reach * gust;
      p.y += wave * (1.0 - uFlutter.w);
      p.x += wave * (uFlutter.w + 0.35);
    }
    float angle = uTurn.x * sin(uTime * 1.9 + uHang.x) * gust + uTurn.y * sin(uTime * 0.8 + uTurn.w) + uTurn.z * uTime;
    if (angle != 0.0) {
      // The painter looked down at it: a circle stays a circle on the painting, not in space.
      vec2 round = vec2(1.0 / uHang.z, ${Math.cos(PITCH).toFixed(6)});
      vec2 arm = (p.xy - uHang.xy) * round;
      arm = vec2(arm.x * cos(angle) - arm.y * sin(angle), arm.x * sin(angle) + arm.y * cos(angle));
      p.xy = uHang.xy + arm / round;
    }
    p.y += uFloat.x * sin(uTime * uFloat.y + uTurn.w);
    return p;
  }
`;

export const THING_VERTEX = /* glsl */ `
  ${MOVED}
  attribute vec3 lamp;    // what the lamps around it throw on this spot, see lamplight.js
  varying vec2 vUv;
  varying vec3 vLamp;
  void main() {
    vUv = uv;
    vLamp = lamp;
    gl_Position = projectionMatrix * viewMatrix * vec4(moved(position), 1.0);
  }
`;

export const THING_FRAGMENT = /* glsl */ `
  ${RELIGHT}
  uniform sampler2D uPaint;
  uniform vec2 uTexel;   // of the picture of all pieces
  uniform vec3 uRim;
  uniform float uLamplight;
  uniform float uShines; // 1 for what gives light of its own
  varying vec3 vLamp;
  uniform float uHaze;
  uniform vec3 uHazeColor;
  uniform vec4 uGlow; // colour, and how strongly it breathes
  uniform float uClock;
  uniform vec4 uTurn;
  varying vec2 vUv;
  void main() {
    vec4 paint = texture2D(uPaint, vUv);
    if (paint.a < 0.004) discard;
    vec3 color = mix(relight(paint), paint.rgb, uShines * uLamplight);
    if (uRim.b > 0.0) {
      // The low sun or the moon catches the edges that face the sky.
      float open = 1.0 - texture2D(uPaint, vUv + vec2(-1.6, -2.6) * uTexel).a;
      color += uRim * (0.25 + paint.rgb) * open * paint.a;
    }
    color = mix(color, uHazeColor * paint.a, uHaze);
    color += paint.rgb * vLamp * uLamplight;
    color += uGlow.rgb * paint.rgb * uGlow.a * (0.6 + 0.4 * sin(uClock * 1.3 + uTurn.w));
    gl_FragColor = vec4(color, paint.a);
  }
`;

export const SHADE_VERTEX = /* glsl */ `
  ${MOVED}
  varying vec2 vGround;
  uniform vec2 uCast;
  varying vec2 vUv;
  varying float vUp;
  void main() {
    vUv = uv;
    vec3 spot = moved(position);
    vUp = max(0.0, spot.y);
    vec3 p = vec3(spot.x + vUp * uCast.x, 0.0, spot.z + vUp * uCast.y);
    vGround = p.xz;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const SHADE_FRAGMENT = /* glsl */ `
  ${LAND}
  varying vec2 vGround;
  uniform sampler2D uPaint;
  uniform vec4 uShadow;
  varying vec2 vUv;
  varying float vUp;
  void main() {
    float a = texture2D(uPaint, vUv, 3.5).a * uShadow.a * 0.62 * exp(-vUp * 0.045) * landAt(vGround);
    gl_FragColor = vec4(uShadow.rgb * a, a);
  }
`;

export const FLAT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

export const LAND_VERTEX = /* glsl */ `
  attribute vec3 lamp;
  varying vec2 vUv;
  varying vec3 vLamp;
  void main() {
    vUv = uv;
    vLamp = lamp;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

export const LAND_FRAGMENT = /* glsl */ `
  ${RELIGHT}
  uniform sampler2D uPaint;
  uniform float uLamplight;
  varying vec2 vUv;
  varying vec3 vLamp;
  void main() {
    vec4 paint = texture2D(uPaint, vUv);
    if (paint.a < 0.004) discard;
    gl_FragColor = vec4(relight(paint) + paint.rgb * vLamp * uLamplight, paint.a);
  }
`;

/** GLSL: the painted sky at another hour. Its brightness says where the air is clear and where a cloud is lit. */
export const RELIGHT_SKY = /* glsl */ `
  uniform vec3 uSkyLow;
  uniform vec3 uSkyMiddle;
  uniform vec3 uSkyHigh;
  uniform vec3 uSkyTop;
  uniform float uSkyOwn;
  uniform vec3 uSkySteps; // how bright clear air, shaded and lit cloud are painted
  uniform vec3 uSkyBy;
  float cloudAt(vec3 paint) {
    return dot(paint, uSkyBy);
  }
  vec3 relightSky(vec3 paint, float height) {
    float cloud = cloudAt(paint);
    vec3 color = mix(uSkyLow, uSkyMiddle, smoothstep(uSkySteps.x, uSkySteps.y, cloud));
    color = mix(color, uSkyHigh, smoothstep(uSkySteps.y, uSkySteps.z, cloud));
    color *= 0.94 + 0.3 * (cloud - uSkySteps.y); // what the brush left between the steps
    color *= mix(uSkyTop, vec3(1.0), smoothstep(0.04, 0.42, height));
    return mix(color, paint, uSkyOwn);
  }
`;

// Two copies of the paint slide along the current, each fading out before it has to jump back. SKY is defined for the
// sky, which has its own light.
export const FLOW_FRAGMENT = /* glsl */ `
  #ifdef SKY
  ${RELIGHT_SKY}
  #else
  ${RELIGHT}
  #endif
  uniform sampler2D uPaint;
  uniform vec2 uFlow;
  uniform float uSpeed;
  uniform float uTime;
  uniform float uGlint;
  uniform vec3 uSun;
  uniform float uHaze;
  uniform vec3 uHazeColor;
  uniform float uSkyline; // below this line of the picture nothing drifts
  varying vec2 vUv;
  void main() {
    float cover = texture2D(uPaint, vUv).a;
    if (cover < 0.004) discard;
    vec2 flow = uFlow * smoothstep(uSkyline, uSkyline - 0.09, vUv.y);
    float offset = sin(vUv.x * 23.0) * 0.13 + sin(vUv.y * 17.0 + vUv.x * 9.0) * 0.1;
    float t = uTime * uSpeed + offset;
    float a = fract(t), b = fract(t + 0.5);
    vec2 ripple = vec2(sin(vUv.y * 60.0 + uTime * 2.6), sin(vUv.x * 48.0 - uTime * 2.1)) * 0.0035 * uGlint;
    vec3 first = texture2D(uPaint, vUv - flow * (a - 0.5) + ripple).rgb;
    vec3 second = texture2D(uPaint, vUv - flow * (b - 0.5) + ripple).rgb;
    vec3 color = mix(first, second, abs(a * 2.0 - 1.0));
    #ifdef SKY
    color = relightSky(color, vUv.y);
    #else
    color = relight(vec4(color, 1.0));
    #endif
    float crest = smoothstep(0.55, 0.95, dot(color, vec3(0.333))) * uGlint;
    color += uSun * crest * (0.3 + 0.35 * sin(uTime * 2.1 + vUv.x * 37.0 + vUv.y * 51.0));
    gl_FragColor = vec4(mix(color, uHazeColor, uHaze) * cover, cover);
  }
`;

export const MIST_VERTEX = /* glsl */ `
  attribute vec3 bank; // corner x, corner y, seed
  uniform float uTime;
  varying vec2 vUv;
  varying float vSeed;
  void main() {
    vUv = bank.xy * 0.5 + 0.5;
    vSeed = bank.z;
    vec3 p = position;
    p.x += sin(uTime * 0.09 + bank.z * 2.0) * 4.0;
    p.y += sin(uTime * 0.13 + bank.z) * 0.9;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

export const MIST_FRAGMENT = /* glsl */ `
  uniform sampler2D uPaint;
  uniform float uTime;
  uniform vec3 uMistTop;
  uniform vec3 uMistBottom;
  uniform float uDense;
  varying vec2 vUv;
  varying float vSeed;
  void main() {
    float a = texture2D(uPaint, vUv + vec2(sin(uTime * 0.07 + vSeed), 0.0) * 0.02).a * uDense;
    gl_FragColor = vec4(mix(uMistBottom, uMistTop, smoothstep(0.75, 0.2, vUv.y)) * a, a);
  }
`;
