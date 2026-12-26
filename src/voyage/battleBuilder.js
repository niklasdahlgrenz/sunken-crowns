// From a stop on the chart to a battle. `buildBattle(run)` returns an encounter of the same shape as a chapter, which the game can
// start like any other, with the plan of the tale in `def.tale` (see the top of src/battle/tale.js). The run is the one that
// `beginBattle` returned: its stop says who waits, its choices who goes and which cards lie on the chart.
//
// Beside the fields of a chapter a voyage battle has
//   party         who goes, in the order of the crew, so that the captain stands first
//   captainAura   what the captain, his other hat and the laid cards give to every hero, or null
//   isAnnounced   a title card is shown before it, as before a chapter: only for a boss
//   defeatDialogue  what a boss has to say who has won. `victoryDialogue` are the last words of one who has not

import { dressFoes, dressMap, mergeAuras } from '../battle/rules.js';
import { CAPTAIN_AURAS } from '../data/skillTrees.js';
import { FIELD_TILES } from '../data/voyage/battlefields.js';
import { BOSSES } from '../data/voyage/bosses.js';
import { LAID_CARDS } from '../data/voyage/laidCards.js';
import { getBossTalk } from './bossTalk.js';
import { getKeepsakes, hasKeepsake } from './cargo.js';
import { openStream } from './random.js';
import { getStopNumber } from './route.js';
import { getBattleMap, getFoeLevel, getRegion, listFoes } from './stops.js';
import { getTellersLevel } from './tellersStats.js';
import { tellConditions, tellStop } from './telling.js';
import { getWindRules } from './winds.js';

const asTiles = (list) => list.map(([gx, gz]) => ({ gx, gz }));

const countSteps = (a, b) => Math.abs(a.gx - b.gx) + Math.abs(a.gz - b.gz);
/** Goals about one tile. If it lay at the front, the battle would be over with the second blow. */
const FAR_GOALS = ['captain', 'reach'];

/**
 * Where everybody stands: { heroes, foes }, each a list of { gx, gz }. The first foe is the important one: if the goal is the
 * captain or the bell, it stands as far from the company as a foe can.
 */
function getTiles({ battlefield, goal }) {
  const [heroes, foes] = [FIELD_TILES[battlefield].heroes, FIELD_TILES[battlefield].foes].map(asTiles);
  if (FAR_GOALS.includes(goal)) {
    const farness = foes.map((foe) => Math.min(...heroes.map((hero) => countSteps(hero, foe))));
    const far = farness.indexOf(Math.max(...farness));
    [foes[0], foes[far]] = [foes[far], foes[0]];
  }
  return { heroes, foes };
}

/**
 * What a boss wears. Strong winds give more health and no time to breathe when a phase begins, the hardest knows one more phase, and
 * whoever is called is no weaker for it.
 */
function getBossGuise(run) {
  const { guise, lastPhase, level } = BOSSES[run.stop.boss];
  const { bossHp, bossHaste, lastPhase: hasLastPhase } = getWindRules(run.wind);
  const moreLevels = getFoeLevel(run) - level;
  const blowHarder = ({ summon, ...phase }) => ({
    ...phase,
    ...(summon && { summon: summon.map((foe) => ({ ...foe, level: foe.level + moreLevels })) }),
    ...(!bossHaste && { waits: true }),
  });
  return { ...guise, hpScale: guise.hpScale * bossHp, phases: [...guise.phases, ...(hasLastPhase ? [lastPhase] : [])].map(blowHarder) };
}

function setUpFoes(run, tiles) {
  const { boss, twist, isElite, name, quirks } = run.stop;
  const spawns = listFoes(run).map((foe, i) => ({ ...foe, ...tiles[i], ...(boss && i === 0 && { guise: getBossGuise(run) }) }));
  if (!isElite) return dressFoes(spawns, { twist });
  const [elite, ...others] = dressFoes(spawns, { twist, elite: { name, quirks, hpScale: getWindRules(run.wind).eliteHp } });
  return [{ ...elite, guise: { ...elite.guise, quirks } }, ...others]; // the unit keeps the ids, for its card
}

