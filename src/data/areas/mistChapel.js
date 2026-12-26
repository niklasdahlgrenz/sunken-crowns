// The Drowned Chapel: the sunken nave below Mist-Hollow, where a queen wept for three hundred years. See ../areas.js.

import { HOME_AT_NIGHT } from '../routines.js';

const FAR = { haze: 0, shadow: false }; // the painting has put the mist over what is far away already

/** `count` points on an ellipse of the painting around [x, y]. */
function ellipse([x, y], wide, high, count = 20) {
  return Array.from({ length: count }, (_, i) => {
    const turn = (i / count) * Math.PI * 2;
    return [x + Math.sin(turn) * wide, y - Math.cos(turn) * high];
  });
}

// =========================================================================
// WALLS AND PILLARS
// =========================================================================
// Where the water ends at the far side of the nave, from left to right.
const FAR_SHORE = [[0, 59.8], [62, 57.2], [100, 57.4]];

// Where one sees out: the glass of the high windows and the hole in the wall. NAVE is cut out there, so that the painted sky
// lies far behind it and has the light of the hour. Every edge follows the ink, a hair inside of it.
const OPEN_AIR = [
  // The hole in the wall, with the moon in its corner.
  [[52.08, 0], [52.08, 6.8], [52.7, 7.3], [53.2, 8.05], [53, 8.6], [52.85, 9.6], [52.9, 10.4], [53.38, 11.3], [53.4, 12.6],
    [53.82, 12.95], [54.15, 13.6], [54.32, 14.5], [54.75, 15.35], [55.15, 15.5], [55.35, 14.9], [55.62, 14.3], [55.55, 13.4], [56, 12.6],
    [56, 11.8], [56.6, 11.3], [56.58, 8.1], [56.66, 7.1], [56.5, 5.7], [56.58, 4.2], [56.74, 2.8], [56.58, 1.7], [56.66, 0]],
  // From left to right, each a rose above two lancets.
  [[62.35, 1.8], [62.76, 2], [62.88, 1.05], [63.08, 1], [63.28, 1.5], [63.24, 2.45], [63.45, 2.55], [63.63, 3.1], [63.6, 3.6],
    [63.55, 4.1], [63.6, 4.5], [63.42, 5.1], [63.05, 5], [62.7, 4.2], [62.66, 3.45], [62.36, 2.9]],
  [[61.95, 4.25], [62.24, 4.95], [62.3, 6.2], [62.58, 6.45], [62.67, 8.4], [62.66, 15.7], [61.28, 14.3], [61.3, 8], [61.34, 5.95],
    [61.57, 4.95], [61.75, 4.5]],
  [[63.62, 6.15], [63.82, 6.6], [63.9, 7.2], [63.98, 8.6], [63.98, 16.85], [63.12, 16.15], [63.12, 9.6], [63.28, 7.5], [63.42, 6.9]],
  [[68.22, 7.85], [68.5, 8.05], [68.6, 8.6], [68.82, 9.1], [68.72, 9.9], [68.5, 10.5], [68.3, 10.3], [68.05, 9.6], [67.92, 8.9], [68, 8.2]],
  [[67.74, 10.7], [67.9, 11.3], [68.03, 12.6], [68.06, 20.5], [67.32, 19.8], [67.32, 14.5], [67.44, 13.1], [67.5, 11.8]],
  [[68.66, 12.3], [68.8, 13.5], [68.83, 15], [68.83, 21.4], [68.44, 21], [68.42, 14], [68.52, 12.8]],
  [[72.66, 10.78], [72.75, 10.78], [72.79, 11.01], [73.01, 11.31], [73.01, 11.87], [73.2, 11.9], [73.33, 12.14], [73.4, 12.6],
    [73.16, 13.03], [72.99, 12.93], [73.03, 13.33], [72.9, 13.66], [72.64, 13.66], [72.4, 13.29], [72.45, 12.83], [72.3, 13.03],
    [72.04, 12.6], [72.04, 12.14], [72.23, 11.54], [72.53, 11.61], [72.45, 11.31]],
  [[71.78, 13.79], [72.08, 13.79], [72.15, 13.96], [72.27, 14.68], [72.21, 15.08], [72.41, 15.21], [72.41, 16.14], [72.54, 17.03],
    [72.58, 21.26], [72.49, 23.05], [72.41, 23.25], [72.17, 23.28], [71.71, 23.28], [71.58, 23.15], [71.45, 20.97], [71.45, 15.61],
    [71.5, 15.05], [71.74, 14.78], [71.74, 14.58], [71.61, 14.48]],
  [[73.27, 14.65], [73.57, 14.68], [73.64, 14.85], [73.68, 15.84], [73.77, 15.91], [73.81, 16.3], [73.79, 23.45], [73.68, 23.84],
    [73.31, 23.78], [72.84, 23.28], [72.88, 20.83], [72.81, 20.07], [72.82, 16.6], [72.99, 15.51], [73.18, 15.18], [73.14, 14.85]],
  [[77.94, 11.97], [78.2, 12.14], [78.33, 12.73], [78.68, 12.9], [78.78, 13.16], [78.55, 13.76], [78.35, 13.76], [78.27, 14.22],
    [78.05, 14.52], [77.73, 14.29], [77.73, 13.76], [77.46, 13.72], [77.33, 13.46], [77.38, 12.93], [77.49, 12.76], [77.72, 12.8],
    [77.72, 12.33]],
  [[77.18, 14.95], [77.36, 15.15], [77.49, 15.97], [77.73, 16.24], [77.81, 16.6], [77.79, 17.03], [77.9, 17.39], [77.92, 20.4],
    [77.97, 24.2], [76.47, 24.1], [76.58, 16.63], [76.88, 16.01], [76.9, 15.64]],
  [[78.83, 15.05], [79.15, 15.58], [79.22, 16.1], [79.48, 16.47], [79.66, 22.5], [79.64, 24.1], [78.22, 24.3], [78.26, 17.13],
    [78.35, 16.93], [78.35, 16.34], [78.55, 16.07], [78.59, 15.48]],
  [[83.76, 10.91], [84.02, 11.04], [84.02, 11.51], [84.39, 11.51], [84.47, 11.97], [84.36, 12.3], [84.06, 12.47], [84.11, 13.03],
    [83.72, 13.56], [83.37, 13.16], [83.44, 12.7], [83.24, 12.73], [83.07, 12.37], [83.3, 11.77], [83.48, 11.64], [83.41, 11.44],
    [83.46, 11.14]],
  [[82.94, 14.32], [83.24, 14.68], [83.28, 15.18], [83.56, 15.61], [83.63, 16.24], [83.74, 23.31], [83.74, 23.51], [83.58, 23.78],
    [83, 24.07], [82.68, 24.14], [82.46, 23.64], [82.38, 18.58], [82.42, 16.3], [82.68, 15.61], [82.59, 15.18]],
  [[84.58, 13.76], [84.97, 14.29], [84.97, 14.81], [85.06, 14.81], [85.29, 15.31], [85.4, 20.77], [85.36, 23.08], [85.19, 23.28],
    [84.67, 23.38], [84.34, 23.58], [84.06, 23.21], [83.98, 18.88], [84.02, 15.81], [84.32, 14.95], [84.3, 14.25]],
  [[88.6, 7.8], [88.76, 7.97], [88.93, 8.63], [88.76, 8.99], [88.67, 9.89], [88.56, 10.12], [88.47, 10.09], [88.17, 9.62], [88.15, 9.09],
    [88.24, 8.7], [88.47, 8.73]],
  [[88.06, 11.94], [88.28, 12.17], [88.47, 13.39], [88.56, 20.21], [88.52, 21], [88.28, 21.26], [87.98, 21], [87.87, 16.87],
    [87.98, 12.86], [87.91, 12.6], [87.93, 12.24]],
  [[89.16, 10.68], [89.27, 10.85], [89.3, 12.57], [89.49, 14.52], [89.55, 19.44], [89.27, 20.3], [89.14, 20.5], [89.01, 20.47],
    [88.86, 20.24], [88.78, 19.81], [88.86, 17.06], [88.75, 12.83]],
  // The small one low in the aisle.
  [[54.14, 37.1], [54.4, 37.7], [54.62, 38.5], [54.78, 40.2], [54.84, 47.7], [53.7, 47.9], [53.7, 40.1], [53.84, 39.2], [53.88, 38.3],
    [54, 37.4]],
];

