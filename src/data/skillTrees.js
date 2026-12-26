// Sunken Crowns — Deep Skill Progression Engine
// Skill Points (SP), Unlockable Active Arts, Skill Ranks I → III, Reaction Skills,
// Support Passives, Branching Lv. 5 Class Promotions, Squad Captain Auras & Bond Inheritance.

export const MAX_SKILL_RANK = 3;
export const MAX_EQUIPPED_ACTIVE_SKILLS = 4;

export const SKILL_RANK_COSTS = Object.freeze({
  2: 30, // Rank I -> II
  3: 55, // Rank II -> III
});

export const SKILL_UNLOCK_COST_DEFAULT = 30;
export const REACTION_UNLOCK_COST = 35;
export const SUPPORT_UNLOCK_COST = 30;

// =========================================================================
// REACTION SKILLS (Equip 1 per Hero — Triggers automatically in combat!)
// =========================================================================
export const REACTION_SKILLS = Object.freeze({
  counter_strike: {
    id: 'counter_strike',
    name: 'Counter-Strike',
    icon: '⚔',
    cost: 35,
    heroes: ['tala', 'astrid', 'lucian', 'vaan'],
    desc: 'When struck by an adjacent enemy attack while alive, immediately counter-strikes for 65% weapon damage.',
  },
  wind_step: {
    id: 'wind_step',
    name: 'Wind-Step Surge',
    icon: '🍃',
    cost: 35,
    heroes: ['tala', 'kaelen', 'vaan', 'dorian'],
    desc: 'Reduces incoming damage by 10% and surges +15 CT whenever struck by an enemy.',
  },
  arcane_ward: {
    id: 'arcane_ward',
    name: 'Arcane Ward',
    icon: '🔮',
    cost: 35,
    heroes: ['elowen', 'corvus', 'dorian'],
    desc: 'Reduces incoming magic damage by 20% and absorbs +6 MP whenever hit by any attack.',
  },
  vengeance_ct: {
    id: 'vengeance_ct',
    name: 'Vengeance Surge',
    icon: '🔥',
    cost: 35,
    heroes: ['kaelen', 'astrid', 'lucian'],
    desc: 'Taking damage fuels +24 CT and charges your next attack for +15% bonus damage.',
  },
  sanctuary_pulse: {
    id: 'sanctuary_pulse',
    name: 'Sanctuary Pulse',
    icon: '🏮',
    cost: 35,
    heroes: ['astrid', 'elowen'],
    desc: 'When struck while alive, emits golden lantern light healing adjacent allies for +10 HP.',
  },
  wild_draw: {
    id: 'wild_draw',
    name: 'Trump Counter',
    icon: '🃏',
    cost: 35,
    heroes: ['dorian', 'kaelen', 'vaan'],
    desc: 'When struck from within 2 tiles, flips a counter-bolt for 72% of ATK or MAG, whichever is higher, and inflicts MARKED.',
  },
});

// =========================================================================
// SUPPORT PASSIVES (Equip 1 per Hero — Always active!)
// =========================================================================
export const SUPPORT_PASSIVES = Object.freeze({
  high_ground_mastery: {
    id: 'high_ground_mastery',
    name: 'Crest Mastery',
    icon: '⛰',
    cost: 30,
    heroes: ['tala', 'lucian', 'dorian'],
    statBonus: { jmp: 1 },
    desc: '+1 JMP permanently and an extra +10% damage from High Ground.',
  },
  mp_saver: {
    id: 'mp_saver',
    name: 'Aether Economy',
    icon: '💧',
    cost: 30,
    heroes: ['elowen', 'corvus', 'dorian'],
    statBonus: { maxMp: 6 },
    desc: '+6 Max MP and reduces MP cost of all Active Skills by 25% (minimum 4 MP).',
  },
  vampiric_edge: {
    id: 'vampiric_edge',
    name: 'Siphon Edge',
    icon: '🩸',
    cost: 30,
    heroes: ['kaelen', 'lucian', 'vaan'],
    statBonus: { atk: 2 },
    desc: '+2 ATK; physical attacks drain 20% of damage dealt as HP.',
  },
  swift_stride: {
    id: 'swift_stride',
    name: 'Fleet Stride',
    icon: '💨',
    cost: 30,
    heroes: ['tala', 'kaelen', 'vaan'],
    statBonus: { mov: 1, spd: 1 },
    desc: '+1 MOV and +1 SPD in battle for unrivaled battlefield reach.',
  },
  iron_will: {
    id: 'iron_will',
    name: 'Iron Bulwark',
    icon: '🛡',
    cost: 30,
    heroes: ['astrid', 'lucian'],
    statBonus: { def: 3, res: 2, maxHp: 10 },
    desc: '+10 HP, +3 DEF, +2 RES, and complete immunity to Knockback.',
  },
  keen_sight: {
    id: 'keen_sight',
    name: 'Hawk’s Eye',
    icon: '🎯',
    cost: 30,
    heroes: ['tala', 'kaelen', 'corvus', 'dorian'],
    statBonus: { crit: 12 },
    desc: '+12% CRIT and +1 range on single-target ranged skills (up to 5 tiles).',
  },
  tactician_poise: {
    id: 'tactician_poise',
    name: 'Tactician’s Poise',
    icon: '👑',
    cost: 30,
    heroes: ['astrid', 'elowen', 'corvus'],
    statBonus: { res: 2, spd: 1 },
    desc: 'Begin every battle with +25 CT initiative and Aegis (-25% DMG) for 1 turn.',
  },
});

