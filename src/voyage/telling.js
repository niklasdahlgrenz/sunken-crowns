// What the screens of a voyage say about the place where the ship is. Which of several lines is told comes from the seed, so it is
// the same whenever somebody looks.

import { HERO_DEFS } from '../data/roster.js';
import { CONSUMABLES } from '../data/runes.js';
import { TRIAD_CARDS } from '../data/triad.js';
import { BOSSES } from '../data/voyage/bosses.js';
import { KEEPSAKES } from '../data/voyage/keepsakes.js';
import { MERCHANTS } from '../data/voyage/merchants.js';
import {
  DUEL_LINES, ELITE_LINES, FIELD_TALES, FIRE_TALE, GIFT_LINE, LETTERS, LETTER_TRICKS, MIRROR_LINES, TREASURE_TALES, VICTORY_LINES,
} from '../data/voyage/tales.js';
import { GOALS, TWISTS, getEliteName } from '../data/voyage/twists.js';
import { VOYAGE_DUELISTS } from '../data/voyage/duelists.js';
import { getAnswerBar, getEvent, getRiddle } from './effects.js';
import { openStream, pickOne, shuffle } from './random.js';
import { getStopNumber } from './route.js';
import { describeClaims } from './riddle.js';
import { getRegion, listFoes } from './stops.js';

const NUMBERS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const capitalize = (word) => word[0].toUpperCase() + word.slice(1);

/** Fills `{name}` and the like into a text. */
const fill = (text, words) => text.replace(/\{(\w+)\}/g, (whole, key) => words[key] ?? whole);

const pickLine = (run, lines) => pickOne(lines, openStream(run.seed, 'telling', getStopNumber(run)));

/** One line after the other in an order of the voyage's own, so that nothing is told twice before everything has been told. */
const takeTurns = (run, label, lines, turn) => shuffle(lines, openStream(run.seed, 'telling', label))[turn % lines.length];
/** How many stops of a kind the ship has met before this one. */
const countBefore = (run, letter) => run.trail.slice(0, -1).split(letter).length - 1;

/** A name in the middle of a sentence: “before the First Falconer”. */
const inSentence = (name) => name.replace(/^The /, 'the ');
const getBossName = (id) => BOSSES[id].guise.name;

const tellBattle = (run) => {
  const { battlefield, isElite, name, quirks } = run.stop;
  const { title, lines } = FIELD_TALES[battlefield];
  const count = NUMBERS[listFoes(run).length];
  if (isElite) {
    const line = takeTurns(run, 'elite', ELITE_LINES, countBefore(run, 'e'));
    return { title: getEliteName(name, quirks), line: fill(line, { name: inSentence(name) }) };
  }
  return { title, line: fill(pickLine(run, lines), { count, Count: capitalize(count) }) };
};

const TELL = {
  gift: () => ({ title: 'Before They Sailed', line: GIFT_LINE }),
  battle: tellBattle,
  elite: tellBattle,
  boss: ({ stop }) => ({ title: BOSSES[stop.boss].title.title, line: BOSSES[stop.boss].title.subtitle }),
  event: ({ stop }) => ({ title: getEvent(stop.event).title, line: null }),
  duel: ({ stop }) => {
    const duelist = VOYAGE_DUELISTS.find(({ id }) => id === stop.duelist);
    if (!duelist) return { title: getEvent('mirror_duel').title, line: '‘I never lose to him.’' };
    return { title: duelist.name, line: duelist.quote };
  },
  merchant: ({ stop }) => MERCHANTS.find(({ id }) => id === stop.merchant),
  treasure: (run) => takeTurns(run, 'treasure', TREASURE_TALES, countBefore(run, 't')),
  fire: (run) => ({
    title: fill(FIRE_TALE.title, { boss: inSentence(getBossName(getRegion(run).boss)) }),
    line: takeTurns(run, 'fire', FIRE_TALE.lines, run.region),
  }),
  reward: (run) => {
    const { from, outcome } = run.stop;
    if (from === 'duel' || from === 'mirror') return { title: null, line: (from === 'duel' ? DUEL_LINES : MIRROR_LINES)[outcome] };
    return from === 'boss'
      ? { title: null, line: BOSSES[getRegion(run).boss].beaten }
      : { title: takeTurns(run, 'victory', VICTORY_LINES, run.tally.battles), line: null };
  },
};

