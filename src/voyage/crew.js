// The health of the crew between battles, and who has become inseparable. Health and MP are shares of the maximum, because the
// maximum grows from region to region. Every function takes a run and returns the next one.

import { bondPairKey } from '../data/bonds.js';
import { AFTER_BATTLE_HEAL, AFTER_BATTLE_MP, BENCH_HEAL, FALLEN_RETURN, PARTY_SIZE } from '../data/voyage/dials.js';

const LEAST_HP = 0.01;
const FULL = { hp: 1, mp: 1 };

/** A share between 0.01 and 1 (MP: from 0), without the crumbs of adding fractions. */
const asShare = (value, least) => Math.min(1, Math.max(least, Math.round(value * 1e4) / 1e4));
export const asHp = (value) => asShare(value, LEAST_HP);
export const asMp = (value) => asShare(value, 0);

export const getCaptain = (run) => run.crew[0];
export const getFullVitals = (crew) => Object.fromEntries(crew.map((id) => [id, { ...FULL }]));

/** Changes the vitals of everybody `change(vitals, heroId)` is asked about. */
function changeVitals(run, change) {
  return { ...run, vitals: Object.fromEntries(run.crew.map((id) => [id, change(run.vitals[id], id)])) };
}

export const healAll = (run, share) => changeVitals(run, ({ hp, mp }) => ({ hp: asHp(hp + share), mp }));
export const refillMp = (run) => changeVitals(run, ({ hp }) => ({ hp, mp: 1 }));
export const makeWhole = (run) => ({ ...run, vitals: getFullVitals(run.crew) });

/** The one with the least health; the first of the crew if several are equally tired. */
export function findWeakestHero(run) {
  return run.crew.reduce((weakest, id) => (run.vitals[id].hp < run.vitals[weakest].hp ? id : weakest));
}

/** `who` is 'weakest', 'captain' or the id of a hero. A negative share hurts. */
export function healOne(run, who, share) {
  const heroId = { weakest: findWeakestHero(run), captain: getCaptain(run) }[who] ?? who;
  return changeVitals(run, (vitals, id) => (id === heroId ? { ...vitals, hp: asHp(vitals.hp + share) } : vitals));
}

/**
 * After a won battle. `heroes` holds the shares of everybody who fought as { heroId: { hp, mp } }, with hp 0 for the fallen;
 * who is not in it has rested.
 */
export function recoverAfterBattle(run, heroes) {
  return changeVitals(run, (before, id) => {
    const after = heroes[id];
    if (!after) return { hp: asHp(before.hp + BENCH_HEAL), mp: 1 };
    const mp = asMp(after.mp + AFTER_BATTLE_MP);
    return { hp: after.hp > 0 ? asHp(after.hp + AFTER_BATTLE_HEAL) : FALLEN_RETURN, mp };
  });
}

/** The four who are fit enough to go first: the healthiest, in the order of the crew. */
export function suggestParty(run) {
  const byHealth = [...run.crew].sort((a, b) => run.vitals[b].hp - run.vitals[a].hp);
  const chosen = byHealth.slice(0, PARTY_SIZE);
  return run.crew.filter((id) => chosen.includes(id));
}

export const canBond = (run, a, b) => a !== b && run.crew.includes(a) && run.crew.includes(b) && !run.bonds[bondPairKey(a, b)];

/** Two heroes become inseparable: bond A until the end of the voyage. */
export function addBond(run, a, b) {
  return canBond(run, a, b) ? { ...run, bonds: { ...run.bonds, [bondPairKey(a, b)]: 'A' } } : run;
}