const NAVE = {
  ...FAR, name: 'nave', base: 57, edge: 0, foot: FAR_SHORE, holes: OPEN_AIR,
  shape: [[0, 0], [100, 0], [100, 57.9], [62, 57.7], [0, 60.3]], // a little deeper than the shore, so that no gap can open
};
const SIDE_PILLAR = {
  ...FAR, name: 'sidePillar', base: 62.4, edge: 3,
  shape: [[90.9, 28.6], [95, 28.6], [95, 62.8], [90.8, 62.5], [90.7, 58.6], [91, 57], [91.2, 34], [90.8, 31]],
};

// The wall with the bells leads into the depth. One looks through its arches.
const ARCADE = {
  ...FAR, name: 'arcade', base: 60.4, edge: 4,
  foot: [[0, 60.8], [5.9, 61], [14.3, 61.6], [30.1, 64.7], [37, 64.8], [46, 61.4], [51.7, 61.3], [56.4, 59.3], [61.4, 59.3]],
  shape: [
    [0, 0], [51.8, 0], [51.9, 6.6], [53, 8.1], [52.5, 10], [53.3, 12], [54, 14], [54.8, 15.8], [55.6, 15.7], [56.1, 13.6], [55.8, 13],
    [57, 11.8], [56.9, 6], [56.6, 0], [61.4, 0], [61.3, 16], [61.2, 34], [61.1, 35.5], [60.7, 37], [60.7, 55], [61.3, 57], [61.4, 59.3],
    [56.4, 59.2], [56.6, 56.5], [57.1, 55], [57.1, 37], [56.6, 35], [57, 34], [56.8, 28], [55.9, 24.5], [54.7, 21.2], [53, 23.5],
    [51.9, 27], [51.2, 30.5], [51.3, 31.5], [50.7, 33], [50.7, 55], [51.2, 57], [51.7, 61.3], [46, 61.3], [46.2, 57.5], [46.6, 55],
    [46.6, 34], [46, 31], [46.2, 30], [45.9, 26], [45.1, 21], [43.9, 16.5], [42.7, 13.4], [41.2, 14.5], [39.3, 17.5], [38, 21],
    [37.3, 25.5], [37.2, 26.5], [36.6, 29.8], [36.3, 31], [36.4, 57], [36.9, 60], [37, 64.7], [30.1, 64.6], [30.4, 60.5], [30.9, 58],
    [30.7, 29], [30, 26.5], [29.6, 25.2], [29.7, 23.5], [29.3, 19], [28, 14.3], [26.4, 10], [24.6, 6.3], [23, 4.6], [21.2, 5.4],
    [19, 8.5], [17, 13], [15.6, 18], [15.4, 19], [14.8, 21.5], [14.4, 24], [14.3, 47], [14.3, 61.6], [5.9, 61], [5.9, 50], [6.1, 24],
    [5.6, 20], [5.3, 17.5], [5.7, 15], [4.9, 10], [3.6, 5.5], [1.8, 2.6], [0, 3],
  ],
};

