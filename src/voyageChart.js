// The chart of a voyage: where the stops of a region lie on the paper, and the ink between them. Everything here is geometry and
// text for an inline SVG, nothing touches the page. src/voyageUI.js lays it on the table and lets the ship sail.

import { openStream } from './voyage/random.js';
import { BOSS_COLUMN, COLUMNS, FIRE_COLUMN, FIRST_COLUMN, MIDDLE_LANE, listNextStops, listStops } from './voyage/route.js';

// ---------------------------------------------------------------------------
// The way behind the ship
// ---------------------------------------------------------------------------
/** The letters of the stops met in this region, one for each column. An island may have carried the ship straight to the campfire. */
function readTrail(run) {
  const letters = run.trail.slice(run.trail.lastIndexOf('o'));
  return [...letters].map((letter, i) => ({ letter, column: { f: FIRE_COLUMN, k: BOSS_COLUMN }[letter] ?? i }));
}

/**
 * The stops met in this region as { column, lane }, the oldest first. A run remembers letters, not lanes, so a way is looked for
 * that fits them and ends where the ship is. Ways along the drawn lines are preferred to those only a compass can show.
 */
export function findWayBehind(run) {
  if (run.column === FIRST_COLUMN) return [];
  const region = run.regions[run.region];
  const stops = listStops(region);
  const linksOf = ({ column, lane }) => stops.find((stop) => stop.column === column && stop.lane === lane)?.next ?? [];
  let ways = [[]];
  for (const { letter, column } of readTrail(run)) {
    const isHere = column === run.column;
    const met = stops.filter((stop) => stop.column === column && stop.letter === letter && (!isHere || stop.lane === run.lane));
    ways = ways.flatMap((way) => met.map((stop) => [...way, { column, lane: stop.lane }]));
  }
  const countJumps = (way) => way.filter((stop, i) => i > 0 && !linksOf(way[i - 1]).includes(stop.lane)).length;
  return ways.sort((a, b) => countJumps(a) - countJumps(b))[0] ?? [{ column: run.column, lane: run.lane }];
}

// ---------------------------------------------------------------------------
// Places on the paper
// ---------------------------------------------------------------------------
const UPRIGHT_BELOW = 1.05; // narrower paper than this (width by height) is sailed from bottom to top

/** Where a column and a lane lie on paper of this size. Every chart is drawn by hand, so nothing stands in a perfect row. */
function createPlaces({ seed, region }, { width, height }) {
  const isUpright = width / height < UPRIGHT_BELOW;
  const [long, wide] = isUpright ? [height, width] : [width, height];
  const [before, after] = isUpright ? [0.05, 0.065] : [0.065, 0.085];
  const step = (long * (1 - before - after)) / COLUMNS;
  const spread = isUpright ? wide * 0.3 : wide * 0.29;
  const place = (column, lane) => {
    const random = openStream(seed, 'chart', region, column, lane);
    const isAlone = column < 1 || column > 3;
    const along = long * before + (column + 1) * step + (random() - 0.5) * step * (isAlone || isUpright ? 0.1 : 0.24);
    const swell = Math.sin(column * 1.25 + region * 2.1) * wide * 0.035;
    const across = wide / 2 + (lane - MIDDLE_LANE) * spread + swell + (random() - 0.5) * wide * 0.05;
    return isUpright ? { x: across, y: long - along } : { x: along, y: across };
  };
  return { isUpright, place, seal: Math.min(step * 0.6, spread * 0.62, 84) };
}

// ---------------------------------------------------------------------------
// Ink
// ---------------------------------------------------------------------------
const STEP = 9; // pixels between two points of a line

/** A line as a hand draws it: it swings a little to one side and trembles. Returns points { x, y }. */
export function drawByHand(from, to, random) {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const length = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / length, dx / length];
  const swing = (random() - 0.5) * length * 0.22;
  const count = Math.max(4, Math.round(length / STEP));
  let tremble = 0;
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    tremble = tremble * 0.62 + (random() - 0.5) * 1.5;
    const aside = Math.sin(t * Math.PI) * swing + tremble * Math.sin(t * Math.PI);
    // The line eases out of one stop and into the next, as a pen does.
    return { x: from.x + dx * t + nx * aside, y: from.y + dy * t + ny * aside };
  });
}

