// The light of the four hours in the painted towns.
//
// Every painting was painted at one hour, and at that hour it is shown exactly as it was painted. The other three are
// the same picture in another light: LIGHT_FROM[painted hour][hour] says how one becomes the other, for any town. A
// town adds what its own painting needs:
//
// TOWN_HOURS[sceneId] = {
//   painted,  the hour of its painting: 'morning', 'day', 'evening' or 'night'
//   sky,      [low, middle, high] which brightness of the painted sky is clear air, shaded cloud and lit cloud, 0..1
//   skyBy,    [r, g, b] how brightness is measured there; [1, 0, 0] tells white clouds from a blue sky
//   nightSky, { moon: [x, y, size], stars: { area, amount, shooting } }, see town/nightSky.js
//   names,    { hour: 'Blue Hour' } where the painting cannot carry an hour, what it shows instead
//   morning, day, evening, night   what differs from LIGHT_FROM there, field by field
// }
// The areas of a city bring their own entry, as `hours` in their file; one without is taken for painted by day, and an
// entry can name a town with `like`. Rooms use
// LIGHT_FROM.indoors: the lamps take over there, and the sun goes from the window panes.
//
// The fields of a light. Colours are [r, g, b]; those of the paint are multiplied with it, so 1 leaves it alone.
//   lit, dim        the painted light and the painted shadow of houses and ground
//   vivid           how strong their colours are, 1
//   pale            0..1, how much of the tint of the brightest paint goes, for sails and clouds under another sun
//   lift            added to them, so that the dark never turns black
//   skyLow, skyMiddle, skyHigh   the colours of clear air, shaded cloud and lit cloud
//   skyTop          what the sky is multiplied with at the top of the picture, fading toward the horizon
//   skyOwn          0..1, how much of the painted sky stays
//   faceLit, faceDim, faceVivid  like lit, dim and vivid, for people: brighter than the town, so that faces stay readable
//   air             what petals, birds, smoke and dust are multiplied with
//   rim             light on the upper edges of roofs and trees, from the low sun or the moon
//   windows         how strongly windows and lanterns glow, 1 as in the scene
//   lamplight       how much of its painted colour lamps give back to what is near them, 0..1
//   daylight, pane  indoors only: how strongly the day shines through the windows, and what their glass is multiplied with
//   stars, moon, fireflies, motes, birds   0..1, how much of them there is
// and all fields of `evening` in the scene (sun, shade, shadow, cast, from, warm, cool, rich, spot, haze, mist, beams,
// bloom, vignette, grain, blur; see town/lens.js), which are the light of the painted hour.

import { collectFromAreas } from './areas.js';

export const HOURS = ['morning', 'day', 'evening', 'night'];

/** How an hour is called and marked, unless a town has a name of its own for it. */
export const HOUR_LOOKS = {
  morning: { name: 'Morning', icon: '🌅' }, day: { name: 'Day', icon: '☀️' },
  evening: { name: 'Evening', icon: '🌇' }, night: { name: 'Night', icon: '🌙' },
};

export const getNextHour = (hour) => HOURS[(HOURS.indexOf(hour) + 1) % HOURS.length];

/** The hour a town was painted at, and shown at when Tala sees it for the first time. */
export const getPaintedHour = (sceneId) => TOWN_HOURS[sceneId]?.painted ?? 'day';

/** { name, icon } of an hour in a town. */
export const getHourLook = (sceneId, hour) => ({ ...HOUR_LOOKS[hour], ...(TOWN_HOURS[sceneId]?.names?.[hour] && { name: TOWN_HOURS[sceneId].names[hour] }) });

const MORNING = {
  dim: [0.78, 0.84, 1.06], skyTop: [0.86, 0.95, 1.06], skyOwn: 0.2,
  skyLow: [0.54, 0.74, 0.9], skyMiddle: [0.94, 0.8, 0.78], skyHigh: [1, 0.94, 0.8],
  faceDim: [0.93, 0.93, 1.02], rim: [0.3, 0.22, 0.12], windows: 0.6, stars: 0,
  sun: [0.4, 0.3, 0.18], shade: [0.8, 0.8, 0.94], haze: [0.96, 0.89, 0.86], mist: [[1, 0.95, 0.88], [0.86, 0.84, 0.92]],
  warm: [1.04, 1, 0.95], cool: [0.95, 0.98, 1.04], beams: { color: [1, 0.92, 0.76], strength: 0.3, reach: 1.7 },
};