const BEAMS = [
  { ...FAR, name: 'beam', base: 62.9, edge: 3, shape: [[37.9, 17.3], [39.2, 17.1], [45.6, 20.2], [45.5, 22], [44.8, 21.9], [38, 18.6]] },
  { ...FAR, name: 'farBeam', base: 60.5, edge: 3, shape: [[51.9, 24.9], [52.6, 24.8], [56.7, 26.7], [56.5, 28], [55.8, 27.9], [51.9, 25.9]] },
];

/** A bell that hangs from its beam and never quite comes to rest. */
const bell = (name, base, at, angle, shape) => ({ ...FAR, name, base, edge: 4, rock: { angle, at }, shape });
const BELLS = [
  bell('bell', 63, [42.2, 19.4], 0.03, [
    [41.7, 17.4], [42.7, 17.4], [43, 19], [42.9, 20.8], [43.5, 22], [43.9, 24], [44, 26.5], [44.4, 28.4], [44.8, 29.4], [44, 30.1],
    [42.6, 30.4], [42.3, 31.1], [41.8, 30.6], [40, 30], [39.3, 29], [40, 27.8], [40.4, 25.5], [40.6, 23], [41.2, 21.6], [41.5, 20.6],
    [41.4, 18.8],
  ]),
  bell('farBell', 60.6, [54.2, 26.2], -0.036, [
    [53.9, 25.2], [54.5, 25.2], [54.7, 26.4], [54.6, 27.3], [55.2, 28.2], [55.4, 30], [55.6, 32], [56.2, 33.8], [55.5, 34.5],
    [54.5, 34.8], [54.2, 35.3], [53.8, 34.8], [52.6, 34.5], [52.1, 33.6], [52.7, 32], [52.9, 29.8], [53.1, 28.2], [53.8, 27.3],
    [53.7, 26],
  ]),
];

const VINES = [
  { ...FAR, name: 'vine', base: 63.1, fine: true, rock: { angle: 0.02, at: [16.8, 8] }, shape: [[16.3, 9], [17.4, 9], [17.4, 23.6], [16.2, 23.6]] },
];

const NEAR_PILLAR = {
  name: 'nearPillar', base: 87, edge: 5, haze: 0, foot: [[92.1, 84], [93, 88], [100, 88.4]],
  // Beyond the edge of the painting stands one more shaft like the last. A mirror image of half a shaft looks like a blot.
  beyond: { right: { from: [97.9, 50], to: [100, 50], scale: [1, 1] } },
  shape: [
    [94, 0], [100, 0], [100, 88.4], [95, 88.3], [92.9, 87.8], [92.1, 82.5], [92, 79.7], [92.6, 77], [92.7, 74.3], [93.9, 72.5],
    [94.4, 71], [94.3, 59], [94.2, 51], [94.7, 49], [94.3, 45], [94.5, 14.5], [94.1, 13], [93.5, 9.5], [92.9, 6], [93.2, 4.5], [94, 3.8],
  ],
};

const STAIR_WALL = [
  {
    name: 'balustrade', base: 61.6, edge: 5, haze: 0, foot: [[0, 61.2], [5, 61.6], [8.3, 61.9]],
    shape: [[0, 49.3], [4.8, 49.6], [4.8, 48.3], [5.2, 47.8], [8, 48], [8.4, 48.8], [8, 50], [8, 59.4], [8.3, 61.9], [0, 61.2]],
    holes: [
      [[0.7, 57.4], [0.7, 53.6], [1.3, 52], [1.9, 53.6], [1.9, 57.4], [1.4, 59], [1, 59]],
      [[2.7, 57.4], [2.7, 53.6], [3.2, 52], [3.8, 53.6], [3.8, 57.4], [3.4, 59], [3, 59]],
      [[4.6, 57.4], [4.6, 53.6], [5, 52.4], [5, 58.6], [4.8, 59]],
    ],
  },
  {
    name: 'stairWall', base: 70, edge: 3, haze: 0,
    foot: [[8.2, 64], [33.8, 81]],
    shape: [
      [8, 59.4], [9, 59.3], [14, 63], [20, 67], [26, 71.8], [34.2, 78], [33.8, 81], [28.5, 77.9], [22.5, 73.9], [16.8, 71.2], [16.6, 68.5],
      [14.2, 68], [14, 66.4], [11.5, 66.3], [11.2, 63.9], [8.3, 63.8],
    ],
  },
];

