// The score of the game: four songs, and one arrangement of them for every place.
//
// The bar called `theme` is the heart of each song; all its other bars grow out of it. A bar has 16 steps. In a
// line every token is one step: a note ('Fs5'), several ('D4+Fs4'), or a dot, which lets the last note go on.
// `chords` names the harmony in equal shares of the bar.
//
// A track plays the rows of its `form` one after the other: which bars, which of its parts take them, and by how
// many semitones they `transpose`. After the last row it goes on with row `loopFrom`, unless it plays only `once`.
// `stretch` makes every step longer. `followedBy` names tracks that may come next, so that their sounds are ready.
// `rests` names the parts that are silent at an hour: in the evening a town plays with fewer voices, at night with few.
// `ambience` are loops behind a track; the towns and the sky map have theirs from src/surroundings.js.
//
// A part is played by the instrument (src/audio/instruments.js) of its own name, unless it names one. It plays
//   line     one of the lines of the bars; bars without that line use `pattern`, if the part has one
//   pattern  tones of the current chord by number, counted from its lowest root above `low`
//   pad      held chords around this note
//   beat     strokes of a drum: X accented, x normal, o soft; in the last bar of a row `fill`, if there is one
// It has a `level`, a place from left to right (`pan`, -1 to 1) and a share of `echo`. It may move by an `octave`,
// follow after a `delay` in steps, let its notes `ring` until the harmony changes, or split them into a `tremolo`.

const TOWN = {
  bpm: 102,
  bars: {
    theme: {
      chords: 'D A Bm Gmaj7',
      bass: 'D3 . . . A2 . . . B2 . . . G2 . A2 .',
      arp: 'D4 Fs4 A4 D5 A3 E4 A4 Cs5 B3 D4 Fs4 B4 G3 B3 D4 A4',
      lead: 'Fs5 . E5 D5 E5 . . A4 D5 . Cs5 B4 A4 . Fs4 .',
      counter: 'Fs4 . . . E4 . . . D4 . . . D4 . B3 .',
    },
    answer: {
      chords: 'D A G A',
      lead: 'Fs5 . E5 D5 E5 . . A4 B4 . Cs5 D5 E5 . . .',
      counter: 'Fs4 . . . E4 . . . D4 . . . Cs4 . E4 .',
    },
    close: {
      chords: 'Bm Em A D',
      lead: 'D5 . E5 Fs5 G5 . Fs5 E5 Fs5 . E5 Cs5 D5 . . .',
      counter: 'Fs4 . . . G4 . . . E4 . . . Fs4 . . .',
    },
    hill1: {
      chords: 'G D',
      lead: 'B4 . . D5 G5 . . Fs5 Fs5 . . E5 D5 . A4 .',
      counter: 'D4 . . . . . B3 . A3 . . . . . D4 .',
    },
    hill2: {
      chords: 'Em A',
      lead: 'B4 . . E5 G5 . . Fs5 E5 . . . Cs5 . E5 .',
      counter: 'G4 . . . . . E4 . E4 . . . . . Cs4 .',
    },
    hill3: {
      chords: 'Bm G',
      lead: 'Fs5 . . B5 A5 . Fs5 . D5 . . E5 D5 . B4 .',
      counter: 'D4 . . . . . Fs4 . G4 . . . . . D4 .',
    },
    hill4: {
      chords: 'Em A',
      lead: 'G5 . . Fs5 E5 . D5 . E5 . . . . . A4 .',
      counter: 'G4 . . . . . E4 . Cs4 . . . E4 . . .',
    },
    dusk1: {
      chords: 'Bm Fsm G D',
      lead: 'D5 . Cs5 B4 Cs5 . . Fs4 B4 . A4 G4 Fs4 . D4 .',
      counter: 'Fs4 . . . A4 . . . D4 . . . A3 . . .',
    },
    dusk2: {
      chords: 'Em Bm G A',
      lead: 'G4 . A4 B4 D5 . . B4 B4 . Cs5 D5 Cs5 . A4 .',
      counter: 'E4 . . . Fs4 . . . G4 . . . E4 . . .',
    },
    dusk3: {
      chords: 'Bm Fsm G D',
      lead: 'D5 . Cs5 B4 Cs5 . Fs5 . B4 . A4 B4 D5 . . .',
      counter: 'Fs4 . . . A4 . . . D4 . . . Fs4 . . .',
    },
    dusk4: {
      chords: 'Em A',
      lead: 'E5 . D5 B4 G4 . B4 . A4 . B4 Cs5 E5 . . .',
      counter: 'E4 . . . . . . . Cs4 . . . . . A3 .',
    },
    fanfare1: {
      chords: 'D D G A',
      lead: 'A4 . A4 A4 D5 . . . B4 . D5 G5 E5 . . .',
      counter: 'Fs4 . Fs4 Fs4 A4 . . . G4 . B4 D5 Cs5 . . .',
    },
    fanfare2: {
      chords: 'G A D D',
      lead: 'G5 . Fs5 G5 A5 . Cs5 E5 D5 . . . . . . .',
      counter: 'B4 . D5 D5 E5 . A4 Cs5 A4 . . . Fs4 . . .',
    },
  },
};

