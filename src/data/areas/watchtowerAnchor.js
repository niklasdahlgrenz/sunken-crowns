// The Anchor Terrace: a small balcony over the gorge, right across from the Sky-Anchor and its ruined keep. See ../areas.js.

const FAR = { haze: 0, shadow: false }; // far away: painted in the colors of the distance already

// =========================================================================
// THE SKY-ANCHOR
// =========================================================================
const HEART = [50.3, 17.6]; // the middle of the crystal, around which everything tilts
const RING = { ...FAR, rock: { angle: 0.035, at: HEART } };
const ANCHOR_LIGHT = [0.5, 0.95, 1];

/** Generous outlines along painted lines, `half` percent to every side: one box for each stretch between two points. */
function strokes(lines, half = 0.45) {
  return lines.flatMap((line) => line.slice(1).map(([x1, y1], i) => {
    const [x0, y0] = line[i];
    const long = Math.hypot(x1 - x0, (y1 - y0) / 1.78);
    const [right, down] = [((x1 - x0) / long) * half, ((y1 - y0) / long) * half];
    const [asideX, asideY] = [-down / 1.78, right * 1.78];
    return [
      [x0 - right + asideX, y0 - down + asideY], [x1 + right + asideX, y1 + down + asideY],
      [x1 + right - asideX, y1 + down - asideY], [x0 - right - asideX, y0 - down - asideY],
    ];
  }));
}

/** An outline, and the same a little to every side: everything within a few pixels of it. */
function around(outline, across = 0.5, down = 0.9) {
  const shifts = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
  return shifts.map(([right, below]) => outline.map(([x, y]) => [x + right * across, y + below * down]));
}

const BOLTS = {
  upperLeft: [
    [[42.5, 0], [43.3, 1.3], [44.1, 2.8], [44.4, 5], [44.4, 6.8], [45, 8.4], [46.4, 8.7], [47.3, 10], [47.8, 11.6], [48.5, 12.5]],
    [[44.3, 6.7], [43.3, 6.5], [42, 7.5], [40.8, 6.4], [40.3, 5], [39.4, 4]], [[40.8, 6.5], [38.7, 7.2]],
    [[44.5, 0], [44.3, 1.6], [44.8, 3.5], [44.5, 5.2]], [[46.3, 8.3], [46.3, 6], [47, 4.6], [47.1, 3.2]],
    [[46.4, 9.4], [46.5, 12], [47.2, 13.2], [48.1, 14.6]], [[46.8, 13], [45.8, 13.4]],
  ],
  upperRight: [
    [[57.1, 0], [56.2, 1.6], [55.3, 3.4], [55.6, 6], [55.4, 7.8], [54.3, 8.4], [53.6, 9.6], [53.2, 10.6], [52.4, 11.7]],
    [[55.8, 0], [55.6, 2.6]], [[55.8, 6], [56.9, 5.2], [57.5, 5.9], [58.5, 6.1], [59, 4.7], [59.6, 3.5], [60.7, 3.9], [61.8, 3]],
    [[54.1, 7.7], [53.4, 7.1], [52.8, 8.2], [52.1, 8.9]], [[53.5, 10.2], [53.7, 12], [54.2, 14.3], [53.9, 16], [53.1, 17.4]],
    [[53.7, 12.3], [53, 13.6]],
  ],
  lowerLeft: [
    [
      [48.4, 18.8], [47.6, 19], [46.8, 20.2], [46.4, 22.4], [46.3, 24.2], [45.2, 25.4], [44.7, 27], [44.4, 30], [43.2, 31], [42.3, 32],
      [42.2, 34], [41.9, 36],
    ],
    [[42.9, 31.4], [41.3, 30.8], [40.2, 32.2], [39.4, 33.8]], [[44.3, 30.4], [44.7, 32.6], [44.2, 34.8]],
    [[46.6, 22.5], [47.2, 23], [47.7, 24.3]],
  ],
  lowerRight: [
    [
      [52.3, 20], [52.6, 20.6], [53.2, 21.8], [54.2, 22], [55.2, 23.4], [55.4, 25.2], [56.1, 26.9], [57, 26.9], [57.5, 28.6], [57.8, 30.2],
      [57.5, 31.6], [57.5, 33], [58.1, 34.2],
    ],
    [[57, 26.8], [58.6, 26.4], [59.5, 27.9], [60.5, 28.8]], [[57.7, 31.8], [58.4, 33]], [[53.8, 22.2], [52.8, 22.8]],
  ],
};

/** Lightning that the painter caught in the act: it trembles at its loose end, and its light comes and goes. */
const bolt = (name, base, pin) => ({
  ...FAR, name, base, fine: true, flutter: { pin, amount: 0.16 }, glow: { color: ANCHOR_LIGHT, amount: 0.2 }, shape: strokes(BOLTS[name]),
});

