// Sunken Crowns — Aether Rune Sockets, FF8-Style Triple Triad Card Junctioning,
// Tactical Battle Pouch Consumables & 2-Piece Gear Set Bonuses.

import { TRIAD_CARDS } from './triad.js';

// =========================================================================
// AETHER RUNES (Crafted with Sky-Shards + Gold, socketable in Weapon or Armor)
// =========================================================================
export const AETHER_RUNES = Object.freeze({
  ember_rune: {
    id: 'ember_rune',
    name: 'Ember Rune',
    icon: '🔥',
    color: '#ff7a48',
    tier: 1,
    unlockHint: 'Clear Chapter I or obtain your first Sky-Shard',
    unlockCheck: (camp) => camp.completedChapters.includes(1) || (camp.world?.shards || 0) > 0,
    cost: { gold: 90, shards: 1 },
    weaponStats: { atk: 2, mag: 2 },
    armorStats: { res: 4, maxHp: 6 },
    weaponPerk: 'Hits have +25% chance to inflict Burn; +10% DMG vs Chilled foes.',
    armorPerk: 'Immune to Burn damage.',
    weaponEffect: { burnChance: 0.25, chillSlayer: 0.1 },
    armorEffect: { burnImmune: true },
  },
  frost_rune: {
    id: 'frost_rune',
    name: 'Frost Rune',
    icon: '❄',
    color: '#6eeeff',
    tier: 1,
    unlockHint: 'Clear Chapter I or obtain your first Sky-Shard',
    unlockCheck: (camp) => camp.completedChapters.includes(1) || (camp.world?.shards || 0) > 0,
    cost: { gold: 90, shards: 1 },
    weaponStats: { mag: 3, crit: 4 },
    armorStats: { def: 3, res: 3 },
    weaponPerk: 'Single-target attacks delay target turn by -12 CT.',
    armorPerk: 'Immune to Chill movement slow.',
    weaponEffect: { bonusDelayCt: 12 },
    armorEffect: { chillImmune: true },
  },
  gale_rune: {
    id: 'gale_rune',
    name: 'Gale Rune',
    icon: '🍃',
    color: '#5ef0d8',
    tier: 1,
    unlockHint: 'Clear Chapter I or obtain your first Sky-Shard',
    unlockCheck: (camp) => camp.completedChapters.includes(1) || (camp.world?.shards || 0) > 0,
    cost: { gold: 100, shards: 1 },
    weaponStats: { spd: 2, crit: 6 },
    armorStats: { spd: 1, jmp: 1 },
    weaponPerk: '+2 SPD & +6% CRIT for rapid turn-order dominance.',
    armorPerk: '+1 JMP & +1 SPD to vault steep cliffs.',
    weaponEffect: {},
    armorEffect: {},
  },
  siphon_rune: {
    id: 'siphon_rune',
    name: 'Siphon Rune',
    icon: '🩸',
    color: '#f06292',
    tier: 2,
    unlockHint: 'Unlock the Weeping Watchtower sky-route',
    unlockCheck: (camp) => camp.isCityUnlocked?.('watchtower_outpost') || camp.completedChapters.includes(2),
    cost: { gold: 120, shards: 1 },
    weaponStats: { atk: 2, maxHp: 6 },
    armorStats: { maxHp: 14, def: 1 },
    weaponPerk: 'All attacks drain 15% of damage dealt as HP.',
    armorPerk: 'Regenerate +5 HP at the start of every turn.',
    weaponEffect: { lifeDrain: 0.15 },
    armorEffect: { turnHpRegen: 5 },
  },
  focus_rune: {
    id: 'focus_rune',
    name: 'Focus Rune',
    icon: '💧',
    color: '#80bfff',
    tier: 2,
    unlockHint: 'Unlock the Weeping Watchtower sky-route',
    unlockCheck: (camp) => camp.isCityUnlocked?.('watchtower_outpost') || camp.completedChapters.includes(2),
    cost: { gold: 110, shards: 1 },
    weaponStats: { mag: 3, maxMp: 8 },
    armorStats: { maxMp: 10, res: 3 },
    weaponPerk: 'Every attack restores +2 extra MP.',
    armorPerk: 'Recover +2 extra MP at the start of every turn.',
    weaponEffect: { hitMp: 2 },
    armorEffect: { turnMpRegen: 2 },
  },
  aegis_rune: {
    id: 'aegis_rune',
    name: 'Aegis Rune',
    icon: '🛡',
    color: '#ffd86b',
    tier: 2,
    unlockHint: 'Unlock the Weeping Watchtower sky-route',
    unlockCheck: (camp) => camp.isCityUnlocked?.('watchtower_outpost') || camp.completedChapters.includes(2),
    cost: { gold: 120, shards: 1 },
    weaponStats: { atk: 2, def: 2 },
    armorStats: { def: 4, maxHp: 14 },
    weaponPerk: '+2 ATK & +2 DEF for steadfast frontline duels.',
    armorPerk: 'Begin every battle protected by Aegis (-25% DMG).',
    weaponEffect: {},
    armorEffect: { startAegis: true },
  },
  vanguard_rune: {
    id: 'vanguard_rune',
    name: 'Vanguard Rune',
    icon: '⚔',
    color: '#ffae52',
    tier: 3,
    unlockHint: 'Clear Chapter II to reach the Observatory Quarter',
    unlockCheck: (camp) => camp.completedChapters.includes(2),
    cost: { gold: 150, shards: 2 },
    weaponStats: { atk: 4, crit: 5 },
    armorStats: { def: 3, maxHp: 12 },
    weaponPerk: 'Ignores 15% of enemy DEF & RES on all attacks.',
    armorPerk: 'Begin battle with +20 CT initiative.',
    weaponEffect: { pierceBonus: 0.15 },
    armorEffect: { startCt: 20 },
  },
  tempest_rune: {
    id: 'tempest_rune',
    name: 'Tempest Rune',
    icon: '⚡',
    color: '#c09bff',
    tier: 3,
    unlockHint: 'Clear Chapter II to reach the Observatory Quarter',
    unlockCheck: (camp) => camp.completedChapters.includes(2),
    cost: { gold: 165, shards: 2 },
    weaponStats: { atk: 3, mag: 3 },
    armorStats: { spd: 2, res: 3 },
    weaponPerk: 'Single-target attacks arc 30% lightning damage to 1 adjacent foe!',
    armorPerk: '+2 SPD & +3 RES against storm and arcane barrages.',
    weaponEffect: { chainLightning: true },
    armorEffect: {},
  },
  dawn_rune: {
    id: 'dawn_rune',
    name: 'Dawn Rune',
    icon: '☀',
    color: '#ffe885',
    tier: 3,
    unlockHint: 'Clear Chapter II to reach the Observatory Quarter',
    unlockCheck: (camp) => camp.completedChapters.includes(2),
    cost: { gold: 160, shards: 2 },
    weaponStats: { mag: 4, res: 2 },
    armorStats: { maxHp: 16, res: 4 },
    weaponPerk: 'Healing skills restore +20% extra HP.',
    armorPerk: 'Regenerate +6 HP every turn under lantern light.',
    weaponEffect: { healMult: 0.2 },
    armorEffect: { turnHpRegen: 6 },
  },
  sovereign_rune: {
    id: 'sovereign_rune',
    name: 'Sovereign Rune',
    icon: '👑',
    color: '#fff0a8',
    tier: 4,
    unlockHint: 'Clear Chapter III to enter Act II (Mist-Hollow & Stormwall)',
    unlockCheck: (camp) => camp.completedChapters.includes(3),
    cost: { gold: 280, shards: 3 },
    weaponStats: { atk: 5, mag: 5, crit: 10 },
    armorStats: { def: 4, res: 4, maxHp: 20, mov: 1 },
    weaponPerk: '+12% damage against Bosses & +10% Valor gain.',
    armorPerk: '+1 MOV and +10% damage reduction against all attacks.',
    weaponEffect: { bossSlayer: 0.12, valorBonus: 0.1 },
    armorEffect: { dmgReduce: 0.1 },
  },
});

