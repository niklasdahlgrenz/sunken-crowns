// A completionist who only does what the game offers at that moment: talks to whoever is visible, fights what is
// unlocked and buys what the purse allows. Content that can never be reached or finished shows up here.

import test from 'node:test';
import assert from 'node:assert/strict';
import { installStorage } from './helpers/browserless.mjs';

installStorage();
const { CampaignState } = await import('../src/state.js');
const { findWay, getCityAreas } = await import('../src/data/areas.js');
const { ACHIEVEMENTS, QUESTS, WORLD_CITIES, WORLD_SHOPS } = await import('../src/data/worldData.js');
const { CHAPTERS } = await import('../src/data/chapters.js');
const { getCityScenes } = await import('../src/data/cityScenes.js');
const { CONTRACTS, getCityContracts } = await import('../src/data/contracts.js');
const { HERO_ORDER } = await import('../src/data/roster.js');
const { ITEMS } = await import('../src/data/items.js');
const { TOWNSFOLK } = await import('../src/data/townsfolk.js');
const { TRIAD_CARD_ORDER, TRIAD_CHALLENGERS, TRIAD_TOURNAMENTS } = await import('../src/data/triad.js');
const { hearEveryTale } = await import('./helpers/voyage.mjs');

const MAX_ROUNDS = 80;

/** Booster packs and world events are random; the same seed makes every run the same run. */
function seedRandom(t, seed) {
  t.mock.method(Math, 'random', () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  });
}

const isVisible = (spot, camp) => !spot.isHiddenUntil || spot.isHiddenUntil(camp);
const isOpen = (spot, camp) => !spot.isUnlocked || spot.isUnlocked(camp);
const ownsItem = (camp, id) =>
  camp.inventory.includes(id) || camp.unlockedHeroes.some((hero) => Object.values(camp.heroes[hero].equip).includes(id));

/** Everybody who can be met in a city, and in its areas as far as the ways there are open. */
const getPeople = (camp, city) =>
  [city, ...getCityAreas(city.id).filter((area) => findWay(city.id, area.id, camp))].flatMap(({ id }) => TOWNSFOLK[id] ?? []);

function gainExperience(camp) {
  for (const hero of camp.unlockedHeroes) camp.grantExp(hero, 120);
}

const VISIT = {
  examine() {}, // something to look at, and a fire to rest at: only the areas have them, and nothing hangs on them
  rest() {},

  npc(camp, spot, city) {
    if (spot.questId) camp.acceptQuest(spot.questId);
    if (spot.recruitHeroId && (!spot.recruitRequires || spot.recruitRequires(camp))) camp.recruitHero(spot.recruitHeroId);
    if (!spot.challengerId || (spot.challengerRequires && !spot.challengerRequires(camp))) return;
    const { deck } = TRIAD_CHALLENGERS.find((c) => c.id === spot.challengerId);
    camp.recordTriadMatch(spot.challengerId, 'win', { cityId: city.id });
    camp.addTriadCard(deck.find((card) => !camp.triad.ownedCards[card]) || deck[0]);
  },

  shop(camp, spot) {
    if (spot.questId) camp.acceptQuest(spot.questId);
    const shop = WORLD_SHOPS[spot.shopId];
    const onOffer = (goods = []) => goods.filter((g) => camp.world.reputation >= (g.minRep || 0)).map((g) => g.id);
    if (shop.specialKeyItem) camp.buyKeyItem(shop.specialKeyItem);
    onOffer(shop.items).filter((id) => !ownsItem(camp, id)).forEach((id) => camp.buyItem(id));
    onOffer(shop.cards).filter((id) => !camp.triad.ownedCards[id]).forEach((id) => camp.buyCard(id));
    onOffer(shop.packs).forEach((id) => camp.buyBoosterPack(id));
    if (shop.hasUpgradeAnvil) {
      Object.keys(ITEMS).filter((id) => ownsItem(camp, id)).forEach((id) => camp.upgradeItem(id));
    }
  },

  battle(camp, spot) {
    if (!camp.isChapterUnlocked(spot.chapterId) || camp.completedChapters.includes(spot.chapterId)) return;
    camp.unlockChapterHeroes(spot.chapterId);
    camp.completeChapter(spot.chapterId);
    gainExperience(camp);
  },

  tournament(camp, spot) {
    if (camp.world.tournamentsWon.includes(spot.tournamentId)) return;
    if (!camp.enterTournament(spot.tournamentId).ok) return;
    let result;
    do result = camp.finishTournamentRound('win');
    while (result.status === 'advanced');
    assert.equal(result.status, 'champion');
  },

  board(camp, spot, city) {
    for (const { id } of getCityContracts(city.id)) {
      if (!camp.isContractUnlocked(id)) continue;
      camp.completeContract(id, { turns: 8 });
      camp.completeContract(id, { turns: 8, veteran: true });
      gainExperience(camp);
    }
  },
  inn(camp, _spot, city) {
    if (camp.needsRest()) camp.restAtCity(city.id);
  },
};

