import { prefersReducedMotion } from '../settings.js';
import { Flyers, Fog, Glitter, Motes, Sparkles } from './drift.js';
import { CELL } from './particles.js';
import { NightSky } from './nightSky.js';
import { groundPoint } from './perspective.js';
import { FirePlume, Plume, Spray } from './plumes.js';
import { FarBirds, Lightning, ShootingStar, Stars } from './skyLife.js';
import { addFlames, addWindows } from './townGlow.js';

// The air of a town. Dust under running feet, sparks from an anvil and the glints of hidden things belong to every town;
// everything else comes from `air` in its scene, and from `chimneys: [{ x, y, base, size, color }]`.
//
// All of it is optional. Places are percent of the painting, `area` is [left, top, right, bottom] in percent, `size` is
// a factor (1), `amount` a number of particles, colours are [r, g, b] from 0 to 1. Except for `wind`, `dust` and
// `lightning`, every field takes one object or a list of them. What needs `base` belongs to the thing with that base.
//   wind       1: how hard it blows; negative to the left. Smoke, petals, flames and trees feel the same gusts
//   dust       colour of the ground's dust
//   fires      { x, y, base, size, w, pool, glow } a living flame with glow, embers, smoke and a pool of light. x, y is
//              the foot of the painted flame (where it leaves the bowl), `size` its height, `w` its width (size * 0.42)
//   steam      { x, y, base, size, color, aim } sighs out of a vent; `aim: [right, up]` in units, [0, 5.5]
//   spray      { x, y, w, base, size, amount, color } the cloud at the foot of a waterfall; `base` where the fall begins
//   glitter    { shape, amount, color, size } light on the water inside an outline
//   petals     { kind, area, amount, colors, size } kind: 'petal', 'leaf', 'blossom', 'snow', or 'ember', which rises
//   motes      { kind, area, amount, colors, size } points of light in the air; kind: 'mote' or 'firefly'
//   fog        { area, amount, size (in units, 20), alpha, color, up, base } wisps that glide over the ground
//   sparkles   { x, y, w, h, base, amount, color, size } rise around a crystal
//   stars      { area, amount, colors, size, shooting: [from, to] } twinkle; seconds between two shooting stars
//   lightning  { places: [[x, y, radius], ...], every: [from, to], color, byDay } glows softly inside distant clouds. In a bright
//              blue sky it would look like a second sun: `byDay` is how strong it still is in the morning and by day, 1
//   birds      { count, eagle, x, y: [from, to], color, size } gulls that circle far away around x; `eagle: true`
// Players who asked for less motion get no lightning, shooting stars, birds, petals, embers, spray or steam.

const DUST = 24;
const DUST_COLOR = [0.96, 0.84, 0.66];
const SPARKS = 26;
const SPARKS_PER_BLOW = 9;
const GLINTS = 4;
const FIRE_WIDTH = 0.42; // a painted flame's usual width, compared to its height, both in percent
const random = (from, to) => from + Math.random() * (to - from);
const toList = (value = []) => [value].flat(); // of nothing, one object or a list

/** Every fire has a flame that moves, a glow around it and light on the ground. */
function lightFires(stage, fires) {
  const all = fires.map((fire) => ({ w: fire.size * FIRE_WIDTH, pool: fire.size * 1.9, ...fire }));
  const glows = all.map(({ x, y, w, size, base, pool, glow, color }) => ({
    x, y: y - size * 0.35, w: w * 0.9, h: size * 0.6, base, pool, glow, color, reach: size * 0.62, kind: 'hearth',
  }));
  stage.disposables.push(...addFlames(stage.scene, all, stage.light), ...addWindows(stage.scene, glows, stage.light));
}

