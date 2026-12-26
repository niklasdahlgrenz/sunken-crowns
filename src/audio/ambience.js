// Wind, water, animals and people, far enough away to be quiet. AMBIENCE are loops that go on and on; their lengths differ,
// so together they never repeat. CALLS are single sounds, for src/surroundings.js to play now and then: every take of one
// ('owl 0', 'owl 1', see sampleKey() in instruments.js) is sung a little differently.

import { SAMPLE_RATE, scaleToPeak, scaleToPower } from './synth.js';

const TURN = 2 * Math.PI;

/** Noise around a wandering pitch. `hertz(t)` and `level(t)` take the place in the loop, 0 to 1, and repeat. */
function renderAir({ seconds, hertz, level, narrow = 0.8 }, random) {
  const length = seconds * SAMPLE_RATE;
  const blend = SAMPLE_RATE; // the last second runs into the first one, so the loop has no seam
  const total = length + blend;
  const out = new Float32Array(length);
  const BLOCK = 64; // control-rate update interval (0.00145s — imperceptible for slow wind/wave LFOs)
  let low = 0;
  let band = 0;
  let speed = 0;
  let curLevel = 0;
  for (let i = 0; i < total; i++) {
    const idx = i < length ? i : i - length;
    if ((i & (BLOCK - 1)) === 0) {
      const t = idx / length;
      speed = 2 * Math.sin((Math.PI * hertz(t)) / SAMPLE_RATE);
      curLevel = level(t);
    }
    low += speed * band;
    band += speed * (random() * 2 - 1 - low - narrow * band);
    if (i < blend) {
      out[idx] += band * curLevel * Math.sqrt(i / blend);
    } else if (i < length) {
      out[idx] += band * curLevel;
    } else {
      out[idx] += band * curLevel * Math.sqrt(1 - (i - length) / blend);
    }
  }
  return scaleToPower(out, 0.1);
}

/** Adds a whistled tone. `overtones` makes it harsher; it may run over the end of the loop into its beginning. */
function addCall(out, at, { from, to = from, seconds, level = 1, overtones = 0 }) {
  const length = Math.round(seconds * SAMPLE_RATE);
  const start = Math.round(at * SAMPLE_RATE);
  let phase = 0;
  for (let i = 0; i < length; i++) {
    const t = i / length;
    phase += (TURN * (from + (to - from) * t)) / SAMPLE_RATE;
    const wave = Math.sin(phase) + overtones * (Math.sin(2 * phase) + 0.6 * Math.sin(3 * phase));
    out[(start + i) % out.length] += wave * level * Math.sin(Math.PI * t) ** 1.5;
  }
}

/** A loop of `count` calls at irregular times; `call(out, at, random)` sings one of them. */
function renderCalls(seconds, count, call, random) {
  const out = new Float32Array(seconds * SAMPLE_RATE);
  for (let i = 0; i < count; i++) call(out, ((i + 0.1 + 0.8 * random()) * seconds) / count, random);
  return scaleToPower(out, 0.02);
}

const wave = (t, times, shift = 0) => Math.sin(TURN * (t * times + shift));

function singBird(out, at, random) {
  const pitch = 2600 + 1500 * random();
  const level = 0.4 + 0.6 * random();
  if (random() < 0.5) {
    const chirp = { from: pitch * 1.25, to: pitch, seconds: 0.055, level };
    for (let i = 0; i < 7; i++) addCall(out, at + i * 0.085, chirp);
    return;
  }
  [1, 1.26, 0.94, 1.12].forEach((step, i) => {
    addCall(out, at + i * 0.17, { from: pitch * step, to: pitch * (step + 0.2 * random()), seconds: 0.13, level });
  });
}

function cryGull(out, at, random) {
  const level = 0.4 + 0.6 * random();
  for (let i = 0; i < 3 + random() * 2; i++) {
    addCall(out, at + i * 0.36, { from: 1650 - 90 * i, to: 1080 - 60 * i, seconds: 0.3, level, overtones: 0.5 });
  }
}

function hootOwl(out, at) {
  for (const [delay, seconds] of [[0, 0.38], [0.62, 0.16], [0.86, 0.5]]) {
    addCall(out, at + delay, { from: 395, to: 365, seconds, overtones: 0.06 });
  }
}

function dripWater(out, at, random) {
  const pitch = 900 + 900 * random();
  addCall(out, at, { from: pitch, to: pitch * 1.7, seconds: 0.07 });
  addCall(out, at + 0.12, { from: pitch * 1.2, to: pitch * 1.9, seconds: 0.05, level: 0.4 });
}

