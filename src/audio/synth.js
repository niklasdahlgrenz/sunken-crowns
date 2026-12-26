// Sample synthesis in plain JavaScript. Every note, drum and ambience loop of the music is computed once into a
// buffer, so playing it later costs no more than starting that buffer. Runs in a worker and under Node.

export const SAMPLE_RATE = 32000;
const LOOP_SIZE = 1 << 16; // samples of a sustained note: about two seconds
const LOOP_HERTZ = SAMPLE_RATE / LOOP_SIZE; // multiples of this frequency fit into the loop without a seam

/** The same numbers on every run, so the game always sounds the same. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Factor per sample for something that is 60 dB quieter after `seconds`. */
const decayPerSample = (seconds) => Math.exp(-6.91 / (seconds * SAMPLE_RATE));

/** Coefficient of a one-pole filter. */
const poleAt = (hertz) => 1 - Math.exp((-2 * Math.PI * hertz) / SAMPLE_RATE);

function scale(samples, factor) {
  for (let i = 0; i < samples.length; i++) samples[i] *= factor;
  return samples;
}

export function scaleToPeak(samples, peak) {
  let max = 1e-9;
  for (const v of samples) max = Math.max(max, Math.abs(v));
  return scale(samples, peak / max);
}

export function scaleToPower(samples, rms) {
  let power = 1e-12;
  for (const v of samples) power += v * v;
  return scale(samples, rms / Math.sqrt(power / samples.length));
}

// ==========================================
// PLUCKED, STRUCK AND DRUMMED
// ==========================================

/** Adds a sine that glides from one pitch to another while it fades. */
function addTone(out, { from, to = from, glide = 0.05, level = 1, seconds }) {
  const fade = decayPerSample(seconds);
  const slide = Math.exp(-1 / (glide * SAMPLE_RATE));
  let amp = level;
  let bend = from - to;
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] += Math.sin(phase) * amp;
    phase += (2 * Math.PI * (to + bend)) / SAMPLE_RATE;
    bend *= slide;
    amp *= fade;
  }
}

/** Adds noise between two frequencies. It swells for `attack` seconds, then fades. */
function addNoise(out, { low = 20, high = 15000, level = 1, attack = 0, seconds, at = 0 }, random) {
  const fade = decayPerSample(seconds);
  const rise = Math.max(1, attack * SAMPLE_RATE);
  const lowCut = poleAt(low);
  const highCut = poleAt(high);
  let [amp, smooth, smoother, floor] = [level, 0, 0, 0];
  const start = Math.round(at * SAMPLE_RATE);
  for (let i = start; i < out.length; i++) {
    smooth += (random() * 2 - 1 - smooth) * highCut;
    smoother += (smooth - smoother) * highCut;
    floor += (smoother - floor) * lowCut;
    const swell = Math.min(1, (i - start) / rise);
    out[i] += (smoother - floor) * amp * swell;
    if (swell === 1) amp *= fade;
  }
}

/**
 * A plucked or struck note: a sum of `partials` [ratio to the pitch, level, seconds until it has faded]. High
 * notes ring shorter than low ones. `knock` is the noise of finger or mallet.
 */
export function renderStruck(freq, { partials, knock }, random) {
  const ring = Math.min(1.6, Math.max(0.45, Math.sqrt(262 / freq)));
  const longest = Math.max(...partials.map(([, , seconds]) => seconds)) * ring;
  const out = new Float32Array(Math.ceil(longest * SAMPLE_RATE));
  for (const [ratio, level, seconds] of partials) {
    const angle = (2 * Math.PI * freq * ratio) / SAMPLE_RATE;
    if (angle > 2.8) continue; // too high for the sample rate
    // A fading sine as a recurrence: far cheaper than Math.sin for every sample.
    const end = Math.min(out.length, Math.ceil(seconds * ring * SAMPLE_RATE));
    const fade = decayPerSample(seconds * ring);
    const turn = 2 * fade * Math.cos(angle);
    const damp = fade * fade;
    let before = 0;
    let now = level * Math.sin(angle) * fade;
    for (let i = 1; i < end; i++) {
      out[i] += now;
      const next = turn * now - damp * before;
      before = now;
      now = next;
    }
  }
  if (knock) addNoise(out, knock, random);
  return scaleToPeak(out, 0.9);
}