const MYSTIC = {
  bpm: 82,
  bars: {
    theme: {
      chords: 'Fs E B Csm',
      bass: 'Fs3 . . . Cs3 . . . B2 . . . Gs3 . . .',
      arp: 'Fs4 Cs5 As4 Fs5 E4 B4 Gs4 E5 B3 Fs4 Ds4 B4 Cs4 Gs4 E4 Cs5',
      lead: 'Cs5 . . B4 Gs4 . Fs4 . B4 . Cs5 . Gs4 . . .',
    },
    answer: { chords: 'Fs E B E', lead: 'Cs5 . . B4 Gs4 . B4 . Ds5 . Cs5 . B4 . . .' },
    rise: { chords: 'Fs E B Csm', lead: 'Cs5 . . Ds5 E5 . . B4 Ds5 . Cs5 . Gs4 . . .' },
    close: { chords: 'E B Csm Fs', lead: 'Gs4 . B4 . Ds5 . . Cs5 E5 . . Ds5 Cs5 . . .' },
    star1: { chords: 'Dsm E', lead: 'Fs5 . . . Ds5 . . Cs5 B4 . . . Gs4 . B4 .' },
    star2: { chords: 'B Fs', lead: 'Ds5 . . . Fs5 . . Ds5 Cs5 . . . As4 . Cs5 .' },
    star3: { chords: 'Gsm E', lead: 'B4 . . Cs5 Ds5 . . . E5 . . Ds5 B4 . Gs4 .' },
    star4: { chords: 'Csm Fs', lead: 'Cs5 . . . E5 . Cs5 . Cs5 . . . . . . .' },
  },
};

const TRIAD = {
  bpm: 124,
  swing: 0.14,
  bars: {
    theme: {
      chords: 'Em Em Em Em7',
      bass: 'E2 . G2 A2 B2 . A2 G2 E2 . D2 E2 G2 . A2 B2',
      arp: 'E4 . B4 . G4 E4 . D4 E4 . B4 D5 B4 . A4 G4',
      lead: 'E5 . D5 B4 . A4 G4 A4 B4 . E5 . D5 B4 A4 .',
    },
    answer: {
      chords: 'Em Em Am B',
      bass: 'E2 . G2 A2 B2 . A2 G2 A2 . C3 A2 B2 . A2 Fs2',
      lead: 'E5 . D5 B4 . A4 G4 E4 A4 . C5 . B4 . . .',
    },
    close: {
      chords: 'C D Em Em',
      bass: 'C3 . C3 G2 D3 . D3 A2 E2 . G2 A2 B2 . E2 .',
      lead: 'G4 . C5 . D5 . Fs5 . E5 . . B4 E5 . . .',
    },
    deal1: {
      chords: 'Am D',
      bass: 'A2 . E2 G2 A2 . C3 . D3 . A2 C3 D3 . Fs2 .',
      lead: 'C5 . A4 C5 E5 . C5 . D5 . A4 D5 Fs5 . D5 .',
    },
    deal2: {
      chords: 'G C',
      bass: 'G2 . D2 Fs2 G2 . B2 . C3 . G2 B2 C3 . E2 .',
      lead: 'B4 . G4 B4 D5 . B4 . C5 . G4 C5 E5 . . .',
    },
    deal3: {
      chords: 'Am B7',
      bass: 'A2 . E2 G2 A2 . A2 . B2 . Fs2 A2 B2 . Ds3 .',
      lead: 'C5 . B4 A4 E5 . D5 C5 B4 . Ds5 . Fs5 . A5 .',
    },
    deal4: {
      chords: 'Em',
      bass: 'E2 . G2 A2 B2 . A2 G2 E2 . D2 E2 G2 . A2 B2',
      lead: 'G5 . E5 . D5 B4 . A4 G4 . A4 B4 . . . .',
    },
    bluff1: {
      chords: 'Em A',
      bass: 'E2 . . E2 . . G2 . A2 . . A2 . . B2 .',
      lead: 'B4 . . . D5 B4 . . Cs5 . . . E5 Cs5 . .',
    },
    bluff2: {
      chords: 'Em A',
      bass: 'E2 . . E2 . . G2 . A2 . . A2 . . B2 .',
      lead: 'G5 . . . E5 D5 . . E5 . Cs5 . A4 . . .',
    },
    bluff3: {
      chords: 'C D',
      bass: 'C3 . . C3 . . G2 . D3 . . D3 . . A2 .',
      lead: 'E5 . . . G5 E5 . . Fs5 . . . A5 Fs5 . .',
    },
    bluff4: {
      chords: 'B7',
      bass: 'B2 . . B2 . . A2 . Fs2 . . Fs2 . . Ds2 .',
      lead: 'A5 . Fs5 . Ds5 . Fs5 . B4 . . . . . . .',
    },
  },
};

