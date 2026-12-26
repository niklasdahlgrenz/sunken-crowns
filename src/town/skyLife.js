import * as THREE from 'three';
import { CELL } from './particles.js';
import { paintedSky, uprightPoint } from './perspective.js';

// What happens far away, behind the town: stars that twinkle, a shooting star, lightning inside the clouds, birds.

export const SKY_ORDER = 0.4; // after the painted sky, before the land
export const SKY_UNIT = paintedSky(51, 50)[0] - paintedSky(50, 50)[0]; // one percent of the painting, out there
const random = (from, to) => from + Math.random() * (to - from);

const STAR_COLORS = [[1, 1, 1], [0.8, 0.9, 1], [1, 0.93, 0.76]];

const TRIES = 30; // to find a clear spot for a star

/** Stars inside `area`, [left, top, right, bottom] of the painted sky, where `isClear(x, y)`. */
export class Stars {
  constructor(stage, { area = [0, 0, 100, 34], amount = 34, colors = STAR_COLORS, size = 1, isClear = () => true }) {
    const [left, top, right, bottom] = area;
    const findSpot = () => {
      for (let i = 0; i < TRIES; i++) {
        const spot = [random(left, right), random(top, bottom)];
        if (isClear(...spot)) return spot;
      }
      return null;
    };
    this.group = stage.particles.createGroup(stage.scene, amount, SKY_ORDER);
    const spots = Array.from({ length: amount }, findSpot).filter(Boolean);
    this.all = spots.map((spot, i) => {
      this.group.dress(i, CELL.star, colors[i % colors.length], 1);
      const size01 = Math.random() ** 2; // many small ones, a few large ones
      return {
        at: paintedSky(...spot),
        size: (0.5 + size01 * 1.1) * size * SKY_UNIT, pace: random(0.5, 1.6), seed: random(0, 6),
      };
    });
  }

  update(time) {
    this.all.forEach(({ at, size, pace, seed }, i) => {
      const twinkle = 0.55 + 0.45 * Math.sin(time * pace + seed) * Math.sin(time * pace * 0.37 + seed * 2);
      this.group.move(i, at[0], at[1], at[2], twinkle * 0.95, size * (0.8 + twinkle * 0.3));
    });
    this.group.commit();
  }
}

const FALL_SECONDS = 1.3;

/** Now and then a star falls: `shooting` in the scene says how many seconds pass between two, [from, to]. */
export class ShootingStar {
  constructor(stage, { area = [0, 0, 100, 34], shooting }) {
    this.area = area;
    this.rest = shooting;
    this.wait = random(4, shooting[1]);
    this.age = 0;
    this.group = stage.particles.createGroup(stage.scene, 1, SKY_ORDER);
    this.group.dress(0, CELL.streak, [1, 0.98, 0.9], 1);
  }

  update(time, dt) {
    const { group } = this;
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.age === 0) {
      const [left, top, right, bottom] = this.area;
      this.at = paintedSky(random(left, right), random(top, (top + bottom) / 2));
      this.side = Math.random() < 0.5 ? 1 : -1;
    }
    this.age += dt / FALL_SECONDS;
    const way = this.age * 22 * SKY_UNIT;
    const alpha = Math.sin(Math.min(1, this.age) * Math.PI) * 0.75;
    // The picture of the streak is thin, so it does not have to be squeezed. A negative size mirrors it.
    group.move(0, this.at[0] + way * this.side, this.at[1] - way * 0.36, this.at[2], alpha, 7.5 * SKY_UNIT * this.side, -0.35);
    if (this.age >= 1) {
      group.hide(0);
      this.age = 0;
      this.wait = random(...this.rest);
    }
    group.commit();
  }
}

const CLOUD_VERTEX = /* glsl */ `
  varying vec2 vAway;
  void main() {
    vAway = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CLOUD_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uStrength;
  uniform float uSeed;
  varying vec2 vAway;
  void main() {
    vec2 p = vAway + vec2(sin(vAway.y * 5.0 + uSeed), sin(vAway.x * 4.0 + uSeed * 1.7)) * 0.16;
    float fade = max(0.0, 1.0 - length(p)) * smoothstep(1.0, 0.8, max(abs(vAway.x), abs(vAway.y)));
    gl_FragColor = vec4(uColor * fade * fade * uStrength, 0.0);
  }
`;

/**
 * Sheet lightning: clouds far away light up from inside, swell twice and fade within two seconds, and the town
 * answers with a hint of light. Never a hard flash and never more than one in several seconds, for the sake of players
 * who are sensitive to light; TownAir leaves it out when they asked for less motion.
 */
