// Aerie Triad — FF8 Triple Triad Collection, Booster Packs, World Challengers, Tournaments & Pure Rules Engine

export const ELEMENTS = {
  wind: { id: 'wind', label: 'Wind', icon: '✦', color: '#5ef0e0' },
  fire: { id: 'fire', label: 'Fire', icon: '🔥', color: '#ff7a4a' },
  light: { id: 'light', label: 'Light', icon: '☀', color: '#ffe278' },
  earth: { id: 'earth', label: 'Earth', icon: '◆', color: '#a6d66b' },
  water: { id: 'water', label: 'Water', icon: '💧', color: '#6fb8ff' },
};

// Ranks: [Top, Right, Bottom, Left], 1..10 (10 displays as 'A')
// Five levels — you start with 5 humble Lv.1 cards and earn EVERYTHING!
export const TRIAD_CARDS = {
  // === LEVEL 1: HUMBLE STARTER & VILLAGE CARDS ===
  village_sparrow: {
    id: 'village_sparrow',
    name: 'Terrace Sparrow',
    level: 1,
    element: 'wind',
    ranks: [3, 2, 2, 3],
    artType: 'emblem',
    emblem: 'feather',
    accent: '#82f0e4',
    price: 35,
    modGold: 10,
    modElixir: 'swift_tonic',
    flavor: 'Nests beneath the eaves of Banaue Aerie’s watch-posts.',
    cardArt: './assets/cards/card_village_sparrow.jpg',
  },
  militia_spear: {
    id: 'militia_spear',
    name: 'Aerie Watchman',
    level: 1,
    element: 'earth',
    ranks: [2, 4, 2, 3],
    artType: 'emblem',
    emblem: 'spear',
    accent: '#c9b386',
    price: 35,
    modGold: 10,
    modElixir: 'might_tonic',
    flavor: 'Stands dawn guard along the terraced border trails.',
    cardArt: './assets/cards/card_militia_spear.jpg',
  },
  terrace_hound: {
    id: 'terrace_hound',
    name: 'Highland Hound',
    level: 1,
    element: 'earth',
    ranks: [4, 2, 3, 2],
    artType: 'emblem',
    emblem: 'paw',
    cardArt: './assets/cards/card_terrace_hound.jpg',
    accent: '#d4a36a',
    price: 40,
    modGold: 12,
    modElixir: 'vital_tonic',
    flavor: 'Loyal mountain tracker with keen ears for approaching boots.',
  },
  wood_buckler: {
    id: 'wood_buckler',
    name: 'Cedar Buckler',
    level: 1,
    element: 'earth',
    ranks: [3, 3, 3, 2],
    artType: 'emblem',
    emblem: 'shield',
    accent: '#b89462',
    price: 40,
    modGold: 12,
    modElixir: 'vital_tonic',
    flavor: 'Carved ironwood shield lacquered in Banaue gold.',
    cardArt: './assets/cards/card_wood_buckler.jpg',
  },
  lantern_moth: {
    id: 'lantern_moth',
    name: 'Lantern Moth',
    level: 1,
    element: 'light',
    ranks: [2, 3, 4, 2],
    artType: 'emblem',
    emblem: 'lantern',
    accent: '#ffe38a',
    price: 40,
    modGold: 12,
    modElixir: 'arcane_tonic',
    flavor: 'Drawn to sanctuary braziers on clear mountain nights.',
    cardArt: './assets/cards/card_lantern_moth.jpg',
  },
  crimson_lancer: {
    id: 'crimson_lancer',
    name: 'Crimson Lancer',
    level: 1,
    element: 'earth',
    ranks: [4, 5, 2, 3],
    artType: 'portrait',
    spriteKey: 'soldier',
    price: 75,
    modGold: 22,
    modElixir: 'vital_tonic',
    flavor: 'Shield-wall regular of the Imperial Bridge Garrison.',
    cardArt: './assets/cards/card_crimson_lancer.jpg',
  },
  imperial_archer: {
    id: 'imperial_archer',
    name: 'Ridge Marksman',
    level: 1,
    element: 'wind',
    ranks: [5, 3, 3, 4],
    artType: 'portrait',
    spriteKey: 'enemy_archer',
    price: 80,
    modGold: 24,
    modElixir: 'swift_tonic',
    flavor: 'Scouts the high sandstone ledges with heavy crossbows.',
    cardArt: './assets/cards/card_imperial_archer.jpg',
  },
  cloud_koi: {
    id: 'cloud_koi',
    name: 'Cloud Koi',
    level: 1,
    element: 'water',
    ranks: [3, 4, 2, 2],
    artType: 'emblem',
    emblem: 'koi',
    accent: '#7fd8ff',
    price: 40,
    modGold: 12,
    modElixir: 'arcane_tonic',
    flavor: 'It swims the updrafts and has never once seen a river.',
    cardArt: './assets/cards/card_cloud_koi.jpg',
  },
  sky_poacher: {
    id: 'sky_poacher',
    name: 'Sky Poacher',
    level: 1,
    element: 'earth',
    ranks: [4, 2, 5, 3],
    artType: 'portrait',
    spriteKey: 'poacher',
    price: 75,
    modGold: 22,
    modElixir: 'might_tonic',
    flavor: 'Follows the eagle paths with a net and a bad conscience.',
    cardArt: './assets/cards/card_sky_poacher.jpg',
  },

  // === LEVEL 2: ARCHIPELAGO CREATURES, LANDMARKS & PORT CARDS ===
  synod_mage: {
    id: 'synod_mage',
    name: 'Synod Pyromancer',
    level: 2,
    element: 'fire',
    ranks: [5, 4, 5, 2],
    artType: 'portrait',
    spriteKey: 'enemy_mage',
    price: 110,
    modGold: 33,
    modElixir: 'arcane_tonic',
    flavor: 'Channels amber fire runes in service of the Sun Crown.',
    cardArt: './assets/cards/card_synod_mage.jpg',
  },
  haribon: {
    id: 'haribon',
    name: 'Haribon',
    level: 2,
    element: 'wind',
    ranks: [6, 5, 3, 4],
    artType: 'emblem',
    emblem: 'eagle',
    cardArt: './assets/cards/card_haribon.jpg',
    accent: '#49e3d4',
    price: 135,
    modGold: 40,
    modElixir: 'swift_tonic',
    flavor: 'Tala’s crested Philippine eagle—swift eyes above the clouds.',
  },
  watchtower_anchor: {
    id: 'watchtower_anchor',
    name: 'Sky-Anchor Shard',
    level: 2,
    element: 'light',
    ranks: [4, 6, 4, 5],
    artType: 'emblem',
    emblem: 'crystal',
    accent: '#76e6ff',
    price: 135,
    modGold: 40,
    modElixir: 'vital_tonic',
    flavor: 'Humming prism keeping the borderland islands aloft.',
    cardArt: './assets/cards/card_watchtower_anchor.jpg',
  },
  banaue_arch: {
    id: 'banaue_arch',
    name: 'Banaue Arch',
    level: 2,
    element: 'earth',
    ranks: [3, 5, 6, 5],
    artType: 'emblem',
    emblem: 'arch',
    accent: '#d9b56c',
    price: 130,
    modGold: 39,
    modElixir: 'vital_tonic',
    flavor: 'Ancient stone viaduct spanning the sunlit gorge.',
    cardArt: './assets/cards/card_banaue_arch.jpg',
  },
  solis_skiff: {
    id: 'solis_skiff',
    name: 'Solis Wind-Skiff',
    level: 2,
    element: 'wind',
    ranks: [5, 6, 3, 5],
    artType: 'emblem',
    emblem: 'sail',
    accent: '#78d2ff',
    price: 145,
    modGold: 43,
    modElixir: 'swift_tonic',
    flavor: 'Fast merchant clipper riding the Port Solis trade gusts.',
    cardArt: './assets/cards/card_solis_skiff.jpg',
  },
  ember_brazier: {
    id: 'ember_brazier',
    name: 'Watchtower Brazier',
    level: 2,
    element: 'fire',
    ranks: [6, 4, 6, 3],
    artType: 'emblem',
    emblem: 'flame',
    accent: '#ff8a4c',
    price: 145,
    modGold: 43,
    modElixir: 'might_tonic',
    flavor: 'Iron beacon lit when Imperial sails breach the horizon.',
    cardArt: './assets/cards/card_ember_brazier.jpg',
  },
  dusk_owl: {
    id: 'dusk_owl',
    name: 'Gorge Dusk-Owl',
    level: 2,
    element: 'wind',
    ranks: [4, 5, 5, 6],
    artType: 'emblem',
    emblem: 'moon',
    accent: '#b6a8ff',
    price: 150,
    modGold: 45,
    modElixir: 'arcane_tonic',
    flavor: 'Silent hunter gliding between the weeping cliff bridges.',
    cardArt: './assets/cards/card_dusk_owl.jpg',
  },
  harbor_lighthouse: {
    id: 'harbor_lighthouse',
    name: 'Harbor Lighthouse',
    level: 2,
    element: 'light',
    ranks: [6, 4, 4, 5],
    artType: 'emblem',
    emblem: 'lighthouse',
    accent: '#ffe9a8',
    price: 145,
    modGold: 43,
    modElixir: 'vital_tonic',
    flavor: 'Every ship in Solis has made it one promise.',
    cardArt: './assets/cards/card_harbor_lighthouse.jpg',
  },
  dock_reaver: {
    id: 'dock_reaver',
    name: 'Dock Reaver',
    level: 2,
    element: 'water',
    ranks: [3, 6, 5, 5],
    artType: 'portrait',
    spriteKey: 'reaver',
    price: 140,
    modGold: 42,
    modElixir: 'might_tonic',
    flavor: 'Unloads cargo that was never on the manifest.',
    cardArt: './assets/cards/card_dock_reaver.jpg',
  },

  // === LEVEL 3: HEROES, COMMANDERS & PORT CHAMPIONS ===
  tala_card: {
    id: 'tala_card',
    name: 'Tala, Star-Blade',
    level: 3,
    unique: true,
    element: 'wind',
    ranks: [7, 6, 5, 6],
    artType: 'portrait',
    spriteKey: 'tala',
    cardArt: './assets/cards/card_tala_card.jpg',
    price: 260,
    modGold: 78,
    modElixir: 'swift_tonic',
    flavor: 'Scout-captain of Banaue Aerie and keeper of the Morning Star.',
  },
  kaelen_card: {
    id: 'kaelen_card',
    name: 'Kaelen Vance',
    level: 3,
    unique: true,
    element: 'fire',
    ranks: [6, 8, 4, 6],
    artType: 'portrait',
    spriteKey: 'kaelen',
    price: 260,
    modGold: 78,
    modElixir: 'might_tonic',
    flavor: 'A lucky coin, a flintlock saber, and a grin under fire.',
    cardArt: './assets/cards/card_kaelen_card.jpg',
  },
  astrid_card: {
    id: 'astrid_card',
    name: 'Astrid',
    level: 3,
    unique: true,
    element: 'light',
    ranks: [7, 5, 7, 6],
    artType: 'portrait',
    spriteKey: 'astrid',
    price: 270,
    modGold: 81,
    modElixir: 'vital_tonic',
    flavor: 'Rose-Crest Paladin who chose her conscience over the Crown.',
    cardArt: './assets/cards/card_astrid_card.jpg',
  },
  captain_varo: {
    id: 'captain_varo',
    name: 'Captain Varo',
    level: 3,
    unique: true,
    element: 'earth',
    ranks: [6, 6, 7, 5],
    artType: 'portrait',
    spriteKey: 'captain_varo',
    price: 240,
    modGold: 72,
    modElixir: 'might_tonic',
    flavor: 'Iron-headed warden of the border bridge.',
    cardArt: './assets/cards/card_captain_varo.jpg',
  },
  golden_rose_crest: {
    id: 'golden_rose_crest',
    name: 'Golden Rose Crest',
    level: 3,
    element: 'light',
    ranks: [6, 6, 6, 7],
    artType: 'emblem',
    emblem: 'rose',
    accent: '#f5cb62',
    price: 250,
    modGold: 75,
    modElixir: 'vital_tonic',
    flavor: 'Chivalric seal of Astrid’s old borderland order.',
    cardArt: './assets/cards/card_golden_rose_crest.jpg',
  },
  smuggler_compass: {
    id: 'smuggler_compass',
    name: 'Smuggler’s Compass',
    level: 3,
    element: 'wind',
    ranks: [5, 7, 6, 7],
    artType: 'emblem',
    emblem: 'compass',
    accent: '#5ef0e0',
    price: 280,
    modGold: 84,
    modElixir: 'swift_tonic',
    flavor: 'Points not to north, but toward forgotten floating shrines.',
    cardArt: './assets/cards/card_smuggler_compass.jpg',
  },
  lion_templar: {
    id: 'lion_templar',
    name: 'Lion Templar',
    level: 3,
    element: 'earth',
    ranks: [6, 7, 7, 4],
    artType: 'portrait',
    spriteKey: 'lion_knight',
    price: 255,
    modGold: 76,
    modElixir: 'vital_tonic',
    flavor: 'Sworn to a crown that sank before his grandfather was born.',
    cardArt: './assets/cards/card_lion_templar.jpg',
  },
  mist_arcanist_card: {
    id: 'mist_arcanist_card',
    name: 'Mist Arcanist',
    level: 3,
    element: 'water',
    ranks: [7, 4, 6, 8],
    artType: 'portrait',
    spriteKey: 'mist_arcanist',
    price: 265,
    modGold: 79,
    modElixir: 'arcane_tonic',
    flavor: 'Speaks softly. The fog does the rest.',
    cardArt: './assets/cards/card_mist_arcanist_card.jpg',
  },
  captain_reyna: {
    id: 'captain_reyna',
    name: 'Captain Reyna',
    level: 3,
    unique: true,
    element: 'fire',
    ranks: [8, 6, 4, 7],
    artType: 'portrait',
    spriteKey: 'captain_reyna',
    price: 280,
    modGold: 84,
    modElixir: 'swift_tonic',
    flavor: 'Corsair queen of the lower docks, and a gracious loser.',
    cardArt: './assets/cards/card_captain_reyna.jpg',
  },

  // === LEVEL 4: RARE HEROES, RIVALS & OBSERVATORY MASTERS ===
  lucian_card: {
    id: 'lucian_card',
    name: 'Lucian, Dragoon',
    level: 4,
    unique: true,
    element: 'wind',
    ranks: [8, 7, 5, 7],
    artType: 'portrait',
    spriteKey: 'lucian',
    price: 390,
    modGold: 117,
    modElixir: 'might_tonic',
    flavor: 'Plunges from the twilight clouds to pierce heavy plate.',
    cardArt: './assets/cards/card_lucian_card.jpg',
  },
  elowen_card: {
    id: 'elowen_card',
    name: 'Elowen',
    level: 4,
    unique: true,
    element: 'light',
    ranks: [6, 7, 8, 6],
    artType: 'portrait',
    spriteKey: 'elowen',
    price: 390,
    modGold: 117,
    modElixir: 'arcane_tonic',
    flavor: 'Carries a steady sanctuary lantern into the darkest skirmish.',
    cardArt: './assets/cards/card_elowen_card.jpg',
  },
  warden_malrik: {
    id: 'warden_malrik',
    name: 'Warden Malrik',
    level: 4,
    unique: true,
    element: 'earth',
    ranks: [7, 8, 6, 6],
    artType: 'portrait',
    spriteKey: 'warden_malrik',
    price: 370,
    modGold: 111,
    modElixir: 'vital_tonic',
    flavor: 'Inquisitor tasked with draining the outer Sky-Anchors.',
    cardArt: './assets/cards/card_warden_malrik.jpg',
  },
  corvus_card: {
    id: 'corvus_card',
    name: 'Corvus',
    level: 4,
    unique: true,
    element: 'fire',
    ranks: [8, 6, 7, 8],
    artType: 'portrait',
    spriteKey: 'corvus',
    price: 420,
    modGold: 126,
    modElixir: 'arcane_tonic',
    flavor: 'Scorched hands and forbidden observatory constellations.',
    cardArt: './assets/cards/card_corvus_card.jpg',
  },
  dorian_ace: {
    id: 'dorian_ace',
    name: 'Dorian’s Silver Jack',
    level: 4,
    unique: true,
    element: 'fire',
    ranks: [7, 9, 6, 6],
    artType: 'portrait',
    spriteKey: 'dorian',
    price: 440,
    modGold: 132,
    modElixir: 'swift_tonic',
    flavor: 'Signature trick card of Port Solis’s brash Triad prodigy.',
    cardArt: './assets/cards/card_dorian_ace.jpg',
  },
  corsair_flagship: {
    id: 'corsair_flagship',
    name: 'Gilded Frigate',
    level: 4,
    element: 'wind',
    ranks: [7, 8, 6, 7],
    artType: 'emblem',
    emblem: 'sail',
    accent: '#ffd966',
    price: 410,
    modGold: 123,
    modElixir: 'swift_tonic',
    flavor: 'Trophy card won by clearing the Corsair’s Cove Bounty at Port Solis.',
    cardArt: './assets/cards/card_corsair_flagship.jpg',
  },
  warlord_hadrik: {
    id: 'warlord_hadrik',
    name: 'Warlord Hadrik',
    level: 4,
    unique: true,
    element: 'earth',
    ranks: [9, 6, 5, 8],
    artType: 'portrait',
    spriteKey: 'warlord_hadrik',
    price: 410,
    modGold: 123,
    modElixir: 'might_tonic',
    flavor: 'He counts his victories in thunderstorms.',
    cardArt: './assets/cards/card_warlord_hadrik.jpg',
  },
  sir_aldric_card: {
    id: 'sir_aldric_card',
    name: 'Sir Aldric, Last Lion',
    level: 4,
    unique: true,
    element: 'light',
    ranks: [7, 8, 9, 5],
    artType: 'portrait',
    spriteKey: 'sir_aldric',
    price: 430,
    modGold: 129,
    modElixir: 'vital_tonic',
    flavor: 'He kept the oath long after there was anyone to keep it to.',
    cardArt: './assets/cards/card_sir_aldric_card.jpg',
  },
  haribon_matriarch: {
    id: 'haribon_matriarch',
    name: 'Haribon Matriarch',
    level: 4,
    element: 'wind',
    ranks: [9, 7, 5, 7],
    artType: 'emblem',
    emblem: 'matriarch',
    accent: '#f3e6cc',
    price: 440,
    modGold: 132,
    modElixir: 'swift_tonic',
    flavor: 'The oldest eagle of the terraces. She chose Tala’s first.',
    cardArt: './assets/cards/card_haribon_matriarch.jpg',
  },

  // === LEVEL 5: LEGENDARY & MYTHIC ARCHIPELAGO CARDS ===
  morning_star_relic: {
    id: 'morning_star_relic',
    name: 'The Morning Star',
    level: 5,
    element: 'wind',
    ranks: [9, 7, 6, 10],
    artType: 'emblem',
    emblem: 'star',
    accent: '#ffe378',
    price: 620,
    modGold: 186,
    modElixir: 'swift_tonic',
    flavor: 'Legendary emblem of free skies across the archipelago.',
    cardArt: './assets/cards/card_morning_star_relic.jpg',
  },
  prince_alaric_card: {
    id: 'prince_alaric_card',
    name: 'Prince Alaric',
    level: 5,
    unique: true,
    element: 'light',
    ranks: [10, 8, 7, 8],
    artType: 'portrait',
    spriteKey: 'alaric',
    price: 680,
    modGold: 204,
    modElixir: 'might_tonic',
    flavor: 'The Sun-Crowned Usurper whose golden halo commands the spire.',
    cardArt: './assets/cards/card_prince_alaric_card.jpg',
  },
  sky_queen_card: {
    id: 'sky_queen_card',
    name: 'The Sky-Queen',
    level: 5,
    unique: true,
    element: 'light',
    ranks: [10, 9, 8, 9],
    artType: 'portrait',
    spriteKey: 'sky_queen',
    price: 900,
    modGold: 270,
    modElixir: 'swift_tonic',
    flavor: 'Mythic card of Mist-Hollow’s unbeaten Triad Sovereign.',
    cardArt: './assets/cards/card_sky_queen_card.jpg',
  },
  first_falconer_card: {
    id: 'first_falconer_card',
    name: 'First Falconer',
    level: 5,
    unique: true,
    element: 'wind',
    ranks: [9, 10, 8, 9],
    artType: 'portrait',
    spriteKey: 'first_falconer',
    price: 920,
    modGold: 276,
    modElixir: 'might_tonic',
    flavor: 'Legendary founder of Banaue Aerie—claimed in the Mythic Trial of Mist-Hollow.',
    cardArt: './assets/cards/card_first_falconer_card.jpg',
  },
  drowned_queen_card: {
    id: 'drowned_queen_card',
    name: 'Ysolde, the Drowned Queen',
    level: 5,
    unique: true,
    element: 'water',
    ranks: [8, 9, 10, 7],
    artType: 'portrait',
    spriteKey: 'drowned_queen',
    price: 760,
    modGold: 228,
    modElixir: 'arcane_tonic',
    flavor: 'Grief that learned to wear a crown, and then to set it down.',
    cardArt: './assets/cards/card_drowned_queen_card.jpg',
  },
  sunken_crown_relic: {
    id: 'sunken_crown_relic',
    name: 'The Sunken Crown',
    level: 5,
    element: 'water',
    ranks: [10, 8, 7, 10],
    artType: 'emblem',
    emblem: 'tidecrown',
    accent: '#7fe6ff',
    price: 880,
    modGold: 264,
    modElixir: 'vital_tonic',
    flavor: 'Raised from the mist by a steady hand of cards.',
    cardArt: './assets/cards/card_sunken_crown_relic.jpg',
  },
  vaan_card: {
    id: 'vaan_card',
    name: 'Vaan (Sky-Pirate)',
    level: 5,
    unique: true,
    element: 'fire',
    ranks: [9, 8, 9, 8],
    artType: 'portrait',
    spriteKey: 'vaan',
    price: 820,
    modGold: 320,
    modElixir: 'swift_tonic',
    flavor: 'Hidden Sky-Pirate from Rabanastre—wins over Port Solis with speed and Red Spiral!',
    cardArt: './assets/cards/card_vaan_card.jpg',
  },

  // === ACT II · STORMWALL BASTION & FIRST SKY-VAULT CARDS (12 New Cards!) ===
  tempest_harpy_card: {
    id: 'tempest_harpy_card',
    name: 'Tempest Harpy',
    level: 2,
    element: 'wind',
    ranks: [6, 5, 4, 4],
    artType: 'portrait',
    spriteKey: 'tempest_harpy',
    price: 125,
    modGold: 38,
    modElixir: 'swift_tonic',
    flavor: 'Rides the eastern turbine updrafts with razor-tipped pinions.',
    cardArt: './assets/cards/card_tempest_harpy_card.jpg',
  },
  imperial_sapper_card: {
    id: 'imperial_sapper_card',
    name: 'Stormwall Sapper',
    level: 2,
    element: 'fire',
    ranks: [5, 6, 4, 4],
    artType: 'portrait',
    spriteKey: 'imperial_sapper',
    price: 130,
    modGold: 40,
    modElixir: 'might_tonic',
    flavor: 'Demolition grenadier guarding the brass turbine bridges.',
    cardArt: './assets/cards/card_imperial_sapper_card.jpg',
  },
  sky_alchemist_card: {
    id: 'sky_alchemist_card',
    name: 'Sky-Alchemist',
    level: 3,
    element: 'fire',
    ranks: [6, 7, 5, 5],
    artType: 'portrait',
    spriteKey: 'sky_alchemist',
    price: 245,
    modGold: 74,
    modElixir: 'arcane_tonic',
    flavor: 'Brews sulfur-aether flasks over Stormwall’s forge-vents.',
    cardArt: './assets/cards/card_sky_alchemist_card.jpg',
  },
  chrono_monk_card: {
    id: 'chrono_monk_card',
    name: 'Chrono Monk',
    level: 3,
    element: 'water',
    ranks: [5, 7, 6, 6],
    artType: 'portrait',
    spriteKey: 'chrono_monk',
    price: 255,
    modGold: 76,
    modElixir: 'arcane_tonic',
    flavor: 'Measures battles in stolen heartbeats inside the First Vault.',
    cardArt: './assets/cards/card_chrono_monk_card.jpg',
  },
  anchor_golem_card: {
    id: 'anchor_golem_card',
    name: 'Anchor Sentinel',
    level: 3,
    element: 'earth',
    ranks: [7, 6, 7, 5],
    artType: 'portrait',
    spriteKey: 'anchor_golem',
    price: 265,
    modGold: 80,
    modElixir: 'vital_tonic',
    flavor: 'Runestone colossus carved before the first ships sailed the clouds.',
    cardArt: './assets/cards/card_anchor_golem_card.jpg',
  },
  storm_forge_captain_card: {
    id: 'storm_forge_captain_card',
    name: 'Forge-Guard Captain',
    level: 3,
    element: 'earth',
    ranks: [7, 7, 5, 6],
    artType: 'portrait',
    spriteKey: 'storm_forge_captain',
    price: 275,
    modGold: 82,
    modElixir: 'might_tonic',
    flavor: 'Veteran shield-captain tempered beside Stormwall’s Great Anvil.',
    cardArt: './assets/cards/card_storm_forge_captain_card.jpg',
  },
  aether_valkyrie_card: {
    id: 'aether_valkyrie_card',
    name: 'Aether Valkyrie',
    level: 4,
    element: 'wind',
    ranks: [8, 7, 6, 7],
    artType: 'portrait',
    spriteKey: 'aether_valkyrie',
    price: 380,
    modGold: 115,
    modElixir: 'swift_tonic',
    flavor: 'Elite lancer of Stormwall’s eastern garrison, swift as fork lightning.',
    cardArt: './assets/cards/card_aether_valkyrie_card.jpg',
  },
  stormwall_turbine_card: {
    id: 'stormwall_turbine_card',
    name: 'Stormwall Turbine',
    level: 4,
    element: 'wind',
    ranks: [7, 8, 7, 7],
    artType: 'emblem',
    emblem: 'compass',
    accent: '#82d8ff',
    price: 420,
    modGold: 125,
    modElixir: 'swift_tonic',
    flavor: 'Colossal gilded sails turning eastern gales into boundless aether.',
    cardArt: './assets/cards/card_stormwall_turbine_card.jpg',
  },
  sky_vault_gate_card: {
    id: 'sky_vault_gate_card',
    name: 'First Vault Seal',
    level: 4,
    element: 'light',
    ranks: [8, 7, 8, 6],
    artType: 'emblem',
    emblem: 'star',
    accent: '#ffe282',
    price: 440,
    modGold: 132,
    modElixir: 'arcane_tonic',
    flavor: 'The bronze astrolabe lock guarding the Archipelago’s First Sky-Anchor.',
    cardArt: './assets/cards/card_sky_vault_gate_card.jpg',
  },
  archon_valerius_card: {
    id: 'archon_valerius_card',
    name: 'Archon Valerius',
    level: 5,
    unique: true,
    element: 'wind',
    ranks: [9, 9, 7, 9],
    artType: 'portrait',
    spriteKey: 'archon_valerius',
    price: 820,
    modGold: 280,
    modElixir: 'might_tonic',
    flavor: 'Storm-Marshal of the Eastern Wall—unbroken steel tempered by honor.',
    cardArt: './assets/cards/card_archon_valerius_card.jpg',
  },
  inquisitor_vespera_card: {
    id: 'inquisitor_vespera_card',
    name: 'Inquisitor Vespera',
    level: 5,
    unique: true,
    element: 'water',
    ranks: [8, 10, 8, 8],
    artType: 'portrait',
    spriteKey: 'inquisitor_vespera',
    price: 840,
    modGold: 290,
    modElixir: 'arcane_tonic',
    flavor: 'Keeper of the Bronze Veil who sought to preserve the skies in eternal stillness.',
    cardArt: './assets/cards/card_inquisitor_vespera_card.jpg',
  },
  sovereign_core_card: {
    id: 'sovereign_core_card',
    name: 'The Sovereign Core',
    level: 5,
    unique: true,
    element: 'light',
    ranks: [10, 9, 9, 8],
    artType: 'portrait',
    spriteKey: 'sovereign_echo',
    price: 920,
    modGold: 340,
    modElixir: 'vital_tonic',
    flavor: 'Heart of the First Sky-Anchor, awakened to judge whether mortals merit free skies.',
    cardArt: './assets/cards/card_sovereign_core_card.jpg',
  },
};

