// The expert's "what if": plays an idea on the real board, looks at the outcome and takes everything back. Blows do
// what the forecast says, without critical hits, and every foe does what the enemy planner would do. That is more
// than most people can foresee, so the expert is the ceiling and not the average.

import { planEnemyTurn } from '../../src/battle/ai.js';
import { finishWalk } from '../../src/battle/encounter.js';
import {
  advanceClock,
  applyWaitBonus,
  faceToward,
  getBattleResult,
  getEffectiveSkill,
  resolveConsumable,
  resolveSkill,
  startTurn,
} from '../../src/battle/rules.js';
import { canHeal } from './tactics.mjs';

const NO_LUCK = () => 0.9999; // no critical hits
const MAX_FOE_TURNS = 5;
const PHASE_STEP = 20; // what it is worth to have a phase of a boss begun, however little the blow could take

/** Remembers a board; calling the result puts everything back the way it was. */
function rememberBoard({ grid, units }) {
  const cast = units.map((unit) => [unit, { ...unit }, { ...unit.stats }, { ...unit.statuses }]);
  const surfaces = [...grid.surfaces].map(([key, surface]) => [key, { ...surface }]);
  const intact = grid.objects.map((obj) => obj.intact);
  return () => {
    units.length = cast.length; // whoever was summoned leaves again
    for (const [unit, fields, stats, statuses] of cast) {
      Object.assign(unit, fields);
      Object.assign(unit.stats, stats);
      unit.statuses = statuses;
    }
    grid.surfaces.clear();
    for (const [key, surface] of surfaces) grid.surfaces.set(key, surface);
    grid.objects.forEach((obj, i) => (obj.intact = intact[i]));
  };
}

/**
 * What a board is worth to the heroes: their HP, MP and lives against those of the foes. `known` holds everybody who
 * was there before, their stats and their phase then. What a new phase gives a boss and the help it calls count for
 * nothing: nobody can foresee them, and they have to come sooner or later. So it is a step forward to begin one.
 */
function rateSituation(units, known) {
  const result = getBattleResult(units);
  if (result === 'victory') return 10000;
  if (result === 'defeat') return -10000;
  let score = 0;
  for (const [unit, stats] of known) {
    if (!unit.alive) {
      if (unit.team === 'player') score -= 110;
      continue;
    }
    const { hp, mp, statuses, ct } = unit;
    const strength = Math.max(stats.atk, stats.mag) * (canHeal(unit) ? 1.2 : 0.8);
    const wound = 1 - hp / stats.maxHp;
    let value = hp + 30 + strength + ct * 0.06 + (statuses.aegis > 0 ? 6 : 0);
    value -= (statuses.marked > 0 ? 7 : 0) + statuses.burn * 8 + (statuses.chill > 0 ? 4 : 0);
    if (unit.team === 'player') score += value + mp * 0.3 - wound * wound * 45; // the nearly dead are in peril
    else score += (unit.phaseIndex - stats.phaseIndex) * PHASE_STEP - value - stats.maxHp * 0.1 * (1 - wound);
  }
  return score;
}

function carryOut({ grid, units, hero }, order) {
  if (order.do === 'move') {
    const path = order.path || [{ gx: hero.gx, gz: hero.gz }, { gx: order.gx, gz: order.gz }];
    finishWalk(grid, units, hero, path);
  } else if (order.do === 'skill') {
    faceToward(hero, order.gx, order.gz);
    const skill = getEffectiveSkill(hero, order.skillId, grid);
    resolveSkill({ grid, units, attacker: hero, skill, gx: order.gx, gz: order.gz, rng: NO_LUCK });
  } else if (order.do === 'item') {
    resolveConsumable({ units, actor: hero, consumableId: order.itemId, gx: order.gx, gz: order.gz });
  } else applyWaitBonus(hero);
}

function playFoe({ grid, units }, foe) {
  const plan = planEnemyTurn({ grid, units, unit: foe });
  if (!plan) return;
  if (plan.path.length > 1) finishWalk(grid, units, foe, plan.path);
  if (plan.skill && foe.alive) {
    faceToward(foe, plan.tx, plan.tz);
    resolveSkill({ grid, units, attacker: foe, skill: plan.skill, gx: plan.tx, gz: plan.tz, rng: NO_LUCK });
  }
  if (plan.face) faceToward(foe, plan.face.gx, plan.face.gz);
}

/**
 * Plays the orders and the foes' answers up to the hero's next turn, and returns what the board is worth then. The
 * other heroes stand still meanwhile: whoever moves first must not forget that all the foes come after him.
 */
export function lookAhead(battle, orders) {
  const { grid, units, hero } = battle;
  const reachable = battle.getReachable();
  const takeBack = rememberBoard(battle);
  const known = new Map(units.map((unit) => [unit, { ...unit.stats, phaseIndex: unit.phaseIndex }]));
  try {
    for (const order of orders) {
      const path = order.do === 'move' ? reachable.get(`${order.gx},${order.gz}`) : null;
      if (hero.alive) carryOut({ grid, units, hero }, { ...order, path });
    }
    // That a new phase brings the boss his turn early counts for nothing either, or nobody would dare to start one.
    for (const unit of units) unit.actsNext = false;
    // Help that a boss calls meanwhile does not answer. When only such help is left, a fallen hero waits for nobody.
    const isAwaited = () => hero.alive || units.some((unit) => unit.alive && unit.team === 'enemy' && known.has(unit));
    for (let answers = 0; answers < MAX_FOE_TURNS && !getBattleResult(units) && isAwaited(); ) {
      const next = advanceClock(units);
      if (next === hero) break;
      startTurn(grid, next, units);
      if (!next.alive || !known.has(next) || next.team === 'player') continue;
      playFoe({ grid, units }, next);
      answers += 1;
    }
    return rateSituation(units, known);
  } finally {
    takeBack();
  }
}