const DAY = {
  skyLow: [0.45, 0.69, 0.91], skyMiddle: [0.8, 0.88, 0.94], skyHigh: [1, 0.99, 0.95], skyTop: [0.86, 0.94, 1.02], skyOwn: 0.12,
  windows: 0.3, sun: [0.3, 0.26, 0.17], shade: [0.8, 0.8, 0.9], haze: [0.86, 0.92, 0.98], mist: [[1, 1, 0.99], [0.88, 0.92, 0.97]],
  warm: [1.01, 1.01, 0.985], cool: [0.95, 0.985, 1.04], beams: { color: [1, 0.97, 0.86], strength: 0.14, reach: 1.7 }, bloom: 0.55,
  vignette: 0.2,
};

const EVENING = {
  lit: [1.05, 0.89, 0.7], dim: [0.64, 0.59, 0.84], vivid: 1.1, lift: [0.01, 0, 0.015],
  skyLow: [0.58, 0.5, 0.7], skyMiddle: [0.9, 0.62, 0.56], skyHigh: [1, 0.86, 0.6], skyTop: [0.56, 0.62, 0.98], skyOwn: 0.06,
  faceLit: [1.04, 0.93, 0.82], faceDim: [0.86, 0.78, 0.9], air: [1, 0.86, 0.76], rim: [0.55, 0.32, 0.12],
  windows: 1, lamplight: 0.4, stars: 0.25, fireflies: 0.5,
  sun: [0.5, 0.29, 0.13], shade: [0.78, 0.7, 0.84], shadow: [0.18, 0.08, 0.22, 0.42], haze: [0.93, 0.7, 0.66],
  mist: [[1, 0.84, 0.72], [0.78, 0.6, 0.72]], warm: [1.05, 0.985, 0.93], cool: [0.94, 0.93, 1.05], spot: 0.45,
  beams: { color: [1, 0.78, 0.46], strength: 0.24, reach: 1.7 }, bloom: 0.8, vignette: 0.32,
};

const NIGHT = {
  lit: [0.42, 0.53, 0.78], dim: [0.25, 0.31, 0.55], vivid: 1.14, lift: [0.006, 0.012, 0.04],
  skyLow: [0.035, 0.07, 0.19], skyMiddle: [0.13, 0.2, 0.38], skyHigh: [0.44, 0.56, 0.74], skyTop: [0.62, 0.68, 0.84], skyOwn: 0.05,
  faceLit: [0.72, 0.78, 0.98], faceDim: [0.56, 0.6, 0.84], faceVivid: 1.05,
  air: [0.46, 0.55, 0.8], rim: [0.3, 0.4, 0.56],
  windows: 1.35, lamplight: 0.95, stars: 1, moon: 1, fireflies: 1, motes: 0, birds: 0,
  sun: [0.26, 0.34, 0.5], shade: [0.72, 0.74, 0.92], shadow: [0.02, 0.03, 0.13, 0.42], haze: [0.15, 0.23, 0.42],
  mist: [[0.46, 0.56, 0.74], [0.17, 0.24, 0.42]], warm: [1, 1, 1], cool: [0.96, 0.98, 1.05], rich: 1.06, spot: 0.5,
  beams: { color: [0.62, 0.76, 1], strength: 0.1, reach: 1.4 }, bloom: 1.05, vignette: 0.42,
};

/** The paper around a painted room, in one colour. */
const paper = ([r, g, b]) => ({
  skyLow: [r * 0.9, g * 0.9, b * 0.9], skyMiddle: [r, g, b], skyHigh: [r * 1.08, g * 1.08, b * 1.08], skyOwn: 0,
});

