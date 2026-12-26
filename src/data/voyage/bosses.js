// Who waits at the end of each region of The Endless Sky. Each is a foe of the campaign in a `guise` with one trick of its own, and
// the dialogue says aloud what answers it. The tricks themselves live in src/battle/tale.js.
//
//   dialogue    before the battle. A hero who stayed with the ship cannot speak: somebody of the party says the line instead, or
//               `anyone`, if the line is one that only this hero would say (see src/voyage/bossTalk.js)
//   guise.speaksAs  the painted portrait for what it says in the middle of the battle, if it is not that of the fighter
//   farewell    the last words of a beaten boss, `gloat` those of one who has won
//   beaten      how Lola Sabel tells the end of it
//   lastPhase, warning, realFarewell   only at the hardest wind, The Real Ending: the phase, what is said of it before the battle,
//               and one more last word

export const REYNA = {
  archetype: 'captain_reyna', level: 8, field: 'corsair_docks', music: 'boss',
  title: { code: 'THE SHALLOW SKY', title: 'Captain Reyna, Who Tells It Differently', subtitle: 'Two witnesses would settle it' },
  company: ['dock_reaver', 'imperial_archer'],
  guise: {
    name: 'Captain Reyna', role: 'The Other Storyteller', speaksAs: 'captain_reyna', hpScale: 1.4, skills: ['broadside', 'parting_shot'],
    phases: [
      { hpBelow: 0.66, trick: 'take_back', name: 'That Is Not How It Went', line: 'No, no, no. You missed. I remember it distinctly.', stats: { spd: 1 } },
      { hpBelow: 0.33, trick: 'take_back', name: 'And Then My Crew Arrived', line: 'And THEN, and this is my favorite part, my crew arrived.', stats: { atk: 3 }, summon: [{ archetype: 'sky_poacher', gx: 8, gz: 5, level: 7 }] },
    ],
  },
  lastPhase: { hpBelow: 0.2, trick: 'take_back', witnesses: 3, name: 'The Real Ending', line: 'You have only heard it the way she tells it. THIS is how it ended.' },
  warning: { speaker: 'Captain Reyna', title: 'The Other Storyteller', spriteKey: 'captain_reyna', mood: 'fierce', side: 'right', line: 'Two will do for the middle. But tonight I have brought my own ending, and for that one you would need three.' },
  dialogue: [
    { speaker: 'Captain Reyna', title: 'The Other Storyteller', spriteKey: 'captain_reyna', mood: 'happy', side: 'right', line: 'So the old woman is still telling this one! Does she tell you that I lose?' },
    { speaker: 'Tala', title: 'Sky-Falconer · Star-Blade', spriteKey: 'tala', mood: 'neutral', side: 'left', line: 'She says that you exaggerate.' },
    { speaker: 'Captain Reyna', title: 'The Other Storyteller', spriteKey: 'captain_reyna', mood: 'fierce', side: 'right', line: 'I tell it the way it should have been. And nobody has ever stood close enough to say otherwise.' },
    { speaker: 'Kaelen', title: 'Sky-Corsair · Trigger-Blade', spriteKey: 'kaelen', mood: 'happy', side: 'left', line: 'Two of us right beside her, then. Two witnesses. I have been in court often enough to know.', anyone: 'Two of us right beside her, then. With two witnesses she cannot say that it was different.' },
  ],
  farewell: [
    { speaker: 'Captain Reyna', title: 'The Other Storyteller', spriteKey: 'captain_reyna', mood: 'surprised', side: 'right', line: 'All right, all right! You win. But I fell over on PURPOSE, and I want that in it.' },
  ],
  realFarewell: { speaker: 'Captain Reyna', title: 'The Other Storyteller', spriteKey: 'captain_reyna', mood: 'happy', side: 'right', line: 'So that is how it really ends. Hm. It is better than mine. Do not tell the old woman that I said so.' },
  gloat: { speaker: 'Captain Reyna', title: 'The Other Storyteller', spriteKey: 'captain_reyna', mood: 'happy', side: 'right', line: 'And THAT is how it went! Ask anybody. Ask me.' },
  beaten: 'Reyna sat down on a barrel and laughed. ‘Fine,’ she said. ‘You may tell it your way. But put in the hat.’',
};

