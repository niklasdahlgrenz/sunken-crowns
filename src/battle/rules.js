// Battle rules: movement, targeting, damage, statuses, boss phases and the CT turn order. No rendering, DOM or
// timers here, so the same code runs in the game, in the AI's planning and in the Node tests.
//
// `grid` is anything with { w, d, getCell(gx, gz), isWalkable(gx, gz) }: a DioramaWorld or createGrid(mapDef).
// `units` lists everyone in the battle. The fallen stay in it, and units summoned by a boss are added to it.
// `unit` is a plain battle unit (see createHeroUnit / createEnemyUnit). Its `statuses` hold how many of the
// unit's own turns each status still lasts:
//   marked  takes 25% more damage, until the next hit uses it up
//   aegis   takes 25% less damage
//   burn    loses BURN_DAMAGE HP when its turn starts
//   chill   walks CHILL_SLOW tiles less
//
// resolveSkill() and startTurn() change the units and return what happened as an ordered list of events, which
// the presentation plays back:
//   { type: 'heal',      unit, amount, hp, source: 'skill' | 'splash' | 'shrine' | 'drain',
//                        buff?: 'aegis', mp?: MP restored, cleansed?: true }
//   { type: 'buff',      unit, status: 'aegis' }
//   { type: 'damage',    unit, amount, hp, crit, tags, killed, source: 'skill' | 'burn' }
//   { type: 'status',    unit, status: 'marked' | 'burn' | 'chill', turns }
//   { type: 'knockback', unit, from: { gx, gz }, to: { gx, gz } }
//   { type: 'passive',   unit, tag, text }  a passive trait paid off
//   { type: 'steal',     unit, amount }     gold taken from the unit
//   { type: 'phase',     unit, phase }      a boss enters its next phase
//   { type: 'summon',    unit }             a new unit joined `units`
// `hp` is the unit's HP right after that event. A heal of 0 HP cleansed the unit or restored MP.
//
// In a battle of The Endless Sky the grid carries a `tale` (see tale.js), which changes rules in many places. Every one of them
// asks `grid.tale` first, so a battle of the campaign takes the same way as ever.

import { ENEMY_ARCHETYPES, HERO_DEFS, SKILLS, getHeroRole, getHeroSkills, isHeroPromoted } from '../data/roster.js';
import { BOND_COMBAT_BONUSES } from '../data/bonds.js';
import { getRankedSkill } from '../data/skillTrees.js';
import { CONSUMABLES, VALOR_ORDERS } from '../data/runes.js';
import {
  SURFACE_META,
  getSkillElement,
  isBowOrHawkSkill,
  isNonMagicRanged,
} from '../data/battleWeather.js';
import {
  adjustElevation,
  adjustMoveRange,
  adjustOrder,
  adjustOutcome,
  adjustSkill,
  afterHit,
  afterStrike,
  afterSupport,
  afterTurnStart,
  afterWait,
  beginStrike,
  getBlastDamage,
  getBlockers,
  getHelpers,
  getItemNeighbors,
  getPushPlan,
  getTaleResult,
  isAtTable,
  isRoped,
  isWarmedByFire,
  keepsSurface,
  lendRules,
  limitShare,
  playTrick,
  settleFalls,
  spendFollowUp,
  turnsFacing,
  warm,
  welcomeSummoned,
} from './tale.js';

// What the game, the builder of battles and the tests need of a tale. From here, so that tale.js always has these rules.
export {
  chooseWeather,
  createTale,
  describeGoal,
  describePhaseAhead,
  describeTrick,
  dressFoes,
  dressMap,
  leaveTrail,
  mergeAuras,
  openBattle,
  settlePhaseDuel,
  turnRound,
} from './tale.js';

export const TURN_CT = 100;
export const TURN_MP_REGEN = 2;
export const BASIC_HIT_MP = 4;
export const SHRINE_HEAL = 8;
export const SHRINE_MP = 4;
export const BURN_DAMAGE = 10;
export const SURFACE_BURN_DAMAGE = 8;
export const CHILL_SLOW = 2;
export const STATUS_TURNS = 2;
export const CRIT_MULT = 1.4;
export const MAX_ACTION_EXP = 50;
export const LANTERN_MP = 6;
export const FOCUS_STAND_MP = 8;
export const FOCUS_MOVE_MP = 4;
export const GAMBIT_MP = 8;
export const GAMBIT_CT = 20;
const MAX_WAIT_CT = 40;
const HIT_EXP = 15;
const KILL_EXP = 32;
const SUPPORT_EXP = 16;
const AILMENTS = ['marked', 'burn', 'chill'];

/** Fire Emblem-style level-difference EXP scaling: stops over-leveling on weak foes and rewards tough kills. */
export function scaleActionExp(baseExp, attackerLevel = 1, targetLevel = 1) {
  const diff = (targetLevel || 1) - (attackerLevel || 1);
  const mult = diff >= 0 ? Math.min(1.5, 1 + diff * 0.15) : Math.max(0.2, 1 + diff * 0.22);
  return Math.max(2, Math.round(baseExp * mult));
}

const ORTHOGONAL = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Full 3×3 square centered on the caster (orthogonal + diagonal + self) for Oath Cleave & Rose-Crest healing.
const SQUARE_AROUND = [
  [-1, -1], [0, -1], [1, -1],
  [-1, 0], [0, 0], [1, 0],
  [-1, 1], [0, 1], [1, 1],
];

export const tileKey = (gx, gz) => `${gx},${gz}`;
export const parseTileKey = (key) => key.split(',').map(Number);
/** Grid steps between two units or tiles, whatever lies between them. */
export const getDistance = (a, b) => Math.abs(a.gx - b.gx) + Math.abs(a.gz - b.gz);

/** Builds interactive battlefield objects (explosive aether kegs & supply chests) from a map definition. */
export function createBattleObjects(mapDef) {
  const objects = [];
  for (const [i, keg] of (mapDef?.kegs || []).entries()) {
    objects.push({
      id: keg.id || `keg_${i}`,
      kind: 'keg',
      gx: keg.gx,
      gz: keg.gz,
      intact: true,
    });
  }
  for (const [i, chest] of (mapDef?.chests || []).entries()) {
    objects.push({
      id: chest.id || `chest_${i}`,
      kind: 'chest',
      gx: chest.gx,
      gz: chest.gz,
      intact: true,
      loot: chest.loot ? { ...chest.loot } : { gold: 45 },
    });
  }
  return objects;
}

/** Returns the intact battlefield object at (gx, gz), optionally filtered by kind ('keg' | 'chest'). */
export function getObjectAt(grid, gx, gz, kind = null) {
  const objects = grid?.objects;
  if (!Array.isArray(objects) || objects.length === 0) return null;
  return (
    objects.find((obj) => obj.intact && obj.gx === gx && obj.gz === gz && (!kind || obj.kind === kind)) || null
  );
}

/** Opens an intact supply chest if a living hero stands on its tile. */
export function collectChestAt(grid, unit) {
  if (!unit?.alive || unit.team !== 'player') return null;
  const chest = getObjectAt(grid, unit.gx, unit.gz, 'chest');
  if (!chest) return null;
  chest.intact = false;
  return { type: 'chest', unit, chest, loot: chest.loot || { gold: 45 } };
}

/** Applies step-entry tile surface hazard (burning scorch) when a unit enters or is pushed onto a tile. */
export function applyStepSurface(grid, unit, units = [unit], events = null) {
  if (!unit?.alive || unit.effects?.burnImmune || isPhaseDue(unit, unit.hp)) return null;
  const surface = grid?.surfaces?.get(tileKey(unit.gx, unit.gz));
  if (surface?.kind !== 'burning') return null;
  if (grid.tale && isWarmedByFire(grid, unit)) {
    const warmth = warm(unit);
    if (warmth) events?.push(warmth);
    return warmth;
  }
  const ev = damage(unit, SURFACE_BURN_DAMAGE, { source: 'surface', tags: ['🔥 SCORCHED'] });
  if (Array.isArray(events)) {
    events.push(ev);
    enterDuePhases(grid, units, unit, events);
  } else {
    const phaseEvents = [];
    enterDuePhases(grid, units, unit, phaseEvents);
    if (grid.tale) {
      beginStrike(grid);
      settleFalls({ grid, units, events: phaseEvents });
    }
    if (phaseEvents.length > 0) ev.phaseEvents = phaseEvents;
  }
  return ev;
}

/** Decrements turns on all active elemental tile surfaces, deleting expired ones. Returns true if any changed. */
export function tickSurfaces(grid, units = []) {
  const surfaces = grid?.surfaces;
  if (!(surfaces instanceof Map) || surfaces.size === 0) return false;
  let changed = false;
  for (const [key, entry] of [...surfaces.entries()]) {
    entry.turns -= 1;
    if (entry.turns <= 0) {
      // Do not melt a frozen ice bridge out from under a living unit standing on it.
      if (entry.kind === 'frozen' && Array.isArray(units) && units.length > 0) {
        const [gx, gz] = parseTileKey(key);
        if (grid.getCell?.(gx, gz)?.t === 'water' && getUnitAt(units, gx, gz)) {
          entry.turns = 1;
          continue;
        }
      }
      const { kind } = entry;
      if (grid.tale && keepsSurface(grid, key, entry)) {
        changed ||= entry.kind !== kind;
        continue;
      }
      surfaces.delete(key);
      changed = true;
    }
  }
  return changed;
}

export function createGrid(mapDef) {
  const cells = mapDef.cells.map((row, gz) =>
    row.map((cell, gx) => (cell.t === 'void' ? null : { gx, gz, ...cell }))
  );
  const getCell = (gx, gz) => cells[gz]?.[gx] || null;
  const surfaces = new Map();
  const objects = createBattleObjects(mapDef);
  const grid = {
    w: mapDef.w,
    d: mapDef.d,
    weather: mapDef.weather || 'clear',
    surfaces,
    objects,
    getCell,
    isWalkable(gx, gz) {
      const cell = getCell(gx, gz);
      if (!cell || cell.blocked) return false;
      if (getObjectAt(grid, gx, gz, 'keg')) return false;
      if (cell.t === 'water') return surfaces.get(tileKey(gx, gz))?.kind === 'frozen';
      return true;
    },
  };
  return grid;
}

