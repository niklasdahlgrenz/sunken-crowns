// Sunken Crowns — Open-World Sky-Archipelago Cities, NPCs, Shops, Quests, Secrets, World Events & Achievements

import { CHAPTERS } from './chapters.js';
import { CONTRACTS, getCityContracts } from './contracts.js';
import { ITEMS } from './items.js';
import { getAllTownsfolk } from './townsfolk.js';
import { TRIAD_CARDS, TRIAD_CARD_ORDER, TRIAD_CHALLENGERS, TRIAD_TOURNAMENTS } from './triad.js';
import { VOYAGE_FEATS } from './voyage/feats.js';

export const REPUTATION_RANKS = [
  { rank: 1, minRep: 0, title: 'Sky-Wanderer', perk: 'Begin your journey in Banaue Aerie.' },
  { rank: 2, minRep: 45, title: 'Aerie Scout', perk: 'Unlocks Banaue Forge & expanded curio cards.' },
  { rank: 3, minRep: 110, title: 'Silver Tactician', perk: 'Unlocks the Card-Mod Forge & rare stock.' },
  { rank: 4, minRep: 200, title: 'Solis Card Shark', perk: 'Unlocks Observatory Invitational & specialty relics.' },
  { rank: 5, minRep: 340, title: 'Sky-Marshal', perk: 'Whispers reveal the hidden isle of Mist-Hollow.' },
  { rank: 6, minRep: 520, title: 'Sovereign Grandmaster', perk: 'Legend of every tavern & citadel across the skies.' },
];

export function getReputationRank(rep = 0) {
  let current = REPUTATION_RANKS[0];
  let next = REPUTATION_RANKS[1];
  for (let i = 0; i < REPUTATION_RANKS.length; i++) {
    if (rep >= REPUTATION_RANKS[i].minRep) {
      current = REPUTATION_RANKS[i];
      next = REPUTATION_RANKS[i + 1] || null;
    }
  }
  return { current, next };
}

/** '+90 G · +35 Rep · +1 Shard · Haribon card': every reward a quest, feat or secret pays, in one line. */
export function formatRewards({ gold, rep, shards, card, item }) {
  return [
    gold && `+${gold} G`,
    rep && `+${rep} Rep`,
    shards && `+${shards} ${shards === 1 ? 'Shard' : 'Shards'}`,
    card && `${TRIAD_CARDS[card].name} card`,
    item && ITEMS[item].name,
  ]
    .filter(Boolean)
    .join(' · ');
}

// =========================================================================
// SHOPS ACROSS THE ARCHIPELAGO (Card · Equipment · Specialty · Secret)
// =========================================================================
export const WORLD_SHOPS = {
  mina_curios: {
    id: 'mina_curios',
    cityId: 'banaue_aerie',
    name: 'Mina’s Curio & Card Stall',
    kind: 'card',
    kindLabel: 'Card Shop',
    keeper: 'Mina',
    spriteKey: 'mina',
    greeting: '“Fresh hand-painted Triad cards from travelers passing the arch! Build a stronger hand before challenging Kaelen.”',
    packs: [
      { id: 'aerie_pack', minRep: 0 },
      { id: 'solis_pack', minRep: 140 },
    ],
    cards: [
      { id: 'crimson_lancer', minRep: 0 },
      { id: 'imperial_archer', minRep: 0 },
      { id: 'cloud_koi', minRep: 0 },
      { id: 'sky_poacher', minRep: 30 },
      { id: 'haribon', minRep: 45 },
      { id: 'banaue_arch', minRep: 45 },
      { id: 'tala_card', minRep: 200 },
      { id: 'haribon_matriarch', minRep: 340 },
    ],
    items: [],
  },
  aerie_forge: {
    id: 'aerie_forge',
    cityId: 'banaue_aerie',
    name: 'Banaue Village Smithy',
    kind: 'equipment',
    kindLabel: 'Equipment Shop',
    keeper: 'Smith Gardo',
    spriteKey: 'smith_gardo',
    greeting: '“Imperial spears at our border? Take real highland iron—that worn scouting knife won’t cut plate.”',
    items: [
      { id: 'iron_kampilan', minRep: 0 },
      { id: 'flintlock_saber', minRep: 0 },
      { id: 'sky_scout_tunic', minRep: 0 },
      { id: 'highland_chainmail', minRep: 0 },
      { id: 'vanguard_halfplate', minRep: 45 },
      { id: 'wolf_fur_coat', minRep: 45 },
      { id: 'hawk_feather_charm', minRep: 45 },
      { id: 'wind_kampilan', minRep: 110 },
    ],
    cards: [],
    packs: [],
    hasUpgradeAnvil: false,
  },
  sable_cards: {
    id: 'sable_cards',
    cityId: 'port_solis',
    name: 'Sable’s Card Emporium',
    kind: 'card',
    kindLabel: 'Card Shop',
    keeper: 'Sable',
    spriteKey: 'sable',
    greeting: '“Welcome to Port Solis’s finest Triad vault! Rare singles, Collector Packs, and regional Same-rule tips.”',
    packs: [
      { id: 'aerie_pack', minRep: 0 },
      { id: 'solis_pack', minRep: 0 },
      { id: 'observatory_pack', minRep: 240 },
    ],
    cards: [
      { id: 'synod_mage', minRep: 0 },
      { id: 'solis_skiff', minRep: 0 },
      { id: 'harbor_lighthouse', minRep: 0 },
      { id: 'ember_brazier', minRep: 60 },
      { id: 'dock_reaver', minRep: 60 },
      { id: 'dusk_owl', minRep: 80 },
      { id: 'golden_rose_crest', minRep: 140 },
      { id: 'kaelen_card', minRep: 160 },
      { id: 'astrid_card', minRep: 180 },
    ],
    items: [],
  },
  solis_foundry: {
    id: 'solis_foundry',
    cityId: 'port_solis',
    name: 'Port Solis Foundry & Anvil',
    kind: 'equipment',
    kindLabel: 'Equipment & Upgrades',
    keeper: 'Master Forger Ren',
    spriteKey: 'forger_ren',
    greeting: '“Finest maritime steel in the sky-lanes—and bring Sky-Shards to my Anvil to reinforce your weapons up to +3!”',
    items: [
      { id: 'wind_kampilan', minRep: 0 },
      { id: 'crimson_trigger', minRep: 0 },
      { id: 'rose_greatsword', minRep: 0 },
      { id: 'gale_ranger_jerkin', minRep: 0 },
      { id: 'highland_chainmail', minRep: 0 },
      { id: 'rose_plate_mail', minRep: 0 },
      { id: 'harbor_brigandine', minRep: 0 },
      { id: 'sanctuary_cloak', minRep: 0 },
      { id: 'tempest_gunblade', minRep: 200 },
    ],
    cards: [],
    packs: [],
    hasUpgradeAnvil: true,
  },
  lysa_specialty: {
    id: 'lysa_specialty',
    cityId: 'port_solis',
    name: 'Apothecary Lysa’s Curios',
    kind: 'specialty',
    kindLabel: 'Specialty Shop',
    keeper: 'Lysa',
    spriteKey: 'lysa',
    greeting: '“Rare tactical charms, gale-woven boots, and curios you won’t find at any ordinary armory.”',
    items: [
      { id: 'aegis_signet', minRep: 0 },
      { id: 'eagle_eye_monocle', minRep: 0 },
      { id: 'gamblers_dice', minRep: 90 },
      { id: 'sky_scout_boots', minRep: 140 },
    ],
    cards: [
      { id: 'watchtower_anchor', minRep: 0 },
    ],
    packs: [],
  },
  shadow_broker: {
    id: 'shadow_broker',
    cityId: 'port_solis',
    name: 'The Shadow Broker’s Cellar',
    kind: 'secret',
    kindLabel: 'Secret Merchant',
    keeper: 'The Shadow Broker',
    spriteKey: 'shadow_broker',
    greeting: '“‘North Wind Pays,’ eh? Keep your voice low. Everything here fell off an Imperial frigate—including charts to Mist-Hollow.”',
    specialKeyItem: {
      id: 'mist_hollow_chart',
      name: 'Smuggler’s Mist-Hollow Chart',
      price: 420,
      desc: 'Unveils the secret 5th floating island—Mist-Hollow Shrine—on your Sky-Archipelago World Map!',
    },
    items: [
      { id: 'shadow_broker_cloak', minRep: 0 },
      { id: 'sky_scout_boots', minRep: 0 },
      { id: 'tempest_gunblade', minRep: 0 },
      { id: 'rabanastre_vest', minRep: 0 },
    ],
    cards: [
      { id: 'smuggler_compass', minRep: 100 },
      { id: 'dorian_ace', minRep: 240 },
    ],
    packs: [
      { id: 'observatory_pack', minRep: 240 },
    ],
  },
  watchtower_qm: {
    id: 'watchtower_qm',
    cityId: 'watchtower_outpost',
    name: 'Cliffside Quartermaster',
    kind: 'specialty',
    kindLabel: 'Specialty Armory',
    keeper: 'Quartermaster Hal',
    spriteKey: 'qm_hal',
    greeting: '“Since you broke Malrik’s siege, the Dragoon caches are yours to draw from—plus an anvil for field repairs.”',
    items: [
      { id: 'dragon_talon_lance', minRep: 0 },
      { id: 'sun_chalice_staff', minRep: 0 },
      { id: 'dragonscale_cuirass', minRep: 0 },
      { id: 'amber_focus_ring', minRep: 0 },
    ],
    cards: [
      { id: 'ember_brazier', minRep: 0 },
      { id: 'dusk_owl', minRep: 0 },
      { id: 'captain_varo', minRep: 0 },
      { id: 'warden_malrik', minRep: 180 },
      { id: 'lucian_card', minRep: 220 },
    ],
    packs: [{ id: 'solis_pack', minRep: 0 }],
    hasUpgradeAnvil: true,
  },
  astral_boutique: {
    id: 'astral_boutique',
    cityId: 'observatory_quarter',
    name: 'Astral Curiosity Boutique',
    kind: 'specialty',
    kindLabel: 'High-Tier Salon Shop',
    keeper: 'Curator Vesper',
    spriteKey: 'vesper',
    greeting: '“Observatory relics, Star-Woven vestments, and our prized Astral Booster Packs for Circle challengers.”',
    items: [
      { id: 'constellation_mantle', minRep: 0 },
      { id: 'mistglass_staff', minRep: 0 },
      { id: 'sovereign_sunplate', minRep: 180 },
      { id: 'chrono_pocketwatch', minRep: 0 },
      { id: 'starlight_kampilan', minRep: 220 },
      { id: 'ash_sovereign_staff', minRep: 220 },
    ],
    cards: [
      { id: 'lion_templar', minRep: 0 },
      { id: 'elowen_card', minRep: 180 },
      { id: 'corsair_flagship', minRep: 200 },
      { id: 'corvus_card', minRep: 240 },
      { id: 'morning_star_relic', minRep: 340 },
    ],
    packs: [{ id: 'observatory_pack', minRep: 0 }],
    hasUpgradeAnvil: true,
  },
  veiled_archivist: {
    id: 'veiled_archivist',
    cityId: 'mist_hollow',
    name: 'The Veiled Archivist',
    kind: 'secret',
    kindLabel: 'Mythic Secret Merchant',
    keeper: 'Veiled Archivist',
    spriteKey: 'veiled_archivist',
    greeting: '“Few find Mist-Hollow. Take only what your coin and courage can bear.”',
    items: [
      { id: 'starlight_kampilan', minRep: 0 },
      { id: 'ash_sovereign_staff', minRep: 0 },
      { id: 'tideweave_robe', minRep: 0 },
      { id: 'astral_crown_signet', minRep: 0 },
      { id: 'first_falconer_crown', minRep: 340 },
    ],
    cards: [
      { id: 'mist_arcanist_card', minRep: 0 },
      { id: 'morning_star_relic', minRep: 240 },
      { id: 'prince_alaric_card', minRep: 300 },
      { id: 'vaan_card', minRep: 340 },
    ],
    packs: [{ id: 'observatory_pack', minRep: 0 }],
    hasUpgradeAnvil: true,
  },
  stormwall_foundry: {
    id: 'stormwall_foundry',
    cityId: 'stormwall_bastion',
    name: 'Stormwall Rune-Forge & Anvil',
    kind: 'equipment',
    kindLabel: 'Forge · Runes · Gear',
    keeper: 'Forge-Master Orin',
    spriteKey: 'orin',
    greeting: '“Welcome to the hottest anvil east of Aurelia! Storm-quenched blades, heavy plate, Triad decks, and full +3 tempering.”',
    items: [
      { id: 'gilded_triad_deck', minRep: 0 },
      { id: 'astral_tarot_deck', minRep: 180 },
      { id: 'stormwall_kampilan', minRep: 0 },
      { id: 'stormwall_coat', minRep: 0 },
      { id: 'wind_shaper_mantle', minRep: 150 },
      { id: 'tempest_scale_mail', minRep: 0 },
      { id: 'storm_aegis_plate', minRep: 150 },
      { id: 'gale_turbine_ring', minRep: 0 },
      { id: 'valor_medal', minRep: 0 },
    ],
    cards: [],
    packs: [],
    hasUpgradeAnvil: true,
  },
  stormwall_armory: {
    id: 'stormwall_armory',
    cityId: 'stormwall_bastion',
    name: 'Archon’s Reliquary & Card Salon',
    kind: 'specialty',
    kindLabel: 'Act II Specialty & Cards',
    keeper: 'Lady Rhea',
    spriteKey: 'rhea',
    greeting: '“Eastern Wall relics, Vault vestments, and Stormwall Sovereign Packs for challengers brave enough for the Grand Cup.”',
    items: [
      { id: 'sky_vault_vestments', minRep: 0 },
      { id: 'valerius_halberd', minRep: 200 },
      { id: 'vespera_codex_staff', minRep: 200 },
      { id: 'archon_thunder_crest', minRep: 240 },
      { id: 'vespera_eclipse_veil', minRep: 240 },
    ],
    cards: [
      { id: 'tempest_harpy_card', minRep: 0 },
      { id: 'imperial_sapper_card', minRep: 0 },
      { id: 'sky_alchemist_card', minRep: 0 },
      { id: 'chrono_monk_card', minRep: 0 },
      { id: 'anchor_golem_card', minRep: 110 },
      { id: 'storm_forge_captain_card', minRep: 110 },
      { id: 'aether_valkyrie_card', minRep: 200 },
      { id: 'stormwall_turbine_card', minRep: 240 },
      { id: 'sky_vault_gate_card', minRep: 240 },
    ],
    packs: [{ id: 'stormwall_pack', minRep: 0 }],
    hasUpgradeAnvil: false,
  },
};

