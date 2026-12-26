// What tools/measure-voyages.mjs lets its workers do. Each takes a job { who, wind, seed, what } and returns plain data.

import { TRIAD_CARDS } from '../../src/data/triad.js';
import { KEEPSAKES } from '../../src/data/voyage/keepsakes.js';
import { GOALS, TWISTS } from '../../src/data/voyage/twists.js';
import { addKeepsake } from '../../src/voyage/cargo.js';
import { suggestParty } from '../../src/voyage/crew.js';
import { VoyageLedger } from '../../src/voyage/ledger.js';
import { createPreviewRun } from '../../src/voyage/preview.js';
import { createDice, pickOne, shuffle } from '../../src/voyage/random.js';
import { beginBattle } from '../../src/voyage/run.js';
import { playVoyageBattle } from './voyageBattle.mjs';
import { PLAYERS, beginVoyage, tellVoyage } from './voyagePlayer.mjs';

const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);

/** The things that are tried one by one. */
export const listThings = (mode) => ({ keepsakes: Object.keys(KEEPSAKES), cards: Object.keys(TRIAD_CARDS) })[mode] ?? [];

function measureVoyage({ who, wind, seed }) {
  const { run, battles, duels, earned, spent } = tellVoyage(beginVoyage(seed, { wind }), PLAYERS[who]);
  const last = battles.at(-1);
  return {
    who, wind, seed, isWon: run.ending.isWon, isRetold: battles.filter(({ isWon }) => !isWon).length > (run.ending.isWon ? 0 : 1),
    region: last.region, kind: last.kind, trail: run.trail, battles: battles.length, heroTurns: sum(battles.map(({ heroTurns }) => heroTurns)),
    foeTurns: sum(battles.map(({ turns, heroTurns }) => turns - heroTurns)), buttons: run.buttons, earned, spent,
    keepsakes: run.keepsakes.length, held: run.keepsakes, duels: duels.map(({ outcome }) => outcome),
    fights: battles.map(({ keepsakes, party, buttons, ...fight }) => ({
      ...fight, boss: ['reyna', 'hadrik', 'falconer'].includes(fight.kind), fallen: party.length - Math.min(party.length, fight.standing),
    })),
  };
}

const CREWS = [
  'tala,kaelen,astrid,elowen,corvus', 'astrid,lucian,elowen,corvus,tala', 'kaelen,tala,lucian,astrid,corvus', 'lucian,kaelen,elowen,tala,astrid',
  'dorian,vaan,astrid,tala,elowen', 'vaan,corvus,dorian,kaelen,lucian', 'tala,dorian,elowen,astrid,vaan',
];
const PLACES = ['battle', 'elite', 'battle', 'boss'];

/** A battle somewhere on the way: tired heroes, two other keepsakes, some buttons. The same for every thing that is tried. */
function openPlace({ seed, wind }) {
  const dice = createDice(seed ^ 0x77);
  const [step, region] = [PLACES[seed % 4], Math.floor(seed / 4) % 3];
  const ready = createPreviewRun(new URLSearchParams({ seed, wind, region, step: step === 'boss' || step === 'elite' ? step : 'battle', crew: CREWS[seed % CREWS.length] }));
  const run = ready.before ?? ready;
  const vitals = Object.fromEntries(run.crew.map((id) => [id, { hp: 0.4 + dice() * 0.6, mp: 0.4 + dice() * 0.6 }]));
  return { run: { ...run, vitals, before: null, buttons: 60 }, dice };
}

function fightOnce(run, player, onTurn = null, options = {}) {
  const voyage = { run };
  const ledger = new VoyageLedger({ world: { voyage }, save: () => true });
  const { outcome, units, grid } = playVoyageBattle(ledger, { mind: player, onTurn, ...options });
  const heroes = units.filter(({ heroId }) => heroId);
  return {
    isWon: outcome === 'victory', turns: grid.tale.turns, heroTurns: grid.tale.heroTurns,
    healthLeft: sum(heroes.map(({ alive, hp, stats }) => (alive ? hp / stats.maxHp : 0))) / heroes.length,
  };
}

function tryKeepsake({ who, wind, seed, what }) {
  const { run } = openPlace({ seed, wind });
  const packed = what ? addKeepsake(run, what) : run;
  const begun = beginBattle(packed, { party: suggestParty(run), laid: [] });
  return { what, wind, seed, ...fightOnce(begun, PLAYERS[who]) };
}

