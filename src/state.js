import {
  ENEMY_ARCHETYPES,
  HERO_DEFS,
  HERO_ORDER,
  PROMOTION_LEVEL,
  SKILLS,
  getHeroPromotion,
  getHeroRole,
  getHeroSkills,
  isHeroPromoted,
} from './data/roster.js';
import { BOND_PAIRS, BOND_PAIR_LIST, bondPairKey, getBondRank } from './data/bonds.js';
import {
  CAPTAIN_AURAS,
  HERO_SKILL_TREES,
  MAX_EQUIPPED_ACTIVE_SKILLS,
  MAX_SKILL_RANK,
  REACTION_SKILLS,
  SKILL_RANK_COSTS,
  SUPPORT_PASSIVES,
} from './data/skillTrees.js';
import {
  AETHER_RUNES,
  ARENA_MILESTONES,
  CONSUMABLES,
  CONSUMABLE_ORDER,
  RUNE_ORDER,
  getCardJunctionBonus,
  getHeroSetBonus,
} from './data/runes.js';
import { ITEMS, getUpgradedItemStats, getUpgradeCost, scoreItemForHero } from './data/items.js';
import { CHAPTERS, getNextStoryChapter } from './data/chapters.js';
import { CONTRACTS, VETERAN_REWARD_MULT, getContract } from './data/contracts.js';
import { HOURS, getNextHour, getPaintedHour } from './data/townHours.js';
import {
  TRIAD_CARDS,
  STARTER_TRIAD_CARDS,
  DEFAULT_TRIAD_DECK,
  DECK_MASTERY_TIERS,
  CARD_MOD_ELIXIRS,
  TRIAD_CHALLENGERS,
  BOOSTER_PACKS,
  TRIAD_TOURNAMENTS,
  isDeckLegalForCap,
  isUniqueTriadCard,
  rollBoosterPack,
} from './data/triad.js';
import { STORY_CUTSCENES } from './data/cutscenes.js';
import { noteContractWon, noteDuelPlayed, repairEchoes, repairLatestStory, repairStories } from './storyProgress.js';
import { getAllTownsfolk } from './data/townsfolk.js';
import { AREAS, getCityAreas } from './data/areas.js';
import {
  WORLD_CITIES,
  WORLD_SHOPS,
  QUESTS,
  WORLD_EVENTS,
  ACHIEVEMENTS,
  formatRewards,
  getReputationRank,
} from './data/worldData.js';
import { TAKEN_HOME } from './data/voyage/dials.js';
import { VOYAGE_OPENS, WET_PAGE } from './data/voyage/tales.js';
import { asCount, asList, asRecord, has, isCount, isIdIn, isRecord, knownOnly } from './repair.js';
import { createFreshVoyage, repairVoyage } from './voyage/repairRun.js';
import { closeTelling } from './voyage/results.js';
import { getDateKey } from './voyage/winds.js';

const SAVE_SLOTS = [1, 2, 3];
const SLOT_PREFIX = 'sunken_crowns_save_slot_';
const ACTIVE_SLOT_KEY = 'sunken_crowns_active_slot';
const LEGACY_SAVE_KEY = 'sunken_crowns_poc_save_v1'; // read as slot 1 while that slot is empty
const SAVE_VERSION = 2;

const LEVEL_CAP = 12;
const EXP_PER_LEVEL = 100;
const START_LEVELS = { lucian: 3, elowen: 3, corvus: 5, vaan: 3, dorian: 5 }; // everyone else starts at level 1
const START_GOLD = 50;
const EQUIP_SLOTS = ['weapon', 'armor', 'accessory'];
const MAX_UPGRADE = 3;
const DECK_SIZE = 5;
const CARD_MOD_REP = 110;
const ELIXIR_DOSES = 3; // per hero and elixir; a blessing uses up doses of the same stat
const CONTRACT_EVENT_MULT = 1.5;
const MATCH_TALLY = { win: 'wins', draw: 'draws', lose: 'losses' };

export const CITY_INNS = {
  banaue_aerie: { name: 'Banaue Hearth', cost: 0 },
  port_solis: { name: 'Gilded Lantern Inn', cost: 25 },
  watchtower_outpost: { name: 'Cliffside Campfire', cost: 20 },
  observatory_quarter: { name: 'Starlight Tea Salon', cost: 30 },
  mist_hollow: { name: 'Cloud-Mist Spring', cost: 30 },
  stormwall_bastion: { name: 'Stormwall Hearth', cost: 25 },
};

/**
 * What the player chooses in the settings. `opening` holds the foes' strength until Chapter I is won, and in New Game+,
 * where they gain levels instead.
 */
export const DIFFICULTY_MODES = Object.freeze({
  story: {
    id: 'story',
    name: 'Story',
    enemyDmgMult: 0.55,
    enemyHpMult: 0.6,
    expMult: 1.25,
    goldMult: 1.1,
    blurb: 'For the story: foes have 40% less HP and deal 45% less damage (+25% EXP)',
  },
  tactical: {
    id: 'tactical',
    name: 'Tactical',
    enemyDmgMult: 1.0,
    enemyHpMult: 1.0,
    expMult: 1.0,
    goldMult: 1.0,
    blurb: 'Balanced classic tactics challenge (Recommended)',
  },
  veteran: {
    id: 'veteran',
    name: 'Veteran',
    enemyDmgMult: 1.5,
    enemyHpMult: 2.2,
    enemySpdBonus: 4,
    opening: { enemyDmgMult: 1.18, enemyHpMult: 1.2, enemySpdBonus: 0 },
    expMult: 1.1,
    goldMult: 1.35,
    blurb: 'For a well-prepared company: from Chapter II on, foes have 120% more HP, deal 50% more damage and are faster (+35% Gold). In Chapter I, and in New Game+, where foes gain levels, the difference is small.',
  },
});

const emptyStats = () => ({ maxHp: 0, maxMp: 0, atk: 0, mag: 0, def: 0, res: 0, spd: 0, mov: 0, jmp: 0, crit: 0 });

function addStats(total, stats) {
  for (const [stat, amount] of Object.entries(stats)) {
    if (stat in total) total[stat] += amount;
  }
  return total;
}

// =========================================================================
// A FRESH CAMPAIGN: everything that is stored in a save slot
// =========================================================================
function createFreshHeroProgress(heroId) {
  const def = HERO_DEFS[heroId];
  const level = START_LEVELS[heroId] || 1;
  const startSp = 15 + (level - 1) * 15;
  const baseSkills = [...def.skills];
  const promo = getHeroPromotion(heroId, 0);
  const initialEquipped = [...baseSkills];
  if (isHeroPromoted(level) && promo?.masterSkill && !initialEquipped.includes(promo.masterSkill)) {
    initialEquipped.push(promo.masterSkill);
  }
  return {
    id: heroId,
    level,
    exp: 0,
    sp: startSp,
    promotionBranch: 0,
    unlockedSkills: [...baseSkills],
    skillRanks: {},
    equippedSkills: initialEquipped,
    unlockedReactions: [],
    equippedReaction: null,
    unlockedSupports: [],
    equippedSupport: null,
    inheritedSkill: null,
    junctionCard: null,
    runes: { weapon: null, armor: null },
    equip: { ...def.defaultEquip },
  };
}

const TRIAD_DECK_SLOT_NAMES = ['Main Hand', 'Commoner Hand', 'Tactician Hand'];

function createFreshTriadState() {
  return {
    ownedCards: Object.fromEntries(STARTER_TRIAD_CARDS.map((id) => [id, 1])),
    deck: [...DEFAULT_TRIAD_DECK],
    activeDeckSlot: 0,
    deckSlots: TRIAD_DECK_SLOT_NAMES.map((name) => ({ name, cards: [...DEFAULT_TRIAD_DECK] })),
    beatenChallengers: [],
    playedChallengers: [], // everybody the player has played a match with, however it ended
    wins: 0,
    losses: 0,
    draws: 0,
    heroStatBonuses: {}, // heroId -> { stat: amount } from elixirs and blessings
  };
}

function createFreshWorldState() {
  return {
    currentCityId: 'banaue_aerie',
    visitedCities: ['banaue_aerie'],
    currentAreaId: null, // the area Tala walks in, or null in the city's first painting
    visitedAreas: [],
    reputation: 0,
    shards: 0,
    discoveredSecrets: [],
    keyItems: [],
    cardModUnlocked: false,
    itemUpgrades: {},
    activeQuests: ['mq_first_steps'],
    completedQuests: [],
    achievements: [],
    tournamentsWon: [],
    seenCutscenes: [],
    stories: {}, // side stories by id, see storyProgress.js
    latestStory: null, // the one that was touched last
    storyEchoes: [], // which lines about finished stories were heard
    packsOpened: 0,
    cardsModded: 0,
    activeEventId: 'evt_aerie_festival',
    travelCount: 0,
    hour: getPaintedHour('banaue_aerie'), // the time of day, see passTime()
    contracts: {}, // contractId -> { clears, veteranClears, bestTurns }
    contractParty: [], // heroes picked for the last contract
    battleParty: [], // preferred active squad for story chapters & bounties
    townsfolkMet: [],
    tournamentRun: null, // the paid cup in progress: { id, round }
    heroVitals: {}, // heroId -> { hp, mp } carried over from battle until rested at a city hearth/inn
    bonds: {}, // canonical pairKey -> points
    viewedBondScenes: [], // "kaelen+tala:C", etc.
    difficulty: 'tactical',
    ngPlusCount: 0,
    arenaBestWave: 0,
    arenaTotalClears: 0,
    arenaMilestonesClaimed: [],
    ownedRunes: {},
    consumables: { healing_draught: 2 },
    discoveredItems: Object.values(HERO_DEFS.tala.defaultEquip).filter((id) => Object.hasOwn(ITEMS, id)),
    squadCaptain: 'tala',
    defeatedEnemies: {},
    mvpCounts: {},
    battleFinds: null, // what the battle under way has turned up, see takeFind()
    voyage: createFreshVoyage(), // The Endless Sky: { run, daily, wetPage, records }, see src/voyage
  };
}

function createFreshCampaign() {
  return {
    gold: START_GOLD,
    unlockedHeroes: ['tala'],
    completedChapters: [],
    seenRecruitChapters: [],
    currentChapterId: 1,
    heroes: Object.fromEntries(HERO_ORDER.map((id) => [id, createFreshHeroProgress(id)])),
    inventory: [],
    triad: createFreshTriadState(),
    world: createFreshWorldState(),
  };
}

// =========================================================================
// SAVE REPAIR: a save can be old, edited by hand or damaged, so nothing in it is taken on trust
// =========================================================================
const listAreaSecrets = (city) => getCityAreas(city.id).flatMap((area) => area.secrets ?? []);
const listSecrets = (city) => [city.secretSpot, ...city.extraSecrets, ...listAreaSecrets(city)];
export const ALL_SECRETS = WORLD_CITIES.flatMap(listSecrets);
const KEY_ITEMS = Object.values(WORLD_SHOPS).flatMap((shop) => shop.specialKeyItem || []);
const isTownsperson = isIdIn(getAllTownsfolk());

function isWearable(heroId, itemId) {
  const item = ITEMS[itemId];
  const def = HERO_DEFS[heroId];
  if (!item || !def) return false;
  if (item.relicHero && item.relicHero !== heroId) return false;
  if (item.slot === 'weapon') return def.weaponTypes.includes(item.itemType);
  if (item.slot === 'armor') return def.armorTypes.includes(item.itemType);
  return true;
}

/** Gear a hero may not wear goes back into the pack, and the hero gets the default for that slot. */
function repairHero(heroId, raw, inventory) {
  const fresh = createFreshHeroProgress(heroId);
  const def = HERO_DEFS[heroId];
  const tree = HERO_SKILL_TREES[heroId] || { activeNodes: [], reactions: [], supports: [] };
  const saved = asRecord(raw);
  const level = Math.min(LEVEL_CAP, Math.max(1, asCount(saved.level, fresh.level)));
  const exp = level < LEVEL_CAP ? Math.min(EXP_PER_LEVEL - 1, asCount(saved.exp)) : EXP_PER_LEVEL;
  const sp = isCount(saved.sp) ? asCount(saved.sp) : fresh.sp;
  const promotionBranch = saved.promotionBranch === 1 && def.promotionBranches?.[1] ? 1 : 0;
  const promo = getHeroPromotion(heroId, promotionBranch);

  const validTreeActive = new Set([...def.skills, ...tree.activeNodes.map((n) => n.id)]);
  const unlockedSkills = [
    ...new Set([...def.skills, ...knownOnly(saved.unlockedSkills, (id) => validTreeActive.has(id))]),
  ];
  const availableActive = new Set(unlockedSkills);
  if (isHeroPromoted(level) && promo?.masterSkill) availableActive.add(promo.masterSkill);

  const skillRanks = {};
  for (const [sid, rk] of Object.entries(asRecord(saved.skillRanks))) {
    if (has(SKILLS, sid) && asCount(rk) >= 1) {
      skillRanks[sid] = Math.min(MAX_SKILL_RANK, Math.max(1, asCount(rk)));
    }
  }

  // Smoothly migrate legacy Astrid saves from Rose Aegis -> Rose Challenge (Taunt).
  const rawEquipped = Array.isArray(saved.equippedSkills)
    ? saved.equippedSkills.map((id) => (heroId === 'astrid' && id === 'rose_aegis' ? 'rose_taunt' : id))
    : saved.equippedSkills;
  let equippedSkills = knownOnly(rawEquipped, (id) => availableActive.has(id)).slice(
    0,
    MAX_EQUIPPED_ACTIVE_SKILLS
  );
  if (equippedSkills.length === 0) {
    equippedSkills = [...def.skills];
    if (isHeroPromoted(level) && promo?.masterSkill && !equippedSkills.includes(promo.masterSkill)) {
      equippedSkills.push(promo.masterSkill);
    }
  }

  const unlockedReactions = knownOnly(saved.unlockedReactions, (id) => tree.reactions.includes(id));
  const equippedReaction = unlockedReactions.includes(saved.equippedReaction) ? saved.equippedReaction : null;
  const unlockedSupports = knownOnly(saved.unlockedSupports, (id) => tree.supports.includes(id));
  const equippedSupport = unlockedSupports.includes(saved.equippedSupport) ? saved.equippedSupport : null;
  const inheritedSkill =
    typeof saved.inheritedSkill === 'string' && has(SKILLS, saved.inheritedSkill) ? saved.inheritedSkill : null;
  const junctionCard =
    typeof saved.junctionCard === 'string' && has(TRIAD_CARDS, saved.junctionCard) ? saved.junctionCard : null;

  const rawRunes = asRecord(saved.runes);
  const runes = {
    weapon: has(AETHER_RUNES, rawRunes.weapon) ? rawRunes.weapon : null,
    armor: has(AETHER_RUNES, rawRunes.armor) ? rawRunes.armor : null,
  };

  const equip = {};
  for (const slot of EQUIP_SLOTS) {
    const itemId = asRecord(saved.equip)[slot];
    const isKnown = has(ITEMS, itemId);
    if (isKnown && ITEMS[itemId].slot === slot && isWearable(heroId, itemId)) {
      equip[slot] = itemId;
      continue;
    }
    if (isKnown) inventory.push(itemId);
    equip[slot] = itemId === null && slot !== 'weapon' ? null : fresh.equip[slot];
  }
  return {
    id: heroId,
    level,
    exp,
    sp,
    promotionBranch,
    unlockedSkills,
    skillRanks,
    equippedSkills,
    unlockedReactions,
    equippedReaction,
    unlockedSupports,
    equippedSupport,
    inheritedSkill,
    junctionCard,
    runes,
    equip,
  };
}

