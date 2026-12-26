// A voyage in the save: it opens again exactly as it was, a damaged one is mended or given up without harm, and the campaign
// around it stays as it is.

import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { installStorage } from './helpers/browserless.mjs';

installStorage();
const { CampaignState } = await import('../src/state.js');
const { TRIAD_CARDS } = await import('../src/data/triad.js');
const { VOYAGE_FEATS } = await import('../src/data/voyage/feats.js');
const { WET_PAGE } = await import('../src/data/voyage/tales.js');
const { TAKEN_HOME } = await import('../src/data/voyage/dials.js');
const { createDice, pickOne } = await import('../src/voyage/random.js');
const { createFreshVoyage, repairRun, repairVoyage } = await import('../src/voyage/repairRun.js');
const { getTakenHome, isTold, rememberTelling } = await import('../src/voyage/results.js');
const { isVoyageOpen, listSailors } = await import('../src/voyage/entrance.js');
const { suggestDuelHand } = await import('../src/voyage/cargo.js');
const { resumeRun, sitDown, startDaily, turnHome } = await import('../src/voyage/run.js');
const { CREW, begin, hearEveryTale, playVoyage } = await import('./helpers/voyage.mjs');

const SLOT = 'sunken_crowns_save_slot_1';
const copy = (value) => JSON.parse(JSON.stringify(value));
let storage;
beforeEach(() => {
  storage = installStorage();
});

/** Every step of some voyages. */
function collectSteps(seeds, options) {
  const steps = [];
  for (let seed = 1; seed <= seeds; seed++) {
    const start = seed % 4 === 0 ? startDaily({ dateKey: `2026-03-0${1 + (seed % 9)}`, crew: CREW }) : begin(seed, { wind: seed % 9, lastTelling: { isWon: false, boss: 'hadrik', lastKeepsake: 'big_spoon' } });
    steps.push(start);
    playVoyage(start, { ...options, onStep: (run) => steps.push(run) });
  }
  return steps;
}
const STEPS = collectSteps(24);
const findStep = (test) => STEPS.find(test);

/** A campaign after Chapter III with six heroes. */
function createCampaign() {
  const campaign = new CampaignState();
  for (const id of ['kaelen', 'astrid', 'lucian', 'elowen', 'corvus']) if (!campaign.unlockedHeroes.includes(id)) campaign.unlockedHeroes.push(id);
  campaign.completedChapters.push(1, 2, 3);
  campaign.commit(); // pays the quests that these chapters finish
  return campaign;
}
function reload(campaign) {
  campaign.save();
  const loaded = new CampaignState();
  assert.equal(loaded.load(), true);
  return loaded;
}

