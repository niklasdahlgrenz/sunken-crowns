import * as THREE from 'three';
import { createCanvas } from './fill.js';
import { getHoursOf } from './hourLight.js';
import { PAINTED, RELIGHT_SKY } from './layers.js';
import { UP, paintedSky } from './perspective.js';
import { toSheet } from './sheet.js';
import { SKY_ORDER, SKY_UNIT, ShootingStar, Stars } from './skyLife.js';

// The sky of a town after dark: stars where the painted air is clear, and the moon of the game's own paintings (cut out
// of assets/cg_mist_sanctum.jpg by tools/cut-moon.mjs), which stands behind the clouds and makes their edges shine.
//
// `nightSky` in data/townHours.js: {
//   moon    [x, y, size] its place in the painted sky and its diameter, in percent; best near the painted light
//   stars   { area, amount, shooting }, as `air.stars` in townAir.js; they keep away from clouds by themselves
// }

const MOON = './assets/towns/moon.webp';
const HALO = 7; // times the size of the moon: how far its light reaches into the clouds
const [COLUMNS, ROWS] = [174, 98]; // of the small copy of the sky that tells where a cloud is

const MOON_VERTEX = /* glsl */ `
  varying vec2 vAway; // from the middle, 1 is the edge of the moon
  varying vec2 vSky;  // the place on the painted sky
  attribute vec2 sky;
  void main() {
    vAway = (uv * 2.0 - 1.0) * ${HALO}.0;
    vSky = sky;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

const MOON_FRAGMENT = /* glsl */ `
  ${RELIGHT_SKY}
  uniform sampler2D uPicture;
  uniform sampler2D uSky;
  uniform float uMoon;
  varying vec2 vAway;
  varying vec2 vSky;
  void main() {
    float cloud = smoothstep(uSkySteps.x, uSkySteps.z, cloudAt(texture2D(uSky, vSky).rgb));
    float away = length(vAway);
    vec4 disc = texture2D(uPicture, vAway * vec2(0.4, -0.4) + 0.5) * step(max(abs(vAway.x), abs(vAway.y)), 1.2);
    disc *= 1.0 - 0.72 * smoothstep(0.25, 0.9, cloud);
    float halo = max(0.0, 1.0 - away / ${HALO}.0);
    vec3 shine = vec3(0.62, 0.74, 1.0) * (pow(halo, 6.0) * 0.5 + halo * halo * (0.1 + 0.34 * cloud));
    gl_FragColor = vec4(shine * (1.0 - disc.a) + disc.rgb, disc.a) * uMoon;
  }
`;

/** Whether the painted air is clear at a spot of the sky, so that a star can be seen there. */
function readClearAir(sky, { sky: [low, middle], skyBy }) {
  const canvas = createCanvas(COLUMNS, ROWS);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(sky, 0, 0, COLUMNS, ROWS);
  const { data } = ctx.getImageData(0, 0, COLUMNS, ROWS);
  const limit = (low + (middle - low) * 0.9) * 255;
  return (x, y) => {
    const [across, down] = toSheet([x, y]);
    const at = (Math.floor((down / 100) * ROWS) * COLUMNS + Math.floor((across / 100) * COLUMNS)) * 4;
    return data[at] * skyBy[0] + data[at + 1] * skyBy[1] + data[at + 2] * skyBy[2] < limit;
  };
}

export class NightSky {
  constructor(stage, sky, sceneId, isCalm) {
    const hours = getHoursOf(sceneId);
    const { moon, stars } = hours.nightSky ?? {};
    this.stage = stage;
    this.effects = [];
    if (stars) {
      this.effects.push(new Stars(stage, { ...stars, isClear: readClearAir(sky, hours) }));
      if (stars.shooting && !isCalm) this.effects.push(new ShootingStar(stage, stars));
    }
    if (moon) this.hangMoon(moon);
  }

  hangMoon([x, y, size]) {
    const { stage } = this;
    const [middleX, middleY, middleZ] = paintedSky(x, y);
    const half = (size / 2) * SKY_UNIT * HALO;
    const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    const geometry = new THREE.BufferGeometry();
    const place = ([cx, cy]) => [middleX + cx * half, middleY + cy * half * UP[1], middleZ + cy * half * UP[2]];
    const skyOf = ([cx, cy]) => toSheet([x + (cx * size * HALO) / 2, y - (cy * size * HALO * 16) / 18]).map((v) => v / 100);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap(place), 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(corners.flatMap(([cx, cy]) => [(cx + 1) / 2, (cy + 1) / 2]), 2));
    geometry.setAttribute('sky', new THREE.Float32BufferAttribute(corners.flatMap(skyOf), 2));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    const picture = new THREE.TextureLoader().load(MOON);
    Object.assign(picture, { colorSpace: THREE.NoColorSpace, flipY: false, premultiplyAlpha: true });
    const material = new THREE.ShaderMaterial({
      ...PAINTED, uniforms: { ...stage.light, uPicture: { value: picture } }, vertexShader: MOON_VERTEX, fragmentShader: MOON_FRAGMENT,
    });
    this.moon = new THREE.Mesh(geometry, material);
    this.moon.frustumCulled = false;
    this.moon.renderOrder = SKY_ORDER + 0.02;
    stage.scene.add(this.moon);
    stage.disposables.push(geometry, material, picture);
  }

  update(time, dt) {
    const { now } = this.stage.daylight;
    if (this.moon) this.moon.visible = now.moon > 0.01;
    for (const effect of this.effects) {
      effect.group.setLevel(now.stars);
      if (now.stars > 0.01) effect.update(time, dt);
    }
  }
}
