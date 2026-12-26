// Campaign battles with fixed dice, written down line by line. The recordings beside this file were made by a tree without
// the voyage, once its balance was settled; tests/voyage-campaign-unchanged.test.mjs plays the same battles again and compares.
//
// Enemies are led by the real planner. The heroes are led by a simple player who rotates through everything the rules
// offer (arts, orders, the pouch, chests, kegs) rather than playing well, so that every branch is walked. The turn
// follows game.js: clock, ground, upkeep, walk, chest, scorched feet, blow, focus.
//
// When a campaign battle is changed ON PURPOSE (new numbers in roster.js, a new map), record anew:
//   node tests/fixtures/campaign-battles/record.mjs

import { planEnemyTurn } from '../../../src/battle/ai.js';
import * as rules from '../../../src/battle/rules.js';
import { CHAPTERS } from '../../../src/data/chapters.js';
import { CONSUMABLES } from '../../../src/data/runes.js';
import { CAPTAIN_AURAS } from '../../../src/data/skillTrees.js';
import { CampaignState } from '../../../src/state.js';
import { createRng } from '../../helpers/battle.mjs';
import { installStorage } from '../../helpers/browserless.mjs';

const { tileKey } = rules;

/** How the heroes are equipped for a recording: between them they carry every reaction, support and rune effect. */
const LOADOUTS = {
  tala: { reactionId: 'counter_strike', supportId: 'high_ground_mastery', skillRanks: { haribon_dive: 2 }, effects: { highGroundBonus: 0.08 } },
  kaelen: { reactionId: 'vengeance_ct', supportId: 'keen_sight', skillRanks: { concussion_shot: 3 }, effects: { burnChance: 0.3 } },
  astrid: { reactionId: 'sanctuary_pulse', supportId: 'iron_will', effects: { startAegis: true, turnHpRegen: 3 } },
  lucian: { reactionId: 'counter_strike', supportId: 'vampiric_edge', skillRanks: { sky_jump: 2 }, effects: { bossSlayer: 0.1, pierceBonus: 0.1 } },
  elowen: { reactionId: 'arcane_ward', supportId: 'mp_saver', effects: { healMult: 0.15, turnMpRegen: 1 } },
  corvus: { reactionId: 'arcane_ward', supportId: 'tactician_poise', skillRanks: { frost_bind: 2 }, effects: { statusSlayer: 0.15, hitMp: 2 } },
  vaan: { reactionId: 'wild_draw', supportId: 'swift_stride', effects: { chainLightning: true, bonusDelayCt: 10 } },
  dorian: { reactionId: 'wind_step', supportId: null, effects: { lifeDrain: 0.1, dmgReduce: 0.1, startCt: 10, burnImmune: true, chillImmune: true } },
};
const BONDS = { 'tala+kaelen': 'A', 'astrid+tala': 'B', 'lucian+elowen': 'A', 'corvus+elowen': 'C', 'vaan+dorian': 'A' };

const PUSHERS = ['concussion_shot', 'valerius_judgment', 'shield_bash', 'heavenfall_lance'];
const THUNDER = ['storm_sigil', 'heavenfall_lance', 'gale_vault'];

/**
 * One entry per recorded battle. `weather` replaces that of the map, `plain` leaves out the special gear, `arts`
 * gives everybody the same arts and plenty of MP for them.
 */