const BATTLE = {
  bpm: 118,
  bars: {
    theme: {
      chords: 'Dm Dm7 Bb A',
      bass: 'D2 . D2 A2 D2 . F2 G2 Bb2 . Bb2 F2 A2 . G2 A2',
      arp: 'D4 F4 A4 D4 D4 F4 A4 C5 Bb3 D4 F4 Bb4 A3 Cs4 E4 A4',
      lead: 'A4 . D5 . F5 E5 D5 C5 D5 . Bb4 A4 A4 . E4 .',
    },
    answer: {
      chords: 'Dm C Bb A',
      bass: 'D2 . D2 A2 C2 . C2 G2 Bb2 . Bb2 F2 A2 . A2 E2',
      lead: 'A4 . D5 . E5 . G5 . F5 . E5 D5 E5 . . .',
    },
    close: {
      chords: 'Gm A Dm Dm',
      bass: 'G2 . G2 D2 A2 . A2 E2 D2 . D2 A2 D2 . A2 .',
      lead: 'Bb4 . D5 . Cs5 . E5 . D5 . . A4 D5 . . .',
    },
    charge1: {
      chords: 'F C',
      bass: 'F2 . F2 C2 F2 . A2 F2 C2 . C2 G2 C2 . E2 G2',
      lead: 'A4 . . C5 F5 . . A5 G5 . . F5 E5 . C5 .',
    },
    charge2: {
      chords: 'Dm Bb',
      bass: 'D2 . D2 A2 D2 . F2 A2 Bb2 . Bb2 F2 Bb2 . A2 F2',
      lead: 'D5 . . F5 A5 . . G5 F5 . . D5 Bb4 . D5 .',
    },
    charge3: {
      chords: 'Gm C',
      bass: 'G2 . G2 D2 G2 . Bb2 G2 C2 . C2 G2 C2 . E2 G2',
      lead: 'G4 . Bb4 D5 G5 . . F5 E5 . . F5 G5 . E5 .',
    },
    charge4: {
      chords: 'A',
      bass: 'A2 . A2 E2 A2 . Cs3 A2 E2 . E2 A2 Cs3 . A2 E2',
      lead: 'A5 . . G5 F5 . E5 . Cs5 . E5 . A4 . . .',
    },
    siege1: {
      chords: 'Dm C',
      bass: 'D2 . D2 D2 . D2 . A2 C2 . C2 C2 . C2 . G2',
      lead: 'D5 . D5 D5 . D5 . F5 E5 . E5 E5 . E5 . G5',
    },
    siege2: {
      chords: 'Bb A',
      bass: 'Bb2 . Bb2 Bb2 . Bb2 . F2 A2 . A2 A2 . A2 . E2',
      lead: 'F5 . F5 F5 . F5 . A5 E5 . . . Cs5 . A4 .',
    },
    siege3: {
      chords: 'Dm C',
      bass: 'D2 . D2 D2 . D2 . A2 C2 . C2 C2 . C2 . G2',
      lead: 'A5 . A5 A5 . F5 . D5 G5 . G5 G5 . E5 . C5',
    },
    siege4: {
      chords: 'Bb A',
      bass: 'Bb2 . Bb2 Bb2 . Bb2 . F2 A2 . A2 A2 . A2 . E2',
      lead: 'F5 . D5 . Bb4 . D5 . Cs5 . . . E5 . . .',
    },
    doom1: {
      chords: 'Dm Eb',
      bass: 'D2 . D2 . A2 . D2 . Eb2 . Eb2 . Bb2 . Eb2 .',
      lead: 'D5 . . A4 F5 . . D5 Eb5 . . Bb4 G5 . . Eb5',
    },
    doom2: {
      chords: 'Dm A',
      bass: 'D2 . D2 . A2 . D2 . A2 . A2 . E2 . Cs2 .',
      lead: 'D5 . . A4 F5 . . D5 Cs5 . . A4 E5 . . Cs5',
    },
    doom3: {
      chords: 'Gm Eb',
      bass: 'G2 . G2 . D2 . G2 . Eb2 . Eb2 . Bb2 . G2 .',
      lead: 'Bb4 . . G4 D5 . . Bb4 Bb4 . . G4 Eb5 . . Bb4',
    },
    doom4: {
      chords: 'A7',
      bass: 'A2 . A2 . E2 . A2 . Cs2 . E2 . G2 . A2 .',
      lead: 'A4 . . Cs5 E5 . . Cs5 G5 . . E5 A5 . . .',
    },
    fall: { chords: 'Gm A', lead: 'Bb4 . A4 . G4 . . . E4 . . . Cs4 . . .' },
    rest: { chords: 'Dm', lead: 'D4 . . . . . . . . . . . . . . .' },
  },
};

const HOME = 'theme answer theme close';
const HILLS = 'hill1 hill2 hill3 hill4';
const DUSK = 'dusk1 dusk2 dusk3 dusk4';
const DREAM = 'theme answer rise close';
const STARS = 'star1 star2 star3 star4';
const DEAL = 'deal1 deal2 deal3 deal4';
const BLUFF = 'bluff1 bluff2 bluff3 bluff4';
const CHARGE = 'charge1 charge2 charge3 charge4';
const SIEGE = 'siege1 siege2 siege3 siege4';
const DOOM = 'doom1 doom2 doom3 doom4';

const CRASH = 'x'.padEnd(64, '.'); // once at the start of a row

