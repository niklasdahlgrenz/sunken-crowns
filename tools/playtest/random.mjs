// Repeatable dice for the playtest lab.

/** Dice (mulberry32) that roll the same numbers in [0, 1) for the same seed. */
export function createDice(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** One seed out of several words and numbers (FNV-1a), so that every game of a run has dice of its own. */
export function mixSeed(...parts) {
  let hash = 0x811c9dc5;
  for (const char of parts.join('|')) hash = Math.imul(hash ^ char.codePointAt(0), 0x01000193) >>> 0;
  return hash;
}

/** Runs `play` while Math.random() rolls these dice: booster packs and world events of the campaign use it. */
export function withDice(dice, play) {
  const { random } = Math;
  Math.random = dice;
  try {
    return play();
  } finally {
    Math.random = random;
  }
}