export function renderDrum({ seconds, tones = [], noises = [] }, random) {
  const out = new Float32Array(Math.ceil(seconds * SAMPLE_RATE));
  tones.forEach((tone) => addTone(out, tone));
  noises.forEach((noise) => addNoise(out, noise, random));
  return scaleToPeak(out, 0.9);
}

// ==========================================
// BLOWN, BOWED AND SUNG
// ==========================================

/** In-place inverse Fourier transform; the length must be a power of two. */
function inverseTransform(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i >= j) continue;
    [re[i], re[j]] = [re[j], re[i]];
    [im[i], im[j]] = [im[j], im[i]];
  }
  for (let size = 2; size <= n; size *= 2) {
    const half = size / 2;
    const stepRe = Math.cos((2 * Math.PI) / size);
    const stepIm = Math.sin((2 * Math.PI) / size);
    for (let start = 0; start < n; start += size) {
      let wRe = 1;
      let wIm = 0;
      for (let a = start; a < start + half; a++) {
        const b = a + half;
        const tRe = re[b] * wRe - im[b] * wIm;
        const tIm = re[b] * wIm + im[b] * wRe;
        re[b] = re[a] - tRe;
        im[b] = im[a] - tIm;
        re[a] += tRe;
        im[a] += tIm;
        const next = wRe * stepRe - wIm * stepIm;
        wIm = wRe * stepIm + wIm * stepRe;
        wRe = next;
      }
    }
  }
}

/** The pitch a sustained note really gets: the nearest one of which whole waves fit into the loop. */
export const loopPitch = (freq) => Math.round(freq / LOOP_HERTZ) * LOOP_HERTZ;

/**
 * A sustained note as a seamless loop. `spectrum(n, hertz)` is the level of the n-th harmonic. With a `spread` in
 * cents every harmonic becomes a narrow band with random phases, which sounds like many players at once. `breath`
 * is the level of the air around the tone, relative to it; `vibrato` is the share of the pitch by which it wavers.
 */
export function renderSustained(freq, { spectrum, spread = 0, breath = 0, vibrato = 0 }, random) {
  const re = new Float64Array(LOOP_SIZE);
  const im = new Float64Array(LOOP_SIZE);
  let power = 0;
  const addBin = (k, level) => {
    const phase = random() * 2 * Math.PI;
    re[k] += level * Math.cos(phase);
    im[k] += level * Math.sin(phase);
    power += level * level;
  };
  const root = loopPitch(freq);
  for (let n = 1; n * root < SAMPLE_RATE * 0.42; n++) {
    const level = spectrum(n, n * root);
    if (level < 0.0005) continue;
    const centre = Math.round((n * root) / LOOP_HERTZ);
    const width = centre * (2 ** (spread / 1200) - 1);
    if (width < 1) addBin(centre, level);
    else {
      for (let k = Math.ceil(centre - 2.5 * width); k <= centre + 2.5 * width; k++) {
        addBin(k, (level * Math.exp(-(((k - centre) / width) ** 2))) / Math.sqrt(width));
      }
    }
  }
  if (breath) {
    const from = Math.round((root * 0.8) / LOOP_HERTZ);
    const air = Array.from({ length: Math.round(7000 / LOOP_HERTZ) - from }, (_, i) => {
      const harmonic = ((from + i) * LOOP_HERTZ) / root;
      return 1 / (1 + (harmonic / 3) ** 2);
    });
    const level = breath * Math.sqrt(power / air.reduce((sum, v) => sum + v * v, 0));
    air.forEach((v, i) => addBin(from + i, level * v));
  }
  inverseTransform(re, im);
  return scaleToPower(vibrato ? waver(re, vibrato) : Float32Array.from(re), 0.22);
}

/** Reads a loop at a gently wavering speed and level, eleven times per loop. */
function waver(loop, depth) {
  const out = new Float32Array(LOOP_SIZE);
  const turn = (2 * Math.PI * 11) / LOOP_SIZE;
  for (let i = 0; i < LOOP_SIZE; i++) {
    const at = i + LOOP_SIZE + (depth / turn) * Math.sin(turn * i);
    const whole = Math.floor(at);
    const a = loop[whole % LOOP_SIZE];
    const b = loop[(whole + 1) % LOOP_SIZE];
    out[i] = (a + (b - a) * (at - whole)) * (1 + 0.08 * Math.sin(turn * i + 1));
  }
  return out;
}
