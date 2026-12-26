// A voyage that begins in the middle, to look at one place of it: ?preview=voyage&seed=7&region=1&column=5
//
//   seed, wind         the tale and its difficulty, 0 to 8
//   region, column     0 to 2, and 0 to 5 as on the chart; without a column the first stop of the wanted kind
//   lane               0 to 2, if it matters
//   step               a step of run.js ('gift', 'chart', 'prepare', 'battle', 'reward', 'event', 'duel', 'merchant', 'treasure',
//                      'fire', 'ended') or a kind of battle ('opening', 'elite', 'boss'); without it a battle
//   keepsakes, cards   ids with commas between them. The cards join the hand, and as many as may be laid lie on the chart
//   crew, buttons      five heroes, the captain first; the buttons in the purse
//   twist, goal, quirks, field   ids that replace what the seed has drawn for a battle; `quirks` makes its first foe an elite

import { HERO_ORDER } from '../data/roster.js';
import { TRIAD_CARDS } from '../data/triad.js';
import { FIELD_TILES } from '../data/voyage/battlefields.js';
import { CREW_SIZE } from '../data/voyage/dials.js';
import { KEEPSAKES } from '../data/voyage/keepsakes.js';
import { ELITE_NAMES, GOALS, QUIRKS, TWISTS } from '../data/voyage/twists.js';
import { addCard, addKeepsake, getLayLimit } from './cargo.js';
import { suggestParty } from './crew.js';
import { openStream } from './random.js';
import {
  FIRST_COLUMN, MIDDLE_LANE, REGION_COUNT, STOP_KINDS, drawRegion, getStopLetter, listStops,
} from './route.js';
import { beginBattle, meetStop, settleBattle, startRun } from './run.js';
import { STRONGEST_WIND } from './winds.js';

const FIGHTS = ['opening', 'battle', 'elite', 'boss'];
const BATTLE_STEPS = ['prepare', 'battle', 'reward', 'ended'];

/** Which stops lead to a step: 'elite' only to an elite, 'battle' and 'reward' to any battle, 'duel' to a duel. */
function isStopFor(step, letter) {
  const kind = STOP_KINDS[letter];
  return BATTLE_STEPS.includes(step) ? FIGHTS.includes(kind) : kind === step;
}

function readParams(params) {
  const asNumber = (name, most) => {
    const value = parseInt(params.get(name), 10);
    return Number.isNaN(value) ? null : Math.min(most, Math.max(0, value));
  };
  const asIds = (name, known) => (params.get(name) ?? '').split(/[\s,+]+/).filter((id) => Object.hasOwn(known, id));
  const crew = [...new Set((params.get('crew') ?? '').split(/[\s,+]+/).filter((id) => HERO_ORDER.includes(id)))];
  return {
    seed: asNumber('seed', 2 ** 32 - 1) ?? 1,
    wind: asNumber('wind', STRONGEST_WIND) ?? 0,
    region: asNumber('region', REGION_COUNT - 1) ?? 0,
    column: asNumber('column', 5),
    lane: asNumber('lane', 2),
    step: params.get('step') || 'battle',
    keepsakes: asIds('keepsakes', KEEPSAKES),
    cards: asIds('cards', TRIAD_CARDS),
    crew: crew.length === CREW_SIZE ? crew : ['tala', 'kaelen', 'astrid', 'elowen', 'corvus'],
    buttons: asNumber('buttons', 999),
    twist: asIds('twist', TWISTS)[0],
    goal: asIds('goal', GOALS)[0],
    quirks: asIds('quirks', QUIRKS),
    field: asIds('field', FIELD_TILES)[0],
  };
}

/** What the player wants to see instead of what the seed has drawn. */
function changeStop(stop, { twist, goal, quirks, field }) {
  return {
    ...stop,
    twist: twist ?? stop.twist,
    goal: goal ?? stop.goal,
    battlefield: field ?? stop.battlefield,
    ...(quirks.length > 0 && !stop.boss && { isElite: true, name: stop.name ?? ELITE_NAMES[0], quirks }),
  };
}

/** The stop in the wanted column, or else the first one that has what is wanted. */
function findStop(region, { step, column, lane }) {
  const fitting = listStops(region).filter(({ letter }) => isStopFor(step, letter));
  return (
    fitting.find((stop) => stop.column === column && (lane === null || stop.lane === lane)) ??
    fitting.find((stop) => stop.column === column) ??
    fitting[0]
  );
}

/** As if the ship had always kept to the middle. */
function tellTrail(regions, { column, lane }) {
  const letters = regions.map((region, i) =>
    [0, 1, 2, 3, 4, 5].filter((at) => i < regions.length - 1 || at < column).map((at) => getStopLetter(region, at, MIDDLE_LANE)).join('')
  );
  return letters.join('') + (getStopLetter(regions.at(-1), column, lane) ?? '');
}

/** The run that these parameters (URLSearchParams) describe. */
export function createPreviewRun(params) {
  const wanted = readParams(params);
  const { seed, wind, crew, step, cards } = wanted;
  const started = startRun({ seed, wind, crew });
  if (step === 'gift') return started;

  const regions = Array.from({ length: wanted.region + 1 }, (_, i) => drawRegion(i, openStream(seed, 'region', i)));
  const packed = cards.reduce(addCard, wanted.keepsakes.reduce(addKeepsake, { ...started, asks: [], buttons: wanted.buttons ?? started.buttons }));
  const place = findStop(regions.at(-1), wanted) ?? { column: wanted.column ?? FIRST_COLUMN, lane: wanted.lane ?? MIDDLE_LANE };
  const there = { ...packed, regions, region: wanted.region, column: place.column, lane: place.lane, trail: tellTrail(regions, place) };
  if (!place.letter) return { ...there, step: 'chart', stop: null };

  const met = meetStop(there);
  if (met.step !== 'prepare') return met;
  const ready = { ...met, stop: changeStop(met.stop, wanted) };
  if (step === 'prepare') return ready;
  const begun = beginBattle(ready, { party: suggestParty(ready), laid: cards.slice(0, getLayLimit(ready)) });
  if (step === 'ended') return settleBattle({ ...begun, retellings: 0 }, { outcome: 'defeat' });
  if (step === 'reward') return settleBattle(begun, { outcome: 'victory', heroes: Object.fromEntries(begun.choices.party.map((id) => [id, { hp: 0.6, mp: 0.4 }])), turns: 9 });
  return begun;
}
