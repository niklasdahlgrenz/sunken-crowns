// The dice of The Endless Sky. A tale is made from one number, its seed, and the same seed always tells the same tale.

/** A short text as an unsigned 32-bit number (FNV-1a). */
export function fnv1a(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return hash >>> 0;
}

/** Repeatable dice (mulberry32): the same seed always rolls the same numbers in [0, 1). */
export function createDice(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** Dice of their own for each purpose, so that drawing one more card never changes the weather. */
export const openStream = (seed, ...labels) => createDice(fnv1a(`${seed}/${labels.join('/')}`));

/** A seed for a tale that nobody has heard yet. The only place in the voyage where chance is not repeatable. */
export const rollSeed = () => Math.floor(Math.random() * 2 ** 32);

export const pickOne = (list, random) => list[Math.floor(random() * list.length)];

export function shuffle(list, random) {
  const shuffled = [...list];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/** One value out of [[weight, value], …]. Weights need not add up to anything in particular. */
export function pickWeighted(entries, random) {
  let roll = random() * entries.reduce((sum, [weight]) => sum + weight, 0);
  for (const [weight, value] of entries) {
    if (roll < weight) return value;
    roll -= weight;
  }
  return entries.findLast(([weight]) => weight > 0)?.[1];
}