describe('a tale under way', () => {
  test('comes back exactly as it was from every step', () => {
    const kinds = new Set();
    for (const run of STEPS) {
      kinds.add(run.stop?.kind ?? run.step);
      const loaded = repairRun(copy(run));
      assert.deepEqual(loaded, run.step === 'battle' ? resumeRun(run) : run, `${run.seed} ${run.trail} ${run.step}`);
    }
    for (const kind of ['gift', 'chart', 'battle', 'elite', 'boss', 'event', 'duel', 'merchant', 'treasure', 'fire', 'reward', 'ended']) assert.ok(kinds.has(kind), kind);
  });

  test('begins an interrupted battle again and counts it', () => {
    const run = findStep(({ step, supplies }) => step === 'battle' && supplies.healing_draught > 0);
    const loaded = repairRun(copy({ ...run, supplies: {} }));
    assert.equal(loaded.step, 'prepare');
    assert.equal(loaded.interruptions, run.interruptions + 1);
    assert.deepEqual(loaded.supplies, run.before.supplies);
    assert.deepEqual(loaded.asleep, run.before.asleep);
    const broken = repairRun(copy({ ...run, before: { nonsense: true } }));
    assert.equal(broken.step, 'prepare', 'without a good copy the battle still begins again');
  });

  test('begins an interrupted game of cards again and counts it, at a table and at the mirror', () => {
    for (const isMirror of [false, true]) {
      const run = findStep(({ step, stop }) => step === 'duel' && (stop.duelist === null) === isMirror);
      const hand = suggestDuelHand(run).reverse();
      const loaded = repairRun(copy(sitDown(run, hand)));
      assert.deepEqual(loaded, { ...run, choices: { hand }, interruptions: run.interruptions + 1 });
      assert.deepEqual(repairRun(copy(loaded)), loaded, 'only once');
      const cheated = repairRun(copy({ ...sitDown(run, hand), choices: { hand: Array(5).fill('sky_queen_card') } }));
      assert.deepEqual([cheated.step, cheated.choices], ['duel', null]);
    }
  });

  test('is given up without its bones', () => {
    const run = findStep(({ step }) => step === 'chart');
    const { regions } = run;
    const bad = [
      null, [], 'voyage', 7, {}, { ...run, version: 2 }, { ...run, seed: 'x' }, { ...run, seed: null }, { ...run, crew: CREW.slice(1) }, { ...run, crew: [...CREW.slice(1), 'nobody'] },
      { ...run, crew: ['tala', ...CREW.slice(1, 4), 'tala'] }, { ...run, crew: null }, { ...run, region: 3 }, { ...run, region: -1 }, { ...run, regions: [] },
      { ...run, regions: [{ ...regions[0], kinds: 'bbbbbbbbb' }] }, { ...run, column: 9 }, { ...run, lane: 5 }, { ...run, step: 'asleep' }, { ...run, step: 'gift', column: 2, lane: 1 },
      { ...run, kind: 'daily' }, { ...run, kind: 'daily', dateKey: '2026-02-30' }, { ...run, kind: 'saga' },
    ];
    for (const raw of bad) assert.equal(repairRun(raw), null, JSON.stringify(raw)?.slice(0, 120));
  });

  test('is mended in its soft parts', () => {
    const run = findStep(({ step, region }) => step === 'chart' && region === 1);
    const mended = repairRun({
      ...copy(run),
      vitals: { tala: { hp: 7, mp: -3 }, kaelen: 'fine', astrid: { hp: 0, mp: null } },
      hand: { cloud_koi: 1, unheard_of: 4, village_sparrow: -2, haribon: 1e9 }, asleep: ['cloud_koi', 'cloud_koi', 'unheard_of', 5],
      threads: { cloud_koi: 1e12, unheard_of: 3 }, sideThreads: { cloud_koi: [1, 2], haribon: [0, 1, 0, 0] },
      keepsakes: ['big_spoon', 'big_spoon', 'unheard_of', null], buttons: 1e12, supplies: { healing_draught: 1e5, poison: 3 },
      bonds: { 'astrid+tala': 'S', 'tala+astrid': 'A', 'astrid+vaan': 'A' }, flags: ['boat_dried', 'cheating'], next: { foeLevel: 99, twist: 'none', weather: 'rain', opening: { ct: 'x', aegis: 'all' } },
      compassUsed: 'yes', retellings: 50, tally: null, trail: 'xyz', piles: null, seen: null,
    });
    assert.deepEqual([mended.vitals.tala, mended.vitals.astrid.hp, mended.vitals.elowen.hp], [{ hp: 1, mp: 0 }, 0.01, run.vitals.elowen.hp > 1 ? 0 : 1]);
    assert.deepEqual(mended.asleep, ['cloud_koi']);
    assert.deepEqual([mended.hand.cloud_koi, mended.hand.haribon, mended.hand.unheard_of], [1, 9, undefined]);
    assert.deepEqual([mended.threads, mended.sideThreads], [{ cloud_koi: 999 }, { haribon: [0, 1, 0, 0] }]);
    assert.deepEqual([mended.keepsakes, mended.buttons, mended.flags], [['big_spoon'], 999, ['boat_dried']]);
    assert.deepEqual([Object.keys(mended.supplies), mended.bonds], [['healing_draught'], { 'astrid+tala': 'A' }]);
    assert.deepEqual(mended.next, { weather: 'rain', foeLevel: 9, opening: { aegis: 'all' } });
    assert.equal(mended.retellings <= 1, true);
    assert.deepEqual(mended.compassUsed, [false, false, false]);
    playVoyage(mended);
  });

  test('fills a hand that is too small, and draws a stop anew that cannot be read', () => {
    const few = repairRun({ ...copy(findStep(({ step }) => step === 'chart')), hand: { haribon: 1 }, asleep: [] });
    assert.deepEqual(few.hand, { haribon: 1, village_sparrow: 1, militia_spear: 1, terrace_hound: 1, wood_buckler: 1 });
    for (const step of ['prepare', 'event', 'duel', 'merchant', 'treasure', 'fire', 'gift', 'reward']) {
      const run = findStep((other) => other.step === step && other.asks.length === 0) ?? findStep((other) => other.step === step);
      for (const stop of [null, {}, { ...run.stop, kind: 'dragon' }, { kind: run.stop.kind }]) {
        const mended = repairRun({ ...copy(run), stop });
        assert.equal(mended.step === step || (step === 'duel' && mended.step === 'event'), true, `${step} became ${mended.step}`);
        assert.ok(mended.stop);
        playVoyage(mended);
      }
    }
  });

  test('never breaks, whatever is written into it', () => {
    const dice = createDice(4242);
    const JUNK = [null, undefined, 0, -1, 1e99, NaN, '', 'x', [], {}, [null], [[]], { id: 'x' }, true, 'village_sparrow', ['village_sparrow']];
    let kept = 0;
    for (let i = 0; i < 1500; i++) {
      const raw = copy(pickOne(STEPS, dice));
      for (let n = 0; n < 1 + Math.floor(dice() * 3); n++) {
        let place = raw;
        while (dice() < 0.55) {
          const inner = pickOne(Object.keys(place), dice);
          if (!place[inner] || typeof place[inner] !== 'object' || Object.keys(place[inner]).length === 0) break;
          place = place[inner];
        }
        const key = pickOne(Object.keys(place), dice);
        place[key] = pickOne(JUNK, dice);
      }
      const mended = repairRun(raw);
      if (!mended) continue;
      kept += 1;
      if (i % 5 === 0) playVoyage(mended, { playerSeed: i });
      assert.deepEqual(repairRun(copy(mended)), mended, 'a mended tale needs no more mending');
    }
    assert.ok(kept > 700, `${kept} of 1500 could be told on`);
  });
});

