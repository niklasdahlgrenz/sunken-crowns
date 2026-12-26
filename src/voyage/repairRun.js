// What a save knows about voyages: `campaign.world.voyage`. A save can be old, edited by hand or damaged. The records and the tale
// under way are mended separately, so that a torn page never costs the book.

import { HERO_ORDER } from '../data/roster.js';
import { bondPairKey } from '../data/bonds.js';
import { CONSUMABLES } from '../data/runes.js';
import { ELEMENTS, TRIAD_CARDS } from '../data/triad.js';
import { BATTLE_WEATHERS } from '../data/battleWeather.js';
import { REGIONS } from '../data/voyage/battlefields.js';
import { BOSSES } from '../data/voyage/bosses.js';
import { CREW_SIZE, SMALLEST_HAND, START_HAND } from '../data/voyage/dials.js';
import { VOYAGE_DUELISTS } from '../data/voyage/duelists.js';
import { VOYAGE_EVENTS } from '../data/voyage/events.js';
import { DEEDS } from '../data/voyage/feats.js';
import { KEEPSAKES } from '../data/voyage/keepsakes.js';
import { MERCHANTS, PRICES } from '../data/voyage/merchants.js';
import { ROSTERS } from '../data/voyage/rosters.js';
import { ELITE_NAMES, GOALS, QUIRKS, TWISTS } from '../data/voyage/twists.js';
import { asCount, asList, asRecord, has, isIdIn, isRecord, knownOnly } from '../repair.js';
import { MOST_BUTTONS, MOST_COPIES, canEmbroider, canLoseCard, countCards, isDuelHand } from './cargo.js';
import { asHp, asMp, canBond } from './crew.js';
import { MOST_TELLINGS, PAGE_COUNT, createRecords } from './results.js';
import { BOSS_COLUMN, COLUMNS, FIRST_COLUMN, MIDDLE_LANE, REGION_COUNT, STOP_KINDS, getStopLetter, isGoodRegion } from './route.js';
import { RUN_VERSION, getStepOf, isParty, layOutGifts, meetStop, resumeRun } from './run.js';
import { PILES } from './stops.js';
import { STRONGEST_WIND, getWhim, getWhimById, getWindRules, isDateKey } from './winds.js';

const SIDES = 4;
const STEPS = ['gift', 'chart', 'prepare', 'battle', 'reward', 'event', 'duel', 'match', 'merchant', 'fire', 'treasure', 'ended'];
const PREPARED_AT = { battle: 'prepare', match: 'duel' }; // where that begins again which cannot be saved in its middle

const isCard = (id) => has(TRIAD_CARDS, id);
const isKeepsake = (id) => has(KEEPSAKES, id);
const isHero = (id) => HERO_ORDER.includes(id);
const isEvent = isIdIn(VOYAGE_EVENTS);
const isAnswerOf = (eventId) => (index) => isIndex(index, VOYAGE_EVENTS.find(({ id }) => id === eventId).answers);
const isFlag = (() => {
  const flags = new Set(['parcel_kept']);
  for (const { answers } of VOYAGE_EVENTS) answers.flatMap(({ effects }) => effects).forEach(({ flag }) => flag && flags.add(flag));
  return (flag) => flags.has(flag);
})();
const isIndex = (value, list) => Number.isInteger(value) && value >= 0 && value < list.length;
const atMost = (value, most, fallback = 0) => Math.min(most, asCount(value, fallback));
/** Entries of a record whose key and value pass, with the value mended by `mend`. */
const mendEntries = (raw, isKnown, mend) =>
  Object.fromEntries(
    Object.entries(asRecord(raw))
      .filter(([key]) => isKnown(key))
      .map(([key, value]) => [key, mend(value)])
      .filter(([, value]) => value)
  );
const isTrail = (raw) => typeof raw === 'string' && [...raw].every((letter) => has(STOP_KINDS, letter));
const asTrail = (raw) => (isTrail(raw) ? raw.slice(0, REGION_COUNT * COLUMNS) : '');

/** What a campaign without any voyage has. `wetPage` is set when a stored tale could not be read anymore, until it is said. */
export const createFreshVoyage = () => ({ run: null, daily: null, wetPage: false, records: createRecords() });

