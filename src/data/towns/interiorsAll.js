// Living 3D interior scenes for the 10 remaining shops and 2 walkable inns across the Sky-Archipelago.
// Coordinates are percentages of each 1408x792 interior painting; run `node tools/cut-town.mjs <id>` after edits.

const ROOM_CAMERA = { near: 0.60, far: 0.62, wide: 1.0 };
const ROOM_PEOPLE = [[46, 1.48], [92, 1.64]];
const ROOM_RIM = [[-8, 108], [108, 108]];
const ROOM_SKY = { line: 0, drift: [0, 0], haze: 0 };

const WARM_EVENING = {
  sun: [0.34, 0.25, 0.14],
  shade: [0.76, 0.72, 0.78],
  shadow: [0.16, 0.10, 0.14, 0.34],
  cast: [0.52, 0.24],
  from: [26, -6],
  warm: [1.04, 1.01, 0.96],
  cool: [0.96, 0.98, 1.02],
  rich: 1.08,
  haze: [0.96, 0.90, 0.80],
  beams: { color: [1, 0.94, 0.76], strength: 0.16, reach: 1.5 },
  bloom: 0.50,
  vignette: 0.16,
  grain: 0.36,
  blur: 0.18,
};

export const EXTRA_INTERIOR_SCENES = {
  // =========================================================================
  // 1. BANAUE VILLAGE SMITHY (BANAUE AERIE)
  // =========================================================================
  interior_aerie_forge: {
    ground: [[0, 44.0], [100, 44.0], [100, 100], [0, 100]],
    rim: ROOM_RIM,
    sky: ROOM_SKY,
    things: [
      {
        name: 'back-wall', base: 46.8, edge: 0, haze: 0, shadow: false,
        shape: [[25.5, 0], [66.5, 0], [66.5, 46.8], [49.0, 48.0], [28.2, 50.0], [25.5, 48.0]],
      },
      {
        name: 'left-wall', base: 68.0, edge: 0, haze: 0, shadow: false,
        foot: [[0, 86.0], [13.5, 83.2], [28.2, 50.0]],
        shape: [[0, 0], [28.4, 0], [28.2, 50.0], [13.5, 83.2], [11.0, 86.0], [0, 86.0]],
      },
      {
        name: 'right-wall', base: 64.0, edge: 0, haze: 0, shadow: false,
        foot: [[65.5, 45.0], [72.5, 55.2], [89.0, 69.0], [100, 72.0]],
        shape: [[65.0, 0], [100, 0], [100, 74.0], [89.0, 70.0], [80.0, 64.0], [72.0, 55.5], [65.5, 47.0]],
      },
      {
        name: 'shop-counter', base: 59.8, edge: 2, haze: 0,
        shape: [
          [49.2, 37.5], [53.2, 37.0], [56.5, 42.5], [66.2, 42.2],
          [66.4, 56.5], [55.4, 59.8], [49.4, 51.0],
        ],
      },
      {
        name: 'anvil-stump', base: 68.8, edge: 2, haze: 0,
        shape: [[72.5, 54.0], [80.0, 54.0], [80.0, 68.8], [72.5, 68.8]],
      },
      {
        name: 'oak-workbench', base: 87.2, edge: 2, haze: 0,
        shape: [
          [32.4, 71.5], [47.2, 66.8], [50.2, 72.8], [49.2, 82.8],
          [36.0, 87.4], [34.4, 87.0], [32.4, 76.0],
        ],
      },
    ],
    outline: [[5.5, 36], [25, 15], [65, 10], [94, 27.5], [89, 71], [33, 95], [11, 86]],
    windows: [
      { x: 38.0, y: 31.5, w: 9.0, h: 14.5, base: 47.0, color: [1, 0.96, 0.82], glow: 0.44, reach: 4.0, pool: 10 },
      { x: 26.0, y: 36.5, w: 1.8, h: 4.5, base: 68.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 50.6, y: 26.5, w: 1.6, h: 4.0, base: 47.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 79.0, y: 35.5, w: 1.8, h: 4.5, base: 64.0, kind: 'lantern', reach: 4.5, pool: 5 },
    ],
    evening: WARM_EVENING,
    air: {
      wind: 0.18,
      dust: [0.95, 0.82, 0.62],
      fires: [{ x: 70.6, y: 41.2, base: 54.0, size: 7.2, w: 3.4, pool: 12, glow: 1.25 }],
      motes: { area: [24, 26, 60, 84], amount: 22, colors: [[1, 0.94, 0.74], [1, 0.98, 0.88]], size: 0.8 },
      petals: [{ area: [66, 30, 76, 52], kind: 'ember', amount: 8, colors: [[1, 0.78, 0.36], [1, 0.52, 0.18]], size: 0.65 }],
    },
    people: ROOM_PEOPLE,
    camera: ROOM_CAMERA,
    title: { name: 'Banaue Village Smithy', line: 'Banaue Aerie · Highland Iron & Blades', top: 3.5 },
  },

  // =========================================================================
  // 2. SABLE’S CARD EMPORIUM (PORT SOLIS)
  // =========================================================================
  interior_sable_cards: {
    ground: [[0, 42.5], [100, 42.5], [100, 100], [0, 100]],
    rim: ROOM_RIM,
    sky: ROOM_SKY,
    things: [
      {
        name: 'back-wall', base: 43.8, edge: 0, haze: 0, shadow: false,
        shape: [[26.0, 0], [77.0, 0], [77.0, 44.5], [27.5, 44.5]],
      },
      {
        name: 'left-wall', base: 70.0, edge: 0, haze: 0, shadow: false,
        foot: [[0, 96.0], [10.5, 94.0], [29.0, 43.8]],
        shape: [[0, 0], [28.5, 0], [29.0, 43.8], [21.0, 62.0], [10.5, 95.0], [0, 95.0]],
      },
      {
        name: 'right-wall', base: 70.0, edge: 0, haze: 0, shadow: false,
        foot: [[76.0, 43.8], [89.5, 94.0], [100, 96.0]],
        shape: [[75.5, 0], [100, 0], [100, 96.0], [89.5, 95.0], [80.8, 63.0], [76.0, 43.8]],
      },
      {
        name: 'shop-counter', base: 62.8, edge: 2, haze: 0,
        shape: [
          [59.0, 35.5], [62.5, 35.5], [64.5, 46.0], [74.5, 47.0],
          [76.0, 42.5], [80.0, 42.5], [81.5, 51.0], [80.5, 62.6],
          [66.0, 62.8], [60.2, 57.5], [59.0, 45.0],
        ],
      },
      {
        name: 'left-chair', base: 70.6, edge: 2, haze: 0,
        shape: [[30.2, 52.5], [34.8, 52.5], [35.2, 70.6], [30.8, 70.6]],
      },
      {
        name: 'duel-table', base: 73.6, edge: 2, haze: 0,
        shape: [[33.4, 54.0], [45.6, 54.0], [45.6, 70.0], [42.0, 73.6], [36.0, 73.6], [33.4, 68.5]],
      },
      {
        name: 'right-chair', base: 76.5, edge: 2, haze: 0,
        shape: [[42.4, 59.5], [48.8, 59.5], [48.2, 76.5], [42.4, 76.5]],
      },
    ],
    outline: [[1.5, 36], [27, 5], [78, 5], [98, 36], [90, 95], [8, 95]],
    windows: [
      { x: 35.8, y: 22.0, w: 9.0, h: 21.0, base: 44.0, color: [1, 0.94, 0.78], glow: 0.48, reach: 4.5, pool: 11 },
      { x: 21.6, y: 37.5, w: 1.8, h: 4.5, base: 70.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 43.5, y: 23.0, w: 1.6, h: 4.0, base: 44.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 60.0, y: 23.0, w: 1.6, h: 4.0, base: 44.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 80.8, y: 38.5, w: 1.8, h: 4.5, base: 70.0, kind: 'lantern', reach: 4.5, pool: 5 },
    ],
    evening: { ...WARM_EVENING, warm: [1.06, 1.01, 0.94], beams: { color: [1, 0.92, 0.70], strength: 0.20, reach: 1.7 } },
    air: {
      wind: 0.14,
      dust: [0.98, 0.88, 0.68],
      motes: { area: [22, 22, 68, 86], amount: 26, colors: [[1, 0.95, 0.74], [1, 0.99, 0.90]], size: 0.82 },
    },
    people: ROOM_PEOPLE,
    camera: ROOM_CAMERA,
    title: { name: 'Sable’s Card Emporium', line: 'Port Solis · Rare Singles & Booster Vault', top: 3.5 },
  },

  // =========================================================================
  // 3. PORT SOLIS FOUNDRY & ANVIL (PORT SOLIS)
  // =========================================================================
  interior_solis_foundry: {
    ground: [[0, 48.0], [100, 48.0], [100, 100], [0, 100]],
    rim: ROOM_RIM,
    sky: ROOM_SKY,
    things: [
      {
        name: 'back-wall', base: 49.8, edge: 0, haze: 0, shadow: false,
        shape: [[22.0, 0], [77.0, 0], [76.5, 50.2], [24.0, 50.2]],
      },
      {
        name: 'left-wall', base: 70.0, edge: 0, haze: 0, shadow: false,
        foot: [[0, 90.0], [12.0, 88.0], [24.0, 50.0]],
        shape: [[0, 0], [24.5, 0], [24.2, 50.2], [12.0, 89.0], [0, 89.0]],
      },
      {
        name: 'right-wall', base: 70.0, edge: 0, haze: 0, shadow: false,
        foot: [[75.5, 50.0], [87.5, 88.0], [100, 90.0]],
        shape: [[75.5, 0], [100, 0], [100, 90.0], [87.5, 89.0], [76.0, 62.0], [75.5, 50.2]],
      },
      {
        name: 'shop-counter', base: 63.2, edge: 2, haze: 0,
        shape: [[53.5, 47.2], [75.8, 47.2], [75.8, 63.2], [53.6, 63.2]],
      },
      {
        name: 'sky-anvil', base: 76.2, edge: 2, haze: 0,
        shape: [[63.0, 58.5], [73.5, 58.5], [72.5, 76.2], [64.4, 76.2]],
      },
      {
        name: 'weapon-rack', base: 87.8, edge: 1, haze: 0,
        shape: [[31.2, 70.5], [42.6, 70.5], [42.6, 87.8], [31.2, 87.8]],
      },
      {
        name: 'ingot-chest', base: 87.6, edge: 1, haze: 0,
        shape: [[43.0, 75.8], [49.0, 75.8], [49.0, 87.6], [43.0, 87.6]],
      },
    ],
    outline: [[2.5, 35], [21, 8.5], [79.5, 8.5], [97, 35], [90, 88], [11, 88]],
    windows: [
      { x: 39.5, y: 33.5, w: 7.5, h: 17.5, base: 50.0, color: [1, 0.94, 0.78], glow: 0.44, reach: 4.0, pool: 10 },
      { x: 60.2, y: 33.5, w: 7.5, h: 17.5, base: 50.0, color: [1, 0.94, 0.78], glow: 0.44, reach: 4.0, pool: 10 },
      { x: 25.0, y: 37.0, w: 1.6, h: 4.0, base: 70.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 50.0, y: 32.5, w: 1.5, h: 3.8, base: 50.0, kind: 'lantern', reach: 4.2, pool: 5 },
      { x: 74.8, y: 37.0, w: 1.6, h: 4.0, base: 70.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 68.2, y: 61.8, w: 4.5, h: 2.8, base: 76.2, kind: 'crystal', color: [0.55, 0.92, 1], glow: 0.85, reach: 4.5, pool: 7 },
    ],
    evening: WARM_EVENING,
    air: {
      wind: 0.2,
      dust: [0.95, 0.82, 0.64],
      fires: [{ x: 79.4, y: 58.2, base: 71.0, size: 7.8, w: 3.6, pool: 12, glow: 1.3 }],
      motes: { area: [24, 24, 72, 86], amount: 22, colors: [[1, 0.92, 0.72], [0.75, 0.96, 1]], size: 0.78 },
      petals: [{ area: [73, 46, 85, 68], kind: 'ember', amount: 8, colors: [[1, 0.74, 0.30], [1, 0.46, 0.16]], size: 0.68 }],
    },
    people: ROOM_PEOPLE,
    camera: ROOM_CAMERA,
    title: { name: 'Port Solis Foundry & Anvil', line: 'Port Solis · Maritime Steel & +3 Anvil', top: 3.5 },
  },

  // =========================================================================
  // 4. APOTHECARY LYSA’S CURIOS (PORT SOLIS)
  // =========================================================================
  interior_lysa_specialty: {
    ground: [[0, 52.0], [100, 52.0], [100, 100], [0, 100]],
    rim: ROOM_RIM,
    sky: ROOM_SKY,
    things: [
      {
        name: 'back-wall', base: 53.5, edge: 0, haze: 0, shadow: false,
        shape: [[22.0, 0], [78.0, 0], [77.5, 53.8], [52.0, 54.0], [37.5, 58.8], [24.0, 59.5]],
      },
      {
        name: 'left-wall', base: 72.0, edge: 0, haze: 0, shadow: false,
        foot: [[0, 90.0], [11.5, 88.0], [25.0, 59.0]],
        shape: [[0, 0], [24.8, 0], [24.8, 59.0], [11.5, 89.0], [0, 89.0]],
      },
      {
        name: 'right-wall', base: 72.0, edge: 0, haze: 0, shadow: false,
        foot: [[76.5, 53.5], [89.0, 80.5], [100, 83.0]],
        shape: [[76.5, 0], [100, 0], [100, 84.0], [89.0, 81.0], [76.5, 64.0], [76.5, 53.5]],
      },
      {
        name: 'herbs-left', base: 59.5, edge: 1, haze: 0, shadow: false,
        swing: [29.0, 16.5],
        shape: [[21.2, 16.5], [37.2, 16.5], [37.2, 36.0], [21.2, 36.0]],
      },
      {
        name: 'herbs-right', base: 54.2, edge: 1, haze: 0, shadow: false,
        swing: [66.5, 13.5],
        shape: [[56.2, 13.5], [75.5, 13.5], [75.5, 29.0], [56.2, 29.0]],
      },
      {
        name: 'shop-counter', base: 67.8, edge: 2, haze: 0,
        shape: [
          [55.2, 47.5], [59.0, 42.5], [62.2, 47.5], [78.4, 48.0],
          [77.5, 64.2], [58.8, 67.8], [55.4, 60.5],
        ],
      },
      {
        name: 'herb-table', base: 87.8, edge: 1, haze: 0,
        shape: [
          [30.3, 72.5], [31.5, 67.2], [35.0, 62.5], [40.2, 62.2],
          [44.4, 65.0], [46.0, 70.8], [45.5, 76.2], [44.8, 82.0],
          [43.2, 82.0], [42.8, 78.2], [39.8, 79.2], [39.6, 87.8],
          [37.8, 87.8], [37.5, 79.4], [33.6, 78.5], [33.4, 83.2],
          [31.8, 83.2], [31.6, 76.8],
        ],
      },
    ],
    outline: [[3.5, 27], [24, 8], [72, 5], [96.5, 22], [91, 81], [25, 96.5], [9, 89]],
    windows: [
      { x: 44.8, y: 31.8, w: 9.2, h: 16.5, base: 53.5, color: [1, 0.96, 0.84], glow: 0.46, reach: 4.5, pool: 11 },
      { x: 83.4, y: 65.5, w: 4.2, h: 5.0, base: 72.0, kind: 'hearth', reach: 4.2, pool: 8 },
    ],
    evening: { ...WARM_EVENING, warm: [1.05, 1.02, 0.95] },
    air: {
      wind: 0.16,
      dust: [0.95, 0.88, 0.72],
      fires: [{ x: 83.5, y: 69.2, base: 73.0, size: 5.5, w: 2.8, pool: 9, glow: 1.05 }],
      steam: [{ x: 83.5, y: 60.0, base: 72.5, size: 0.9, aim: [0, 3.5] }],
      motes: { area: [24, 26, 70, 86], amount: 24, colors: [[1, 0.95, 0.78], [0.88, 0.98, 0.86]], size: 0.8 },
    },
    people: ROOM_PEOPLE,
    camera: ROOM_CAMERA,
    title: { name: 'Apothecary Lysa’s Curios', line: 'Port Solis · Tonics, Charms & Dusk-Bloom', top: 3.5 },
  },

  // =========================================================================
  // 5. THE SHADOW BROKER’S CELLAR (PORT SOLIS)
  // =========================================================================
  interior_shadow_broker: {
    ground: [[0, 41.5], [100, 41.5], [100, 100], [0, 100]],
    rim: ROOM_RIM,
    sky: ROOM_SKY,
    things: [
      {
        name: 'back-wall', base: 43.0, edge: 0, haze: 0, shadow: false,
        shape: [[24.5, 0], [76.5, 0], [76.0, 43.2], [48.0, 43.2], [47.5, 53.0], [26.0, 53.5]],
      },
      {
        name: 'left-wall', base: 68.0, edge: 0, haze: 0, shadow: false,
        foot: [[0, 88.0], [13.5, 84.5], [25.5, 53.0]],
        shape: [[0, 0], [26.0, 0], [25.8, 53.2], [13.5, 85.0], [0, 85.0]],
      },
      {
        name: 'right-wall', base: 68.0, edge: 0, haze: 0, shadow: false,
        foot: [[75.5, 43.0], [86.5, 84.5], [100, 88.0]],
        shape: [[75.5, 0], [100, 0], [100, 86.0], [86.5, 85.0], [75.8, 56.0], [75.5, 43.2]],
      },
      {
        name: 'lantern-green-left', base: 43.5, edge: 1, haze: 0, shadow: false,
        swing: [37.4, 16.5],
        shape: [[35.6, 16.5], [39.2, 16.5], [39.2, 28.0], [35.6, 28.0]],
      },
      {
        name: 'lantern-green-right', base: 43.5, edge: 1, haze: 0, shadow: false,
        swing: [68.4, 16.5],
        shape: [[66.6, 16.5], [70.2, 16.5], [70.2, 29.0], [66.6, 29.0]],
      },
      {
        name: 'shop-counter', base: 56.0, edge: 2, haze: 0,
        shape: [
          [52.6, 32.5], [57.5, 32.5], [58.5, 40.5], [68.8, 40.5],
          [69.2, 36.8], [72.0, 36.8], [76.4, 44.5], [75.8, 56.0], [53.0, 56.0],
        ],
      },
      {
        name: 'smuggler-chests', base: 84.2, edge: 2, haze: 0,
        shape: [
          [31.5, 70.0], [34.8, 62.5], [41.5, 63.0], [43.5, 61.5],
          [47.2, 62.5], [47.4, 80.0], [39.5, 84.2], [31.6, 81.0],
        ],
      },
    ],
    windows: [
      { x: 37.4, y: 23.0, w: 2.0, h: 4.5, base: 43.5, kind: 'crystal', color: [0.58, 0.96, 0.72], glow: 0.72, reach: 5.0, pool: 6 },
      { x: 68.4, y: 24.0, w: 2.0, h: 4.5, base: 43.5, kind: 'crystal', color: [0.58, 0.96, 0.72], glow: 0.72, reach: 5.0, pool: 6 },
      { x: 12.8, y: 52.0, w: 1.5, h: 3.5, base: 68.0, kind: 'hearth', reach: 4.2, pool: 5 },
      { x: 25.5, y: 33.0, w: 1.4, h: 3.2, base: 68.0, kind: 'hearth', reach: 3.8, pool: 4 },
      { x: 51.0, y: 24.5, w: 1.5, h: 3.4, base: 43.2, kind: 'hearth', reach: 4.2, pool: 5 },
      { x: 70.5, y: 42.0, w: 2.0, h: 4.2, base: 56.0, kind: 'lantern', reach: 5.2, pool: 7 },
      { x: 87.0, y: 52.0, w: 1.5, h: 3.5, base: 68.0, kind: 'hearth', reach: 4.2, pool: 5 },
    ],
    evening: {
      ...WARM_EVENING,
      sun: [0.22, 0.20, 0.16],
      shade: [0.64, 0.66, 0.74],
      shadow: [0.08, 0.08, 0.14, 0.45],
      warm: [1.02, 0.96, 0.88],
      cool: [0.88, 0.95, 1.04],
      bloom: 0.65,
      vignette: 0.28,
    },
    air: {
      wind: 0.10,
      dust: [0.76, 0.86, 0.78],
      motes: { area: [20, 24, 78, 82], amount: 20, colors: [[1, 0.86, 0.52], [0.64, 0.96, 0.76]], size: 0.72 },
    },
    people: ROOM_PEOPLE,
    camera: ROOM_CAMERA,
    title: { name: 'The Shadow Broker’s Cellar', line: 'Port Solis · Contraband Relics & Secret Charts', top: 3.5 },
  },

  // =========================================================================
  // 6. CLIFFSIDE QUARTERMASTER (WEEPING WATCHTOWER)
  // =========================================================================
  interior_watchtower_qm: {
    ground: [[0, 44.0], [100, 44.0], [100, 100], [0, 100]],
    rim: ROOM_RIM,
    sky: ROOM_SKY,
    things: [
      {
        name: 'back-wall', base: 45.2, edge: 0, haze: 0, shadow: false,
        shape: [[22.5, 0], [76.5, 0], [75.5, 45.5], [24.0, 45.5]],
      },
      {
        name: 'left-wall', base: 70.0, edge: 0, haze: 0, shadow: false,
        foot: [[0, 90.0], [13.5, 87.0], [24.0, 45.2]],
        shape: [[0, 0], [24.5, 0], [24.2, 45.5], [13.5, 88.0], [0, 88.0]],
      },
      {
        name: 'right-wall', base: 70.0, edge: 0, haze: 0, shadow: false,
        foot: [[75.5, 45.2], [86.5, 87.0], [100, 90.0]],
        shape: [[75.5, 0], [100, 0], [100, 89.0], [86.5, 88.0], [76.0, 62.0], [75.5, 45.5]],
      },
      {
        name: 'shop-counter', base: 65.8, edge: 2, haze: 0,
        shape: [
          [53.0, 44.5], [58.5, 44.5], [59.5, 48.5], [75.0, 48.5],
          [75.5, 46.2], [78.2, 46.2], [79.8, 55.0], [79.2, 65.8], [53.5, 65.8],
        ],
      },
      {
        name: 'garrison-brazier', base: 74.5, edge: 2, haze: 0,
        shape: [[75.0, 59.0], [81.8, 59.0], [81.5, 74.5], [75.2, 74.5]],
      },
      {
        name: 'garrison-anvil', base: 88.0, edge: 2, haze: 0,
        shape: [[78.8, 68.5], [86.0, 68.5], [85.8, 88.0], [78.5, 88.0]],
      },
      {
        name: 'supply-crates', base: 81.2, edge: 2, haze: 0,
        shape: [
          [29.2, 66.0], [34.0, 59.8], [41.2, 59.8], [46.2, 63.5],
          [46.2, 76.0], [45.2, 80.2], [33.0, 81.2], [29.4, 77.5],
        ],
      },
    ],
    outline: [[3, 44], [23, 8.5], [77.5, 8.5], [97, 44], [92, 92], [9, 92]],
    windows: [
      { x: 36.0, y: 28.5, w: 6.5, h: 15.5, base: 45.5, color: [1, 0.88, 0.66], glow: 0.48, reach: 4.2, pool: 10 },
      { x: 64.0, y: 28.5, w: 6.5, h: 15.5, base: 45.5, color: [1, 0.88, 0.66], glow: 0.48, reach: 4.2, pool: 10 },
      { x: 22.2, y: 40.5, w: 1.8, h: 4.2, base: 70.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 50.0, y: 26.5, w: 1.5, h: 3.8, base: 45.5, kind: 'lantern', reach: 4.2, pool: 5 },
      { x: 78.5, y: 42.0, w: 1.8, h: 4.2, base: 70.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 76.8, y: 51.0, w: 1.6, h: 3.6, base: 65.8, kind: 'lantern', reach: 4.8, pool: 6 },
    ],
    evening: { ...WARM_EVENING, sun: [0.42, 0.26, 0.14], warm: [1.06, 0.99, 0.90] },
    air: {
      wind: 0.22,
      dust: [0.96, 0.80, 0.58],
      fires: [{ x: 78.5, y: 63.8, base: 74.5, size: 6.4, w: 3.0, pool: 11, glow: 1.2 }],
      motes: { area: [22, 24, 72, 86], amount: 22, colors: [[1, 0.90, 0.66], [1, 0.96, 0.84]], size: 0.8 },
      petals: [{ area: [74, 52, 83, 66], kind: 'ember', amount: 7, colors: [[1, 0.74, 0.30], [1, 0.48, 0.16]], size: 0.65 }],
    },
    people: ROOM_PEOPLE,
    camera: ROOM_CAMERA,
    title: { name: 'Cliffside Quartermaster', line: 'Weeping Watchtower · Dragoon Caches & Anvil', top: 3.5 },
  },

  // =========================================================================
  // 7. ASTRAL CURIOSITY BOUTIQUE (OBSERVATORY QUARTER)
  // =========================================================================
  interior_astral_boutique: {
    ground: [[0, 48.0], [100, 48.0], [100, 100], [0, 100]],
    rim: ROOM_RIM,
    sky: ROOM_SKY,
    things: [
      {
        name: 'back-wall', base: 49.2, edge: 0, haze: 0, shadow: false,
        shape: [[23.0, 0], [76.5, 0], [75.0, 49.5], [24.5, 49.5]],
      },
      {
        name: 'left-wall', base: 72.0, edge: 0, haze: 0, shadow: false,
        foot: [[0, 92.0], [11.5, 89.5], [24.5, 49.2]],
        shape: [[0, 0], [25.0, 0], [24.8, 49.5], [11.5, 90.5], [0, 90.5]],
      },
      {
        name: 'right-wall', base: 72.0, edge: 0, haze: 0, shadow: false,
        foot: [[75.0, 49.2], [88.5, 89.5], [100, 92.0]],
        shape: [[75.0, 0], [100, 0], [100, 90.5], [88.5, 90.5], [75.0, 49.5]],
      },
      {
        name: 'shop-counter', base: 65.5, edge: 2, haze: 0,
        shape: [
          [57.2, 43.0], [59.8, 40.0], [62.2, 40.0], [64.0, 47.0],
          [70.5, 45.5], [75.2, 52.0], [74.4, 65.5], [64.5, 64.5], [57.4, 57.5],
        ],
      },
      {
        name: 'astral-plinth', base: 80.8, edge: 1, haze: 0,
        shape: [
          [31.0, 70.5], [32.8, 63.0], [34.2, 62.5], [32.8, 57.5],
          [34.5, 53.6], [38.2, 53.6], [39.6, 57.5], [38.2, 62.5],
          [41.0, 63.0], [40.5, 80.8], [31.0, 80.5],
        ],
      },
      {
        name: 'astral-stool', base: 79.5, edge: 1, haze: 0,
        shape: [[41.2, 70.0], [42.4, 68.4], [45.2, 68.6], [45.8, 71.2], [45.4, 79.2], [41.4, 79.2]],
      },
    ],
    outline: [[2, 32], [21, 6.5], [79, 6.5], [98, 32], [93, 95], [7.5, 95]],
    windows: [
      { x: 32.0, y: 27.5, w: 6.5, h: 21.0, base: 49.5, color: [0.82, 0.86, 1], glow: 0.42, reach: 4.2, pool: 9 },
      { x: 50.0, y: 27.0, w: 9.5, h: 22.0, base: 49.5, color: [0.88, 0.86, 1], glow: 0.45, reach: 4.5, pool: 10 },
      { x: 67.4, y: 27.5, w: 6.5, h: 21.0, base: 49.5, color: [0.82, 0.86, 1], glow: 0.42, reach: 4.2, pool: 9 },
      { x: 10.2, y: 57.5, w: 1.8, h: 4.5, base: 72.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 20.2, y: 36.5, w: 1.6, h: 4.0, base: 72.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 61.0, y: 44.5, w: 1.8, h: 4.2, base: 65.5, kind: 'lantern', reach: 5.5, pool: 7 },
      { x: 79.8, y: 36.5, w: 1.6, h: 4.0, base: 72.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 90.0, y: 57.5, w: 1.8, h: 4.5, base: 72.0, kind: 'lantern', reach: 4.5, pool: 5 },
    ],
    evening: {
      ...WARM_EVENING,
      sun: [0.30, 0.28, 0.34],
      shade: [0.72, 0.72, 0.86],
      warm: [1.02, 1.00, 1.02],
      cool: [0.92, 0.96, 1.08],
      beams: { color: [0.86, 0.90, 1], strength: 0.16, reach: 1.6 },
    },
    air: {
      wind: 0.12,
      dust: [0.88, 0.90, 1.0],
      motes: { area: [22, 22, 78, 86], amount: 26, colors: [[1, 0.94, 0.74], [0.76, 0.88, 1]], size: 0.8 },
    },
    people: ROOM_PEOPLE,
    camera: ROOM_CAMERA,
    title: { name: 'Astral Curiosity Boutique', line: 'Observatory Quarter · Star-Woven Relics & Packs', top: 3.5 },
  },

  // =========================================================================
  // 8. THE VEILED ARCHIVIST’S SANCTUARY (MIST-HOLLOW SHRINE)
  // =========================================================================
  interior_veiled_archivist: {
    ground: [[0, 47.5], [100, 47.5], [100, 100], [0, 100]],
    rim: ROOM_RIM,
    sky: ROOM_SKY,
    things: [
      {
        name: 'back-wall', base: 49.0, edge: 0, haze: 0, shadow: false,
        shape: [[26.5, 0], [74.0, 0], [72.5, 49.2], [28.0, 49.2]],
      },
      {
        name: 'left-wall', base: 72.0, edge: 0, haze: 0, shadow: false,
        foot: [[0, 92.0], [15.5, 88.5], [28.0, 49.0]],
        shape: [[0, 0], [28.2, 0], [28.2, 49.2], [15.5, 89.5], [0, 89.5]],
      },
      {
        name: 'right-wall', base: 72.0, edge: 0, haze: 0, shadow: false,
        foot: [[72.5, 49.0], [84.5, 88.5], [100, 92.0]],
        shape: [[72.5, 0], [100, 0], [100, 89.5], [84.5, 89.5], [72.5, 49.2]],
      },
      {
        name: 'celadon-banner-left', base: 49.4, edge: 1, haze: 0, shadow: false,
        flutter: { pin: 'top', amount: 0.22 },
        shape: [[40.6, 24.5], [44.2, 24.5], [44.2, 41.5], [40.6, 41.5]],
      },
      {
        name: 'celadon-banner-right', base: 49.4, edge: 1, haze: 0, shadow: false,
        flutter: { pin: 'top', amount: 0.22 },
        shape: [[55.6, 24.5], [59.0, 24.5], [59.0, 41.5], [55.6, 41.5]],
      },
      {
        name: 'lantern-left', base: 49.6, edge: 1, haze: 0, shadow: false,
        swing: [27.5, 22.0],
        shape: [[26.0, 22.0], [29.2, 22.0], [29.2, 36.0], [26.0, 36.0]],
      },
      {
        name: 'lantern-right', base: 49.6, edge: 1, haze: 0, shadow: false,
        swing: [72.2, 20.5],
        shape: [[70.2, 20.5], [74.2, 20.5], [74.2, 35.5], [70.2, 35.5]],
      },
      {
        name: 'shop-counter', base: 64.8, edge: 2, haze: 0,
        shape: [
          [54.6, 45.2], [59.5, 45.2], [60.8, 49.0], [66.5, 49.0],
          [67.0, 45.5], [69.2, 45.5], [72.0, 53.0], [70.8, 64.5],
          [64.5, 64.8], [55.0, 58.2],
        ],
      },
      {
        name: 'codex-podium', base: 80.2, edge: 2, haze: 0,
        shape: [[34.5, 65.5], [37.5, 58.8], [43.8, 62.5], [43.2, 76.5], [40.2, 80.2], [35.4, 76.5]],
      },
    ],
    outline: [[3, 33], [26, 7], [75, 7], [97, 33], [90, 88], [58, 95], [14, 90]],
    windows: [
      { x: 36.0, y: 29.5, w: 7.0, h: 21.0, base: 49.2, color: [0.92, 0.98, 0.96], glow: 0.45, reach: 4.5, pool: 10 },
      { x: 63.5, y: 29.5, w: 7.0, h: 21.0, base: 49.2, color: [0.92, 0.98, 0.96], glow: 0.45, reach: 4.5, pool: 10 },
      { x: 27.5, y: 31.5, w: 1.8, h: 4.2, base: 49.6, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 59.0, y: 21.5, w: 1.6, h: 3.5, base: 49.6, kind: 'lantern', reach: 4.2, pool: 4 },
      { x: 72.2, y: 30.5, w: 2.2, h: 4.8, base: 49.6, kind: 'lantern', reach: 5.0, pool: 6 },
      { x: 68.0, y: 49.5, w: 1.8, h: 4.5, base: 64.8, kind: 'crystal', color: [1, 0.92, 0.56], glow: 0.80, reach: 5.0, pool: 7 },
    ],
    evening: {
      ...WARM_EVENING,
      sun: [0.34, 0.34, 0.30],
      shade: [0.80, 0.84, 0.84],
      warm: [1.02, 1.02, 0.98],
      cool: [0.94, 1.00, 1.02],
      beams: { color: [0.96, 1.0, 0.94], strength: 0.18, reach: 1.7 },
    },
    air: {
      wind: 0.14,
      dust: [0.94, 0.98, 0.92],
      motes: { area: [22, 22, 78, 86], amount: 28, colors: [[1, 0.96, 0.76], [0.84, 0.98, 0.94]], size: 0.82 },
    },
    people: ROOM_PEOPLE,
    camera: ROOM_CAMERA,
    title: { name: 'The Veiled Archivist', line: 'Mist-Hollow Shrine · Mythic Relics & Scrolls', top: 3.5 },
  },

  // =========================================================================
  // 9. STORMWALL RUNE-FORGE & ANVIL (STORMWALL BASTION)
  // =========================================================================
  interior_stormwall_foundry: {
    ground: [[0, 43.0], [100, 43.0], [100, 100], [0, 100]],
    rim: ROOM_RIM,
    sky: ROOM_SKY,
    things: [
      {
        name: 'back-wall', base: 45.2, edge: 0, haze: 0, shadow: false,
        shape: [[24.0, 0], [66.5, 0], [66.5, 44.5], [49.0, 46.2], [30.5, 51.0], [26.0, 52.0]],
      },
      {
        name: 'left-wall', base: 68.0, edge: 0, haze: 0, shadow: false,
        foot: [[0, 86.0], [10.0, 74.0], [27.0, 66.0], [29.5, 51.0]],
        shape: [[0, 0], [28.0, 0], [29.5, 51.0], [27.5, 67.0], [10.0, 75.0], [0, 82.0]],
      },
      {
        name: 'right-wall', base: 65.0, edge: 0, haze: 0, shadow: false,
        foot: [[66.0, 44.5], [75.0, 62.5], [89.5, 69.0], [100, 72.0]],
        shape: [[66.0, 0], [100, 0], [100, 72.0], [89.5, 69.5], [78.0, 65.0], [71.0, 58.0], [66.0, 45.0]],
      },
      {
        name: 'turbine-gear-big', base: 48.0, edge: 1, haze: 0, shadow: false,
        spin: [41.7, 23.2, 2.8, 1],
        shape: [[37.6, 15.5], [45.8, 15.5], [45.8, 30.8], [37.6, 30.8]],
      },
      {
        name: 'turbine-gear-small', base: 48.2, edge: 1, haze: 0, shadow: false,
        spin: [45.9, 30.2, -4.2, 1],
        shape: [[42.8, 24.8], [49.0, 24.8], [49.0, 35.6], [42.8, 35.6]],
      },
      {
        name: 'shop-counter', base: 58.2, edge: 2, haze: 0,
        shape: [
          [49.0, 39.2], [53.2, 39.2], [59.5, 46.5], [62.2, 46.5],
          [62.4, 39.8], [65.2, 39.8], [65.5, 46.0], [73.0, 44.0],
          [72.6, 54.5], [61.2, 58.2], [55.8, 57.5], [49.4, 49.0],
        ],
      },
      {
        name: 'runic-anvil', base: 70.5, edge: 2, haze: 0,
        shape: [[73.0, 54.5], [85.6, 54.5], [85.2, 70.5], [73.2, 70.5]],
      },
      {
        name: 'rune-workbench', base: 88.8, edge: 2, haze: 0,
        shape: [
          [33.0, 72.5], [35.5, 66.5], [46.5, 64.0], [51.5, 72.5],
          [53.4, 75.5], [53.0, 82.0], [49.8, 84.0], [36.5, 88.8], [33.5, 81.0],
        ],
      },
    ],
    outline: [[3.5, 25], [18, 22], [18, 11], [63.5, 4.5], [96.5, 23], [93.5, 70], [34, 96.5], [29, 82], [10, 90], [6.5, 76]],
    windows: [
      { x: 29.5, y: 29.5, w: 5.0, h: 17.0, base: 51.0, color: [1, 0.88, 0.66], glow: 0.42, reach: 3.8, pool: 8 },
      { x: 56.5, y: 24.0, w: 5.0, h: 16.0, base: 45.2, color: [1, 0.88, 0.66], glow: 0.42, reach: 3.8, pool: 8 },
      { x: 26.2, y: 40.5, w: 1.6, h: 4.0, base: 68.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 53.0, y: 19.5, w: 1.6, h: 3.8, base: 45.5, kind: 'lantern', reach: 4.2, pool: 5 },
      { x: 69.5, y: 22.5, w: 1.6, h: 3.8, base: 65.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 75.8, y: 46.5, w: 4.2, h: 6.5, base: 62.5, kind: 'crystal', color: [0.42, 0.90, 1], glow: 1.05, reach: 6.0, pool: 11 },
      { x: 86.5, y: 34.0, w: 2.6, h: 5.5, base: 65.0, kind: 'crystal', color: [0.46, 0.92, 1], glow: 0.78, reach: 4.0, pool: 5 },
      { x: 40.5, y: 73.0, w: 4.5, h: 2.5, base: 88.8, kind: 'crystal', color: [0.46, 0.92, 1], glow: 0.55, reach: 3.0, pool: 4 },
    ],
    evening: { ...WARM_EVENING, cool: [0.90, 0.96, 1.06], bloom: 0.58 },
    air: {
      wind: 0.24,
      dust: [0.82, 0.90, 0.98],
      motes: { area: [24, 24, 78, 84], amount: 24, colors: [[0.56, 0.94, 1], [1, 0.92, 0.72]], size: 0.8 },
      petals: [{ area: [72, 36, 80, 56], kind: 'ember', amount: 8, colors: [[0.48, 0.92, 1], [0.85, 0.98, 1]], size: 0.65 }],
    },
    people: ROOM_PEOPLE,
    camera: ROOM_CAMERA,
    title: { name: 'Stormwall Rune-Forge & Anvil', line: 'Stormwall Bastion · Storm-Steel, Runes & +3 Anvil', top: 3.5 },
  },

  // =========================================================================
  // 10. ARCHON’S RELIQUARY & CARD SALON (STORMWALL BASTION)
  // =========================================================================
  interior_stormwall_armory: {
    ground: [[0, 45.0], [100, 45.0], [100, 100], [0, 100]],
    rim: ROOM_RIM,
    sky: ROOM_SKY,
    things: [
      {
        name: 'back-wall', base: 46.5, edge: 0, haze: 0, shadow: false,
        shape: [[24.5, 0], [75.5, 0], [74.0, 46.8], [26.0, 46.8]],
      },
      {
        name: 'left-wall', base: 72.0, edge: 0, haze: 0, shadow: false,
        foot: [[0, 91.0], [13.5, 89.0], [26.0, 46.5]],
        shape: [[0, 0], [26.5, 0], [26.2, 46.8], [13.5, 90.0], [0, 90.0]],
      },
      {
        name: 'right-wall', base: 72.0, edge: 0, haze: 0, shadow: false,
        foot: [[74.0, 46.5], [86.5, 89.0], [100, 91.0]],
        shape: [[73.5, 0], [100, 0], [100, 90.0], [86.5, 90.0], [74.0, 46.8]],
      },
      {
        name: 'thunder-banner', base: 46.8, edge: 1, haze: 0, shadow: false,
        flutter: { pin: 'top', amount: 0.20 },
        shape: [[54.8, 20.0], [59.2, 20.0], [59.2, 34.5], [54.8, 34.5]],
      },
      {
        name: 'shop-counter', base: 60.5, edge: 2, haze: 0,
        shape: [
          [54.6, 34.5], [58.5, 34.5], [60.2, 42.0], [66.0, 46.0],
          [66.2, 43.2], [68.2, 43.2], [70.4, 51.0], [69.4, 60.5],
          [63.8, 60.5], [55.2, 52.8],
        ],
      },
      {
        name: 'salon-table', base: 86.2, edge: 2, haze: 0,
        shape: [
          [30.2, 66.8], [34.0, 66.8], [35.5, 67.2], [44.8, 67.2],
          [47.5, 66.8], [49.8, 67.5], [49.0, 84.5], [43.8, 86.2],
          [35.2, 86.0], [31.5, 84.5],
        ],
      },
    ],
    outline: [[3.5, 45], [25, 9], [76, 9], [97, 45], [88, 92], [12, 92]],
    windows: [
      { x: 36.0, y: 26.0, w: 6.2, h: 19.5, base: 46.8, color: [1, 0.90, 0.68], glow: 0.44, reach: 4.2, pool: 9 },
      { x: 50.0, y: 26.0, w: 6.2, h: 19.5, base: 46.8, color: [1, 0.90, 0.68], glow: 0.44, reach: 4.2, pool: 9 },
      { x: 63.8, y: 26.0, w: 6.2, h: 19.5, base: 46.8, color: [1, 0.90, 0.68], glow: 0.44, reach: 4.2, pool: 9 },
      { x: 84.2, y: 50.5, w: 5.5, h: 20.0, base: 72.0, color: [1, 0.90, 0.68], glow: 0.40, reach: 3.8, pool: 8 },
      { x: 22.0, y: 38.5, w: 1.8, h: 4.2, base: 72.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 67.0, y: 47.0, w: 1.8, h: 4.2, base: 60.5, kind: 'lantern', reach: 5.2, pool: 7 },
      { x: 78.0, y: 38.5, w: 1.8, h: 4.2, base: 72.0, kind: 'lantern', reach: 4.5, pool: 5 },
    ],
    evening: { ...WARM_EVENING, warm: [1.05, 1.00, 0.92] },
    air: {
      wind: 0.14,
      dust: [0.98, 0.88, 0.68],
      motes: { area: [22, 22, 76, 86], amount: 24, colors: [[1, 0.94, 0.72], [1, 0.98, 0.88]], size: 0.8 },
    },
    people: ROOM_PEOPLE,
    camera: ROOM_CAMERA,
    title: { name: 'Archon’s Reliquary & Card Salon', line: 'Stormwall Bastion · Sovereign Packs & Relics', top: 3.5 },
  },

  // =========================================================================
  // 11. THE GILDED LANTERN INN (PORT SOLIS · WALKABLE INN)
  // =========================================================================
  interior_solis_inn: {
    ground: [[0, 42.5], [100, 42.5], [100, 100], [0, 100]],
    rim: ROOM_RIM,
    sky: ROOM_SKY,
    things: [
      {
        name: 'back-wall', base: 43.8, edge: 0, haze: 0, shadow: false,
        // Its left end is the back half of the left wall and stands where that one ends, or a black gap opens between them.
        foot: [[20.2, 60.0], [25.5, 43.8], [76.2, 43.8]],
        shape: [[20.0, 0], [76.2, 0], [76.0, 44.0], [45.0, 44.0], [44.0, 46.5], [32.0, 47.0], [29.5, 60.0], [20.0, 60.0]],
      },
      {
        name: 'left-wall', base: 72.0, edge: 0, haze: 0, shadow: false,
        foot: [[0, 91.0], [10.5, 88.5], [20.2, 60.0]],
        shape: [[0, 0], [20.5, 0], [20.5, 60.2], [10.5, 89.5], [0, 89.5]],
      },
      {
        name: 'right-wall', base: 72.0, edge: 0, haze: 0, shadow: false,
        foot: [[75.8, 44.0], [82.0, 72.0], [89.5, 88.5], [100, 91.0]],
        shape: [[75.8, 0], [100, 0], [100, 90.0], [89.5, 89.5], [80.0, 78.5], [75.8, 65.0], [76.0, 44.0]],
      },
      {
        name: 'hanging-peppers', base: 44.2, edge: 1, haze: 0, shadow: false,
        swing: [62.0, 19.5],
        shape: [[55.5, 19.5], [69.0, 19.5], [69.0, 31.5], [55.5, 31.5]],
      },
      {
        name: 'shop-counter', base: 58.2, edge: 2, haze: 0,
        shape: [
          [54.2, 36.8], [58.8, 36.8], [60.2, 42.5], [76.5, 42.5],
          [79.4, 48.0], [78.4, 58.0], [59.8, 58.2], [55.0, 55.2],
        ],
      },
      {
        name: 'tavern-table', base: 83.5, edge: 2, haze: 0,
        shape: [
          [34.2, 60.5], [46.5, 60.5], [46.5, 70.0], [49.8, 72.5],
          [49.5, 80.0], [45.0, 83.5], [35.5, 83.5], [31.2, 79.5],
          [31.5, 72.0], [34.2, 70.0],
        ],
      },
    ],
    outline: [[2.5, 37], [25, 8.5], [75, 8.5], [97.5, 37], [92, 92], [8, 92]],
    windows: [
      { x: 50.1, y: 26.2, w: 11.2, h: 13.2, base: 44.3, color: [1, 0.94, 0.74], glow: 0.48, reach: 4.5, pool: 11 },
      { x: 64.5, y: 26.2, w: 7.2, h: 13.2, base: 44.3, color: [1, 0.94, 0.74], glow: 0.46, reach: 4.2, pool: 10 },
      { x: 19.5, y: 37.5, w: 1.8, h: 4.2, base: 72.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 42.0, y: 25.0, w: 1.5, h: 3.8, base: 44.0, kind: 'lantern', reach: 4.2, pool: 5 },
      { x: 58.5, y: 25.0, w: 1.5, h: 3.8, base: 44.0, kind: 'lantern', reach: 4.2, pool: 5 },
      { x: 78.5, y: 35.0, w: 1.8, h: 4.2, base: 72.0, kind: 'lantern', reach: 4.5, pool: 5 },
    ],
    evening: { ...WARM_EVENING, warm: [1.06, 1.01, 0.93], beams: { color: [1, 0.92, 0.70], strength: 0.22, reach: 1.7 } },
    air: {
      wind: 0.14,
      dust: [0.98, 0.88, 0.68],
      fires: [{ x: 80.8, y: 65.5, base: 74.0, size: 7.4, w: 3.2, pool: 12, glow: 1.2 }],
      steam: [
        { x: 37.8, y: 60.5, base: 83.5, size: 0.55, aim: [0, 2.8] },
        { x: 41.6, y: 61.0, base: 83.5, size: 0.55, aim: [0, 2.8] },
      ],
      motes: { area: [22, 22, 72, 86], amount: 26, colors: [[1, 0.94, 0.74], [1, 0.98, 0.88]], size: 0.82 },
      petals: [{ area: [77, 56, 85, 70], kind: 'ember', amount: 6, colors: [[1, 0.78, 0.36], [1, 0.52, 0.18]], size: 0.62 }],
    },
    people: ROOM_PEOPLE,
    camera: ROOM_CAMERA,
    title: { name: 'The Gilded Lantern Inn', line: 'Port Solis · Warm Hearth, Chowder & Rest', top: 3.5 },
  },

  // =========================================================================
  // 12. GALE-HEARTH INN (STORMWALL BASTION · WALKABLE INN)
  // =========================================================================
  interior_stormwall_inn: {
    ground: [[0, 44.0], [100, 44.0], [100, 100], [0, 100]],
    rim: ROOM_RIM,
    sky: ROOM_SKY,
    things: [
      {
        name: 'back-wall', base: 45.2, edge: 0, haze: 0, shadow: false,
        shape: [[22.0, 0], [75.0, 0], [74.8, 45.5], [44.5, 45.5], [44.0, 50.5], [33.5, 50.5], [30.5, 57.2], [23.0, 57.2]],
      },
      {
        name: 'left-wall', base: 70.0, edge: 0, haze: 0, shadow: false,
        foot: [[0, 84.0], [12.5, 81.0], [23.5, 57.0]],
        shape: [[0, 0], [23.8, 0], [23.8, 57.2], [12.5, 82.0], [0, 82.0]],
      },
      {
        name: 'right-wall', base: 70.0, edge: 0, haze: 0, shadow: false,
        foot: [[74.6, 45.5], [81.0, 70.0], [88.5, 81.0], [100, 84.0]],
        shape: [[74.6, 0], [100, 0], [100, 84.0], [88.5, 82.0], [77.0, 79.5], [72.5, 62.5], [74.6, 45.5]],
      },
      {
        name: 'ceiling-lantern-left', base: 45.6, edge: 1, haze: 0, shadow: false,
        swing: [39.4, 21.5],
        shape: [[37.8, 21.5], [41.0, 21.5], [41.0, 33.0], [37.8, 33.0]],
      },
      {
        name: 'ceiling-lantern-right', base: 45.6, edge: 1, haze: 0, shadow: false,
        swing: [60.6, 21.5],
        shape: [[59.0, 21.5], [62.2, 21.5], [62.2, 33.0], [59.0, 33.0]],
      },
      {
        name: 'shop-counter', base: 59.0, edge: 2, haze: 0,
        shape: [
          [55.6, 39.2], [60.2, 39.2], [62.5, 44.0], [75.8, 44.0],
          [75.5, 58.5], [60.8, 59.0], [56.2, 56.2],
        ],
      },
      {
        name: 'hearth-table', base: 86.2, edge: 2, haze: 0,
        shape: [
          [29.0, 65.5], [34.2, 63.0], [37.5, 63.0], [45.6, 66.0],
          [45.8, 72.5], [49.0, 73.0], [48.8, 81.0], [45.0, 81.5],
          [44.0, 83.5], [41.5, 86.2], [31.0, 86.2], [29.2, 83.5],
          [25.2, 80.5], [25.2, 72.5], [28.0, 72.0],
        ],
      },
    ],
    outline: [[3.5, 48], [12, 20], [25, 7], [75.5, 7], [89, 21], [96.5, 48], [92, 83], [82, 93], [18, 93], [8, 83]],
    windows: [
      { x: 49.8, y: 31.2, w: 6.0, h: 11.5, base: 45.5, color: [1, 0.86, 0.56], glow: 0.45, reach: 3.8, pool: 8 },
      { x: 63.6, y: 31.2, w: 6.0, h: 11.5, base: 45.5, color: [1, 0.86, 0.56], glow: 0.45, reach: 3.8, pool: 8 },
      { x: 22.5, y: 35.0, w: 1.8, h: 4.2, base: 70.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 39.4, y: 28.5, w: 1.8, h: 4.2, base: 45.6, kind: 'lantern', reach: 5.0, pool: 6 },
      { x: 60.6, y: 28.5, w: 1.8, h: 4.2, base: 45.6, kind: 'lantern', reach: 5.0, pool: 6 },
      { x: 77.0, y: 35.5, w: 1.8, h: 4.2, base: 70.0, kind: 'lantern', reach: 4.5, pool: 5 },
      { x: 34.6, y: 66.8, w: 1.2, h: 2.2, base: 86.2, kind: 'hearth', reach: 2.5, pool: 4 },
      { x: 36.8, y: 68.2, w: 1.2, h: 2.2, base: 86.2, kind: 'hearth', reach: 2.5, pool: 4 },
    ],
    evening: { ...WARM_EVENING, sun: [0.38, 0.24, 0.12], warm: [1.08, 0.99, 0.88], bloom: 0.58 },
    air: {
      wind: 0.14,
      dust: [0.96, 0.82, 0.60],
      fires: [{ x: 79.0, y: 68.0, base: 74.0, size: 8.0, w: 3.8, pool: 13, glow: 1.3 }],
      steam: [
        { x: 64.8, y: 43.0, base: 59.0, size: 0.55, aim: [0, 2.5] },
        { x: 68.6, y: 43.0, base: 59.0, size: 0.55, aim: [0, 2.5] },
      ],
      motes: { area: [22, 24, 74, 86], amount: 24, colors: [[1, 0.90, 0.64], [1, 0.96, 0.82]], size: 0.8 },
      petals: [{ area: [74, 54, 84, 72], kind: 'ember', amount: 8, colors: [[1, 0.76, 0.30], [1, 0.48, 0.16]], size: 0.68 }],
    },
    people: ROOM_PEOPLE,
    camera: ROOM_CAMERA,
    title: { name: 'Gale-Hearth Inn', line: 'Stormwall Bastion · Firelit Shelter & Hot Stew', top: 3.5 },
  },
};