// ---------------------------------------------------------------------------
// Units
// ---------------------------------------------------------------------------
function createUnit(fields) {
  return {
    hold: 0, // see isOnHold()
    phases: [],
    phaseIndex: 0, // the phase that comes next
    ...fields,
    hp: fields.stats.maxHp,
    mp: fields.stats.maxMp,
    ct: 0, // identical start for both teams: only Speed decides who acts first
    alive: true,
    onTurn: false, // from startTurn() until the clock moves on
    actsNext: false, // a boss who has just entered a phase goes before everybody else
    moved: false,
    acted: false,
    tilesMovedThisTurn: 0,
    statuses: { marked: 0, aegis: 0, burn: 0, chill: 0, taunt: 0 },
    // Only a tale sets these:
    lastStand: false, // the next deadly blow leaves 1 HP
    borrowed: null, // id of a skill that may be used once, at no MP
    walkedPath: null, // this turn's walk, from the first tile to the last
  };
}

/** The stats of a hero who fights under the captain with this aura. */
export function addCaptainBonus(stats, captainAura) {
  const total = { ...stats };
  for (const [stat, bonus] of Object.entries(captainAura?.statBonus || {})) if (stat in total) total[stat] += bonus;
  return total;
}

export function createHeroUnit(
  heroId,
  { level, stats, gx, gz, hp = null, mp = null, bonds = null, loadout = null, captainAura = null }
) {
  const def = HERO_DEFS[heroId];
  const branch = loadout?.branch || 0;
  const unit = createUnit({
    id: heroId,
    heroId,
    name: def.name,
    role: getHeroRole(heroId, level, branch),
    promoted: isHeroPromoted(level),
    spriteKey: def.spriteKey,
    team: 'player',
    level,
    gx,
    gz,
    dir: { x: 0, z: -1 }, // facing north toward the enemies
    stats: addCaptainBonus(stats, captainAura),
    basicSkill: def.basicSkill,
    skills: loadout?.skills?.length ? [...loadout.skills] : getHeroSkills(heroId, level, { branch }),
    skillRanks: loadout?.skillRanks ? { ...loadout.skillRanks } : {},
    reactionId: loadout?.reactionId || null,
    supportId: loadout?.supportId || null,
    effects: loadout?.effects ? { ...loadout.effects } : {},
    captainAura: captainAura || null,
    vengeanceBuff: false,
    passive: def.passive || null,
    bonds: bonds || {},
    barks: def.barks,
    isBoss: false,
  });
  if (Number.isFinite(hp)) unit.hp = Math.min(unit.stats.maxHp, Math.max(1, Math.round(hp)));
  if (Number.isFinite(mp)) unit.mp = Math.min(unit.stats.maxMp, Math.max(0, Math.round(mp)));

  // Opening initiative & ward bonuses from Captain Aura, Support Passives, Gear Sets & Aether Runes.
  const startCt =
    (captainAura?.startCt || 0) +
    (unit.supportId === 'tactician_poise' ? 25 : 0) +
    (unit.effects.startCt || 0);
  if (startCt > 0) unit.ct = Math.min(TURN_CT - 5, unit.ct + startCt);
  if (unit.supportId === 'tactician_poise' || unit.effects.startAegis) {
    unit.statuses.aegis = Math.max(unit.statuses.aegis, 1);
  }
  return unit;
}

export function scaleEnemyStats(baseStats, level) {
  const bonus = Math.max(0, (level || 1) - 1);
  return {
    ...baseStats,
    maxHp: baseStats.maxHp + bonus * 11,
    maxMp: baseStats.maxMp + bonus * 3,
    atk: baseStats.atk + bonus * 2,
    mag: baseStats.mag + bonus * 2,
    def: baseStats.def + bonus,
    res: baseStats.res + bonus,
    spd: baseStats.spd + Math.floor(bonus / 3),
  };
}

/**
 * `spawn` is an entry of an encounter's `enemies` list; `extraLevels` is used by veteran contracts & arena waves.
 * `spawn.guise` turns the archetype into somebody else: `name, role, skills, passive, phases, effects, supportId, trick, size, team`
 * replace what the archetype has, `stats` are added and `hpScale` multiplies the health.
 */
export function createEnemyUnit(spawn, index, extraLevels = 0, difficulty = null) {
  const arch = ENEMY_ARCHETYPES[spawn.archetype];
  const level = (spawn.level || 1) + extraLevels;
  const stats = scaleEnemyStats(arch.stats, level);
  if (difficulty?.enemyHpMult && difficulty.enemyHpMult !== 1) {
    stats.maxHp = Math.max(20, Math.round(stats.maxHp * difficulty.enemyHpMult));
  }
  stats.spd += difficulty?.enemySpdBonus || 0;
  const fields = {
    id: `enemy_${index}_${spawn.archetype}`,
    heroId: null,
    archetype: spawn.archetype,
    name: arch.name,
    role: arch.role,
    spriteKey: arch.spriteKey,
    team: 'enemy',
    level,
    gx: spawn.gx,
    gz: spawn.gz,
    dir: { x: 0, z: 1 }, // facing south toward the heroes
    stats,
    dmgMult: difficulty?.enemyDmgMult ?? 1,
    basicSkill: arch.basicSkill,
    skills: [...arch.skills],
    passive: arch.passive || null,
    barks: arch.barks,
    isBoss: !!arch.isBoss,
    hold: spawn.hold || 0,
    phases: arch.phases || [],
    extraLevels, // units it summons get both of these too
    difficulty,
  };
  return createUnit(spawn.guise ? putOnGuise(fields, spawn.guise) : fields);
}

function putOnGuise(fields, { stats: gains = {}, hpScale = 1, ...guise }) {
  const stats = { ...fields.stats, maxHp: Math.round(fields.stats.maxHp * hpScale) };
  for (const [stat, gain] of Object.entries(gains)) stats[stat] = Math.max(1, stats[stat] + gain);
  return { ...fields, ...guise, stats, dir: guise.team === 'player' ? { x: 0, z: -1 } : fields.dir };
}

export function getUnitAt(units, gx, gz) {
  return units.find((u) => u.alive && u.gx === gx && u.gz === gz) || null;
}

/** 'victory', 'defeat' or null while both teams still stand. A tale may have another goal, so it needs the `grid`. */
export function getBattleResult(units, grid = null) {
  if (grid?.tale) return getTaleResult(units, grid);
  if (!units.some((u) => u.alive && u.team === 'enemy')) return 'victory';
  if (!units.some((u) => u.alive && u.team === 'player')) return 'defeat';
  return null;
}

/** Turns the unit to look from the tile it stands on, or from another one, toward (gx, gz). */
export function faceToward(unit, gx, gz, from = unit) {
  const dx = gx - from.gx;
  const dz = gz - from.gz;
  if (Math.abs(dx) >= Math.abs(dz) && dx !== 0) unit.dir = { x: Math.sign(dx), z: 0 };
  else if (dz !== 0) unit.dir = { x: 0, z: Math.sign(dz) };
}

// ---------------------------------------------------------------------------
// CT turn order
// ---------------------------------------------------------------------------
export function compareTurnReady(a, b) {
  if (!a.actsNext !== !b.actsNext) return a.actsNext ? -1 : 1;
  if (b.ct !== a.ct) return b.ct - a.ct;
  if (b.stats.spd !== a.stats.spd) return b.stats.spd - a.stats.spd;
  if (a.team !== b.team) return a.team === 'player' ? -1 : 1;
  return a.id.localeCompare(b.id);
}

/** Ends the current turn, ticks CT by Speed until someone is ready, pays that unit's turn cost and returns it. */
export function advanceClock(units) {
  units.forEach(endTurn);
  const alive = units.filter((u) => u.alive && u.stats.spd > 0);
  if (alive.length === 0) return null;
  const isReady = (u) => u.actsNext || u.ct >= TURN_CT;
  while (!alive.some(isReady)) alive.forEach((u) => (u.ct += u.stats.spd));
  const next = alive.filter(isReady).sort(compareTurnReady)[0];
  next.ct -= TURN_CT; // below zero for a boss who goes early: he has to wait the longer afterwards
  next.actsNext = false;
  return next;
}

// The other statuses count down as a turn starts. Chill has to outlast the turn it slows.
function endTurn(unit) {
  if (!unit.onTurn) return;
  unit.onTurn = false;
  if (unit.statuses.chill > 0) unit.statuses.chill -= 1;
}

/** The next `count` turns, starting with the unit that is acting now. */
export function forecastTurnOrder(units, activeUnit, count = 8) {
  const order = activeUnit?.alive ? [activeUnit] : [];
  const clones = units
    .filter((u) => u.alive)
    .map((u) => ({ id: u.id, team: u.team, ct: u.ct, actsNext: u.actsNext, stats: u.stats, alive: true, unit: u }));
  while (order.length < count) {
    const next = advanceClock(clones);
    if (!next) break;
    order.push(next.unit);
  }
  return order.slice(0, count);
}

/**
 * Ending a turn without acting focuses the unit: saves CT and recovers MP (+8 standing, +4 after moving). With `context`,
 * { grid, units }, a tale can add to it; what else happened is then in `events`.
 */
export function applyWaitBonus(unit, context = null) {
  if (unit.acted) return { ctGain: 0, mpGain: 0 };
  const prevCt = unit.ct;
  const prevMp = unit.mp;
  unit.ct = Math.max(unit.ct, Math.min(MAX_WAIT_CT, unit.ct + (unit.moved ? 12 : 24)));
  const focusMp = unit.moved ? FOCUS_MOVE_MP : FOCUS_STAND_MP;
  unit.mp = Math.min(unit.stats.maxMp, unit.mp + focusMp);
  const gains = { ctGain: unit.ct - prevCt, mpGain: unit.mp - prevMp };
  return context?.grid.tale ? { ...gains, events: afterWait(context, unit) } : gains;
}