/** Dresses Tala in the best epic of each slot she can wear. */
function dressUp(camp) {
  for (const slot of ['weapon', 'armor', 'accessory']) {
    const isWanted = (id) => ITEMS[id].slot === slot && ITEMS[id].rarity === 'epic' && camp.canEquip('tala', id);
    const index = camp.inventory.findIndex(isWanted);
    if (index >= 0 && ITEMS[camp.heroes.tala.equip[slot]]?.rarity !== 'epic') camp.equipItem('tala', index);
  }
}

function visitCity(camp, city, afterEachStep) {
  if (!camp.travelToCity(city.id)) return;
  for (const secret of camp.getCitySecrets(city.id)) {
    if (isVisible(secret, camp)) camp.discoverSecret(city.id, secret.id);
  }
  for (const person of getPeople(camp, city)) camp.meetTownsfolk(person.id);
  const scenes = getCityScenes(city.id).filter((scene) => findWay(city.id, scene.id, camp));
  for (const spot of scenes.flatMap((scene) => scene.spots)) {
    if (!isVisible(spot, camp) || !isOpen(spot, camp)) continue;
    assert.ok(VISIT[spot.kind], `${spot.id} has a known kind`);
    VISIT[spot.kind](camp, spot, city);
    afterEachStep(spot);
  }
  dressUp(camp);
  if (camp.world.cardModUnlocked) {
    const spare = TRIAD_CARD_ORDER.find((id) => camp.triad.ownedCards[id] > 2);
    if (spare) camp.modCardToElixir(spare, camp.unlockedHeroes[camp.world.cardsModded % camp.unlockedHeroes.length]);
  }
}

/** Everything a finished campaign has, by name, that this one still lacks. */
function stillMissing(camp) {
  const without = (all, owned) => all.filter((id) => !owned.includes(id));
  const ids = (list) => list.map((entry) => entry.id);
  return {
    heroes: without(HERO_ORDER, camp.unlockedHeroes),
    cities: WORLD_CITIES.filter((c) => !camp.isCityUnlocked(c.id)).map((c) => c.id),
    chapters: without(ids(CHAPTERS), camp.completedChapters),
    contracts: CONTRACTS.filter((c) => !camp.isContractCleared(c.id)).map((c) => c.id),
    quests: without(Object.keys(QUESTS), camp.world.completedQuests),
    achievements: without(ids(ACHIEVEMENTS), camp.world.achievements),
    challengers: without(ids(TRIAD_CHALLENGERS), camp.triad.beatenChallengers),
    tournaments: without(ids(TRIAD_TOURNAMENTS), camp.world.tournamentsWon),
    cards: TRIAD_CARD_ORDER.filter((id) => !camp.triad.ownedCards[id]),
    items: Object.keys(ITEMS).filter((id) => !ownsItem(camp, id)),
  };
}

/** Nothing is left but the feats of The Endless Sky, for which somebody has to sit down by the fire. */
const isAlmostComplete = ({ achievements, ...others }) =>
  Object.values(others).every((list) => list.length === 0) && achievements.every((id) => id.startsWith('voyage_'));

test('everything in the game can be reached and finished with legitimate moves', (t) => {
  seedRandom(t, 7);
  installStorage();
  const camp = new CampaignState();
  camp.startNewGame(1);
  let missing = stillMissing(camp);
  for (let round = 0; round < MAX_ROUNDS && !isAlmostComplete(missing); round++) {
    for (const city of WORLD_CITIES) {
      visitCity(camp, city, (spot) => {
        assert.ok(Number.isFinite(camp.gold) && camp.gold >= 0, `gold stays sound at ${spot.id}`);
        assert.ok(Number.isFinite(camp.world.shards) && camp.world.shards >= 0, `shards stay sound at ${spot.id}`);
      });
    }
    missing = stillMissing(camp);
  }
  hearEveryTale(camp); // last of all, because a tale pays and brings cards
  missing = stillMissing(camp);
  assert.deepEqual(missing, Object.fromEntries(Object.keys(missing).map((key) => [key, []])));
});

test('the story always names a next step until its finale', (t) => {
  seedRandom(t, 11);
  installStorage();
  const camp = new CampaignState();
  camp.startNewGame(1);
  const finale = CHAPTERS.filter((c) => !c.isBounty && !c.postGame).at(-1).id;
  const hasMainQuest = () => camp.world.activeQuests.some((id) => QUESTS[id].kind === 'main');
  assert.ok(hasMainQuest(), 'a new game starts with a main quest');
  for (let round = 0; round < 10 && !camp.completedChapters.includes(finale); round++) {
    for (const city of WORLD_CITIES) {
      visitCity(camp, city, (spot) => {
        if (!camp.completedChapters.includes(finale)) assert.ok(hasMainQuest(), `no main quest after ${spot.id}`);
      });
    }
  }
  assert.ok(camp.completedChapters.includes(finale), 'the story reaches its finale');
});
