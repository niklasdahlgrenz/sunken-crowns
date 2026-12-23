import { Figure } from '../cityWalkEngine.js';
import { findPath, groundDistance, nearestGround } from '../data/cityLayouts.js';
import { sfx } from '../sfx.js';
import { CELL } from './particles.js';
import { groundPoint } from './perspective.js';

// What goes on in a living town besides the townsfolk and their errands: people at work, children at play, and birds
// that take off when somebody comes too close. Places and lines are in data/townScenes.js.

const HAMMER_BEAT = 1.25; // seconds per blow
const CHILD_SPEED = 12.5;
const CHILD_GAP = 5.5;
const BIRD_FEAR = 7.5;
const BIRD_FLIGHT = 2.3; // seconds
const BIRD_REST = [9, 16];

const random = (from, to) => from + Math.random() * (to - from);
const ease = (t) => t * t * (3 - 2 * t);

/** Someone who stays at a workplace. `arm` is how far the working arm is raised, in radians. */
class Worker extends Figure {
  constructor(plan, layout) {
    const { x, y } = nearestGround(layout, plan.x, plan.y);
    super(plan.spriteKey, x, y, { id: plan.id, name: plan.name, facing: plan.facing, scale: 0.94 });
    this.plan = plan;
    this.arm = 0;
    this.beat = 0;
    this.effort = 0;
  }

  update(dt, tala, air) {
    const distance = groundDistance(this.x, this.y, tala.x, tala.y);
    if (this.plan.job === 'hammer') this.hammer(dt, distance, air);
    else this.wave(dt, distance, tala);
    this.animate(dt, 0, 0);
  }

  /** Up slowly, down fast. He goes on while people talk to him: iron does not wait. */
  hammer(dt, distance, air) {
    const before = this.beat;
    this.beat = (this.beat + dt / HAMMER_BEAT) % 1;
    const { beat } = this;
    const lift = beat < 0.62 ? ease(beat / 0.62) : beat < 0.74 ? 1 - ((beat - 0.62) / 0.12) ** 2 : 0;
    this.arm = -0.95 - lift * 1.35;
    this.nod = 0.05 - lift * 0.09;
    if (before < 0.74 && beat >= 0.74) {
      air.strike(...this.plan.anvil, 1.7);
      if (distance < 15) sfx.anvil();
    }
  }

  wave(dt, distance, tala) {
    const isNear = distance < 15;
    if (isNear) this.lookAt(tala.x);
    if (isNear && !this.wasNear) {
      this.effort = 1;
      if (!this.hasCalled) this.say(this.plan.call);
      this.hasCalled = true;
    }
    this.wasNear = distance < 19 && (isNear || this.wasNear);
    this.effort = Math.max(0, this.effort - dt / 3.4);
    const raised = ease(Math.min(1, this.effort * 5, (1 - this.effort) * 9 + (this.effort > 0 ? 0 : 1)));
    this.beat += dt;
    this.arm = this.effort > 0 ? raised * (2.25 + Math.sin(this.beat * 9) * 0.24) : 0;
  }
}

/** Two children who chase each other along a loop, and stop to stare at a real eagle. */
class Child extends Figure {
  constructor(spriteKey, order, layout, route) {
    const [x, y] = route[0];
    super(spriteKey, x, y, { id: `child_${order}`, name: ['Isko', 'Luz'][order], scale: 0.6 });
    Object.assign(this, { order, layout, route, stop: 0, path: [], stare: 0, courage: random(3, 7), stepLength: 2.1 });
  }

  update(dt, tala, friend) {
    const [fromX, fromY] = [this.x, this.y];
    const distance = groundDistance(this.x, this.y, tala.x, tala.y);
    this.courage -= dt;
    if (this.stare > 0) {
      this.stare -= dt;
      this.lookAt(tala.x);
      if (this.stare <= 0) this.courage = random(14, 24);
    } else if (distance < 8 && this.courage <= 0) {
      this.stare = random(2.4, 3.4);
      this.greetingLeft = 0.38;
    } else {
      // The second child runs a little faster while behind, so the chase never ends.
      const gap = groundDistance(this.x, this.y, friend.x, friend.y);
      const hurry = this.order === 0 ? (gap > CHILD_GAP * 2.4 ? 0.45 : 1) : gap > CHILD_GAP ? 1.12 : 0.82;
      this.run(CHILD_SPEED * hurry * dt);
    }
    this.animate(dt, this.x - fromX, this.y - fromY);
  }

  run(distance) {
    if (this.path.length === 0) {
      this.stop = (this.stop + 1) % this.route.length;
      const [x, y] = this.route[this.stop];
      this.path = findPath(this.layout, this, { x, y });
      if (this.path.length === 0) return;
    }
    const [goal] = this.path;
    const length = groundDistance(this.x, this.y, goal.x, goal.y);
    const share = Math.min(1, distance / Math.max(0.001, length));
    this.x += (goal.x - this.x) * share;
    this.y += (goal.y - this.y) * share;
    if (share === 1) this.path.shift();
  }
}

