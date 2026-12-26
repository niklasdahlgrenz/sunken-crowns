// The Endless Sky inside a battle: keepsakes, goals, twists, the oddities of named foes and the tricks of the three bosses. Pure
// like rules.js, which calls the hooks below. They ask `grid.tale`; a battle of the campaign has none and never gets here.
//
// THE PLAN is plain data. Whoever builds a battle writes it as `def.tale`, and it is never changed, so a battle can be told again:
//   {
//     keepsakes: ['rude_wind'],         // ids of KEEPSAKES
//     goal: { kind: 'rout' },           // or { kind: 'captain' }                    the first foe of def.enemies
//                                       //    { kind: 'hold', rounds: 5 }
//                                       //    { kind: 'chests' }                     every chest on the map, see dressMap()
//                                       //    { kind: 'reach', gx, gz }
//     twist: 'wet_paint',               // an id of TWISTS, or null
//     buttons: 42,                      // read by The Miser's Bell and Empty Pockets
//     laid: [{ cardId, kind, … }],      // entries of LAID_CARDS for the cards on the chart, and what an event promised in the
//                                       // same shape: { kind: 'opening', ct: 30, valor: 60 }
//     figureLevel: 5,                   // of a figure that is laid
//     wheel: HADRIK.wheel,              // only for the boss with trick 'weather_wheel'
//   }
//
// THE TALE is the living state, made anew for every attempt: `grid.tale = createTale(def.tale)`. Fields others may read or write:
//   {
//     keepsakes: Set, twist, goal,      // goal of kind 'captain' knows its `unitId` once the battle is open
//     round: 1, turns: 0, heroTurns: 0, // counted by the rules (startTurn) and by turnRound(); the game never counts
//     buttons: 42,                      // may be changed during a battle
//     understudy: null,                 // the game puts the hero who rests here, ready made by createHeroUnit()
//     phaseDuel: 'draw',                // how the First Falconer's card game ends if nobody plays it; the game writes 'table',
//                                       // then it has to call settlePhaseDuel() after the 'phase' event with trick 'duel', once
//                                       // everything else in that list of events has been shown
//     used: Set,                        // things that happen once: 'ace' (settleBattle asks for it), 'understudy', 'rise:tala'
//     forecastTiles: [{ gx, gz }],      // tiles that catch fire next round
//     nextWeather: null,                // what the wheel turns to next
//     tally: { takeBacks, mostSame },   // for the feats
//   }
//
// THE ORDER OF THINGS for the game and for tests (import these from rules.js, which hands on what others need):
//   1. def.enemies = dressFoes(…), def.map = dressMap(…)            before the world is built
//   2. grid.tale = createTale(def.tale); grid.tale.understudy = …    once units exist
//   3. openBattle({ grid, units, random, valor })                    adds laid figures to `units`, returns { valor, events }
//   4. turnRound({ grid, units, random })                            next to tickSurfaces(), returns { events, groundChanged };
//                                                                    ask getBattleResult() afterwards, a round can win
//   5. leaveTrail({ grid, units, unit })                             when a hero's turn ends, before the clock moves on
//
// NEW IN EVENTS. `keepsake` names the keepsake that caused an event. Sources of damage: 'same', 'exit', 'surrender', 'duel';
// of healing: 'warmth', 'scarves', 'take_back', 'card'. A slide is one 'knockback' event with the last tile in `to`. One new type:
//   { type: 'weather', unit, weather, next }   the wheel has turned, or the First Falconer has laid a card

import { getWeatherDef } from '../data/battleWeather.js';
import { CAPTAIN_AURAS } from '../data/skillTrees.js';
import { TRICKS } from '../data/voyage/bosses.js';
import { GOALS, QUIRKS, TWISTS } from '../data/voyage/twists.js';

const FOLLOW_UPS = 24; // what one attack can set off; without a limit Dominoes, Butter and Same would go on for ages
const BOSS_SHARE_LIMIT = 40; // for wounds that are a share of somebody's health
const SLIDE_TILES = 5;
const CLIFF_STEPS = 2;
const FIRE_WARMTH = 14;
const FIGURE_HEALTH = 0.6;
const NEAR_TURN = 95; // as close to a turn as a gift of CT gets
const CLOCK_STRIKES = 12;
const TAKE_BACK_SHARE = 0.2;
const TAKE_BACK_CT = 30;
const WITNESSES = 2;
const SQUARE_AROUND = [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];

/**
 * What tale.js needs of rules.js: { damage, hurtOnTop, heal, inflict, delay, enterDuePhases, getUnitAt, getDistance, findFreeTile,
 * createEnemyUnit, createGrid, explorePaths, tileKey, parseTileKey, STATUS_TURNS, TURN_CT }. rules.js hands it over when it
 * loads, because the two modules cannot import each other.
 */
let rules = null;
export function lendRules(tools) {
  rules = tools;
}

const has = (tale, keepsake) => tale.keepsakes.has(keepsake);
/** A hero of the company. A figure laid on the chart fights for the company but is none. */
const isHero = (unit) => unit.team === 'player' && !!unit.heroId;
const listHeroes = (units) => units.filter((u) => u.alive && isHero(u));
const listFoes = (units) => units.filter((u) => u.alive && u.team === 'enemy');
const isHeroDown = (units) => units.some((u) => isHero(u) && !u.alive);

const isBasicStrike = (unit, skill) => skill.id === unit.basicSkill && skill.target === 'enemy';

function say(events, unit, tag, text, more = {}) {
  events.push({ type: 'passive', unit, tag, text, ...more });
}

/** Moves a unit closer to its turn without ever handing it one. */
function hasten(unit, ct, limit = NEAR_TURN) {
  const before = unit.ct;
  unit.ct = Math.max(before, Math.min(limit, before + ct));
  return unit.ct - before;
}

// ---------------------------------------------------------------------------
// Before the battle: foes and map
// ---------------------------------------------------------------------------
/** Two guises worn over each other: words of the second win, numbers add up, health multiplies, phases follow each other. */
export function mergeGuises(first, second) {
  if (!first || !second) return first || second || null;
  const stats = { ...first.stats };
  for (const [stat, gain] of Object.entries(second.stats || {})) stats[stat] = (stats[stat] || 0) + gain;
  const phases = [...(first.phases || []), ...(second.phases || [])].sort((a, b) => b.hpBelow - a.hpBelow);
  return {
    ...first,
    ...second,
    stats,
    hpScale: (first.hpScale || 1) * (second.hpScale || 1),
    size: (first.size || 1) * (second.size || 1),
    effects: { ...first.effects, ...second.effects },
    ...(phases.length > 0 && { phases }),
  };
}