export const RUNE_ORDER = Object.keys(AETHER_RUNES);

// =========================================================================
// FF8-STYLE TRIPLE TRIAD CARD JUNCTIONING (1 Owned Card per Hero!)
// =========================================================================
export function getCardJunctionBonus(cardId) {
  const card = TRIAD_CARDS[cardId];
  if (!card) return null;
  const lv = Math.max(1, Math.min(5, card.level || 1));
  const stats = {};
  const effects = {};
  let perk = '';

  switch (card.element) {
    case 'wind':
      stats.spd = Math.ceil(lv / 2);
      stats.crit = lv * 3;
      if (lv >= 3) {
        stats.jmp = 1;
        effects.highGroundBonus = 0.08;
        perk = '+1 JMP & +8% High Ground DMG';
      } else {
        perk = 'Wind reflexes (+SPD & CRIT)';
      }
      break;
    case 'fire':
      stats.atk = lv + 1;
      stats.crit = lv * 2;
      if (lv >= 3) {
        effects.statusSlayer = 0.12;
        perk = '+12% DMG vs Marked/Burning foes';
      } else {
        perk = 'Fiery edge (+ATK & CRIT)';
      }
      break;
    case 'light':
      stats.mag = lv + 1;
      stats.maxMp = lv * 2;
      if (lv >= 3) {
        effects.turnHpRegen = 5;
        perk = '+5 HP Regen per turn';
      } else {
        perk = 'Radiant focus (+MAG & MP)';
      }
      break;
    case 'earth':
      stats.def = lv;
      stats.maxHp = lv * 4;
      if (lv >= 3) {
        effects.dmgReduce = 0.08;
        perk = 'Anchor Guard (−8% incoming DMG)';
      } else {
        perk = 'Earthen fortitude (+DEF & HP)';
      }
      break;
    case 'water':
    default:
      stats.res = lv;
      stats.maxMp = lv * 3;
      if (lv >= 3) {
        effects.turnMpRegen = 2;
        effects.chillImmune = true;
        perk = '+2 MP/turn & Chill Immunity';
      } else {
        perk = 'Tidal ward (+RES & MP)';
      }
      break;
  }

  if (lv >= 5) {
    effects.bossSlayer = (effects.bossSlayer || 0) + 0.12;
    perk = `${perk} · Boss Slayer +12%`;
  }

  return { cardId, name: card.name, level: lv, element: card.element, stats, effects, perk };
}

