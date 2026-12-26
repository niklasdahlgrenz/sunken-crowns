// What is left when a tale is told: points to compare, a line to copy, what the campaign gets, and the records of the book.
// Nothing here pays anything. `closeTelling` says what is owed; `campaign.closeVoyage` (src/state.js) pays it.

import { TRIAD_CARDS } from '../data/triad.js';
import { REGIONS } from '../data/voyage/battlefields.js';
import { POINTS, RARE_CARD_WINDS, TAKEN_HOME } from '../data/voyage/dials.js';
import { noteDeed } from './effects.js';
import { openStream, shuffle } from './random.js';
import { getStopNumber } from './route.js';
import { STRONGEST_WIND, formatDateKey, getWindRules } from './winds.js';

export const MOST_TELLINGS = 10;
export const PAGE_COUNT = STRONGEST_WIND + 1;

export const createRecords = () => ({
  voyages: 0, // tales told, whatever their end
  wins: 0,
  returns: 0, // turned for home
  openWind: 0, // the strongest wind that may be chosen
  pages: 0, // of the true story, 0 to 9; one for the first victory at each wind
  bestTrail: 0, // the furthest stop, 1 to 18
  seenKeepsakes: [],
  seenEvents: {}, // event id -> the answers tried, by index
  beatenBosses: [],
  deeds: [], // for the feats, see data/voyage/feats.js
  sailors: [], // heroes who have sailed; they may sail again in New Game+
  dailyLast: null, // { dateKey, points, trail, isWon, interruptions }
  lastTelling: null, // { isWon, boss, lastKeepsake } for the letter in the bottle
  tellings: [], // the last ten: { dateKey, kind, wind, crew, isWon, trail, keepsakes }
});

/** A tale counts once a battle of it is won. Otherwise setting out and turning around would be the best-paid work in the sky. */
export const isTold = (run) => run.tally.battles > 0;

export function getPoints(run) {
  const { stops, bosses, standing } = run.tally;
  const isUntouched = run.ending?.isWon && run.retellings === getWindRules(run.wind).retellings;
  return (
    stops * POINTS.stop + bosses * POINTS.boss + standing * POINTS.standing + run.buttons * POINTS.button +
    (isUntouched ? POINTS.noRetelling : 0)
  );
}

const GLYPHS = { o: '⚔', b: '⚔', e: '♜', d: '🃏', v: '?', m: '●', t: '✦', f: '🔥', k: '♛' };
export const getGlyph = (letter) => GLYPHS[letter];

/** The stops of a trail as signs, region by region: every region begins with its opening battle. */
export function formatTrail(trail) {
  return trail.split(/(?=o)/).map((region) => [...region].map(getGlyph).join('')).join(' ');
}

/** Three lines about tonight's tale for the clipboard. They give nothing away. */
export function getShareText({ dateKey, trail, isWon, points, interruptions }) {
  const region = REGIONS[Math.max(0, trail.split('o').length - 2)].name;
  return [
    `The Endless Sky, ${formatDateKey(dateKey)}`,
    `${formatTrail(trail)}${interruptions > 0 ? ` ↺${interruptions}` : ''}`,
    `${isWon ? 'Told to the end' : `Turned for home in ${region}`} · ${points.toLocaleString('en-US')} points`,
  ].join('\n');
}

/**
 * What the tale is worth to the campaign:
 *   gold, shards, sp      `sp` for each of `crew` who has joined
 *   cards                 cards of the hand, of which the player may take one home; empty after turning back
 *   page, wind            the index of a new page of the true story and the wind that opens, or null
 *   rareCards             cards of level 5 in the order of preference, the first one the album misses is given
 */
export function getTakenHome(run, records) {
  const { isWon } = run.ending;
  const isFirstAtWind = isWon && records.pages <= run.wind;
  const isNewDate = run.kind === 'daily' && !(records.dailyLast?.dateKey >= run.dateKey);
  const parts = isTold(run)
    ? [isWon ? TAKEN_HOME.won : TAKEN_HOME.home[run.region], isFirstAtWind && TAKEN_HOME.firstAtWind, isNewDate && TAKEN_HOME.daily]
    : [];
  const add = (key) => parts.reduce((sum, part) => sum + (part?.[key] ?? 0), 0);
  const level5 = Object.keys(TRIAD_CARDS).filter((id) => TRIAD_CARDS[id].level === 5);
  return {
    gold: add('gold'),
    shards: add('shards'),
    sp: add('sp'),
    crew: run.crew,
    cards: isWon ? Object.keys(run.hand) : [],
    page: isFirstAtWind ? run.wind : null,
    wind: isFirstAtWind && run.wind < STRONGEST_WIND ? run.wind + 1 : null,
    rareCards: isFirstAtWind && RARE_CARD_WINDS.includes(run.wind) ? shuffle(level5, openStream(run.seed, 'rare')) : [],
  };
}

