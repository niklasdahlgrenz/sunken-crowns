// Saves written by earlier versions of the game must open with everything the player owned.

import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { installStorage } from './helpers/browserless.mjs';

installStorage();
const { CampaignState } = await import('../src/state.js');

const hero = (id, level, exp, weapon, armor, accessory) => [
  id,
  { id, level, exp, equip: { weapon, armor, accessory } },
];

// Written by the first published version (commit 5cde450) after Chapter II, two booster packs and one won cup.
const FIRST_VERSION = {
  version: 2,
  savedAt: 1766412345678,
  gold: 2229,
  unlockedHeroes: ['tala', 'kaelen', 'astrid', 'lucian', 'elowen'],
  completedChapters: [1, 2],
  seenRecruitChapters: [1, 2],
  currentChapterId: 3,
  heroes: Object.fromEntries([
    hero('tala', 4, 90, 'wind_kampilan', 'gale_ranger_jerkin', 'eagle_eye_monocle'),
    hero('kaelen', 4, 90, 'flintlock_saber', 'wolf_fur_coat', 'sky_scout_boots'),
    hero('astrid', 4, 90, 'knight_longsword', 'rose_plate_mail', 'aegis_signet'),
    hero('lucian', 4, 15, 'dragon_talon_lance', 'dragonscale_cuirass', 'hawk_feather_charm'),
    hero('elowen', 4, 15, 'sun_chalice_staff', 'sanctuary_cloak', null),
    hero('corvus', 3, 0, 'charred_ruby_staff', 'constellation_mantle', null),
  ]),
  inventory: ['worn_sky_knife', 'iron_kampilan', 'traveler_tunic', 'steel_dragon_lance', 'birch_lantern_staff'],
  triad: {
    ownedCards: {
      village_sparrow: 1,
      militia_spear: 1,
      terrace_hound: 1,
      wood_buckler: 1,
      lantern_moth: 2,
      haribon: 3,
      kaelen_card: 1,
      captain_varo: 1,
      dorian_ace: 1,
      watchtower_anchor: 3,
      golden_rose_crest: 1,
      banaue_arch: 1,
      solis_skiff: 3,
      warden_malrik: 1,
    },
    deck: ['dorian_ace', 'kaelen_card', 'captain_varo', 'haribon', 'warden_malrik'],
    beatenChallengers: ['tomas_fisher', 'kaelen_camp', 'dorian_rival_1'],
    wins: 3,
    losses: 1,
    draws: 1,
    heroStatBonuses: { tala: { atk: 2 } },
  },
  world: {
    currentCityId: 'watchtower_outpost',
    reputation: 788,
    shards: 25,
    discoveredSecrets: ['secret_wind_bell', 'secret_dock_crate', 'secret_obelisk_vault'],
    keyItems: [],
    cardModUnlocked: true,
    itemUpgrades: { wind_kampilan: 2 },
    activeQuests: ['sq_wind_bell', 'sq_rival_arc', 'sq_dusk_bloom', 'mq_observatory_summit'],
    completedQuests: ['mq_first_steps', 'mq_bridge_liberation', 'mq_solis_leads', 'mq_watchtower_siege'],
    achievements: [
      'ach_first_win',
      'ach_bridge_hero',
      'ach_collector_10',
      'ach_tournament_champ',
      'ach_secret_finder',
      'ach_blacksmith',
      'ach_card_mod',
    ],
    tournamentsWon: ['solis_open'],
    packsOpened: 2,
    cardsModded: 1,
    activeEventId: 'evt_watchtower_shards',
    travelCount: 2,
  },
};

// Written by the version with the three bounties: everything cleared, a hero far beyond the EXP a level needs.
const BOUNTY_VERSION = {
  ...FIRST_VERSION,
  gold: 22370,
  unlockedHeroes: ['tala', 'kaelen', 'astrid', 'lucian', 'elowen', 'corvus'],
  completedChapters: [1, 4, 2, 5, 3, 6],
  heroes: {
    ...FIRST_VERSION.heroes,
    ...Object.fromEntries([
      hero('tala', 12, 4700, 'starlight_kampilan', 'sky_sovereign_cloak', 'first_falconer_crown'),
    ]),
  },
  world: {
    ...FIRST_VERSION.world,
    currentCityId: 'mist_hollow',
    keyItems: ['mist_hollow_chart'],
    completedQuests: [
      ...FIRST_VERSION.world.completedQuests,
      'mq_observatory_summit',
      'sq_corsair_bounty',
      'sq_first_falconer_trial',
    ],
    activeQuests: ['sq_mist_hollow_legend'],
    tournamentsWon: ['solis_open', 'observatory_invitational', 'mist_sovereign_cup'],
  },
};

// The proof of concept kept one save, without cards and without a world.
const PROOF_OF_CONCEPT = {
  version: 1,
  gold: 320,
  unlockedHeroes: ['tala', 'kaelen', 'astrid'],
  completedChapters: [1],
  seenRecruitChapters: [1],
  currentChapterId: 2,
  heroes: {
    tala: { level: 3, exp: 40, equip: { weapon: 'worn_sky_knife', armor: 'traveler_tunic', accessory: null } },
    kaelen: { level: 3, exp: 10, equip: { weapon: 'flintlock_saber', armor: 'wolf_fur_coat', accessory: null } },
  },
  inventory: ['worn_sky_knife', 'iron_kampilan'],
};

