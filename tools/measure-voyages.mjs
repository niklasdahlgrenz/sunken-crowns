// Optional tool: tells thousands of voyages of The Endless Sky without pictures, to see how hard the mode is and what decides it.
//
//   node tools/measure-voyages.mjs voyages    how often a tale is told to its end, where it ends, how long it is, what it pays
//   node tools/measure-voyages.mjs keepsakes  what one keepsake more changes in the battles that a plain player meets
//   node tools/measure-voyages.mjs cards      the same for every card laid on the chart
//   node tools/measure-voyages.mjs wild       random sets of ten keepsakes: chains without end, numbers that are none
//
// Options, all with a default:  --who=plain,keen  --winds=0,2,8  --count=200  --from=1  --jobs=5  --json=<file>  --with=<module>
// A module given with `--with` is imported by every worker before the first tale: it can turn a dial without changing a file of the game
// The people who play are described in tests/helpers/voyagePlayer.mjs. The dials to turn are in src/data/voyage/dials.js.

import { writeFile } from 'node:fs/promises';
import { installStorage } from '../tests/helpers/browserless.mjs';
import { measureAll } from '../tests/helpers/voyageCrowd.mjs';

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : NaN);
const percent = (value) => (Number.isNaN(value) ? '-' : `${Math.round(value * 100)}%`);
const fixed = (value, digits = 1) => (Number.isNaN(value) ? '-' : value.toFixed(digits));
/** Half the width of the range in which the true share lies 19 times out of 20. */
const spread = (rate, count) => 1.96 * Math.sqrt((rate * (1 - rate)) / Math.max(1, count));

function printTable(rows) {
  const columns = Object.keys(rows[0]);
  const widths = columns.map((name) => Math.max(name.length, ...rows.map((row) => String(row[name]).length)));
  const line = (cells) => `| ${cells.map((cell, i) => String(cell).padEnd(widths[i])).join(' | ')} |`;
  console.log(line(columns));
  console.log(line(widths.map((width) => '-'.repeat(width))));
  for (const row of rows) console.log(line(columns.map((name) => row[name])));
  console.log('');
}

const countBy = (list, key) => {
  const counts = {};
  for (const entry of list) counts[key(entry)] = (counts[key(entry)] ?? 0) + 1;
  return counts;
};
const sortCounts = (counts) => Object.entries(counts).sort((a, b) => b[1] - a[1]);

// ---------------------------------------------------------------------------
// What is printed
// ---------------------------------------------------------------------------
const REGION_NAMES = ['I', 'II', 'III'];

function reportVoyages(results) {
  const groups = Object.groupBy(results, ({ who, wind }) => `${who} ${wind}`);
  printTable(Object.values(groups).map((tales) => {
    const won = tales.filter(({ isWon }) => isWon);
    const lost = tales.filter(({ isWon }) => !isWon);
    const rate = won.length / tales.length;
    const ends = countBy(lost, ({ region, kind }) => `${REGION_NAMES[region]} ${kind}`);
    return {
      who: tales[0].who, wind: tales[0].wind, tales: tales.length, won: `${percent(rate)} ±${Math.round(spread(rate, tales.length) * 100)}`,
      'without retelling': percent(mean(tales.map(({ isWon, isRetold }) => (isWon && !isRetold ? 1 : 0)))),
      battles: fixed(mean(won.map(({ battles }) => battles))), 'hero turns': fixed(mean(won.map(({ heroTurns }) => heroTurns)), 0),
      'foe turns': fixed(mean(won.map(({ foeTurns }) => foeTurns)), 0),
      earned: fixed(mean(won.map(({ earned }) => earned)), 0), left: fixed(mean(won.map(({ buttons }) => buttons)), 0),
      keepsakes: fixed(mean(won.map(({ keepsakes }) => keepsakes))),
      ends: sortCounts(ends).slice(0, 5).map(([end, n]) => `${end} ${n}`).join(', '),
    };
  }));
  for (const [name, tales] of Object.entries(groups)) {
    console.log(`${name}: battles by region`);
    const fights = Object.groupBy(tales.flatMap(({ fights }) => fights), ({ region, kind }) => `${REGION_NAMES[region]} ${kind}`);
    printTable(Object.keys(fights).sort().map((place) => ({
      place, battles: fights[place].length, won: percent(mean(fights[place].map(({ isWon }) => (isWon ? 1 : 0)))),
      'health before': percent(mean(fights[place].map(({ healthBefore }) => healthBefore))),
      'health after': percent(mean(fights[place].filter(({ isWon }) => isWon).map(({ healthLeft }) => healthLeft))),
      fallen: fixed(mean(fights[place].filter(({ isWon }) => isWon).map(({ fallen }) => fallen)), 2),
      'hero turns': fixed(mean(fights[place].map(({ heroTurns }) => heroTurns))),
      rounds: fixed(mean(fights[place].map(({ rounds }) => rounds))),
    })));
  }
}

