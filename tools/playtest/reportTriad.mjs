// triad: every challenger and cup round against decks of different strength, and what every card is worth.

import { BOOSTER_PACKS, DEFAULT_TRIAD_DECK, TRIAD_CARDS, TRIAD_CHALLENGERS, TRIAD_TOURNAMENTS, getTournamentRound, isUniqueTriadCard } from '../../src/data/triad.js';
import { QUESTS } from '../../src/data/worldData.js';
import { mixSeed } from './random.mjs';
import { drawTable, percent } from './table.mjs';
import { TRIAD_PLAYERS, getCardSum, nameRound, pickSpoil, pickStrongestDeck, sumDeck } from './triad.mjs';

const MATCHES_PER_JOB = 40;
const HANDS_PER_JOB = 250;

/** Everybody one can play against: { id, cityId, cup, table }. The rounds of a cup are tables of their own. */
function listTables() {
  const duels = TRIAD_CHALLENGERS.map((challenger) => ({ id: challenger.id, cityId: challenger.cityId, table: challenger }));
  const cups = Object.values(TRIAD_TOURNAMENTS).flatMap((cup) =>
    cup.rounds.map((_, round) => ({ id: nameRound(cup, round), cityId: cup.cityId, cup: cup.id, table: getTournamentRound(cup, round) }))
  );
  return [...duels, ...cups].map(({ table: { rules, deck, difficulty, maxStars }, ...entry }) => ({ ...entry, table: { rules, deck, difficulty, maxStars } }));
}

const addCards = (cards) => DEFAULT_TRIAD_DECK.concat(cards).reduce((owned, id) => ({ ...owned, [id]: (owned[id] || 0) + 1 }), {});

/** What the first main quest leaves in the album: its prize, and the spoil of the match against Old Tomas it asks for. */
const FIRST_QUEST_CARDS = addCards([QUESTS.mq_first_steps.rewards.card, pickSpoil(TRIAD_CHALLENGERS[0].deck, addCards([]))]);
const FIRST_TOWNS = ['banaue_aerie', 'port_solis'];

/** Every card there is, unique ones once: the best hand of all, under any cap. */
const WHOLE_ALBUM = Object.fromEntries(Object.keys(TRIAD_CARDS).map((id) => [id, isUniqueTriadCard(id) ? 1 : 2]));

export async function runTriad({ runJobs, journeys, games, seed, cardGames }) {
  const tables = listTables();
  const jobs = [];
  const entries = [];
  for (const { id, cityId, cup, table } of tables) {
    const { maxStars } = table;
    const decks = {
      starter: [DEFAULT_TRIAD_DECK],
      firstQuest: FIRST_TOWNS.includes(cityId) ? [pickStrongestDeck(FIRST_QUEST_CARDS, maxStars)] : [],
      firstMeeting: journeys.map(({ album }) => album[id]).filter(Boolean),
      best: [pickStrongestDeck(WHOLE_ALBUM, maxStars)],
    };
    for (const [deck, list] of Object.entries(decks)) {
      if (list.length === 0) continue;
      for (const skill of Object.keys(TRIAD_PLAYERS)) {
        const entry = { id, cup, deck, skill, difficulty: table.difficulty, maxStars: maxStars ?? null, foeSum: sumDeck(table.deck), deckSum: list.reduce((sum, d) => sum + sumDeck(d), 0) / list.length, jobs: [] };
        entries.push(entry);
        for (let done = 0; done < games; done += MATCHES_PER_JOB) {
          entry.jobs.push(jobs.length);
          jobs.push({ job: 'matches', table, decks: list, skill, seed: mixSeed(seed, id, deck, skill, done), games: Math.min(MATCHES_PER_JOB, games - done) });
        }
      }
    }
  }
  const cardJobs = [];
  const rules = TRIAD_CHALLENGERS.map(({ rules: r }) => ({ rules: r, difficulty: 2 }));
  for (let done = 0; done < cardGames; done += HANDS_PER_JOB) {
    cardJobs.push({ job: 'cards', tables: rules, skill: 'casual', seed: mixSeed(seed, 'cards', done), games: HANDS_PER_JOB });
  }
  const results = await runJobs([...jobs, ...cardJobs]);
  const matches = entries.map(({ jobs: own, ...entry }) => {
    const total = own.map((i) => results[i]).reduce((sum, t) => ({ games: sum.games + t.games, win: sum.win + t.win, draw: sum.draw + t.draw, margin: sum.margin + t.margin, begunGames: sum.begunGames + t.begun.games, begunWin: sum.begunWin + t.begun.win }), { games: 0, win: 0, draw: 0, margin: 0, begunGames: 0, begunWin: 0 });
    const notBegun = total.games - total.begunGames;
    return { ...entry, games: total.games, winRate: total.win / total.games, drawRate: total.draw / total.games, margin: total.margin / total.games, beginnerWins: total.begunWin / Math.max(1, total.begunGames), secondWins: (total.win - total.begunWin) / Math.max(1, notBegun) };
  });
  return { matches, cards: rateCards(results.slice(jobs.length)) };
}

/** The share of points above an even game that hands with the card made, next to what the card costs and where it is sold. */
function rateCards(parts) {
  return Object.keys(TRIAD_CARDS)
    .map((id) => {
      const held = parts.reduce((sum, part) => sum + part[id].held, 0);
      const points = parts.reduce((sum, part) => sum + part[id].points, 0);
      const { name, level, price, ranks, element } = TRIAD_CARDS[id];
      const packs = Object.values(BOOSTER_PACKS).filter((pack) => JSON.stringify(pack).includes(`"${id}"`)).map((pack) => pack.id);
      return { id, name, level, price, element, ranks, sum: getCardSum(id), held, value: points / held - 0.5, isUnique: isUniqueTriadCard(id), packs };
    })
    .sort((a, b) => b.value - a.value);
}

export function drawTriad({ matches, cards }) {
  const byTable = Map.groupBy(matches, ({ id }) => id);
  const skills = Object.keys(TRIAD_PLAYERS);
  const head = ['table', 'skill', 'cap', 'deck sum', 'your deck', 'sum', ...skills.map((skill) => `${skill} win`), 'casual draw'];
  const rows = [...byTable.values()].flatMap((list) =>
    [...Map.groupBy(list, ({ deck }) => deck).entries()].map(([deck, group]) => {
      const by = Object.fromEntries(group.map((entry) => [entry.skill, entry]));
      const { id, difficulty, maxStars, foeSum, deckSum } = group[0];
      return [id, difficulty, maxStars, foeSum, deck, Math.round(deckSum), ...skills.map((skill) => percent(by[skill].winRate)), percent(by.casual.drawRate)];
    })
  );
  const cardRows = cards.map(({ id, level, sum, price, value, held, ranks }) => [id, level, ranks.join('/'), sum, price, `${value >= 0 ? '+' : ''}${(value * 100).toFixed(1)}`, held]);
  return [
    drawTable(head, rows),
    'What a card is worth: points out of 100 that random hands with it make above an even game',
    drawTable(['card', 'level', 'ranks', 'sum', 'price', 'value', 'hands'], cardRows),
  ].join('\n\n');
}