export function repairVoyage(raw) {
  const saved = asRecord(raw);
  const mendTale = (tale, kind) => {
    const run = tale ? repairRun(tale) : null;
    return run?.kind === kind ? run : null;
  };
  const run = mendTale(saved.run, 'tale');
  const daily = mendTale(saved.daily, 'daily');
  const wetPage = saved.wetPage === true || Boolean((saved.run && !run) || (saved.daily && !daily));
  return { run, daily, wetPage, records: repairRecords(saved.records) };
}

// ---------------------------------------------------------------------------
// The records
// ---------------------------------------------------------------------------
function repairRecords(raw) {
  const saved = asRecord(raw);
  const pages = atMost(saved.pages, PAGE_COUNT);
  return {
    voyages: asCount(saved.voyages),
    wins: asCount(saved.wins),
    returns: asCount(saved.returns),
    openWind: atMost(saved.openWind, STRONGEST_WIND),
    pages,
    bestTrail: atMost(saved.bestTrail, REGION_COUNT * COLUMNS),
    seenKeepsakes: knownOnly(saved.seenKeepsakes, isKeepsake),
    seenEvents: repairSeenEvents(saved.seenEvents),
    beatenBosses: knownOnly(saved.beatenBosses, (id) => has(BOSSES, id)),
    deeds: knownOnly(saved.deeds, (id) => has(DEEDS, id)),
    sailors: knownOnly(saved.sailors, isHero),
    dailyLast: repairDailyLast(saved.dailyLast),
    lastTelling: repairLastTelling(saved.lastTelling),
    tellings: asList(saved.tellings).filter((telling) => isDateKey(asRecord(telling).dateKey)).slice(0, MOST_TELLINGS).map(repairTelling),
  };
}

function repairSeenEvents(raw) {
  const seen = Object.entries(asRecord(raw)).filter(([id]) => isEvent(id));
  return Object.fromEntries(seen.map(([id, tried]) => [id, knownOnly(tried, isAnswerOf(id)).sort((a, b) => a - b)]));
}

function repairDailyLast(raw) {
  const { dateKey, points, trail, isWon, interruptions } = asRecord(raw);
  if (!isDateKey(dateKey)) return null;
  return { dateKey, points: asCount(points), trail: asTrail(trail), isWon: isWon === true, interruptions: asCount(interruptions) };
}

function repairLastTelling(raw) {
  const { isWon, boss, lastKeepsake } = asRecord(raw);
  if (isWon !== true && !has(BOSSES, boss)) return null;
  return { isWon: isWon === true, boss: isWon === true ? null : boss, lastKeepsake: isKeepsake(lastKeepsake) ? lastKeepsake : null };
}

const repairTelling = ({ dateKey, kind, wind, crew, isWon, trail, keepsakes }) => ({
  dateKey,
  kind: kind === 'daily' ? 'daily' : 'tale',
  wind: atMost(wind, STRONGEST_WIND),
  crew: knownOnly(crew, isHero),
  isWon: isWon === true,
  trail: asTrail(trail),
  keepsakes: knownOnly(keepsakes, isKeepsake),
});

// ---------------------------------------------------------------------------
// A tale under way
// ---------------------------------------------------------------------------
/** The bones of a tale. Without them there is none, and nothing soft can replace them. */
function hasGoodBones(raw) {
  if (!isRecord(raw) || raw.version !== RUN_VERSION || !Number.isFinite(raw.seed)) return false;
  if (raw.kind !== 'tale' && !(raw.kind === 'daily' && isDateKey(raw.dateKey))) return false;
  if (asList(raw.crew).length !== CREW_SIZE || knownOnly(raw.crew, isHero).length !== CREW_SIZE) return false;
  const regions = asList(raw.regions);
  if (!isIndex(raw.region, regions) || regions.length > REGION_COUNT) return false;
  if (!regions.every((region, i) => isGoodRegion(i, region))) return false;
  return isPosition(regions[raw.region], raw.column, raw.lane) && isStepAt(raw.column, raw.step);
}

/** Before the first stop of a region there is only the chart, and after a boss there is none. */
function isStepAt(column, step) {
  if (column === FIRST_COLUMN) return ['gift', 'chart', 'ended'].includes(step);
  return STEPS.includes(step) && step !== 'gift' && !(column === BOSS_COLUMN && step === 'chart');
}

const isPosition = (region, column, lane) =>
  (column === FIRST_COLUMN && lane === MIDDLE_LANE) || (Number.isInteger(column) && getStopLetter(region, column, lane) !== null);