describe('the records', () => {
  test('are mended without the tale, and the tale without the records', () => {
    const run = findStep(({ step, kind }) => step === 'chart' && kind === 'tale');
    const voyage = repairVoyage({ run: copy(run), records: 'gone' });
    assert.deepEqual(voyage.run, run);
    assert.deepEqual(voyage.records, createFreshVoyage().records);
    const told = { kind: 'tale', wind: 99, crew: ['tala', 'x'], isWon: 'yes', trail: 'obv', keepsakes: ['x', 'big_spoon'], dateKey: '2026-12-24' };
    const mended = repairVoyage({
      run: { version: 1 },
      daily: copy(run),
      records: {
        voyages: 12, wins: 3, returns: -4, openWind: 44, pages: 10, bestTrail: 99, seenKeepsakes: ['big_spoon', 'x', 'big_spoon'], seenEvents: { paper_boat: [2, 0, 9, 'a'], x: [1] },
        beatenBosses: ['reyna', 'x'], deeds: ['witness', 'x'], sailors: ['vaan', 'x'], dailyLast: { dateKey: 'yesterday' }, lastTelling: { isWon: false, boss: 'x' },
        tellings: [null, { ...told, dateKey: 5 }, ...Array(14).fill(told)],
      },
    });
    assert.deepEqual([mended.run, mended.daily, mended.wetPage], [null, null, true]);
    const { tellings, ...records } = mended.records;
    assert.deepEqual(records, {
      voyages: 12, wins: 3, returns: 0, openWind: 8, pages: 9, bestTrail: 18, seenKeepsakes: ['big_spoon'], seenEvents: { paper_boat: [0, 2] }, beatenBosses: ['reyna'],
      deeds: ['witness'], sailors: ['vaan'], dailyLast: null, lastTelling: null,
    });
    assert.equal(tellings.length, 10);
    // One without a day is left out, because the book writes the day above each of them
    assert.deepEqual(tellings[0], { dateKey: '2026-12-24', kind: 'tale', wind: 8, crew: ['tala'], isWon: false, trail: 'obv', keepsakes: ['big_spoon'] });
  });

  test('of real tales come back exactly as they were', () => {
    let { records } = createFreshVoyage();
    for (const run of STEPS.filter(({ step }) => step === 'ended')) records = rememberTelling(records, run, '2026-12-24');
    assert.deepEqual(repairVoyage(copy({ run: null, daily: null, records })).records, records);
    assert.equal(records.tellings.length, 10);
    assert.ok(records.voyages === records.wins + records.returns && records.voyages > 10);
  });
});