export const TRIAD_CARD_ORDER = Object.keys(TRIAD_CARDS).sort((a, b) => TRIAD_CARDS[a].level - TRIAD_CARDS[b].level);

// FF8 Triple Triad Rule: Special Character / Boss / Legend cards are strictly 1-of-a-kind (no duplicates!)
export function isUniqueTriadCard(cardId) {
  return !!TRIAD_CARDS[cardId]?.unique;
}

// Start with almost nothing — 5 humble Lv.1 starter cards!
export const STARTER_TRIAD_CARDS = [
  'village_sparrow',
  'militia_spear',
  'terrace_hound',
  'wood_buckler',
  'lantern_moth',
];

export const DEFAULT_TRIAD_DECK = [...STARTER_TRIAD_CARDS];

/** Total star level of a 5-card hand (each card's `level` is 1..5, so a hand weighs 5..25★). */
export function getDeckStars(cardIds = []) {
  return cardIds.reduce((sum, id) => sum + (TRIAD_CARDS[id]?.level || 0), 0);
}

/** Whether a 5-card hand obeys a table's Star Cap (`null` / `undefined` means Open format). */
export function isDeckLegalForCap(cardIds = [], maxStars = null) {
  return !maxStars || getDeckStars(cardIds) <= maxStars;
}

