// The winds: how much of it the listeners want in their story. Every victory at the strongest open wind opens the next one, and
// the rules of all weaker winds stay in force. src/voyage/winds.js folds the table into one object.

/**
 * The first wind is the plain one and names every rule; the others only name what they change.
 *
 * foeLevel        levels every foe has more
 * restHeal        share of health that a rest at the fire gives back
 * twistChance     that a battle after the first of a region has a twist
 * quirks, eliteHp how many quirks a foe with a name has, and how many times the health
 * bossHp          how many times the usual health of a boss, which is in bosses.js
 * bossCompany     levels between a boss and those who stand beside it
 * bossHaste       whether a boss acts at once when a phase begins, as in the campaign, or only when it is its turn
 * prices          what merchants ask, 1 is the usual
 * startButtons    what the company starts with
 * duelStars       stars every duelist plays better; above 0 one of his cards is embroidered
 * retellings      lost battles that can be taken back
 * lastPhase       every boss has one more phase
 */
export const WINDS = [
  {
    name: 'Fair Wind', text: 'The tale as it is usually told.',
    rules: {
      foeLevel: 0, restHeal: 0.4, twistChance: 0.5, quirks: 1, eliteHp: 1.5, bossHp: 1, bossCompany: -2, bossHaste: false, prices: 1,
      startButtons: 30, duelStars: 0, retellings: 1, lastPhase: false,
    },
  },
  { name: 'Stiff Breeze', text: 'All foes one level higher.', rules: { foeLevel: 1 } },
  { name: 'Thin Soup', text: 'Resting at a fire heals 25% instead of 40%.', rules: { restHeal: 0.25 } },
  { name: 'Listeners with Questions', text: 'Every battle after the first of a region has a twist.', rules: { twistChance: 1 } },
  {
    name: 'Long Shadows', text: 'Elites have two quirks and 1.8 times the health instead of 1.5. Bosses have a quarter more, act at once in a new phase, and bring a company of their own level.',
    rules: { quirks: 2, eliteHp: 1.8, bossHp: 1.25, bossCompany: 0, bossHaste: true },
  },
  { name: 'The Price of Buttons', text: 'Merchants ask 30% more. The voyage starts with 15 buttons.', rules: { prices: 1.3, startButtons: 15 } },
  {
    name: 'Clever Company', text: 'All foes are another level higher. Duelists are one star better and have one embroidered card.',
    rules: { foeLevel: 2, duelStars: 1 },
  },
  { name: 'No Second Telling', text: 'A lost battle cannot be taken back.', rules: { retellings: 0 } },
  { name: 'The Real Ending', text: 'Every boss has one more phase and 1.8 times the usual health.', rules: { lastPhase: true, bossHp: 1.8 } },
];

/**
 * What is different tonight, in the tale that is told at every fire: a keepsake everybody starts with instead of the first choice,
 * and a twist for every battle except the bosses. `buttons` replaces what the company starts with.
 */
export const WHIMS = [
  { id: 'slippery', keepsake: 'buttered_deck', twist: 'wet_paint', line: 'Somebody spilled something over the whole sky.' },
  { id: 'moonlit', keepsake: 'moon_in_a_bucket', twist: 'midnight', line: 'Tonight it is night from beginning to end.' },
  { id: 'powder', keepsake: 'friendly_flame', twist: 'powder_day', line: 'Barrels. Everywhere barrels.' },
  { id: 'equal', keepsake: 'rule_of_same', twist: 'all_the_same', line: 'She could not think of more than one kind of foe today.' },
  { id: 'polite', keepsake: 'after_you', twist: 'good_manners', line: 'Tonight everybody takes turns nicely.' },
  { id: 'windy', keepsake: 'rude_wind', twist: 'kite_day', line: 'Hold on to your hats.' },
  { id: 'theatrical', keepsake: 'understudy', twist: 'tea_first', line: 'There is an interval, and there is tea.' },
  { id: 'topsy', keepsake: 'upside_down_table', twist: 'upside_down', line: 'She told it standing on her head. She is eighty-one.' },
  { id: 'hurried', keepsake: 'stolen_minute', twist: 'in_a_hurry', line: 'It is nearly bedtime.' },
  { id: 'frugal', keepsake: 'empty_pockets', twist: null, buttons: 0, line: 'Nobody has a single button tonight.' },
];
