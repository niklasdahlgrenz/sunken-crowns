// The playtest lab. Plays the real rules of the game without a browser and reports where it is unfair or dull.
//
//   node tools/playtest/run.mjs battles   every fight, by players of different skill
//   node tools/playtest/run.mjs triad     every card table, by deck and skill, and what each card is worth
//   node tools/playtest/run.mjs economy   gold, levels and defeats over the campaign
//
// Options, as name=value:
//   seed=1            another seed plays other games; the same seed gives the same report
//   games=4           battles (triad: 40 matches) per line of the table; "deep" plays ten times as many
//   journeys=3        campaigns per traveler (triad and economy: 4) that the companies, decks and purses are taken from
//                     Win rates are only as sure as these are many: "winMargin" in the JSON is the 95% margin over campaigns
//   from=story,normal travelers: novice, story, chooser, normal, thorough (see journey.mjs)
//   workers=5         threads, five at most
//   out=<file>        where the JSON goes; default playtest-<report>.json in the folder for temporary files
// battles only:
//   fights=all        all, story, side (bounties and contracts), veteran, arena, or keys such as chapter:2,contract:ctr_reyna
//   players=...       beginner, aggressive, careful, expert, mirror
//   when=played       the company at the moment the traveler plays the fight; opens: the first moment it can be played;
//                     ready: once the party has the level shown
//   difficulty=...    story, tactical, veteran
//   whatIf=...         tries changes inside the lab, for example critCap:50,foeLevels:2 (see experiments.mjs)
//   skills            adds the table of skills
//   tell              tells one battle in words instead; needs one fight and one player

import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { readExperiments } from './experiments.mjs';
import { TRAVELERS } from './journey.mjs';
import { runJobs } from './pool.mjs';
import { drawBattles, drawSkills, listFightKeys, runBattles, tellBattle } from './reportBattles.mjs';
import { drawEconomy, studyEconomy } from './reportEconomy.mjs';
import { drawTriad, runTriad } from './reportTriad.mjs';
import { PLAYERS } from './strategies.mjs';

const DEEP = 10;
const DEFAULTS = {
  battles: { games: 4, journeys: 3, from: 'story,normal' },
  triad: { games: 40, journeys: 4, from: 'normal' },
  economy: { games: 0, journeys: 4, from: 'novice,story,normal,thorough' },
};
const CARD_HANDS = 3000;

function readOptions([report, ...words]) {
  if (!Object.hasOwn(DEFAULTS, report)) throw new Error('Say what to play: battles, triad or economy (see the top of tools/playtest/run.mjs)');
  const given = Object.fromEntries(words.map((word) => word.replace(/^--/, '').split('=')).map(([name, value = true]) => [name, value]));
  const known = ['seed', 'games', 'journeys', 'from', 'workers', 'out', 'fights', 'players', 'when', 'difficulty', 'whatIf', 'skills', 'tell', 'deep'];
  const unknown = Object.keys(given).filter((name) => !known.includes(name));
  if (unknown.length > 0) throw new Error(`Unknown option: ${unknown.join(', ')}`);
  const options = { seed: 1, workers: 5, fights: 'all', players: PLAYERS.join(), when: 'played', ...DEFAULTS[report], ...given };
  for (const name of ['seed', 'games', 'journeys', 'workers']) options[name] = Number(options[name]);
  if (given.deep && !given.games) options.games *= DEEP;
  if (given.deep && !given.journeys) options.journeys *= 2;
  options.changes = readExperiments(options['whatIf']);
  options.travelers = options.from.split(',');
  options.players = options.players.split(',');
  const strangers = options.travelers.filter((name) => !Object.hasOwn(TRAVELERS, name));
  if (strangers.length > 0) throw new Error(`No such traveler: ${strangers.join(', ')}`);
  return { report, ...options, out: options.out || join(tmpdir(), `playtest-${report}.json`) };
}

async function main() {
  const options = readOptions(process.argv.slice(2));
  const { report, seed, games, journeys: count, travelers, workers, players, when, difficulty, changes, out, deep } = options;
  const startedAt = performance.now();
  const run = (jobs) =>
    runJobs(jobs, {
      workers,
      onProgress: (done, all) => {
        if (process.stderr.isTTY) process.stderr.write(`\r${done}/${all} `);
        else if (done % Math.ceil(all / 10) === 0) process.stderr.write(`${done}/${all}\n`); // for a log file
      },
    });

  const played = await run(travelers.flatMap((from) => Array.from({ length: count }, (_, i) => ({ job: 'journey', from, seed: `${seed}.${i}`, changes }))));
  const journeys = Object.fromEntries(travelers.map((from) => [from, played.filter((journey) => journey.from === from)]));
  if (options.tell) {
    console.log(tellBattle({ journey: played[0], key: listFightKeys(options.fights)[0], player: players[0], seed, when, difficulty, changes }));
    return;
  }

  let result;
  if (report === 'battles') {
    result = await runBattles({ runJobs: run, journeys, fights: listFightKeys(options.fights), players, games, seed, when, difficulty, changes });
    console.log(drawBattles(result, players));
    if (options.skills) for (const player of players) console.log(`\n${drawSkills(result, player)}`);
  } else if (report === 'triad') {
    result = await runTriad({ runJobs: run, journeys: played, games, seed, cardGames: deep ? CARD_HANDS * DEEP : CARD_HANDS });
    console.log(drawTriad(result));
  } else {
    result = studyEconomy(journeys);
    console.log(drawEconomy(result));
  }
  const { workers: _, out: __, changes: ___, ...settings } = options;
  writeFileSync(out, `${JSON.stringify({ settings, result }, null, 1)}\n`);
  const total = report === 'battles' ? `${result.reduce((sum, entry) => sum + entry.games, 0)} battles, ` : '';
  console.error(`\n${total}${played.length} journeys, ${((performance.now() - startedAt) / 1000).toFixed(0)} s. Everything in ${out}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
