// What waits at a stop. It is drawn when the ship arrives, from shuffled piles, so that no path can meet a thing twice, and then
// kept in `run.stop`, so that an update of the game cannot change what the player already sees.
//
// battle, elite, boss
//           { kind, battlefield, roster, goal, twist, weather, isElite, boss, name, quirks }
//           `roster` counts within ROSTERS of the region, null for a boss; `boss` is an id of BOSSES or null; `name` and `quirks`
//           are for elites.
//           `weather` is what the sky looks like before a card or the Weathervane changes it
// event     { kind, event, answer, outcome, stays, gains, skipTo }
// duel      { kind, duelist, deck, tiles, starter, stars, prize, sewn, stake }
// merchant  { kind, merchant, keepsakes, cards, supplies, sold }
// treasure  { kind, keepsakes }
// fire      { kind, done, isThanked }
// Besides these run.js makes  gift { kind, keepsakes }  and  reward { kind, from, outcome, buttons, isThanked }

import { chooseWeather } from '../battle/tale.js';
import { BATTLE_MAPS } from '../data/battleMaps.js';
import { CHAPTERS } from '../data/chapters.js';
import { TRIAD_CARDS, generateElementalBoard } from '../data/triad.js';
import { REGIONS } from '../data/voyage/battlefields.js';
import { BOSSES } from '../data/voyage/bosses.js';
import { DUEL_TIERS, VOYAGE_DUELISTS } from '../data/voyage/duelists.js';
import { VOYAGE_EVENTS } from '../data/voyage/events.js';
import { MERCHANTS } from '../data/voyage/merchants.js';
import { FOE_LEVELS, ROSTERS } from '../data/voyage/rosters.js';
import { ELITE_NAMES, GOALS, QUIRKS, TWISTS } from '../data/voyage/twists.js';
import { showKeepsakes } from './cargo.js';
import { drawShelf, drawTreasure, isUsefulEvent } from './offers.js';
import { openStream, pickOne, shuffle } from './random.js';
import { BOSS_COLUMN, STOP_KINDS, getStopLetter, getStopNumber } from './route.js';
import { getWhimById, getWindRules } from './winds.js';

const PLAIN_GOAL_CHANCE = 0.5;
const PLAYER_BEGINS = 0.6;
const MIRROR_TIER = 1; // the table at the mirror plays by the rules of the second region
const MOST_STARS = 4;

export const PILES = ['battlefield', 'roster', 'event', 'duelist', 'twist', 'elite', 'quirk', 'merchant', 'keepsake'];
export const createPiles = () => Object.fromEntries(PILES.map((name) => [name, []]));

/**
 * The first thing of a shuffled pile that has not been used in this voyage, as { run, drawn }. If a pile ever runs dry it starts
 * again; the tests make sure that this does not happen.
 */
export function drawFrom(run, pile, candidates) {
  const used = run.piles[pile];
  const shuffled = shuffle(candidates, openStream(run.seed, 'pile', pile));
  const drawn = shuffled.find((id) => !used.includes(id)) ?? shuffled[0];
  return { run: noteDrawn(run, pile, drawn), drawn };
}

const noteDrawn = (run, pile, id) => ({ ...run, piles: { ...run.piles, [pile]: [...new Set([...run.piles[pile], id])] } });

export const getRegion = (run) => REGIONS[run.region];
export const getBattleMap = (id) => BATTLE_MAPS[id] ?? CHAPTERS.find(({ map }) => map.id === id)?.map ?? null;

/** The level of the foes at the stop where the ship is, with the wind and what an event promised. */
export function getFoeLevel(run) {
  const levels = FOE_LEVELS[run.region];
  const isLate = run.column === 3 || run.stop?.isElite;
  const level = run.column === BOSS_COLUMN ? levels.boss : run.column === 0 ? levels.opening : isLate ? levels.third : levels.second;
  return level + getWindRules(run.wind).foeLevel + (run.next?.foeLevel ?? 0);
}

/** Who stands on the other side as { archetype, level }, before a twist or a quirk changes them. The first is the important one. */
export function listFoes(run) {
  const { boss, roster } = run.stop;
  const level = getFoeLevel(run);
  const giveLevel = (archetypes, own) => archetypes.map((archetype) => ({ archetype, level: own }));
  if (!boss) return giveLevel(ROSTERS[run.region][roster], level);
  const { archetype, company } = BOSSES[boss];
  return [{ archetype, level }, ...giveLevel(company, level + getWindRules(run.wind).bossCompany)];
}

// ---------------------------------------------------------------------------
// Battles
// ---------------------------------------------------------------------------
/** What an event promised comes first, then tonight's whim. Opening battles and foes with a name have no other twist. */
function drawTwist(run, isElite, random) {
  const fixed = run.next?.twist ?? getWhimById(run.whim)?.twist;
  if (fixed) return { run: noteDrawn(run, 'twist', fixed), drawn: fixed };
  const hasTwist = random() < getWindRules(run.wind).twistChance;
  if (run.column === 0 || isElite || !hasTwist) return { run, drawn: null };
  return drawFrom(run, 'twist', Object.keys(TWISTS));
}

function drawGoal(run, isElite, random) {
  if (run.region === 0 && run.column === 0) return 'rout';
  if (random() < PLAIN_GOAL_CHANCE) return 'rout';
  if (isElite) return 'captain';
  return pickOne(Object.keys(GOALS).filter((id) => id !== 'rout' && GOALS[id].fromRegion <= run.region + 1), random);
}