/** What a foe with a name wears. `cousin` is the spawn that comes along in the quirk `family`. */
function createEliteGuise({ name, quirks, hpScale = 1.5 }, cousin) {
  return quirks.reduce(
    (guise, id) => {
      const quirk = QUIRKS[id];
      const cousins = quirk.cousins && {
        phases: [{ hpBelow: 0.5, name: 'All the Cousins', line: 'Family! To me!', summon: Array(quirk.cousins).fill(cousin) }],
      };
      return mergeGuises(mergeGuises(guise, quirk.guise), cousins);
    },
    { name, role: QUIRKS[quirks[0]].ending.replace(/^,? /, ''), hpScale }
  );
}

/**
 * The foes of a battle as the twist and the name of an elite make them. `spawns` are entries of an encounter's `enemies`, the
 * first one is the one everything is about; `elite` is { name, quirks: [id], hpScale }. Returns new spawns.
 */
export function dressFoes(spawns, { twist = null, elite = null } = {}) {
  const [first] = spawns;
  let foes = twist === 'all_the_same' ? spawns.map((foe) => ({ ...first, gx: foe.gx, gz: foe.gz })) : [...spawns];
  let guise = first.guise || null;
  if (elite) guise = mergeGuises(guise, createEliteGuise(elite, { ...(foes[1] || foes[0]), guise: undefined }));
  guise = mergeGuises(guise, TWISTS[twist]?.guise);
  if (guise) foes = [{ ...foes[0], guise }, ...foes.slice(1)];
  return foes;
}

/** The weather of a battle: a twist is stronger than a laid card, that than a choice, that than an elite, that than the map. */
export function chooseWeather({ map, twist = null, laid = [], choice = null, quirks = [] }) {
  const isWeather = (value) => typeof value === 'string';
  return [
    TWISTS[twist]?.weather,
    laid.findLast((card) => isWeather(card.weather))?.weather,
    choice,
    quirks.map((id) => QUIRKS[id].weather).find(isWeather),
    map.weather,
  ].find(isWeather) || 'clear';
}

/**
 * The map of a battle: a copy with the weather, more kegs and the chests that twist, goal and keepsakes ask for. `foes` and
 * `heroTiles` are lists of { gx, gz } that stay free. `choice` is the weather of the Weathervane, an event or the stop.
 */
export function dressMap(map, { foes, heroTiles, goal = null, twist = null, quirks = [], keepsakes = [], laid = [], choice = null, random }) {
  const taken = [...foes, ...heroTiles, ...(goal?.kind === 'reach' ? [goal] : [])];
  const dressed = {
    ...map,
    weather: chooseWeather({ map, twist, laid, choice, quirks }),
    kegs: [...(map.kegs || [])],
    chests: [...(map.chests || [])],
  };
  const add = (list, prefix, count, rate) => {
    for (let i = 0; i < count; i++) {
      const tile = pickFreeTile(dressed, { taken, start: heroTiles[0], rate, random, isKeg: list === dressed.kegs });
      if (tile) list.push({ id: `${prefix}_${i}`, ...tile });
    }
  };
  const near = (tiles, tile) => Math.min(...tiles.map((other) => rules.getDistance(other, tile)));
  const rateBetween = (tile) => near(heroTiles, tile) + near(foes, tile) + (near(heroTiles, tile) < 3 ? 99 : 0);
  add(dressed.kegs, 'powder', TWISTS[twist]?.kegs || 0, rateBetween);
  if (keepsakes.includes('ships_cook')) {
    for (const [i, foe] of foes.slice(1, 3).entries()) add(dressed.kegs, `cook_${i}`, 1, (tile) => near([foe], tile) * 10);
  }
  if (goal?.kind === 'chests') add(dressed.chests, 'story', GOALS.chests.chests - dressed.chests.length, (tile) => Math.abs(near(heroTiles, tile) - near(foes, tile)));
  return dressed;
}

/** One of the best-rated free tiles. A keg may not cut anybody off, so it only stands where people can walk around it. */
function pickFreeTile(map, { taken, start, rate, random, isKeg }) {
  const walker = { ...start, team: 'nobody', stats: { jmp: 1 } };
  const listReach = (kegs) => [...rules.explorePaths(rules.createGrid({ ...map, kegs }), [], walker).keys()];
  const occupied = new Set([...taken, ...map.kegs, ...map.chests].map(({ gx, gz }) => rules.tileKey(gx, gz)));
  const reach = listReach(map.kegs);
  const tiles = reach
    .filter((key) => !occupied.has(key))
    .map((key) => rules.parseTileKey(key))
    .map(([gx, gz]) => ({ gx, gz, worth: rate({ gx, gz }) }))
    .sort((a, b) => a.worth - b.worth || a.gz - b.gz || a.gx - b.gx);
  while (tiles.length > 0) {
    const best = tiles.filter(({ worth }) => worth <= tiles[0].worth + 2).length;
    const [{ gx, gz }] = tiles.splice(Math.floor(random() * best), 1);
    if (!isKeg || listReach([...map.kegs, { gx, gz }]).length === reach.length - 1) return { gx, gz };
  }
  return null;
}

// ---------------------------------------------------------------------------
// The tale and the opening
// ---------------------------------------------------------------------------
/** The living state of a battle, see the top of this file. */
export function createTale(plan) {
  const goal = plan.goal || { kind: 'rout' };
  return {
    keepsakes: new Set(plan.keepsakes),
    twist: plan.twist || null,
    goal: goal.kind === 'hold' ? { rounds: GOALS.hold.rounds, ...goal } : { ...goal },
    buttons: plan.buttons || 0,
    laid: plan.laid || [],
    figureLevel: plan.figureLevel || 1,
    wheel: plan.wheel ? { steps: plan.wheel, index: -1 } : null,
    round: 1,
    turns: 0,
    heroTurns: 0,
    understudy: null,
    phaseDuel: 'draw',
    used: new Set(),
    forecastTiles: [],
    nextWeather: null,
    tally: { takeBacks: 0, mostSame: 0 },
    // For the rules only:
    cast: [], // the same list as `units`, for hooks that are not handed it
    arrivals: [], // { round, unit } or { round, spawn }
    gifts: { heroes: {}, foes: {} }, // changes to stats that hold for whoever comes later as well
    rises: { heroes: { first: 0, all: 0 }, foes: { first: 0, all: 0 } }, // shares of health with which the fallen get up
    fallen: new Set(), // ids of the fallen that have been dealt with
    strike: { followUps: 0, pushed: new Set(), same: new Set() }, // of the attack under way
    skills: new Map(), // see adjustSkill()
  };
}

/**
 * Everything that is true when the battle begins. Call it once, when all units stand. Laid figures join `units`, a foe who
 * comes late leaves them. Returns the Valor to begin with and what happened; the game may show the events or leave it.
 */
