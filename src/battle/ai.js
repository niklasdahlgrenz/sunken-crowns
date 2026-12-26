// Enemy turn planner. Every place to stand and everything to do there is weighed in HP: damage dealt, wounds
// healed, blows avoided. Pure: it reads the battle and returns a plan, the game carries it out. The same battle
// always gives the same plan.

import {
  BASIC_HIT_MP,
  BURN_DAMAGE,
  CHILL_SLOW,
  CRIT_MULT,
  LANTERN_MP,
  SHRINE_HEAL,
  SHRINE_MP,
  STATUS_TURNS,
  TURN_CT,
  computeCombatOutcome,
  computeReachable,
  computeThreat,
  explorePaths,
  getDistance,
  getHpAfter,
  getMoveRange,
  getNextTurnSkills,
  getObjectAt,
  getSkillAffectedCoords,
  getSkillTargets,
  getUnitAt,
  getUsableSkills,
  getWeatherAdjustedMaxRange,
  isInRange,
  isOnHold,
  tileKey,
} from './rules.js';
import { adjustElevation, getBlastDamage } from './tale.js';
import { SKILLS } from '../data/roster.js';

const MP_PRICE = 0.3; // HP one MP is worth, so a free attack finishes off the dying
const KILL_BONUS = 30; // on top of what the victim's next turn would have been worth
const FOCUS_BONUS = 14; // for taking all HP a foe has left, in part for a part of them
const RESCUE_BONUS = 15; // for a heal that keeps an ally from falling
const MARK_SHARE = 0.2; // of a blow, for the next one landing harder
const AEGIS_SHARE = 0.25;
const MELEE_CAUTION = 0.1; // how much the damage a unit might take on a tile counts against standing there
const RANGED_CAUTION = 0.35;
const RANGED_DISTANCE = 5; // archers and mages like to be this far from the nearest foe
const COVER = { stone: 0.9, shrine: 0.9, bridge: 0.95 };
const URGENT_CARE = 15; // healing and cleansing that bring this much are as good as an attack
const TURN_LOST = 1000; // outweighs everything else
const QUEUE_TURNS = 2; // a detour of up to this many turns beats waiting behind an ally
const AOE_CLUMP_PENALTY = 3.5; // avoid bunching up inside an AoE foe's reach
const LETHAL_MELEE_PENALTY = 6; // avoid stepping into guaranteed KO unless the strike justifies it
const LETHAL_RANGED_PENALTY = 11;
const SCREEN_BONUS = 1.6; // tanks prefer holding ground near fragile casters when foes close in
const MP_GAIN_WEIGHT = 0.35; // value of recovering MP when saving for a special skill
const BURNING_TILE_PENALTY = 9; // avoid ending a move on a scorching tile unless a lethal strike justifies it
const KEG_ADJACENT_PENALTY = 3.5; // stay clear of intact explosive aether kegs
const KB_KEG_BONUS = 20; // big reward for knocking a foe into an explosive keg
const KB_CLIFF_BONUS = 12; // big reward for knocking a foe off a ≥2-elevation cliff
const KB_CRUSH_BONUS = 8; // reward for wall crush or unit collision knockback

const isAttack = (skill) => skill.target === 'enemy';
const isHealer = (unit) => unit.skills.some((id) => SKILLS[id]?.target === 'ally' && !SKILLS[id]?.grantBuff);
const isWarder = (unit) =>
  unit.passive?.id === 'rose_bulwark' || unit.skills.some((id) => SKILLS[id]?.grantBuff === 'aegis');

/** Archers and mages. A lance reaches two tiles as well but belongs in the front line. */
function isRangedFighter(unit) {
  const basic = SKILLS[unit.basicSkill];
  return basic.maxRange > 2 || basic.scale === 'mag';
}

/**
 * Plans the unit's turn: walk `path` (the unit's own tile first), then use `skill` on (tx, tz) if there is one.
 * Unless it attacks, `face` is the tile to look at afterwards. Returns null when there is nobody left to fight.
 */
