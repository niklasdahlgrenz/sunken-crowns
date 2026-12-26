// A voyage of The Endless Sky from the first keepsake to the end, without its battles: what every stop does to the run.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { TRIAD_CARDS } from '../src/data/triad.js';
import { REGIONS } from '../src/data/voyage/battlefields.js';
import { BOSSES } from '../src/data/voyage/bosses.js';
import { START_HAND } from '../src/data/voyage/dials.js';
import { VOYAGE_EVENTS } from '../src/data/voyage/events.js';
import { KEEPSAKES } from '../src/data/voyage/keepsakes.js';
import { LAID_CARDS } from '../src/data/voyage/laidCards.js';
import {
  addButtons, addCard, countCards, embroider, embroiderWeakestSide, getHandRanks, getLayLimit, hasKeepsake, listHand, putToSleep,
  removeCard, suggestDuelHand, useSupply,
} from '../src/voyage/cargo.js';
import { suggestParty } from '../src/voyage/crew.js';
import { setDuelTable, setFalconerTable } from '../src/voyage/duels.js';
import { applyEffects, getRiddle, mergePromises } from '../src/voyage/effects.js';
import { drawKeepsakes, isUseful } from '../src/voyage/offers.js';
import { createDice } from '../src/voyage/random.js';
import { drawRiddle, listPossibleDoors } from '../src/voyage/riddle.js';
import { BOSS_COLUMN, FIRE_COLUMN, getStopNumber, listNextStops } from '../src/voyage/route.js';
import {
  answerEvent, beginBattle, buy, canLeave, choose, getFireHealing, leaveStop, listGoods, meetStop, restAtFire, resumeRun, sailTo,
  sellCard, settleBattle, settleDuel, sitDown, startRun, turnHome,
} from '../src/voyage/run.js';
import { getFoeLevel, listFoes } from '../src/voyage/stops.js';
import { describeEvent, tellConditions, tellStop } from '../src/voyage/telling.js';
import { formatWind, getWindRules } from '../src/voyage/winds.js';
import { CREW, begin, playVoyage } from './helpers/voyage.mjs';