const ANCHOR = [
  bolt('upperLeft', 62.8, 'top'),
  bolt('upperRight', 62.7, 'top'),
  bolt('lowerLeft', 62.6, 'right'),
  bolt('lowerRight', 62.5, 'left'),
  {
    ...RING, name: 'ringFront', base: 62.2, edge: 3, shape: [
      [
        [43.9, 20.2], [43.95, 19.5], [44.3, 18.7], [45, 17.9], [45.7, 17.3], [45.95, 17.2], [46, 17.9], [46.3, 18.4], [45.6, 18.9],
        [45.05, 19.4], [44.75, 20], [44.75, 20.6], [44.5, 21.1], [44.1, 20.8],
      ],
      [
        [46.3, 17], [47.4, 16.4], [49, 15.5], [50.5, 14.9], [52, 14.4], [53.4, 14.2], [53.4, 14.9], [53.5, 15.9], [52.2, 16.1], [50.6, 16.4],
        [49, 17], [47.6, 17.8], [46.7, 18.4], [46.4, 18.2],
      ],
      [
        [54, 15], [54.2, 14.2], [55.2, 14.3], [56.2, 14.8], [56.8, 15.6], [56.85, 16.6], [56.4, 17.6], [56.1, 17.9], [56.2, 17], [55.9, 16.3],
        [55.2, 15.9], [54, 15.8],
      ],
    ],
  },
  {
    ...FAR, name: 'crystal', base: 62, edge: 4, float: [0.5, 0.8], glow: { color: ANCHOR_LIGHT, amount: 0.22 },
    shape: [[50.3, 4.1], [52.2, 9.6], [52.25, 22.8], [50.3, 28.1], [48.35, 22.8], [48.3, 9.5]],
  },
  {
    // It passes behind the crystal, where nobody ever painted it.
    ...RING, name: 'ringBack', base: 61.9, edge: 3, shape: [
      [44.7, 20.2], [45.5, 20.6], [46.6, 20.5], [48.4, 20.4], [50.3, 20], [52.1, 19.3], [53.2, 18.6], [54.4, 17.9], [55.5, 17.2], [56.1, 16.5],
      [56.3, 17], [56.4, 17.7], [55.6, 18.6], [54.4, 19.5], [53, 20.3], [52.2, 20.6], [50.3, 21.4], [48.4, 21.9], [47, 22], [45.6, 21.8],
      [44.6, 21.3],
    ],
  },
  {
    ...FAR, name: 'ringLeft', base: 61.8, edge: 3, rock: { angle: -0.05, at: [50.3, 18] }, shape: [
      [
        [39.7, 19.9], [40, 19], [40.8, 17.6], [41.6, 16.5], [42.3, 15.8], [42.75, 16], [42.6, 16.9], [43, 17.8], [42.2, 18.3], [41.4, 19],
        [40.8, 19.9], [40.55, 20.9], [41.2, 21.7], [42.2, 22.2], [42.4, 23.6], [41.9, 23.8], [40.9, 23.4], [40.1, 22.3], [39.75, 21],
      ],
      [[43, 15.6], [43.5, 14.8], [44, 15], [43.85, 16.3], [43.5, 17.4], [42.95, 16.9]],
      [[42.7, 23.9], [43.1, 22.4], [43.9, 22.3], [44.7, 22.7], [44.8, 24.1], [43.5, 24.1]],
    ],
  },
  {
    ...FAR, name: 'ringRight', base: 61.7, edge: 3, rock: { angle: -0.05, at: [50.3, 18] }, shape: [
      [
        [57.5, 10.9], [57.8, 9.9], [59, 10], [60.2, 10.6], [61, 11.7], [61.35, 13], [61.3, 14.4], [60.8, 15.8], [59.8, 17.3], [58.7, 18.2],
        [57.9, 18.5], [57.8, 17.1], [59, 16.5], [59.9, 15.4], [60.5, 14.2], [60.3, 13.4], [59.6, 12.7], [58.7, 12.5], [58, 12.5],
        [57.9, 11.8],
      ],
      [[55.7, 10.8], [56.2, 10], [56.9, 10.1], [57, 10.8], [57.35, 11.6], [57.2, 12.5], [56.1, 12.5], [55.8, 11.6]],
      [[57.5, 14.6], [57.9, 14.2], [58.35, 14.9], [58.2, 15.7], [57.6, 15.3]],
    ],
  },
  ...[
    { name: 'shardHigh', float: [0.7, 0.7], shape: [[43.5, 9.9], [44, 10.1], [44.3, 11.2], [44.4, 12.6], [44.2, 13.4], [43.7, 13.2], [43.3, 12], [43.25, 10.9]] },
    { name: 'shardLow', float: [0.6, 0.5], shape: [[43.2, 26.5], [43.5, 25.7], [44.1, 25.9], [44.8, 27.4], [45, 28.6], [44.3, 28.7], [43.6, 27.9]] },
    { name: 'shardRight', float: [0.8, 0.6], shape: [[57.2, 20.2], [57.5, 21], [57.7, 22.1], [57.2, 24.2], [56.6, 25], [56.1, 24.5], [56, 22.6], [56.4, 21.3]] },
    { name: 'crumbRight', fine: true, float: [0.7, 1], shape: [[55, 19.8], [55.6, 20.4], [55.5, 21.6], [54.9, 22], [54.4, 21.2], [54.6, 20.2]] },
    { name: 'crumbLeft', fine: true, float: [0.5, 1.1], shape: [[41.9, 20.8], [42.4, 20], [43, 20.8], [42.7, 21.7], [42.1, 21.6]] },
    { name: 'crumbHigh', fine: true, float: [0.5, 0.9], shape: [[44.3, 15], [44.8, 14.3], [45.3, 15], [45.1, 15.9], [44.5, 15.9]] },
  ].map((shard) => ({ ...FAR, base: 61.6, edge: 2, ...shard })),
];

// What the painter's light has left on the clouds around it. It would drift away with them, so it goes, and the living
// light takes its place. The smallest splinters go as well.
const PAINTED_LIGHT = [
  [
    [46.6, 0], [54, 0], [54.4, 6], [54.6, 14], [54.6, 22], [53.6, 27], [52, 29.6], [50.3, 30.8], [48.6, 29.6], [47, 27], [46, 22], [46, 14],
    [46.2, 6],
  ],
  ...Object.values(BOLTS).flatMap((lines) => strokes(lines, 1.3)),
  ...ANCHOR.filter(({ name }) => /^(ring|shard|crumb)/.test(name)).flatMap(({ shape }) => (Array.isArray(shape[0][0]) ? shape : [shape])).flatMap((outline) => around(outline)),
  ...[[56.2, 29.8], [56, 31.8], [44.7, 35], [56, 36.5], [39.2, 39]].map(([x, y]) => [[x - 0.6, y - 1], [x + 0.6, y - 1], [x + 0.6, y + 1], [x - 0.6, y + 1]]),
];

