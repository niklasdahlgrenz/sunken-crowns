// Walkable HD-2D cities: Tala, her companions, the townspeople, the signs, and the light and weather on top of
// each painting.
//
// Positions are percent of the painting (see data/cityLayouts.js). The painting always covers the stage; whatever
// does not fit is reached by a camera that follows Tala, so people and signs stay on the painted ground at every
// window shape. The loop runs only while the city can be seen: the explorer pauses it behind its modals, and a
// hidden tab stops it.

import { WORLD_SHOPS } from './data/worldData.js';
import { CHAPTERS } from './data/chapters.js';
import { getCityContracts } from './data/contracts.js';
import { HERO_DEFS } from './data/roster.js';
import {
  CITY_LAYOUTS,
  DEPTH_STRETCH,
  findPath,
  groundDistance,
  isWalkable,
  nearestDoorstep,
  nearestGround,
  stepOnGround,
} from './data/cityLayouts.js';
import { COMPANION_BANTER, TOWNSFOLK, getTownsfolkLines } from './data/townsfolk.js';
import { prefersReducedMotion } from './settings.js';
import { sfx } from './sfx.js';

const TAU = Math.PI * 2;

// Speeds and reaches are distances on the ground, in percent of the painting's width.
const WALK_SPEED = 21;
const CLICK_WALK_SPEED = 24;
const SPRINT_SPEED = 31;
const PLAYER_ACCEL = 15;
const PLAYER_TURN_ACCEL = 22;
const PLAYER_DECEL = 20;
const ARRIVAL_SLOW_DIST = 4.2;
const CAMERA_OMEGA = 6.8;
const LOOK_AHEAD_TIME = 0.22;
const LOOK_AHEAD_MAX_X = 7.2;
const LOOK_AHEAD_MAX_Y = 3.8;
const REACH = 11;
const TALK_REACH = 8;
const COMPANION_GAPS = [8.5, 16];
const COMPANION_OMEGA = 11.5;
const TRAIL_SPACING = 0.3;

const FIGURE_SIZE = 6.2;
const STRIDE_PER_STEP = 6.6;
const TURN_SECONDS = 0.095;
const GREETING_SECONDS = 0.38;
const GHOST_SECONDS = 0.28; // the images a sprinter leaves behind
const GHOST_GAP = 0.065;
const PAINTING_ASPECT = 16 / 9;
const MAX_PIXEL_RATIO = 2;
const MAX_PIXELS = 3_600_000;
const SPRITE_SIZE_STEP = 6;
const TYPICAL_SPRITE = { left: 0.2, right: 0.8, top: 0.06, bottom: 1 }; // until the real one is ready
const BANTER_GAP = [28, 50]; // seconds
const BANTER_REST = [140, 220];
const HOVER_DASH = [4, 4];
const NO_DASH = [];
const FONT = 'Inter, system-ui, sans-serif';

const MOVE_KEYS = {
  w: [0, -1], arrowup: [0, -1],
  s: [0, 1], arrowdown: [0, 1],
  a: [-1, 0], arrowleft: [-1, 0],
  d: [1, 0], arrowright: [1, 0],
};

const pick = ([from, to]) => from + Math.random() * (to - from);
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const expBlend = (rate, dt) => 1 - Math.exp(-rate * dt);

/** Critically damped spring step: smooth C1 motion with zero overshoot at any frame rate. */
export function dampSpring(value, velocity, target, omega, dt) {
  const diff = value - target;
  const temp = (velocity + omega * diff) * dt;
  const exp = Math.exp(-omega * dt);
  return [target + (diff + temp) * exp, (velocity - omega * temp) * exp];
}

const isSpeaking = (actor) => !!actor.speech;
const isInBox = (box, x, y) => x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
const boxesTouch = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Small moves that keep two name plates from covering each other, shortest first. */
const SIGN_SHIFTS = [0, 6, 12, 18, 24, 30, 36, 42, 48, 54]
  .flatMap((up) => [0, -14, 14, -28, 28, -42, 42].map((side) => [side, -up]))
  .sort((a, b) => Math.hypot(...a) - Math.hypot(...b));

function createCanvas(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  return canvas;
}

function resizeImage(image, size, smooth) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = smooth;
  ctx.drawImage(image, 0, 0, size, size);
  return canvas;
}

/** A square sprite in another size. Whole steps first, so no line gets lost and enlarged pixels keep their edges. */
function scaleSprite(image, size) {
  let source = image;
  if (size > source.width) source = resizeImage(source, source.width * Math.ceil(size / source.width), false);
  while (source.width > size * 2) source = resizeImage(source, Math.ceil(source.width / 2), true);
  return resizeImage(source, size, true);
}

const paintedAreas = new WeakMap(); // sprite image -> what getPaintedArea() found

/** Where the painted pixels of a sprite begin and end, as shares (0..1) of its image. Each image is read once. */
function getPaintedArea(image) {
  if (!paintedAreas.has(image)) paintedAreas.set(image, measurePixels(image));
  return paintedAreas.get(image);
}

function measurePixels(image) {
  const size = 64;
  const ctx = createCanvas(size, size).getContext('2d', { willReadFrequently: true });
  ctx.drawImage(image, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  const box = { left: size, right: 0, top: size, bottom: 0 };
  for (let i = 0; i < size * size; i++) {
    if (data[i * 4 + 3] < 90) continue;
    const x = i % size;
    const y = Math.floor(i / size);
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x + 1);
    box.top = Math.min(box.top, y);
    box.bottom = Math.max(box.bottom, y + 1);
  }
  return { left: box.left / size, right: box.right / size, top: box.top / size, bottom: box.bottom / size };
}

/** Uncleared battles that can be fought right now: the city's contracts first, then its bounty. */
function getOpenNotices(campaign, cityId) {
  const contracts = getCityContracts(cityId).filter(
    (c) => campaign.isContractUnlocked(c.id) && !campaign.isContractCleared(c.id)
  );
  const bounties = CHAPTERS.filter(
    (c) =>
      c.isBounty &&
      c.cityId === cityId &&
      campaign.isChapterUnlocked(c.id) &&
      !campaign.completedChapters.includes(c.id)
  );
  return [...contracts, ...bounties];
}

// =========================================================================
// WHAT TALA LEFT BEHIND IN EACH CITY
// =========================================================================

/** Keyed by the campaign's world state, so a new game or another save slot starts with a clean memory. */
const memories = new WeakMap();

function getMemory(campaign) {
  let memory = memories.get(campaign.world);
  if (!memory) {
    memory = { places: {}, chats: {}, heardBanter: new Set() };
    memories.set(campaign.world, memory);
  }
  return memory;
}

// =========================================================================
// PAINTED LIGHT: small soft shapes, tinted once per color
// =========================================================================

const SHAPE_SIZE = 128;

function softCircle(ctx, x, y, radius, strength) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, `rgba(255, 255, 255, ${strength})`);
  gradient.addColorStop(0.4, `rgba(255, 255, 255, ${strength * 0.5})`);
  gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

const SHAPES = {
  glow: (ctx) => softCircle(ctx, 64, 64, 64, 1),
  dot(ctx) {
    softCircle(ctx, 64, 64, 64, 0.45);
    softCircle(ctx, 64, 64, 30, 1);
  },
  puff(ctx) {
    softCircle(ctx, 50, 58, 44, 0.7);
    softCircle(ctx, 78, 54, 40, 0.6);
    softCircle(ctx, 64, 80, 42, 0.55);
  },
  cloud(ctx) {
    for (const [x, y, radius] of [[30, 76, 28], [54, 62, 34], [80, 66, 36], [100, 78, 26], [64, 84, 34]]) {
      softCircle(ctx, x, y, radius, 0.55);
    }
  },
  streak(ctx) {
    ctx.translate(64, 64);
    ctx.scale(0.12, 1);
    softCircle(ctx, 0, 0, 64, 1);
  },
  spark(ctx) {
    softCircle(ctx, 64, 64, 20, 1);
    for (const [wide, high] of [[1, 0.07], [0.07, 1]]) {
      ctx.setTransform(wide, 0, 0, high, 64, 64);
      softCircle(ctx, 0, 0, 64, 1);
    }
  },
  petal(ctx) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(20, 96);
    ctx.quadraticCurveTo(14, 42, 104, 24);
    ctx.quadraticCurveTo(108, 92, 20, 96);
    ctx.fill();
  },
};

const tintedShapes = new Map();

function getShape(name, color) {
  const key = `${name} ${color}`;
  let canvas = tintedShapes.get(key);
  if (!canvas) {
    canvas = createCanvas(SHAPE_SIZE, SHAPE_SIZE);
    const ctx = canvas.getContext('2d');
    SHAPES[name](ctx);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, SHAPE_SIZE, SHAPE_SIZE);
    tintedShapes.set(key, canvas);
  }
  return canvas;
}

// =========================================================================
// AMBIENCE: halos, lamps, fires, particles, birds and Haribon
// =========================================================================

// How each particle kind looks and moves. Speeds are percent of the painting per second, sizes percent of its width.
//   count, shape, colors   how many live at once, from SHAPES, tinted
//   seconds, size, alpha   lifetime, size at birth and death, opacity in the middle of its life
//   vx, vy, sway           drift, and how far it wanders to the sides
//   wide, high             stretch of the shape
//   add                    shines instead of covering
//   front                  drawn over the figures
//   calm                   gentle enough to stay when the player asked for reduced motion
//   blink, flap, spin      twinkling, wing beats, tumbling
//   rest                   seconds between two appearances
const PARTICLES = {
  smoke: {
    count: 9, shape: 'puff', colors: ['#f7f3ea'], seconds: [4.5, 7], size: [1.2, 5], alpha: 0.34,
    vx: [0.5, 1.5], vy: [-2.6, -1.7], calm: true,
  },
  ember: {
    count: 5, shape: 'dot', colors: ['#ffd27a', '#ff8a3d'], seconds: [1.1, 2.4], size: [0.42, 0.14], alpha: 0.95,
    vx: [-0.7, 0.7], vy: [-5.5, -2.8], sway: 1.2, add: true,
  },
  fall: {
    count: 34, shape: 'streak', colors: ['#ffffff', '#dff8ff'], seconds: [0.8, 1.2], size: [1, 1.5], alpha: 0.42,
    wide: 1.5, high: 3.4, add: true,
  },
  spray: {
    count: 14, shape: 'puff', colors: ['#ffffff'], seconds: [2.2, 4], size: [2.4, 7.5], alpha: 0.24,
    vx: [-1.2, 1.2], vy: [-3, -0.8],
  },
  glint: {
    count: 26, shape: 'dot', colors: ['#ffffff', '#fff3cf'], seconds: [0.7, 1.9], size: [0.9, 1.3], alpha: 0.62,
    vx: [0.2, 1.2], wide: 1.9, high: 0.24, add: true, calm: true,
  },
  cloud: {
    count: 3, shape: 'cloud', colors: ['#ffffff'], seconds: [24, 40], size: [17, 22], alpha: 0.3,
    vx: [0.35, 0.95], high: 0.55,
  },
  mist: {
    count: 6, shape: 'cloud', colors: ['#f3fbff'], seconds: [10, 17], size: [15, 23], alpha: 0.24,
    vx: [0.8, 2], high: 0.34, front: true,
  },
  petal: {
    count: 13, shape: 'petal', colors: ['#ffffff'], seconds: [9, 15], size: [0.8, 0.8], alpha: 0.92,
    vx: [1.4, 3.6], vy: [1.2, 3], sway: 1.8, spin: 1.4, front: true,
  },
  butterfly: {
    count: 2, shape: 'petal', colors: ['#ffffff'], seconds: [12, 20], size: [0.85, 0.85], alpha: 0.95,
    vx: [-1, 1], vy: [-0.6, 0.6], sway: 3.4, flap: 15, front: true,
  },
  firefly: {
    count: 9, shape: 'dot', colors: ['#fff3a6', '#ffe07a'], seconds: [5, 9], size: [0.75, 0.75], alpha: 0.95,
    vx: [-0.8, 0.8], vy: [-0.9, 0.5], sway: 1.8, blink: 2.6, add: true, front: true, calm: true,
  },
  star: {
    count: 30, shape: 'spark', colors: ['#ffffff', '#cfe6ff', '#fff0c4'], seconds: [2.4, 5.5], size: [0.9, 1.3], alpha: 0.9,
    add: true, calm: true,
  },
  comet: {
    count: 1, shape: 'dot', colors: ['#ffffff'], seconds: [0.9, 1.3], size: [4.5, 6], alpha: 0.9,
    vx: [26, 34], vy: [9, 12], high: 0.07, spin: 0, add: true, rest: [9, 22],
  },
  shard: {
    count: 11, shape: 'spark', colors: ['#aef7ff', '#ffffff'], seconds: [1.6, 3.4], size: [0.7, 1.4], alpha: 0.95,
    vy: [-2.4, -0.6], add: true, calm: true,
  },
  mote: {
    count: 20, shape: 'dot', colors: ['#ffffff'], seconds: [8, 15], size: [0.55, 0.8], alpha: 0.75,
    vx: [-1.6, 1.6], vy: [-0.7, 0.7], sway: 0.6, blink: 3, front: true, calm: true,
  },
  cinder: {
    count: 20, shape: 'dot', colors: ['#ffffff'], seconds: [7, 13], size: [0.5, 0.75], alpha: 0.8,
    vx: [-1, 1], vy: [-5.5, -2.2], sway: 0.8, blink: 3, front: true, calm: true,
  },
};
const EVERYWHERE = [0, 0, 100, 96];