const INDOORS = {
  day: {},
  morning: {
    lit: [1.03, 0.97, 0.9], dim: [0.86, 0.88, 1.02], faceDim: [0.95, 0.95, 1.02], daylight: 0.85, pane: [1, 0.94, 0.84],
    ...paper([0.95, 0.9, 0.84]),
  },
  evening: {
    lit: [1, 0.84, 0.68], dim: [0.7, 0.62, 0.74], vivid: 1.06, faceLit: [1.02, 0.92, 0.82], faceDim: [0.86, 0.78, 0.86],
    air: [1, 0.88, 0.76], lamplight: 0.35, windows: 1.1, daylight: 0.55, pane: [1, 0.72, 0.52], ...paper([0.72, 0.53, 0.45]),
  },
  night: {
    lit: [0.33, 0.36, 0.54], dim: [0.34, 0.36, 0.55], vivid: 1.1, lift: [0.01, 0.01, 0.03],
    faceLit: [0.68, 0.69, 0.84], faceDim: [0.52, 0.53, 0.72], air: [0.6, 0.62, 0.8], shade: [0.74, 0.74, 0.88],
    lamplight: 1.1, windows: 1.3, daylight: 0, pane: [0.2, 0.28, 0.5], motes: 0.3, beams: null, bloom: 0.95, vignette: 0.4,
    ...paper([0.1, 0.12, 0.22]),
  },
};

export const LIGHT_FROM = {
  indoors: INDOORS,
  day: {
    day: {},
    morning: { ...MORNING, lit: [1.07, 0.95, 0.84] },
    evening: EVENING,
    night: NIGHT,
  },
  morning: {
    morning: {},
    day: { ...DAY, lit: [0.99, 1, 1.06], dim: [0.96, 1, 1.04] },
    evening: EVENING,
    night: NIGHT,
  },
  evening: {
    evening: {},
    // The gold that is painted into every stone has to go first.
    morning: { ...MORNING, lit: [1.02, 0.99, 1.08], dim: [0.82, 0.93, 1.2], pale: 0.3 },
    day: { ...DAY, lit: [0.99, 1.06, 1.27], dim: [1, 1.08, 1.24], pale: 0.7 },
    night: { ...NIGHT, lit: [0.36, 0.5, 0.86], dim: [0.22, 0.3, 0.6] },
  },
  night: {
    night: {},
    morning: { ...MORNING, lit: [1.06, 1, 0.95], dim: [1, 0.98, 1.08], windows: 0.8 },
    day: { ...DAY, lit: [1.08, 1.06, 1.04], dim: [1.08, 1.1, 1.12] },
    evening: { ...EVENING, lit: [1.06, 0.92, 0.8], dim: [0.94, 0.86, 0.96], stars: 0.6, lamplight: 0 },
  },
};

// Each moon hangs near the light that is painted into the sky, so the painted clouds are lit from the right side.
export const TOWN_HOURS = {
  banaue_aerie: {
    painted: 'day',
    sky: [0.3, 0.72, 0.97],
    skyBy: [1, 0, 0],
    nightSky: { moon: [47, 15, 4.6], stars: { area: [16, 0, 96, 36], amount: 70, shooting: [14, 30] } },
  },
  port_solis: {
    painted: 'evening',
    sky: [0.6, 0.8, 0.95],
    nightSky: { moon: [82, 15, 5], stars: { area: [0, 0, 100, 34], amount: 60 } },
  },
  mist_hollow: {
    painted: 'morning',
    sky: [0.66, 0.82, 0.96],
    nightSky: { moon: [37, 17, 5.4], stars: { area: [0, 0, 80, 34], amount: 70 } },
  },
  stormwall_bastion: {
    painted: 'evening',
    sky: [0.2, 0.5, 0.86],
    nightSky: { moon: [33, 16, 4.6], stars: { area: [0, 0, 100, 40], amount: 50 } },
  },
  watchtower_outpost: {
    painted: 'evening',
    sky: [0.35, 0.58, 0.8],
    nightSky: { moon: [15, 13, 5], stars: { area: [0, 0, 100, 30], amount: 70, shooting: [16, 34] } },
  },
  // Stars, a crescent and a comet are painted into this sky. A bright noon would make them a mistake, so the brightest
  // hour here is a blue one, in which the first stars are always out.
  observatory_quarter: {
    painted: 'night',
    sky: [0.2, 0.5, 0.8],
    names: { day: 'Blue Hour' },
    day: { skyLow: [0.3, 0.5, 0.8], skyMiddle: [0.66, 0.78, 0.92], skyTop: [0.66, 0.78, 1], lit: [1, 1.02, 1.06], dim: [0.94, 1, 1.12], windows: 0.7, stars: 0.35, beams: null },
    morning: { stars: 0.2 },
    night: { stars: 1 },
  },
  ...collectFromAreas('hours'),
};
