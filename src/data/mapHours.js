// The light of the four hours on the sky map. It is painted by day (assets/world_map_sky.jpg, assets/map/), so the day is
// shown exactly as it was painted; src/world/skyMap.js lays the light of the other hours on the same brush strokes.
//
// MAP_HOURS[hour] = {
//   sky    how clear air, shaded cloud and lit cloud look: [low, middle, high], each at the top of the picture, at the
//          horizon and at the bottom, where the sea of clouds is
//   own    0..1, how much of the painted sky stays as it was
//   glow   the low sun or the moon: { at, reach, air, cloud }, a place and a distance in percent of the picture's width, and
//          the colors it adds to clear air and to clouds
//   land   the islands, painted into the sky or standing in front of it: a light as in data/townHours.js
//   lamps  0..1, how brightly windows and lanterns burn
//   stars, moon   0..1, how much of them there is
// }
// Colors are [r, g, b], 0..1.

export const MAP_HOURS = {
  morning: {
    sky: [
      [[0.38, 0.6, 0.82], [0.99, 0.87, 0.78], [0.42, 0.62, 0.8]],
      [[0.8, 0.72, 0.8], [0.99, 0.86, 0.78], [0.74, 0.7, 0.82]],
      [[1, 0.91, 0.84], [1, 0.95, 0.84], [1, 0.91, 0.86]],
    ],
    own: 0.22,
    glow: { at: [22, 56], reach: 46, air: [0.1, 0.05, 0], cloud: [0.08, 0.05, 0] },
    land: { lit: [1.07, 0.95, 0.86], dim: [0.78, 0.82, 1.04], vivid: 1, pale: 0, lift: [0, 0, 0] },
    lamps: 0,
    stars: 0,
    moon: 0,
  },
  evening: {
    sky: [
      [[0.27, 0.28, 0.54], [0.92, 0.6, 0.47], [0.3, 0.28, 0.5]],
      [[0.55, 0.4, 0.58], [0.93, 0.62, 0.5], [0.5, 0.37, 0.55]],
      [[0.99, 0.74, 0.58], [1, 0.84, 0.6], [0.95, 0.68, 0.58]],
    ],
    own: 0.1,
    glow: { at: [58, 56], reach: 44, air: [0.16, 0.08, 0], cloud: [0.12, 0.08, 0] },
    land: { lit: [1.06, 0.86, 0.68], dim: [0.62, 0.55, 0.8], vivid: 1.08, pale: 0, lift: [0.01, 0, 0.015] },
    lamps: 0.6,
    stars: 0.3,
    moon: 0,
  },
  night: {
    sky: [
      [[0.03, 0.06, 0.17], [0.12, 0.2, 0.37], [0.03, 0.07, 0.18]],
      [[0.12, 0.18, 0.35], [0.17, 0.26, 0.43], [0.1, 0.16, 0.32]],
      [[0.36, 0.46, 0.65], [0.3, 0.41, 0.6], [0.33, 0.43, 0.63]],
    ],
    own: 0.05,
    glow: { at: [61, 12.5], reach: 34, air: [0.07, 0.11, 0.17], cloud: [0.24, 0.28, 0.32] },
    land: { lit: [0.5, 0.6, 0.86], dim: [0.27, 0.33, 0.58], vivid: 1.1, pale: 0, lift: [0.006, 0.012, 0.04] },
    lamps: 1,
    stars: 1,
    moon: 1,
  },
};

/**
 * The painted sky. `air`: how much red its deepest blue has, and from where on it is cloud. `lit`: how bright the shaded and
 * the lit side of a cloud are. `islands`: where it has islands of its own, [x, y, half width, half height] in percent.
 */
export const MAP_SKY = {
  air: [0.28, 0.7],
  lit: [0.66, 0.95],
  islands: [
    [24, 75.4, 8, 8.6], [31.5, 78.7, 2.3, 3.4], [37.5, 64, 5.6, 4], [30.6, 66, 1.8, 2.4], [44, 62.8, 1.6, 1.8], [41, 77.4, 1.8, 2],
    [68.8, 67.5, 6.6, 5.8], [76.4, 78.8, 7.4, 6], [81.5, 64.4, 3.4, 2],
  ],
  // Somebody lives out there: lamps as in MAP_LAMPS.
  lamps: [[22.1, 74.6, 0.8], [27.6, 75.9, 0.7], [37.4, 63.8, 0.5], [70, 67.1, 0.7], [73.9, 79.4, 0.8], [77.6, 80.2, 0.6]],
  moon: [61, 12.5, 4.4], // where it hangs and how wide it is, in the deepest blue between the painted clouds
  stars: 260,
};