/** Start-of-turn upkeep: MP, status countdown, shrine healing/MP and burn. A boss phase may add to `units`. */
export function startTurn(grid, unit, units = [unit]) {
  if (!unit.alive) return [];
  const events = [];
  const { stats, statuses } = unit;
  Object.assign(unit, { onTurn: true, moved: false, acted: false, tilesMovedThisTurn: 0 });
  const weatherMp = grid?.weather === 'eclipse' ? 2 : 0;
  const bonusMp = (unit.effects?.turnMpRegen || 0) + (unit.captainAura?.turnMpRegen || 0) + weatherMp;
  unit.mp = Math.min(stats.maxMp, unit.mp + TURN_MP_REGEN + bonusMp);
  if (statuses.aegis > 0) statuses.aegis -= 1;
  if (statuses.taunt > 0) statuses.taunt -= 1;
  if (statuses.marked > 0) statuses.marked -= 1;
  if (!isOnHold(grid, units, unit)) unit.hold = 0;

  const passiveRegen = (unit.effects?.turnHpRegen || 0) + (unit.captainAura?.turnHpRegen || 0);
  if (passiveRegen > 0 && unit.hp < stats.maxHp) {
    events.push(heal(unit, passiveRegen, 'regen'));
  }

  if (grid.getCell(unit.gx, unit.gz)?.t === 'shrine') {
    const mpGain = Math.min(SHRINE_MP, stats.maxMp - unit.mp);
    if (mpGain > 0) unit.mp += mpGain;
    if (unit.hp < stats.maxHp) {
      const ev = heal(unit, SHRINE_HEAL, 'shrine');
      if (mpGain > 0) ev.mp = mpGain;
      events.push(ev);
    } else if (mpGain > 0) {
      events.push({ type: 'mp', unit, amount: mpGain, source: 'shrine' });
    }
  }
  if (statuses.burn > 0) {
    statuses.burn -= 1;
    if (grid.tale && isWarmedByFire(grid, unit)) {
      const warmth = warm(unit, BURN_DAMAGE);
      if (warmth) events.push(warmth);
    } else if (!unit.effects?.burnImmune) {
      events.push(damage(unit, BURN_DAMAGE, { source: 'burn' }));
      enterDuePhases(grid, units, unit, events);
    }
  }
  if (unit.alive && grid?.surfaces?.get(tileKey(unit.gx, unit.gz))?.kind === 'burning' && !unit.effects?.burnImmune) {
    if (grid.tale && isWarmedByFire(grid, unit)) {
      const warmth = warm(unit);
      if (warmth) events.push(warmth);
    } else {
      events.push(damage(unit, SURFACE_BURN_DAMAGE, { source: 'surface', tags: ['🔥 SCORCHED'] }));
      enterDuePhases(grid, units, unit, events);
    }
  }
  if (grid.tale) {
    afterTurnStart({ grid, units, unit, events });
    settleFalls({ grid, units, events });
  }
  return events;
}

// ---------------------------------------------------------------------------
// Movement & targeting
// ---------------------------------------------------------------------------
/** How many tiles the unit can walk on its turn. Chill & frozen ice slow it down without pinning it. */
export function getMoveRange(unit, grid = null) {
  const { mov } = unit.stats;
  let range = mov;
  if (!unit.effects?.chillImmune && unit.statuses.chill > 0) {
    range = Math.min(mov, Math.max(1, mov - CHILL_SLOW));
  }
  if (grid?.surfaces?.get(tileKey(unit.gx, unit.gz))?.kind === 'frozen' && range > 0) {
    range = Math.max(1, range - 1);
  }
  return grid?.tale ? adjustMoveRange(grid, unit, range) : range;
}

/**
 * Every tile a unit could get to in `steps`, as a Map of tile key -> path (start tile included), nearest first.
 * Its jump limits how far it climbs, foes among `units` bar the way, allies do not. With several `starts`, each
 * path begins at the nearest one.
 */
export function explorePaths(grid, units, unit, { starts, steps = Infinity } = {}) {
  let foes = units.filter((u) => u.alive && u.team !== unit.team);
  if (grid.tale) foes = getBlockers(grid, unit, foes);
  let frontier = starts || [{ gx: unit.gx, gz: unit.gz }];
  const paths = new Map(frontier.map((tile) => [tileKey(tile.gx, tile.gz), [tile]]));
  for (let step = 0; step < steps && frontier.length > 0; step++) {
    const next = [];
    for (const from of frontier) {
      const { h } = grid.getCell(from.gx, from.gz);
      const path = paths.get(tileKey(from.gx, from.gz));
      for (const [dx, dz] of ORTHOGONAL) {
        const to = { gx: from.gx + dx, gz: from.gz + dz };
        const key = tileKey(to.gx, to.gz);
        if (paths.has(key) || !grid.isWalkable(to.gx, to.gz) || getUnitAt(foes, to.gx, to.gz)) continue;
        if (Math.abs(grid.getCell(to.gx, to.gz).h - h) > unit.stats.jmp) continue;
        paths.set(key, [...path, to]);
        next.push(to);
      }
    }
    frontier = next;
  }
  return paths;
}

/** Tiles the unit can stop on, as a Map of tile key -> path (start tile included). */
export function computeReachable(grid, units, unit) {
  const paths = explorePaths(grid, units, unit, { steps: getMoveRange(unit, grid) });
  paths.delete(tileKey(unit.gx, unit.gz));
  units.filter((u) => u.alive).forEach((u) => paths.delete(tileKey(u.gx, u.gz)));
  return paths;
}

/** A guard on hold stays at its post until a foe is within `hold` steps of walking, or until it gets hurt. */
export function isOnHold(grid, units, unit) {
  if (unit.hold <= 0) return false;
  const nearby = explorePaths(grid, [], unit, { steps: unit.hold });
  return !units.some((u) => u.alive && u.team !== unit.team && nearby.has(tileKey(u.gx, u.gz)));
}

/** Effective max range of a skill under the grid's active battlefield weather. */
export function getWeatherAdjustedMaxRange(grid, skill) {
  if (!skill) return 0;
  let maxRange = skill.maxRange;
  const weather = grid?.weather;
  if (!weather || weather === 'clear' || skill._weatherRangeApplied === weather) return maxRange;
  if (weather === 'gale' && isBowOrHawkSkill(skill)) {
    maxRange += 1;
  } else if (weather === 'ashfall' && isNonMagicRanged(skill)) {
    maxRange = Math.max(skill.minRange || 1, 2, maxRange - 1);
  }
  return maxRange;
}

export function getEffectiveSkill(unit, skillOrId, grid = null) {
  const base = typeof skillOrId === 'string' ? SKILLS[skillOrId] : skillOrId;
  if (!base) return null;
  const rank = unit?.skillRanks?.[base.id] || 1;
  let eff = rank <= 1 && !unit?.supportId ? base : getRankedSkill(base, rank, { supportId: unit?.supportId || null });
  if (grid?.weather && grid.weather !== 'clear') {
    const adjustedMax = getWeatherAdjustedMaxRange(grid, eff);
    if (adjustedMax !== eff.maxRange) {
      eff = { ...eff, maxRange: adjustedMax, _weatherRangeApplied: grid.weather };
    }
  }
  return grid?.tale && unit ? adjustSkill(grid, unit, eff) : eff;
}

export function getUsableSkills(unit, grid = null) {
  const isGuest = unit.borrowed && !unit.skills.includes(unit.borrowed);
  return [...unit.skills, ...(isGuest ? [unit.borrowed] : []), unit.basicSkill]
    .map((id) => getEffectiveSkill(unit, id, grid))
    .filter((s) => s && unit.mp >= s.mpCost);
}

/** Skills the unit can pay for once its next turn has restored some MP. */
export function getNextTurnSkills(unit, grid = null) {
  const regen = TURN_MP_REGEN + (grid?.weather === 'eclipse' ? 2 : 0);
  return getUsableSkills({ ...unit, mp: Math.min(unit.stats.maxMp, unit.mp + regen) }, grid);
}

/** Whether a skill used from the tile `from` could be aimed at (gx, gz), as far as distance is concerned. */
export function isInRange(from, skill, gx, gz, grid = null) {
  const dx = Math.abs(gx - from.gx);
  const dz = Math.abs(gz - from.gz);
  const maxRange = grid ? getWeatherAdjustedMaxRange(grid, skill) : skill.maxRange;
  const isAligned = !skill.linePierce || dx === 0 || dz === 0;
  return isAligned && dx + dz >= skill.minRange && dx + dz <= maxRange;
}

/** Tiles the skill can be aimed at from the unit's position, as a Set of tile keys. */
export function computeSkillTiles(grid, unit, skill) {
  const tiles = new Set();
  if (!skill) return tiles;
  const isFrost = getSkillElement(skill) === 'frost';
  const isEnemyTarget = skill.target === 'enemy';
  for (let gz = 0; gz < grid.d; gz++) {
    for (let gx = 0; gx < grid.w; gx++) {
      if (!isInRange(unit, skill, gx, gz, grid)) continue;
      if (grid.isWalkable(gx, gz)) {
        tiles.add(tileKey(gx, gz));
      } else if (isFrost && grid.getCell(gx, gz)?.t === 'water') {
        tiles.add(tileKey(gx, gz));
      } else if (isEnemyTarget && getObjectAt(grid, gx, gz, 'keg')) {
        tiles.add(tileKey(gx, gz));
      }
    }
  }
  return tiles;
}

/** Every tile the unit could hit on its next turn: moving first, then using any skill it can pay for by then. */
export function computeThreat(grid, units, unit) {
  const threat = new Set();
  if (unit.alive) addThreat(grid, units, unit, threat);
  return threat;
}