// =========================================================================
// THE KEEP AND THE GORGE
// =========================================================================
const GORGE = [
  {
    ...FAR, name: 'keep', base: 61.5, edge: 5, shape: [
      [33.2, 61.6], [33.8, 59.6], [34.4, 58.3], [35, 58.2], [35.2, 52.2], [34.9, 51.5], [34.9, 50.2], [35.4, 49.8], [36.8, 49.9], [37.3, 50.2],
      [37.3, 51.5], [37.1, 52.4], [37.2, 53.2], [37.8, 52.9], [38, 52], [38.7, 51], [39.1, 50.8], [39.1, 47], [39, 45.4], [39.2, 44.7], [39.7, 44.8],
      [40, 44.3], [40.4, 44.4], [40.5, 45], [41.4, 45.1], [41.6, 44.6], [41.95, 44.6], [41.95, 47.2], [42.6, 47.8], [43.3, 47.1], [43.6, 46.3],
      [44, 46.4], [44.3, 45.7], [45, 45], [45.7, 44.4], [45.9, 42], [46, 38.5], [46, 37], [45.7, 35.4], [45.8, 34.9], [46.1, 34.7], [46.2, 30],
      [46.25, 25.7], [46.8, 25.6], [47.2, 27], [47.8, 28], [48.1, 28.8], [49, 29.4], [49.8, 30], [49.9, 31], [50.3, 31.5], [50.8, 31.1],
      [51.2, 30], [52, 29.2], [52.9, 28], [53.2, 27], [53.2, 26.1], [53.7, 25], [54.1, 24.6], [54.3, 24.8], [54.35, 30], [54.4, 34.7],
      [54.8, 35], [54.75, 35.6], [54.4, 37], [54.35, 41.5], [54.7, 42.3], [55.1, 42.9], [55.4, 43.5], [56, 43.8], [56.8, 44.3], [57.5, 44.6],
      [57.8, 44.1], [57.75, 42.4], [58, 41.8], [59.1, 41.9], [59.15, 42.4], [59.2, 47.6], [60, 48.5], [60.4, 49], [60.5, 47.6], [61, 47.3],
      [61.3, 47.8], [61.6, 47.8], [61.7, 53], [62.7, 53.3], [62.7, 52.4], [62.1, 51.6], [62.1, 50.6], [62.6, 50.4], [63.8, 50.5], [63.95, 50.9],
      [63.9, 51.9], [63.7, 52.8], [63.9, 57], [64.4, 56.9], [64.8, 58.4], [65.3, 60], [65, 61.6], [62, 62.4], [58, 62.9], [52, 63.4], [48, 63.8],
      [46.6, 63.2], [46.4, 62], [44.8, 62], [40, 62.4], [36, 62.4],
    ],
    holes: [
      [[42.8, 51.6], [42.8, 50], [43.1, 49.2], [43.4, 49.8], [43.45, 51.6]],
      [[44.45, 52.4], [44.45, 49.8], [44.8, 48.6], [45.15, 49.6], [45.15, 52]],
      [[56.6, 50.6], [56.7, 49], [57.1, 47.9], [57.5, 48.8], [57.6, 51.6]],
      [[59.4, 52.8], [59.4, 51], [59.8, 49.9], [60.25, 51], [60.35, 52.8]],
    ],
  },
  {
    // The near half of the island. It stands exactly where the cliff of the land stands, whose edge ends behind it.
    ...FAR, name: 'islandRight', base: 64.6, edge: 2, shape: [
      [46.4, 62.1], [45.4, 63.1], [44, 65], [44.15, 66.5], [44.25, 70], [44.4, 73], [44.4, 88], [48.6, 88], [50, 85.4], [53, 84.4], [57, 82.4],
      [61, 81.2], [67, 79], [67, 74], [66, 70], [65.7, 66],
      [65.6, 62], [65.5, 60.1], [62, 60.8], [58, 61.3], [52, 61.8], [48, 62.2],
    ],
  },
  {
    ...FAR, name: 'leftTrees', base: 62, edge: 5, sway: 0.25, shape: [
      [0, 53.8], [0.8, 52.5], [1.7, 53], [2.2, 54.8], [3, 53.6], [4, 52.6], [5.2, 53.4], [5.7, 55.5], [6.6, 55.8], [7, 57.6], [7.8, 56.5],
      [9, 55.6], [9.9, 56.6], [10.4, 58.6], [11.2, 59.5], [12, 59.4], [12.6, 58], [13.8, 57], [15.2, 56.1], [16, 57.4], [16.4, 59], [17.2, 59.2],
      [17.8, 57.9], [18.8, 57.7], [19.5, 59], [19.8, 61.2], [18, 62.4], [15, 62.6], [12, 61.6], [10, 60.8], [5, 60.6], [0, 60.6],
    ],
  },
  {
    ...FAR, name: 'bankBush', base: 68.6, edge: 3, sway: 0.2,
    shape: [[5.9, 67.8], [6.3, 66], [7.3, 65], [8.4, 65.8], [9, 67.2], [9.3, 68.2], [8, 68.8], [6.4, 68.6]],
  },
  {
    ...FAR, name: 'rightCliff', base: 48, edge: 4, shape: [
      [100, 28.8], [98, 29], [96.5, 29.8], [94, 29.4], [93.3, 29.4], [92.3, 30.4], [91.3, 32], [90.3, 33.8], [90, 36], [89.8, 40], [89.7, 44.5],
      [88.4, 45.8], [87.8, 47.5], [87.3, 51], [86.9, 54.5], [86.2, 57.6], [86, 60], [86.4, 63], [86.4, 80], [100, 80],
    ],
  },
  {
    ...FAR, name: 'bushes', base: 74, edge: 4, sway: 0.3, shape: [
      [90, 64.6], [90.7, 63.2], [90.5, 61.3], [91.2, 60.7], [92.4, 61.8], [92.4, 60.4], [93.2, 59.2], [93.7, 57.4], [95, 56.7], [95.8, 55.7],
      [96.7, 56.6], [97, 57.4], [97.5, 56], [98.2, 55.1], [99, 56.2], [100, 56.4], [100, 81], [90.2, 81],
    ],
  },
  // Mountains and fields. In truth they are much further away, but then too much of what the keep hides would come out.
  {
    ...FAR, name: 'farLeft', base: 40, edge: 4, shape: [
      [0, 45.6], [3, 44.9], [5.6, 43], [7.1, 43.7], [8.9, 46.3], [11.9, 48.7], [14.9, 52.2], [17.9, 51.2], [20.1, 50.3], [22.3, 52.6], [24.9, 54.9],
      [26.8, 54], [29, 53.3], [31.3, 54.2], [34.6, 55.6], [40, 56], [40, 61.4], [20, 61.2], [0, 60.8],
    ],
  },
  {
    ...FAR, name: 'farRight', base: 40.1, edge: 4, shape: [
      [58, 58], [62, 57], [64, 56.4], [65.3, 55], [67, 54], [68.6, 53], [70, 54.2], [71.5, 55.4], [73.5, 55.6], [75.5, 54.8], [77, 55.5], [79, 56], [81.5, 55.6],
      [83, 54.6], [84.4, 52.8], [85.9, 51.7], [87.3, 52.4], [90, 54], [100, 54], [100, 80], [58, 80],
    ],
  },
];