export function planEnemyTurn({ grid, units, unit }) {
  const foes = units.filter((u) => u.alive && u.team !== unit.team);
  if (!unit.alive || foes.length === 0) return null;

  const scene = surveyScene(grid, units, unit, foes);
  const stops = findStops(scene);
  const actions = stops.flatMap((stop) => findActions(scene, stop));
  // Taunt enforcement: if an opposing hero is Taunting (e.g. Astrid's Rose Challenge) and reachable,
  // enemies are provoked into targeting that hero rather than bypassing them for fragile allies!
  const tauntHits = scene.taunters.length > 0 ? actions.filter(({ hitsTaunter }) => hitsTaunter) : [];
  let options;
  if (tauntHits.length > 0) {
    options = tauntHits;
  } else {
    const contacts = new Set(actions.filter(({ isUrgent }) => isUrgent).map(({ stop }) => stop));
    options =
      contacts.size > 0 ? actions.filter(({ stop }) => contacts.has(stop)) : weighAdvance(scene, stops, actions);
  }

  const getScore = ({ stop, gain }) => stop.value + gain;
  const { stop, skill, tx, tz } = options.reduce((best, o) => (getScore(o) > getScore(best) ? o : best));
  if (skill && isAttack(skill)) return { path: stop.path, skill, tx, tz };
  const { gx, gz } = pickFacingTarget(scene, stop.ghost);
  return { path: stop.path, ...(skill && { skill, tx, tz }), face: { gx, gz } };
}

const findNearest = (units, tile) =>
  units.reduce((best, u) => (getDistance(u, tile) < getDistance(best, tile) ? u : best));

/** Faces the nearest threatening foe (prioritizing Taunting foes), keeping backs safe while breaking ties by distance. */
function pickFacingTarget(scene, tile) {
  const pool = scene.taunters?.length > 0 ? scene.taunters : scene.foes;
  let best = pool[0];
  let bestScore = -Infinity;
  for (const foe of pool) {
    const dist = Math.max(1, getDistance(foe, tile));
    const threat = scene.worth.get(foe.id) || 1;
    // Distance dominates so units look at who is right on top of them, while heavier strikers win close ties.
    const score = (threat * 0.15 + 25) / dist;
    if (score > bestScore) {
      bestScore = score;
      best = foe;
    }
  }
  return best;
}

// ---------------------------------------------------------------------------
// What everybody can do
// ---------------------------------------------------------------------------
function surveyScene(grid, units, unit, foes) {
  const others = units.filter((u) => u.alive && u.id !== unit.id); // the unit is about to leave its tile
  const allies = others.filter((u) => u.team === unit.team);
  const kegs = (grid.objects || []).filter((obj) => obj.intact && obj.kind === 'keg');
  const usefulKegs = kegs.filter((keg) => {
    let foesInBlast = 0;
    let alliesInBlast = 0;
    for (const u of others) {
      if (Math.max(Math.abs(u.gx - keg.gx), Math.abs(u.gz - keg.gz)) <= 1) {
        if (u.team !== unit.team) foesInBlast += 1;
        else alliesInBlast += 1;
      }
    }
    return foesInBlast >= 1 && alliesInBlast < foesInBlast;
  });
  const arsenal = getUsableSkills(unit, grid).map((skill) => ({
    skill,
    aims: findAims(grid, skill, isAttack(skill) ? foes : allies, isAttack(skill) ? usefulKegs : []),
  }));
  const worth = new Map(); // foe id -> the most HP its next turn can deal or heal
  const danger = new Map(); // tile key -> damage the unit could take there before its next turn
  const aoeDanger = new Set(); // tile keys reachable by an offensive AoE skill next turn
  let hardest = 0;
  for (const foe of foes) {
    const best = { ally: 0, enemy: 0 };
    const nextSkills = getNextTurnSkills(foe, grid);
    let hasAoeAttack = false;
    for (const skill of nextSkills) {
      const { amount } = computeCombatOutcome(grid, units, foe, skill, unit);
      best[skill.target] = Math.max(best[skill.target], amount);
      if (skill.aoe && isAttack(skill)) hasAoeAttack = true;
    }
    worth.set(foe.id, Math.max(best.ally, best.enemy));
    hardest = Math.max(hardest, best.enemy);
    const threatKeys = computeThreat(grid, others, foe);
    for (const key of threatKeys) {
      danger.set(key, (danger.get(key) || 0) + best.enemy);
      if (hasAoeAttack) aoeDanger.add(key);
    }
  }

  // How much follow-up pressure our allies can bring onto each foe soon (for Mark / Chill combo setup).
  const allyPressure = new Map();
  for (const foe of foes) {
    let pressure = 0;
    for (const ally of allies) {
      const dist = getDistance(ally, foe);
      const maxReach =
        getMoveRange(ally, grid) +
        Math.max(0, ...getNextTurnSkills(ally, grid).map((s) => getWeatherAdjustedMaxRange(grid, s)));
      if (dist <= maxReach) {
        const readiness = 0.55 + Math.max(0, Math.min(1, ally.ct / TURN_CT)) * 0.45;
        pressure += (ally.stats.atk + ally.stats.mag) * 0.3 * readiness;
      }
    }
    allyPressure.set(foe.id, pressure);
  }

  const fragileAllies = allies.filter((a) => isRangedFighter(a) || isHealer(a));
  const taunters = foes.filter((f) => f.statuses?.taunt > 0);
  const maxSkillCost = Math.max(0, ...unit.skills.map((id) => SKILLS[id]?.mpCost || 0));
  const needsMp = maxSkillCost > 0 && unit.mp < maxSkillCost;

  return {
    grid,
    units,
    unit,
    foes,
    taunters,
    allies,
    kegs,
    arsenal,
    worth,
    danger,
    aoeDanger,
    allyPressure,
    fragileAllies,
    needsMp,
    hardest,
  };
}