export const HADRIK = {
  archetype: 'warlord_hadrik', level: 12, field: 'stormwall_ramparts', music: 'act2_boss',
  title: { code: 'THE RED WEATHER', title: 'Warlord Hadrik, Who Married the Storm', subtitle: 'She listens to whoever stands highest' },
  company: ['storm_halberdier', 'tempest_harpy'],
  guise: {
    name: 'Warlord Hadrik', role: 'Husband of the Storm', speaksAs: 'hadrik', hpScale: 1.7, trick: 'weather_wheel', skills: ['thunder_thrust'],
    phases: [
      { hpBelow: 0.5, name: 'A Quarrel in the Family', line: 'She says I shout too much. SHE says I SHOUT too much!', stats: { atk: 4, spd: 2 } },
    ],
  },
  lastPhase: { hpBelow: 0.2, trick: 'wheel_for_all', name: 'Her Mother Is Here', line: 'Now look what you have done. She has written to her MOTHER!' },
  warning: { speaker: 'Warlord Hadrik', title: 'Husband of the Storm', spriteKey: 'hadrik', mood: 'neutral', side: 'right', line: 'And whatever you do, do not get me into real trouble. Last time she wrote to her mother, and the sky turned whenever ANYBODY moved.' },
  wheel: [
    { weather: 'gale', skills: ['thunder_thrust'] },
    { weather: 'rain', skills: ['thunder_thrust', 'undertow'], effects: { chainLightning: true } },
    { weather: 'ashfall', skills: ['stormbreak'] },
  ],
  dialogue: [
    { speaker: 'Warlord Hadrik', title: 'Husband of the Storm', spriteKey: 'hadrik', mood: 'neutral', side: 'right', line: 'Lower your voices. She has only just gone to sleep.' },
    { speaker: 'Astrid', title: 'Rose-Crest Paladin', spriteKey: 'astrid', mood: 'surprised', side: 'left', line: 'Who has?' },
    { speaker: 'Warlord Hadrik', title: 'Husband of the Storm', spriteKey: 'hadrik', mood: 'happy', side: 'right', line: 'My wife! Forty years! Gale before breakfast, rain at noon, ash when her mother visits. In that order. Always in that order.' },
    { speaker: 'Lucian', title: 'Rogue Sky-Dragoon', spriteKey: 'lucian', mood: 'neutral', side: 'left', line: 'She is up on the ramparts, then. Whoever stands higher than he does may talk to her first.' },
  ],
  farewell: [
    { speaker: 'Warlord Hadrik', title: 'Husband of the Storm', spriteKey: 'hadrik', mood: 'surprised', side: 'right', line: 'Enough, enough! Now you have woken her. She says that you may go through. She says to wipe your boots.' },
  ],
  realFarewell: { speaker: 'Warlord Hadrik', title: 'Husband of the Storm', spriteKey: 'hadrik', mood: 'happy', side: 'right', line: 'Her mother has gone home, and she has left you a scarf. Forty years, and she has never left ME a scarf!' },
  gloat: { speaker: 'Warlord Hadrik', title: 'Husband of the Storm', spriteKey: 'hadrik', mood: 'happy', side: 'right', line: 'There. She is asleep again. Do close the door quietly when you go.' },
  beaten: 'The storm sat down beside him and put an arm around his shoulders. ‘They were very polite,’ said Hadrik. ‘Yes, dear,’ said the thunder.',
};

