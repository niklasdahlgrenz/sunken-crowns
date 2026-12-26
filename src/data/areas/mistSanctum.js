// The Moonlit Sanctum: the court of the First Falconer, a ruined terrace by a round pool above the mist. See ../areas.js.

// =========================================================================
// THE SKY AND THE FIRST FALCONER
// =========================================================================
// Everything in the sky stands at one and the same depth. The spirit, the runes and the light of the moon are painted
// into the clouds: at different depths they would tear away from them as soon as the camera moves.
const SKY_FOOT = [[-8, 57], [108, 57]];
const IN_THE_SKY = { shadow: false, haze: 0, foot: SKY_FOOT };
const FAR = { shadow: false, haze: 0 };

// The painted sky far away is stretched a little, which would push the moon aside. So the sky is a thing of its own. Below,
// it goes on behind the balustrades: nothing may gape there when the camera moves.
const HEAVENS = {
  ...IN_THE_SKY, name: 'heavens', base: -150, edge: 0,
  shape: [
    [0, 0], [100, 0], [100, 82], [95.6, 82], [95.6, 72.7], [92, 72.2], [88, 71], [80, 70.9], [47, 70.6], [35.4, 70.5], [34.2, 71],
    [33.7, 73.6], [34.4, 76.2], [36.8, 77.4], [38.8, 77.6], [39.2, 80], [36, 81.4], [33, 82.2], [18.1, 82.7], [16.2, 83.6],
    [15.6, 85.4], [16.2, 86.8], [12, 88.6], [6, 90.5], [0, 92.1],
  ],
};

// The outlines run through empty sky around the spirit, not along it: a line of light has no edge that one could cut.
const FALCONER = [
  {
    ...IN_THE_SKY, name: 'falconer', base: -90, fine: true, float: [0.16, 0.8], rock: { angle: 0.0035, at: [46, 50] },
    glow: { color: [0.62, 1, 0.95], amount: 0.2 },
    shape: [
      [43.2, 9], [45.6, 7.8], [47.2, 6], [49, 6], [50.6, 9.6], [50.8, 16.4], [53, 18.6], [54.2, 21.6], [54, 26], [55, 29.4],
      [54.4, 34], [56.6, 37.4], [59.2, 41], [59, 45.2], [52, 46.4], [49.4, 45.6], [46, 45], [41, 44.2], [39, 45.6], [36.4, 45.8],
      [34.8, 42], [35, 38.2], [37.2, 34.8], [37.6, 31.2], [38.6, 27.4], [41, 24.4], [43.4, 21.4], [43.6, 16],
    ],
  },
  {
    ...IN_THE_SKY, name: 'cloak', base: -80, fine: true, rock: { angle: 0.013, at: [43.4, 28] },
    shape: [
      [43.4, 26.6], [40.6, 27.4], [38.4, 28.4], [36.4, 30.4], [34.4, 32.2], [31, 31.8], [28, 32.6], [26, 34.8], [24.8, 38.4],
      [22.8, 42.6], [22.8, 45], [25, 45], [28, 41.6], [30.4, 38.8], [33, 37.7], [36, 36.2], [38.2, 33.4], [41, 31.4], [43.4, 30],
    ],
  },
  {
    ...IN_THE_SKY, name: 'hair', base: -70, fine: true, rock: { angle: -0.014, at: [45.2, 20] },
    shape: [
      [44.6, 15.2], [41, 15.4], [38, 16.4], [36.4, 18.6], [35.8, 20.8], [32, 21.4], [31.4, 25.4], [33.4, 25.6], [35, 27.6], [38, 27.2],
      [40.4, 24], [43, 22.6], [44.8, 21.4],
    ],
  },
];

// Letters of light around the crystal. Their arcs drift to and fro along the ellipses on which they are painted.
const RUNES = { ...IN_THE_SKY, fine: true };
const RUNE_ARCS = [
  {
    ...RUNES, name: 'runesLeft', base: -60, spin: [64.6, 24, 0, 0.62], rock: { angle: 0.05, at: [64.6, 24] },
    glow: { color: [0.7, 1, 0.96], amount: 0.7 },
    shape: [
      [58.3, 18.4], [58.4, 19.7], [57.3, 21.2], [56.7, 22.8], [55.7, 24.2], [55.4, 26], [56.3, 27.2], [56.9, 28.2], [58, 29.2],
      [57.6, 29.9], [56, 28.9], [54.9, 27.3], [54.3, 25.3], [54.5, 23], [55.4, 21], [56.6, 19.1], [57.4, 18.3],
    ],
  },
  {
    ...RUNES, name: 'runesRight', base: -59, spin: [64.6, 24, 0, 0.62], rock: { angle: 0.05, at: [64.6, 24] },
    glow: { color: [0.7, 1, 0.96], amount: 0.7 },
    shape: [
      [70.9, 17.9], [72.2, 18.1], [73.1, 19.7], [73.6, 21.4], [73.7, 23.2], [73.2, 25.3], [72.2, 25.4], [72.6, 23.3], [72.3, 21.5],
      [71.6, 20.4], [70.8, 19.2],
    ],
  },
  {
    ...RUNES, name: 'runesFarRight', base: -58, spin: [66, 37, 0, 0.72], rock: { angle: -0.03, at: [66, 37] },
    glow: { color: [0.7, 1, 0.96], amount: 0.7 },
    shape: [
      [73.4, 25.8], [75, 25.9], [77, 26.4], [79.4, 28.2], [81, 30], [82.1, 32], [82.4, 34.5], [82.2, 38], [81.3, 39.8], [80.3, 41.4],
      [78.9, 43], [76.7, 45.7], [75.4, 45.4], [77.4, 43], [79.4, 40.6], [80.6, 38.2], [80.8, 35], [80.2, 32.4], [79, 30.7],
      [77.4, 29.3], [75.4, 28.4], [73.4, 28.2],
    ],
  },
];

