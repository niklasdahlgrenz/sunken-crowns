// A simple player who sails through a voyage by rolling dice, without any screen and without fighting the battles.

import { DEEDS } from '../../src/data/voyage/feats.js';
import { WINDS } from '../../src/data/voyage/winds.js';
import { createDice, pickOne } from '../../src/voyage/random.js';
import { getLayLimit, listHand, suggestDuelHand } from '../../src/voyage/cargo.js';
import { suggestParty } from '../../src/voyage/crew.js';
import { describeEvent } from '../../src/voyage/telling.js';
import { listNextStops } from '../../src/voyage/route.js';
import {
  answerEvent, beginBattle, buy, canLeave, choose, leaveStop, listGoods, restAtFire, sailTo, sellCard, settleBattle, settleDuel, startRun,
  turnHome,
} from '../../src/voyage/run.js';

export const CREW = ['tala', 'kaelen', 'astrid', 'elowen', 'corvus'];
export const begin = (seed, options = {}) => startRun({ seed, crew: CREW, ...options });

/** An answer to the first question that is open. */
export function answerAsk(run, dice) {
  const [question] = run.asks;
  const held = listHand(run);
  const choices = {
    keepsake: () => pickOne([...question.options, null], dice),
    card: () => pickOne([...question.options, null], dice),
    double: () => pickOne(question.options, dice),
    thread: () => held.find(({ ranks }) => ranks.some((rank) => rank < 10)).id,
    lose: () => pickOne(held, dice).id,
    bond: () => pickOne(listFreePairs(run), dice),
  };
  return choose(run, choices[question.kind]());
}

function listFreePairs(run) {
  const pairs = run.crew.flatMap((a, i) => run.crew.slice(i + 1).map((b) => [a, b]));
  return pairs.filter((pair) => !run.bonds[[...pair].sort().join('+')]);
}

/** A battle that nobody has seen: some are hurt, some have fallen. */
export function rollReport(run, dice, winChance) {
  const heroes = Object.fromEntries(run.choices.party.map((id) => [id, { hp: dice() < 0.15 ? 0 : dice(), mp: dice() }]));
  return {
    outcome: dice() < winChance ? 'victory' : 'defeat', heroes, turns: 12, valor: Math.floor(dice() * 100),
    used: dice() < 0.4 ? new Set(['ace']) : new Set(), standingCards: run.choices.laid, tally: { takeBacks: 0, mostSame: 0 },
  };
}

const PLAY = {
  chart: (run, dice) => sailTo(run, pickOne(listNextStops(run), dice).lane),
  prepare: (run, dice) => {
    const awake = listHand(run).filter((card) => card.awake > 0).map(({ id }) => id);
    const laid = dice() < 0.8 ? awake.slice(0, getLayLimit(run)) : [];
    return beginBattle(run, { party: suggestParty(run), laid });
  },
  battle: (run, dice, { winChance }) => settleBattle(run, rollReport(run, dice, winChance)),
  event: (run, dice) => {
    const open = describeEvent(run).answers.filter(({ bar }) => bar === null);
    return answerEvent(run, pickOne(open, dice).index);
  },
  duel: (run, dice) => settleDuel(run, { outcome: pickOne(['win', 'draw', 'lose'], dice), hand: suggestDuelHand(run) }),
  merchant: (run, dice) => {
    const goods = listGoods(run).filter(({ canBuy }) => canBuy);
    if (goods.length > 0 && dice() < 0.7) return buy(run, ...Object.values(pickOne(goods, dice)).slice(0, 2));
    const sold = dice() < 0.3 ? sellCard(run, listHand(run).at(-1).id) : run;
    return sold === run ? leaveStop(run) : leaveStop(sold);
  },
  fire: (run, dice) => {
    const choice = pickOne(['rest', 'embroider', 'story'], dice);
    return restAtFire(run, { choice, card: listHand(run).at(-1).id, heroes: listFreePairs(run)[0] });
  },
};

/** One thing the player does next. */
export function playStep(run, dice, { winChance = 0.9 } = {}) {
  if (run.asks.length > 0) return answerAsk(run, dice);
  if (canLeave(run) && run.step !== 'merchant') return leaveStop(run);
  return PLAY[run.step](run, dice, { winChance });
}

/** Plays a voyage to its end and returns the last run. `onStep(run, before)` sees every step. */
export function playVoyage(run, { winChance = 0.9, playerSeed = run.seed, onStep = null } = {}) {
  const dice = createDice(playerSeed ^ 0x5a17);
  let current = run;
  for (let steps = 0; current.step !== 'ended'; steps++) {
    const next = playStep(current, dice, { winChance });
    if (next === current || steps > 500) throw new Error(`Stuck at ${current.step}: ${JSON.stringify([current.stop, current.asks])}`);
    onStep?.(next, current);
    current = next;
  }
  return current;
}

/** Tells a tale to its end at every wind and turns for home ten times, with a deed of each kind: whatever a voyage can bring a campaign. */
export function hearEveryTale(campaign) {
  const tell = (run) => {
    campaign.world.voyage.run = run;
    campaign.closeVoyage('tale');
  };
  const deeds = Object.keys(DEEDS).filter((deed) => deed !== 'real_ending'); // that one is noted at the end
  for (const wind of WINDS.keys()) tell({ ...playVoyage(begin(wind + 1, { wind }), { winChance: 1 }), deeds });
  for (let i = 0; i < 10; i++) tell({ ...turnHome(begin(i)), tally: { ...begin(i).tally, battles: 1 } });
}
