// A quiet word for players who forget what their heroes can do. Whoever strikes twice in a row with the basic attack,
// although there is MP for a clearly better skill, is told once per hero and battle what that skill could do now.

import {
  computeCombatOutcome,
  computeReachable,
  getEffectiveSkill,
  getHpAfter,
  isInRange,
} from './rules.js';

const STRIKES_BEFORE_HINT = 2;
const CLEARLY_BETTER = 1.3; // times the damage of the basic attack

/** What the hints of one battle remember: basic attacks in a row, and who has been told already. */
export const createHintMemory = () => ({ strikes: new Map(), told: new Set() });

/** Attacks other than the basic one that the hero can pay for right now. */
function listPayableAttacks(grid, hero) {
  return hero.skills
    .map((id) => getEffectiveSkill(hero, id, grid))
    .filter((skill) => skill?.target === 'enemy' && skill.id !== hero.basicSkill && skill.mpCost <= hero.mp);
}

/** The full blow, as the forecast shows it, and the HP it takes from the target. */
function weighBlow(grid, units, hero, skill, target) {
  const { amount } = computeCombatOutcome(grid, units, hero, skill, target);
  return { amount, taken: target.hp - getHpAfter(target, amount) };
}

/** Call it for every deed of a hero, before it is carried out. `target` is the unit on the tile it is aimed at. */
export function noteDeed(memory, { grid, units, hero, skill, target }) {
  const isForgetful = () => {
    const { taken } = weighBlow(grid, units, hero, skill, target);
    return listPayableAttacks(grid, hero).some(
      (other) => weighBlow(grid, units, hero, other, target).taken >= taken * CLEARLY_BETTER
    );
  };
  const counts = skill.id === hero.basicSkill && target?.team === 'enemy' && isForgetful();
  memory.strikes.set(hero.id, counts ? (memory.strikes.get(hero.id) || 0) + 1 : 0);
}

export const isHintDue = ({ strikes, told }, hero) =>
  !told.has(hero.id) && (strikes.get(hero.id) || 0) >= STRIKES_BEFORE_HINT;

/** The hero on every tile it can strike from in this turn. */
function listStands(grid, units, hero) {
  if (hero.moved) return [hero];
  const walks = [...computeReachable(grid, units, hero).values()];
  return [hero, ...walks.map((path) => ({ ...hero, ...path.at(-1), moved: true, tilesMovedThisTurn: path.length - 1 }))];
}

/**
 * The blow a hero should know of: { skill, target, amount } of the payable skill that takes the most HP from a foe in
 * reach, when that is clearly more than the basic attack could take from the same foe. Otherwise null.
 */
export function findSkillHint({ grid, units, hero }) {
  const stands = listStands(grid, units, hero);
  const basic = getEffectiveSkill(hero, hero.basicSkill, grid);
  const findBest = (skill, target) => {
    let best = null;
    for (const stand of stands) {
      if (!isInRange(stand, skill, target.gx, target.gz, grid)) continue;
      const cast = units.map((unit) => (unit === hero ? stand : unit));
      const blow = weighBlow(grid, cast, stand, skill, target);
      if (blow.taken > (best?.taken ?? 0)) best = blow;
    }
    return best;
  };

  let hint = null;
  for (const target of units.filter((unit) => unit.alive && unit.team === 'enemy')) {
    const enough = (findBest(basic, target)?.taken ?? 0) * CLEARLY_BETTER;
    for (const skill of listPayableAttacks(grid, hero)) {
      const blow = findBest(skill, target);
      if (blow && blow.taken >= enough && blow.taken > (hint?.taken ?? 0)) hint = { skill, target, ...blow };
    }
  }
  return hint;
}