/** Short label for a table's deck weight limit. */
export function getDeckFormatLabel(maxStars = null) {
  return maxStars ? `★${maxStars} Cap` : 'Open';
}

// Booster Packs available in City Card Shops!
export const BOOSTER_PACKS = {
  aerie_pack: {
    id: 'aerie_pack',
    name: 'Aerie Beginner Pack',
    price: 100,
    count: 3,
    rarity: 'common',
    desc: '3 highland cards from Banaue & borderlands (Lv.1–2, ideal for Commoner tables).',
    pool: [
      { id: 'village_sparrow', w: 14 },
      { id: 'militia_spear', w: 14 },
      { id: 'terrace_hound', w: 14 },
      { id: 'wood_buckler', w: 14 },
      { id: 'lantern_moth', w: 14 },
      { id: 'crimson_lancer', w: 15 },
      { id: 'imperial_archer', w: 15 },
      { id: 'cloud_koi', w: 15 },
      { id: 'sky_poacher', w: 15 },
      { id: 'haribon', w: 10 },
      { id: 'banaue_arch', w: 10 },
      { id: 'watchtower_anchor', w: 9 },
    ],
  },
  solis_pack: {
    id: 'solis_pack',
    name: 'Port Solis Collector Pack',
    price: 240,
    count: 3,
    rarity: 'rare',
    desc: '3 curated Port Solis cards (guaranteed Lv.2, chance of Lv.3 Harbor & Hero Aces!).',
    pool: [
      { id: 'synod_mage', w: 13 },
      { id: 'haribon', w: 11 },
      { id: 'watchtower_anchor', w: 11 },
      { id: 'banaue_arch', w: 11 },
      { id: 'solis_skiff', w: 15 },
      { id: 'ember_brazier', w: 14 },
      { id: 'dusk_owl', w: 14 },
      { id: 'harbor_lighthouse', w: 15 },
      { id: 'dock_reaver', w: 14 },
      { id: 'kaelen_card', w: 6 },
      { id: 'astrid_card', w: 6 },
      { id: 'golden_rose_crest', w: 8 },
      { id: 'smuggler_compass', w: 7 },
    ],
  },
  observatory_pack: {
    id: 'observatory_pack',
    name: 'Astral Observatory Pack',
    price: 460,
    count: 3,
    rarity: 'epic',
    desc: '3 elite Observatory cards (Lv.3–4 guaranteed, rare chance of Level 5 Legends!).',
    pool: [
      { id: 'tala_card', w: 9 },
      { id: 'kaelen_card', w: 9 },
      { id: 'astrid_card', w: 9 },
      { id: 'captain_varo', w: 9 },
      { id: 'golden_rose_crest', w: 10 },
      { id: 'smuggler_compass', w: 10 },
      { id: 'lion_templar', w: 10 },
      { id: 'mist_arcanist_card', w: 10 },
      { id: 'lucian_card', w: 11 },
      { id: 'elowen_card', w: 11 },
      { id: 'warden_malrik', w: 10 },
      { id: 'corvus_card', w: 9 },
      { id: 'dorian_ace', w: 7 },
      { id: 'corsair_flagship', w: 7 },
      { id: 'haribon_matriarch', w: 6 },
      { id: 'morning_star_relic', w: 4 },
      { id: 'prince_alaric_card', w: 2 },
      { id: 'vaan_card', w: 2 },
    ],
  },
  stormwall_pack: {
    id: 'stormwall_pack',
    name: 'Stormwall Sovereign Pack',
    price: 520,
    count: 3,
    rarity: 'epic',
    desc: '3 Act II Stormwall & First Vault cards (Lv.2–4 guaranteed, rare chance of Act II Legends!).',
    pool: [
      { id: 'tempest_harpy_card', w: 14 },
      { id: 'imperial_sapper_card', w: 14 },
      { id: 'sky_alchemist_card', w: 14 },
      { id: 'chrono_monk_card', w: 14 },
      { id: 'anchor_golem_card', w: 13 },
      { id: 'storm_forge_captain_card', w: 13 },
      { id: 'aether_valkyrie_card', w: 10 },
      { id: 'stormwall_turbine_card', w: 9 },
      { id: 'sky_vault_gate_card', w: 8 },
      { id: 'archon_valerius_card', w: 3 },
      { id: 'inquisitor_vespera_card', w: 2 },
      { id: 'sovereign_core_card', w: 1 },
    ],
  },
};

