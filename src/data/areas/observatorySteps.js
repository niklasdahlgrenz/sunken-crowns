// The Citadel Steps: the great marble stairs to the empty throne of Aurelia and the crystal behind it. See ../areas.js.

import { HOME_AT_NIGHT } from '../routines.js';

// =========================================================================
// THE TWO HANDRAILS
// =========================================================================
/** The y of a line of points [x, y] from left to right, at `x`. */
function heightAt(line, x) {
  const next = Math.max(1, line.findIndex(([px]) => px > x) + 1 || line.length) - 1;
  const [[x0, y0], [x1, y1]] = [line[Math.max(0, next - 1)], line[Math.max(1, next)]];
  return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
}

// Half the girth of a baluster on its way down, from the lip under the handrail to its foot, compared to its belly.
const GIRTH = [
  [0, 0.94], [0.05, 0.76], [0.11, 0.7], [0.15, 0.7], [0.19, 0.55], [0.35, 0.6], [0.5, 0.76], [0.6, 0.95], [0.67, 1.03], [0.75, 0.9],
  [0.81, 0.68], [0.84, 0.7], [0.88, 0.58], [0.94, 0.85], [1, 1.05],
];

/**
 * What one sees between two balusters, `a` on the left and `b` on the right: { x, from, to, girth, block, plinth }. The
 * block that carries the rail sticks out to the right of `a`, and the plinth to the left of `b`.
 */
function lookBetween(a, b, rail, kerb) {
  const side = ({ x, from, to, girth }, way) => GIRTH.map(([down, half]) => [x + way * half * girth, from + (to - from) * down]);
  return [
    [a.block, a.from - 0.3], [a.block, heightAt(rail, a.block)],
    [b.x - b.girth, heightAt(rail, b.x - b.girth)],
    ...side(b, -1),
    [b.plinth, b.to + 0.2], [b.plinth, heightAt(kerb, b.plinth)],
    ...side(a, 1).filter(([x, y]) => y < heightAt(kerb, x)).reverse(),
  ];
}

const baluster = ([x, from, to, girth, block, plinth]) => ({ x, from, to, girth, block, plinth });
const between = (balusters, rail, kerb) => balusters.slice(1).map((next, i) => lookBetween(balusters[i], next, rail, kerb));

// The lower edge of the rail and the outer edge of the stone the balusters stand on.
const LEFT_RAIL = [[0, 89], [4.3, 85.4], [7.9, 82], [11.1, 79.5], [14.3, 76.8], [17, 74.6], [19.6, 72.2], [22.2, 69.6], [24.7, 67], [27, 64.9], [29.3, 62.9], [31.4, 61], [33.4, 59], [35.1, 57.5]];
const LEFT_KERB = [
  [0, 101.5], [3.6, 98.3], [4.9, 97], [8.45, 93.4], [11.7, 89.75], [14.7, 86.75], [17.2, 83.7], [19.9, 80.9], [22.4, 78.6], [24.9, 76.2],
  [27.3, 73.6], [29.5, 71.3], [31.6, 69.2], [33.6, 67], [35.3, 64.8],
];
const LEFT_BALUSTERS = [
  [2.85, 87.7, 99.8, 1.12, 4.3, 1.3], [6.5, 84.4, 96, 1.03, 7.8, 5], [9.9, 81, 92.3, 0.98, 11.1, 8.5], [13, 78.6, 88.9, 0.95, 14.3, 11.75],
  [15.75, 75.9, 85.9, 0.92, 16.85, 14.5], [18.5, 73.7, 83.1, 0.87, 19.6, 17.2], [21.05, 71, 80.2, 0.83, 22.1, 19.9],
  [23.6, 68.9, 77.7, 0.78, 24.6, 22.45], [26, 66.5, 75.1, 0.75, 27, 24.9], [28.4, 64.6, 72.7, 0.73, 29.3, 27.25],
  [30.45, 62.3, 70.2, 0.7, 31.35, 29.5], [32.5, 60.6, 68, 0.66, 33.35, 31.6], [34.4, 58.8, 66.2, 0.6, 35.1, 33.6],
].map(baluster);

// The right one is measured from the right edge, so that both can be described in the same words.
const mirrored = (outline) => outline.map(([x, y]) => [100 - x, y]);
const RIGHT_RAIL = [[0, 87.6], [0.6, 86.9], [3, 84], [4.4, 82.8], [7.8, 78.9], [11, 75.2], [13.7, 72], [16.3, 68.9], [18.8, 66], [20.8, 63.2], [22.5, 60.8], [24, 58.9]];
const RIGHT_KERB = [[0, 101], [1.7, 98.9], [4.5, 96.1], [7.8, 92], [10.9, 87], [13.7, 83.4], [16.3, 79.9], [18.4, 76.6], [20.5, 73], [22.5, 69.3], [24, 66.6]];
const RIGHT_BALUSTERS = [
  [2.7, 85.4, 98.9, 1.22, 4.45, 1.3], [6.13, 81.6, 94.9, 1.15, 7.7, 4.45], [9.45, 77.8, 90.5, 1.08, 10.95, 7.85], [12.28, 74.3, 86.2, 0.98, 13.65, 10.9],
  [15, 70.8, 82, 0.96, 16.3, 13.65], [17.6, 68.3, 78.2, 0.86, 18.75, 16.35], [19.62, 64.9, 75, 0.82, 20.7, 18.4], [21.4, 62.6, 71.5, 0.7, 22.4, 20.4],
].map(baluster);

const RIGHT_FOOT = [
  [67.8, 51.6], [68.9, 51.8], [69.2, 55], [70.2, 58.6], [71.8, 62.6], [74, 67.1], [75.8, 70.3], [77.7, 73.7], [80, 78.2], [82.4, 82.7], [85, 86.8],
  [88, 90.9], [91, 95.6], [94.3, 100], [100, 108],
];