function scatterInShape(shape, count) {
  const xs = shape.map(([x]) => x);
  const ys = shape.map(([, y]) => y);
  const layout = { ground: [shape], holes: [], spawn: { x: 0, y: 0 } };
  const points = [];
  for (let tries = 0; points.length < count && tries < count * 40; tries++) {
    const x = pick([Math.min(...xs), Math.max(...xs)]);
    const y = pick([Math.min(...ys), Math.max(...ys)]);
    if (isWalkable(layout, x, y)) points.push([x, y]);
  }
  return points;
}

class Emitter {
  constructor(spec) {
    this.spec = spec;
    this.look = PARTICLES[spec.kind];
    this.shapes = (spec.colors || this.look.colors).map((color) => getShape(this.look.shape, color));
    this.points = spec.shape ? scatterInShape(spec.shape, 80) : null;
    this.pool = Array.from({ length: spec.count || this.look.count }, () => {
      const particle = this.launch({});
      const age = Math.random() * particle.seconds;
      particle.age = this.look.rest ? -pick(this.look.rest) : age;
      particle.x += particle.vx * Math.max(0, particle.age);
      particle.y += particle.vy * Math.max(0, particle.age);
      return particle;
    });
  }

  launch(p) {
    const { spec, look } = this;
    const along = Math.random();
    p.seconds = pick(look.seconds);
    p.vx = look.vx ? pick(look.vx) : 0;
    p.vy = look.vy ? pick(look.vy) : 0;
    if (this.points) {
      [p.x, p.y] = pickOne(this.points);
    } else if (spec.from) {
      p.x = spec.from[0] + (spec.to[0] - spec.from[0]) * along;
      p.y = spec.from[1] + (spec.to[1] - spec.from[1]) * along;
      p.vy = spec.drop / p.seconds;
    } else if (spec.x !== undefined) {
      p.x = spec.x + (Math.random() - 0.5) * (spec.w || 0);
      p.y = spec.y + (Math.random() - 0.5) * (spec.h || 0);
    } else {
      const [left, top, right, bottom] = spec.area || EVERYWHERE;
      p.x = pick([left, right]);
      p.y = pick([top, bottom]);
    }
    p.age = 0;
    p.shape = pickOne(this.shapes);
    p.scale = 0.75 + Math.random() * 0.5;
    p.phase = Math.random() * TAU;
    return p;
  }

  update(dt) {
    const { look } = this;
    for (const p of this.pool) {
      p.age += dt;
      if (p.age < 0) continue;
      if (p.age >= p.seconds) {
        this.launch(p);
        if (look.rest) p.age = -pick(look.rest);
        continue;
      }
      p.x += (p.vx + (look.sway ? Math.sin(p.phase + p.age * 1.7) * look.sway : 0)) * dt;
      p.y += p.vy * dt;
    }
  }

  draw(ctx, unitX, unitY) {
    const { look } = this;
    ctx.globalCompositeOperation = look.add ? 'lighter' : 'source-over';
    for (const p of this.pool) {
      if (p.age < 0) continue;
      const t = p.age / p.seconds;
      let alpha = look.alpha * Math.min(1, t * 5, (1 - t) * 3);
      if (look.blink) alpha *= 0.55 + 0.45 * Math.sin(p.phase + p.age * look.blink);
      const size = (look.size[0] + (look.size[1] - look.size[0]) * t) * p.scale * unitX;
      let width = size * (look.wide || 1);
      const height = size * (look.high || 1);
      if (look.flap) width *= 0.2 + 0.8 * Math.abs(Math.sin(p.phase + p.age * look.flap));
      ctx.globalAlpha = Math.max(0, alpha);
      if (look.spin === undefined) {
        ctx.drawImage(p.shape, p.x * unitX - width / 2, p.y * unitY - height / 2, width, height);
        continue;
      }
      ctx.save();
      ctx.translate(p.x * unitX, p.y * unitY);
      ctx.rotate(look.spin ? p.phase + p.age * look.spin : Math.atan2(p.vy * unitY, p.vx * unitX));
      ctx.drawImage(p.shape, -width / 2, -height / 2, width, height);
      ctx.restore();
    }
  }
}

/** A gliding bird: two bent wings, body and tail in one silhouette. `lift` moves the wing tips. */
function drawBird(ctx, x, y, span, lift) {
  const half = span / 2;
  const tip = y + lift;
  ctx.beginPath();
  ctx.moveTo(x - half, tip);
  ctx.quadraticCurveTo(x - half * 0.45, y - half * 0.42, x, y - half * 0.08);
  ctx.quadraticCurveTo(x + half * 0.45, y - half * 0.42, x + half, tip);
  ctx.quadraticCurveTo(x + half * 0.4, y - half * 0.12, x + half * 0.1, y + half * 0.12);
  ctx.lineTo(x, y + half * 0.32);
  ctx.lineTo(x - half * 0.1, y + half * 0.12);
  ctx.quadraticCurveTo(x - half * 0.4, y - half * 0.12, x - half, tip);
  ctx.fill();
}

class Ambience {
  constructor(layout) {
    this.time = 0;
    this.calm = prefersReducedMotion();
    this.lights = [
      ...layout.glows.map((g) => ({ ...g, shape: getShape('glow', g.color), flicker: 0.15, speed: 2.4 })),
      ...layout.lamps.map(([x, y]) => ({
        x, y, r: 2.7, shape: getShape('glow', 'rgba(255, 208, 128, 0.62)'), flicker: 0.1, speed: 1.9,
      })),
      ...layout.fires.flatMap(([x, y]) => [
        { x, y, r: 3.4, shape: getShape('glow', 'rgba(255, 164, 72, 0.6)'), flicker: 0.16, speed: 11 },
        { x, y, r: 6.5, shape: getShape('glow', 'rgba(255, 140, 60, 0.2)'), flicker: 0.1, speed: 6 },
      ]),
    ];
    const emitters = [
      ...layout.emitters,
      ...layout.fires.map(([x, y]) => ({ kind: 'ember', x, y, w: 1, h: 1.5 })),
    ]
      .filter(({ kind }) => !this.calm || PARTICLES[kind].calm)
      .map((spec) => new Emitter(spec));
    this.back = emitters.filter((e) => !e.look.front);
    this.front = emitters.filter((e) => e.look.front);

    const skyY = (layout.sky.y[0] + layout.sky.y[1]) / 2;
    this.eagle = layout.sky.eagle && !this.calm ? { x: -10, y: skyY, wait: 2 } : null;
    this.flock =
      layout.sky.birds && !this.calm
        ? {
            x: 30, y: skyY, heading: 1, wait: 0,
            birds: Array.from({ length: layout.sky.birds }, (_, i) => ({
              dx: -(i * 1.7 + Math.random()), dy: (i % 2 ? 1 : -1) * (i * 0.8 + Math.random()), phase: Math.random() * TAU,
            })),
          }
        : null;
    this.sky = layout.sky;
  }

  update(dt) {
    this.time += dt;
    for (const emitter of this.back) emitter.update(dt);
    for (const emitter of this.front) emitter.update(dt);
    this.updateFlight(this.eagle, 9.5, dt);
    this.updateFlight(this.flock, 4.6, dt);
  }

  updateFlight(flight, speed, dt) {
    if (!flight) return;
    if (flight.wait > 0) {
      flight.wait -= dt;
      return;
    }
    const heading = flight.heading || 1;
    flight.x += heading * speed * dt;
    if (flight.x < -14 || flight.x > 114) {
      if (flight.heading) flight.heading = Math.random() < 0.5 ? -1 : 1;
      flight.x = flight.heading === -1 ? 113 : -13;
      flight.y = pick(this.sky.y);
      flight.wait = 7 + Math.random() * 8;
    }
  }

  drawBack(ctx, unitX, unitY) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.lights.length; i++) {
      const light = this.lights[i];
      const pace = this.time * light.speed;
      const beat = this.calm ? 1 : Math.sin(pace + i * 1.7) * 0.7 + Math.sin(pace * 2.3 + i) * 0.3;
      const strength = 1 - light.flicker + beat * light.flicker;
      const radius = light.r * unitX * strength;
      ctx.globalAlpha = clamp(strength, 0, 1);
      ctx.drawImage(light.shape, light.x * unitX - radius, light.y * unitY - radius, radius * 2, radius * 2);
    }
    for (const emitter of this.back) emitter.draw(ctx, unitX, unitY);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    this.drawFlights(ctx, unitX, unitY);
  }

  drawFront(ctx, unitX, unitY) {
    for (const emitter of this.front) emitter.draw(ctx, unitX, unitY);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  drawFlights(ctx, unitX, unitY) {
    if (this.eagle && this.eagle.wait <= 0) {
      const beat = Math.max(0, Math.sin(this.time * 0.9)) * Math.sin(this.time * 9);
      const y = this.eagle.y + Math.sin(this.time * 1.1) * 3.2;
      ctx.fillStyle = 'rgba(38, 34, 44, 0.78)';
      drawBird(ctx, this.eagle.x * unitX, y * unitY, unitX * 3.6, (0.24 - beat * 0.5) * unitX);
    }
    if (this.flock && this.flock.wait <= 0) {
      ctx.fillStyle = 'rgba(52, 52, 68, 0.6)';
      for (const bird of this.flock.birds) {
        const x = this.flock.x + bird.dx * this.flock.heading;
        const y = this.flock.y + bird.dy + Math.sin(this.time * 0.8 + bird.phase) * 0.6;
        drawBird(ctx, x * unitX, y * unitY, unitX * 1.15, Math.sin(this.time * 7 + bird.phase) * unitX * 0.24);
      }
    }
  }
}

// =========================================================================
// SIGNS: name plates, prompts and speech bubbles, painted once and reused
// =========================================================================