const cardStrength = (cardId) => TRIAD_CARDS[cardId].ranks.reduce((sum, rank) => sum + rank, 0);

/** Keeps every deck card the player still owns and fills the gaps with the strongest spare cards. */
function repairDeck(deck, ownedCards) {
  const spare = { ...ownedCards };
  const take = (cardId) => {
    if (!has(spare, cardId) || spare[cardId] < 1) return null;
    spare[cardId] -= 1;
    return cardId;
  };
  const takeStrongest = () => {
    const free = Object.keys(spare).filter((id) => spare[id] > 0);
    return take(free.sort((a, b) => cardStrength(b) - cardStrength(a))[0]);
  };
  const kept = Array.from({ length: DECK_SIZE }, (_, i) => take(asList(deck)[i]));
  return kept.map((cardId) => cardId ?? takeStrongest());
}

/** Keeps every deck card the player still owns and fills the gaps with the lightest spare cards (for secondary slots). */
function repairLightDeck(deck, ownedCards) {
  const spare = { ...ownedCards };
  const take = (cardId) => {
    if (!has(spare, cardId) || spare[cardId] < 1) return null;
    spare[cardId] -= 1;
    return cardId;
  };
  const takeLightest = () => {
    const free = Object.keys(spare).filter((id) => spare[id] > 0);
    return take(free.sort((a, b) => TRIAD_CARDS[a].level - TRIAD_CARDS[b].level || cardStrength(a) - cardStrength(b))[0]);
  };
  const kept = Array.from({ length: DECK_SIZE }, (_, i) => take(asList(deck)[i]));
  return kept.map((cardId) => cardId ?? takeLightest());
}

/**
 * A hand after one copy of a card was refined. If it held that copy, the strongest spare card that weighs no more takes
 * the seat, so that a hand built for a Star Cap still fits it. Last copies are never refined: a light card is always left.
 */
function replaceRefinedCard(hand, cardId, ownedCards) {
  const countHeld = (id) => hand.filter((other) => other === id).length;
  if (countHeld(cardId) <= ownedCards[cardId]) return hand;
  const [substitute] = Object.keys(ownedCards)
    .filter((id) => ownedCards[id] > countHeld(id) && TRIAD_CARDS[id].level <= TRIAD_CARDS[cardId].level)
    .sort((a, b) => cardStrength(b) - cardStrength(a));
  const seat = hand.lastIndexOf(cardId);
  return hand.map((id, i) => (i === seat ? substitute : id));
}

function getMasteryTiers(ownedCards) {
  const uniqueCount = Object.values(ownedCards).filter((count) => count > 0).length;
  return { uniqueCount, unlockedTiers: DECK_MASTERY_TIERS.filter((tier) => uniqueCount >= tier.needed) };
}

function repairTriad(raw) {
  const saved = asRecord(raw);
  const ownedCards = {};
  for (const [id, count] of Object.entries(asRecord(saved.ownedCards))) {
    if (has(TRIAD_CARDS, id) && asCount(count) > 0) ownedCards[id] = isUniqueTriadCard(id) ? 1 : asCount(count);
  }
  if (Object.keys(ownedCards).length < DECK_SIZE) {
    for (const id of STARTER_TRIAD_CARDS) ownedCards[id] ??= 1;
  }
  const heroStatBonuses = {};
  for (const heroId of HERO_ORDER) {
    const stats = Object.entries(asRecord(asRecord(saved.heroStatBonuses)[heroId]))
      .map(([stat, amount]) => [stat, asCount(amount)])
      .filter(([stat, amount]) => has(emptyStats(), stat) && amount > 0);
    if (stats.length > 0) heroStatBonuses[heroId] = Object.fromEntries(stats);
  }
  const repairedDeck = repairDeck(Array.isArray(saved.deck) ? saved.deck : DEFAULT_TRIAD_DECK, ownedCards);
  const rawSlots = Array.isArray(saved.deckSlots) ? saved.deckSlots : null;
  const activeDeckSlot =
    Number.isInteger(saved.activeDeckSlot) && saved.activeDeckSlot >= 0 && saved.activeDeckSlot < TRIAD_DECK_SLOT_NAMES.length
      ? saved.activeDeckSlot
      : 0;
  const deckSlots = TRIAD_DECK_SLOT_NAMES.map((defaultName, idx) => {
    const entry = rawSlots && isRecord(rawSlots[idx]) ? rawSlots[idx] : null;
    const name = typeof entry?.name === 'string' && entry.name.trim() ? entry.name.trim().slice(0, 24) : defaultName;
    if (entry && Array.isArray(entry.cards)) {
      return { name, cards: repairDeck(entry.cards, ownedCards) };
    }
    return {
      name,
      cards: idx === activeDeckSlot ? [...repairedDeck] : repairLightDeck(DEFAULT_TRIAD_DECK, ownedCards),
    };
  });
  const beatenChallengers = knownOnly(saved.beatenChallengers, isIdIn(TRIAD_CHALLENGERS));
  // Keep deck and active slot strictly synced (legacy saves without deckSlots preserve saved.deck verbatim).
  const deck = [...repairedDeck];
  deckSlots[activeDeckSlot].cards = [...deck];
  return {
    ownedCards,
    deck,
    activeDeckSlot,
    deckSlots,
    beatenChallengers,
    // Older saves only know who was beaten.
    playedChallengers: knownOnly([...asList(saved.playedChallengers), ...beatenChallengers], isIdIn(TRIAD_CHALLENGERS)),
    wins: asCount(saved.wins),
    losses: asCount(saved.losses),
    draws: asCount(saved.draws),
    heroStatBonuses,
  };
}

function repairContracts(raw) {
  const records = {};
  for (const { id } of CONTRACTS) {
    const saved = asRecord(raw)[id];
    if (!isRecord(saved)) continue;
    records[id] = {
      clears: asCount(saved.clears),
      veteranClears: asCount(saved.veteranClears),
      bestTurns: asCount(saved.bestTurns) || null,
    };
  }
  return records;
}

function repairTournamentRun(raw) {
  const { id, round } = asRecord(raw);
  const cup = TRIAD_TOURNAMENTS.find((t) => t.id === id);
  return cup && Number.isInteger(round) && cup.rounds[round] ? { id, round } : null;
}

function repairVitals(raw) {
  const vitals = {};
  for (const [heroId, entry] of Object.entries(asRecord(raw))) {
    if (!has(HERO_DEFS, heroId) || !isRecord(entry)) continue;
    const hp = isCount(entry.hp) ? Math.max(1, Math.floor(entry.hp)) : null;
    const mp = isCount(entry.mp) ? Math.floor(entry.mp) : null;
    if (hp !== null || mp !== null) vitals[heroId] = { hp, mp };
  }
  return vitals;
}

function repairFinds(raw) {
  if (!isRecord(raw)) return null;
  const { gold, shards, consumables, items } = raw;
  return {
    gold: asCount(gold),
    shards: asCount(shards),
    consumables: asList(consumables).filter((id) => has(CONSUMABLES, id)),
    items: asList(items).filter((id) => has(ITEMS, id)),
  };
}

function repairBonds(raw) {
  const bonds = {};
  for (const [key, val] of Object.entries(asRecord(raw))) {
    const [a, b] = key.split('+');
    if (has(HERO_DEFS, a) && has(HERO_DEFS, b) && a < b && asCount(val) > 0) {
      bonds[key] = Math.min(99, asCount(val));
    }
  }
  return bonds;
}

function repairWorld(raw, unlockedHeroes, ownedNow = []) {
  const fresh = createFreshWorldState();
  const saved = asRecord(raw);
  const completedQuests = knownOnly(saved.completedQuests, (id) => has(QUESTS, id));
  const activeQuests = Array.isArray(saved.activeQuests) ? saved.activeQuests : fresh.activeQuests;
  const upgrades = Object.entries(asRecord(saved.itemUpgrades))
    .filter(([id, level]) => has(ITEMS, id) && asCount(level) > 0)
    .map(([id, level]) => [id, Math.min(MAX_UPGRADE, asCount(level))]);
  const currentCityId = isIdIn(WORLD_CITIES)(saved.currentCityId) ? saved.currentCityId : fresh.currentCityId;
  const rawVisited = Array.isArray(saved.visitedCities) ? saved.visitedCities : [];
  const visitedCities = knownOnly(['banaue_aerie', ...rawVisited, currentCityId], isIdIn(WORLD_CITIES));
  const stories = repairStories(saved.stories, asCount(saved.travelCount));
  return {
    currentCityId,
    visitedCities,
    currentAreaId: has(AREAS, saved.currentAreaId) && AREAS[saved.currentAreaId].cityId === currentCityId ? saved.currentAreaId : null,
    visitedAreas: knownOnly(saved.visitedAreas, (id) => has(AREAS, id)),
    reputation: asCount(saved.reputation),
    shards: asCount(saved.shards),
    discoveredSecrets: knownOnly(saved.discoveredSecrets, isIdIn(ALL_SECRETS)),
    keyItems: knownOnly(saved.keyItems, isIdIn(KEY_ITEMS)),
    cardModUnlocked: saved.cardModUnlocked === true,
    itemUpgrades: Object.fromEntries(upgrades),
    activeQuests: knownOnly(activeQuests, (id) => has(QUESTS, id) && !completedQuests.includes(id)),
    completedQuests,
    achievements: knownOnly(saved.achievements, isIdIn(ACHIEVEMENTS)),
    tournamentsWon: knownOnly(saved.tournamentsWon, isIdIn(TRIAD_TOURNAMENTS)),
    seenCutscenes: knownOnly(saved.seenCutscenes, isIdIn(Object.values(STORY_CUTSCENES))),
    stories,
    latestStory: repairLatestStory(saved.latestStory, stories),
    storyEchoes: repairEchoes(saved.storyEchoes),
    packsOpened: asCount(saved.packsOpened),
    cardsModded: asCount(saved.cardsModded),
    activeEventId: isIdIn(WORLD_EVENTS)(saved.activeEventId) ? saved.activeEventId : fresh.activeEventId,
    travelCount: asCount(saved.travelCount),
    hour: HOURS.includes(saved.hour) ? saved.hour : getPaintedHour(currentCityId),
    contracts: repairContracts(saved.contracts),
    contractParty: knownOnly(saved.contractParty, (id) => unlockedHeroes.includes(id)),
    battleParty: knownOnly(saved.battleParty, (id) => unlockedHeroes.includes(id)),
    townsfolkMet: knownOnly(saved.townsfolkMet, isTownsperson),
    tournamentRun: repairTournamentRun(saved.tournamentRun),
    heroVitals: repairVitals(saved.heroVitals),
    bonds: repairBonds(saved.bonds),
    viewedBondScenes: knownOnly(saved.viewedBondScenes, (id) => {
      const [pair, rank] = String(id).split(':');
      return !!BOND_PAIRS[pair]?.scenes?.[rank];
    }),
    difficulty: has(DIFFICULTY_MODES, saved.difficulty) ? saved.difficulty : fresh.difficulty,
    ngPlusCount: asCount(saved.ngPlusCount),
    arenaBestWave: asCount(saved.arenaBestWave),
    arenaTotalClears: asCount(saved.arenaTotalClears),
    arenaMilestonesClaimed: knownOnly(
      saved.arenaMilestonesClaimed,
      (w) => ARENA_MILESTONES.some((m) => m.wave === w)
    ),
    ownedRunes: Object.fromEntries(
      Object.entries(asRecord(saved.ownedRunes))
        .filter(([id, n]) => has(AETHER_RUNES, id) && asCount(n) > 0)
        .map(([id, n]) => [id, asCount(n)])
    ),
    consumables: isRecord(saved.consumables)
      ? Object.fromEntries(
          Object.entries(saved.consumables)
            .filter(([id, n]) => has(CONSUMABLES, id) && isCount(n))
            .map(([id, n]) => [id, Math.min(CONSUMABLES[id].maxStack, asCount(n))])
        )
      : { ...fresh.consumables },
    discoveredItems: knownOnly(
      [...asList(saved.discoveredItems), ...ownedNow, ...fresh.discoveredItems],
      (id) => has(ITEMS, id)
    ),
    squadCaptain:
      typeof saved.squadCaptain === 'string' && unlockedHeroes.includes(saved.squadCaptain)
        ? saved.squadCaptain
        : fresh.squadCaptain,
    defeatedEnemies: Object.fromEntries(
      Object.entries(asRecord(saved.defeatedEnemies))
        .filter(([id, n]) => has(ENEMY_ARCHETYPES, id) && asCount(n) > 0)
        .map(([id, n]) => [id, asCount(n)])
    ),
    mvpCounts: Object.fromEntries(
      Object.entries(asRecord(saved.mvpCounts))
        .filter(([id, n]) => has(HERO_DEFS, id) && asCount(n) > 0)
        .map(([id, n]) => [id, asCount(n)])
    ),
    battleFinds: repairFinds(saved.battleFinds),
    voyage: repairVoyage(saved.voyage),
  };
}