// =========================================================================
// MAIN STORY QUESTS & SIDE QUESTS
// =========================================================================
const BOSS_CONTRACTS = ['ctr_reyna', 'ctr_hadrik', 'ctr_endless_night', 'ctr_lion_oath'];
const CAPTAINS = ['reyna_table', 'hadrik_table', 'aldric_table', 'ysolde_table'];
const TOWNSFOLK_TO_MEET = 12;

/**
 * Whoever plays a hand with Astrid or Dorian hears of the Watchtower over the cards. Winning is not asked for: the
 * story must not wait for a match that a starter deck cannot win.
 */
const hasHeardOfWatchtower = ({ triad }) =>
  ['astrid_table', 'dorian_rival_1'].some((id) => triad.playedChallengers.includes(id));

const countVeteranContracts = (camp) => CONTRACTS.filter((c) => camp.getContractRecord(c.id).veteranClears > 0).length;
const countSecondSecrets = (camp) =>
  WORLD_CITIES.flatMap((city) => city.extraSecrets).filter((s) => camp.world.discoveredSecrets.includes(s.id)).length;

/**
 * A quest with `startsWhen(camp)` enters the log by itself as soon as that holds; the others are given by the spot
 * that carries their id as `questId`. `checkComplete(camp)` decides when an active quest pays its `rewards`.
 */