const PLATE_COLORS = { fill: 'rgba(12, 18, 30, 0.86)', edge: 'rgba(223, 179, 90, 0.55)', lit: '#ffe294' };

class SignPainter {
  constructor() {
    this.cache = new Map();
    this.ruler = createCanvas(1, 1).getContext('2d');
    this.scale = 1;
    this.density = 1;
  }

  setScale(scale, pixelRatio) {
    if (scale === this.scale && scale * pixelRatio === this.density) return;
    this.scale = scale;
    this.density = scale * pixelRatio;
    this.cache.clear();
  }

  widthOf(font, text) {
    this.ruler.font = font;
    return this.ruler.measureText(text).width;
  }

  /** Returns { canvas, w, h } in stage pixels. `draw` works in unscaled pixels and runs once per key. */
  paint(key, w, h, draw) {
    let sign = this.cache.get(key);
    if (!sign) {
      const canvas = createCanvas(Math.round(w * this.density), Math.round(h * this.density));
      const ctx = canvas.getContext('2d');
      ctx.scale(this.density, this.density);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      draw(ctx);
      sign = { canvas, w: w * this.scale, h: h * this.scale };
      this.cache.set(key, sign);
    }
    return sign;
  }

  plate(title, sub, tag, lit) {
    const titleFont = `700 11.5px ${FONT}`;
    const subFont = `500 9.5px ${FONT}`;
    const tagFont = `800 9.5px ${FONT}`;
    const tagWidth = tag ? this.widthOf(tagFont, tag.text) + 14 : 0;
    const width = Math.max(this.widthOf(titleFont, title), sub ? this.widthOf(subFont, sub) : 0) + 18;
    const plateHeight = sub ? 29 : 19;
    const w = Math.ceil(Math.max(width, tagWidth)) + 4;
    const h = plateHeight + (tag ? 18 : 2);
    return this.paint(`plate|${title}|${sub}|${tag?.text}|${lit}`, w, h, (ctx) => {
      const top = h - plateHeight - 1;
      ctx.fillStyle = PLATE_COLORS.fill;
      ctx.strokeStyle = lit ? PLATE_COLORS.lit : PLATE_COLORS.edge;
      ctx.lineWidth = lit ? 1.5 : 1;
      ctx.beginPath();
      ctx.roundRect((w - width) / 2, top, width, plateHeight, 6);
      ctx.fill();
      ctx.stroke();
      ctx.font = titleFont;
      ctx.fillStyle = '#fff6e0';
      ctx.fillText(title, w / 2, top + 10);
      if (sub) {
        ctx.font = subFont;
        ctx.fillStyle = 'rgba(226, 218, 198, 0.82)';
        ctx.fillText(sub, w / 2, top + 21.5);
      }
      if (tag) {
        ctx.fillStyle = tag.bg;
        ctx.beginPath();
        ctx.roundRect((w - tagWidth) / 2, 0, tagWidth, 16, 8);
        ctx.fill();
        ctx.font = tagFont;
        ctx.fillStyle = tag.fg;
        ctx.fillText(tag.text, w / 2, 8.5);
      }
    });
  }

  pill(text) {
    const font = `800 10.5px ${FONT}`;
    const w = Math.ceil(this.widthOf(font, text)) + 20;
    return this.paint(`pill|${text}`, w, 21, (ctx) => {
      ctx.fillStyle = 'rgba(14, 22, 38, 0.94)';
      ctx.strokeStyle = '#dfb35a';
      ctx.beginPath();
      ctx.roundRect(0.5, 0.5, w - 1, 20, 10);
      ctx.fill();
      ctx.stroke();
      ctx.font = font;
      ctx.fillStyle = '#ffe294';
      ctx.fillText(text, w / 2, 11);
    });
  }

  bubble(speaker, text) {
    const font = `600 11.5px ${FONT}`;
    const nameFont = `800 9px ${FONT}`;
    const lines = this.wrap(font, text, 196);
    const widest = Math.max(this.widthOf(nameFont, speaker.toUpperCase()) + 8, ...lines.map((l) => this.widthOf(font, l)));
    const w = Math.ceil(widest) + 26;
    const h = lines.length * 15 + 34;
    return this.paint(`bubble|${speaker}|${text}`, w, h, (ctx) => {
      const bottom = h - 9;
      ctx.fillStyle = '#fbf1d9';
      ctx.strokeStyle = '#8a6a34';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(1, 1, w - 2, bottom - 1, 10);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w / 2 - 7, bottom - 1);
      ctx.lineTo(w / 2, h - 1);
      ctx.lineTo(w / 2 + 7, bottom - 1);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(w / 2 - 6, bottom - 3, 12, 3);
      ctx.font = nameFont;
      ctx.fillStyle = '#9a6b1f';
      ctx.fillText(speaker.toUpperCase(), w / 2, 12);
      ctx.font = font;
      ctx.fillStyle = '#2d2116';
      lines.forEach((line, i) => ctx.fillText(line, w / 2, 27 + i * 15));
    });
  }

  medallion(icon, color, locked, lit) {
    return this.paint(`medallion|${icon}|${color}|${locked}|${lit}`, 40, 40, (ctx) => {
      ctx.globalAlpha = locked ? 0.7 : 1;
      ctx.fillStyle = 'rgba(14, 21, 36, 0.92)';
      ctx.strokeStyle = lit ? PLATE_COLORS.lit : color;
      ctx.lineWidth = lit ? 3 : 2.2;
      ctx.beginPath();
      ctx.arc(20, 20, 17, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.font = '16px sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(icon, 20, 21);
    });
  }

  wrap(font, text, maxWidth) {
    const lines = [];
    let line = '';
    for (const word of text.split(' ')) {
      const longer = line ? `${line} ${word}` : word;
      if (line && this.widthOf(font, longer) > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = longer;
      }
    }
    lines.push(line);
    return lines;
  }
}

// =========================================================================
// PEOPLE
// =========================================================================

function depthScaleAt(y) {
  return 0.72 + 0.48 * clamp((y - 28) / 60, 0, 1);
}

export class Figure {
  constructor(spriteKey, x, y, { id = spriteKey, name, facing = 'right', scale = 1 }) {
    this.id = id;
    this.spriteKey = spriteKey;
    this.name = name;
    this.x = x;
    this.y = y;
    this.scale = scale;
    this.facing = facing;
    this.shownFacing = facing; // which side of the sprite is drawn; swaps cleanly as flipX passes 0
    this.flipX = facing === 'right' ? 1 : -1;
    this.vx = 0;
    this.vy = 0;
    this.speed = 0;
    this.moveBlend = 0;
    this.landSquash = 0;
    this.greetingLeft = 0;
    this.stride = 0;
    this.stepLength = STRIDE_PER_STEP;
    this.hop = 0;
    this.lean = 0;
    this.sway = 0;
    this.moving = false;
    this.breath = Math.random() * TAU;
    this.ring = null;
    this.speech = null; // { text, age, seconds, bubble }
  }

  look(facing) {
    if (facing === this.facing) return;
    this.facing = facing;
    if (prefersReducedMotion()) {
      this.flipX = facing === 'right' ? 1 : -1;
      this.shownFacing = facing;
    }
  }

  lookAt(x) {
    if (Math.abs(x - this.x) > 0.4) this.look(x > this.x ? 'right' : 'left');
  }

  say(text) {
    this.speech = { text, age: 0, seconds: clamp(1.6 + text.length * 0.055, 3, 7.5), bubble: null };
  }

  /** Lets legs, lean, squash and facing follow a step of (dx, dy). True on the frame a foot meets the ground. */
  animate(dt, dx, dy) {
    const calm = prefersReducedMotion();
    const distance = Math.hypot(dx, dy * DEPTH_STRETCH);
    const instSpeed = dt > 0 ? distance / dt : 0;
    const instVx = dt > 0 ? dx / dt : 0;
    const wasMoving = this.moving;
    this.speed += (instSpeed - this.speed) * expBlend(18, dt);
    this.moving = distance > 0.002 && instSpeed > 0.45;
    if (this.moving && Math.abs(dx) > distance * 0.3) this.look(dx > 0 ? 'right' : 'left');

    const targetFlip = this.facing === 'right' ? 1 : -1;
    if (calm) {
      this.flipX = targetFlip;
      this.shownFacing = this.facing;
    } else if (this.flipX !== targetFlip) {
      const step = (2 / TURN_SECONDS) * dt;
      const prevFlip = this.flipX;
      if (Math.abs(targetFlip - this.flipX) <= step) this.flipX = targetFlip;
      else this.flipX += Math.sign(targetFlip - this.flipX) * step;
      if (prevFlip * this.flipX <= 0) this.shownFacing = this.facing;
    } else {
      this.shownFacing = this.facing;
    }

    const speedRatio = clamp(this.speed / WALK_SPEED, 0, SPRINT_SPEED / WALK_SPEED);
    this.moveBlend += ((this.moving ? speedRatio : 0) - this.moveBlend) * expBlend(14, dt);

    const targetLean = calm ? 0 : this.moving ? clamp(instVx / SPRINT_SPEED, -1, 1) * 0.085 : 0;
    this.lean += (targetLean - this.lean) * expBlend(13, dt);
    this.breath += dt * 3.0;
    this.greetingLeft = Math.max(0, this.greetingLeft - dt);
    if (this.speech && (this.speech.age += dt) > this.speech.seconds) this.speech = null;

    this.landSquash *= Math.exp(-16 * dt);
    if (this.landSquash < 0.002) this.landSquash = 0;

    if (!this.moving) {
      if (wasMoving && !calm && this.hop > 0.12) {
        this.landSquash = Math.max(this.landSquash, clamp(this.hop * 0.55, 0.18, 0.55));
      }
      this.hop *= Math.exp(-18 * dt);
      if (this.hop < 0.002) {
        this.hop = 0;
        this.stride = 0;
      }
      this.sway += (0 - this.sway) * expBlend(12, dt);
      return false;
    }

    const step = Math.floor(this.stride);
    this.stride += distance / this.stepLength;
    const strideWave = Math.sin(this.stride * Math.PI);
    const targetHop = calm ? 0 : Math.abs(strideWave) * clamp(0.45 + 0.55 * speedRatio, 0.45, 1.25);
    this.hop += (targetHop - this.hop) * expBlend(24, dt);
    const targetSway = calm ? 0 : Math.cos(this.stride * Math.PI) * 0.022 * clamp(speedRatio, 0.3, 1.2);
    this.sway += (targetSway - this.sway) * expBlend(18, dt);

    const landed = Math.floor(this.stride) !== step;
    if (landed && !calm) {
      this.landSquash = Math.max(this.landSquash, clamp(0.35 + 0.45 * speedRatio, 0.35, 0.95));
    }
    return landed;
  }
}

/** Someone from townsfolk.js who strolls along a route and stops to chat. */
class Townsperson extends Figure {
  constructor(person, layout) {
    const start = nearestGround(layout, person.route[0].x, person.route[0].y);
    super(person.spriteKey, start.x, start.y, { id: person.id, name: person.name, scale: person.scale ?? 0.88 });
    this.kind = 'person';
    this.data = person;
    this.layout = layout;
    this.stop = 0;
    this.path = [];
    this.moveSpeed = 0;
    this.waitLeft = pick([0.5, 3]);
    this.talkLeft = 0;
  }