// =========================================================================
// TACTICAL BATTLE POUCH CONSUMABLES
// =========================================================================
export const CONSUMABLES = Object.freeze({
  healing_draught: {
    id: 'healing_draught',
    name: 'Aerie Draught',
    icon: '🧪',
    rarity: 'common',
    tier: 1,
    unlockHint: 'Available in Banaue Aerie',
    unlockCheck: () => true,
    price: 35,
    maxStack: 9,
    target: 'ally',
    maxRange: 1,
    healHp: 48,
    desc: 'Restores 48 HP to self or an adjacent ally without spending MP.',
  },
  remedy_herb: {
    id: 'remedy_herb',
    name: 'Dusk-Bloom Tonic',
    icon: '🌿',
    rarity: 'common',
    tier: 1,
    unlockHint: 'Loot in Chapter I or complete Dusk-Bloom Harvest',
    unlockCheck: (camp) =>
      camp.completedChapters.includes(1) || camp.world?.completedQuests?.includes('sq_dusk_bloom'),
    price: 40,
    maxStack: 9,
    target: 'ally',
    maxRange: 1,
    healHp: 24,
    cleanse: true,
    grantBuff: 'aegis',
    desc: 'Cleanses Burn/Chill/Mark, heals 24 HP, and grants Aegis (−25% DMG).',
  },
  aether_phial: {
    id: 'aether_phial',
    name: 'Aether Phial',
    icon: '💠',
    rarity: 'rare',
    tier: 2,
    unlockHint: 'Clear Chapter I or reach Aerie Scout (45 Rep)',
    unlockCheck: (camp) => camp.completedChapters.includes(1) || (camp.world?.reputation || 0) >= 45,
    price: 45,
    maxStack: 9,
    target: 'ally',
    maxRange: 1,
    restoreMp: 22,
    grantCt: 15,
    desc: 'Restores 22 MP and grants +15 CT to self or an adjacent ally.',
  },
  gale_draught: {
    id: 'gale_draught',
    name: 'Gale-Step Tonic',
    icon: '🍃',
    rarity: 'rare',
    tier: 2,
    unlockHint: 'Unlock the Weeping Watchtower sky-route',
    unlockCheck: (camp) => camp.isCityUnlocked?.('watchtower_outpost') || camp.completedChapters.includes(2),
    price: 55,
    maxStack: 6,
    target: 'ally',
    maxRange: 1,
    healHp: 30,
    grantCt: 25,
    grantBuff: 'aegis',
    desc: 'Restores 30 HP, surges +25 CT, and grants Aegis (−25% DMG) to self or an adjacent ally.',
  },
  phoenix_feather: {
    id: 'phoenix_feather',
    name: 'Haribon Plume',
    icon: '🪶',
    rarity: 'epic',
    tier: 3,
    unlockHint: 'Clear Chapter II: The Weeping Watchtower',
    unlockCheck: (camp) => camp.completedChapters.includes(2),
    price: 125,
    maxStack: 5,
    target: 'fallen_or_ally',
    maxRange: 2,
    revive: true,
    healHp: 85,
    desc: 'Revives a fallen ally within 2 tiles at 55% HP & 30% MP (or heals a standing ally +85 HP).',
  },
  starlight_elixir: {
    id: 'starlight_elixir',
    name: 'Starlight Panacea',
    icon: '✨',
    rarity: 'epic',
    tier: 4,
    unlockHint: 'Clear Chapter III to enter Act II',
    unlockCheck: (camp) => camp.completedChapters.includes(3),
    price: 115,
    maxStack: 5,
    target: 'ally',
    maxRange: 2,
    healHp: 95,
    restoreMp: 24,
    cleanse: true,
    grantCt: 15,
    desc: 'Restores 95 HP & 24 MP, cleanses ailments, and surges +15 CT within 2 tiles.',
  },
});

