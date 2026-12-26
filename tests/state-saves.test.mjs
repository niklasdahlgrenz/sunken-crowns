// Save slots: round trips, Continue, backups, failed writes, and saves that are damaged or too new.

import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { HERO_ORDER } from '../src/data/roster.js';
import { STARTER_TRIAD_CARDS } from '../src/data/triad.js';
import { installStorage } from './helpers/browserless.mjs';

installStorage();
const { CampaignState } = await import('../src/state.js');

const slotKey = (slot) => `sunken_crowns_save_slot_${slot}`;
const readSlot = (slot) => JSON.parse(localStorage.getItem(slotKey(slot)));
const writeSlot = (slot, save) => localStorage.setItem(slotKey(slot), JSON.stringify(save));

const CAMPAIGN_FIELDS = [
  'gold',
  'unlockedHeroes',
  'completedChapters',
  'seenRecruitChapters',
  'currentChapterId',
  'heroes',
  'inventory',
  'triad',
  'world',
];
const snapshot = (camp) => structuredClone(Object.fromEntries(CAMPAIGN_FIELDS.map((key) => [key, camp[key]])));

function loadSlot(slot) {
  const camp = new CampaignState();
  assert.equal(camp.load(slot), true);
  return camp;
}

/** Saves a new game in slot 1, lets `damage` change the stored copy, and loads the result. */
function loadDamaged(damage) {
  new CampaignState().startNewGame(1);
  const save = readSlot(1);
  damage(save);
  writeSlot(1, save);
  return loadSlot(1);
}

beforeEach(() => installStorage());