/** The danger zone: every tile some unit of the team could hit on its next turn. */
export function computeTeamThreat(grid, units, team) {
  const threat = new Set();
  units.filter((u) => u.alive && u.team === team).forEach((unit) => addThreat(grid, units, unit, threat));
  return threat;
}

function addThreat(grid, units, unit, threat) {
  const stops = [unit, ...Array.from(computeReachable(grid, units, unit).values(), (path) => path.at(-1))];
  const skills = getNextTurnSkills(unit, grid).filter((skill) => skill.target === 'enemy');
  if (skills.length === 0) return;

  const { w, d } = grid;
  const marked = new Uint8Array(w * d);
  const stamp = (gx, gz) => {
    if (gx < 0 || gx >= w || gz < 0 || gz >= d) return;
    const idx = gz * w + gx;
    if (marked[idx]) return;
    if (!grid.isWalkable(gx, gz)) return;
    marked[idx] = 1;
    threat.add(tileKey(gx, gz));
  };

  for (const skill of skills) {
    const maxR = getWeatherAdjustedMaxRange(grid, skill);
    const minR = skill.minRange ?? 1;
    for (const stop of stops) {
      const zMin = Math.max(0, stop.gz - maxR);
      const zMax = Math.min(d - 1, stop.gz + maxR);
      for (let gz = zMin; gz <= zMax; gz++) {
        const dz = Math.abs(gz - stop.gz);
        const xSpan = maxR - dz;
        const xMin = Math.max(0, stop.gx - xSpan);
        const xMax = Math.min(w - 1, stop.gx + xSpan);
        for (let gx = xMin; gx <= xMax; gx++) {
          const dist = Math.abs(gx - stop.gx) + dz;
          if (dist < minR || dist > maxR) continue;
          if (!grid.isWalkable(gx, gz)) continue;
          if (!isInRange(stop, skill, gx, gz, grid)) continue;
          stamp(gx, gz);
          if (skill.aoe) {
            for (const [dx, ddz] of ORTHOGONAL) stamp(gx + dx, gz + ddz);
          }
        }
      }
    }
  }
}

/** Coordinates hit when aiming at a tile. The first entry of an area skill is its centre; the rest take splash. */
export function getSkillAffectedCoords(attacker, skill, gx, gz) {
  if (skill.aoe) return [[gx, gz], ...ORTHOGONAL.map(([dx, dz]) => [gx + dx, gz + dz])];
  if (skill.linePierce) {
    const dx = Math.sign(gx - attacker.gx);
    const dz = Math.sign(gz - attacker.gz);
    const steps = Array.from({ length: skill.maxRange }, (_, i) => i + 1);
    return steps.map((n) => [attacker.gx + dx * n, attacker.gz + dz * n]);
  }
  return [[gx, gz]];
}

/** Units the skill would affect when aimed at a tile: [{ unit, isSplash }]. */
export function getSkillTargets(units, attacker, skill, gx, gz) {
  const wantsAlly = skill.target === 'ally';
  return getSkillAffectedCoords(attacker, skill, gx, gz)
    .map(([x, z], i) => ({ unit: getUnitAt(units, x, z), isSplash: !!skill.aoe && i > 0 }))
    .filter(({ unit }) => unit && (unit.team === attacker.team) === wantsAlly);
}

// ---------------------------------------------------------------------------
// Combat
// ---------------------------------------------------------------------------
const hasPassive = (unit, id) => unit.passive?.id === id;

function isGuardedByRose(units, target) {
  return units.some(
    (ally) =>
      ally.alive &&
      ally.team === target.team &&
      ally.id !== target.id &&
      hasPassive(ally, 'rose_bulwark') &&
      getDistance(ally, target) === 1
  );
}

/** Side by side, or as good as in a tale. */
const areBeside = (grid, a, b) => getDistance(a, b) === 1 || (!!grid.tale && isRoped(grid, a, b));

function getBestAdjacentBond(grid, units, attacker) {
  if (!attacker.heroId || !attacker.bonds) return null;
  const order = { A: 3, B: 2, C: 1 };
  let best = null;
  for (const ally of units) {
    if (!ally.alive || ally.team !== attacker.team || !ally.heroId || ally.id === attacker.id) continue;
    if (!areBeside(grid, attacker, ally)) continue;
    const rank = attacker.bonds[ally.heroId];
    if (!rank) continue;
    if (!best || order[rank] > order[best.rank]) best = { ally, rank };
  }
  return best;
}

/** Deterministic damage or heal preview. The hover forecast, the AI and the real hit all use it. */
export function computeCombatOutcome(grid, units, attacker, skill, target, { isSplash = false } = {}) {
  if (skill.target === 'ally') {
    const tags = [];
    if (skill.grantTaunt) tags.push('⚔ TAUNT 2T');
    if (skill.grantBuff === 'aegis') tags.push('AEGIS -25% DMG');
    else if (skill.cleanse) tags.push('CLEANSE');
    else if (skill.power > 0) tags.push('HEAL');
    if (skill.grantCt) tags.push(`⚡ HASTE +${skill.grantCt} CT`);
    if (hasPassive(attacker, 'lantern_grace')) tags.push(`✦ LANTERN +${LANTERN_MP} MP`);
    let healAmt = skill.power > 0 ? attacker.stats.mag * skill.power + 10 : 0;
    if (healAmt > 0 && attacker.effects?.healMult) healAmt *= 1 + attacker.effects.healMult;
    return {
      isHeal: true,
      amount: Math.round(healAmt),
      critChance: 0,
      tags,
    };
  }

  const attackerCell = grid.getCell(attacker.gx, attacker.gz);
  const targetCell = grid.getCell(target.gx, target.gz);
  const isMagic = skill.scale === 'mag';
  const offence = isMagic ? attacker.stats.mag : attacker.stats.atk;
  let defence = isMagic ? target.stats.res : target.stats.def;
  const totalPierce = Math.min(
    0.7,
    (skill.pierceDef || 0) + (attacker.effects?.pierceBonus || 0) + (attacker.captainAura?.pierceBonus || 0)
  );
  if (totalPierce > 0) defence = Math.round(defence * (1 - totalPierce));

  let raw = Math.max(6, offence * 1.48 * skill.power - defence * 0.72);
  if (targetCell?.t === 'stone' || targetCell?.t === 'shrine') raw *= 0.9;
  else if (targetCell?.t === 'bridge') raw *= 0.95;
  if (isSplash) raw *= 0.76;

  const tags = [];
  let critChance = attacker.stats.crit + (skill.bonusCrit || 0) + (attacker.captainAura?.critBonus || 0);
  let elevation = (attackerCell?.h || 0) - (targetCell?.h || 0);
  if (grid.tale) elevation = adjustElevation(grid, elevation);

  if (!isMagic) {
    if (elevation > 0) {
      const hgBonus =
        0.2 +
        (attacker.supportId === 'high_ground_mastery' ? 0.1 : 0) +
        (attacker.effects?.highGroundBonus || 0) +
        (attacker.captainAura?.highGroundBonus || 0);
      raw *= 1 + hgBonus;
      tags.push(`▲ HIGH GROUND +${Math.round(hgBonus * 100)}%`);
    } else if (elevation < 0 && !skill.ignoreLowGround) {
      raw *= 0.85;
      tags.push('▼ LOW GROUND -15%');
    }
  }

  if (hasPassive(attacker, 'highland_gale') && (elevation > 0 || attackerCell?.h >= 3)) {
    raw *= 1.15;
    critChance += 10;
    tags.push('✦ HIGHLAND GALE +15%');
  }
  if (hasPassive(attacker, 'skyward_momentum') && attacker.tilesMovedThisTurn >= 3) {
    raw *= 1.2;
    tags.push('✦ MOMENTUM +20%');
  }
  if (
    hasPassive(attacker, 'forbidden_resonance') &&
    isMagic &&
    (target.statuses.marked > 0 || target.statuses.burn > 0)
  ) {
    raw *= 1.25;
    tags.push('✦ RESONANCE +25%');
  }
  if (hasPassive(attacker, 'wild_shuffle') && isMagic) {
    critChance += 15;
    tags.push('🃏 WILD SHUFFLE +15% CRIT');
  }

  // Elemental Synergy Combos!
  if ((skill.vfx === 'flare' || skill.inflict === 'burn') && target.statuses.chill > 0) {
    raw *= 1.2;
    tags.push('🔥 THERMAL SHATTER +20%');
  }
  if ((skill.vfx === 'frost' || skill.inflict === 'chill') && ORTHOGONAL.some(([dx, dz]) => grid.getCell(target.gx + dx, target.gz + dz)?.t === 'water')) {
    raw *= 1.15;
    tags.push('❄ DEEP FREEZE +15%');
  }

  // Battlefield Weather & Elemental Tile Surface Modifiers!
  const skillElement = getSkillElement(skill);
  const weather = grid?.weather || 'clear';
  const targetSurface = grid?.surfaces?.get(tileKey(target.gx, target.gz))?.kind || null;
  if (weather === 'rain') {
    if (skillElement === 'fire') {
      raw *= 0.85;
      tags.push('🌧 RAIN -15%');
    } else if (skillElement === 'lightning') {
      raw *= 1.2;
      tags.push('⚡ STORM +20%');
    }
  } else if (weather === 'gale') {
    if (skillElement === 'wind') {
      raw *= 1.15;
      tags.push('🍃 GALE +15%');
    }
  } else if (weather === 'ashfall') {
    if (skillElement === 'fire') {
      raw *= 1.15;
      tags.push('🌋 ASHFALL +15%');
    }
  } else if (weather === 'eclipse') {
    if (isMagic) {
      raw *= 1.15;
      tags.push('🌙 ECLIPSE +15%');
    }
  }
  if (skillElement === 'lightning' && targetSurface === 'wet' && weather !== 'rain') {
    raw *= 1.2;
    tags.push('⚡ ELECTRO-CONDUCT +20%');
  }
  if (skillElement === 'fire' && targetSurface === 'frozen') {
    raw *= 1.2;
    tags.push('🔥 ICE SHATTER +20%');
  }

  if (attacker.vengeanceBuff) {
    raw *= 1.15;
    tags.push('🔥 VENGEANCE +15%');
  }
  if ((skill.mpCost > 0 || skill.wasArt) && attacker.captainAura?.skillDmgBonus) {
    raw *= 1 + attacker.captainAura.skillDmgBonus;
  }
  if (target.isBoss && attacker.effects?.bossSlayer) {
    raw *= 1 + attacker.effects.bossSlayer;
    tags.push(`★ BOSS SLAYER +${Math.round(attacker.effects.bossSlayer * 100)}%`);
  }
  if (target.statuses.chill > 0 && attacker.effects?.chillSlayer) {
    raw *= 1 + attacker.effects.chillSlayer;
    tags.push(`🔥 EMBER RUNE +${Math.round(attacker.effects.chillSlayer * 100)}%`);
  }
  if ((target.statuses.marked > 0 || target.statuses.burn > 0) && attacker.effects?.statusSlayer) {
    raw *= 1 + attacker.effects.statusSlayer;
  }

  if (isGuardedByRose(units, target)) {
    raw *= 0.85;
    tags.push('🛡 ROSE BULWARK -15%');
  }
  if (target.reactionId === 'wind_step') {
    raw *= 0.9;
    tags.push('🍃 WIND-STEP -10%');
  }
  if (target.reactionId === 'arcane_ward' && isMagic) {
    raw *= 0.8;
    tags.push('🔮 ARCANE WARD -20%');
  }
  if (target.effects?.dmgReduce) {
    raw *= 1 - Math.min(0.3, target.effects.dmgReduce);
  }

  const bond = getBestAdjacentBond(grid, units, attacker);
  if (bond) {
    const bonus = BOND_COMBAT_BONUSES[bond.rank];
    raw *= bonus.dmgMult;
    critChance += bonus.crit;
    tags.push(bonus.label);
  }
  if (attacker.dmgMult && attacker.dmgMult !== 1) raw *= attacker.dmgMult;

  if (hasPassive(attacker, 'sky_pirate_fortune')) {
    critChance += 12;
    tags.push('✦ SKY-PIRATE +12% CRIT');
  }
  if (skill.stealGold) tags.push(`🪙 PILFER +${skill.stealGold}G`);

  // Facing matters for single-target physical attacks: 1 is head-on, -1 is straight from behind.
  if (!isMagic && !skill.aoe) {
    const toAttackerX = attacker.gx - target.gx;
    const toAttackerZ = attacker.gz - target.gz;
    const length = Math.hypot(toAttackerX, toAttackerZ) || 1;
    let facing = (toAttackerX * target.dir.x + toAttackerZ * target.dir.z) / length;
    const isTurned = !!grid.tale && turnsFacing(grid, attacker);
    if (isTurned) facing = -facing;
    if (facing < -0.35) {
      raw *= 1.3;
      critChance += 15;
      tags.push(isTurned ? '✦ FACE TO FACE +30%' : '✦ BACKSTAB +30%');
    } else if (facing <= 0.35) {
      raw *= 1.15;
      critChance += 6;
      tags.push('✦ FLANK +15%');
    }
  }

  if (target.statuses.marked > 0) {
    raw *= 1.25;
    tags.push('MARKED +25%');
  }
  if (target.statuses.aegis > 0) {
    raw *= 0.75;
    tags.push('AEGIS -25%');
  }
  if (skill.inflict === 'marked') tags.push('INFLICTS MARK');
  if (skill.inflict === 'burn') tags.push('INFLICTS BURN');
  if (skill.inflict === 'chill') tags.push('INFLICTS CHILL');
  if (skill.chainLightning || attacker.effects?.chainLightning) tags.push('⚡ CHAIN ARC');
  if (skill.knockback) tags.push('KNOCKBACK');
  if (skill.delayCt || attacker.effects?.bonusDelayCt) tags.push('DELAY TURN');
  if (skill.drain || attacker.effects?.lifeDrain || attacker.supportId === 'vampiric_edge') tags.push('DRAINS LIFE');

  const outcome = {
    isHeal: false,
    amount: Math.max(4, Math.round(raw)),
    critChance: Math.min(95, Math.max(5, Math.round(critChance))),
    tags,
  };
  return grid.tale ? adjustOutcome({ grid, units, attacker }, outcome) : outcome;
}