function tryCard({ who, wind, seed, what }) {
  const { run } = openPlace({ seed, wind });
  const held = what ? { ...run, hand: { ...run.hand, [what]: 1 } } : run;
  return { what, wind, seed, ...fightOnce(beginBattle(held, { party: suggestParty(run), laid: what ? [what] : [] }), PLAYERS[who]) };
}

/** What a twist promises in its line, turn by turn: { [twist]: ({ grid, units, events }) => whether it is kept }. */
const PROMISES = {
  nobody_looks: ({ units, events }) => units.every(({ alive, statuses }) => !alive || !statuses.marked) && !events.some(({ crit, source }) => crit && source !== 'valor'),
  midnight: ({ grid }) => grid.weather === 'eclipse',
  good_manners: ({ units }) => new Set(units.filter(({ alive }) => alive).map(({ stats }) => stats.spd)).size <= 1,
};

/** Ten keepsakes at once in a battle with a twist, and a close look at every turn. */
export function playWild({ who = 'plain', wind = 0, seed, keepsakes = null, laid = null }) {
  const { run: plain, dice } = openPlace({ seed, wind });
  const [twist, goal] = [pickOne(Object.keys(TWISTS), dice), pickOne(Object.keys(GOALS), dice)];
  const run = plain.stop.kind === 'battle' ? { ...plain, stop: { ...plain.stop, twist, goal } } : plain;
  const held = keepsakes ?? shuffle(Object.keys(KEEPSAKES), dice).slice(0, 10);
  const packed = held.reduce(addKeepsake, run);
  const cards = laid ?? shuffle(Object.keys(TRIAD_CARDS), dice).slice(0, 1);
  const ready = { ...packed, hand: { ...packed.hand, ...Object.fromEntries(cards.map((id) => [id, 1])) } };
  const seen = { faults: [], mostEvents: 0, hardest: 0, mostDamage: 0 };
  const note = (isFine, fault) => isFine || seen.faults.includes(fault) || seen.faults.push(fault);
  const watch = ({ grid, units, events }) => {
    const wounds = events.filter(({ type }) => type === 'damage' || type === 'assist');
    seen.mostEvents = Math.max(seen.mostEvents, events.length);
    seen.hardest = Math.max(seen.hardest, ...wounds.map(({ amount }) => amount));
    seen.mostDamage = Math.max(seen.mostDamage, sum(wounds.map(({ amount }) => amount)));
    for (const event of events) if ('amount' in event) note(Number.isInteger(event.amount) && event.amount >= 0, `amount of ${event.type} ${event.source}: ${event.amount}`);
    note(PROMISES[run.stop.twist]?.({ grid, units, events }) ?? true, `the promise of ${run.stop.twist}`);
    const places = new Set();
    for (const unit of units) {
      note(Object.values(unit.stats).every(Number.isFinite) && [unit.hp, unit.mp, unit.ct].every(Number.isFinite), `a number of ${unit.name} is none`);
      note(unit.hp >= 0 && unit.hp <= unit.stats.maxHp && unit.alive === unit.hp > 0, `health of ${unit.team}: ${unit.hp} of ${unit.stats.maxHp}, alive ${unit.alive}`);
      note(unit.mp >= 0 && unit.mp <= unit.stats.maxMp, `MP of ${unit.team}: ${unit.mp} of ${unit.stats.maxMp}`);
      note(unit.ct <= 200, `CT ${unit.ct}`);
      if (!unit.alive) continue;
      const place = `${unit.gx},${unit.gz}`;
      note(!places.has(place), 'two on one tile');
      note(grid.isWalkable(unit.gx, unit.gz), `${unit.team} stands where nobody can stand`);
      places.add(place);
    }
    note(units.length <= 24, `${units.length} units`);
  };
  let result;
  try {
    result = fightOnce(beginBattle(ready, { party: suggestParty(run), laid: cards }), PLAYERS[who], watch, { maxTurns: 300 });
  } catch (error) {
    note(false, error.message.slice(0, 90));
    result = { isWon: false, turns: 300, heroTurns: 0, healthLeft: 0 };
  }
  return { seed, wind, twist: run.stop.twist, keepsakes: held, laid: cards, ...seen, ...result };
}

export const DO = { voyages: measureVoyage, keepsakes: tryKeepsake, cards: tryCard, wild: playWild };
