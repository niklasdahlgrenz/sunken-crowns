// What a place sounds like behind the music, at each of the four hours. Played by src/surroundings.js.
//
// SURROUNDINGS[placeId] = {
//   beds,   wind, water, crickets and voices that go on all the time: { name: { hour: level } }
//   calls,  what is heard now and then: { name: { hour: [level, shortest pause, longest pause] } }, pauses in seconds
// }
// An hour that is not named is silent, and `always` stands for all four. The names are those of src/audio/ambience.js.
// All of it stays far below the music: nobody should notice it, and everybody should miss it. The night is the quietest
// hour of every place.
//
// An area sounds like the city it belongs to, unless it brings `sounds` of its own; see areas.js.

import { collectFromAreas } from './areas.js';

const always = (value) => ({ morning: value, day: value, evening: value, night: value });

/**
 * How a call sounds wherever it is heard: how many takes there are, how wide around the player, how much echo. The small
 * sounds nearby have none: they come so often that the echo, which costs about as much as all loops, would never rest.
 */
export const CALL_KINDS = {
  songbird: { takes: 6, spread: 0.8, echo: 0 },
  thrush: { takes: 6, spread: 0.7, echo: 0.5 },
  rooster: { takes: 3, spread: 0.6, echo: 0.6 },
  gull: { takes: 5, spread: 0.8, echo: 0.4 },
  hawk: { takes: 3, spread: 0.7, echo: 0.8 },
  owl: { takes: 1, spread: 0.6, echo: 0.8 },
  frog: { takes: 6, spread: 0.9, echo: 0 },
  drip: { takes: 6, spread: 0.7, echo: 0.6 },
  thunder: { takes: 3, spread: 0.5, echo: 0 },
  creak: { takes: 4, spread: 0.6, echo: 0 },
  hammer: { takes: 4, spread: 0.5, echo: 0.6 },
  crate: { takes: 4, spread: 0.6, echo: 0 },
  chimes: { takes: 5, spread: 0.6, echo: 0.4 },
  shipbell: { takes: 1, spread: 0.5, echo: 0.5 },
  bell: { takes: 1, spread: 0.3, echo: 0.5 },
};

export const SURROUNDINGS = {
  // Water runs down the terraces day and night. A rooster at dawn, and frogs in the flooded fields after dark.
  banaue_aerie: {
    beds: {
      stream: { morning: 0.042, day: 0.045, evening: 0.036, night: 0.026 },
      wind: { morning: 0.026, day: 0.036, evening: 0.026, night: 0.014 },
      chorus: { evening: 0.03, night: 0.042 },
    },
    calls: {
      songbird: { morning: [0.042, 2.5, 7], day: [0.028, 8, 20] },
      rooster: { morning: [0.032, 16, 45] },
      frog: { evening: [0.014, 12, 30], night: [0.018, 8, 22] },
      owl: { night: [0.036, 18, 42] },
    },
  },

  // The harbor: swell against the quay, gulls, and a market that packs up in the evening. At night only the ropes creak.
  port_solis: {
    beds: {
      waves: { morning: 0.058, day: 0.058, evening: 0.052, night: 0.042 },
      murmur: { morning: 0.024, day: 0.042, evening: 0.018 },
      chorus: { night: 0.016 },
    },
    calls: {
      gull: { morning: [0.04, 5, 14], day: [0.036, 7, 18], evening: [0.02, 22, 48] },
      crate: { morning: [0.05, 5, 14], day: [0.05, 6, 17], evening: [0.03, 20, 45] },
      shipbell: { morning: [0.022, 45, 90], day: [0.022, 60, 110], evening: [0.022, 45, 90], night: [0.015, 60, 120] },
      creak: { evening: [0.018, 12, 30], night: [0.02, 9, 24] },
    },
  },

  // A desert canyon: wind between the rocks, a hawk by day, the watch bell at dusk, and a very quiet night.
  watchtower_outpost: {
    beds: {
      canyon: { morning: 0.045, day: 0.06, evening: 0.05, night: 0.03 },
      murmur: { day: 0.011 },
      chorus: { evening: 0.01, night: 0.022 },
    },
    calls: {
      songbird: { morning: [0.02, 9, 24] },
      hawk: { morning: [0.02, 24, 55], day: [0.026, 16, 42] },
      bell: { evening: [0.032, 50, 110] },
      owl: { night: [0.034, 20, 48] },
    },
  },

  // Scholars, fountains and glass chimes. Its gardens are loudest after dark, when everybody watches the stars.
  observatory_quarter: {
    beds: {
      stream: { morning: 0.02, day: 0.022, evening: 0.018, night: 0.012 },
      wind: { morning: 0.022, day: 0.028, evening: 0.02, night: 0.012 },
      murmur: { day: 0.014, evening: 0.008 },
      chorus: { evening: 0.024, night: 0.034 },
    },
    calls: {
      thrush: { morning: [0.034, 5, 13], day: [0.024, 11, 28], evening: [0.02, 18, 40] },
      chimes: always([0.014, 14, 36]),
      owl: { night: [0.036, 16, 40] },
    },
  },

  // The marsh: drops from every branch, frogs once the light goes, the bell of the drowned chapel.
  mist_hollow: {
    beds: {
      wind: { morning: 0.024, day: 0.028, evening: 0.02, night: 0.012 },
      stream: { morning: 0.014, day: 0.018, evening: 0.012, night: 0.008 },
      chorus: { evening: 0.02, night: 0.022 },
    },
    calls: {
      drip: { morning: [0.034, 2, 7], day: [0.034, 2.5, 8], evening: [0.03, 3, 9], night: [0.02, 4.5, 13] },
      thrush: { morning: [0.028, 8, 20], day: [0.018, 18, 42] },
      frog: { morning: [0.012, 16, 40], evening: [0.026, 5, 14], night: [0.019, 7, 19] },
      bell: { evening: [0.016, 60, 130] },
      owl: { night: [0.024, 26, 60] },
    },
  },

  // The storm stays outside, but it never stops. The forge rests at night; no cricket sings in this wind.
  stormwall_bastion: {
    beds: {
      gale: { morning: 0.075, day: 0.082, evening: 0.072, night: 0.052 },
      murmur: { day: 0.012, evening: 0.009 },
    },
    calls: {
      thunder: { morning: [0.07, 34, 80], day: [0.07, 28, 70], evening: [0.075, 26, 65], night: [0.055, 34, 85] },
      hammer: { morning: [0.022, 12, 30], day: [0.028, 8, 22] },
      creak: { morning: [0.016, 14, 34], day: [0.016, 14, 34], evening: [0.016, 12, 30], night: [0.012, 14, 36] },
      bell: { evening: [0.024, 55, 120] },
    },
  },

  ...collectFromAreas('sounds'),

  // Between the islands, on the sky map: high wind, and the ropes of the airship.
  sky: {
    beds: { wind: { morning: 0.04, day: 0.05, evening: 0.036, night: 0.024 } },
    calls: { creak: always([0.01, 16, 40]) },
  },
};

/** Whose sounds are heard in a scene: its own, or those of the city it belongs to. */
export const getPlaceOfSounds = (sceneId, cityId) => (Object.hasOwn(SURROUNDINGS, sceneId) ? sceneId : cityId);