/** A stone that has not fallen yet: `rise` is how far it goes up and down, in units, `pace` how fast. */
const stone = (name, rise, pace, shape, edge = 4) => (
  { ...IN_THE_SKY, name, base: -50, edge, float: [rise, pace], shape }
);
const STONES = [
  stone('stoneLeft', 0.4, 0.34, [
    [17.6, 27.8], [17.9, 27.9], [18.8, 29.2], [19, 30.6], [19.35, 31.5], [18.9, 32.2], [18.5, 33], [18, 32.7], [17.2, 31.4],
    [16.9, 29.2], [17.2, 28.4],
  ]),
  stone('stoneLeftLow', 0.32, 0.41, [[22.1, 45.8], [22.6, 44.85], [23.1, 45.2], [24.1, 46.4], [24.45, 47.7], [24.2, 48.2], [23.1, 48.35], [22.4, 47.2]]),
  stone('crumbsLeft', 0.5, 0.5, [
    [[14.85, 26.3], [15.1, 26.6], [15.1, 27.4], [14.85, 27.95], [14.6, 27.3], [14.65, 26.6]],
    [[15.05, 31.35], [15.4, 31.7], [15.55, 32.3], [15.4, 32.6], [15, 32.2], [14.9, 31.7]],
  ], 0),
  stone('crumbsBeside', 0.45, 0.44, [
    [[20.65, 30.6], [21, 31.3], [20.9, 31.9], [20.55, 32.75], [20.3, 31.9], [20.4, 31.2]],
    [[20.5, 47.5], [20.75, 47.4], [20.95, 48], [20.85, 48.5], [20.6, 48.3], [20.4, 47.9]],
  ], 0),
  stone('stoneRight', 0.36, 0.29, [
    [88.8, 23.7], [89.6, 24.3], [90.35, 25.3], [90.5, 29.5], [89.9, 31], [88.9, 32.25], [87.7, 31.6], [87.6, 29.6], [87.35, 26.7],
    [87.9, 25.6], [88.4, 24.5],
  ]),
  stone('stoneRightLow', 0.4, 0.38, [
    [82.2, 40.1], [82.5, 40.9], [82.8, 41.6], [82.5, 42.6], [82.2, 43.3], [81.4, 43.95], [80.8, 43.8], [80.55, 43.2], [81, 42], [81.6, 40.9],
  ]),
  stone('crumbsRight', 0.5, 0.47, [
    [[92.4, 29.65], [92.6, 30.6], [92.3, 31.1], [91.65, 32], [91.5, 31.4], [91.75, 30.4]],
    [[87, 34.4], [87.1, 35.4], [86.8, 36.2], [86.2, 36.85], [86.1, 36.3], [86.4, 35.2]],
  ], 0),
  stone('crumbsRightLow', 0.6, 0.54, [
    [[90.7, 34.4], [91.1, 33.8], [91.4, 33.7], [91.35, 34.4], [90.9, 35], [90.65, 34.8]],
    [[81.45, 47.6], [81.7, 47.35], [81.85, 47.9], [81.65, 48.5], [81.4, 48.2]],
    [[82, 52.8], [82.2, 53.6], [82, 54], [81.8, 53.6]],
  ], 0),
];

// =========================================================================
// THE CRYSTAL AND ITS RINGS
// =========================================================================
// They hang above the round platform, a little nearer than the clouds. Both halves of a ring move as one, because they
// rock around the same point; one half passes in front of the crystal, the other behind it.
const ABOVE_THE_COURT = { ...FAR, foot: [[-8, 66], [108, 66]] };
const HIGH_RING = { ...ABOVE_THE_COURT, edge: 4, float: [0.22, 0.42], rock: { angle: 0.022, at: [64.2, 24] } };
const GREAT_RING = { ...ABOVE_THE_COURT, edge: 4, float: [0.2, 0.34], rock: { angle: -0.013, at: [64.8, 40] } };
const LOW_RING = { ...ABOVE_THE_COURT, edge: 4, float: [0.24, 0.5], rock: { angle: 0.02, at: [65, 53.8] } };

// A thing that is cut away and never drawn: the ink of the rings that is left on the crystal and on the clouds.
const TAKEN_AWAY = { ...ABOVE_THE_COURT, edge: 0, repeat: 0 };

/** An outline and the same a little to every side: everything within a few pixels of it. */
function around(outline, across = 0.3, down = 0.55) {
  const shifts = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
  return shifts.map(([right, below]) => outline.map(([x, y]) => [x + right * across, y + below * down]));
}

const tracesOf = (rings) => rings.flatMap(({ shape }) => (Array.isArray(shape[0][0]) ? shape : [shape])).flatMap((outline) => around(outline));

const RINGS_IN_FRONT = [
  {
    ...HIGH_RING, name: 'highRingFront', base: 64.8, shape: [
      [
        [57, 25.4], [57.2, 23.6], [58, 22], [59.3, 20.8], [61, 19.9], [62.3, 19.3], [63.5, 19.05], [63.8, 20], [63.8, 21.7], [62, 22.1],
        [60.5, 22.7], [59, 23.8], [57.9, 25.2], [57.6, 25.6],
      ],
      [
        [67.4, 21], [67.6, 20.1], [69, 20.3], [70.3, 21.3], [71.2, 22.8], [71.35, 24.5], [71.2, 25.2], [70.6, 24.8], [69.8, 23.9],
        [68.9, 23.1], [67.5, 22.5],
      ],
    ],
  },
  {
    ...GREAT_RING, name: 'greatRingFront', base: 65, shape: [
      [51.2, 43.4], [51.4, 41.6], [52.3, 39.4], [54, 37.5], [56, 35.8], [58.5, 33.9], [61, 32.4], [64, 31], [67, 30.1], [70.4, 29.8],
      [70.9, 30.6], [71.1, 30.9], [71.5, 29.9], [73.5, 30.2], [75.5, 31], [77, 32.4], [77.9, 34], [78.3, 36.6], [78.1, 38],
      [77.2, 37], [76.4, 35.4], [74.8, 34.4], [73, 34], [71.5, 34], [70.8, 33.8], [70.2, 34.2], [67, 34.6], [64, 35.7], [62, 36.4],
      [60, 37.5], [58, 38.9], [55.2, 41], [53.4, 43.1], [52.6, 45.2], [51.7, 45.6],
    ],
  },
  {
    ...LOW_RING, name: 'lowRingFront', base: 65.2, shape: [
      [58, 57], [58.5, 55.7], [59, 54.9], [60, 53.5], [62, 51.9], [64.1, 50.6], [66.1, 49.4], [68.1, 48.6], [70.2, 48.2], [71.5, 48.5],
      [72.1, 49.3], [72.3, 50.4], [71.9, 51.4], [71.3, 50.9], [70.7, 50.6], [70, 50.5], [68.6, 50.9], [66.7, 51.8], [65, 52.8],
      [63.1, 53.95], [61.5, 55], [60, 56.3], [58.95, 57.7], [58.8, 58.4], [58.9, 59.1], [58.5, 59.1], [58.2, 58.5],
    ],
  },
];

const CRYSTAL = {
  ...ABOVE_THE_COURT, name: 'crystal', base: 64, edge: 0, float: [0.3, 0.55], glow: { color: [0.5, 0.95, 1], amount: 0.16 },
  shape: [ // with the whole of its thin ink line: half a line would look like the teeth of a saw
    [64.68, 6], [67.62, 14.4], [68.03, 20.1], [68.28, 22.6], [68.74, 29.8], [69, 34.3], [69.84, 44.5], [69.25, 48.5], [68.86, 51.2],
    [68.42, 54.8], [64.72, 62.7], [61.76, 57], [60.9, 53], [59.36, 45.1], [59.93, 37.1], [60.28, 32.7], [60.96, 22.2], [61.18, 19.1],
    [61.6, 14.8],
  ],
};

