// Where the painted figures bend. The pictures themselves never change: town/figureModel.js cuts them into parts
// while the game loads, and moves the parts.
//
// All coordinates are percent of the figure's square picture, facing right, from its top left corner.
//
// FIGURE_RIGS[figure] = {
//   legs,    [far, near]: { cut, foot }. `cut` surrounds what is visible of the leg below the clothes, `foot` is
//            the middle of its sole
//   hip,     the y where both legs turn; it lies hidden under the clothes
//   sways,   [{ from, to, width, kind }] soft parts: they hold on to `from` and move most at `to`.
//            kind 'cloth' trails and flutters, 'hem' swings with the legs, 'hand' rises and falls a beat late
//   arm,     { cut, pivot, swing, inFront } the arm that swings, waves or hammers; `swing` is in radians
//   mend,    polygons that are painted over with what surrounds them, for people who carry nothing
// }

const RANGER_LEGS = {
  hip: 58,
  legs: [
    { cut: [[47, 78], [52, 74.5], [56, 72], [60, 74], [64, 84], [64, 96], [47, 96]], foot: [54, 92] },
    { cut: [[31, 66.5], [38, 67.5], [41, 70], [41, 100], [25, 100], [27, 74]], foot: [31, 96] },
  ],
};

const SAGE_LEGS = {
  hip: 74,
  legs: [
    { cut: [[50, 86], [56, 85.5], [63, 86], [66, 84], [71, 87], [71, 94], [50, 94]], foot: [60, 91] },
    { cut: [[33, 86.5], [40, 87.5], [46, 87], [46, 100], [32, 100]], foot: [38, 96.5] },
  ],
};