function load(slot) {
  const camp = new CampaignState();
  assert.equal(camp.load(slot), true);
  return camp;
}

beforeEach(() => installStorage());

const VERSIONS = [
  ['the first published version', FIRST_VERSION],
  ['the version with bounties', BOUNTY_VERSION],
];

for (const [name, save] of VERSIONS) {
  describe(`a save of ${name}`, () => {
    const open = () => {
      localStorage.setItem('sunken_crowns_save_slot_2', JSON.stringify(save));
      return load(2);
    };

    test('opens with everything the player owned', () => {
      const camp = open();
      for (const key of ['gold', 'unlockedHeroes', 'completedChapters', 'seenRecruitChapters', 'inventory']) {
        assert.deepEqual(camp[key], save[key], key);
      }
      for (const [id, { level, equip }] of Object.entries(save.heroes)) {
        assert.equal(camp.heroes[id].level, level);
        assert.deepEqual(camp.heroes[id].equip, equip);
      }
      for (const [key, value] of Object.entries(save.triad)) assert.deepEqual(camp.triad[key], value, key);
      assert.equal(camp.triad.activeDeckSlot, 0);
      assert.equal(camp.triad.deckSlots.length, 3);
      assert.deepEqual(camp.triad.deckSlots[0].cards, save.triad.deck);
      const { activeQuests, ...world } = save.world;
      for (const [key, value] of Object.entries(world)) assert.deepEqual(camp.world[key], value, key);
      for (const id of activeQuests) assert.ok(camp.world.activeQuests.includes(id), id);
    });

    test('gets empty values for everything added since, and loading pays nothing', () => {
      const camp = open();
      assert.deepEqual(camp.world.contracts, {});
      assert.deepEqual(camp.world.contractParty, []);
      assert.deepEqual(camp.world.townsfolkMet, []);
      assert.equal(camp.getTournamentRun(), null);
      assert.ok(camp.popNotifications().every((note) => note.text.startsWith('📜')));
    });

    test('plays on, and earlier rewards are not paid a second time', () => {
      const camp = open();
      camp.evaluateProgressionEvents();
      const { gold, world } = structuredClone({ gold: camp.gold, world: camp.world });
      camp.evaluateProgressionEvents();
      camp.save();
      assert.equal(camp.gold, gold);
      assert.deepEqual(camp.world, world);
      assert.deepEqual(load(2).world, world);
      assert.equal(camp.discoverSecret('banaue_aerie'), null);
      assert.equal(camp.completeChapter(1).firstClear, false);
      assert.equal(camp.recordTriadMatch('tomas_fisher', 'win').firstWin, false);
    });
  });
}

test('a way to the Watchtower that was open stays open', () => {
  const ways = [
    { completedChapters: [1], beatenChallengers: ['dorian_rival_1'] },
    { completedChapters: [1], beatenChallengers: ['astrid_table'] },
    { completedChapters: [1, 2], beatenChallengers: [] },
  ];
  for (const { completedChapters, beatenChallengers } of ways) {
    const save = { ...FIRST_VERSION, completedChapters, triad: { ...FIRST_VERSION.triad, beatenChallengers } };
    localStorage.setItem('sunken_crowns_save_slot_1', JSON.stringify(save));
    assert.equal(load(1).isCityUnlocked('watchtower_outpost'), true, String(completedChapters) + beatenChallengers);
  }
});

test('EXP beyond the level cap reads as a full bar', () => {
  localStorage.setItem('sunken_crowns_save_slot_1', JSON.stringify(BOUNTY_VERSION));
  assert.deepEqual([load(1).heroes.tala.level, load(1).heroes.tala.exp], [12, 100]);
});

describe('the save of the proof of concept', () => {
  beforeEach(() => localStorage.setItem('sunken_crowns_poc_save_v1', JSON.stringify(PROOF_OF_CONCEPT)));

  test('opens as slot 1, with starter cards and a fresh world', () => {
    const camp = new CampaignState();
    assert.equal(camp.getMostRecentSlot(), 1);
    assert.equal(camp.load(), true);
    assert.equal(camp.gold, 320);
    assert.deepEqual(camp.unlockedHeroes, ['tala', 'kaelen', 'astrid']);
    assert.deepEqual(camp.inventory, ['worn_sky_knife', 'iron_kampilan']);
    assert.equal(camp.heroes.kaelen.level, 3);
    assert.equal(camp.heroes.lucian.level, 3);
    assert.equal(camp.getUniqueTriadCardCount(), 5);
    assert.equal(camp.getCurrentCity().id, 'banaue_aerie');
    assert.ok(camp.world.activeQuests.includes('mq_solis_leads'));
  });

  test('moves into slot 1 with the first save, and deleting the slot removes both', () => {
    const camp = load(1);
    camp.gold = 321;
    camp.save();
    assert.equal(load(1).gold, 321);
    camp.deleteSlot(1);
    assert.equal(new CampaignState().hasSave(), false);
  });
});