// =========================================================================
// THE TERRACE
// =========================================================================
const TERRACE = [
  {
    name: 'railing', base: 80, edge: 4,
    foot: [
      [49.9, 90], [51, 88.6], [53.5, 87.2], [56, 85.9], [58, 84.8], [60.5, 83.6], [62, 83], [64, 82.2], [66, 81], [69, 80], [72, 79.6], [76, 79.5],
      [80, 79.9], [84, 80.4], [88, 81.2], [92, 82.4], [96, 83.6], [100, 84.2], [108, 84.2],
    ],
    shape: [
      [47, 84.4], [48.6, 83.5], [50, 83.4], [51.1, 82.4], [51.2, 81.4], [51.8, 80.7], [52, 76.3], [53.4, 75.5], [54.8, 76.6], [55, 80.2],
      [55.5, 81.3], [56, 80.3], [57.8, 80], [58.3, 78.8], [58.6, 76], [59.5, 75], [60.3, 75.5], [60.4, 77.6], [60.8, 78.8], [61, 77.5], [61.7, 76.3],
      [61.2, 74.2], [61.5, 72], [61.4, 71], [60.9, 70.2], [60.7, 69.4], [59.8, 68.6], [59.7, 66.6], [60.2, 66], [62, 65.6], [66, 64.8],
      [68, 64.4], [72, 64], [78, 63.7], [84, 63.8], [88, 64.2], [92, 64.7], [96, 65.3], [100, 65.8], [100, 84.2], [98, 84], [96, 83.6],
      [92, 82.4], [88, 81.2], [84, 80.4], [80, 79.9], [76, 79.5], [72, 79.6], [69, 80], [66, 81], [64, 82.2], [62, 83], [60.5, 83.6],
      [58, 84.8], [56, 85.9], [53.5, 87.2], [51, 88.6], [49.9, 90],
    ],
    holes: [
      [
        [64.1, 69.4], [65.1, 69.1], [65.2, 69.7], [65.6, 70.4], [65.7, 71.5], [65.4, 73.5], [65.5, 75.2], [65.8, 76], [65.3, 76.9], [64.1, 77.6],
        [63.4, 77], [63.7, 76], [63.9, 74], [63.5, 72], [63.7, 71], [64, 70.6],
      ],
      [
        [68.5, 68.4], [69.3, 68.4], [69.6, 69.4], [69.95, 70.2], [69.9, 71.8], [69.7, 73.4], [69.8, 75], [69.7, 75.9], [68.3, 76], [67.85, 75.7],
        [68, 74.9], [68.1, 73.3], [67.85, 71.5], [67.85, 70.3], [68.3, 69.5],
      ],
      [
        [72.4, 68.1], [73.4, 68], [73.6, 69.4], [73.9, 70.3], [73.7, 71.8], [73.4, 73.5], [73.6, 75], [73.5, 75.7], [72.3, 75.8], [72, 75.2],
        [72, 74.3], [72.1, 73], [71.9, 71.6], [71.9, 70.1], [72.3, 69.4],
      ],
      [
        [75.9, 67.9], [77.1, 67.8], [77.2, 68.8], [77.6, 69.8], [77.4, 71.5], [77.1, 73.3], [77.2, 74.8], [77.3, 75.6], [75.9, 75.6], [75.4, 74.6],
        [75.6, 72.8], [75.3, 70.8], [75.4, 69.8], [75.7, 69],
      ],
      [
        [79.5, 67.8], [80.9, 67.9], [80.95, 69], [81.3, 70], [81.2, 71.6], [80.9, 73.2], [81, 74.8], [81, 75.8], [79.5, 75.7], [79, 74.7],
        [79.2, 73], [79.05, 71.5], [78.95, 69.9], [79.1, 69],
      ],
      [
        [83.2, 68], [84.6, 68], [84.7, 69.2], [85, 70.2], [84.9, 71.8], [84.6, 73.4], [84.8, 75], [84.8, 76.2], [83.3, 76], [82.8, 75],
        [83, 73.2], [82.8, 71.6], [82.7, 70], [82.9, 69],
      ],
      [
        [86.9, 68.2], [88.3, 68.2], [88.4, 69.4], [88.8, 70.4], [88.7, 72], [88.4, 74], [88.6, 75.4], [88.3, 76.8], [87, 76.5], [86.6, 75.2],
        [86.7, 73.5], [86.6, 72], [86.4, 70], [86.6, 69.3],
      ],
      [
        [90.8, 69.2], [92.5, 69.4], [92.6, 70.4], [92.9, 71.6], [92.8, 73], [92.5, 75], [92.7, 76.6], [92.4, 78], [90.8, 77.4], [90.4, 75.8],
        [90.5, 74], [90.2, 72.2], [90.1, 70.7], [90.4, 69.8],
      ],
      [
        [94.7, 69.6], [96.6, 69.8], [96.6, 71], [97, 72], [96.9, 73.6], [96.6, 75.4], [96.8, 77], [96.4, 79], [94.8, 78.3], [94.4, 76.6],
        [94.5, 75], [94.2, 73], [94.1, 71.3], [94.5, 70.6],
      ],
      [[98.9, 70], [100, 70.6], [100, 79.8], [99, 79], [98.6, 77], [98.7, 75.5], [98.4, 73.6], [98.4, 72.2], [98.6, 71.4]],
    ],
  },
  {
    name: 'warmStone', base: 90, edge: 5, shadow: false, shape: [
      [40.1, 87.2], [40.6, 86], [42.4, 84.8], [43.8, 84.6], [45.6, 83.3], [47.3, 84.3], [49.5, 86], [50, 87.5], [49.95, 90.2], [48.8, 89.9],
      [48.3, 89.5], [45.5, 91.4], [45.3, 94.3], [44, 95.3], [42.7, 94.6], [40.2, 92.5],
    ],
  },
  {
    // What has broken off the terrace; the tops of the stones lie as high as its paving, so nobody ever stands behind them.
    name: 'brokenEdge', base: 90.5, edge: 4, shadow: false, shape: [
      [34.9, 100], [36.5, 97.6], [37.3, 95.8], [38.9, 95.2], [40.3, 92.5], [42.6, 94.6], [44, 95.3], [45.3, 94.3], [45.5, 91.4], [48.3, 89.5],
      [51.6, 91.8], [49.1, 94], [51, 95.5], [53, 97.3], [53.2, 100],
    ],
  },
];

