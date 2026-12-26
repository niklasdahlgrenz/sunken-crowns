// The orchestra: a recipe for synth.js per instrument, drum and ambience loop, and how each one is played.

import { AMBIENCE, CALLS } from './ambience.js';
import { frequencyOf } from './notes.js';
import { createRandom, loopPitch, renderDrum, renderStruck, renderSustained } from './synth.js';

const upTo = (count) => Array.from({ length: count }, (_, i) => i + 1);

/** Partials of a string plucked at `position` of its length. `soft` tames the high ones, `dull` shortens them. */
const plucked = (count, { position, soft, seconds, dull }) =>
  upTo(count).map((n) => {
    const level = Math.abs(Math.sin(n * Math.PI * position)) / n ** soft;
    return [n, level, seconds / (1 + dull * (n - 1))];
  });

/** Notes that fade by themselves, or within `release` seconds once their time is over. */
const STRUCK = {
  harp: {
    partials: plucked(20, { position: 0.31, soft: 1.1, seconds: 2.6, dull: 0.28 }),
    knock: { low: 300, high: 2500, level: 0.05, seconds: 0.03 },
    release: 0.5,
  },
  guitar: {
    partials: plucked(26, { position: 0.17, soft: 0.95, seconds: 1.7, dull: 0.2 }),
    knock: { low: 700, high: 4500, level: 0.1, seconds: 0.02 },
    release: 0.25,
  },
  bandurria: {
    partials: plucked(26, { position: 0.12, soft: 0.8, seconds: 0.9, dull: 0.15 }),
    knock: { low: 1500, high: 7000, level: 0.12, seconds: 0.012 },
    release: 0.12,
  },
  pizzicato: {
    partials: plucked(16, { position: 0.23, soft: 1.05, seconds: 0.55, dull: 0.22 }),
    knock: { low: 250, high: 2500, level: 0.12, seconds: 0.02 },
  },
  bass: {
    partials: plucked(14, { position: 0.4, soft: 0.95, seconds: 1.5, dull: 0.2 }),
    knock: { low: 90, high: 1400, level: 0.12, seconds: 0.025 },
    release: 0.09,
  },
  marimba: {
    partials: [[1, 1, 0.8], [3.93, 0.25, 0.25], [9.2, 0.07, 0.08]],
    knock: { low: 250, high: 2200, level: 0.15, seconds: 0.015 },
    release: 0.35,
  },
  kulintang: {
    partials: [
      [1, 1, 1.3], [1.004, 0.5, 1.1], [2.02, 0.42, 0.7],
      [2.93, 0.3, 0.5], [4.1, 0.16, 0.3], [5.4, 0.1, 0.2],
    ],
    knock: { low: 500, high: 4000, level: 0.2, seconds: 0.02 },
    release: 0.5,
  },
  agung: {
    partials: [
      [1, 1, 2.6], [1.007, 0.55, 2.4], [1.52, 0.3, 1.4],
      [2.02, 0.4, 1.2], [2.74, 0.18, 0.8], [3.6, 0.1, 0.5],
    ],
    knock: { low: 80, high: 700, level: 0.2, seconds: 0.04 },
    release: 0.7,
  },
  celesta: {
    partials: [[1, 1, 1.5], [2, 0.1, 1], [4, 0.22, 0.6], [6.3, 0.07, 0.3]],
    knock: { low: 1500, high: 6000, level: 0.05, seconds: 0.01 },
    release: 0.5,
  },
  glass: {
    partials: [[1, 1, 2.6], [1.003, 0.6, 2.4], [2.32, 0.22, 1.4], [4.25, 0.12, 0.7], [6.63, 0.05, 0.3]],
    release: 0.8,
  },
  toll: {
    partials: [
      [1, 0.6, 3], [2, 0.8, 2.6], [3.01, 0.5, 2],
      [4.16, 0.35, 1.4], [5.43, 0.22, 0.9], [6.79, 0.12, 0.6],
    ],
    knock: { low: 600, high: 5000, level: 0.12, seconds: 0.02 },
  },
  timpani: {
    partials: [[1, 1, 1.1], [1.5, 0.6, 0.8], [1.99, 0.4, 0.6], [2.44, 0.22, 0.45], [2.9, 0.12, 0.3]],
    knock: { low: 60, high: 900, level: 0.35, seconds: 0.04 },
    release: 0.3,
  },
};

const harmonics = (...levels) => (n) => levels[n - 1] ?? 0;
/** Harmonics that weaken with their number, shaped by the resonances [hertz, width, level] of a mouth. */
const sung = (...formants) => (n, hertz) =>
  formants.reduce((sum, [at, width, level]) => sum + level / (1 + ((hertz - at) / width) ** 2), 0.05) / n ** 0.8;

/**
 * Notes that last as long as they are held. `attack` and `release` are seconds. With `opens` a note begins dull
 * and grows bright: the number of harmonics that are heard at its start, and at its brightest.
 */