describe('the campaign', () => {
  test('gets a fresh place for voyages, also from an old save', () => {
    const campaign = createCampaign();
    assert.deepEqual(campaign.world.voyage, createFreshVoyage());
    campaign.save();
    const old = JSON.parse(storage.getItem(SLOT));
    delete (old.campaign ?? old).world.voyage;
    storage.setItem(SLOT, JSON.stringify(old));
    const loaded = new CampaignState();
    assert.equal(loaded.load(), true);
    assert.deepEqual(loaded.world.voyage, createFreshVoyage());
    assert.deepEqual(loaded.unlockedHeroes, campaign.unlockedHeroes);
    assert.ok(!loaded.takeNotes?.().some(({ text }) => /got wet/.test(text)));
  });

  test('keeps both tales and gives them back', () => {
    const campaign = createCampaign();
    campaign.world.voyage.run = findStep(({ step, kind }) => step === 'merchant' && kind === 'tale');
    campaign.world.voyage.daily = findStep(({ step, kind }) => step === 'reward' && kind === 'daily');
    assert.deepEqual(reload(campaign).world.voyage, campaign.world.voyage);
  });

  test('says once that a page got wet, and loses nothing else', () => {
    const campaign = createCampaign();
    campaign.world.voyage.records.wins = 2;
    campaign.world.voyage.run = { version: 1, crew: [] };
    campaign.save();
    const said = [];
    const listen = (state) => { state.pushNote = (text) => said.push(text); return state; };
    const loaded = listen(new CampaignState());
    loaded.load();
    assert.equal(loaded.world.voyage.run, null);
    assert.equal(loaded.world.voyage.records.wins, 2);
    const wet = () => said.filter((text) => text === WET_PAGE).length;
    assert.equal(wet(), 1);
    loaded.save();
    listen(new CampaignState()).load();
    assert.equal(wet(), 1);
  });

  test('keeps the book in New Game+, and those who have sailed may sail again', () => {
    const campaign = createCampaign();
    const run = findStep(({ step, ending, kind }) => step === 'ended' && ending.isWon && kind === 'tale');
    campaign.world.voyage.run = run;
    campaign.closeVoyage('tale');
    const { records } = campaign.world.voyage;
    campaign.completedChapters = [1, 2, 3, 4, 5, 6, 7];
    assert.equal(campaign.startNewGamePlus(), true);
    assert.deepEqual(campaign.world.voyage.records, records);
    assert.deepEqual(campaign.completedChapters, []);
    assert.equal(isVoyageOpen(campaign), true);
    assert.deepEqual([...listSailors(campaign)].sort(), [...CREW].sort());
  });

  test('opens the fire after Chapter III', () => {
    const campaign = new CampaignState();
    assert.equal(isVoyageOpen(campaign), false);
    const said = [];
    campaign.pushNote = (text) => said.push(text);
    campaign.completeChapter(1, {});
    assert.ok(!said.some((text) => /one more story/.test(text)));
    campaign.completeChapter(3, {});
    campaign.completeChapter(3, {});
    assert.equal(said.filter((text) => /one more story/.test(text)).length, 1);
    assert.equal(isVoyageOpen(campaign), true);
    assert.ok(listSailors(campaign).length >= 5);
    assert.equal(listSailors(campaign, 'daily').length, 8);
  });
});

