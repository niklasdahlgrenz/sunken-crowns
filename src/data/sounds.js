// Every sound effect, described as layers that src/sfx.js plays together.
//   tone   an oscillator that glides from one pitch to another
//   noise  noise through a filter that sweeps from one frequency to another
//   ring   the partials of a struck thing (see RINGS), at one pitch
//   chime  a short melody of rings, one note every `every` seconds; the notes are written as in the score
// `at`, `attack` and `fade` are seconds, frequencies are hertz, `level` is relative to full scale. A higher `q`
// makes a filter narrower. `echo` is the share of a sound that goes into the room, `drift` its random detuning in
// semitones.

const tone = (from, to, fade, level, more) => ({ type: 'tone', from, to, fade, level, ...more });
const noise = (from, to, fade, level, more) => ({ type: 'noise', from, to, fade, level, ...more });
const ring = (body, pitch, fade, level, more) => ({ type: 'ring', body, pitch, fade, level, ...more });
const chime = (body, notes, every, fade, level, more) => ({
  type: 'chime', body, notes, every, fade, level, ...more,
});

/** [ratio to the pitch, level, share of the ringing time] of every partial. */
export const RINGS = {
  bell: [[1, 1, 1], [2.76, 0.3, 0.5], [5.4, 0.12, 0.25]],
  glass: [[1, 1, 1], [1.003, 0.6, 1], [2.32, 0.3, 0.6], [4.25, 0.2, 0.35], [6.63, 0.1, 0.2]],
  metal: [[1, 1, 1], [1.47, 0.7, 0.8], [2.09, 0.6, 0.6], [2.56, 0.5, 0.5], [3.39, 0.35, 0.4], [4.16, 0.25, 0.3]],
  gong: [[1, 1, 1], [1.006, 0.6, 0.9], [1.51, 0.5, 0.8], [1.99, 0.45, 0.7], [2.74, 0.3, 0.5], [3.6, 0.2, 0.35]],
  wood: [[1, 1, 1], [2.57, 0.3, 0.4], [4.95, 0.12, 0.2]],
  string: [[1, 1, 1], [2, 0.45, 0.7], [3, 0.25, 0.5], [4, 0.12, 0.35]],
};

/** Clicks of burning wood. */
const crackle = (times, level) => times.map((at, i) => noise(3400 + 900 * (i % 3), 2200, 0.02, level, { at }));