export const CONSUMABLE_ORDER = Object.keys(CONSUMABLES);

// =========================================================================
// 2-PIECE GEAR SET BONUSES
// =========================================================================
export const GEAR_SETS = Object.freeze({
  banaue_sky: {
    id: 'banaue_sky',
    name: 'Banaue Sky-Guard',
    weapons: ['wind_kampilan', 'starlight_kampilan', 'haribon_talon_kampilan', 'stormwall_kampilan', 'relic_kampilan_dawn'],
    armors: ['sky_scout_tunic', 'haribon_windcoat', 'wind_shaper_mantle'],
    stats: { atk: 3, spd: 2 },
    effects: { highGroundBonus: 0.1 },
    summary: '+3 ATK, +2 SPD & +10% High Ground DMG',
  },
  solis_corsair: {
    id: 'solis_corsair',
    name: 'Solis Corsair',
    weapons: ['flintlock_saber', 'crimson_trigger', 'smugglers_repeater', 'tempest_gunblade', 'relic_gunblade_storm'],
    armors: ['wolf_fur_coat', 'gale_ranger_jerkin', 'stormwall_coat'],
    stats: { atk: 2, spd: 1, crit: 12 },
    effects: {},
    summary: '+2 ATK, +1 SPD & +12% CRIT',
  },
  golden_rose: {
    id: 'golden_rose',
    name: 'Golden Rose Oath',
    weapons: ['knight_longsword', 'rose_greatsword', 'lionheart_claymore', 'relic_sword_rose'],
    armors: ['vanguard_halfplate', 'rose_plate_mail', 'sovereign_sunplate', 'drowned_sentinel_plate', 'storm_aegis_plate'],
    stats: { def: 4, maxHp: 20 },
    effects: { startAegis: true },
    summary: '+4 DEF, +20 HP & Start Battle with Aegis',
  },
  wyvern_order: {
    id: 'wyvern_order',
    name: 'Wyvern Dragoon',
    weapons: ['steel_dragon_lance', 'dragon_talon_lance', 'stormpiercer_lance', 'valerius_halberd', 'relic_lance_wyvern'],
    armors: ['dragonscale_cuirass', 'sky_sovereign_cloak', 'tempest_scale_mail'],
    stats: { atk: 4, jmp: 1 },
    effects: { pierceBonus: 0.12 },
    summary: '+4 ATK, +1 JMP & +12% Armor Pierce',
  },
  astral_circle: {
    id: 'astral_circle',
    name: 'Astral Circle',
    weapons: [
      'charred_ruby_staff', 'mistglass_staff', 'ash_sovereign_staff', 'vespera_codex_staff', 'relic_staff_corvus',
      'birch_lantern_staff', 'sun_chalice_staff', 'dawnsinger_crozier', 'relic_crozier_elowen',
    ],
    armors: ['sanctuary_cloak', 'constellation_mantle', 'tideweave_robe', 'sky_vault_vestments'],
    stats: { mag: 4, maxMp: 10, res: 2 },
    effects: { turnMpRegen: 2 },
    summary: '+4 MAG, +10 MP, +2 RES & +2 MP/turn',
  },
  sky_gambit: {
    id: 'sky_gambit',
    name: 'Sky-Gambit Syndicate',
    weapons: ['mythril_blade', 'relic_blade_vaan', 'ivory_triad_deck', 'gilded_triad_deck', 'astral_tarot_deck', 'relic_deck_dorian'],
    armors: ['rabanastre_vest', 'shadow_broker_cloak', 'stormwall_coat'],
    stats: { spd: 2, crit: 12, mov: 1 },
    effects: {},
    summary: '+1 MOV, +2 SPD & +12% CRIT',
  },
});