describe('save slots', () => {
  test('a new game starts with next to nothing', () => {
    const camp = new CampaignState();
    assert.equal(camp.startNewGame(2), true);
    assert.equal(camp.activeSlot, 2);
    assert.equal(camp.gold, 50);
    assert.deepEqual(camp.unlockedHeroes, ['tala']);
    assert.deepEqual(camp.triad.deck, STARTER_TRIAD_CARDS);
    assert.deepEqual(camp.world.activeQuests, ['mq_first_steps']);
    assert.deepEqual(snapshot(loadSlot(2)), snapshot(camp));
  });

  test('everything a campaign holds survives a save and a load', () => {
    const camp = new CampaignState();
    camp.startNewGame(3);
    camp.recruitHero('kaelen');
    camp.recordTriadMatch('tomas_fisher', 'win');
    camp.completeChapter(1);
    camp.grantExp('tala', 250);
    camp.travelToCity('port_solis');
    camp.buyItem('flintlock_saber');
    camp.autoEquipBest('kaelen');
    camp.world.reputation = 120;
    camp.enterTournament('solis_open');
    camp.completeContract('ctr_dock_smugglers', { turns: 14 });
    camp.setContractParty(['tala', 'kaelen']);
    camp.discoverSecret('port_solis');
    assert.deepEqual(snapshot(loadSlot(3)), snapshot(camp));
  });

  test('the slot summary matches what is saved, and empty slots say so', () => {
    const camp = new CampaignState();
    camp.startNewGame(2);
    camp.completeChapter(1);
    camp.completeChapter(4);
    camp.completeContract('ctr_dock_smugglers');
    camp.travelToCity('port_solis');
    const [first, second, third] = camp.getSaveSlotsSummary();
    assert.deepEqual(first, { slot: 1, slotIsActive: false, exists: false, loadable: false });
    assert.equal(third.exists, false);
    assert.equal(second.slotIsActive, true);
    assert.equal(second.loadable, true);
    assert.equal(second.cityName, 'Port Solis');
    assert.equal(second.gold, camp.gold);
    assert.equal(second.rep, camp.world.reputation);
    assert.equal(second.cardsCount, camp.getUniqueTriadCardCount());
    assert.deepEqual([second.chaptersCleared, second.bountiesCleared, second.contractsCleared], [1, 1, 1]);
  });

  test('a backup is a copy: play and Continue stay in the slot that was played', () => {
    const camp = new CampaignState();
    camp.startNewGame(1);
    camp.gold = 500;
    assert.equal(camp.saveCopy(3), true);
    assert.equal(camp.activeSlot, 1);
    camp.gold = 400;
    camp.save();
    assert.equal(readSlot(1).gold, 400);
    assert.equal(readSlot(3).gold, 500);
    writeSlot(3, { ...readSlot(3), savedAt: Date.now() + 60_000 });
    assert.equal(new CampaignState().getMostRecentSlot(), 1);
  });

  test('Continue opens the newest save when the slot played last is gone', () => {
    const camp = new CampaignState();
    for (const slot of [1, 2, 3]) camp.startNewGame(slot);
    writeSlot(1, { ...readSlot(1), savedAt: 3000 });
    writeSlot(2, { ...readSlot(2), savedAt: 5000 });
    camp.deleteSlot(3);
    const next = new CampaignState();
    assert.equal(next.getMostRecentSlot(), 2);
    assert.equal(next.load(), true);
    assert.equal(next.activeSlot, 2);
  });

  test('nothing of what stands behind the title is saved before an adventure is open', () => {
    const played = new CampaignState();
    played.startNewGame(1);
    played.completeChapter(1);
    const saved = localStorage.getItem(slotKey(1));

    const camp = new CampaignState();
    camp.awaitAdventure();
    camp.setDifficulty('veteran');
    camp.commit();
    assert.equal(localStorage.getItem(slotKey(1)), saved);
    assert.equal(camp.load(), true);
    assert.equal(camp.world.difficulty, 'tactical', 'an adventure keeps the difficulty it has');
    camp.setDifficulty('story');
    assert.equal(readSlot(1).world.difficulty, 'story', 'from now on every change is saved');
  });

  test('a new adventure begins with the difficulty chosen on the title', () => {
    const camp = new CampaignState();
    camp.awaitAdventure();
    camp.setDifficulty('veteran');
    assert.deepEqual([1, 2, 3].map((slot) => localStorage.getItem(slotKey(slot))), [null, null, null]);
    camp.startNewGame(2);
    assert.equal(readSlot(2).world.difficulty, 'veteran');
    camp.startNewGame(3);
    assert.equal(readSlot(3).world.difficulty, 'tactical', 'that of an adventure stays with it');
  });

  test('an adventure notices that another window has saved it', () => {
    const camp = new CampaignState();
    camp.startNewGame(2);
    const change = { key: slotKey(2), newValue: '{}' };
    assert.equal(camp.isWrittenElsewhere(change), true);
    assert.equal(camp.isWrittenElsewhere({ ...change, key: slotKey(1) }), false, 'another slot');
    assert.equal(camp.isWrittenElsewhere({ ...change, newValue: null }), false, 'deleted there');
    camp.awaitAdventure();
    assert.equal(camp.isWrittenElsewhere(change), false, 'nothing is open here');
  });

  test('saving into a named slot moves play there; an autosave stays where it is', () => {
    const camp = new CampaignState();
    camp.startNewGame(1);
    camp.save(2);
    camp.gold = 99;
    camp.save();
    assert.equal(readSlot(1).gold, 50);
    assert.equal(readSlot(2).gold, 99);
  });

  test('a new game leaves the other slots alone and replaces its own', () => {
    const camp = new CampaignState();
    camp.startNewGame(1);
    camp.gold = 777;
    camp.save();
    const before = localStorage.getItem(slotKey(1));
    camp.startNewGame(2);
    assert.equal(localStorage.getItem(slotKey(1)), before);
    camp.startNewGame(1);
    assert.equal(readSlot(1).gold, 50);
  });

  test('a preview session never saves by itself', () => {
    const camp = new CampaignState();
    camp.reset(false);
    camp.persist = false;
    camp.addTriadCard('haribon');
    assert.equal(camp.save(), false);
    assert.equal(camp.hasSave(), false);
  });

  test('loading drops the notices of the campaign played before', () => {
    const camp = new CampaignState();
    camp.startNewGame(1);
    camp.recruitHero('kaelen');
    assert.equal(camp.load(1), true);
    assert.deepEqual(camp.popNotifications(), []);
  });
});