function getDanger({ grid, danger }, { gx, gz }) {
  return (danger.get(tileKey(gx, gz)) || 0) * (COVER[grid.getCell(gx, gz).t] || 1);
}

// ---------------------------------------------------------------------------
// Where to stand
// ---------------------------------------------------------------------------
/** Every tile the unit can end its move on, with the unit and the whole cast as they would be then. */
function findStops(scene) {
  const { grid, units, unit } = scene;
  const paths = [[{ gx: unit.gx, gz: unit.gz }]];
  if (!isOnHold(grid, units, unit)) paths.push(...computeReachable(grid, units, unit).values());
  return paths.map((path) => {
    const steps = path.length - 1;
    const ghost = { ...unit, ...path[steps], tilesMovedThisTurn: unit.tilesMovedThisTurn + steps };
    const cast = units.map((u) => (u.id === unit.id ? ghost : u));
    return { path, ghost, cast, value: rateTile(scene, ghost) - steps * 0.1 };
  });
}

function rateTile(scene, ghost) {
  const { h, t } = scene.grid.getCell(ghost.gx, ghost.gz);
  const isRanged = isRangedFighter(ghost);
  const tileDanger = getDanger(scene, ghost);
  const hpRatio = ghost.hp / Math.max(1, ghost.stats.maxHp);
  const baseCaution = isRanged ? RANGED_CAUTION : MELEE_CAUTION;
  const woundMult = hpRatio < 0.5 ? 1 + (0.5 - hpRatio) * 1.4 : 1;
  const height = scene.grid.tale ? adjustElevation(scene.grid, h) : h; // there are days when low ground is the better one
  let value = height * 0.5 - tileDanger * baseCaution * woundMult;

  // Avoid stepping into guaranteed lethal focus fire when alternatives exist.
  if (tileDanger >= ghost.hp && ghost.hp > 0) {
    value -= isRanged ? LETHAL_RANGED_PENALTY : LETHAL_MELEE_PENALTY;
  }

  if (t === 'shrine') {
    value += Math.min(SHRINE_HEAL, ghost.stats.maxHp - ghost.hp);
    if (ghost.skills.length > 0 && ghost.mp < ghost.stats.maxMp) {
      value += Math.min(SHRINE_MP, ghost.stats.maxMp - ghost.mp) * (scene.needsMp ? 0.8 : 0.35);
    }
  }

  const nearestFoe = findNearest(scene.foes, ghost);
  const distToFoe = getDistance(nearestFoe, ghost);
  if (isRanged) value += Math.min(RANGED_DISTANCE, distToFoe);

  // Anti-clump spacing: fan out when standing inside an enemy AoE caster's danger zone.
  if (scene.aoeDanger.has(tileKey(ghost.gx, ghost.gz)) && !isWarder(ghost)) {
    const adjacentAllies = scene.allies.filter((a) => getDistance(a, ghost) === 1).length;
    if (adjacentAllies > 0) value -= adjacentAllies * AOE_CLUMP_PENALTY;
  }

  // Avoid standing on scorching fire tiles (a lethal strike can still outweigh this penalty).
  if (!ghost.effects?.burnImmune && scene.grid.surfaces?.get(tileKey(ghost.gx, ghost.gz))?.kind === 'burning') {
    value -= BURNING_TILE_PENALTY;
  }

  // Stay clear of intact Explosive Aether Kegs (3×3 blast radius).
  if (
    scene.kegs.some((keg) => Math.max(Math.abs(keg.gx - ghost.gx), Math.abs(keg.gz - ghost.gz)) <= 1)
  ) {
    value -= KEG_ADJACENT_PENALTY;
  }

  // Vanguard screening: durable melee units prefer positioning between approaching foes and fragile allies.
  if (!isRanged && ghost.stats.def >= 10 && scene.fragileAllies.length > 0) {
    for (const fragile of scene.fragileAllies) {
      const distToFragile = getDistance(ghost, fragile);
      if (distToFragile >= 1 && distToFragile <= 2 && distToFoe < getDistance(nearestFoe, fragile)) {
        value += SCREEN_BONUS;
        break;
      }
    }
  }

  return value;
}