const NEAR = { haze: 0, shadow: false }; // their shadows are painted already
const HANDRAILS = [
  {
    ...NEAR, name: 'leftRail', base: 54, edge: 4, beyond: { left: { from: [7.54, 82.35], to: [0, 89], scale: [1.16, 1.16] } },
    foot: [[-1, 108], [6.1, 100], [9, 96.7], [13.2, 92], [18, 86.6], [24.6, 79.7], [28, 76], [31, 72.7], [34, 69], [37, 65.5], [41.3, 59.9], [44, 56.3], [46.1, 53.6], [48, 53.4]],
    shape: [
      [0, 82.7], [1, 81.9], [3, 80.4], [3.7, 80.2], [4.2, 79.5], [6, 78.2], [8.5, 76.1], [11, 73.9], [15, 70.9], [18, 68.6], [21, 66.2],
      [23, 64.5], [25, 63], [27, 61.2], [30, 58.8], [33, 56.2], [36, 53.4], [38, 51.3], [40, 49.4], [42, 47.3], [44, 45.3], [45.2, 44.1],
      [44.7, 43.7], [44.6, 42.8], [45.3, 42.1], [45.9, 41.9], [45.4, 41], [45.3, 40], [45.7, 39.1], [46.3, 38.8], [46.9, 39.2], [47.2, 40.2],
      [47.1, 41.2], [46.9, 41.9], [47.4, 42.4], [47.9, 43.2], [47.85, 43.9], [47.65, 44.3], [47.7, 51.4], [47.9, 52], [47.9, 53.4], [46.1, 53.7],
      [44, 56.4], [41.3, 60], [37, 65.6], [34, 69.1], [31, 72.8], [28, 76.1], [24.6, 79.8], [18, 86.7], [13.2, 92.1], [9, 96.8], [6.1, 100],
      [0, 100],
    ],
    holes: [
      [[0, 91.7], [0.3, 91], [0.42, 88.7], [1.8, 87.4], ...lookBetween(LEFT_BALUSTERS[0], LEFT_BALUSTERS[0], LEFT_RAIL, LEFT_KERB).slice(3, 3 + GIRTH.length), [1.2, 100], [0, 100]],
      ...between(LEFT_BALUSTERS, LEFT_RAIL, LEFT_KERB),
    ],
  },
  {
    ...NEAR, name: 'rightRail', base: 52, edge: 4, beyond: { right: { from: [92.78, 79.56], to: [100, 87.6], scale: [1.15, 1.19] } },
    foot: RIGHT_FOOT,
    shape: [
      [100, 78.8], [97, 76.2], [96.2, 75.8], [96, 75.1], [94, 73.5], [92, 71.5], [90, 69.4], [88, 67.4], [86, 65.2], [84, 62.9], [82, 60.7], [80, 58.8],
      [78, 56.3], [76, 53.7], [75, 52.3], [74, 50.8], [73, 49.1], [72, 47.2], [71, 45.2], [70, 43], [69.4, 41.4], [68.6, 41.2], [68.6, 51.6], [68.8, 51.8], [69.2, 55], [70.2, 58.6], [71.8, 62.6], [74, 67.1],
      [75.8, 70.3], [77.7, 73.7], [80, 78.2], [82.4, 82.7], [85, 86.8], [88, 90.9], [91, 95.6], [94.3, 100], [100, 100],
    ],
    holes: [
      [
        [98.3, 85.5], [99.35, 86.9], [99.45, 89.1], [100, 89.8], [100, 100], [99.2, 100],
        ...mirrored(lookBetween(RIGHT_BALUSTERS[0], RIGHT_BALUSTERS[0], RIGHT_RAIL, RIGHT_KERB).slice(3, 3 + GIRTH.length)).reverse(),
      ],
      ...between(RIGHT_BALUSTERS, RIGHT_RAIL, RIGHT_KERB).map(mirrored),
    ],
  },
  {
    // Stands straight, while the rail leads away from it: on one foot line with the rail its ball would be drawn out to an egg.
    ...NEAR, name: 'rightNewel', base: 52.1, edge: 4, shape: [
      [69.4, 41.5], [70.6, 41], [70.8, 39.6], [70, 38.7], [70.2, 37.6], [70.3, 36.7], [70.1, 35.8], [69.5, 35], [68.9, 35.1], [68.4, 36],
      [68.4, 37.3], [68.7, 38.1], [68.05, 38.2], [68.2, 38.8], [67.8, 40.8], [68, 41.2], [68.05, 48.9], [67.8, 50], [67.85, 51.4], [68.7, 51.5],
      [69, 51], [69, 49.9], [69.1, 45], [69, 42],
    ],
  },
  {
    // The pale rim that the painter left around the right rail. It is cut away and never drawn, or it stays on the rock as a
    // line; moving along with the rail, it would catch the light of the evening.
    ...NEAR, name: 'rightRailRim', base: 51.9, edge: 0, foot: RIGHT_FOOT, repeat: 0,
    shape: [
      [84.4, 62.5], [82.2, 60], [80, 58], [78.2, 55.7], [76.2, 53], [75.2, 51.6], [74.2, 50.1], [73.2, 48.4], [72.2, 46.5], [71.2, 44.5],
      [70.8, 45.6], [71.8, 47.8], [72.8, 49.8], [73.8, 51.6], [74.8, 53.1], [75.8, 54.5], [77.8, 57.2], [79.8, 59.7], [81.8, 61.7], [83.8, 64],
    ],
  },
];