const RINGS_BEHIND = [
  {
    ...HIGH_RING, name: 'highRingBack', base: 63, shape: [
      [
        [57, 24.9], [57.5, 25.4], [58.6, 27.2], [60.5, 28], [61.8, 28.2], [61.8, 29.6], [60.4, 29.3], [58.5, 28.4], [57.3, 26.8],
      ],
      [
        [71.3, 24.4], [71.3, 26], [70.4, 27.6], [69.2, 28.4], [68.3, 28.8], [67.2, 28.9], [67.2, 27.1], [68.2, 27], [69.4, 26.4],
        [70.4, 25.2], [70.8, 24.3],
      ],
    ],
  },
  {
    ...GREAT_RING, name: 'greatRingBack', base: 63.2, shape: [
      [
        [51.2, 43.4], [52.5, 44.6], [53.4, 46.6], [55, 47.5], [57, 47.8], [60, 47.6], [61.4, 47.6], [61.4, 50.4], [58, 50.9],
        [55.7, 50.8], [54, 50.2], [52.9, 49.6], [52.2, 48.5], [51.7, 47.2], [51.3, 45.4],
      ],
      [
        [78.2, 36.8], [77.8, 39.8], [76.2, 42.8], [74.4, 44.5], [72, 46], [69.2, 47.6], [67.6, 48], [67.6, 44.6], [69.6, 44.2],
        [72, 43], [74.4, 41.2], [75.8, 39.4], [76.7, 37.4], [77, 36.4],
      ],
    ],
  },
  {
    ...LOW_RING, name: 'lowRingBack', base: 63.4, shape: [
      [[58.6, 57.4], [58.4, 58.9], [59.4, 59.5], [60.6, 59.5], [62.8, 59], [63.8, 58.8], [63.4, 57], [61.8, 57.2], [60.2, 57.6], [59.2, 57.5]],
      [
        [72.2, 50.6], [71.7, 51.8], [70.2, 53.4], [68.6, 54.9], [67.6, 55.6], [66.6, 55.8], [67, 53.8], [68.6, 52.9], [70, 51.9],
        [71, 50.6], [71.4, 50.2],
      ],
    ],
  },
];

const CRYSTAL_AND_RINGS = [
  ...RINGS_IN_FRONT,
  { ...TAKEN_AWAY, name: 'tracesInFront', base: 64.6, shape: tracesOf(RINGS_IN_FRONT) },
  CRYSTAL,
  ...RINGS_BEHIND,
  { ...TAKEN_AWAY, name: 'tracesBehind', base: 62.8, shape: tracesOf(RINGS_BEHIND) },
];

// =========================================================================
// THE POOL AND ITS COLUMNS
// =========================================================================
// What the columns leave behind in the clouds: ink of edges that fade into the mist, and a twig on the balustrade.
const TRACES_IN_THE_MIST = {
  ...TAKEN_AWAY, name: 'tracesInTheMist', base: 71, shape: [
    [[49.95, 55.6], [50.6, 55.6], [50.55, 68], [49.95, 68]],
    [[14.8, 69.4], [15.7, 69.4], [15.6, 74], [14.75, 74]],
    [[12.4, 69.3], [13.4, 69.3], [14.3, 70.9], [14.3, 72.2], [13.6, 72.2], [12.6, 70.6]],
    [[5.7, 69.4], [6.5, 69.4], [6.4, 73], [5.6, 73]],
    [[9, 69.4], [9.7, 69.4], [9.6, 73], [9, 73]],
    [[10.8, 77.7], [11.4, 77.5], [12.6, 80.4], [12, 80.9], [10.9, 79.2]],
  ],
};

const COLUMNS = [
  {
    ...FAR, name: 'gateColumns', base: 71.8, edge: 4, shape: [
      [
        [6.1, 29.9], [10.4, 28.7], [10.7, 28.8], [14.2, 33.6], [14.2, 34.9], [15.6, 36.2], [16.7, 36.2], [18.9, 38], [18.9, 39.9],
        [19.3, 41], [19.9, 43.4], [19.9, 45.1], [18.2, 46.2], [16.9, 45.7], [16.6, 45.6], [16.2, 46.8], [16.1, 49], [15.9, 50],
        [15.7, 56], [15.4, 63], [15.2, 70], [12.8, 70], [13.1, 62], [13.4, 54], [13.6, 49.4], [13.4, 47.8], [13.4, 46.2], [13.1, 44.2],
        [11, 42.5], [10.4, 43.8], [10.5, 45.2], [10.1, 46], [10, 52], [9.8, 60], [9.5, 66], [9.35, 70], [6, 70], [6.4, 64],
        [6.7, 58], [7.1, 50], [7.25, 45.4], [7.1, 44.6], [7.3, 43.4], [6.8, 41], [6.8, 39.4], [6, 38.6], [5.8, 37.8], [5.9, 36],
        [6.4, 35.2], [6.5, 32.4], [6, 31.2],
      ],
    ],
  },
  { ...FAR, name: 'lostStump', base: 71.6, edge: 3, shape: [[24.4, 66.2], [25, 66], [26.3, 67.6], [26.25, 70.6], [24.2, 71.2], [24.3, 68]] },
  {
    ...FAR, name: 'leftColonnade', base: 71.2, edge: 4, shape: [
      [
        [38.1, 46.5], [39.9, 45.9], [40.3, 45.9], [42.7, 47.6], [42.9, 48.2], [43.4, 48.7], [43.9, 48.3], [49, 49.6], [50.7, 51],
        [50.9, 52.3], [51.3, 52.9], [51.3, 53.8], [50.4, 54.3], [49, 54], [47, 53.9], [45.3, 53.4], [42.1, 52.4], [38.6, 51.1],
        [38, 50.7], [38, 49.5], [38.2, 48.6],
      ],
      [
        [38.6, 51], [40.9, 51.4], [40.6, 52.6], [40.5, 54.2], [40.3, 56], [40.3, 60], [40.2, 69], [40.4, 69.6], [40.7, 70.2],
        [40.7, 71], [38.1, 71], [38.2, 70], [38.5, 69], [38.7, 67], [38.9, 60], [39, 54.2], [38.8, 52.2],
      ],
      [
        [42, 52.2], [44, 52.6], [43.8, 54], [43.6, 55.2], [43.5, 62], [43.4, 69], [43.9, 70], [43.9, 70.9], [41.7, 70.9], [41.8, 70],
        [42, 69], [42.2, 62], [42.3, 55.2], [42.1, 53.6],
      ],
      [
        [45.4, 53.3], [47.3, 53.4], [47, 55], [46.9, 56], [46.9, 62], [46.9, 69], [47, 70.8], [45.3, 70.8], [45.4, 70], [45.6, 69],
        [45.7, 62], [45.8, 56], [45.6, 54.4],
      ],
      [[48.6, 53.7], [50.5, 53.8], [50.3, 56.4], [50.2, 68.6], [48.85, 68.6], [49, 56.4]],
    ],
  },
  {
    ...FAR, name: 'rightColonnade', base: 72.6, edge: 4, shape: [
      [
        [82.45, 50.8], [82.9, 49.4], [83.1, 48], [83.7, 47.2], [83.7, 46.4], [85.8, 44.8], [86.2, 44.7], [87, 44.8], [87.6, 44.4],
        [87.8, 43], [88.9, 41.9], [89.1, 41.9], [91.2, 38.8], [91.5, 38.5], [94.6, 38.5], [94.85, 39], [94.6, 41], [94.7, 42.6],
        [94.95, 43.2], [95, 44.6], [94.2, 45.6], [94.1, 46.4], [91.3, 48], [89.8, 49], [87.9, 50], [86.6, 50.4], [84.4, 51.1], [83.4, 51.2],
      ],
      [
        [84.3, 50.6], [86.7, 50.2], [86.5, 51], [86.3, 52.8], [86.3, 54], [86.5, 60], [86.7, 69], [87.2, 70], [87.3, 71], [84.7, 71],
        [84.8, 70], [85.1, 69.6], [85, 60], [84.8, 53.6], [84.6, 51.6],
      ],
      [
        [87.6, 48.9], [90.2, 48.2], [90.1, 49.6], [89.9, 51.4], [90, 53], [90.2, 60], [90.6, 69], [90.8, 70.4], [91.2, 70.9],
        [91.1, 71.8], [88.3, 71.6], [88.4, 70.8], [88.7, 69.4], [88.5, 60], [88.3, 52.2], [87.9, 50.4],
      ],
      [
        [90.9, 46.4], [94.1, 45.9], [93.9, 48], [93.8, 50], [94, 56], [94.4, 64], [94.5, 70], [94.8, 71], [95.2, 72], [95.3, 73],
        [93, 72.9], [91.8, 72.4], [91.8, 71.4], [92.1, 70], [92.1, 62], [91.8, 54], [91.6, 50], [91.4, 48],
      ],
    ],
  },
];