/** Title and line of the stop where the ship is, either may be null: { title, line }. */
export function tellStop(run) {
  const { title = null, line = null } = run.stop ? TELL[run.stop.kind](run) : {};
  return { title, line };
}

/** Goal and twist of the battle ahead in words: { goal, rule, twist }, where a twist is { name, line, text } or null. */
export function tellConditions({ stop }) {
  const { text, rule = null } = GOALS[stop.goal];
  const twist = TWISTS[stop.twist];
  return { goal: text, rule, twist: twist ? { name: twist.name, line: `“But wait— ${twist.line}”`, text: twist.text } : null };
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------
/** The letter in the bottle, as the last tale ended. */
function readLetter({ letter }) {
  if (!letter) return LETTERS.first;
  return letter.isWon ? LETTERS.won : fill(LETTERS.home, { boss: getBossName(letter.boss), trick: LETTER_TRICKS[letter.boss] });
}

/** What followed from the answer, as paragraphs, or null while nothing has been answered. */
function tellOutcome(event, { answer, outcome, stays }) {
  const given = answer === null ? stays > 0 && event.answers.find((other) => other.stays) : event.answers[answer];
  if (!given) return null;
  const chance = given.effects.find((effect) => effect.oneOf)?.oneOf[outcome]?.[1];
  return [given.result, event[outcome]?.result, chance].filter(Boolean);
}

/**
 * The event under way for the screen: { id, title, speaker, painting, text, answers, told, gains }.
 *   answers   { index, label, hint, price, bar }; `bar` says why it cannot be chosen, see getAnswerBar, or is null
 *   told      paragraphs about what followed, null before an answer
 *   gains     what was gained or lost, in a few words each
 */
export function describeEvent(run) {
  const event = getEvent(run.stop.event);
  const words = {
    ...(event.puzzle && { claims: describeClaims(getRiddle(run)) }),
    letter: readLetter(run),
  };
  return {
    id: event.id,
    title: event.title,
    speaker: event.speaker,
    painting: `./assets/${event.painting}.jpg`,
    text: event.text.map((paragraph) => fill(paragraph, words)),
    answers: event.answers.map((answer, index) => ({
      index, label: answer.label, hint: answer.hint ?? null, price: answer.price ?? 0, bar: getAnswerBar(run, event, answer),
    })),
    told: tellOutcome(event, run.stop),
    gains: run.stop.gains.map(describeGain),
  };
}

const signed = (n) => `${n < 0 ? '−' : '+'}${Math.abs(n)}`;
const cardName = (id) => TRIAD_CARDS[id].name;
const GAINS = {
  buttons: ({ n }) => `${signed(n)} ${Math.abs(n) === 1 ? 'button' : 'buttons'}`,
  health: ({ share, heroId }) => `${heroId ? HERO_DEFS[heroId].name : 'Everyone'} ${signed(Math.round(share * 100))}% health`,
  card: ({ id }) => `New card: ${cardName(id)}`,
  lostCard: ({ id }) => `Given away: ${cardName(id)}`,
  thread: ({ id }) => `Embroidered: ${cardName(id)}, +1 on all sides`,
  asleep: ({ id }) => `Asleep until the next fire: ${cardName(id)}`,
  awake: () => 'All cards are awake',
  keepsake: ({ id }) => `Keepsake: ${KEEPSAKES[id].name}`,
  loan: ({ id }) => `Borrowed until the next boss is beaten: ${KEEPSAKES[id].name}`,
  supply: ({ id, n }) => `${signed(n)} ${CONSUMABLES[id].name}`,
};
/** An entry of `gains` in a few words. */
export const describeGain = (gain) => GAINS[gain.kind](gain);