export function openBattle({ grid, units, random = Math.random, valor = 0 }) {
  const { tale } = grid;
  const events = [];
  tale.cast = units;
  const roster = listFoes(units);
  if (tale.goal.kind === 'captain' && roster[0]) {
    tale.goal.unitId = roster[0].id;
    roster[0].wearsHat = true; // everybody can see it: src/battle/unitView.js shows a badge
  }
  units.forEach((unit) => welcome(tale, unit));
  const captain = units.find(isHero);
  if (captain && has(tale, 'hat_on_a_stick')) captain.lastStand = true;

  if (tale.twist === 'wet_paint') soakEverything(grid);
  if (tale.twist === 'tea_first') {
    for (const unit of units) {
      unit.mp = unit.stats.maxMp;
      raiseAegis(unit, events);
    }
  }
  if (tale.twist === 'hot_floor') tale.forecastTiles = drawHotTiles(grid, units, random);
  if (tale.twist === 'more_came') expectAgain(tale, roster.slice(1, 3), () => TWISTS.more_came.round);
  if (tale.goal.kind === 'hold') expectAgain(tale, roster.slice(1, 3), (i) => 2 + i * 2);
  if (has(tale, 'stolen_minute')) stealMinute(roster);
  if (tale.wheel) tale.wheel.index = tale.wheel.steps.findIndex(({ weather }) => weather === grid.weather);
  if (tale.wheel) tale.nextWeather = getNextStep(tale.wheel).weather;

  const total = tale.laid.reduce((sum, card) => sum + layCard({ grid, units, card, side: 'heroes', events }), valor);
  const pockets = has(tale, 'empty_pockets') && tale.buttons < 5 ? 60 : 0;
  return { valor: Math.min(100, Math.max(total, pockets)), events };
}

/** What holds for everybody on the field, from the first turn or from the moment they arrive. */
function welcome(tale, unit) {
  if (tale.twist === 'good_manners') unit.stats.spd = TWISTS.good_manners.speed;
  if (isHero(unit) || unit.team === 'enemy') addGifts(unit, tale.gifts[isHero(unit) ? 'heroes' : 'foes']);
  if (tellsItDifferently(unit)) unit.told = { hp: unit.hp, hits: [] };
}

function addGifts(unit, gifts) {
  for (const [stat, gain] of Object.entries(gifts)) unit.stats[stat] = Math.max(stat === 'mov' ? 1 : 0, unit.stats[stat] + gain);
}

function expectAgain(tale, foes, getRound) {
  for (const [i, { archetype, level, gx, gz }] of foes.entries()) {
    tale.arrivals.push({ round: getRound(i), spawn: { archetype, level, gx, gz } });
  }
}

/** “The fastest foe wakes up one whole turn late.” A boss sleeps lightly. */
function stealMinute(foes) {
  const fastest = foes.filter((u) => !u.isBoss).sort((a, b) => b.stats.spd - a.stats.spd)[0];
  if (fastest) fastest.ct = -rules.TURN_CT;
  for (const boss of foes.filter((u) => u.isBoss)) boss.ct = -40;
}

const isGround = (cell) => !!cell && !cell.blocked && cell.t !== 'water';

function soakEverything(grid) {
  for (let gz = 0; gz < grid.d; gz++) {
    for (let gx = 0; gx < grid.w; gx++) {
      if (isGround(grid.getCell(gx, gz))) grid.surfaces.set(rules.tileKey(gx, gz), { kind: 'wet', turns: 3 });
    }
  }
}

function raiseAegis(unit, events) {
  unit.statuses.aegis = rules.STATUS_TURNS;
  events.push({ type: 'buff', unit, status: 'aegis' });
}

const rateStrength = ({ stats, level }) => stats.maxHp + 4 * Math.max(stats.atk, stats.mag) + level;
const pickStrongest = (units) => units.reduce((best, u) => (!best || rateStrength(u) > rateStrength(best) ? u : best), null);

/**
 * What a card on the chart does. `side` is who laid it: 'heroes', or 'foes' when the First Falconer lays hers in the middle of
 * the battle. Returns Valor. Auras and weather of the heroes' cards are settled before the battle, by mergeAuras() and dressMap().
 */
function layCard({ grid, units, card, side, events }) {
  const { tale } = grid;
  const heroes = listHeroes(units);
  const foes = listFoes(units);
  const [friends, others] = side === 'heroes' ? [heroes, foes] : [foes, units.filter((u) => u.alive && u.team === 'player')];
  const captain = side === 'heroes' ? friends.find((u) => !u.borrowed) || friends[0] : friends.find((u) => u.isBoss) || friends[0];
  const giveAll = (gifts) => {
    for (const [group, stat, gain] of gifts.filter(([, , gain]) => gain)) {
      const isOurs = group === 'friends';
      const kept = tale.gifts[(side === 'heroes') === isOurs ? 'heroes' : 'foes'];
      kept[stat] = (kept[stat] || 0) + gain;
      for (const unit of isOurs ? friends : others) addGifts(unit, { [stat]: gain });
    }
  };

  if (card.kind === 'figure') sendFigure({ grid, units, card, team: side === 'heroes' ? 'player' : 'enemy', near: captain, events });
  if (card.kind === 'lend' && captain) captain.borrowed = card.skill;
  if (side === 'foes' && card.kind === 'aura') friends.forEach((unit) => giveAura(unit, CAPTAIN_AURAS[card.heroId]));
  if (side === 'foes' && card.weather) changeWeather(grid, captain, card.weather, events);

  giveAll([['friends', 'jmp', card.jmp], ['friends', 'crit', card.crit], ['others', 'mov', card.foeMov]]);
  for (const unit of friends) {
    if (card.ct) hasten(unit, card.ct);
    if (card.mp === 'full') unit.mp = unit.stats.maxMp;
    if (card.heal) events.push(rules.heal(unit, Math.round(unit.stats.maxHp * card.heal), 'card'));
    if (card.aegis === 'all' || (card.aegis === 'captain' && unit === captain)) raiseAegis(unit, events);
  }
  for (const unit of others) {
    if (card.foeCt) unit.ct += card.foeCt;
    if (card.foeHurt) unit.hp = Math.max(1, unit.hp - Math.round(unit.stats.maxHp * card.foeHurt));
  }
  if (card.equalHp) makeEqual(others);
  if (card.mark === 'strongest') mark(tale, pickStrongest(others), events);
  if (card.rise) tale.rises[side].first = Math.max(tale.rises[side].first, card.rise);
  if (card.risesAll) tale.rises[side].all = Math.max(tale.rises[side].all, card.risesAll);
  if (card.late) sendOutside({ tale, units, others, rounds: card.late, side });
  return side === 'heroes' ? card.valor || 0 : 0;
}

/** Nobody can be marked while everyone has their eyes closed. */
function mark(tale, unit, events) {
  if (unit && tale.twist !== 'nobody_looks') events.push(rules.inflict(unit, 'marked'));
}