function drawQuirks(run) {
  let next = run;
  const quirks = [];
  for (let i = 0; i < getWindRules(run.wind).quirks; i++) {
    const { run: after, drawn } = drawFrom(next, 'quirk', Object.keys(QUIRKS));
    next = after;
    quirks.push(drawn);
  }
  return { run: next, drawn: quirks };
}

function drawBattle(run, isElite, random) {
  const goal = drawGoal(run, isElite, random);
  const twist = drawTwist(run, isElite, random);
  const field = drawFrom(twist.run, 'battlefield', getRegion(run).battlefields);
  const roster = drawFrom(field.run, 'roster', ROSTERS[run.region].map((_, i) => `${run.region}/${i}`));
  const elite = isElite ? drawFrom(roster.run, 'elite', ELITE_NAMES) : { run: roster.run, drawn: null };
  const quirks = isElite ? drawQuirks(elite.run) : { run: elite.run, drawn: [] };
  const weather = chooseWeather({
    map: getBattleMap(field.drawn), twist: twist.drawn, choice: run.next?.weather, quirks: quirks.drawn,
  });
  return {
    run: quirks.run,
    stop: {
      kind: isElite ? 'elite' : 'battle', battlefield: field.drawn, roster: Number(roster.drawn.split('/')[1]), goal,
      twist: twist.drawn, weather, isElite, boss: null, name: elite.drawn, quirks: quirks.drawn,
    },
  };
}

/** A boss has a trick of its own and needs no twist; one that was promised waits for the next battle. */
function meetBoss(run) {
  const { boss, bossField } = getRegion(run);
  const weather = chooseWeather({ map: getBattleMap(bossField), choice: run.next?.weather });
  return {
    run,
    stop: {
      kind: 'boss', battlefield: bossField, roster: null, goal: 'rout', twist: null, weather,
      isElite: false, boss, name: null, quirks: [],
    },
  };
}

// ---------------------------------------------------------------------------
// Everything else
// ---------------------------------------------------------------------------
/** If a story that has already begun can go on, it goes on. */
function drawEvent(run) {
  const isHere = ({ regions, needs, id }) =>
    regions.includes(run.region + 1) && (!needs || needs.some((flag) => run.flags.includes(flag))) && !run.piles.event.includes(id);
  const here = VOYAGE_EVENTS.filter((event) => isHere(event) && isUsefulEvent(event, run));
  const sequels = here.filter(({ needs }) => needs);
  const { run: next, drawn } = drawFrom(run, 'event', (sequels.length > 0 ? sequels : here).map(({ id }) => id));
  return { run: next, stop: { kind: 'event', event: drawn, answer: null, outcome: null, stays: 0, gains: [], skipTo: null } };
}

function drawDuel(run, random) {
  const { run: next, drawn } = drawFrom(run, 'duelist', VOYAGE_DUELISTS.map(({ id }) => id));
  const { duelStars } = getWindRules(run.wind);
  const { stars, levels, rules, prize } = DUEL_TIERS[run.region];
  const deck = levels.reduce((cards, level) => {
    const others = Object.keys(TRIAD_CARDS).filter((id) => TRIAD_CARDS[id].level === level && !cards.includes(id));
    return [...cards, pickOne(others, random)];
  }, []);
  return {
    run: next,
    stop: {
      kind: 'duel', duelist: drawn, deck, ...drawTable(rules, random), stars: Math.min(MOST_STARS, stars + duelStars), prize,
      sewn: duelStars > 0 ? pickOne(deck, random) : null, stake: null,
    },
  };
}

const drawTable = (rules, random) => ({
  tiles: generateElementalBoard(rules.elemental, random),
  starter: random() < PLAYER_BEGINS ? 'player' : 'opponent',
});

/** A duel against the own five cards. The deck is known when the player has chosen them. */
export function setMirrorTable(run, { stake }) {
  const { stars, rules } = DUEL_TIERS[MIRROR_TIER];
  const random = openStream(run.seed, 'duel', getStopNumber(run), 'mirror');
  return { kind: 'duel', duelist: null, deck: null, ...drawTable(rules, random), stars, prize: 0, sewn: null, stake };
}

function drawMerchant(run, random) {
  const { run: next, drawn } = drawFrom(run, 'merchant', MERCHANTS.map(({ id }) => id));
  const shelf = drawShelf(run, random);
  return { run: showKeepsakes(next, shelf.keepsakes), stop: { kind: 'merchant', merchant: drawn, ...shelf, sold: [] } };
}

const DRAW = {
  opening: (run) => drawBattle(run, false, openStream(run.seed, 'battle', getStopNumber(run))),
  battle: (run) => drawBattle(run, false, openStream(run.seed, 'battle', getStopNumber(run))),
  elite: (run) => drawBattle(run, true, openStream(run.seed, 'battle', getStopNumber(run))),
  boss: meetBoss,
  event: drawEvent,
  duel: (run) => drawDuel(run, openStream(run.seed, 'duel', getStopNumber(run))),
  merchant: (run) => drawMerchant(run, openStream(run.seed, 'merchant', getStopNumber(run))),
  treasure: (run) => ({ run, stop: { kind: 'treasure', keepsakes: drawTreasure(run, openStream(run.seed, 'offer', getStopNumber(run))) } }),
  fire: (run) => ({ run, stop: { kind: 'fire', done: null, isThanked: false } }),
};

/** Draws what waits where the ship is: { run, stop }, with the piles of the run brought up to date. */
export function drawStop(run) {
  return DRAW[STOP_KINDS[getStopLetter(run.regions[run.region], run.column, run.lane)]](run);
}
