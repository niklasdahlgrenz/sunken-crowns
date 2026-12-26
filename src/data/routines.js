// How people live with the hours. Anybody of data/townsfolk.js, and any of the `workers`, `children` and `flocks` of a
// town scene, may have
//
//   hours,  { morning, day, evening, night }  what is different then, all optional:
//             nothing said   as always
//             null           not in the streets: asleep, at home, or still on the way
//             { ... }        the same person with other fields: { route }, { lines }, { x, y, job }, { speed } …
//
// So who only comes at night has `hours: { morning: null, day: null, evening: null }`. A field that is not true then is
// taken away with `undefined`: { load: undefined }. A line for one hour only: { text, when: isHour('evening') } for
// townsfolk, other `lines` for workers.
//
// Whoever gives quests, trades or plays cards is a spot of the city in worldData.js and always there: no hour takes
// anything away from the player. (Lola Sabel comes to her fire only in the evening, but her tale waits on the sky map, too.) But at some hours they stand somewhere else or greet Tala differently; that is in the
// `life.regulars` of the town scene, see town/townLife.js.
//
// When the hour changes while the player watches, everybody walks: home through one of the town's `life.ways`, out of it,
// or over to the new place. Who lights the lamps in the evening: town/lampRound.js.

/** Who somebody is at an hour, or null for whoever is not in the streets then. */
export function atHour(person, hour) {
  const change = person.hours?.[hour];
  if (change === null) return null;
  return change ? { ...person, ...change } : person;
}

/** Everybody of a list who is in the streets at an hour, as they are then. */
export const whoIsOut = (people = [], hour) => people.map((person) => atHour(person, hour)).filter(Boolean);

/** The most common change: at night they are asleep. */
export const HOME_AT_NIGHT = { night: null };