/** With nothing urgent in reach, getting there comes first. Wards and small heals happen on the way. */
function weighAdvance(scene, stops, actions) {
  const countTurns = createApproach(scene);
  const options = [...stops.map((stop) => ({ stop, gain: 0 })), ...actions];
  return options.map((option) => ({ ...option, gain: option.gain - countTurns(option.stop.ghost) * TURN_LOST }));
}

/** Counts the turns from a tile to the nearest one from which the unit could attack or care for somebody. */
function createApproach(scene) {
  const { grid, units, unit, foes, taunters, allies } = scene;
  const attackTargets = taunters.length > 0 ? taunters : foes;
  const jobs = getNextTurnSkills(unit, grid).map((skill) => {
    const isInNeed = (ally) =>
      rateCare(scene, skill, ally, computeCombatOutcome(grid, units, unit, skill, ally)) >= URGENT_CARE;
    return { skill, aims: findAims(grid, skill, isAttack(skill) ? attackTargets : allies.filter(isInNeed)) };
  });
  const posts = [];
  for (let gz = 0; gz < grid.d; gz++) {
    for (let gx = 0; gx < grid.w; gx++) {
      const canDo = ({ skill, aims }) => aims.some((aim) => isInRange({ gx, gz }, skill, aim.gx, aim.gz, grid));
      if (grid.isWalkable(gx, gz) && jobs.some(canDo)) posts.push({ gx, gz });
    }
  }
  const isFree = ({ gx, gz }) => !getUnitAt(allies, gx, gz) && !getUnitAt(foes, gx, gz);
  const toFree = explorePaths(grid, units, unit, { starts: posts.filter(isFree) });
  const toTaken = explorePaths(grid, units, unit, { starts: posts });
  const range = Math.max(1, getMoveRange(unit, grid));

  return (tile) => {
    const key = tileKey(tile.gx, tile.gz);
    const countSteps = (paths) => (paths.has(key) ? paths.get(key).length - 1 : Infinity);
    const turns = Math.min(Math.ceil(countSteps(toFree) / range), countSteps(toTaken) / range + QUEUE_TURNS);
    return turns < Infinity ? turns : 100 + getDistance(findNearest(foes, tile), tile); // no way: just get close
  };
}

