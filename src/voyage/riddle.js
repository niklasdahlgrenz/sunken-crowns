// The riddle of the two doors. One sister always lies, the other never. It is a real riddle: what they say always leads to
// exactly one door, whoever of them is the liar.

import { SISTER_CLAIMS } from '../data/voyage/tales.js';
import { pickOne } from './random.js';

const SIDES = ['left', 'right'];
const otherSide = (side) => (side === 'left' ? 'right' : 'left');

/** The door a sister would tell you to take, if you asked her. */
const getAdvice = (sister, { liar, door }) => (sister === liar ? otherSide(door) : door);

/** Whether a claim is true, if this is how things stand. `speaker` is the side she sits on. */
const IS_TRUE = {
  mine: (speaker, { door }) => door === speaker,
  notMine: (speaker, { door }) => door !== speaker,
  sisterSaysLeft: (speaker, facts) => getAdvice(otherSide(speaker), facts) === 'left',
  sisterSaysRight: (speaker, facts) => getAdvice(otherSide(speaker), facts) === 'right',
  sheLies: (speaker, { liar }) => liar === otherSide(speaker),
};

/** The four ways things can stand. */
const ALL_FACTS = SIDES.flatMap((liar) => SIDES.map((door) => ({ liar, door })));

const wouldSay = (speaker, claim, facts) => IS_TRUE[claim](speaker, facts) === (speaker !== facts.liar);

/** The doors behind which the treasure can lie after both have spoken. */
export function listPossibleDoors({ left, right }) {
  const possible = ALL_FACTS.filter((facts) => wouldSay('left', left, facts) && wouldSay('right', right, facts));
  return [...new Set(possible.map(({ door }) => door))];
}

/** { liar, door, claims: { left, right } }, where the claims are ids of SISTER_CLAIMS and lead to exactly one door. */
export function drawRiddle(random) {
  const facts = pickOne(ALL_FACTS, random);
  const ids = Object.keys(IS_TRUE);
  const pairs = ids.flatMap((left) => ids.map((right) => ({ left, right }))).filter(({ left, right }) => left !== right);
  const fitting = pairs.filter(
    (claims) => wouldSay('left', claims.left, facts) && wouldSay('right', claims.right, facts) && listPossibleDoors(claims).length === 1
  );
  return { ...facts, claims: pickOne(fitting, random) };
}

export const describeClaims = ({ claims }) =>
  `‘${SISTER_CLAIMS[claims.left]},’ said the left one. ‘${SISTER_CLAIMS[claims.right]},’ said the right one.`;