/** Birds that pick at the ground, fly off together and come back when it is quiet. */
class Flock {
  constructor(plan, layout, stage) {
    this.plan = plan;
    this.group = stage.particles.createGroup(stage.scene, plan.count, plan.y);
    this.state = 'sitting';
    this.clock = 0;
    this.birds = Array.from({ length: plan.count }, (_, i) => {
      const angle = i * 2.4;
      const reach = Math.sqrt((i + 0.4) / plan.count) * plan.spread;
      const spot = nearestGround(layout, plan.x + Math.cos(angle) * reach, plan.y + Math.sin(angle) * reach * 0.8);
      return { home: groundPoint(spot.x, spot.y), delay: random(0, 0.32), side: random(0.7, 1.3), hop: random(0, 6), flip: Math.random() < 0.5 };
    });
  }

  update(dt, walkers) {
    this.clock += dt;
    const { x, y } = this.plan;
    const isDisturbed = walkers.some((w) => groundDistance(x, y, w.x, w.y) < BIRD_FEAR);
    if (this.state === 'sitting' && isDisturbed) this.enter('leaving');
    else if (this.state === 'leaving' && this.clock > BIRD_FLIGHT + 0.4) this.enter('away');
    else if (this.state === 'away' && this.clock > this.rest && !isDisturbed) this.enter('returning');
    else if (this.state === 'returning' && this.clock > BIRD_FLIGHT + 0.4) this.enter('sitting');
    this.birds.forEach((bird, i) => this.drawBird(bird, i));
    this.group.commit();
  }

  enter(state) {
    this.state = state;
    this.clock = 0;
    this.rest = random(...BIRD_REST);
    this.group.points.renderOrder = state === 'sitting' ? this.plan.y : 140;
    if (state === 'leaving') sfx.wings();
  }

  drawBird({ home, delay, side, hop, flip }, i) {
    const { clock, state, group } = this;
    const white = [1, 1, 1];
    if (state === 'away') return group.hide(i);
    if (state === 'sitting') {
      const beat = (clock * 0.55 + hop) % 3;
      const jump = beat < 0.3 ? Math.sin((beat / 0.3) * Math.PI) * 0.5 : 0;
      const peck = beat > 1.4 && beat < 2.2 ? Math.abs(Math.sin(beat * 12)) * 0.5 : 0;
      return group.put(i, [home[0], 0.55 + jump, home[2]], white, 1, flip ? -1.45 : 1.45, CELL.birdSit, flip ? peck : peck);
    }
    const passed = Math.min(1, Math.max(0, (clock - delay) / BIRD_FLIGHT));
    const t = state === 'leaving' ? passed : 1 - passed;
    const away = t * t;
    const flap = Math.floor((clock + delay * 3) * 15) % 2 === 0 ? CELL.birdUp : CELL.birdDown;
    const place = [home[0] + away * 34 * side, 0.7 + t * 11 + away * 17 * side, home[2] - away * 22];
    const alpha = Math.min(1, (1 - t) * 5);
    return group.put(i, place, white, alpha, state === 'leaving' ? 1.6 : -1.6, t < 0.02 ? CELL.birdSit : flap, -0.25);
  }
}

export class TownLife {
  constructor(plan, layout) {
    this.plan = plan;
    this.layout = layout;
    this.workers = plan.workers.map((worker) => new Worker(worker, layout));
    this.children = plan.children.spriteKeys.map((key, i) => new Child(key, i, layout, plan.children.route));
    this.children[0].run(CHILD_GAP * 1.5);
    this.shoutIn = 5;
    this.flocks = [];
  }

  get figures() {
    return [...this.workers, ...this.children];
  }

  /** Birds and sparks are drawn by the stage, which arrives after the painting has loaded. */
  settle(stage) {
    this.flocks = this.plan.flocks.map((flock) => new Flock(flock, this.layout, stage));
  }

  update(dt, tala, companions, air, isQuiet) {
    for (const worker of this.workers) worker.update(dt, tala, air);
    this.children.forEach((child, i) => child.update(dt, tala, this.children[1 - i]));
    const walkers = [tala, ...companions, ...this.children];
    for (const flock of this.flocks) flock.update(dt, walkers);
    this.shoutIn -= dt;
    if (this.shoutIn > 0 || !isQuiet) return;
    this.shoutIn = random(9, 16);
    const child = this.children.find((c) => groundDistance(c.x, c.y, tala.x, tala.y) < 24);
    const { shouts } = this.plan.children;
    child?.say(shouts[Math.floor(Math.random() * shouts.length)]);
  }
}