export function getHeroSetBonus(equip) {
  if (!equip?.weapon || !equip?.armor) return null;
  for (const set of Object.values(GEAR_SETS)) {
    if (set.weapons.includes(equip.weapon) && set.armors.includes(equip.armor)) return set;
  }
  return null;
}

// =========================================================================
// SHARED VALOR GAUGE — 3 TACTICAL ORDERS (0..100%)
// =========================================================================
export const VALOR_ORDERS = Object.freeze({
  second_wind: {
    id: 'second_wind',
    name: 'Second Wind',
    icon: '⚡',
    cost: 40,
    summary: 'Instantly surges the active hero +100 CT (extra turn!) and +12 MP.',
  },
  formation_rally: {
    id: 'formation_rally',
    name: 'Formation Rally',
    icon: '🛡',
    cost: 60,
    summary: 'Heals all allies +32 HP, cleanses ailments, grants Aegis & +20 CT!',
  },
  sovereign_union: {
    id: 'sovereign_union',
    name: 'Sovereign Union',
    icon: '☀',
    cost: 100,
    summary: 'Unleashes a golden sky-strike across EVERY enemy and heals the party +35 HP!',
  },
});

// =========================================================================
// SKY-ARENA PROGRESSIVE WAVE MILESTONES (First-Time Permanent Rewards)
// =========================================================================
export const ARENA_MILESTONES = Object.freeze([
  {
    wave: 2,
    title: 'Sky-Gladiator',
    summary: '+2 Haribon Plumes & +2 Aether Phials',
    consumables: { phoenix_feather: 2, aether_phial: 2 },
  },
  {
    wave: 4,
    title: 'Tempest Challenger',
    summary: 'Free Epic Tempest Rune & +35 SP to every hero',
    rune: 'tempest_rune',
    spAll: 35,
  },
  {
    wave: 6,
    title: 'Sovereign Contender',
    summary: 'Free Epic Sovereign Rune & +50 SP to every hero',
    rune: 'sovereign_rune',
    spAll: 50,
  },
  {
    wave: 8,
    title: 'Lord of the Cloud-Colosseum',
    summary: '+500 G, +5 Sky-Shards & +75 SP to every hero',
    gold: 500,
    shards: 5,
    spAll: 75,
  },
]);