/** “Under the crown they are all equal.” Bosses do not care. */
function makeEqual(units) {
  const regulars = units.filter((u) => !u.isBoss);
  const least = Math.min(...regulars.map((u) => u.hp));
  for (const unit of regulars) unit.hp = least;
}

function sendFigure({ grid, units, card, team, near, events }) {
  const tile = near && rules.findFreeTile(grid, units, near);
  if (!tile) return;
  const spawn = { archetype: card.archetype, level: grid.tale.figureLevel, ...tile, guise: { team } };
  const figure = rules.createEnemyUnit(spawn, units.length);
  figure.id = `figure_${units.length}_${card.archetype}`;
  figure.hp = Math.round(figure.stats.maxHp * FIGURE_HEALTH);
  figure.cardId = card.cardId || null; // The Obliging Shadow asks for it
  units.push(figure);
  welcome(grid.tale, figure);
  events.push({ type: 'summon', unit: figure });
}

/** The strongest regular foe stands outside and knocks. Nine rounds and more mean that he never comes. */
function sendOutside({ tale, units, others, rounds, side }) {
  const late = pickStrongest(others.filter((u) => !u.isBoss && u.id !== tale.goal.unitId));
  if (!late) return;
  if (side === 'foes') {
    late.ct -= 60; // in the middle of a battle nobody can be taken off the field
    return;
  }
  units.splice(units.indexOf(late), 1);
  if (rounds < 9) tale.arrivals.push({ round: tale.round + rounds, unit: late });
}

/** Two captain auras as one: numbers add up, multipliers multiply. Either may be null. */
export function mergeAuras(first, second) {
  if (!first || !second) return first || second || null;
  const merged = { ...first };
  for (const [key, value] of Object.entries(second)) {
    if (key === 'statBonus') {
      merged.statBonus = { ...first.statBonus };
      for (const [stat, gain] of Object.entries(value)) merged.statBonus[stat] = (merged.statBonus[stat] || 0) + gain;
    } else if (typeof value === 'number') {
      merged[key] = key.endsWith('Mult') ? (first[key] ?? 1) * value : (first[key] || 0) + value;
    }
  }
  return { ...merged, name: `${first.name} · ${second.name}`, summary: `${first.summary} ${second.summary}` };
}

function giveAura(unit, aura) {
  addGifts(unit, aura.statBonus || {});
  if (aura.startCt) hasten(unit, aura.startCt);
  unit.captainAura = mergeAuras(unit.captainAura, aura);
}

// ---------------------------------------------------------------------------
// Rounds and turns
// ---------------------------------------------------------------------------
/** A new round begins. Call it where the ground ticks, and ask for the result of the battle afterwards. */
export function turnRound({ grid, units, random = Math.random }) {
  const { tale } = grid;
  const events = [];
  let groundChanged = false;
  tale.round += 1;
  if (tale.twist === 'hot_floor') {
    for (const { gx, gz } of tale.forecastTiles) groundChanged = setAlight(grid, gx, gz) || groundChanged;
    tale.forecastTiles = drawHotTiles(grid, units, random);
  }
  for (const arrival of tale.arrivals.filter(({ round }) => round === tale.round)) bringArrival(grid, units, arrival, events);
  tale.arrivals = tale.arrivals.filter(({ round }) => round > tale.round);
  return { events, groundChanged };
}

function bringArrival(grid, units, { unit, spawn }, events) {
  const tile = rules.findFreeTile(grid, units, unit || spawn);
  if (!tile) return;
  const newcomer = unit || rules.createEnemyUnit(spawn, units.length);
  Object.assign(newcomer, tile);
  units.push(newcomer);
  if (!unit) welcome(grid.tale, newcomer); // who was sent outside has been welcomed already
  events.push({ type: 'summon', unit: newcomer });
}

/** Foes whom a phase calls. */
export function welcomeSummoned(grid, unit) {
  welcome(grid.tale, unit);
}

function setAlight(grid, gx, gz) {
  if (!isGround(grid.getCell(gx, gz)) || !grid.isWalkable(gx, gz)) return false;
  grid.surfaces.set(rules.tileKey(gx, gz), { kind: 'burning', turns: grid.weather === 'rain' ? 1 : 3 });
  return true;
}

function drawHotTiles(grid, units, random) {
  const free = [];
  for (let gz = 0; gz < grid.d; gz++) {
    for (let gx = 0; gx < grid.w; gx++) {
      const isBurning = grid.surfaces.get(rules.tileKey(gx, gz))?.kind === 'burning';
      if (isGround(grid.getCell(gx, gz)) && grid.isWalkable(gx, gz) && !isBurning && !rules.getUnitAt(units, gx, gz)) free.push({ gx, gz });
    }
  }
  return Array.from({ length: Math.min(TWISTS.hot_floor.tiles, free.length) }, () => free.splice(Math.floor(random() * free.length), 1)[0]);
}

/** A turn has begun and its upkeep is over: the clock, the wheel, and what Captain Reyna remembers from here on. */
export function afterTurnStart({ grid, units, unit, events }) {
  const { tale } = grid;
  beginStrike(grid);
  tale.turns += 1;
  if (isHero(unit)) tale.heroTurns += 1;
  unit.walkedPath = null;
  unit.hasWaited = false;
  if (tellsItDifferently(unit)) unit.told = { hp: unit.hp, hits: [] };
  if (has(tale, 'twelve_oclock') && tale.turns === CLOCK_STRIKES) {
    for (const hero of listHeroes(units)) {
      hero.ct = Math.max(hero.ct, rules.TURN_CT);
      say(events, hero, '✦ TWELVE O’CLOCK', 'YOUR TURN', { keepsake: 'twelve_oclock' });
    }
  }
  if (!tale.wheel) return;
  for (const master of units.filter((u) => u.alive && u.trick === 'weather_wheel')) {
    if (master === unit || master.turnsWheelForAll) turnWheel({ grid, units, unit: master, isOwnTurn: master === unit, events });
  }
}

/** Ending a turn without acting. Returns what else came of it. */
export function afterWait({ grid, units }, unit) {
  const events = [];
  unit.hasWaited = true;
  if (!has(grid.tale, 'after_you') || !isHero(unit)) return events;
  const friends = listHeroes(units).filter((u) => u !== unit);
  if (friends.length === 0) return events;
  const nearest = friends.reduce((best, u) => (rules.getDistance(u, unit) < rules.getDistance(best, unit) ? u : best));
  const gain = hasten(nearest, 30, 98);
  if (gain > 0) say(events, nearest, '✦ AFTER YOU', `+${gain} CT`, { keepsake: 'after_you' });
  return events;
}

