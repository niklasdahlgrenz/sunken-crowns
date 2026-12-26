// How hard the tale blows, and what is different tonight.

import { WHIMS, WINDS } from '../data/voyage/winds.js';
import { fnv1a } from './random.js';

export const STRONGEST_WIND = WINDS.length - 1;

/** The rules of a wind with those of all weaker ones. Nothing else in the code asks for the number of the wind. */
export function getWindRules(wind) {
  return Object.assign({}, ...WINDS.slice(0, wind + 1).map(({ rules }) => rules));
}

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
/** “II Thin Soup”; the plain wind has no number. */
export const formatWind = (wind) => `${ROMAN[wind]} ${WINDS[wind].name}`.trim();

// ---------------------------------------------------------------------------
// Tonight's tale
// ---------------------------------------------------------------------------
const twoDigits = (number) => String(number).padStart(2, '0');

/** A date of the player's own calendar as 'YYYY-MM-DD'. */
export function getDateKey(date = new Date()) {
  return `${String(date.getFullYear()).padStart(4, '0')}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

/** Whether this is the key of a day that exists. */
export function isDateKey(key) {
  if (typeof key !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(key)) return false;
  const [year, month, day] = key.split('-').map(Number);
  return getDateKey(new Date(year, month - 1, day)) === key;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December',
];
/** “December 24” */
export function formatDateKey(key) {
  const [, month, day] = key.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

export const getDailySeed = (dateKey) => fnv1a(`endless-sky/${dateKey}`);
export const getWhim = (dateKey) => WHIMS[fnv1a(`whim/${dateKey}`) % WHIMS.length];
export const getWhimById = (id) => WHIMS.find((whim) => whim.id === id) ?? null;