export const QUESTS = {
  // === MAIN STORY QUESTS ===
  mq_first_steps: {
    id: 'mq_first_steps',
    kind: 'main',
    title: 'Wings Over Banaue',
    cityId: 'banaue_aerie',
    summary: 'Speak with Kaelen in Aerie Square and win your first Aerie Triad match (against Old Tomas or Kaelen) to earn supplies & unlock the Banaue Smithy.',
    objectiveText: 'Recruit Kaelen & win 1 Triad match in Banaue Aerie',
    rewards: { gold: 65, rep: 35, shards: 1, card: 'haribon' },
    checkComplete: (camp) => camp.unlockedHeroes.includes('kaelen') && camp.triad.wins >= 1,
  },
  mq_bridge_liberation: {
    id: 'mq_bridge_liberation',
    kind: 'main',
    title: 'Break the Border Blockade',
    cityId: 'banaue_aerie',
    summary: 'March to the South Arch Bridge and defeat Captain Varo (Chapter I) to recruit Astrid and reopen the Sky-Ferry to Port Solis.',
    objectiveText: 'Clear Chapter I: Bridge of the Sunken Anchor',
    rewards: { gold: 85, rep: 50, shards: 1 },
    startsWhen: (camp) => camp.world.completedQuests.includes('mq_first_steps'),
    checkComplete: (camp) => camp.completedChapters.includes(1),
  },
  mq_solis_leads: {
    id: 'mq_solis_leads',
    kind: 'main',
    title: 'Whispers in Port Solis',
    cityId: 'port_solis',
    summary: 'Explore Port Solis! Play a hand of Triad with Astrid or Rival Dorian. Win or lose, the talk over the cards tells you where Imperial inquisitors are draining the next Sky-Anchor.',
    objectiveText: 'Play Triad with Astrid or Dorian in Port Solis, win or lose',
    rewards: { gold: 105, rep: 55, shards: 1 },
    startsWhen: (camp) => camp.completedChapters.includes(1),
    checkComplete: hasHeardOfWatchtower,
  },
  mq_watchtower_siege: {
    id: 'mq_watchtower_siege',
    kind: 'main',
    title: 'Shatter the Watchtower Siege',
    cityId: 'watchtower_outpost',
    summary: 'Travel to the Weeping Watchtower, rally Lucian and Elowen, and defeat Warden Malrik (Chapter II) to unlock the Observatory Quarter.',
    objectiveText: 'Clear Chapter II: The Weeping Watchtower',
    rewards: { gold: 135, rep: 70, shards: 2 },
    startsWhen: (camp) =>
      camp.world.completedQuests.includes('mq_solis_leads') || camp.world.currentCityId === 'watchtower_outpost',
    checkComplete: (camp) => camp.completedChapters.includes(2),
  },
  mq_observatory_summit: {
    id: 'mq_observatory_summit',
    kind: 'main',
    title: 'Crown of the Fallen Sky',
    cityId: 'observatory_quarter',
    summary: 'Speak with Corvus in the Observatory Quarter and ascend the Grand Citadel Stairs to defeat Prince Alaric Aurelius (Chapter III).',
    objectiveText: 'Clear Chapter III: Citadel of the Sun-Crowned',
    rewards: { gold: 240, rep: 120, shards: 3, card: 'tala_card' },
    startsWhen: (camp) => camp.completedChapters.includes(2),
    checkComplete: (camp) => camp.completedChapters.includes(3),
  },
  mq_drowned_crown: {
    id: 'mq_drowned_crown',
    kind: 'main',
    title: 'The Crown Beneath the Shrine',
    cityId: 'mist_hollow',
    summary: 'Word has come from Mist-Hollow: the Sky-Queen has a favor to ask, and nobody else to ask it of. Take the drowned stair beneath her shrine and bring Queen Ysolde home!',
    objectiveText: 'Clear Chapter IV: The Drowned Crown in Mist-Hollow',
    rewards: { gold: 360, rep: 150, shards: 4 },
    startsWhen: (camp) => camp.isChapterUnlocked(7),
    checkComplete: (camp) => camp.completedChapters.includes(7),
  },
  mq_lantern_feast: {
    id: 'mq_lantern_feast',
    kind: 'main',
    title: 'The Feast of Lanterns',
    cityId: 'banaue_aerie',
    summary: 'Banaue has lit every lantern it owns, and the whole archipelago is coming to supper. Take your seat under the wind-bells and win the Sunken Crown Championship!',
    objectiveText: 'Win the Sunken Crown Championship in Banaue Aerie',
    rewards: { gold: 440, rep: 180, shards: 4 },
    startsWhen: (camp) => camp.completedChapters.includes(7),
    checkComplete: (camp) => camp.world.tournamentsWon.includes('sunken_crown_championship'),
  },

  // === SIDE QUESTS (Exploration, Rivals, Secret Merchants & Collectibles!) ===
  sq_wind_bell: {
    id: 'sq_wind_bell',
    kind: 'side',
    title: 'Secrets of the Wind-Bell',
    cityId: 'banaue_aerie',
    summary: 'Old Tomas mentioned something glinting near Banaue’s cliffside alcove. Inspect the shimmering spot in Banaue Aerie and beat Elder Mateo in Same-rule Triad.',
    objectiveText: 'Inspect Wind-Bell Alcove & defeat Elder Mateo in Triad',
    rewards: { gold: 95, rep: 45, shards: 1, card: 'banaue_arch' },
    checkComplete: (camp) =>
      camp.world.discoveredSecrets.includes('secret_wind_bell') &&
      camp.triad.beatenChallengers.includes('elder_mateo'),
  },
  sq_smuggler_alley: {
    id: 'sq_smuggler_alley',
    kind: 'side',
    title: 'North Wind Pays',
    cityId: 'port_solis',
    summary: 'Search the hidden dockside crates in Port Solis to meet Vex the Smuggler, then defeat him in Same + Plus Triad to unlock the Shadow Broker’s Secret Shop!',
    objectiveText: 'Find the hidden dockside alley & beat Vex the Smuggler',
    rewards: { gold: 130, rep: 60, shards: 1, card: 'smuggler_compass' },
    checkComplete: (camp) => camp.triad.beatenChallengers.includes('dock_smuggler'),
  },
  sq_dusk_bloom: {
    id: 'sq_dusk_bloom',
    kind: 'side',
    title: 'Lysa’s Dusk-Bloom Remedy',
    cityId: 'port_solis',
    summary: 'Apothecary Lysa in Port Solis needs Dusk-Bloom petals from the Watchtower cliffs. Defeat Elowen at the Weeping Watchtower to earn a rare bouquet!',
    objectiveText: 'Win a Triad match against Elowen at Weeping Watchtower',
    rewards: { gold: 150, rep: 55, shards: 2, item: 'sky_scout_boots' },
    checkComplete: (camp) => camp.triad.beatenChallengers.includes('elowen_table'),
  },
  sq_rival_arc: {
    id: 'sq_rival_arc',
    kind: 'side',
    title: 'Rivalry of the Cards',
    cityId: 'port_solis',
    summary: 'Beat brash prodigy Dorian Hale in Port Solis, then face his rebuilt deck at the Observatory Starlight Salon!',
    objectiveText: 'Defeat Dorian in both Port Solis and Observatory Quarter',
    rewards: { gold: 210, rep: 90, shards: 2, card: 'dorian_ace' },
    checkComplete: (camp) =>
      camp.triad.beatenChallengers.includes('dorian_rival_1') &&
      camp.triad.beatenChallengers.includes('dorian_rival_2'),
  },
  sq_mist_hollow_legend: {
    id: 'sq_mist_hollow_legend',
    kind: 'side',
    title: 'The Hidden Sky-Queen',
    cityId: 'mist_hollow',
    summary: 'Unlock the secret floating isle of Mist-Hollow (via the Shadow Broker’s Chart or Sky-Marshal Reputation) and dethrone the legendary Sky-Queen in Triad!',
    objectiveText: 'Discover Mist-Hollow & defeat The Sky-Queen in Triad',
    rewards: { gold: 360, rep: 150, shards: 4, card: 'sky_queen_card' },
    startsWhen: (camp) => camp.world.currentCityId === 'mist_hollow',
    checkComplete: (camp) => camp.triad.beatenChallengers.includes('sky_queen_boss'),
  },
  sq_corsair_bounty: {
    id: 'sq_corsair_bounty',
    kind: 'side',
    title: 'Corsair’s Cove Bounty',
    cityId: 'port_solis',
    summary: 'Privateer Captain Brass has blockaded Port Solis’s outer wooden piers. Board the jetties and clear Bounty I to claim the Harbor Guild reward!',
    objectiveText: 'Clear Bounty I: Corsair’s Cove Ambush in Port Solis',
    rewards: { gold: 115, rep: 55, shards: 1, item: 'eagle_eye_monocle' },
    startsWhen: (camp) => camp.world.currentCityId === 'port_solis',
    checkComplete: (camp) => camp.completedChapters.includes(4),
  },
  sq_first_falconer_trial: {
    id: 'sq_first_falconer_trial',
    kind: 'side',
    title: 'Trial of the First Falconer',
    cityId: 'mist_hollow',
    summary: 'At the misty summit of Mist-Hollow Shrine awaits the spectral echo of Banaue’s First Falconer. Conquer the Mythic Trial battle to prove Tala’s mastery!',
    objectiveText: 'Clear the Mythic Trial in Mist-Hollow Shrine',
    rewards: { gold: 420, rep: 180, shards: 4, card: 'first_falconer_card' },
    startsWhen: (camp) => camp.world.currentCityId === 'mist_hollow',
    checkComplete: (camp) => camp.completedChapters.includes(6),
  },
  sq_runaway_kite: {
    id: 'sq_runaway_kite',
    kind: 'side',
    title: 'The Runaway Kite',
    cityId: 'banaue_aerie',
    summary: 'Old Tomas’s granddaughter has lost her red kite, and the wind was blowing toward the falls. Search the edge of the meadow in Banaue before the next gust does!',
    objectiveText: 'Find the red kite near the waterfall in Banaue Aerie',
    rewards: { gold: 45, rep: 20, item: 'wind_bell_charm' },
    checkComplete: (camp) => camp.world.discoveredSecrets.includes('secret_runaway_kite'),
  },
  sq_names_on_the_wind: {
    id: 'sq_names_on_the_wind',
    kind: 'side',
    title: 'Names on the Wind',
    cityId: 'banaue_aerie',
    summary: 'A falconer knows her birds by name, and Elder Mateo thinks that she should know her neighbors, too. Stop for a chat with the people you meet along the way!',
    objectiveText: `Chat with ${TOWNSFOLK_TO_MEET} different townspeople`,
    rewards: { gold: 115, rep: 50, card: 'cloud_koi' },
    startsWhen: (camp) => camp.world.townsfolkMet.length > 0,
    checkComplete: (camp) => camp.world.townsfolkMet.length >= TOWNSFOLK_TO_MEET,
  },
  sq_first_contract: {
    id: 'sq_first_contract',
    kind: 'side',
    title: 'Ink on the Bounty Board',
    cityId: 'banaue_aerie',
    summary: 'A Bounty Board stands in every city, and the ink on its notices is still wet. Pick a contract you like, choose your company and come back with good news!',
    objectiveText: 'Clear any contract from a Bounty Board',
    rewards: { gold: 75, rep: 30, shards: 1 },
    startsWhen: (camp) => CONTRACTS.some((c) => camp.isContractUnlocked(c.id)),
    checkComplete: (camp) => camp.getClearedContractCount() > 0,
  },
  sq_harbor_ledger: {
    id: 'sq_harbor_ledger',
    kind: 'side',
    title: 'Clean Docks, Clear Ledger',
    cityId: 'port_solis',
    summary: 'The harbor master of Port Solis keeps a ledger of unpaid trouble, and you have just made her smile for the first time in years. Clear the rest of her board so that she can close the book!',
    objectiveText: 'Clear every contract in Port Solis',
    rewards: { gold: 200, rep: 70, shards: 2, card: 'harbor_lighthouse' },
    startsWhen: (camp) => camp.isContractCleared('ctr_dock_smugglers'),
    checkComplete: (camp) => getCityContracts('port_solis').every((c) => camp.isContractCleared(c.id)),
  },
  sq_veteran_ink: {
    id: 'sq_veteran_ink',
    kind: 'side',
    title: 'Twice as Stubborn',
    cityId: 'banaue_aerie',
    summary: 'Some trouble comes back, and brings its older brothers. Veteran contracts are harder than the first time around, and pay for every bruise. Show the boards that Banaue does not tire!',
    objectiveText: 'Clear any contract as a veteran contract',
    rewards: { gold: 220, rep: 80, shards: 2 },
    startsWhen: (camp) => camp.getClearedContractCount() >= 3,
    checkComplete: (camp) => countVeteranContracts(camp) > 0,
  },
  sq_rens_masterpiece: {
    id: 'sq_rens_masterpiece',
    kind: 'side',
    title: 'Ren’s Proving Steel',
    cityId: 'port_solis',
    summary: 'Master Forger Ren says that one good blade is luck, and three are a craft. Bring gold and Sky-Shards to any anvil and reinforce three different pieces of gear!',
    objectiveText: 'Reinforce 3 different weapons or armors to +2',
    rewards: { gold: 165, rep: 60, shards: 2 },
    checkComplete: (camp) => Object.values(camp.world.itemUpgrades).filter((lvl) => lvl >= 2).length >= 3,
  },
  sq_second_look: {
    id: 'sq_second_look',
    kind: 'side',
    title: 'Off the Painted Path',
    cityId: 'banaue_aerie',
    summary: 'Every city keeps a second secret where nobody bothers to look: at the edge of the falls, behind the forge, under the last stone of a cairn. You have found one. Find them all!',
    objectiveText: 'Find the second secret in all six cities',
    rewards: { gold: 250, rep: 90, shards: 3, card: 'lion_templar' },
    startsWhen: (camp) => countSecondSecrets(camp) > 0,
    checkComplete: (camp) => countSecondSecrets(camp) >= WORLD_CITIES.length,
  },
  sq_endless_night: {
    id: 'sq_endless_night',
    kind: 'side',
    title: 'The Night That Would Not End',
    cityId: 'observatory_quarter',
    summary: 'The great orrery stands still, and the stars above the Observatory stand with it. Find out who is holding midnight in place, and give the city its morning back!',
    objectiveText: 'Clear the contract “The Endless Night” in the Observatory Quarter',
    rewards: { gold: 190, rep: 70, shards: 2, item: 'dawnsinger_crozier' },
    startsWhen: (camp) => camp.isContractUnlocked('ctr_endless_night'),
    checkComplete: (camp) => camp.isContractCleared('ctr_endless_night'),
  },
  sq_four_banners: {
    id: 'sq_four_banners',
    kind: 'side',
    title: 'Four Names in Red Ink',
    cityId: 'watchtower_outpost',
    summary: 'Four notices are written in red ink: a corsair queen, a warlord, a sleepless magister and a knight who will not sit down. One has met you already. Pay a visit to the others!',
    objectiveText: 'Defeat Reyna, Hadrik, Orsolo and Aldric in their contracts',
    rewards: { gold: 340, rep: 120, shards: 3, card: 'haribon_matriarch' },
    startsWhen: (camp) => BOSS_CONTRACTS.some((id) => camp.isContractCleared(id)),
    checkComplete: (camp) => BOSS_CONTRACTS.every((id) => camp.isContractCleared(id)),
  },
  sq_captains_table: {
    id: 'sq_captains_table',
    kind: 'side',
    title: 'Old Foes, New Hands',
    cityId: 'port_solis',
    summary: 'A beaten captain makes fine company. Reyna, Hadrik, Aldric and Ysolde each keep a chair free for you, and each of them plays by a house rule of their own.',
    objectiveText: 'Beat Reyna, Hadrik, Aldric and Ysolde at Triad',
    rewards: { gold: 300, rep: 130, shards: 3 },
    startsWhen: (camp) => TRIAD_CHALLENGERS.some((c) => CAPTAINS.includes(c.id) && c.isUnlocked(camp)),
    checkComplete: (camp) => CAPTAINS.every((id) => camp.triad.beatenChallengers.includes(id)),
  },
  sq_every_notice: {
    id: 'sq_every_notice',
    kind: 'side',
    title: 'No Notice Left Unanswered',
    cityId: 'banaue_aerie',
    summary: 'The Bounty Boards are almost empty, and the clerks have begun to worry about their jobs. Finish every last bounty and contract in the archipelago!',
    objectiveText: 'Clear every bounty and every contract',
    rewards: { gold: 500, rep: 160, shards: 4, item: 'bounty_hunters_badge' },
    startsWhen: (camp) => camp.getClearedContractCount() >= 6,
    checkComplete: (camp) =>
      CHAPTERS.every((c) => !c.isBounty || camp.completedChapters.includes(c.id)) &&
      CONTRACTS.every((c) => camp.isContractCleared(c.id)),
  },
  sq_secret_sky_pirate: {
    id: 'sq_secret_sky_pirate',
    kind: 'side',
    title: 'Stowaway from Rabanastre',
    cityId: 'port_solis',
    summary: 'A mysterious blonde sky-pirate named Vaan was spotted near Port Solis’s piers after the Corsair commotion! Defeat him in Aerie Triad to recruit him as a hidden playable hero.',
    objectiveText: 'Defeat Vaan in Port Solis Triad & invite him to join your company',
    rewards: { gold: 180, rep: 85, shards: 2, card: 'kaelen_card' },
    checkComplete: (camp) => camp.unlockedHeroes.includes('vaan'),
  },

  // === ACT II · STORMWALL BASTION STORY QUESTS ===
  mq_stormwall_siege: {
    id: 'mq_stormwall_siege',
    kind: 'main',
    title: 'Beyond the Eastern Gale',
    cityId: 'stormwall_bastion',
    summary: 'Beyond the eastern gale stands Stormwall Bastion, with the First Sky-Vault hidden beneath its brass turbines. Once Queen Ysolde is home, sail east and face Archon Valerius in Chapter V!',
    objectiveText: 'Travel to Stormwall Bastion & clear Chapter V: Siege of the Stormwall',
    rewards: { gold: 320, rep: 120, shards: 3 },
    startsWhen: (camp) => camp.isChapterUnlocked(8),
    checkComplete: (camp) => camp.completedChapters.includes(8),
  },
  mq_sky_vault: {
    id: 'mq_sky_vault',
    kind: 'main',
    title: 'Key to the First Vault',
    cityId: 'stormwall_bastion',
    summary: 'Archon Valerius has opened the inner bridge toward the First Sky-Vault. Confront High Inquisitor Vespera in Chapter VI before she locks the Archipelago in eternal stasis!',
    objectiveText: 'Clear Chapter VI: Vault of the First Crown',
    rewards: { gold: 400, rep: 140, shards: 4 },
    startsWhen: (camp) => camp.completedChapters.includes(8),
    checkComplete: (camp) => camp.completedChapters.includes(9),
  },
  mq_sovereign_dawn: {
    id: 'mq_sovereign_dawn',
    kind: 'main',
    title: 'Heirs of the Sovereign Dawn',
    cityId: 'stormwall_bastion',
    summary: 'The First Sky-Anchor awakens above Stormwall’s summit. Ascend with your strongest 5-hero vanguard, conquer The Sovereign Core in Chapter VII, and win freedom for all six floating islands!',
    objectiveText: 'Clear Chapter VII: The Sovereign Dawn',
    rewards: { gold: 560, rep: 200, shards: 5 },
    startsWhen: (camp) => camp.completedChapters.includes(9),
    checkComplete: (camp) => camp.completedChapters.includes(10),
  },

  // === 8 LEGENDARY HERO RELIC QUESTS (1 Unique Relic Weapon Art per Hero!) ===
  rq_tala_relic: {
    id: 'rq_tala_relic',
    kind: 'side',
    title: 'Relic: Morning-Star Sovereign',
    cityId: 'stormwall_bastion',
    summary: 'Forge-Master Orin can temper Tala’s ancestral blade into the Legendary Morning-Star Sovereign once she proves herself against Archon Valerius in Chapter V.',
    objectiveText: 'Clear Chapter V: Siege of the Stormwall',
    rewards: { gold: 180, rep: 60, shards: 2, item: 'relic_kampilan_dawn' },
    startsWhen: (camp) => camp.completedChapters.includes(3),
    checkComplete: (camp) => camp.completedChapters.includes(8),
  },
  rq_kaelen_relic: {
    id: 'rq_kaelen_relic',
    kind: 'side',
    title: 'Relic: Stormbreaker Trigger',
    cityId: 'stormwall_bastion',
    summary: 'Kaelen spotted prototype twin-spark gunblade parts on Stormwall’s Bounty Board! Clear Breach at the Anvil Gate to claim his Legendary Trigger-Blade.',
    objectiveText: 'Clear Stormwall Contract: Breach at the Anvil Gate',
    rewards: { gold: 180, rep: 60, shards: 2, item: 'relic_gunblade_storm' },
    startsWhen: (camp) => camp.completedChapters.includes(3) && camp.unlockedHeroes.includes('kaelen'),
    checkComplete: (camp) => camp.isContractCleared('ctr_stormwall_breach'),
  },
  rq_astrid_relic: {
    id: 'rq_astrid_relic',
    kind: 'side',
    title: 'Relic: Aurelia’s True Rose',
    cityId: 'stormwall_bastion',
    summary: 'Inside the First Sky-Vault rests the original Rose-Crest Greatsword of Aurelia’s founders. Break High Inquisitor Vespera’s seal in Chapter VI to claim it for Astrid!',
    objectiveText: 'Clear Chapter VI: Vault of the First Crown',
    rewards: { gold: 200, rep: 65, shards: 2, item: 'relic_sword_rose' },
    startsWhen: (camp) => camp.completedChapters.includes(8) && camp.unlockedHeroes.includes('astrid'),
    checkComplete: (camp) => camp.completedChapters.includes(9),
  },
  rq_lucian_relic: {
    id: 'rq_lucian_relic',
    kind: 'side',
    title: 'Relic: Gale-Wyvern Gungnir',
    cityId: 'stormwall_bastion',
    summary: 'Stormwall’s elite Valkyrie flight holds the legendary Gale-Wyvern Gungnir. Best them in the Wings of the Valkyrie Roost contract to earn Lucian’s ultimate lance!',
    objectiveText: 'Clear Stormwall Contract: Wings of the Valkyrie Roost',
    rewards: { gold: 200, rep: 65, shards: 2, item: 'relic_lance_wyvern' },
    startsWhen: (camp) => camp.isContractCleared('ctr_stormwall_breach') && camp.unlockedHeroes.includes('lucian'),
    checkComplete: (camp) => camp.isContractCleared('ctr_valkyrie_roost'),
  },
  rq_elowen_relic: {
    id: 'rq_elowen_relic',
    kind: 'side',
    title: 'Relic: Lantern of the First Dawn',
    cityId: 'stormwall_bastion',
    summary: 'Recover both hidden Stormwall curios and unseal the First Sky-Vault (Chapter VI) to rekindle the Legendary Lantern of the First Dawn for Elowen!',
    objectiveText: 'Clear Chapter VI & find both secrets in Stormwall Bastion',
    rewards: { gold: 210, rep: 70, shards: 2, item: 'relic_crozier_elowen' },
    startsWhen: (camp) => camp.completedChapters.includes(8) && camp.unlockedHeroes.includes('elowen'),
    checkComplete: (camp) =>
      camp.completedChapters.includes(9) &&
      camp.world.discoveredSecrets.includes('secret_turbine_gear') &&
      camp.world.discoveredSecrets.includes('secret_storm_vane'),
  },
  rq_corvus_relic: {
    id: 'rq_corvus_relic',
    kind: 'side',
    title: 'Relic: Star-Eater Astrolabe',
    cityId: 'stormwall_bastion',
    summary: 'Clear the Runestone Watch contract and conquer Chapter VII: The Sovereign Dawn to assemble the Legendary Star-Eater Astrolabe for Corvus!',
    objectiveText: 'Clear Trial of the Runestone Watch & Chapter VII',
    rewards: { gold: 240, rep: 80, shards: 3, item: 'relic_staff_corvus' },
    startsWhen: (camp) => camp.completedChapters.includes(8) && camp.unlockedHeroes.includes('corvus'),
    checkComplete: (camp) => camp.isContractCleared('ctr_vault_sentinels') && camp.completedChapters.includes(10),
  },
  rq_vaan_relic: {
    id: 'rq_vaan_relic',
    kind: 'side',
    title: 'Relic: Rabanastre Durandal',
    cityId: 'stormwall_bastion',
    summary: 'Vaan heard the Stormwall Grand Cup champion receives an Ivalice-forged relic sword! Recruit Vaan and claim the Stormwall Grand Cup trophy!',
    objectiveText: 'Recruit Vaan & win the Stormwall Grand Cup in Stormwall Bastion',
    rewards: { gold: 220, rep: 75, shards: 2, item: 'relic_blade_vaan' },
    startsWhen: (camp) => camp.unlockedHeroes.includes('vaan') && camp.completedChapters.includes(8),
    checkComplete: (camp) => camp.world.tournamentsWon.includes('stormwall_grand_cup'),
  },
  rq_dorian_relic: {
    id: 'rq_dorian_relic',
    kind: 'side',
    title: 'Relic: Sovereign Arcana Deck',
    cityId: 'stormwall_bastion',
    summary: 'Once Dorian Hale joins your company, defeat Archon Valerius or High Inquisitor Vespera at Stormwall Triple Triad to unlock the Legendary Sovereign Arcana Deck!',
    objectiveText: 'Recruit Dorian & beat Valerius or Vespera in Stormwall Triad',
    rewards: { gold: 220, rep: 75, shards: 2, item: 'relic_deck_dorian' },
    startsWhen: (camp) => camp.unlockedHeroes.includes('dorian') && camp.completedChapters.includes(8),
    checkComplete: (camp) =>
      camp.triad.beatenChallengers.includes('valerius_table') ||
      camp.triad.beatenChallengers.includes('vespera_table'),
  },
};