/** The Painter's Boots: whoever walked three tiles or more leaves a trail. Call it when the turn is over and the walk stands. */
export function leaveTrail({ grid, units, unit }) {
  const path = unit.walkedPath || [];
  unit.walkedPath = null;
  if (!has(grid.tale, 'painters_boots') || !isHero(unit) || path.length < 4) return false;
  return path.slice(0, -1).filter(({ gx, gz }) => setAlightForFoes(grid, units, gx, gz)).length > 0;
}

/** Fire that the company lays itself spares the tiles under its own feet, unless it would warm them. */
function setAlightForFoes(grid, units, gx, gz) {
  const standing = rules.getUnitAt(units, gx, gz);
  if (standing?.team === 'player' && !isWarmedByFire(grid, standing)) return false;
  return setAlight(grid, gx, gz);
}

/** One tile less with one shoe, one more while a chair is empty. */
export function adjustMoveRange(grid, unit, range) {
  const { tale } = grid;
  let tiles = range;
  if (has(tale, 'empty_chair') && isHero(unit) && isHeroDown(tale.cast)) tiles += 1;
  if (tale.twist === 'one_shoe') tiles = Math.max(Math.min(tiles, 1), tiles - 1);
  return tiles;
}

/** Which of the foes bar the way. */
export function getBlockers(grid, unit, foes) {
  return has(grid.tale, 'polite_ghost') && isHero(unit) ? [] : foes;
}

// ---------------------------------------------------------------------------
// The ground
// ---------------------------------------------------------------------------
export function isWarmedByFire(grid, unit) {
  return has(grid.tale, 'friendly_flame') && isHero(unit);
}

/** The heal of a hero who stands in friendly fire, or null for one who is well already. */
export function warm(unit, amount = FIRE_WARMTH) {
  const event = rules.heal(unit, amount, 'warmth');
  return event.amount > 0 ? { ...event, keepsake: 'friendly_flame' } : null;
}

/** Whether a tile whose time is up keeps its fire or water. It may also become wet again. */
export function keepsSurface(grid, key, entry) {
  const { tale } = grid;
  if (entry.kind === 'burning' && has(tale, 'long_candle')) entry.turns = 1;
  else if (tale.twist === 'wet_paint' && isGround(grid.getCell(...rules.parseTileKey(key)))) Object.assign(entry, { kind: 'wet', turns: 1 });
  else return false;
  return true;
}

/** Wounds that are a share of somebody's health would make short work of a boss. */
export function limitShare(unit, amount) {
  return unit.isBoss ? Math.min(BOSS_SHARE_LIMIT, amount) : amount;
}

/** What an exploding keg does to a unit. A negative number heals. */
export function getBlastDamage(grid, unit, amount) {
  return isWarmedByFire(grid, unit) ? -amount : limitShare(unit, amount);
}

// ---------------------------------------------------------------------------
// Skills and forecasts
// ---------------------------------------------------------------------------
/**
 * The skill as this unit uses it in this tale. Asked for very often, so every version is kept. `wasArt` marks a skill that costs
 * nothing now but is no basic strike, `isBorrowed` one that is gone after use.
 */
export function adjustSkill(grid, unit, skill) {
  if (skill.isTold) return skill;
  const { tale } = grid;
  const isBasic = isBasicStrike(unit, skill);
  const isBorrowed = unit.borrowed === skill.id;
  const kind = `${unit.team}${isHero(unit) ? 'H' : ''}${isBasic ? 'B' : ''}${isBorrowed ? 'L' : ''}`;
  const key = `${skill.id}|${skill.rank || 1}|${unit.supportId || ''}|${grid.weather}|${kind}`;
  let told = tale.skills.get(key);
  if (!told) {
    told = { ...skill, ...changeSkill(tale, grid.weather, skill, { isBasic, isBorrowed, isOurs: unit.team === 'player', isHero: isHero(unit) }), isTold: true };
    tale.skills.set(key, told);
  }
  return told;
}

function changeSkill(tale, weather, skill, { isBasic, isBorrowed, isOurs, isHero: byHero }) {
  const changes = {};
  if (isOurs && isBasic) {
    if (has(tale, 'rude_wind')) changes.knockback = true;
    if (has(tale, 'broken_hourglass')) changes.delayCt = (skill.delayCt || 0) + 10;
    if (has(tale, 'thunder_in_a_jar') && weather === 'rain') changes.chainLightning = true;
  }
  if (byHero && has(tale, 'moon_in_a_bucket') && weather === 'eclipse') changes.mpCost = Math.max(0, skill.mpCost - 6);
  if (isBorrowed) Object.assign(changes, { mpCost: 0, isBorrowed: true });
  if (changes.mpCost === 0 && skill.mpCost > 0) changes.wasArt = true;
  if (tale.twist === 'nobody_looks' && skill.inflict === 'marked') changes.inflict = null;
  return changes;
}

/** The difference in height as the tale sees it. */
export function adjustElevation(grid, elevation) {
  return grid.tale.twist === 'upside_down' ? -elevation : elevation;
}

/** With The Honest Duelist face to face is where it hurts, and the back is where it does not. */
export function turnsFacing(grid, attacker) {
  return has(grid.tale, 'honest_duelist') && isHero(attacker);
}

/** Changes the forecast of a blow in place. Everything that deals the damage later uses the same numbers. */
export function adjustOutcome({ grid, units, attacker }, outcome) {
  const { tale } = grid;
  let factor = 1;
  const raise = (by, tag) => {
    factor *= 1 + by;
    outcome.tags.push(`✦ ${tag} +${Math.round(by * 100)}%`);
  };
  if (isHero(attacker)) {
    if (has(tale, 'empty_chair') && isHeroDown(units)) raise(0.3, 'THE EMPTY CHAIR');
    const bell = has(tale, 'misers_bell') ? Math.min(30, Math.floor(tale.buttons / 4)) / 100 : 0;
    if (bell > 0) raise(bell, 'MISER’S BELL');
    if (has(tale, 'heavy_crown')) raise(0.2, 'THE HEAVY CROWN');
    if (has(tale, 'glass_kampilan')) raise(0.75, 'GLASS KAMPILAN');
  }
  if (tale.twist === 'in_a_hurry' && tale.round >= TWISTS.in_a_hurry.round) raise(TWISTS.in_a_hurry.damage - 1, 'NEARLY BEDTIME');
  if (factor !== 1) outcome.amount = Math.round(outcome.amount * factor);
  if (tale.twist === 'nobody_looks') outcome.critChance = 0;
  if (isHero(attacker) && has(tale, 'bookkeepers_delight') && outcome.amount % 10 === 0) {
    outcome.amount *= 2;
    outcome.tags.push('✦ A ROUND SUM ×2');
  }
  return outcome;
}

/** Whether two friends count as standing side by side although they do not touch. */
export function isRoped(grid, a, b) {
  return has(grid.tale, 'long_rope') && isHero(a) && isHero(b) && (a.gx === b.gx || a.gz === b.gz);
}