const round = (n) => Math.round(n * 10) / 10;

/** The points as a smooth path. */
export function toPath(points) {
  const [first, ...others] = points;
  let path = `M${round(first.x)} ${round(first.y)}`;
  for (let i = 0; i < others.length - 1; i++) {
    const [at, next] = [others[i], others[i + 1]];
    path += `Q${round(at.x)} ${round(at.y)} ${round((at.x + next.x) / 2)} ${round((at.y + next.y) / 2)}`;
  }
  const last = others.at(-1);
  return `${path}L${round(last.x)} ${round(last.y)}`;
}

// ---------------------------------------------------------------------------
// The whole chart
// ---------------------------------------------------------------------------
const keyOf = (column, lane) => `${column}/${lane}`;

/**
 * Everything the page needs to draw the region where the ship is, on paper of the given size:
 *   isUpright, seal    whether the way leads upward, and the width of a seal
 *   ship               where the ship lies
 *   stops              { column, lane, letter, x, y, state, byCompass }, `state` is 'past', 'here', 'next', 'ahead' or 'missed'
 *   ways               { from, to, points, state } with keys 'column/lane', `state` is 'sailed', 'next', 'ahead' or 'missed'
 */
export function layOutChart(run, size) {
  const { isUpright, place, seal } = createPlaces(run, size);
  const region = run.regions[run.region];
  const isSailing = run.step === 'chart';
  const nextStops = isSailing ? listNextStops(run) : [];
  const behind = [{ column: FIRST_COLUMN, lane: MIDDLE_LANE }, ...findWayBehind(run)];
  const hereKey = keyOf(run.column, run.lane);
  const pastKeys = new Set(behind.map(({ column, lane }) => keyOf(column, lane)));
  const sailed = new Set(behind.slice(1).map((stop, i) => `${keyOf(behind[i].column, behind[i].lane)}>${keyOf(stop.column, stop.lane)}`));

  const allStops = listStops(region);
  const links = [
    { from: keyOf(FIRST_COLUMN, MIDDLE_LANE), to: keyOf(0, MIDDLE_LANE) },
    ...allStops.flatMap(({ column, lane, next }) => next.map((to) => ({ from: keyOf(column, lane), to: keyOf(column + 1, to) }))),
  ];
  // Ways that are on no chart: shown by the compass, or taken while an island was moving.
  const known = new Set(links.map(({ from, to }) => `${from}>${to}`));
  const others = [...sailed, ...nextStops.filter(({ byCompass }) => byCompass).map(({ column, lane }) => `${hereKey}>${keyOf(column, lane)}`)];
  for (const way of others) if (!known.has(way)) links.push({ from: way.split('>')[0], to: way.split('>')[1] });

  const reachable = new Set([hereKey, ...nextStops.map(({ column, lane }) => keyOf(column, lane))]);
  for (const { column, lane, next } of allStops) {
    if (column >= run.column && reachable.has(keyOf(column, lane))) next.forEach((to) => reachable.add(keyOf(column + 1, to)));
  }

  const getWayState = ({ from, to }) => {
    if (sailed.has(`${from}>${to}`)) return 'sailed';
    if (from === hereKey) return isSailing ? 'next' : 'ahead';
    return reachable.has(from) && !pastKeys.has(from) ? 'ahead' : 'missed';
  };
  const getStopState = (key) => {
    if (key === hereKey) return 'here';
    if (pastKeys.has(key)) return 'past';
    if (nextStops.some(({ column, lane }) => keyOf(column, lane) === key)) return 'next';
    return reachable.has(key) ? 'ahead' : 'missed';
  };
  const at = (key) => place(...key.split('/').map(Number));

  return {
    isUpright,
    seal,
    ship: at(hereKey),
    stops: allStops.map(({ column, lane, letter }) => ({
      column, lane, letter, ...place(column, lane), state: getStopState(keyOf(column, lane)),
      byCompass: nextStops.some((stop) => stop.byCompass && stop.column === column && stop.lane === lane),
    })),
    ways: links.map(({ from, to }) => ({
      from, to, state: getWayState({ from, to }),
      points: drawByHand(at(from), at(to), openStream(run.seed, 'ink', run.region, from, to)),
    })),
  };
}

