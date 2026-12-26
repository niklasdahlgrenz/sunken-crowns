// What the screens of The Endless Sky say besides the tale itself: the greeting at the fire, the words on the chart, and what the
// children call in between. The tale is in tales.js, twists.js and events.js.

/** Who sits there when somebody comes to the fire. */
export const GREETING = {
  teller: '“Sit. Not there, that is where the smoke goes.”',
  children: [
    { who: 'amihan', line: '“The one with the cards!”' },
    { who: 'teo', line: '“No, the one where somebody falls in!”' },
  ],
};

/** On the card of a new tale, until the first one has been told: what this is, and that nothing can be lost by it. */
export const FIRST_TIME = {
  promise: 'Eighteen stops to the painted edge of the sky, and three who would rather you turned back.',
  rules: 'Swords, cards and buttons are lent, so nobody has to be strong and nothing is lost at home. It takes about an hour, and you may stop wherever you like.',
};

/** The stops of the chart by their letter: what is written under a seal, and what one can expect there. */
export const STOP_WORDS = {
  o: { word: 'Battle', note: 'Somebody always stands at the front door.' },
  b: { word: 'Battle', note: 'Buttons, and one card out of three.' },
  e: { word: 'A foe with a name', note: 'Harder. Behind it lies a keepsake.' },
  d: { word: 'A game of cards', note: 'Win, and one card of the table is yours.' },
  v: { word: 'Something odd', note: 'Nobody knows. That is the point of it.' },
  m: { word: 'A shop', note: 'Keepsakes, cards and hot soup, for buttons.' },
  t: { word: 'Treasure', note: 'Three keepsakes, and room for one.' },
  f: { word: 'Campfire', note: 'Rest, embroider a card, or tell a story.' },
  k: { word: 'The end of this sky', note: 'Somebody is waiting there.' },
};

/**
 * What the children call between two stops, one line each time. `when` gets what they can see: { buttons, tired, ahead, isAllAsleep,
 * isLastTelling }, where `tired` is the name of somebody who can hardly stand and `ahead` the letters of the next stops. {tired} is
 * filled in. Lines without `when` fit anywhere.
 */
export const INTERRUPTIONS = [
  { who: 'amihan', line: '“{tired} should sit down. Can somebody make {tired} sit down?”', when: ({ tired }) => Boolean(tired) },
  { who: 'teo', line: '“No buttons at all? Then what holds up their trousers?”', when: ({ buttons }) => buttons === 0 },
  { who: 'teo', line: '“That is a lot of buttons. Do they rattle?”', when: ({ buttons }) => buttons >= 90 },
  { who: 'amihan', line: '“Do not tell me who is waiting there. All right, tell me.”', when: ({ ahead }) => ahead.includes('k') },
  { who: 'teo', line: '“They have a fire in the story, and we have a fire outside of it!”', when: ({ ahead }) => ahead.includes('f') },
  { who: 'amihan', line: '“All their cards are asleep. Whisper.”', when: ({ isAllAsleep }) => isAllAsleep },
  { who: 'teo', line: '“No more mistakes now, Lola.”', when: ({ isLastTelling }) => isLastTelling },
  { who: 'amihan', line: '“And then?”' },
  { who: 'teo', line: '“Is it far?”' },
  { who: 'amihan', line: '“I would have gone the other way.”' },
  { who: 'teo', line: '“Are there goats in this one?”' },
  { who: 'amihan', line: '“Do the voice again. The deep one.”' },
  { who: 'teo', line: '“I am not tired. I am resting my eyes.”' },
  { who: 'amihan', line: '“Can you fall off the sky?”' },
  { who: 'teo', line: '“How big is the ship? Bigger than the ferry?”' },
  { who: 'amihan', line: '“Ssh, Teo. This is the good part.”' },
  { who: 'teo', line: '“My foot is asleep. Do not stop.”' },
  { who: 'amihan', line: '“You skipped something. You always skip something.”' },
  { who: 'teo', line: '“I could beat him. With a stick.”' },
  { who: 'amihan', line: '“Did you really know them, Lola?”' },
  { who: 'teo', line: '“If I had a ship, I would call it Teo.”' },
  { who: 'amihan', line: '“What do they have for supper?”' },
  { who: 'teo', line: '“Is somebody going to kiss somebody? Then I am going to bed.”' },
];

/** The rooms in which the merchants sit. */
export const SHOP_ROOMS = {
  mina: 'interior_mina_curios', lysa: 'interior_lysa_specialty', juno: 'interior_astral_boutique', qm_hal: 'interior_watchtower_qm',
};

/** At a merchant, when a card is let go. */
export const HOT_SOUP = { name: 'Hot soup', text: 'For everybody at once. Nobody asks what is in it.' };