function chirpCricket(out, at) {
  for (let i = 0; i < 4; i++) addCall(out, at + i * 0.034, { from: 4350, seconds: 0.026 });
}

// ==========================================
// LOOPS OF A PLACE
// ==========================================

/** Several loops of the same length as one. */
function layer(loops) {
  const out = new Float32Array(loops[0].length);
  for (const loop of loops) for (let i = 0; i < out.length; i++) out[i] += loop[i];
  return scaleToPower(out, 0.1);
}

/** Water running over stone steps: a hiss, and hundreds of small bubbles in it. */
function runWater(random) {
  const seconds = 15;
  const hiss = renderAir(
    { seconds, hertz: (t) => 1050 + 160 * wave(t, 7), level: (t) => 1 + 0.18 * wave(t, 11, 0.4), narrow: 1.3 },
    random
  );
  const bubble = (out, at) => {
    const pitch = 420 + 900 * random() ** 2;
    addCall(out, at, { from: pitch, to: pitch * (1.2 + 0.5 * random()), seconds: 0.025 + 0.05 * random(), level: random() ** 2 });
  };
  return layer([hiss, scaleToPower(renderCalls(seconds, 260, bubble, random), 0.09)]);
}

/** A meadow at night: crickets near and far, each with a pitch and a patience of its own. */
function singCrickets(random) {
  const seconds = 18;
  const out = new Float32Array(seconds * SAMPLE_RATE);
  for (let cricket = 0; cricket < 6; cricket++) {
    const pitch = 3700 + 210 * cricket + 90 * random();
    const pause = 0.42 + 0.07 * cricket;
    const level = 0.25 + 0.75 * random() ** 2;
    for (let at = random(); at < seconds; at += pause * (0.94 + 0.12 * random())) {
      if (random() < 0.12) at += 1.5 * random(); // out of breath
      for (let i = 0; i < 3; i++) addCall(out, at + i * 0.036, { from: pitch, seconds: 0.028, level });
    }
  }
  return scaleToPower(out, 0.05);
}

/** One syllable of somebody in a crowd: a humming throat behind two resonances. */
function addSyllable(out, at, { pitch, seconds, level }, random) {
  const mouth = [320 + 420 * random(), 850 + 1100 * random()].map((hertz, i) => ({
    speed: 2 * Math.sin((Math.PI * hertz) / SAMPLE_RATE),
    share: i ? 0.35 : 1,
    low: 0,
    band: 0,
  }));
  const start = Math.round(at * SAMPLE_RATE);
  const length = Math.round(seconds * SAMPLE_RATE);
  let phase = random();
  for (let i = 0; i < length; i++) {
    phase = (phase + pitch / SAMPLE_RATE) % 1;
    const throat = phase * 2 - 1 + 0.25 * (random() * 2 - 1);
    const swell = Math.sin((Math.PI * i) / length) * level;
    for (const part of mouth) {
      part.low += part.speed * part.band;
      part.band += part.speed * (throat - part.low - 0.22 * part.band);
      out[start + i] += part.band * swell * part.share;
    }
  }
}

/** A market two streets away: nobody can be understood. */
function murmur(random) {
  const seconds = 20;
  const out = new Float32Array(seconds * SAMPLE_RATE);
  for (let person = 0; person < 11; person++) {
    const voice = 100 + 130 * random();
    const level = 0.4 + 0.6 * random();
    for (let at = 2 * random(); at < seconds - 1; at += 0.6 + 2.2 * random()) {
      for (let left = 3 + 6 * random(); left > 0 && at < seconds - 0.4; left--) {
        const syllable = { pitch: voice * (0.92 + 0.24 * random()), seconds: 0.11 + 0.12 * random(), level };
        addSyllable(out, at, syllable, random);
        at += syllable.seconds * (0.95 + 0.3 * random());
      }
    }
  }
  let [near, far] = [0, 0];
  for (let i = 0; i < out.length; i++) {
    near += (out[i] - near) * 0.22; // there are walls in between
    far += (near - far) * 0.22;
    out[i] = far;
  }
  return scaleToPower(out, 0.1);
}

/** Wind that finds the gaps between red rocks: a breath, and now and then a whistle in it. */
function blowCanyon(random) {
  const breath = { seconds: 19, hertz: (t) => 300 * 2 ** (0.5 * wave(t, 2)), level: (t) => 1 + 0.5 * wave(t, 3, 0.2), narrow: 0.7 };
  const whistle = {
    seconds: 19,
    hertz: (t) => 520 * 2 ** (0.3 * wave(t, 3, 0.1) + 0.12 * wave(t, 7)),
    level: (t) => (0.5 + 0.5 * wave(t, 3, 0.2)) ** 3,
    narrow: 0.09,
  };
  return layer([renderAir(breath, random), scaleToPower(renderAir(whistle, random), 0.045)]);
}