// =========================================================================
// PER-HERO SKILL TREES (2 Unlockable Active Arts + Reaction + Support pool)
// =========================================================================
export const HERO_SKILL_TREES = Object.freeze({
  tala: {
    activeNodes: [
      { id: 'sky_feint', cost: 25, reqLevel: 2, tier: 'Tier I' },
      { id: 'talon_barrage', cost: 40, reqLevel: 4, tier: 'Tier II' },
    ],
    reactions: ['counter_strike', 'wind_step'],
    supports: ['high_ground_mastery', 'swift_stride', 'keen_sight'],
  },
  kaelen: {
    activeNodes: [
      { id: 'smoke_buckshot', cost: 25, reqLevel: 2, tier: 'Tier I' },
      { id: 'deadeye_chamber', cost: 40, reqLevel: 4, tier: 'Tier II' },
    ],
    reactions: ['wind_step', 'vengeance_ct', 'wild_draw'],
    supports: ['vampiric_edge', 'swift_stride', 'keen_sight'],
  },
  astrid: {
    activeNodes: [
      { id: 'shield_bash', cost: 25, reqLevel: 2, tier: 'Tier I' },
      { id: 'radiant_banner', cost: 40, reqLevel: 4, tier: 'Tier II' },
    ],
    reactions: ['counter_strike', 'vengeance_ct', 'sanctuary_pulse'],
    supports: ['iron_will', 'tactician_poise'],
  },
  lucian: {
    activeNodes: [
      { id: 'gale_vault', cost: 25, reqLevel: 3, tier: 'Tier I' },
      { id: 'wyvern_fang', cost: 40, reqLevel: 5, tier: 'Tier II' },
    ],
    reactions: ['counter_strike', 'vengeance_ct'],
    supports: ['high_ground_mastery', 'vampiric_edge', 'iron_will'],
  },
  elowen: {
    activeNodes: [
      { id: 'dawn_ward', cost: 25, reqLevel: 3, tier: 'Tier I' },
      { id: 'radiant_flare', cost: 40, reqLevel: 5, tier: 'Tier II' },
    ],
    reactions: ['arcane_ward', 'sanctuary_pulse'],
    supports: ['mp_saver', 'tactician_poise'],
  },
  corvus: {
    activeNodes: [
      { id: 'astral_siphon', cost: 25, reqLevel: 4, tier: 'Tier I' },
      { id: 'storm_sigil', cost: 40, reqLevel: 6, tier: 'Tier II' },
    ],
    reactions: ['arcane_ward'],
    supports: ['mp_saver', 'keen_sight', 'tactician_poise'],
  },
  vaan: {
    activeNodes: [
      { id: 'quickstep_slash', cost: 25, reqLevel: 3, tier: 'Tier I' },
      { id: 'sky_plunder', cost: 40, reqLevel: 5, tier: 'Tier II' },
    ],
    reactions: ['counter_strike', 'wind_step', 'wild_draw'],
    supports: ['vampiric_edge', 'swift_stride'],
  },
  dorian: {
    activeNodes: [
      { id: 'wild_joker', cost: 25, reqLevel: 4, tier: 'Tier I' },
      { id: 'stacked_deck', cost: 40, reqLevel: 6, tier: 'Tier II' },
    ],
    reactions: ['wind_step', 'arcane_ward', 'wild_draw'],
    supports: ['high_ground_mastery', 'mp_saver', 'keen_sight'],
  },
});