// =========================================================================
// THE THRONE
// =========================================================================
const THRONE = [
  {
    name: 'throne', base: 58.3, edge: 4, haze: 0,
    shape: [
      [69.7, 45.3], [71, 44.3], [73.6, 44.3], [73.2, 43.5], [73, 40.5], [72.8, 38.5], [73.1, 38], [73, 34.5], [72.9, 32.6], [73.2, 31.5],
      [72.9, 30], [73.2, 29], [73.6, 26.9], [74.1, 29], [74.5, 29.6], [74.8, 28.5], [74.4, 27], [74.9, 26.3], [75, 24.8], [75.7, 25.5],
      [76, 24], [76.2, 23], [76.8, 23.2], [77.1, 20.9], [77.6, 22.8], [78, 23], [78.3, 24.5], [79.2, 24.2], [79.1, 25.5], [79.7, 26.5],
      [79.7, 27.8], [80, 28.2], [80.5, 27.5], [80.7, 24.7], [81.1, 26.7], [81.3, 28], [81.6, 29], [81.2, 31], [81.5, 32.5], [81.2, 34],
      [81.3, 37], [81.6, 37.5], [81.3, 39.5], [81.4, 41], [81.2, 43], [81.8, 45], [81.9, 46.5], [81.6, 50], [81.8, 53], [82, 58.3],
      [69.8, 58.3], [70, 55], [70.2, 52], [69.7, 50.5], [70.3, 48], [69.6, 46.5],
    ],
  },
  {
    name: 'reefLeft', base: 65.6, edge: 4, haze: 0,
    shape: [
      [60.2, 65.7], [62, 64.3], [62.5, 62.8], [62.2, 60.5], [62.8, 59], [63.4, 60], [64, 59], [64.4, 60.5], [64, 62], [65, 61.5],
      [65.5, 59.5], [66.3, 59.5], [66.4, 58.4], [66.9, 57.6], [66.5, 56], [66.3, 55], [66.9, 54.7], [66.6, 52.8], [67.2, 53],
      [67.6, 54.8], [68.1, 55], [68, 53], [68.4, 52.4], [68.8, 54.2], [69.5, 53], [69.8, 54], [69.4, 55.8], [69, 57.2], [69.3, 58],
      [69.3, 61], [70, 61.5], [69.7, 64], [68.6, 66.2], [66.5, 67], [63, 66.5],
    ],
  },
  {
    name: 'reefRight', base: 66.4, edge: 4, haze: 0,
    shape: [
      [80.6, 60], [80.3, 58.5], [80.2, 56.5], [81.5, 56], [81.9, 54.5], [82, 53], [83, 53.5], [83.2, 51], [83.8, 51], [84, 52.7],
      [84.6, 52.3], [84.9, 53.5], [84.5, 55], [85.1, 55.6], [84.5, 57], [85.2, 57.7], [85.5, 60], [86, 60], [85.8, 57.8], [86.6, 57.5],
      [87.2, 56.6], [87.6, 57.4], [88.1, 58.4], [87.6, 62], [88, 63.2], [89, 64], [90.1, 65.6], [88.5, 66.4], [86, 67.3], [83.5, 68],
      [81, 68], [80.9, 66], [80.7, 62],
    ],
  },
];

// =========================================================================
// LIGHTS AND LILIES
// =========================================================================
// Lost lights of the drowned court: cut out with their glow, so that they float before the pillars.
const POOL = [[14.6, 60.4], [30, 60.2], [46, 59], [61, 57.8], [62, 63], [58, 68], [50, 73.5], [41, 80.6], [35.6, 80.6], [34.8, 78], [22, 68.6]];
const LILY_POND = [[84, 69], [90.4, 66], [91.6, 63], [94, 63], [94, 71], [91.6, 80], [92.6, 90], [98, 91], [98, 99.6], [70, 99.6], [72, 92.5], [78, 83], [83, 75]];
const OPEN_POOL = [[37.4, 60], [45.6, 59.6], [45.6, 63], [52, 63], [56, 61], [62, 61], [58, 67], [47, 66], [40, 68], [37.4, 78], [33, 74], [30, 68], [37.4, 66]];
const OPEN_POND = [[85, 69], [90, 66.8], [94, 63.4], [94, 71], [86, 72.6]];
const LIGHTS = [
  { name: 'light', x: 70.1, y: 34.6, wide: 1.1, high: 4.2, speed: 0.5 },
  { name: 'lowLight', x: 67.6, y: 45.4, wide: 1.1, high: 4, speed: 0.62 },
  { name: 'rightLight', x: 83.7, y: 39.3, wide: 1.1, high: 3.6, speed: 0.44 },
].map(({ name, x, y, wide, high, speed }) => ({
  ...FAR, name, at: [x, y + high * 0.3], base: 58.1, edge: 2, float: [0.5, speed], shape: ellipse([x, y], wide, high),
}));

const lily = (name, base, shape, float = [0.05, 0.5]) => ({ name, base, edge: 3, haze: 0, shadow: false, float, shape });
const LILIES = [
  lily('greatLily', 91, [
    [81.8, 88.8], [82.6, 88.2], [82.4, 87], [83.2, 86.9], [83.3, 85.9], [84, 85.8], [84.6, 85], [85.2, 85.8], [86, 85.9], [86, 87],
    [86.8, 87.2], [86.6, 88.3], [87.5, 88.7], [86.6, 89.6], [86.9, 90.6], [85.6, 91], [84.2, 91.2], [83, 90.4],
  ]),
  lily('whiteLily', 77.2, [
    [82.5, 75.4], [83, 75], [83, 74.3], [83.7, 74.4], [83.9, 73.7], [84.3, 74.4], [84.9, 74.3], [84.9, 75], [85.4, 75.4], [84.9, 76.6],
    [83.9, 77.2], [82.9, 76.4],
  ], [0.04, 0.7]),
  lily('budLily', 85.2, [[86.8, 81.2], [87.2, 80], [87.5, 79.3], [87.9, 80], [88.2, 81.4], [87.8, 82.8], [87.6, 85.2], [87.3, 85.2], [87.3, 82.8]], [0.04, 0.6]),
  lily('farLily', 70.2, [
    [50.4, 69], [51, 68.7], [50.9, 68], [51.6, 68.1], [51.8, 67.5], [52.1, 68.1], [52.6, 68], [52.5, 68.7], [53, 69], [52.4, 70], [51.6, 70.3],
    [50.8, 69.9],
  ], [0.04, 0.8]),
];