const AMBER = [1, 0.72, 0.34];

/**
 * What shines on each painted island and on the airship after dark: [x, y, reach, color?], in percent of the picture.
 * `reach` is how far its light falls on the walls around it.
 */
export const MAP_LAMPS = {
  banaue_aerie: [
    [28.4, 27.8, 5], [31.2, 28, 5], [21, 43, 7], [24.6, 42.4, 6], [75, 38.8, 7], [78.4, 38.5, 5], [81.3, 29.4, 5], [83.6, 28.4, 4],
    [60.8, 21.4, 5],
  ],
  port_solis: [
    [74.3, 13.1, 15, [1, 0.84, 0.5]], [40.2, 54, 12], [52, 44, 13], [30.7, 34.7, 4], [32.8, 34, 4], [34.8, 33.2, 5], [38.9, 29.2, 5],
    [41.6, 28.3, 4], [45, 27.4, 4], [48.8, 28.6, 4], [56.4, 27.3, 4], [60.4, 28.2, 5], [64.2, 30.8, 5], [28.6, 45.4, 4], [31.2, 47.6, 4],
    [35.6, 47.2, 7], [21.4, 47, 4], [76.6, 27.8, 3], [72.5, 24.4, 3], [72.4, 32.4, 5], [47.6, 57, 8], [40.2, 72.6, 6], [61.8, 71, 6],
    [12, 68.6, 6], [88.6, 64.8, 6],
  ],
  watchtower_outpost: [
    [51.2, 17.9, 5], [56.7, 17.9, 5], [47.2, 25.2, 4], [61.8, 25.2, 4], [50.6, 27.4, 6], [58.4, 31.8, 9], [79.1, 59.2, 5],
    [68.5, 25, 13, [0.42, 0.76, 1]],
  ],
  observatory_quarter: [
    [42.2, 22.2, 4], [44.6, 22.6, 4], [47, 22.7, 4], [49.4, 22.4, 4], [51.8, 21.9, 4], [46.4, 27.6, 7], [35, 31.6, 4], [37, 31.8, 4],
    [39.4, 32.4, 4], [49.6, 36.2, 7], [54.2, 37.6, 7], [28, 40.6, 7], [42.6, 53, 7], [79.3, 50.1, 7], [75.4, 55, 4], [73.6, 50.6, 4],
    [78.8, 55, 4], [66.8, 55.8, 4], [69, 55, 4], [71.4, 54.4, 4], [62.4, 60, 6], [56.2, 66, 7], [19.8, 53.6, 7],
  ],
  mist_hollow: [[38.2, 51.8, 13, [1, 0.8, 0.44]], [59.5, 46.4, 13, [1, 0.8, 0.44]]],
  stormwall_bastion: [
    [64.3, 48.4, 13, [1, 0.5, 0.18]], [69.1, 46.6, 9, [1, 0.5, 0.18]], [62, 43.4, 8, [1, 0.42, 0.16]], [61.4, 36, 7, [1, 0.42, 0.16]],
    [67.4, 38, 5, [1, 0.42, 0.16]], [50.7, 34.4, 4], [47, 35.2, 4], [45.8, 42.8, 6], [42.4, 49.8, 5], [49, 51, 5], [24, 48.6, 4],
    [29.8, 53.4, 4], [39.9, 57.4, 4], [62.4, 57.4, 4], [75.2, 49.6, 4], [35.6, 59.4, 8],
  ],
  airship: [
    [9.2, 52.3, 14, [1, 0.82, 0.46]], [13.3, 62, 6], [16.2, 62.8, 6], [19, 63.6, 6], [24.8, 57.5, 4], [28.2, 57.6, 5], [30.6, 57, 4],
    [25, 67.5, 5], [38.6, 64.2, 5],
  ],
};

export const LAMP_COLOR = AMBER;
