// The numbers of The Endless Sky that one may want to turn, in one place. If the mode is too hard or too easy, turn them in this
// order: resting and healing first (soft, everywhere at once), then the health of one boss (bosses.js), then the rosters, then the
// level of the foes in one column (rosters.js). Never the kit of the heroes: everything else is measured with it.

export const CREW_SIZE = 5;
export const PARTY_SIZE = 4;
export const SMALLEST_HAND = 5; // a duel needs five cards, so nobody can lose more than that

export const START_HAND = [
  'village_sparrow', 'militia_spear', 'terrace_hound', 'wood_buckler', 'lantern_moth', 'cloud_koi', 'sky_poacher',
];
export const STAND_IN = 'imperial_archer'; // comes along instead of a card that would do nothing in tonight's tale
export const START_SUPPLIES = { healing_draught: 2, remedy_herb: 1 };
export const GIFT_COUNT = 3; // keepsakes on the cloth before the first stop, all common

// Shares of the maximum that come back after a won battle. After a boss everybody is whole again.
export const AFTER_BATTLE_HEAL = 0.08;
export const AFTER_BATTLE_MP = 0.5;
export const FALLEN_RETURN = 0.35;
export const BENCH_HEAL = 0.25;
export const SMALL_REST = 0.15; // at a fire, for those who embroider or tell a story instead of resting

/** Buttons by region. A duel pays by its table, see duelists.js. */
export const PAY = { battle: [15, 20, 25], elite: [30, 40, 50], boss: [50, 60, 0] };
export const NO_CARD_PAY = 8; // for a player who wants none of the three cards after a battle
export const TEA_PRICE = 5; // the loser of a duel pays for the tea

/** Levels of the cards that are offered after a battle, by region. */
export const CARD_LEVELS = { battle: [[1, 2], [2, 3], [3, 4]], boss: [4, 5], merchant: [[1, 2, 3], [2, 3, 4], [3, 4, 5]] };

export const RARITIES = ['common', 'uncommon', 'rare', 'great'];

/** How often a keepsake of each rarity is offered. */
export const KEEPSAKE_WEIGHTS = {
  region: [
    { common: 60, uncommon: 32, rare: 8, great: 0 },
    { common: 40, uncommon: 42, rare: 16, great: 2 },
    { common: 25, uncommon: 42, rare: 27, great: 6 },
  ],
  elite: { common: 15, uncommon: 50, rare: 35, great: 0 },
  boss: { common: 0, uncommon: 0, rare: 80, great: 20 },
};

export const POINTS = { stop: 100, boss: 300, standing: 5, button: 2, noRetelling: 50 };

/** What a tale is worth in the campaign: a smile, never worth farming. `home` is for turning back in each region. */
export const TAKEN_HOME = {
  home: [{ gold: 60, shards: 0 }, { gold: 140, shards: 1 }, { gold: 240, shards: 1 }],
  won: { gold: 400, shards: 3, sp: 40 },
  firstAtWind: { gold: 100, shards: 2 },
  daily: { gold: 50, shards: 1 },
  noRareCard: { shards: 3 }, // if the album already has every card of level 5
};
export const RARE_CARD_WINDS = [4, 8]; // the first victory here brings a card of level 5