// =========================================================================
// THE THRONE AND WHAT IS LEFT OF ITS HALL
// =========================================================================
const FAR = { haze: 0, shadow: false }; // painted in the colors of the distance already
const HALL = [
  {
    ...FAR, name: 'throne', base: 44.3, edge: 4, shape: [
      [62.92, 27.4], [63.15, 28.6], [63.7, 29], [63.45, 30.2], [63.9, 31.1], [64.3, 31.6], [64.45, 30.8], [64.62, 29.3], [64.85, 31], [64.95, 31.9],
      [65.2, 32.3], [65.1, 33], [64.95, 33.4], [64.97, 39.2], [65.5, 40.6], [65.4, 42], [65.55, 44.1], [60.3, 44.6], [60.3, 40.6], [60.9, 39.2],
      [60.93, 33.3], [60.8, 32.7], [61.05, 32], [61.25, 29.7], [61.5, 31.4], [62, 30.8], [62.25, 30], [62.1, 29.1], [62.65, 28.7],
    ],
  },
  {
    ...FAR, name: 'crystal', base: 44.1, edge: 5, glow: { color: [0.5, 0.95, 1], amount: 0.13 },
    shape: [
      [64, 3.5], [65.2, 6.2], [66.95, 10.6], [67.12, 12.5], [67.4, 18], [67.75, 23], [67.95, 26], [68.08, 28.4], [68.3, 30.4], [68.4, 33],
      [68.3, 35.6], [67.4, 37.6], [66.2, 39], [65.2, 40], [65.2, 42], [61, 42], [61, 36.5], [60.4, 33.4],
      [60, 30.2], [59.93, 28.2], [60.1, 25], [60.3, 21], [60.5, 16], [60.7, 12], [62.2, 7.6],
    ],
  },
  {
    // The old root that holds it. A thing of its own, because it does not shine: at night it is as dark as any other wood.
    ...FAR, name: 'root', base: 44.12, edge: 3,
    shape: [
      [67.75, 23], [67.95, 22.9], [68.45, 23.9], [69, 25.8], [69.25, 27.2], [69.15, 28], [69.45, 29.4], [69.1, 31], [68.75, 32], [68.6, 33.2],
      [68.85, 34.2], [69.2, 33.6], [69.6, 32], [69.75, 33.2], [69.5, 34.4], [69, 35.2], [68.9, 38.5], [68, 38.6], [67.9, 43], [66.9, 43.1],
      [66.85, 44], [65.5, 44.1], [64.9, 42], [64.9, 38.6], [65.45, 36.7], [65.95, 35.4], [66.6, 34.8], [66.95, 33.7], [66.95, 32.4], [67.02, 31.5],
      [67.3, 31], [67.8, 30.6], [68.2, 29.9], [68.45, 28.8], [68.5, 27.8], [68.3, 26.8], [67.9, 26], [67.85, 24.4],
    ],
    holes: [[[68.05, 33.4], [68.2, 34.2], [68.1, 35], [67.75, 35.6], [67.5, 35.4], [67.6, 34.5]]],
  },
  {
    ...FAR, name: 'leftTerrace', base: 44, edge: 4, shape: [
      [33.95, 48], [33.85, 47.5], [34.3, 46.8], [34.25, 46], [34.2, 45.2], [34.8, 44.4], [35.35, 45], [35.4, 46], [35.2, 46.5], [35.7, 47.1],
      [37, 46.1], [39, 45.1], [41.5, 44.4], [44, 43.9], [46, 43.6], [46.5, 54], [35, 60], [33.7, 56],
    ],
  },
  {
    ...FAR, name: 'rightTerrace', base: 48, edge: 4, shape: [
      [68.6, 38.9], [71, 38.7], [74, 38.8], [80, 39.4], [82.3, 39.7], [82.35, 39.2], [83.3, 38.3], [85.05, 38.8], [85.05, 39.9], [84.95, 40.3], [88, 41.5],
      [91, 42.9], [92.3, 43.5], [92.2, 43], [92.4, 42.7], [92.2, 37.8], [92.75, 37], [92.7, 36.2], [93.3, 35.3], [93.7, 34.3], [93.9, 34.6],
      [94.25, 42.7], [94.4, 43.1], [94.4, 43.9], [94.9, 44.9], [94.8, 45.6], [94.95, 50.9], [95.15, 51.8], [95.45, 52.2], [95.45, 54.1],
      [95.25, 54.6], [95.25, 56.6], [94.5, 57.6], [94.15, 58.6], [93.95, 60.5], [93.7, 63], [93.4, 60.5], [93.1, 60.3], [92.2, 61.5], [91.7, 61.1],
      [91.4, 60.2], [91.3, 59.7], [91.05, 60.8], [90.6, 61.6], [90.4, 63], [90.2, 64], [89.7, 65], [89.4, 66.3], [89, 67.2], [88.6, 67.9],
      [87, 71.4], [85, 74.8], [84.2, 76], [83, 76.9], [81.5, 79], [80, 76], [76, 68], [73, 62], [70, 56], [68.6, 51],
    ],
  },
  {
    ...FAR, name: 'leftArcade', base: 43.8, edge: 3, shape: [
      [44.5, 7.6], [44.75, 9.8], [44.97, 11.9], [44.95, 12.5], [44.75, 13.1], [45.1, 13.6], [45.35, 14.6], [45.38, 15], [46.2, 16], [46.2, 16.5],
      [45.97, 16.95], [47, 17.7], [48.2, 18.7], [49.85, 19.9], [49.9, 19.3], [49.87, 18.8], [50.05, 17.4], [50.25, 15.9], [50.4, 17.4], [50.55, 18.7],
      [50.5, 19.3], [50.65, 20.6], [51.95, 21.4], [51.9, 21], [52.05, 20], [52.25, 18.6], [52.45, 20], [52.55, 21], [52.55, 21.6], [54.5, 22.5],
      [57.4, 23.2], [57.55, 22.6], [57.9, 21.7], [58, 21], [57.9, 20.3], [58.15, 18.5], [58.45, 15.8], [58.75, 18.4], [58.98, 20.4], [58.85, 21],
      [59.05, 22], [59.15, 23], [59.15, 25], [58.97, 25.4], [58.95, 43.3], [59.2, 43.8], [59.2, 44.9], [54.4, 45.2], [54.2, 44.1], [53.3, 44.5],
      [51.6, 45.9], [50, 46.35], [47.7, 46.8], [47.6, 44.5], [45, 45], [42.3, 44.2], [42.2, 43.4], [42.6, 42.4], [42.55, 41.6], [42.75, 41.2],
      [42.9, 30], [43.05, 26.3], [42.95, 25.6], [43.1, 24.8], [42.75, 23.7], [42.45, 22.6], [42.45, 22], [42.65, 21.4], [42.75, 17], [42.45, 16.2],
      [42.45, 15.5], [43.35, 14.7], [43.4, 14], [43.7, 13.5], [44, 13.2], [43.95, 12.6], [43.85, 12], [44.15, 10],
    ],
    holes: [
      [
        [45.15, 26.3], [45.3, 25], [45.6, 24.2], [46, 23.3], [46.6, 22.85], [47.1, 23.2], [47.7, 24.5], [48.1, 26.3], [48.3, 27.9], [48.1, 28.3],
        [48.4, 29.3], [48.5, 30.5], [48.5, 37], [48.4, 44], [48.2, 45], [48, 46.4], [47.75, 46.8], [45, 45], [45.05, 42.2], [45.1, 41.4], [45, 40],
        [45.15, 30],
      ],
      [
        [50.45, 27.4], [50.7, 26.5], [51.2, 25.5], [51.9, 24.8], [52.6, 25], [52.95, 25.6], [53.2, 26.6], [53.4, 28.3], [53, 28.9], [52.85, 29.2],
        [52.95, 29.8], [53.15, 30.4], [53.2, 31], [53.15, 43], [52.97, 43.6], [53, 44.6], [52, 45.5], [51, 46], [50.3, 46.2], [50.25, 45.3],
        [50.1, 44.3], [50.15, 44], [50.05, 43.6], [50.05, 31], [50.1, 30.2], [50.5, 28.7], [50.55, 28.2],
      ],
      [
        [54.75, 28.9], [54.8, 28.5], [55.1, 27.5], [55.6, 26.6], [56.3, 26.1], [56.9, 26.3], [57.1, 27], [57.25, 27.6], [57.15, 28], [57.2, 43],
        [57, 43.3], [57, 45.1], [54.7, 45.2], [54.65, 44.6], [54.5, 43.5], [54.45, 43], [54.45, 31], [54.4, 30.6], [54.55, 30], [54.7, 29.3],
      ],
    ],
  },
  {
    ...FAR, name: 'rightArcade', base: 43.8, edge: 3, shape: [
      [70.42, 14.1], [70.75, 16.5], [71.08, 18.9], [70.85, 19.4], [70.95, 20.2], [71.4, 20.9], [71.3, 21.5], [71.5, 22.5], [73.4, 21], [73.35, 20.4],
      [73.55, 18.5], [73.85, 20.6], [74.7, 19.8], [74.65, 18.6], [74.87, 15.8], [75.25, 18.5], [75.15, 19.5], [76.5, 18], [77.8, 15.9], [79.05, 13.4],
      [79.05, 12.7], [78.9, 12.3], [78.7, 11.7], [79.6, 10.3], [79.55, 9.3], [79.95, 8.6], [80.05, 8], [79.9, 7.4], [79.95, 6.9], [80.32, 2.6],
      [80.98, 7], [80.95, 7.7], [80.8, 8.2], [81.5, 9], [81.55, 9.9], [82.4, 10.5], [82.4, 11.3], [82.2, 11.8], [82.3, 17], [82.65, 17.3],
      [82.6, 17.9], [82.4, 18.9], [82.1, 19.7], [82.15, 20.9], [82.05, 21.3], [82.25, 28], [82.5, 35], [82.7, 37.2], [82.9, 37.9], [82.8, 38.8],
      [82.3, 41], [77, 40.6], [69.8, 40.2], [70.1, 37], [70.05, 28], [69.95, 24.6], [69.75, 24.1], [69.6, 23.3], [69.9, 22.3], [69.75, 21.1],
      [70.15, 20.2], [70.2, 19.4], [69.98, 18.9], [70.2, 16.6],
    ],
    holes: [
      [[71.65, 26.5], [72, 27.3], [72.15, 28.3], [72.02, 28.6], [72.1, 29.1], [72.4, 30], [72.5, 31], [72.5, 37.2], [72.4, 37.7], [72.4, 40.4], [71.65, 40.3]],
      [
        [73.9, 28.3], [74, 27], [74.4, 25.4], [74.9, 24.3], [75.5, 23.8], [76, 24.5], [76.15, 25.6], [76.1, 26.1], [76.5, 27.3], [76.55, 28.2],
        [76.7, 31], [76.85, 37.3], [76.7, 37.8], [76.7, 40.6], [74.05, 40.4], [74, 38], [73.8, 37.4], [73.7, 30.4], [73.8, 29.9], [74, 29.2],
        [73.98, 28.6],
      ],
      [
        [78.15, 25.2], [78.2, 23], [78.5, 21.2], [79, 20.2], [79.45, 19.8], [79.8, 20.6], [79.75, 21.1], [79.95, 22], [80, 26], [80.3, 37.3],
        [80.1, 37.8], [80.1, 40.8], [78.7, 40.6], [78.6, 38.2], [78.35, 37.5], [78.1, 28], [78.3, 26.5], [78.4, 25.5],
      ],
    ],
  },
  {
    // Its last arch is broken off behind the great arcade.
    ...FAR, name: 'leftRuin', base: 36, edge: 3, shape: [
      [35.35, 30.8], [36.6, 30.4], [37.5, 31], [39.4, 32.8], [39.6, 33.1], [42.8, 34.6], [45.1, 35.6], [48.3, 36.7], [48.7, 37.5], [48.45, 38.2], [48.75, 38.9], [48.3, 39.7],
      [47.95, 39.6], [47.7, 39.5], [47.2, 40], [47.1, 47], [37, 48],
      [35.8, 47.5], [36, 38.3], [35.85, 37.9], [35.8, 37.3], [35.95, 37.1], [35.95, 36], [35.85, 34.8], [35.5, 34.1], [35.6, 33.7], [35.75, 32.4],
      [35.55, 32.2], [35.4, 31.6],
    ],
    holes: [
      [
        [37.45, 38.5], [37.5, 37.3], [37.9, 36.2], [38.4, 35.7], [38.9, 36.2], [39.2, 37.3], [39.3, 38.8], [39.15, 39.1], [39.2, 39.7], [39.3, 40],
        [39.2, 48], [37.05, 48], [37.1, 45], [37.3, 38.7],
      ],
      [
        [40.5, 39], [40.6, 38.2], [41, 37.3], [41.5, 37.2], [41.9, 37.7], [42.2, 39], [42.3, 41], [42.3, 47], [40.2, 47.5], [40.3, 44.8], [40.4, 40.2],
        [40.5, 39.6],
      ],
      [[45.05, 38.2], [45.4, 38.4], [45.8, 39.3], [46.1, 40.5], [46.1, 47], [45.05, 47]],
    ],
  },
  {
    ...FAR, name: 'rightRuin', base: 36, edge: 3, shape: [
      [82.2, 30.9], [85, 29], [88.5, 26.6], [90, 26.2], [90.1, 27.3], [89.75, 27.9], [89.7, 29.5], [89.4, 30.7], [89.3, 32.6], [89.55, 32.9],
      [89.5, 33.5], [89.3, 33.9], [89.35, 41.9], [89.3, 44], [82.2, 42],
    ],
    holes: [
      [[82.6, 33.8], [83.1, 33.8], [83.5, 34.5], [83.6, 35.1], [83.55, 35.4], [83.6, 35.8], [83.8, 36.1], [83.85, 41], [82.4, 41]],
      [
        [85, 35.4], [85.1, 34], [85.4, 32.7], [86, 31.8], [86.7, 31.9], [87.2, 32.9], [87.3, 33.5], [87.2, 33.8], [87.4, 34.2], [87.6, 36],
        [87.65, 43], [85, 42], [85, 36],
      ],
    ],
  },
  {
    // An arch of the old bridge, whose foot nobody has ever seen.
    ...FAR, name: 'lostArch', base: 40, edge: 4, shape: [
      [0, 36.4], [2.6, 36], [3.4, 36.3], [3.9, 36.8], [5.2, 37.3], [6.3, 38.7], [9.1, 37.9], [10.2, 38.8], [10.8, 39.5], [12, 39.5], [13.2, 40.4],
      [13.1, 41.2], [12.9, 41.8], [12.95, 43.2], [12.6, 43.7], [12.4, 44.9], [11.8, 45.2], [11.9, 47], [11.6, 47.4], [11.7, 48.7], [11.5, 49],
      [11.3, 58], [11.1, 64], [11, 68], [7.1, 68], [7.3, 60], [7.6, 49.5], [7.4, 48.4], [7.6, 47.8], [7.3, 46.8], [7.5, 46.2], [6.9, 44.2],
      [3, 44.7], [1.5, 45.3], [0.6, 46.5], [0, 47.8],
    ],
  },
];