export class Lightning {
  constructor(stage, { places, every = [9, 20], color = [0.85, 0.88, 1.15], byDay = 1 }) {
    this.lens = stage.lens;
    this.daylight = stage.daylight;
    this.byDay = byDay;
    this.places = places;
    this.every = every;
    this.wait = random(3, every[0]);
    this.age = 0;
    this.uniforms = { uColor: { value: new THREE.Vector3(...color) }, uStrength: { value: 0 }, uSeed: { value: 0 } };
    // The clouds' own paint gets brighter, so their edges show and the dark between them stays dark.
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms, vertexShader: CLOUD_VERTEX, fragmentShader: CLOUD_FRAGMENT,
      transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending,
      blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    });
    this.cloud = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    this.cloud.frustumCulled = false;
    this.cloud.visible = false;
    this.cloud.renderOrder = SKY_ORDER;
    stage.scene.add(this.cloud);
    stage.disposables.push(material, this.cloud.geometry);
  }

  update(time, dt) {
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.age === 0) {
      const [x, y, radius] = this.places[Math.floor(Math.random() * this.places.length)];
      this.cloud.position.set(...paintedSky(x, y));
      this.cloud.scale.setScalar(radius * SKY_UNIT);
      this.uniforms.uSeed.value = random(0, 6);
      this.cloud.visible = true;
    }
    this.age += dt;
    const swell = (from, rise, fall) => {
      const t = this.age - from;
      return t < 0 ? 0 : t < rise ? Math.sin((t / rise) * Math.PI * 0.5) : Math.exp(-(t - rise) / fall);
    };
    const isDark = THREE.MathUtils.smoothstep(this.daylight.now.windows, 0.6, 1); // the lamps know it best
    const swollen = Math.min(1, swell(0, 0.3, 0.3) * 0.6 + swell(0.55, 0.35, 0.45) * 0.75);
    const strength = swollen * (this.byDay + (1 - this.byDay) * isDark);
    const isOver = this.age > 2.6;
    this.uniforms.uStrength.value = strength;
    this.lens.flash(isOver ? 0 : strength);
    if (!isOver) return;
    this.cloud.visible = false;
    this.age = 0;
    this.wait = random(...this.every);
  }
}

const BIRD_BASE = 25; // how far away they circle: as far as a thing that stands there

/** Gulls or swallows that circle together, and a great eagle that soars in wide arcs. `y`: between which heights. */
export class FarBirds {
  constructor(stage, { count = 0, eagle = false, x = 55, y = [8, 22], color = [1, 1, 1], size = 1 }) {
    const middle = (y[0] + y[1]) / 2;
    this.at = uprightPoint(x, middle, BIRD_BASE);
    this.unit = uprightPoint(x + 1, middle, BIRD_BASE)[0] - this.at[0];
    this.high = (uprightPoint(x, y[0], BIRD_BASE)[1] - this.at[1]) * 0.7;
    this.size = size * this.unit;
    this.count = count;
    this.eagle = eagle;
    this.group = stage.particles.createGroup(stage.scene, count + 1, BIRD_BASE);
    for (let i = 0; i < count; i++) this.group.dress(i, CELL.gull, color);
    this.group.dress(count, CELL.eagle, color);
    this.flock = Array.from({ length: count }, (_, i) => ({
      phase: i * 0.45 + random(0, 0.3), wide: random(9, 17), pace: random(0.2, 0.26), lift: random(-0.7, 0.7), beat: random(6, 8),
    }));
  }

  update(time) {
    const { group, at, unit, high, size, count } = this;
    this.flock.forEach(({ phase, wide, pace, lift, beat }, i) => {
      const turn = time * pace + phase;
      const roam = Math.sin(time * 0.031) * 26;
      // A few strokes, then they glide again.
      const isBeating = Math.sin(time * 0.7 + phase * 5) > 0.1;
      const wings = isBeating ? 0.2 + 0.75 * Math.sin(time * beat + phase) : 0.55;
      const x = at[0] + (roam + Math.cos(turn) * wide) * unit;
      const height = at[1] + (lift + Math.sin(turn * 1.7) * 0.2) * high;
      group.move(i, x, height, at[2] + Math.sin(turn) * wide * unit, 0.9, 1.45 * size, Math.cos(turn) * 0.3, wings);
    });
    if (this.eagle) {
      const turn = time * 0.11;
      const isBeating = Math.sin(time * 0.31) > 0.86;
      const wings = isBeating ? 0.35 + 0.6 * Math.sin(time * 5) : 0.62 + 0.06 * Math.sin(time * 0.9);
      const x = at[0] + Math.sin(turn) * 38 * unit;
      const height = at[1] + Math.sin(turn * 2.3) * high * 0.6;
      group.move(count, x, height, at[2] + Math.cos(turn) * 20 * unit, 0.95, 3.6 * size, Math.cos(turn) * -0.22, wings);
    }
    group.commit();
  }
}