/** Makes any parsed save playable: gaps get defaults, unknown ids go, broken numbers are repaired. */
function repairCampaign(save) {
  const isHero = (id) => has(HERO_DEFS, id);
  const unlockedHeroes = [...new Set(['tala', ...knownOnly(save.unlockedHeroes, isHero)])];
  const inventory = asList(save.inventory).filter((id) => has(ITEMS, id));
  const heroes = Object.fromEntries(HERO_ORDER.map((id) => [id, repairHero(id, asRecord(save.heroes)[id], inventory)]));
  const ownedNow = [
    ...unlockedHeroes.flatMap((id) => Object.values(heroes[id].equip).filter(Boolean)),
    ...inventory,
  ];
  const triad = repairTriad(save.triad);
  // Enforce card ownership cap across hero Card Junction slots (e.g. after manual edits or Card-Mod).
  const junctionUsed = {};
  for (const hid of HERO_ORDER) {
    const cid = heroes[hid].junctionCard;
    if (!cid) continue;
    const owned = triad.ownedCards[cid] || 0;
    const used = junctionUsed[cid] || 0;
    if (used >= owned) heroes[hid].junctionCard = null;
    else junctionUsed[cid] = used + 1;
  }
  return {
    gold: asCount(save.gold, START_GOLD),
    unlockedHeroes,
    completedChapters: knownOnly(save.completedChapters, isIdIn(CHAPTERS)),
    seenRecruitChapters: knownOnly(save.seenRecruitChapters, isIdIn(CHAPTERS)),
    currentChapterId: isIdIn(CHAPTERS)(save.currentChapterId) ? save.currentChapterId : 1,
    heroes,
    inventory,
    triad,
    world: repairWorld(save.world, unlockedHeroes, ownedNow),
  };
}

const slotKey = (slot) => `${SLOT_PREFIX}${slot}`;

/** null for an empty slot, { problem } for one that cannot be opened, else { campaign, savedAt }. */
function readSlot(slot) {
  let raw = null;
  try {
    raw = localStorage.getItem(slotKey(slot)) || (slot === 1 ? localStorage.getItem(LEGACY_SAVE_KEY) : null);
  } catch {}
  if (!raw) return null;
  try {
    const save = JSON.parse(raw);
    if (!isRecord(save)) return { problem: 'Unreadable save' };
    if (save.version > SAVE_VERSION) return { problem: 'Save from a newer version' };
    return { campaign: repairCampaign(save), savedAt: Number.isFinite(save.savedAt) ? save.savedAt : 0 };
  } catch {
    return { problem: 'Unreadable save' };
  }
}

function readActiveSlot() {
  try {
    const slot = Number(localStorage.getItem(ACTIVE_SLOT_KEY));
    return SAVE_SLOTS.includes(slot) ? slot : null;
  } catch {
    return null;
  }
}

function rememberActiveSlot(slot) {
  try {
    localStorage.setItem(ACTIVE_SLOT_KEY, String(slot));
  } catch {}
}

function countCleared(completedChapters, filter) {
  return CHAPTERS.filter((c) => filter(c) && completedChapters.includes(c.id)).length;
}

function summarizeSlot({ campaign, savedAt }) {
  const { gold, unlockedHeroes, completedChapters, triad, world } = campaign;
  return {
    exists: true,
    loadable: true,
    savedAt,
    cityName: WORLD_CITIES.find((c) => c.id === world.currentCityId).name,
    gold,
    rep: world.reputation,
    repTitle: getReputationRank(world.reputation).current.title,
    cardsCount: getMasteryTiers(triad.ownedCards).uniqueCount,
    heroesCount: unlockedHeroes.length,
    chaptersCleared: countCleared(completedChapters, (c) => !c.isBounty),
    bountiesCleared: countCleared(completedChapters, (c) => c.isBounty),
    contractsCleared: Object.values(world.contracts).filter((r) => r.clears > 0).length,
    ngPlusCount: world.ngPlusCount || 0,
  };
}

function summarizeUnreadableSlot({ problem }) {
  return {
    exists: true,
    loadable: false,
    savedAt: 0,
    cityName: problem,
    gold: 0,
    rep: 0,
    repTitle: 'Kept as it is',
    cardsCount: 0,
    heroesCount: 0,
    chaptersCleared: 0,
    bountiesCleared: 0,
    contractsCleared: 0,
  };
}

export class CampaignState {
  constructor() {
    this.autosaveFailed = false;
    this.activeSlot = readActiveSlot() ?? 1;
    this.batchDepth = 0;
    this.batchDirty = false;
    this.batchNeedsCommit = false;
    this.reset(false);
  }

  /** Groups multiple state updates so progression checks & localStorage writes run once at the end. */
  batch(fn) {
    this.batchDepth += 1;
    try {
      return fn();
    } finally {
      this.batchDepth -= 1;
      if (this.batchDepth === 0) {
        const needsCommit = this.batchNeedsCommit;
        const dirty = this.batchDirty;
        this.batchNeedsCommit = false;
        this.batchDirty = false;
        if (needsCommit) this.commit();
        else if (dirty) this.save();
      }
    }
  }

  // =========================================================================
  // 3-SLOT SAVE SYSTEM + AUTO-SAVE
  // =========================================================================
  hasSave() {
    return this.getSaveSlotsSummary().some((s) => s.loadable);
  }

  /** The slot that Continue opens: the one played last, or the newest save when that one is gone. */
  getMostRecentSlot() {
    const slots = this.getSaveSlotsSummary().filter((s) => s.loadable);
    const playedLast = slots.find((s) => s.slot === readActiveSlot());
    return (playedLast || slots.sort((a, b) => b.savedAt - a.savedAt)[0])?.slot ?? null;
  }

  /**
   * One entry per slot. A slot whose content cannot be opened (damaged, or written by a newer version) still
   * `exists`, so it is never treated as free, but it is not `loadable`; `cityName` then says what is wrong.
   */
  getSaveSlotsSummary() {
    return SAVE_SLOTS.map((slot) => {
      const stored = readSlot(slot);
      const slotIsActive = slot === this.activeSlot;
      if (!stored) return { slot, slotIsActive, exists: false, loadable: false };
      const summary = stored.problem ? summarizeUnreadableSlot(stored) : summarizeSlot(stored);
      return { slot, slotIsActive, ...summary };
    });
  }

  /** Without a slot this is an autosave, which preview sessions skip. Naming a slot saves and moves play there. */
  save(slot = null) {
    if (slot === null && !this.persist) return false;
    if (slot === null && this.batchDepth > 0) {
      this.batchDirty = true;
      return true;
    }
    const target = slot ?? this.activeSlot;
    if (!this.writeSlot(target)) {
      if (slot === null) this.reportFailedAutosave();
      return false;
    }
    this.autosaveFailed = false;
    this.persist = true;
    this.activeSlot = target;
    rememberActiveSlot(target);
    return true;
  }

  /** Writes a backup into another slot. Play carries on, and autosaves stay, in the active slot. */
  saveCopy(slot) {
    return this.writeSlot(slot);
  }

  writeSlot(slot) {
    this.syncDiscoveredItems();
    const { gold, unlockedHeroes, completedChapters, seenRecruitChapters, currentChapterId } = this;
    const { heroes, inventory, triad, world } = this;
    try {
      localStorage.setItem(
        slotKey(slot),
        JSON.stringify({
          version: SAVE_VERSION,
          savedAt: Date.now(),
          gold,
          unlockedHeroes,
          completedChapters,
          seenRecruitChapters,
          currentChapterId,
          heroes,
          inventory,
          triad,
          world,
        })
      );
      return true;
    } catch {
      return false;
    }
  }

  /** Says it once, not after every purchase, and again only if saving worked in between. */
  reportFailedAutosave() {
    if (this.autosaveFailed) return;
    this.autosaveFailed = true;
    this.pushNote('⚠ Your progress could not be saved. Allow site data or free some space, then save again.');
  }

  /** Opens a slot, or the one Continue points to. Returns false, and changes nothing, when it cannot be opened. */
  load(slot = null) {
    const target = slot ?? this.getMostRecentSlot();
    const stored = readSlot(target);
    if (!stored?.campaign) return false;
    this.reset(false, target);
    Object.assign(this, stored.campaign);
    this.returnFinds(); // the page was closed in the middle of a battle
    this.announceNewQuests(this.startAvailableQuests());
    this.mentionWetPage();
    rememberActiveSlot(target);
    return true;
  }

  deleteSlot(slot) {
    try {
      localStorage.removeItem(slotKey(slot));
      if (slot === 1) localStorage.removeItem(LEGACY_SAVE_KEY);
      return true;
    } catch {
      return false;
    }
  }

  // Start with almost nothing — earn everything through exploration, quests & Triad!
  reset(clearStorage = true, slot = this.activeSlot) {
    this.activeSlot = slot;
    this.persist = true; // off for whatever is not the adventure in the slot: a preview, or what stands behind the title
    this.pendingNotifications = [];
    Object.assign(this, createFreshCampaign());
    if (clearStorage) this.deleteSlot(slot);
  }

  /** Whether a `storage` event means that this adventure goes on in another window. */
  isWrittenElsewhere({ key, newValue }) {
    return this.persist && key === slotKey(this.activeSlot) && Boolean(newValue);
  }

  /** A fresh campaign that is not an adventure yet: nothing of it is saved until one is loaded or begun. */
  awaitAdventure() {
    this.reset(false);
    this.persist = false;
  }

  /** Starts a fresh campaign in a slot, replacing whatever was saved there. A difficulty chosen on the title goes along. */
  startNewGame(slot = this.activeSlot) {
    const { difficulty } = this.persist ? createFreshWorldState() : this.world;
    this.reset(false, slot);
    this.world.difficulty = difficulty;
    return this.save();
  }

  popNotifications() {
    const notes = this.pendingNotifications;
    this.pendingNotifications = [];
    return notes;
  }

  pushNote(text, kind = 'info') {
    this.pendingNotifications.push({ text, kind });
  }

  /** Settles quests and feats after a change, then autosaves. */
  commit() {
    if (this.batchDepth > 0) {
      this.batchNeedsCommit = true;
      return;
    }
    this.evaluateProgressionEvents();
    this.save();
  }

  // =========================================================================
  // REWARDS: quests, feats, secrets, battles, duels and cups all pay through here
  // =========================================================================

  syncDiscoveredItems(extraIds = []) {
    if (!this.world) return;
    const starter = Object.values(HERO_DEFS.tala.defaultEquip).filter((id) => has(ITEMS, id));
    const ownedNow = [
      ...(this.unlockedHeroes || []).flatMap((id) => Object.values(this.heroes?.[id]?.equip || {}).filter(Boolean)),
      ...(this.inventory || []),
      ...extraIds,
      ...starter,
    ];
    this.world.discoveredItems = knownOnly([...(this.world.discoveredItems || []), ...ownedNow], (id) => has(ITEMS, id));
  }

  /** Pays any mix of rewards at once and returns what was paid. Ids that do not exist are skipped. */
  grantRewards({ gold = 0, shards = 0, rep = 0, item = null, items = [item], consumables = null, card = null }) {
    const lootItems = items.filter((id) => has(ITEMS, id));
    const trophyCard = has(TRIAD_CARDS, card) ? card : null;
    this.gold += gold;
    this.world.shards += shards;
    this.inventory.push(...lootItems);
    this.syncDiscoveredItems(lootItems);
    const consumablesEarned = {};
    if (isRecord(consumables)) {
      for (const [cid, qty] of Object.entries(consumables)) {
        const res = this.grantConsumable(cid, qty, { save: false });
        if (res.added > 0) consumablesEarned[cid] = res.added;
      }
    }
    if (trophyCard) this.gainCard(trophyCard);
    this.addReputation(rep);
    return { goldEarned: gold, shardsEarned: shards, repEarned: rep, lootItems, consumablesEarned, trophyCard };
  }

  addReputation(amount) {
    const rankBefore = getReputationRank(this.world.reputation).current.rank;
    this.world.reputation += amount;
    const { current } = getReputationRank(this.world.reputation);
    if (current.rank > rankBefore) {
      this.pushNote(`★ Reputation Rank Up: ${current.title}! (${current.perk})`, 'rank');
    }
    if (this.world.reputation >= CARD_MOD_REP && !this.world.cardModUnlocked) {
      this.world.cardModUnlocked = true;
      this.pushNote('✦ Unlocked FF8 Card-Mod Forge via Silver Tactician Reputation!', 'unlock');
    }
  }

  /** Adds a copy of a card and announces the Deck Mastery it completes. Returns true for a new card. */
  /** Whether another copy may join the album: character cards are one of a kind. */
  canGainCard(cardId) {
    return !isUniqueTriadCard(cardId) || !(this.triad.ownedCards[cardId] > 0);
  }

  gainCard(cardId) {
    const { ownedCards } = this.triad;
    if (isUniqueTriadCard(cardId) && ownedCards[cardId] > 0) {
      const { name, modGold } = TRIAD_CARDS[cardId];
      this.gold += modGold;
      this.pushNote(`★ You already own the unique ${name}: +${modGold} G instead!`);
      return false;
    }
    const tiersBefore = getMasteryTiers(ownedCards).unlockedTiers.length;
    const isNew = !ownedCards[cardId];
    ownedCards[cardId] = (ownedCards[cardId] || 0) + 1;
    for (const tier of getMasteryTiers(ownedCards).unlockedTiers.slice(tiersBefore)) {
      this.pushNote(`✦ Deck Mastery Unlocked: ${tier.name} (${tier.summary})!`, 'unlock');
    }
    return isNew;
  }