/** The bell hangs where the first foe stands when the battle begins. */
const setGoal = ({ goal }, foeTiles) => (goal === 'reach' ? { kind: goal, ...foeTiles[0] } : { kind: goal });

/** What an event promised for this battle, and the Valor that The Loud Toast has kept, written like a card on the chart. */
function getPromise({ next, valor }) {
  const promise = { ...next?.opening, valor: valor + (next?.valor ?? 0) };
  return next?.opening || promise.valor > 0 ? [{ kind: 'opening', ...promise }] : [];
}

/**
 * What every hero of a party gets, or null: the captain's aura with that of the second hero, if there is another hat, and those of
 * laid cards. `laid` are ids of cards.
 */
export function getPartyAura(run, party, laid) {
  const hats = party.slice(0, hasKeepsake(run, 'other_hat') ? 2 : 1);
  const called = laid.map((id) => LAID_CARDS[id]).filter(({ kind }) => kind === 'aura').map(({ heroId }) => heroId);
  return [...hats, ...called].map((id) => CAPTAIN_AURAS[id] ?? null).reduce(mergeAuras, null);
}

// The world is built for one map object and kept as long as the same one comes again (`loadMap` in src/world.js). A battle that is
// told again therefore gets the very map it had.
let lastMap = null; // { base, map }

function keepMap(base, map) {
  const isSame = lastMap?.base === base && ['weather', 'kegs', 'chests'].every((key) => JSON.stringify(lastMap.map[key]) === JSON.stringify(map[key]));
  if (!isSame) lastMap = { base, map };
  return lastMap.map;
}

export function buildBattle(run) {
  const { stop, choices } = run;
  const boss = BOSSES[stop.boss] ?? null;
  const talk = boss && getBossTalk(run);
  const tiles = getTiles(stop);
  const party = run.crew.filter((id) => choices.party.includes(id));
  const keepsakes = [...getKeepsakes(run)];
  const laid = choices.laid.map((cardId) => ({ cardId, ...LAID_CARDS[cardId] }));
  const goal = setGoal(stop, tiles.foes);
  const enemies = setUpFoes(run, tiles.foes);
  const base = getBattleMap(stop.battlefield);
  const map = dressMap(base, {
    foes: enemies, heroTiles: tiles.heroes, goal, twist: stop.twist, quirks: stop.quirks, keepsakes, laid,
    choice: choices.weather ?? stop.weather,
    random: openStream(run.seed, 'dress', getStopNumber(run)), // not the dice of the attempt: a map told again is the same
  });
  return {
    id: `voyage_${getStopNumber(run)}`,
    code: boss?.title.code ?? getRegion(run).name.toUpperCase(),
    title: tellStop(run).title,
    subtitle: boss?.title.subtitle ?? '',
    objective: tellConditions(run).goal,
    map: keepMap(base, map),
    heroSpawns: tiles.heroes,
    maxParty: party.length,
    enemies,
    introDialogue: talk?.intro ?? [],
    victoryDialogue: talk?.victory ?? [],
    defeatDialogue: talk?.defeat ?? [],
    musicTrack: boss?.music ?? 'battle',
    isAnnounced: boss !== null,
    party,
    captainAura: getPartyAura(run, party, choices.laid),
    tale: {
      keepsakes, goal, twist: stop.twist, buttons: run.buttons, laid: [...laid, ...getPromise(run)],
      figureLevel: getTellersLevel(run.region), wheel: boss?.wheel ?? null,
    },
  };
}

/** The dice of the attempt under way: a battle that is told again goes differently. */
export const openBattleDice = (run) => openStream(run.seed, 'dice', getStopNumber(run), run.attempt);