const POOL = [
  {
    ...FAR, name: 'platform', base: 75.8, edge: 4, shape: [
      [
        [46.9, 68.9], [47.2, 68.1], [51.5, 67.9], [51.6, 67.6], [54.5, 65.6], [54.6, 65.1], [56, 65], [66, 65], [75.6, 65.1],
        [76, 65.6], [78, 67.2], [78.9, 67.2], [78.9, 68.2], [79.7, 68.3], [82, 68.2], [82.5, 69], [82.4, 69.8], [85.1, 72.8],
        [85.1, 74], [82, 73.9], [78, 74.7], [75.5, 75.2], [71.1, 75], [71.1, 76.1], [69.3, 76], [68.8, 75.9], [52, 75.8], [52, 74.6],
        [51.9, 75.2], [50.1, 75.3], [50.1, 74.2], [47.1, 72.9],
      ],
      [[51.7, 59.6], [52, 59.5], [52.9, 60.8], [52.95, 67.4], [53.1, 68], [51.4, 68], [51.65, 67.2], [51.65, 61]],
      [[55.25, 59], [55.5, 58.7], [56.1, 59.7], [56.15, 63.7], [56.35, 65.4], [55, 65.4], [55.1, 63.7], [55.2, 62]],
      [[57.2, 62.3], [57.5, 62.1], [57.9, 62.5], [57.9, 67.4], [57.1, 65.3]],
      [[59.6, 61.4], [60.2, 60.8], [60.5, 61.4], [60.6, 63.6], [60.8, 65.3], [59.3, 65.3], [59.4, 63.6], [59.6, 63]],
      [[66.8, 61], [67.3, 60.4], [67.6, 60.6], [67.7, 63.6], [67.9, 65.3], [66.6, 65.3], [66.6, 64], [66.8, 63.6]],
      [[69.65, 62.7], [70.3, 62.1], [70.45, 62.5], [70.5, 64.6], [70.6, 65.3], [69.5, 65.3], [69.6, 64.5]],
      [[71.6, 61], [72.1, 59.9], [72.5, 60.1], [72.55, 63.6], [72.7, 65.3], [71.4, 65.3], [71.6, 63.8]],
      [[74.6, 62.8], [75.2, 62], [75.5, 62.4], [75.5, 64], [75.8, 65.4], [74.5, 65.4]],
      [[79.85, 57.9], [81, 56.1], [81.5, 56.3], [81.55, 62], [81.7, 67.2], [82, 68.4], [79.6, 68.8], [80, 67.4], [79.9, 60]],
    ],
  },
  { ...FAR, name: 'rock', base: 77, edge: 3, shape: [[77, 76.4], [77.6, 75.9], [78.4, 75.7], [79.2, 76.3], [79.4, 76.7], [78, 76.9], [77, 76.8]] },
  { ...FAR, name: 'fallenSlab', base: 78.8, edge: 4, shape: [[83.9, 77.4], [84.4, 76.6], [87.5, 75.6], [91.9, 76.2], [91.7, 77.2], [86.5, 78.7], [85, 78.6]] },
  {
    ...FAR, name: 'brokenColumn', base: 79.4, edge: 4, shape: [
      [72.9, 64.2], [73.2, 63.6], [74.2, 63.9], [75.3, 65.8], [75.4, 66.6], [75.4, 75.8], [75.7, 76.6], [76.1, 78], [76.2, 79],
      [75, 79.4], [73.6, 79.4], [72.2, 79], [72.2, 78], [72.7, 76.8], [72.9, 75.8],
    ],
  },
  {
    // The wall that holds the pool, and the mist into which it fades. The narrow notch at the right edge is left to the
    // sky behind everything: its mist is what shows wherever the moving camera looks past an edge.
    ...FAR, name: 'poolWall', base: 88, edge: 3, foot: [[56, 90], [66, 87], [76, 88], [92, 84], [97, 80], [108, 78]], shape: [
      [65.6, 81.3], [70, 81.2], [75.2, 81.3], [76, 82], [76, 84], [76, 86.4], [78, 85.2], [78.8, 83.4], [79.5, 82.4], [79.7, 81],
      [80.2, 80.4], [86, 79.5], [88.6, 79.7], [88.8, 79.4], [91, 78.8], [93.5, 77], [94.2, 75.6], [94.3, 74.6], [93.8, 73.6],
      [95.9, 73], [96.5, 75], [96.4, 78], [100, 80], [100, 88], [98.7, 88.5], [98.7, 97], [100, 97.5], [100, 100], [53, 100],
      [58, 92], [62, 86],
    ],
  },
];