/**
 * HP the unit has left after a blow of `amount`. A blow stops where the next phase of a boss begins, however hard it
 * is, so no phase is skipped and nobody falls before the last one.
 */
export function getHpAfter(unit, amount) {
  const least = Math.max(getPhaseLine(unit), unit.lastStand || isAtTable(unit) ? 1 : 0);
  return Math.max(Math.min(least, unit.hp), unit.hp - amount);
}

function heal(unit, amount, source) {
  const before = unit.hp;
  unit.hp = Math.min(unit.stats.maxHp, unit.hp + amount);
  return { type: 'heal', unit, amount: unit.hp - before, hp: unit.hp, source };
}

function damage(unit, amount, { crit = false, tags = [], source = 'skill', keepsake = null } = {}) {
  const line = getPhaseLine(unit);
  const stopped = line > 0 && unit.hp - amount < line; // the next phase of a boss holds the rest of the blow off
  const isHatHit = unit.lastStand && amount >= unit.hp;
  unit.hp = getHpAfter(unit, amount);
  unit.alive = unit.hp > 0;
  unit.hold = 0;
  const event = { type: 'damage', unit, amount, hp: unit.hp, crit, tags, killed: !unit.alive, stopped, source, ...(keepsake && { keepsake }) };
  if (!isHatHit) return event;
  unit.lastStand = false;
  return { ...event, tags: ['✦ ONLY THE HAT', ...tags], keepsake: 'hat_on_a_stick' };
}

function inflict(unit, status) {
  unit.statuses[status] = STATUS_TURNS;
  return { type: 'status', unit, status, turns: STATUS_TURNS };
}

/** Puts a turn off. Whoever is below zero, because a turn of his came early, does not get anything back by it. */
function delay(unit, ct) {
  unit.ct = Math.max(Math.min(0, unit.ct), unit.ct - ct);
}

/**
 * What a push or a blast does on top of the blow behind it. A boss whom the blow has brought to his next phase, which
 * begins when the attack is over, does not feel it any more.
 */
function hurtOnTop(grid, units, unit, amount, details, events) {
  if (isPhaseDue(unit, unit.hp)) return;
  events.push(damage(unit, amount, details));
  enterDuePhases(grid, units, unit, events);
}

/** Detonates an Explosive Aether Keg in a 3×3 square, scorching units, igniting tiles, and chaining into nearby kegs. */
export function detonateKeg({ grid, units, keg, events, visited = new Set(), surfaceChanges = [] }) {
  if (!keg || !keg.intact || visited.has(keg.id)) return surfaceChanges;
  visited.add(keg.id);
  keg.intact = false;
  events.push({ type: 'keg', id: keg.id, gx: keg.gx, gz: keg.gz });

  const victims = [];
  const chainKegs = [];
  for (const [dx, dz] of SQUARE_AROUND) {
    const tx = keg.gx + dx;
    const tz = keg.gz + dz;
    const victim = getUnitAt(units, tx, tz);
    if (victim && victim.alive) victims.push(victim);
    const otherKeg = getObjectAt(grid, tx, tz, 'keg');
    if (otherKeg && !visited.has(otherKeg.id)) chainKegs.push(otherKeg);

    const cell = grid.getCell(tx, tz);
    if (cell && !cell.blocked && cell.t !== 'water' && grid.surfaces instanceof Map) {
      const key = tileKey(tx, tz);
      grid.surfaces.set(key, { kind: 'burning', turns: SURFACE_META.burning.turns });
      surfaceChanges.push({ gx: tx, gz: tz, kind: 'burning', turns: SURFACE_META.burning.turns });
    }
  }
  for (const victim of victims) {
    if (!victim.alive) continue;
    let blastDmg = Math.max(18, Math.round(victim.stats.maxHp * 0.26));
    if (grid.tale) blastDmg = getBlastDamage(grid, victim, blastDmg);
    if (blastDmg < 0) {
      const warmth = warm(victim, -blastDmg);
      if (warmth) events.push(warmth);
      continue;
    }
    hurtOnTop(grid, units, victim, blastDmg, { source: 'keg', tags: ['💥 AETHER BLAST'] }, events);
    if (victim.alive) events.push(inflict(victim, 'burn'));
  }
  for (const other of chainKegs) {
    detonateKeg({ grid, units, keg: other, events, visited, surfaceChanges });
  }
  return surfaceChanges;
}

/**
 * Pushes the target one tile away from the attacker with tactical collision, wall-crush, cliff-drop & keg physics. In a tale it
 * may slide on, fall deeper or pass the push on, see getPushPlan().
 */
function knockBack(grid, units, attacker, target, events, kegVisited, surfaceChanges) {
  const direction = { dx: Math.sign(target.gx - attacker.gx), dz: Math.sign(target.gz - attacker.gz) };
  const context = { grid, units, events, kegVisited, surfaceChanges };
  if (!grid.tale) pushOneTile(context, target, direction);
  else pushOn(context, target, direction, getPushPlan(grid, attacker));
}

/** A push in a tale: tile by tile, each one checked anew, until something stops the target. */
function pushOn(context, target, direction, plan) {
  const { grid, events } = context;
  let slide = null; // one event for the whole way
  for (let tile = 0; tile < plan.tiles; tile++) {
    if (tile > 0 && !spendFollowUp(grid)) return;
    const known = events.length;
    const step = pushOneTile(context, target, direction, tile === 0 ? plan.extraDrop : 0);
    if (step.bumped?.alive && plan.passesOn && !plan.pushed.has(step.bumped.id) && spendFollowUp(grid)) {
      plan.pushed.add(target.id).add(step.bumped.id);
      pushOn(context, step.bumped, direction, plan);
    }
    if (!step.hasMoved) return;
    if (slide) {
      slide.to = events[known].to;
      events.splice(known, 1);
    } else {
      slide = events[known];
    }
    if (!target.alive) return;
  }
}