describe('when the browser refuses to store anything', () => {
  const blockWrites = () => {
    localStorage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
  };

  test('a failed autosave is reported once, not after every step', () => {
    const camp = new CampaignState();
    camp.startNewGame(1);
    blockWrites();
    camp.addTriadCard('haribon');
    camp.addTriadCard('haribon');
    const warnings = camp.popNotifications().filter((note) => note.text.startsWith('⚠'));
    assert.equal(warnings.length, 1);
    assert.equal(camp.triad.ownedCards.haribon, 2);
  });

  test('a failed save into another slot keeps play in the old one', () => {
    const camp = new CampaignState();
    camp.startNewGame(1);
    blockWrites();
    assert.equal(camp.save(2), false);
    assert.equal(camp.saveCopy(2), false);
    assert.equal(camp.activeSlot, 1);
  });

  test('the game still starts without any storage at all', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('SecurityError');
      },
    });
    const camp = new CampaignState();
    assert.equal(camp.hasSave(), false);
    assert.equal(camp.getMostRecentSlot(), null);
    assert.equal(camp.load(), false);
    assert.equal(camp.startNewGame(1), false);
    assert.equal(camp.deleteSlot(1), false);
    assert.equal(camp.gold, 50);
  });
});

describe('slots that cannot be opened', () => {
  const unreadable = { 'cut off': '{"version":2,"gold":31', 'not a save': '[1,2,3]', text: 'hello', null: 'null' };

  for (const [name, raw] of Object.entries(unreadable)) {
    test(`${name}: refused, still listed as taken, and left untouched`, () => {
      localStorage.setItem(slotKey(2), raw);
      const camp = new CampaignState();
      const before = snapshot(camp);
      assert.equal(camp.load(2), false);
      assert.deepEqual(snapshot(camp), before);
      assert.equal(camp.hasSave(), false);
      const [empty, damaged] = camp.getSaveSlotsSummary();
      assert.equal(empty.exists, false);
      assert.deepEqual([damaged.exists, damaged.loadable, damaged.cityName], [true, false, 'Unreadable save']);
      assert.equal(localStorage.getItem(slotKey(2)), raw);
    });
  }

  test('a save from a newer version is kept, not opened half understood', () => {
    const camp = new CampaignState();
    camp.startNewGame(1);
    writeSlot(1, { ...readSlot(1), version: 3, gold: 9000 });
    const next = new CampaignState();
    assert.equal(next.load(1), false);
    assert.equal(next.load(), false);
    assert.equal(next.getSaveSlotsSummary()[0].cityName, 'Save from a newer version');
    assert.equal(readSlot(1).gold, 9000);
  });

  test('Continue skips a damaged slot, even when it was played last', () => {
    const camp = new CampaignState();
    camp.startNewGame(2);
    camp.startNewGame(1);
    localStorage.setItem(slotKey(1), '{"version":2');
    const next = new CampaignState();
    assert.equal(next.getMostRecentSlot(), 2);
    assert.equal(next.load(), true);
    assert.equal(next.activeSlot, 2);
  });
});

