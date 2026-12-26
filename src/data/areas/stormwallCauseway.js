// The Vault Causeway: a narrow bridge from the gates of Stormwall to the First Sky-Vault. See ../areas.js.

// =========================================================================
// THE WIND WHEELS
// =========================================================================
/** `count` points on an ellipse of the painting around [x, y]. */
function ellipse([x, y], wide, high, count = 28) {
  return Array.from({ length: count }, (_, i) => {
    const turn = (i / count) * Math.PI * 2;
    return [x + Math.sin(turn) * wide, y - Math.cos(turn) * high];
  });
}

/** The spokes of a wheel as thin outlines. `turns` are degrees from the top, `wide` and `high` half the size of the wheel. */
function spokes([x, y], wide, high, turns) {
  return turns.map((degrees) => {
    const [across, up] = [Math.sin((degrees * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)];
    const at = (out, aside) => [x + (across * out + up * aside) * wide, y - (up * out - across * aside) * high];
    return [at(0.06, -0.035), at(0.56, -0.03), at(0.56, 0.03), at(0.06, 0.035)];
  });
}

const TURNS = 2; // per minute
const TOWER = { shadow: false, haze: 0 };
// A thing that is cut away and never drawn: what is left of the painted original beside something that moves by itself.
const TAKEN_AWAY = { ...TOWER, edge: 0, repeat: 0 };
const LEFT_HUB = [14, 24.7];
const RIGHT_HUB = [86.8, 24.3];
const LEFT_GEAR = [20.85, 27.2];
const RIGHT_GEAR = [79.6, 26.9];

/** An outline and the same a little to every side: everything within a few pixels of it. */
function around(outline, across = 0.4, down = 0.75) {
  const shifts = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
  return shifts.map(([right, below]) => outline.map(([x, y]) => [x + right * across, y + below * down]));
}

/** A piece of a wheel seen at an angle, like a slice of cake: from `start` to `end` degrees, clockwise from the top. */
function slice([x, y], wide, high, start, end, inner) {
  const at = (degrees, out) => [x + Math.sin((degrees * Math.PI) / 180) * wide * out, y - Math.cos((degrees * Math.PI) / 180) * high * out];
  const steps = Array.from({ length: 9 }, (_, i) => start + ((end - start) * i) / 8);
  return [...steps.map((degrees) => at(degrees, 1)), ...steps.reverse().map((degrees) => at(degrees, inner))];
}

/** A gear seen at an angle: one eighth of its lit face and of the dark side of its teeth behind it, eight times around. */
function gear(name, [x, y], back, base, side) {
  const behind = [x + back, y + 0.3];
  const spin = (middle) => [...middle, side * TURNS, 0.44];
  const piece = (from, to) => (side > 0 ? [from, to] : [-to, -from]);
  return [
    { ...TAKEN_AWAY, name: `${name}Rest`, base: base - 0.05, shape: [ellipse([x, y], 3, 11.4), ellipse(behind, 3.1, 11.5)] },
    { ...TOWER, name: `${name}Teeth`, base, edge: 3, repeat: 8, shape: slice(behind, 2.6, 10.6, ...piece(-101, -55), 0.5), spin: spin(behind) },
    { ...TOWER, name: `${name}Face`, base: base + 0.1, edge: 3, repeat: 8, shape: slice([x, y], 2.55, 10.5, ...piece(-10, 36), 0.02), spin: spin([x, y]) },
  ];
}

const LEFT_BLADES = [
  [[11.2, 9.2], [11.8, 8.8], [12.7, 9.2], [13, 10.5], [13.6, 16.6], [12.6, 17.9], [12.3, 16.5]],
  [[15.65, 9.8], [16.55, 12.8], [16.2, 15.5], [15.6, 18.9], [15, 17.7], [15, 15.5]],
  [[16.1, 21], [18.5, 17], [19.2, 17.6], [18.8, 20], [16.2, 22.3]],
  [[16.8, 24.6], [19.6, 25], [20.2, 27.5], [19.6, 29], [16.7, 26.9]],
  [[15.2, 30.5], [15.9, 29.8], [17.3, 36], [16.3, 38.3]],
  [[13.5, 32.6], [14.3, 32.6], [14.7, 38.5], [14.3, 39.5], [13.5, 38.8]],
  [[10, 35.1], [11.7, 30.6], [12.6, 31], [12.4, 33.5], [11.1, 37.9]],
  [[7.7, 30.2], [7.9, 27], [8.5, 25.6], [11.2, 25], [11.3, 27.6], [8.1, 30.2]],
  [[7.85, 17.2], [8.2, 15.9], [9.7, 15.1], [11.8, 20], [11.2, 22.2]],
];
const LEFT_LEGS = [
  [[10.3, 24], [11.4, 23.3], [11.4, 29.4], [10.5, 28.6]],
  [[11.4, 28], [13.3, 25.5], [13.3, 29], [12, 38.8], [10.2, 38.8]],
  [[12.6, 30], [13.2, 30], [13.5, 39.6], [12.4, 39.6]],
];
const LEFT_FRONT_LEG = [[16.2, 28.6], [17.8, 28.6], [17.2, 38.2], [15.3, 38.2]]; // between wheel and gear, nearer than the wheel
const LEFT_HUB_SHAPE = [
  [13.2, 24.4], [13.6, 22.8], [14.2, 22.6], [14.7, 23.9], [15, 23], [15.6, 22.6], [16, 22.8], [16.3, 21.9], [17.6, 21.8],
  [18, 25], [17.6, 29.2], [16.6, 29.2], [16, 27.6], [15.2, 27], [14.8, 26], [14.4, 27.1], [13.7, 27], [13.2, 25.8],
];
const LEFT_STAND = [
  [20.4, 27.2], [21, 25.7], [22, 25.6], [22.5, 27.2], [22.4, 29.4], [23, 33.6], [22.8, 36], [22.2, 34.5], [21.7, 30], [21.4, 30],
  [20.3, 38.8], [18.7, 38.8], [20.2, 29],
];

const LEFT_WHEEL = [
  {
    ...TAKEN_AWAY, name: 'leftTraces', base: 81.9, shape: [
      ...[...LEFT_BLADES, ...LEFT_LEGS, LEFT_FRONT_LEG, LEFT_HUB_SHAPE, LEFT_STAND].flatMap((outline) => around(outline)),
      ellipse([13.6, 24.85], 3.1, 8.7), ellipse(LEFT_GEAR, 3.1, 11.5), ellipse([19.6, 27.5], 3.2, 11.6),
    ],
  },
  {
    ...TOWER, name: 'leftLegs', base: 82, edge: 4, shape: LEFT_LEGS,
  },
  {
    ...TOWER, name: 'leftBlades', base: 82.1, repeat: 9, spin: [...LEFT_HUB, TURNS, 0.71], shape: LEFT_BLADES[0],
  },
  {
    ...TOWER, name: 'leftSpokes', base: 82.2, repeat: 9, edge: 2, spin: [...LEFT_HUB, TURNS, 0.71],
    shape: spokes(LEFT_HUB, 6.2, 15.5, [-15]),
  },
  {
    ...TOWER, name: 'leftHoop', base: 82.3, edge: 2,
    shape: ellipse([13.55, 24.85], 2.65, 7.95), holes: [ellipse([13.75, 24.85], 2.02, 7.1)],
  },
  {
    ...TOWER, name: 'leftHub', base: 82.4, edge: 4, shape: LEFT_HUB_SHAPE,
  },
  {
    ...TOWER, name: 'leftFrontLeg', base: 82.38, edge: 4, shape: LEFT_FRONT_LEG,
  },
  {
    // Two blades are painted behind the gear and the leg. What shows between them is no blade: without it, the hidden
    // blades take their color from the others.
    ...TAKEN_AWAY, name: 'leftInk', base: 82.35, shape: [
      [[16.4, 23.6], [20.8, 23.6], [20.8, 30], [16.4, 30]], [[14.9, 29.2], [18, 29.2], [18, 39], [14.9, 39]],
      [[18.2, 16], [19.8, 16], [19.8, 19], [18.4, 18.6]],
    ],
  },
  ...gear('leftGear', LEFT_GEAR, -1.25, 82.5, 1),
  {
    ...TOWER, name: 'leftStand', base: 82.7, edge: 3, shape: LEFT_STAND,
  },
];

const RIGHT_BLADES = [
  [[85.8, 7.9], [87, 8.3], [87.45, 9.8], [87.5, 15.9], [86.2, 16.3]],
  [[90.5, 9.2], [91.3, 12.4], [90.9, 13.7], [89.2, 18.8], [88.3, 17.2]],
  [[93.35, 18.6], [93.1, 22.8], [89.6, 23.9], [89.3, 21.5]],
  [[89.2, 27], [92.7, 31], [91.2, 33.3], [88.7, 29.6]],
  [[86.9, 31.8], [87.9, 31.8], [88.5, 38.5], [87.8, 38.9], [87.1, 37.6]],
  [[84.9, 30.3], [85.9, 31.2], [85, 36.5], [83.6, 38], [84, 34.5]],
  [[83.9, 26.6], [80.8, 29.6], [81.8, 33.2], [84.6, 28.9]],
  [[83.9, 21.8], [80.8, 19.6], [80.4, 23.6], [83.9, 24.6]],
  [[82.5, 15.5], [83.7, 14], [85.4, 18], [84.8, 20.3]],
];
const RIGHT_LEGS = [
  [[89.8, 24.3], [90.6, 25.2], [90.6, 28.4], [89.9, 29]],
  [[88.1, 28.4], [89.1, 28.6], [90.5, 38], [88.7, 38]],
  [[86.3, 30], [87.1, 30], [86.6, 39.2], [85.8, 39.2]],
];
const RIGHT_FRONT_LEG = [[82.9, 27.6], [84.3, 27.6], [85.2, 37.8], [83.5, 37.8]];
const RIGHT_HUB_SHAPE = [
  [87.6, 24], [87.3, 22.5], [86.7, 22], [86, 22.6], [85.8, 23.4], [85.4, 22.4], [84.7, 22.1], [84.4, 21.8], [83.9, 21], [82.8, 21],
  [82.4, 24], [82.8, 28.2], [84, 28.2], [84.5, 26.4], [85.3, 26.2], [85.8, 25.2], [86.2, 26.6], [87, 26.6], [87.5, 25.4],
];
const RIGHT_STAND = [
  [77.9, 27.2], [78.4, 25.4], [79.2, 24.5], [79.9, 25], [80.2, 27.5], [82, 38.6], [80.6, 39], [79.2, 29.5], [78.8, 29.4], [77.9, 35.4],
  [77.4, 34], [77.6, 32], [78.1, 29],
];

const RIGHT_WHEEL = [
  {
    ...TAKEN_AWAY, name: 'rightTraces', base: 81.9, shape: [
      ...[...RIGHT_BLADES, ...RIGHT_LEGS, RIGHT_FRONT_LEG, RIGHT_HUB_SHAPE, RIGHT_STAND].flatMap((outline) => around(outline)),
      ellipse([87.1, 24.1], 3.1, 8.6), ellipse(RIGHT_GEAR, 3, 11.4), ellipse([80.75, 27.2], 3.2, 11.6),
    ],
  },
  {
    ...TOWER, name: 'rightLegs', base: 82, edge: 4, shape: RIGHT_LEGS,
  },
  {
    ...TOWER, name: 'rightBlades', base: 82.1, repeat: 9, spin: [...RIGHT_HUB, -TURNS, 0.74], shape: RIGHT_BLADES[0],
  },
  {
    ...TOWER, name: 'rightSpokes', base: 82.2, repeat: 9, edge: 2, spin: [...RIGHT_HUB, -TURNS, 0.74],
    shape: spokes(RIGHT_HUB, 6.5, 15.6, [-2]),
  },
  {
    ...TOWER, name: 'rightHoop', base: 82.3, edge: 2,
    shape: ellipse([87.15, 24.1], 2.7, 7.85), holes: [ellipse([86.95, 24.1], 2.05, 7)],
  },
  {
    ...TOWER, name: 'rightHub', base: 82.4, edge: 4, shape: RIGHT_HUB_SHAPE,
  },
  {
    ...TOWER, name: 'rightFrontLeg', base: 82.38, edge: 4, shape: RIGHT_FRONT_LEG,
  },
  {
    ...TAKEN_AWAY, name: 'rightInk', base: 82.35, shape: [
      [[79.8, 19.2], [82.4, 19.2], [82.4, 21], [84.3, 21], [84.3, 30], [79.8, 34]], [[83, 33], [84.4, 33], [85.4, 38.6], [83, 38.6]],
    ],
  },
  ...gear('rightGear', RIGHT_GEAR, 1.15, 82.5, -1),
  {
    ...TOWER, name: 'rightStand', base: 82.7, edge: 3, shape: RIGHT_STAND,
  },
];

// =========================================================================
// THE VAULT AND ITS RINGS
// =========================================================================
const FAR = { shadow: false, haze: 0 };
// Both rings tilt to and fro around the place where they are held; all parts of one ring share it and move as one.
const GREAT_RING = { ...FAR, rock: { angle: 0.011, at: [53.3, 61.6] } };
const OUTER_RING = { ...FAR, rock: { angle: -0.015, at: [54, 40] } };

const GREAT_RING_FRONT = [
  [
    [36.1, 35.4], [36.4, 33.4], [37.2, 32], [38.3, 31.6], [39.5, 32.2], [40.3, 34], [40.5, 36], [40, 37.8], [39.1, 38.9],
    [39.2, 39.8], [40.1, 42.3], [42.1, 46.3], [44.5, 50.3], [47, 54], [50, 57.3], [52.3, 59.3], [52.3, 61.7], [51.5, 61.9],
    [49, 59.6], [46, 56.5], [43.5, 53.1], [41, 49], [39.2, 45], [37.9, 41.5], [37.2, 38.7], [36.5, 37.4],
  ],
  [
    [54.6, 61.2], [57, 62.4], [60, 64], [63, 65.1], [66, 65.5], [68.2, 64.9], [69.9, 62.9], [70.6, 60], [70.2, 56.8],
    [69, 53.6], [66.8, 50.6], [66.7, 48], [69, 51], [71, 54.8], [72.2, 58.7], [72.4, 61], [71.9, 64], [70.5, 66.9], [68, 68.4],
    [65, 68.7], [61, 68], [57, 65.9], [54.5, 64.1],
  ],
];
const OUTER_RING_FRONT = [
  [41.2, 46.6], [43.5, 43.3], [46, 40], [49, 36.7], [52, 33.7], [55, 31.3], [58, 29.5], [61, 28.6], [63.5, 28.4], [65.5, 28.8],
  [67.1, 30.5], [67.8, 33], [67.5, 34.4], [66.9, 33.6], [65.5, 31.1], [63.5, 30.3], [61, 30.2], [58, 31.3], [55, 33.1],
  [52, 35.6], [49, 38.6], [46, 42.1], [43.5, 45.4], [42, 47.8],
];
const GREAT_RING_BACK = [
  [39.4, 32.8], [40, 32.2], [42, 31.6], [44, 31.7], [47, 32.4], [50, 33.9], [54, 36.4], [54, 38.4], [50, 35.7], [47, 34.5],
  [44, 34], [42, 34.1], [40.4, 34.8], [39.4, 35],
];
const OUTER_RING_BACK = [
  [
    [41, 47.6], [40, 49], [39.2, 51.2], [39.1, 53.2], [39.7, 55], [41, 56.3], [43.4, 56.6], [43.4, 55.4], [41.4, 55.2], [40.3, 54.2],
    [39.8, 52.8], [40, 51], [41, 49.4], [42, 48.6],
  ],
  [[64, 36.2], [65.5, 36], [64.6, 38], [62, 41.2], [60.8, 41.6], [60.9, 40.6]],
];

const VAULT = [
  {
    ...TAKEN_AWAY, name: 'ringTraces', base: 60.3, shape: [
      ...[...GREAT_RING_FRONT, OUTER_RING_FRONT].flatMap((outline) => around(outline, 0.22, 0.4)), ellipse([64.6, 30.5], 3.8, 6.7),
    ],
  },
  {
    ...TAKEN_AWAY, name: 'ringTracesBehind', base: 58.5,
    shape: [GREAT_RING_BACK, ...OUTER_RING_BACK].flatMap((outline) => around(outline, 0.22, 0.4)),
  },
  {
    ...GREAT_RING, name: 'greatRingFront', base: 61, edge: 6, shape: GREAT_RING_FRONT,
  },
  {
    ...OUTER_RING, name: 'outerRingFront', base: 60.6, edge: 4, shape: OUTER_RING_FRONT,
  },
  {
    ...OUTER_RING, name: 'sphere', base: 60.4, fine: true, shape: ellipse([64.6, 30.5], 3.5, 6.2),
  },
  {
    ...FAR, name: 'vault', base: 60, edge: 4, shape: [
      [39.6, 60.7], [39.7, 59], [40.5, 58.4], [42.6, 58.3], [42.7, 55], [43, 53.4], [43.7, 53.4], [43.8, 46.9],
      [44.7, 46.3], [44.8, 40], [44.7, 38.5], [45.1, 36.5], [45.3, 34.7], [45.6, 36.8], [45.9, 38.5], [45.8, 41.8], [48, 40.9],
      [50, 39.6], [52.4, 38.2], [52.5, 36], [52.6, 34], [53, 30], [53.4, 33.6], [54, 33], [54.2, 28.3], [54.6, 30.5], [54.5, 27],
      [54.9, 25], [55.1, 22], [55.4, 18.5], [55.7, 15.5], [56.2, 12.8], [56.7, 15.5], [57.1, 19.5], [57.4, 24.5], [57.6, 27],
      [57.7, 29], [58.1, 28], [58.5, 31], [58.8, 34.6], [59.1, 34.4], [59.5, 31.7], [59.9, 34.5], [60, 37.2], [60.6, 37.6],
      [61, 34.7], [61.4, 37.2], [61.5, 40.5], [63.1, 42.4], [63.3, 41.3], [63.7, 41.3], [63.8, 43.7], [65.3, 45.6], [65.3, 43],
      [65.6, 41.5], [66.1, 39.3], [66.6, 41.5], [66.8, 43], [66.7, 57.4], [67.5, 57.9], [67.8, 56.3], [68, 57.6], [68.7, 58.4],
      [69, 60], [68.4, 62], [67, 64.6], [64, 68.5], [62.5, 71], [61.5, 75.1], [60, 72.2], [58.5, 73.6], [55.1, 81.4], [53, 77.8],
      [49.5, 77], [51, 71], [52, 68.2], [53.2, 65], [54.2, 62.4], [54.4, 61.1], [52.4, 61.2], [52, 62.2], [49.6, 65.7], [47, 69], [46.5, 69.5], [44, 67.6], [42.2, 64.4], [41.4, 66.5], [40.2, 63.3],
    ],
  },
  {
    ...FAR, name: 'ruin', base: 59.9, edge: 2, shape: [
      [40.4, 58.8], [40.5, 57.4], [40.7, 56.7], [41, 57.4], [41.2, 58], [41.3, 53.6], [41, 52], [41.4, 51.4], [41.8, 52], [42.4, 51.9],
      [42.3, 52.8], [41.8, 53.2], [41.9, 58.2], [42.2, 58.8],
    ],
  },
  {
    ...GREAT_RING, name: 'greatRingBack', base: 59, edge: 5, shape: GREAT_RING_BACK,
  },
  {
    ...OUTER_RING, name: 'outerRingBack', base: 58.8, edge: 3, shape: OUTER_RING_BACK,
  },
  // Splinters of the island that never came down.
  { ...FAR, name: 'splinterRight', base: 61.2, edge: 2, float: [0.5, 0.5], shape: [[69.4, 58.8], [69.8, 59.8], [69.8, 61], [69.4, 61.8], [69.1, 60.8], [69.1, 59.6]] },
  { ...FAR, name: 'splinterBelow', base: 61.3, edge: 2, float: [0.6, 0.4], shape: [[58.9, 75.6], [59.3, 76.4], [59.2, 77.2], [58.8, 77.9], [58.5, 77], [58.5, 76.2]] },
];

// =========================================================================
// THE GATES
// =========================================================================
const LEFT_WALL = [
  {
    ...FAR, name: 'leftFarTower', base: 64, foot: [[0, 72], [12, 72]], shape: [
      [0, 27.4], [2.6, 26.8], [6.1, 28.6], [6.1, 32.4], [5.7, 33], [5.7, 36.4], [9.9, 38.6], [10.4, 46], [0, 46],
    ],
  },
  ...LEFT_WHEEL,
  {
    ...TOWER, name: 'leftWall', base: 85, foot: [[-8, 98], [0, 94], [5.7, 92], [13, 87.3], [15, 83.5], [22, 82]], shape: [
      [0, 41], [1.2, 41.6], [1.4, 41], [4.5, 41.2], [4.8, 43], [5.2, 42.9], [7.4, 43.7], [7.5, 40], [7.7, 39.3], [9.9, 39.8], [9.9, 38.7],
      [11.6, 38.5], [11.9, 39.8], [14.8, 39.6], [15, 38], [16.2, 37.8], [17.7, 38], [18.1, 39.4], [18.8, 38.7], [20.2, 38.8],
      [21.8, 40.2], [21.9, 42.5], [21.8, 45], [23.6, 47], [23.6, 84], [18.5, 84], [15, 83], [13.3, 84.4], [13.3, 86.9],
      [10.1, 87.3], [9.9, 88.5], [7.4, 90.4], [6, 89.6], [5.7, 92], [1.4, 93.6], [0, 93.1],
    ],
  },
  {
    name: 'leftBrazier', base: 86, shape: [
      [
        [14.4, 80.3], [15, 79.8], [17.5, 80], [18, 80.8], [17.3, 82.9], [17.9, 85.4], [17.4, 85.7], [16.7, 83.7], [15.9, 86], [15.4, 83.6],
        [14.9, 85.8], [14.4, 85.5], [15.1, 82.8],
      ],
      [[14.9, 80.5], [14.8, 78.4], [15.5, 76.2], [16.1, 73.8], [16.8, 76], [17.4, 78.6], [17.4, 80.6]],
    ],
  },
  {
    ...TOWER, name: 'leftDoor', base: 90, shape: [
      [28.2, 27.1], [27.2, 26.9], [25.3, 28.2], [23.6, 32], [22.4, 37], [21.6, 45], [21.2, 60], [21.2, 98], [23, 95], [28.2, 89],
      [28.2, 80.1], [28.7, 78.6], [28.7, 75], [28.2, 73.4],
    ],
  },
  {
    name: 'leftBattlement', base: 92, foot: [[4, 101], [8.3, 96], [13, 91.5], [17, 90], [22, 88]], shape: [
      [4.6, 100], [7.6, 97], [8.2, 95.6], [8.3, 93.3], [9, 92.2], [11, 90.8], [13, 88.9], [14, 88.3], [16.3, 88], [16.8, 88.4],
      [16.8, 87], [18.8, 85.5], [19.4, 85.8], [19.6, 86.9], [20, 86.4], [19.9, 85], [18.6, 83.6], [18.6, 81.9], [19.7, 81.5],
      [21.8, 83.6], [21.8, 89], [21.4, 93], [21.4, 100],
    ],
  },
];

const RIGHT_WALL = [
  {
    ...FAR, name: 'rightFarTower', base: 64, foot: [[88, 72], [100, 72]], shape: [
      [100, 24.6], [98.6, 24.8], [95.3, 27], [95.3, 30.4], [95.7, 31], [95.7, 34.2], [90.4, 37.2], [90, 46], [100, 46],
    ],
  },
  ...RIGHT_WHEEL,
  {
    ...TOWER, name: 'rightWall', base: 85, foot: [[78, 82], [85.5, 83.5], [87, 87.5], [94.5, 92], [100, 94.5], [108, 98]], shape: [
      [100, 40.3], [98.7, 40.8], [98.4, 40.2], [95.5, 40.8], [95.3, 42.4], [93, 42.7], [93, 39.2], [90.6, 39.4], [90.4, 37.7],
      [88.7, 37.7], [88.6, 39.1], [85.3, 39.2], [85.2, 37.5], [83.8, 37.6], [82.6, 38.2], [82.4, 39], [81.6, 38.5], [80, 38.6],
      [78.6, 40.2], [78.7, 42.5], [78.6, 45], [76.6, 47], [76.6, 83.4], [81.5, 83.4], [85.4, 83], [86.8, 84], [86.9, 86.2], [88.3, 87.7],
      [90.2, 86.8], [90.1, 88.6], [92.4, 91.2], [94.5, 91], [94.5, 92.8], [96.7, 94.6], [98.9, 93.9], [100, 93.4],
    ],
  },
  {
    name: 'rightBrazier', base: 86, shape: [
      [
        [85.6, 80.8], [85, 80.1], [82.5, 80.1], [82, 80.9], [82.7, 83.2], [82.2, 85.4], [82.6, 85.7], [83.4, 83.9], [84.2, 86.2], [84.6, 83.8],
        [85.1, 85.7], [85.6, 85.4], [85, 83],
      ],
      [[82.6, 80.7], [82.8, 78.4], [83.4, 76.4], [83.9, 74.4], [84.6, 76.4], [85, 78.6], [85.1, 80.7]],
    ],
  },
  {
    ...TOWER, name: 'rightDoor', base: 90, shape: [
      [72.4, 26.6], [73.3, 26.2], [75, 27.8], [76.8, 32], [78, 38], [78.7, 48], [78.9, 60], [78.9, 83.4], [78.4, 85], [78.4, 101], [72.4, 92.6],
      [72.4, 80.4], [71.9, 79.6], [71.7, 76.5], [72, 74.2], [72.4, 73.8],
    ],
  },
  {
    name: 'rightBattlement', base: 92, foot: [[78, 88], [83, 90.5], [87, 91.5], [91, 96], [96, 101]], shape: [
      [78.3, 83.8], [79.5, 83], [81.3, 81.8], [81.6, 83.8], [80.6, 85.1], [80.7, 87], [81.3, 85.9], [83.1, 87.6], [83.3, 88.6],
      [85.6, 88.6], [87, 89.2], [90.6, 92.8], [90.8, 94.5], [90.7, 96], [93.5, 98], [95.6, 100], [78.8, 100], [78.8, 90.5], [78.3, 88.5],
    ],
  },
];

// =========================================================================
// THE BRIDGE
// =========================================================================
const BRIDGE = [
  {
    name: 'rightParapet', base: 99, foot: [[33, 104], [38, 94.5], [45, 82.5], [49, 75.5], [52, 68.5], [54.4, 62.8]], shape: [
      [33, 100], [34.8, 97], [36.5, 93.6], [38.8, 90.6], [38.9, 89.6], [40, 87.6], [41.4, 87.6], [41.4, 85.4], [42, 84.9], [45.2, 79],
      [45.3, 77.4], [45.6, 76.7], [46.8, 76.6], [46.9, 75.6], [48.8, 72], [48.7, 71.2], [49.2, 70.6], [50, 70.5], [49.9, 69.7], [51, 67.3],
      [51.7, 66.8], [51.8, 65.8], [52.7, 64], [53.3, 63.3], [54.3, 61.2], [54.4, 63], [54, 66.5], [53.7, 70.5], [53.2, 71.1],
      [52.1, 71.3], [52.1, 100],
    ],
  },
  // In its two gaps it keeps the clouds that are painted there: a hole would open behind them when the camera moves.
  {
    name: 'leftParapet', base: 95, edge: 4, foot: [[15.5, 106], [22, 100], [25, 95.5], [30.5, 90], [33.5, 86.5], [39.5, 79], [47, 70.2], [52.4, 62]], shape: [
      [15.5, 100], [18, 98], [21, 94.6], [25, 91], [28.5, 87], [30, 86], [31.7, 84.2], [32, 83.3],
      [38, 77], [39, 75.8], [39.5, 75.3], [46.5, 68.7], [47, 68.1], [51.7, 62.8], [52, 61.9], [52.4, 62.2], [49.6, 66.6], [47, 70.2],
      [39.5, 79], [33.5, 86.5], [30.5, 90], [25, 95.5], [22, 100],
    ],
  },
];

// The whole sky, with the eclipse and the ribbons of light, stands close behind the vault: the painted sky far away is
// stretched a little, which would push the eclipse out of the picture and tear the ribbons at the walls of the vault.
const HEAVENS = {
  ...FAR, name: 'heavens', base: -150, edge: 0, foot: [[-8, 57], [108, 57]],
  // Below, its edge runs behind the parapets, so that it takes nothing of the paving.
  shape: [
    [0, 0], [100, 0], [100, 52], [80, 52], [77.5, 60], [77.5, 100], [45.5, 100], [46, 84], [49, 77], [51.6, 70.5], [53.8, 64], [54.6, 60],
    [52.2, 60], [52, 62.2], [47, 69.1], [39.3, 77.6], [33, 85.7], [30.4, 89], [25, 93.6], [22, 96.4], [23, 60], [20, 52], [0, 52],
  ],
};

// =========================================================================
// THE AREA
// =========================================================================
const cleared = (chapterId) => (campaign) => campaign.completedChapters.includes(chapterId);
const not = (condition) => (campaign) => !condition(campaign);
const hasFound = (secretId) => (campaign) => campaign.world.discoveredSecrets.includes(secretId);
const both = (first, second) => (campaign) => first(campaign) && second(campaign);

/** The newest thing somebody has to say: `news` are [condition, text], the latest first; `otherwise` is for before. */
const tell = (news, otherwise) => (campaign) => news.find(([isTrue]) => isTrue(campaign))?.[1] ?? otherwise;

// Three times at the same spot: before Chapter VI, after it, and after the last chapter. Only one of them is there.
const BEFORE_THE_VAULT = not(cleared(9));
const AFTER_THE_VAULT = both(cleared(9), not(cleared(10)));
const AFTER_THE_DAWN = cleared(10);

export const STORMWALL_CAUSEWAY = {
  id: 'stormwall_causeway',
  cityId: 'stormwall_bastion',
  name: 'Vault Causeway',
  subtitle: 'The Narrow Way to the First Sky-Vault',
  summary: 'Nine hundred paces of old stone between the storm-gates and the First Sky-Vault.',
  skyGradient: 'linear-gradient(180deg, #2b2a48 0%, #6b5b86 55%, #3a3560 100%)',
  plan: { x: 78, y: 27 },
  // The eclipse and its storm are painted into this sky: no noon and no stars, only more or less of the violet light.
  hours: {
    painted: 'evening', like: 'stormwall_bastion', nightSky: null,
    names: { day: 'Dark Noon' }, // the black sun is always up there
    morning: { lit: [1.08, 0.95, 0.96], dim: [1.02, 0.9, 1.1], windows: 0.7 },
    day: { windows: 0.45 },
    night: { lit: [0.47, 0.51, 0.72], dim: [0.25, 0.3, 0.48], vivid: 0.7 }, // its crown turns to silver
  },
  paths: [
    {
      to: 'stormwall_bastion', here: { x: 31.2, y: 97.6 }, there: { x: 95.5, y: 88 }, when: cleared(8),
      lockText: 'The inner storm-gates stay shut. Clear Chapter V (Siege of the Stormwall) to walk through them.',
    },
  ],
  spots: [
    {
      id: 'spot_causeway_ylva',
      kind: 'npc',
      name: 'Gatewarden Ylva',
      role: 'Keeper of the Storm-Gates',
      spriteKey: 'dragoon_senna',
      x: 12.3,
      y: 89.3,
      facing: 'right',
      isInFront: false, // on her terrace, behind the battlement
      talkSpot: { x: 30.5, y: 92.6 },
      getDialogue: tell([
        [cleared(10), '“I used to guard a shut door. Now I hold it open for visitors. My back likes the new work better.”'],
        [cleared(9), '“You went in there, and you came out again! Half my watch owes me supper. I never doubted you. Much.”'],
      ], '“These gates have not stood open in my lifetime, falconer. Keep to the middle, and do not look down. I did.”'),
    },
    {
      id: 'spot_valerius_npc',
      kind: 'npc',
      name: 'Archon Valerius',
      role: 'Storm-Marshal',
      spriteKey: 'archon_valerius',
      x: 35.6,
      y: 92.4,
      facing: 'left',
      challengerId: 'valerius_table',
      isHiddenUntil: cleared(8),
      getDialogue: (camp) => {
        if (!camp.triad.beatenChallengers.includes('valerius_table')) {
          return '“Stormwall’s turbines turn for free skies now, Tala. Care to test your tactics across a Same Wall Triple Triad board?”';
        }
        if (!camp.completedChapters.includes(10)) {
          return '“Vespera waits in the First Vault—and something older stirs above it. Keep your company sharp!”';
        }
        return '“The First Anchor sings in harmony again. Sit down anytime, Sovereign—my deck is always ready.”';
      },
    },
    {
      id: 'spot_causeway_isaura',
      kind: 'npc',
      name: 'Isaura',
      role: 'Sky-Painter',
      spriteKey: 'tamsin',
      x: 38.4,
      y: 88.4,
      facing: 'right',
      getDialogue: tell([
        [cleared(10), '“This one is finished at last. Do you see the small bird above the gate? That is your Haribon.”'],
        [hasFound('secret_causeway_sketch'), '“You found one of my sheets! Keep it, please. It looks much better with the creases.”'],
        [cleared(9), '“The light was bronze, and since you came back it is gold. I have to start all over again. How lovely!”'],
      ], '“Three sheets have blown off this bridge already. Somewhere below, the clouds own a very decent gallery.”'),
    },
    {
      id: 'spot_causeway_edvin',
      kind: 'npc',
      name: 'Edvin',
      role: 'Ring-Scholar',
      spriteKey: 'obs_ansel',
      x: 44.4,
      y: 76.4,
      facing: 'right',
      getDialogue: tell([
        [cleared(10), '“The rings are in tune! Put your hand on the parapet. There. Do you feel it hum?”'],
        [cleared(9), '“The veil is broken. What still hangs up there is only its shadow, and it thins by a hair every night.”'],
      ], '“The great ring dips by one finger, and then it comes back. I have a finger, a watch and very cold ears.”'),
    },
    {
      id: 'spot_causeway_oda',
      kind: 'npc',
      name: 'Oda',
      role: 'Vault Archivist',
      spriteKey: 'veiled_archivist',
      x: 49.8,
      y: 67.2,
      facing: 'left',
      isHiddenUntil: cleared(9),
      getDialogue: tell([
        [cleared(10), '“Every shelf in there is awake, and they all talk at once. I came out for one quiet cup of tea.”'],
      ], '“Eleven years I copied books about this gate. Not one of them mentions that it squeaks.”'),
    },
    ...[
      {
        id: 'spot_causeway_gate_shut',
        isHiddenUntil: BEFORE_THE_VAULT,
        examineLines: [
          'Light behind the arch, and no handle anywhere. It is waiting for somebody.',
          'Something hums in there. It stops whenever I take a step.',
          'Not yet. We gather on the bastion’s terrace first, and then we all go in together.',
        ],
      },
      {
        id: 'spot_causeway_gate_open',
        isHiddenUntil: AFTER_THE_VAULT,
        examineLines: [
          'The gate stands open now. It smells of old paper and rain in there.',
          'We walked in here as trespassers. They have left a lamp on for us.',
        ],
      },
      {
        id: 'spot_causeway_gate_dawn',
        isHiddenUntil: AFTER_THE_DAWN,
        examineLines: [
          'I can hear the First Anchor from here. It sounds like our whole valley humming over the rice.',
          'Somebody has put a doormat in front of the oldest gate in the sky. I like it.',
        ],
      },
      // Seen from ten paces: the way into the hall begins right at the gate.
    ].map((spot) => ({ kind: 'examine', name: 'Gate of the Sky-Vault', role: 'Ten Paces Ahead', icon: '✨', x: 49.6, y: 72.6, ...spot })),
    ...[
      {
        id: 'spot_causeway_ring',
        isHiddenUntil: not(AFTER_THE_DAWN),
        examineLines: [
          'Letters all the way around the ring, each as tall as I am. Whoever wrote this had a lot to say.',
          'It never touches the stone. There is a gap as wide as a coin, and the wind whistles in it.',
        ],
      },
      {
        id: 'spot_causeway_ring_dawn',
        isHiddenUntil: AFTER_THE_DAWN,
        examineLines: [
          'The gap still whistles, but now it is a tune. Haribon tilts his head to it.',
          'The archivists have read it at last. The first word is “Welcome.”',
        ],
      },
    ].map((spot) => ({ kind: 'examine', name: 'The Great Ring', role: 'Old Writing', icon: '📜', x: 46.8, y: 71.4, ...spot })),
    {
      id: 'spot_causeway_gap',
      kind: 'examine',
      name: 'Gap in the Parapet',
      role: 'A Long Way Down',
      icon: '☁️',
      x: 38.9,
      y: 79.8,
      examineLines: [
        'One stone is missing here. They say it has not landed yet.',
        'Clouds all the way down, and lightning walking around in them. Haribon wants to go and look.',
      ],
    },
    ...[
      {
        id: 'spot_causeway_gates',
        isHiddenUntil: not(AFTER_THE_DAWN),
        examineLines: [
          'Taller than the cedars at home, and no winch anywhere. The wind wheels push them open.',
          'The ring on the door is worn bright. Everybody who passes touches it for luck. Me too.',
        ],
      },
      {
        id: 'spot_causeway_gates_dawn',
        isHiddenUntil: AFTER_THE_DAWN,
        examineLines: [
          'Ivy is already trying the hinges. Nobody here plans to shut these gates again.',
          'I still touch the ring for luck. By now it is more of a greeting.',
        ],
      },
    ].map((spot) => ({ kind: 'examine', name: 'Storm-Gates', role: 'Nine Blades to a Wheel', icon: '⚙️', x: 28.2, y: 77, ...spot })),
  ],
  secrets: [
    {
      id: 'secret_causeway_sketch',
      name: 'Sheet in the Parapet',
      x: 41.9,
      y: 85.6,
      hint: 'Paper rustles in a crack of the parapet, where the wind has tucked it away…',
      discoveryTitle: 'A Runaway Sketch!',
      discoveryText: 'The Sky-Vault in seven quick strokes, signed “Isaura.” The same gust has stuffed a courier’s purse in behind it, with Gold and Sky-Shards!',
      rewards: { gold: 180, shards: 2, rep: 45 },
    },
    {
      id: 'secret_causeway_masons',
      name: 'Loose Stone in the Last Arch',
      x: 50.9,
      y: 69.4,
      hint: 'One stone of the last arch sits a finger proud of its neighbors…',
      discoveryTitle: 'The Masons’ Pocket!',
      discoveryText: 'Behind the stone lies what the bridge builders saved for a rainy day: a pouch of Gold, bright Sky-Shards, and the seal they carved for the Vault!',
      rewards: { gold: 190, shards: 3, rep: 45, card: 'sky_vault_gate_card' },
    },
  ],
  banter: [
    { id: 'bt_causeway_tala', speakerId: 'tala', text: 'One bridge in the middle of the sky, and you want to fly under it. Go on, Haribon. Once.', when: not(cleared(10)) },
    { id: 'bt_causeway_tala_dawn', speakerId: 'tala', text: 'The first time, I walked this bridge on my toes. Look at us now, Haribon. We brought lunch.', when: cleared(10) },
    { id: 'bt_causeway_kaelen', speakerId: 'kaelen', text: 'Nobody lean on anything. At the gorge that was a joke. Here it is an order.' },
    { id: 'bt_causeway_astrid', speakerId: 'astrid', text: 'One lane, no cover, a gate at both ends. I am glad that nobody ever ordered me to storm this.' },
    { id: 'bt_causeway_lucian', speakerId: 'lucian', text: 'I could clear the last forty paces in one leap. Yes, I know. That is why I am only saying it.' },
    { id: 'bt_causeway_elowen', speakerId: 'elowen', text: 'So much light, and none of it warm. Stay close to me until we are across.', when: not(cleared(9)) },
    { id: 'bt_causeway_elowen_after', speakerId: 'elowen', text: 'Put your hand on the stones. They are warm. They were not, before we went in there.', when: cleared(9) },
    { id: 'bt_causeway_corvus', speakerId: 'corvus', text: 'In every old drawing these rings stand still. I do so enjoy it when old drawings are wrong.', when: not(cleared(9)) },
    { id: 'bt_causeway_corvus_after', speakerId: 'corvus', text: 'Vespera read every book in there and missed the point of most. I shall begin with the footnotes.', when: cleared(9) },
    { id: 'bt_causeway_vaan', speakerId: 'vaan', text: 'Nine blades to a wheel, and not one squeak. I have to meet whoever oils those things!' },
    { id: 'bt_causeway_dorian', speakerId: 'dorian', text: 'A palace in the sky with exactly one way in. At my table, we would call that a tell.', when: not(cleared(9)) },
    { id: 'bt_causeway_dorian_after', speakerId: 'dorian', text: 'I bet Vaan ten gold that we would never come back across. Best money I ever lost.', when: cleared(9) },
  ],
  layout: {
    image: './assets/areas/stormwall_causeway.jpg',
    spawn: { x: 32.6, y: 91.6, facing: 'right' },
    // The corner at the lower left is left out: from there one would talk to the gatewarden and never see her.
    ground: [[
      [28, 99.5], [28, 93.9], [31.5, 90.3], [34.3, 87], [40.2, 79.5], [47.5, 70.7], [51.5, 64.7], [52.6, 62.6], [53.9, 62.3],
      [53.3, 64.6], [51.2, 69], [48.3, 74.8], [44.5, 81.5], [40.5, 88.5], [37, 94.5], [33.8, 99.5],
    ]],
    holes: [],
    covers: [],
    shade: '24, 20, 44',
    sky: { birds: 0, eagle: false, y: [10, 40] },
    glows: [
      { x: 16.2, y: 79, r: 9, color: 'rgba(255, 164, 72, 0.3)' },
      { x: 83.8, y: 79, r: 9, color: 'rgba(255, 164, 72, 0.3)' },
      { x: 54, y: 59, r: 5, color: 'rgba(120, 240, 230, 0.3)' },
    ],
    lamps: [],
    fires: [[16.2, 79], [83.8, 79], [7, 83], [93.2, 84], [2.9, 40], [10.7, 43], [89.5, 42.5], [97.5, 39]],
    emitters: [{ kind: 'ember', area: [5, 45, 95, 95], colors: ['#ffb45c', '#ffd98c'] }],
  },
  scene: {
    ground: [
      [-8, 90], [0, 88], [6, 86], [12, 82], [15, 79], [21.5, 79], [21.8, 92], [17, 99], [21, 97], [25, 92.4], [28.5, 88.4], [30.4, 88.6],
      [32, 85], [38.4, 78.4], [47, 69.3], [52, 62.2], [52.4, 60.6], [54.8, 60.4], [54.3, 63.6], [53, 67.6], [51, 71.2], [48.5, 75.8],
      [45.5, 81.4], [42, 88.6], [39, 93], [36, 99], [35, 104], [79, 104], [78.6, 92], [78.6, 79], [85, 79], [88, 82], [94, 87], [100, 90],
      [108, 92], [108, 108], [-8, 108],
    ],
    rim: [[-8, 108], [108, 108]],
    things: [...BRIDGE, ...LEFT_WALL, ...RIGHT_WALL, ...VAULT, HEAVENS],
    evening: {
      sun: [1.06, 0.92, 0.8], shade: [0.6, 0.56, 0.78], shadow: [0.12, 0.1, 0.24, 0.42], cast: [-0.3, 0.7],
      from: [50.2, 8.7], warm: [1.05, 1.01, 0.94], cool: [0.95, 0.95, 1.05],
      beams: { color: [1, 0.86, 0.56], strength: 0.13, reach: 1.1 },
      mist: [[0.72, 0.66, 0.84], [0.42, 0.38, 0.62]],
    },
    mist: [
      { x: 63, y: 90, size: 26, base: 56, dense: 0.5 },
      { x: 38, y: 73, size: 20, base: 56, dense: 0.4 },
    ],
    windows: [
      { x: 54, y: 59.2, w: 1.5, h: 4, base: 61.9, kind: 'crystal', reach: 2.4, pool: 2.6 },
      { x: 56.3, y: 20.5, w: 1.5, h: 13, base: 60.2, kind: 'crystal', reach: 5, glow: 0.7 },
      { x: 64.9, y: 31, w: 1.4, h: 2.2, base: 60.7, kind: 'crystal', reach: 2, glow: 0.6 },
    ],
    air: {
      wind: 1.5, dust: [0.9, 0.84, 0.72],
      fires: [
        { x: 16.2, y: 80.6, size: 6.4, w: 2.8, base: 86 },
        { x: 83.8, y: 80.7, size: 6.4, w: 2.8, base: 86 },
        { x: 7.3, y: 85.2, size: 6.5, w: 2.2, base: 89.5 },
        { x: 93, y: 86.2, size: 6.5, w: 2.2, base: 90.5 },
        { x: 3, y: 41.3, size: 4.4, base: 91, pool: 0 },
        { x: 10.8, y: 44.3, size: 4, base: 87.5, pool: 0 },
        { x: 89.5, y: 43.8, size: 4, base: 87.5, pool: 0 },
        { x: 97.3, y: 40.4, size: 4.4, base: 91, pool: 0 },
      ],
      petals: { kind: 'ember', area: [4, 45, 96, 96], amount: 14 },
      motes: { kind: 'mote', area: [30, 20, 72, 80], amount: 22, colors: [[0.62, 1, 0.94], [1, 0.9, 0.6]] },
      sparkles: { x: 56.2, y: 24, w: 5, h: 18, base: 60.3, amount: 12, color: [0.66, 1, 0.94] },
      lightning: { places: [[36, 69, 10], [63.5, 80, 11], [58, 95, 12], [24, 10, 16], [76, 10, 16]], every: [5, 11], color: [0.86, 0.8, 1] },
    },
    life: {
      workers: [
        {
          id: 'vc_hild', name: 'Wallguard Hild', spriteKey: 'brenna', job: 'guard', pause: 7, pace: 3.6, facing: 'right',
          route: [[47, 73], [40.4, 82]],
          call: 'Stay off the parapet, please!',
          lines: ['Nine hundred paces there. Nine hundred and four back.', 'The wind counts along with me. It cheats.'],
          home: 'gates',
          hours: {
            evening: {
              lines: ['Last round. My feet have counted along.', 'Nine hundred and two! It gets shorter toward supper.'],
              bye: 'All yours, Ylva! It is still there. I have counted it.',
            },
            night: null,
          },
        },
      ],
      ways: { gates: [[31.2, 97.6], [31.2, 120]] },
      regulars: {
        spot_causeway_ylva: { hours: { night: { greeting: 'At night I keep the gates alone. Hild is soaking her feet. All nine hundred paces of them.' } } },
        // At night the painter comes down to the fires, and the two change places.
        spot_valerius_npc: { hours: { night: { x: 38.4, y: 88.4, facing: 'right', greeting: 'Ylva has the gates, so I have taken the stars. None of them has deserted yet.' } } },
        spot_causeway_isaura: {
          hours: {
            morning: { greeting: 'In the morning the light holds still for exactly as long as I need to find my brush.' },
            night: { x: 35.6, y: 92.4, facing: 'right', greeting: 'Too dark for violet, so I have moved closer to the fires. Tonight everything is black and gold.' },
          },
        },
        spot_causeway_edvin: { hours: { night: { greeting: 'After dark I measure by ear. It sounds like one finger. Perhaps a thumb.' } } },
        spot_causeway_oda: { hours: { evening: { greeting: 'The reading room is closed. The books have not noticed. Listen!' } } },
      },
    },
    people: [[60, 0.32], [65, 0.375], [70, 0.465], [75, 0.56], [80, 0.65], [85, 0.73], [90, 0.8], [100, 0.95]],
    camera: { near: 1.05, far: 2.4, wide: 1 },
    title: { top: 0.5, x: 25.5 },
  },
};