/** Returns { hasMoved, bumped }: whether the target stands on the next tile now, and whom it ran into. */
function pushOneTile({ grid, units, events, kegVisited, surfaceChanges }, target, { dx, dz }, extraDrop = 0) {
  if (!target.alive || target.supportId === 'iron_will') return { hasMoved: false };
  const from = { gx: target.gx, gz: target.gz };
  if (dx === 0 && dz === 0) return { hasMoved: false };
  const to = { gx: from.gx + dx, gz: from.gz + dz };
  const fromCell = grid.getCell(from.gx, from.gz);
  const toCell = grid.getCell(to.gx, to.gz);
  const limit = (unit, amount) => (grid.tale ? limitShare(unit, amount) : amount);

  // Case 1: Knocked into an intact Explosive Aether Keg -> detonate immediately!
  const keg = getObjectAt(grid, to.gx, to.gz, 'keg');
  if (keg) {
    detonateKeg({ grid, units, keg, events, visited: kegVisited, surfaceChanges });
    return { hasMoved: false };
  }

  // Case 2: Knocked into another alive unit -> collision crush damage to BOTH!
  const bumped = getUnitAt(units, to.gx, to.gz);
  if (bumped) {
    const targetCrush = limit(target, Math.max(10, Math.round(target.stats.maxHp * 0.14)));
    const bumpedCrush = limit(bumped, Math.max(10, Math.round(bumped.stats.maxHp * 0.14)));
    hurtOnTop(grid, units, target, targetCrush, { source: 'crush', tags: ['💥 COLLISION'] }, events);
    if (bumped.alive) hurtOnTop(grid, units, bumped, bumpedCrush, { source: 'crush', tags: ['💥 COLLISION'] }, events);
    return { hasMoved: false, bumped };
  }

  // Case 3: Knocked against a blocked tile, wall, void/water edge, or high ledge -> wall crush!
  const isHighLedge = !!toCell && !!fromCell && toCell.h > fromCell.h + 1;
  if (!grid.isWalkable(to.gx, to.gz) || isHighLedge) {
    const wallCrush = limit(target, Math.max(10, Math.round(target.stats.maxHp * 0.14)));
    hurtOnTop(grid, units, target, wallCrush, { source: 'crush', tags: ['💥 WALL CRUSH'] }, events);
    return { hasMoved: false };
  }

  // Case 4: Clean push onto `to` -> check cliff drop fall damage & burning tile scorch!
  Object.assign(target, to);
  events.push({ type: 'knockback', unit: target, from, to });
  const drop = (fromCell?.h ?? 0) - (toCell?.h ?? 0) + extraDrop;
  if (drop >= 2) {
    const fallDmg = limit(target, Math.max(12, Math.round(target.stats.maxHp * 0.12 * (drop - 1))));
    hurtOnTop(grid, units, target, fallDmg, { source: 'fall', tags: ['⬇ CLIFF DROP'] }, events);
  }
  if (target.alive) {
    applyStepSurface(grid, target, units, events);
  }
  return { hasMoved: true };
}

/** Transforms affected tiles' elemental surfaces on `grid.surfaces` without polluting `events`. */
function applySkillSurfaces(grid, units, attacker, skill, gx, gz, surfaceChanges) {
  if (!(grid?.surfaces instanceof Map) || skill.target !== 'enemy') return;
  const element = getSkillElement(skill);
  if (element !== 'fire' && element !== 'frost' && element !== 'water') return;
  const coords = getSkillAffectedCoords(attacker, skill, gx, gz);
  for (const [x, z] of coords) {
    const cell = grid.getCell(x, z);
    if (!cell || cell.blocked) continue;
    const key = tileKey(x, z);
    if (element === 'fire') {
      if (cell.t === 'water') {
        if (grid.surfaces.get(key)?.kind === 'frozen' && !getUnitAt(units, x, z)) {
          grid.surfaces.delete(key);
          surfaceChanges.push({ gx: x, gz: z, kind: null, turns: 0 });
        }
      } else if (grid.isWalkable(x, z)) {
        const turns = grid.weather === 'rain' ? 1 : SURFACE_META.burning.turns;
        grid.surfaces.set(key, { kind: 'burning', turns });
        surfaceChanges.push({ gx: x, gz: z, kind: 'burning', turns });
      }
    } else if (element === 'frost') {
      if (cell.t === 'water' || grid.isWalkable(x, z)) {
        const turns = SURFACE_META.frozen.turns;
        grid.surfaces.set(key, { kind: 'frozen', turns });
        surfaceChanges.push({ gx: x, gz: z, kind: 'frozen', turns });
      }
    } else if (element === 'water') {
      if (cell.t !== 'water' && grid.isWalkable(x, z)) {
        const turns = SURFACE_META.wet.turns;
        grid.surfaces.set(key, { kind: 'wet', turns });
        surfaceChanges.push({ gx: x, gz: z, kind: 'wet', turns });
      }
    }
  }
}

/**
 * Pays for and applies a skill aimed at (gx, gz). Returns { events, exp } (plus surfaceChanges when tiles change).
 * Targets and numbers are settled before the first hit: everyone takes what the forecast showed, and nobody is
 * hit twice after being pushed into another affected tile.
 */
export function resolveSkill({ grid, units, attacker, skill, gx, gz, rng = Math.random }) {
  if (!attacker.alive) return { events: [], exp: 0 };
  const hits = getSkillTargets(units, attacker, skill, gx, gz).map(({ unit, isSplash }) => ({
    target: unit,
    outcome: computeCombatOutcome(grid, units, attacker, skill, unit, { isSplash }),
  }));
  attacker.mp = Math.max(0, attacker.mp - skill.mpCost);
  attacker.acted = true;
  if (skill.isBorrowed) attacker.borrowed = null;
  if (grid.tale) beginStrike(grid);

  const events = [];
  const surfaceChanges = [];
  const kegVisited = new Set();

  if (skill.allySplashHeal) {
    for (const [dx, dz] of SQUARE_AROUND) {
      const ally = getUnitAt(units, attacker.gx + dx, attacker.gz + dz);
      if (ally && ally.team === attacker.team && ally.hp < ally.stats.maxHp) {
        events.push(heal(ally, skill.allySplashHeal, 'splash'));
      }
    }
  }
  if (skill.selfBuff === 'aegis') {
    attacker.statuses.aegis = STATUS_TURNS;
    events.push({ type: 'buff', unit: attacker, status: 'aegis' });
  }
  const exp =
    skill.target === 'ally'
      ? supportAllies(attacker, skill, hits, events)
      : strikeFoes({ grid, units, attacker, skill, rng, kegVisited, surfaceChanges }, hits, events);

  if (skill.target === 'enemy') {
    for (const [tx, tz] of getSkillAffectedCoords(attacker, skill, gx, gz)) {
      const keg = getObjectAt(grid, tx, tz, 'keg');
      if (keg) detonateKeg({ grid, units, keg, events, visited: kegVisited, surfaceChanges });
    }
    applySkillSurfaces(grid, units, attacker, skill, gx, gz, surfaceChanges);
  }
  if (grid.tale) {
    if (skill.target === 'ally') afterSupport({ grid, units, hits, events });
    settleFalls({ grid, units, events });
  }

  const cappedExp = Math.min(MAX_ACTION_EXP, exp);
  return surfaceChanges.length > 0 ? { events, exp: cappedExp, surfaceChanges } : { events, exp: cappedExp };
}

/** Heals, cleanses and wards. Returns the EXP: nothing when nobody needed any of it. */
function supportAllies(attacker, skill, hits, events) {
  let helped = false;
  for (const { target, outcome } of hits) {
    const { stats, statuses } = target;
    const event = heal(target, outcome.amount, 'skill');
    if (skill.cleanse && AILMENTS.some((status) => statuses[status] > 0)) {
      AILMENTS.forEach((status) => (statuses[status] = 0));
      event.cleansed = true;
    }
    if (skill.grantBuff === 'aegis' && statuses.aegis < STATUS_TURNS) {
      statuses.aegis = STATUS_TURNS;
      event.buff = 'aegis';
    }
    let taunted = false;
    if (skill.grantTaunt && statuses.taunt < STATUS_TURNS) {
      statuses.taunt = STATUS_TURNS;
      taunted = true;
    }
    if (skill.grantCt && target.alive) {
      target.ct = Math.min(TURN_CT - 2, target.ct + skill.grantCt);
      event.ct = skill.grantCt;
    }
    helped ||= event.amount > 0 || !!event.cleansed || !!event.buff || taunted || !!event.ct;
    if (hasPassive(attacker, 'lantern_grace') && target.mp < stats.maxMp) {
      event.mp = Math.min(LANTERN_MP, stats.maxMp - target.mp);
      target.mp += event.mp;
    }
    if (event.amount > 0 || event.cleansed || event.mp || (event.ct && !taunted && !event.buff)) {
      events.push(event);
    } else {
      if (event.buff) events.push({ type: 'buff', unit: target, status: event.buff });
      if (taunted) events.push({ type: 'buff', unit: target, status: 'taunt', ...(event.ct ? { ct: event.ct } : {}) });
    }
    if (taunted && (event.amount > 0 || event.cleansed || event.mp)) {
      events.push({ type: 'buff', unit: target, status: 'taunt', ...(event.ct ? { ct: event.ct } : {}) });
    }
    if (attacker.heroId && target.heroId && attacker.heroId !== target.heroId) {
      events.push({ type: 'bond', unit: target, a: attacker.heroId, b: target.heroId, amount: 2 });
    }
  }
  return helped ? SUPPORT_EXP : 0;
}