export const SOUNDS = {
  // Menus
  select: {
    drift: 0.2,
    layers: [
      ring('wood', 880, 0.07, 0.38),
      tone(1320, 1480, 0.05, 0.14),
      noise(4200, 3000, 0.02, 0.19),
    ],
  },
  hover: { drift: 0.4, layers: [ring('wood', 1175, 0.035, 0.11)] },
  open: {
    layers: [
      noise(900, 2800, 0.14, 0.12, { attack: 0.04 }),
      chime('string', 'A4 D5', 0.06, 0.24, 0.08),
    ],
  },
  close: {
    layers: [
      noise(2600, 800, 0.12, 0.14, { attack: 0.02 }),
      chime('string', 'D5 A4', 0.06, 0.2, 0.082),
    ],
  },
  error: {
    layers: [
      tone(185, 165, 0.11, 0.17, { wave: 'triangle' }),
      tone(156, 139, 0.16, 0.17, { wave: 'triangle', at: 0.11 }),
      ring('wood', 330, 0.06, 0.081),
      ring('wood', 280, 0.06, 0.081, { at: 0.11 }),
    ],
  },
  undo: { layers: [tone(480, 310, 0.1, 0.37, { wave: 'triangle' }), noise(2600, 900, 0.09, 0.26)] },
  buy: {
    layers: [
      ring('metal', 2350, 0.16, 0.039),
      ring('metal', 2960, 0.18, 0.039, { at: 0.06 }),
      chime('string', 'A5 D6', 0.07, 0.25, 0.069, { at: 0.1 }),
    ],
  },
  coin: {
    drift: 0.5,
    layers: [
      ring('metal', 2490, 0.24, 0.05),
      ring('bell', 3729, 0.36, 0.07, { at: 0.045 }),
    ],
  },
  equip: {
    layers: [
      noise(1500, 700, 0.07, 0.21),
      ring('metal', 1450, 0.2, 0.049, { at: 0.05 }),
      tone(170, 90, 0.08, 0.17, { at: 0.05 }),
    ],
  },
  anvil: {
    echo: 0.25,
    layers: [
      ring('metal', 1180, 0.7, 0.088),
      noise(4000, 2500, 0.02, 0.25),
      tone(190, 95, 0.12, 0.4),
      ring('metal', 1180, 0.5, 0.05, { at: 0.2 }),
      tone(190, 100, 0.09, 0.2, { at: 0.2 }),
    ],
  },
  quest: {
    echo: 0.3,
    layers: [
      noise(1800, 3400, 0.12, 0.052, { attack: 0.05 }),
      chime('bell', 'D5 Fs5 A5', 0.09, 0.8, 0.065, { at: 0.05 }),
    ],
  },
  achievement: {
    echo: 0.35,
    layers: [
      chime('string', 'A4 D5 Fs5 A5 D5+Fs5+D6', 0.075, 0.6, 0.053),
      chime('bell', 'A5 D6 Fs6 A6', 0.075, 1.1, 0.024, { at: 0.3 }),
      noise(6000, 9000, 0.6, 0.018, { attack: 0.25, at: 0.2 }),
    ],
  },
  secret: {
    echo: 0.5,
    layers: [
      chime('glass', 'D5 E5 Gs5 B5 Ds6', 0.11, 1.2, 0.047),
      tone(294, 297, 1.2, 0.034, { attack: 0.35 }),
      noise(2500, 6000, 0.7, 0.017, { attack: 0.4 }),
    ],
  },
  levelUp: {
    echo: 0.3,
    layers: [
      chime('string', 'D5 Fs5 A5 D6 Fs6', 0.07, 0.4, 0.077),
      chime('bell', 'D5 . . . D6+A6', 0.07, 0.9, 0.046),
      noise(900, 6500, 0.25, 0.039, { attack: 0.3 }),
      tone(293.7, 293.7, 0.7, 0.054, { wave: 'triangle', attack: 0.2 }),
    ],
  },

  // On the board
  step: {
    drift: 1.2,
    layers: [
      noise(900, 420, 0.06, 0.52),
      tone(130, 72, 0.06, 0.4),
      noise(2600, 1800, 0.03, 0.14),
    ],
  },
  wings: {
    drift: 2,
    layers: [
      noise(1500, 900, 0.05, 0.3),
      noise(1700, 900, 0.05, 0.26, { at: 0.07 }),
      noise(1900, 1000, 0.05, 0.2, { at: 0.14 }),
      noise(2100, 1100, 0.05, 0.13, { at: 0.21 }),
      noise(2300, 1200, 0.05, 0.07, { at: 0.28 }),
    ],
  },
  footstep: {
    drift: 1.5,
    layers: [
      noise(760, 380, 0.05, 0.9),
      noise(2300, 1500, 0.03, 0.3),
    ],
  },
  rotate: {
    layers: [
      noise(480, 1600, 0.15, 0.28, { attack: 0.06, q: 1.4 }),
      tone(360, 470, 0.06, 0.083, { at: 0.1 }),
    ],
  },
  turnStart: { echo: 0.3, layers: [chime('bell', 'D5 A5', 0.08, 0.5, 0.06)] },
  jump: {
    layers: [
      noise(400, 2400, 0.18, 0.46, { attack: 0.08 }),
      tone(180, 430, 0.16, 0.13, { wave: 'triangle' }),
      noise(900, 700, 0.03, 0.2, { q: 2 }),
    ],
  },
  land: {
    echo: 0.2,
    layers: [
      noise(520, 200, 0.14, 0.73, { kind: 'lowpass' }),
      tone(130, 46, 0.17, 0.73),
      noise(1900, 1100, 0.16, 0.097, { attack: 0.02 }),
    ],
  },

  // Weapons
  slash: {
    echo: 0.2,
    drift: 1,
    layers: [
      noise(1300, 5400, 0.1, 0.69, { attack: 0.035, q: 0.8 }),
      ring('metal', 2600, 0.25, 0.049, { at: 0.045 }),
      noise(6500, 5000, 0.06, 0.14, { at: 0.05 }),
    ],
  },
  gunblade: {
    echo: 0.3,
    drift: 0.6,
    layers: [
      noise(1600, 5200, 0.07, 0.2, { attack: 0.025 }),
      noise(5500, 450, 0.24, 0.52, { kind: 'lowpass', at: 0.06 }),
      tone(165, 42, 0.22, 0.41, { at: 0.06 }),
      ring('metal', 1900, 0.12, 0.023, { at: 0.06 }),
    ],
  },
  bow: {
    drift: 0.8,
    layers: [
      tone(240, 175, 0.12, 0.42, { wave: 'triangle' }),
      ring('string', 520, 0.1, 0.2),
      noise(3200, 1300, 0.17, 0.42, { at: 0.02, attack: 0.02, q: 2 }),
    ],
  },
  hawk: {
    echo: 0.4,
    layers: [
      tone(3000, 2050, 0.3, 0.11, { wave: 'sawtooth', attack: 0.02, vibrato: [27, 90] }),
      tone(2700, 1800, 0.36, 0.099, { wave: 'sawtooth', attack: 0.02, at: 0.2, vibrato: [31, 110] }),
      ...[0, 0.13, 0.26].map((at) => noise(520, 300, 0.1, 0.66, { at, attack: 0.03 })),
    ],
  },
  hit: {
    drift: 1,
    layers: [
      noise(1900, 400, 0.09, 0.84, { kind: 'lowpass' }),
      tone(170, 60, 0.13, 0.84),
      noise(950, 700, 0.04, 0.42),
    ],
  },
  impact: {
    echo: 0.18,
    drift: 1,
    layers: [
      noise(1700, 480, 0.1, 0.84),
      tone(150, 56, 0.15, 0.91),
      ring('wood', 340, 0.09, 0.22),
      noise(4200, 3000, 0.02, 0.28),
    ],
  },
  heavyImpact: {
    echo: 0.3,
    drift: 0.6,
    layers: [
      noise(2400, 420, 0.14, 0.58),
      tone(120, 34, 0.42, 0.74),
      noise(900, 180, 0.32, 0.5, { kind: 'lowpass' }),
      ring('metal', 480, 0.3, 0.058),
    ],
  },
  crit: {
    echo: 0.3,
    drift: 0.4,
    layers: [
      noise(3000, 1800, 0.04, 0.61),
      ring('metal', 1760, 0.5, 0.085),
      tone(880, 1760, 0.12, 0.061, { wave: 'sawtooth' }),
      tone(145, 42, 0.28, 0.97),
      noise(2800, 380, 0.18, 0.73, { kind: 'lowpass' }),
    ],
  },
  guard: {
    echo: 0.25,
    drift: 0.6,
    layers: [
      ring('metal', 620, 0.45, 0.13),
      tone(150, 88, 0.1, 0.55),
      noise(2300, 1600, 0.05, 0.42),
      ring('bell', 1240, 0.3, 0.055),
    ],
  },
  knockOut: {
    echo: 0.35,
    layers: [
      tone(330, 66, 0.5, 0.13, { wave: 'triangle' }),
      noise(900, 220, 0.4, 0.29, { kind: 'lowpass', at: 0.2 }),
      tone(92, 38, 0.32, 0.35, { at: 0.2 }),
    ],
  },

  // Magic
  charge: {
    echo: 0.3,
    layers: [
      tone(220, 660, 0.1, 0.053, { attack: 0.26, vibrato: [18, 12] }),
      noise(500, 3600, 0.1, 0.094, { attack: 0.26, q: 2 }),
    ],
  },
  spell: {
    echo: 0.45,
    layers: [
      chime('glass', 'D5 Gs5 B5 E6', 0.05, 0.6, 0.045),
      noise(1500, 5200, 0.25, 0.052, { attack: 0.14, q: 1.5 }),
    ],
  },
  bolt: {
    echo: 0.25,
    drift: 0.8,
    layers: [
      tone(1500, 210, 0.18, 0.16, { wave: 'sawtooth' }),
      noise(3800, 650, 0.17, 0.54),
      tone(700, 105, 0.2, 0.45),
    ],
  },
  fire: {
    echo: 0.25,
    drift: 1,
    layers: [
      noise(280, 1900, 0.5, 0.44, { kind: 'lowpass', attack: 0.09 }),
      noise(900, 420, 0.6, 0.23, { attack: 0.05 }),
      tone(92, 52, 0.5, 0.26, { attack: 0.04 }),
      ...crackle([0.13, 0.2, 0.28, 0.37, 0.49], 0.23),
    ],
  },
  redSpiral: {
    echo: 0.35,
    layers: [
      chime('string', 'A3 D4 Fs4 A4 D5 Fs5 A5', 0.038, 0.3, 0.05),
      noise(300, 2600, 0.5, 0.36, { kind: 'lowpass', attack: 0.22 }),
      tone(140, 58, 0.5, 0.26, { at: 0.3 }),
      ...crackle([0.16, 0.24, 0.33, 0.42, 0.52], 0.2),
    ],
  },
  burn: {
    drift: 1,
    layers: [
      noise(2300, 3600, 0.26, 0.19, { attack: 0.03, q: 0.7 }),
      tone(140, 90, 0.12, 0.2),
      ...crackle([0.04, 0.1, 0.19], 0.3),
    ],
  },
  frost: {
    echo: 0.45,
    drift: 0.6,
    layers: [
      chime('glass', 'Fs6 Cs7 A6 E7 B6', 0.045, 0.4, 0.049),
      noise(5200, 7500, 0.35, 0.088, { attack: 0.05 }),
      noise(2400, 5600, 0.12, 0.2, { q: 2 }),
    ],
  },
  holy: {
    echo: 0.5,
    layers: [
      chime('string', 'D5+A5+Fs6', 0, 1, 0.037, { attack: 0.07 }),
      chime('bell', 'A5 D6 Fs6 A6', 0.05, 0.9, 0.037),
      noise(7000, 9000, 0.5, 0.025, { attack: 0.2 }),
    ],
  },
  heal: {
    echo: 0.4,
    layers: [
      chime('bell', 'D5 Fs5 A5 D6', 0.055, 0.5, 0.062),
      tone(293.7, 293.7, 0.6, 0.055, { attack: 0.12 }),
      tone(440, 440, 0.6, 0.039, { attack: 0.16 }),
    ],
  },
  wind: {
    echo: 0.25,
    drift: 1,
    layers: [
      noise(350, 1600, 0.28, 0.59, { attack: 0.12, q: 1.2 }),
      noise(1500, 600, 0.35, 0.36, { at: 0.18, attack: 0.08, q: 2 }),
    ],
  },
  thunder: {
    echo: 0.4,
    drift: 1,
    layers: [
      noise(5000, 1500, 0.05, 0.73),
      noise(4200, 300, 0.35, 0.83, { kind: 'lowpass' }),
      noise(170, 90, 1.4, 1.03, { kind: 'lowpass', attack: 0.05 }),
      tone(76, 32, 0.9, 0.52),
      ...[0.09, 0.18].map((at) => noise(2600, 700, 0.09, 0.36, { at })),
    ],
  },
  tide: {
    echo: 0.3,
    drift: 0.8,
    layers: [
      noise(450, 2500, 0.5, 0.66, { kind: 'lowpass', attack: 0.17 }),
      noise(1300, 420, 0.7, 0.33, { at: 0.2, attack: 0.05 }),
      tone(380, 640, 0.07, 0.13, { at: 0.24 }),
      tone(520, 880, 0.06, 0.11, { at: 0.33 }),
      tone(300, 560, 0.08, 0.11, { at: 0.43 }),
    ],
  },
  chapterCard: {
    echo: 0.4,
    layers: [
      chime('string', 'D4 A4 D5 Fs5 A5', 0.065, 0.9, 0.05),
      tone(146.8, 146.8, 0.9, 0.12, { attack: 0.12 }),
    ],
  },
  // Syllables of someone speaking; SoundFX.speak() picks the voice and its pitch.
  voiceClear: { echo: 0.04, drift: 1.1, layers: [tone(440, 424, 0.05, 0.06)] },
  voiceWarm: { echo: 0.04, drift: 1.1, layers: [tone(440, 424, 0.05, 0.065, { wave: 'triangle' })] },
  voiceRough: { echo: 0.04, drift: 1.1, layers: [tone(440, 424, 0.05, 0.03, { wave: 'sawtooth' })] },
  cutin: {
    echo: 0.3,
    layers: [
      tone(980, 1960, 0.14, 0.05, { wave: 'triangle' }),
      noise(4200, 7600, 0.22, 0.1, { at: 0.02 }),
      chime('string', 'D4+A4+D5+A5', 0, 0.4, 0.035, { at: 0.04 }),
    ],
  },
  bossPhase: {
    echo: 0.5,
    layers: [
      ring('gong', 73.4, 2.8, 0.17),
      ring('gong', 155.6, 1.8, 0.05, { at: 0.05 }),
      noise(180, 1900, 0.5, 0.2, { kind: 'lowpass', attack: 0.7 }),
      tone(55, 110, 0.5, 0.1, { wave: 'triangle', attack: 0.7 }),
      chime('string', 'D4+Eb4+Gs4', 0, 1, 0.02, { attack: 0.5 }),
    ],
  },

  // The end of a battle
  victory: {
    echo: 0.35,
    layers: [
      chime('string', 'D5 Fs5 A5 D6 Cs6 D6', 0.1, 0.45, 0.07),
      chime('string', 'A4 D5 Fs5 A5 A5 Fs5+A5', 0.1, 0.45, 0.043),
      chime('bell', 'D5 . . D6 . D6+A6', 0.1, 1.2, 0.035),
    ],
  },
  defeat: {
    echo: 0.5,
    layers: [
      chime('string', 'A4 F4 D4 A3+D4+F4', 0.2, 0.8, 0.037),
      ring('gong', 73.4, 2.2, 0.084, { at: 0.6 }),
    ],
  },

  // Aerie Triad
  cardPick: {
    drift: 0.4,
    layers: [
      noise(2500, 4300, 0.045, 0.79),
      tone(620, 820, 0.05, 0.15, { wave: 'triangle' }),
    ],
  },
  cardPlace: {
    drift: 0.6,
    layers: [
      noise(2300, 900, 0.04, 0.94, { kind: 'lowpass' }),
      tone(210, 120, 0.06, 0.65),
      ring('wood', 520, 0.06, 0.19),
    ],
  },
  cardFlip: {
    drift: 0.4,
    layers: [
      noise(1800, 5200, 0.05, 0.44, { attack: 0.03 }),
      tone(540, 920, 0.075, 0.12, { wave: 'triangle' }),
      noise(1500, 700, 0.03, 0.44, { kind: 'lowpass', at: 0.08 }),
    ],
  },
  cardCombo: {
    echo: 0.3,
    layers: [
      chime('string', 'D5 G5 B5 D6', 0.05, 0.3, 0.075),
      noise(1800, 5200, 0.06, 0.17, { attack: 0.03 }),
    ],
  },
  cardDraw: {
    echo: 0.3,
    layers: [
      tone(440, 392, 0.16, 0.11),
      tone(392, 349, 0.24, 0.11, { at: 0.14 }),
      ring('wood', 392, 0.07, 0.053),
    ],
  },
  cardWin: {
    echo: 0.3,
    layers: [
      chime('string', 'B4 D5 G5 . D5+G5+B5', 0.09, 0.5, 0.06),
      chime('bell', 'G5 . . . G6', 0.09, 0.9, 0.033),
      ring('wood', 392, 0.08, 0.067, { at: 0.36 }),
    ],
  },
  cardLose: {
    echo: 0.35,
    layers: [
      chime('string', 'E5 D5 B4 G4 E4', 0.12, 0.4, 0.066),
      tone(165, 155, 0.6, 0.1, { at: 0.48 }),
    ],
  },
  packOpen: {
    echo: 0.25,
    layers: [
      ...[0, 0.05, 0.1].map((at) => noise(2800, 6000, 0.05, 0.28, { at, attack: 0.015 })),
      chime('glass', 'A5 D6 Fs6 A6', 0.05, 0.5, 0.041, { at: 0.18 }),
    ],
  },
  revealCommon: {
    echo: 0.2,
    layers: [
      noise(1800, 5200, 0.05, 0.31, { attack: 0.03 }),
      chime('bell', 'A5', 0, 0.4, 0.077, { at: 0.06 }),
    ],
  },
  revealRare: {
    echo: 0.35,
    layers: [
      noise(1800, 5200, 0.05, 0.22, { attack: 0.03 }),
      chime('bell', 'D5 A5 D6', 0.07, 0.7, 0.061, { at: 0.06 }),
    ],
  },
  revealEpic: {
    echo: 0.45,
    layers: [
      noise(1800, 5200, 0.05, 0.22, { attack: 0.03 }),
      chime('bell', 'D5 Fs5 A5 D6 Fs6 A6', 0.065, 1.1, 0.053, { at: 0.06 }),
      chime('string', 'D4+A4 . . D5+Fs5', 0.065, 0.8, 0.039, { at: 0.06 }),
      noise(5500, 9000, 0.7, 0.027, { attack: 0.3, at: 0.1 }),
    ],
  },
};
