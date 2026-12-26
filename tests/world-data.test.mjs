// The open world as data: every reference resolves, every place has room, and a player who does everything really
// can finish every quest, feat, battle, cup and album page.

import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { findWay, getCityAreas } from '../src/data/areas.js';
import { CHAPTERS } from '../src/data/chapters.js';
import { getCityScenes, getCitySpots } from '../src/data/cityScenes.js';
import { CONTRACTS, getCityContracts } from '../src/data/contracts.js';
import { ITEMS } from '../src/data/items.js';
import { HERO_DEFS, HERO_ORDER } from '../src/data/roster.js';
import { TOWNSFOLK } from '../src/data/townsfolk.js';
import {
  BOOSTER_PACKS,
  TRIAD_CARDS,
  TRIAD_CARD_ORDER,
  TRIAD_CHALLENGERS,
  TRIAD_TOURNAMENTS,
} from '../src/data/triad.js';
import {
  ACHIEVEMENTS,
  QUESTS,
  REPUTATION_RANKS,
  WORLD_CITIES,
  WORLD_EVENTS,
  WORLD_SHOPS,
  formatRewards,
} from '../src/data/worldData.js';
import { installStorage } from './helpers/browserless.mjs';

installStorage();
const { CampaignState } = await import('../src/state.js');
const { hearEveryTale } = await import('./helpers/voyage.mjs');

const SPOTS = WORLD_CITIES.flatMap((city) => getCitySpots(city.id).map((spot) => ({ ...spot, cityId: city.id })));
const SECRETS = WORLD_CITIES.flatMap((city) => [city.secretSpot, ...city.extraSecrets]);
const spotsOf = (kind) => SPOTS.filter((spot) => spot.kind === kind);
const isKnown = (table, id) => Object.hasOwn(table, id);
const isVisible = (spot, camp) => !spot.isHiddenUntil || spot.isHiddenUntil(camp);
const isOpen = (spot, camp) => isVisible(spot, camp) && (!spot.isUnlocked || spot.isUnlocked(camp));
const missing = (all, done) => all.filter((id) => !done.includes(id));
/** Everybody who can be met in a city, and in its areas as far as the ways there are open. */
const getPeople = (camp, city) =>
  [city, ...getCityAreas(city.id).filter((area) => findWay(city.id, area.id, camp))].flatMap(({ id }) => TOWNSFOLK[id] ?? []);
const createRng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

let camp;
beforeEach(() => {
  installStorage();
  camp = new CampaignState();
  camp.startNewGame(1);
});

function assertUnique(ids) {
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], 'used twice');
}

function assertRewards(owner, { gold = 0, rep = 0, shards = 0, card, item }) {
  for (const amount of [gold, rep, shards]) assert.ok(Number.isInteger(amount) && amount >= 0, owner);
  assert.ok(gold + rep + shards > 0, `${owner} pays nothing`);
  if (card) assert.ok(isKnown(TRIAD_CARDS, card), `${owner}: card ${card}`);
  if (item) assert.ok(isKnown(ITEMS, item), `${owner}: item ${item}`);
}