// =========================================================================
// THE AREA
// =========================================================================
const cleared = (chapterId) => (campaign) => campaign.completedChapters.includes(chapterId);
const not = (condition) => (campaign) => !condition(campaign);
const hasFound = (secretId) => (campaign) => campaign.world.discoveredSecrets.includes(secretId);
const both = (first, second) => (campaign) => first(campaign) && second(campaign);
const isHour = (hour) => (campaign) => campaign.world.hour === hour;

/** The newest thing there is to say: `news` are [condition, words], the latest first; `otherwise` is for before. */
const tell = (news, otherwise) => (campaign) => news.find(([isTrue]) => isTrue(campaign))?.[1] ?? otherwise;

const FOUND_THE_BOATS = hasFound('secret_steps_boats');
const FOUND_THE_TIN = hasFound('secret_steps_tin');
const BEFORE_THE_DAWN = not(cleared(10));

export const OBSERVATORY_STEPS = {
  id: 'observatory_steps',
  cityId: 'observatory_quarter',
  name: 'Citadel Steps',
  subtitle: 'The Long Way up to an Empty Chair',
  summary: 'The marble stairs to a throne that nobody sits on, and that everybody has plans for.',
  music: 'lanterns_remember',
  skyGradient: 'linear-gradient(180deg, #d9a48f 0%, #f3cf9b 55%, #cfa79c 100%)',
  plan: { x: 77, y: 28 },
  // The sun has just come up behind the crystal. Below in the quarter the brightest hour is a blue one, with the first stars
  // still out, and up here it is the same sky.
  hours: {
    painted: 'morning',
    sky: [0.56, 0.8, 0.97],
    names: { day: 'Blue Hour' },
    nightSky: { stars: { area: [0, 0, 100, 42], amount: 80, shooting: [14, 32] } },
    day: {
      lit: [0.86, 0.96, 1.21], dim: [0.84, 0.97, 1.24], pale: 0.6, skyLow: [0.24, 0.43, 0.76], skyMiddle: [0.58, 0.73, 0.91], skyHigh: [0.92, 0.95, 1],
      skyTop: [0.54, 0.7, 1], windows: 0.7, stars: 0.4, beams: null,
    },
    evening: {
      lit: [0.93, 0.75, 0.74], dim: [0.58, 0.51, 0.81], skyLow: [0.4, 0.36, 0.65], skyMiddle: [0.84, 0.54, 0.6], skyHigh: [1, 0.78, 0.64], rim: [0.28, 0.17, 0.1],
    },
    // As lilac as the night over the quarter below. The moon is painted there, and there is only one.
    night: {
      lit: [0.56, 0.55, 0.86], dim: [0.38, 0.37, 0.68], skyLow: [0.13, 0.13, 0.32], skyMiddle: [0.37, 0.29, 0.5], skyHigh: [0.7, 0.54, 0.7],
      skyTop: [0.58, 0.64, 0.95], mist: [[0.66, 0.57, 0.76], [0.35, 0.29, 0.52]], rim: [0.13, 0.18, 0.3], windows: 1.01, lamplight: 0.82, bloom: 0.8,
    },
  },
  paths: [
    {
      to: 'observatory_quarter', here: { x: 50, y: 98.6 }, there: { x: 68.2, y: 46.7 }, when: cleared(3),
      lockText: 'The Sovereign Guard holds the stairs. Clear Chapter III (Citadel of the Sun-Crowned) to climb them in peace.',
    },
  ],
  spots: [
    {
      id: 'spot_steps_cosima',
      kind: 'npc',
      name: 'Cosima',
      role: 'Up Here Every Morning',
      spriteKey: 'oriel',
      x: 40.6,
      y: 68.4,
      facing: 'right',
      getDialogue: tell([
        [both(FOUND_THE_BOATS, cleared(10)), '“The little boats are on my windowsill now, and they all point at the door. I did not do that. …All right, I did.”'],
        [both(FOUND_THE_BOATS, isHour('night')), '“Boats? He told me that he threw the peel away! …One moment, dear. It is only the night air.”'],
        [both(FOUND_THE_BOATS, isHour('day')), '“Boats? He told me that he threw the peel away! …One moment, dear. It is a little windy up here.”'],
        [FOUND_THE_BOATS, '“Boats? He told me that he threw the peel away! …One moment, dear. The sun is right in my eyes.”'],
        [cleared(10), '“I pack three cups these days. There is always somebody up here who needs to sit down. And now they may!”'],
        [cleared(7), '“Two cups, dear. One is mine, and one is for whoever arrives out of breath. Today that is you.”'],
      ], '“Twelve years I carried the prince his breakfast. The tea always came back cold. The orange never came back at all.”'),
    },
    {
      id: 'spot_steps_brida',
      kind: 'npc',
      name: 'Brida',
      role: 'Stonemason',
      spriteKey: 'hanna',
      x: 63.4,
      y: 88.6,
      facing: 'left',
      talkSpot: { x: 53.8, y: 89.2 },
      getDialogue: tell([
        [cleared(10), '“Finished! From today on, whoever trips on these stairs does it all by themselves.”'],
        [cleared(7), '“They ask me if I can move the throne. Of course I can. Now they are fighting about where to.”'],
      ], '“Somebody threw a fireball at my grandfather’s stairs. It was a good one, too. I would like a word with that person.”'),
    },
    {
      id: 'spot_steps_ambrose',
      kind: 'npc',
      name: 'Ambrose',
      role: 'Court Historian',
      spriteKey: 'garrick',
      x: 57.2,
      y: 46.5,
      facing: 'right',
      talkSpot: { x: 60.9, y: 47.4 },
      getDialogue: tell([
        [cleared(10), '“I wrote that this chair must stay empty forever. Then my knees gave out. It is a very good chair.”'],
        [cleared(7), '“My book about the crown has a last page. I keep moving it. People will not stop doing things!”'],
      ], '“Do not dust the throne, please! That is the dust of the last day of a kingdom. I have labeled most of it.”'),
    },
    {
      id: 'spot_steps_lotte',
      kind: 'npc',
      name: 'Lotte',
      role: 'Queen for One Minute',
      spriteKey: 'child_girl',
      scale: 0.74,
      x: 64.4,
      y: 50.6,
      facing: 'left',
      talkSpot: { x: 60.4, y: 51.4 },
      getDialogue: tell([
        [cleared(10), '“I gave the crown back. It was only paper, but it itched. Now I am going to be a mason.”'],
        [cleared(7), '“When I was queen I gave everybody a second Sunday. Nobody has noticed yet.”'],
      ], '“I am queen until that cloud is gone. Then it is my brother’s turn. All he ever orders is soup.”'),
    },
    {
      id: 'spot_steps_throne',
      kind: 'examine',
      name: 'The Empty Throne',
      role: 'Seat of the Sun-Crowned',
      icon: '👑',
      x: 62.7,
      y: 45.9,
      examineLines: tell([
        [cleared(10), [
          'There is a new sign: “Please sit down. One at a time. No crowns.” And somebody has brought a cushion.',
          'I tried it for a moment. From up here you only ever see the tops of people’s heads. No wonder.',
        ]],
        [cleared(7), [
          'A paper sign: “Do not sit.” Below that, in another hand: “Why not?” Below that: “We will discuss it on Thursday.”',
          'The left armrest is worn thin. He must have held on to it very tightly.',
        ]],
      ], [
        'So this is the chair. It looked much bigger with somebody angry in it.',
        'The left armrest is worn thin. He must have held on to it very tightly.',
      ]),
    },
    {
      id: 'spot_steps_crystal',
      kind: 'examine',
      name: 'The Great Crystal',
      role: 'It Hums',
      icon: '💎',
      x: 66.1,
      y: 46.4,
      examineLines: tell([
        [cleared(10), [
          'It sings now. If you put your ear to it, there is a whole choir in there, and one of them is always late.',
          'An old root holds it the way you would hold a full cup. It has not spilled a drop.',
        ]],
      ], [
        'It hums so low that I feel it in my teeth. Haribon hums back.',
        'He wanted to drink the whole sky through this. Now it just glows, and the pigeons warm their feet on it.',
      ]),
    },
    {
      id: 'spot_steps_ball',
      kind: 'examine',
      name: 'Stone Ball',
      role: 'Worn Smooth',
      icon: '🪨',
      x: 49.2,
      y: 54.4,
      examineLines: [
        'Everybody who had to go up to the king patted this ball for luck. One side is as smooth as an egg.',
        'I have patted it as well. You never know who is sitting up there.',
      ],
    },
    {
      id: 'spot_steps_scorch',
      kind: 'examine',
      name: 'Burnt Step',
      role: 'Smells of Smoke',
      icon: '🔥',
      x: 55.6,
      y: 61.8,
      examineLines: tell([
        [cleared(10), [
          'Brida could have scrubbed it off. She has carved a tiny date beside it instead.',
          'This is where we stood that morning. I remember it louder.',
        ]],
      ], [
        'A gray smudge, shaped a bit like a pointed hat. Corvus says that he has never seen it before.',
        'This is where we stood that morning. I remember it louder.',
      ]),
    },
    {
      id: 'spot_steps_crack',
      kind: 'examine',
      name: 'Cracked Step',
      role: 'Under Repair',
      icon: '🔨',
      x: 56.4,
      y: 89.4,
      examineLines: tell([
        [cleared(10), [
          'You can still see the crack, if you know where. The mason says that a stair may remember something.',
          'It does not wobble any more. I miss it a little.',
        ]],
      ], [
        'One crack, right across three steps. The mason has given it a number, and beside the number, a sad face.',
        'It wobbles. Everybody who lives here steps over it without looking. I did not.',
      ]),
    },
    {
      id: 'spot_steps_arch',
      kind: 'examine',
      name: 'The Lost Arch',
      role: 'A Gate without a Bridge',
      icon: '☁️',
      x: 20.6,
      y: 88.6,
      examineLines: [
        'A gate far out in the clouds, and no bridge to it. The clouds walk through it all day long.',
        'Haribon has picked that column for himself. He makes a better king than most.',
      ],
    },
  ],
  secrets: [
    {
      id: 'secret_steps_tin',
      name: 'Loose Block by the Handrail',
      x: 80.8,
      y: 83.6,
      hint: 'One block beside the handrail wobbles, and something rattles behind it like old biscuits…',
      discoveryTitle: 'A Night Guard’s Treasure!',
      discoveryText: 'A biscuit tin with Gold and Sky-Shards in it. On the lid: “Property of A., night watch. The cake is from last year. Do not.”',
      rewards: { gold: 170, shards: 2, rep: 40 },
    },
    {
      id: 'secret_steps_boats',
      name: 'Behind the Throne',
      x: 59.6,
      y: 45.6,
      hint: 'Something small and orange stands in a row behind the throne, where no visitor ever looks…',
      discoveryTitle: 'A Fleet of Orange Peel!',
      discoveryText: 'Little boats, cut from orange peel and dried as hard as wood. The proudest has a Triad card for a sail. Below it: “For Cosima, when I am big.” The cargo is Gold and Sky-Shards!',
      rewards: { gold: 200, shards: 3, rep: 45, card: 'corsair_flagship' },
    },
  ],
  people: [
    {
      id: 'tf_florian',
      name: 'Florian',
      role: 'Student, Counting',
      spriteKey: 'teo',
      speed: 4,
      hours: { day: null }, // he counts when it is quiet, and sleeps when there are lectures
      route: [
        { x: 47, y: 93.6, wait: 3 }, { x: 49.4, y: 82.6 }, { x: 50.6, y: 74.2, wait: 2 }, { x: 50.4, y: 65.4 }, { x: 54.6, y: 52.8, wait: 5 },
        { x: 50.4, y: 65.4 }, { x: 50.6, y: 74.2 }, { x: 49.4, y: 82.6 },
      ],
      lines: [
        { text: 'One hundred and twelve! The mason had one step out for repairs! All this time, ONE STEP OUT!', when: cleared(10) },
        { text: 'One hundred and eleven again. I even went up backward. My professor calls that a result.', when: both(cleared(7), BEFORE_THE_DAWN) },
        { text: 'The guard says one hundred and twelve steps. I get one hundred and eleven. One of us is lying.', when: not(cleared(7)) },
        { text: 'I count before breakfast and after supper. The lectures in between are good for sleeping.', when: isHour('evening') },
        { text: 'At night nobody says good morning. Ninety-four, ninety-fi… You did that on purpose.', when: isHour('night') },
        { text: 'Ninety-seven, ninety-eight, ninety… good morning! …One. Two. Three.' },
        { text: 'The Magister wakes us at four to look at the dawn. I look at it through my eyelids.' },
        { text: 'Please do not say any numbers.' },
      ],
    },
    {
      id: 'tf_emil',
      name: 'Emil',
      role: 'The Whole Army',
      spriteKey: 'child_boy',
      scale: 0.7,
      speed: 7,
      hours: HOME_AT_NIGHT,
      route: [
        { x: 73, y: 78, wait: 3 }, { x: 62, y: 74 }, { x: 60, y: 65, wait: 2 }, { x: 61, y: 55, wait: 4 }, { x: 60, y: 65 }, { x: 62, y: 74 },
      ],
      lines: [
        { text: 'We have peace now, so the army has the afternoon off. The army would like some soup.', when: cleared(10) },
        { text: 'The mason let me hold her hammer. The army is very proud today.', when: both(cleared(7), BEFORE_THE_DAWN) },
        { text: 'My sister is queen up there, and I am the army. Could you be the enemy for a minute?', when: not(cleared(7)) },
        { text: 'The army has to be in bed when it gets dark. It has asked for five more minutes.', when: isHour('evening') },
        { text: 'Halt! Who goes there? …Sorry. You may go there.' },
        { text: 'The queen lives upstairs, so the army has to run. That is not fair.' },
        { text: 'I ran all the way up without a break! Two breaks. They were short.' },
      ],
    },
  ],
  banter: [
    { id: 'bt_steps_tala', speakerId: 'tala', text: 'Yes, Haribon, very impressive. Now try it with legs.', when: BEFORE_THE_DAWN },
    { id: 'bt_steps_tala_dawn', speakerId: 'tala', text: 'Last time I ran up here, I was too angry to look around. It is beautiful. That makes me a bit angry, too.', when: cleared(10) },
    { id: 'bt_steps_kaelen', speakerId: 'kaelen', text: 'A solid gold back rest, and not one of us thought to bring a cart. We are terrible pirates, boss.' },
    { id: 'bt_steps_astrid', speakerId: 'astrid', text: 'Four winters I stood on the ninth step. Good view, cold feet. I was so sure that I was guarding something.', when: not(FOUND_THE_TIN) },
    { id: 'bt_steps_astrid_tin', speakerId: 'astrid', text: 'You have found my tin! I looked for it for two years. …You did not eat the cake, did you?', when: FOUND_THE_TIN },
    { id: 'bt_steps_lucian', speakerId: 'lucian', text: 'One leap, and I would be at the top. But then I would have to stand there alone and wait for you.' },
    { id: 'bt_steps_elowen', speakerId: 'elowen', text: 'He did not sleep for a month, and nobody dared to tell him to. That is the loneliest thing I know.' },
    { id: 'bt_steps_corvus', speakerId: 'corvus', text: 'The mason asked me who burnt her step. I said that it was the weather. She asked me which weather.', when: BEFORE_THE_DAWN },
    { id: 'bt_steps_corvus_dawn', speakerId: 'corvus', text: 'We used to do our homework up here, he and I. He always let me have the side with the sun.', when: cleared(10) },
    { id: 'bt_steps_vaan', speakerId: 'vaan', text: 'Did you see that handrail? All the way down in one go! …What? Somebody has to test it.' },
    { id: 'bt_steps_dorian', speakerId: 'dorian', text: 'The best seat in the house, and nobody wants it. I have won chairs like that. You never get rid of them.' },
  ],
  layout: {
    image: './assets/areas/observatory_steps.jpg',
    spawn: { x: 50, y: 92.6, facing: 'right' },
    ground: [[
      [10.5, 100], [14.5, 94], [19.4, 88.4], [24.2, 82.6], [28.4, 78.2], [31.8, 74.4], [34.4, 71.4], [36.6, 68.4], [40.2, 63], [43.6, 58.6],
      [45.6, 56], [47.2, 54], [49, 52.6], [50.4, 50.8], [52.3, 48.6], [53.6, 46.8], [54.6, 45.6], [66.4, 44.6], [66.8, 46.4], [67.4, 50.6],
      [68, 51.8], [68.6, 54.4], [69.8, 58.6], [71.3, 63], [73.4, 68], [76, 73.4], [79.2, 79.6], [83.4, 87], [90, 97.4], [91, 100],
    ]],
    holes: [],
    covers: [],
    shade: '74, 48, 52',
    sky: { birds: 0, eagle: true, y: [10, 34] },
    glows: [{ x: 64, y: 22, r: 12, color: 'rgba(120, 240, 232, 0.3)' }],
    lamps: [],
    fires: [],
    emitters: [
      { kind: 'mote', area: [30, 30, 90, 90], colors: ['#fff2c8', '#b8fff4'] },
      { kind: 'petal', area: [5, 5, 95, 95], colors: ['#ffe9d2', '#f6c6b6'] },
    ],
  },
  scene: {
    ground: [
      [47, 47.3], [47.7, 46.8], [50, 46.4], [51.7, 45.9], [53.2, 44.6], [54.1, 44], [54.25, 45.3], [57, 45.1], [60.3, 44.75], [63, 44.4], [66.85, 43.95],
      [66.85, 43.15], [67.9, 42.9], [69.5, 44], [71, 54], [73, 58], [76, 65], [79.5, 71], [82, 75.5], [84.5, 80], [87, 83.8], [90, 88], [93, 92.6],
      [96, 96.6], [101, 102.5], [106, 108], [-4, 108], [0, 101.6], [3, 98.2], [8, 93.2], [12, 89], [15, 85.8], [20, 80.2], [25, 75.4], [30, 70.2], [34, 66],
      [38, 61], [42, 56], [45, 52], [46, 50],
    ],
    rim: [[-8, 108], [108, 108]],
    things: [...HANDRAILS, ...HALL],
    // Tips of spires, a pale vine and dark seams that would stay behind in the sky.
    erase: [
      [[58, 15], [58.9, 15], [59.1, 19], [57.8, 19]], [[70, 13.2], [70.9, 13.2], [71.2, 18], [69.8, 18]], [[74.4, 15], [75.4, 15], [75.5, 19], [74.3, 19]],
      [[73.1, 17.6], [74, 17.6], [74.2, 20.6], [73, 20.8]], [[49.9, 14.9], [50.6, 14.9], [50.8, 19], [49.7, 19]], [[51.9, 17.8], [52.6, 17.8], [52.8, 21], [51.7, 21]],
      [[50, 36.4], [52.4, 36.4], [52.4, 45], [50, 46]], [[45, 37.6], [48.4, 38.4], [48.4, 46], [45, 46]], [[78.6, 36], [80.2, 36], [80.2, 40.6], [78.6, 40.4]],
      [[18, 67.4], [36, 52.2], [36, 54], [18, 69.4]], [[82, 30], [90.4, 25.6], [90.4, 27], [82, 32]], [[67.8, 25.4], [68.8, 25.4], [68.8, 30.4], [67.8, 30.4]],
      [[91, 60], [95.6, 57], [95.6, 66], [91, 66]], [[12.4, 48.6], [17.6, 48.4], [17.6, 52], [12.4, 52.8]], [[5.8, 48], [8, 48], [8, 70], [5.6, 70]],
    ],
    sky: { line: 101, drift: [0.01, -0.001], haze: 0 },
    mist: [
      // The lost arch stands on nothing, and so does the rock below the terrace.
      { x: 9.5, y: 66.8, size: 13, base: 42, dense: 1 },
      { x: 5, y: 72, size: 17, base: 42.2, dense: 0.9 },
      { x: 82, y: 66, size: 15, base: 48.2, dense: 0.85 },
      { x: 90, y: 66.5, size: 12, base: 48.4, dense: 0.95 },
      { x: 97, y: 71, size: 18, base: 48.6, dense: 0.6 },
      { x: 24, y: 76, size: 24, base: 41, dense: 0.45 },
      { x: 38.5, y: 47.4, size: 9, base: 43, dense: 0.5 },
    ],
    windows: [
      { x: 63.9, y: 18, w: 4, h: 22, base: 44.1, kind: 'crystal', glow: 0.55, reach: 7, shine: 6 },
      { x: 66.4, y: 29, w: 1.4, h: 9, base: 44.1, kind: 'crystal', glow: 0.4, reach: 3, shine: 3 },
      // What the crystal throws on the stairs at night. The light itself is behind the throne.
      { x: 63, y: 42, w: 2, h: 2, base: 44.1, kind: 'crystal', glow: 0.6, reach: 1, pool: 17, late: true },
    ],
    air: {
      wind: 0.6, dust: [0.98, 0.93, 0.84],
      petals: { kind: 'petal', area: [2, 4, 98, 96], amount: 16, colors: [[1, 0.93, 0.84], [0.98, 0.8, 0.74], [1, 0.86, 0.62]] },
      motes: { kind: 'mote', area: [38, 14, 84, 92], amount: 26, colors: [[1, 0.94, 0.7], [0.72, 1, 0.95]] },
      sparkles: { x: 64, y: 30, w: 7, h: 26, base: 44.1, amount: 16, color: [0.7, 1, 0.95] },
      birds: { count: 6, x: 26, y: [14, 34], color: [0.52, 0.36, 0.36], size: 0.8 },
    },
    evening: {
      sun: [0.74, 0.62, 0.48], shade: [0.76, 0.69, 0.78], shadow: [0.24, 0.16, 0.24, 0.5], cast: [-0.34, 0.42],
      from: [64, 13], warm: [1.02, 0.99, 0.94], cool: [0.93, 0.93, 1.01], rich: 1.07, spot: 0.12, blur: 0.5, haze: [0.99, 0.88, 0.76],
      beams: { color: [1, 0.92, 0.7], strength: 0.13, reach: 1.1 },
      mist: [[1, 0.94, 0.84], [0.93, 0.79, 0.76]], bloom: 0.5, vignette: 0.24,
    },
    life: {
      workers: [
        {
          id: 'steps_perpetua', name: 'Perpetua', spriteKey: 'rhea', x: 64.8, y: 67, facing: 'right', job: 'chat', with: 'steps_konrad',
          hours: {
            evening: { lines: ['Motion nine: we all go home.', 'Who is against it? …Konrad!', 'Then we vote again. On Thursday.'], bye: 'The meeting is closed! Somebody write that down.' },
            night: null,
          },
          lines: ['Motion one: we sell the throne and mend the roofs.', 'Motion two: we make it a fountain.', 'Motion three: we plant beans in it.', 'Motion four: lunch.'],
        },
        {
          id: 'steps_konrad', name: 'Konrad', spriteKey: 'ansgar', x: 70.8, y: 66.8, facing: 'left', job: 'chat', with: 'steps_perpetua',
          hours: { evening: { lines: ['I second that. My feet second that.', 'I only wanted to see what happens.', 'It is always Thursday with you.'] }, night: null },
          lines: ['And who would buy it? It does not go under any table.', 'And who mops the stairs then? Me.', 'Beans! Now that is a government.', 'Carried! I have always said that this council can work.'],
        },
      ],
      ways: { quarter: [[50, 98.6], [50, 148]] }, // down the stairs
      regulars: {
        spot_steps_cosima: {
          hours: {
            evening: { greeting: 'The last cup of the day, dear. By now it is mostly sugar.' },
            night: { greeting: 'You are up late, dear. I am only up very early.' },
          },
        },
        spot_steps_brida: {
          hours: {
            morning: { greeting: 'I come before the feet do. Stone listens better then.' },
            night: { greeting: 'No hammering after dark, says the council. So I only look at it sternly.' },
          },
        },
        spot_steps_ambrose: { hours: { night: { greeting: 'At night I read my chapters to the throne. It has not interrupted me once.' } } },
        spot_steps_lotte: { hours: { night: { greeting: 'There is a law that I may stay up. I made it myself, just before bedtime.' } } },
      },
      flocks: [{ x: 73, y: 88.4, count: 4, spread: 4.4, kind: 'dove' }, { x: 60.6, y: 48, count: 3, spread: 2, kind: 'dove' }],
    },
    people: [[45, 0.68], [53, 0.9], [75, 1.6], [100, 2.3]],
    camera: { near: 0.66, far: 1.7, wide: 1 },
    title: { top: 13, x: 22 },
  },
};