const isBeside = (grid, a, b) => rules.getDistance(a, b) === 1 || isRoped(grid, a, b);

// ---------------------------------------------------------------------------
// An attack and what it sets off
// ---------------------------------------------------------------------------
/** A new attack, turn or order: it may set off so and so many things, and push everybody on once. */
export function beginStrike(grid) {
  grid.tale.strike = { followUps: 0, pushed: new Set(), same: new Set() };
}

/** Whether there is room for one more thing that this attack sets off. */
export function spendFollowUp(grid) {
  const { strike } = grid.tale;
  strike.followUps += 1;
  return strike.followUps <= FOLLOW_UPS;
}

/** How somebody is pushed in this tale. `pushed` holds the ids of those whom this attack has already passed on. */
export function getPushPlan(grid, attacker) {
  const { tale } = grid;
  const isOurs = attacker.team === 'player';
  const slides = isOurs && has(tale, 'buttered_deck');
  return {
    tiles: (slides ? SLIDE_TILES : 1) + (tale.twist === 'kite_day' ? 1 : 0),
    extraDrop: isOurs && has(tale, 'pocket_cliff') ? CLIFF_STEPS : 0,
    passesOn: isOurs && has(tale, 'row_of_dominoes'),
    pushed: tale.strike.pushed,
  };
}

/** One hit has landed. `before` and `ctBefore` are the target's health and CT before it. */
export function afterHit({ grid, units, attacker, target, skill, hit, before, ctBefore, events }) {
  const { tale } = grid;
  if (attacker.team === 'player') {
    if (has(tale, 'rule_of_same')) shareWound({ grid, units, target, hit, before, events });
    const stolen = has(tale, 'broken_hourglass') ? hasten(attacker, ctBefore - target.ct) : 0;
    if (stolen > 0) say(events, attacker, '✦ BROKEN HOURGLASS', `+${stolen} CT`, { keepsake: 'broken_hourglass' });
    if (hit.crit && isHero(attacker) && has(tale, 'ace_up_a_sleeve') && !tale.used.has('ace')) {
      tale.used.add('ace');
      say(events, attacker, '✦ ACE UP THE SLEEVE', 'YOUR WEAKEST CARD +1', { keepsake: 'ace_up_a_sleeve' });
    }
    if (target.told && isHero(attacker)) target.told.hits.push({ heroId: attacker.heroId, mpCost: skill.mpCost });
  } else if (has(tale, 'parrots_beak') && isHero(target) && target.alive && !isBasicStrike(attacker, skill)) {
    target.borrowed = skill.id;
    say(events, target, '✦ PARROT’S BEAK', skill.name.toUpperCase(), { keepsake: 'parrots_beak' });
  }
}

/** The Rule of Same. The wounds it deals never start it again. */
function shareWound({ grid, units, target, hit, before, events }) {
  const { strike, tally } = grid.tale;
  const equals = listFoes(units).filter((u) => u !== target && u.hp === before);
  for (const foe of equals) {
    if (!spendFollowUp(grid)) break;
    strike.same.add(target.id).add(foe.id);
    rules.hurtOnTop(grid, units, foe, limitShare(foe, hit.amount), { tags: ['SAME!'], source: 'same', keepsake: 'rule_of_same' }, events);
  }
  tally.mostSame = Math.max(tally.mostSame, strike.same.size);
}

/** The whole attack is over, the pushes too. */
export function afterStrike({ grid, attacker, events }) {
  if (!isHero(attacker) || !attacker.alive || !has(grid.tale, 'dancing_shoes')) return;
  const isPush = ({ type, source, unit }) => (type === 'knockback' || source === 'crush') && unit.team === 'enemy';
  const gain = hasten(attacker, 15 * Math.min(3, events.filter(isPush).length));
  if (gain > 0) say(events, attacker, '✦ DANCING SHOES', `+${gain} CT`, { keepsake: 'dancing_shoes' });
}

/** Help has been given. Matching Scarves hand half of it on to the neighbors who had none. */
export function afterSupport({ grid, units, hits, events }) {
  if (!has(grid.tale, 'matching_scarves')) return;
  const served = new Set(hits.map(({ target }) => target.id));
  for (const { unit, amount } of events.filter((ev) => ev.type === 'heal' && ev.source === 'skill' && ev.amount > 0 && isHero(ev.unit))) {
    for (const friend of listHeroes(units)) {
      if (served.has(friend.id) || !isBeside(grid, unit, friend) || !spendFollowUp(grid)) continue;
      const event = rules.heal(friend, Math.round(amount / 2), 'scarves');
      if (event.amount > 0) events.push({ ...event, keepsake: 'matching_scarves' });
    }
  }
}

/** Who strikes along: the friend with bond A as always and, with Everybody's Elbow, everyone else with half a blow. */
export function getHelpers(grid, neighbors, bonded) {
  const helpers = bonded ? [{ ally: bonded, share: 1 }] : [];
  if (!has(grid.tale, 'everybodys_elbow')) return helpers;
  return [...helpers, ...neighbors.filter((ally) => ally !== bonded).map((ally) => ({ ally, share: 0.5 }))];
}

/** Who else gets something from the pouch. */
export function getItemNeighbors(grid, units, target) {
  if (!has(grid.tale, 'big_spoon')) return [];
  return listHeroes(units).filter((u) => u !== target && isBeside(grid, target, u));
}

/** An order as it is given in this tale: its price, and whether it heals. */
export function adjustOrder(grid, order) {
  return order.id === 'sovereign_union' && has(grid.tale, 'empty_throne') ? { ...order, cost: 60, heals: false } : order;
}

// ---------------------------------------------------------------------------
// When somebody falls
// ---------------------------------------------------------------------------
/** Deals with everyone who has fallen since the last time, and with foes who have had enough. */
export function settleFalls({ grid, units, events }) {
  const { tale } = grid;
  let isSettled = false;
  while (!isSettled) {
    isSettled = true;
    for (const unit of [...units]) {
      if (unit.alive) {
        tale.fallen.delete(unit.id);
        if (givesUp(tale, unit)) {
          events.push(rules.damage(unit, unit.hp, { tags: ['GIVES UP'], source: 'surrender', keepsake: 'white_handkerchief' }));
        }
      }
      if (unit.alive || tale.fallen.has(unit.id)) continue;
      tale.fallen.add(unit.id);
      settleFall({ grid, units, unit, events });
      isSettled = false;
    }
  }
}

function givesUp(tale, unit) {
  return has(tale, 'white_handkerchief') && unit.team === 'enemy' && !unit.isBoss && unit.hp < unit.stats.maxHp * 0.15;
}

