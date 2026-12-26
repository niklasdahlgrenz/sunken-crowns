import { CELL } from './particles.js';
import { uprightPoint } from './perspective.js';
import { windAt } from './wind.js';

// What rises from fixed places in a town: chimney smoke, steam, the embers and smoke of fires, the spray of waterfalls.
// Everything follows from the time alone, so nothing has to be remembered from one frame to the next.

const PLUMES = {
  smoke: { puffs: 11, pace: 0.1, aim: [0, 12], lean: 9, curl: 1.4, size: 1.3, grow: 6, alpha: 0.55, color: [0.93, 0.91, 0.93] },
  steam: { puffs: 9, pace: 0.26, aim: [0, 5.5], lean: 2.4, curl: 0.6, size: 0.8, grow: 3.6, alpha: 0.42, color: [0.95, 0.97, 1] },
};
const EMBERS = 6; // per fire
const FIRE_PUFFS = 4;
const EMBER_COLORS = [[1, 0.62, 0.2], [1, 0.8, 0.4]];
const FIRE_SMOKE = [0.44, 0.38, 0.4];
const SPRAY = [1, 0.98, 0.96];

/** Goes from 0 to 1 again and again; every member `i` of a plume is somewhere else on the way. */
const ageOf = (time, pace, i, count) => (time * pace + i / count) % 1;

/** Smoke of a chimney, or steam of a vent. `aim`: where it is blown before the wind takes it, in units of space. */
export class Plume {
  constructor(stage, kind, spec) {
    this.look = { ...PLUMES[kind], ...(spec.aim && { aim: spec.aim }) };
    this.isSteam = kind === 'steam';
    this.scale = spec.size ?? 1;
    this.at = uprightPoint(spec.x, spec.y, spec.base);
    this.group = stage.particles.createGroup(stage.scene, this.look.puffs, spec.base + 0.2);
    for (let i = 0; i < this.look.puffs; i++) this.group.dress(i, CELL.puff, spec.color ?? this.look.color);
  }

  update(time, dt, strength) {
    const { group, look, scale, at } = this;
    const wind = windAt(strength, at[0], time);
    // Steam comes in sighs: strong for a while, then hardly any.
    const sigh = this.isSteam ? 0.35 + 0.65 * Math.max(0, Math.sin(time * 0.9 + at[0])) : 1;
    for (let i = 0; i < look.puffs; i++) {
      const age = ageOf(time, look.pace, i, look.puffs);
      const curl = Math.sin(age * 7 + i * 2.1 + time * 0.3) * age * look.curl;
      const x = at[0] + (look.aim[0] * age + age * age * look.lean * wind + curl) * scale;
      const alpha = Math.min(1, age * 7) * (1 - age) ** 1.4 * look.alpha * sigh;
      group.move(i, x, at[1] + age * look.aim[1] * scale, at[2], alpha, (look.size + age * look.grow) * scale, i + age);
    }
    group.commit();
  }
}

/** Embers and a little smoke above a flame that is `high` units of space tall. */
export class FirePlume {
  constructor(stage, { x, y, base, size }) {
    this.at = uprightPoint(x, y, base);
    this.high = uprightPoint(x, y - size, base)[1] - this.at[1];
    this.group = stage.particles.createGroup(stage.scene, FIRE_PUFFS + EMBERS, base + 0.2);
    for (let i = 0; i < FIRE_PUFFS; i++) this.group.dress(i, CELL.puff, FIRE_SMOKE);
    for (let i = 0; i < EMBERS; i++) this.group.dress(FIRE_PUFFS + i, CELL.spark, EMBER_COLORS[i % 2], 1);
  }

  update(time, dt, strength) {
    const { group, high, at } = this;
    const wind = windAt(strength, at[0], time);
    for (let i = 0; i < FIRE_PUFFS; i++) {
      const age = ageOf(time, 0.2, i, FIRE_PUFFS);
      const x = at[0] + (age * age * 1.6 * wind + Math.sin(age * 6 + i * 2) * 0.15) * high;
      const alpha = Math.min(1, age * 4) * (1 - age) ** 1.3 * 0.2;
      group.move(i, x, at[1] + (0.85 + age * 2.1) * high, at[2], alpha, (0.5 + age * 1.5) * high, i + age);
    }
    for (let i = 0; i < EMBERS; i++) {
      const age = ageOf(time, 0.31 + i * 0.017, i * 1.7, EMBERS);
      const side = Math.sin(i * 7.3) * 0.25 + Math.sin(age * 9 + i * 3) * 0.16 * age;
      const x = at[0] + (side + age * age * 1.4 * wind) * high;
      const alpha = Math.min(1, age * 8) * (1 - age) * 0.95;
      group.move(FIRE_PUFFS + i, x, at[1] + (0.3 + age * 2.6) * high, at[2], alpha, (0.17 - age * 0.08) * high);
    }
    group.commit();
  }
}

/** The cloud where a waterfall ends: `x`, `y` is its middle, `w` how wide it is, in percent. */
export class Spray {
  constructor(stage, { x, y, w = 8, base, size = 1, amount = 16, color = SPRAY }) {
    const [left] = uprightPoint(x - w / 2, y, base);
    const [right, foot, z] = uprightPoint(x + w / 2, y, base);
    Object.assign(this, { left, right, foot, z, size, amount });
    this.group = stage.particles.createGroup(stage.scene, amount, base + 0.3);
    for (let i = 0; i < amount; i++) this.group.dress(i, i % 3 ? CELL.puff : CELL.wisp, color);
  }

  update(time, dt, strength) {
    const { group, left, right, foot, z, size, amount } = this;
    const wind = windAt(strength, left, time);
    for (let i = 0; i < amount; i++) {
      const age = (time * 0.24 + i * 0.618) % 1;
      const across = left + (right - left) * ((i * 0.381) % 1) + Math.sin(i * 9 + age * 2) * 1.2;
      const up = Math.sin(age * 2.6) * (2 + (i % 4)) * size;
      group.move(i, across + age * 2 * wind, foot + up, z, Math.sin(age * Math.PI) * 0.3, (3 + (i % 3) + age * 3.5) * size, i);
    }
    group.commit();
  }
}