/** Draws the cards of a pack. A unique card that is owned, or already in this pack, is never drawn again. */
export function rollBoosterPack(packId, ownedCards = {}, random = Math.random) {
  const pack = BOOSTER_PACKS[packId];
  if (!pack) return [];
  const pulls = [];
  for (let i = 0; i < pack.count; i++) {
    const pool = pack.pool.filter(({ id }) => !isUniqueTriadCard(id) || !(ownedCards[id] > 0 || pulls.includes(id)));
    let r = random() * pool.reduce((sum, entry) => sum + entry.w, 0);
    pulls.push((pool.find((entry) => (r -= entry.w) <= 0) ?? pool[0]).id);
  }
  return pulls;
}

// Card-Mod Elixirs (FF8 Quezacotl Card-Mod inspired permanent hero upgrades from duplicate cards!)
export const CARD_MOD_ELIXIRS = {
  might_tonic: {
    id: 'might_tonic',
    name: 'Forge-Might Draught',
    stat: 'atk',
    amount: 2,
    label: '+2 ATK',
    desc: 'Permanently increases a chosen hero’s Attack by +2.',
  },
  arcane_tonic: {
    id: 'arcane_tonic',
    name: 'Starlight Ink Vial',
    stat: 'mag',
    amount: 2,
    label: '+2 MAG',
    desc: 'Permanently increases a chosen hero’s Magic by +2.',
  },
  swift_tonic: {
    id: 'swift_tonic',
    name: 'Zephyr Plume Extract',
    stat: 'spd',
    amount: 1,
    label: '+1 SPD',
    desc: 'Permanently increases a chosen hero’s Speed by +1 (faster turns!).',
  },
  vital_tonic: {
    id: 'vital_tonic',
    name: 'Aegis Heart Tonic',
    stat: 'maxHp',
    amount: 8,
    label: '+8 HP',
    desc: 'Permanently increases a chosen hero’s Max HP by +8.',
  },
};

// Company-Wide Permanent Stat Blessings for Collecting Unique Cards — the last one asks for the whole album!
export const DECK_MASTERY_TIERS = [
  {
    id: 'tier_1',
    needed: 8,
    name: 'Scout’s Foresight',
    stats: { crit: 3 },
    summary: '+3% CRIT to all heroes',
  },
  {
    id: 'tier_2',
    needed: 13,
    name: 'Tactician’s Edge',
    stats: { atk: 1, mag: 1 },
    summary: '+1 ATK · +1 MAG to all heroes',
  },
  {
    id: 'tier_3',
    needed: 19,
    name: 'Royal Gambit',
    stats: { maxHp: 8, def: 1, res: 1 },
    summary: '+8 HP · +1 DEF · +1 RES to all heroes',
  },
  {
    id: 'tier_4',
    needed: 24,
    name: 'Archipelago Shark',
    stats: { atk: 1, mag: 1, spd: 1, crit: 4 },
    summary: '+1 ATK/MAG · +1 SPD · +4% CRIT to all heroes',
  },
  {
    id: 'tier_5',
    needed: 30,
    name: 'Sovereign of Sunken Crowns',
    stats: { mov: 1, atk: 2, mag: 2 },
    summary: '+1 MOV · +2 ATK · +2 MAG to all heroes',
  },
  {
    id: 'tier_6',
    needed: 36,
    name: 'Keeper of the Long Table',
    stats: { maxHp: 7, def: 1, res: 1 },
    summary: '+7 HP · +1 DEF · +1 RES to all heroes',
  },
  {
    id: 'tier_7',
    needed: TRIAD_CARD_ORDER.length,
    name: 'Every Story Told',
    stats: { atk: 1, mag: 1, spd: 1, crit: 3 },
    summary: '+1 ATK/MAG · +1 SPD · +3% CRIT to all heroes',
  },
];

// =========================================================================
// WORLD TRIAD OPPONENTS (Integrated Across All 6 Cities, Rivals & Tournaments!)
// =========================================================================
/**
 * `difficulty` says how well an opponent thinks (see PLAY_STYLES). `rating` is what the player sees: how hard the table
 * is with the cards a traveler owns on the first visit, by the matches a casual player wins in the playtest lab.
 * 1: about half, 2: about a third, 3: about a fifth, 4: fewer than 15 of 100. Neither has to do with a Star Cap.
 */