describe('repairing a damaged save', () => {
  test('missing parts get the values of a new game', () => {
    writeSlot(1, { version: 2 });
    const camp = loadSlot(1);
    const fresh = new CampaignState();
    assert.deepEqual(new Set(camp.triad.deck), new Set(fresh.triad.deck));
    fresh.triad.deck = camp.triad.deck;
    assert.deepEqual(snapshot(camp), snapshot(fresh));
  });

  test('wrong types everywhere still give a playable campaign', () => {
    for (const junk of [null, 7, 'x', true, [], [null], {}, { a: 1 }]) {
      const save = Object.fromEntries(CAMPAIGN_FIELDS.map((key) => [key, junk]));
      writeSlot(1, { version: 2, savedAt: junk, ...save });
      const camp = loadSlot(1);
      assert.ok(Number.isInteger(camp.gold));
      assert.equal(camp.triad.deck.length, 5);
      assert.deepEqual(Object.keys(camp.heroes), HERO_ORDER);
      for (const id of HERO_ORDER) assert.ok(camp.getHeroComputedStats(id).total.maxHp > 0);
      assert.equal(camp.getSaveSlotsSummary()[0].loadable, true);
    }
  });

  test('broken numbers are repaired', () => {
    const camp = loadDamaged((save) => {
      save.gold = null; // how JSON stores NaN
      save.world.reputation = -40;
      save.world.shards = '12';
      save.world.travelCount = 2.7;
      save.triad.wins = {};
    });
    assert.equal(camp.gold, 50);
    assert.deepEqual([camp.world.reputation, camp.world.shards, camp.world.travelCount], [0, 0, 2]);
    assert.equal(camp.triad.wins, 0);
  });

  test('unknown ids are dropped and lists hold every id once', () => {
    const camp = loadDamaged((save) => {
      save.unlockedHeroes = ['tala', 'zed', 'kaelen', 'kaelen'];
      save.completedChapters = [1, 1, 99, '2'];
      save.inventory = ['iron_kampilan', 'iron_kampilan', 'no_such_blade', null];
      save.triad.beatenChallengers = ['tomas_fisher', 'nobody', 'tomas_fisher'];
      save.triad.heroStatBonuses = { tala: { atk: 4, mag: 2.5, luck: 9, spd: 'x', def: 0.5 }, zed: { atk: 2 } };
      save.world.currentCityId = 'atlantis';
      save.world.activeEventId = 'evt_nothing';
      save.world.keyItems = ['mist_hollow_chart', 'skeleton_key'];
      save.world.itemUpgrades = { iron_kampilan: 9, no_such_blade: 2, flintlock_saber: -1 };
      save.world.discoveredSecrets = ['secret_wind_bell', 'secret_nothing'];
      save.world.achievements = ['ach_first_win', 'ach_nothing'];
      save.world.activeQuests = ['mq_bridge_liberation', 'mq_nothing', 'mq_first_steps'];
      save.world.completedQuests = ['mq_first_steps', 'sq_nothing'];
      save.world.tournamentsWon = ['solis_open', 'nothing_cup'];
      save.world.townsfolkMet = ['nobody'];
      save.world.contracts = { ctr_reyna: { clears: 'x', bestTurns: -3 }, ctr_nothing: { clears: 2 } };
      save.world.contractParty = ['kaelen', 'corvus', 'zed'];
    });
    assert.deepEqual(camp.unlockedHeroes, ['tala', 'kaelen']);
    assert.deepEqual(camp.completedChapters, [1]);
    assert.deepEqual(camp.inventory, ['iron_kampilan', 'iron_kampilan']);
    assert.deepEqual(camp.triad.beatenChallengers, ['tomas_fisher']);
    assert.deepEqual(camp.triad.heroStatBonuses, { tala: { atk: 4, mag: 2 } });
    assert.equal(camp.world.currentCityId, 'banaue_aerie');
    assert.equal(camp.world.activeEventId, 'evt_aerie_festival');
    assert.deepEqual(camp.world.keyItems, ['mist_hollow_chart']);
    assert.deepEqual(camp.world.itemUpgrades, { iron_kampilan: 3 });
    assert.deepEqual(camp.world.discoveredSecrets, ['secret_wind_bell']);
    assert.deepEqual(camp.world.achievements, ['ach_first_win']);
    assert.deepEqual(camp.world.completedQuests, ['mq_first_steps']);
    assert.equal(camp.world.activeQuests.filter((id) => id === 'mq_bridge_liberation').length, 1);
    assert.ok(!camp.world.activeQuests.includes('mq_first_steps'));
    assert.deepEqual(camp.world.tournamentsWon, ['solis_open']);
    assert.deepEqual(camp.world.townsfolkMet, []);
    assert.deepEqual(camp.world.contracts, { ctr_reyna: { clears: 0, veteranClears: 0, bestTurns: null } });
    assert.deepEqual(camp.world.contractParty, ['kaelen']);
  });

  test('gear a hero may not wear goes back into the pack', () => {
    const camp = loadDamaged((save) => {
      save.heroes.tala.equip = { weapon: 'knight_longsword', armor: 'worn_sky_knife', accessory: 'no_such_ring' };
      save.heroes.kaelen.equip = { weapon: null, armor: null, accessory: null };
    });
    assert.deepEqual(camp.heroes.tala.equip, {
      weapon: 'worn_sky_knife',
      armor: 'traveler_tunic',
      accessory: null,
    });
    assert.deepEqual(camp.inventory, ['knight_longsword', 'worn_sky_knife']);
    assert.equal(camp.heroes.kaelen.equip.weapon, 'flintlock_saber');
    assert.equal(camp.heroes.kaelen.equip.armor, null);
  });

  test('levels and EXP stay within the cap', () => {
    const camp = loadDamaged((save) => {
      Object.assign(save.heroes.tala, { level: 12, exp: 4700 });
      Object.assign(save.heroes.kaelen, { level: 40, exp: 5 });
      Object.assign(save.heroes.astrid, { level: -2, exp: null });
      Object.assign(save.heroes.corvus, { level: null, exp: 250 });
    });
    const progress = ({ level, exp }) => [level, exp];
    assert.deepEqual(progress(camp.heroes.tala), [12, 100]);
    assert.deepEqual(progress(camp.heroes.kaelen), [12, 100]);
    assert.deepEqual(progress(camp.heroes.astrid), [1, 0]);
    assert.deepEqual(progress(camp.heroes.corvus), [5, 99]);
  });

  test('a deck keeps the cards the player owns and fills up with the strongest others', () => {
    const camp = loadDamaged((save) => {
      const spares = { village_sparrow: 1, militia_spear: 1, lantern_moth: 1, kaelen_card: 1 };
      save.triad.ownedCards = { ...spares, haribon: 2, ghost_card: 5 };
      save.triad.deck = ['haribon', 'ghost_card', 'haribon', 'haribon', 'sky_queen_card'];
    });
    assert.deepEqual(camp.triad.deck, ['haribon', 'kaelen_card', 'haribon', 'militia_spear', 'lantern_moth']);
    assert.equal(camp.triad.ownedCards.ghost_card, undefined);
  });

  test('a collection too small for a deck gets the starter cards', () => {
    const camp = loadDamaged((save) => {
      save.triad.ownedCards = { haribon: 20, ghost_card: 40 };
      save.triad.deck = [];
    });
    assert.equal(camp.triad.ownedCards.haribon, 20);
    for (const id of STARTER_TRIAD_CARDS) assert.equal(camp.triad.ownedCards[id], 1);
    assert.equal(camp.setTriadDeck(camp.triad.deck), true);
  });

  test('a cup that no longer fits is dropped, a valid one goes on', () => {
    const runAfterLoading = (run) => loadDamaged((save) => (save.world.tournamentRun = run)).getTournamentRun();
    assert.equal(runAfterLoading({ id: 'nothing_cup', round: 0 }), null);
    assert.equal(runAfterLoading({ id: 'solis_open', round: 3 }), null);
    assert.equal(runAfterLoading({ id: 'solis_open', round: 'x' }), null);
    assert.equal(runAfterLoading({ id: 'solis_open', round: 2 }).round, 2);
  });

  test('a repaired save stays as it is when it is saved and loaded again', () => {
    const camp = loadDamaged((save) => {
      save.gold = -1;
      save.heroes = { tala: { level: 5 } };
      save.triad.deck = ['nothing'];
      save.world.activeQuests = 'none';
    });
    camp.save();
    assert.deepEqual(snapshot(loadSlot(1)), snapshot(camp));
  });
});