// ---------------------------------------------------------------------------
// What to do there
// ---------------------------------------------------------------------------
function findActions(scene, stop) {
  const options = [];
  for (const { skill, aims } of scene.arsenal) {
    const own = isAttack(skill) ? [] : findAims(scene.grid, skill, [stop.ghost]); // it may help itself as well
    for (const { gx, gz } of [...aims, ...own]) {
      if (!isInRange(stop.ghost, skill, gx, gz, scene.grid)) continue;
      const { gain, isUrgent, hitsTaunter, hasDirectTarget } = rateAction(scene, stop, skill, gx, gz);
      if ((isAttack(skill) && (hasDirectTarget || gain > 0)) || (!isAttack(skill) && gain > 0)) {
        options.push({ stop, skill, tx: gx, tz: gz, gain, isUrgent, hitsTaunter });
      }
    }
  }
  return options;
}

/** Tiles to aim the skill at to affect one of the targets: their own and, for area skills, those next to them. */
function findAims(grid, skill, targets, kegs = []) {
  const aims = new Map();
  for (const target of targets) {
    const { gx, gz } = target;
    for (const [x, z] of skill.aoe ? getSkillAffectedCoords(target, skill, gx, gz) : [[gx, gz]]) {
      if (grid.isWalkable(x, z)) aims.set(tileKey(x, z), { gx: x, gz: z });
    }
  }
  for (const keg of kegs) {
    const { gx, gz } = keg;
    aims.set(tileKey(gx, gz), { gx, gz });
    if (skill.aoe) {
      for (const [x, z] of getSkillAffectedCoords(keg, skill, gx, gz)) {
        if (grid.isWalkable(x, z)) aims.set(tileKey(x, z), { gx: x, gz: z });
      }
    }
  }
  return [...aims.values()];
}

/** Purely evaluates the 3×3 blast (including recursive chain detonations) of one or more struck kegs. */
function scoreKegBlast(scene, ghost, cast, startKegs) {
  const visited = new Set();
  const queue = [...startKegs];
  let score = 0;
  let hitsTaunter = false;
  let foesHit = 0;
  let alliesHit = 0;

  while (queue.length > 0) {
    const keg = queue.shift();
    if (!keg || !keg.intact || visited.has(keg.id)) continue;
    visited.add(keg.id);
    for (const u of cast) {
      if (!u.alive) continue;
      if (Math.max(Math.abs(u.gx - keg.gx), Math.abs(u.gz - keg.gz)) > 1) continue;
      let dmg = Math.max(18, Math.round(u.stats.maxHp * 0.26));
      if (scene.grid.tale) dmg = getBlastDamage(scene.grid, u, dmg);
      if (dmg < 0) {
        // The blast only warms this one.
        const healed = Math.min(-dmg, u.stats.maxHp - u.hp);
        score += u.team === ghost.team ? healed : -healed;
        continue;
      }
      const hpLeft = getHpAfter(u, dmg);
      const dealt = u.hp - hpLeft;
      const killed = hpLeft === 0 ? 1 : 0;
      if (u.team !== ghost.team) {
        foesHit += 1;
        if (u.statuses?.taunt > 0) hitsTaunter = true;
        const nextTurn = scene.worth.get(u.id) || 0;
        const burnVal = (1 - killed) * (STATUS_TURNS - (u.statuses?.burn || 0)) * BURN_DAMAGE * 0.8;
        score += dealt + (dealt / Math.max(1, u.hp)) * FOCUS_BONUS + killed * (KILL_BONUS + nextTurn) + burnVal;
      } else {
        alliesHit += 1;
        score -= dealt * 1.45 + killed * KILL_BONUS;
      }
    }
    for (const other of scene.kegs) {
      if (!visited.has(other.id) && Math.max(Math.abs(other.gx - keg.gx), Math.abs(other.gz - keg.gz)) <= 1) {
        queue.push(other);
      }
    }
  }
  return { score, hitsTaunter, foesHit, alliesHit };
}