describe('references', () => {
  test('shops sell things that exist, each of them once, to ranks that exist', () => {
    const highestRank = REPUTATION_RANKS.at(-1).minRep;
    for (const [id, shop] of Object.entries(WORLD_SHOPS)) {
      assert.equal(shop.id, id);
      for (const [rows, table] of [[shop.items, ITEMS], [shop.cards, TRIAD_CARDS], [shop.packs, BOOSTER_PACKS]]) {
        assertUnique(rows.map((row) => row.id));
        for (const row of rows) {
          assert.ok(isKnown(table, row.id), `${id}: ${row.id}`);
          assert.ok(row.minRep >= 0 && row.minRep <= highestRank, `${id}: ${row.id} needs ${row.minRep}`);
        }
      }
    }
  });

  test('every shop, duel, cup and battle has exactly one place, in its own city', () => {
    const placed = (kind, key) => spotsOf(kind).filter((spot) => spot[key]).map((spot) => [spot[key], spot.cityId]).sort();
    const expected = (list) => list.map(({ id, cityId }) => [id, cityId]).sort();
    assert.deepEqual(placed('shop', 'shopId'), expected(Object.values(WORLD_SHOPS)));
    assert.deepEqual(placed('npc', 'challengerId'), expected(TRIAD_CHALLENGERS));
    assert.deepEqual(placed('tournament', 'tournamentId'), expected(TRIAD_TOURNAMENTS));
    assert.deepEqual(spotsOf('battle').map((spot) => spot.chapterId).sort(), CHAPTERS.map((c) => c.id).sort());
    assert.deepEqual(spotsOf('board').map((spot) => spot.cityId), WORLD_CITIES.map((city) => city.id));
  });

  test('quests belong to a city, are given or start by themselves, and pay something', () => {
    const given = SPOTS.flatMap((spot) => spot.questId || []);
    for (const id of given) assert.ok(isKnown(QUESTS, id), id);
    for (const [id, quest] of Object.entries(QUESTS)) {
      assert.equal(quest.id, id);
      assert.ok(WORLD_CITIES.some((city) => city.id === quest.cityId), id);
      assert.ok(quest.startsWhen || given.includes(id) || id === 'mq_first_steps', `${id} never starts`);
      assertRewards(id, quest.rewards);
    }
  });

  test('spots, secrets and feats have ids of their own, and what is found or earned pays something', () => {
    assertUnique(SPOTS.map((spot) => spot.id));
    assertUnique(SECRETS.map((secret) => secret.id));
    assertUnique(ACHIEVEMENTS.map((feat) => feat.id));
    for (const { id, rewards } of [...SECRETS, ...ACHIEVEMENTS]) assertRewards(id, rewards);
    for (const city of WORLD_CITIES) assert.equal(city.extraSecrets.length, 1, city.id);
  });

  test('the reward line of a feat promises what the feat pays', () => {
    for (const { id, rewardText, rewards } of ACHIEVEMENTS) {
      assert.equal(rewardText.replace('Sky-Shard', 'Shard'), formatRewards(rewards), id);
    }
  });

  test('events take place in a city and have an effect the game knows', () => {
    assertUnique(WORLD_EVENTS.map((event) => event.id));
    for (const { id, cityId, bonusType } of WORLD_EVENTS) {
      assert.ok(WORLD_CITIES.some((city) => city.id === cityId), id);
      assert.ok(['rep_boost', 'gold_boost', 'shard_boost', 'all_boost', 'contract_boost'].includes(bonusType), id);
    }
  });

  test('only the heroes look like heroes, and nobody in the cities wears a crimson uniform', () => {
    const people = [...SPOTS, ...Object.values(WORLD_SHOPS), ...Object.values(TOWNSFOLK).flat()];
    for (const { id, name, spriteKey } of people) {
      assert.ok(!['alaric', 'soldier', 'enemy_archer', 'enemy_mage'].includes(spriteKey), `${id}: ${spriteKey}`);
      if (HERO_ORDER.includes(spriteKey)) assert.equal(name, HERO_DEFS[spriteKey].name, id);
    }
  });
});