function reportBattleTables(results) {
  const fights = results.flatMap(({ fights }) => fights).filter(({ boss }) => !boss);
  for (const key of ['roster', 'goal', 'twist', 'battlefield', 'quirks']) {
    const groups = Object.groupBy(fights, (fight) => (key === 'roster' ? `${REGION_NAMES[fight.region]}/${fight.roster}` : String(fight[key])));
    printTable(Object.keys(groups).sort().map((name) => ({
      [key]: name, battles: groups[name].length, won: percent(mean(groups[name].map(({ isWon }) => (isWon ? 1 : 0)))),
      'health lost': percent(mean(groups[name].map(({ healthBefore, healthLeft }) => healthBefore - healthLeft))),
      'hero turns': fixed(mean(groups[name].map(({ heroTurns }) => heroTurns))),
    })));
  }
}

/** Pairs of the same battle with and without something. */
function reportPairs(results, name) {
  const plain = new Map(results.filter(({ what }) => what === null).map((result) => [`${result.seed}/${result.wind}`, result]));
  const groups = Object.groupBy(results.filter(({ what }) => what !== null), ({ what }) => what);
  const rows = Object.entries(groups).map(([what, tries]) => {
    const pairs = tries.map((result) => [result, plain.get(`${result.seed}/${result.wind}`)]).filter(([, other]) => other);
    const differ = (key) => mean(pairs.map(([a, b]) => Number(a[key]) - Number(b[key])));
    const isSame = ([a, b]) => a.turns === b.turns && a.healthLeft === b.healthLeft;
    return { what, pairs: pairs.length, won: differ('isWon'), health: differ('healthLeft'), turns: differ('heroTurns'), nothing: mean(pairs.map((pair) => (isSame(pair) ? 1 : 0))) };
  });
  const base = [...plain.values()];
  console.log(`Without anything: ${percent(mean(base.map(({ isWon }) => (isWon ? 1 : 0))))} won, ${percent(mean(base.map(({ healthLeft }) => healthLeft)))} health left, ${fixed(mean(base.map(({ heroTurns }) => heroTurns)))} hero turns.`);
  const signed = (value, show) => `${value > 0 ? '+' : ''}${show(value)}`;
  printTable(rows.sort((a, b) => b.won + b.health - a.won - a.health).map(({ what, pairs, won, health, turns, nothing }) => ({
    [name]: what, pairs, won: signed(won, percent), 'health left': signed(health, percent), 'hero turns': signed(turns, fixed), 'changed nothing': percent(nothing),
  })));
}

function reportWild(results) {
  const faults = results.flatMap(({ faults, seed, wind, keepsakes }) => faults.map((fault) => ({ fault, seed, wind, keepsakes })));
  const most = (key) => results.reduce((a, b) => (b[key] > a[key] ? b : a));
  printTable([{
    battles: results.length, won: percent(mean(results.map(({ isWon }) => (isWon ? 1 : 0)))), 'most events in a turn': most('mostEvents').mostEvents,
    'hardest blow': most('hardest').hardest, 'most turns': most('turns').turns, 'most damage in a turn': most('mostDamage').mostDamage, faults: faults.length,
  }]);
  for (const key of ['mostEvents', 'hardest', 'turns', 'mostDamage']) {
    const { seed, wind, keepsakes } = most(key);
    console.log(`${key}: seed ${seed}, wind ${wind}, ${keepsakes.join(' ')}`);
  }
  for (const [fault, n] of sortCounts(countBy(faults, ({ fault }) => fault)).slice(0, 20)) console.log(`${n} × ${fault}, for example ${JSON.stringify(faults.find((entry) => entry.fault === fault))}`);
}

// ---------------------------------------------------------------------------
async function main() {
  const [mode = 'voyages', ...given] = process.argv.slice(2);
  const options = { who: 'plain', winds: '0', count: '200', from: '1', jobs: '5', json: '', only: '', with: '', ...Object.fromEntries(given.map((entry) => entry.replace(/^--/, '').split('='))) };
  const winds = options.winds.split(',').map(Number);
  const seeds = Array.from({ length: Number(options.count) }, (_, i) => Number(options.from) + i);
  const everybody = options.who.split(',').flatMap((who) => winds.flatMap((wind) => seeds.map((seed) => ({ mode, who, wind, seed }))));
  installStorage();
  const { listThings } = await import('../tests/helpers/voyageMeasures.mjs');
  const things = listThings(mode).filter((id) => !options.only || options.only.split(',').includes(id));
  const jobs = things.length > 0 ? everybody.flatMap((job) => [null, ...things].map((what) => ({ ...job, what }))) : everybody;
  const began = performance.now();
  const results = await measureAll(jobs, { workers: Number(options.jobs), setup: options.with });
  if (options.json) await writeFile(options.json, JSON.stringify(results));
  if (mode === 'voyages') {
    reportVoyages(results);
    reportBattleTables(results);
  } else if (mode === 'wild') reportWild(results);
  else reportPairs(results, mode === 'cards' ? 'card' : 'keepsake');
  console.log(`${jobs.length} jobs in ${Math.round((performance.now() - began) / 1000)} seconds.`);
}

await main();