// =========================================================================
// 5 EXPLORABLE CITIES / LOCATIONS ON THE SKY-ARCHIPELAGO OVERWORLD
// =========================================================================
export const WORLD_CITIES = [
  {
    id: 'banaue_aerie',
    name: 'Banaue Aerie',
    subtitle: 'Sunlit Terraced Mountain Village',
    regionRules: 'Basic Capture (Same with Elder Mateo)',
    mapPos: { x: 18, y: 66 }, // % coordinates on interactive overworld SVG
    theme: 'morning',
    skyGradient: 'linear-gradient(180deg, #3c8ed6 0%, #86ccf5 52%, #e8f2d8 100%)',
    description: 'Tala’s terraced cliffside homeland, suspended above emerald clouds. Quiet timber stalls, wind-bells, and the contested South Arch Bridge.',
    unlockHint: 'Starting Village',
    isUnlocked: () => true,
    secretSpot: {
      id: 'secret_wind_bell',
      name: 'Wind-Bell Alcove',
      x: 13,
      y: 47,
      hint: 'Something glints behind the hanging brass wind-bells…',
      discoveryTitle: 'Hidden Pouch & Sky-Whisper!',
      discoveryText: 'Tucked inside a hollowed cedar wind-bell you uncover a scout’s emergency purse, a humming Sky-Shard, and a faded sketch of a misty shrine beyond the clouds!',
      rewards: { gold: 55, shards: 1, rep: 15 },
    },
    extraSecrets: [
      {
        id: 'secret_runaway_kite',
        name: 'Edge of the Falls',
        x: 72.5,
        y: 69.5,
        hint: 'A scrap of red silk snaps in the wind where the meadow meets the falls…',
        discoveryTitle: 'The Runaway Kite!',
        discoveryText: 'It is Amihan’s red kite, soaked but whole. A purse and a note are tied to its tail: “Finder’s fee. Please don’t tell Elder Mateo how close I stood to the edge.”',
        rewards: { gold: 40, rep: 15 },
      },
    ],
    spots: [
      {
        id: 'spot_board_banaue',
        kind: 'board',
        name: 'Bounty Board',
        role: 'Optional Battles',
        x: 51,
        y: 72.5,
      },
      {
        id: 'spot_kaelen',
        kind: 'npc',
        name: 'Kaelen Vance',
        role: 'Sky-Corsair',
        spriteKey: 'kaelen',
        x: 45.5,
        y: 61.5,
        challengerId: 'kaelen_camp',
        questId: 'mq_first_steps',
        recruitHeroId: 'kaelen',
        getDialogue: (camp) => {
          if (!camp.unlockedHeroes.includes('kaelen')) {
            return '“Morning, Tala! Imperial lancers just marched onto the South Bridge. Grab your knife—I’m coming with you! Care for a quick Triad warm-up first?”';
          }
          if (!camp.completedChapters.includes(1)) {
            return '“I’ve got your flank whenever you’re ready for the South Bridge! Or deal the cards if you want my lucky feather charm.”';
          }
          if (!camp.completedChapters.includes(3)) {
            return '“Port Solis and the outer Sky-Anchors are buzzing about us, boss! Ready to see what’s waiting beyond the clouds?”';
          }
          if (camp.completedChapters.includes(7)) {
            return '“New islands, a feast, and nobody is shooting at us. I don’t trust it, boss. Deal me in anyway.”';
          }
          return '“From a worn knife in Banaue to toppling the Sun-Crowned… not bad, boss. Still up for a card rematch?”';
        },
      },
      {
        id: 'spot_tomas',
        kind: 'npc',
        name: 'Old Tomas',
        role: 'Triad Mentor',
        spriteKey: 'old_tomas',
        x: 24,
        y: 74,
        challengerId: 'tomas_fisher',
        questId: 'sq_runaway_kite',
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('tomas_fisher')) {
            return '“Humble 5-card starter deck, eh? Play an old fisherman first—higher touching numbers flip cards! Win, and take one of mine.”';
          }
          if (!camp.world.discoveredSecrets.includes('secret_wind_bell')) {
            return '“Nice game, Tala! By the way… I saw something glinting over by the left Wind-Bell Alcove this morning. Give it a look!”';
          }
          if (!camp.world.discoveredSecrets.includes('secret_runaway_kite')) {
            return '“My granddaughter’s red kite got away from her. It came down somewhere near the falls, and my knees won’t hear of it. Would you look, Tala?”';
          }
          return '“Look at you—collecting cards across the archipelago! Always happy to play a relaxing hand.”';
        },
      },
      {
        id: 'spot_mateo',
        kind: 'npc',
        name: 'Elder Mateo',
        role: 'Aerie Keeper',
        spriteKey: 'elder_mateo',
        x: 18,
        y: 36.8,
        challengerId: 'elder_mateo',
        challengerRequires: (camp) => camp.completedChapters.includes(1) || camp.triad.wins >= 2,
        challengerLockText: 'Win 2 Triad matches or clear the Bridge to challenge Elder Mateo (Same Rule)!',
        questId: 'sq_wind_bell',
        getDialogue: (camp) => {
          if (!camp.completedChapters.includes(1)) {
            return '“Banaue’s Sky-Anchor hums uneasily, Tala. Visit Mina’s Stall, rally Kaelen, and hold the South Arch Bridge!”';
          }
          if (!camp.triad.beatenChallengers.includes('elder_mateo')) {
            return '“You saved our crossing! Before you dive deeper into Port Solis, test your wits against my Same-rule deck.”';
          }
          if (camp.completedChapters.includes(7)) {
            return '“The old songs always spoke of two crowns, child. I took the second one for a slip of the tongue. Come, the lanterns are lit.”';
          }
          return '“The Aerie stands tall thanks to your company. Remember—hidden shrines await those who seek out every card.”';
        },
      },
      {
        id: 'spot_mina',
        kind: 'shop',
        shopId: 'mina_curios',
        name: 'Mina’s Cards',
        role: 'Card Shop',
        x: 42,
        y: 36,
      },
      {
        id: 'spot_aerie_smith',
        kind: 'shop',
        shopId: 'aerie_forge',
        name: 'Banaue Smithy',
        role: 'Equipment Shop',
        x: 55,
        y: 52,
        isUnlocked: (camp) => camp.triad.wins >= 1 || camp.completedChapters.includes(1) || camp.world.reputation >= 45,
        lockText: 'Smith Gardo is finishing repairs. Win 1 Triad match or reach Aerie Scout Rep to open!',
      },
      {
        id: 'spot_bridge_ch1',
        kind: 'battle',
        chapterId: 1,
        name: 'South Arch Bridge',
        role: 'Chapter I Battle',
        x: 66,
        y: 51.5,
        isUnlocked: (camp) => camp.unlockedHeroes.includes('kaelen'),
        lockText: 'Speak with Kaelen in Aerie Square before marching to the South Arch Bridge!',
      },
      {
        id: 'spot_championship',
        kind: 'tournament',
        tournamentId: 'sunken_crown_championship',
        name: 'Crown Championship',
        role: 'Feast of Lanterns',
        spriteKey: 'festival_herald',
        x: 17,
        y: 57,
        isHiddenUntil: (camp) => camp.completedChapters.includes(7),
      },
      {
        id: 'spot_bayani_terrace',
        kind: 'npc',
        name: 'Bayani',
        role: 'Terrace Wind-Reader',
        spriteKey: 'banaue_bayani',
        x: 44,
        y: 82,
        challengerId: 'bayani_terrace',
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('bayani_terrace')) {
            return '“Morning, Tala! I’ve been setting Elemental stones on this terrace table—bring a ★8 Commoner hand and test the mountain wind!”';
          }
          return '“Dalisay says I ought to weed the terrace instead of shuffling cards. One more Elemental match first?”';
        },
      },
    ],
  },

  {
    id: 'port_solis',
    name: 'Port Solis',
    subtitle: 'Sunlit Airship Harbor & Triad Capital',
    regionRules: 'Same + Combo (Back-Alley: Same + Plus)',
    mapPos: { x: 43, y: 58 },
    theme: 'golden',
    skyGradient: 'linear-gradient(180deg, #326fa8 0%, #e0a064 58%, #ffe1a8 100%)',
    description: 'Bustling merchant docks, colorful awnings, blacksmith upgrade anvils, booster-pack parlors, and the famed Gilded Lantern Triad Tavern.',
    unlockHint: 'Clear Chapter I (Bridge of the Sunken Anchor)',
    isUnlocked: (camp) => camp.completedChapters.includes(1),
    secretSpot: {
      id: 'secret_dock_crate',
      name: 'Hidden Dockside Alley',
      x: 67,
      y: 82,
      hint: 'A smugglers’ lantern flickers behind stacked dockside cargo crates…',
      discoveryTitle: 'Back-Alley Triad Den Discovered!',
      discoveryText: 'Slipping behind the timber crates reveals Vex the Smuggler’s illicit card table—and rumors of the Shadow Broker’s secret cellar!',
      rewards: { gold: 75, shards: 1, rep: 20 },
    },
    extraSecrets: [
      {
        id: 'secret_lookout_wall',
        name: 'Lookout Wall',
        x: 73,
        y: 56.6,
        hint: 'Something made of brass catches the evening sun on the low wall behind the forge…',
        discoveryTitle: 'A Captain’s Spyglass!',
        discoveryText: 'Somebody used to watch the harbor from this wall, and left in a hurry. The spyglass still points past the outer piers, at a smudge of gold on the horizon that no chart of Port Solis has a name for.',
        rewards: { gold: 60, rep: 20, item: 'corsair_spyglass' },
      },
    ],
    spots: [
      {
        id: 'spot_board_port',
        kind: 'board',
        name: 'Bounty Board',
        role: 'Optional Battles',
        x: 28,
        y: 59,
      },
      {
        id: 'spot_dorian_1',
        kind: 'npc',
        name: 'Dorian Hale',
        role: 'Rival Prodigy',
        spriteKey: 'dorian',
        x: 31,
        y: 88,
        challengerId: 'dorian_rival_1',
        questId: 'sq_rival_arc',
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('dorian_rival_1')) {
            return '“Heard some mountain girl broke an Imperial bridge blockade. Big deal—Port Solis respects Triple Triad! Think you can handle Same rules?”';
          }
          return '“Still grinning about that fluke win? I’m heading up to the Observatory Starlight Salon. Follow me if you dare!”';
        },
      },
      {
        id: 'spot_juno_tourney',
        kind: 'tournament',
        tournamentId: 'solis_open',
        name: 'Gilded Lantern Cup',
        role: 'Triad Tournament',
        spriteKey: 'juno',
        x: 13.5,
        y: 65.0,
      },
      {
        id: 'spot_solis_inn',
        kind: 'inn',
        interiorId: 'solis_inn',
        name: 'Gilded Lantern Inn',
        role: 'Harbor Inn · Rest',
        x: 19.5,
        y: 56.5,
      },
      {
        id: 'spot_astrid_solis',
        kind: 'npc',
        name: 'Astrid',
        role: 'Rose-Crest Paladin',
        spriteKey: 'astrid',
        x: 58.3,
        y: 58.8,
        challengerId: 'astrid_table',
        questId: 'mq_solis_leads',
        getDialogue: (camp) => {
          if (!hasHeardOfWatchtower(camp)) {
            return '“Scouts report Imperial sails heading toward the Weeping Watchtower! Let’s sharpen our tactics over a Same-rule Triad hand while the airship refuels.”';
          }
          if (!camp.completedChapters.includes(2)) {
            return '“The route to Weeping Watchtower is charted on your World Map! Upgrade your gear at the Foundry before we fly.”';
          }
          return '“Lucian and Elowen fit right into our company. Ready to march toward the Observatory Quarter?”';
        },
      },
      {
        id: 'spot_sable',
        kind: 'shop',
        shopId: 'sable_cards',
        name: 'Sable’s Emporium',
        role: 'Card Shop',
        x: 50,
        y: 53,
      },
      {
        id: 'spot_foundry',
        kind: 'shop',
        shopId: 'solis_foundry',
        name: 'Solis Foundry',
        role: 'Gear & +3 Anvil',
        questId: 'sq_rens_masterpiece',
        x: 65.5,
        y: 57.5,
      },
      {
        id: 'spot_lysa',
        kind: 'shop',
        shopId: 'lysa_specialty',
        name: 'Apothecary Lysa',
        role: 'Specialty Shop',
        questId: 'sq_dusk_bloom',
        x: 34.6,
        y: 42.1,
      },
      {
        id: 'spot_vex',
        kind: 'npc',
        name: 'Vex the Smuggler',
        role: 'Back-Alley Shark',
        spriteKey: 'vex',
        x: 79.5,
        y: 81.8,
        challengerId: 'dock_smuggler',
        questId: 'sq_smuggler_alley',
        isHiddenUntil: (camp) => camp.world.discoveredSecrets.includes('secret_dock_crate'),
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('dock_smuggler')) {
            return '“Snooping behind the harbor crates? Nobody meets the Shadow Broker unless they beat me at Same + Plus Triad!”';
          }
          return '“You earned your pass, Star-Blade. The Shadow Broker’s cellar door is right beside me.”';
        },
      },
      {
        id: 'spot_shadow_broker',
        kind: 'shop',
        shopId: 'shadow_broker',
        name: 'Shadow Broker',
        role: 'Secret Merchant',
        x: 88.3,
        y: 81.5,
        isHiddenUntil: (camp) => camp.triad.beatenChallengers.includes('dock_smuggler'),
      },
      {
        id: 'spot_bounty_corsair',
        kind: 'battle',
        chapterId: 4,
        name: 'Corsair’s Cove',
        role: 'Bounty I · Lv.2',
        x: 82,
        y: 64,
      },
      {
        id: 'spot_reyna',
        kind: 'npc',
        name: 'Captain Reyna',
        role: 'Corsair at Leisure',
        spriteKey: 'captain_reyna',
        x: 5.5,
        y: 68.5,
        challengerId: 'reyna_table',
        isHiddenUntil: (camp) => camp.isContractCleared('ctr_reyna'),
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('reyna_table')) {
            return '“There she is, the falconer who sank my ship! Sit, sit. I kept you a chair, a drink and a very unfair house rule.”';
          }
          return '“Beaten at sea and at the table. If I didn’t like you so much, I would have to be furious. Another hand?”';
        },
      },
      {
        id: 'spot_vaan_secret',
        kind: 'npc',
        name: 'Vaan',
        role: 'Secret Sky-Pirate',
        spriteKey: 'vaan',
        x: 13,
        y: 79.4,
        challengerId: 'vaan_sky_pirate',
        questId: 'sq_secret_sky_pirate',
        recruitHeroId: 'vaan',
        recruitRequires: (camp) => camp.triad.beatenChallengers.includes('vaan_sky_pirate'),
        recruitLockText: 'Beat Vaan in Aerie Triad to recruit him!',
        isHiddenUntil: (camp) =>
          camp.completedChapters.includes(4) ||
          camp.world.discoveredSecrets.includes('secret_dock_crate') ||
          camp.unlockedHeroes.includes('vaan'),
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('vaan_sky_pirate')) {
            return '“Hey—you’re Tala, right? Saw you sweep those privateers! I’m Vaan—got tossed through a sky-rift all the way from Rabanastre. Beat me in Triad and I’ll join your crew!”';
          }
          if (!camp.unlockedHeroes.includes('vaan')) {
            return '“Fair and square—you beat my Ivalice deck! Invite me aboard and I’ll bring my Mythril Blade and Red Spiral to your next battle!”';
          }
          return '“These floating islands beat Rabanastre’s sewers any day! Ready to sail—or deal another round of cards?”';
        },
      },
    ],
  },

  {
    id: 'watchtower_outpost',
    name: 'Weeping Watchtower',
    subtitle: 'Golden-Hour Cliff Garrison & Anchor Shrine',
    regionRules: 'Same · Plus · Elemental',
    mapPos: { x: 65, y: 42 },
    theme: 'dusk',
    skyGradient: 'linear-gradient(180deg, #3c4d84 0%, #ba6e58 55%, #ffd286 100%)',
    description: 'High canyon cliffs split by rushing waterfalls, where exiled Dragoons defend a cracked Sky-Anchor obelisk against Inquisitor Malrik.',
    unlockHint: 'Play Triad with Astrid or Dorian in Port Solis, win or lose',
    isUnlocked: (camp) =>
      camp.completedChapters.includes(1) && (hasHeardOfWatchtower(camp) || camp.completedChapters.includes(2)),
    secretSpot: {
      id: 'secret_obelisk_vault',
      name: 'Cracked Obelisk Rune',
      x: 64,
      y: 26,
      hint: 'Ancient Triad runes pulse inside the glowing Sky-Anchor crystal base…',
      discoveryTitle: 'FF8 Card-Mod Forge Unlocked!',
      discoveryText: 'Touching the Sky-Anchor crystal awakens the ancient art of Card Transmutation! You can now open the Card-Mod Forge to turn duplicate cards into permanent Hero Stat Elixirs or Gold!',
      rewards: { gold: 90, shards: 2, rep: 30, card: 'watchtower_anchor', unlockCardMod: true },
    },
    extraSecrets: [
      {
        id: 'secret_dragoon_cairn',
        name: 'Dragoon’s Cairn',
        x: 5,
        y: 50.5,
        hint: 'Flat stones are stacked at the edge of the west cliff, and the topmost one is warm…',
        discoveryTitle: 'A Dragoon’s Farewell!',
        discoveryText: 'Under the top stone lies a tin of Sky-Shards and a letter: “Whoever climbs this far may spend these. I learned to fall here, and later to fly.” You put the stones back just as they were.',
        rewards: { gold: 80, shards: 2, rep: 25 },
      },
    ],
    spots: [
      {
        id: 'spot_board_watchtower',
        kind: 'board',
        name: 'Bounty Board',
        role: 'Optional Battles',
        x: 13,
        y: 81,
      },
      {
        id: 'spot_ch2_battle',
        kind: 'battle',
        chapterId: 2,
        name: 'Watchtower Gorge',
        role: 'Chapter II Battle',
        x: 50,
        y: 62,
      },
      {
        id: 'spot_lucian',
        kind: 'npc',
        name: 'Lucian',
        role: 'Rogue Sky-Dragoon',
        spriteKey: 'lucian',
        x: 19,
        y: 68.8,
        challengerId: 'lucian_table',
        challengerRequires: (camp) => camp.completedChapters.includes(2),
        challengerLockText: 'Clear Chapter II (Watchtower Gorge) to recruit & challenge Lucian!',
        getDialogue: (camp) => {
          if (!camp.completedChapters.includes(2)) {
            return '“Malrik’s inquisitors are bleeding that obelisk dry. Strike across both bridges—I’ll dive on his heavy guard with you!”';
          }
          return '“The gorge is quiet again. Ready for high-stakes Same + Plus Triad? My Sovereign Mantle’s on the line.”';
        },
      },
      {
        id: 'spot_elowen',
        kind: 'npc',
        name: 'Elowen',
        role: 'White Mage',
        spriteKey: 'elowen',
        x: 30,
        y: 55.5,
        challengerId: 'elowen_table',
        challengerRequires: (camp) => camp.completedChapters.includes(2),
        challengerLockText: 'Clear Chapter II to challenge Elowen & gather Dusk-Bloom herbs!',
        getDialogue: (camp) => {
          if (!camp.completedChapters.includes(2)) {
            return '“Keep close to my lantern in the gorge, Tala! And if you spot glowing runes near the obelisk, inspect them!”';
          }
          return '“Lysa asked for Dusk-Bloom petals? Beat me under Elemental rules and I’ll pack a fresh bundle for Port Solis!”';
        },
      },
      {
        id: 'spot_wt_qm',
        kind: 'shop',
        shopId: 'watchtower_qm',
        name: 'Cliff Quartermaster',
        role: 'Specialty Armory',
        x: 83.5,
        y: 64.5,
        isUnlocked: (camp) => camp.completedChapters.includes(2),
        lockText: 'Liberate the Watchtower (Chapter II) to open the Dragoon supply cache!',
      },
      {
        id: 'spot_bounty_ashen',
        kind: 'battle',
        chapterId: 5,
        name: 'Ashen Ridge Hunt',
        role: 'Bounty II · Lv.5',
        x: 76,
        y: 42,
        isUnlocked: (camp) => camp.completedChapters.includes(2),
        lockText: 'Clear Watchtower Gorge (Chapter II) to unlock the Ashen Ridge Bounty!',
      },
      {
        id: 'spot_hadrik',
        kind: 'npc',
        name: 'Warlord Hadrik',
        role: 'Storm of the Canyon',
        spriteKey: 'hadrik',
        x: 85,
        y: 50,
        challengerId: 'hadrik_table',
        isHiddenUntil: (camp) => camp.isContractCleared('ctr_hadrik'),
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('hadrik_table')) {
            return '“Your Dragoons gave me tea and a chair with a view. Very cunning. Now sit, little eagle, and show me how you fight without the bird.”';
          }
          return '“Twice beaten, and the tea is still hot. I may stay for the winter. Deal!”';
        },
      },
      {
        id: 'spot_brenna_garrison',
        kind: 'npc',
        name: 'Gate Guard Brenna',
        role: 'Outpost Tactician',
        spriteKey: 'brenna',
        x: 64,
        y: 64,
        challengerId: 'brenna_garrison',
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('brenna_garrison')) {
            return '“All quiet on the east plank, Falconer! Warm your hands by the brazier with a ★12 Garrison match—Same and Elemental are live.”';
          }
          return '“Nine watch-fires lit and a sharper deck in my pocket. Ready for another garrison round?”';
        },
      },
    ],
  },

  {
    id: 'observatory_quarter',
    name: 'Observatory Quarter',
    subtitle: 'Starlit Brass Ring of Aurelia',
    regionRules: 'Same · Plus · Elemental · Combo',
    mapPos: { x: 80, y: 26 },
    theme: 'dawn',
    skyGradient: 'linear-gradient(180deg, #1b2854 0%, #4465a6 55%, #d6c3d4 100%)',
    description: 'High-altitude scholar spires, spinning brass astrolabes, the elite Starlight Triad Salon, and the Grand Staircase to Prince Alaric’s throne.',
    unlockHint: 'Clear Chapter II (The Weeping Watchtower)',
    isUnlocked: (camp) => camp.completedChapters.includes(2),
    secretSpot: {
      id: 'secret_astrolabe',
      name: 'Dormant Brass Orrery',
      x: 56,
      y: 68,
      hint: 'A misaligned brass armillary ring hums softly on the balcony…',
      discoveryTitle: 'Observatory Star-Cache Opened!',
      discoveryText: 'Aligning the Morning Star gear unlocks Corvus’s hidden research drawer: +220 Gold, +3 Sky-Shards, and an old star-chart confirming Mist-Hollow’s altitude!',
      rewards: { gold: 220, shards: 3, rep: 40 },
    },
    extraSecrets: [
      {
        id: 'secret_lost_letters',
        name: 'Forgotten Mailbag',
        x: 86.5,
        y: 94,
        hint: 'A leather bag has been waiting under the bushes of the lower landing for a very long time…',
        discoveryTitle: 'Eleven Letters, Thirty Years Late!',
        discoveryText: 'Every one of them is marked “URGENT” and addressed to the Circle of Four. Between the last two lies a Triad card, pressed flat like a flower. You drop the letters off at the salon. Better late than never!',
        rewards: { gold: 160, rep: 35, card: 'mist_arcanist_card' },
      },
    ],
    spots: [
      {
        id: 'spot_board_observatory',
        kind: 'board',
        name: 'Bounty Board',
        role: 'Optional Battles',
        x: 47.5,
        y: 75,
      },
      {
        id: 'spot_corvus',
        kind: 'npc',
        name: 'Corvus',
        role: 'Observatory Master',
        spriteKey: 'corvus',
        x: 26.5,
        y: 72.5,
        challengerId: 'corvus_master',
        recruitHeroId: 'corvus',
        getDialogue: (camp) => {
          if (!camp.completedChapters.includes(3)) {
            return '“So you’re the falconer who shattered Malrik’s siphon. I know Alaric’s citadel—and his deck. Take my flame up the Grand Stairs, or test yourself against my Observatory hand first.”';
          }
          if (!camp.isCityUnlocked('mist_hollow')) {
            return '“The sky breathes freely again, Tala. Now only one legend remains—have you discovered the hidden isle of Mist-Hollow?”';
          }
          if (!camp.isContractCleared('ctr_endless_night')) {
            return '“My old Magister has stopped the great orrery at midnight. There is a notice on the board, Tala. I would rather not go to him alone.”';
          }
          return '“The Magister wakes his students at four again, to show them the dawn. They complain bitterly. It is wonderful.”';
        },
      },
      {
        id: 'spot_dorian_2',
        kind: 'npc',
        name: 'Dorian Hale',
        role: 'Circle of Four · Card-Slinger',
        spriteKey: 'dorian',
        x: 65.5,
        y: 71,
        challengerId: 'dorian_rival_2',
        recruitHeroId: 'dorian',
        recruitRequires: (camp) => camp.triad.beatenChallengers.includes('dorian_rival_2'),
        recruitLockText: 'Defeat Dorian in Observatory Triad to recruit him as your 8th Hero!',
        isHiddenUntil: (camp) => camp.triad.beatenChallengers.includes('dorian_rival_1'),
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('dorian_rival_2')) {
            return '“Look who climbed all the way to the Starlight Salon! I made Circle of Four while you were chasing inquisitors. Rematch—Observatory rules!”';
          }
          if (!camp.unlockedHeroes.includes('dorian')) {
            return '“Alright, Tala, you beat me twice fair and square. Invite me into your company and I’ll bring my silver-edged Triad deck straight to the battlefield!”';
          }
          return '“From rivals at the Gilded Lantern to fighting side by side across the sky. Deal me in anytime, boss!”';
        },
      },
      {
        id: 'spot_obs_tourney',
        kind: 'tournament',
        tournamentId: 'observatory_invitational',
        name: 'Grand Invitational',
        role: 'Elite Tournament',
        spriteKey: 'obs_host',
        x: 36,
        y: 64,
      },
      {
        id: 'spot_astral_shop',
        kind: 'shop',
        shopId: 'astral_boutique',
        name: 'Astral Boutique',
        role: 'High-Tier Shop',
        x: 45.5,
        y: 63.8,
      },
      {
        id: 'spot_ch3_battle',
        kind: 'battle',
        chapterId: 3,
        name: 'Grand Citadel Stairs',
        role: 'Chapter III Finale',
        x: 74,
        y: 43,
      },
      {
        id: 'spot_ansel_salon',
        kind: 'npc',
        name: 'Ansel',
        role: 'Circle of Four · Scribe',
        spriteKey: 'obs_ansel',
        x: 74,
        y: 84,
        challengerId: 'ansel_salon',
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('ansel_salon')) {
            return '“Shh—the Swan is rising, and the salon tables are set! Bring a ★15 hand and test your wits under Plus and Fallen Ace.”';
          }
          return '“Three new stars since supper, and one unforgettable Plus combo. Care to play again?”';
        },
      },
    ],
  },

  {
    id: 'mist_hollow',
    name: 'Mist-Hollow Shrine',
    subtitle: 'Secret Floating Isle Above the Clouds',
    regionRules: 'Master Rules · All Rules Active',
    mapPos: { x: 46, y: 18 },
    theme: 'mist',
    skyGradient: 'linear-gradient(180deg, #1b344d 0%, #4d8aa3 52%, #e8f3eb 100%)',
    description: 'A mythical drifting sanctuary shrouded in white mist and golden stone lanterns—home to the Veiled Archivist and the unbeaten Sky-Queen.',
    unlockHint: 'Buy the Smuggler’s Chart from Port Solis’s Shadow Broker, OR reach Sky-Marshal Reputation (340+)',
    isSecretCity: true,
    isUnlocked: (camp) => camp.world.keyItems.includes('mist_hollow_chart') || camp.world.reputation >= 340,
    secretSpot: {
      id: 'secret_first_falconer',
      name: 'Star-Fallen Pedestal',
      x: 16,
      y: 54,
      hint: 'Ancient golden feathers drift around the carved eagle pedestal…',
      discoveryTitle: 'Blessing of the First Falconer!',
      discoveryText: 'Haribon perches atop the ancient stone and lets out a piercing cry. Warm starlight envelops Tala—permanently granting +2 ATK and +2 SPD plus 4 Sky-Shards!',
      rewards: { gold: 150, shards: 4, rep: 60, heroBlessing: { heroId: 'tala', atk: 2, spd: 2 } },
    },
    extraSecrets: [
      {
        id: 'secret_second_name',
        name: 'Foot of the Moon Gate',
        x: 60.3,
        y: 66.3,
        hint: 'Two names are carved into the foot of the gate, and moss has covered one of them…',
        discoveryTitle: 'The Second Name!',
        discoveryText: 'You rub the moss away. “YSOLDE,” it says, in the same hand that carved the Sky-Queen’s own name, and below it: “Forgive me.” Between the stones lie three hundred years of small offerings, and one of them hums.',
        rewards: { gold: 220, shards: 3, rep: 45 },
      },
    ],
    spots: [
      {
        id: 'spot_board_mist',
        kind: 'board',
        name: 'Bounty Board',
        role: 'Optional Battles',
        x: 33,
        y: 86,
      },
      {
        id: 'spot_sky_queen',
        kind: 'npc',
        name: 'The Sky-Queen',
        role: 'Mythic Triad Legend',
        spriteKey: 'sky_queen',
        x: 70,
        y: 64,
        challengerId: 'sky_queen_boss',
        questId: 'sq_mist_hollow_legend',
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('sky_queen_boss')) {
            return '“You crossed the mist, Tala of Banaue. Every card you collected led to this altar. Challenge me for the mythic Sky-Queen card and the First Falconer’s Diadem!”';
          }
          if (camp.completedChapters.includes(7)) {
            return '“She sleeps with her window open now, and she laughs at breakfast. Thank you, Tala. From both of us.”';
          }
          if (camp.completedChapters.includes(3)) {
            return '“There is a stair beneath this shrine, and at the end of it a grief that wears my face. I cannot call her home. But you could, Tala.”';
          }
          return '“True Sovereign of the Skies. Return whenever you wish to test a new deck against eternity.”';
        },
      },
      {
        id: 'spot_veiled_archivist',
        kind: 'shop',
        shopId: 'veiled_archivist',
        name: 'Veiled Archivist',
        role: 'Secret Merchant',
        x: 85,
        y: 76,
      },
      {
        id: 'spot_trial_falconer',
        kind: 'battle',
        chapterId: 6,
        name: 'First Falconer Altar',
        role: 'Mythic Trial · Lv.7',
        x: 17,
        y: 84,
        isUnlocked: (camp) => camp.completedChapters.includes(3),
        lockText: 'Clear Chapter III (Crown Citadel) to awaken the Mythic Trial!',
      },
      {
        id: 'spot_mist_tourney',
        kind: 'tournament',
        tournamentId: 'mist_sovereign_cup',
        name: 'Sovereign Cup',
        role: 'Mythic Tournament',
        spriteKey: 'mist_host',
        x: 44.5,
        y: 72.5,
      },
      {
        id: 'spot_drowned_ch4',
        kind: 'battle',
        chapterId: 7,
        name: 'Drowned Stair',
        role: 'Chapter IV · Lv.7',
        x: 57.7,
        y: 83.6,
        isUnlocked: (camp) => camp.isChapterUnlocked(7),
        lockText: 'Cold mist fills the stair, and far below a bell is ringing. Clear Chapter III (Crown Citadel) first!',
      },
      {
        id: 'spot_aldric',
        kind: 'npc',
        name: 'Sir Aldric',
        role: 'The Last Lion',
        spriteKey: 'sir_aldric',
        x: 64.2,
        y: 78,
        challengerId: 'aldric_table',
        isHiddenUntil: (camp) => camp.isContractCleared('ctr_lion_oath'),
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('aldric_table')) {
            return '“I have tried sitting down, my lady. It can be done. Standing is simply what I know. The old court played by candlelight. Will you indulge me?”';
          }
          if (!camp.completedChapters.includes(7)) {
            return '“You play as you fight, with an open hand. If you ever go down that stair, tell her that her knight kept the gate.”';
          }
          return '“My queen came up those steps and asked if I was tired. Three hundred years, my lady, and I said no.”';
        },
      },
      {
        id: 'spot_ysolde',
        kind: 'npc',
        name: 'Ysolde',
        role: 'The Queen at Peace',
        spriteKey: 'ysolde',
        x: 76,
        y: 79,
        challengerId: 'ysolde_table',
        isHiddenUntil: (camp) => camp.completedChapters.includes(7),
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('ysolde_table')) {
            return '“The sun is warmer than I remembered. And I would so like to do something that does not matter at all. Cards, perhaps?”';
          }
          if (!camp.world.tournamentsWon.includes('sunken_crown_championship')) {
            return '“Your village has asked me to its feast. I have not been asked anywhere in so long. Will you save me a seat?”';
          }
          return '“I lost a crown at your feast and slept until noon. Is this what the living do? I like it.”';
        },
      },
    ],
  },

  {
    id: 'stormwall_bastion',
    name: 'Stormwall Bastion',
    subtitle: 'Eastern Wind-Turbine Fortress & Rune-Forge',
    regionRules: 'Same Wall · Plus · Elemental · Sudden Death',
    mapPos: { x: 85, y: 61 },
    theme: 'golden',
    skyGradient: 'linear-gradient(180deg, #2b3556 0%, #7d5b68 52%, #f5c984 100%)',
    description: 'Colossal brass wind-turbines crown this eastern sky-citadel, home to the Great Rune-Forge, Archon Valerius’s Valkyrie Wing, and the sealed gate to the First Sky-Vault.',
    unlockHint: 'Clear Chapter III (Citadel of the Sun-Crowned)',
    isUnlocked: (camp) => camp.completedChapters.includes(3),
    secretSpot: {
      id: 'secret_turbine_gear',
      name: 'Rune-Smithy Brass Gear',
      x: 10,
      y: 71,
      hint: 'A hum of captive stormlight vibrates behind the Rune-Smithy’s archway…',
      discoveryTitle: 'Master Turbine Core Found!',
      discoveryText: 'Tucked beside the forge hearth lies a pristine storm-quenched Sky-Shard cache and an ancient forge blessing (+2 ATK to Lucian & Astrid)!',
      rewards: { gold: 180, shards: 3, rep: 45, heroBlessing: { heroId: 'lucian', atk: 2 } },
    },
    extraSecrets: [
      {
        id: 'secret_storm_vane',
        name: 'Silver Gale-Vane',
        x: 94.5,
        y: 73.5,
        hint: 'A silver arrow-shaped weather-vane gleams beside the skyfarer tavern steps…',
        discoveryTitle: 'Eastern Gale-Runner’s Stash!',
        discoveryText: 'Unscrewing the hollow brass pedestal reveals a courier’s pouch filled with Gold, Sky-Shards, and a rare Stormwall Turbine card!',
        rewards: { gold: 190, shards: 2, rep: 45, card: 'stormwall_turbine_card' },
      },
    ],
    spots: [
      {
        id: 'spot_board_stormwall',
        kind: 'board',
        name: 'Bounty Board',
        role: 'Act II Contracts',
        x: 29,
        y: 76,
      },
      {
        id: 'spot_stormwall_smithy',
        kind: 'shop',
        shopId: 'stormwall_foundry',
        name: 'Rune-Forge & Anvil',
        role: 'Act II Gear & +3 Anvil',
        x: 19,
        y: 72,
      },
      {
        id: 'spot_stormwall_vault',
        kind: 'shop',
        shopId: 'stormwall_armory',
        name: 'Archon’s Reliquary',
        role: 'Relics & Triad Packs',
        x: 72.5,
        y: 71.5,
      },
      {
        id: 'spot_stormwall_inn',
        kind: 'inn',
        interiorId: 'stormwall_inn',
        name: 'Gale-Hearth Inn',
        role: 'Storm-Shelter Inn · Rest',
        x: 86.2,
        y: 68.5,
      },
      {
        id: 'spot_stormwall_ch5',
        kind: 'battle',
        chapterId: 8,
        name: 'Turbine Ramparts',
        role: 'Chapter V · Lv.8',
        x: 50,
        y: 66,
        isUnlocked: (camp) => camp.isChapterUnlocked(8),
        lockText: 'Clear Chapter IV (The Drowned Crown, beneath Mist-Hollow Shrine) before you challenge Archon Valerius!',
      },
      {
        id: 'spot_stormwall_ch6',
        kind: 'battle',
        chapterId: 9,
        name: 'First Sky-Vault',
        role: 'Chapter VI · Lv.8',
        x: 41,
        y: 74,
        isUnlocked: (camp) => camp.completedChapters.includes(8),
        lockText: 'Clear Chapter V (Siege of the Stormwall) to unlock the First Sky-Vault!',
      },
      {
        id: 'spot_stormwall_ch7',
        kind: 'battle',
        chapterId: 10,
        name: 'Summit of Dawn',
        role: 'Chapter VII Finale',
        x: 59,
        y: 74,
        isUnlocked: (camp) => camp.completedChapters.includes(9),
        lockText: 'Clear Chapter VI (Vault of the First Crown) to ascend the Summit of Dawn!',
      },
      {
        id: 'spot_vespera_npc',
        kind: 'npc',
        name: 'High Inquisitor Vespera',
        role: 'Vault Keeper',
        spriteKey: 'inquisitor_vespera',
        x: 66,
        y: 88,
        challengerId: 'vespera_table',
        isHiddenUntil: (camp) => camp.completedChapters.includes(9),
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('vespera_table')) {
            return '“You shattered my eclipse seal with fellowship alone. Indulge an old scholar in one match under Vault Rules?”';
          }
          return '“Astonishing command of every corner. The First Sky-Anchor chose its heirs wisely.”';
        },
      },
      {
        id: 'spot_stormwall_cup',
        kind: 'tournament',
        tournamentId: 'stormwall_grand_cup',
        name: 'Stormwall Grand Cup',
        role: 'Act II Tournament',
        spriteKey: 'stormwall_host',
        x: 84,
        y: 84,
        isHiddenUntil: (camp) => camp.completedChapters.includes(8),
      },
      {
        id: 'spot_signe_rampart',
        kind: 'npc',
        name: 'Valkyrie Signe',
        role: 'Stormwall Vanguard',
        spriteKey: 'signe',
        x: 76,
        y: 84,
        challengerId: 'signe_rampart',
        getDialogue: (camp) => {
          if (!camp.triad.beatenChallengers.includes('signe_rampart')) {
            return '“Halt—oh, it’s the Falconer! Before you take on Marshal Valerius, test your ★16 hand against Stormwall’s Same Wall deck.”';
          }
          return '“The turbines are humming and my hand is freshly shuffled. Ready for another rampart match?”';
        },
      },
    ],
  },
];