export const RECORDED_BATTLES = [
  { file: 'chapter-01', chapter: 1, party: ['tala', 'kaelen', 'astrid', 'vaan'], captain: 'tala', level: 2, plain: true, seed: 101 },
  { file: 'chapter-02', chapter: 2, party: ['kaelen', 'tala', 'astrid', 'lucian', 'elowen'], captain: 'kaelen', level: 4, seed: 102 },
  { file: 'chapter-03', chapter: 3, party: ['astrid', 'corvus', 'elowen', 'tala', 'dorian'], captain: 'astrid', level: 6, seed: 103 },
  { file: 'chapter-04-rain', chapter: 4, party: ['vaan', 'dorian', 'corvus', 'elowen'], captain: 'vaan', level: 7, weather: 'rain', seed: 104 },
  { file: 'chapter-05-ashfall', chapter: 5, party: ['lucian', 'kaelen', 'corvus', 'astrid'], captain: 'lucian', level: 8, weather: 'ashfall', seed: 105 },
  { file: 'chapter-06-eclipse', chapter: 6, party: ['corvus', 'elowen', 'tala', 'lucian', 'vaan'], captain: 'corvus', level: 9, weather: 'eclipse', seed: 106 },
  { file: 'chapter-07-gale', chapter: 7, party: ['elowen', 'tala', 'kaelen', 'dorian', 'astrid'], captain: 'elowen', level: 10, weather: 'gale', seed: 107 },
  { file: 'chapter-08-pushing', chapter: 8, party: ['tala', 'kaelen', 'lucian', 'vaan', 'corvus'], captain: 'tala', level: 9, arts: PUSHERS, seed: 108 },
  { file: 'chapter-02-pushing', chapter: 2, party: ['kaelen', 'tala', 'vaan', 'lucian', 'dorian'], captain: 'vaan', level: 3, arts: PUSHERS, extraLevels: 4, seed: 112 },
  { file: 'chapter-09-thunder', chapter: 9, party: ['corvus', 'tala', 'dorian', 'lucian', 'kaelen'], captain: 'corvus', level: 12, arts: THUNDER, weather: 'rain', seed: 409 },
  { file: 'chapter-10-veteran', chapter: 10, party: ['dorian', 'vaan', 'lucian', 'corvus', 'elowen'], captain: 'dorian', level: 14, extraLevels: 3, seed: 110 },
];

const MAX_TURNS = 110;

// ---------------------------------------------------------------------------
// The cast
// ---------------------------------------------------------------------------
function createHeroes({ chapter, party, captain, level, plain, arts }) {
  installStorage();
  const campaign = new CampaignState();
  const { heroSpawns } = CHAPTERS.find(({ id }) => id === chapter);
  const spawns = [...heroSpawns];
  return party.map((id) => {
    const own = spawns.findIndex((spawn) => spawn.id === id);
    const [{ gx, gz }] = spawns.splice(Math.max(0, own), 1);
    campaign.heroes[id].level = level;
    const bonds = {};
    for (const [pair, rank] of Object.entries(BONDS)) {
      const [a, b] = pair.split('+');
      if (a === id) bonds[b] = rank;
      if (b === id) bonds[a] = rank;
    }
    let loadout = plain ? campaign.getHeroBattleLoadout(id) : LOADOUTS[id];
    if (arts) loadout = { ...loadout, skills: arts, effects: { ...loadout.effects, turnMpRegen: 9 } };
    return rules.createHeroUnit(id, {
      level,
      stats: campaign.getHeroComputedStats(id).total,
      gx,
      gz,
      bonds,
      loadout,
      captainAura: CAPTAIN_AURAS[captain],
    });
  });
}

// ---------------------------------------------------------------------------
// The simple player
// ---------------------------------------------------------------------------
/** The first art of a list that starts one further each turn, from the tile where it does most. */
function planHeroTurn({ grid, units, unit, turn }) {
  const usable = rules.getUsableSkills(unit, grid);
  const skills = usable.map((_, i) => usable[(i + turn) % usable.length]);
  const paths = [[{ gx: unit.gx, gz: unit.gz }], ...rules.computeReachable(grid, units, unit).values()];
  for (const skill of skills) {
    let best = null;
    for (const path of paths) {
      const ghost = { ...unit, ...path.at(-1), tilesMovedThisTurn: path.length - 1 };
      const cast = units.map((u) => (u.id === unit.id ? ghost : u));
      for (const key of rules.computeSkillTiles(grid, ghost, skill)) {
        const [tx, tz] = rules.parseTileKey(key);
        let value = 0;
        for (const { unit: target, isSplash } of rules.getSkillTargets(cast, ghost, skill, tx, tz)) {
          const { amount } = rules.computeCombatOutcome(grid, cast, ghost, skill, target, { isSplash });
          value += skill.target === 'ally' ? Math.min(amount, target.stats.maxHp - target.hp) : amount;
        }
        if (skill.target === 'enemy' && rules.getObjectAt(grid, tx, tz, 'keg')) value += 15;
        if (value > (best?.value ?? 0)) best = { path, skill, tx, tz, value };
      }
    }
    if (best) return best;
  }
  const foes = units.filter((u) => u.alive && u.team !== unit.team);
  const chests = (grid.objects || []).filter((obj) => obj.kind === 'chest' && obj.intact);
  const goals = turn % 3 === 0 && chests.length > 0 ? chests : foes;
  const getWay = (path) => Math.min(...goals.map((goal) => rules.getDistance(goal, path.at(-1))));
  const path = paths.reduce((nearest, other) => (getWay(other) < getWay(nearest) ? other : nearest));
  return { path };
}