/** Attacks and care for the badly hurt are urgent. A ward is not, so nobody hangs back just to raise one. */
function rateAction(scene, { ghost, cast }, skill, gx, gz) {
  let gain = -skill.mpCost * MP_PRICE;
  if (skill.mpCost === 0 && isAttack(skill) && scene.needsMp) {
    gain += Math.min(BASIC_HIT_MP, ghost.stats.maxMp - ghost.mp) * MP_GAIN_WEIGHT;
  }
  let care = 0;
  let hitsTaunter = false;
  const targets = getSkillTargets(cast, ghost, skill, gx, gz);
  for (const { unit: target, isSplash } of targets) {
    const outcome = computeCombatOutcome(scene.grid, cast, ghost, skill, target, { isSplash });
    if (isAttack(skill)) {
      if (target.statuses?.taunt > 0) hitsTaunter = true;
      gain += rateHit(scene, ghost, cast, skill, target, outcome);
    } else {
      care += rateCare(scene, skill, target, outcome);
    }
    if (skill.grantBuff === 'aegis') gain += rateAegis(scene, target);
    if (skill.grantTaunt && !target.statuses?.taunt) gain += 12;
  }
  let kegBonus = 0;
  if (isAttack(skill) && scene.kegs.length > 0) {
    const struckKegs = [];
    for (const [tx, tz] of getSkillAffectedCoords(ghost, skill, gx, gz)) {
      const keg = getObjectAt(scene.grid, tx, tz, 'keg');
      if (keg) struckKegs.push(keg);
    }
    if (struckKegs.length > 0) {
      const blast = scoreKegBlast(scene, ghost, cast, struckKegs);
      kegBonus = blast.score;
      gain += kegBonus;
      if (blast.hitsTaunter) hitsTaunter = true;
    }
  }
  if (skill.selfBuff === 'aegis') gain += rateAegis(scene, ghost);
  if (skill.allySplashHeal) {
    const neighbours = cast.filter(
      (u) =>
        u.alive &&
        u.team === ghost.team &&
        Math.max(Math.abs(u.gx - ghost.gx), Math.abs(u.gz - ghost.gz)) <= 1
    );
    for (const ally of neighbours) gain += rateHeal(scene, ally, skill.allySplashHeal);
  }
  const hasDirectTarget = targets.length > 0;
  const isUrgent = isAttack(skill) ? hasDirectTarget || kegBonus > 0 : care >= URGENT_CARE;
  return { gain: gain + care, isUrgent, hitsTaunter, hasDirectTarget };
}

/** Evaluates where a knockback pushes the target: into kegs, off cliffs, into walls/units, off shrines, or into fire. */
function rateKnockback(scene, ghost, cast, target) {
  if (target.supportId === 'iron_will') return 0;
  const { grid, fragileAllies } = scene;
  const fromCell = grid.getCell(target.gx, target.gz);
  const toX = target.gx + Math.sign(target.gx - ghost.gx);
  const toZ = target.gz + Math.sign(target.gz - ghost.gz);
  if (toX === target.gx && toZ === target.gz) return 0;

  // Knocking a foe into an intact Explosive Aether Keg!
  const keg = getObjectAt(grid, toX, toZ, 'keg');
  if (keg) {
    const blast = scoreKegBlast(scene, ghost, cast, [keg]);
    return blast.alliesHit === 0 ? KB_KEG_BONUS + Math.max(0, blast.score * 0.2) : KB_KEG_BONUS + blast.score * 0.5;
  }

  // Knocking a foe into another unit -> collision crush!
  const bumped = getUnitAt(cast, toX, toZ);
  if (bumped) {
    if (bumped.team !== ghost.team) return KB_CRUSH_BONUS;
    const allyCrush = Math.max(10, Math.round(bumped.stats.maxHp * 0.14));
    return bumped.hp > allyCrush ? 2 : -10;
  }

  // Knocking a foe against a wall, blocked tile, void/water edge, or high ledge -> wall crush!
  const toCell = grid.getCell(toX, toZ);
  if (!grid.isWalkable(toX, toZ) || (toCell && toCell.h > fromCell.h + 1)) {
    return KB_CRUSH_BONUS;
  }

  let bonus = 2.5;
  if (fromCell.t === 'shrine' && toCell.t !== 'shrine') bonus += 15;
  if (fromCell.t !== 'shrine' && toCell.t === 'shrine') bonus -= 7;
  const drop = fromCell.h - toCell.h;
  if (drop >= 2) bonus += KB_CLIFF_BONUS + (drop - 2) * 4;
  else bonus += drop * 4.5; // love knocking foes off high ground, avoid pushing them up
  if (!target.effects?.burnImmune && grid.surfaces?.get(tileKey(toX, toZ))?.kind === 'burning') {
    bonus += 6;
  }
  for (const fragile of fragileAllies) {
    const before = getDistance(target, fragile);
    const after = getDistance({ gx: toX, gz: toZ }, fragile);
    if (after > before && before <= 2) bonus += 3;
  }
  return bonus;
}