export class TownAir {
  /** `sky` is the picture of the painted sky, `sceneId` the name of the scene. */
  constructor(stage, sky, sceneId) {
    const { plan, particles, scene } = stage;
    const { dust = DUST_COLOR, ...air } = plan.air ?? {};
    const fires = toList(air.fires);
    const isCalm = prefersReducedMotion();
    this.light = stage.light;
    this.daylight = stage.daylight;
    this.effects = [];
    // `share`: the field of the hour's light that says how much of it there is, see data/townHours.js.
    const add = (list, create, share) => this.effects.push(...toList(list).map((spec) => ({ effect: create(spec), share: share?.(spec) })));
    const addLively = (list, create, share) => !isCalm && add(list, create, share);

    lightFires(stage, fires);
    add(plan.chimneys, (spec) => new Plume(stage, 'smoke', spec));
    add(air.motes, (spec) => new Motes(stage, spec), ({ kind }) => (kind === 'firefly' ? 'fireflies' : 'motes'));
    add(air.fog, (spec) => new Fog(stage, spec));
    add(air.glitter, (spec) => new Glitter(stage, spec));
    add(air.sparkles, (spec) => new Sparkles(stage, spec));
    add(air.stars, (spec) => new Stars(stage, spec), () => 'stars');
    addLively(fires, (spec) => new FirePlume(stage, spec));
    addLively(air.steam, (spec) => new Plume(stage, 'steam', spec));
    addLively(air.spray, (spec) => new Spray(stage, spec));
    addLively(air.petals, (spec) => new Flyers(stage, spec));
    addLively(toList(air.stars).filter(({ shooting }) => shooting), (spec) => new ShootingStar(stage, spec), () => 'stars');
    addLively(air.lightning, (spec) => new Lightning(stage, spec));
    addLively(air.birds, (spec) => new FarBirds(stage, spec), () => 'birds');
    this.stage = stage;
    this.newBirds = new Set(); // that a story has brought

    this.nightSky = new NightSky(stage, sky, sceneId, isCalm);

    this.low = particles.createGroup(scene, DUST, 5);
    this.dust = Array.from({ length: DUST }, (_, i) => {
      this.low.dress(i, CELL.puff, dust);
      return { age: 1, x: 0, z: 0, drift: 0 };
    });
    this.high = particles.createGroup(scene, SPARKS + GLINTS, 150);
    this.sparks = Array.from({ length: SPARKS }, (_, i) => {
      this.high.dress(i, CELL.spark, [1, 0.66, 0.24], 1);
      return { age: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
    });
    for (let i = 0; i < GLINTS; i++) this.high.dress(SPARKS + i, CELL.star, [1, 0.84, 0.4], 1);
    this.glints = []; // hidden things that catch the light, set by townEngine.js
  }

  /** More birds far away, since a story has ended. */
  inviteBirds(specs) {
    if (prefersReducedMotion()) return;
    for (const spec of specs) {
      if (this.newBirds.has(spec)) continue;
      this.newBirds.add(spec);
      this.effects.push({ effect: new FarBirds(this.stage, spec), share: 'birds' });
    }
  }

  raiseDust(x, y, facing) {
    const puff = this.dust.reduce((oldest, p) => (p.age > oldest.age ? p : oldest));
    puff.age = 0;
    [puff.x, , puff.z] = groundPoint(x, y);
    puff.drift = facing === 'right' ? -1 : 1;
  }

  /** A shower of sparks from a painted spot on the ground, `up` units above it. */
  strike(x, y, up) {
    const [px, , pz] = groundPoint(x, y);
    let left = SPARKS_PER_BLOW;
    for (const spark of this.sparks) {
      if (left === 0) break;
      if (spark.age < 1) continue;
      Object.assign(spark, { age: 0, x: px, y: up, z: pz, vx: random(-5, 5), vy: random(3, 9), vz: random(-2, 3) });
      left -= 1;
    }
  }

  update(dt) {
    const time = this.light.uTime.value;
    const wind = this.light.uWind.value;
    const { now } = this.daylight;
    for (const { effect, share } of this.effects) {
      if (share) effect.group.setLevel(now[share]);
      if (!share || now[share] > 0.01) effect.update(time, dt, wind);
    }
    this.nightSky.update(time, dt);
    this.updateDust(dt);
    this.updateSparks(dt);
    this.updateGlints(time);
    this.high.commit();
  }

  updateDust(dt) {
    this.dust.forEach((puff, i) => {
      if (puff.age >= 1) return this.low.hide(i);
      puff.age += dt / 0.6;
      const { x, z, drift, age } = puff;
      return this.low.move(i, x + drift * age * 1.6, 0.3 + age * 0.8, z + 0.1, Math.max(0, 1 - age) * 0.55, 1 + age * 2.2, i);
    });
    this.low.commit();
  }

  updateSparks(dt) {
    this.sparks.forEach((spark, i) => {
      if (spark.age >= 1) return this.high.hide(i);
      spark.age += dt / 0.55;
      spark.vy -= 26 * dt;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
      spark.z += spark.vz * dt;
      return this.high.move(i, spark.x, spark.y, spark.z, Math.max(0, 1 - spark.age), 0.7);
    });
  }

  updateGlints(time) {
    for (let i = 0; i < GLINTS; i++) {
      const spot = this.glints[i];
      if (!spot) {
        this.high.hide(SPARKS + i);
        continue;
      }
      const beat = 0.5 + 0.5 * Math.sin(time * 2.4 + i);
      const [x, , z] = groundPoint(spot.x, spot.y);
      this.high.move(SPARKS + i, x, 0.8, z, 0.55 + beat * 0.45, 2.6 + beat * 1.9);
    }
  }
}