// =========================================================================
// THE TERRACE
// =========================================================================
const RAILS = [
  {
    ...FAR, name: 'nearRail', base: 92, edge: 3, foot: [[-8, 94.6], [0, 92.3], [6, 90.7], [12, 88.8], [16.6, 87.2]],
    shape: [
      [0, 74.8], [5, 74.2], [8, 73.9], [9.6, 74], [10.3, 74.8], [10.6, 75.6], [11.4, 76.3], [11.4, 77.3], [10.6, 77.6], [10.4, 78.6],
      [9.9, 79], [10.1, 80.5], [10.4, 82.6], [10, 84.4], [9.8, 85], [10.3, 85.8], [10.6, 86.4], [11.8, 86], [11.8, 84.8], [12.3, 84],
      [12, 82.4], [12.3, 81.3], [13.2, 81], [13.7, 82], [13.6, 83.6], [13.4, 84.4], [13.9, 85.2], [14, 85.8], [15.6, 85.2],
      [16.3, 86.4], [16.2, 87.4], [12, 88.9], [6, 90.8], [0, 92.4],
    ],
    holes: [
      [[0, 79.7], [0.9, 79.3], [1.2, 80.2], [1, 83], [1, 85], [1.3, 86.6], [0.9, 87.6], [0.9, 88.6], [0, 88.9]],
      [
        [3.3, 78.9], [4.9, 78.4], [5.1, 79.4], [4.95, 82.4], [5.1, 85.6], [4.7, 87], [4.7, 87.5], [3.35, 88], [3.3, 87.6], [2.95, 86.6],
        [3.1, 84.4], [2.9, 81.4], [3.15, 79.8],
      ],
      [
        [7.1, 78.2], [8.5, 77.9], [8.9, 79], [8.65, 81.8], [8.7, 84], [9, 85.4], [8.3, 86], [8.3, 86.5], [7.1, 86.9], [7, 86.6],
        [6.55, 86], [6.9, 83.6], [6.5, 81], [6.7, 79.4],
      ],
    ],
  },
  {
    ...FAR, name: 'middleRail', base: 82.8, edge: 3, foot: [[17, 83], [33, 82.4]],
    shape: [
      [17.6, 75], [18.4, 73.4], [20, 72.8], [24, 72.3], [26, 72.4], [27, 73.8], [27.7, 74], [27.6, 74.7], [26.9, 75.2], [26.7, 76],
      [26.4, 77], [26.8, 78.6], [26.6, 79.8], [26.9, 80.6], [28, 80.4], [27.9, 79], [28.4, 78.5], [28.8, 79.2], [28.8, 80.5], [30.1, 80.7],
      [30.4, 79.9], [31, 80], [31, 80.6], [33, 80.4], [33, 82.3], [18.1, 82.8], [18.1, 80.1], [18.9, 80.2], [19.2, 79.8], [19, 78.2],
      [19.3, 77], [19, 76], [17.7, 75.9],
    ],
    holes: [
      [[20.4, 76], [21.1, 76], [21.5, 77], [21.25, 78.7], [21.5, 80], [21.1, 80.5], [20.5, 80.5], [20.1, 79.9], [20.35, 78.6], [20.05, 77]],
      [[22.6, 75.9], [23.3, 75.6], [23.7, 76.8], [23.4, 78.6], [23.7, 79.8], [23.3, 80.4], [22.6, 80.5], [22.2, 79.9], [22.45, 78.6], [22.15, 77]],
      [[24.8, 75.6], [25.5, 75.3], [25.85, 76.6], [25.6, 78.5], [25.9, 79.8], [25.5, 80.3], [24.9, 80.4], [24.4, 79.9], [24.7, 78.6], [24.3, 76.8]],
    ],
  },
  {
    ...FAR, name: 'smallRail', base: 82, edge: 3, foot: [[32, 82.2], [38.6, 80.6], [40, 80]],
    shape: [
      [32.3, 76.7], [33, 76.1], [36.5, 75.9], [36.4, 75.4], [36.6, 74.9], [39.6, 74.6], [39.6, 75.9], [39.5, 79.2], [39.9, 79.9],
      [38.2, 80.6], [36, 81.4], [32.2, 82], [32.2, 80.5], [32.6, 80.4], [32.8, 79.6], [32.6, 78.4], [32.8, 77.2],
    ],
    holes: [
      [[33.4, 77.1], [33.95, 77.1], [34.1, 78.8], [34, 80.2], [33.3, 80.3], [33.25, 78.8]],
      [[34.9, 77], [35.35, 77], [35.5, 78.6], [35.4, 79.9], [34.8, 80.1], [34.75, 78.6]],
      [[36.2, 76.9], [36.7, 76.5], [36.8, 79.2], [36.2, 79.6], [36.1, 78.4]],
    ],
  },
  {
    // The only thing on the terrace that is nearer than everybody on it.
    ...FAR, name: 'greatRail', base: 101, edge: 4, foot: [[40, 120], [47, 110], [56, 101], [66, 87]],
    shape: [
      [46.5, 100], [48.6, 97.6], [50.6, 94.6], [51.4, 94.3], [52.5, 92.6], [54, 90.2], [55.5, 90.5], [56.1, 89.2], [56.1, 87.8],
      [57.2, 86.4], [58.6, 84.9], [59.6, 83.4], [60.4, 82.3], [61.6, 80.8], [62.8, 79.2], [62.5, 78.6], [62.5, 77.9], [63.4, 77],
      [65.8, 77], [66, 77.3], [65.8, 78.4], [65.6, 79.2], [65.6, 82.6], [65.9, 83.2], [65.9, 87], [65.7, 100],
    ],
  },
];

// On the flat stage people walk behind the same outline.
const COVERS = RAILS.filter(({ name }) => name === 'greatRail').map(({ base, shape }) => ({ base, shape }));

const THINGS = [...RAILS, ...POOL, ...COLUMNS, TRACES_IN_THE_MIST, ...CRYSTAL_AND_RINGS, ...STONES, ...RUNE_ARCS, ...FALCONER, HEAVENS];