/** Nothing may be mutated: a run that is frozen to the bottom must do for everything. */
function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) Object.values(Object.freeze(value)).forEach(freeze);
  return value;
}
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} is not ${expected}`);
const everyHp = (run) => run.crew.map((id) => run.vitals[id].hp);

/** A voyage on the chart, with changes. */
const onChart = (changes = {}, seed = 1) => freeze({ ...choose(begin(seed), null), ...changes });
/** A voyage at a stop of this kind in this region, with changes. */
function at(letter, { region = 0, seed = 1, ...changes } = {}) {
  const start = onChart(changes, seed);
  const regions = Array(region + 1).fill({ kinds: 'vbdemtbvb', links: [0, 0] });
  const column = { o: 0, f: FIRE_COLUMN, k: BOSS_COLUMN }[letter] ?? 1 + Math.floor(regions[0].kinds.indexOf(letter) / 3);
  const lane = 'ofk'.includes(letter) ? 1 : regions[0].kinds.indexOf(letter) % 3;
  return freeze(meetStop({ ...start, regions, region, column, lane }));
}
/** A voyage at a certain event. */
function atEvent(id, changes = {}) {
  const event = VOYAGE_EVENTS.find((entry) => entry.id === id);
  const run = at('v', { region: event.regions[0] - 1, ...changes });
  return freeze({ ...run, stop: { ...run.stop, event: id } });
}
const answer = (id, index, changes) => freeze(answerEvent(atEvent(id, changes), index));
const fight = (run, more = {}) => freeze(beginBattle(run, { party: suggestParty(run), ...more }));
const whole = (run) => Object.fromEntries(run.choices.party.map((id) => [id, { hp: 1, mp: 1 }]));
const win = (run, report = {}) => freeze(settleBattle(run, { outcome: 'victory', heroes: whole(run), ...report }));
const lose = (run, report = {}) => freeze(settleBattle(run, { outcome: 'defeat', ...report }));

describe('setting out', () => {
  test('begins with seven cards, thirty buttons, a small pouch and a choice of three common keepsakes', () => {
    const run = begin(5);
    assert.equal(run.step, 'gift');
    assert.deepEqual(Object.keys(run.hand), START_HAND);
    assert.equal(countCards(run), 7);
    assert.equal(run.buttons, 30);
    assert.deepEqual(run.supplies, { healing_draught: 2, remedy_herb: 1 });
    assert.equal(run.asks[0].options.length, 3);
    for (const id of run.asks[0].options) assert.equal(KEEPSAKES[id].rarity, 'common');
    const next = choose(run, run.asks[0].options[1]);
    assert.equal(next.step, 'chart');
    assert.deepEqual(next.keepsakes, [run.asks[0].options[1]]);
    assert.equal(next.tally.stops, 0);
    assert.deepEqual(listNextStops(next).map(({ letter }) => letter), ['o']);
  });

  test('a crew is five different heroes', () => {
    assert.throws(() => startRun({ seed: 1, crew: ['tala'] }));
    assert.throws(() => startRun({ seed: 1, crew: ['tala', 'tala', 'astrid', 'elowen', 'corvus'] }));
  });

  test('the same seed tells the same voyage, another seed another one', () => {
    const tell = (seed) => playVoyage(begin(seed), { playerSeed: 77 });
    assert.deepEqual(tell(12), tell(12));
    assert.notDeepEqual(tell(12).regions, tell(13).regions);
  });
});

describe('a whole voyage', () => {
  test('can be played to its end from any seed, and stays in good order at every step', () => {
    const ends = { won: 0, home: 0 };
    const steps = new Set();
    for (let seed = 1; seed <= 200; seed++) {
      const start = freeze(begin(seed, { wind: seed % 9 }));
      const run = playVoyage(start, {
        winChance: 0.93,
        onStep: (next) => {
          freeze(next);
          steps.add(next.step);
          const place = `seed ${seed}, stop ${getStopNumber(next)}, ${next.step}`;
          for (const { hp, mp } of Object.values(next.vitals)) assert.ok(hp >= 0.01 && hp <= 1 && mp >= 0 && mp <= 1, place);
          assert.ok(countCards(next) >= 5, place);
          assert.ok(next.buttons >= 0 && Number.isInteger(next.buttons), `${place}: ${next.buttons} buttons`);
          assert.equal(new Set(next.keepsakes).size, next.keepsakes.length, place);
          for (const id of next.asleep) assert.ok(next.hand[id] > 0, `${place}: ${id} sleeps and is not there`);
          if (next.stop) assert.equal(typeof tellStop(next), 'object');
          if (next.step === 'prepare') assert.ok(listFoes(next).length >= 3 && tellConditions(next).goal, place);
          assert.doesNotMatch(JSON.stringify(next.step === 'event' ? describeEvent(next) : ''), /[{]\w+[}]|undefined|NaN/, place);
        },
      });
      ends[run.ending.isWon ? 'won' : 'home'] += 1;
      if (run.ending.isWon) {
        assert.match(run.trail, /^(o[bedvmt]*fk){3}$/);
        assert.equal(run.tally.bosses, 3);
        // The door without a house and the compass lead off the drawn ways, where fewer or more battles wait
        const isPlainWay = /^(o[bedvmt]{3}fk){3}$/.test(run.trail) && !run.compassUsed.includes(true);
        if (isPlainWay) assert.ok(run.tally.battles >= 9 && run.tally.battles <= 12, `seed ${seed}: ${run.tally.battles} battles`);
        assert.equal(run.tally.stops + run.tally.bosses, run.trail.length);
      }
    }
    assert.ok(ends.won > 30 && ends.home > 30, JSON.stringify(ends));
    assert.deepEqual([...steps].sort(), ['battle', 'chart', 'duel', 'ended', 'event', 'fire', 'merchant', 'prepare', 'reward', 'treasure']);
  });

  test('nobody sails while a question is open or in the middle of something', () => {
    const run = begin(3);
    assert.equal(sailTo(run, 1), run);
    assert.equal(leaveStop(run), run);
    const reward = win(fight(at('b')));
    assert.equal(canLeave(reward), false);
    assert.equal(leaveStop(reward), reward);
    const event = atEvent('supper');
    assert.equal(leaveStop(event), event);
    const fire = at('f');
    assert.equal(leaveStop(fire), fire);
    assert.equal(sailTo(onChart(), 0).step, 'chart', 'no such lane before the opening battle');
  });
});

describe('battles', () => {
  test('foes grow from stop to stop, with the wind and with promises', () => {
    assert.deepEqual([0, 1, 2].map((region) => ['o', 'b', 'e', 'k'].map((letter) => getFoeLevel(at(letter, { region })))), [
      [5, 6, 8, 8], [9, 10, 11, 12], [11, 12, 13, 13],
    ]);
    assert.equal(getFoeLevel(at('b', { wind: 1, next: { foeLevel: 2 } })), 9);
    const { stop } = at('e');
    assert.equal(stop.kind, 'elite');
    assert.ok(stop.name && stop.quirks.length === 1 && ['rout', 'captain'].includes(stop.goal) && stop.twist === null);
    assert.equal(at('e', { wind: 4 }).stop.quirks.length, 2);
    assert.deepEqual(listFoes(at('k')).map(({ archetype }) => archetype), ['captain_reyna', ...BOSSES.reyna.company]);
  });

  test('half of all battles are plain, every second one has a twist, and from Wind III on all do', () => {
    const count = (letter, wind, test) => Array.from({ length: 400 }, (_, seed) => at(letter, { seed, wind, region: 1 }).stop).filter(test).length / 400;
    near(count('o', 3, ({ twist }) => twist), 0);
    near(count('b', 3, ({ twist }) => twist), 1);
    assert.ok(Math.abs(count('b', 0, ({ twist }) => twist) - 0.5) < 0.08);
    assert.ok(Math.abs(count('b', 0, ({ goal }) => goal === 'rout') - 0.5) < 0.08);
    for (let seed = 0; seed < 60; seed++) {
      assert.equal(at('o', { seed }).stop.goal, 'rout');
      assert.ok(!['hold', 'reach'].includes(at('b', { seed }).stop.goal), 'too early');
    }
  });

  test('what an event promised comes true in the next battle, and only there', () => {
    const next = { twist: 'giant', weather: 'rain', foeLevel: 1, valor: 30 };
    const run = at('b', { next });
    assert.equal(run.stop.twist, 'giant');
    assert.equal(run.stop.weather, 'rain');
    assert.equal(at('e', { next }).stop.twist, 'giant');
    assert.equal(win(fight(run)).next, null);
    const boss = at('k', { next });
    assert.equal(boss.stop.twist, null);
    assert.deepEqual(win(fight(boss)).next, { twist: 'giant' }, 'a boss needs no twist, so it waits');
  });

  test('take four of the crew and awake cards, and lay them to sleep', () => {
    const run = at('b');
    const party = suggestParty(run);
    assert.equal(beginBattle(run, { party: party.slice(1) }), run);
    assert.equal(beginBattle(run, { party: [...party.slice(1), 'vaan'] }), run);
    assert.equal(beginBattle(run, { party, laid: ['cloud_koi', 'sky_poacher'] }), run, 'one card, not two');
    assert.equal(beginBattle(run, { party, laid: ['haribon'] }), run, 'not in the hand');
    assert.equal(beginBattle(run, { party, weather: 'rain' }), run, 'nobody chooses the weather without the Weathervane');
    const next = beginBattle(run, { party, laid: ['cloud_koi'] });
    assert.equal(next.step, 'battle');
    assert.deepEqual(next.asleep, ['cloud_koi']);
    const tired = at('b', { asleep: ['cloud_koi'] });
    assert.equal(beginBattle(tired, { party, laid: ['cloud_koi'] }), tired);
    const rich = at('b', { keepsakes: ['two_of_a_kind', 'heavy_crown', 'weathervane'] });
    assert.equal(getLayLimit(rich), 3);
    assert.equal(beginBattle(rich, { party, laid: ['cloud_koi', 'cloud_koi'] }), rich, 'there is only one');
    assert.equal(beginBattle(rich, { party, laid: START_HAND.slice(0, 3), weather: 'rain' }).choices.weather, 'rain');
  });

  test('a victory pays, mends a little and offers a card', () => {
    const vitals = Object.fromEntries(CREW.map((id) => [id, { hp: 0.5, mp: 0.1 }]));
    const run = fight(at('b', { vitals, valor: 20 }));
    const [first, second, ...others] = run.choices.party;
    const heroes = { [first]: { hp: 0.4, mp: 0.2 }, [second]: { hp: 0, mp: 0 }, ...Object.fromEntries(others.map((id) => [id, { hp: 0.99, mp: 1 }])) };
    const paid = win(run, { heroes, turns: 12, valor: 44 });
    near(paid.vitals[first].hp, 0.48);
    near(paid.vitals[first].mp, 0.7);
    near(paid.vitals[second].hp, 0.35);
    near(paid.vitals[others[0]].hp, 1);
    const rested = CREW.find((id) => !run.choices.party.includes(id));
    assert.deepEqual(paid.vitals[rested], { hp: 0.75, mp: 1 });
    assert.equal(paid.buttons, 45);
    assert.equal(paid.valor, 0);
    assert.deepEqual(paid.tally, { stops: 0, battles: 1, bosses: 0, standing: 3, turns: 12 });
    const [{ kind, options }] = paid.asks;
    assert.equal(kind, 'card');
    assert.equal(options.length, 3);
    for (const id of options) assert.ok(TRIAD_CARDS[id].level <= 2);
    const taken = choose(paid, options[0]);
    assert.equal(taken.step, 'chart');
    assert.equal(countCards(taken), 8);
    assert.equal(taken.tally.stops, 1);
    assert.equal(choose(paid, null).buttons, 53);
    assert.equal(choose(paid, 'haribon_matriarch'), paid);
  });

  test('keepsakes and cards that act after a battle do so', () => {
    const run = fight(at('b', { keepsakes: ['loud_toast', 'obliging_shadow'], hand: { smuggler_compass: 1, crimson_lancer: 1, village_sparrow: 3 } }), { laid: ['crimson_lancer'] });
    const paid = win(run, { valor: 44, used: new Set(['ace']), standingCards: ['crimson_lancer'] });
    assert.equal(paid.valor, 44);
    assert.deepEqual(paid.asleep, []);
    assert.equal(Object.values(paid.sideThreads).flat().reduce((a, b) => a + b, 0), 1);
    assert.deepEqual(win(run, { standingCards: [] }).asleep, ['crimson_lancer']);
    const compass = win(fight(at('b', { hand: { ...run.hand } }), { laid: ['smuggler_compass'] }));
    assert.equal(compass.buttons, 30 + 15 + LAID_CARDS.smuggler_compass.buttonsAfter);
  });

  test('a foe with a name leaves a keepsake', () => {
    const paid = win(fight(at('e')));
    assert.equal(paid.buttons, 60);
    assert.deepEqual(paid.asks.map(({ kind, options }) => [kind, options.length]), [['keepsake', 3]]);
    assert.equal(choose(paid, null).step, 'chart', 'nobody has to take one');
  });

  test('the first lost battle is taken back, the second ends the tale', () => {
    const run = at('b', { buttons: 12 });
    const begun = fight(run, { laid: ['cloud_koi'] });
    const spent = freeze(addButtons(useSupply(begun, 'healing_draught'), 5));
    const again = lose(spent, { tally: { mostSame: 5 } });
    assert.equal(again.step, 'prepare');
    assert.equal(again.retellings, 0);
    assert.equal(again.attempt, 1);
    assert.deepEqual(again.deeds, ['all_equal'], 'a feat stays a feat');
    for (const field of ['vitals', 'hand', 'asleep', 'buttons', 'supplies', 'stop', 'keepsakes', 'piles']) assert.deepEqual(again[field], run[field], field);
    const end = lose(fight(again));
    assert.equal(end.step, 'ended');
    assert.deepEqual(end.ending, { isWon: false });
    assert.equal(lose(fight(at('b', { retellings: 0 }))).step, 'ended');
    assert.equal(getWindRules(7).retellings, 0);
  });

  test('an interrupted battle begins again from its preparation', () => {
    const run = at('b');
    const spent = useSupply(fight(run, { laid: ['cloud_koi'] }), 'healing_draught');
    const resumed = resumeRun(spent);
    assert.equal(resumed.step, 'prepare');
    assert.equal(resumed.interruptions, 1);
    assert.deepEqual(resumed.supplies, run.supplies);
    assert.deepEqual(resumed.asleep, []);
    assert.equal(resumeRun(resumed), resumed);
  });

  test('a boss pays well, everybody is whole, and the next region begins', () => {
    const run = fight(at('k', { loan: { id: 'heavy_crown', region: 0 } }));
    const heroes = Object.fromEntries(run.choices.party.map((id) => [id, { hp: 0, mp: 0 }]));
    const paid = win(run, { heroes, tally: { takeBacks: 0, mostSame: 1 } });
    assert.deepEqual(everyHp(paid), [1, 1, 1, 1, 1]);
    assert.equal(paid.loan, null);
    assert.equal(paid.buttons, 80);
    assert.deepEqual(paid.deeds, ['witness']);
    assert.deepEqual(paid.asks.map(({ kind }) => kind), ['keepsake', 'card']);
    for (const id of paid.asks[0].options) assert.ok(['rare', 'great'].includes(KEEPSAKES[id].rarity));
    for (const id of paid.asks[1].options) assert.ok(TRIAD_CARDS[id].level >= 4);
    const next = choose(choose(paid, paid.asks[0].options[0]), paid.asks[1].options[0]);
    assert.equal(next.step, 'chart');
    assert.equal(next.region, 1);
    assert.equal(next.regions.length, 2);
    assert.equal(getStopNumber(next), 6);
    assert.deepEqual(win(run, { tally: { takeBacks: 1 } }).deeds, []);
  });

  test('after the third boss the tale is told', () => {
    const end = win(fight(at('k', { region: 2 })));
    assert.equal(end.step, 'ended');
    assert.deepEqual(end.ending, { isWon: true });
  });

  test('somebody can turn for home at any time', () => {
    for (const run of [onChart(), at('b'), at('f'), fight(at('b')), begin(4)]) {
      assert.equal(turnHome(run).step, 'ended');
      assert.deepEqual(turnHome(run).ending, { isWon: false });
    }
  });
});

describe('the hand', () => {
  test('grows, shrinks, sleeps and is embroidered', () => {
    let run = onChart();
    run = addCard(addCard(run, 'cloud_koi'), 'haribon');
    assert.equal(run.hand.cloud_koi, 2);
    run = putToSleep(run, 'cloud_koi');
    assert.equal(listHand(run).find(({ id }) => id === 'cloud_koi').awake, 1);
    run = removeCard(run, 'cloud_koi');
    assert.deepEqual([run.hand.cloud_koi, run.asleep], [1, []], 'the sleeping one goes first');
    let sparrow = run;
    for (let i = 0; i < 6; i++) sparrow = embroider(sparrow, 'village_sparrow');
    assert.deepEqual(getHandRanks(sparrow, 'village_sparrow'), [9, 8, 8, 9], 'six fires, six embroideries');
    for (let i = 0; i < 6; i++) sparrow = embroider(sparrow, 'village_sparrow');
    assert.deepEqual(getHandRanks(sparrow, 'village_sparrow'), [10, 10, 10, 10]);
    assert.equal(sparrow.threads.village_sparrow, 8, 'no thread is wasted on four aces');
    const { id } = listHand(run).at(-1);
    const sewn = embroiderWeakestSide(run);
    assert.equal(sewn.sideThreads[id].reduce((a, b) => a + b, 0), 1);
  });

  test('never falls below five cards', () => {
    let run = onChart();
    for (const id of START_HAND) run = removeCard(run, id);
    assert.equal(countCards(run), 5);
    assert.equal(suggestDuelHand(run).length, 5);
  });
});

describe('offers', () => {
  test('never hold the same thing twice, nor a keepsake the company has', () => {
    for (let seed = 0; seed < 300; seed++) {
      const run = at(['t', 'm'][seed % 2], { seed, region: seed % 3, keepsakes: ['rude_wind', 'long_rope', 'misers_bell'], loan: { id: 'heavy_crown', region: 0 } });
      const { keepsakes, cards = [] } = run.stop;
      assert.equal(new Set(keepsakes).size, 3);
      assert.ok(!keepsakes.some((id) => hasKeepsake(run, id)));
      assert.equal(new Set(cards).size, cards.length);
      const rarities = keepsakes.map((id) => KEEPSAKES[id].rarity);
      if (run.stop.kind === 'treasure') assert.ok(rarities.includes('uncommon') && rarities.includes('rare'), `${rarities}`);
      else assert.ok(!rarities.includes('great'), 'a great one is never for sale');
    }
  });

  test('follow the weights of the region', () => {
    const count = (region) => {
      const run = { ...onChart(), region, regions: Array(region + 1).fill({ kinds: 'vbdemtbvb', links: [0, 0] }) };
      const rarities = Array.from({ length: 900 }, (_, i) => KEEPSAKES[drawKeepsakes(run, 1, null, createDice(i))[0]].rarity);
      return (rarity) => rarities.filter((other) => other === rarity).length / 900;
    };
    const [first, , third] = [count(0), count(1), count(2)];
    assert.ok(Math.abs(first('common') - 0.6) < 0.06 && first('great') === 0);
    assert.ok(Math.abs(third('rare') - 0.27) < 0.06 && third('great') > 0.02);
  });

  test('leave out what would do nothing anymore', () => {
    const late = { ...onChart(), region: 2, regions: Array(3).fill({ kinds: 'vbdemtbvb', links: [0, 0] }), column: 3 };
    assert.equal(isUseful('loud_toast', late), false);
    assert.equal(isUseful('cracked_compass', late), false);
    assert.equal(isUseful('loud_toast', { ...late, column: 0 }), true);
    assert.equal(isUseful('loud_toast', { ...late, region: 1 }), true);
    assert.equal(isUseful('nailed_card', late), true, 'the First Falconer plays cards');
  });

  test('go on when a rarity is used up', () => {
    const rare = Object.keys(KEEPSAKES).filter((id) => KEEPSAKES[id].rarity === 'rare');
    const drawn = drawKeepsakes({ ...onChart(), keepsakes: rare }, 3, 'rare', createDice(1));
    assert.deepEqual(drawn.map((id) => KEEPSAKES[id].rarity), ['uncommon', 'uncommon', 'uncommon']);
  });
});

describe('merchants', () => {
  const rich = (changes) => at('m', { buttons: 500, region: 1, ...changes });

  test('sell everything on the shelf once, and things for the pouch again and again', () => {
    const run = rich();
    const goods = listGoods(run);
    assert.deepEqual(goods.map(({ kind }) => kind), [...Array(3).fill('keepsake'), ...Array(3).fill('card'), 'supply', 'supply', 'soup']);
    for (const { kind, id, price } of goods) {
      const next = buy(run, kind, id);
      assert.equal(next.buttons, 500 - price, `${kind} ${id}`);
      assert.equal(buy(next, kind, id) === next, kind !== 'supply', `${kind} ${id} a second time`);
    }
    assert.equal(leaveStop(run).step, 'chart');
    assert.equal(buy(run, 'keepsake', 'heavy_crown'), run, 'not on the shelf');
  });

  test('do not sell to somebody without buttons, and ask more at Wind V', () => {
    const poor = rich({ buttons: 3 });
    assert.ok(listGoods(poor).every(({ canBuy }) => !canBuy));
    const soup = (run) => listGoods(run).at(-1).price;
    assert.deepEqual([soup(rich()), soup(rich({ wind: 5 }))], [15, 20]);
  });

  test('take a card back for ten buttons, but never one of the last five', () => {
    let run = rich({ buttons: 0 });
    run = sellCard(sellCard(run, 'village_sparrow'), 'wood_buckler');
    assert.equal(run.buttons, 20);
    assert.equal(sellCard(run, 'cloud_koi'), run);
  });

  test('ladle out hot soup', () => {
    const vitals = Object.fromEntries(CREW.map((id) => [id, { hp: 0.5, mp: 0.5 }]));
    assert.deepEqual(everyHp(buy(rich({ vitals }), 'soup')), Array(5).fill(0.7));
  });
});

describe('campfires', () => {
  const vitals = Object.fromEntries(CREW.map((id) => [id, { hp: 0.2, mp: 0 }]));

  test('wake every card, fill MP and let the company choose one of three', () => {
    const run = at('f', { vitals, asleep: ['cloud_koi'] });
    assert.deepEqual(run.asleep, []);
    const rested = restAtFire(run, { choice: 'rest' });
    assert.deepEqual(everyHp(rested), Array(5).fill(0.6));
    assert.ok(Object.values(rested.vitals).every(({ mp }) => mp === 1));
    assert.equal(restAtFire(rested, { choice: 'rest' }), rested, 'once');
    const sewn = restAtFire(run, { choice: 'embroider', card: 'cloud_koi' });
    assert.equal(sewn.threads.cloud_koi, 1);
    assert.deepEqual(everyHp(sewn), Array(5).fill(0.35));
    assert.equal(restAtFire(run, { choice: 'embroider', card: 'haribon' }), run);
    const told = restAtFire(run, { choice: 'story', heroes: ['tala', 'astrid'] });
    assert.deepEqual(told.bonds, { 'astrid+tala': 'A' });
    assert.equal(restAtFire(run, { choice: 'story', heroes: ['tala', 'vaan'] }), run);
    assert.equal(leaveStop(told).step, 'chart');
  });

  test('heal less at Wind II and not at all under The Heavy Crown', () => {
    assert.deepEqual(getFireHealing(at('f', { wind: 2 })), { rest: 0.25, other: 0.15 });
    assert.deepEqual(everyHp(restAtFire(at('f', { vitals, keepsakes: ['heavy_crown'] }), { choice: 'rest' })), Array(5).fill(0.2));
  });
});

describe('duels', () => {
  test('the table is set with the hand, its threads and the keepsakes of the table', () => {
    const run = at('d', { threads: { village_sparrow: 2 }, sideThreads: { village_sparrow: [0, 1, 0, 0] }, keepsakes: ['upside_down_table', 'nearly_the_same', 'nailed_card'], wind: 6 });
    const hand = ['village_sparrow', 'cloud_koi', 'sky_poacher', 'lantern_moth', 'terrace_hound'];
    const table = setDuelTable(run, hand);
    assert.deepEqual(table.hand, hand);
    assert.deepEqual(table.player, { name: 'Tala', spriteKey: 'tala' }, 'the captain plays');
    assert.equal(table.deck.length, 5);
    assert.deepEqual(table.deck.map((id) => TRIAD_CARDS[id].level), [1, 1, 1, 2, 2]);
    assert.equal(table.difficulty, 2, 'one star better at Wind VI');
    assert.deepEqual([table.rules.lowWins, table.rules.nailed, table.rules.same, table.rules.nearSame], [true, 'player', true, 'player']);
    assert.deepEqual(table.rules.threads.player, { village_sparrow: [2, 3, 2, 2] });
    assert.deepEqual(Object.values(table.rules.threads.opponent), [[1, 1, 1, 1]]);
    assert.deepEqual([table.random(), table.random()], ((again) => [again.random(), again.random()])(setDuelTable(run, hand)));
    assert.equal(setDuelTable(run, Array(5).fill('village_sparrow')), null, 'five of a card the company has once');
    assert.equal(setFalconerTable(run, hand).deck.length, 5);
  });

  test('a victory brings the prize and one of the five cards, a loss costs the tea', () => {
    const run = at('d', { buttons: 3 });
    const won = settleDuel(run, { outcome: 'win', deeds: ['sparrow_queen', 'nonsense'] });
    assert.equal(won.buttons, 18);
    assert.deepEqual(won.deeds, ['sparrow_queen']);
    assert.deepEqual(won.asks, [{ kind: 'card', options: run.stop.deck, orButtons: 0 }]);
    assert.equal(choose(won, run.stop.deck[0]).step, 'chart');
    const draw = settleDuel(run, { outcome: 'draw' });
    assert.deepEqual([draw.buttons, draw.asks], [10, []]);
    const lost = settleDuel(run, { outcome: 'lose' });
    assert.deepEqual([lost.buttons, lost.stop.buttons], [0, -3]);
    assert.equal(leaveStop(lost).step, 'chart');
  });

  test('a game that was interrupted begins again with the same five cards, and it is counted as a battle is', () => {
    const run = at('d', { buttons: 3 });
    const hand = suggestDuelHand(run).reverse();
    assert.equal(sitDown(run, hand.slice(1)), run, 'four are no hand');
    const seated = sitDown(run, hand);
    assert.equal(seated.step, 'match');
    const resumed = resumeRun(seated);
    assert.deepEqual([resumed.step, resumed.interruptions, resumed.choices], ['duel', run.interruptions + 1, { hand }]);
    assert.equal(resumeRun(resumed), resumed, 'nobody sits there now');
    const again = sitDown(resumed, hand);
    assert.deepEqual(setDuelTable(again, hand).deck, setDuelTable(run, hand).deck);
    const settled = settleDuel(again, { outcome: 'win', hand });
    assert.deepEqual(settled, { ...settleDuel(run, { outcome: 'win', hand }), interruptions: 1 });
    assert.equal(resumeRun(settled), settled, 'whoever has seen the result cannot take it back');
  });

  test('the mirror plays the same five cards, and one of them doubles', () => {
    const run = answer('mirror_duel', 0);
    assert.equal(run.step, 'duel');
    const hand = suggestDuelHand(run);
    assert.deepEqual(setDuelTable(run, hand).deck, hand);
    const won = settleDuel(run, { outcome: 'win', hand });
    assert.deepEqual(won.asks, [{ kind: 'double', options: hand }]);
    assert.equal(choose(won, hand[0]).hand[hand[0]], 2);
    assert.equal(settleDuel(run, { outcome: 'lose', hand }).buttons, run.buttons);
  });
});

describe('events', () => {
  test('one that has begun goes on as soon as it can', () => {
    const sequel = at('v', { region: 1, flags: ['boat_manned'] });
    assert.equal(sequel.stop.event, 'paper_boat_grown');
    const [yes] = [answerEvent(sequel, 0)];
    assert.deepEqual(yes.deeds, ['boat_grown']);
    assert.equal(at('v', { region: 2, flags: yes.flags, piles: yes.piles }).stop.event, 'paper_boat_ship');
    for (let seed = 0; seed < 100; seed++) assert.ok(!at('v', { seed, region: 1 }).stop.event.startsWith('paper_boat'));
  });

  test('answers cost what they say and cannot be chosen by somebody who cannot pay', () => {
    const goat = answer('berto_goats', 2);
    assert.equal(goat.buttons, 15);
    assert.equal(goat.hand.terrace_hound, 2);
    assert.equal(Object.values(goat.threads).length, 1);
    const poor = atEvent('berto_goats', { buttons: 14 });
    assert.equal(answerEvent(poor, 2), poor);
    assert.equal(describeEvent(poor).answers[2].bar, 'buttons');
    const few = atEvent('paper_boat', { hand: { village_sparrow: 5 } });
    assert.equal(describeEvent(few).answers[1].bar, 'cards');
    assert.equal(answerEvent(few, 1), few);
  });

  test('ask for a card, a thread or two heroes before the ship sails on', () => {
    const run = answer('paper_boat', 1);
    assert.deepEqual(run.asks, [{ kind: 'lose' }]);
    assert.equal(canLeave(run), false);
    const given = choose(run, 'cloud_koi');
    assert.equal(given.hand.cloud_koi, undefined);
    assert.equal(leaveStop(given).step, 'chart');
    const drawn = answer('mapmaker', 1);
    const sewn = choose(choose(drawn, 'cloud_koi'), 'cloud_koi');
    assert.equal(sewn.threads.cloud_koi, 2);
    assert.deepEqual(sewn.stop.gains, Array(2).fill({ kind: 'thread', id: 'cloud_koi' }), 'and the page says which card it was');
    const kite = answer('big_kite', 0);
    assert.equal(choose(kite, ['tala', 'tala']), kite);
    assert.deepEqual(choose(kite, ['tala', 'corvus']).bonds, { 'corvus+tala': 'A' });
  });

  test('hurt nobody to death', () => {
    const vitals = Object.fromEntries(CREW.map((id) => [id, { hp: 0.05, mp: 1 }]));
    assert.deepEqual(everyHp(answer('shadow_tailor', 0, { vitals })), Array(5).fill(0.01));
    assert.deepEqual(everyHp(answer('toll_bridge', 1, { vitals })), [0.01, 0.05, 0.05, 0.05, 0.05], 'the captain lay awake');
  });

  test('let the company stay on the quiet island, but not for ever', () => {
    let run = atEvent('quiet_island');
    for (let i = 0; i < 3; i++) {
      run = answerEvent(run, 0);
      assert.equal(run.stop.answer, null);
      assert.equal(describeEvent(run).told.length, 1);
    }
    assert.deepEqual(run.next, { foeLevel: 3 });
    assert.equal(answerEvent(run, 0), run);
    assert.equal(describeEvent(run).answers[0].bar, 'enough');
    assert.equal(leaveStop(answerEvent(run, 1)).step, 'chart');
  });

  test('a door can lead straight to the fire', () => {
    const run = answer('door_no_house', 1);
    assert.equal(run.step, 'event');
    const next = leaveStop(run);
    assert.deepEqual([next.step, next.column], ['fire', FIRE_COLUMN]);
    assert.match(next.trail, /f$/);
  });

  test('lend a great keepsake until the next boss is beaten', () => {
    const run = answer('lending_library', 0);
    assert.equal(KEEPSAKES[run.loan.id].rarity, 'great');
    assert.ok(hasKeepsake(run, run.loan.id) && !run.keepsakes.includes(run.loan.id));
  });

  test('a certain keepsake is another one for somebody who has it', () => {
    assert.ok(hasKeepsake(answer('button_rain', 2), 'misers_bell'));
    const [, other] = answer('button_rain', 2, { keepsakes: ['misers_bell'] }).keepsakes;
    assert.equal(KEEPSAKES[other].rarity, 'common');
  });

  test('chance is as good as it says', () => {
    const count = Array.from({ length: 500 }, (_, seed) => answer('fallen_star', 1, { seed }).stop.outcome).filter((outcome) => outcome === 0).length;
    assert.ok(Math.abs(count / 500 - 0.4) < 0.07, `${count}`);
    const lucky = Array.from({ length: 40 }, (_, seed) => answer('fallen_star', 1, { seed })).find(({ stop }) => stop.outcome === 0);
    assert.equal(describeEvent(lucky).told.at(-1), 'It had a very good thing on it.');
  });

  test('promises for the same battle add up', () => {
    assert.deepEqual(
      mergePromises({ foeLevel: 1, opening: { ct: 30, aegis: 'all' } }, { foeLevel: 1, weather: 'gale', opening: { ct: 15, crit: 10 } }),
      { foeLevel: 2, weather: 'gale', opening: { ct: 45, aegis: 'all', crit: 10 } }
    );
    assert.deepEqual(mergePromises(null, { twist: 'giant' }), { twist: 'giant' });
  });

  test('a parcel kept for somebody is worth it after the next boss, or at the last fire', () => {
    const paid = win(fight(at('k', { flags: ['parcel_kept'] })));
    assert.equal(paid.stop.isThanked, true);
    assert.deepEqual([paid.asks.length, paid.buttons, paid.flags], [3, 100, []]);
    const fire = at('f', { region: 2, flags: ['parcel_kept'] });
    assert.equal(fire.step, 'fire');
    const last = freeze({ ...onChart({ flags: ['parcel_kept'] }), region: 2, regions: Array(3).fill({ kinds: 'vbdemtbvb', links: [0, 0] }), column: 3, lane: 1 });
    const arrived = sailTo(last, 1);
    assert.deepEqual([arrived.step, arrived.stop.isThanked, arrived.asks.length, arrived.buttons], ['fire', true, 1, 50]);
  });
});

describe('the riddle of the two doors', () => {
  test('always leads to exactly one door, and the sisters keep to their nature', () => {
    const liars = new Set();
    for (let seed = 0; seed < 1000; seed++) {
      const { liar, door, claims } = drawRiddle(createDice(seed));
      assert.deepEqual(listPossibleDoors(claims), [door]);
      liars.add(`${liar}/${door}`);
    }
    assert.equal(liars.size, 4);
  });

  test('the right door has the treasure, the other one the weather', () => {
    for (let seed = 0; seed < 30; seed++) {
      const run = atEvent('two_doors', { seed });
      assert.match(describeEvent(run).text[1], /^‘.+,’ said the left one\. ‘.+,’ said the right one\.$/);
      const isLeft = getRiddle(run).door === 'left';
      const right = answerEvent(run, isLeft ? 0 : 1);
      assert.equal(right.stop.outcome, 'right');
      assert.equal(right.asks[0].kind, 'keepsake');
      const wrong = answerEvent(run, isLeft ? 1 : 0);
      assert.deepEqual([wrong.stop.outcome, wrong.next], ['wrong', { weather: 'gale' }]);
    }
  });
});

describe('the letter in the bottle', () => {
  const read = (letter) => describeEvent(atEvent('letter_from_you', { letter })).text[1];

  test('knows how the last tale ended', () => {
    assert.match(read(null), /This is the first time/);
    assert.match(read({ isWon: true, boss: null, lastKeepsake: 'big_spoon' }), /all the way to the edge/);
    assert.match(read({ isWon: false, boss: 'hadrik', lastKeepsake: null }), /Warlord Hadrik does the thing with the weather/);
  });

  test('holds what helped most', () => {
    const letter = { isWon: false, boss: 'reyna', lastKeepsake: 'big_spoon' };
    assert.deepEqual(answer('letter_from_you', 0, { letter }).keepsakes, ['big_spoon']);
    const [first] = answer('letter_from_you', 0).keepsakes;
    assert.equal(KEEPSAKES[first].rarity, 'uncommon');
  });
});

describe('the old woman', () => {
  test('tells no line twice before she has told them all, and says the same when asked again', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const told = { fire: [], elite: [], treasure: [] };
      playVoyage(begin(seed), {
        winChance: 1,
        onStep: (run, before) => {
          const kind = run.stop?.kind;
          if (!told[kind] || run.trail === before.trail) return;
          assert.deepEqual(tellStop(run), tellStop(run));
          told[kind].push(tellStop(run).line);
        },
      });
      for (const lines of Object.values(told)) assert.equal(new Set(lines).size, lines.length, `seed ${seed}: ${lines}`);
    }
  });

  test('knows how to say a name in the middle of a sentence', () => {
    assert.equal(tellStop(at('f', { region: 2 })).title, 'The Last Fire before the First Falconer');
    assert.equal(tellStop(at('f')).title, 'The Last Fire before Captain Reyna');
    const elite = at('e');
    const { title, line } = tellStop({ ...elite, stop: { ...elite.stop, name: 'The Man from Before' } });
    assert.match(title, /^The Man from Before/);
    assert.match(line, / the Man from Before/);
  });
});

describe('the winds', () => {
  test('add up, and the plain one changes nothing', () => {
    assert.deepEqual(getWindRules(0), {
      foeLevel: 0, restHeal: 0.4, twistChance: 0.5, quirks: 1, eliteHp: 1.5, bossHp: 1, bossCompany: -2, bossHaste: false, prices: 1,
      startButtons: 30, duelStars: 0, retellings: 1, lastPhase: false,
    });
    assert.deepEqual(getWindRules(8), {
      foeLevel: 2, restHeal: 0.25, twistChance: 1, quirks: 2, eliteHp: 1.8, bossHp: 1.8, bossCompany: 0, bossHaste: true, prices: 1.3,
      startButtons: 15, duelStars: 1, retellings: 0, lastPhase: true,
    });
    assert.equal(begin(1, { wind: 5 }).buttons, 15);
    assert.equal(formatWind(2), 'II Thin Soup');
    assert.equal(formatWind(0), 'Fair Wind');
  });
});

test('every effect of an event leaves a run that is whole', () => {
  for (const event of VOYAGE_EVENTS) {
    for (const [index, entry] of event.answers.entries()) {
      const run = atEvent(event.id, { buttons: 100 });
      const { run: next, gains } = applyEffects(run, entry.effects, createDice(index));
      assert.notEqual(next, undefined, `${event.id} ${index}`);
      const hasFollowed = gains.length > 0 || next.asks.length > 0 || next.next || next.flags.length > 0;
      const isElsewhere = entry.effects.some((effect) => effect.duel || effect.skipTo);
      assert.ok(hasFollowed || isElsewhere, `${event.id}: “${entry.label}” does nothing`);
    }
  }
});

test('the bosses of the chart are those of the cast', () => {
  for (const { boss, bossField } of REGIONS) assert.equal(BOSSES[boss].field, bossField);
});
