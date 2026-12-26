// battles: how every fight goes for players of different skill, with the company they would have by then.

import { SKILLS } from '../../src/data/roster.js';
import { FIGHTS, getFight, getFoeLevels } from './fights.mjs';
import { addUp, describeSums, measureBattle } from './measure.mjs';
import { mixSeed } from './random.mjs';
import { retellCast, retellDeed } from './retell.mjs';
import { drawTable, oneDecimal, percent } from './table.mjs';

const GAMES_PER_JOB = 8;
const ARENA_WAVES = [1, 3, 5, 8, 12];

/**
 * The moment of a journey that a fight is played from. What only opens after the story is played from its end, by a
 * party that is picked when the number of seats is known.
 */
function findMoment(journey, key, when) {
  const moment = journey.moments[key];
  if (moment) return moment[when] || moment.opens;
  return key.startsWith('veteran:') || key.startsWith('arena:') ? { ...journey.moments.end, party: null } : null;
}

export function listFightKeys(group) {
  if (group === 'story') return FIGHTS.filter((fight) => fight.isStory).map(({ key }) => key);
  if (group === 'side') return FIGHTS.filter((fight) => !fight.isStory).map(({ key }) => key);
  if (group === 'veteran') return FIGHTS.filter(({ kind }) => kind === 'contract').map(({ def }) => `veteran:${def.id}`);
  if (group === 'arena') return ARENA_WAVES.map((wave) => `arena:${wave}`);
  if (group === 'all') return FIGHTS.map(({ key }) => key);
  return group.split(',').map((key) => getFight(key).key);
}

/** One entry per traveler, fight and player, with everything describeSums() knows. */
export async function runBattles({ runJobs, journeys, fights, players, games, seed, when, difficulty, changes }) {
  const entries = [];
  const jobs = [];
  for (const [from, list] of Object.entries(journeys)) {
    for (const key of fights) {
      const moments = list.map((journey) => findMoment(journey, key, when)).filter(Boolean);
      if (moments.length === 0) continue;
      const { level, title, code } = getFight(key);
      const partyLevel = moments.reduce((sum, moment) => sum + moment.level, 0) / moments.length;
      for (const player of players) {
        const entry = { from, key, code, title, level, foeLevel: getFoeLevels(getFight(key)).average, partyLevel, player, jobs: [] };
        entries.push(entry);
        for (let first = 0; first < games; first += GAMES_PER_JOB) {
          entry.jobs.push(jobs.length);
          jobs.push({ job: 'battles', key, moments, player, seed: mixSeed(seed, from), first, games: Math.min(GAMES_PER_JOB, games - first), difficulty, changes });
        }
      }
    }
  }
  const results = await runJobs(jobs);
  return entries.map(({ jobs: own, ...entry }) => {
    const sums = addUp(own.map((index) => results[index]));
    return { ...entry, ...describeSums(sums), sums };
  });
}

export function drawBattles(entries, players) {
  const groups = Map.groupBy(entries, ({ from, key }) => `${from}|${key}`);
  const yardstick = players.includes('careful') ? 'careful' : players[0];
  const head = ['traveler', 'fight', 'shown', 'foes', 'party', ...players.map((p) => `${p.slice(0, 6)} win`), 'rounds', 'hero turns', 'lost', 'HP left', 'quiet', 'silent foes', 'silent boss', 'crits', 'one-blow', 'union', 'top skill'];
  const rows = [...groups.values()].map((group) => {
    const by = Object.fromEntries(group.map((entry) => [entry.player, entry]));
    const { from, key, level, foeLevel, partyLevel, rounds, heroTurns, heroesLost, hpLeft, quietTurns, silentFoes, silentBosses, sums, critRate, oneBlowKills, unionShare, topSkill, topSkillShare } = by[yardstick];
    return [
      from, key, level, oneDecimal(foeLevel), oneDecimal(partyLevel), ...players.map((p) => percent(by[p].winRate)),
      oneDecimal(rounds), oneDecimal(heroTurns), oneDecimal(heroesLost), percent(hpLeft), percent(quietTurns), percent(silentFoes), sums.bosses.met > 0 ? percent(silentBosses) : null, percent(critRate), percent(oneBlowKills), percent(unionShare),
      `${topSkill} ${percent(topSkillShare)}`,
    ];
  });
  return `${drawTable(head, rows)}\n(rounds and everything after it: ${yardstick} player. quiet: turns after first contact in which nothing happened. silent foes: fell before they did anything. crits: of the heroes' skills. one-blow: share of the kills by skills that needed only one blow. union: share of the damage done by the Valor order Sovereign Union.)`;
}

/** Every skill over all fights of a player, the least used first. */
export function drawSkills(entries, player) {
  const { skills } = describeSums(addUp(entries.filter((entry) => entry.player === player).map(({ sums }) => sums)));
  const rows = Object.entries(skills)
    .sort(([, a], [, b]) => a.usesPerBattle - b.usesPerBattle)
    .map(([id, s]) => [id, SKILLS[id].mpCost, s.owners, s.usesPerBattle.toFixed(2), oneDecimal(s.damagePerUse), oneDecimal(s.healingPerUse), s.killsPerUse.toFixed(2)]);
  return `Skills of the ${player} player, by uses per battle of whoever has them equipped\n${drawTable(['skill', 'MP', 'battles', 'uses/battle', 'damage/use', 'healing/use', 'kills/use'], rows)}`;
}

/** One battle in words. */
export function tellBattle({ journey, key, player, seed, when, difficulty, changes }) {
  const lines = [];
  const { result, rounds } = measureBattle({
    key, player, difficulty, changes,
    moment: findMoment(journey, key, when),
    seed: mixSeed(mixSeed(seed, journey.from), key, player, 0),
    onStart: ({ units }) => lines.push(...retellCast(units), ''),
    listen: (deed) => lines.push(...[retellDeed(deed)].filter(Boolean)),
  });
  return [...lines, '', `${result} after ${rounds} rounds`].join('\n');
}