/** Gold a hero's hit takes from the foe. Enemies never rob the company. */
function getStolenGold(attacker, skill, killed) {
  if (attacker.team !== 'player') return 0;
  const fortune = hasPassive(attacker, 'sky_pirate_fortune') ? (killed ? 18 : 8) : 0;
  const auraGold = attacker.captainAura?.hitGold || 0;
  return fortune + (skill.stealGold || 0) + auraGold;
}

/** Rolls and applies every hit, then what follows from the whole attack. Returns the EXP. */
function strikeFoes({ grid, units, attacker, skill, rng, kegVisited = new Set(), surfaceChanges = [] }, hits, events) {
  let exp = 0;
  let dealt = 0;
  const arcedUnits = new Set();
  attacker.vengeanceBuff = false; // spent on this strike

  for (const { target, outcome } of hits) {
    const crit = rng() * 100 < outcome.critChance;
    const before = target.hp;
    const hit = damage(target, crit ? Math.round(outcome.amount * CRIT_MULT) : outcome.amount, {
      crit,
      tags: outcome.tags,
    });
    events.push(hit);
    dealt += before - target.hp;
    exp += scaleActionExp(hit.killed ? KILL_EXP : HIT_EXP, attacker.level, target.level);
    const loot = getStolenGold(attacker, skill, hit.killed);
    if (loot > 0) events.push({ type: 'steal', unit: target, amount: loot });
    target.statuses.marked = 0; // spent by this hit
    if (skill.inflict && target.alive) events.push(inflict(target, skill.inflict));
    else if (attacker.effects?.burnChance && target.alive && rng() < attacker.effects.burnChance) {
      events.push(inflict(target, 'burn'));
    }
    const totalDelay = (skill.delayCt || 0) + (!skill.aoe ? attacker.effects?.bonusDelayCt || 0 : 0);
    const ctBefore = target.ct;
    if (totalDelay > 0) delay(target, totalDelay);
    if (grid.tale) afterHit({ grid, units, attacker, target, skill, hit, before, ctBefore, events });

    if (crit && hasPassive(attacker, 'corsair_gambit')) {
      attacker.mp = Math.min(attacker.stats.maxMp, attacker.mp + GAMBIT_MP);
      attacker.ct = Math.min(TURN_CT - 5, attacker.ct + GAMBIT_CT);
      events.push({
        type: 'passive',
        unit: attacker,
        tag: '✦ CORSAIR GAMBIT',
        text: `+${GAMBIT_MP} MP · +${GAMBIT_CT} CT`,
      });
    }

    // Chain Lightning arc to 1 adjacent foe (or up to 2 adjacent/wet foes in storm rain or when target is soaked)!
    if ((skill.chainLightning || (!skill.aoe && attacker.effects?.chainLightning)) && dealt > 0) {
      const isConductive =
        grid?.weather === 'rain' || grid?.surfaces?.get(tileKey(target.gx, target.gz))?.kind === 'wet';
      const maxArcs = isConductive ? 2 : 1;
      const arcCandidates = units
        .filter(
          (u) =>
            u.alive &&
            u.team === target.team &&
            u.id !== target.id &&
            !hits.some((h) => h.target.id === u.id) &&
            !arcedUnits.has(u.id) &&
            (getDistance(u, target) === 1 ||
              (isConductive &&
                getDistance(u, target) <= 2 &&
                grid?.surfaces?.get(tileKey(u.gx, u.gz))?.kind === 'wet'))
        )
        .sort((a, b) => getDistance(a, target) - getDistance(b, target));
      let arcCount = 0;
      for (const arcTarget of arcCandidates) {
        if (arcCount >= maxArcs) break;
        if (!arcTarget.alive || arcedUnits.has(arcTarget.id)) continue;
        arcedUnits.add(arcTarget.id);
        arcCount += 1;
        const arcDmg = Math.max(6, Math.round(hit.amount * 0.3));
        const arcHit = damage(arcTarget, arcDmg, {
          tags: [isConductive ? '⚡ ELECTRO-ARC' : '⚡ CHAIN ARC'],
          source: 'chain',
        });
        events.push(arcHit);
        if (arcHit.killed) exp += scaleActionExp(KILL_EXP, attacker.level, arcTarget.level);
        enterDuePhases(grid, units, arcTarget, events);
      }
    }

    // Trigger defender's Reaction Skill if they survived!
    if (target.alive && target.reactionId && attacker.alive) {
      triggerReaction({ grid, units, defender: target, attacker, skill, events });
    }
  }

  // Hero Bond growth + Bond Rank A Chain Assist follow-up strike!
  if (attacker.heroId && hits.length > 0) {
    const adjacentAllies = units.filter(
      (ally) => ally.alive && ally.team === attacker.team && ally.heroId && ally.id !== attacker.id && areBeside(grid, attacker, ally)
    );
    for (const ally of adjacentAllies) {
      events.push({ type: 'bond', unit: ally, a: attacker.heroId, b: ally.heroId, amount: 1 });
    }
    const primary = hits[0]?.target;
    if (!skill.aoe && primary?.alive && !isPhaseDue(primary, primary.hp)) {
      const chainAlly = adjacentAllies.find((ally) => attacker.bonds?.[ally.heroId] === 'A');
      let helpers = chainAlly ? [{ ally: chainAlly, share: 1 }] : [];
      if (grid.tale) helpers = getHelpers(grid, adjacentAllies, chainAlly);
      for (const { ally, share } of helpers) {
        if (!primary.alive || isPhaseDue(primary, primary.hp)) break;
        const assistDmg = Math.max(6, Math.round((ally.stats.atk * 0.45 + ally.stats.mag * 0.15) * share));
        const assistHit = damage(primary, assistDmg, { tags: ['♥ CHAIN ASSIST'], source: 'assist' });
        events.push({ ...assistHit, type: 'assist', ally });
        if (assistHit.killed) exp += scaleActionExp(KILL_EXP, attacker.level, primary.level);
      }
    }
  }

  if (skill.knockback) {
    // The farthest foe moves first and so makes room for the one in front of it.
    const pushed = hits.map((hit) => hit.target).filter((target) => target.alive);
    pushed.sort((a, b) => getDistance(attacker, b) - getDistance(attacker, a));
    for (const target of pushed) {
      knockBack(grid, units, attacker, target, events, kegVisited, surfaceChanges);
    }
  }
  const totalDrain =
    (skill.drain || 0) +
    (attacker.effects?.lifeDrain || 0) +
    (attacker.supportId === 'vampiric_edge' && skill.scale === 'atk' ? 0.2 : 0);
  if (totalDrain > 0 && dealt > 0 && attacker.alive) {
    const event = heal(attacker, Math.round(dealt * Math.min(0.85, totalDrain)), 'drain');
    if (event.amount > 0) events.push(event);
  }
  const mpFromHit = (skill.mpCost === 0 && !skill.wasArt ? BASIC_HIT_MP : 0) + (attacker.effects?.hitMp || 0);
  if (mpFromHit > 0 && hits.length > 0 && attacker.alive && attacker.mp < attacker.stats.maxMp) {
    const mpGain = Math.min(mpFromHit, attacker.stats.maxMp - attacker.mp);
    if (mpGain > 0) {
      attacker.mp += mpGain;
      events.push({ type: 'mp', unit: attacker, amount: mpGain, source: 'basic' });
    }
  }
  if (grid.tale) afterStrike({ grid, attacker, events });
  for (const { target } of hits) enterDuePhases(grid, units, target, events);
  return exp;
}

/** Shared Squad Valor earned by a player's skill resolution (pure helper; keeps resolveSkill events lean). */
export function getValorGainFromEvents(attacker, events) {
  if (!attacker || attacker.team !== 'player' || !Array.isArray(events)) return 0;
  let gain = 0;
  let supported = false;
  for (const ev of events) {
    if (ev.type === 'damage' && ev.source === 'skill') {
      gain += (ev.killed ? 14 : 8) + (ev.crit ? 6 : 0) + (hasPassive(attacker, 'wild_shuffle') ? 6 : 0);
    } else if (ev.type === 'assist') {
      gain += 6;
    } else if ((ev.type === 'heal' && ev.source === 'skill') || ev.type === 'buff') {
      supported = true;
    }
  }
  if (gain === 0 && supported) gain = 8;
  const mult = (attacker.captainAura?.valorMult || 1) * (1 + (attacker.effects?.valorBonus || 0));
  return Math.round(gain * mult);
}

function triggerReaction({ grid, units, defender, attacker, skill, events }) {
  const dist = getDistance(defender, attacker);
  switch (defender.reactionId) {
    case 'counter_strike':
      if (dist === 1) {
        const basic = SKILLS[defender.basicSkill] || SKILLS.basic_melee;
        const out = computeCombatOutcome(grid, units, defender, basic, attacker);
        const dmg = Math.max(5, Math.round(out.amount * 0.65));
        const counter = damage(attacker, dmg, { tags: ['⚔ COUNTER'], source: 'reaction' });
        events.push({ ...counter, type: 'reaction', reactionId: 'counter_strike', actor: defender });
        enterDuePhases(grid, units, attacker, events);
      }
      break;
    case 'wild_draw':
      if (dist <= 2) {
        const dmg = Math.max(5, Math.round(Math.max(defender.stats.mag, defender.stats.atk) * 0.72));
        const counter = damage(attacker, dmg, { tags: ['🃏 TRUMP COUNTER'], source: 'reaction' });
        events.push({ ...counter, type: 'reaction', reactionId: 'wild_draw', actor: defender });
        if (attacker.alive) events.push(inflict(attacker, 'marked'));
        enterDuePhases(grid, units, attacker, events);
      }
      break;
    case 'wind_step':
      defender.ct = Math.min(TURN_CT - 2, defender.ct + 15);
      events.push({ type: 'passive', unit: defender, tag: '🍃 WIND-STEP', text: '+15 CT' });
      break;
    case 'arcane_ward': {
      const gain = Math.min(6, defender.stats.maxMp - defender.mp);
      if (gain > 0) {
        defender.mp += gain;
        events.push({ type: 'mp', unit: defender, amount: gain, source: 'ward' });
      }
      break;
    }
    case 'vengeance_ct':
      defender.ct = Math.min(TURN_CT - 2, defender.ct + 24);
      defender.vengeanceBuff = true;
      events.push({ type: 'passive', unit: defender, tag: '🔥 VENGEANCE', text: '+24 CT · +15% NEXT' });
      break;
    case 'sanctuary_pulse':
      for (const [dx, dz] of ORTHOGONAL) {
        const ally = getUnitAt(units, defender.gx + dx, defender.gz + dz);
        if (ally && ally.team === defender.team && ally.hp < ally.stats.maxHp) {
          events.push(heal(ally, 10, 'splash'));
        }
      }
      break;
    default:
  }
}