const GREAT_FALL = [
  [12, 70.5], [12.2, 69], [13.5, 68.2], [14.8, 68.4], [15, 71], [16, 75.6], [16.7, 77.4], [16.7, 72], [16.4, 69.2], [17.2, 67.8], [18.3, 67.8],
  [19, 69.8], [19.6, 73], [20.3, 79], [21, 86], [21.4, 92], [20.5, 97], [13, 98], [12.8, 90], [12.9, 84], [12.5, 77], [12.1, 73],
];
const KEEP_FALL = [
  [41, 66.8], [41.9, 64.9], [43.7, 64.8], [43.9, 66.5], [43.8, 72], [43.7, 84], [40, 85], [40.1, 78], [40.4, 72],
];

/** The pale rim that the evening paints along the right side of the ruin. Left in the sky it would stay behind as a ghost of the walls. */
const KEEP_RIM = [
  [54.2, 33], [56, 40.6], [60.6, 40], [62, 45], [65, 48], [65.6, 53], [64.6, 55.6], [58, 56], [54.6, 46],
];

// =========================================================================
// THE AREA
// =========================================================================
const cleared = (chapterId) => (campaign) => campaign.completedChapters.includes(chapterId);
const not = (condition) => (campaign) => !condition(campaign);
const both = (first, second) => (campaign) => first(campaign) && second(campaign);
const hasFound = (secretId) => (campaign) => campaign.world.discoveredSecrets.includes(secretId);
const isHour = (...hours) => (campaign) => hours.includes(campaign.world.hour);

/** The newest thing there is to say: `news` are [condition, words], the latest first; `otherwise` is for before. */
const tell = (news, otherwise) => (campaign) => news.find(([isTrue]) => isTrue(campaign))?.[1] ?? otherwise;