function settleFall({ grid, units, unit, events }) {
  const { tale } = grid;
  if (isHero(unit) && has(tale, 'dramatic_exit')) explode({ grid, units, unit, events });
  if (getsUp({ grid, units, unit, events }) || !isHero(unit)) return;
  const { understudy } = tale;
  if (!has(tale, 'understudy') || !understudy || tale.used.has('understudy')) return;
  const tile = rules.findFreeTile(grid, units, unit);
  if (!tile) return;
  tale.used.add('understudy');
  Object.assign(understudy, tile, { ct: 60, dir: { ...unit.dir } });
  units.push(understudy);
  welcome(tale, understudy);
  events.push({ type: 'summon', unit: understudy, keepsake: 'understudy' });
}

/**
 * “Roses come back.” Laid cards let the first who falls get up again, or everybody once. Whoever was pushed onto the old tile in the
 * meantime keeps it; then the event says `to` where the other one gets up.
 */
function getsUp({ grid, units, unit, events }) {
  const { tale } = grid;
  if (!isHero(unit) && unit.team === 'player') return false;
  const rises = tale.rises[unit.team === 'player' ? 'heroes' : 'foes'];
  const key = `rise:${unit.id}`;
  const share = tale.used.has(key) ? 0 : rises.all || rises.first;
  if (!share) return false;
  const isTaken = !!rules.getUnitAt(units, unit.gx, unit.gz);
  const to = isTaken ? rules.findFreeTile(grid, units, unit) : null;
  if (isTaken && !to) return false;
  if (!rises.all) rises.first = 0;
  tale.used.add(key);
  tale.fallen.delete(unit.id);
  Object.assign(unit, to, {
    alive: true,
    hp: Math.max(1, Math.round(unit.stats.maxHp * share)),
    ct: Math.max(unit.ct, 30),
    statuses: { marked: 0, aegis: 0, burn: 0, chill: 0, taunt: 0 },
  });
  events.push({ type: 'revive', unit, hp: unit.hp, mp: unit.mp, ...(to && { to }) });
  return true;
}

/** The Dramatic Exit: like a keg, but only foes mind. Real kegs stay out of it, they would not know friend from foe. */
function explode({ grid, units, unit, events }) {
  events.push({ type: 'keg', id: `exit_${unit.id}`, gx: unit.gx, gz: unit.gz, keepsake: 'dramatic_exit' });
  for (const [dx, dz] of SQUARE_AROUND) {
    const [gx, gz] = [unit.gx + dx, unit.gz + dz];
    setAlightForFoes(grid, units, gx, gz);
    const foe = rules.getUnitAt(units, gx, gz);
    if (foe?.team !== 'enemy' || !spendFollowUp(grid)) continue;
    const amount = limitShare(foe, Math.max(18, Math.round(foe.stats.maxHp * 0.26)));
    rules.hurtOnTop(grid, units, foe, amount, { tags: ['💥 WHAT AN EXIT'], source: 'exit', keepsake: 'dramatic_exit' }, events);
  }
}

// ---------------------------------------------------------------------------
// Goals
// ---------------------------------------------------------------------------
const isTurnOver = (unit) => !unit.onTurn || unit.hasWaited || (unit.moved && unit.acted);

/** 'victory', 'defeat' or null. Without a hero on the field the battle is lost, whoever else still stands. */
export function getTaleResult(units, { tale, objects }) {
  if (listFoes(units).length === 0 || isGoalReached(units, tale, objects)) return 'victory';
  return listHeroes(units).length === 0 ? 'defeat' : null;
}

function isGoalReached(units, { goal, round }, objects) {
  switch (goal.kind) {
    case 'captain':
      return !!goal.unitId && !units.some((u) => u.alive && u.id === goal.unitId);
    case 'hold':
      return round > goal.rounds;
    case 'chests': {
      const chests = objects.filter(({ kind }) => kind === 'chest');
      return chests.length > 0 && chests.every(({ intact }) => !intact);
    }
    case 'reach':
      return listHeroes(units).some((u) => u.gx === goal.gx && u.gz === goal.gz && isTurnOver(u));
    default:
      return false;
  }
}

/** For the interface: { kind, text, rule, done, total, unitId, who, tiles }. `tiles` are to be marked on the ground, `who` is a name. */
export function describeGoal(units, { tale, objects }) {
  const { goal, round } = tale;
  const { text, rule = null } = GOALS[goal.kind];
  const about = { kind: goal.kind, text, rule, done: 0, total: 0, unitId: goal.unitId || null, tiles: [] };
  if (goal.kind === 'hold') return { ...about, done: Math.min(round - 1, goal.rounds), total: goal.rounds };
  if (goal.kind === 'reach') return { ...about, total: 1, tiles: [{ gx: goal.gx, gz: goal.gz }] };
  if (goal.kind === 'chests') {
    const chests = objects.filter(({ kind }) => kind === 'chest');
    const closed = chests.filter(({ intact }) => intact);
    return { ...about, done: chests.length - closed.length, total: chests.length, tiles: closed.map(({ gx, gz }) => ({ gx, gz })) };
  }
  const beaten = units.filter((u) => u.team === 'enemy' && !u.alive).length;
  if (goal.kind === 'captain') return { ...about, total: 1, who: units.find(({ id }) => id === goal.unitId)?.name ?? null };
  return { ...about, done: beaten, total: beaten + listFoes(units).length };
}

// ---------------------------------------------------------------------------
// The tricks of the bosses
// ---------------------------------------------------------------------------
const tellsItDifferently = (unit) => unit.phases.some(({ trick }) => trick === 'take_back');

/** A phase with a `trick` has begun. */
export function playTrick({ grid, units, unit, phase, events }) {
  const { tale } = grid;
  if (phase.trick === 'take_back') takeBack({ grid, units, unit, witnesses: phase.witnesses || WITNESSES, events });
  if (phase.trick === 'duel') {
    if (tale.phaseDuel === 'table') unit.isAtTable = true;
    else settlePhaseDuel({ grid, units, unit, outcome: tale.phaseDuel, events });
  }
  if (phase.trick === 'wheel_for_all') unit.turnsWheelForAll = true;
  if (phase.trick === 'lay_card' && tale.duelCard) {
    say(events, unit, '🂠 THE CARD SHE KEPT', (tale.duelCard.name || 'A card').toUpperCase());
    layCard({ grid, units, card: tale.duelCard, side: 'foes', events });
  }
}

/** Until the game of cards is over nobody can fell the First Falconer, and no other phase of hers begins. */
export const isAtTable = (unit) => unit.isAtTable === true;

/**
 * Captain Reyna tells it differently: her health is what it was when her last turn began. Whoever hit her since then gets
 * the time and the MP back. Heroes right beside her are witnesses, and with enough of them she cannot.
 */