// ---------------------------------------------------------------------------
// Tactical Battle Pouch Consumables & Shared Valor Orders
// ---------------------------------------------------------------------------
export function computeConsumableTiles(grid, units, actor, consumableId) {
  const item = CONSUMABLES[consumableId];
  const tiles = new Set();
  if (!item || !actor?.alive) return tiles;
  for (let gz = 0; gz < grid.d; gz++) {
    for (let gx = 0; gx < grid.w; gx++) {
      if (getDistance(actor, { gx, gz }) > item.maxRange || !grid.isWalkable(gx, gz)) continue;
      const occupier = getUnitAt(units, gx, gz);
      const aliveAlly = occupier && occupier.team === actor.team ? occupier : null;
      const fallenAlly =
        item.revive && !occupier
          ? units.find((u) => !u.alive && u.team === actor.team && u.gx === gx && u.gz === gz)
          : null;
      if (aliveAlly || fallenAlly) tiles.add(tileKey(gx, gz));
    }
  }
  return tiles;
}

/** `grid` is only needed in a tale, where a thing from the pouch may be enough for several. */
export function resolveConsumable({ grid = null, units, actor, consumableId, gx, gz }) {
  const item = CONSUMABLES[consumableId];
  if (!item || !actor?.alive) return { ok: false, events: [] };
  const occupier = getUnitAt(units, gx, gz);
  const aliveAlly = occupier && occupier.team === actor.team ? occupier : null;
  const fallenAlly =
    item.revive && !occupier
      ? units.find((u) => !u.alive && u.team === actor.team && u.gx === gx && u.gz === gz)
      : null;
  const target = aliveAlly || fallenAlly;
  if (!target) return { ok: false, events: [] };

  actor.acted = true;
  const events = [];
  if (!target.alive && item.revive) {
    target.alive = true;
    target.hp = Math.max(1, Math.round(target.stats.maxHp * 0.55));
    target.mp = Math.min(target.stats.maxMp, Math.max(target.mp, Math.round(target.stats.maxMp * 0.3)));
    target.ct = 30;
    target.statuses = { marked: 0, aegis: 1, burn: 0, chill: 0, taunt: 0 };
    events.push({ type: 'revive', unit: target, hp: target.hp, mp: target.mp });
    return { ok: true, events };
  }
  useItem(item, target, events);
  if (grid?.tale) getItemNeighbors(grid, units, target).forEach((unit) => useItem(item, unit, events));
  return { ok: true, events };
}

/** What a thing from the pouch does for somebody who stands. */
function useItem(item, target, events) {
  let healEv = null;
  if (item.healHp) {
    healEv = heal(target, item.healHp, 'item');
    events.push(healEv);
  }
  if (item.cleanse && AILMENTS.some((s) => target.statuses[s] > 0)) {
    AILMENTS.forEach((s) => (target.statuses[s] = 0));
    if (healEv) healEv.cleansed = true;
    else events.push({ type: 'heal', unit: target, amount: 0, cleansed: true, source: 'item' });
  }
  if (item.grantBuff === 'aegis') {
    target.statuses.aegis = STATUS_TURNS;
    if (healEv) healEv.buff = 'aegis';
    else events.push({ type: 'heal', unit: target, amount: 0, buff: 'aegis', source: 'item' });
  }
  if (item.restoreMp) {
    const gain = Math.min(item.restoreMp, target.stats.maxMp - target.mp);
    target.mp += gain;
    if (gain > 0) events.push({ type: 'mp', unit: target, amount: gain, source: 'item' });
  }
  if (item.grantCt) {
    target.ct = Math.min(TURN_CT - 2, target.ct + item.grantCt);
    events.push({ type: 'passive', unit: target, tag: `${item.icon} ${item.name.toUpperCase()}`, text: `+${item.grantCt} CT` });
  }
}

/** An order with the price it has in this battle. */
export function getValorOrder(orderId, grid = null) {
  const order = VALOR_ORDERS[orderId];
  return order && grid?.tale ? adjustOrder(grid, order) : order;
}

export function resolveValorOrder({ grid, units, activeUnit, orderId }) {
  const order = getValorOrder(orderId, grid);
  if (!order || !activeUnit?.alive) return { ok: false, cost: 0, events: [] };
  const events = [];
  const heroes = units.filter((u) => u.alive && u.team === 'player');
  const foes = units.filter((u) => u.alive && u.team === 'enemy');

  if (orderId === 'second_wind') {
    activeUnit.ct = Math.min(TURN_CT + 20, activeUnit.ct + TURN_CT);
    const mpGain = Math.min(12, activeUnit.stats.maxMp - activeUnit.mp);
    activeUnit.mp += mpGain;
    events.push({ type: 'passive', unit: activeUnit, tag: '⚡ SECOND WIND', text: `EXTRA TURN · +${mpGain} MP` });
  } else if (orderId === 'formation_rally') {
    for (const h of heroes) {
      const ev = heal(h, 32, 'valor');
      AILMENTS.forEach((s) => (h.statuses[s] = 0));
      h.statuses.aegis = STATUS_TURNS;
      h.ct = Math.min(TURN_CT - 2, h.ct + 20);
      ev.buff = 'aegis';
      ev.cleansed = true;
      events.push(ev);
    }
  } else if (orderId === 'sovereign_union') {
    if (order.heals !== false) {
      for (const h of heroes) events.push(heal(h, 35, 'valor'));
    }
    const powerBase = heroes.reduce((sum, h) => sum + Math.max(h.stats.atk, h.stats.mag), 0) / Math.max(1, heroes.length);
    const unionDmg = Math.max(26, Math.round(powerBase * 1.45));
    for (const foe of foes) {
      const hit = damage(foe, unionDmg, { crit: true, tags: ['☀ SOVEREIGN UNION'], source: 'valor' });
      events.push(hit);
      enterDuePhases(grid, units, foe, events);
    }
  }
  if (grid?.tale) {
    beginStrike(grid);
    settleFalls({ grid, units, events });
  }
  return { ok: true, cost: order.cost, events };
}

// ---------------------------------------------------------------------------
// Boss phases
// ---------------------------------------------------------------------------
/** Whether the unit would be in its next phase with this much HP. */
function isPhaseDue(unit, hp) {
  const phase = unit.phases[unit.phaseIndex];
  return !!phase && !isAtTable(unit) && hp < phase.hpBelow * unit.stats.maxHp;
}

/** The HP a blow leaves a unit whose next phase it reaches, 0 when there is none to come. */
function getPhaseLine(unit) {
  const phase = isAtTable(unit) ? null : unit.phases[unit.phaseIndex];
  return phase ? Math.max(0, Math.ceil(phase.hpBelow * unit.stats.maxHp) - 1) : 0;
}

/**
 * Starts the phase the unit has been beaten down to: new stats, new skills, the help it calls, and the next turn. That
 * turn is not a gift, it only comes early. Who enters a phase in the middle of his own turn, by a burn or a
 * counter-strike, has to be content with that one, and a phase that `waits` comes without it (the gentle winds of a voyage).
 */
function enterDuePhases(grid, units, unit, events) {
  while (unit.alive && isPhaseDue(unit, unit.hp)) {
    const phase = unit.phases[unit.phaseIndex];
    unit.phaseIndex += 1;
    for (const [stat, gain] of Object.entries(phase.stats || {})) unit.stats[stat] += gain;
    if (phase.skills) unit.skills = [...phase.skills];
    if (!unit.onTurn && !phase.waits) unit.actsNext = true;
    events.push({ type: 'phase', unit, phase });
    if (phase.trick) playTrick({ grid, units, unit, phase, events });
    for (const spawn of phase.summon || []) {
      const tile = findFreeTile(grid, units, spawn);
      if (!tile) continue; // not a single free tile left
      const summoned = createEnemyUnit({ ...spawn, ...tile }, units.length, unit.extraLevels, unit.difficulty);
      units.push(summoned);
      if (grid.tale) welcomeSummoned(grid, summoned);
      events.push({ type: 'summon', unit: summoned });
    }
  }
}

/** The free tile nearest to the wanted one, or null on a full map. */
export function findFreeTile(grid, units, wanted) {
  let nearest = null;
  for (let gz = 0; gz < grid.d; gz++) {
    for (let gx = 0; gx < grid.w; gx++) {
      if (nearest && getDistance({ gx, gz }, wanted) >= getDistance(nearest, wanted)) continue;
      if (grid.isWalkable(gx, gz) && !getUnitAt(units, gx, gz)) nearest = { gx, gz };
    }
  }
  return nearest;
}

lendRules(
  Object.freeze({
    STATUS_TURNS,
    TURN_CT,
    createEnemyUnit,
    createGrid,
    damage,
    delay,
    enterDuePhases,
    explorePaths,
    findFreeTile,
    getDistance,
    getUnitAt,
    heal,
    hurtOnTop,
    inflict,
    parseTileKey,
    tileKey,
  })
);