export const WATCHTOWER_ANCHOR = {
  id: 'watchtower_anchor',
  cityId: 'watchtower_outpost',
  name: 'Anchor Terrace',
  subtitle: 'Where Soldiers Come to Be Alone',
  summary: 'A small balcony across from the Sky-Anchor. Everybody comes here to be alone, so it is usually full.',
  music: 'bond_camp',
  skyGradient: 'linear-gradient(180deg, #5b4a63 0%, #b0716a 55%, #f0b070 100%)',
  plan: { x: 23, y: 27 },
  paths: [
    {
      // The view is the last thing the cutscene of Chapter II shows, so nobody sees it before.
      to: 'watchtower_outpost', here: { x: 95, y: 93.4 }, there: { x: 9.2, y: 48.8 }, when: cleared(2),
      lockText: 'Malrik’s siphon cables fill the whole archway. Clear Chapter II (The Weeping Watchtower) to get through.',
    },
  ],
  hours: {
    painted: 'evening',
    sky: [0.45, 0.68, 0.98],
    nightSky: { moon: [27, 25, 5], stars: { area: [0, 0, 100, 34], amount: 70, shooting: [14, 32] } },
    night: { skyHigh: [0.34, 0.46, 0.66], rim: [0.12, 0.17, 0.26], beams: null },
  },
  spots: [
    { id: 'spot_anchor_rest', kind: 'rest', name: 'The Warm Stone', role: 'Rest for Free', icon: '🪨', x: 56.4, y: 95.8 },
    {
      id: 'spot_anchor_birk',
      kind: 'npc',
      name: 'Recruit Birk',
      role: 'Writing Home',
      spriteKey: 'pell',
      x: 66,
      y: 83.8,
      facing: 'left',
      getDialogue: tell([
        [cleared(10), '“She came to see it for herself! She looked at the Anchor for a whole hour. Then she said: ‘The view is nice.’”'],
        [cleared(7), '“Mother asks whether it is dangerous here. Falconer, how do you spell ‘hardly’?”'],
        [cleared(5), '“I wrote to Mother about the Anchor and about the stew. She sent two full pages back. Both are about the stew.”'],
      ], '“‘Dear Mother, the view is nice.’ That is all I have so far. I have been up here since lunch.”'),
    },
    {
      id: 'spot_anchor_mother',
      kind: 'npc',
      name: 'Birk’s Mother',
      role: 'Brought Her Own Stew',
      spriteKey: 'oriel',
      x: 60.8,
      y: 90.8,
      facing: 'right',
      isHiddenUntil: cleared(10),
      getDialogue: () => '“Half a year, and all he wrote me about this were four words. They were the right four, I will give him that.”',
    },
    {
      id: 'spot_anchor_halvar',
      kind: 'npc',
      name: 'Old Halvar',
      role: 'Thirty Years of Evenings',
      spriteKey: 'mist_bram',
      x: 78.6,
      y: 82.6,
      facing: 'left',
      getDialogue: tell([
        [cleared(10), '“It was never a wasp! Garrick came up here with two bowls of soup and said: ‘You could have come down, you know.’”'],
        [
          hasFound('secret_anchor_note'),
          '“It even says so on the railing? I have had my elbow on it for thirty years! Falconer, what does one wear to soup?”',
        ],
        [cleared(7), '“He waved back yesterday! Or there was a wasp. With Garrick, it is hard to tell.”'],
      ], '“See the gate below the crystal? Garrick sweeps there every evening. Thirty years I have waved to him. He is shy.”'),
    },
    {
      id: 'spot_anchor_rolf',
      kind: 'npc',
      name: 'Rolf',
      role: 'Listens to the Crack',
      spriteKey: 'torin',
      x: 91,
      y: 85.2,
      facing: 'left',
      getDialogue: tell([
        [cleared(10), '“I oil the big gate over there now. Garrick says that a man who can turn a winch can also turn up at six.”'],
        [cleared(7), '“They all knew! For weeks I felt guilty in secret, and the whole garrison was just being polite.”'],
        [cleared(5), '“I turned the third winch for Malrik. There, I have said it. Garrick only asked how many sugars I take.”'],
      ], '“I come to listen to the crack. It hums lower than last week, and that is good. Please do not ask how I know.”'),
    },
    {
      id: 'spot_anchor_view',
      kind: 'examine',
      name: 'The Sky-Anchor',
      role: 'The Best Place at the Railing',
      icon: '💎',
      x: 72.4,
      y: 82.4,
      examineLines: tell([
        [cleared(10), [
          'The crack is still there. It sings through it now.',
          'I used to think that getting well means losing your cracks. Look at it, Haribon.',
        ]],
        [cleared(7), [
          'All the Anchors answer each other now. This one always starts. It must be the eldest.',
          'It has caught two of its broken rings, and it holds them. Nobody told it that they were broken.',
        ]],
      ], [
        'From the yard, you only see it shine. From here, you also see the crack.',
        'When the rings tilt, it hums, and Haribon tucks his head under his wing. Easy, big one. It is only healing.',
      ]),
    },
    {
      id: 'spot_anchor_falls',
      kind: 'examine',
      name: 'Gap in the Railing',
      role: 'Please Do Not Lean',
      icon: '🌊',
      x: 59.4,
      y: 86.2,
      examineLines: [
        'The keep has a river in its cellar, and the river leaves by the front gate, like everybody else.',
        'They named this place the Weeping Watchtower. From up here, the weeping sounds a lot like applause.',
      ],
    },
    {
      id: 'spot_anchor_names',
      kind: 'examine',
      name: 'Names in the Railing',
      role: 'Cut with Many Knives',
      icon: '🔪',
      x: 84.8,
      y: 83.6,
      examineLines: tell([
        [hasFound('secret_anchor_note'), [
          '“Look in the stump, stubborn man. G.” And below it, brand-new and very crooked: “I have now. H.”',
          '“I was alone here. Ansa.” “Me too.” “Me too.” “Me too.” It goes on around the corner.',
        ]],
      ], [
        '“I was alone here. Ansa.” And below it: “Me too.” “Me too.” “Me too.” It goes on around the corner.',
        'The oldest one says: “Look in the stump, stubborn man. G.” I wonder whether he ever did.',
      ]),
    },
    {
      id: 'spot_anchor_heels',
      kind: 'examine',
      name: 'Two Heel Marks',
      role: 'A Quick Departure',
      icon: '👢',
      x: 81,
      y: 95.2,
      examineLines: [
        'This is where Lucian took off that day. Two heel marks, a thumb deep, and then nothing but air.',
        'Somebody has written next to them, in chalk: “Do not try this.” And below it, smaller: “Tried it.”',
      ],
    },
    {
      id: 'spot_anchor_circle',
      kind: 'examine',
      name: 'Clean Circle',
      role: 'Not a Speck of Dust',
      icon: '🏮',
      x: 67.4,
      y: 93.2,
      examineLines: tell([
        [cleared(10), [
          'Elowen says that the circle will wear off in a year or two. The sergeant has asked her for ten.',
          'Somebody has put a small lantern in it. It is not magic. It is only lit, every evening.',
        ]],
      ], [
        'Elowen’s lantern stood here while the crystal cracked. The dust still keeps its distance.',
        'Everybody up here walks around the circle. Nobody ever told them to.',
      ]),
    },
  ],
  secrets: [
    {
      id: 'secret_anchor_jar',
      name: 'Crooked Stone',
      x: 87.6,
      y: 97.4,
      hint: 'One paving stone lies a little crooked, and it smells faintly of ginger…',
      discoveryTitle: 'The Sergeant’s Ginger Jar!',
      discoveryText: 'Three ginger drops, Gold, two Sky-Shards and a slip of paper: “Whoever finds this jar was never here either.” Tala takes the Gold, and leaves her last honey cake.',
      rewards: { gold: 80, shards: 2, rep: 25 },
    },
    {
      id: 'secret_anchor_note',
      name: 'Stump of the Railing',
      x: 54.4,
      y: 88.2,
      hint: 'The broken post has a hollow, just wide enough for a hand…',
      discoveryTitle: 'Thirty Years Late!',
      discoveryText: 'A note, as soft as cloth by now: “Come down for soup some evening. G.” It is wrapped around Gold and two Sky-Shards, “for the bread.” Somebody at the railing should hear about this.',
      rewards: { gold: 90, shards: 2, rep: 35 },
    },
  ],
  people: [
    {
      id: 'tf_anchor_dunstan',
      name: 'Sergeant Dunstan',
      role: 'Inspecting the Horizon',
      spriteKey: 'obs_wick',
      speed: 3.6,
      hours: { morning: null },
      bye: 'Roll call. Forty recruits, and forty excuses.',
      route: [{ x: 96, y: 86.8, wait: 10 }, { x: 74.8, y: 96.8, wait: 5 }],
      lines: [
        {
          text: 'I told my recruits about this place at last. They knew. They keep people off the stairs for me.',
          when: cleared(10),
        },
        {
          text: 'Ashen Ridge is quiet now. I wish that somebody would do the same for this terrace.',
          when: both(cleared(5), not(cleared(10))),
        },
        {
          text: 'Forty recruits think that I am inspecting the horizon. It is still there. I checked twice.',
          when: not(cleared(5)),
        },
        { text: 'So many stars, and not one of them belongs to a general. I like the night shift.', when: isHour('night') },
        { text: 'You did not see me here, and I did not see you. That is how this terrace works.' },
        { text: 'Ten minutes of silence, that is all I ask. This is my fourth try today.' },
        { text: 'It is the only spot in the garrison where nobody salutes. So please do not start.' },
      ],
    },
  ],
  // Lucian and Elowen wait down in the yard and never walk along up here: the heel marks and the circle speak for them.
  banter: [
    { id: 'bt_anchor_tala', speakerId: 'tala', text: 'The last time I looked up here, it screamed. Now it hums. Sit down a moment, Haribon. Listen.', when: not(cleared(10)) },
    { id: 'bt_anchor_tala_dawn', speakerId: 'tala', text: 'They all come here to be alone, and then they move over and make room. I like this place best.', when: cleared(10) },
    { id: 'bt_anchor_kaelen', speakerId: 'kaelen', text: 'When Lucian jumped from here, I stood down at the bridge and said “Wait.” He was past me already.', when: not(cleared(7)) },
    { id: 'bt_anchor_kaelen_after', speakerId: 'kaelen', text: 'I came up here to be alone once. I went back down with three new friends and a cold.', when: cleared(7) },
    { id: 'bt_anchor_astrid', speakerId: 'astrid', text: 'Not one of them has saluted. Good. A soldier needs one place where the shoulders come down.' },
    { id: 'bt_anchor_corvus', speakerId: 'corvus', text: 'It hums a little flat, you know. No, do not tell it. It has had a very hard year.', when: not(cleared(10)) },
    { id: 'bt_anchor_corvus_after', speakerId: 'corvus', text: 'Perfect pitch! And I had a whole lecture ready about the flat note. What a lovely waste.', when: cleared(10) },
    { id: 'bt_anchor_vaan', speakerId: 'vaan', text: 'I could fix that ring. Two bolts, one wrench, a ladder. All right, a really, really long ladder.', when: not(cleared(10)) },
    { id: 'bt_anchor_vaan_after', speakerId: 'vaan', text: 'It fixed itself, and I had just found a ladder! No, I am happy for it. I am. Anybody need a ladder?', when: cleared(10) },
    { id: 'bt_anchor_dorian', speakerId: 'dorian', text: 'I bet the sergeant ten gold that he cannot keep quiet for a minute. He said “Done!” and lost.' },
  ],
  layout: {
    image: './assets/areas/watchtower_anchor.jpg',
    spawn: { x: 92.4, y: 92.6, facing: 'left' },
    ground: [[
      [53.4, 88.4], [57, 86.4], [62, 83.8], [66, 82.2], [70, 81.2], [76, 80.8], [82, 81.3], [88, 82.6], [93, 84], [97, 85.2], [99.4, 85.8],
      [99.4, 98.6], [56.6, 98.6], [54.6, 94],
    ]],
    holes: [],
    covers: [],
    shade: '38, 26, 48',
    sky: { birds: 3, eagle: false, y: [10, 34] },
    glows: [{ x: 50.3, y: 16, r: 12, color: 'rgba(120, 236, 255, 0.35)' }],
    lamps: [],
    fires: [],
    emitters: [{ kind: 'mote', area: [40, 5, 100, 90], colors: ['#9df1ff', '#ffe0b0'] }],
  },
  scene: {
    ground: [
      [-8, 59.4], [0, 59.4], [20, 59.4], [33, 59.6], [40, 60.6], [46, 61.4], [46, 83], [50, 84], [56, 82.6], [62, 80.4], [70, 78.4],
      [78, 78], [86, 79], [94, 81], [100, 82.6], [108, 82.6], [108, 108], [-8, 108],
    ],
    rim: [
      [-8, 73], [0, 73.4], [6, 73.6], [8, 71.6], [11.9, 71], [12.3, 69.4], [14, 68.4], [17.5, 67], [19, 67.4], [21.5, 66.8], [24.6, 64.4], [26.5, 62.2],
      [33, 62.8], [36, 64.4], [40, 65], [45.9, 64.6], [47.8, 108], [108, 108],
    ],
    things: [...TERRACE, ...GORGE, ...ANCHOR],
    waters: [
      { flow: [2.6, 0.7], speed: 0.24, glint: 0.7, shape: [[0, 62], [3, 62.2], [8, 63.4], [12, 64], [12.6, 65.4], [16, 66.6], [17.6, 67.4], [13.6, 68], [11.6, 69], [9.6, 67.6], [8.6, 65.8], [6.4, 64.8], [3, 64.2], [0, 64]] },
      { flow: [0.35, 6.5], speed: 0.7, glint: 0.7, shape: GREAT_FALL },
      { flow: [-0.1, 5.4], speed: 0.7, glint: 0.7, shape: KEEP_FALL },
      { flow: [0.05, 3], speed: 0.6, glint: 0.4, shape: [[28.1, 61.4], [29.3, 61.6], [29.8, 63], [30.1, 70], [30.2, 75], [28.7, 75], [28.5, 68], [28.3, 64]] },
      { flow: [-0.15, 3.6], speed: 0.6, glint: 0.4, shape: [[33.2, 71], [33.7, 74], [33.6, 82], [33.2, 92], [32, 92], [32.4, 84], [32.7, 77]] },
    ],
    // The keep stands for itself; it is here so that clouds are painted behind all of it, wherever the camera goes.
    erase: [...PAINTED_LIGHT, GORGE.find(({ name }) => name === 'keep').shape, KEEP_RIM],
    // One patch from both sides: two would meet in a straight line, which shows beside the keep in every conversation.
    patches: [
      { at: [[33, 20], [67, 20], [67, 60], [33, 60]], from: [[14, 22], [86, 18], [86, 50], [80, 53], [66, 51], [38, 48], [28, 51], [18, 48]] },
      // Where the lower right bolt was painted, only the clouds right beside it fit.
      { at: [[55, 23], [62, 23], [62, 36], [55, 36]], from: [[55, 26], [60, 24], [70, 26], [70, 40], [57, 41], [55, 37]] },
    ],
    // Beside the keep the patches meet in edges, so the clouds from the left of it stand there once more in one piece.
    clouds: [{ at: [[47, 24], [62, 23], [64.6, 28], [64.8, 44], [66.2, 51.5], [47, 51.5]], from: [-29, -7], soft: 3 }],
    sky: { line: 45, drift: [0.012, -0.001], haze: 0 },
    mist: [
      { x: 8, y: 96, size: 20, base: 75, dense: 0.6 },
      { x: 20, y: 101, size: 22, base: 76, dense: 0.7 },
      { x: 32, y: 95, size: 18, base: 75, dense: 0.5 },
      { x: 42, y: 90, size: 14, base: 75, dense: 0.6 },
      { x: 56, y: 82, size: 15, base: 70, dense: 0.45 },
      { x: 78, y: 76, size: 16, base: 60, dense: 0.4 },
      { x: 91, y: 62, size: 13, base: 60, dense: 0.35 },
    ],
    windows: [
      { x: 50.3, y: 16, w: 3, h: 20, base: 62.05, kind: 'crystal', glow: 0.9, reach: 14, shine: 80 },
      // Garrick’s lantern in the gate, and his window.
      { x: 46.05, y: 59.4, w: 1.6, h: 4.6, base: 61.55, late: true, glow: 0.8 },
      { x: 53.85, y: 47.8, w: 0.45, h: 1.3, base: 61.55, late: true },
    ],
    air: {
      wind: 0.8, dust: [0.9, 0.78, 0.62],
      spray: [
        { x: 17.4, y: 97, w: 10, base: 76, size: 1.3, amount: 18, color: [0.9, 0.88, 0.94] },
        { x: 41.8, y: 87, w: 5, base: 75, size: 0.9, amount: 12, color: [0.9, 0.88, 0.94] },
        { x: 32.6, y: 93, w: 3, base: 70, size: 0.7, amount: 8, color: [0.9, 0.86, 0.92] },
        { x: 29.4, y: 75, w: 3, base: 66, size: 0.6, amount: 7, color: [0.94, 0.86, 0.88] },
      ],
      sparkles: { x: 50.3, y: 16, w: 9, h: 24, base: 62.1, amount: 22, color: [0.62, 0.97, 1] },
      lightning: {
        places: [[50, 8, 13], [43, 14, 11], [58, 13, 11], [44, 30, 10], [57, 28, 10]], every: [4, 9], color: [0.4, 0.95, 1.1], byDay: 0.3,
      },
      motes: [
        { kind: 'mote', area: [42, 60, 100, 98], amount: 16, colors: [[0.62, 0.95, 1], [1, 0.86, 0.6]] },
        { kind: 'firefly', area: [88, 70, 100, 90], amount: 6 },
      ],
      birds: { count: 5, x: 26, y: [16, 34], color: [0.42, 0.3, 0.38], size: 0.8 },
    },
    life: {
      ways: { stairs: [[97.4, 92.4], [110, 92.4]] },
      regulars: {
        spot_anchor_birk: { hours: { morning: { greeting: 'Is it morning already? I only wanted to find one more word.' } } },
        spot_anchor_halvar: { hours: { night: { greeting: 'There, Garrick has lit his lantern. At night I always wave twice.' } } },
      },
    },
    evening: {
      sun: [1.05, 0.84, 0.68], shade: [0.6, 0.52, 0.74], shadow: [0.16, 0.1, 0.24, 0.42], cast: [0.4, 0.6],
      from: [44, 50], warm: [1.05, 1, 0.94], cool: [0.95, 0.96, 1.05], haze: [0.84, 0.68, 0.7],
      mist: [[0.92, 0.84, 0.86], [0.66, 0.62, 0.74]], bloom: 0.8, vignette: 0.3, grain: 0.5, blur: 0.5,
    },
    people: [[80, 1.85], [90, 2], [100, 2.15]],
    camera: { near: 0.62, far: 0.62, wide: 1 },
    title: { top: 9, x: 19 }, // beside the crystal
  },
};