export const FIGURE_RIGS = {
  tala: {
    hip: 66,
    legs: [
      { cut: [[49, 80], [53, 79.4], [56, 78], [60, 75.4], [66, 80], [68, 100], [48, 100]], foot: [57, 91.5] },
      { cut: [[31, 79], [36, 83], [43, 84.3], [44.5, 100], [28, 100], [28, 84]], foot: [37.5, 96.5] },
    ],
    sways: [
      { from: [32, 40], to: [15, 74], width: 15, kind: 'cloth' },
      { from: [33, 27], to: [25, 43], width: 7, kind: 'cloth' },
      { from: [42, 62], to: [38, 86], width: 20, kind: 'hem' },
      { from: [58, 42], to: [76, 28], width: 26, kind: 'hand' },
    ],
    arm: {
      cut: [
        [32, 43], [36, 40.5], [40, 42], [41, 47], [39.5, 51], [39, 57], [42.5, 59], [48, 63.6], [62, 71], [77, 77],
        [76, 79.8], [66, 80.6], [58, 77.8], [48, 71.4], [41, 66.4], [36, 67], [32, 63.4], [26.5, 62.4], [26, 55],
        [31, 55], [31.5, 49],
      ],
      pivot: [37, 42], swing: 0.13,
    },
  },
  kaelen: {
    hip: 64,
    legs: [
      { cut: [[31, 87.4], [38, 86.6], [46, 80], [47.5, 100], [30, 100]], foot: [39, 92] },
      { cut: [[51, 78], [54, 77], [59, 80.5], [61, 82], [64, 86], [66, 100], [50, 100]], foot: [59, 96.5] },
    ],
    sways: [
      { from: [36, 58], to: [31, 84], width: 11, kind: 'cloth' },
      { from: [62, 58], to: [68, 86], width: 10, kind: 'hem' },
      { from: [62, 34], to: [66, 62], width: 14, kind: 'hand' },
    ],
  },
  astrid: {
    hip: 66,
    legs: [
      { cut: [[50, 80.5], [55, 80], [58, 78.5], [62, 80], [66, 83], [66, 100], [48, 100]], foot: [58, 91.5] },
      { cut: [[34, 82.5], [39, 82], [42, 79], [46, 80], [46, 100], [30, 100], [31, 84]], foot: [37, 96.5] },
    ],
    sways: [
      { from: [26, 60], to: [18, 86], width: 11, kind: 'cloth' },
      { from: [66, 56], to: [71, 84], width: 9, kind: 'cloth' },
      { from: [50, 58], to: [50, 82], width: 26, kind: 'hem' },
      { from: [60, 40], to: [76, 28], width: 26, kind: 'hand' },
    ],
  },
  lucian: {
    hip: 58,
    legs: [
      {
        cut: [[49, 72], [54, 70], [60, 72], [60.4, 87], [62.4, 90.4], [65, 91], [65, 94], [48, 94]],
        foot: [57, 91.5],
      },
      { cut: [[37, 72], [42, 70], [47, 73], [47, 100], [33, 100], [35, 80]], foot: [39.5, 96.5] },
    ],
    sways: [
      { from: [31, 52], to: [20, 84], width: 16, kind: 'cloth' },
      { from: [74, 33], to: [78, 48], width: 6, kind: 'cloth' },
      { from: [61, 46], to: [68, 46], width: 130, kind: 'hand' },
    ],
  },
  corvus: {
    hip: 68,
    legs: [
      { cut: [[51, 82], [54, 80], [61, 82], [65, 86], [65, 94], [50, 94]], foot: [58, 91.5] },
      { cut: [[37, 81], [41, 80], [47, 82], [47, 100], [34, 100], [36, 86]], foot: [40, 96.5] },
    ],
    sways: [
      { from: [36, 38], to: [14, 42], width: 14, kind: 'cloth' },
      { from: [36, 60], to: [30, 84], width: 13, kind: 'hem' },
      { from: [60, 60], to: [65, 84], width: 9, kind: 'hem' },
      { from: [61, 46], to: [68, 46], width: 130, kind: 'hand' },
    ],
  },
  elowen: {
    hip: 70,
    legs: [
      { cut: [[48, 84], [55, 84], [60, 82], [63.4, 84], [63.5, 94], [48, 94]], foot: [56, 91.5] },
      { cut: [[32, 82.5], [38, 82.5], [46, 83.5], [46, 100], [31, 100]], foot: [38, 96.5] },
    ],
    sways: [
      { from: [32, 46], to: [16, 86], width: 15, kind: 'cloth' },
      { from: [48, 60], to: [48, 84], width: 26, kind: 'hem' },
      { from: [66, 60], to: [72, 82], width: 6, kind: 'cloth' },
      { from: [61, 46], to: [68, 46], width: 130, kind: 'hand' },
    ],
  },
  vaan: {
    hip: 58,
    legs: [
      { cut: [[48, 77.6], [53, 79.4], [63, 84], [66, 100], [48, 100]], foot: [57, 96.5] },
      { cut: [[32, 71.6], [37, 70.6], [43, 73], [44, 100], [29, 100]], foot: [35, 96.5] },
    ],
    sways: [
      { from: [60, 54], to: [63, 71], width: 8, kind: 'cloth' },
      { from: [30, 40], to: [32, 62], width: 14, kind: 'hand' },
    ],
  },
  alaric: {
    hip: 60,
    legs: [
      { cut: [[47, 76], [51, 72], [55, 76], [55, 84], [61, 93], [48, 93]], foot: [54, 91.5] },
      { cut: [[31, 74], [36, 72], [41, 76], [39, 100], [28, 100], [30, 84]], foot: [33, 96.5] },
    ],
    sways: [
      { from: [26, 56], to: [20, 90], width: 11, kind: 'cloth' },
      { from: [66, 56], to: [75, 86], width: 11, kind: 'cloth' },
      { from: [58, 26], to: [68, 44], width: 9, kind: 'cloth' },
      { from: [60, 48], to: [72, 40], width: 24, kind: 'hand' },
    ],
  },
  soldier: {
    hip: 60,
    legs: [
      { cut: [[48, 70], [54, 70], [58, 76], [58, 84], [63, 94], [49, 94]], foot: [55, 92] },
      { cut: [[33, 74], [38, 70], [43, 73], [41, 82], [38, 100], [28, 100], [31, 84]], foot: [33, 96.5] },
    ],
    sways: [
      { from: [30, 50], to: [18, 82], width: 11, kind: 'cloth' },
      { from: [58, 54], to: [65, 82], width: 9, kind: 'cloth' },
      { from: [40, 10], to: [28, 20], width: 10, kind: 'cloth' },
    ],
  },
  ranger: {
    ...RANGER_LEGS,
    sways: [
      { from: [27, 48], to: [21, 76], width: 10, kind: 'cloth' },
      { from: [38, 16], to: [28, 5], width: 7, kind: 'cloth' },
      { from: [44, 54], to: [44, 67], width: 22, kind: 'hem' },
      { from: [58, 44], to: [68, 50], width: 34, kind: 'hand' },
    ],
  },
  arcanist: {
    hip: 78,
    legs: [
      { cut: [[51, 89.5], [57, 89], [62, 88], [66, 90], [66, 95], [50, 95]], foot: [58, 92.5] },
      { cut: [[33, 89.5], [40, 90.5], [44, 90], [44, 100], [32, 100]], foot: [38, 96.5] },
    ],
    sways: [
      { from: [32, 48], to: [20, 86], width: 13, kind: 'cloth' },
      { from: [36, 14], to: [31, 20], width: 7, kind: 'cloth' },
      { from: [48, 64], to: [48, 90], width: 26, kind: 'hem' },
      { from: [61, 46], to: [68, 46], width: 130, kind: 'hand' },
    ],
  },
  lion_knight: {
    hip: 62,
    legs: [
      { cut: [[33, 80], [39, 81], [44, 82], [44, 96], [31, 96]], foot: [38, 93.5] },
      { cut: [[53, 70], [59, 66], [65, 72], [66, 88], [72, 98], [52, 98]], foot: [61, 96.5] },
    ],
    sways: [
      { from: [40, 40], to: [28, 80], width: 24, kind: 'cloth' },
      { from: [64, 44], to: [80, 34], width: 24, kind: 'hand' },
    ],
  },
  sorceress: {
    hip: 78,
    legs: [
      { cut: [[52, 90], [58, 89.5], [63, 88.5], [65, 90], [65, 96], [52, 96]], foot: [59, 93.5] },
      { cut: [[37, 89.5], [42, 90], [47, 90], [47, 100], [36, 100]], foot: [41, 96.5] },
    ],
    sways: [
      { from: [32, 42], to: [20, 82], width: 15, kind: 'cloth' },
      { from: [68, 46], to: [76, 80], width: 8, kind: 'cloth' },
      { from: [46, 58], to: [44, 90], width: 26, kind: 'hem' },
      { from: [61, 46], to: [68, 46], width: 130, kind: 'hand' },
    ],
  },
  huntress: {
    hip: 54,
    legs: [
      { cut: [[37, 63], [43, 62.5], [47, 64], [47, 100], [31, 100], [36, 78]], foot: [38, 94] },
      { cut: [[48, 64], [54, 62.5], [59, 64], [62, 72], [67, 84], [67, 100], [50, 100]], foot: [61, 96.5] },
    ],
    sways: [
      { from: [36, 44], to: [27, 72], width: 11, kind: 'cloth' },
      { from: [62, 44], to: [71, 72], width: 10, kind: 'cloth' },
      { from: [44, 22], to: [38, 17], width: 6, kind: 'cloth' },
      { from: [58, 34], to: [74, 34], width: 40, kind: 'hand' },
    ],
  },
  halberdier: {
    hip: 50,
    legs: [
      { cut: [[60, 58], [69, 58], [74, 72], [76, 84], [80, 93], [64, 93], [66, 80]], foot: [72, 91.5] },
      { cut: [[42, 60], [49, 62], [47, 74], [42, 100], [31, 100], [35, 80]], foot: [36.5, 96.5] },
    ],
    sways: [
      { from: [68, 44], to: [84, 78], width: 18, kind: 'cloth' },
      { from: [54, 6], to: [40, 16], width: 10, kind: 'cloth' },
    ],
  },
  hooded_sage: {
    ...SAGE_LEGS,
    sways: [
      { from: [30, 44], to: [17, 82], width: 14, kind: 'cloth' },
      { from: [42, 6], to: [33, 13], width: 8, kind: 'cloth' },
      { from: [50, 62], to: [50, 88], width: 28, kind: 'hem' },
      { from: [61, 46], to: [68, 46], width: 130, kind: 'hand' },
    ],
    arm: {
      cut: [[33, 42], [38, 41], [42, 45], [42, 55], [42, 64], [40, 66.5], [33, 66], [29, 60.5], [31, 55]],
      pivot: [37, 44], swing: 0.1,
    },
  },
  pikeman: {
    hip: 54,
    legs: [
      { cut: [[47, 64], [54, 62], [61, 68], [60, 80], [65, 92], [62, 96], [46, 92]], foot: [56, 90.5] },
      { cut: [[27, 68], [33, 64], [39, 66], [37, 80], [32, 100], [18, 100], [20, 86]], foot: [25, 96.5] },
    ],
    sways: [],
  },
};