// =========================================================================
// DYNAMIC WORLD EVENTS (Give Players Exciting Reasons to Revisit Cities!)
// =========================================================================
export const WORLD_EVENTS = [
  {
    id: 'evt_aerie_festival',
    cityId: 'banaue_aerie',
    title: 'Wind-Bell Festival in Banaue Aerie',
    desc: 'Triad matches in Banaue Aerie grant +50% Reputation!',
    bonusType: 'rep_boost',
  },
  {
    id: 'evt_solis_trade',
    cityId: 'port_solis',
    title: 'Golden Trade Winds at Port Solis',
    desc: 'Port Solis Triad matches award +40% bonus Gold!',
    bonusType: 'gold_boost',
  },
  {
    id: 'evt_watchtower_shards',
    cityId: 'watchtower_outpost',
    title: 'Crystal Surge at Weeping Watchtower',
    desc: 'Winning a match at the Watchtower drops +1 bonus Sky-Shard!',
    bonusType: 'shard_boost',
  },
  {
    id: 'evt_observatory_stars',
    cityId: 'observatory_quarter',
    title: 'Starlight Alignment in Observatory Quarter',
    desc: 'Observatory Triad victories award +40% Gold & +1 Sky-Shard!',
    bonusType: 'all_boost',
  },
  {
    id: 'evt_solis_payday',
    cityId: 'port_solis',
    title: 'Guild Payday in Port Solis',
    desc: 'Contracts from the Port Solis Bounty Board pay +50% Gold!',
    bonusType: 'contract_boost',
  },
  {
    id: 'evt_watchtower_muster',
    cityId: 'watchtower_outpost',
    title: 'Grand Muster at Weeping Watchtower',
    desc: 'Contracts from the Watchtower Bounty Board pay +50% Gold!',
    bonusType: 'contract_boost',
  },
  {
    id: 'evt_mist_lanterns',
    cityId: 'mist_hollow',
    title: 'Lantern Night in Mist-Hollow',
    desc: 'Mist-Hollow Triad victories award +40% Gold & +1 Sky-Shard!',
    bonusType: 'all_boost',
  },
  {
    id: 'evt_stormwall_forge',
    cityId: 'stormwall_bastion',
    title: 'Anvil Surge in Stormwall Bastion',
    desc: 'Stormwall Triad victories drop +1 bonus Sky-Shard & +40% Gold!',
    bonusType: 'all_boost',
  },
  {
    id: 'evt_stormwall_gale',
    cityId: 'stormwall_bastion',
    title: 'Eastern Gale Watch at Stormwall',
    desc: 'Contracts from the Stormwall Bounty Board pay +50% Gold!',
    bonusType: 'contract_boost',
  },
];