  addHeroBonus(heroId, stat, amount) {
    const bonuses = (this.triad.heroStatBonuses[heroId] ??= {});
    bonuses[stat] = (bonuses[stat] || 0) + amount;
  }

  // =========================================================================
  // OPEN-WORLD EXPLORATION, QUESTS, SECRETS, REPUTATION & ACHIEVEMENTS
  // =========================================================================
  getCurrentCity() {
    return WORLD_CITIES.find((c) => c.id === this.world.currentCityId) || WORLD_CITIES[0];
  }

  /** Where Tala walks: an area of the current city, or the city itself. */
  getCurrentScene() {
    return AREAS[this.world.currentAreaId] ?? this.getCurrentCity();
  }

  /** Walks to another part of the current city: the id of an area, or the city's own. */
  walkToScene(sceneId) {
    const { currentCityId, visitedAreas } = this.world;
    if (sceneId !== currentCityId && AREAS[sceneId]?.cityId !== currentCityId) return false;
    this.world.currentAreaId = sceneId === currentCityId ? null : sceneId;
    if (sceneId !== currentCityId && !visitedAreas.includes(sceneId)) visitedAreas.push(sceneId);
    this.commit();
    return true;
  }

  isCityUnlocked(cityId) {
    const city = WORLD_CITIES.find((c) => c.id === cityId);
    return !!(city && city.isUnlocked(this));
  }

  getActiveWorldEvent() {
    const evt = WORLD_EVENTS.find((e) => e.id === this.world.activeEventId);
    if (evt && this.isCityUnlocked(evt.cityId)) return evt;
    return WORLD_EVENTS[0];
  }

  /** The bonus the running world event gives in a city, or null when it is on elsewhere. */
  getEventBonus(cityId) {
    const evt = this.getActiveWorldEvent();
    return evt.cityId === cityId ? evt.bonusType : null;
  }

  rotateWorldEvent() {
    const pool = WORLD_EVENTS.filter((e) => e.id !== this.world.activeEventId && this.isCityUnlocked(e.cityId));
    if (pool.length > 0) this.world.activeEventId = pool[Math.floor(Math.random() * pool.length)].id;
  }

  travelToCity(cityId) {
    if (!this.isCityUnlocked(cityId)) return false;
    this.world.visitedCities ??= ['banaue_aerie'];
    const isFirstVisit = !this.world.visitedCities.includes(cityId);
    if (isFirstVisit) this.world.visitedCities.push(cityId);
    if (this.world.currentCityId === cityId) return true;
    // The first sight of a town is the one its painter chose; whoever comes back finds it later in the day.
    this.world.hour = isFirstVisit ? getPaintedHour(cityId) : getNextHour(this.world.hour);
    this.world.currentCityId = cityId;
    this.world.currentAreaId = null;
    this.world.travelCount += 1;
    const isEventHere = this.getEventBonus(cityId) !== null; // then it stays on for whoever flew in for it
    if (this.world.travelCount % 2 === 0 && !isEventHere) this.rotateWorldEvent();
    this.commit();
    return true;
  }

  /**
   * Time moves with what Tala does and never on its own: a flight to another town, a battle won in the field and a short
   * rest take one hour of the four, and at an inn the player chooses. Nothing in the game can be missed by it.
   */
  passTime(until = getNextHour(this.world.hour)) {
    this.world.hour = until;
    this.save();
  }

  recruitHero(heroId) {
    if (!has(HERO_DEFS, heroId) || this.unlockedHeroes.includes(heroId)) return false;
    this.unlockedHeroes.push(heroId);
    this.syncDiscoveredItems();
    this.markOldRecruitNews();
    this.pushNote(`⚔ ${HERO_DEFS[heroId].name} joined your company!`, 'unlock');
    this.commit();
    return true;
  }

  /** A chapter need not announce allies who have all joined already. */
  markOldRecruitNews() {
    for (const { id, newlyRecruited = [] } of CHAPTERS) {
      const isOldNews = newlyRecruited.length > 0 && newlyRecruited.every((r) => this.unlockedHeroes.includes(r.id));
      if (isOldNews && !this.seenRecruitChapters.includes(id)) this.seenRecruitChapters.push(id);
    }
  }

  /** Every secret hidden in a city: the original `secretSpot` first, then `extraSecrets`, then those of its areas. */
  getCitySecrets(cityId) {
    const city = WORLD_CITIES.find((c) => c.id === cityId);
    return city ? listSecrets(city) : [];
  }

  /** The secrets hidden in one painting: a city without its areas, or one area. A room has none. */
  getSceneSecrets(sceneId) {
    if (has(AREAS, sceneId)) return AREAS[sceneId].secrets ?? [];
    const city = WORLD_CITIES.find((c) => c.id === sceneId);
    return city ? [city.secretSpot, ...city.extraSecrets] : [];
  }

  discoverSecret(cityId, secretId = null) {
    const secrets = this.getCitySecrets(cityId);
    const sec = secretId ? secrets.find((s) => s.id === secretId) : secrets[0];
    if (!sec || this.world.discoveredSecrets.includes(sec.id)) return null;

    this.world.discoveredSecrets.push(sec.id);
    const { unlockCardMod, heroBlessing, ...rewards } = sec.rewards;
    if (unlockCardMod) this.world.cardModUnlocked = true;
    if (heroBlessing) {
      const { heroId, ...stats } = heroBlessing;
      for (const [stat, amount] of Object.entries(stats)) this.addHeroBonus(heroId, stat, amount);
    }
    this.grantRewards(rewards);
    this.commit();
    return sec;
  }

  /** Records the first chat with a townsperson. Returns true when it was the first one. */
  meetTownsfolk(personId) {
    if (!isTownsperson(personId) || this.world.townsfolkMet.includes(personId)) return false;
    this.world.townsfolkMet.push(personId);
    this.commit();
    return true;
  }

  hasQuest(questId) {
    return this.world.activeQuests.includes(questId) || this.world.completedQuests.includes(questId);
  }

  acceptQuest(questId) {
    if (!has(QUESTS, questId) || this.hasQuest(questId)) return false;
    this.world.activeQuests.push(questId);
    this.pushNote(`📜 Quest Accepted: ${QUESTS[questId].title}`, 'quest');
    this.commit();
    return true;
  }

  /**
   * Starts quests, completes them and awards feats. A reward can meet the next goal (reputation, cards, gold),
   * so this repeats until nothing changes any more.
   */
  evaluateProgressionEvents() {
    const started = [];
    let changes = 0;
    do {
      const opened = this.startAvailableQuests();
      started.push(...opened);
      changes = opened.length + this.completeMetQuests() + this.awardMetAchievements();
    } while (changes > 0);
    this.announceNewQuests(started.filter((q) => this.world.activeQuests.includes(q.id)));
  }

  /** Quests with a `startsWhen` enter the log by themselves; the others wait for someone to give them. */
  startAvailableQuests() {
    const opened = Object.values(QUESTS).filter((q) => !this.hasQuest(q.id) && q.startsWhen?.(this));
    this.world.activeQuests.push(...opened.map((q) => q.id));
    return opened;
  }

  announceNewQuests(quests) {
    const lines =
      quests.length > 2
        ? [`📜 ${quests.length} new quests in your log!`]
        : quests.map((q) => `📜 New Quest: ${q.title}`);
    for (const line of lines) this.pushNote(line, 'quest');
  }

  completeMetQuests() {
    const met = this.world.activeQuests.map((id) => QUESTS[id]).filter((q) => q.checkComplete(this));
    for (const quest of met) {
      this.world.activeQuests = this.world.activeQuests.filter((id) => id !== quest.id);
      this.world.completedQuests.push(quest.id);
      if (quest.kind === 'main') this.world.latestStory = null;
      this.pushNote(`✓ Quest Complete: ${quest.title}! (${formatRewards(quest.rewards)})`, 'quest');
      this.grantRewards(quest.rewards);
    }
    return met.length;
  }

  awardMetAchievements() {
    const met = ACHIEVEMENTS.filter((a) => !this.world.achievements.includes(a.id) && a.check(this));
    for (const ach of met) {
      this.world.achievements.push(ach.id);
      this.pushNote(`🏆 Achievement: ${ach.name} (${ach.rewardText})`, 'achievement');
      this.grantRewards(ach.rewards);
    }
    return met.length;
  }

  // =========================================================================
  // CHAPTERS, STATS, LEVELING & EQUIPMENT UPGRADES
  // =========================================================================
  getChapter(chapterId) {
    return CHAPTERS.find((c) => c.id === chapterId) || CHAPTERS[0];
  }

  isChapterUnlocked(chapterId) {
    const ch = CHAPTERS.find((c) => c.id === chapterId);
    return !!ch && (ch.isUnlocked?.(this) ?? true);
  }

  unlockChapterHeroes(chapterId) {
    const newlyAdded = this.getChapter(chapterId).unlocksOnStart.filter((id) => !this.unlockedHeroes.includes(id));
    this.unlockedHeroes.push(...newlyAdded);
    if (newlyAdded.length > 0) {
      this.syncDiscoveredItems();
      this.commit();
    }
    return newlyAdded;
  }

  getUniqueTriadCardCount() {
    return getMasteryTiers(this.triad.ownedCards).uniqueCount;
  }

  getTriadMasteryBonuses() {
    const { uniqueCount, unlockedTiers } = getMasteryTiers(this.triad.ownedCards);
    const totals = emptyStats();
    for (const tier of unlockedTiers) addStats(totals, tier.stats);
    return { uniqueCount, unlockedTiers, totals };
  }

  getItemUpgradeLevel(itemId) {
    return this.world.itemUpgrades[itemId] || 0;
  }

  upgradeItem(itemId) {
    const item = ITEMS[itemId];
    if (!item || (item.slot !== 'weapon' && item.slot !== 'armor')) return false;
    const lvl = this.getItemUpgradeLevel(itemId);
    if (lvl >= MAX_UPGRADE) return false;
    const cost = getUpgradeCost(lvl);
    if (this.gold < cost.gold || this.world.shards < cost.shards) return false;
    this.gold -= cost.gold;
    this.world.shards -= cost.shards;
    this.world.itemUpgrades[itemId] = lvl + 1;
    this.addReputation(15);
    this.commit();
    return lvl + 1;
  }

  // Compute full effective stats (Base + Level Growths + Branch Promotion + Upgraded Gear + Runes + Junction + Sets + Support + Triad + Bonds!)
  getHeroComputedStats(heroId) {
    const { baseStats, growth } = HERO_DEFS[heroId];
    const hero = this.heroes[heroId];
    const { level, equip, promotionBranch = 0, equippedSupport = null, junctionCard = null, runes = {} } = hero;
    const base = addStats(emptyStats(), baseStats);
    for (const [stat, perLevel] of Object.entries(growth)) base[stat] += Math.floor(perLevel * (level - 1));
    const promoted = isHeroPromoted(level);
    const promo = getHeroPromotion(heroId, promotionBranch);
    if (promoted && promo?.statBonus) addStats(base, promo.statBonus);

    const triadBonus = this.getTriadMasteryBonuses().totals;
    addStats(triadBonus, this.triad.heroStatBonuses[heroId] || {});

    const bondBonus = emptyStats();
    for (const key of this.world.viewedBondScenes || []) {
      const [pairId, rank] = key.split(':');
      const pair = BOND_PAIRS[pairId];
      if (pair?.heroes.includes(heroId) && pair.charm?.[rank]) addStats(bondBonus, pair.charm[rank]);
    }

    const junction = junctionCard && this.triad.ownedCards[junctionCard] > 0 ? getCardJunctionBonus(junctionCard) : null;
    const junctionBonus = emptyStats();
    if (junction?.stats) addStats(junctionBonus, junction.stats);

    const runeBonus = emptyStats();
    if (runes?.weapon && AETHER_RUNES[runes.weapon]) addStats(runeBonus, AETHER_RUNES[runes.weapon].weaponStats);
    if (runes?.armor && AETHER_RUNES[runes.armor]) addStats(runeBonus, AETHER_RUNES[runes.armor].armorStats);

    const setBonus = getHeroSetBonus(equip);
    const setStats = emptyStats();
    if (setBonus?.stats) addStats(setStats, setBonus.stats);

    const supportBonus = emptyStats();
    if (equippedSupport && SUPPORT_PASSIVES[equippedSupport]?.statBonus) {
      addStats(supportBonus, SUPPORT_PASSIVES[equippedSupport].statBonus);
    }

    const bonus = addStats({ ...triadBonus }, bondBonus);
    addStats(bonus, junctionBonus);
    addStats(bonus, runeBonus);
    addStats(bonus, setStats);
    addStats(bonus, supportBonus);
    for (const itemId of Object.values(equip)) {
      if (itemId) addStats(bonus, getUpgradedItemStats(itemId, this.getItemUpgradeLevel(itemId)));
    }
    return {
      base,
      bonus,
      triadBonus,
      bondBonus,
      junctionBonus,
      runeBonus,
      setBonus,
      supportBonus,
      promoted,
      promotion: promo,
      className: getHeroRole(heroId, level, promotionBranch),
      total: addStats({ ...base }, bonus),
    };
  }

  // =========================================================================
  // SKILL TREES, BRANCHING PROMOTIONS, RUNES, CARD JUNCTION & BATTLE POUCH
  // =========================================================================
  grantSp(heroId, amount) {
    const hero = this.heroes[heroId];
    if (!hero || !Number.isFinite(amount) || amount <= 0) return 0;
    hero.sp = Math.min(9999, (hero.sp || 0) + Math.round(amount));
    this.save();
    return hero.sp;
  }

  getHeroAvailableActiveSkills(heroId) {
    const hero = this.heroes[heroId];
    const def = HERO_DEFS[heroId];
    if (!hero || !def) return [];
    const list = [...new Set([...def.skills, ...(hero.unlockedSkills || [])])];
    const promo = getHeroPromotion(heroId, hero.promotionBranch || 0);
    if (isHeroPromoted(hero.level) && promo?.masterSkill && !list.includes(promo.masterSkill)) {
      list.push(promo.masterSkill);
    }
    return list;
  }