/** The gale outside a thick wall. */
function blowGale(random) {
  const roar = { seconds: 21, hertz: (t) => 190 * 2 ** (0.4 * wave(t, 3)), level: (t) => 1 + 0.35 * wave(t, 4, 0.1), narrow: 0.6 };
  const howl = {
    seconds: 21,
    hertz: (t) => 480 * 2 ** (0.5 * wave(t, 5, 0.3)),
    level: (t) => (0.5 + 0.5 * wave(t, 5, 0.2)) ** 2,
    narrow: 0.35,
  };
  return layer([renderAir(roar, random), scaleToPower(renderAir(howl, random), 0.05)]);
}

// ==========================================
// SINGLE CALLS
// ==========================================

// [ratio to the pitch, level, seconds until it has faded] of every partial of a struck thing
const BELL = [[0.5, 0.35, 4.2], [1, 0.8, 3.4], [1.19, 0.5, 2.4], [1.5, 0.3, 1.8], [2, 0.5, 1.5], [2.66, 0.2, 0.8]];
const SMALL_BELL = [[1, 1, 1.5], [1.51, 0.35, 0.7], [2.1, 0.4, 0.5], [3.02, 0.15, 0.3]];
const ANVIL = [[1, 1, 0.42], [1.47, 0.7, 0.3], [2.56, 0.5, 0.2], [4.16, 0.25, 0.1]];
const CHIME = [[1, 1, 1.8], [2.32, 0.2, 0.7], [4.25, 0.08, 0.3]];
const WOOD = [[1, 1, 0.09], [2.57, 0.4, 0.05], [4.95, 0.15, 0.03]];

function addRing(out, at, { pitch, partials, level = 1 }) {
  const start = Math.round(at * SAMPLE_RATE);
  for (const [ratio, share, seconds] of partials) {
    const turn = (TURN * pitch * ratio) / SAMPLE_RATE;
    const fade = 6.9 / (seconds * SAMPLE_RATE);
    const length = Math.min(out.length - start, Math.round(seconds * SAMPLE_RATE));
    for (let i = 0; i < length; i++) {
      out[start + i] += Math.sin(turn * i) * share * level * Math.exp(-fade * i) * Math.min(1, i / 60);
    }
  }
}

/** The slow, round song of a thrush. */
function singThrush(out, at, random) {
  const root = 1750 + 350 * random();
  let when = at;
  for (let i = 0; i < 3 + random() * 2; i++) {
    const pitch = root * [1, 1.125, 1.25, 1.33, 1.5][Math.floor(random() * 5)];
    const seconds = 0.14 + 0.16 * random();
    addCall(out, when, { from: pitch, to: pitch * (0.94 + 0.14 * random()), seconds, level: 0.6 + 0.4 * random(), overtones: 0.04 });
    when += seconds + 0.03 + 0.09 * random();
  }
}

/** A rooster at the other end of the valley. */
function crowRooster(out, at, random) {
  const pitch = 560 + 70 * random();
  for (const [delay, seconds, from, to] of [[0, 0.12, 1, 1.15], [0.17, 0.11, 1.2, 1.25], [0.34, 0.24, 1.35, 1.75], [0.56, 0.8, 1.78, 1.12]]) {
    addCall(out, at + delay, { from: pitch * from, to: pitch * to, seconds, overtones: 0.42 });
  }
}

function cryHawk(out, at, random) {
  const pitch = 2500 + 300 * random();
  for (let i = 0; i < 1 + random() * 2; i++) {
    addCall(out, at + i * 0.95, { from: pitch, to: pitch * 0.74, seconds: 0.75, level: 1 - 0.35 * i, overtones: 0.12 });
  }
}

function croakFrog(out, at, random) {
  const pitch = 420 + 380 * random();
  for (let i = 0; i < 2 + random() * 3; i++) {
    for (let k = 0; k < 7; k++) {
      addCall(out, at + i * 0.31 + k * 0.024, { from: pitch * (1 + 0.02 * k), seconds: 0.022, level: 0.5 + 0.07 * k, overtones: 0.4 });
    }
  }
}