/** Everything the last screen shows. The records are those from before the tale is closed. */
export function describeEnding(run, records) {
  const telling = summarize(run);
  return {
    isWon: run.ending.isWon,
    region: REGIONS[run.region].name,
    stop: getStopNumber(run),
    points: telling.points,
    keepsakes: run.keepsakes,
    takenHome: getTakenHome(run, records),
    shareText: run.kind === 'daily' ? getShareText({ ...telling, dateKey: run.dateKey }) : null,
  };
}

const summarize = (run) => ({
  dateKey: run.dateKey, points: getPoints(run), trail: run.trail, isWon: run.ending.isWon, interruptions: run.interruptions,
});

/** What the book has learned from a tale so far, also while it is being told. */
export function rememberSeen(records, run) {
  const seenEvents = { ...records.seenEvents };
  for (const [id, answers] of Object.entries(run.seen.events)) {
    seenEvents[id] = [...new Set([...(seenEvents[id] ?? []), ...answers])].sort((a, b) => a - b);
  }
  const join = (list, more) => [...new Set([...list, ...more])];
  return {
    ...records,
    seenEvents,
    seenKeepsakes: join(records.seenKeepsakes, run.seen.keepsakes),
    beatenBosses: join(records.beatenBosses, REGIONS.slice(0, run.tally.bosses).map(({ boss }) => boss)),
    deeds: join(records.deeds, run.deeds),
    bestTrail: Math.max(records.bestTrail, getStopNumber(run)),
  };
}

/** The records after a tale that has ended. `today` is the date key for the book. */
export function rememberTelling(records, run, today) {
  const { isWon } = run.ending;
  const { kind, wind, crew, trail, keepsakes } = run;
  const isLatest = kind === 'daily' && !(records.dailyLast?.dateKey > run.dateKey);
  const learned = {
    ...rememberSeen(records, isWon && wind === STRONGEST_WIND ? noteDeed(run, 'real_ending') : run),
    dailyLast: isLatest ? summarize(run) : records.dailyLast,
  };
  if (!isTold(run)) return learned;
  const pages = isWon ? Math.max(records.pages, wind + 1) : records.pages;
  return {
    ...learned,
    voyages: records.voyages + 1,
    wins: records.wins + (isWon ? 1 : 0),
    returns: records.returns + (isWon ? 0 : 1),
    pages,
    openWind: Math.min(STRONGEST_WIND, Math.max(records.openWind, pages)),
    sailors: [...new Set([...records.sailors, ...crew])],
    lastTelling: { isWon, boss: isWon ? null : REGIONS[run.region].boss, lastKeepsake: keepsakes.at(-1) ?? null },
    tellings: [{ dateKey: run.dateKey ?? today, kind, wind, crew, isWon, trail, keepsakes }, ...records.tellings].slice(0, MOST_TELLINGS),
  };
}

// ---------------------------------------------------------------------------
// The two places in the save
// ---------------------------------------------------------------------------
/** Under which name `campaign.world.voyage` keeps a run: 'run', or 'daily' for tonight's tale. */
export const getPlace = (kind) => (kind === 'daily' ? 'daily' : 'run');

/**
 * Closes a tale that has ended: its place is free again and the records know about it. Returns { voyage, takenHome }, or null if
 * there is none that has ended.
 */
export function closeTelling(voyage, kind, today) {
  const run = voyage[getPlace(kind)];
  if (run?.step !== 'ended') return null;
  const records = rememberTelling(voyage.records, run, today);
  return { voyage: { ...voyage, [getPlace(kind)]: null, records }, takenHome: getTakenHome(run, voyage.records) };
}

/**
 * How things stand with tonight's tale: 'new', 'under way', 'told', or 'old' if one of an earlier date was never finished. An old one
 * can be told on; beginning tonight's ends it.
 */
export function getDailyState({ daily, records }, today) {
  if (daily) return daily.dateKey === today ? 'under way' : 'old';
  return records.dailyLast?.dateKey === today ? 'told' : 'new';
}
