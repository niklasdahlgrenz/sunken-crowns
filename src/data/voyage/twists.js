// How a battle of The Endless Sky differs from a plain one: what has to be done to win it (GOALS), what the children say about it
// (TWISTS), and what is odd about a foe with a name (QUIRKS, ELITE_NAMES). The rules behind them stand in src/battle/tale.js.

/** `fromRegion` counts from 1. Half of all battles are a `rout`, the others share the rest. */
export const GOALS = {
  rout: { text: 'Defeat everyone.', fromRegion: 1 },
  captain: { text: 'Only the one with the hat counts.', rule: 'Beat that one, and the others run away.', fromRegion: 1 },
  hold: { text: 'Until the kettle boils: hold out five rounds.', rule: 'One more foe arrives in rounds 2 and 4.', fromRegion: 2, rounds: 5 },
  chests: { text: 'The story is about the chests.', rule: 'Open all three.', fromRegion: 1, chests: 3 },
  reach: { text: 'Somebody has to ring the bell.', rule: 'A hero ends a turn on the far tile.', fromRegion: 2 },
};

/**
 * `line` follows “But wait—”, `text` is the rule in plain words. What a twist changes before the battle stands here as well:
 * the weather, more kegs, the guise of the first foe. Everything else is a rule and belongs to tale.js.
 */
export const TWISTS = {
  wet_paint: { name: 'Wet Paint', line: 'was the floor wet?', text: 'Every tile is wet for the whole battle.' },
  powder_day: { name: 'Powder Day', line: 'who left all those barrels there?', text: 'Four more powder kegs stand between the lines.', kegs: 4 },
  hot_floor: { name: 'Hot Floor', line: 'the floor was lava!', text: 'Each round three tiles catch fire. You see them one round ahead.', tiles: 3 },
  midnight: { name: 'Midnight', line: 'it was in the middle of the night.', text: 'The weather is Eclipse and cannot change.', weather: 'eclipse' },
  kite_day: { name: 'Kite Day', line: 'it was a very good day for kites.', text: 'The weather is Gale. Every push goes one tile further.', weather: 'gale' },
  giant: { name: 'A Giant', line: 'one of them was a giant.', text: 'The first foe is huge and slow, with much more health.', guise: { size: 1.4, hpScale: 1.6, stats: { spd: -2 } } },
  one_shoe: { name: 'One Shoe', line: 'had they not lost a shoe?', text: 'Everyone moves one tile less.' },
  good_manners: { name: 'Good Manners', line: 'did they take turns nicely?', text: 'Everyone is equally fast.', speed: 14 },
  tea_first: { name: 'Tea First', line: 'but first they had tea.', text: 'Everyone, friend and foe, starts with Aegis and full MP.' },
  more_came: { name: 'More Came', line: 'and then MORE came!', text: 'In round 3 two of the foes arrive again.', round: 3 },
  upside_down: { name: 'Upside Down', line: 'everything was upside down!', text: 'Low ground counts as high ground, and the other way round.' },
  all_the_same: { name: 'All the Same', line: 'they all looked exactly the same.', text: 'All foes are copies of the first one.' },
  nobody_looks: { name: 'Nobody Looks', line: 'they closed their eyes.', text: 'Nobody strikes critically, and nobody can be marked.' },
  in_a_hurry: { name: 'In a Hurry', line: 'it was nearly bedtime.', text: 'From round 4 on everyone deals half as much again.', round: 4, damage: 1.5 },
};

/** `ending` completes the name. `guise` is what the foe wears (see createEnemyUnit), `cousins` how many come at half health. */
export const QUIRKS = {
  hungry: { ending: ', who never let go', text: 'Heals by a third of the damage dealt.', guise: { effects: { lifeDrain: 0.35 } } },
  cold_hands: { ending: ' with the cold hands', text: 'Every single strike costs you 15 CT.', guise: { effects: { bonusDelayCt: 15 } } },
  thunder_in_law: { ending: ', who brought the weather', text: 'It rains, and every strike jumps on.', guise: { effects: { chainLightning: true } }, weather: 'rain' },
  rooted: { ending: ', whom nobody could push', text: 'Cannot be pushed and is hard to hurt.', guise: { supportId: 'iron_will', stats: { def: 6, res: 6 } } },
  ten_counter: { ending: ', who counted to ten and got up', text: 'Heals 14 at the start of every turn.', guise: { effects: { turnHpRegen: 14 } } },
  late_already: { ending: ', who had somewhere to be', text: 'Faster, and moves one tile further.', guise: { stats: { spd: 5, mov: 1 } } },
  hot_temper: { ending: ' with the short temper', text: 'Every other strike burns. Fire does nothing in return.', guise: { effects: { burnChance: 0.5, burnImmune: true } } },
  family: { ending: ' and all his cousins', text: 'At half health two more arrive.', cousins: 2 },
};

/** Drawn without putting back. */
export const ELITE_NAMES = [
  'Old Marrow', 'Button-Nose', 'Aunt Calamity', 'Sergeant Plum', 'The Second-Best Swordsman', 'Grim Oswald', 'Little Thunder',
  'Madam No', 'The Man from Before', 'Uncle Gravel', 'Sweet Belladonna', 'Nobody in Particular',
];

for (const table of [GOALS, TWISTS, QUIRKS]) {
  for (const [id, entry] of Object.entries(table)) entry.id = id;
}

/** Whether the weather of a battle stays as it is, whatever is laid on the chart. */
export const holdsWeather = (twist) => Boolean(TWISTS[twist]?.weather);

/** “Old Marrow, who never let go”. With two quirks the first one names. */
export function getEliteName(name, quirks) {
  return `${name}${QUIRKS[quirks[0]]?.ending ?? ''}`;
}
