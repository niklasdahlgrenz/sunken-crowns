// The small words of The Endless Sky: what Lola Sabel says when the company arrives, wins, loses, rests or goes home. Lines in double
// quotes are said at the fire; what stands in single quotes inside them is said in the tale.
//
// {count} is the number of foes as a word, {Count} the same at the start of a sentence, {name} a foe with a name, {boss} who waits.

/** On the chart, when a region begins. */
export const REGION_LINES = {
  shallow_sky: '“First comes the Shallow Sky. You can still see your own roof from there, if somebody left a lamp on.”',
  red_weather: '“Behind it the weather turns red. Nobody knows what it is cross about. Do not ask it.”',
  painted_edge: '“And then the blue gets thinner, and you can see the brushstrokes. Keep your hands to yourselves. It is still wet.”',
};

/** Before the first stop, over the three keepsakes on the cloth. */
export const GIFT_LINE = '“Everybody packs one useless thing. Those are the ones you need.”';

/** Before a battle, by battlefield: a title and what is said about it. One of the lines is drawn for the stop. */
export const FIELD_TALES = {
  bridge_ruins: {
    title: 'The Bridge with a Piece Missing',
    lines: [
      '“The bridge had a piece missing. The {count} of them stood exactly where it was not missing.”',
      '“‘Nobody crosses,’ they said. They had not been told why. They had not dared to ask.”',
    ],
  },
  terrace_fields: {
    title: 'The Terrace That Had Moved Overnight',
    lines: [
      '“There were {count} of them on the terrace, and one was already cross.”',
      '“Somebody had planted that rice in straight lines. And they had walked right across the lines. You do not do that.”',
    ],
  },
  sky_dock: {
    title: 'Dock Nine, Where Nothing Ever Landed',
    lines: [
      '“Nothing had landed there for eleven years. So of course everybody was a little jumpy.”',
      '“‘Have you got an appointment?’ asked the tallest of the {count}. They had not. It was that sort of dock.”',
    ],
  },
  watchtower_gorge: {
    title: 'The Gorge That Liked to Repeat Things',
    lines: [
      '“You had to whisper there, or the gorge would tell everybody. Somebody sneezed. So much for that.”',
      '“There was a river in it, and a great many stairs, and {count} people who had been told to look fierce.”',
    ],
  },
  red_gorge: {
    title: 'The Gorge with the Sore Throat',
    lines: [
      '“The air tasted of old stove. All {count} of them were coughing. It had not made them any kinder.”',
      '“They wanted a toll. For what? For the ashes, they said. You could take as many as you liked.”',
    ],
  },
  ashen_ridge: {
    title: 'The Road That Changed Its Mind',
    lines: [
      '“That road goes left, and then right, and then left again. The {count} of them sat at the top and enjoyed the view of it.”',
      '“Halfway up stood a sign: HALFWAY. Somebody had crossed it out. That is never a good sign.”',
    ],
  },
  mist_causeway: {
    title: 'The Road That Needed a Rest',
    lines: [
      '“In the middle of the water the road simply stopped, took a breath and went on a little further over there.”',
      '“You could hear them before you could see them: {count} pairs of wet boots, all trying to be quiet.”',
    ],
  },
  orrery_court: {
    title: 'The Court Where the Planets Squeaked',
    lines: [
      '“The planets there are made of brass, and they squeak. One gets used to it. The {count} of them had not.”',
      '“In the middle stood the sun. It needed oil. Everybody in that courtyard needed a holiday.”',
    ],
  },
  drowned_throne: {
    title: 'The Church with Wet Feet',
    lines: [
      '“{Count} of them were sitting in the front pews. They all stood up when the door creaked. It was not politeness.”',
      '“The water had come in one night and liked it there. You had to fight with your trousers rolled up.”',
    ],
  },
  crown_citadel: {
    title: 'The House with Too Many Stairs',
    lines: [
      '“Whoever built it loved stairs and had never once carried the shopping up them.”',
      '“At the top stood an empty chair, and {count} people were guarding it from anybody who looked tired.”',
    ],
  },
  sky_vault: {
    title: 'Under the Floor of the Sky',
    lines: [
      '“If you knock on the sky it sounds hollow. Well. This is why.”',
      '“It was dark. Somebody said ‘shh.’ Then {count} other people said ‘shh.’ That was how they found each other.”',
    ],
  },
  mist_sanctum: {
    title: 'Five Islands, Not on Speaking Terms',
    lines: [
      '“The bridges there are as wide as one person. The {count} of them had each picked one and would not budge.”',
      '“Nobody remembers what the islands had quarreled about. The islands do.”',
    ],
  },
};

/** Instead of the lines above, when a foe with a name stands in front. */
export const ELITE_LINES = [
  '“Everybody had warned them about {name}. Everybody had also been in rather a hurry.”',
  '“You could hear {name} from two islands away. It was the humming that worried them.”',
  '“‘Which of you is in charge?’ asked {name}, and rolled up a sleeve. There was a great deal under the sleeve.”',
  '“That was {name}. There is a song. It is not a song for children. No. No, Teo. When you are ten.”',
];