function rateHit(scene, ghost, cast, skill, target, { amount, critChance }) {
  const { worth, allyPressure } = scene;
  const { hp, stats, statuses, ct } = target;
  const crit = critChance / 100;
  const hpLeft = getHpAfter(target, amount);
  const hpLeftByCrit = getHpAfter(target, Math.round(amount * CRIT_MULT));
  const dealt = hp - hpLeft * (1 - crit) - hpLeftByCrit * crit;
  const kill = hpLeft === 0 ? 1 : hpLeftByCrit === 0 ? crit : 0;
  const nextTurn = worth.get(target.id);

  let lasting = 0; // worth something only if the target survives
  if (skill.inflict === 'marked') {
    const followUp = allyPressure.get(target.id) || 0;
    lasting += amount * MARK_SHARE + followUp * 0.14;
  }
  if (skill.inflict === 'burn') lasting += (STATUS_TURNS - statuses.burn) * BURN_DAMAGE * 0.8;
  if (skill.inflict === 'chill') {
    lasting += (STATUS_TURNS - statuses.chill) * Math.min(CHILL_SLOW, stats.mov - 1) * 1.5;
  }
  if (skill.delayCt) lasting += (Math.max(0, Math.min(ct, skill.delayCt)) / TURN_CT) * nextTurn;
  if (skill.knockback) lasting += rateKnockback(scene, ghost, cast, target);

  // Gently prioritize high-leverage healers when damage is otherwise comparable.
  const priorityBonus = isHealer(target) ? dealt * 0.12 : 0;
  let gain = dealt + priorityBonus + (dealt / hp) * FOCUS_BONUS + kill * (KILL_BONUS + nextTurn) + (1 - kill) * lasting;
  if (skill.drain) gain += Math.min(dealt * skill.drain, ghost.stats.maxHp - ghost.hp);
  return gain;
}

function rateCare(scene, skill, ally, { amount }) {
  const { burn, marked, chill } = ally.statuses;
  const healing = rateHeal(scene, ally, amount);
  const mpGift =
    scene.unit.passive?.id === 'lantern_grace' && ally.mp < ally.stats.maxMp
      ? Math.min(LANTERN_MP, ally.stats.maxMp - ally.mp) * 0.45
      : 0;
  const cleanseVal = skill.cleanse ? burn * BURN_DAMAGE * 0.8 + (marked > 0 ? 6 : 0) + chill * 3 : 0;
  return healing + cleanseVal + mpGift;
}

/** Healing counts more the worse the ally is off. */
function rateHeal(scene, ally, amount) {
  const missing = ally.stats.maxHp - ally.hp;
  const healed = Math.min(amount, missing);
  const danger = getDanger(scene, ally);
  const isRescue = danger >= ally.hp && danger < ally.hp + healed;
  return healed * (0.5 + (0.7 * missing) / ally.stats.maxHp) + (isRescue ? RESCUE_BONUS : 0);
}

/** A new Aegis softens the blows to come next and probably a later one, a renewed one only the latter. */
function rateAegis(scene, { gx, gz, hp, statuses }) {
  const next = statuses.aegis === 0 ? Math.min(hp, getDanger(scene, { gx, gz })) : 0;
  const later = statuses.aegis < STATUS_TURNS ? Math.min(hp, scene.hardest) / 2 : 0;
  return (next + later) * AEGIS_SHARE;
}