  /** `tala` is the player's figure; `isAwaited` is true while she walks over to talk. */
  update(dt, tala, isAwaited) {
    const fromX = this.x;
    const fromY = this.y;
    const distance = groundDistance(this.x, this.y, tala.x, tala.y);
    if (this.talkLeft > 0 || isAwaited) {
      this.talkLeft -= dt;
      this.moveSpeed = 0;
      this.lookAt(tala.x);
    } else if (this.waitLeft > 0) {
      this.waitLeft -= dt;
      this.moveSpeed = 0;
      if (distance < 9) this.lookAt(tala.x);
      if (this.waitLeft <= 0) this.setOff();
    } else if (this.path.length > 0) {
      this.stroll(dt);
    }
    this.vx = dt > 0 ? (this.x - fromX) / dt : 0;
    this.vy = dt > 0 ? ((this.y - fromY) * DEPTH_STRETCH) / dt : 0;
    this.animate(dt, this.x - fromX, this.y - fromY);
  }

  setOff() {
    const { route } = this.data;
    if (route.length < 2) {
      this.waitLeft = pick([4, 8]);
      this.look(this.facing === 'right' ? 'left' : 'right');
      return;
    }
    this.stop = (this.stop + 1) % route.length;
    this.path = findPath(this.layout, this, route[this.stop]);
  }

  stroll(dt) {
    const goal = this.path[0];
    const dx = goal.x - this.x;
    const dy = goal.y - this.y;
    const distance = Math.hypot(dx, dy * DEPTH_STRETCH);
    const slowing = this.path.length === 1 ? clamp(0.28 + 0.72 * (distance / 1.8), 0.28, 1) : 1;
    const desiredSpeed = this.data.speed * slowing;
    this.moveSpeed += (desiredSpeed - this.moveSpeed) * expBlend(10, dt);
    const step = this.moveSpeed * dt;
    if (distance > step) {
      this.x += (dx / distance) * step;
      this.y += (dy / distance) * step;
      return;
    }
    this.x = goal.x;
    this.y = goal.y;
    this.path.shift();
    if (this.path.length === 0) {
      this.moveSpeed = 0;
      this.waitLeft = (this.data.route[this.stop].wait || 0) + pick([0.2, 1.6]);
    }
  }
}

/** The way Tala came: companions stand on it a few steps behind her. */
export class Trail {
  constructor(points) {
    this.points = points;
  }

  extend(x, y) {
    const [head] = this.points;
    if (groundDistance(head.x, head.y, x, y) < TRAIL_SPACING) return;
    const point = this.points.pop();
    point.x = x;
    point.y = y;
    this.points.unshift(point);
  }

  /** Returns the point `gap` behind `leader` on the trail. */
  sample(leader, gap) {
    let { x, y } = leader;
    let left = gap;
    for (const point of this.points) {
      const length = groundDistance(x, y, point.x, point.y);
      if (length >= left && length > 0.0001) {
        return {
          x: x + ((point.x - x) * left) / length,
          y: y + ((point.y - y) * left) / length,
        };
      }
      left -= length;
      x = point.x;
      y = point.y;
    }
    return { x, y };
  }

  /** Moves `figure` directly to the point `gap` behind `leader` on the trail. */
  place(figure, leader, gap) {
    const spot = this.sample(leader, gap);
    figure.x = spot.x;
    figure.y = spot.y;
  }

  /** A trail as if Tala had just walked to `at` from the side behind her. */
  static leadingTo(layout, at, facing) {
    const count = Math.ceil(COMPANION_GAPS.at(-1) / TRAIL_SPACING) + 4;
    const behind = { x: at.x + (facing === 'right' ? -20 : 20), y: at.y + 1 };
    const points = [{ x: at.x, y: at.y }];
    for (const goal of findPath(layout, at, behind)) {
      const from = points.at(-1);
      const steps = Math.ceil(groundDistance(from.x, from.y, goal.x, goal.y) / TRAIL_SPACING);
      for (let i = 1; i <= steps && points.length < count; i++) {
        points.push({ x: from.x + ((goal.x - from.x) * i) / steps, y: from.y + ((goal.y - from.y) * i) / steps });
      }
    }
    while (points.length < count) points.push({ ...points.at(-1) });
    return new Trail(points);
  }
}

// =========================================================================
// PLACES: how a spot of worldData.js looks and what its sign says
// =========================================================================

const TAGS = {
  locked: { text: '🔒 LOCKED', bg: '#1e293b', fg: '#cbd5e1' },
  join: { text: '! JOIN', bg: '#ffe066', fg: '#1f140a' },
  quest: { text: '! QUEST', bg: '#ffe066', fg: '#1f140a' },
  duel: { text: '🃏 DUEL', bg: '#49e3d4', fg: '#082422' },
  beaten: { text: '✓ TRIAD', bg: '#14532d', fg: '#96f7c2' },
  battle: { text: '⚔ BATTLE', bg: '#dc2626', fg: '#ffffff' },
  replay: { text: '✓ REPLAY', bg: '#14532d', fg: '#96f7c2' },
  cup: { text: '🏆 CUP', bg: '#eab308', fg: '#1f140a' },
  cupWon: { text: '🏆 WON', bg: '#eab308', fg: '#1f140a' },
  secretShop: { text: 'SECRET', bg: '#9333ea', fg: '#ffffff' },
  cleared: { text: '✓ CLEARED', bg: '#14532d', fg: '#96f7c2' },
};
const SHOP_LOOKS = {
  card: { icon: '🃏', color: '#5ef0e0' },
  secret: { icon: '🗝', color: '#c084fc' },
  specialty: { icon: '✦', color: '#6bc4ff' },
};

function getNpcTag(spot, camp) {
  const canJoin = !spot.recruitRequires || spot.recruitRequires(camp);
  if (spot.recruitHeroId && canJoin && !camp.unlockedHeroes.includes(spot.recruitHeroId)) return TAGS.join;
  const { activeQuests, completedQuests } = camp.world;
  if (spot.questId && !activeQuests.includes(spot.questId) && !completedQuests.includes(spot.questId)) return TAGS.quest;
  if (!spot.challengerId) return null;
  if (camp.triad.beatenChallengers.includes(spot.challengerId)) return TAGS.beaten;
  return !spot.challengerRequires || spot.challengerRequires(camp) ? TAGS.duel : null;
}

function getBoardTag(cityId, camp) {
  const open = getOpenNotices(camp, cityId);
  if (open.length > 0) return { text: open[0].isBounty ? '! BOUNTY' : '! CONTRACT', bg: '#ffe066', fg: '#1f140a' };
  return getCityContracts(cityId).every((c) => camp.isContractCleared(c.id)) ? TAGS.cleared : null;
}

/** { icon, color, tag } of a spot that is a door or a sign instead of a person. */
function getBeaconLook(spot, locked, city, camp) {
  if (spot.kind === 'shop') {
    const shop = WORLD_SHOPS[spot.shopId];
    const openTag = { text: shop.kindLabel.toUpperCase(), bg: '#2563eb', fg: '#ffffff' };
    const tag = locked ? TAGS.locked : shop.kind === 'secret' ? TAGS.secretShop : openTag;
    return { icon: '⚒', color: '#6bc4ff', ...SHOP_LOOKS[shop.kind], tag };
  }
  if (spot.kind === 'inn') {
    return { icon: '🛏', color: '#ffd166', tag: { text: 'INN', bg: '#b45309', fg: '#fffbeb' } };
  }
  if (spot.kind === 'battle') {
    const cleared = camp.completedChapters.includes(spot.chapterId);
    return { icon: '⚔', color: '#ff6b5e', tag: locked ? TAGS.locked : cleared ? TAGS.replay : TAGS.battle };
  }
  if (spot.kind === 'tournament') {
    const won = camp.world.tournamentsWon.includes(spot.tournamentId);
    return { icon: '🏆', color: '#ffe066', tag: locked ? TAGS.locked : won ? TAGS.cupWon : TAGS.cup };
  }
  if (spot.kind === 'exit') {
    return { icon: '🚪', color: '#ffe066', tag: { text: 'EXIT', bg: '#1e293b', fg: '#ffe294' } };
  }
  if (spot.kind === 'examine') {
    return { icon: spot.icon || '✦', color: '#5ef0e0', tag: null };
  }
  return { icon: '📜', color: '#ffc978', tag: getBoardTag(city.id, camp) };
}

const PROMPT_VERBS = { npc: 'Talk to', battle: 'March to', board: 'Read the', exit: 'Leave to', examine: 'Examine' };

function getPromptText(target) {
  if (target.kind === 'secret') return `[E] Inspect ${target.data.name}`;
  if (target.kind === 'person') return `[E] Chat with ${target.data.name}`;
  return `[E] ${PROMPT_VERBS[target.data.kind] || 'Enter'} ${target.data.name}`;
}

// =========================================================================
// THE ENGINE
// =========================================================================

export class CityWalkEngine {
  /**
   * onInteractSpot(spot), onInteractSecret(secret), onChat(person) and onOpenMap() tell the explorer what Tala does.
   * The explorer calls refresh() after the campaign changed, pause() and resume() around its modals, and destroy().
   * `header` holds the title and buttons that lie over the top of the stage; no label hides behind them.
   */
  constructor({ canvas, header, game, city, onInteractSpot, onInteractSecret, onChat, onOpenMap }) {
    this.canvas = canvas;
    this.header = header;
    this.headerBoxes = [];
    this.ctx = this.openContext(canvas);
    this.pace = { walk: WALK_SPEED, click: CLICK_WALK_SPEED, sprint: SPRINT_SPEED };
    this.game = game;
    this.city = city;
    this.layout = CITY_LAYOUTS[city.id];
    this.onInteractSpot = onInteractSpot;
    this.onInteractSecret = onInteractSecret;
    this.onChat = onChat;
    this.onOpenMap = onOpenMap;
    this.memory = getMemory(game.campaign);
    this.listeners = new AbortController();

    this.ambience = new Ambience(this.layout);
    this.calm = this.ambience.calm;
    this.signs = new SignPainter();
    this.figureImages = new Map(); // sprite image -> what getSprite() returns
    this.shapes = {
      shadow: getShape('glow', 'rgba(12, 14, 26, 0.85)'),
      dust: getShape('puff', '#f8f0d7'),
      sprintGlint: getShape('glow', 'rgba(130, 245, 232, 0.85)'),
      secretGlow: getShape('glow', '#ffd252'),
      secretSpark: getShape('spark', '#fffbe6'),
    };

    const place = this.memory.places[city.id] || { facing: 'right', ...this.layout.spawn };
    this.ghosts = [];
    this.player = new Figure('tala', place.x, place.y, { name: 'Tala', facing: place.facing, scale: 1.04 });
    this.player.ring = '#5ef0e0';
    this.trail = Trail.leadingTo(this.layout, this.player, place.facing);
    this.companions = [];
    this.people = (TOWNSFOLK[city.id] || []).map((person) => new Townsperson(person, this.layout));
    this.targets = [];
    this.actors = [];

    this.keys = new Set();
    this.walk = null; // { path, target } of a click
    this.pointer = null; // stage pixels
    this.hover = null; // ground point under the pointer
    this.hovered = null; // target under the pointer
    this.near = null; // target [E] would use
    this.ripples = Array.from({ length: 4 }, () => ({ x: 0, y: 0, age: 1, color: '' }));
    this.dust = Array.from({ length: 26 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, size: 1, alpha: 0.75, age: 1 }));
    this.banterIn = pick([6, 10]);
    this.chatterIn = pick([4, 8]);

    this.cameraX = 0;
    this.cameraY = 0;
    this.cameraVelX = 0;
    this.cameraVelY = 0;
    this.lookAheadX = 0;
    this.lookAheadY = 0;
    this.frameId = 0;
    this.awaited = []; // people whose sprite is still being cut out of its sheet
    this.paused = false;
    this.tick = this.tick.bind(this);

    this.painting = new Image();
    this.painting.src = this.layout.image;
    this.painting.decode().then(() => this.resize(), () => {});