describe('places', () => {
  test('keep a distance from each other and from the frame of the painting', () => {
    for (const city of WORLD_CITIES) {
      const places = [...city.spots, city.secretSpot, ...city.extraSecrets];
      places.forEach((a, i) => {
        assert.ok(a.x >= 3 && a.x <= 97 && a.y >= 20 && a.y <= 96, `${a.id} at ${a.x}/${a.y}`);
        for (const b of places.slice(i + 1)) {
          const distance = Math.hypot(a.x - b.x, (a.y - b.y) * 0.6);
          assert.ok(distance >= 7, `${a.id} and ${b.id} are ${distance.toFixed(1)} apart`);
        }
      });
    }
  });

  test('the captains sit down at their tables, and the championship opens, as the story goes on', () => {
    const latecomers = ['spot_reyna', 'spot_hadrik', 'spot_aldric', 'spot_ysolde', 'spot_championship'];
    const contests = [...TRIAD_CHALLENGERS, ...TRIAD_TOURNAMENTS];
    const assertSeen = (expected) => {
      const seats = latecomers.map((id) => SPOTS.find((spot) => spot.id === id));
      const seen = seats.filter((spot) => isVisible(spot, camp));
      assert.deepEqual(seen.map((spot) => spot.id), expected);
      for (const { id, challengerId, tournamentId } of seen) {
        assert.ok(contests.find((c) => c.id === (challengerId || tournamentId)).isUnlocked(camp), `${id} is shut`);
      }
    };
    assertSeen([]);
    camp.completeContract('ctr_reyna');
    assertSeen(latecomers.slice(0, 1));
    camp.completeContract('ctr_hadrik');
    assertSeen(latecomers.slice(0, 2));
    camp.completeContract('ctr_lion_oath');
    camp.completeChapter(3);
    assertSeen(latecomers.slice(0, 3));
    camp.completeChapter(7);
    assertSeen(latecomers);
  });

  test('the drowned stair is locked until Chapter III is won', () => {
    const stair = SPOTS.find((spot) => spot.chapterId === 7);
    camp.addReputation(REPUTATION_RANKS.at(-1).minRep);
    assert.ok(isVisible(stair, camp) && !isOpen(stair, camp));
    camp.completeChapter(3);
    assert.ok(isOpen(stair, camp));
  });

  test('a level on the map is the one the battle recommends', () => {
    const labeled = SPOTS.filter((spot) => spot.chapterId && /Lv\./.test(spot.role));
    assert.ok(labeled.length > 5);
    for (const { chapterId, role } of labeled) {
      const { recommendedLevel } = CHAPTERS.find((chapter) => chapter.id === chapterId);
      assert.ok(role.endsWith(` · Lv.${recommendedLevel}`), `${role}, recommended ${recommendedLevel}`);
    }
  });

  test('whatever can be locked says what opens it', () => {
    for (const spot of SPOTS) {
      if (spot.isUnlocked) assert.ok(spot.lockText, spot.id);
      if (spot.challengerRequires) assert.ok(spot.challengerLockText, spot.id);
    }
  });
});