export const TRACKS = {
  // The town theme, told slowly by harp and flute until the whole company joins in.
  title: {
    song: TOWN,
    parts: {
      harp: {
        line: 'arp',
        pattern: '0 1 2 3 2 3 1 2',
        low: 'G3',
        ring: true,
        level: 0.082,
        pan: -0.35,
        echo: 0.35,
      },
      flute: { line: 'lead', level: 0.31, pan: 0.1, echo: 0.35 },
      violins: { instrument: 'strings', line: 'lead', level: 0.27, pan: -0.15, echo: 0.35 },
      horn: { line: 'counter', level: 0.19, pan: 0.3, echo: 0.35 },
      strings: { pad: 'Cs4', level: 0.069, pan: 0.2, echo: 0.4 },
      bass: { line: 'bass', pattern: '0 . . . . . 2 .', low: 'E2', level: 0.17, echo: 0.1 },
      gong: {
        instrument: 'agung',
        pattern: '0 . . . . . . . . . . . . . . .',
        low: 'D2',
        level: 0.16,
        pan: -0.1,
        echo: 0.5,
      },
      drum: {
        instrument: 'dum',
        beat: 'X.....o.x..o..o.',
        fill: 'X.....o.x.o.x.xx',
        level: 0.31,
        pan: 0.1,
        echo: 0.25,
      },
      shaker: { beat: 'o.x.o.x.o.x.o.xx', level: 0.11, pan: 0.4, echo: 0.1 },
    },
    form: [
      { bars: 'theme answer', parts: 'harp strings gong' },
      { bars: HOME, parts: 'harp strings bass flute' },
      { bars: HILLS, parts: 'harp strings bass violins horn gong' },
      { bars: HOME, parts: 'harp strings bass flute horn drum shaker' },
      { bars: DUSK, parts: 'harp strings flute' },
      { bars: HILLS, parts: 'harp strings bass violins horn drum shaker gong' },
      { bars: HOME, parts: 'harp strings bass flute violins horn drum shaker gong' },
    ],
    loopFrom: 1,
    ambience: { wind: 0.066, birds: 0.092 },
  },

  // On the road between the islands.
  map: {
    song: TOWN,
    parts: {
      plucks: { instrument: 'pizzicato', pattern: '0 . 2 . 1 . 2 3', low: 'D4', level: 0.2, pan: -0.3, echo: 0.2 },
      harp: { line: 'arp', pattern: '0 1 2 3 4 3 2 1', low: 'G3', ring: true, level: 0.057, pan: 0.35, echo: 0.3 },
      horn: { line: 'lead', octave: -1, level: 0.27, pan: 0.15, echo: 0.35 },
      ocarina: { line: 'lead', level: 0.28, pan: -0.1, echo: 0.35 },
      strings: { pad: 'Cs4', level: 0.066, pan: 0.2, echo: 0.35 },
      bass: { pattern: '0 . . . 2 . . .', low: 'E2', level: 0.17, echo: 0.1 },
      drum: { instrument: 'dum', beat: 'X...o.x.x...o.x.', fill: 'X...o.x.x.x.oxxx', level: 0.3, echo: 0.2 },
      shaker: { beat: 'x.oxx.ox', level: 0.084, pan: 0.45, echo: 0.1 },
    },
    form: [
      { bars: 'theme answer', parts: 'plucks bass shaker' },
      { bars: HOME, parts: 'plucks bass shaker drum horn' },
      { bars: HILLS, parts: 'plucks harp bass strings ocarina' },
      { bars: HOME, parts: 'plucks harp bass shaker drum strings horn ocarina' },
      { bars: DUSK, parts: 'plucks bass shaker strings ocarina' },
      { bars: HILLS, parts: 'plucks harp bass shaker drum strings horn' },
      { bars: DUSK, parts: 'harp bass strings drum ocarina' },
    ],
    loopFrom: 1,
    rests: { evening: 'shaker', night: 'drum shaker bass strings' },
  },

  // Gongs of the terraces under a bamboo flute.
  'city:banaue_aerie': {
    song: TOWN,
    parts: {
      gongs: {
        instrument: 'kulintang',
        line: 'arp',
        pattern: '0 2 1 3 2 1 3 2',
        low: 'G3',
        ring: true,
        level: 0.15,
        pan: -0.25,
        echo: 0.3,
      },
      bells: { instrument: 'kulintang', pattern: '. . 4 . . 5 . 3', low: 'G3', level: 0.14, pan: 0.4, echo: 0.4 },
      agung: { pattern: '0 . . . . . 0 .', low: 'E2', level: 0.15, pan: 0.1, echo: 0.35 },
      flute: { line: 'lead', level: 0.29, pan: 0.1, echo: 0.4 },
      strings: { pad: 'Cs4', level: 0.065, pan: 0.2, echo: 0.4 },
      drum: { instrument: 'dum', beat: 'X..o..x.X.o..ox.', fill: 'X..o..x.X.oxX.xx', level: 0.27, echo: 0.2 },
      sticks: { instrument: 'wood', beat: 'o.o.o.oo', level: 0.19, pan: 0.5, echo: 0.2 },
    },
    form: [
      { bars: 'theme answer', parts: 'gongs agung' },
      { bars: HOME, parts: 'gongs agung drum sticks flute' },
      { bars: HILLS, parts: 'gongs bells agung strings flute' },
      { bars: HOME, parts: 'gongs bells agung drum sticks strings flute' },
      { bars: DUSK, parts: 'gongs agung strings flute' },
      { bars: 'theme answer', parts: 'gongs bells agung drum sticks' },
      { bars: HILLS, parts: 'gongs bells agung drum sticks strings flute' },
    ],
    loopFrom: 1,
    rests: { evening: 'sticks', night: 'drum sticks bells strings' },
  },

  // A string band on the quay: the melody trembles on the bandurria.
  'city:port_solis': {
    song: TOWN,
    parts: {
      bandurria: { line: 'lead', tremolo: true, level: 0.34, pan: 0.15, echo: 0.25 },
      second: { instrument: 'bandurria', line: 'counter', tremolo: true, level: 0.15, pan: -0.35, echo: 0.25 },
      guitar: { pattern: '0 . 1+2+3 1+2+3 . 2 1+2+3 .', low: 'A3', level: 0.11, pan: -0.3, echo: 0.15 },
      picks: {
        instrument: 'guitar',
        line: 'arp',
        pattern: '0 1 2 3 4 3 2 1',
        low: 'G3',
        ring: true,
        level: 0.11,
        pan: 0.35,
        echo: 0.2,
      },
      bass: { pattern: '0 . . 0 . . 2 .', low: 'E2', level: 0.17, echo: 0.08 },
      low: { instrument: 'dum', beat: 'X..x..x.', fill: 'X..x..x.X.x.x.xx', level: 0.31, pan: -0.05, echo: 0.12 },
      high: {
        instrument: 'tek',
        beat: '..o.xo.x..o.xoxo',
        fill: '..o.xo.xxoxoxxxx',
        level: 0.23,
        pan: 0.2,
        echo: 0.15,
      },
      shaker: { beat: 'xoxo', level: 0.081, pan: 0.5, echo: 0.08 },
      clap: { beat: '....x.......x..o', level: 0.2, pan: -0.2, echo: 0.2 },
    },
    form: [
      { bars: 'theme answer', parts: 'guitar bass low shaker' },
      { bars: HOME, parts: 'guitar bass low high shaker bandurria' },
      { bars: HILLS, parts: 'guitar picks bass low high shaker clap bandurria second' },
      { bars: HOME, parts: 'picks bass shaker bandurria second' },
      { bars: DUSK, parts: 'guitar picks bass low high shaker bandurria' },
      { bars: 'theme answer', parts: 'picks low high shaker clap' },
      { bars: HILLS, parts: 'guitar picks bass low high shaker clap bandurria second' },
    ],
    loopFrom: 1,
    rests: { evening: 'clap high', night: 'low high shaker clap guitar second' },
  },

  // The same melody half as fast, alone above the canyon.
  'city:watchtower_outpost': {
    song: TOWN,
    stretch: 2,
    parts: {
      ocarina: { line: 'lead', level: 0.33, pan: -0.1, echo: 0.6 },
      horn: { line: 'lead', octave: -1, level: 0.29, pan: 0.35, echo: 0.7 },
      far: { instrument: 'horn', line: 'counter', level: 0.12, pan: 0.5, echo: 0.8 },
      drone: { instrument: 'mist', pad: 'D3', level: 0.082, pan: -0.2, echo: 0.5 },
      harp: { pattern: '0 . . 2 . . 3 .', low: 'G3', ring: true, level: 0.091, pan: 0.25, echo: 0.5 },
      drum: { instrument: 'taiko', beat: 'x.........o.....', level: 0.32, echo: 0.6 },
    },
    form: [
      { bars: 'theme answer', parts: 'drone ocarina' },
      { bars: 'dusk1 dusk2', parts: 'drone harp horn drum' },
      { bars: 'theme close', parts: 'drone harp ocarina far' },
      { bars: 'hill1 hill2', parts: 'drone ocarina drum' },
      { bars: 'hill3 hill4', parts: 'drone harp horn drum' },
      { bars: 'dusk3 dusk4', parts: 'drone harp ocarina far' },
    ],
    rests: { night: 'drum far' },
  },

  // Glass bells over the clockwork of the great orrery.
  'city:observatory_quarter': {
    song: MYSTIC,
    parts: {
      glass: { line: 'arp', pattern: '0 2 1 3', low: 'B3', ring: true, level: 0.14, pan: -0.3, echo: 0.5 },
      celesta: { line: 'lead', octave: 1, level: 0.3, pan: 0.15, echo: 0.45 },
      canon: { instrument: 'glass', line: 'lead', delay: 4, level: 0.11, pan: 0.5, echo: 0.6 },
      strings: { line: 'lead', level: 0.17, pan: -0.1, echo: 0.5 },
      air: { instrument: 'mist', pad: 'Fs3', level: 0.094, pan: 0.1, echo: 0.5 },
      bass: { instrument: 'harp', line: 'bass', pattern: '0 . . . . . . .', low: 'Gs2', level: 0.14, echo: 0.3 },
      tick: { beat: 'x...o...', level: 0.21, pan: 0.6, echo: 0.3 },
      tock: { instrument: 'wood', beat: '..o...o.', level: 0.19, pan: -0.6, echo: 0.3 },
    },
    form: [
      { bars: 'theme answer', parts: 'glass air tick tock' },
      { bars: DREAM, parts: 'glass air bass tick tock celesta' },
      { bars: STARS, parts: 'glass air bass celesta strings' },
      { bars: DREAM, parts: 'glass air bass tick tock celesta canon' },
      { bars: STARS, parts: 'glass bass tick tock strings' },
    ],
    rests: { evening: 'tock', night: 'tick tock canon' },
  },

  // The same song asleep: voices and breath, and every step twice as long.
  'city:mist_hollow': {
    song: MYSTIC,
    stretch: 2,
    parts: {
      air: { instrument: 'mist', pad: 'Cs4', level: 0.11, pan: -0.2, echo: 0.5 },
      voices: { line: 'lead', octave: -1, level: 0.29, pan: 0.1, echo: 0.6 },
      flute: { line: 'lead', level: 0.25, pan: 0.25, echo: 0.65 },
      harp: { pattern: '0 . . 2 . . 3 .', low: 'B3', ring: true, level: 0.1, pan: -0.4, echo: 0.6 },
      deep: { instrument: 'agung', line: 'bass', pattern: '0 . . . . . . .', low: 'Gs1', level: 0.16, echo: 0.6 },
    },
    form: [
      { bars: 'theme answer', parts: 'air harp deep' },
      { bars: 'theme answer', parts: 'air harp deep voices' },
      { bars: 'rise close', parts: 'air harp deep flute' },
      { bars: STARS, parts: 'air harp voices flute' },
    ],
    loopFrom: 1,
    rests: { night: 'deep' },
  },

  // Forge-brass and marching drums high on the gale wall.
  'city:stormwall_bastion': {
    song: TOWN,
    parts: {
      brass: { line: 'lead', level: 0.32, pan: 0.1, echo: 0.35 },
      horn: { line: 'counter', level: 0.24, pan: -0.25, echo: 0.35 },
      strings: { pad: 'Cs4', level: 0.078, pan: 0.2, echo: 0.35 },
      bass: { line: 'bass', pattern: '0 . . . 2 . . .', low: 'E2', level: 0.19, echo: 0.12 },
      anvil: { instrument: 'agung', pattern: '0 . . . . . 0 .', low: 'D2', level: 0.16, pan: -0.2, echo: 0.45 },
      drum: { instrument: 'taiko', beat: 'X..o..x.X..o..xx', fill: 'X..o..x.X.x.xxxx', level: 0.3, echo: 0.25 },
    },
    form: [
      { bars: 'theme answer', parts: 'strings bass anvil drum' },
      { bars: HOME, parts: 'brass horn strings bass anvil drum' },
      { bars: HILLS, parts: 'brass strings bass anvil drum' },
      { bars: DUSK, parts: 'horn strings bass anvil' },
      { bars: HOME, parts: 'brass horn strings bass anvil drum' },
    ],
    loopFrom: 1,
    rests: { evening: 'anvil', night: 'drum anvil strings' },
  },

  // Quiet hearthside strings and guitar for hero camp conversations.
  bond_camp: {
    song: TOWN,
    parts: {
      guitar: { line: 'arp', pattern: '0 1 2 3 2 3 1 2', low: 'G3', ring: true, level: 0.1, pan: -0.25, echo: 0.35 },
      flute: { line: 'lead', level: 0.26, pan: 0.12, echo: 0.4 },
      strings: { pad: 'Cs4', level: 0.064, pan: 0.2, echo: 0.45 },
      bass: { line: 'bass', pattern: '0 . . . . . 2 .', low: 'E2', level: 0.15, echo: 0.15 },
    },
    form: [
      { bars: 'theme answer', parts: 'guitar strings bass' },
      { bars: HOME, parts: 'guitar strings bass flute' },
      { bars: DUSK, parts: 'guitar strings bass flute' },
      { bars: HILLS, parts: 'guitar strings bass flute' },
    ],
    loopFrom: 1,
    ambience: { crickets: 0.08 },
  },

  // Dark imperial intrigue: tolling bell, low brass and pizzicato strings under the Sun Crown.
  omen_crown: {
    song: BATTLE,
    stretch: 2,
    parts: {
      plucks: { instrument: 'pizzicato', line: 'arp', pattern: '0 0 1 0 0 2 0 1', low: 'A3', level: 0.18, pan: -0.25, echo: 0.35 },
      basses: { instrument: 'spiccato', line: 'bass', level: 0.26, pan: 0.18, echo: 0.2 },
      brass: { line: 'lead', octave: -1, level: 0.32, pan: 0.12, echo: 0.4 },
      voices: { pad: 'A3', level: 0.13, echo: 0.5 },
      bell: { instrument: 'toll', pattern: '0 . . . . . . . . . . . . . . .', low: 'C3', level: 0.2, pan: 0.3, echo: 0.6 },
    },
    form: [
      { bars: 'doom1 doom2', parts: 'voices bell basses plucks' },
      { bars: HOME, parts: 'plucks basses voices bell brass' },
      { bars: DOOM, parts: 'plucks basses voices bell brass' },
    ],
    loopFrom: 1,
  },

  // Tender remembrance: celesta, harp and strings for twilight lanterns and quiet grief.
  lanterns_remember: {
    song: MYSTIC,
    parts: {
      harp: { line: 'arp', pattern: '0 2 1 3', low: 'B3', ring: true, level: 0.13, pan: -0.3, echo: 0.5 },
      celesta: { line: 'lead', level: 0.26, pan: 0.15, echo: 0.5 },
      strings: { line: 'lead', octave: -1, level: 0.22, pan: -0.1, echo: 0.55 },
      air: { instrument: 'mist', pad: 'Fs3', level: 0.09, pan: 0.1, echo: 0.5 },
      bass: { instrument: 'harp', line: 'bass', pattern: '0 . . . . . . .', low: 'Gs2', level: 0.14, echo: 0.35 },
    },
    form: [
      { bars: 'theme answer', parts: 'harp air bass celesta' },
      { bars: DREAM, parts: 'harp air bass celesta strings' },
      { bars: STARS, parts: 'harp air bass strings' },
    ],
    loopFrom: 1,
  },

  // Grand Finale & Credits symphony: soaring dawn harp, flute, violins and celebratory horns.
  wings_free_sky: {
    song: TOWN,
    parts: {
      harp: { line: 'arp', pattern: '0 1 2 3 4 3 2 1', low: 'G3', ring: true, level: 0.1, pan: -0.35, echo: 0.4 },
      flute: { line: 'lead', level: 0.32, pan: 0.12, echo: 0.4 },
      violins: { instrument: 'strings', line: 'lead', level: 0.3, pan: -0.18, echo: 0.4 },
      horn: { line: 'counter', level: 0.24, pan: 0.28, echo: 0.38 },
      strings: { pad: 'Cs4', level: 0.085, pan: 0.15, echo: 0.4 },
      bass: { line: 'bass', pattern: '0 . . . 2 . . .', low: 'E2', level: 0.19, echo: 0.12 },
      drum: { instrument: 'dum', beat: 'X...o.x.x...o.x.', fill: 'X...o.x.x.x.oxxx', level: 0.28, echo: 0.22 },
    },
    form: [
      { bars: 'fanfare1', parts: 'harp strings horn violins drum' },
      { bars: HOME, parts: 'harp strings bass flute violins horn drum' },
      { bars: HILLS, parts: 'harp strings bass violins horn drum' },
      { bars: DUSK, parts: 'harp strings bass flute' },
      { bars: 'fanfare2', parts: 'harp strings bass flute violins horn drum' },
    ],
    loopFrom: 1,
    ambience: { wind: 0.055, birds: 0.085 },
  },

  // The card table.
  triad: {
    song: TRIAD,
    parts: {
      bass: { line: 'bass', level: 0.17, echo: 0.06 },
      riff: {
        instrument: 'pizzicato',
        line: 'arp',
        pattern: '0 . 2 . 1 0 . 2',
        low: 'E4',
        level: 0.22,
        pan: -0.35,
        echo: 0.15,
      },
      marimba: { line: 'lead', level: 0.36, pan: 0.15, echo: 0.2 },
      plucks: { instrument: 'guitar', line: 'lead', level: 0.28, pan: 0.2, echo: 0.2 },
      celesta: { line: 'lead', octave: 1, level: 0.093, pan: 0.4, echo: 0.3 },
      chops: {
        instrument: 'guitar',
        pattern: '. . 1+2+3 . . . 1+2+3 .',
        low: 'E3',
        level: 0.12,
        pan: -0.2,
        echo: 0.12,
      },
      kick: { beat: 'X...x...', level: 0.4, echo: 0.04 },
      shaker: { beat: 'xoxxxoxo', level: 0.081, pan: 0.45, echo: 0.06 },
      rim: { beat: '....x..o....x.o.', fill: '....x..o..x.xxox', level: 0.39, pan: -0.15, echo: 0.12 },
      clap: { beat: '....x.......x...', level: 0.25, pan: 0.1, echo: 0.15 },
    },
    form: [
      { bars: 'theme theme', parts: 'bass kick shaker riff' },
      { bars: HOME, parts: 'bass kick shaker rim riff marimba' },
      { bars: DEAL, parts: 'bass kick shaker rim chops marimba celesta' },
      { bars: HOME, parts: 'bass kick shaker clap riff chops plucks celesta' },
      { bars: BLUFF, parts: 'bass kick rim chops marimba' },
      { bars: DEAL, parts: 'bass kick shaker clap riff chops plucks marimba' },
      { bars: 'theme theme', parts: 'bass shaker rim riff' },
      { bars: BLUFF, parts: 'bass kick shaker clap chops plucks celesta' },
    ],
    loopFrom: 1,
  },

  // The last round of a cup: the same tune with the whole tavern standing around the table.
  triad_final: {
    song: TRIAD,
    parts: {
      bass: { line: 'bass', level: 0.17, echo: 0.06 },
      timpani: { pattern: '0 . . . 0 . . .', low: 'B1', level: 0.21, echo: 0.2 },
      riff: {
        instrument: 'spiccato',
        line: 'arp',
        pattern: '0 0 2 0 1 0 2 1',
        low: 'E4',
        level: 0.19,
        pan: -0.35,
        echo: 0.2,
      },
      plucks: { instrument: 'guitar', line: 'lead', level: 0.28, pan: 0.15, echo: 0.2 },
      horn: { line: 'lead', octave: -1, level: 0.28, pan: 0.25, echo: 0.3 },
      celesta: { line: 'lead', octave: 1, level: 0.09, pan: 0.4, echo: 0.3 },
      chops: { instrument: 'guitar', pattern: '. . 1+2+3 . . 1+2+3 1+2+3 .', low: 'E3', level: 0.089, pan: -0.2 },
      kick: { beat: 'X...x...', level: 0.41, echo: 0.04 },
      snare: { beat: '....x..o....x.oo', fill: '....x..ox.oxxxxX', level: 0.28, pan: 0.1, echo: 0.2 },
      shaker: { beat: 'xoxxxoxo', level: 0.082, pan: 0.45, echo: 0.06 },
      clap: { beat: '....x.......x..x', level: 0.25, pan: -0.1, echo: 0.2 },
    },
    form: [
      { bars: 'theme theme', parts: 'bass timpani kick shaker riff' },
      { bars: HOME, parts: 'bass timpani kick snare shaker riff plucks' },
      { bars: DEAL, parts: 'bass timpani kick snare shaker chops horn celesta' },
      { bars: BLUFF, parts: 'bass timpani kick clap riff plucks' },
      { bars: DEAL, parts: 'bass timpani kick snare shaker riff horn plucks' },
      { bars: HOME, parts: 'bass timpani kick snare clap shaker riff chops plucks celesta', transpose: 2 },
      { bars: DEAL, parts: 'bass timpani kick snare clap shaker riff chops horn plucks celesta', transpose: 2 },
    ],
    loopFrom: 1,
  },

  // Strings and drums on the march.
  battle: {
    song: BATTLE,
    parts: {
      ostinato: {
        instrument: 'spiccato',
        line: 'arp',
        pattern: '0 1 2 0 0 1 2 3',
        low: 'A3',
        level: 0.21,
        pan: -0.3,
        echo: 0.2,
      },
      basses: { instrument: 'spiccato', line: 'bass', level: 0.29, pan: 0.2, echo: 0.12 },
      timpani: { pattern: '0 . . . . . 0 . 0 . . . 0 . 0 0', low: 'C2', level: 0.2, echo: 0.25 },
      horn: { line: 'lead', level: 0.36, pan: 0.1, echo: 0.3 },
      brass: { line: 'lead', level: 0.35, pan: 0.2, echo: 0.3 },
      violins: { instrument: 'strings', line: 'lead', level: 0.27, pan: -0.25, echo: 0.3 },
      strings: { pad: 'F4', level: 0.084, pan: -0.1, echo: 0.3 },
      taiko: { beat: 'X..x..x.', fill: 'X..x..x.X.x.xxxx', level: 0.38, echo: 0.2 },
      snare: { beat: '....x..o....x.oo', fill: '....x..ox.oxxxxX', level: 0.3, pan: 0.15, echo: 0.2 },
      cymbal: { beat: CRASH, level: 0.12, pan: 0.35, echo: 0.3 },
    },
    form: [
      { bars: 'theme theme', parts: 'ostinato basses taiko' },
      { bars: HOME, parts: 'ostinato basses taiko timpani snare cymbal horn' },
      { bars: CHARGE, parts: 'ostinato basses taiko timpani snare cymbal brass strings violins' },
      { bars: HOME, parts: 'ostinato basses taiko violins' },
      { bars: SIEGE, parts: 'ostinato basses taiko timpani snare cymbal horn strings' },
      { bars: HOME, parts: 'ostinato basses taiko timpani snare cymbal brass horn violins' },
      { bars: SIEGE, parts: 'basses taiko strings violins' },
      { bars: CHARGE, parts: 'ostinato basses taiko timpani snare cymbal brass horn strings violins' },
    ],
    loopFrom: 1,
    followedBy: ['victory', 'defeat'],
  },

  // The march turned dark: voices, a tolling bell, and the melody deep in the brass.
  boss: {
    song: BATTLE,
    parts: {
      ostinato: {
        instrument: 'spiccato',
        pattern: '0 0 1 0 0 2 0 1',
        low: 'A3',
        level: 0.2,
        pan: -0.3,
        echo: 0.2,
      },
      basses: { instrument: 'spiccato', line: 'bass', level: 0.3, pan: 0.2, echo: 0.12 },
      timpani: { pattern: '0 . . . 0 . 0 .', low: 'C2', level: 0.2, echo: 0.25 },
      brass: { line: 'lead', octave: -1, level: 0.38, pan: 0.15, echo: 0.3 },
      violins: { instrument: 'strings', line: 'lead', level: 0.29, pan: -0.25, echo: 0.35 },
      voices: { pad: 'A3', level: 0.15, echo: 0.45 },
      bell: {
        instrument: 'toll',
        pattern: '0 . . . . . . . . . . . . . . .',
        low: 'C3',
        level: 0.22,
        pan: 0.3,
        echo: 0.6,
      },
      taiko: { beat: 'X.xX.xX.X.xX.xXx', level: 0.29, echo: 0.2 },
      tom: { beat: '..o..o....o..oxx', fill: '..o..o..xxoxxoXX', level: 0.35, pan: -0.2, echo: 0.2 },
      snare: { beat: '....x.......x.xo', fill: '....x...x.xxxxxX', level: 0.27, pan: 0.15, echo: 0.2 },
      cymbal: { beat: CRASH, level: 0.13, pan: 0.35, echo: 0.3 },
    },
    form: [
      { bars: 'doom1 doom2', parts: 'voices bell basses taiko' },
      { bars: DOOM, parts: 'ostinato basses timpani taiko cymbal voices bell brass' },
      { bars: HOME, parts: 'ostinato basses timpani taiko tom snare voices brass' },
      { bars: SIEGE, parts: 'basses taiko tom voices violins bell' },
      { bars: DOOM, parts: 'ostinato basses timpani taiko tom snare cymbal voices bell brass violins' },
      { bars: HOME, parts: 'ostinato basses timpani taiko tom snare cymbal voices brass violins' },
      { bars: 'doom1 doom2', parts: 'voices bell timpani violins' },
      { bars: SIEGE, parts: 'ostinato basses timpani taiko tom snare cymbal voices brass violins' },
    ],
    loopFrom: 1,
    followedBy: ['victory', 'defeat'],
  },

  // Act II Sovereign Finale: soaring strings, brass choir, and urgent timpani.
  act2_boss: {
    song: BATTLE,
    parts: {
      ostinato: { instrument: 'spiccato', pattern: '0 0 1 0 0 2 0 1', low: 'A3', level: 0.21, pan: -0.3, echo: 0.2 },
      basses: { instrument: 'spiccato', line: 'bass', level: 0.3, pan: 0.2, echo: 0.12 },
      timpani: { pattern: '0 . . . 0 . 0 .', low: 'C2', level: 0.22, echo: 0.25 },
      brass: { line: 'lead', level: 0.36, pan: 0.15, echo: 0.32 },
      violins: { instrument: 'strings', line: 'lead', level: 0.3, pan: -0.25, echo: 0.35 },
      voices: { pad: 'A3', level: 0.15, echo: 0.45 },
      taiko: { beat: 'X.xX.xX.X.xX.xXx', level: 0.3, echo: 0.2 },
      cymbal: { beat: CRASH, level: 0.13, pan: 0.35, echo: 0.3 },
    },
    form: [
      { bars: 'doom1 doom2', parts: 'voices basses taiko timpani' },
      { bars: HOME, parts: 'ostinato basses timpani taiko cymbal voices brass violins' },
      { bars: CHARGE, parts: 'ostinato basses timpani taiko cymbal brass violins' },
      { bars: DOOM, parts: 'ostinato basses timpani taiko cymbal voices brass violins' },
    ],
    loopFrom: 1,
    followedBy: ['victory', 'defeat'],
  },

  // A fanfare that turns into the town theme, then quiet for the spoils.
  victory: {
    song: TOWN,
    bpm: 118,
    parts: {
      brass: { line: 'lead', level: 0.46, pan: 0.1, echo: 0.35 },
      horn: { line: 'counter', level: 0.31, pan: -0.25, echo: 0.35 },
      strings: { pad: 'Cs4', level: 0.11, pan: -0.1, echo: 0.35 },
      timpani: { pattern: '0 . 0 0 0 . . .', low: 'G1', level: 0.27, echo: 0.3 },
      snare: { beat: 'x.xxx...x.xxx.oo', level: 0.33, pan: 0.15, echo: 0.25 },
      cymbal: { beat: CRASH, level: 0.2, pan: 0.3, echo: 0.35 },
      harp: { line: 'arp', pattern: '0 1 2 3 4 3 2 1', low: 'G3', ring: true, level: 0.1, pan: -0.35, echo: 0.4 },
      flute: { line: 'lead', level: 0.46, pan: 0.2, echo: 0.45 },
      bass: { pattern: '0 . . . . . . .', low: 'E2', level: 0.26, echo: 0.1 },
    },
    form: [
      { bars: 'fanfare1', parts: 'brass horn strings timpani snare cymbal' },
      { bars: 'theme', parts: 'brass horn strings harp bass timpani' },
      { bars: 'fanfare2', parts: 'brass horn strings harp timpani snare cymbal' },
      { bars: HILLS, parts: 'harp strings bass' },
      { bars: HOME, parts: 'harp strings bass flute' },
    ],
    loopFrom: 3,
  },

  // The battle theme, slow and alone.
  defeat: {
    song: BATTLE,
    stretch: 2,
    once: true,
    parts: {
      violins: { instrument: 'strings', line: 'lead', octave: -1, level: 0.38, pan: 0.1, echo: 0.5 },
      air: { instrument: 'mist', pad: 'D3', level: 0.11, pan: -0.2, echo: 0.5 },
      harp: { pattern: '0 . . 1 . . 2 .', low: 'A2', ring: true, level: 0.11, pan: -0.3, echo: 0.5 },
      drum: { instrument: 'taiko', beat: 'x.......o.......', level: 0.48, echo: 0.5 },
    },
    form: [
      { bars: 'theme fall', parts: 'violins air harp drum' },
      { bars: 'rest', parts: 'violins air' },
    ],
  },
};