export const TRIAD_CHALLENGERS = [
  // --- BANAUE AERIE (Act I: Lv.1–2 Commoner Tables) ---
  {
    id: 'tomas_fisher',
    cityId: 'banaue_aerie',
    name: 'Old Tomas',
    title: 'Terrace Fisherman',
    spriteKey: 'old_tomas',
    difficulty: 1,
    rating: 1,
    maxStars: 8,
    rules: { same: false, plus: false, elemental: false },
    rulesLabel: 'Banaue · ★8 Cap · Basic Capture',
    quote: '“Care for a friendly hand while the morning mist clears? Humble village cards only—just like the old days!”',
    winQuote: '“Sharp eye, Tala! Take whichever card caught your fancy—and check the Wind-Bell Alcove sometime.”',
    loseQuote: '“Heh, old fishermen still know a trick or two! Try putting your highest edge facing the center.”',
    drawQuote: '“Five and five! The river keeps half and gives half. Fair is fair.”',
    deck: ['crimson_lancer', 'cloud_koi', 'village_sparrow', 'militia_spear', 'wood_buckler'],
    firstWinGold: 45,
    repeatWinGold: 20,
    firstWinRep: 20,
    firstWinShards: 1,
    firstWinItem: null,
  },
  {
    id: 'bayani_terrace',
    cityId: 'banaue_aerie',
    name: 'Bayani',
    title: 'Terrace Wind-Reader',
    spriteKey: 'banaue_bayani',
    difficulty: 1,
    rating: 2,
    maxStars: 8,
    rules: { same: false, plus: false, elemental: true },
    rulesLabel: 'Banaue · ★8 Cap · Elemental',
    quote: '“Dalisay says I spend too much time shuffling on the terrace steps. Let’s see if you can read the Elemental wind tiles!”',
    winQuote: '“Well played, Tala! Match your card’s element to the glowing stone and even a sparrow hits like a hawk.”',
    loseQuote: '“Haha! Watch those glowing Elemental squares—wrong element takes one off every edge!”',
    drawQuote: '“Even as two terrace walls! Shuffle again before Dalisay calls us for supper.”',
    deck: ['banaue_arch', 'sky_poacher', 'imperial_archer', 'terrace_hound', 'cloud_koi'],
    firstWinGold: 55,
    repeatWinGold: 24,
    firstWinRep: 22,
    firstWinShards: 1,
    firstWinItem: null,
  },
  {
    id: 'kaelen_camp',
    cityId: 'banaue_aerie',
    name: 'Kaelen Vance',
    title: 'Sky-Corsair Partner',
    spriteKey: 'kaelen',
    difficulty: 1,
    rating: 2,
    maxStars: 9,
    rules: { same: false, plus: false, elemental: false },
    rulesLabel: 'Banaue · ★9 Cap · Basic Capture',
    quote: '“Think you can beat a sky-corsair with a light hand, boss? Win and I’ll hand over my lucky feather charm.”',
    winQuote: '“Alright, alright—you read my hand clean! Take your pick of my cards.”',
    loseQuote: '“Haha! Never bet against a sky-corsair. Swap a stronger corner card in and run it back.”',
    drawQuote: '“A tie? My coin just landed on its edge. Go on, one more!”',
    deck: ['haribon', 'sky_poacher', 'cloud_koi', 'village_sparrow', 'militia_spear'],
    firstWinGold: 65,
    repeatWinGold: 28,
    firstWinRep: 25,
    firstWinShards: 1,
    firstWinItem: 'hawk_feather_charm',
  },
  {
    id: 'elder_mateo',
    cityId: 'banaue_aerie',
    name: 'Elder Mateo',
    title: 'Aerie Keeper',
    spriteKey: 'elder_mateo',
    difficulty: 2,
    rating: 3,
    maxStars: 10,
    rules: { same: true, plus: false, elemental: false },
    rulesLabel: 'Banaue · ★10 Cap · Same + Combo',
    quote: '“Before you sail to Port Solis, learn the Same rule—two matching edges turn the tide even with modest cards.”',
    winQuote: '“You’ve mastered the old Aerie ways, Tala. Carry my blessing across the archipelago.”',
    loseQuote: '“Match two adjacent ranks at once to trigger a Same flip—you’ll need it in Port Solis.”',
    drawQuote: '“Balance. The terraces were built on it, Tala. Shall we disturb it once more?”',
    deck: ['banaue_arch', 'watchtower_anchor', 'haribon', 'lantern_moth', 'wood_buckler'],
    firstWinGold: 90,
    repeatWinGold: 38,
    firstWinRep: 35,
    firstWinShards: 1,
    firstWinItem: 'sky_scout_tunic',
  },

  // --- PORT SOLIS (Act I Harbor: Lv.2 Core + First Lv.3 Aces) ---
  {
    id: 'nando_pier',
    cityId: 'port_solis',
    name: 'Nando',
    title: 'Harbor Tide-Caller',
    spriteKey: 'nando',
    difficulty: 2,
    rating: 2,
    maxStars: 10,
    rules: { same: false, plus: false, elemental: false, tide: true, fallenAce: true },
    rulesLabel: 'Harbor Pier · ★10 Cap · The Tide · Fallen Ace',
    quote: '“Harbor rules, Falconer! After three cards the water drops, and for the next two the low numbers win—so don’t leave your humble Lv.1 cards at home!”',
    winQuote: '“Hah! You rode the low water like a born sailor. Pick a prize from my crate!”',
    loseQuote: '“Caught you at low tide! Save a Cloud Koi or Sparrow for when the water drops.”',
    drawQuote: '“Dead slack water! Wait for the next swell and deal again.”',
    deck: ['harbor_lighthouse', 'dock_reaver', 'solis_skiff', 'synod_mage', 'cloud_koi'],
    firstWinGold: 105,
    repeatWinGold: 42,
    firstWinRep: 35,
    firstWinShards: 1,
    firstWinItem: null,
  },
  {
    id: 'astrid_table',
    cityId: 'port_solis',
    name: 'Astrid',
    title: 'Rose-Crest Tactician',
    spriteKey: 'astrid',
    difficulty: 2,
    rating: 2,
    maxStars: 11,
    rules: { same: true, plus: false, elemental: false },
    rulesLabel: 'Port Solis · ★11 Cap · Same + Combo',
    quote: '“Knightly officers train strategy under strict weight limits—one Ace, four steady supporters. Watch for matching Same ranks!”',
    winQuote: '“Well played! A sharp flanking mind serves us on both board and bridge.”',
    loseQuote: '“A steady defense wins the table. Try matching two edges at once for a Same flip!”',
    drawQuote: '“An honorable stand-off. Neither of us left a gate open.”',
    deck: ['astrid_card', 'banaue_arch', 'watchtower_anchor', 'synod_mage', 'harbor_lighthouse'],
    firstWinGold: 120,
    repeatWinGold: 48,
    firstWinRep: 40,
    firstWinShards: 1,
    firstWinItem: 'gamblers_dice',
  },
  {
    id: 'dorian_rival_1',
    cityId: 'port_solis',
    name: 'Dorian Hale',
    title: 'Rival Card Prodigy',
    spriteKey: 'dorian',
    difficulty: 2,
    rating: 3,
    maxStars: 11,
    rules: { same: true, plus: false, elemental: true },
    rulesLabel: 'Port Solis · ★11 Cap · Same · Elemental',
    quote: '“A mountain falconer at the Gilded Lantern? Cute. I even won your partner’s card in a bet—let’s see if your hand survives Port Solis!”',
    winQuote: '“W-what?! Lucky draw! Don’t get comfortable, Tala—I’ll bring out my real Ace at the Observatory!”',
    loseQuote: '“Too slow, Aerie girl! Tune your elements at Sable’s shop and come back when you’re serious.”',
    drawQuote: '“A draw?! That is… basically a win for me. Basically.”',
    deck: ['kaelen_card', 'solis_skiff', 'ember_brazier', 'harbor_lighthouse', 'crimson_lancer'],
    firstWinGold: 150,
    repeatWinGold: 55,
    firstWinRep: 55,
    firstWinShards: 2,
    firstWinItem: 'eagle_eye_monocle',
  },
  {
    id: 'dock_smuggler',
    cityId: 'port_solis',
    name: 'Vex the Smuggler',
    title: 'Back-Alley Shark',
    spriteKey: 'vex',
    difficulty: 3,
    rating: 3,
    maxStars: 12,
    rules: { same: true, plus: true, elemental: false },
    rulesLabel: 'Back-Alley · ★12 Cap · Same · Plus · Combo',
    quote: '“Beat me under Alley rules—Same AND Plus, twelve stars max—and I’ll give you the password to the Shadow Broker’s cellar.”',
    winQuote: '“Heh… sharp as a kampilan. Tell the Shadow Broker ‘North Wind Pays.’ And take my compass.”',
    loseQuote: '“Alley rules don’t forgive sloppy sums! Watch the Plus pairs before you drop.”',
    drawQuote: '“Nobody pays, nobody talks. My favorite kind of evening. Again?”',
    deck: ['smuggler_compass', 'dock_reaver', 'dusk_owl', 'synod_mage', 'sky_poacher'],
    firstWinGold: 165,
    repeatWinGold: 60,
    firstWinRep: 55,
    firstWinShards: 2,
    firstWinItem: null,
  },
  {
    id: 'vaan_sky_pirate',
    cityId: 'port_solis',
    name: 'Vaan',
    title: 'Rabanastre Sky-Pirate',
    spriteKey: 'vaan',
    difficulty: 3,
    rating: 3,
    maxStars: 12,
    rules: { same: false, plus: true, elemental: true, fallenAce: true },
    rulesLabel: 'Secret Pier · ★12 Cap · Plus · Elemental · Fallen Ace',
    quote: '“Looking for a real sky-pirate? Beat my Port Solis scrappers under Fallen Ace & Plus and I’ll sign onto your crew!”',
    winQuote: '“Whoa—now THAT was a combo! Alright, Tala, count me in. Point me at the biggest airship you’ve got!”',
    loseQuote: '“Haha, gotta be quicker than that! Watch the Elemental tiles and run it back anytime!”',
    drawQuote: '“A tie? No way. Shuffle up—nobody leaves until somebody wins!”',
    deck: ['kaelen_card', 'smuggler_compass', 'solis_skiff', 'dock_reaver', 'sky_poacher'],
    firstWinGold: 200,
    repeatWinGold: 72,
    firstWinRep: 75,
    firstWinShards: 2,
    firstWinItem: 'mythril_blade',
  },

  // --- WEEPING WATCHTOWER (Midgame: Lv.3 Core + First Lv.4 Hero Aces) ---
  {
    id: 'brenna_garrison',
    cityId: 'watchtower_outpost',
    name: 'Gate Guard Brenna',
    title: 'Outpost Tactician',
    spriteKey: 'brenna',
    difficulty: 2,
    rating: 2,
    maxStars: 12,
    rules: { same: true, plus: false, elemental: true },
    rulesLabel: 'Watchtower · ★12 Cap · Same · Elemental',
    quote: '“Cold wind off the gorge, Falconer! Sit by the brazier for a ★12 Garrison match before you march on Malrik’s ridge.”',
    winQuote: '“Steady nerves! If you read Malrik’s flank half that cleanly, this watchtower is already ours.”',
    loseQuote: '“Hah! Nine fires keep me sharp. Watch the Fire and Light tiles next hand!”',
    drawQuote: '“A stalemate on the cliff edge. Pour more tea and deal again!”',
    deck: ['captain_varo', 'ember_brazier', 'watchtower_anchor', 'dusk_owl', 'crimson_lancer'],
    firstWinGold: 155,
    repeatWinGold: 56,
    firstWinRep: 50,
    firstWinShards: 2,
    firstWinItem: null,
  },
  {
    id: 'lucian_table',
    cityId: 'watchtower_outpost',
    name: 'Lucian',
    title: 'Exiled Sky-Dragoon',
    spriteKey: 'lucian',
    difficulty: 3,
    rating: 2,
    maxStars: 15,
    rules: { same: true, plus: true, elemental: false },
    rulesLabel: 'Watchtower · ★15 Cap · Same · Plus · Combo',
    quote: '“No soft rules up on the cliffs—Same and Plus are both live. Beat my Dragoon hand and this gale mantle is yours.”',
    winQuote: '“Tch… didn’t see that Plus chain coming. Earned it fair and square.”',
    loseQuote: '“Check the sums of adjacent sides before you drop your card—Plus flips the whole board.”',
    drawQuote: '“Hm. Lances crossed, and nobody unhorsed. Once more.”',
    deck: ['lucian_card', 'lion_templar', 'captain_varo', 'ember_brazier', 'dusk_owl'],
    firstWinGold: 185,
    repeatWinGold: 68,
    firstWinRep: 65,
    firstWinShards: 2,
    firstWinItem: 'sky_sovereign_cloak',
  },
  {
    id: 'elowen_table',
    cityId: 'watchtower_outpost',
    name: 'Elowen',
    title: 'Lantern Keeper',
    spriteKey: 'elowen',
    difficulty: 3,
    rating: 2,
    maxStars: 14,
    rules: { same: false, plus: false, elemental: true, tide: true },
    rulesLabel: 'Watchtower · ★14 Cap · Elemental · The Tide',
    quote: '“The waterfall mist rises and falls like a tide across the board—pack both a bright lantern and a humble moth!”',
    winQuote: '“Warmly played, Tala! May this sanctuary blessing shield you at the Observatory.”',
    loseQuote: '“Mind the tide and the elemental tiles—both strength and humility have their turn.”',
    drawQuote: '“Two lanterns, one light. Shall we play until one of them burns brighter?”',
    deck: ['elowen_card', 'golden_rose_crest', 'watchtower_anchor', 'haribon', 'lantern_moth'],
    firstWinGold: 180,
    repeatWinGold: 65,
    firstWinRep: 60,
    firstWinShards: 2,
    firstWinItem: 'aegis_signet',
  },

  // --- OBSERVATORY QUARTER (Late Act I: Lv.3–4 Elite + First Lv.5 Legends) ---
  {
    id: 'ansel_salon',
    cityId: 'observatory_quarter',
    name: 'Ansel',
    title: 'Circle of Four · Scribe',
    spriteKey: 'obs_ansel',
    difficulty: 3,
    rating: 2,
    maxStars: 15,
    rules: { same: false, plus: true, elemental: true, fallenAce: true },
    rulesLabel: 'Observatory · ★15 Cap · Plus · Elemental · Fallen Ace',
    quote: '“Before you challenge Dorian or Corvus, test your geometry at the scholar’s table—here, humble twos topple proud Aces!”',
    winQuote: '“Exquisite calculation! The Starlight Salon will remember that Plus chain.”',
    loseQuote: '“A flaw in your angles—check your sums and guard your Aces against humble edges.”',
    drawQuote: '“Symmetry! Almost as pleasing as a clean constellation. Once more?”',
    deck: ['golden_rose_crest', 'mist_arcanist_card', 'chrono_monk_card', 'dusk_owl', 'synod_mage'],
    firstWinGold: 210,
    repeatWinGold: 75,
    firstWinRep: 70,
    firstWinShards: 2,
    firstWinItem: null,
  },
  {
    id: 'dorian_rival_2',
    cityId: 'observatory_quarter',
    name: 'Dorian Hale (Evolved)',
    title: 'Circle of Four · Spade',
    spriteKey: 'dorian',
    difficulty: 3,
    rating: 2,
    maxStars: 16,
    rules: { same: true, plus: true, elemental: true },
    rulesLabel: 'Observatory · ★16 Cap · Same · Plus · Elemental',
    quote: '“Didn’t think I’d make it to the Starlight Salon before you, Tala? Meet my real Ace—my rebuilt deck is unbeatable!”',
    winQuote: '“…Okay, I admit it. You’re the real deal. Take my Ace—and go beat Corvus for both of us!”',
    loseQuote: '“Ha! Told you I’ve been grinding the Observatory tables! Rematch anytime.”',
    drawQuote: '“Even?! After all that practice? Sit down, we are not done!”',
    deck: ['dorian_ace', 'corsair_flagship', 'smuggler_compass', 'solis_skiff', 'ember_brazier'],
    firstWinGold: 230,
    repeatWinGold: 82,
    firstWinRep: 80,
    firstWinShards: 3,
    firstWinItem: 'amber_focus_ring',
  },
  {
    id: 'corvus_master',
    cityId: 'observatory_quarter',
    name: 'Corvus',
    title: 'Observatory Grandmaster',
    spriteKey: 'corvus',
    difficulty: 4,
    rating: 4,
    rules: { same: true, plus: true, elemental: true },
    rulesLabel: 'Observatory · Open · Same · Plus · Elemental',
    quote: '“Alaric and I played this game for years in the Observatory. Bring your finest Open hand and see if you can claim his card.”',
    winQuote: '“Magnificent. Not even the Sun-Crowned could break that formation. The Astral Ring is yours.”',
    loseQuote: '“Respect the elemental ley-tiles—a single +1 decides who captures whom. Only Same and Plus look past them.”',
    drawQuote: '“Equilibrium. Rarer than victory, and far more interesting.”',
    deck: ['prince_alaric_card', 'morning_star_relic', 'corvus_card', 'warden_malrik', 'mist_arcanist_card'],
    firstWinGold: 300,
    repeatWinGold: 100,
    firstWinRep: 110,
    firstWinShards: 3,
    firstWinItem: 'astral_crown_signet',
  },

  // --- SECRET ISLE: MIST-HOLLOW SHRINE (HIDDEN LEGENDARY CHAMPION!) ---
  {
    id: 'sky_queen_boss',
    cityId: 'mist_hollow',
    name: 'The Sky-Queen',
    title: 'Mythic Triad Sovereign',
    spriteKey: 'sky_queen',
    difficulty: 4,
    rating: 4,
    rules: { same: true, plus: true, elemental: true },
    rulesLabel: 'Mist-Hollow · Open · Same · Plus · Elemental',
    quote: '“Few mortals find the road through the mist. Show me a hand worthy of the First Falconer’s Diadem.”',
    winQuote: '“Astonishing… The winds themselves bow to your strategy, Tala. My card and diadem belong to you.”',
    loseQuote: '“Return when your collection is stronger, Star-Blade. The mist waits patiently.”',
    drawQuote: '“The wind holds its breath between us. Breathe, Star-Blade, and play again.”',
    deck: ['sky_queen_card', 'prince_alaric_card', 'morning_star_relic', 'haribon_matriarch', 'tala_card'],
    firstWinGold: 460,
    repeatWinGold: 155,
    firstWinRep: 180,
    firstWinShards: 5,
    firstWinItem: 'first_falconer_crown',
  },

  // --- THE BOUNTY BOARD’S BEATEN CAPTAINS (EACH BRINGS A HOUSE RULE) ---
  {
    id: 'reyna_table',
    cityId: 'port_solis',
    name: 'Captain Reyna',
    title: 'Corsair at Leisure',
    spriteKey: 'captain_reyna',
    difficulty: 4,
    rating: 2,
    rules: { same: false, plus: true, elemental: true, fallenAce: true },
    rulesLabel: 'Corsair Rules · Open · Plus · Elemental · Fallen Ace',
    quote: '“You sank my ship, Falconer. The least you can do is lose at cards—I even picked up a Rabanastre legend on the sky-lanes!”',
    winQuote: '“Ha! Outdrawn on deck and at the table. Drinks are on me.”',
    loseQuote: '“And that is how a corsair takes back her pride. The smallest fish sinks the proudest Ace, darling.”',
    drawQuote: '“Even hands, even stakes. Careful, Falconer, I could get used to this.”',
    deck: ['captain_reyna', 'vaan_card', 'corsair_flagship', 'harbor_lighthouse', 'cloud_koi'],
    firstWinGold: 240,
    repeatWinGold: 82,
    firstWinRep: 80,
    firstWinShards: 3,
    firstWinItem: null,
    isUnlocked: (camp) => camp.isContractCleared('ctr_reyna'),
  },
  {
    id: 'hadrik_table',
    cityId: 'watchtower_outpost',
    name: 'Warlord Hadrik',
    title: 'Storm of the Canyon',
    spriteKey: 'hadrik',
    difficulty: 4,
    rating: 1,
    rules: { same: true, plus: true, elemental: false, sameWall: true },
    rulesLabel: 'Canyon Rules · Open · Same Wall · Plus',
    quote: '“You beat me with steel. Cards need patience. I have been practicing.”',
    winQuote: '“Hm. Patience, it seems, needs more practice.”',
    loseQuote: '“The canyon keeps score, little eagle. Lean an Ace against the wall, and the wall fights beside you.”',
    drawQuote: '“Neither storm nor stone gives way. Good. Again.”',
    deck: ['warlord_hadrik', 'warden_malrik', 'captain_varo', 'lion_templar', 'imperial_archer'],
    firstWinGold: 285,
    repeatWinGold: 95,
    firstWinRep: 95,
    firstWinShards: 3,
    firstWinItem: null,
    isUnlocked: (camp) => camp.isContractCleared('ctr_hadrik'),
  },
  {
    id: 'aldric_table',
    cityId: 'mist_hollow',
    name: 'Sir Aldric',
    title: 'The Last Lion',
    spriteKey: 'sir_aldric',
    difficulty: 4,
    rating: 2,
    rules: { same: true, plus: true, elemental: true, suddenDeath: true },
    rulesLabel: 'Oath Rules · Open · Same · Plus · Elemental · Sudden Death',
    quote: '“The old court played by candlelight. Indulge a tired knight, my lady.”',
    winQuote: '“Well played. My queen would have liked you.”',
    loseQuote: '“Forgive me. Three centuries leave time to study. A knight plays on until the field is decided.”',
    drawQuote: '“A field shared. In my day that called for a toast, and then another round.”',
    deck: ['sir_aldric_card', 'elowen_card', 'golden_rose_crest', 'lion_templar', 'watchtower_anchor'],
    firstWinGold: 330,
    repeatWinGold: 110,
    firstWinRep: 110,
    firstWinShards: 3,
    firstWinItem: null,
    isUnlocked: (camp) => camp.isContractCleared('ctr_lion_oath'),
  },
  {
    id: 'ysolde_table',
    cityId: 'mist_hollow',
    name: 'Ysolde',
    title: 'The Queen at Peace',
    spriteKey: 'ysolde',
    difficulty: 4,
    rating: 2,
    rules: { same: true, plus: false, elemental: false, tide: true },
    rulesLabel: 'Tidal Rules · Open · The Tide · Same',
    quote: '“I had forgotten that water can also play. Sit with me a while.”',
    winQuote: '“So light, to lose. Thank you.”',
    loseQuote: '“The tide always comes back, dear one. Low water lasts for two cards. Meet it with your smallest number.”',
    drawQuote: '“The water cannot choose between us. How lovely.”',
    deck: ['drowned_queen_card', 'haribon_matriarch', 'mist_arcanist_card', 'cloud_koi', 'village_sparrow'],
    firstWinGold: 440,
    repeatWinGold: 145,
    firstWinRep: 150,
    firstWinShards: 3,
    firstWinItem: null,
    isUnlocked: (camp) => camp.completedChapters.includes(7),
  },

  // --- STORMWALL BASTION ACT II MASTERS ---
  {
    id: 'signe_rampart',
    cityId: 'stormwall_bastion',
    name: 'Valkyrie Signe',
    title: 'Stormwall Vanguard',
    spriteKey: 'signe',
    difficulty: 3,
    rating: 1,
    maxStars: 16,
    rules: { same: true, plus: false, elemental: true, sameWall: true },
    rulesLabel: 'Stormwall · ★16 Cap · Same Wall · Elemental',
    quote: '“Before you challenge Marshal Valerius on the bridge, warm up against Stormwall’s vanguard—mind the Same Wall rims!”',
    winQuote: '“Clean break! You read the wind-wall like a seasoned Stormwall lancer.”',
    loseQuote: '“Ha! The ramparts hold! Keep your corner edges sealed against the rim.”',
    drawQuote: '“Wind against wind, neither bending. Again!”',
    deck: ['aether_valkyrie_card', 'storm_forge_captain_card', 'sky_alchemist_card', 'tempest_harpy_card', 'imperial_sapper_card'],
    firstWinGold: 320,
    repeatWinGold: 105,
    firstWinRep: 105,
    firstWinShards: 3,
    firstWinItem: null,
  },
  {
    id: 'valerius_table',
    cityId: 'stormwall_bastion',
    name: 'Archon Valerius',
    title: 'Storm-Marshal at Ease',
    spriteKey: 'archon_valerius',
    difficulty: 4,
    rating: 2,
    rules: { same: true, plus: true, elemental: true, sameWall: true },
    rulesLabel: 'Stormwall Rules · Open · Same Wall · Plus · Elemental',
    quote: '“You broke my Valkyrie Wing on the ramparts. Now let us see how your mind commands nine squares.”',
    winQuote: '“Hah! Sharp as lightning, Falconer. Stormwall salutes a true Grandmaster.”',
    loseQuote: '“Steel bends before it breaks—guard your wall-edges next hand!”',
    drawQuote: '“An even stalemate worthy of Stormwall’s forge. Deal again!”',
    deck: ['archon_valerius_card', 'aether_valkyrie_card', 'stormwall_turbine_card', 'storm_forge_captain_card', 'tempest_harpy_card'],
    firstWinGold: 460,
    repeatWinGold: 150,
    firstWinRep: 150,
    firstWinShards: 4,
    firstWinItem: null,
    isUnlocked: (camp) => camp.completedChapters.includes(8),
  },
  {
    id: 'vespera_table',
    cityId: 'stormwall_bastion',
    name: 'High Inquisitor Vespera',
    title: 'Keeper of the Vault',
    spriteKey: 'inquisitor_vespera',
    difficulty: 4,
    rating: 2,
    rules: { same: true, plus: true, elemental: true, fallenAce: true, suddenDeath: true },
    rulesLabel: 'Vault Rules · Open · Same · Plus · Elemental · Fallen Ace · Sudden Death',
    quote: '“The Vault stands open to the dawn. Care to wager your finest aces against three centuries of discipline?”',
    winQuote: '“Remarkable poise. Perhaps freedom truly is sharper than stasis.”',
    loseQuote: '“Even the proudest Ace falls to patience. Return when your hand is steadier.”',
    drawQuote: '“Perfect equilibrium. The Vault respects a worthy adversary.”',
    deck: ['inquisitor_vespera_card', 'sky_vault_gate_card', 'anchor_golem_card', 'chrono_monk_card', 'sky_alchemist_card'],
    firstWinGold: 520,
    repeatWinGold: 170,
    firstWinRep: 170,
    firstWinShards: 4,
    firstWinItem: null,
    isUnlocked: (camp) => camp.completedChapters.includes(9),
  },
];

