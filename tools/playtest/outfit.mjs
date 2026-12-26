// What a traveler does with gold, shards and skill points between two fights. Only wares that the shops really offer
// at that moment, for the prices of the game. The order of the purchases is an assumption: a full pouch first, then
// the piece of gear that helps somebody most, then the anvil, then runes.

import { ITEMS, getUpgradeCost } from '../../src/data/items.js';
import { HERO_DEFS } from '../../src/data/roster.js';
import { AETHER_RUNES, CONSUMABLES, getCardJunctionBonus } from '../../src/data/runes.js';
import { HERO_SKILL_TREES, SKILL_RANK_COSTS } from '../../src/data/skillTrees.js';
import { WORLD_CITIES, WORLD_SHOPS } from '../../src/data/worldData.js';
import { pickParty } from './fights.mjs';

const POUCH = { healing_draught: 4, aether_phial: 2, phoenix_feather: 2, remedy_herb: 1 };
const RESERVE = 60; // gold that stays in the purse
const MIN_GAIN = 3; // points of the game's own item score from which gear is worth buying
const MAX_UPGRADE = 3;
const CORE = { seats: 5, kind: 'contract' }; // the heroes the traveler dresses first

/** Shops of all open towns that would serve the traveler now. */
function listOpenShops(camp) {
  return WORLD_CITIES.filter((city) => camp.isCityUnlocked(city.id))
    .flatMap((city) => city.spots)
    .filter((spot) => spot.kind === 'shop')
    .filter((spot) => (spot.isHiddenUntil?.(camp) ?? true) && (spot.isUnlocked?.(camp) ?? true))
    .map((spot) => WORLD_SHOPS[spot.shopId]);
}

const onOffer = (camp, goods = []) => goods.filter(({ minRep = 0 }) => camp.world.reputation >= minRep).map(({ id }) => id);

export function goShopping(journey, { forge }) {
  const { camp } = journey;
  const canPay = (price) => camp.gold >= price + RESERVE;
  const shops = listOpenShops(camp);
  dressEverybody(journey);
  journey.book('sold gear', () => camp.sellAllSpareCommon());

  for (const [id, wanted] of Object.entries(POUCH)) {
    while ((camp.world.consumables[id] || 0) < wanted && camp.isConsumableUnlocked(id) && canPay(CONSUMABLES[id].price)) {
      journey.book('pouch', () => camp.buyConsumable(id, { enforceUnlock: true }));
    }
  }
  buyChart(journey, shops, canPay);
  buyGear(journey, shops, canPay);
  if (!forge) return;
  if (shops.some((shop) => shop.hasUpgradeAnvil)) useAnvil(journey, canPay);
  if (camp.completedChapters.length > 0) forgeRunes(journey, canPay);
}

/** Everybody puts on the best there is, whoever the last purchase was for before the others. It can finish a quest. */
function dressEverybody(journey, ...first) {
  const { camp } = journey;
  const order = new Set([...first, ...pickParty(camp, CORE), ...camp.unlockedHeroes]);
  journey.book('quest', () => order.forEach((id) => camp.autoEquipBest(id)));
}

/** The way to Mist-Hollow, once the story leads there and nothing else has opened it. */
function buyChart(journey, shops, canPay) {
  const { camp } = journey;
  const chart = shops.find((shop) => shop.specialKeyItem)?.specialKeyItem;
  if (!chart || !camp.completedChapters.includes(3) || camp.isCityUnlocked('mist_hollow') || !canPay(chart.price)) return;
  journey.book('key items', () => camp.buyKeyItem(chart));
}

/** Buys whatever helps one of the core heroes most by the game's own score, as long as the purse allows. */
function buyGear(journey, shops, canPay) {
  const { camp } = journey;
  for (;;) {
    const core = pickParty(camp, CORE);
    const offers = [...new Set(shops.flatMap((shop) => onOffer(camp, shop.items)))]
      .filter((id) => canPay(ITEMS[id].price))
      .flatMap((id) => {
        const best = camp.getItemUpgradeAdvice(id).upgradedFor.find(({ heroId }) => core.includes(heroId));
        return best ? [{ id, ...best }] : [];
      })
      .filter(({ gain }) => gain >= MIN_GAIN)
      .sort((a, b) => b.gain - a.gain);
    if (offers.length === 0) return;
    const [{ id, heroId }] = offers;
    journey.book('gear', () => camp.buyItem(id));
    dressEverybody(journey, heroId);
  }
}