  setHeroPromotionBranch(heroId, branch) {
    const hero = this.heroes[heroId];
    const def = HERO_DEFS[heroId];
    if (!hero || !def || !isHeroPromoted(hero.level)) return false;
    const nextBranch = branch === 1 && def.promotionBranches?.[1] ? 1 : 0;
    if ((hero.promotionBranch || 0) === nextBranch) return true;
    const oldPromo = getHeroPromotion(heroId, hero.promotionBranch || 0);
    const newPromo = getHeroPromotion(heroId, nextBranch);
    hero.promotionBranch = nextBranch;
    const eq = (hero.equippedSkills || []).filter((id) => id !== oldPromo?.masterSkill);
    if (newPromo?.masterSkill && !eq.includes(newPromo.masterSkill)) {
      if (eq.length < MAX_EQUIPPED_ACTIVE_SKILLS) eq.push(newPromo.masterSkill);
      else eq[eq.length - 1] = newPromo.masterSkill;
    }
    hero.equippedSkills = eq;
    this.pushNote(`👑 ${def.name} shifted class path to ${newPromo.className}!`, 'unlock');
    this.commit();
    return true;
  }

  unlockHeroSkill(heroId, skillId) {
    const hero = this.heroes[heroId];
    const tree = HERO_SKILL_TREES[heroId];
    const node = tree?.activeNodes?.find((n) => n.id === skillId);
    if (!hero || !node) return { ok: false, reason: 'Unknown skill.' };
    if (hero.unlockedSkills.includes(skillId)) return { ok: false, reason: 'Already learned.' };
    if (hero.level < node.reqLevel) return { ok: false, reason: `Requires Lv.${node.reqLevel}.` };
    if ((hero.sp || 0) < node.cost) return { ok: false, reason: `Need ${node.cost} SP.` };
    hero.sp -= node.cost;
    hero.unlockedSkills.push(skillId);
    if ((hero.equippedSkills || []).length < MAX_EQUIPPED_ACTIVE_SKILLS) {
      hero.equippedSkills.push(skillId);
    }
    this.pushNote(`✦ ${HERO_DEFS[heroId].name} learned ${SKILLS[skillId].name}!`, 'unlock');
    this.commit();
    return { ok: true };
  }

  upgradeHeroSkillRank(heroId, skillId) {
    const hero = this.heroes[heroId];
    if (!hero || !this.getHeroAvailableActiveSkills(heroId).includes(skillId)) {
      return { ok: false, reason: 'Learn this skill first.' };
    }
    const currentRank = hero.skillRanks?.[skillId] || 1;
    if (currentRank >= MAX_SKILL_RANK) return { ok: false, reason: 'Already Rank III (MAX).' };
    const cost = SKILL_RANK_COSTS[currentRank + 1] || 40;
    if ((hero.sp || 0) < cost) return { ok: false, reason: `Need ${cost} SP.` };
    hero.sp -= cost;
    hero.skillRanks ??= {};
    hero.skillRanks[skillId] = currentRank + 1;
    this.pushNote(`★ ${SKILLS[skillId].name} upgraded to Rank ${currentRank + 1}!`, 'unlock');
    this.commit();
    return { ok: true, rank: currentRank + 1 };
  }

  toggleEquipHeroSkill(heroId, skillId) {
    const hero = this.heroes[heroId];
    if (!hero || !this.getHeroAvailableActiveSkills(heroId).includes(skillId)) return false;
    const eq = [...(hero.equippedSkills || [])];
    const idx = eq.indexOf(skillId);
    if (idx >= 0) {
      if (eq.length <= 1) return false;
      eq.splice(idx, 1);
    } else {
      if (eq.length >= MAX_EQUIPPED_ACTIVE_SKILLS) eq.shift();
      eq.push(skillId);
    }
    hero.equippedSkills = eq;
    this.save();
    return true;
  }

  unlockHeroReaction(heroId, reactionId) {
    const hero = this.heroes[heroId];
    const tree = HERO_SKILL_TREES[heroId];
    const def = REACTION_SKILLS[reactionId];
    if (!hero || !def || !tree?.reactions?.includes(reactionId)) return { ok: false, reason: 'Unavailable.' };
    if (hero.unlockedReactions.includes(reactionId)) {
      hero.equippedReaction = reactionId;
      this.save();
      return { ok: true };
    }
    if ((hero.sp || 0) < def.cost) return { ok: false, reason: `Need ${def.cost} SP.` };
    hero.sp -= def.cost;
    hero.unlockedReactions.push(reactionId);
    hero.equippedReaction = reactionId;
    this.pushNote(`⚡ ${HERO_DEFS[heroId].name} learned Reaction: ${def.name}!`, 'unlock');
    this.commit();
    return { ok: true };
  }

  equipHeroReaction(heroId, reactionId) {
    const hero = this.heroes[heroId];
    if (!hero) return false;
    if (reactionId === null) {
      hero.equippedReaction = null;
      this.save();
      return true;
    }
    if (!hero.unlockedReactions.includes(reactionId)) return false;
    hero.equippedReaction = reactionId;
    this.save();
    return true;
  }

  unlockHeroSupport(heroId, supportId) {
    const hero = this.heroes[heroId];
    const tree = HERO_SKILL_TREES[heroId];
    const def = SUPPORT_PASSIVES[supportId];
    if (!hero || !def || !tree?.supports?.includes(supportId)) return { ok: false, reason: 'Unavailable.' };
    if (hero.unlockedSupports.includes(supportId)) {
      hero.equippedSupport = supportId;
      this.save();
      return { ok: true };
    }
    if ((hero.sp || 0) < def.cost) return { ok: false, reason: `Need ${def.cost} SP.` };
    hero.sp -= def.cost;
    hero.unlockedSupports.push(supportId);
    hero.equippedSupport = supportId;
    this.pushNote(`✦ ${HERO_DEFS[heroId].name} learned Support: ${def.name}!`, 'unlock');
    this.commit();
    return { ok: true };
  }

  equipHeroSupport(heroId, supportId) {
    const hero = this.heroes[heroId];
    if (!hero) return false;
    if (supportId === null) {
      hero.equippedSupport = null;
      this.save();
      return true;
    }
    if (!hero.unlockedSupports.includes(supportId)) return false;
    hero.equippedSupport = supportId;
    this.save();
    return true;
  }

  /** Returns active skills that `heroId` can inherit from Bond Rank B+ partners! */
  getInheritableSkills(heroId) {
    const own = new Set(this.getHeroAvailableActiveSkills(heroId));
    const options = [];
    for (const otherId of this.unlockedHeroes) {
      if (otherId === heroId) continue;
      const rank = this.getBondRank(heroId, otherId);
      if (rank !== 'B' && rank !== 'A') continue;
      for (const skillId of HERO_DEFS[otherId].skills) {
        if (!own.has(skillId) && SKILLS[skillId]) {
          options.push({ skillId, fromHeroId: otherId, fromName: HERO_DEFS[otherId].name, bondRank: rank });
        }
      }
    }
    return options;
  }

  setHeroInheritedSkill(heroId, skillId) {
    const hero = this.heroes[heroId];
    if (!hero) return false;
    if (!skillId) {
      hero.inheritedSkill = null;
      this.save();
      return true;
    }
    if (!this.getInheritableSkills(heroId).some((opt) => opt.skillId === skillId)) return false;
    hero.inheritedSkill = skillId;
    this.pushNote(`♥ ${HERO_DEFS[heroId].name} inherited ${SKILLS[skillId].name} via Hero Bond!`, 'unlock');
    this.save();
    return true;
  }

  isRuneUnlocked(runeId) {
    const rune = AETHER_RUNES[runeId];
    if (!rune) return false;
    if ((this.world.ownedRunes?.[runeId] || 0) > 0) return true;
    if (HERO_ORDER.some((hid) => this.heroes[hid]?.runes?.weapon === runeId || this.heroes[hid]?.runes?.armor === runeId)) {
      return true;
    }
    return rune.unlockCheck ? !!rune.unlockCheck(this) : true;
  }

  /** Crafts 1 Aether Rune from Gold + Sky-Shards. */
  craftRune(runeId, { enforceUnlock = false } = {}) {
    const rune = AETHER_RUNES[runeId];
    if (!rune) return { ok: false, reason: 'Unknown rune.' };
    if (enforceUnlock && !this.isRuneUnlocked(runeId)) {
      return { ok: false, reason: rune.unlockHint || 'Advance the story to unlock this rune.' };
    }
    if (this.gold < rune.cost.gold || this.world.shards < rune.cost.shards) {
      return { ok: false, reason: `Need ${rune.cost.gold} G & ${rune.cost.shards} Shard(s).` };
    }
    this.gold -= rune.cost.gold;
    this.world.shards -= rune.cost.shards;
    this.world.ownedRunes ??= {};
    this.world.ownedRunes[runeId] = (this.world.ownedRunes[runeId] || 0) + 1;
    this.pushNote(`◈ Crafted ${rune.name}! Socket it in Party → Runes.`, 'unlock');
    this.commit();
    return { ok: true };
  }

  getFreeRuneCount(runeId) {
    const owned = this.world.ownedRunes?.[runeId] || 0;
    let used = 0;
    for (const hid of HERO_ORDER) {
      const r = this.heroes[hid]?.runes;
      if (r?.weapon === runeId) used += 1;
      if (r?.armor === runeId) used += 1;
    }
    return Math.max(0, owned - used);
  }

  equipRune(heroId, slot, runeId) {
    const hero = this.heroes[heroId];
    if (!hero || (slot !== 'weapon' && slot !== 'armor')) return false;
    hero.runes ??= { weapon: null, armor: null };
    if (!runeId) {
      hero.runes[slot] = null;
      this.save();
      return true;
    }
    if (!has(AETHER_RUNES, runeId)) return false;
    if (hero.runes[slot] === runeId) return true;
    if (this.getFreeRuneCount(runeId) <= 0) return false;
    hero.runes[slot] = runeId;
    this.save();
    return true;
  }

  setHeroJunctionCard(heroId, cardId) {
    const hero = this.heroes[heroId];
    if (!hero) return false;
    if (!cardId) {
      hero.junctionCard = null;
      this.save();
      return true;
    }
    if (!has(TRIAD_CARDS, cardId) || !(this.triad.ownedCards[cardId] > 0)) return false;
    const owned = this.triad.ownedCards[cardId];
    const holders = HERO_ORDER.filter((hid) => hid !== heroId && this.heroes[hid]?.junctionCard === cardId);
    if (holders.length >= owned) {
      this.heroes[holders[0]].junctionCard = null;
    }
    hero.junctionCard = cardId;
    this.save();
    return true;
  }

  isConsumableUnlocked(consumableId) {
    const item = CONSUMABLES[consumableId];
    if (!item) return false;
    if ((this.world.consumables?.[consumableId] || 0) > 0) return true;
    return item.unlockCheck ? !!item.unlockCheck(this) : true;
  }

  grantConsumable(consumableId, qty = 1, { save = true } = {}) {
    const item = CONSUMABLES[consumableId];
    const count = Math.max(0, Math.floor(qty));
    if (!item || count <= 0) return { ok: false, added: 0, overflowGold: 0 };
    this.world.consumables ??= {};
    const cur = this.world.consumables[consumableId] || 0;
    const room = Math.max(0, item.maxStack - cur);
    const added = Math.min(room, count);
    const overflow = count - added;
    if (added > 0) this.world.consumables[consumableId] = cur + added;
    const overflowGold = overflow > 0 ? overflow * Math.round(item.price * 0.6) : 0;
    if (overflowGold > 0) this.gold += overflowGold;
    if (save) this.save();
    return { ok: true, added, overflowGold, count: this.world.consumables[consumableId] || 0 };
  }

  buyConsumable(consumableId, { enforceUnlock = false } = {}) {
    const item = CONSUMABLES[consumableId];
    if (!item) return { ok: false, reason: 'Unknown item.' };
    if (enforceUnlock && !this.isConsumableUnlocked(consumableId)) {
      return { ok: false, reason: item.unlockHint || 'Advance the story to unlock this tonic.' };
    }
    this.world.consumables ??= {};
    const cur = this.world.consumables[consumableId] || 0;
    if (cur >= item.maxStack) return { ok: false, reason: `Pouch full (max ${item.maxStack}).` };
    if (this.gold < item.price) return { ok: false, reason: `Need ${item.price} G.` };
    this.gold -= item.price;
    this.world.consumables[consumableId] = cur + 1;
    this.save();
    return { ok: true, count: cur + 1 };
  }

  useConsumable(consumableId) {
    this.world.consumables ??= {};
    const cur = this.world.consumables[consumableId] || 0;
    if (cur <= 0) return false;
    this.world.consumables[consumableId] = cur - 1;
    this.save();
    return true;
  }

  /** Uses 1 Battle Pouch consumable out of combat to restore persistent hero HP/MP vitals without wasting full-health charges. */
  useCampConsumable(consumableId, heroId) {
    const item = CONSUMABLES[consumableId];
    if (!item) return { ok: false, reason: 'Unknown tonic.' };
    if (!this.unlockedHeroes.includes(heroId)) return { ok: false, reason: 'Choose a recruited companion.' };
    const cur = this.world.consumables?.[consumableId] || 0;
    if (cur <= 0) return { ok: false, reason: `No ${item.name} left in your Battle Pouch.` };

    const { hp, maxHp, mp, maxMp } = this.getHeroVitals(heroId);
    const potHp = item.healHp || 0;
    const potMp = item.restoreMp || (item.revive ? Math.round(maxMp * 0.3) : 0);
    const hpGain = potHp > 0 ? Math.max(0, Math.min(maxHp - hp, potHp)) : 0;
    const mpGain = potMp > 0 ? Math.max(0, Math.min(maxMp - mp, potMp)) : 0;

    if (hpGain <= 0 && mpGain <= 0) {
      return { ok: false, reason: `${HERO_DEFS[heroId].name} is already at full readiness for ${item.name}.` };
    }

    const nextHp = hp + hpGain;
    const nextMp = mp + mpGain;
    this.world.heroVitals ??= {};
    if (nextHp >= maxHp && nextMp >= maxMp) delete this.world.heroVitals[heroId];
    else this.world.heroVitals[heroId] = { hp: nextHp, mp: nextMp };

    this.world.consumables[consumableId] = cur - 1;
    this.save();
    return { ok: true, heroId, item, hpGain, mpGain, remaining: cur - 1 };
  }