// =========================================================================
// SQUAD CAPTAIN AURAS (Select 1 deployed hero as Captain before battle!)
// =========================================================================
export const CAPTAIN_AURAS = Object.freeze({
  tala: {
    id: 'aura_gale_vanguard',
    name: 'Gale Vanguard',
    icon: '🦅',
    summary: 'All heroes open with +15 CT and deal +10% extra High Ground damage.',
    startCt: 15,
    highGroundBonus: 0.1,
  },
  kaelen: {
    id: 'aura_corsair_luck',
    name: 'Corsair’s Fortune',
    icon: '🎲',
    summary: 'All heroes gain +10% CRIT chance and +15% bonus battle Gold.',
    critBonus: 10,
    goldMult: 1.15,
  },
  astrid: {
    id: 'aura_rose_formation',
    name: 'Golden Rose Wall',
    icon: '🌹',
    summary: 'All heroes gain +2 DEF, +2 RES, and +10 Max HP for the entire battle.',
    statBonus: { def: 2, res: 2, maxHp: 10 },
  },
  lucian: {
    id: 'aura_dragoon_doctrine',
    name: 'Sky-Dive Doctrine',
    icon: '🔱',
    summary: 'All heroes gain +1 JMP and ignore 10% of enemy DEF & RES.',
    statBonus: { jmp: 1 },
    pierceBonus: 0.1,
  },
  elowen: {
    id: 'aura_lantern_sanctuary',
    name: 'Lantern Sanctuary',
    icon: '🏮',
    summary: 'All heroes regenerate +4 HP and +2 extra MP at the start of every turn.',
    turnHpRegen: 4,
    turnMpRegen: 2,
  },
  corvus: {
    id: 'aura_astral_convergence',
    name: 'Astral Convergence',
    icon: '✨',
    summary: 'All MP skills deal +10% damage and build +25% faster Valor.',
    skillDmgBonus: 0.1,
    valorMult: 1.25,
  },
  vaan: {
    id: 'aura_sky_plunder',
    name: 'Sky-Pirate Plunder',
    icon: '💰',
    summary: 'All heroes gain +1 SPD and pilfer +6 Gold on every attack!',
    statBonus: { spd: 1 },
    hitGold: 6,
  },
  dorian: {
    id: 'aura_full_house',
    name: 'Full House Gambit',
    icon: '🃏',
    summary: 'All heroes gain +1 SPD and +8% CRIT, and start with +25 Valor!',
    statBonus: { spd: 1 },
    critBonus: 8,
    startValor: 25,
  },
});

// =========================================================================
// SKILL RANK SCALING & SUPPORT ADJUSTMENTS (Pure Helpers)
// =========================================================================
export function getRankedSkill(baseSkill, rank = 1, { supportId = null } = {}) {
  if (!baseSkill) return null;
  const r = Math.min(MAX_SKILL_RANK, Math.max(1, Number(rank) || 1));
  let mpCost = baseSkill.mpCost;
  let power = baseSkill.power;
  let maxRange = baseSkill.maxRange;
  let bonusCrit = baseSkill.bonusCrit || 0;
  let pierceDef = baseSkill.pierceDef || 0;
  let delayCt = baseSkill.delayCt || 0;

  if (r >= 2) {
    power = Number((power * 1.1).toFixed(3));
    if (mpCost > 0) mpCost = Math.max(6, mpCost - 2);
    if (baseSkill.target === 'enemy') bonusCrit += 5;
    if (delayCt > 0) delayCt += 8;
  }
  if (r >= 3) {
    power = Number((baseSkill.power * 1.22).toFixed(3));
    if (mpCost > 0) mpCost = Math.max(6, baseSkill.mpCost - 4);
    if (baseSkill.target === 'enemy') bonusCrit += 5;
    if (baseSkill.maxRange >= 2 && baseSkill.maxRange < 5 && !baseSkill.linePierce) maxRange += 1;
    else if (baseSkill.target === 'enemy') pierceDef = Math.min(0.6, pierceDef + 0.1);
  }

  if (supportId === 'mp_saver' && mpCost > 0) {
    mpCost = Math.max(4, Math.floor(mpCost * 0.75));
  }
  if (supportId === 'keen_sight' && !baseSkill.aoe && !baseSkill.linePierce && maxRange >= 2 && maxRange < 5) {
    maxRange += 1;
  }

  return {
    ...baseSkill,
    rank: r,
    mpCost,
    power,
    maxRange,
    ...(bonusCrit ? { bonusCrit } : {}),
    ...(pierceDef ? { pierceDef } : {}),
    ...(delayCt ? { delayCt } : {}),
  };
}

export const RANK_ROMAN = Object.freeze({ 1: 'I', 2: 'II', 3: 'III' });