// =========================================================================
// THE AREA
// =========================================================================
const cleared = (chapterId) => (campaign) => campaign.completedChapters.includes(chapterId);
const not = (condition) => (campaign) => !condition(campaign);
const both = (first, second) => (campaign) => first(campaign) && second(campaign);
const hasFound = (secretId) => (campaign) => campaign.world.discoveredSecrets.includes(secretId);
const isHour = (hour) => (campaign) => campaign.world.hour === hour;
const LION_MAY_SIT = (campaign) => campaign.isContractCleared('ctr_lion_oath');

/** The newest thing somebody has to say: `news` are [condition, text], the latest first; `otherwise` is for before. */
const tell = (news, otherwise) => (campaign) => news.find(([isTrue]) => isTrue(campaign))?.[1] ?? otherwise;

// Nobody in the game ever says whether the First Falconer was a woman or a man. Nor does anybody here.
export const MIST_SANCTUM = {
  id: 'mist_sanctum',
  cityId: 'mist_hollow',
  name: 'Moonlit Sanctum',
  subtitle: 'The First Wings',
  summary: 'The court of the First Falconer, where the moon never quite sets.',
  music: 'lanterns_remember',
  skyGradient: 'linear-gradient(180deg, #0f2036 0%, #2f5c70 55%, #7fb0b8 100%)',
  plan: { x: 24, y: 72 },
  // A full moon and stars are painted into this sky, so no hour here is brighter than the pale one before a sunrise.
  hours: {
    painted: 'night',
    sky: [0.2, 0.45, 0.7],
    names: { day: 'Pale Hour' },
    // No beams, which would come from the moon and make a sun of it, and no light on the edges, which the mist has as well.
    morning: {
      lit: [1.1, 0.9, 0.86], dim: [1.7, 1.35, 1.5], vivid: 0.95, lift: [0.1, 0.06, 0.09], pale: 0.3, stars: 0.3, beams: null, rim: [0, 0, 0],
      skyLow: [0.63, 0.59, 0.67], skyMiddle: [0.71, 0.67, 0.72], skyHigh: [0.86, 0.8, 0.8], mist: [[1, 0.9, 0.85], [0.8, 0.77, 0.86]],
    },
    day: {
      lit: [0.83, 0.79, 0.8], dim: [1.6, 1.5, 1.48], vivid: 0.75, pale: 0.3, lift: [0.17, 0.165, 0.19], stars: 0.12, beams: null,
      skyLow: [0.58, 0.64, 0.68], skyMiddle: [0.68, 0.73, 0.76], skyHigh: [0.8, 0.83, 0.86], mist: [[0.95, 0.95, 0.96], [0.76, 0.79, 0.84]],
    },
    evening: {
      lit: [1, 0.86, 0.9], dim: [1.45, 1, 1.3], lift: [0.04, 0.02, 0.07], vivid: 1, stars: 0.6, beams: null, rim: [0, 0, 0],
      skyLow: [0.48, 0.42, 0.58], skyMiddle: [0.55, 0.47, 0.65], skyHigh: [0.72, 0.65, 0.78], mist: [[0.86, 0.74, 0.82], [0.56, 0.48, 0.66]],
    },
    night: { stars: 1 },
  },
  paths: [
    {
      to: 'mist_hollow', here: { x: 21, y: 98.4 }, there: { x: 17, y: 97 }, when: cleared(6),
      lockText: 'The mist below the altar does not part. Win the Mythic Trial at the First Falconer Altar to walk through it.',
    },
  ],
  spots: [
    {
      id: 'spot_sanctum_enid',
      kind: 'npc',
      name: 'Enid',
      role: 'The Whole Watch',
      spriteKey: 'mirabel',
      x: 5.4,
      y: 97,
      facing: 'right',
      getDialogue: tell([
        [
          both(cleared(10), hasFound('secret_sanctum_page')),
          '“I held up the first page and called: we stayed! It may have been a cloud. But I think that I was smiled at.”',
        ],
        [cleared(10), '“In the watch book it says: ‘Dawn. All well. The First Falconer smiled.’ It may have been a cloud. I am leaving it in.”'],
        [hasFound('secret_sanctum_page'), '“Go home? That was the order? My aunt never mentioned that. …I will just do this corner once more.”'],
        [cleared(7), '“The queen was here last night. She bowed, and she wiped her feet first. That is how you can tell a real one.”'],
      ], '“Forty knights used to keep this watch. Now it is me and a broom. Thirty years I have swept under that cloak, and not one foot lifted!”'),
    },
    {
      id: 'spot_sanctum_amparo',
      kind: 'npc',
      name: 'Amparo',
      role: 'Here to Say Goodbye',
      spriteKey: 'ligaya',
      x: 29.6,
      y: 86,
      facing: 'left',
      getDialogue: tell([
        [cleared(10), '“She did not come for supper last night. That is just what I wanted. …The fish is still out. And the bell I am keeping.”'],
        [hasFound('secret_sanctum_bells'), '“You have seen the bells in the moss? Then you know. Mine goes there tomorrow. Or the day after.”'],
        [cleared(8), '“That was the fourth goodbye. She has come back for supper every single time. I blame the fish.”'],
      ], '“My sister Ligaya hangs up bells. I took one off today. Kidlat is twenty-six, she has hunted enough. …She was back for supper.”'),
    },
    {
      id: 'spot_sanctum_nell',
      kind: 'npc',
      name: 'Nell',
      role: 'Gone to Market',
      spriteKey: 'marisol',
      x: 45,
      y: 86.8,
      facing: 'right',
      getDialogue: tell([
        [cleared(10), '“Last night all five came along. Not one word, for a whole hour! I felt their foreheads. They are quite all right.”'],
        [cleared(8), '“My eldest followed me here. She sat down beside me and did not say a word. Best talk we have ever had.”'],
      ], '“I have five children, and I told them that I was going to the market. …Shh. This is the market.”'),
    },
    {
      id: 'spot_sanctum_stump',
      kind: 'examine',
      name: 'Broken Baluster',
      role: 'The Watch Counts',
      icon: '🪨',
      x: 14.2,
      y: 88.8,
      examineLines: [
        'Strokes in the stone, five by five, all the way around. One for every night of the watch.',
        'Down here somebody got bored and drew a duck. It is a very good duck.',
      ],
    },
    {
      id: 'spot_sanctum_groove',
      kind: 'examine',
      name: 'Worn Groove',
      role: 'As Wide as a Talon',
      icon: '🪶',
      x: 22.4,
      y: 83.6,
      examineLines: [
        'A groove in the rail, as wide as a talon. Haribon puts his foot in. It fits.',
        'It takes a lot of evenings to wear down a stone with one foot.',
      ],
    },
    ...[
      {
        id: 'spot_sanctum_falconer',
        isHiddenUntil: not(cleared(10)),
        examineLines: [
          'In the trial I was afraid. Now I only want to stand up straight.',
          'I said good evening. The cloak moved a little. I will take it.',
          'Haribon bows his head. I have never seen him do that. Not even for fish.',
        ],
      },
      {
        id: 'spot_sanctum_falconer_dawn',
        isHiddenUntil: cleared(10),
        examineLines: [
          'It is done. But you knew that already. You have the better view.',
          'I used to come here to ask things. Today I only want to tell you how our day was.',
        ],
      },
    ].map((spot) => ({ kind: 'examine', name: 'The First Falconer', role: 'Still Here', icon: '🌙', x: 42, y: 81.8, ...spot })),
    {
      id: 'spot_sanctum_water',
      kind: 'examine',
      name: 'Still Water',
      role: 'Not One Ripple',
      icon: '💧',
      x: 50.4,
      y: 82.4,
      examineLines: [
        'The moon is in the water, and the rings, and me. The First Falconer is not.',
        'Haribon looked in and ruffled his feathers. Now two of him are offended.',
      ],
    },
    {
      id: 'spot_sanctum_stairs',
      kind: 'examine',
      name: 'Stairs across the Water',
      role: 'No Bridge',
      icon: '✨',
      x: 55,
      y: 83,
      examineLines: [
        'Stairs over there, and no bridge. Whoever built them was expecting guests with wings.',
        'Haribon could be across in two beats. He stays where I am.',
      ],
    },
    {
      id: 'spot_sanctum_grass',
      kind: 'examine',
      name: 'Grass by the Rail',
      role: 'Swept Around',
      icon: '🌾',
      x: 47.6,
      y: 95.4,
      examineLines: [
        'Barley, up here! Some bird carried its breakfast a very long way, and then changed its mind.',
        'Enid sweeps every slab of this court. She has swept around this one.',
      ],
    },
  ],
  secrets: [
    {
      id: 'secret_sanctum_bells',
      name: 'Moss at the Foot of the Post',
      x: 37.4,
      y: 83.4,
      hint: 'Something in the moss rings, very softly, whenever the mist moves it…',
      discoveryTitle: 'A Handful of Bells!',
      discoveryText: 'Eleven small bells, each from the leg of a bird that was let go here. Among them lies a purse with Gold and Sky-Shards, “for whoever has to go home alone.” Tala takes the purse. The bells stay.',
      rewards: { gold: 180, shards: 2, rep: 45 },
    },
    {
      id: 'secret_sanctum_page',
      name: 'Loose Slab in the Great Rail',
      x: 54,
      y: 88.6,
      hint: 'Where the great rail has broken, one slab rocks under Tala’s hand…',
      discoveryTitle: 'The First Page!',
      discoveryText: 'Under the slab lies the first page of the watch book. “Night 1. We have been told to go home. We are staying.” Forty names are signed below. The pay they never drew is still with it: Gold and bright Sky-Shards!',
      rewards: { gold: 210, shards: 3, rep: 50 },
    },
  ],
  people: [
    {
      id: 'tf_perrin',
      name: 'Perrin',
      role: 'Practicing a Question',
      spriteKey: 'obs_ansel',
      speed: 4,
      hours: { day: null },
      route: [{ x: 40.4, y: 92.6, wait: 4 }, { x: 43.2, y: 96.8, wait: 5 }],
      lines: [
        { text: 'She said yes! At point one! I had eleven points!', when: cleared(10) },
        { text: 'The wedding will be right here. One guest is already in place, and has the best seat.', when: cleared(10) },
        { text: 'I asked her! She said: “Once more, but without the list.” So I am learning it by heart.', when: both(cleared(8), not(cleared(10))) },
        { text: 'I practiced on the old lion knight. He said yes. We were both a little embarrassed.', when: both(LION_MAY_SIT, not(cleared(10))) },
        { text: 'I read it to the First Falconer. No laugh yet. That is more than I can say for my brother.', when: not(cleared(10)) },
        { text: 'Kneel first, or ask first? If I kneel first, I cannot run away. …Kneel first, then.', when: not(cleared(8)) },
        { text: 'Point one: her eyes. Point two: her soup. Point three still needs work.', when: not(cleared(10)) },
        { text: 'At the pale hour I go home. By then she is awake, and there is soup.', when: isHour('morning') },
        { text: 'At night it goes very well. The moon nods. I am almost sure that it nods.', when: isHour('night') },
        { text: 'Was I pacing? I was pacing.' },
        { text: 'It is so quiet here that I can hear myself being nervous.' },
      ],
    },
  ],
  banter: [
    { id: 'bt_sanctum_tala', speakerId: 'tala', text: 'I had a hundred questions. Now we are here, and none of them is in a hurry.', when: not(cleared(10)) },
    { id: 'bt_sanctum_tala_dawn', speakerId: 'tala', text: 'We only came to say that it is over. I know, you saw. I wanted to say it out loud once.', when: cleared(10) },
    { id: 'bt_sanctum_kaelen', speakerId: 'kaelen', text: 'I whispered hello, and it came back three times. I am not saying one more word in here.', when: not(cleared(10)) },
    { id: 'bt_sanctum_kaelen_dawn', speakerId: 'kaelen', text: 'All right. One word. …Thanks.', when: cleared(10) },
    { id: 'bt_sanctum_astrid', speakerId: 'astrid', text: 'Three hundred years at one post, and no relief. I am going to salute now. Look the other way, please.' },
    { id: 'bt_sanctum_lucian', speakerId: 'lucian', text: 'Before my first leap I asked the First Falconer for steady knees. I still owe a thank-you for that.' },
    { id: 'bt_sanctum_elowen', speakerId: 'elowen', text: 'There is no pain in there. I looked. Only somebody waiting, and very good at it.' },
    { id: 'bt_sanctum_corvus', speakerId: 'corvus', text: 'Nine books say that the First Falconer vanished. Not one of the authors thought of looking up.', when: not(cleared(10)) },
    { id: 'bt_sanctum_corvus_dawn', speakerId: 'corvus', text: 'I have brought the corrected edition to read aloud. It is only six volumes. Do sit down.', when: cleared(10) },
    { id: 'bt_sanctum_vaan', speakerId: 'vaan', text: 'It’s so quiet that I can hear my own… Is that my stomach? Does it always sound like that?' },
    { id: 'bt_sanctum_dorian', speakerId: 'dorian', text: 'How does one bluff somebody one can see through? It feels unfair to both of us.' },
  ],
  layout: {
    image: './assets/areas/mist_sanctum.jpg',
    spawn: { x: 24, y: 94, facing: 'right' },
    ground: [[
      [1.5, 99.6], [1.5, 94], [6.6, 92.4], [12.8, 90.2], [16.8, 88.6], [18.2, 84.2], [33.6, 83.4], [38.4, 81.9], [47, 81.8], [56, 82.6],
      [56.4, 84.4], [55, 87.6], [53.6, 89.6], [51.6, 92.4], [49.6, 94], [46.4, 98], [45.2, 99.6],
    ]],
    holes: [],
    covers: COVERS,
    shade: '14, 26, 44',
    sky: { birds: 0, eagle: false, y: [10, 40] },
    glows: [{ x: 64.6, y: 40, r: 16, color: 'rgba(110, 240, 235, 0.26)' }],
    lamps: [],
    fires: [],
    emitters: [{ kind: 'mote', area: [5, 30, 95, 95], colors: ['#a8f4ee', '#dffcff'] }],
  },
  scene: {
    ground: [
      [-8, 94.4], [0, 91.8], [6, 90], [12, 88], [14.8, 85.4], [15.8, 83], [18, 82], [33, 81.4], [37.9, 79.7], [37.4, 77.8], [34.4, 76.2],
      [33.7, 73.6], [34.2, 71], [35.4, 70.5], [47, 70.6], [80, 70.9], [88, 71], [92, 72.2], [95.6, 72.7], [96.6, 75], [96.4, 78],
      [95, 81], [90, 84], [80, 88], [66, 88], [62, 92], [54, 102], [48, 108], [-8, 108],
    ],
    rim: [[-8, 108], [108, 108]],
    sky: { drift: [0, 0], haze: 0 },
    // Where the heavens end beside the pool, more mist lies behind them: the camera looks past their edge there.
    clouds: [
      { at: [[31, 74], [42, 74], [42, 84], [31, 84]], from: [-3.5, -11.5] },
      { at: [[32, 67], [42, 67], [42, 77.5], [32, 77.5]], from: [-6, -2.5], soft: 1.5 },
    ],
    things: THINGS,
    waters: [
      {
        flow: [0.35, 0.06], speed: 0.05, glint: 0.3,
        shape: [
          [36.6, 74.4], [35.6, 72.6], [36.6, 71.6], [40, 71.6], [46.9, 71.8], [47, 72.9], [50, 74.3], [50.1, 75.5], [52, 75.9], [69, 76.2],
          [71.2, 76.3], [72.1, 75.6], [76, 75.3], [82, 74.2], [85.2, 74.1], [85.3, 72.4], [88, 72.6], [92, 73.6], [93.8, 74.9],
          [93.2, 76.2], [91, 77.8], [88.6, 78.8], [86, 79.2], [80, 79.9], [78.9, 81.6], [77.4, 83.4], [76.3, 84], [76.1, 82], [74.6, 81],
          [66, 80.8], [61.4, 81.2], [57, 81], [50, 80.4], [40.4, 79.4], [39.8, 78], [39.9, 74.5],
        ],
      },
    ],
    mist: [
      // It hides where the columns by the gate and the lost stump end.
      { x: 8, y: 73, size: 20, base: 72.2, dense: 0.6 },
      { x: 24, y: 73, size: 16, base: 72.3, dense: 0.5 },
      // Through the gaps in the balustrade it spills over the terrace.
      { x: 30, y: 81.4, size: 9, base: 83, dense: 0.5 },
      { x: 16.4, y: 83.6, size: 9, base: 84, dense: 0.55 },
      // It laps at the rim of the pool, where the heavens end.
      { x: 33.8, y: 75, size: 8, base: 71.4, dense: 0.55 },
      // Below the pool there is nothing else.
      { x: 88, y: 93, size: 26, base: 89, dense: 0.5 },
      { x: 74, y: 100, size: 22, base: 89.4, dense: 0.45 },
      { x: 98, y: 79, size: 14, base: 74, dense: 0.5 },
      { x: 100, y: 95, size: 14, base: 89.2, dense: 0.5 },
    ],
    windows: [
      { x: 64.6, y: 34, w: 4, h: 26, base: 64.1, kind: 'crystal', reach: 7, glow: 0.7 },
    ],
    air: {
      wind: 0.3, dust: [0.82, 0.9, 0.94],
      stars: { area: [0, 0, 100, 26], amount: 34, shooting: [25, 60] },
      glitter: [
        { shape: [[52, 77], [71, 77.4], [71, 79.6], [66, 80.4], [58, 80.2], [50, 79]], amount: 12, color: [0.8, 1, 0.98] },
        { shape: [[38, 73], [46, 72.6], [49, 76], [49, 79.4], [41, 78.6]], amount: 7, color: [0.9, 0.97, 1] },
      ],
      motes: { kind: 'mote', area: [16, 50, 92, 96], amount: 18, colors: [[0.66, 1, 0.96], [0.9, 1, 1]] },
      sparkles: { x: 64.6, y: 36, w: 10, h: 42, base: 65.4, amount: 12, color: [0.7, 1, 0.98] },
      fog: { area: [14, 82, 38, 90], amount: 4, size: 14, alpha: 0.24, color: [0.78, 0.9, 0.94] },
      birds: { count: 1, x: 24, y: [12, 26], color: [0.72, 0.84, 0.92], size: 0.9 },
    },
    evening: {
      sun: [0.26, 0.34, 0.4], shade: [0.7, 0.8, 0.9], shadow: [0.06, 0.12, 0.22, 0.4], cast: [0.45, 0.45],
      from: [30.4, 15], warm: [0.99, 1.01, 1], cool: [0.95, 0.99, 1.05], haze: [0.62, 0.78, 0.84],
      mist: [[0.76, 0.89, 0.92], [0.5, 0.68, 0.76]], bloom: 0.6, vignette: 0.3, grain: 0.5, blur: 0.5,
    },
    life: {
      ways: { hollow: [[21, 98.4], [21, 132]] }, // back through the mist
      regulars: {
        spot_sanctum_enid: {
          hours: {
            morning: { greeting: 'The watch is over. The next one has just begun. That is me as well.' },
            day: { x: 33.8, y: 94.4, facing: 'left', greeting: 'I sweep here while the young man is out. He has paced a groove.' },
            night: { greeting: 'Night watch, all present! That is me.' },
          },
        },
        spot_sanctum_amparo: { hours: { evening: { greeting: 'I should be at the stove by now. The fish can wait a moment.' } } },
        spot_sanctum_nell: {
          hours: {
            morning: { greeting: 'One has to come early, or the best places are gone.' },
            night: { greeting: 'The market is open late tonight.' },
          },
        },
      },
    },
    people: [[80, 1.42], [98, 1.78]],
    camera: { near: 0.64, far: 0.66, wide: 1 },
    title: { top: 46, x: 30 },
  },
};
