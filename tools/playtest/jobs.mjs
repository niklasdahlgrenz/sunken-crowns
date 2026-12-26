// The pieces of work a thread can do. Every job is plain data and carries its own seed.

import { changeWorld } from './experiments.mjs';
import { Journey } from './journey.mjs';
import { addUp, measureBattle } from './measure.mjs';
import { createDice, mixSeed } from './random.mjs';
import { playMatch } from './triad.mjs';
import { TRIAD_CARDS } from '../../src/data/triad.js';

const JOBS = {
  /** One campaign from start to end, without what cannot be sent to another thread. */
  journey({ from, seed, changes }) {
    changeWorld(changes);
    const { moments, steps, ledger, duels, album, camp } = new Journey({ from, seed }).run();
    const { gold, world, triad, heroes, unlockedHeroes } = camp;
    const end = {
      gold, shards: world.shards, reputation: world.reputation, cards: Object.keys(triad.ownedCards).length,
      levels: Object.fromEntries(unlockedHeroes.map((id) => [id, heroes[id].level])),
      unspentSp: unlockedHeroes.reduce((sum, id) => sum + heroes[id].sp, 0) / unlockedHeroes.length,
    };
    return { from, seed, moments, steps, ledger, duels, album, end };
  },

  /** `games` battles of one fight by one player, in turn from each of the given moments. */
  battles({ key, moments, player, seed, first, games, difficulty, changes }) {
    changeWorld(changes);
    const records = [];
    for (let i = first; i < first + games; i++) {
      const index = i % moments.length;
      const record = measureBattle({ key, moment: moments[index], player, difficulty, changes, seed: mixSeed(seed, key, player, i) });
      records.push({ ...record, byJourney: { [index]: { played: 1, won: Number(record.result === 'victory') } } });
    }
    return addUp(records);
  },

  /** `games` matches at one table. `decks` are used in turn. */
  matches({ table, decks, skill, seed, games }) {
    const tally = { games, win: 0, draw: 0, lose: 0, replays: 0, margin: 0, begun: { games: 0, win: 0 } };
    const dice = createDice(seed);
    for (let i = 0; i < games; i++) {
      const { outcome, starter, replays, scores } = playMatch({ table, playerDeck: decks[i % decks.length], skill, dice });
      tally[outcome] += 1;
      tally.replays += replays;
      tally.margin += scores.player - scores.opponent;
      if (starter === 'player') {
        tally.begun.games += 1;
        if (outcome === 'win') tally.begun.win += 1;
      }
    }
    return tally;
  },

  /**
   * Matches between random hands under the rules of the given tables. Returns for every card the points its owner's
   * side made and how often it was held: a card is worth what the hands with it win more than the hands without.
   */
  cards({ tables, seed, games, skill }) {
    const dice = createDice(seed);
    const ids = Object.keys(TRIAD_CARDS);
    const drawHand = () => {
      const hand = new Set();
      while (hand.size < 5) hand.add(ids[Math.floor(dice() * ids.length)]);
      return [...hand];
    };
    const byCard = Object.fromEntries(ids.map((id) => [id, { held: 0, points: 0 }]));
    for (let i = 0; i < games; i++) {
      const [mine, theirs] = [drawHand(), drawHand()];
      const table = { ...tables[i % tables.length], deck: theirs };
      const { outcome } = playMatch({ table, playerDeck: mine, skill, dice });
      const points = { win: 1, draw: 0.5, lose: 0 }[outcome];
      for (const id of mine) Object.assign(byCard[id], { held: byCard[id].held + 1, points: byCard[id].points + points });
      for (const id of theirs) Object.assign(byCard[id], { held: byCard[id].held + 1, points: byCard[id].points + 1 - points });
    }
    return byCard;
  },
};

export function doJob({ job, ...details }) {
  if (!Object.hasOwn(JOBS, job)) throw new Error(`No such job: ${job}`);
  return JOBS[job](details);
}