  getItemCompendiumSummary() {
    this.syncDiscoveredItems();
    const equipDiscovered = (this.world.discoveredItems || []).length;
    const equipTotal = Object.keys(ITEMS).length;
    const pouchDiscovered = CONSUMABLE_ORDER.filter((id) => this.isConsumableUnlocked(id)).length;
    const pouchTotal = CONSUMABLE_ORDER.length;
    const runeDiscovered = RUNE_ORDER.filter((id) => this.isRuneUnlocked(id)).length;
    const runeTotal = RUNE_ORDER.length;
    const discovered = equipDiscovered + pouchDiscovered + runeDiscovered;
    const total = equipTotal + pouchTotal + runeTotal;
    return {
      equipment: { discovered: equipDiscovered, total: equipTotal },
      consumables: { discovered: pouchDiscovered, total: pouchTotal },
      runes: { discovered: runeDiscovered, total: runeTotal },
      discovered,
      total,
      pct: Math.round((discovered / Math.max(1, total)) * 100),
    };
  }

  setSquadCaptain(heroId) {
    if (!this.unlockedHeroes.includes(heroId) || !CAPTAIN_AURAS[heroId]) return false;
    this.world.squadCaptain = heroId;
    this.save();
    return true;
  }

  getSquadCaptain(deployedIds = null) {
    const pref = this.world.squadCaptain;
    if (deployedIds?.length) {
      return deployedIds.includes(pref) ? pref : deployedIds[0];
    }
    return this.unlockedHeroes.includes(pref) ? pref : 'tala';
  }

  /** Gold that a blow has knocked out of somebody's pocket. Returns what to call it. */
  pocketGold(amount) {
    this.takeFind({ gold: amount });
    return `+${amount} G`;
  }

  /**
   * Pays what a battle turns up on the way. The company can use it at once, but keeps it only with a victory: a battle that starts
   * over has its chests back. Returns { added, overflowGold } of the thing for the pouch, see grantConsumable().
   */
  takeFind({ gold = 0, shards = 0, consumable = null, item = null }) {
    const finds = (this.world.battleFinds ??= { gold: 0, shards: 0, consumables: [], items: [] });
    const { added, overflowGold } = this.grantConsumable(consumable, 1, { save: false });
    const { lootItems } = this.grantRewards({ gold, shards, item });
    finds.gold += gold + overflowGold;
    finds.shards += shards;
    finds.items.push(...lootItems);
    if (added > 0) finds.consumables.push(consumable);
    this.save();
    return { added, overflowGold };
  }

  keepFinds() {
    this.world.battleFinds = null;
  }

  /** The battle was left, lost or begun again. What has been used up in the meantime stays used up. */
  returnFinds() {
    const { battleFinds: finds, consumables } = this.world;
    if (!finds) return;
    this.world.battleFinds = null;
    this.gold = Math.max(0, this.gold - finds.gold);
    this.world.shards = Math.max(0, this.world.shards - finds.shards);
    for (const id of finds.consumables) consumables[id] = Math.max(0, (consumables[id] || 0) - 1);
    for (const id of finds.items) {
      const at = this.inventory.lastIndexOf(id);
      if (at >= 0) this.inventory.splice(at, 1);
    }
    this.save();
  }

  recordDefeatedEnemy(archetypeId) {
    if (!has(ENEMY_ARCHETYPES, archetypeId)) return;
    this.world.defeatedEnemies ??= {};
    this.world.defeatedEnemies[archetypeId] = (this.world.defeatedEnemies[archetypeId] || 0) + 1;
  }

  recordBattleMvp(heroId) {
    if (!has(HERO_DEFS, heroId)) return;
    this.world.mvpCounts ??= {};
    this.world.mvpCounts[heroId] = (this.world.mvpCounts[heroId] || 0) + 1;
    this.grantSp(heroId, 25);
    this.grantExp(heroId, 25);
  }

  /** Assembles full combat loadout (equipped active arts, ranks, reaction, support, runes, card junction, gear set & relic art). */
  getHeroBattleLoadout(heroId) {
    const hero = this.heroes[heroId];
    if (!hero) return {};
    const weapon = ITEMS[hero.equip?.weapon];
    const relicSkill = weapon?.relicSkill && SKILLS[weapon.relicSkill] ? weapon.relicSkill : null;
    const skills = getHeroSkills(heroId, hero.level, {
      branch: hero.promotionBranch || 0,
      equippedSkills: hero.equippedSkills,
      inheritedSkill: hero.inheritedSkill,
      relicSkill,
    });
    const junction = hero.junctionCard && this.triad.ownedCards[hero.junctionCard] > 0
      ? getCardJunctionBonus(hero.junctionCard)
      : null;
    const setBonus = getHeroSetBonus(hero.equip);
    const wRune = hero.runes?.weapon ? AETHER_RUNES[hero.runes.weapon] : null;
    const aRune = hero.runes?.armor ? AETHER_RUNES[hero.runes.armor] : null;
    const effects = {};
    for (const src of [junction?.effects, setBonus?.effects, wRune?.weaponEffect, aRune?.armorEffect]) {
      if (!src) continue;
      for (const [k, v] of Object.entries(src)) {
        if (typeof v === 'boolean') effects[k] = effects[k] || v;
        else if (typeof v === 'number') effects[k] = (effects[k] || 0) + v;
      }
    }
    return {
      branch: hero.promotionBranch || 0,
      skills,
      skillRanks: { ...(hero.skillRanks || {}) },
      reactionId: hero.equippedReaction || null,
      supportId: hero.equippedSupport || null,
      junction,
      setBonus,
      relicSkill,
      effects,
    };
  }

  // =========================================================================
  // HERO BONDS, DIFFICULTY MODES, SKY-ARENA & NEW GAME+
  // =========================================================================
  getDifficulty() {
    return DIFFICULTY_MODES[this.world.difficulty] || DIFFICULTY_MODES.tactical;
  }

  setDifficulty(mode) {
    if (!has(DIFFICULTY_MODES, mode)) return false;
    this.world.difficulty = mode;
    this.save();
    return true;
  }

  getBondPoints(a, b) {
    const key = bondPairKey(a, b);
    return key ? this.world.bonds?.[key] || 0 : 0;
  }

  getBondRank(a, b) {
    return getBondRank(this.getBondPoints(a, b));
  }

  /** Returns map of allyHeroId -> 'C' | 'B' | 'A' for battle combat & Chain Assist lookup. */
  getHeroBondsMap(heroId) {
    const map = {};
    for (const other of HERO_ORDER) {
      if (other === heroId) continue;
      const rank = this.getBondRank(heroId, other);
      if (rank) map[other] = rank;
    }
    return map;
  }

  addBondPoints(a, b, amount = 1) {
    const key = bondPairKey(a, b);
    if (!key || !has(HERO_DEFS, a) || !has(HERO_DEFS, b) || amount <= 0) return null;
    this.world.bonds ??= {};
    const prevPts = this.world.bonds[key] || 0;
    const prevRank = getBondRank(prevPts);
    const nextPts = Math.min(99, prevPts + amount);
    this.world.bonds[key] = nextPts;
    const nextRank = getBondRank(nextPts);
    if (nextRank && nextRank !== prevRank) {
      const [h1, h2] = key.split('+').map((id) => HERO_DEFS[id].name.split(' ')[0]);
      const extra = nextRank === 'A' ? ' — Chain Assist Unlocked!' : BOND_PAIRS[key] ? ' — Camp Dialogue Ready!' : '';
      this.pushNote(`♥ Bond Rank ${nextRank}: ${h1} & ${h2}${extra}`, 'unlock');
      this.save();
      return { key, rank: nextRank, leveledUp: true };
    }
    this.save();
    return { key, rank: nextRank, leveledUp: false };
  }

  getPendingBondScenes() {
    const pending = [];
    for (const pair of BOND_PAIR_LIST) {
      if (!pair.heroes.every((id) => this.unlockedHeroes.includes(id))) continue;
      const pts = this.world.bonds?.[pair.id] || 0;
      const reached = getBondRank(pts);
      const ranks = reached === 'A' ? ['C', 'B', 'A'] : reached === 'B' ? ['C', 'B'] : reached === 'C' ? ['C'] : [];
      for (const rank of ranks) {
        const sceneKey = `${pair.id}:${rank}`;
        if (!this.world.viewedBondScenes.includes(sceneKey)) pending.push({ pair, rank, sceneKey });
      }
    }
    return pending;
  }

  viewBondScene(pairId, rank) {
    const pair = BOND_PAIRS[pairId];
    if (!pair?.scenes?.[rank]) return null;
    const sceneKey = `${pairId}:${rank}`;
    const firstView = !this.world.viewedBondScenes.includes(sceneKey);
    if (firstView) {
      this.world.viewedBondScenes.push(sceneKey);
      this.commit();
    }
    return { pair, rank, charm: pair.charm?.[rank] || null, firstView };
  }

  canStartNewGamePlus() {
    return this.completedChapters.includes(3);
  }

  /** Carries over Triple Triad album, Bonds, Feats, Gold & Arena records into a tougher New Game+ cycle. */
  startNewGamePlus(slot = this.activeSlot) {
    if (!this.canStartNewGamePlus()) return false;
    const keepGold = this.gold;
    const keepTriad = structuredClone(this.triad);
    keepTriad.beatenChallengers = []; // let challengers pay fresh first-win prizes & advance NG+ quests
    keepTriad.playedChallengers = [];
    const keepBonds = { ...(this.world.bonds || {}) };
    const keepViewed = [...(this.world.viewedBondScenes || [])];
    const keepFeats = [...(this.world.achievements || [])];
    const keepArenaBest = this.world.arenaBestWave || 0;
    const keepArenaClears = this.world.arenaTotalClears || 0;
    const keepArenaMilestones = [...(this.world.arenaMilestonesClaimed || [])];
    const keepVoyage = structuredClone(this.world.voyage);
    const nextCycle = (this.world.ngPlusCount || 0) + 1;

    this.reset(false, slot);
    this.gold = keepGold;
    this.triad = keepTriad;
    this.world.bonds = keepBonds;
    this.world.viewedBondScenes = keepViewed;
    this.world.achievements = keepFeats;
    this.world.arenaBestWave = keepArenaBest;
    this.world.arenaTotalClears = keepArenaClears;
    this.world.arenaMilestonesClaimed = keepArenaMilestones;
    this.world.voyage = keepVoyage;
    this.world.ngPlusCount = nextCycle;
    this.world.difficulty = 'veteran';
    this.pushNote(`✦ New Game+ Cycle ${nextCycle} begun! Cards, Bonds, Gold & Feats carried over.`, 'unlock');
    this.commit();
    return true;
  }

  recordArenaWave(wave) {
    const gold = Math.round((55 + wave * 45) * this.getDifficulty().goldMult);
    const shards = wave % 2 === 0 ? 1 : 0;
    const rep = 20 + wave * 10;
    const isNewRecord = wave > (this.world.arenaBestWave || 0);
    if (isNewRecord) this.world.arenaBestWave = wave;
    this.world.arenaTotalClears = (this.world.arenaTotalClears || 0) + 1;
    const paid = this.grantRewards({ gold, shards, rep });

    // Award first-time Sky-Arena Wave Milestone tiers (Waves 2 / 4 / 6 / 8)
    this.world.arenaMilestonesClaimed ??= [];
    const milestonesEarned = [];
    for (const m of ARENA_MILESTONES) {
      if (wave < m.wave || this.world.arenaMilestonesClaimed.includes(m.wave)) continue;
      this.world.arenaMilestonesClaimed.push(m.wave);
      if (m.consumables) {
        this.world.consumables ??= {};
        for (const [cid, qty] of Object.entries(m.consumables)) {
          const cap = CONSUMABLES[cid]?.maxStack || 9;
          this.world.consumables[cid] = Math.min(cap, (this.world.consumables[cid] || 0) + qty);
        }
      }
      if (m.rune && AETHER_RUNES[m.rune]) {
        this.world.ownedRunes ??= {};
        this.world.ownedRunes[m.rune] = (this.world.ownedRunes[m.rune] || 0) + 1;
      }
      if (m.spAll) {
        for (const hid of this.unlockedHeroes) this.grantSp(hid, m.spAll);
      }
      if (m.gold || m.shards) {
        const extra = this.grantRewards({ gold: m.gold || 0, shards: m.shards || 0, rep: 0 });
        paid.goldEarned += extra.goldEarned;
        paid.shardsEarned += extra.shardsEarned;
      }
      this.pushNote(`🏆 Sky-Arena Milestone (${m.title}): ${m.summary}!`, 'unlock');
      milestonesEarned.push(m);
    }

    this.commit();
    return { wave, isNewRecord, milestonesEarned, ...paid };
  }

  /**
   * Closes a tale of The Endless Sky that has ended, 'tale' or 'daily': its place is free again, the records know about it and the
   * campaign gets what it is worth. `cardId` is the card of the hand the player takes home. Returns what was paid, or null.
   */
  closeVoyage(kind, cardId = null) {
    const closed = closeTelling(this.world.voyage, kind, getDateKey());
    if (!closed) return null;
    this.world.voyage = closed.voyage;
    return this.grantVoyageRewards(closed.takenHome, cardId);
  }

  /** The only door through which a voyage pays the campaign. `takenHome` comes from src/voyage/results.js. */
  grantVoyageRewards({ gold, shards, sp, crew, cards, rareCards }, cardId = null) {
    return this.batch(() => {
      const wished = cards.includes(cardId) && this.canGainCard(cardId) ? cardId : null;
      const paid = this.grantRewards({ gold, shards, card: wished });
      const rareCard = rareCards.find((id) => !(this.triad.ownedCards[id] > 0)) ?? null;
      if (rareCard) this.gainCard(rareCard);
      const moreShards = rareCards.length > 0 && !rareCard ? TAKEN_HOME.noRareCard.shards : 0;
      this.world.shards += moreShards;
      const taught = crew.filter((id) => sp > 0 && this.unlockedHeroes.includes(id));
      for (const heroId of taught) this.grantSp(heroId, sp);
      this.commit();
      return { gold, shards: shards + moreShards, card: paid.trophyCard, rareCard, sp, taught };
    });
  }