// Clear water over the mosaic, up to the ankles. The slabs on the left and the steps of the throne are dry.
const SHALLOWS = [
  [36.2, 82.4], [44, 72], [56, 64], [69.4, 60], [69.6, 68], [80.2, 68], [80.4, 60], [108, 60], [108, 108], [42, 108], [40, 101],
  [38.2, 96], [37.6, 92], [37.2, 88], [36.4, 84],
];
const OVER_THE_MOSAIC = [[38.6, 84], [47, 79.6], [58, 74], [66, 71], [80, 70.6], [83, 75], [78, 83], [72, 92.5], [70, 99.6], [41, 99.6], [39, 93], [38.2, 88]];

// On the flat stage people walk behind the same outlines.
const COVERS = [NEAR_PILLAR, ...STAIR_WALL, ...THRONE].map(({ base, shape }) => ({ base, shape }));

// =========================================================================
// THE AREA
// =========================================================================
const cleared = (chapterId) => (campaign) => campaign.completedChapters.includes(chapterId);
const not = (condition) => (campaign) => !condition(campaign);
const hasFound = (secretId) => (campaign) => campaign.world.discoveredSecrets.includes(secretId);
const isHour = (hour) => (campaign) => campaign.world.hour === hour;
const contractDone = (contractId) => (campaign) => campaign.isContractCleared(contractId);
const STAR_IS_BACK = hasFound('secret_chapel_star');
const CUPS_ARE_FOUND = hasFound('secret_chapel_cups');

/** The newest thing somebody has to say: `news` are [condition, text], the latest first; `otherwise` is for before. */
const tell = (news, otherwise) => (campaign) => news.find(([isTrue]) => isTrue(campaign))?.[1] ?? otherwise;

