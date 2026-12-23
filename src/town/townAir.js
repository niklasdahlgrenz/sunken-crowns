import { prefersReducedMotion } from '../settings.js';
import { CELL } from './particles.js';
import { groundPoint, uprightPoint } from './perspective.js';

// What floats in the air of a town: chimney smoke, sparks, dust under running feet, petals, spray and glints.

const SMOKE = 11; // puffs per chimney
const DUST = 24;
const SPARKS = 26;
const PETALS = 26;
const MOTES = 34;
const SPRAY = 26;
const GLINTS = 4;

const PETAL_COLORS = [[1, 0.8, 0.86], [1, 0.95, 0.96], [0.82, 0.9, 0.6]];
const random = (from, to) => from + Math.random() * (to - from);

export class TownAir {
  constructor(stage) {
    const { plan, particles, scene } = stage;
    this.calm = prefersReducedMotion();
    this.time = 40;
    this.smoke = plan.chimneys.map(({ x, y, base }) => ({
      at: uprightPoint(x, y, base),
      group: particles.createGroup(scene, SMOKE, base + 0.2),
    }));
    this.low = particles.createGroup(scene, DUST, 5);
    this.dust = Array.from({ length: DUST }, () => ({ age: 1, at: [0, 0, 0], drift: 0 }));
    this.high = particles.createGroup(scene, SPARKS + PETALS + MOTES + SPRAY + GLINTS, 150);
    this.sparks = Array.from({ length: SPARKS }, () => ({ age: 1, at: [0, 0, 0], speed: [0, 0, 0] }));
    this.petals = Array.from({ length: PETALS }, (_, i) => ({
      x: random(0, 66), y: random(30, 96), up: random(0, 16), spin: random(0, 6), color: PETAL_COLORS[i % 3],
    }));
    this.motes = Array.from({ length: MOTES }, () => ({ x: random(2, 92), y: random(38, 96), up: random(1, 9), seed: random(0, 9) }));
    this.fall = plan.waters.at(-1).shape;
    this.glints = [];
  }

  raiseDust(x, y, facing) {
    const puff = this.dust.reduce((oldest, p) => (p.age > oldest.age ? p : oldest));
    puff.age = 0;
    puff.at = groundPoint(x, y);
    puff.drift = facing === 'right' ? -1 : 1;
  }

  /** A shower of sparks from a painted spot on the ground, `up` units above it. */
  strike(x, y, up) {
    const [px, , pz] = groundPoint(x, y);
    let left = 9;
    for (const spark of this.sparks) {
      if (left === 0) break;
      if (spark.age < 1) continue;
      spark.age = 0;
      spark.at = [px, up, pz];
      spark.speed = [random(-5, 5), random(3, 9), random(-2, 3)];
      left -= 1;
    }
  }

  update(dt) {
    this.time += dt;
    const { time } = this;
    for (const { at, group } of this.smoke) {
      for (let i = 0; i < SMOKE; i++) {
        const age = (time * 0.1 + i / SMOKE) % 1;
        const curl = Math.sin(age * 7 + i * 2.1 + time * 0.3) * age * 1.4;
        const alpha = Math.min(1, age * 7) * (1 - age) ** 1.4 * 0.55;
        group.put(i, [at[0] + age * age * 9 + curl, at[1] + age * 12, at[2]], [1, 0.9, 0.82], alpha, 1.3 + age * 6, CELL.puff, i + age);
      }
      group.commit();
    }

    this.dust.forEach((puff, i) => {
      if (puff.age >= 1) return this.low.hide(i);
      puff.age += dt / 0.6;
      const [x, , z] = puff.at;
      const place = [x + puff.drift * puff.age * 1.6, 0.3 + puff.age * 0.8, z + 0.1];
      return this.low.put(i, place, [0.96, 0.84, 0.66], Math.max(0, 1 - puff.age) * 0.55, 1 + puff.age * 2.2, CELL.puff, i);
    });
    this.low.commit();
    this.updateHigh(dt);
  }

  updateHigh(dt) {
    const { high, time, calm } = this;
    let k = 0;
    for (const spark of this.sparks) {
      if (spark.age < 1) {
        spark.age += dt / 0.55;
        spark.speed[1] -= 26 * dt;
        for (let c = 0; c < 3; c++) spark.at[c] += spark.speed[c] * dt;
        high.put(k, spark.at, [1, 0.66, 0.24], Math.max(0, 1 - spark.age), 0.7, CELL.spark, 0, 1);
      } else {
        high.hide(k);
      }
      k += 1;
    }
    for (const petal of this.petals) {
      if (!calm) {
        petal.x += (3.2 + Math.sin(time * 0.7 + petal.spin) * 1.6) * dt;
        petal.up -= (1 + Math.sin(time * 1.9 + petal.spin) * 0.7) * dt;
      }
      if (petal.up < 0 || petal.x > 74) Object.assign(petal, { x: random(-6, 60), y: random(30, 96), up: random(10, 18) });
      const [x, , z] = groundPoint(petal.x, petal.y);
      high.put(k++, [x, petal.up, z], petal.color, Math.min(0.9, petal.up * 0.8), 0.5, CELL.petal, petal.spin + time * 1.7);
    }
    for (const { x, y, up, seed } of this.motes) {
      const [px, , pz] = groundPoint(x + Math.sin(time * 0.17 + seed) * 2.4, y);
      const alpha = (0.5 + 0.5 * Math.sin(time * 1.1 + seed * 4)) ** 3 * 0.75;
      high.put(k++, [px, up + Math.sin(time * 0.4 + seed) * 1.2, pz], [1, 0.84, 0.46], alpha, 0.62, CELL.spark, 0, 1);
    }
    const [[left, top], , , [right]] = this.fall;
    for (let i = 0; i < SPRAY; i++) {
      const age = (time * 0.32 + i * 0.618) % 1;
      const x = left + (right - left) * ((i * 0.381) % 1) + Math.sin(i * 9 + age * 2) * 1.4;
      const place = uprightPoint(x, top + 24 - Math.sin(age * 3.1) * (4 + (i % 4)), top);
      high.put(k++, place, [1, 0.96, 0.92], Math.sin(age * 3.14) * 0.34, 3 + (i % 3) + age * 3, CELL.puff, i);
    }
    for (let i = 0; i < GLINTS; i++) {
      const spot = this.glints[i];
      if (!spot) {
        high.hide(k++);
        continue;
      }
      const beat = 0.5 + 0.5 * Math.sin(time * 2.4 + i);
      const [x, , z] = groundPoint(spot.x, spot.y);
      high.put(k++, [x, 0.8, z], [1, 0.82, 0.34], 0.55 + beat * 0.45, 2.2 + beat * 1.6, CELL.spark, 0, 1);
    }
    high.commit();
  }
}