  /** Once, if the tale in a save could not be read anymore. */
  mentionWetPage() {
    if (!this.world.voyage.wetPage) return;
    this.world.voyage.wetPage = false;
    this.pushNote(WET_PAGE);
  }

  isMaxLevel(heroId) {
    return this.heroes[heroId].level >= LEVEL_CAP;
  }

  /** At the level cap the EXP bar stays full, however much more a hero earns. */
  getHeroVitals(heroId) {
    const { total } = this.getHeroComputedStats(heroId);
    const saved = this.world.heroVitals?.[heroId];
    const hp = saved?.hp != null ? Math.min(total.maxHp, Math.max(1, saved.hp)) : total.maxHp;
    const mp = saved?.mp != null ? Math.min(total.maxMp, Math.max(0, saved.mp)) : total.maxMp;
    return { hp, maxHp: total.maxHp, mp, maxMp: total.maxMp };
  }

  needsRest() {
    return this.unlockedHeroes.some((id) => {
      const { hp, maxHp, mp, maxMp } = this.getHeroVitals(id);
      return hp < maxHp || mp < maxMp;
    });
  }

  getRestInfo(cityId = this.world.currentCityId) {
    const inn = CITY_INNS[cityId] || { name: 'Campfire', cost: 0 };
    return { ...inn, needed: this.needsRest(), canAfford: this.gold >= inn.cost };
  }

  /** Carries post-battle fatigue into the open world, while benched reserves recover +35% HP and +40% MP. */
  recordBattleVitals(heroUnits) {
    this.world.heroVitals ??= {};
    const deployedIds = new Set();
    for (const u of heroUnits) {
      if (!u.heroId) continue;
      deployedIds.add(u.heroId);
      const { total } = this.getHeroComputedStats(u.heroId);
      const hpFloor = Math.ceil(total.maxHp * 0.35);
      const hp = Math.min(total.maxHp, Math.max(hpFloor, u.hp));
      const mp = Math.min(total.maxMp, u.mp + Math.ceil(total.maxMp * 0.15));
      if (hp < total.maxHp || mp < total.maxMp) this.world.heroVitals[u.heroId] = { hp, mp };
      else delete this.world.heroVitals[u.heroId];
    }
    // Benched heroes recover naturally while sitting out a battle!
    for (const heroId of this.unlockedHeroes) {
      if (deployedIds.has(heroId)) continue;
      const saved = this.world.heroVitals[heroId];
      if (!saved) continue;
      const { total } = this.getHeroComputedStats(heroId);
      const hp = Math.min(total.maxHp, (saved.hp ?? total.maxHp) + Math.ceil(total.maxHp * 0.35));
      const mp = Math.min(total.maxMp, (saved.mp ?? total.maxMp) + Math.ceil(total.maxMp * 0.4));
      if (hp < total.maxHp || mp < total.maxMp) this.world.heroVitals[heroId] = { hp, mp };
      else delete this.world.heroVitals[heroId];
    }
    this.save();
  }

  /** Benched unlocked heroes earn 50% passive reserve EXP on victory so rotating squads never falls behind. */
  grantReserveExp(deployedHeroIds, expAmount) {
    if (!expAmount || expAmount <= 0) return [];
    const active = new Set(deployedHeroIds);
    const updates = [];
    for (const heroId of this.unlockedHeroes) {
      if (active.has(heroId)) continue;
      const res = this.grantExp(heroId, expAmount);
      updates.push({ heroId, exp: expAmount, leveledUp: res.leveledUp, newLevel: this.heroes[heroId].level });
    }
    return updates;
  }

  setBattleParty(heroIds) {
    this.world.battleParty = [...new Set(heroIds)].filter((id) => this.unlockedHeroes.includes(id));
    this.save();
  }

  /** Picks a balanced default squad up to `chapter.maxParty`, keeping debuting story recruits in the lineup. */
  getDefaultBattleParty(chapter) {
    const cap = chapter.maxParty || chapter.heroSpawns.length;
    const isDebut = !this.completedChapters.includes(chapter.id);
    const debutIds = isDebut ? (chapter.newlyRecruited || []).map((r) => r.id) : [];
    const spawnOrder = chapter.heroSpawns.map((s) => s.id);
    const preferred = [
      'tala',
      ...debutIds,
      ...(this.world.battleParty || []),
      ...spawnOrder,
      ...this.unlockedHeroes,
    ];
    return [...new Set(preferred)].filter((id) => this.unlockedHeroes.includes(id)).slice(0, cap);
  }

  /**
   * Rests the whole company at the current city's Hearth, Inn, or Campfire, restoring 100% HP and MP. With `until`, one
   * of HOURS, they stay that long; then a company that is not tired may stay as well, and pays nothing for its seats.
   */
  restAtCity(cityId = this.world.currentCityId, { free = false, until = null } = {}) {
    const inn = CITY_INNS[cityId] || { name: 'Campfire', cost: 0 };
    const isTired = this.needsRest();
    const cost = free || !isTired ? 0 : inn.cost;
    if (!free && !until && !isTired) return { ok: false, reason: 'Already at full HP and MP.' };
    if (this.gold < cost) return { ok: false, reason: `Need ${cost} G to rest at ${inn.name} (Banaue Hearth is free!).` };
    this.gold -= cost;
    this.world.heroVitals = {};
    this.passTime(until ?? undefined);
    return { ok: true, innName: inn.name, cost };
  }

  grantExp(heroId, amount) {
    const prog = this.heroes[heroId];
    if (!prog) return { leveledUp: false, promotedNow: false };
    const levelBefore = prog.level;
    const scaled = Math.max(1, Math.round(amount * this.getDifficulty().expMult));
    prog.exp += scaled;
    while (prog.exp >= EXP_PER_LEVEL && !this.isMaxLevel(heroId)) {
      prog.exp -= EXP_PER_LEVEL;
      prog.level += 1;
    }
    if (this.isMaxLevel(heroId)) prog.exp = EXP_PER_LEVEL;
    const promotedNow = levelBefore < PROMOTION_LEVEL && prog.level >= PROMOTION_LEVEL;
    const levelsGained = prog.level - levelBefore;
    if (levelsGained > 0) {
      prog.sp = Math.min(9999, (prog.sp || 0) + levelsGained * 15);
    }
    if (promotedNow) {
      const promo = getHeroPromotion(heroId, prog.promotionBranch || 0);
      if (promo?.masterSkill && !(prog.equippedSkills || []).includes(promo.masterSkill)) {
        if ((prog.equippedSkills || []).length < MAX_EQUIPPED_ACTIVE_SKILLS) prog.equippedSkills.push(promo.masterSkill);
      }
      this.pushNote(`👑 Class Promotion: ${HERO_DEFS[heroId].name} ascended to ${promo.className}!`, 'unlock');
    }
    this.commit();
    return {
      leveledUp: prog.level > levelBefore,
      promotedNow,
      promotion: promotedNow ? getHeroPromotion(heroId, prog.promotionBranch || 0) : null,
      newLevel: prog.level,
      gains: HERO_DEFS[heroId].growth,
    };
  }

  completeChapter(chapterId) {
    const ch = CHAPTERS.find((c) => c.id === chapterId);
    if (!ch) return null;
    const firstClear = !this.completedChapters.includes(chapterId);
    if (firstClear) this.completedChapters.push(chapterId);
    const goldMult = this.getDifficulty().goldMult;
    const rawRewards = firstClear ? ch.rewards : { gold: Math.round(ch.rewards.gold * 0.3), shards: 0, rep: 12 };
    const scaledRewards = { ...rawRewards, gold: Math.round((rawRewards.gold || 0) * goldMult) };
    const paid = this.grantRewards(scaledRewards);
    const nextChapter = getNextStoryChapter(chapterId);
    if (nextChapter) this.currentChapterId = nextChapter.id;
    if (firstClear && chapterId === 3 && this.world.voyage.records.wins === 0) this.pushNote(VOYAGE_OPENS, 'unlock');
    this.rotateWorldEvent();
    this.commit();
    return { firstClear, ...paid };
  }

  // =========================================================================
  // CONTRACTS (OPTIONAL BATTLES FROM THE BOUNTY BOARDS)
  // =========================================================================
  getContractRecord(contractId) {
    return this.world.contracts[contractId] || { clears: 0, veteranClears: 0, bestTurns: null };
  }

  isContractCleared(contractId) {
    return this.getContractRecord(contractId).clears > 0;
  }

  isContractUnlocked(contractId) {
    const contract = getContract(contractId);
    return !!contract && (this.isContractCleared(contractId) || contract.isUnlocked(this));
  }

  getClearedContractCount() {
    return CONTRACTS.filter((c) => this.isContractCleared(c.id)).length;
  }

  setContractParty(heroIds) {
    this.world.contractParty = heroIds.filter((id) => this.unlockedHeroes.includes(id));
    this.save();
  }

  /**
   * What clearing a contract now would pay, world event included. Its gear and trophy card are one-time rewards
   * of the first regular clear.
   */
  getContractRewards(contractId, { veteran = false } = {}) {
    const contract = getContract(contractId);
    const record = this.getContractRecord(contractId);
    const firstClear = (veteran ? record.veteranClears : record.clears) === 0;
    const { gold = 0, shards = 0, rep = 0, items = [], card = null } = firstClear
      ? contract.rewards
      : contract.repeatRewards;
    const mult = veteran ? VETERAN_REWARD_MULT : 1;
    const eventMult = this.getEventBonus(contract.cityId) === 'contract_boost' ? CONTRACT_EVENT_MULT : 1;
    const diffGoldMult = this.getDifficulty().goldMult;
    return {
      firstClear,
      gold: Math.round(gold * mult * eventMult * diffGoldMult),
      shards: Math.round(shards * mult),
      rep: Math.round(rep * mult),
      items: veteran ? [] : items,
      card: veteran ? null : card,
    };
  }

  completeContract(contractId, { turns = null, veteran = false } = {}) {
    if (!getContract(contractId)) return null;
    const { firstClear, ...rewards } = this.getContractRewards(contractId, { veteran });
    const record = { ...this.getContractRecord(contractId) };
    record[veteran ? 'veteranClears' : 'clears'] += 1;
    if (turns && (!record.bestTurns || turns < record.bestTurns)) record.bestTurns = turns;
    this.world.contracts[contractId] = record;
    const paid = this.grantRewards(rewards);
    noteContractWon(this, contractId);
    this.rotateWorldEvent();
    this.commit();
    return { firstClear, veteran, ...paid };
  }

  // =========================================================================
  // EQUIPMENT
  // =========================================================================
  canEquip(heroId, itemId) {
    return isWearable(heroId, itemId);
  }

  getEligibleHeroes(itemId, onlyUnlocked = false) {
    const pool = onlyUnlocked ? this.unlockedHeroes : HERO_ORDER;
    return pool.filter((hid) => this.canEquip(hid, itemId));
  }

  scoreForHero(heroId, itemId) {
    return itemId ? scoreItemForHero(itemId, HERO_DEFS[heroId], this.getItemUpgradeLevel(itemId)) : -1;
  }

  // Returns clear upgrade advice for shops & locker rows ("▲ Upgrade for Tala" / "Best for Astrid")
  getItemUpgradeAdvice(itemId) {
    const item = ITEMS[itemId];
    if (!item) return null;
    const unlockedEligible = this.getEligibleHeroes(itemId, true);
    const upgradedFor = unlockedEligible
      .map((heroId) => ({
        heroId,
        name: HERO_DEFS[heroId].name,
        gain: this.scoreForHero(heroId, itemId) - this.scoreForHero(heroId, this.heroes[heroId].equip[item.slot]),
      }))
      .filter(({ gain }) => gain > 0.5)
      .sort((a, b) => b.gain - a.gain);
    return { unlockedEligible, allEligible: this.getEligibleHeroes(itemId, false), upgradedFor };
  }

  autoEquipBest(heroId) {
    if (!has(HERO_DEFS, heroId)) return [];
    const changed = [];
    for (const slot of EQUIP_SLOTS) {
      let bestScore = this.scoreForHero(heroId, this.heroes[heroId].equip[slot]);
      let bestIndex = -1;
      this.inventory.forEach((itemId, index) => {
        if (ITEMS[itemId].slot !== slot || !this.canEquip(heroId, itemId)) return;
        const score = this.scoreForHero(heroId, itemId);
        if (score > bestScore + 0.01) {
          bestScore = score;
          bestIndex = index;
        }
      });
      if (bestIndex === -1) continue;
      changed.push(ITEMS[this.inventory[bestIndex]].name);
      this.equipItem(heroId, bestIndex);
    }
    return changed;
  }

  equipItem(heroId, invIndex) {
    const itemId = this.inventory[invIndex];
    if (!this.canEquip(heroId, itemId)) return false;
    const { equip } = this.heroes[heroId];
    const { slot } = ITEMS[itemId];
    this.inventory.splice(invIndex, 1);
    if (equip[slot]) this.inventory.push(equip[slot]);
    equip[slot] = itemId;
    this.syncDiscoveredItems();
    this.commit();
    return true;
  }

  unequipSlot(heroId, slot) {
    const { equip } = this.heroes[heroId];
    if (!equip[slot] || slot === 'weapon') return false;
    this.inventory.push(equip[slot]);
    equip[slot] = null;
    this.syncDiscoveredItems();
    this.save();
    return true;
  }

  getSellPrice(itemId) {
    const item = ITEMS[itemId];
    if (!item || item.isRelic) return 0;
    const lvl = this.getItemUpgradeLevel(itemId);
    return Math.max(15, Math.round(item.price * (0.5 + lvl * 0.15)));
  }