/** A tale that can be told on, or null. One that was saved in the middle of a battle or a game of cards begins that again. */
export function repairRun(raw) {
  if (!hasGoodBones(raw)) return null;
  const run = mendStop(mendSoftParts(raw), raw);
  if (run.step !== 'battle') return resumeRun(run);
  const before = isRecord(raw.before) && raw.before.step === 'prepare' ? repairRun({ ...raw.before, before: null }) : null;
  return resumeRun({ ...run, before });
}

function mendSoftParts(raw) {
  const { version, kind, seed, region, column, lane, step } = raw;
  const wind = kind === 'daily' ? 0 : atMost(raw.wind, STRONGEST_WIND);
  const rules = getWindRules(wind);
  const crew = [...raw.crew];
  const keepsakes = knownOnly(raw.keepsakes, isKeepsake);
  const { hand, asleep } = mendHand(raw);
  const isHeld = (id) => has(hand, id);
  const loan = asRecord(raw.loan);
  return {
    version,
    kind,
    dateKey: kind === 'daily' ? raw.dateKey : null,
    whim: kind === 'daily' ? (getWhimById(raw.whim) ?? getWhim(raw.dateKey)).id : null,
    seed: seed >>> 0,
    wind,
    crew,
    vitals: Object.fromEntries(crew.map((id) => [id, mendVitals(asRecord(raw.vitals)[id])])),
    regions: raw.regions.slice(0, region + 1).map(({ kinds, links }) => ({ kinds, links: [...links] })),
    region,
    column,
    lane,
    step,
    stop: null,
    asks: [],
    trail: asTrail(raw.trail),
    hand,
    asleep,
    threads: mendEntries(raw.threads, isHeld, (n) => atMost(n, MOST_BUTTONS)),
    sideThreads: mendEntries(raw.sideThreads, isHeld, (sides) => asList(sides).length === SIDES && sides.map((n) => asCount(n))),
    keepsakes,
    loan: isKeepsake(loan.id) && !keepsakes.includes(loan.id) ? { id: loan.id, region } : null,
    buttons: atMost(raw.buttons, MOST_BUTTONS, rules.startButtons),
    supplies: Object.fromEntries(
      Object.entries(asRecord(raw.supplies))
        .filter(([id, n]) => has(CONSUMABLES, id) && asCount(n) > 0)
        .map(([id, n]) => [id, atMost(n, CONSUMABLES[id].maxStack)])
    ),
    bonds: mendEntries(raw.bonds, (key) => isPairOf(crew, key), () => 'A'),
    next: mendPromise(raw.next),
    flags: knownOnly(raw.flags, isFlag),
    piles: Object.fromEntries(PILES.map((name) => [name, knownOnly(asRecord(raw.piles)[name], (id) => typeof id === 'string')])),
    valor: atMost(raw.valor, 100),
    compassUsed: Array.from({ length: REGION_COUNT }, (_, i) => asList(raw.compassUsed)[i] === true),
    retellings: atMost(raw.retellings, rules.retellings),
    attempt: asCount(raw.attempt),
    interruptions: asCount(raw.interruptions),
    tally: Object.fromEntries(['stops', 'battles', 'bosses', 'standing', 'turns'].map((key) => [key, asCount(asRecord(raw.tally)[key])])),
    letter: kind === 'daily' ? null : repairLastTelling(raw.letter),
    seen: { keepsakes: knownOnly(asRecord(raw.seen).keepsakes, isKeepsake), events: repairSeenEvents(asRecord(raw.seen).events) },
    deeds: knownOnly(raw.deeds, (id) => has(DEEDS, id)),
    choices: null,
    before: null,
    ending: step === 'ended' ? { isWon: asRecord(raw.ending).isWon === true } : null,
  };
}

function isPairOf(crew, key) {
  const [a, b] = key.split('+');
  return crew.includes(a) && crew.includes(b) && bondPairKey(a, b) === key;
}

function mendVitals(raw) {
  const { hp, mp } = asRecord(raw);
  return { hp: asHp(Number.isFinite(hp) ? hp : 1), mp: asMp(Number.isFinite(mp) ? mp : 1) };
}

/** Fewer than five cards are filled up with those everybody starts with. */
function mendHand(raw) {
  const hand = {};
  for (const [id, copies] of Object.entries(asRecord(raw.hand))) {
    if (isCard(id) && asCount(copies) > 0) hand[id] = atMost(copies, MOST_COPIES);
  }
  for (const id of START_HAND) if (countCards({ hand }) < SMALLEST_HAND) hand[id] ??= 1;
  const asleep = [];
  for (const id of asList(raw.asleep)) {
    if (has(hand, id) && asleep.filter((other) => other === id).length < hand[id]) asleep.push(id);
  }
  return { hand, asleep };
}

