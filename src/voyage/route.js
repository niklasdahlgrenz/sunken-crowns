// The chart of a voyage: three regions of six columns. Column 0 is a battle, columns 1 to 3 have three lanes to choose from,
// column 4 is the campfire and column 5 the boss.
//
// A region is { kinds, links }. `kinds` holds the nine stops of columns 1 to 3 as letters, column by column. `links` holds two
// numbers from 0 to 7: which of LINK_PATTERNS lies between columns 1 and 2, and between columns 2 and 3.

import { hasKeepsake } from './cargo.js';
import { shuffle } from './random.js';

export const REGION_COUNT = 3;
export const COLUMNS = 6;
export const FIRST_COLUMN = -1; // where the ship lies when a region begins, before its opening battle
export const FIRE_COLUMN = 4;
export const BOSS_COLUMN = 5;
export const MIDDLE_LANE = 1; // the only lane of the columns without a choice
const LANES = [0, 1, 2];

/** The letters of the chart and of `run.trail`. */
export const STOP_KINDS = {
  o: 'opening', b: 'battle', e: 'elite', d: 'duel', v: 'event', m: 'merchant', t: 'treasure', f: 'fire', k: 'boss',
};
const REGION_LETTERS = [...'bbbedvvmt'];

/** The ways between two columns beside the three straight ones, as [from lane, to lane]. They never cross. */
export const LINK_PATTERNS = [
  [[0, 1]], [[1, 0]], [[1, 2]], [[2, 1]],
  [[0, 1], [1, 2]], [[1, 0], [2, 1]], [[0, 1], [2, 1]], [[1, 0], [1, 2]],
];

/** How many battles, elites included, a path meets in columns 1 to 3: at least and at most. */
export const BATTLES_PER_PATH = [1, 2];
const MOST_DRAWS = 2000;

/** Used if no good region is found, which has never been seen to happen. */
export const FALLBACK_REGIONS = [
  { kinds: 'bvbdetbvm', links: [0, 3] },
  { kinds: 'bbvedmvtb', links: [7, 4] },
  { kinds: 'vvmtdbbbe', links: [5, 1] },
];

const kindAt = (kinds, column, lane) => kinds[(column - 1) * 3 + lane];
const isFight = (letter) => letter === 'b' || letter === 'e';

/** The lanes of the next column that can be reached from a stop in column 1 or 2. */
function getLinkedLanes(links, column, lane) {
  const across = LINK_PATTERNS[links[column - 1]].filter(([from]) => from === lane).map(([, to]) => to);
  return [lane, ...across].sort();
}

/** Every way through columns 1 to 3, as three lanes. */
export function listPaths({ links }) {
  return LANES.flatMap((first) =>
    getLinkedLanes(links, 1, first).flatMap((second) =>
      getLinkedLanes(links, 2, second).map((third) => [first, second, third])
    )
  );
}

/**
 * Whether a region is worth sailing through:
 *   nobody meets the same kind of stop twice in a row, and after the opening battle there is a way without another one
 *   column 1 has no elite and no treasure, and in the first region no merchant, because there is nothing to spend yet
 *   every path has one or two battles, and at least one path leads around the elite
 */
export function isGoodRegion(regionIndex, region) {
  const { kinds, links } = region ?? {};
  if (typeof kinds !== 'string' || [...kinds].sort().join('') !== [...REGION_LETTERS].sort().join('')) return false;
  if (!Array.isArray(links) || links.length !== 2 || !links.every((n) => Number.isInteger(n) && LINK_PATTERNS[n])) return false;

  const firstColumn = kinds.slice(0, 3);
  if (/[et]/.test(firstColumn) || firstColumn === 'bbb') return false;
  if (regionIndex === 0 && firstColumn.includes('m')) return false;

  let canAvoidElite = false;
  for (const lanes of listPaths(region)) {
    const met = lanes.map((lane, i) => kindAt(kinds, i + 1, lane));
    if (met[0] === met[1] || met[1] === met[2]) return false;
    const fights = met.filter(isFight).length;
    if (fights < BATTLES_PER_PATH[0] || fights > BATTLES_PER_PATH[1]) return false;
    canAvoidElite ||= !met.includes('e');
  }
  return canAvoidElite;
}

/** Shuffles the stops of a region until they make a good one. */
export function drawRegion(regionIndex, random) {
  const drawPattern = () => Math.floor(random() * LINK_PATTERNS.length);
  for (let i = 0; i < MOST_DRAWS; i++) {
    const region = { kinds: shuffle(REGION_LETTERS, random).join(''), links: [drawPattern(), drawPattern()] };
    if (isGoodRegion(regionIndex, region)) return region;
  }
  return FALLBACK_REGIONS[regionIndex];
}

/** The letter of a stop, or null where there is none. */
export function getStopLetter(region, column, lane) {
  if (column >= 1 && column <= 3) return LANES.includes(lane) ? kindAt(region.kinds, column, lane) : null;
  return lane === MIDDLE_LANE ? { 0: 'o', [FIRE_COLUMN]: 'f', [BOSS_COLUMN]: 'k' }[column] ?? null : null;
}

/** All stops of a region for the chart, as { column, lane, letter, next } with the lanes of the next column they lead to. */
export function listStops(region) {
  const stops = [];
  for (let column = 0; column < COLUMNS; column++) {
    for (const lane of LANES) {
      const letter = getStopLetter(region, column, lane);
      if (letter) stops.push({ column, lane, letter, next: getNextLanes(region, column, lane) });
    }
  }
  return stops;
}

function getNextLanes(region, column, lane) {
  if (column === 0) return LANES;
  if (column === 1 || column === 2) return getLinkedLanes(region.links, column, lane);
  return column === BOSS_COLUMN ? [] : [MIDDLE_LANE];
}

/** Whether The Cracked Compass can still show another way in this region. */
export function canUseCompass(run) {
  return hasKeepsake(run, 'cracked_compass') && !run.compassUsed[run.region];
}

/**
 * Where the ship can sail from here, as { column, lane, letter, byCompass }. Stops marked `byCompass` are only reached with
 * The Cracked Compass, once per region.
 */
export function listNextStops(run) {
  const region = run.regions[run.region];
  const column = run.column + 1;
  if (column >= COLUMNS) return [];
  const linked = getNextLanes(region, run.column, run.lane);
  const lanes = canUseCompass(run) && column >= 2 && column <= 3 ? LANES : linked;
  return lanes.map((lane) => ({
    column,
    lane,
    letter: getStopLetter(region, column, lane),
    byCompass: !linked.includes(lane),
  }));
}

/** The number of a stop on the whole voyage, 1 to 18, or 0 before the first one. */
export const getStopNumber = (run) => run.region * COLUMNS + run.column + 1;

/** Whether a stop with this letter can still be met later in the voyage. Every region has one of each. */
export function isAhead(run, letter) {
  if (run.region < REGION_COUNT - 1) return true;
  const ways = [];
  let lanes = [run.lane];
  for (let column = run.column; column < BOSS_COLUMN; column++) {
    lanes = [...new Set(lanes.flatMap((lane) => getNextLanes(run.regions[run.region], column, lane)))];
    ways.push(...lanes.map((lane) => getStopLetter(run.regions[run.region], column + 1, lane)));
  }
  return ways.includes(letter);
}