/** Tempers the weapons of the core first, then their armor, always the piece that is cheapest to improve. */
function useAnvil(journey, canPay) {
  const { camp } = journey;
  for (;;) {
    const pieces = pickParty(camp, CORE).flatMap((id) => {
      const { weapon, armor } = camp.heroes[id].equip;
      return [weapon, armor].filter(Boolean);
    });
    const next = pieces
      .map((id) => ({ id, level: camp.getItemUpgradeLevel(id), isWeapon: ITEMS[id].slot === 'weapon' }))
      .filter(({ level }) => level < MAX_UPGRADE)
      .filter(({ level }) => canPay(getUpgradeCost(level).gold) && camp.world.shards >= getUpgradeCost(level).shards)
      .sort((a, b) => a.level - b.level || Number(b.isWeapon) - Number(a.isWeapon))[0];
    if (!next) return;
    journey.book('anvil', () => camp.upgradeItem(next.id));
  }
}

const RUNE_WISHES = {
  weapon: { atk: ['sovereign_rune', 'vanguard_rune', 'siphon_rune', 'ember_rune'], mag: ['sovereign_rune', 'tempest_rune', 'focus_rune', 'frost_rune'] },
  armor: { atk: ['sovereign_rune', 'aegis_rune', 'siphon_rune'], mag: ['sovereign_rune', 'aegis_rune', 'focus_rune'] },
};
const isCaster = (heroId) => HERO_DEFS[heroId].baseStats.mag > HERO_DEFS[heroId].baseStats.atk;

/** One rune for every empty socket of the core, the best that can be paid. */
function forgeRunes(journey, canPay) {
  const { camp } = journey;
  for (const slot of ['weapon', 'armor']) {
    for (const heroId of pickParty(camp, CORE)) {
      if (camp.heroes[heroId].runes?.[slot]) continue;
      const wishes = RUNE_WISHES[slot][isCaster(heroId) ? 'mag' : 'atk'];
      const runeId = wishes.find((id) => {
        const { gold, shards } = AETHER_RUNES[id].cost;
        return camp.getFreeRuneCount(id) > 0 || (camp.isRuneUnlocked(id) && canPay(gold) && camp.world.shards >= shards);
      });
      if (!runeId) continue;
      if (camp.getFreeRuneCount(runeId) === 0) journey.book('runes', () => camp.craftRune(runeId, { enforceUnlock: true }));
      camp.equipRune(heroId, slot, runeId);
    }
  }
}

// ---------------------------------------------------------------------------
// Skill points, bonds and card junctions
// ---------------------------------------------------------------------------
/** Learns what there is to learn, then a reaction and a support, then raises the equipped skills. */
export function trainHeroes(camp, { forge }) {
  for (const heroId of camp.unlockedHeroes) {
    const hero = camp.heroes[heroId];
    const tree = HERO_SKILL_TREES[heroId];
    for (const { id } of tree.activeNodes) camp.unlockHeroSkill(heroId, id);
    if (tree.activeNodes.some(({ id, reqLevel }) => hero.level >= reqLevel && !hero.unlockedSkills.includes(id))) continue; // saves up
    if (!hero.equippedReaction) camp.unlockHeroReaction(heroId, tree.reactions[0]);
    if (!hero.equippedSupport) camp.unlockHeroSupport(heroId, tree.supports[0]);
    if (!hero.equippedReaction || !hero.equippedSupport) continue;
    for (const rank of [2, 3]) {
      for (const skillId of hero.equippedSkills) {
        if ((hero.skillRanks[skillId] || 1) === rank - 1 && hero.sp >= SKILL_RANK_COSTS[rank]) camp.upgradeHeroSkillRank(heroId, skillId);
      }
    }
  }
  if (!forge) return;
  for (const { pair, rank } of camp.getPendingBondScenes()) camp.viewBondScene(pair.id, rank);
  junctionCards(camp);
}

const WEIGHTS = { maxHp: 0.3, maxMp: 0.2, def: 1, res: 0.8, spd: 3, crit: 0.4, mov: 8, jmp: 1 };

/** Every hero of the core carries the owned card that suits it best. A card can only be with one hero at a time. */
function junctionCards(camp) {
  const taken = new Map();
  for (const heroId of pickParty(camp, CORE)) {
    const weights = { ...WEIGHTS, atk: isCaster(heroId) ? 0.2 : 2, mag: isCaster(heroId) ? 2 : 0.2 };
    const rate = (cardId) => {
      const { stats, effects } = getCardJunctionBonus(cardId);
      const sum = Object.entries(stats).reduce((total, [stat, amount]) => total + (weights[stat] || 0) * amount, 0);
      return sum + Object.keys(effects).length * 2;
    };
    const free = Object.keys(camp.triad.ownedCards).filter((id) => camp.triad.ownedCards[id] > (taken.get(id) || 0));
    const [best] = free.sort((a, b) => rate(b) - rate(a));
    if (!best) continue;
    taken.set(best, (taken.get(best) || 0) + 1);
    if (camp.heroes[heroId].junctionCard !== best) camp.setHeroJunctionCard(heroId, best);
  }
}