    this.refresh();
    this.bindEvents();
    this.resize();
    this.updateLoop();
  }

  /** The living towns (src/town) draw the same city in another way. */
  openContext(canvas) {
    return canvas.getContext('2d');
  }

  // =========================================================================
  // LIFE CYCLE
  // =========================================================================
  bindEvents() {
    const { signal } = this.listeners;
    window.addEventListener('keydown', (e) => this.handleKeyDown(e), { signal });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()), { signal });
    window.addEventListener('blur', () => this.keys.clear(), { signal });
    window.addEventListener('resize', () => this.resize(), { signal });
    document.addEventListener('visibilitychange', () => this.updateLoop(), { signal });
    this.canvas.addEventListener('pointerdown', (e) => this.handlePointerDown(e), { signal });
    this.canvas.addEventListener('pointermove', (e) => this.handlePointerMove(e), { signal });
    this.canvas.addEventListener('pointerleave', () => this.clearHover(), { signal });
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas.parentElement);
  }

  destroy() {
    this.pause();
    this.isDestroyed = true;
    this.listeners.abort();
    this.resizeObserver.disconnect();
  }

  /** Freezes the city on its last picture, for example behind a modal. */
  pause() {
    if (this.paused) return;
    this.paused = true;
    this.walk = null;
    this.near = null;
    this.player.vx = 0;
    this.player.vy = 0;
    this.clearHover();
    this.remember();
    this.updateLoop();
    if (this.view) this.render();
  }

  resume() {
    if (!this.paused || this.isDestroyed) return;
    this.paused = false;
    this.updateLoop();
  }

  /** Runs the loop exactly while the city is visible. */
  updateLoop() {
    cancelAnimationFrame(this.frameId);
    this.frameId = 0;
    this.keys.clear();
    if (this.paused || document.hidden) return;
    this.lastTime = performance.now();
    this.frameId = requestAnimationFrame(this.tick);
  }

  tick(now) {
    const dt = clamp((now - this.lastTime) / 1000, 0.001, 0.05);
    this.lastTime = now;
    this.frameId = requestAnimationFrame(this.tick);
    this.update(dt);
    this.render();
  }

  remember() {
    const { x, y, facing } = this.player;
    this.memory.places[this.city.id] = { x, y, facing, companions: this.companions.map((c) => c.id) };
  }

  /** True during story dialogue over the city: life goes on, but Tala stands still. */
  isHeld() {
    return this.game.dialogueActive;
  }

  // =========================================================================
  // WHAT IS IN THE CITY RIGHT NOW
  // =========================================================================
  refresh() {
    const camp = this.game.campaign;
    const known = new Map(this.targets.map((t) => [t.id, t]));
    const spots = this.city.spots
      .filter((spot) => !spot.isHiddenUntil || spot.isHiddenUntil(camp))
      .map((spot) => {
        const locked = !!spot.isUnlocked && !spot.isUnlocked(camp);
        const target = known.get(spot.id) || this.createSpotTarget(spot);
        target.locked = locked;
        if (target.kind === 'npc') target.tag = getNpcTag(spot, camp);
        else Object.assign(target, getBeaconLook(spot, locked, this.city, camp));
        return target;
      });
    const secrets = camp
      .getCitySecrets(this.city.id)
      .filter((secret) => !camp.world.discoveredSecrets.includes(secret.id))
      .map((secret) => known.get(secret.id) || {
        kind: 'secret', id: secret.id, data: secret, x: secret.x, y: secret.y,
        door: nearestDoorstep(this.layout, secret.x, secret.y),
      });
    this.targets = [...spots, ...secrets, ...this.people];
    this.near = null;
    this.hovered = null;
    this.gatherCompanions();
    this.actors = [this.player, ...this.companions, ...this.targets];
    this.game.spriteBank?.ensureReady?.(this.actors.map((a) => a.spriteKey).filter(Boolean));
    this.arrangeSigns();
  }

  createSpotTarget(spot) {
    const isPerson = spot.kind === 'npc';
    const { id, x, y, name } = spot;
    const target = isPerson
      ? new Figure(spot.spriteKey, x, y, { id, name, facing: spot.facing || 'left', scale: spot.scale ?? 1 })
      : { id, x, y };
    return Object.assign(target, {
      kind: isPerson ? 'npc' : 'beacon',
      data: spot,
      door: nearestDoorstep(this.layout, x, y),
      isInFront: spot.isInFront ?? !isWalkable(this.layout, x, y), // someone placed in a stall or window stays visible
    });
  }

  /** Two recruited heroes walk with Tala: the same pair for the whole visit, never someone who stands here anyway. */
  gatherCompanions() {
    const { unlockedHeroes } = this.game.campaign;
    const standing = new Set(this.targets.filter((t) => t.kind === 'npc').map((t) => t.spriteKey));
    const canCome = (id) => id !== 'tala' && unlockedHeroes.includes(id) && !standing.has(HERO_DEFS[id].spriteKey);
    const lastVisit = this.memory.places[this.city.id]?.companions || [];
    const before = this.companions.length > 0 ? this.companions.map((c) => c.id) : lastVisit;
    const others = unlockedHeroes.filter((id) => !before.includes(id)).sort(() => Math.random() - 0.5);
    const heroes = [...before, ...others].filter(canCome).slice(0, COMPANION_GAPS.length);
    this.companions = heroes.map((id, i) => {
      const existing = this.companions.find((c) => c.id === id);
      if (existing) return existing;
      const companion = this.createCompanion(id);
      this.trail.place(companion, this.player, COMPANION_GAPS[i]);
      return companion;
    });
  }

  createCompanion(id) {
    const { name, spriteKey } = HERO_DEFS[id];
    return new Figure(spriteKey, 0, 0, { id, name, facing: this.player.facing, scale: 0.94 });
  }

  // =========================================================================
  // VIEW: the painting covers the stage, the camera follows Tala
  // =========================================================================
  resize() {
    const { clientWidth: width, clientHeight: height } = this.canvas.parentElement;
    if (this.isDestroyed || width < 10 || height < 10) return;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO, Math.sqrt(MAX_PIXELS / (width * height)));
    const isLoaded = this.painting.complete && this.painting.naturalWidth > 0;
    const view = `${width}x${height}@${ratio} ${isLoaded}`;
    if (view === this.view) return;
    this.view = view;
    this.width = width;
    this.height = height;
    this.ratio = ratio;
    const paintWidth = Math.max(width, height * PAINTING_ASPECT);
    this.unitX = paintWidth / 100;
    this.unitY = this.unitX / PAINTING_ASPECT;
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
    this.backdrop = isLoaded ? this.paintBackdrop() : null;
    this.vignette = [this.paintVignette(0, height * 0.24, 0.36), this.paintVignette(height, height * 0.82, 0.44)];
    this.figureImages.clear();
    this.covers = this.layout.covers.map((cover) => this.createCover(cover));
    this.signs.setScale(clamp(this.unitX / 12, 0.95, 1.3), ratio);
    this.arrangeSigns();
    this.moveCamera(1);
    this.render();
  }

  /** The painting in exactly the size it is shown, so a frame only copies pixels. */
  paintBackdrop() {
    const canvas = createCanvas(this.unitX * 100 * this.ratio, this.unitY * 100 * this.ratio);
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(this.painting, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  /** The shaded band along the top or the bottom of the stage: { canvas, y, h }. */
  paintVignette(fromY, toY, alpha) {
    const h = Math.abs(toY - fromY);
    const canvas = createCanvas(this.canvas.width, h * this.ratio);
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, fromY < toY ? 0 : canvas.height, 0, fromY < toY ? canvas.height : 0);
    gradient.addColorStop(0, `rgba(${this.layout.shade}, ${alpha})`);
    gradient.addColorStop(1, `rgba(${this.layout.shade}, 0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return { canvas, y: Math.min(fromY, toY), h };
  }

  /** Everything except the cover's shape: clipping to it hides whoever stands behind. */
  createCover({ base, shape }) {
    const outside = new Path2D();
    outside.rect(-1000, -1000, this.unitX * 100 + 2000, this.unitY * 100 + 2000);
    shape.forEach(([x, y], i) => outside[i === 0 ? 'moveTo' : 'lineTo'](x * this.unitX, y * this.unitY));
    outside.closePath();
    const xs = shape.map(([x]) => x * this.unitX);
    const ys = shape.map(([, y]) => y * this.unitY);
    return { base, outside, left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  }

  moveCamera(dt, snap = dt >= 1) {
    const maxCamX = Math.max(0, this.unitX * 100 - this.width);
    const maxCamY = Math.max(0, this.unitY * 100 - this.height);
    const calm = prefersReducedMotion();

    if (snap) {
      this.lookAheadX = 0;
      this.lookAheadY = 0;
      this.cameraVelX = 0;
      this.cameraVelY = 0;
      this.cameraX = clamp(this.player.x * this.unitX - this.width / 2, 0, maxCamX);
      this.cameraY = clamp(this.player.y * this.unitY - this.height * 0.6, 0, maxCamY);
      return;
    }

    const targetAheadX = calm ? 0 : clamp(this.player.vx * LOOK_AHEAD_TIME, -LOOK_AHEAD_MAX_X, LOOK_AHEAD_MAX_X);
    const targetAheadY = calm
      ? 0
      : clamp((this.player.vy / DEPTH_STRETCH) * (LOOK_AHEAD_TIME * 0.65), -LOOK_AHEAD_MAX_Y, LOOK_AHEAD_MAX_Y);
    const aheadRate = targetAheadX === 0 && targetAheadY === 0 ? 2.6 : 4.2;
    const aheadBlend = expBlend(aheadRate, dt);
    this.lookAheadX += (targetAheadX - this.lookAheadX) * aheadBlend;
    this.lookAheadY += (targetAheadY - this.lookAheadY) * aheadBlend;

    const goalX = clamp((this.player.x + this.lookAheadX) * this.unitX - this.width / 2, 0, maxCamX);
    const goalY = clamp((this.player.y + this.lookAheadY) * this.unitY - this.height * 0.6, 0, maxCamY);

    if (calm) {
      const ease = expBlend(7, dt);
      this.cameraX = clamp(this.cameraX + (goalX - this.cameraX) * ease, 0, maxCamX);
      this.cameraY = clamp(this.cameraY + (goalY - this.cameraY) * ease, 0, maxCamY);
      this.cameraVelX = 0;
      this.cameraVelY = 0;
      return;
    }

    const [nextX, nextVx] = dampSpring(this.cameraX, this.cameraVelX, goalX, CAMERA_OMEGA, dt);
    const [nextY, nextVy] = dampSpring(this.cameraY, this.cameraVelY, goalY, CAMERA_OMEGA, dt);
    this.cameraX = clamp(nextX, 0, maxCamX);
    this.cameraY = clamp(nextY, 0, maxCamY);
    this.cameraVelX = this.cameraX === nextX ? nextVx : 0;
    this.cameraVelY = this.cameraY === nextY ? nextVy : 0;
  }

  // =========================================================================
  // INPUT
  // =========================================================================
  handleKeyDown(e) {
    if (this.paused || this.isHeld() || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.('dialog, input, select, textarea')) return;
    const key = e.key.toLowerCase();
    if (MOVE_KEYS[key]) {
      e.preventDefault();
      this.keys.add(key);
      this.walk = null;
    } else if (key === 'shift') {
      this.keys.add(key);
    } else if (!e.repeat && key === 'm') {
      this.onOpenMap();
    } else if (!e.repeat && this.near && this.isUseKey(key, e.target)) {
      e.preventDefault();
      this.interact(this.near);
    }
  }

  /** Enter and Space belong to the focused button, if there is one. */
  isUseKey(key, element) {
    return key === 'e' || ((key === 'enter' || key === ' ') && !element.closest?.('button, a'));
  }

  handlePointerMove(e) {
    const box = this.canvas.getBoundingClientRect();
    this.pointer = { x: e.clientX - box.left, y: e.clientY - box.top };
  }

  handlePointerDown(e) {
    if (this.paused || this.isHeld() || e.button !== 0) return;
    this.handlePointerMove(e);
    this.updateHover();
    if (this.hovered) this.approach(this.hovered);
    else this.walkTo(this.hover);
  }

  clearHover() {
    this.pointer = null;
    this.hover = null;
    this.hovered = null;
    this.canvas.style.cursor = '';
  }

  updateHover() {
    if (!this.pointer) return;
    const px = this.pointer.x + this.cameraX;
    const py = this.pointer.y + this.cameraY;
    this.hovered = this.pickTarget(px, py);
    this.canvas.style.cursor = this.hovered ? 'pointer' : 'crosshair';
    if (px === this.hoverX && py === this.hoverY && this.hover) return;
    this.hoverX = px;
    this.hoverY = py;
    this.hover = nearestGround(this.layout, px / this.unitX, py / this.unitY);
  }

  /** What is drawn under a point: signs lie on top, then people from front to back, then whatever is close by. */
  pickTarget(px, py) {
    let best = null;
    let bestRank = -Infinity;
    for (const target of this.targets) {
      this.measureBody(target);
      const distance = Math.hypot(px - target.x * this.unitX, py - target.y * this.unitY) / this.unitX;
      let rank = -Infinity;
      if (target.sign && isInBox(target.sign, px, py)) rank = 1000 + target.y;
      else if (isInBox(target.body, px, py)) rank = target.y;
      else if (distance < 3.5) rank = -distance;
      if (rank > bestRank) {
        bestRank = rank;
        best = target;
      }
    }
    return best;
  }

  walkTo({ x, y }) {
    this.walk = { path: findPath(this.layout, this.player, { x, y }), target: null };
    this.ripple(x, y, '#5ef0e0');
  }

  /** Walks up to a target and uses it on arrival, or uses it right away when Tala already stands there. */
  approach(target) {
    if (this.distanceTo(target) < this.getReach(target)) {
      this.interact(target);
      return;
    }
    const spot = this.getApproachPoint(target);
    this.walk = { path: findPath(this.layout, this.player, spot), target };
    this.ripple(spot.x, spot.y, '#ffe066');
  }

  /** People are met at arm's length, on the side Tala comes from; doors and signs at their doorstep. */
  getApproachPoint(target) {
    if (target instanceof Figure) {
      const side = this.player.x < target.x ? -5.5 : 5.5;
      const beside = nearestGround(this.layout, target.x + side, target.y + 1.5);
      if (groundDistance(beside.x, beside.y, target.x, target.y) < TALK_REACH) return beside;
    }
    return target.door || nearestGround(this.layout, target.x, target.y);
  }

  distanceTo(target) {
    const { x, y } = this.player;
    const distance = groundDistance(x, y, target.x, target.y);
    return target.door ? Math.min(distance, groundDistance(x, y, target.door.x, target.door.y) + 3) : distance;
  }

  getReach(target) {
    return target.kind === 'person' ? TALK_REACH : REACH;
  }

  interact(target) {
    this.keys.clear();
    this.walk = null;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.lookAt(target.x);
    if (target.kind === 'person') this.talkTo(target);
    else if (target.kind === 'secret') this.onInteractSecret(target.data);
    else if (target.data?.kind === 'examine') this.examineSpot(target);
    else this.onInteractSpot(target.data);
  }

  examineSpot(target) {
    const lines = target.data.examineLines || [];
    if (lines.length === 0) return;
    const { chats } = this.memory;
    const count = chats[target.id] || 0;
    chats[target.id] = count + 1;
    this.hush();
    this.player.say(lines[count % lines.length]);
    sfx.select();
  }

  talkTo(person) {
    const lines = getTownsfolkLines(person.data, this.game.campaign);
    if (lines.length === 0) return;
    const { chats } = this.memory;
    const count = chats[person.id] || 0;
    chats[person.id] = count + 1;
    this.hush();
    person.say(lines[count % lines.length]);
    person.lookAt(this.player.x);
    person.talkLeft = person.speech.seconds;
    sfx.select();
    this.onChat(person.data);
  }

  // =========================================================================
  // ONE MOMENT IN THE CITY
  // =========================================================================
  update(dt) {
    const isHeld = this.isHeld();
    if (isHeld) {
      this.keys.clear();
      this.walk = null;
      this.near = null;
      this.clearHover();
      this.hush();
    }
    this.ambience.update(dt);
    this.movePlayer(dt);
    for (let i = 0; i < this.companions.length; i++) this.moveCompanion(this.companions[i], COMPANION_GAPS[i], dt);
    for (const target of this.targets) {
      if (target.kind === 'person') {
        target.update(dt, this.player, this.walk?.target === target);
      } else if (target.kind === 'npc') {
        if (Math.abs(target.x - this.player.x) < 20) target.lookAt(this.player.x);
        const isClose = this.distanceTo(target) < REACH;
        if (isClose && !target.wasClose && !isHeld) target.greetingLeft = GREETING_SECONDS; // a hop of joy
        target.wasClose = isClose;
        target.animate(dt, 0, 0);
      }
    }
    for (const ripple of this.ripples) ripple.age += dt / 0.55;
    const dustDrag = Math.exp(-3.4 * dt);
    for (const puff of this.dust) {
      if (puff.age >= 1) continue;
      puff.age += dt / 0.52;
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.vx *= dustDrag;
      puff.vy *= dustDrag;
    }
    this.moveCamera(dt);
    if (this.awaited.some((figure) => this.getSprite(figure))) this.arrangeSigns(); // plates hang above the heads
    if (isHeld) return;
    this.updateNear();
    this.updateVoices(dt);
    this.updateHover();
  }

  movePlayer(dt) {
    const { player } = this;
    const fromX = player.x;
    const fromY = player.y;
    const calm = prefersReducedMotion();
    let dx = 0;
    let dy = 0;
    for (const key of this.keys) {
      const direction = MOVE_KEYS[key];
      if (!direction) continue;
      dx += direction[0];
      dy += direction[1];
    }
    const isSprinting = this.keys.has('shift');

    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      const maxSpeed = isSprinting ? this.pace.sprint : this.pace.walk;
      const targetVx = (dx / len) * maxSpeed;
      const targetVy = (dy / len) * maxSpeed;
      const reversing = player.vx * targetVx + player.vy * targetVy < 0;
      const rate = calm ? 24 : reversing ? PLAYER_TURN_ACCEL : PLAYER_ACCEL;
      const blend = expBlend(rate, dt);
      player.vx += (targetVx - player.vx) * blend;
      player.vy += (targetVy - player.vy) * blend;

      const stepX = player.vx * dt;
      const stepY = (player.vy * dt) / DEPTH_STRETCH;
      const moved = stepOnGround(this.layout, player, stepX, stepY);
      if (!moved) {
        player.vx = 0;
        player.vy = 0;
      } else {
        const actualDx = player.x - fromX;
        const actualDy = (player.y - fromY) * DEPTH_STRETCH;
        const desiredDist = Math.hypot(stepX, stepY * DEPTH_STRETCH);
        const actualDist = Math.hypot(actualDx, actualDy);
        if (desiredDist > 0.001 && actualDist < desiredDist * 0.85) {
          const wallBlend = expBlend(18, dt);
          player.vx += (actualDx / dt - player.vx) * wallBlend;
          player.vy += (actualDy / dt - player.vy) * wallBlend;
        }
      }
    } else if (this.walk) {
      let remaining = 0;
      let px = player.x;
      let py = player.y;
      for (const waypoint of this.walk.path) {
        remaining += groundDistance(px, py, waypoint.x, waypoint.y);
        px = waypoint.x;
        py = waypoint.y;
      }
      const maxSpeed = isSprinting ? this.pace.sprint : this.pace.click;
      const arrivalFactor = clamp(remaining / ARRIVAL_SLOW_DIST, 0, 1);
      const desiredSpeed = maxSpeed * (0.26 + 0.74 * arrivalFactor);
      const currentSpeed = Math.hypot(player.vx, player.vy);
      const rate = (desiredSpeed < currentSpeed ? PLAYER_DECEL : PLAYER_ACCEL) * (calm ? 1.4 : 1);
      const nextSpeed = currentSpeed + (desiredSpeed - currentSpeed) * expBlend(rate, dt);
      this.followPath(nextSpeed * dt);
      if (this.walk) {
        player.vx = (player.x - fromX) / dt;
        player.vy = ((player.y - fromY) * DEPTH_STRETCH) / dt;
      } else {
        player.vx = 0;
        player.vy = 0;
      }
    } else {
      const speed = Math.hypot(player.vx, player.vy);
      if (speed > 0.25) {
        const decay = Math.exp(-(calm ? 28 : PLAYER_DECEL) * dt);
        player.vx *= decay;
        player.vy *= decay;
        if (!stepOnGround(this.layout, player, player.vx * dt, (player.vy * dt) / DEPTH_STRETCH)) {
          player.vx = 0;
          player.vy = 0;
        }
      } else {
        player.vx = 0;
        player.vy = 0;
      }
    }

    if (player.animate(dt, player.x - fromX, player.y - fromY)) {
      sfx.footstep();
      this.raiseDust(player);
    }
    this.trail.extend(player.x, player.y);
    const isRunningFast = isSprinting && player.moving && player.speed > this.pace.walk * 1.12;
    this.updateGhosts(dt, isRunningFast && !calm);
  }

  updateGhosts(dt, isRunning) {
    if (prefersReducedMotion()) {
      this.ghosts.length = 0;
      return;
    }
    for (const ghost of this.ghosts) ghost.age += dt;
    this.ghosts = this.ghosts.filter((ghost) => ghost.age < GHOST_SECONDS);
    const youngest = this.ghosts.at(-1);
    if (isRunning && !(youngest?.age < GHOST_GAP)) this.ghosts.push({ ...this.player, ring: null, age: 0 });
  }

  followPath(distance) {
    const { player, walk } = this;
    let left = distance;
    while (walk.path.length > 0 && left > 0) {
      const [goal] = walk.path;
      const length = groundDistance(player.x, player.y, goal.x, goal.y);
      const share = Math.min(1, left / Math.max(length, 0.001));
      player.x += (goal.x - player.x) * share;
      player.y += (goal.y - player.y) * share;
      left -= length;
      if (share === 1) walk.path.shift();
    }
    if (walk.path.length > 0) return;
    this.walk = null;
    if (walk.target) this.interact(walk.target);
  }

  moveCompanion(companion, gap, dt) {
    const fromX = companion.x;
    const fromY = companion.y;
    const slot = this.trail.sample(this.player, gap);
    const dist = groundDistance(companion.x, companion.y, slot.x, slot.y);
    const curSpeed = Math.hypot(companion.vx, companion.vy);

    if (dist < 0.03 && curSpeed < 0.15) {
      companion.vx = 0;
      companion.vy = 0;
    } else {
      const omega = prefersReducedMotion() ? COMPANION_OMEGA * 1.3 : COMPANION_OMEGA;
      const [nextX, nextVx] = dampSpring(companion.x, companion.vx, slot.x, omega, dt);
      const [nextGroundY, nextVy] = dampSpring(
        companion.y * DEPTH_STRETCH,
        companion.vy,
        slot.y * DEPTH_STRETCH,
        omega,
        dt
      );
      let stepX = nextX - companion.x;
      let stepY = nextGroundY / DEPTH_STRETCH - companion.y;
      const stepDist = Math.hypot(stepX, stepY * DEPTH_STRETCH);
      const maxStep = this.pace.sprint * 1.25 * dt;
      if (stepDist > maxStep && stepDist > 0.0001) {
        const cap = maxStep / stepDist;
        stepX *= cap;
        stepY *= cap;
      }
      const targetX = companion.x + stepX;
      const targetY = companion.y + stepY;
      if (isWalkable(this.layout, targetX, targetY)) {
        companion.x = targetX;
        companion.y = targetY;
        companion.vx = stepDist > maxStep ? stepX / dt : nextVx;
        companion.vy = stepDist > maxStep ? (stepY * DEPTH_STRETCH) / dt : nextVy;
      } else if (stepOnGround(this.layout, companion, stepX, stepY)) {
        companion.vx = (companion.x - fromX) / dt;
        companion.vy = ((companion.y - fromY) * DEPTH_STRETCH) / dt;
      } else {
        const rescue = expBlend(8, dt);
        companion.x += (slot.x - companion.x) * rescue;
        companion.y += (slot.y - companion.y) * rescue;
        companion.vx = (companion.x - fromX) / dt;
        companion.vy = ((companion.y - fromY) * DEPTH_STRETCH) / dt;
      }
    }

    if (companion.animate(dt, companion.x - fromX, companion.y - fromY)) this.raiseDust(companion);
  }

  updateNear() {
    this.near = null;
    let shortest = Infinity;
    for (const target of this.targets) {
      const distance = this.distanceTo(target);
      if (distance > this.getReach(target)) continue;
      const rank = target.kind === 'person' ? distance + 3 : distance;
      if (rank < shortest) {
        shortest = rank;
        this.near = target;
      }
    }
  }

  ripple(x, y, color) {
    const ripple = this.ripples.reduce((oldest, r) => (r.age > oldest.age ? r : oldest));
    Object.assign(ripple, { x, y, color, age: 0 });
  }

  raiseDust(figure) {
    const speed = figure.speed || 0;
    const intensity = clamp(speed / WALK_SPEED, 0.35, 1.55);
    const count = intensity > 1.2 && !prefersReducedMotion() ? 2 : 1;
    const mag = Math.hypot(figure.vx, figure.vy);
    const backX = mag > 1 ? -figure.vx / mag : figure.facing === 'right' ? -1 : 1;
    const backY = mag > 1 ? -(figure.vy / DEPTH_STRETCH) / mag : 0;

    for (let i = 0; i < count; i++) {
      const puff = this.dust.reduce((oldest, p) => (p.age > oldest.age ? p : oldest));
      const spread = (Math.random() - 0.5) * 0.85;
      const kick = pick([1.0, 2.2]) * intensity;
      Object.assign(puff, {
        x: figure.x + backX * (0.45 + i * 0.35) + spread * 0.35,
        y: figure.y + backY * 0.2 + (Math.random() - 0.5) * 0.2,
        vx: backX * kick + spread * 0.7,
        vy: backY * kick * 0.5 + pick([-1.9, -0.7]) * (0.75 + 0.35 * intensity),
        size: (0.65 + 0.35 * intensity) * (i === 1 ? 0.78 : 1),
        alpha: clamp(0.45 + 0.35 * intensity, 0.45, 0.85),
        age: 0,
      });
    }
  }

  // =========================================================================
  // VOICES: one at a time
  // =========================================================================
  updateVoices(dt) {
    if (this.actors.some(isSpeaking)) return;
    this.banterIn -= dt;
    this.chatterIn -= dt;
    if (this.banterIn <= 0) {
      this.banterIn = pick(BANTER_GAP);
      this.speakBanter();
    } else if (this.chatterIn <= 0) {
      this.chatterIn = pick([10, 18]);
      this.speakChatter();
    }
  }

  hush() {
    for (const actor of this.actors) actor.speech = null;
  }

  /** A line from Tala or a companion: those about this city first. Once all were heard, a long silence follows. */
  speakBanter() {
    const { heardBanter } = this.memory;
    const findSpeaker = ({ speakerId }) => [this.player, ...this.companions].find(({ id }) => id === speakerId);
    const lines = COMPANION_BANTER.filter(
      (line) =>
        (!line.cityId || line.cityId === this.city.id) &&
        findSpeaker(line) &&
        (!line.when || line.when(this.game.campaign))
    );
    const fresh = lines.filter((line) => !heardBanter.has(line.id));
    if (fresh.length === 0) {
      lines.forEach((line) => heardBanter.delete(line.id));
      this.banterIn = pick(BANTER_REST);
      return;
    }
    const local = fresh.filter((line) => line.cityId);
    const line = pickOne(local.length > 0 ? local : fresh);
    heardBanter.add(line.id);
    findSpeaker(line).say(line.text);
  }

  /** Someone within earshot says a line to nobody in particular. */
  speakChatter() {
    const nearby = this.people.filter((p) => groundDistance(p.x, p.y, this.player.x, this.player.y) < 34);
    if (nearby.length === 0) return;
    const person = pickOne(nearby);
    const lines = getTownsfolkLines(person.data, this.game.campaign);
    if (lines.length > 0) person.say(pickOne(lines));
  }

  // =========================================================================
  // DRAWING
  // =========================================================================
  render() {
    const { ctx, ratio, width, height } = this;
    const left = Math.round(this.cameraX * ratio) / ratio;
    const top = Math.round(this.cameraY * ratio) / ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (this.backdrop) {
      const { width: w, height: h } = this.canvas;
      ctx.drawImage(this.backdrop, left * ratio, top * ratio, w, h, 0, 0, w / ratio, h / ratio);
    } else {
      ctx.fillStyle = `rgb(${this.layout.shade})`;
      ctx.fillRect(0, 0, width, height);
    }
    for (const { canvas, y, h } of this.vignette) ctx.drawImage(canvas, 0, y, width, h);
    ctx.translate(-left, -top);
    this.ambience.drawBack(ctx, this.unitX, this.unitY);
    this.drawGroundMarks();
    this.sortActors();
    for (const actor of this.actors) {
      if (actor.kind === 'beacon') this.drawBeacon(actor);
      else if (actor.kind === 'secret') this.drawSecret(actor);
      else {
        if (actor === this.player) for (const ghost of this.ghosts) this.drawGhost(ghost);
        this.drawFigure(actor);
      }
    }
    this.ambience.drawFront(ctx, this.unitX, this.unitY);
    this.drawSigns(left, top);
  }

  /** Back to front. Almost sorted from the last frame, so moving single figures is the cheapest way. */
  sortActors() {
    const { actors } = this;
    for (let i = 1; i < actors.length; i++) {
      const actor = actors[i];
      let k = i - 1;
      while (k >= 0 && actors[k].y > actor.y) {
        actors[k + 1] = actors[k];
        k -= 1;
      }
      actors[k + 1] = actor;
    }
  }

  isLit(target) {
    return target === this.near || target === this.hovered || target === this.walk?.target;
  }

  strokeEllipse(x, y, radiusX, color, lineWidth) {
    const { ctx } = this;
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.ellipse(x * this.unitX, y * this.unitY, radiusX, radiusX * 0.37, 0, 0, TAU);
    ctx.stroke();
  }

  drawGroundMarks() {
    const { ctx, unitX, unitY } = this;
    if (this.hover && !this.hovered) {
      ctx.setLineDash(HOVER_DASH);
      this.strokeEllipse(this.hover.x, this.hover.y, unitX * 1.15, 'rgba(94, 240, 224, 0.55)', 1.6);
      ctx.setLineDash(NO_DASH);
    }
    for (const ripple of this.ripples) {
      if (ripple.age >= 1) continue;
      ctx.globalAlpha = 1 - ripple.age;
      this.strokeEllipse(ripple.x, ripple.y, unitX * (0.7 + ripple.age * 2), ripple.color, 2.2);
    }
    for (const puff of this.dust) {
      if (puff.age >= 1) continue;
      const grow = 1 - Math.pow(1 - puff.age, 2);
      const size = unitX * (0.65 + grow * 1.15) * (puff.size || 1) * depthScaleAt(puff.y);
      ctx.globalAlpha = Math.pow(1 - puff.age, 1.35) * (puff.alpha ?? 0.75);
      ctx.drawImage(this.shapes.dust, puff.x * unitX - size / 2, puff.y * unitY - size * 0.7, size, size);
    }
    ctx.globalAlpha = 1;
  }

  /**
   * The illustrated sprite of a hero or townsperson as { image, sizes, left, right, top, bottom }: copies by size, and
   * where the painted pixels begin and end (0..1). Null while the figure is still being cut out of its sheet.
   */
  getSprite(figure) {
    const image = this.game.spriteBank[figure.spriteKey]?.[figure.shownFacing].idle0.image;
    if (!image || image.width < 2) return null;
    let sprite = this.figureImages.get(image);
    if (!sprite) {
      sprite = { image, sizes: [], ...getPaintedArea(image) };
      this.figureImages.set(image, sprite);
    }
    return sprite;
  }

  /** The copy of a sprite that fits a size on the stage. Sizes come in steps, so walking creates only a few. */
  getSpriteCopy(sprite, size) {
    const step = Math.ceil((size * this.ratio) / SPRITE_SIZE_STEP);
    return (sprite.sizes[step] ??= scaleSprite(sprite.image, step * SPRITE_SIZE_STEP));
  }

  getFigureSize(figure) {
    return FIGURE_SIZE * this.unitX * depthScaleAt(figure.y) * figure.scale;
  }

  /** Updates target.body, the box on the stage that its person, medallion or sparkle fills. */
  measureBody(target) {
    const x = target.x * this.unitX;
    const y = target.y * this.unitY;
    if (!target.body) target.body = { left: 0, right: 0, top: 0, bottom: 0 };
    const sprite = target instanceof Figure ? this.getSprite(target) || TYPICAL_SPRITE : null;
    const size = sprite ? this.getFigureSize(target) : this.signs.scale * 40;
    target.body.left = x - (sprite ? (sprite.right - sprite.left) / 2 : 0.5) * size;
    target.body.right = 2 * x - target.body.left;
    target.body.top = y - (sprite ? sprite.bottom - sprite.top : 1.15) * size;
    target.body.bottom = y + size * 0.06;
  }

  /** Leaves out whatever painted stalls, walls and railings hide of a figure. */
  hideBehindCovers(figure, x, y, size) {
    for (const cover of this.covers) {
      const isBehind = figure.y < cover.base && x + size / 2 > cover.left && x - size / 2 < cover.right;
      if (isBehind && y > cover.top && y - size < cover.bottom) this.ctx.clip(cover.outside, 'evenodd');
    }
  }

  drawFigure(figure) {
    const { ctx } = this;
    const sprite = this.getSprite(figure);
    if (!sprite) return;
    const calm = prefersReducedMotion();
    const x = figure.x * this.unitX;
    const y = figure.y * this.unitY;
    const size = this.getFigureSize(figure);
    ctx.save();
    if (!figure.isInFront) this.hideBehindCovers(figure, x, y, size);

    const greeting = calm ? 0 : Math.sin((figure.greetingLeft / GREETING_SECONDS) * Math.PI) * 0.12;
    const hopLift = calm ? 0 : figure.hop * 0.068;
    const totalLift = hopLift + greeting;

    const shadowScale = 1 - Math.min(0.22, totalLift * 1.15);
    ctx.globalAlpha = 0.62 * (1 - Math.min(0.25, totalLift * 1.1));
    ctx.drawImage(
      this.shapes.shadow,
      x - size * 0.42 * shadowScale,
      y - size * 0.14 * shadowScale,
      size * 0.84 * shadowScale,
      size * 0.28 * shadowScale
    );
    ctx.globalAlpha = 1;
    const ring = this.isLit(figure) ? '#ffe478' : figure.ring;
    if (ring) this.strokeEllipse(figure.x, figure.y, size * 0.38, ring, 2.2);

    const flipScale = calm ? 1 : Math.max(0.05, Math.sin(Math.abs(figure.flipX) * (Math.PI / 2)));
    const idleFactor = clamp(1 - figure.moveBlend, 0, 1);
    const breathStretch = calm ? 0 : Math.sin(figure.breath) * 0.015 * idleFactor;
    const strideStretch = calm ? 0 : figure.hop * 0.048 + greeting * 0.45 - figure.landSquash * 0.058;
    const scaleY = 1 + breathStretch + strideStretch;
    const scaleX = flipScale * (1 - breathStretch * 0.65 - strideStretch * 0.72);

    const idleSkew = calm ? 0 : Math.sin(figure.breath * 0.55) * 0.015 * idleFactor;
    const runSkew = calm ? 0 : -figure.lean * 0.35;
    const totalLean = calm ? 0 : figure.lean + figure.sway;

    ctx.translate(x, y - totalLift * size);
    if (totalLean !== 0) ctx.rotate(totalLean);
    if (idleSkew + runSkew !== 0) ctx.transform(1, 0, idleSkew + runSkew, 1, 0, 0);
    ctx.scale(scaleX, scaleY);
    const middle = (sprite.left + sprite.right) / 2;
    ctx.drawImage(this.getSpriteCopy(sprite, size), -size * middle, -size * sprite.bottom, size, size);
    ctx.restore();
  }

  drawGhost(ghost) {
    if (prefersReducedMotion()) return;
    const sprite = this.getSprite(ghost);
    if (!sprite) return;
    const { ctx } = this;
    const x = ghost.x * this.unitX;
    const y = ghost.y * this.unitY;
    const size = this.getFigureSize(ghost);
    const life = clamp(1 - ghost.age / GHOST_SECONDS, 0, 1);
    const fade = life * life;
    ctx.save();
    this.hideBehindCovers(ghost, x, y, size);

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.16 * fade;
    const glintSize = size * (0.85 + 0.25 * life);
    ctx.drawImage(this.shapes.sprintGlint, x - glintSize / 2, y - size * 0.48 - glintSize * 0.45, glintSize, glintSize);
    ctx.globalCompositeOperation = 'source-over';

    const flipScale = Math.max(0.05, Math.sin(Math.abs(ghost.flipX ?? 1) * (Math.PI / 2)));
    const strideStretch = ghost.hop * 0.048 - (ghost.landSquash || 0) * 0.058;
    const scaleY = 1 + strideStretch;
    const scaleX = flipScale * (1 - strideStretch * 0.72);
    const totalLean = (ghost.lean || 0) + (ghost.sway || 0);
    ctx.globalAlpha = 0.32 * fade;
    ctx.translate(x, y - ghost.hop * 0.068 * size);
    if (totalLean !== 0) ctx.rotate(totalLean);
    ctx.scale(scaleX, scaleY);
    ctx.drawImage(this.getSpriteCopy(sprite, size), -size * ((sprite.left + sprite.right) / 2), -size * sprite.bottom, size, size);
    ctx.restore();
  }

  drawBeacon(beacon) {
    const { ctx } = this;
    const { time } = this.ambience;
    const isLit = this.isLit(beacon);
    const pulse = this.calm ? 0.8 : 0.8 + Math.sin(time * 3.5 + beacon.x) * 0.2;
    ctx.globalAlpha = beacon.locked ? 0.4 : 0.85 * pulse;
    const width = this.unitX * 1.85 * depthScaleAt(beacon.door.y);
    this.strokeEllipse(beacon.door.x, beacon.door.y, width, isLit ? '#ffe478' : beacon.color, isLit ? 3 : 2);
    ctx.globalAlpha = 1;
    const medallion = isLit ? beacon.litMedallion : beacon.medallion;
    const lift = medallion.h * 1.08 + (this.calm ? 0 : Math.sin(time * 2.6 + beacon.x) * 2.5);
    this.drawSign(medallion, beacon.x * this.unitX - medallion.w / 2, beacon.y * this.unitY - lift);
  }

  drawSecret(secret) {
    const { ctx, unitX, unitY } = this;
    const beat = Math.sin(this.ambience.time * 2.4 + secret.x);
    const size = unitX * (this.isLit(secret) ? 6 : 4.4 + beat * 0.5);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5;
    this.drawCentered(this.shapes.secretGlow, secret.x * unitX, secret.y * unitY, size);
    ctx.globalAlpha = 0.75 + beat * 0.25;
    this.drawCentered(this.shapes.secretSpark, secret.x * unitX, secret.y * unitY, size);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  drawCentered(image, x, y, size) {
    this.ctx.drawImage(image, x - size / 2, y - size / 2, size, size);
  }

  // =========================================================================
  // SIGNS
  // =========================================================================

  /** Paints the signs of a target. They change only with the campaign and the view, never from frame to frame. */
  paintSigns(target) {
    const { kind, data, tag } = target;
    target.prompt = this.signs.pill(getPromptText(target));
    if (kind === 'secret') {
      target.litPlate = this.signs.pill('Inspect?');
      return;
    }
    target.plate = kind === 'person' ? null : this.signs.plate(data.name, '', tag, false);
    target.litPlate = this.signs.plate(data.name, data.role, tag, true);
    if (kind === 'beacon') {
      target.medallion = this.signs.medallion(target.icon, target.color, target.locked, false);
      target.litMedallion = this.signs.medallion(target.icon, target.color, target.locked, true);
    }
  }

  /** Gives every name plate its place: right above its owner, or as near as possible without covering another. */
  arrangeSigns() {
    if (!this.view) return;
    this.headerBoxes = this.measureHeader();
    for (const target of this.targets) this.paintSigns(target);
    for (const actor of this.actors) if (actor.speech) actor.speech.bubble = null;
    const owners = this.targets.filter((t) => t.kind === 'npc' || t.kind === 'beacon').sort((a, b) => b.y - a.y);
    for (const owner of owners) this.measureBody(owner);
    this.awaited = owners.filter((o) => o instanceof Figure && !this.getSprite(o));
    const placed = [];
    for (const owner of owners) {
      const { plate } = owner;
      const left = clamp(owner.x * this.unitX - plate.w / 2, 2, this.unitX * 100 - plate.w - 2);
      const bottom = owner.body.top - 3;
      const place = ([dx, dy]) => ({
        left: left + dx,
        right: left + dx + plate.w,
        top: bottom + dy - plate.h,
        bottom: bottom + dy,
      });
      const isFree = (box) =>
        !placed.some((other) => boxesTouch(box, other)) &&
        !owners.some((other) => other !== owner && boxesTouch(box, other.body));
      const shift = SIGN_SHIFTS.find((candidate) => isFree(place(candidate))) || SIGN_SHIFTS[0];
      owner.home = place(shift);
      owner.sign = { ...owner.home };
      placed.push(owner.home);
    }
  }

  /** { left, right, bottom } of the title and the buttons over the stage, in stage pixels. */
  measureHeader() {
    const stage = this.canvas.getBoundingClientRect();
    return [...this.header.children].map((child) => {
      const box = child.getBoundingClientRect();
      return { left: box.left - stage.left, right: box.right - stage.left, bottom: box.bottom - stage.top };
    });
  }

  /** The highest place in the current view where a label from x to x + w is covered by nothing. */
  getClearTop(x, w, left, top) {
    let bottom = 2;
    for (const box of this.headerBoxes) {
      if (x < left + box.right && x + w > left + box.left) bottom = Math.max(bottom, box.bottom);
    }
    return top + bottom + 4;
  }

  /** A sign hangs at its home, or slides down beside its owner when the view leaves no room above. */
  placeSign({ x, home, sign, body }, left, top) {
    const width = home.right - home.left;
    const clearTop = this.getClearTop(home.left, width, left, top);
    const isOwnerInSight = body.bottom > clearTop + 12;
    const drop = isOwnerInSight ? Math.max(0, clearTop - home.top) : 0;
    const beside = ((width + body.right - body.left) / 2 + 4) * Math.min(1, (drop * 2) / (home.bottom - home.top));
    const side = x < 50 ? beside : -beside;
    sign.left = home.left + side;
    sign.right = home.right + side;
    sign.top = home.top + drop;
    sign.bottom = home.bottom + drop;
  }

  /** Draws a painted sign on whole pixels, so its text stays sharp. */
  drawSign({ canvas, w, h }, x, y) {
    const { ratio } = this;
    this.ctx.drawImage(canvas, Math.round(x * ratio) / ratio, Math.round(y * ratio) / ratio, w, h);
  }

  drawSigns(left, top) {
    this.measureBody(this.player);
    for (const target of this.targets) if (target.sign) this.placeSign(target, left, top);
    for (const target of this.targets) if (target.plate && !this.isLit(target)) this.drawPlate(target, target.plate);
    for (const target of this.targets) if (this.isLit(target) && !target.speech) this.drawPlate(target, target.litPlate);
    for (const actor of this.actors) if (actor.speech) this.drawSpeech(actor, left, top);
    if (!this.near) return;
    const { prompt } = this.near;
    const x = clamp(this.player.x * this.unitX - prompt.w / 2, left + 6, left + this.width - prompt.w - 6);
    const y = Math.min(this.player.y * this.unitY + this.unitX * 1.1, top + this.height - prompt.h - 6);
    this.drawSign(prompt, x, y);
  }

  drawPlate(target, plate) {
    if (target.kind === 'secret') {
      this.drawSign(plate, target.x * this.unitX - plate.w / 2, target.y * this.unitY + this.unitX * 1.4);
      return;
    }
    const { home, sign } = target;
    if (!sign) {
      this.drawSign(plate, target.x * this.unitX - plate.w / 2, this.getLabelTop(target, plate));
      return;
    }
    const x = (sign.left + sign.right - plate.w) / 2;
    const y = sign.top > home.top ? sign.top : sign.bottom - plate.h; // a lit plate is higher and grows into free space
    this.ctx.globalAlpha = 1 - 0.75 * this.getShareOverTala(x, y, plate);
    this.drawSign(plate, x, y);
    this.ctx.globalAlpha = 1;
  }

  /** From 0, at most brushing Tala, to 1, right across her: she shines through the signs she walks behind. */
  getShareOverTala(x, y, { w, h }) {
    const { left, right, top, bottom } = this.player.body;
    const overlap = Math.min(x + w - left, right - x, y + h - top, bottom - y);
    return clamp((overlap - 14) / 12, 0, 1);
  }

  /** Where a label starts that hangs above someone's head without hiding Tala's. */
  getLabelTop(figure, { w, h }) {
    this.measureBody(figure);
    const { body } = this.player;
    const middle = figure.x * this.unitX;
    const top = figure.body.top - 3 - h;
    const isOnTala = middle - w / 2 < body.right && middle + w / 2 > body.left && top < body.bottom && top + h > body.top;
    return isOnTala ? Math.min(top, body.top - 3 - h) : top;
  }

  drawSpeech(figure, left, top) {
    const { speech } = figure;
    const bubble = (speech.bubble ??= this.signs.bubble(figure.name, speech.text));
    const x = clamp(figure.x * this.unitX - bubble.w / 2, left + 6, left + this.width - bubble.w - 6);
    const y = Math.max(this.getLabelTop(figure, bubble), this.getClearTop(x, bubble.w, left, top));
    this.ctx.globalAlpha = clamp(Math.min(speech.age * 7, (speech.seconds - speech.age) * 3), 0, 1);
    this.drawSign(bubble, x, y);
    this.ctx.globalAlpha = 1;
  }
}
