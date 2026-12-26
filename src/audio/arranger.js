// Turns a track of src/data/score.js into a sorted list of notes. Pure data in, pure data out; also runs in Node.

import { sampleKey } from './instruments.js';
import { midiOf, readPitch, readSteps } from './notes.js';
import { createRandom } from './synth.js';

export const STEPS = 16; // in a bar

const CHORDS = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11] };
const LONGEST = 8; // steps that a sung or blown note is held at most
const STROKES = { X: 1, x: 0.7, o: 0.4 }; // levels in a drum pattern
const OFFBEAT = 0.86; // level of notes between the beats
const LOOSE = 0.008; // seconds that a note may come late: nobody plays like a machine

function readChord(name) {
  const { pitch, rest } = readPitch(name);
  return CHORDS[rest].map((interval) => (pitch + interval) % 12);
}

/** The chord of every step of a bar: 'D A Bm G' changes on each beat, 'G D' twice. */
function chordsBySteps(bar) {
  const chords = bar.chords.split(' ');
  return Array.from({ length: STEPS }, (_, step) => chords[Math.floor((step * chords.length) / STEPS)]);
}

/** The `index`-th tone of a chord, counted from its lowest root at or above `low`. */
function chordTone(name, index, low) {
  const [root, ...others] = readChord(name);
  const bottom = low + ((root - low) % 12 + 12) % 12;
  const tones = [0, ...others.map((tone) => (tone - root + 12) % 12)];
  return bottom + tones[index % tones.length] + 12 * Math.floor(index / tones.length);
}

/** Three tones of a chord in the octave around `centre`. A chord of four tones leaves its root to the bass. */
function voicing(name, centre) {
  return readChord(name)
    .slice(-3)
    .map((tone) => centre - 6 + ((tone - centre + 6) % 12 + 12) % 12);
}

// ==========================================
// WHAT A PART PLAYS IN A ROW OF BARS
// ==========================================

const eachBar = (bars, read) =>
  bars.flatMap((bar, index) => read(bar).map((entry) => ({ ...entry, step: entry.step + index * STEPS })));

// One reader per way to write a part. Each returns `{ step, notes, level? }`; steps count from the first bar.
const READERS = {
  line(part, bars) {
    return eachBar(bars, (bar) => {
      const written = bar[part.line];
      if (written) return readSteps(written);
      return part.pattern ? READERS.pattern(part, [bar]) : [];
    });
  },
  pattern(part, bars) {
    const tokens = part.pattern.split(' ');
    const low = midiOf(part.low);
    return eachBar(bars, (bar) =>
      chordsBySteps(bar).flatMap((chord, step) => {
        const token = tokens[step % tokens.length];
        if (token === '.') return [];
        return { step, notes: token.split('+').map((index) => chordTone(chord, Number(index), low)) };
      })
    );
  },
  pad(part, bars) {
    const chords = bars.flatMap(chordsBySteps);
    return chords.flatMap((chord, step) =>
      chord === chords[step - 1] ? [] : { step, notes: voicing(chord, midiOf(part.pad)) }
    );
  },
  beat({ beat, fill }, bars) {
    const lastBar = (bars.length - 1) * STEPS;
    return Array.from({ length: bars.length * STEPS }, (_, step) => {
      const stroke = fill && step >= lastBar ? fill[step - lastBar] : beat[step % beat.length];
      return { step, notes: [0], level: STROKES[stroke] };
    }).filter(({ level }) => level);
  },
};

/** For every step of a row the step at which its harmony ends. */
function harmonyEnds(bars) {
  const chords = bars.flatMap(chordsBySteps);
  const ends = [];
  for (let step = chords.length - 1; step >= 0; step--) {
    ends[step] = chords[step] === chords[step + 1] ? ends[step + 1] : step + 1;
  }
  return ends;
}

/** Splits a held note into quick strokes, the first one the strongest. */
const tremolo = (entry) =>
  Array.from({ length: entry.length * 2 }, (_, stroke) => ({
    ...entry,
    step: entry.step + stroke / 2,
    length: 0.5,
    level: stroke === 0 ? 1 : 0.6 + 0.15 * (stroke % 2),
  }));

/** The notes of one part in a row: `{ step, length, notes, level? }`. */
function readPart(part, bars) {
  const reader = Object.keys(READERS).find((kind) => kind in part);
  const ends = harmonyEnds(bars);
  const entries = READERS[reader](part, bars).map((entry, i, all) => {
    const next = all[i + 1]?.step ?? ends.length;
    const length = part.pad || part.ring ? ends[entry.step] - entry.step : Math.min(LONGEST, next - entry.step);
    return { ...entry, length };
  });
  return part.tremolo ? entries.flatMap((entry) => (entry.length < 2 ? entry : tremolo(entry))) : entries;
}

// ==========================================
// THE WHOLE TRACK
// ==========================================

/**
 * Arranges a track. Returns its `parts` (instrument, level, pan, echo), the `notes` sorted by time (`time` and
 * `length` in seconds, `part` as an index), its `length`, `loopStart` (null if it plays only once), the `beat` in
 * seconds, the `ambience`, the parts that take `rests` at an hour (as indexes) and the keys of all `samples` it needs.
 */
export function arrange(track) {
  const { song, form, loopFrom = 0, once = false, stretch = 1, bpm = song.bpm, ambience = {}, rests = {} } = track;
  const { swing = 0 } = song;
  const stepSeconds = (60 / bpm / 4) * stretch;
  const random = createRandom(7);
  const names = Object.keys(track.parts);
  const parts = names.map((name) => ({ instrument: name, ...track.parts[name] }));
  const notes = [];
  const rowStarts = [0];

  for (const row of form) {
    const rowStart = rowStarts.at(-1);
    const bars = row.bars.split(' ').map((name) => song.bars[name]);
    for (const name of row.parts.split(' ')) {
      const index = names.indexOf(name);
      const part = parts[index];
      const lift = 12 * (part.octave ?? 0) + (row.transpose ?? 0);
      for (const entry of readPart(part, bars)) {
        const step = rowStart + entry.step + (part.delay ?? 0);
        const late = Math.floor(step) % 2 ? swing : 0;
        const level = entry.level ?? (entry.step % 4 ? OFFBEAT : 1);
        for (const midi of entry.notes) {
          notes.push({
            time: (step + late) * stepSeconds + random() * LOOSE,
            length: entry.length * stepSeconds,
            part: index,
            midi: midi && midi + lift,
            level: level * (0.94 + 0.12 * random()),
          });
        }
      }
    }
    rowStarts.push(rowStart + bars.length * STEPS);
  }

  const used = notes.map(({ part, midi }) => sampleKey(parts[part].instrument, midi));
  const around = Object.keys(ambience).map((name) => sampleKey(name));
  return {
    parts,
    notes: notes.sort((a, b) => a.time - b.time),
    length: rowStarts.at(-1) * stepSeconds,
    loopStart: once ? null : rowStarts[loopFrom] * stepSeconds,
    beat: 4 * stepSeconds,
    ambience,
    rests: Object.fromEntries(Object.entries(rests).map(([hour, resting]) => [hour, resting.split(' ').map((name) => names.indexOf(name))])),
    samples: [...new Set([...used, ...around])],
  };
}