  /** Summarizes spare unequipped Common items that are neither upgraded nor an upgrade for any unlocked hero. */
  getSellableCommonSummary() {
    const indices = [];
    let totalGold = 0;
    const upgradeCache = new Map();
    for (let i = 0; i < this.inventory.length; i++) {
      const itemId = this.inventory[i];
      const item = ITEMS[itemId];
      if (!item || item.isRelic || item.rarity !== 'common') continue;
      if (this.getItemUpgradeLevel(itemId) > 0) continue;
      if (!upgradeCache.has(itemId)) {
        upgradeCache.set(itemId, this.getItemUpgradeAdvice(itemId).upgradedFor.length > 0);
      }
      if (upgradeCache.get(itemId)) continue;
      indices.push(i);
      totalGold += this.getSellPrice(itemId);
    }
    return { count: indices.length, totalGold, indices };
  }

  /** Bulk-sells all safe spare Common items from the satchel in one transaction. */
  sellAllSpareCommon() {
    const { count, totalGold, indices } = this.getSellableCommonSummary();
    if (count === 0) return { ok: false, count: 0, totalGold: 0, reason: 'No spare Common gear to sell.' };
    for (let k = indices.length - 1; k >= 0; k--) {
      this.inventory.splice(indices[k], 1);
    }
    this.gold += totalGold;
    this.commit();
    return { ok: true, count, totalGold };
  }

  /** Counts how many skill unlocks, rank-ups, reactions, or support passives this hero can currently afford with SP. */
  getHeroAffordableSkillCount(heroId) {
    const progress = this.heroes[heroId];
    const tree = HERO_SKILL_TREES[heroId];
    if (!progress || !tree) return 0;
    const sp = progress.sp || 0;
    const available = this.getHeroAvailableActiveSkills(heroId);
    let count = 0;
    for (const sid of available) {
      const rank = progress.skillRanks?.[sid] || 1;
      if (rank < MAX_SKILL_RANK && sp >= SKILL_RANK_COSTS[rank + 1]) count += 1;
    }
    for (const node of tree.activeNodes) {
      if (!available.includes(node.id) && progress.level >= node.reqLevel && sp >= node.cost) count += 1;
    }
    for (const rid of tree.reactions) {
      if (!progress.unlockedReactions?.includes(rid) && sp >= (REACTION_SKILLS[rid]?.cost ?? Infinity)) count += 1;
    }
    for (const sid of tree.supports) {
      if (!progress.unlockedSupports?.includes(sid) && sp >= (SUPPORT_PASSIVES[sid]?.cost ?? Infinity)) count += 1;
    }
    return count;
  }

  sellInventoryItem(invIndex) {
    if (!Number.isInteger(invIndex) || invIndex < 0 || invIndex >= this.inventory.length) {
      return { ok: false, reason: 'Item not found in satchel.' };
    }
    const itemId = this.inventory[invIndex];
    const item = ITEMS[itemId];
    if (!item || item.isRelic) {
      return { ok: false, reason: 'Legendary Hero Relics cannot be sold.' };
    }
    const goldGain = this.getSellPrice(itemId);
    this.inventory.splice(invIndex, 1);
    this.gold += goldGain;
    this.commit();
    return { ok: true, itemId, item, goldGain };
  }

  // =========================================================================
  // SHOPS: EQUIPMENT, CARDS, BOOSTER PACKS & SECRET KEY ITEMS
  // =========================================================================
  buyItem(itemId) {
    const item = ITEMS[itemId];
    if (!item || this.gold < item.price) return false;
    this.gold -= item.price;
    this.inventory.push(itemId);
    this.syncDiscoveredItems([itemId]);
    this.commit();
    return true;
  }

  buyCard(cardId) {
    const card = TRIAD_CARDS[cardId];
    if (!card || !card.price || this.gold < card.price || !this.canGainCard(cardId)) return false;
    this.gold -= card.price;
    const isNew = this.gainCard(cardId);
    this.commit();
    return { isNew, card };
  }

  buyBoosterPack(packId) {
    const pack = BOOSTER_PACKS[packId];
    if (!pack || this.gold < pack.price) return null;
    this.gold -= pack.price;
    const results = rollBoosterPack(packId, this.triad.ownedCards).map((cardId) => ({ cardId, isNew: this.gainCard(cardId) }));
    this.world.packsOpened += 1;
    this.commit();
    return { pack, results };
  }

  buyKeyItem(keyItemSpec) {
    if (!keyItemSpec || this.world.keyItems.includes(keyItemSpec.id)) return false;
    if (this.gold < keyItemSpec.price) return false;
    this.gold -= keyItemSpec.price;
    this.world.keyItems.push(keyItemSpec.id);
    this.addReputation(25);
    this.pushNote(`🗺 Obtained ${keyItemSpec.name}! Check the World Map!`, 'unlock');
    this.commit();
    return true;
  }

  // =========================================================================
  // AERIE TRIAD DECK, CHALLENGERS, TOURNAMENTS & CARD-MOD
  // =========================================================================
  addTriadCard(cardId) {
    if (!has(TRIAD_CARDS, cardId)) return false;
    this.gainCard(cardId);
    this.commit();
    return true;
  }

  setTriadDeck(cardIds) {
    if (!Array.isArray(cardIds) || cardIds.length !== DECK_SIZE) return false;
    const copiesUsed = (id) => cardIds.filter((other) => other === id).length;
    if (!cardIds.every((id) => has(TRIAD_CARDS, id) && this.triad.ownedCards[id] >= copiesUsed(id))) return false;
    this.triad.deck = [...cardIds];
    if (Array.isArray(this.triad.deckSlots) && this.triad.deckSlots[this.triad.activeDeckSlot]) {
      this.triad.deckSlots[this.triad.activeDeckSlot].cards = [...cardIds];
    }
    this.save();
    return true;
  }

  /** Switches between the 3 manually-built deck loadout slots without altering the cards inside them. */
  selectTriadDeckSlot(slotIdx) {
    const slots = this.triad.deckSlots;
    if (!Array.isArray(slots) || !Number.isInteger(slotIdx) || slotIdx < 0 || slotIdx >= slots.length) return false;
    const repaired = repairDeck(slots[slotIdx].cards, this.triad.ownedCards);
    slots[slotIdx].cards = repaired;
    this.triad.activeDeckSlot = slotIdx;
    this.triad.deck = [...repaired];
    this.save();
    return true;
  }

  /**
   * Records a finished match and pays its rewards. Call it once, when the last card lands; the spoil card of a
   * win is claimed separately with addTriadCard(). World-event bonuses follow `cityId`, where the match is played.
   */
  recordTriadMatch(challengerId, outcome, { cityId } = {}) {
    const ch = TRIAD_CHALLENGERS.find((c) => c.id === challengerId);
    const firstWin = !!ch && outcome === 'win' && !this.triad.beatenChallengers.includes(ch.id);
    let rewards = {};
    if (ch) {
      this.triad[MATCH_TALLY[outcome]] += 1;
      rewards = this.getMatchRewards(ch, outcome, firstWin, cityId || ch.cityId);
    }
    if (firstWin) this.triad.beatenChallengers.push(ch.id);
    if (ch && !this.triad.playedChallengers.includes(ch.id)) this.triad.playedChallengers.push(ch.id);
    const { goldEarned, repEarned, shardsEarned, lootItems } = this.grantRewards(rewards);
    noteDuelPlayed(this, challengerId, outcome);
    this.commit();
    return { goldEarned, repEarned, shardsEarned, itemEarned: lootItems[0] ?? null, cardEarned: null, firstWin };
  }

  getMatchRewards(ch, outcome, firstWin, cityId) {
    if (outcome === 'lose') return {};
    if (outcome === 'draw') return { gold: 20, rep: 5 };
    const rewards = firstWin
      ? { gold: ch.firstWinGold, rep: ch.firstWinRep || 25, shards: ch.firstWinShards || 1, item: ch.firstWinItem }
      : { gold: ch.repeatWinGold, rep: 10, shards: 0 };
    const bonus = this.getEventBonus(cityId);
    if (bonus === 'gold_boost' || bonus === 'all_boost') rewards.gold = Math.round(rewards.gold * 1.4);
    if (bonus === 'rep_boost') rewards.rep = Math.round(rewards.rep * 1.5);
    if (bonus === 'shard_boost' || bonus === 'all_boost') rewards.shards += 1;
    return rewards;
  }

  // Cups. A paid run lives in the save, so a friendly duel or a reload between rounds never loses it.

  /** The cup in progress as { tournament, round }, or null. */
  getTournamentRun() {
    const run = this.world.tournamentRun;
    if (!run) return null;
    return { tournament: TRIAD_TOURNAMENTS.find((t) => t.id === run.id), round: run.round };
  }

  /**
   * Pays the entry fee and starts round one. The cup in progress just goes on, without a second fee; any other cup
   * is refused as 'busy' until that run ends, so a paid run is never thrown away by accident.
   */
  enterTournament(tournamentId) {
    const t = TRIAD_TOURNAMENTS.find((x) => x.id === tournamentId);
    if (!t || (t.isUnlocked && !t.isUnlocked(this))) return { ok: false, reason: 'locked' };
    const run = this.getTournamentRun();
    if (run) {
      if (run.tournament.id !== t.id) return { ok: false, reason: 'busy' };
      if (!isDeckLegalForCap(this.triad.deck, t.maxStars)) return { ok: false, reason: 'star_cap', maxStars: t.maxStars };
      return { ok: true };
    }
    if (this.world.reputation < t.minRep) return { ok: false, reason: 'rep' };
    if (!isDeckLegalForCap(this.triad.deck, t.maxStars)) return { ok: false, reason: 'star_cap', maxStars: t.maxStars };
    if (this.gold < t.entryFee) return { ok: false, reason: 'gold' };
    this.gold -= t.entryFee;
    this.world.tournamentRun = { id: t.id, round: 0 };
    this.save();
    return { ok: true };
  }

  /** Advances the cup after a match ('win' | 'draw' | 'lose'). `prize` comes with the 'champion' status. */
  finishTournamentRound(outcome) {
    const run = this.getTournamentRun();
    if (!run) return null;
    const { tournament, round } = run;
    if (outcome === 'draw') return { status: 'replay', tournament, round };
    if (outcome === 'win' && round + 1 < tournament.rounds.length) {
      this.world.tournamentRun = { id: tournament.id, round: round + 1 };
      this.save();
      return { status: 'advanced', tournament, round: round + 1 };
    }
    this.world.tournamentRun = null;
    if (outcome === 'win') {
      return { status: 'champion', tournament, round, prize: this.recordTournamentWin(tournament) };
    }
    this.save();
    return { status: 'eliminated', tournament, round };
  }

  recordTournamentWin(tournament) {
    const { id, prizeGold, prizeShards, prizeRep, prizeCard, prizePack } = tournament;
    const ownedBefore = { ...this.triad.ownedCards };
    if (!this.world.tournamentsWon.includes(id)) this.world.tournamentsWon.push(id);
    const packPulls = prizePack ? rollBoosterPack(prizePack, { ...ownedBefore, [prizeCard]: 1 }) : [];
    this.grantRewards({ gold: prizeGold, shards: prizeShards, rep: prizeRep, card: prizeCard });
    for (const cardId of packPulls) this.gainCard(cardId);
    this.commit();
    const newCards = [...new Set([prizeCard, ...packPulls])].filter((cardId) => cardId && !ownedBefore[cardId]);
    return { tournament, packPulls, newCards };
  }

  // The forge only takes duplicates: the last copy of a card always stays in the album.
  canModCard(cardId) {
    return this.world.cardModUnlocked && has(TRIAD_CARDS, cardId) && this.triad.ownedCards[cardId] > 1;
  }

  modCardToGold(cardId) {
    if (!this.canModCard(cardId)) return false;
    const { modGold } = TRIAD_CARDS[cardId];
    this.consumeDuplicate(cardId);
    this.gold += modGold;
    this.commit();
    return modGold;
  }

  modCardToElixir(cardId, heroId) {
    if (!this.canModCard(cardId) || !has(HERO_DEFS, heroId)) return null;
    const elixir = CARD_MOD_ELIXIRS[TRIAD_CARDS[cardId].modElixir];
    if (!elixir || this.getElixirDosesLeft(heroId, elixir.id) === 0) return null;
    this.consumeDuplicate(cardId);
    this.addHeroBonus(heroId, elixir.stat, elixir.amount);
    this.commit();
    return elixir;
  }

  /** How many more doses of an elixir a hero can still take. */
  getElixirDosesLeft(heroId, elixirId) {
    const { stat, amount } = CARD_MOD_ELIXIRS[elixirId];
    const taken = this.triad.heroStatBonuses[heroId]?.[stat] || 0;
    return Math.max(0, Math.floor(ELIXIR_DOSES - taken / amount));
  }

  /** Uses up one spare copy. If the deck or hero Card Junctions held more copies than remain, adjusts cleanly. */
  consumeDuplicate(cardId) {
    this.triad.ownedCards[cardId] -= 1;
    this.world.cardsModded += 1;
    const remaining = this.triad.ownedCards[cardId] || 0;
    const holders = HERO_ORDER.filter((hid) => this.heroes[hid]?.junctionCard === cardId);
    while (holders.length > remaining) {
      const removedHero = holders.pop();
      this.heroes[removedHero].junctionCard = null;
      this.pushNote(`🔮 Removed ${TRIAD_CARDS[cardId].name} Junction from ${HERO_DEFS[removedHero].name} (copy refined).`);
    }
    this.triad.deckSlots.forEach((slot, idx) => {
      const cards = replaceRefinedCard(slot.cards, cardId, this.triad.ownedCards);
      const substitute = cards.find((id, seat) => id !== slot.cards[seat]);
      slot.cards = cards;
      if (!substitute) return;
      const [refined, next] = [TRIAD_CARDS[cardId].name, TRIAD_CARDS[substitute].name];
      const hand = idx === this.triad.activeDeckSlot ? 'deck' : slot.name;
      this.pushNote(`🃏 ${next} takes the place of the refined ${refined} in your ${hand}.`);
    });
    this.triad.deck = [...this.triad.deckSlots[this.triad.activeDeckSlot].cards];
  }
}