export const FALCONER = {
  archetype: 'sky_sovereign_boss', level: 13, field: 'sovereign_summit', music: 'boss',
  title: { code: 'THE PAINTED EDGE', title: 'The First Falconer, Who Never Finished the Map', subtitle: 'Keep a good hand for her' },
  company: ['aether_valkyrie', 'chrono_monk'],
  guise: {
    name: 'The First Falconer', role: 'Who Never Finished the Map', hpScale: 2, skills: ['haribon_dive', 'radiant_sunder'],
    phases: [
      { hpBelow: 0.5, trick: 'duel', name: 'One Hand of Cards', line: 'Wait. Everybody, stop. I have not sat across from anyone in six hundred years. Do you play?', stats: { spd: 1 } },
    ],
  },
  lastPhase: { hpBelow: 0.2, trick: 'lay_card', name: 'The Card She Kept', line: 'That was a good hand. Too good to put away again.' },
  warning: { speaker: 'The First Falconer', title: 'Who Never Finished the Map', spriteKey: 'first_falconer', mood: 'neutral', side: 'right', line: 'One more thing. The last card that I lay at the table, I keep. And I do not keep it to look at it.' },
  duel: { stars: 3, rules: { same: true, plus: true }, deck: ['haribon_matriarch', 'aether_valkyrie_card', 'chrono_monk_card', 'haribon', 'first_falconer_card'] },
  dialogue: [
    { speaker: 'The First Falconer', title: 'Who Never Finished the Map', spriteKey: 'first_falconer', mood: 'neutral', side: 'right', line: 'Careful where you step. I have not drawn that part yet.' },
    { speaker: 'Tala', title: 'Sky-Falconer · Star-Blade', spriteKey: 'tala', mood: 'surprised', side: 'left', line: 'You are in all our songs. Why did you stop?', anyone: 'There are songs about you, and none of them says it. Why did you stop?' },
    { speaker: 'The First Falconer', title: 'Who Never Finished the Map', spriteKey: 'first_falconer', mood: 'sad', side: 'right', line: 'Because when it is finished, nobody needs to sail out anymore. I wanted there to be somebody after me.' },
    { speaker: 'The First Falconer', title: 'Who Never Finished the Map', spriteKey: 'first_falconer', mood: 'fierce', side: 'right', line: 'So show me who came. Swords first. And keep your best cards ready: I am very bored up here.' },
  ],
  farewell: [
    { speaker: 'The First Falconer', title: 'Who Never Finished the Map', spriteKey: 'first_falconer', mood: 'happy', side: 'right', line: 'So that is who came after me. Good. I was beginning to think that nobody would.' },
  ],
  realFarewell: { speaker: 'The First Falconer', title: 'Who Never Finished the Map', spriteKey: 'first_falconer', mood: 'neutral', side: 'right', line: 'Here, take the card. I have held it for six hundred years, and my hand is tired.' },
  gloat: { speaker: 'The First Falconer', title: 'Who Never Finished the Map', spriteKey: 'first_falconer', mood: 'neutral', side: 'right', line: 'Not yet, then. Never mind. I have waited for six hundred years. I can wait until after supper.' },
  beaten: 'She looked at the empty part of the sky for a long time. Then she held out the pen to them. ‘A little further,’ she said. ‘Then leave some.’',
};

/**
 * The tricks in plain words: `line` stands under the name of the boss, `answered` instead of it while the heroes have what it takes,
 * and `rule` in the tooltip. `forecast` is what a blow says that would set the trick off. describeTrick() in src/battle/tale.js
 * fills in the words in braces.
 */
export const TRICKS = {
  take_back: {
    name: 'She Tells It Differently',
    line: 'Witnesses beside her: {near} of {needed}',
    answered: 'Enough witnesses: {near} of {needed}',
    rule: 'Below {share}% of her health she takes back what was done to her since her last turn, at most a fifth of her health. Whoever did it gets the MP back and 30 CT. With {needed} heroes right beside her at that moment it stays as it was.',
    forecast: 'She takes it back',
    forecastAnswered: 'Witnessed: it stays',
  },
  weather_wheel: {
    name: 'He Married the Storm',
    line: 'On his turn: {weather}',
    answered: 'The storm listens to {hero}',
    rule: 'When his turn begins, the sky turns: Gale, Rain, Ashfall, and his skills turn with it. If a hero stands higher than he does at that moment, the sky stays as it is and he loses 20 CT.',
  },
  wheel_for_all: {
    name: 'Her Mother Is Here',
    line: 'On any turn: {weather}',
    answered: 'The storm listens to {hero}',
    rule: 'Now the sky turns whenever a turn begins, no matter whose. A hero who stands higher than he does can still stop it.',
    ahead: 'Below {share}% of his health it turns whenever anybody’s turn begins.',
    forecast: 'She writes to her mother',
  },
  duel: {
    name: 'One Hand of Cards',
    line: 'Below {share}%: a game of cards',
    rule: 'Below {share}% of her health everybody stops, and she plays one game against your cards. If you win, she loses 15% of her health and her turn, and is marked. A draw gives everybody Aegis. If you lose, she gets Aegis, strikes harder, and a friend of hers comes.',
    forecast: 'She sits down to play',
  },
  lay_card: {
    name: 'The Card She Kept',
    line: 'She has kept: {card}',
    rule: 'Below {share}% of her health she lays this card, and it does for her what it would do for you on the chart. {cardLine}',
    ahead: 'The last card that she lays, she keeps, and below {share}% she lays it here.',
    forecast: 'She lays {card}',
  },
};

/** By the ids that `REGIONS` and a voyage under way use. */
export const BOSSES = { reyna: REYNA, hadrik: HADRIK, falconer: FALCONER };
