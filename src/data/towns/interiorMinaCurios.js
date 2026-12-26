// Mina’s Curio & Card Stall interior: sunlit Banaue cottage filled with hand-painted Triad cards,
// woven highland runners, hanging brass lanterns, wind-bells, and a crackling stone hearth.

export const INTERIOR_MINA_CURIOS = {
  // Floor & hearth plane; walls and furniture rise cleanly above it.
  ground: [
    [0, 45.2], [100, 45.2], [100, 100], [0, 100],
  ],
  rim: [
    [-8, 108], [108, 108],
  ],
  sky: {
    line: 0,
    drift: [0, 0],
    haze: 0,
  },
  things: [
    // Back timber & plaster wall, bookshelves, window, and gable rafters standing upright at the back edge of the room.
    {
      name: 'back-wall', base: 46.2, edge: 0, haze: 0, shadow: false,
      shape: [
        [29.5, 0], [77.0, 0], [79.2, 49.5], [50.0, 49.5], [49.4, 46.5], [32.2, 46.5],
      ],
    },
    // Left timber wall with arched cottage door and sunlit shuttered window, receding smoothly into depth.
    {
      name: 'left-wall', base: 72, edge: 0, haze: 0, shadow: false,
      foot: [[0, 96], [12.5, 96], [22.0, 72], [32.2, 46.5]],
      shape: [
        [0, 0], [32.5, 0], [32.2, 46.5], [22.0, 72.0], [12.5, 98.0], [0, 98.0],
      ],
    },
    // Right timber wall with stone hearth, card display shelves, oil lamp, and roof beam.
    {
      name: 'right-wall', base: 72, edge: 0, haze: 0, shadow: false,
      foot: [[79.0, 50.0], [79.0, 63.0], [88.5, 96.5], [100, 96.5]],
      shape: [
        [76.8, 0], [100, 0], [100, 98.0], [88.5, 98.0], [84.5, 83.2], [79.8, 70.0], [79.1, 63.2], [79.2, 49.5], [77.0, 38.8],
      ],
    },
    // Woven crimson highland tapestry on the back wall gently breathing in the mountain breeze.
    {
      name: 'woven-tapestry', base: 46.8, edge: 1, haze: 0, shadow: false,
      flutter: { pin: 'top', amount: 0.22 },
      shape: [
        [59.6, 17.8], [65.3, 17.8], [65.4, 32.8], [59.8, 32.8],
      ],
    },
    // Cluster of brass highland wind-bells hanging beside the card bookcase.
    {
      name: 'wall-bells', base: 47.0, edge: 1, haze: 0, shadow: false,
      swing: [48.5, 24.5],
      shape: [
        [47.2, 24.5], [49.7, 24.5], [49.8, 34.8], [47.2, 34.8],
      ],
    },
    // Left hanging brass ceiling lantern swaying gently from the rafters.
    {
      name: 'lantern-left', base: 47.2, edge: 1, haze: 0, shadow: false,
      swing: [67.8, 3.8],
      shape: [
        [66.4, 3.8], [69.1, 3.8], [69.2, 21.8], [66.3, 21.8],
      ],
    },
    // Right hanging brass ceiling lantern swaying gently from the rafters.
    {
      name: 'lantern-right', base: 47.6, edge: 1, haze: 0, shadow: false,
      swing: [72.6, 3.8],
      shape: [
        [71.1, 3.8], [74.1, 3.8], [74.1, 24.4], [71.1, 24.4],
      ],
    },
    // Hanging brass wall sconce lantern by the right hearth wall (cuts cleanly in front of right-wall).
    {
      name: 'wall-sconce', base: 73.0, edge: 1, haze: 0, shadow: false,
      swing: [78.6, 29.8],
      shape: [
        [77.4, 29.6], [79.8, 29.6], [79.8, 39.2], [77.4, 39.2],
      ],
    },
    // Mina’s carved wooden counter, velvet Triad card display tray, blue duel mat, brass bell, strongbox & oil lantern.
    // Mina stands behind it at y=59.5 so her legs are cleanly hidden by the counter!
    {
      name: 'shop-counter', base: 63.3, edge: 2, haze: 0,
      shape: [
        [54.2, 41.2], [61.2, 41.2], [61.8, 44.6], [73.4, 44.6], [74.0, 39.0], [76.8, 39.0], [77.0, 45.2],
        [79.1, 49.5], [78.6, 63.4], [54.2, 63.4], [53.7, 49.4],
      ],
    },
    // Left round wooden stool beside the duel table.
    {
      name: 'left-stool', base: 66.2, edge: 2, haze: 0,
      shape: [
        [29.8, 56.6], [33.5, 56.6], [33.5, 66.4], [29.8, 66.4],
      ],
    },
    // Right round wooden stool beside the duel table.
    {
      name: 'right-stool', base: 66.2, edge: 2, haze: 0,
      shape: [
        [42.4, 56.6], [46.2, 56.6], [46.2, 66.4], [42.4, 66.4],
      ],
    },
    // Cedar Triad duel table with crimson woven runner & two cards; Tala walks behind it!
    {
      name: 'duel-table', base: 68.4, edge: 2, haze: 0,
      shape: [
        [34.3, 50.0], [42.6, 50.0], [42.5, 57.5], [41.7, 68.5], [40.0, 68.5], [39.9, 62.6],
        [34.8, 62.6], [34.7, 68.5], [33.5, 68.5], [33.3, 57.5], [32.8, 56.0],
      ],
    },
  ],
  outline: [[1, 31], [13, 5], [87, 5], [98, 32], [95, 36], [91, 95], [9, 95], [5, 36]],
  windows: [
    // Golden highland daylight streaming through the left & back windows.
    { x: 27.6, y: 34.0, w: 3.6, h: 11.5, base: 52.0, wall: 72, slope: -4, color: [1, 0.95, 0.78], glow: 0.42, reach: 3.8, pool: 9 },
    { x: 40.5, y: 27.5, w: 5.6, h: 11.2, base: 46.5, color: [1, 0.95, 0.80], glow: 0.40, reach: 3.4, pool: 8 },
    // Warm brass hanging lanterns, counter lantern, wall sconce, and mantel oil lamp.
    { x: 67.8, y: 18.2, w: 1.4, h: 2.6, base: 47.2, kind: 'lantern', reach: 4.5, pool: 5 },
    { x: 72.6, y: 20.5, w: 1.5, h: 2.8, base: 47.6, kind: 'lantern', reach: 5.0, pool: 5 },
    { x: 75.3, y: 44.6, w: 1.8, h: 3.4, base: 63.3, kind: 'lantern', reach: 5.5, pool: 7 },
    { x: 78.6, y: 36.2, w: 1.2, h: 2.4, base: 73.0, kind: 'lantern', reach: 4.0, pool: 4 },
    { x: 86.8, y: 50.6, w: 1.1, h: 2.2, base: 72.0, kind: 'hearth', reach: 3.6, pool: 4 },
  ],
  evening: {
    sun: [0.34, 0.25, 0.14],
    shade: [0.76, 0.72, 0.78],
    shadow: [0.16, 0.10, 0.14, 0.34],
    cast: [0.55, 0.26],
    from: [22, -6],
    warm: [1.03, 1.01, 0.96],
    cool: [0.96, 0.98, 1.02],
    rich: 1.08,
    haze: [0.96, 0.90, 0.80],
    beams: { color: [1, 0.94, 0.76], strength: 0.18, reach: 1.6 },
    bloom: 0.52,
    vignette: 0.16,
    grain: 0.38,
    blur: 0.2,
  },
  air: {
    wind: 0.22,
    dust: [0.95, 0.82, 0.62],
    fires: [
      { x: 81.9, y: 74.6, base: 75.0, size: 7.4, w: 3.2, pool: 11, glow: 1.15 },
    ],
    motes: { area: [20, 24, 66, 86], amount: 26, colors: [[1, 0.94, 0.72], [1, 0.98, 0.88]], size: 0.82 },
    petals: [
      { area: [77, 58, 86, 76], kind: 'ember', amount: 6, colors: [[1, 0.78, 0.36], [1, 0.56, 0.22]], size: 0.65 },
    ],
  },
  // Intimate cottage scale: full doll’s-house room framed cleanly so Mina behind her counter is visible on entry!
  people: [[46, 1.56], [92, 1.72]],
  camera: { near: 0.60, far: 0.62, wide: 1.0 },
  title: { name: 'Mina’s Curio & Card Stall', line: 'Banaue Aerie · Hand-Painted Triad Cards & Curios', top: 3.5 },
};