// Repeatable Knockout Tournaments!
export const TRIAD_TOURNAMENTS = [
  {
    id: 'solis_open',
    cityId: 'port_solis',
    name: 'Port Solis Open Cup',
    entryFee: 75,
    minRep: 60,
    maxStars: 12,
    rules: { same: true, plus: false, elemental: true },
    rulesLabel: '★12 Cap · Same · Elemental',
    rounds: [{ challenger: 'bayani_terrace', rating: 1 }, 'nando_pier', { challenger: 'dorian_rival_1', rating: 2 }],
    prizeGold: 220,
    prizeRep: 75,
    prizeShards: 2,
    prizeCard: 'golden_rose_crest',
    prizePack: 'solis_pack',
    desc: 'Win 3 consecutive Tactician (★12 Cap) matches at the Gilded Lantern to claim the Golden Rose Crest & a Port Solis Pack!',
  },
  {
    id: 'observatory_invitational',
    cityId: 'observatory_quarter',
    name: 'Observatory Grand Invitational',
    entryFee: 145,
    minRep: 200,
    rules: { same: true, plus: true, elemental: true },
    rulesLabel: 'Open · Same · Plus · Elemental',
    rounds: ['ansel_salon', { challenger: 'dorian_rival_2', rating: 2 }, 'corvus_master'],
    prizeGold: 400,
    prizeRep: 140,
    prizeShards: 4,
    prizeCard: 'morning_star_relic',
    prizePack: 'observatory_pack',
    desc: 'The archipelago’s premier 3-round salon championship. Defeat the Circle masters to win The Morning Star!',
  },
  {
    id: 'mist_sovereign_cup',
    cityId: 'mist_hollow',
    name: 'Mist-Hollow Sovereign Cup',
    entryFee: 220,
    minRep: 340,
    rules: { same: true, plus: true, elemental: true },
    rulesLabel: 'Master Rules · All Active',
    rounds: [{ challenger: 'dorian_rival_2', rating: 4 }, 'corvus_master', 'sky_queen_boss'],
    prizeGold: 640,
    prizeRep: 200,
    prizeShards: 6,
    prizeCard: 'first_falconer_card',
    prizePack: 'observatory_pack',
    desc: 'The ultimate 3-round Triad gauntlet above the clouds—conquer Dorian, Corvus, and The Sky-Queen!',
  },
  {
    id: 'stormwall_grand_cup',
    cityId: 'stormwall_bastion',
    name: 'Stormwall Grand Cup',
    entryFee: 280,
    minRep: 340,
    isUnlocked: (camp) => camp.completedChapters.includes(8),
    lockText: 'Clear Chapter V: Siege of the Stormwall to open the Stormwall Grand Cup!',
    rules: { same: true, plus: true, elemental: true, suddenDeath: true },
    rulesLabel: 'Stormwall Grand · Same · Plus · Elemental · Sudden Death',
    rounds: [{ challenger: 'dorian_rival_2', rating: 1 }, 'valerius_table', 'vespera_table'],
    prizeGold: 780,
    prizeRep: 220,
    prizeShards: 6,
    prizeCard: 'stormwall_turbine_card',
    prizePack: 'stormwall_pack',
    desc: 'Stormwall’s elite three-round Triad championship featuring Dorian, Archon Valerius, and High Inquisitor Vespera!',
  },
  {
    id: 'sunken_crown_championship',
    cityId: 'banaue_aerie',
    name: 'Sunken Crown Championship',
    entryFee: 260,
    minRep: 0,
    isUnlocked: (camp) => camp.completedChapters.includes(7),
    lockText: 'The feast begins once the Drowned Queen is at peace (Chapter IV).',
    rules: { suddenDeath: true },
    rulesLabel: 'Sudden Death · New House Rules Every Round',
    rounds: [
      {
        challenger: 'elder_mateo',
        rules: { same: true, sameWall: true, suddenDeath: true },
        rulesLabel: 'Elder’s Table · Same Wall · Sudden Death',
        deck: ['first_falconer_card', 'morning_star_relic', 'haribon_matriarch', 'elowen_card', 'tala_card'],
        difficulty: 4,
        rating: 1,
      },
      {
        challenger: 'reyna_table',
        rules: { plus: true, elemental: true, fallenAce: true, suddenDeath: true },
        rulesLabel: 'Corsair Rules · Plus · Elemental · Fallen Ace · Sudden Death',
        deck: ['captain_reyna', 'dorian_ace', 'corsair_flagship', 'smuggler_compass', 'cloud_koi'],
      },
      {
        challenger: 'ysolde_table',
        rules: { same: true, tide: true, suddenDeath: true },
        rulesLabel: 'Ysolde’s Tide · The Tide · Same · Sudden Death',
        rating: 1,
      },
    ],
    prizeGold: 720,
    prizeRep: 200,
    prizeShards: 6,
    prizeCard: 'sunken_crown_relic',
    prizePack: 'observatory_pack',
    desc: 'Banaue hosts the whole archipelago for one night. Three masters, three house rules, one crown.',
  },
];