describe('what the campaign gets', () => {
  const ended = (isWon, test = () => true) => copy(findStep((run) => run.step === 'ended' && run.ending.isWon === isWon && run.kind === 'tale' && isTold(run) && test(run)));

  test('is a smile for a tale told to the end, and a new page and a new wind', () => {
    const campaign = createCampaign();
    campaign.world.achievements.push(...VOYAGE_FEATS.map(({ id }) => id)); // they pay on their own
    const run = { ...ended(true), wind: 0 };
    campaign.world.voyage.run = run;
    const { gold } = campaign;
    const { shards } = campaign.world;
    const card = Object.keys(run.hand).find((id) => campaign.canGainCard(id));
    const owned = campaign.triad.ownedCards[card] ?? 0;
    const paid = campaign.closeVoyage('tale', card);
    assert.deepEqual([paid.gold, paid.shards, paid.card, paid.rareCard], [500, 5, card, null]);
    assert.deepEqual([campaign.gold - gold, campaign.world.shards - shards], [500, 5]);
    assert.equal(campaign.triad.ownedCards[card], owned + 1);
    assert.deepEqual(paid.taught, CREW);
    const { run: none, records } = campaign.world.voyage;
    assert.deepEqual([none, records.wins, records.pages, records.openWind], [null, 1, 1, 1]);
    assert.equal(campaign.closeVoyage('tale', card), null, 'once');
    campaign.world.voyage.run = run;
    assert.equal(campaign.closeVoyage('tale', 'haribon_matriarch').gold, 400, 'a page only the first time');
  });

  test('is little for turning back, and nothing for a tale without a battle', () => {
    const run = ended(false);
    const { records } = createFreshVoyage();
    for (const region of [0, 1, 2]) {
      const { gold, shards, sp, cards } = getTakenHome({ ...run, region }, records);
      assert.deepEqual({ gold, shards, sp, cards }, { ...TAKEN_HOME.home[region], sp: 0, cards: [] });
    }
    const campaign = createCampaign();
    campaign.world.voyage.run = turnHome(begin(3));
    assert.equal(campaign.closeVoyage('tale').gold, 0);
    assert.equal(campaign.world.voyage.records.voyages, 0);
  });

  test('is a card of level 5 for Wind IV, or shards for a full album', () => {
    const run = { ...ended(true), wind: 4 };
    const campaign = createCampaign();
    campaign.world.voyage.records.pages = 4;
    campaign.world.voyage.run = run;
    const { rareCard, shards } = campaign.closeVoyage('tale');
    assert.equal(TRIAD_CARDS[rareCard].level, 5);
    assert.equal(shards, 5);
    const full = createCampaign();
    full.world.voyage.records.pages = 4;
    full.world.voyage.run = run;
    for (const id of Object.keys(TRIAD_CARDS)) full.triad.ownedCards[id] = 1;
    const paid = full.closeVoyage('tale');
    assert.deepEqual([paid.rareCard, paid.shards], [null, 8]);
  });

  test('never touches anything but gold, shards, cards, SP and feats', () => {
    const campaign = createCampaign();
    const before = copy(campaign);
    campaign.world.voyage.run = ended(true);
    campaign.closeVoyage('tale');
    const after = copy(campaign);
    const changed = (a, b, place = '') => Object.keys({ ...a, ...b }).flatMap((key) => {
      if (JSON.stringify(a?.[key]) === JSON.stringify(b?.[key])) return [];
      const both = a?.[key] && b?.[key] && typeof a[key] === 'object' && !Array.isArray(a[key]);
      return both ? changed(a[key], b[key], `${place}${key}.`) : [`${place}${key}`];
    });
    const allowed = /^(gold|world\.shards|world\.voyage\.|world\.achievements|pendingNotifications|triad\.ownedCards\.|heroes\.\w+\.sp$|savedAt)/;
    assert.deepEqual(changed(before, after).filter((place) => !allowed.test(place)), []);
  });

  test('brings the seven feats, and each is paid once', () => {
    const campaign = createCampaign();
    const listFeats = () => campaign.world.achievements.filter((id) => id.startsWith('voyage_'));
    campaign.commit();
    assert.deepEqual(listFeats(), []);
    hearEveryTale(campaign);
    assert.deepEqual(listFeats().sort(), VOYAGE_FEATS.map(({ id }) => id).sort());
    const isAboutVoyage = ({ text }) => VOYAGE_FEATS.some(({ name }) => text.includes(`Achievement: ${name} (`));
    assert.equal(campaign.popNotifications().filter(isAboutVoyage).length, 7);
  });
});