const SUSTAINED = {
  flute: {
    spectrum: harmonics(1, 0.45, 0.2, 0.1, 0.05, 0.03),
    breath: 0.13,
    vibrato: 0.005,
    attack: 0.05,
    release: 0.12,
  },
  ocarina: {
    spectrum: harmonics(1, 0.12, 0.08, 0.03, 0.02),
    breath: 0.1,
    vibrato: 0.004,
    attack: 0.07,
    release: 0.16,
  },
  horn: {
    spectrum: (n) => Math.exp(-(n - 1) / 2.6),
    breath: 0.03,
    vibrato: 0.0015,
    attack: 0.06,
    release: 0.16,
    opens: [1.5, 8],
  },
  brass: {
    spectrum: (n, hertz) => n ** -0.55 / (1 + (hertz / 3000) ** 2),
    breath: 0.03,
    vibrato: 0.002,
    attack: 0.04,
    release: 0.12,
    opens: [2, 14],
  },
  strings: {
    spectrum: (n, hertz) => n ** -1.05 / (1 + (hertz / 4200) ** 2),
    spread: 24,
    attack: 0.1,
    release: 0.3,
  },
  spiccato: {
    spectrum: (n, hertz) => n ** -0.9 / (1 + (hertz / 4500) ** 2),
    spread: 18,
    attack: 0.012,
    release: 0.09,
  },
  voices: {
    spectrum: sung([560, 170, 1], [1000, 200, 0.5], [2600, 400, 0.2]),
    spread: 18,
    breath: 0.16,
    attack: 0.25,
    release: 0.5,
  },
  mist: { spectrum: harmonics(1, 0.3, 0.14, 0.05, 0.02), spread: 22, breath: 0.4, attack: 0.7, release: 1.1 },
};

const DRUMS = {
  taiko: {
    seconds: 1.1,
    tones: [
      { from: 112, to: 62, glide: 0.035, seconds: 0.9 },
      { from: 170, to: 101, glide: 0.03, seconds: 0.35, level: 0.5 },
    ],
    noises: [
      { low: 80, high: 900, level: 0.6, seconds: 0.07 },
      { low: 1200, high: 4500, level: 0.15, seconds: 0.02 },
    ],
  },
  tom: {
    seconds: 0.6,
    tones: [
      { from: 190, to: 118, glide: 0.03, seconds: 0.5 },
      { from: 300, to: 205, seconds: 0.2, level: 0.4 },
    ],
    noises: [{ low: 200, high: 2500, level: 0.5, seconds: 0.05 }],
  },
  dum: {
    seconds: 0.5,
    tones: [
      { from: 165, to: 92, glide: 0.02, seconds: 0.4 },
      { from: 270, to: 190, seconds: 0.12, level: 0.35 },
    ],
    noises: [{ low: 200, high: 1600, level: 0.4, seconds: 0.03 }],
  },
  tek: {
    seconds: 0.12,
    tones: [{ from: 620, to: 540, seconds: 0.06, level: 0.5 }],
    noises: [{ low: 1500, high: 7500, level: 1, seconds: 0.045 }],
  },
  kick: {
    seconds: 0.35,
    tones: [{ from: 140, to: 50, glide: 0.03, seconds: 0.3 }],
    noises: [{ low: 300, high: 2500, level: 0.25, seconds: 0.015 }],
  },
  snare: {
    seconds: 0.25,
    tones: [{ from: 225, to: 185, seconds: 0.1, level: 0.5 }],
    noises: [{ low: 900, high: 8000, level: 1, seconds: 0.17 }],
  },
  rim: {
    seconds: 0.08,
    tones: [
      { from: 1700, seconds: 0.03 },
      { from: 1080, seconds: 0.045, level: 0.7 },
    ],
    noises: [{ low: 2000, high: 7000, level: 0.3, seconds: 0.015 }],
  },
  wood: {
    seconds: 0.12,
    tones: [
      { from: 980, seconds: 0.07 },
      { from: 2510, seconds: 0.03, level: 0.3 },
    ],
  },
  clap: {
    seconds: 0.2,
    noises: [0, 0.011, 0.024].map((at) => ({ low: 800, high: 4200, seconds: at === 0.024 ? 0.12 : 0.02, at })),
  },
  shaker: { seconds: 0.09, noises: [{ low: 5000, high: 14000, attack: 0.018, seconds: 0.05 }] },
  cymbal: {
    seconds: 1.9,
    noises: [
      { low: 4000, high: 15000, seconds: 1.8 },
      { low: 1800, high: 6000, level: 0.5, seconds: 0.5 },
    ],
  },
  tick: {
    seconds: 0.05,
    tones: [
      { from: 2350, seconds: 0.03 },
      { from: 3800, seconds: 0.018, level: 0.5 },
    ],
  },
};

// ==========================================
// SAMPLES
// ==========================================

export const INSTRUMENTS = { ...STRUCK, ...SUSTAINED };

const SPACING = 4; // semitones between two computed notes; those in between play one of them faster or slower

/** The computed note that an instrument uses for `midi`. A call has takes instead; drums and loops have a single sample. */
function nearestNote(name, midi) {
  if (name in CALLS) return midi;
  return name in INSTRUMENTS ? Math.round(midi / SPACING) * SPACING : 0;
}

/** Name of the sample behind a note, for example 'flute 72'. */
export const sampleKey = (name, midi = 0) => `${name} ${nearestNote(name, midi)}`;

/** How much faster than its sample a note plays. */
export function sampleSpeed(name, midi) {
  if (!(name in INSTRUMENTS)) return 1;
  const pitch = frequencyOf(nearestNote(name, midi));
  return frequencyOf(midi) / (name in SUSTAINED ? loopPitch(pitch) : pitch);
}

export function renderSample(key) {
  const [name, note] = key.split(' ');
  const midi = Number(note);
  const pitch = frequencyOf(midi);
  const random = createRandom(midi * 31 + name.length * 7);
  if (name in STRUCK) return renderStruck(pitch, STRUCK[name], random);
  if (name in SUSTAINED) return renderSustained(pitch, SUSTAINED[name], random);
  if (name in DRUMS) return renderDrum(DRUMS[name], random);
  if (name in CALLS) return CALLS[name](random);
  return AMBIENCE[name](random);
}