/** Every Star Cap in use, the tightest first. */
const STAR_CAPS = [...TRIAD_CHALLENGERS, ...TRIAD_TOURNAMENTS].flatMap(({ maxStars }) => maxStars || []).sort((a, b) => a - b);

/** The tightest Star Cap a hand of this weight still fits, or null when only Open tables will have it. */
export function getTightestCap(stars) {
  return STAR_CAPS.find((cap) => cap >= stars) ?? null;
}

/**
 * A cup round as { challenger, rules, rulesLabel, deck, difficulty, rating }. The rules are the cup's and the rest is the
 * challenger's own, unless the round is given as an object that says otherwise.
 */
export function getTournamentRound(tournament, index) {
  const { rules, rulesLabel, maxStars } = tournament;
  const given = tournament.rounds[index];
  const round = typeof given === 'string' ? { challenger: given } : given;
  const { deck, difficulty, rating } = TRIAD_CHALLENGERS.find((ch) => ch.id === round.challenger);
  const cap = round.maxStars ?? maxStars;
  return { rules, rulesLabel, ...(cap != null ? { maxStars: cap } : {}), deck, difficulty, rating, ...round };
}

// =========================================================================
// TABLE RULES
// =========================================================================

/**
 * What a table can play by. Every id except `capture` and `combo` is a flag in a `rules` object: capturing is always
 * on, and Combo comes along with Same and Plus.
 */
export const TRIAD_RULES = {
  capture: {
    id: 'capture',
    label: 'Capture',
    text: 'Lay a card beside a rival’s. Where your number is higher, that card is yours. A is the highest, 10.',
  },
  same: {
    id: 'same',
    label: 'Same',
    text: 'Match two or more touching numbers at once, and the rival cards among them are yours. Your own cards count.',
  },
  sameWall: {
    id: 'sameWall',
    label: 'Same Wall',
    text: 'The rim of the board counts as an A, so an A laid against it is one half of a Same.',
  },
  plus: {
    id: 'plus',
    label: 'Plus',
    text: 'When two or more touching pairs add up to the same sum, the rival cards among them are yours.',
  },
  combo: {
    id: 'combo',
    label: 'Combo',
    text: 'Cards won by Same or Plus capture on: each takes the rival neighbors its own numbers beat.',
  },
  elemental: {
    id: 'elemental',
    label: 'Elemental',
    text: 'A tile lends +1 to a card of its element and takes 1 from any other. Same and Plus read the printed numbers.',
  },
  fallenAce: {
    id: 'fallenAce',
    label: 'Fallen Ace',
    text: 'Pride goes before the fall: a humble 1 or 2 captures an A.',
  },
  tide: {
    id: 'tide',
    label: 'The Tide',
    text: 'After three cards the water falls, and for the next two the lower number wins. Then the tide comes back.',
  },
  suddenDeath: {
    id: 'suddenDeath',
    label: 'Sudden Death',
    text: 'A draw is not the end. Each side picks up the cards it holds and plays on, up to three times.',
  },
};

/**
 * What only a table inside a voyage's tale can add. In a `rules` object `lowWins` is a flag, `nearSame` and `nailed`
 * name the side they help ('player' or 'opponent'), and `threads` holds the embroidery of both hands as
 * { player: { cardId: [top, right, bottom, left] }, opponent: {} }, in points on each side.
 * `rivalText` is the explanation when the rule helps the other side.
 */
export const TALE_RULES = {
  lowWins: {
    id: 'lowWins',
    label: 'Upside Down',
    text: 'This table stands on its head. Where your number is lower than a rival’s, that card is yours.',
  },
  nearSame: {
    id: 'nearSame',
    label: 'Nearly the Same',
    text: 'For you, numbers that differ by one count as equal when Same is checked.',
    rivalText: 'For your rival, numbers that differ by one count as equal when Same is checked.',
  },
  nailed: {
    id: 'nailed',
    label: 'Nailed Card',
    text: 'The card you lay in the middle is nailed down. Nobody can turn it.',
    rivalText: 'The card your rival lays in the middle is nailed down. Nobody can turn it.',
  },
  threads: {
    id: 'threads',
    label: 'Embroidery',
    text: 'Numbers sewn in gold thread are higher than printed, up to A. The thread stays on a card that is turned.',
  },
};

// Two rules read the other way around on a table that stands on its head.
const UPSIDE_DOWN_TEXTS = {
  fallenAce: 'Pride goes before the fall: here an A captures a humble 1 or 2.',
  tide: 'After three cards the water falls, and for the next two the higher number wins. Then the tide comes back.',
};

function hasThreads({ threads }) {
  return Object.values(threads ?? {}).some((cards) => Object.values(cards ?? {}).some(isSewn));
}

/** The special rules in force at a table, in the order they are best explained. Empty means plain capturing. */
export function getActiveRules(rules) {
  const usual = Object.values(TRIAD_RULES)
    .filter(({ id }) => (id === 'combo' ? rules.same || rules.plus : rules[id]))
    .map((rule) => (rules.lowWins && UPSIDE_DOWN_TEXTS[rule.id] ? { ...rule, text: UPSIDE_DOWN_TEXTS[rule.id] } : rule));
  const { lowWins, ...others } = TALE_RULES;
  const told = Object.values(others)
    .filter(({ id }) => (id === 'threads' ? hasThreads(rules) : rules[id]))
    .map((rule) => (rules[rule.id] === 'opponent' ? { ...rule, text: rule.rivalText } : rule));
  return [...(rules.lowWins ? [lowWins] : []), ...usual, ...told];
}

/** Everything a player has to know at a table: how cards are captured there, then the special rules. */
export function getTableRules(rules) {
  return rules.lowWins ? getActiveRules(rules) : [TRIAD_RULES.capture, ...getActiveRules(rules)];
}

// =========================================================================
// PURE TRIPLE TRIAD RULES ENGINE (RUNS IN THE BROWSER AND UNDER NODE)
// =========================================================================

const ACE = 10;
const HUMBLE = 2; // the ranks up to here topple an Ace under Fallen Ace
const MIDDLE = 4; // the cell where a card can be nailed down

// Sides are 0 top, 1 right, 2 bottom, 3 left. NEIGHBORS lists the cells around each cell with the side that touches
// them and the side of theirs that faces back; RIM_SIDES lists the sides that lie against the edge of the board.
const NEIGHBORS = [];
const RIM_SIDES = [];
for (let idx = 0; idx < 9; idx++) {
  const row = Math.floor(idx / 3);
  const col = idx % 3;
  const around = [
    { side: 0, facing: 2, cell: idx - 3, exists: row > 0 },
    { side: 1, facing: 3, cell: idx + 1, exists: col < 2 },
    { side: 2, facing: 0, cell: idx + 3, exists: row < 2 },
    { side: 3, facing: 1, cell: idx - 1, exists: col > 0 },
  ];
  NEIGHBORS.push(around.filter((n) => n.exists).map(({ side, facing, cell }) => ({ side, facing, cell })));
  RIM_SIDES.push(around.filter((n) => !n.exists).map((n) => n.side));
}

export function formatRank(val) {
  return val >= ACE ? 'A' : String(val);
}

export function getElementModifier(cardId, tileElement) {
  if (!tileElement) return 0;
  const card = TRIAD_CARDS[cardId];
  if (!card) return 0;
  return card.element === tileElement ? 1 : -1;
}

const isSewn = (thread) => thread?.some((points) => points > 0) === true;

/** The embroidery of a card in somebody's hand as [top, right, bottom, left], or null. It belongs to the card id. */
export function getTriadThread(rules, owner, cardId) {
  const thread = rules.threads?.[owner]?.[cardId];
  return isSewn(thread) ? thread : null;
}

/** The four numbers as they stand on a card: what is printed there plus its embroidery, never above A. */
export function getShownRanks(cardId, thread = null) {
  const { ranks } = TRIAD_CARDS[cardId];
  return thread ? ranks.map((rank, side) => Math.min(ACE, rank + thread[side])) : ranks;
}

/** The number a card strikes and defends with: the one it shows, one more or less for the tile it lies on. */
export function getEffectiveRank(cardId, sideIdx, tileElement, thread = null) {
  if (!TRIAD_CARDS[cardId]) return 1;
  const shown = getShownRanks(cardId, thread)[sideIdx];
  return Math.max(1, Math.min(ACE, shown + getElementModifier(cardId, tileElement)));
}

export function generateElementalBoard(enabled, random = Math.random) {
  const tiles = Array(9).fill(null);
  if (!enabled) return tiles;
  const elKeys = Object.keys(ELEMENTS);
  const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  for (let k = 0; k < 3; k++) {
    tiles[indices[k]] = elKeys[Math.floor(random() * elKeys.length)];
  }
  return tiles;
}

// So many cards lie on the board when the water falls and when it is back. Two cards are laid in between, one by each
// side: with three, whoever did not begin the match would strike twice at low tide.
const TIDE_FALLS = 3;
const TIDE_RETURNS = 5;

const countLaid = (board) => board.reduce((laid, cell) => laid + (cell ? 1 : 0), 0);

/** Under the Tide rule lower ranks win at low tide. The tide follows the number of cards laid, so the board tells it. */
export function isLowTide(board) {
  const laid = countLaid(board);
  return laid >= TIDE_FALLS && laid < TIDE_RETURNS;
}

/** How many more cards are laid before the tide turns, or 0 when it stays as it is until the end. */
export function countCardsToTide(board) {
  const laid = countLaid(board);
  return Math.max(0, (laid < TIDE_FALLS ? TIDE_FALLS : TIDE_RETURNS) - laid);
}