// People of the towns who put their weapon down. Sprite key -> what differs from the rig of their figure.
const BARE_HANDED_RANGER = {
  mend: [
    [
      [69, 21], [78, 22], [76, 46], [70, 54], [71, 57], [82, 64], [80, 68], [66, 60.6], [61, 70], [50, 77], [43, 82],
      [39.6, 82], [41.4, 72], [50, 68], [57, 62], [58, 55.6], [47, 51], [47, 47.6], [58, 51], [61.4, 53], [66, 49],
      [68.6, 42], [68.6, 30],
    ],
    [[19, 16], [26, 15], [32, 20], [32, 26], [24, 33.6], [18, 26]],
  ],
};

export const SPRITE_RIGS = {
  child_red: BARE_HANDED_RANGER,
  child_gold: BARE_HANDED_RANGER,
  smith: {
    mend: [
      [
        [69, 30], [72, 22], [96, 13], [99, 20], [84, 40], [68, 37.4], [60, 42], [52, 47], [36, 57.4], [33, 60], [8, 76],
        [0, 70], [4, 64], [27, 56.2], [31, 52.4], [46, 45.6], [60, 36],
      ],
    ],
    arm: {
      cut: [[19, 26], [31, 26], [35, 33], [33, 43], [32, 50], [34.6, 55], [31.6, 61], [25, 60], [20, 52], [16, 44], [18, 36]],
      pivot: [28, 34], swing: 0.12, holds: { at: [30, 57], tool: 'hammer' },
    },
  },
};

/** The rig of a sprite, or null for the few figures that have none and glide as one piece. */
export function getRig(spriteKey, figure) {
  const rig = FIGURE_RIGS[figure];
  return rig ? { ...rig, ...SPRITE_RIGS[spriteKey] } : null;
}