/** Thunder behind the horizon: a slow rolling without a crack. */
function rollThunder(out, at, random) {
  const swells = Array.from({ length: 5 }, (_, i) => ({ when: 0.4 + i * 0.75 + 0.5 * random(), width: 0.35 + 0.5 * random(), level: 1 / (1 + 0.5 * i) }));
  const seconds = out.length / SAMPLE_RATE;
  let [low, lower] = [0, 0];
  for (let i = 0; i < out.length; i++) {
    const t = i / SAMPLE_RATE;
    const swell = swells.reduce((sum, { when, width, level }) => sum + level * Math.exp(-(((t - when) / width) ** 2)), 0);
    low += (random() * 2 - 1 - low) * 0.022;
    lower += (low - lower) * 0.022;
    out[i] = lower * swell * Math.min(1, t / 0.3, (seconds - t) / 0.6);
  }
}

/** Rope and timber under a load: short sticking jolts that speed up and slow down. */
function creakRope(out, at, random) {
  const pitch = 620 + 260 * random();
  const seconds = 0.55 + 0.5 * random();
  for (let t = 0; t < seconds; t += 1 / (38 + 46 * Math.sin((Math.PI * t) / seconds))) {
    const level = Math.sin((Math.PI * t) / seconds);
    addCall(out, at + t, { from: pitch * (1 + 0.25 * t), seconds: 0.013, level, overtones: 0.5 });
  }
}

/** Two or three blows of a smith who is never quite in time. */
function strikeAnvil(out, at, random) {
  for (let i = 0; i < 2 + random() * 2; i++) {
    addRing(out, at + i * (0.4 + 0.05 * random()), { pitch: 1340, partials: ANVIL, level: 0.6 + 0.4 * random() });
  }
}

/** Somebody puts a crate down. */
function dropCrate(out, at, random) {
  addRing(out, at, { pitch: 150 + 60 * random(), partials: WOOD });
  addRing(out, at + 0.09 + 0.1 * random(), { pitch: 210 + 90 * random(), partials: WOOD, level: 0.5 });
}

/** Glass in the night wind, on the scale of the tune of the Observatory. */
function ringChimes(out, at, random) {
  let when = at;
  for (let i = 0; i < 2 + random() * 3; i++) {
    const pitch = 1480 * [1, 1.189, 1.335, 1.498, 1.782][Math.floor(random() * 5)];
    addRing(out, when, { pitch, partials: CHIME, level: 0.4 + 0.6 * random() });
    when += 0.1 + 0.4 * random();
  }
}

/** Makes a sample of a call: `seconds` long, its loudest moment always equally loud. */
const once = (seconds, call) => (random) => {
  const out = new Float32Array(Math.round(seconds * SAMPLE_RATE));
  call(out, 0.01, random);
  const fade = 0.02 * SAMPLE_RATE;
  for (let i = 1; i <= fade; i++) out[out.length - i] *= (i - 1) / fade; // never ends with a click
  return scaleToPeak(out, 0.9);
};

export const CALLS = {
  songbird: once(1, singBird),
  thrush: once(1.9, singThrush),
  rooster: once(1.6, crowRooster),
  gull: once(1.9, cryGull),
  hawk: once(2.8, cryHawk),
  owl: once(1.6, hootOwl),
  frog: once(1.6, croakFrog),
  drip: once(0.3, dripWater),
  thunder: once(5.2, rollThunder),
  creak: once(1.2, creakRope),
  hammer: once(1.7, strikeAnvil),
  crate: once(0.5, dropCrate),
  chimes: once(3, ringChimes),
  shipbell: once(2.2, (out, at) => [0, 0.34].forEach((delay) => addRing(out, at + delay, { pitch: 1175, partials: SMALL_BELL }))),
  bell: once(4.4, (out, at) => addRing(out, at, { pitch: 440, partials: BELL })),
};

export const AMBIENCE = {
  wind: (random) =>
    renderAir(
      {
        seconds: 13,
        hertz: (t) => 380 * 2 ** (0.6 * wave(t, 2) + 0.35 * wave(t, 5, 0.3)),
        level: (t) => 1 + 0.45 * wave(t, 2, 0.1) + 0.3 * wave(t, 3, 0.6),
        narrow: 0.5,
      },
      random
    ),
  waves: (random) =>
    renderAir(
      {
        seconds: 16,
        hertz: (t) => 520 + 260 * wave(t, 3),
        level: (t) => 0.25 + (0.5 + 0.5 * wave(t, 3, -0.1)) ** 2.5,
        narrow: 1.4,
      },
      random
    ),
  birds: (random) => renderCalls(14, 5, singBird, random),
  crickets: (random) => renderCalls(7, 10, chirpCricket, random),
  chorus: singCrickets,
  stream: runWater,
  murmur,
  canyon: blowCanyon,
  gale: blowGale,
};