function takeBack({ grid, units, unit, witnesses, events }) {
  if (countWitnesses(units, unit) >= witnesses) {
    say(events, unit, 'TOO MANY WITNESSES', 'IT STAYS AS IT WAS');
    return;
  }
  const { hp, hits } = unit.told;
  const event = rules.heal(unit, Math.max(0, Math.min(hp - unit.hp, Math.round(unit.stats.maxHp * TAKE_BACK_SHARE))), 'take_back');
  if (event.amount === 0) return;
  grid.tale.tally.takeBacks += 1;
  events.push(event);
  for (const hero of listHeroes(units)) {
    const own = hits.filter(({ heroId }) => heroId === hero.heroId);
    if (own.length === 0) continue;
    const mp = Math.min(hero.stats.maxMp - hero.mp, own.reduce((sum, { mpCost }) => sum + mpCost, 0));
    hero.mp += mp;
    const ct = hasten(hero, TAKE_BACK_CT, 98);
    say(events, hero, 'ONCE MORE, THEN', mp > 0 ? `+${ct} CT · +${mp} MP` : `+${ct} CT`);
  }
  unit.told = { hp: unit.hp, hits: [] };
}

const countWitnesses = (units, unit) => listHeroes(units).filter((hero) => rules.getDistance(hero, unit) === 1).length;

const getNextStep = ({ steps, index }) => steps[(index + 1) % steps.length];

function changeWeather(grid, unit, weather, events, next = null) {
  grid.weather = weather;
  events.push({ type: 'weather', unit, weather, next });
}

/** The hero whom the storm would listen to now: one who stands higher than her husband. */
function findSpeaker(grid, units, unit) {
  const height = ({ gx, gz }) => grid.getCell(gx, gz)?.h ?? 0;
  return listHeroes(units).find((hero) => height(hero) > height(unit)) ?? null;
}

/** Warlord Hadrik's wife: gale, rain, ash, and his skills with them. She listens to a hero who stands higher than he does. */
function turnWheel({ grid, units, unit, isOwnTurn, events }) {
  const { tale } = grid;
  const speaker = findSpeaker(grid, units, unit);
  if (speaker) {
    if (!isOwnTurn) return;
    rules.delay(unit, 20);
    say(events, unit, `THE STORM LISTENS TO ${speaker.name.split(' ')[0].toUpperCase()}`, '-20 CT');
    return;
  }
  const { wheel } = tale;
  const step = getNextStep(wheel);
  wheel.index = wheel.steps.indexOf(step);
  unit.ownEffects ??= unit.effects || {};
  unit.skills = [...step.skills];
  unit.effects = { ...unit.ownEffects, ...step.effects };
  tale.nextWeather = getNextStep(wheel).weather;
  changeWeather(grid, unit, step.weather, events, tale.nextWeather);
}

/**
 * The First Falconer gets up from the card table. `outcome` is that of the player: 'win', 'draw' or 'lose'; `card` is the entry of
 * LAID_CARDS, with its `cardId` and `name`, that she lays at the end at the hardest wind. Adds to `events` and returns them.
 */
export function settlePhaseDuel({ grid, units, unit, outcome, card = null, events = [] }) {
  grid.tale.duelCard = card;
  unit.isAtTable = false;
  if (outcome === 'win') {
    events.push(rules.damage(unit, Math.round(unit.stats.maxHp * 0.15), { tags: ['✦ A FINE HAND'], source: 'duel' }));
    mark(grid.tale, unit, events);
    unit.ct = Math.min(0, unit.ct);
  } else if (outcome === 'lose') {
    raiseAegis(unit, events);
    unit.stats.atk += 3;
    const spawn = { archetype: 'aether_valkyrie', level: Math.max(1, unit.level - 1), gx: unit.gx, gz: unit.gz };
    bringArrival(grid, units, { spawn }, events);
  } else {
    for (const other of units.filter((u) => u.alive)) raiseAegis(other, events);
  }
  rules.enterDuePhases(grid, units, unit, events); // the blow before the game may have been a very heavy one
  if (outcome === 'win') unit.actsNext = false; // whoever loses the game loses the turn that a new phase gives
  settleFalls({ grid, units, events });
  return events;
}

/**
 * For the interface: the trick that a boss has ready, in words, so that nobody is taken by surprise:
 *   { kind, name, line, rule, isAnswered }
 * `isAnswered` says that the heroes stand where they have to stand. Null for a boss without a trick left, and for everybody else.
 */
export function describeTrick(units, grid, unit) {
  const ahead = unit.alive ? unit.phases.slice(unit.phaseIndex).filter(({ trick }) => TRICKS[trick]) : [];
  const kind = unit.turnsWheelForAll ? 'wheel_for_all' : unit.alive && unit.trick ? unit.trick : ahead[0]?.trick;
  if (!TRICKS[kind]) return null;
  const { needsHero, words } = readTrick({ grid, units, unit, kind, phase: ahead[0] });
  const fill = (text) => fillWords(text, words);
  const { name, line, answered, rule } = TRICKS[kind];
  const later = ahead.filter((phase) => phase.trick !== kind).map(({ trick, hpBelow }) => fillWords(TRICKS[trick].ahead ?? '', { share: hpBelow * 100 }));
  return { kind, name, line: fill(needsHero ? line : answered), rule: [fill(rule), ...later].filter(Boolean).join(' '), isAnswered: !needsHero };
}

const fillWords = (text, words) => text.replace(/\{(\w+)\}/g, (whole, key) => words[key] ?? whole);

/** How a trick stands at the moment: whether a hero is still missing from where it would be answered, and the words for its texts. */
function readTrick({ grid, units, unit, kind, phase }) {
  const share = Math.round((phase?.hpBelow ?? 0) * 100);
  if (kind === 'take_back') {
    const [near, needed] = [countWitnesses(units, unit), phase.witnesses || WITNESSES];
    return { needsHero: near < needed, words: { share, near, needed } };
  }
  if (kind === 'weather_wheel' || kind === 'wheel_for_all') {
    const speaker = findSpeaker(grid, units, unit);
    return { needsHero: !speaker, words: { hero: speaker?.name.split(' ')[0], weather: getWeatherDef(grid.tale.nextWeather).name } };
  }
  const { name: card = 'a card', line: cardLine = '' } = grid.tale.duelCard ?? {};
  return { needsHero: true, words: { share, card, cardLine } };
}

/** What a blow would set off, in a few words for its forecast. `events` are those of the rehearsed blow. */
export function describePhaseAhead(grid, { unit, phase }, events) {
  const { forecast, forecastAnswered } = TRICKS[phase.trick] ?? {};
  if (!forecast) return phase.name;
  if (phase.trick !== 'take_back') return fillWords(forecast, { card: grid.tale.duelCard?.name ?? 'her card' });
  const back = events.filter((event) => event.source === 'take_back' && event.unit === unit).reduce((sum, { amount }) => sum + amount, 0);
  return back > 0 ? `${forecast}: +${back}` : forecastAnswered;
}
