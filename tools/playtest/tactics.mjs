// What the players of the lab see on the board. Everything here is on the screen of the real game as well: the
// forecast of a blow, the tiles in reach, the danger zone, the turn order, HP, MP and statuses. Nobody sees the dice.

import {
  CRIT_MULT,
  computeCombatOutcome,
  computeThreat,
  explorePaths,
  forecastTurnOrder,
  getDistance,
  getHpAfter,
  getNextTurnSkills,
  getSkillAffectedCoords,
  getSkillTargets,
  getUsableSkills,
  isInRange,
  tileKey,
} from '../../src/battle/rules.js';
import { SKILLS } from '../../src/data/roster.js';
import { canAimAt } from './battle.mjs';

const COVER = { stone: 0.9, shrine: 0.9, bridge: 0.95 };
const TURNS_AHEAD = 24;

export const isAttack = (skill) => skill.target === 'enemy';
export const getFoes = (units) => units.filter((u) => u.alive && u.team === 'enemy');
export const getHeroes = (units) => units.filter((u) => u.alive && u.team === 'player');
export const hpShare = (unit) => unit.hp / unit.stats.maxHp;
export const canHeal = (unit) => unit.skills.some((id) => SKILLS[id]?.target === 'ally' && SKILLS[id].power > 0);

/** Archers, mages and healers, who should not stand in front. */
export function isRanged(unit) {
  const basic = SKILLS[unit.basicSkill];
  return basic.maxRange > 2 || basic.scale === 'mag';
}

export const findNearest = (units, tile) =>
  units.reduce((best, u) => (getDistance(u, tile) < getDistance(best, tile) ? u : best));

/** Damage a blow does on average, no more than there is to take before the target falls or a new phase stops it. */
export function getExpectedDamage({ amount, critChance }, target) {
  const average = amount * (1 + (critChance / 100) * (CRIT_MULT - 1));
  return target.hp - getHpAfter(target, average);
}

/** Every tile the hero can end its walk on, the one it stands on first, with the hero and the cast as they would be. */
export function listStops(battle) {
  const { units, hero } = battle;
  const paths = [[{ gx: hero.gx, gz: hero.gz }], ...battle.getReachable().values()];
  return paths.map((path) => {
    const steps = path.length - 1;
    const ghost = { ...hero, ...path[steps], tilesMovedThisTurn: hero.tilesMovedThisTurn + steps };
    return { path, steps, ghost, cast: units.map((u) => (u === hero ? ghost : u)) };
  });
}

/** Tiles worth aiming at: those of the targets and, for an area, the ones next to them. */
function listAims(skill, targets) {
  const aims = new Map();
  for (const { gx, gz } of targets) {
    const tiles = skill.aoe ? getSkillAffectedCoords({ gx, gz }, skill, gx, gz) : [[gx, gz]];
    for (const [x, z] of tiles) aims.set(tileKey(x, z), { gx: x, gz: z });
  }
  return [...aims.values()];
}

/**
 * Everything the hero can do from the given stops: [{ stop, skill, gx, gz, hits }], where `hits` is the forecast
 * [{ unit, amount, critChance, isHeal }] for everyone the skill would touch.
 */
export function listPlans({ grid, units, hero }, stops, skills = getUsableSkills(hero, grid)) {
  const kegs = grid.objects.filter((obj) => obj.kind === 'keg' && obj.intact);
  const plans = [];
  const isTarget = (skill, gx, gz) =>
    grid.isWalkable(gx, gz) || (isAttack(skill) && kegs.some((keg) => keg.gx === gx && keg.gz === gz));
  for (const skill of skills) {
    const aims = listAims(skill, isAttack(skill) ? [...getFoes(units), ...kegs] : getHeroes(units).filter((u) => u !== hero));
    for (const stop of stops) {
      const { ghost, cast } = stop;
      for (const { gx, gz } of isAttack(skill) ? aims : [...aims, ...listAims(skill, [ghost])]) {
        if (!isInRange(ghost, skill, gx, gz, grid) || !isTarget(skill, gx, gz)) continue;
        if (!canAimAt(grid, cast, ghost, skill, gx, gz)) continue;
        const hits = getSkillTargets(cast, ghost, skill, gx, gz).map(({ unit, isSplash }) => ({
          unit,
          ...computeCombatOutcome(grid, cast, ghost, skill, unit, { isSplash }),
        }));
        plans.push({ stop, skill, gx, gz, hits });
      }
    }
  }
  return plans;
}