const OPENING_NUMBERS = ['ct', 'foeCt', 'heal', 'foeMov', 'jmp', 'crit', 'foeHurt', 'late'];
/** Only what an event can promise: see `next` in data/voyage/events.js. */
function mendPromise(raw) {
  if (!isRecord(raw)) return null;
  const promise = {};
  if (has(TWISTS, raw.twist)) promise.twist = raw.twist;
  if (has(BATTLE_WEATHERS, raw.weather)) promise.weather = raw.weather;
  if (asCount(raw.foeLevel) > 0) promise.foeLevel = atMost(raw.foeLevel, 9);
  if (asCount(raw.valor) > 0) promise.valor = atMost(raw.valor, 100);
  if (isRecord(raw.opening)) {
    const numbers = OPENING_NUMBERS.filter((key) => Number.isFinite(raw.opening[key]));
    const opening = Object.fromEntries(numbers.map((key) => [key, raw.opening[key]]));
    if (raw.opening.aegis === 'all') opening.aegis = 'all';
    if (raw.opening.mp === 'full') opening.mp = 'full';
    if (Object.keys(opening).length > 0) promise.opening = opening;
  }
  return Object.keys(promise).length > 0 ? promise : null;
}

// ---------------------------------------------------------------------------
// What waits at the stop
// ---------------------------------------------------------------------------
const isOneOf = (...values) => (value) => values.includes(value);
const isNothingOr = (isKnown) => (value) => value === null || isKnown(value);
const isListOf = (isKnown) => (list) => Array.isArray(list) && list.every(isKnown);
const isText = (value) => typeof value === 'string';
const isWhole = (value) => Number.isInteger(value) && value >= 0;
const isYesOrNo = (value) => typeof value === 'boolean';

const FIGHT = {
  goal: (id) => has(GOALS, id),
  twist: isNothingOr((id) => has(TWISTS, id)),
  weather: (id) => has(BATTLE_WEATHERS, id),
  quirks: isListOf((id) => has(QUIRKS, id)),
};
const FIELD = {
  ...FIGHT,
  battlefield: (id, run) => REGIONS[run.region].battlefields.includes(id),
  roster: (index, run) => isIndex(index, ROSTERS[run.region]),
  boss: isOneOf(null),
};

/** The fields of every kind of stop, each with the test it has to pass. Fields that are not here are left out. */
const STOP_FIELDS = {
  gift: { keepsakes: isListOf(isKeepsake) },
  battle: { ...FIELD, isElite: isOneOf(false), name: isOneOf(null) },
  elite: { ...FIELD, isElite: isOneOf(true), name: isOneOf(...ELITE_NAMES) },
  boss: {
    ...FIGHT,
    battlefield: (id, run) => id === REGIONS[run.region].bossField,
    boss: (id, run) => id === REGIONS[run.region].boss,
    roster: isOneOf(null),
    isElite: isOneOf(false),
    name: isOneOf(null),
  },
  event: {
    event: isEvent,
    answer: (index, run, stop) => index === null || (isEvent(stop.event) && isAnswerOf(stop.event)(index)),
    outcome: (value) => isOneOf(null, 'right', 'wrong')(value) || isWhole(value),
    stays: isWhole,
    gains: Array.isArray,
    skipTo: isOneOf(null, 'campfire'),
  },
  duel: {
    duelist: isNothingOr(isIdIn(VOYAGE_DUELISTS)),
    deck: (cards, run, stop) => (stop.duelist === null ? cards === null : isListOf(isCard)(cards) && cards.length === SMALLEST_HAND),
    tiles: (tiles) => isListOf(isNothingOr((id) => has(ELEMENTS, id)))(tiles) && tiles.length === 9,
    starter: isOneOf('player', 'opponent'),
    stars: isWhole,
    prize: isWhole,
    sewn: isNothingOr(isCard),
    stake: (stake, run, stop) => stake === (stop.duelist === null ? 'any_card_twice' : null),
  },
  merchant: {
    merchant: isIdIn(MERCHANTS),
    keepsakes: isListOf((id) => isKeepsake(id) && has(PRICES.keepsake, KEEPSAKES[id].rarity)),
    cards: isListOf(isCard),
    supplies: isListOf((id) => has(PRICES.supply, id)),
    sold: isListOf(isText),
  },
  treasure: { keepsakes: isListOf(isKeepsake) },
  fire: { done: isOneOf(null, 'rest', 'embroider', 'story'), isThanked: isYesOrNo },
  reward: {
    from: isOneOf('battle', 'elite', 'boss', 'duel', 'mirror'),
    outcome: isOneOf(null, 'win', 'draw', 'lose'),
    buttons: Number.isInteger,
    isThanked: isYesOrNo,
  },
};