export const MIST_CHAPEL = {
  id: 'mist_chapel',
  cityId: 'mist_hollow',
  name: 'Drowned Chapel',
  subtitle: 'The Bells Below',
  summary: 'A sunken nave below the shrine, where bells ring when the tide turns.',
  music: 'lanterns_remember',
  skyGradient: 'linear-gradient(180deg, #16202e 0%, #2c4656 52%, #4d7a7c 100%)',
  plan: { x: 76, y: 73 },
  // Water against the pillars, and drops from the vault. Now and then a bell, when a frog sits down on it.
  sounds: {
    beds: { waves: { morning: 0.018, day: 0.02, evening: 0.018, night: 0.013 } },
    calls: {
      drip: { morning: [0.036, 2, 7], day: [0.036, 2, 7], evening: [0.034, 2.5, 8], night: [0.028, 3.5, 10] },
      frog: { morning: [0.014, 14, 36], evening: [0.016, 12, 30], night: [0.013, 14, 36] },
      bell: { morning: [0.012, 70, 150], evening: [0.014, 60, 130] },
    },
  },
  // The moon is painted into the hole in the wall. By day the same bright disc is the sun, and its rays are sunbeams.
  hours: {
    painted: 'night',
    sky: [0.4, 0.62, 0.9],
    morning: {
      lit: [1.16, 1.03, 0.9], dim: [1.3, 1.16, 1.12], lift: [0.03, 0.022, 0.03], skyLow: [0.7, 0.74, 0.86], skyMiddle: [1, 0.86, 0.74],
      skyHigh: [1, 0.97, 0.86], skyTop: [0.95, 0.97, 1], skyOwn: 0.1, lamplight: 0.2, sun: [0.4, 0.3, 0.2],
      beams: { color: [1, 0.84, 0.62], strength: 0.42, reach: 1.25 }, mist: [[0.96, 0.88, 0.84], [0.56, 0.6, 0.68]],
    },
    day: {
      lit: [1.16, 1.14, 1.06], dim: [1.44, 1.42, 1.32], lift: [0.03, 0.055, 0.06], skyLow: [0.54, 0.76, 0.95], skyMiddle: [0.86, 0.94, 0.98],
      skyHigh: [1, 1, 0.96], skyTop: [0.95, 0.98, 1], skyOwn: 0.06, windows: 0.5,
      beams: { color: [1, 0.98, 0.86], strength: 0.44, reach: 1.25 }, mist: [[0.86, 0.94, 0.95], [0.5, 0.64, 0.68]],
    },
    evening: {
      lit: [1.1, 0.88, 0.72], dim: [1.04, 0.84, 0.96], skyLow: [0.62, 0.46, 0.62], skyMiddle: [1, 0.7, 0.48], skyHigh: [1, 0.9, 0.66],
      skyTop: [0.9, 0.9, 1], stars: 0, windows: 1.35, lamplight: 0.4,
      beams: { color: [1, 0.68, 0.4], strength: 0.42, reach: 1.25 }, mist: [[0.86, 0.68, 0.66], [0.46, 0.42, 0.56]],
    },
  },
  // Who has not brought the queen home yet only hears the bells: nothing here may tell how that story ends.
  paths: [
    {
      to: 'mist_hollow', here: { x: 4.8, y: 65.2 }, there: { x: 51, y: 89 }, when: cleared(7),
      lockText: 'The water stands up to the third step, and far below a bell is ringing. Clear Chapter IV first!',
    },
  ],
  spots: [
    // The drowned court is free to go. The choir has stayed a little longer, for a good reason.
    {
      id: 'spot_chapel_isembard',
      kind: 'npc',
      name: 'Isembard',
      role: 'Master of the Drowned Choir',
      spriteKey: 'mist_arcanist',
      x: 43.2,
      y: 87.2,
      facing: 'right',
      getDialogue: tell([
        [cleared(10), '“It is finished! Two verses, and nobody dies in either of them. The queen laughed in the wrong place. We are going to keep that in.”'],
        [cleared(8), '“Yesterday we had eight bars of something cheerful. The bass was so moved that he wept, and then it was sad again.”'],
        [contractDone('ctr_mist_causeway'), '“The old watch came by on its way home. They stood at the back and hummed along. Not one of them can sing. It was beautiful.”'],
      ], '“Please do not mind the eyes. We have been told about the eyes. …We are all free to go, you see. But nobody wants to leave on a sad song, and we do not know any others.”'),
    },
    {
      id: 'spot_chapel_theodora',
      kind: 'npc',
      name: 'Theodora',
      role: 'Scholar of Old Skies',
      spriteKey: 'thessaly', // her sister's face
      x: 67.2,
      y: 77.6,
      facing: 'left',
      getDialogue: tell([
        [cleared(10), '“Thessaly laid her new sky over my old one. Every star has moved a little closer to the others! She says that I smudged it. She looked at it for an hour.”'],
        [STAR_IS_BACK, '“You found the evening star! I had it down as ‘missing, possibly swallowed.’ There is a very old carp in here, and I owe him an apology.”'],
      ], '“No, Thessaly is my sister. She has the new stars, and I have the old ones. Look! From the stairs it is a rose. From the throne it is the night sky, as it stood three hundred years ago!”'),
    },
    {
      id: 'spot_chapel_throne',
      kind: 'examine',
      name: 'The Empty Throne',
      role: 'Nobody’s Seat',
      icon: '👑',
      x: 75,
      y: 59.2,
      examineLines: (campaign) => (CUPS_ARE_FOUND(campaign)
        ? [
          'There are crumbs on the seat. Cake, I think. I have never seen a throne look so pleased.',
          'The seat is worn on one side only. She always sat as if there were room for one more. Now there is.',
        ]
        : [
          'The seat is worn on one side only. She always sat as if there were room for one more.',
          'The back is a mirror, gone blind with salt. For three hundred years she had it behind her, and never turned around.',
          'Try it? No, thank you. This is a chair for standing up from.',
        ]),
    },
    {
      id: 'spot_chapel_bells',
      kind: 'examine',
      name: 'The Bells',
      role: 'Bronze Cannot Lie',
      icon: '🔔',
      sound: 'bellToll',
      x: 11,
      y: 67.8, // from here one sees them both
      examineLines: [
        'I throw a pebble. “Dong,” says the big one. The small one thinks about it, and says “ding.”',
        'The small bell is always a moment late. For three hundred years they were all too polite to mention it.',
        'They used to ring for tears. This morning one of them rang because a frog sat down on it.',
      ],
    },
    {
      id: 'spot_chapel_mosaic',
      kind: 'examine',
      name: 'The Drowned Mosaic',
      role: 'Under Clear Water',
      icon: '🌹',
      x: 59,
      y: 85.6,
      examineLines: (campaign) => [
        'Thousands of little stones, and no two are alike. Somebody was very happy on the day they began this.',
        'Around the middle it is worn quite smooth. People have danced here. Around and around, for years.',
        STAR_IS_BACK(campaign)
          ? 'There it is, the blue one. One stone among thousands, and now I see nothing else.'
          : 'One stone is missing, near the edge. A very small hole, and exactly as deep as my fingertip.',
      ],
    },
    {
      id: 'spot_chapel_lilies',
      kind: 'examine',
      name: 'Night Lilies',
      role: 'Open until Morning',
      icon: '🪷',
      x: 71.4,
      y: 86,
      examineLines: (campaign) => [
        isHour('night')(campaign)
          ? 'They open one after the other, each with a tiny “plop.” Haribon has decided to take it personally.'
          : 'By day they ought to be shut. It seems that nobody down here has told them.',
        'Elowen says that they only grow where the water has been salty for a very long time, and then stops.',
      ],
    },
    {
      id: 'spot_chapel_steps',
      kind: 'examine',
      name: 'The Lowest Step',
      role: 'Carved by Three Hands',
      icon: '🪜',
      x: 13.2,
      y: 84.6,
      examineLines: [
        '“212 steps,” somebody has carved here. Below it, in another hand: “213.”',
        'And in a third hand, below that: “You have both left out the wet one.”',
      ],
    },
    {
      id: 'spot_chapel_tides',
      kind: 'examine',
      name: 'Tide Marks',
      role: 'One for Every Year',
      icon: '🌊',
      x: 33.8,
      y: 84.6,
      examineLines: [
        'One line for every year, and each a little higher than the last. The newest is two hands lower.',
        'Next to the newest line somebody has scratched a small sun. It is a bit crooked. I like it.',
      ],
    },
  ],
  secrets: [
    {
      id: 'secret_chapel_star',
      name: 'Blue Stone between the Slabs',
      x: 25.4,
      y: 94.6,
      hint: 'Between two slabs something small and blue winks whenever the moon looks in…',
      discoveryTitle: 'The Evening Star!',
      discoveryText: 'A little blue stone from the great mosaic, carried off by the tide. Tala presses it back into its hole, and high above a bell says “ding,” once, as if somebody had been counting. In the gap that it leaves lie Gold and a Sky-Shard.',
      rewards: { gold: 150, shards: 1, rep: 40 },
    },
    {
      id: 'secret_chapel_cups',
      name: 'Shadow beside the Throne',
      x: 70.6,
      y: 60.6,
      hint: 'In the shadow beside the throne stand two cups, where nobody would ever look…',
      discoveryTitle: 'The Second Cup!',
      discoveryText: 'One is worn thin by three hundred years of tea. The other was washed just as often, and never used. Now there is a note in it, in the Sky-Queen’s hand: “Tomorrow at four. I will bring the cake.” Under the saucer lie Gold and Sky-Shards, “for whoever clears the table.”',
      rewards: { gold: 200, shards: 3, rep: 50 },
    },
  ],
  people: [
    {
      id: 'tf_chapel_tove',
      name: 'Tove',
      role: 'Friend of All Lights',
      spriteKey: 'child_girl',
      scale: 0.74,
      speed: 5,
      home: 'stairs',
      hours: HOME_AT_NIGHT, // the choir says when she is back
      route: [{ x: 20, y: 85.4, wait: 3 }, { x: 28.6, y: 86.8, wait: 4 }, { x: 32.6, y: 94.6, wait: 5 }, { x: 28.6, y: 86.8 }],
      lines: [
        { text: 'Last night Button flew all the way up to the moon! He is very tired now. Shh.', when: cleared(10) },
        { text: 'The two queens had cake here. I got a corner piece. Corners have the most icing.', when: CUPS_ARE_FOUND },
        { text: 'There is something blue stuck between the stones over there. My arm is too short. I tried both.', when: not(STAR_IS_BACK) },
        { text: 'Good night, Button. Good night, Gerald. I have to go up when it gets dark. They do not.', when: isHour('evening') },
        { text: 'I came down before breakfast. Button had waited up for me all night!', when: isHour('morning') },
        { text: 'Suri says that every lantern keeps a name. The lights down here had none, so I brought some.' },
        { text: 'That one is Button, and that one is Gerald. The one on the other side of the throne is shy.' },
        { text: 'Humfrey has the scary hood. He is afraid of frogs.' },
        { text: 'I may go in up to my knees. My knees are very high up. Look!' },
      ],
    },
  ],
  banter: [
    { id: 'bt_chapel_tala', speakerId: 'tala', text: 'Last time I came down here I counted the ways out. Now I’m counting lilies. Much better, Haribon.', when: not(cleared(10)) },
    { id: 'bt_chapel_tala_dawn', speakerId: 'tala', text: 'The bells have not changed at all. So it must be me.', when: cleared(10) },
    { id: 'bt_chapel_kaelen', speakerId: 'kaelen', text: 'The last visit cost me a shirt. Today I brought a spare. Look at me, boss. I’m growing.' },
    { id: 'bt_chapel_astrid', speakerId: 'astrid', text: 'An empty throne, and I am standing at attention for it. …At ease, Astrid.' },
    { id: 'bt_chapel_lucian', speakerId: 'lucian', text: 'It was quiet here before, too. But that was the quiet of somebody holding their breath.' },
    { id: 'bt_chapel_elowen', speakerId: 'elowen', text: 'Boots off, please! One does not march over somebody’s roses.', when: not(CUPS_ARE_FOUND) },
    { id: 'bt_chapel_elowen_cups', speakerId: 'elowen', text: '“Tomorrow at four.” Three hundred years, for one little note. I hope it was a very good cake.', when: CUPS_ARE_FOUND },
    { id: 'bt_chapel_corvus', speakerId: 'corvus', text: 'Three hundred years under water, and hardly a stone out of place. The Citadel’s roof leaked after eleven.' },
    { id: 'bt_chapel_vaan', speakerId: 'vaan', text: 'So nobody is using that throne? I’m only asking. Astrid, stop looking at me like that.' },
    { id: 'bt_chapel_dorian', speakerId: 'dorian', text: 'A choir, a mirror and an empty chair. I have had opening nights with less.' },
  ],
  layout: {
    image: './assets/areas/mist_chapel.jpg',
    spawn: { x: 9, y: 70, facing: 'right' },
    ground: [[
      [0, 62.6], [8.4, 63.4], [11.2, 66.8], [14, 69], [16.7, 72.4], [22.5, 75], [28.5, 79], [33.8, 82.2], [38, 83.2], [47, 79], [58, 73.4],
      [66, 70.8], [69.2, 69], [69.9, 62], [70, 59], [80, 59], [80.2, 62], [80.2, 66], [79.6, 69.8], [77.4, 72.4], [74.6, 78], [71.8, 85.4],
      [67.6, 91], [64.4, 96.6], [63.4, 98.4], [44, 98.8], [38, 99.4], [12.4, 99.4], [12.6, 91], [11, 88.6], [6.6, 88.4], [4, 84], [0, 84],
    ]],
    holes: [],
    covers: COVERS,
    shade: '12, 24, 40',
    sky: { birds: 0, eagle: false, y: [5, 20] },
    glows: [{ x: 66, y: 76, r: 13, color: 'rgba(168, 222, 240, 0.28)' }],
    lamps: [],
    fires: [],
    emitters: [{ kind: 'mote', area: [40, 30, 90, 90], colors: ['#d6f2ff', '#f4ffe6'] }],
  },
  scene: {
    ground: [[-8, 60.1], ...FAR_SHORE, [108, 57.4], [108, 108], [-8, 108]],
    rim: [[-8, 108], [108, 108]],
    things: [NAVE, SIDE_PILLAR, ARCADE, ...BEAMS, ...BELLS, ...VINES, NEAR_PILLAR, ...STAIR_WALL, ...THRONE, ...LIGHTS, ...LILIES],
    sky: { base: 57.3, drift: [0, 0], haze: 0 }, // right behind the nave, so that the moon stays in its window
    // Behind the glass lies the very sky that was painted there, moonbeams and all.
    clouds: [[[51, -8], [91, -8], [91, 26], [51, 26]], [[52, 35], [57, 35], [57, 50], [52, 50]]].map((at) => ({ at, from: [0, 0], soft: 0.5 })),
    waters: [
      { shape: POOL, flow: [0.5, 0.02], speed: 0.5, glint: 0.7 },
      { shape: LILY_POND, flow: [0.3, 0.05], speed: 0.4, glint: 0.5 },
      { shape: OVER_THE_MOSAIC, flow: [0.1, 0.02], speed: 0.3, glint: 0.25 }, // the stones stay where they are and only shimmer
    ],
    shallows: { shape: SHALLOWS, depth: 0.95, shore: 2.6, mirror: 0.52 },
    // What was hidden goes on as water, not as the slabs beside it.
    patches: [
      { at: [[28, 57], [108, 55], [108, 108], [44, 108], [36, 90], [33, 82], [28, 74]], from: OPEN_POOL },
      { at: [[79, 55], [108, 55], [108, 108], [79, 108]], from: OPEN_POND },
    ],
    mist: [
      { x: 20, y: 58.4, size: 17, base: 60.6, dense: 0.8 },
      { x: 42, y: 57, size: 15, base: 58.6, dense: 0.8 },
      { x: 88, y: 56, size: 13, base: 57.6, dense: 0.7 },
      { x: 64, y: 55.6, size: 13, base: 57.4, dense: 0.6 },
    ],
    windows: LIGHTS.map(({ at: [x, y], base }) => ({ x, y, w: 1.4, h: 2.2, base, kind: 'crystal', color: [0.6, 0.94, 1], reach: 3.2, glow: 0.8 })),
    air: {
      wind: 0.35, dust: [0.7, 0.74, 0.78],
      motes: [
        { kind: 'mote', area: [48, 62, 82, 96], amount: 34, colors: [[0.8, 0.94, 1], [1, 1, 0.92]] },
        { kind: 'firefly', area: [76, 66, 92, 94], amount: 9, colors: [[0.8, 1, 0.86]] },
      ],
      glitter: [
        { shape: POOL, amount: 26, color: [0.8, 0.94, 1] },
        { shape: LILY_POND, amount: 26, color: [0.8, 0.94, 1] },
      ],
      fog: { area: [12, 60, 92, 74], amount: 5, size: 22, alpha: 0.12, color: [0.78, 0.88, 0.94] },
    },
    evening: {
      sun: [0.24, 0.32, 0.42], shade: [0.62, 0.72, 0.9], shadow: [0.04, 0.09, 0.18, 0.46], cast: [0.35, 0.6],
      from: [54, 2], warm: [1.03, 1.03, 1.04], cool: [0.9, 0.96, 1.05],
      beams: { color: [0.72, 0.88, 1], strength: 0.32, reach: 1.25 }, vignette: 0.45,
      mist: [[0.7, 0.8, 0.86], [0.36, 0.48, 0.58]],
    },
    people: [[60, 1.5], [67, 1.56], [75, 1.68], [85, 1.82], [97, 1.95]],
    camera: { near: 0.96, far: 0.88, wide: 1.08 },
    title: { top: 24, x: 42 }, // below the bells, between two pillars
    life: {
      workers: [
        {
          id: 'chapel_merrin', name: 'Merrin', spriteKey: 'drowned_guard', x: 51, y: 80, facing: 'right', job: 'chat', with: 'chapel_humfrey',
          lines: ['Laaa…', 'But I thought of soup!', 'Cold.', 'How does one do a happy note?', 'And when we have it, we are done for good?'],
          hours: {
            morning: { lines: ['The frog is on the small bell again.', 'It did sing a note. A cheerful one!', 'We could ask it.'] },
            night: { lines: ['Little Tove is asleep. She is back at first light.', 'She said good night to every light.', 'Laaa…'] },
          },
        },
        {
          id: 'chapel_humfrey', name: 'Humfrey', spriteKey: 'hooded_sage', x: 57, y: 78, facing: 'left', job: 'chat', with: 'chapel_merrin',
          lines: ['That was a sad one again.', 'What kind of soup?', 'Well, there you are.', 'Higher, I believe. And much shorter.', 'For good. …Once more from the top?'],
          hours: {
            morning: { lines: ['I know. I am looking the other way.', 'Then let the frog join the choir.', 'You ask. I shall wait over here.'] },
            night: { lines: ['Then we sing softly tonight.', 'And to me. I forgot my note.', 'Softer. And possibly shorter.'] },
          },
        },
      ],
      ways: { stairs: [[4.8, 65.2], [-9, 64]] },
      regulars: {
        spot_chapel_isembard: {
          hours: {
            evening: { greeting: 'Practice begins at dusk. You are early. We are three hundred years late.' },
            night: { greeting: 'We sing softly after dark. There is a child asleep at the top of the stairs.' },
          },
        },
        spot_chapel_theodora: {
          hours: { night: { x: 66, y: 73, facing: 'right', greeting: 'At night I stand by the throne. From here, both skies are the right way up.' } },
        },
      },
    },
  },
};