export const isKill = ({ unit, amount }) => getHpAfter(unit, amount) === 0;

/** How many turns each foe has before the hero is next again, as the turn order bar shows it. */
function countTurnsBefore(units, hero) {
  const order = forecastTurnOrder(units, hero, TURNS_AHEAD).slice(1);
  const next = order.indexOf(hero);
  const turns = new Map();
  for (const unit of next < 0 ? order : order.slice(0, next)) turns.set(unit, (turns.get(unit) || 0) + 1);
  return turns;
}

/** The danger zone with numbers: a function from a tile to the damage the hero may take there until its next turn. */
export function surveyDanger({ grid, units, hero }) {
  const others = units.filter((u) => u.alive && u !== hero);
  const turns = countTurnsBefore(units, hero);
  const danger = new Map();
  for (const foe of getFoes(units)) {
    if (!turns.has(foe)) continue;
    const blows = getNextTurnSkills(foe, grid).filter(isAttack);
    const hardest = Math.max(0, ...blows.map((skill) => computeCombatOutcome(grid, units, foe, skill, hero).amount));
    for (const key of computeThreat(grid, others, foe)) {
      danger.set(key, (danger.get(key) || 0) + hardest * Math.min(2, turns.get(foe)));
    }
  }
  return ({ gx, gz }) => (danger.get(tileKey(gx, gz)) || 0) * (COVER[grid.getCell(gx, gz)?.t] || 1);
}

/** Counts the steps from a tile to the nearest one from which one of the skills reaches one of the targets. */
function surveyApproach({ grid, units, hero }, targets, skills = getNextTurnSkills(hero, grid).filter(isAttack)) {
  const aims = targets.flatMap((target) => skills.map((skill) => ({ target, skill })));
  const others = units.filter((u) => u.alive && u !== hero);
  const posts = [];
  for (let gz = 0; gz < grid.d; gz++) {
    for (let gx = 0; gx < grid.w; gx++) {
      if (!grid.isWalkable(gx, gz) || others.some((u) => u.gx === gx && u.gz === gz)) continue;
      if (aims.some(({ target, skill }) => isInRange({ gx, gz }, skill, target.gx, target.gz, grid))) posts.push({ gx, gz });
    }
  }
  const paths = explorePaths(grid, units, hero, { starts: posts });
  const farAway = (tile) => 100 + getDistance(findNearest(targets, tile), tile); // no way there: just get close
  return (tile) => (paths.has(tileKey(tile.gx, tile.gz)) ? paths.get(tileKey(tile.gx, tile.gz)).length - 1 : farAway(tile));
}

/** The hero stands by the foes it could not reach yet: the stop from which the way to them is shortest. */
export function findWayTo(battle, stops, targets, rate = () => 0) {
  const countSteps = surveyApproach(battle, targets);
  return stops.reduce((best, stop) => {
    const cost = countSteps(stop.ghost) * 10 + stop.steps * 0.1 - rate(stop);
    return !best || cost < best.cost ? { stop, cost } : best;
  }, null).stop;
}

export const moveTo = ({ ghost }) => ({ do: 'move', gx: ghost.gx, gz: ghost.gz });
export const use = ({ skill, gx, gz }) => ({ do: 'skill', skillId: skill.id, gx, gz });
export const WAIT = { do: 'wait' };