/** The way from where the ship is to one of the next stops. */
export const getWayTo = (chart, run, lane) =>
  chart.ways.find(({ from, to }) => from === keyOf(run.column, run.lane) && to === keyOf(run.column + 1, lane)) ?? null;

/**
 * The ink of the chart as SVG. With `isNew` the pen draws every line, column by column; the mask lets dots appear under the pen,
 * which a dotted line cannot do by itself.
 */
export function renderInk({ ways }, { width, height }, isNew) {
  const paths = ways.map((way) => ({ ...way, d: toPath(way.points), column: Number(way.from.split('/')[0]) + 1 }));
  const pen = paths.map(({ d, column }) => `<path d="${d}" pathLength="1" style="--at:${column}" />`).join('');
  const order = ['missed', 'ahead', 'next', 'sailed'];
  const ink = [...paths].sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state)).map(({ d, state }) => `<path class="${state}" d="${d}" />`).join('');
  return `
    <svg class="vc-ink ${isNew ? 'being-drawn' : ''}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">
      ${isNew ? `<mask id="vc-pen" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">${pen}</mask>` : ''}
      <g ${isNew ? 'mask="url(#vc-pen)"' : ''}>${ink}</g>
      <path class="vc-wake" pathLength="1" />
    </svg>`;
}

// ---------------------------------------------------------------------------
// Signs
// ---------------------------------------------------------------------------
const SIGNS = {
  // Two crossed swords
  o: '<path d="M6 5l15 15M26 5L11 20M4.5 21.5l6 6M27.5 21.5l-6 6M8 24l-4 4M24 24l4 4"/>',
  // A tower
  e: '<path d="M8 5v5h16V5h-4v2.5h-2.5V5h-3v2.5H12V5zM10.5 10l-1.5 13h14L21.5 10M7 27h18v-4H7zM16 15v3.5"/>',
  // Two cards
  d: '<path d="M6.5 9.5l9-3 5.5 16-9 3zM18 8h7.5v17.5h-4"/><path class="solid" d="M13.2 13.2l3 1.8-1.4 3.2-3-1.8z"/>',
  // A button
  m: '<circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="7.8" opacity=".55"/><g class="solid"><circle cx="13.4" cy="13.4" r="1.5"/><circle cx="18.6" cy="13.4" r="1.5"/><circle cx="13.4" cy="18.6" r="1.5"/><circle cx="18.6" cy="18.6" r="1.5"/></g>',
  // A star
  t: '<path class="solid" d="M16 3.5c1.2 7.5 4 10.8 12 12.5-8 1.7-10.8 5-12 12.5C14.8 21 12 17.7 4 16c8-1.7 10.8-5 12-12.5z"/>',
  // Flames over two logs
  f: '<path d="M16 4c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-4.5 2.5-7.5 1.8 1 2.5 2.5 2.5 4C16.5 12 16.8 8 16 4zM6 28l20-5M6 23l20 5"/>',
  // A crown
  k: '<path d="M5 24L3.5 9.5l7 5.5L16 6l5.5 9 7-5.5L27 24zM5.5 28h21"/>',
};
SIGNS.b = SIGNS.o;

/** The sign of a stop, drawn with a pen. The word always stands beside it or in its label. */
export const renderSign = (letter, cls = 'vg-sign') =>
  letter === 'v'
    ? `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true"><path d="M10.5 11c0-8 11.5-8 11.5-.5 0 5-6 5-6 10.5"/><circle class="solid" cx="16" cy="26.5" r="1.9"/></svg>`
    : `<svg class="${cls}" viewBox="0 0 32 32" aria-hidden="true">${SIGNS[letter]}</svg>`;

/** The stops of a whole trail as a row of signs, region by region. */
export const renderTrail = (trail) =>
  trail.split(/(?=o)/).filter(Boolean).map((region) => `<span>${[...region].map((letter) => renderSign(letter)).join('')}</span>`).join('');