// =========================================================================
// ACHIEVEMENTS & MILESTONES (With Tangible Rewards!)
// =========================================================================
export const ACHIEVEMENTS = [
  {
    id: 'ach_first_win',
    name: 'First Flip',
    desc: 'Win your very first game of Aerie Triad.',
    rewardText: '+35 G · +15 Rep',
    rewards: { gold: 35, rep: 15 },
    check: (camp) => camp.triad.wins >= 1,
  },
  {
    id: 'ach_bridge_hero',
    name: 'Savior of Banaue',
    desc: 'Clear Chapter I and reopen the sky-lanes to Port Solis.',
    rewardText: '+60 G · +1 Sky-Shard',
    rewards: { gold: 60, shards: 1 },
    check: (camp) => camp.completedChapters.includes(1),
  },
  {
    id: 'ach_collector_10',
    name: 'Card Enthusiast',
    desc: 'Collect 10 unique Aerie Triad cards.',
    rewardText: '+75 G · +25 Rep · +1 Shard',
    rewards: { gold: 75, rep: 25, shards: 1 },
    check: (camp) => camp.getUniqueTriadCardCount() >= 10,
  },
  {
    id: 'ach_collector_20',
    name: 'Master Archivist',
    desc: 'Collect 20 unique Aerie Triad cards.',
    rewardText: '+170 G · +50 Rep · +2 Shards',
    rewards: { gold: 170, rep: 50, shards: 2 },
    check: (camp) => camp.getUniqueTriadCardCount() >= 20,
  },
  {
    id: 'ach_full_album',
    name: 'Complete Sky-Album',
    desc: `Discover all ${TRIAD_CARD_ORDER.length} unique Aerie Triad cards!`,
    rewardText: '+360 G · +100 Rep · +4 Shards',
    rewards: { gold: 360, rep: 100, shards: 4 },
    check: (camp) => camp.getUniqueTriadCardCount() >= TRIAD_CARD_ORDER.length,
  },
  {
    id: 'ach_pack_ripper',
    name: 'Booster Fiend',
    desc: 'Open 3 Card Booster Packs from city Card Shops.',
    rewardText: '+55 G · +20 Rep',
    rewards: { gold: 55, rep: 20 },
    check: (camp) => (camp.world.packsOpened || 0) >= 3,
  },
  {
    id: 'ach_blacksmith',
    name: 'Master Smith’s Patron',
    desc: 'Upgrade any weapon or armor at a Blacksmith Anvil.',
    rewardText: '+65 G · +20 Rep',
    rewards: { gold: 65, rep: 20 },
    check: (camp) => Object.values(camp.world.itemUpgrades || {}).some((lvl) => lvl >= 1),
  },
  {
    id: 'ach_secret_finder',
    name: 'Curiosity Rewarded',
    desc: 'Discover 3 hidden exploration secrets across the islands.',
    rewardText: '+110 G · +40 Rep · +1 Shard',
    rewards: { gold: 110, rep: 40, shards: 1 },
    check: (camp) => (camp.world.discoveredSecrets || []).length >= 3,
  },
  {
    id: 'ach_shadow_alley',
    name: 'Underworld Regular',
    desc: 'Unlock the Shadow Broker’s Secret Shop in Port Solis.',
    rewardText: '+90 G · +35 Rep',
    rewards: { gold: 90, rep: 35 },
    check: (camp) => camp.triad.beatenChallengers.includes('dock_smuggler'),
  },
  {
    id: 'ach_card_mod',
    name: 'Alchemist of Cards',
    desc: 'Transmute a duplicate card in the Card-Mod Forge.',
    rewardText: '+60 G · +25 Rep · +1 Shard',
    rewards: { gold: 60, rep: 25, shards: 1 },
    check: (camp) => (camp.world.cardsModded || 0) >= 1,
  },
  {
    id: 'ach_tournament_champ',
    name: 'Cup Champion',
    desc: 'Win any 3-round Aerie Triad Tournament.',
    rewardText: '+140 G · +55 Rep · +2 Shards',
    rewards: { gold: 140, rep: 55, shards: 2 },
    check: (camp) => (camp.world.tournamentsWon || []).length >= 1,
  },
  {
    id: 'ach_rival_beaten',
    name: 'Better Than Dorian',
    desc: 'Defeat your rival Dorian Hale in both Port Solis and the Observatory.',
    rewardText: '+160 G · +50 Rep · +2 Shards',
    rewards: { gold: 160, rep: 50, shards: 2 },
    check: (camp) =>
      camp.triad.beatenChallengers.includes('dorian_rival_1') &&
      camp.triad.beatenChallengers.includes('dorian_rival_2'),
  },
  {
    id: 'ach_dawn_saver',
    name: 'Dawn Over the Clouds',
    desc: 'Defeat Prince Alaric Aurelius in Chapter III.',
    rewardText: '+220 G · +80 Rep · +3 Shards',
    rewards: { gold: 220, rep: 80, shards: 3 },
    check: (camp) => camp.completedChapters.includes(3),
  },
  {
    id: 'ach_sky_queen',
    name: 'Sovereign of Triad',
    desc: 'Discover Mist-Hollow Shrine and defeat the legendary Sky-Queen!',
    rewardText: '+320 G · +120 Rep · +3 Shards',
    rewards: { gold: 320, rep: 120, shards: 3 },
    check: (camp) => camp.triad.beatenChallengers.includes('sky_queen_boss'),
  },
  {
    id: 'ach_bounty_hunter',
    name: 'Sky-Bounty Hunter',
    desc: 'Clear an optional Sky-Archipelago Bounty battle (Port Solis or Ashen Ridge).',
    rewardText: '+125 G · +50 Rep · +1 Shard',
    rewards: { gold: 125, rep: 50, shards: 1 },
    check: (camp) => camp.completedChapters.includes(4) || camp.completedChapters.includes(5),
  },
  {
    id: 'ach_mythic_trial',
    name: 'Heir of the Morning Star',
    desc: 'Conquer the Mythic Trial of the First Falconer in Mist-Hollow Shrine.',
    rewardText: '+360 G · +140 Rep · +4 Shards',
    rewards: { gold: 360, rep: 140, shards: 4 },
    check: (camp) => camp.completedChapters.includes(6),
  },
  {
    id: 'ach_master_smith_max',
    name: 'Masterwork +3',
    desc: 'Reinforce any weapon or armor piece to maximum +3 at a Blacksmith Anvil.',
    rewardText: '+150 G · +60 Rep · +2 Shards',
    rewards: { gold: 150, rep: 60, shards: 2 },
    check: (camp) => Object.values(camp.world.itemUpgrades || {}).some((lvl) => lvl >= 3),
  },
  {
    id: 'ach_full_party',
    name: 'Fellowship of the Sky',
    desc: 'Recruit all 6 main story heroes into Tala’s company.',
    rewardText: '+175 G · +70 Rep · +2 Shards',
    rewards: { gold: 175, rep: 70, shards: 2 },
    check: (camp) => (camp.unlockedHeroes || []).length >= 6,
  },
  {
    id: 'ach_contract_regular',
    name: 'Regular at the Board',
    desc: 'Clear 5 different contracts from the Bounty Boards.',
    rewardText: '+110 G · +40 Rep · +1 Shard',
    rewards: { gold: 110, rep: 40, shards: 1 },
    check: (camp) => camp.getClearedContractCount() >= 5,
  },
  {
    id: 'ach_contract_veteran',
    name: 'Scars and Stories',
    desc: 'Clear 3 different veteran contracts.',
    rewardText: '+190 G · +70 Rep · +2 Shards',
    rewards: { gold: 190, rep: 70, shards: 2 },
    check: (camp) => countVeteranContracts(camp) >= 3,
  },
  {
    id: 'ach_contract_swift',
    name: 'Home Before Supper',
    desc: 'Clear a contract within 12 hero turns.',
    rewardText: '+85 G · +30 Rep · +1 Shard',
    rewards: { gold: 85, rep: 30, shards: 1 },
    check: (camp) => CONTRACTS.some(({ id }) => (camp.getContractRecord(id).bestTurns ?? Infinity) <= 12),
  },
  {
    id: 'ach_all_townsfolk',
    name: 'A Friend in Every Port',
    desc: `Chat with all ${getAllTownsfolk().length} townspeople of the archipelago.`,
    rewardText: '+140 G · +60 Rep · +2 Shards',
    rewards: { gold: 140, rep: 60, shards: 2 },
    check: (camp) => camp.world.townsfolkMet.length >= getAllTownsfolk().length,
  },
  {
    id: 'ach_all_secrets',
    name: 'No Stone Unturned',
    desc: 'Find every hidden secret on every island.',
    rewardText: '+210 G · +80 Rep · +3 Shards',
    rewards: { gold: 210, rep: 80, shards: 3 },
    check: (camp) =>
      WORLD_CITIES.every((city) => camp.getCitySecrets(city.id).every((s) => camp.world.discoveredSecrets.includes(s.id))),
  },
  {
    id: 'ach_max_level',
    name: 'As High as Wings Go',
    desc: 'Raise a hero to the highest level.',
    rewardText: '+180 G · +60 Rep · +2 Shards',
    rewards: { gold: 180, rep: 60, shards: 2 },
    check: (camp) => camp.unlockedHeroes.some((id) => camp.isMaxLevel(id)),
  },
  {
    id: 'ach_epic_outfit',
    name: 'Dressed for a Legend',
    desc: 'Let one hero wear an epic weapon, epic armor and an epic accessory.',
    rewardText: '+160 G · +60 Rep · +2 Shards',
    rewards: { gold: 160, rep: 60, shards: 2 },
    check: (camp) =>
      camp.unlockedHeroes.some((id) => Object.values(camp.heroes[id].equip).every((item) => ITEMS[item]?.rarity === 'epic')),
  },
  {
    id: 'ach_frequent_flyer',
    name: 'Frequent Flyer',
    desc: 'Take the airship from city to city 20 times.',
    rewardText: '+85 G · +30 Rep',
    rewards: { gold: 85, rep: 30 },
    check: (camp) => camp.world.travelCount >= 20,
  },
  {
    id: 'ach_all_challengers',
    name: 'Master of Every Table',
    desc: `Beat all ${TRIAD_CHALLENGERS.length} Triad challengers of the archipelago.`,
    rewardText: '+360 G · +120 Rep · +3 Shards',
    rewards: { gold: 360, rep: 120, shards: 3 },
    check: (camp) => TRIAD_CHALLENGERS.every((c) => camp.triad.beatenChallengers.includes(c.id)),
  },
  {
    id: 'ach_all_cups',
    name: 'A Full Trophy Shelf',
    desc: `Win all ${TRIAD_TOURNAMENTS.length} Triad tournaments.`,
    rewardText: '+280 G · +100 Rep · +3 Shards',
    rewards: { gold: 280, rep: 100, shards: 3 },
    check: (camp) => TRIAD_TOURNAMENTS.every((t) => camp.world.tournamentsWon.includes(t.id)),
  },
  {
    id: 'ach_drowned_crown',
    name: 'The Other Half of the Sky',
    desc: 'Bring Queen Ysolde home in Chapter IV.',
    rewardText: '+300 G · +120 Rep · +3 Shards',
    rewards: { gold: 300, rep: 120, shards: 3 },
    check: (camp) => camp.completedChapters.includes(7),
  },
  {
    id: 'ach_stormwall_hero',
    name: 'Breaker of the Stormwall',
    desc: 'Defeat Archon Valerius in Chapter V: Siege of the Stormwall.',
    rewardText: '+340 G · +120 Rep · +3 Shards',
    rewards: { gold: 340, rep: 120, shards: 3 },
    check: (camp) => camp.completedChapters.includes(8),
  },
  {
    id: 'ach_sovereign_dawn',
    name: 'Heirs of the Sovereign Dawn',
    desc: 'Conquer Chapter VII: The Sovereign Dawn and restore the First Sky-Anchor.',
    rewardText: '+500 G · +180 Rep · +5 Shards',
    rewards: { gold: 500, rep: 180, shards: 5 },
    check: (camp) => camp.completedChapters.includes(10),
  },
  {
    id: 'ach_dorian_recruited',
    name: 'Ace in the Company',
    desc: 'Defeat Dorian Hale twice and recruit him as your 8th playable Hero.',
    rewardText: '+200 G · +80 Rep · +2 Shards',
    rewards: { gold: 200, rep: 80, shards: 2 },
    check: (camp) => camp.unlockedHeroes.includes('dorian'),
  },
  {
    id: 'ach_secret_sky_pirate',
    name: 'Sky-Pirate of Ivalice',
    desc: 'Discover and recruit the hidden sky-pirate Vaan in Port Solis!',
    rewardText: '+210 G · +90 Rep · +2 Shards',
    rewards: { gold: 210, rep: 90, shards: 2 },
    check: (camp) => (camp.unlockedHeroes || []).includes('vaan'),
  },
  ...VOYAGE_FEATS,
];