/** Whether the lower number wins at the moment: at low tide, or upside down. Both together cancel out. */
export function doesLowerWin(board, rules) {
  return (rules.tide === true && isLowTide(board)) !== (rules.lowWins === true);
}

function beats(attack, defend, fallenAce, lowerWins) {
  const winner = lowerWins ? defend : attack;
  const loser = lowerWins ? attack : defend;
  return winner > loser || (fallenAce === true && winner <= HUMBLE && loser === ACE);
}

/** The cards around a cell as a newly laid card meets them, number against number as the cards show them. */
export function getTriadContacts(board, cellIdx, cardId, owner, thread = null) {
  const ranks = getShownRanks(cardId, thread);
  const contacts = [];
  for (const { side, facing, cell } of NEIGHBORS[cellIdx]) {
    const other = board[cell];
    if (!other) continue;
    const theirs = getShownRanks(other.cardId, other.thread)[facing];
    contacts.push({ cell, side, rival: other.owner !== owner, mine: ranks[side], theirs, sum: ranks[side] + theirs });
  }
  return contacts;
}

/**
 * Lays a card and resolves its captures in order: Same, Plus, plain captures, then the Combo chains of the cards that
 * Same and Plus turned. The given board stays as it is.
 *
 * `triggers` retells it in that order as { kind: 'SAME' | 'PLUS' | 'BASIC' | 'COMBO', from, cells }: the cell that
 * captured and the cells it took. Same and Plus add `sides`, the matching sides of the laid card.
 *
 * A cell of the board is { cardId, owner }, with `thread` if the card is embroidered and `nailed` if nobody can turn it.
 */
export function evaluateTriadPlacement(board, tileElements, rules, cellIdx, cardId, owner) {
  const nextBoard = board.slice();
  const thread = getTriadThread(rules, owner, cardId);
  nextBoard[cellIdx] = { cardId, owner };
  if (thread) nextBoard[cellIdx].thread = thread;
  if (rules.nailed === owner && cellIdx === MIDDLE) nextBoard[cellIdx].nailed = true;
  const flippedCells = [];
  const triggers = [];
  const contacts = getTriadContacts(board, cellIdx, cardId, owner, thread);
  if (contacts.length === 0) return { nextBoard, flippedCells, triggers };

  const lowerWins = doesLowerWin(board, rules);
  const isRival = (cell) => nextBoard[cell] !== null && nextBoard[cell].owner !== owner && !nextBoard[cell].nailed;
  const capture = (kind, from, cells, details) => {
    if (cells.length === 0) return;
    for (const cell of cells) nextBoard[cell] = { ...nextBoard[cell], owner };
    flippedCells.push(...cells);
    triggers.push({ kind, from, cells, ...details });
  };
  const captureAround = (kind, from) => {
    const attacker = nextBoard[from];
    const cells = [];
    for (const { side, facing, cell } of NEIGHBORS[from]) {
      if (!isRival(cell)) continue;
      const defender = nextBoard[cell];
      const attack = getEffectiveRank(attacker.cardId, side, tileElements?.[from], attacker.thread);
      const defend = getEffectiveRank(defender.cardId, facing, tileElements?.[cell], defender.thread);
      if (beats(attack, defend, rules.fallenAce, lowerWins)) cells.push(cell);
    }
    capture(kind, from, cells);
  };

  if (rules.same) {
    const tolerance = rules.nearSame === owner ? 1 : 0;
    const isSame = (a, b) => Math.abs(a - b) <= tolerance;
    const ranks = getShownRanks(cardId, thread);
    const matches = contacts.filter((c) => isSame(c.mine, c.theirs));
    const walls = rules.sameWall ? RIM_SIDES[cellIdx].filter((side) => isSame(ranks[side], ACE)) : [];
    if (matches.length + walls.length >= 2) {
      const cells = matches.map((c) => c.cell).filter(isRival);
      capture('SAME', cellIdx, cells, { sides: [...matches.map((c) => c.side), ...walls] });
    }
  }

  if (rules.plus && contacts.length >= 2) {
    const pairs = contacts.filter((a) =>
      contacts.some((b) => a !== b && a.sum === b.sum && (isRival(a.cell) || isRival(b.cell)))
    );
    const cells = pairs.map((c) => c.cell).filter(isRival);
    capture('PLUS', cellIdx, cells, { sides: pairs.map((c) => c.side) });
  }

  const chain = flippedCells.slice();
  captureAround('BASIC', cellIdx);
  for (const from of chain) {
    const taken = flippedCells.length;
    captureAround('COMBO', from);
    chain.push(...flippedCells.slice(taken));
  }

  return { nextBoard, flippedCells, triggers };
}

export function computeTriadScores(board, playerHandCount, opponentHandCount) {
  let player = playerHandCount;
  let opponent = opponentHandCount;
  for (const cell of board) {
    if (!cell) continue;
    if (cell.owner === 'player') player++;
    else opponent++;
  }
  return { player, opponent };
}

const MAX_SUDDEN_DEATHS = 3;

/** What a full board means for the player: 'win', 'draw' or 'lose', or 'replay' while Sudden Death can decide it. */
export function settleTriadBoard({ player, opponent }, rules, replaysPlayed = 0) {
  if (player !== opponent) return player > opponent ? 'win' : 'lose';
  return rules.suddenDeath && replaysPlayed < MAX_SUDDEN_DEATHS ? 'replay' : 'draw';
}

/** The hands of a Sudden Death replay: each side picks up the cards it holds, on the board and in hand. */
export function getSuddenDeathHands(board, playerHand, opponentHand) {
  const held = (owner) => board.filter((cell) => cell?.owner === owner).map((cell) => cell.cardId);
  return {
    playerHand: [...playerHand, ...held('player')],
    opponentHand: [...opponentHand, ...held('opponent')],
  };
}

// =========================================================================
// THE OPPONENT ACROSS THE TABLE
// =========================================================================

// How each star rating plays, from one star to four. Weights count in cards.
//   attention   chance to notice a possible move at all
//   rulesSense  chance to think of the table's special rules this turn
//   foresight   how much your best answer counts against a move
//   placement   how much it cares which sides point outward
//   whim        size of the passing fancy that keeps games from repeating
//   countsOut   open cells from which it plays the rest out in its head
const PLAY_STYLES = [
  { attention: 0.45, rulesSense: 0.3, foresight: 0, placement: 0.3, whim: 0.8, countsOut: 0 },
  { attention: 0.8, rulesSense: 0.7, foresight: 0, placement: 0.7, whim: 0.5, countsOut: 2 },
  { attention: 0.9, rulesSense: 0.9, foresight: 0.05, placement: 0.9, whim: 0.5, countsOut: 3 },
  { attention: 1, rulesSense: 1, foresight: 0.1, placement: 1, whim: 0.5, countsOut: 4 },
];

const rivalOf = (owner) => (owner === 'player' ? 'opponent' : 'player');
const withoutCard = (hand, handIdx) => hand.filter((_, i) => i !== handIdx);

function listMoves(board, hand) {
  const moves = [];
  hand.forEach((cardId, handIdx) => {
    if (hand.indexOf(cardId) !== handIdx) return;
    for (let cellIdx = 0; cellIdx < 9; cellIdx++) {
      if (!board[cellIdx]) moves.push({ handIdx, cardId, cellIdx });
    }
  });
  return moves;
}

function countLead(board, hand, rivalHand, owner) {
  let lead = hand.length - rivalHand.length;
  for (const cell of board) if (cell) lead += cell.owner === owner ? 1 : -1;
  return lead;
}

/** Cards that `owner` ends up ahead by when both sides play the position out perfectly. */
function playOut(board, tileElements, rules, hand, rivalHand, owner, alpha, beta) {
  const moves = listMoves(board, hand);
  if (moves.length === 0) return countLead(board, hand, rivalHand, owner);
  let best = -Infinity;
  for (const { handIdx, cardId, cellIdx } of moves) {
    const { nextBoard } = evaluateTriadPlacement(board, tileElements, rules, cellIdx, cardId, owner);
    const rest = withoutCard(hand, handIdx);
    const floor = Math.max(alpha, best);
    best = Math.max(best, -playOut(nextBoard, tileElements, rules, rivalHand, rest, rivalOf(owner), -beta, -floor));
    if (best >= beta) break;
  }
  return best;
}

/** How well a card's sides suit a cell: strong ones toward open cells, weak ones against the rim. */
function ratePlacement(board, tileElements, cellIdx, { cardId, thread }, lowerWins) {
  const strength = (side) => {
    const rank = getEffectiveRank(cardId, side, tileElements?.[cellIdx], thread);
    return lowerWins ? ACE + 1 - rank : rank;
  };
  let rating = 0;
  for (const side of RIM_SIDES[cellIdx]) rating += (7 - strength(side)) * 0.03;
  for (const { side, cell } of NEIGHBORS[cellIdx]) if (!board[cell]) rating += (strength(side) - 5) * 0.06;
  return rating;
}

function countBestCapture(board, tileElements, rules, hand, owner) {
  let most = 0;
  for (const { cardId, cellIdx } of listMoves(board, hand)) {
    const { flippedCells } = evaluateTriadPlacement(board, tileElements, rules, cellIdx, cardId, owner);
    most = Math.max(most, flippedCells.length);
  }
  return most;
}

/**
 * The opponent's move as { handIdx, cardId, cellIdx }, or null on a full board. Hands lie open on the table, so a
 * thoughtful opponent reads `playerHand` too. The same `random` gives the same move.
 */
export function chooseTriadAIMove(
  board, tileElements, rules, aiHand, difficulty = 2, { playerHand = [], random = Math.random } = {}
) {
  const moves = listMoves(board, aiHand);
  if (moves.length === 0) return null;
  const style = PLAY_STYLES[Math.max(1, Math.min(PLAY_STYLES.length, difficulty)) - 1];
  // Whoever forgets the special rules still sees what lies on the table: the tide, the thread, the nail.
  const { tide, lowWins, threads, nailed } = rules;
  const knownRules = random() < style.rulesSense ? rules : { tide, lowWins, threads, nailed };
  const noticed = moves.filter(() => random() < style.attention);

  const options = (noticed.length > 0 ? noticed : moves).map((move) => {
    const { cardId, cellIdx } = move;
    const placed = evaluateTriadPlacement(board, tileElements, knownRules, cellIdx, cardId, 'opponent');
    const lowerWinsNext = doesLowerWin(placed.nextBoard, rules);
    let liking = placed.flippedCells.length + random() * style.whim;
    liking += style.placement * ratePlacement(board, tileElements, cellIdx, placed.nextBoard[cellIdx], lowerWinsNext);
    if (style.foresight > 0) {
      liking -= style.foresight * countBestCapture(placed.nextBoard, tileElements, knownRules, playerHand, 'player');
    }
    return { move, liking };
  });
  options.sort((a, b) => b.liking - a.liking);

  const openCells = board.filter((cell) => !cell).length;
  if (openCells > style.countsOut) return options[0].move;

  // Among moves that end equally well the one it likes best comes first and stays.
  let best = { value: -Infinity };
  for (const { move } of options) {
    const { nextBoard } = evaluateTriadPlacement(board, tileElements, rules, move.cellIdx, move.cardId, 'opponent');
    const rest = withoutCard(aiHand, move.handIdx);
    const value = -playOut(nextBoard, tileElements, rules, playerHand, rest, 'player', -Infinity, -best.value);
    if (value > best.value) best = { move, value };
  }
  return best.move;
}
