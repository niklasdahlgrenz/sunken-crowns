import { groundDistance } from '../data/cityLayouts.js';

// The lamplighter's evening. On the way that somebody has in the evening, a stop may say which lamps are lit there:
//
//   lights,  [[x, y], ...] of lamps in the `windows` of the scene, by the middle of their light
//
// for townsfolk { x, y, wait, lights }, for workers of a scene [x, y, { lights }]. These lamps stay dark when the evening
// comes, until that person stands below them with a pole and the head back. Every other light comes on by itself, one after
// the other, as townGlow.js has it; and so do these, wherever nobody walks the round.

const REACH = 1.5; // percent: this close to a stop counts as there
const ALREADY = 0.34; // the share of the round that is done when Tala comes into a town in the evening
const FIRST = 0.55; // seconds from the last step until the first lamp of a stop catches
const NEXT = 0.7; // and from one lamp to the next
const CATCHING = 1.3; // seconds until a new flame burns calmly
const GOING_OUT = 0.9; // seconds for a lamp to go out before the round
const FLARE = 0.7; // how much brighter than usual a flame is when it catches

/** The stops of a way, whoever's it is, as { x, y, wait, lights }. */
export const readStops = (route) => (route ?? []).map((stop) => (Array.isArray(stop) ? { x: stop[0], y: stop[1], ...stop[2] } : stop));

export const isRound = (route) => readStops(route).some(({ lights }) => lights?.length > 0);

/** The lamp of a scene that a round means: the closest one. */
export const findLamp = (windows, [x, y]) =>
  windows.reduce((best, lamp) => (Math.hypot(lamp.x - x, lamp.y - y) < Math.hypot(best.x - x, best.y - y) ? lamp : best));

/** How bright a lamp is, some share (0..1) of its time after it was lit. */
const catchFire = (age) => Math.min(1, age * 6) * (1 + FLARE * Math.sin(Math.min(1, age * 1.15) * Math.PI) * (1 - age));

export class LampRound {
  /**
   * `figure` walks from stop to stop by itself. `kindle(lamp, share)` shows how brightly a lamp of `windows` burns.
   * `done`: how many stops were lit before; left out, the whole town still has light and it goes out now.
   */
  constructor(figure, route, windows, kindle, done = null) {
    Object.assign(this, { figure, kindle, working: 0 });
    this.stops = readStops(route).map(({ x, y, lights = [] }) => ({ x, y, lamps: lights.map((spot) => findLamp(windows, spot)), isLit: lights.length === 0 }));
    this.flames = new Map(); // lamp -> { age, wait } since it was lit
    this.dark = done === null ? 0 : 1; // how far the lamps have gone out
    const lit = this.stops.slice(0, done ?? 0);
    for (const stop of lit) stop.isLit = true;
    const isBurning = new Set(lit.flatMap(({ lamps }) => lamps));
    this.waiting = new Set(this.stops.flatMap(({ lamps }) => lamps).filter((lamp) => !isBurning.has(lamp)));
    if (this.dark === 1) for (const lamp of this.waiting) kindle(lamp, 0);
  }

  /** How many stops of a round are done when somebody comes to town in the middle of it. */
  static getHeadStart = (route) => Math.ceil(route.length * ALREADY);

  /** How many stops from the beginning are lit, to go on there later. */
  get done() {
    if (!this.figure) return this.stops.length;
    const next = this.stops.findIndex(({ isLit }) => !isLit);
    return next < 0 ? this.stops.length : next;
  }

  update(dt) {
    if (this.dark < 1) {
      this.dark = Math.min(1, this.dark + dt / GOING_OUT);
      for (const lamp of this.waiting) if (!this.flames.has(lamp)) this.kindle(lamp, 1 - this.dark);
    }
    this.lightUp();
    for (const [lamp, flame] of this.flames) {
      flame.wait -= dt;
      if (flame.wait > 0) continue;
      flame.age = Math.min(1, flame.age + dt / CATCHING);
      this.kindle(lamp, flame.age === 1 ? 1 : catchFire(flame.age));
      if (flame.age === 1) this.flames.delete(lamp);
    }
    this.pose(dt);
  }

  /** Lights what hangs above the stop where the lamplighter has just come to stand. */
  lightUp() {
    const { figure } = this;
    // Whoever is still to come into town already stands at the first stop, but nobody can see them there.
    if (!figure || figure.shownAs < 1 || figure.moving || figure.errand || figure.path?.length > 0) return;
    const stop = this.stops.find(({ x, y, isLit }) => !isLit && groundDistance(x, y, figure.x, figure.y) < REACH);
    if (!stop) return;
    stop.isLit = true;
    stop.lamps.forEach((lamp, i) => this.strike(lamp, FIRST + i * NEXT));
    this.lamp = stop.lamps[0];
    this.working = FIRST + stop.lamps.length * NEXT + 0.4;
  }

  strike(lamp, wait) {
    if (!this.waiting.delete(lamp)) return;
    this.flames.set(lamp, { age: 0, wait });
  }

  /** Head back, eyes on the lamp. */
  pose(dt) {
    const { figure } = this;
    if (!figure || this.working <= 0) return;
    this.working -= dt;
    const isUp = this.working > 0 && !figure.moving;
    figure.nod = isUp ? -0.13 : 0;
    figure.bend = isUp ? -0.05 : 0;
    if (isUp) figure.lookAt(this.lamp.x);
  }

  /** The evening is over: whatever is still dark lights up by itself, one lamp after the other. */
  finish() {
    this.figure = null;
    [...this.waiting].forEach((lamp, i) => this.strike(lamp, 0.4 + i * 0.35));
  }

  /** True once every lamp burns and nobody has to be watched any more. */
  get isOver() {
    return !this.figure && this.flames.size === 0;
  }
}