/** After a won battle. */
export const VICTORY_LINES = [
  '“And that was that.”',
  '“Then it was quiet, and somebody remembered the biscuits.”',
  '“They shook hands afterward. You should always shake hands afterward.”',
  '“Nothing was broken that could not be mended with string.”',
  '“And they went on, a little more slowly, and a little more pleased with themselves.”',
];

/** After a lost battle that is taken back, and over the preparation that follows. */
export const RETELLING = {
  title: 'That Is Not How It Went',
  lines: [
    '“That is not how it went!” says Amihan. She has stood up. Her blanket has not.',
    '“No,” says Lola Sabel. “You are quite right. I must have been thinking of somebody else. Once more, from the door.”',
  ],
};

/** After a duel. The loser pays for the tea. */
export const DUEL_LINES = {
  win: '‘Well,’ said the other side of the table, and turned all five cards over. ‘One of these is yours. Do be quick, or I shall change my mind.’',
  draw: 'They looked at the table for a long time. It would not budge. In the end they shared the prize, and the cake.',
  lose: 'Nothing was taken. But the loser pays for the tea. That is not a rule. It is worse. It is a custom.',
};

/** After the duel against the mirror. */
export const MIRROR_LINES = {
  win: 'The one in the mirror put down his cards and bowed. Then he pushed one of them through the glass.',
  draw: 'Neither of them had expected anything else. They nodded at each other for a while. It was hard to stop.',
  lose: '‘I never lose to him,’ said the one in the mirror. So that was settled.',
};

/** Where the treasure lies. One is drawn for the stop. */
export const TREASURE_TALES = [
  { title: 'Under the Third Stone', line: '“Not the first one, everybody looks there. And under the second one lives somebody.”' },
  { title: 'In the Hollow Tree, Behind the Owl', line: '“The owl moved over. She did not have to do that. Say thank you to owls.”' },
  { title: 'The Drawer That Would Not Open', line: '“You have to push it first. Most things are like that. My brother was like that.”' },
  { title: 'A Chest with a Note on It', line: '“The note said: NOT YET. They looked at each other. It was signed: ALL RIGHT, THEN.”' },
];
export const TREASURE_LINE = '“Three things lay in it, and there was room for one. There is always room for one.”';

/** At the campfire. The title is said for the boss who comes next; one of the lines is drawn for the stop. */
export const FIRE_TALE = {
  title: 'The Last Fire before {boss}',
  lines: [
    '“They took off their boots. Nobody said anything about the smell. That is friendship.”',
    '“Somebody burned the rice. Everybody ate it. The black part is the best part, they said, and they were very good liars.”',
    '“It was so quiet that you could hear the stars being put up.”',
  ],
  // What is told about each of the three things one can do there
  done: {
    rest: '“And they slept. I can tell you a great deal about how they slept, but then you would do it too.”',
    embroider: '“Gold thread, small stitches, and somebody holding the lamp. A card remembers a thing like that.”',
    story: '“One began it and the other one finished it. After that you could not have put a playing card between them.”',
  },
};

/** The two ways a tale ends, and what is said when it is only interrupted. */
export const ENDINGS = {
  won: '“…and that is how far the sky goes.”',
  home: '“And there they turned for home, which is also a way to end.”',
  again: '“Tomorrow I will tell it better.”',
};
export const PAUSE = {
  ask: '“The fire burns low. The rest tomorrow?”',
  forGood: '“And there they turned for home.”',
  welcomeBack: '“Where were we?”',
};
/** After Chapter III, when the fire is lit for the first time. */
export const VOYAGE_OPENS = '✦ Lola Sabel has one more story. Look for the fire on the sky map.';
/** Once, if a stored tale could not be read anymore. */
export const WET_PAGE = 'A page of the tale got wet. Lola Sabel begins a new one.';

/** The letter in the bottle, by how the last tale ended. {trick} is one of `LETTER_TRICKS`. */
export const LETTERS = {
  won: '‘Dear me. We made it, all the way to the edge. The trick is to sit down now and then. Take this. You will know what for.’',
  home: '‘Dear me. {boss} does the thing with the {trick}. Do not say that nobody told you. I put in what helped most.’',
  first: '‘Dear me. This is the first time, so you will not believe this letter. That is all right. I did not either.’',
};
export const LETTER_TRICKS = { reyna: 'taking it back', hadrik: 'weather', falconer: 'cards' };

/** What the two sisters say before their doors. Which of it is true is worked out in src/voyage/riddle.js. */
export const SISTER_CLAIMS = {
  mine: 'The treasure is behind my door',
  notMine: 'The treasure is not behind my door',
  sisterSaysLeft: 'My sister would tell you to take the left one',
  sisterSaysRight: 'My sister would tell you to take the right one',
  sheLies: 'She is the liar',
};