/** Which kinds of stops can wait where, by the letter on the chart. Rewards follow battles and duels, a duel can follow an event. */
const KINDS_AT = {
  o: ['battle', 'reward'], b: ['battle', 'reward'], e: ['elite', 'reward'], k: ['boss', 'reward'], d: ['duel', 'reward'],
  v: ['event', 'duel', 'reward'], m: ['merchant'], t: ['treasure'], f: ['fire'],
};

function readStop(run, raw) {
  if (!isRecord(raw) || !has(STOP_FIELDS, raw.kind)) return null;
  const letter = getStopLetter(run.regions[run.region], run.column, run.lane);
  const kinds = run.column === FIRST_COLUMN ? ['gift'] : KINDS_AT[letter];
  if (!kinds.includes(raw.kind) || getStepOf(raw) !== (PREPARED_AT[run.step] ?? run.step)) return null;
  const fields = Object.entries(STOP_FIELDS[raw.kind]);
  if (!fields.every(([name, isGood]) => raw[name] !== undefined && isGood(raw[name], run, raw))) return null;
  const stop = { kind: raw.kind, ...Object.fromEntries(fields.map(([name]) => [name, raw[name]])) };
  return stop.gains ? { ...stop, gains: stop.gains.filter(isGain) } : stop;
}

const isShare = (value) => Number.isFinite(value) && Math.abs(value) <= 1;
const GAINS = {
  buttons: ({ n }) => Number.isInteger(n),
  health: ({ share, heroId }) => isShare(share) && (heroId === undefined || isHero(heroId)),
  card: ({ id }) => isCard(id),
  lostCard: ({ id }) => isCard(id),
  thread: ({ id }) => isCard(id),
  asleep: ({ id }) => isCard(id),
  awake: () => true,
  keepsake: ({ id }) => isKeepsake(id),
  loan: ({ id }) => isKeepsake(id),
  supply: ({ id, n }) => has(CONSUMABLES, id) && isWhole(n),
};
const isGain = (gain) => isRecord(gain) && has(GAINS, gain.kind) && GAINS[gain.kind](gain);

/** A question that cannot be answered anymore would keep the ship at its stop for ever, so it goes. */
const ASKS = {
  keepsake: ({ options }) => isListOf(isKeepsake)(options),
  card: ({ options, orButtons }) => isListOf(isCard)(options) && isWhole(orButtons),
  thread: (question, run) => Object.keys(run.hand).some((id) => canEmbroider(run, id)),
  lose: (question, run) => canLoseCard(run),
  bond: (question, run) => run.crew.some((a) => run.crew.some((b) => canBond(run, a, b))),
  double: ({ options }, run) => isListOf((id) => isCard(id) && run.hand[id] > 0)(options) && options.length > 0,
};
const isGoodAsk = (run) => (question) => isRecord(question) && has(ASKS, question.kind) && ASKS[question.kind](question, run);

function readChoices(run, raw) {
  const { party, laid, weather, hand } = asRecord(raw);
  if (isListOf(isCard)(hand) && isDuelHand(run, hand)) return { hand };
  if (!isParty(run, asList(party))) return null;
  return { party, laid: asList(laid).filter(isCard), weather: has(BATTLE_WEATHERS, weather) ? weather : null };
}

/** Puts the stop back as it was. If it cannot be read it is drawn anew, and a lost reward is an empty one. */
function mendStop(run, raw) {
  if (run.step === 'chart' || run.step === 'ended') return run;
  const stop = readStop(run, raw.stop);
  if (stop) return { ...run, stop, asks: asList(raw.asks).filter(isGoodAsk(run)), choices: readChoices(run, raw.choices) };
  if (run.step === 'gift') return layOutGifts(run);
  if (run.step === 'reward') return { ...run, stop: { kind: 'reward', from: 'battle', outcome: null, buttons: 0, isThanked: false } };
  return meetStop(run);
}