/** An order as soon as there is Valor for it, dearest first; Second Wind only every other time. */
function pickOrder(valor, turn) {
  if (valor >= 100) return ['sovereign_union', 100];
  if (valor >= 60 && turn % 4 === 1) return ['formation_rally', 60];
  if (valor >= 40 && turn % 5 === 2) return ['second_wind', 40];
  return null;
}

/** Something from the pouch for whoever within reach needs it, or null. */
function pickItem(grid, units, unit, pouch) {
  const tilesOf = (id) => rules.computeConsumableTiles(grid, units, unit, id);
  for (const id of Object.keys(pouch)) {
    if (pouch[id] <= 0) continue;
    const isWanted = (u) => {
      if (CONSUMABLES[id].revive) return !u.alive;
      if (!u.alive) return false;
      return CONSUMABLES[id].healHp ? u.hp < u.stats.maxHp * 0.45 : u.mp < u.stats.maxMp * 0.3;
    };
    const tiles = tilesOf(id);
    const target = units.find((u) => u.team === unit.team && isWanted(u) && tiles.has(tileKey(u.gx, u.gz)));
    if (target) return { id, target };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Writing it down
// ---------------------------------------------------------------------------
function writeValue(value) {
  if (Array.isArray(value)) return value.map(writeValue).join('|');
  if (value && typeof value === 'object') {
    if ('gx' in value && !('id' in value)) return `${value.gx},${value.gz}`;
    return value.id ?? value.name ?? JSON.stringify(value);
  }
  return String(value);
}

/** An event with every field it has, so that a new or missing one shows as well. */
function writeEvent({ type, unit, ...rest }) {
  const fields = Object.keys(rest).sort().filter((key) => rest[key] !== false && writeValue(rest[key]) !== '');
  const words = fields.map((key) => (rest[key] === true ? key : `${key}=${writeValue(rest[key])}`));
  return [`  ${type}`, unit?.id, ...words].filter(Boolean).join(' ');
}

function fingerprint(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return hash.toString(16).padStart(8, '0');
}

/** Everything a battle is made of, as one short number. */
function markState(grid, units) {
  const cast = units.map((u) => [
    u.id, u.gx, u.gz, u.hp, u.mp, u.ct, u.alive, u.dir.x, u.dir.z, u.hold, u.phaseIndex, u.vengeanceBuff,
    Object.entries(u.stats), Object.entries(u.statuses), u.skills,
  ]);
  const ground = [...grid.surfaces].map(([key, { kind, turns }]) => [key, kind, turns]);
  return fingerprint(JSON.stringify([cast, ground, grid.objects.map((obj) => obj.intact), grid.weather]));
}

/** What the forecast says about everybody against everybody, and where the active unit may go and hurt. */
function markForecast(grid, units, active) {
  const lines = [];
  for (const unit of units.filter((u) => u.alive)) {
    for (const skill of rules.getUsableSkills(unit, grid)) {
      for (const target of units.filter((u) => u.alive && (u.team === unit.team) === (skill.target === 'ally'))) {
        const { amount, critChance, tags } = rules.computeCombatOutcome(grid, units, unit, skill, target);
        lines.push(`${unit.id} ${skill.id} ${target.id} ${amount} ${critChance} ${tags.join('|')}`);
      }
    }
  }
  lines.push([...rules.computeReachable(grid, units, active).keys()].join(' '));
  lines.push([...rules.computeThreat(grid, units, active)].join(' '));
  lines.push(rules.forecastTurnOrder(units, active).map((u) => u.id).join(' '));
  return fingerprint(lines.join('\n'));
}

/**
 * Plays a recorded battle and returns its lines. `onTurn({ grid, units, unit })` is called before every planned enemy
 * turn; the speed check uses it to collect positions.
 */
export function playRecordedBattle(setup, { onTurn } = {}) {
  const chapter = CHAPTERS.find(({ id }) => id === setup.chapter);
  const grid = rules.createGrid(setup.weather ? { ...chapter.map, weather: setup.weather } : chapter.map);
  const enemies = chapter.enemies.map((spawn, i) => rules.createEnemyUnit(spawn, i, setup.extraLevels || 0));
  const units = [...createHeroes(setup), ...enemies];
  const rng = createRng(setup.seed);
  const pouch = { healing_draught: 2, phoenix_feather: 1, aether_phial: 1, gale_draught: 1 };
  const lines = [`${chapter.title}, seed ${setup.seed}, ${units.map((u) => `${u.id} ${u.hp}/${u.stats.maxHp}`).join(', ')}`];
  const write = (events) => events.forEach((event) => lines.push(writeEvent(event)));
  const roundActors = new Set();
  let valor = CAPTAIN_AURAS[setup.captain].startValor || 0;

  for (let turn = 1; turn <= MAX_TURNS && !rules.getBattleResult(units); turn++) {
    const unit = rules.advanceClock(units);
    if (roundActors.has(unit.id)) {
      roundActors.clear();
      if (rules.tickSurfaces(grid, units)) lines.push('  the ground changes');
    }
    roundActors.add(unit.id);
    const isHero = unit.team === 'player';
    lines.push(`${turn} ${unit.id} at ${unit.gx},${unit.gz} hp ${unit.hp} mp ${unit.mp} valor ${valor}`);
    write(rules.startTurn(grid, unit, units));
    if (unit.alive) playTurn(unit, isHero, turn);
    lines.push(`  = ${markState(grid, units)}`);
  }
  lines.push(rules.getBattleResult(units) || 'nobody won yet');
  return lines;

  function playTurn(unit, isHero, turn) {
    if (isHero) {
      const order = pickOrder(valor, turn);
      if (order) {
        const [orderId, cost] = order;
        valor -= cost;
        lines.push(`  order ${orderId}`);
        write(rules.resolveValorOrder({ grid, units, activeUnit: unit, orderId }).events);
        if (rules.getBattleResult(units)) return;
      }
      const item = pickItem(grid, units, unit, pouch);
      if (item) {
        pouch[item.id] -= 1;
        lines.push(`  pouch ${item.id}`);
        write(rules.resolveConsumable({ units, actor: unit, consumableId: item.id, gx: item.target.gx, gz: item.target.gz }).events);
        return;
      }
    } else {
      onTurn?.({ grid, units, unit });
    }
    lines.push(`  ? ${markForecast(grid, units, unit)}`);
    const plan = isHero ? planHeroTurn({ grid, units, unit, turn }) : planEnemyTurn({ grid, units, unit });
    if (!plan) return;
    if (plan.path.length > 1) {
      lines.push(`  walks ${plan.path.map(({ gx, gz }) => `${gx},${gz}`).join(' ')}`);
      const [before, { gx, gz }] = plan.path.slice(-2);
      Object.assign(unit, { gx: before.gx, gz: before.gz });
      rules.faceToward(unit, gx, gz);
      Object.assign(unit, { gx, gz, moved: true, tilesMovedThisTurn: plan.path.length - 1 });
      const chest = rules.collectChestAt(grid, unit);
      if (chest) write([chest]);
      const scorched = rules.applyStepSurface(grid, unit, units);
      if (scorched) write([scorched, ...(scorched.phaseEvents || [])]);
      if (!unit.alive || rules.getBattleResult(units)) return;
    }
    if (plan.skill) {
      lines.push(`  uses ${plan.skill.id} on ${plan.tx},${plan.tz}`);
      rules.faceToward(unit, plan.tx, plan.tz);
      const { events, exp, surfaceChanges = [] } = rules.resolveSkill({
        grid, units, attacker: unit, skill: plan.skill, gx: plan.tx, gz: plan.tz, rng,
      });
      write(events);
      if (surfaceChanges.length > 0) {
        lines.push(`  ground ${surfaceChanges.map(({ gx, gz, kind, turns }) => `${gx},${gz} ${kind} ${turns}`).join(', ')}`);
      }
      if (isHero) lines.push(`  exp ${exp}`);
      valor = Math.min(100, valor + rules.getValorGainFromEvents(unit, events));
    } else {
      const { ctGain, mpGain } = rules.applyWaitBonus(unit);
      lines.push(`  waits +${ctGain} CT +${mpGain} MP`);
    }
    if (unit.alive && plan.face) rules.faceToward(unit, plan.face.gx, plan.face.gz);
  }
}