describe('texts', () => {
  test('are written, and use typographic quotes', () => {
    const texts = [
      ...Object.values(QUESTS).flatMap((q) => [q.title, q.summary, q.objectiveText]),
      ...ACHIEVEMENTS.flatMap((a) => [a.name, a.desc]),
      ...WORLD_EVENTS.flatMap((e) => [e.title, e.desc]),
      ...WORLD_CITIES.flatMap((c) => [c.name, c.subtitle, c.regionRules, c.description, c.unlockHint]),
      ...SECRETS.flatMap((s) => [s.name, s.hint, s.discoveryTitle, s.discoveryText]),
      ...SPOTS.flatMap((s) => [s.name, s.role, s.lockText ?? '-', s.challengerLockText ?? '-']),
      ...Object.values(WORLD_SHOPS).flatMap((s) => [s.name, s.keeper, s.kindLabel, s.greeting]),
    ];
    for (const text of texts) assert.match(text, /^[^'"]+$/);
  });

  test('count cards, challengers and cups as they are', () => {
    const counts = {
      ach_full_album: TRIAD_CARD_ORDER.length,
      ach_all_challengers: TRIAD_CHALLENGERS.length,
      ach_all_cups: TRIAD_TOURNAMENTS.length,
    };
    for (const [id, count] of Object.entries(counts)) {
      assert.match(ACHIEVEMENTS.find((feat) => feat.id === id).desc, new RegExp(`\\b${count}\\b`));
    }
  });
});

describe('a player who does everything', () => {
  function duel(challengerId) {
    const { deck } = TRIAD_CHALLENGERS.find((c) => c.id === challengerId);
    camp.recordTriadMatch(challengerId, 'win');
    camp.addTriadCard(deck.find((id) => !camp.triad.ownedCards[id]) ?? deck[0]);
  }

  function shop({ cityId, items, cards, packs, specialKeyItem }) {
    const isForSale = (row) => camp.world.reputation >= row.minRep;
    if (specialKeyItem) camp.buyKeyItem(specialKeyItem);
    for (const { id } of items.filter(isForSale)) if (!camp.inventory.includes(id)) camp.buyItem(id);
    for (const { id } of cards.filter(isForSale)) camp.buyCard(id);
    for (const { id } of packs.filter(isForSale)) camp.buyBoosterPack(id);
    assert.ok(camp.isCityUnlocked(cityId));
  }

  /** Uses everything that is open in a city once. */
  function visit(city) {
    camp.travelToCity(city.id);
    for (const { id } of getPeople(camp, city)) camp.meetTownsfolk(id);
    for (const { id } of camp.getCitySecrets(city.id)) camp.discoverSecret(city.id, id);
    const open = getCityScenes(city.id).filter((scene) => findWay(city.id, scene.id, camp));
    for (const spot of open.flatMap((scene) => scene.spots).filter((s) => isOpen(s, camp))) {
      if (spot.recruitHeroId) camp.recruitHero(spot.recruitHeroId);
      if (spot.questId) camp.acceptQuest(spot.questId);
      if (spot.shopId) shop(WORLD_SHOPS[spot.shopId]);
      if (spot.challengerId && (spot.challengerRequires?.(camp) ?? true)) duel(spot.challengerId);
      if (spot.chapterId && camp.isChapterUnlocked(spot.chapterId)) {
        camp.unlockChapterHeroes(spot.chapterId);
        camp.completeChapter(spot.chapterId);
      }
      if (spot.tournamentId && camp.enterTournament(spot.tournamentId).ok) {
        while (camp.getTournamentRun()) camp.finishTournamentRound('win');
      }
    }
    for (const { id } of getCityContracts(city.id).filter((c) => camp.isContractUnlocked(c.id))) {
      camp.completeContract(id, { turns: 12 });
      camp.completeContract(id, { turns: 20, veteran: true });
    }
  }

  function visitTheForge() {
    for (const id of camp.unlockedHeroes) {
      camp.grantExp(id, 200);
      camp.autoEquipBest(id);
      for (const itemId of Object.values(camp.heroes[id].equip)) camp.upgradeItem(itemId);
    }
    const spare = Object.keys(camp.triad.ownedCards).find((id) => camp.canModCard(id));
    if (spare) camp.modCardToGold(spare);
  }

  test('finishes every quest and earns every feat, and each is paid once', (t) => {
    t.mock.method(Math, 'random', createRng(7));
    const goals = Object.keys(QUESTS).length + ACHIEVEMENTS.length;
    const isDone = () => camp.world.completedQuests.length + camp.world.achievements.length === goals;
    hearEveryTale(camp);
    const notes = [];
    for (let round = 0; round < 40 && !isDone(); round++) {
      camp.gold += 4000;
      for (const city of WORLD_CITIES.filter((c) => camp.isCityUnlocked(c.id))) visit(city);
      visitTheForge();
      notes.push(...camp.popNotifications().map((note) => note.text));
    }
    assert.deepEqual(missing(CHAPTERS.map((c) => c.id), camp.completedChapters), []);
    assert.deepEqual(missing(CONTRACTS.map((c) => c.id), Object.keys(camp.world.contracts)), []);
    assert.deepEqual(missing(TRIAD_CARD_ORDER, Object.keys(camp.triad.ownedCards)), []);
    assert.deepEqual(missing(Object.keys(QUESTS), camp.world.completedQuests), []);
    assert.deepEqual(missing(ACHIEVEMENTS.map((a) => a.id), camp.world.achievements), []);
    assertUnique(notes.filter((text) => /^(✓ Quest Complete|🏆 Achievement)/.test(text)));
    assert.equal(notes.filter((text) => text.startsWith('✓ Quest Complete')).length, Object.keys(QUESTS).length);
  });
});
