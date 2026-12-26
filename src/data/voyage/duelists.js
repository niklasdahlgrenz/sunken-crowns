// Who sits at the card tables of The Endless Sky. Stars, rules and prize come from the region.

export const VOYAGE_DUELISTS = [
  { id: 'old_card_captain', speaker: 'old_tomas', name: 'A Captain Without a Ship', quote: '‘I lost her to a pair of sparrows. Sit.’' },
  { id: 'honest_cheat', speaker: 'sable', name: 'An Honest Cheat', quote: '‘I cheat. I tell everybody. It is only polite.’' },
  { id: 'bored_ghost', speaker: 'vesper', name: 'A Bored Ghost', quote: '‘My last opponent got up in the middle. Two hundred years ago.’' },
  { id: 'grandmaster_eight', speaker: 'teo', name: 'The Grandmaster (He Is Eight)', quote: '‘I will go easy on you.’' },
  { id: 'two_in_a_coat', speaker: 'garrick', name: 'Two Gnomes in One Coat', quote: '‘We, I mean I, play very well.’' },
  { id: 'duchess', speaker: 'celestine', name: 'The Duchess of the Next Island', quote: '‘If I win, you will say that you came to visit me.’' },
  { id: 'fisherman', speaker: 'gideon', name: 'A Man Who Fishes for Clouds', quote: '‘Quiet. You will scare the big ones.’' },
  { id: 'retired_hero', speaker: 'oswin', name: 'A Retired Hero', quote: '‘I did all this too, you know. With a worse ship.’' },
  { id: 'understudy_queen', speaker: 'ysolde', name: 'The Queen’s Understudy', quote: '‘She has never once been ill. So I practice this.’' },
];

/** By region. `levels` are the levels of the five cards the rival holds, `prize` is paid in buttons. */
export const DUEL_TIERS = [
  { stars: 1, rules: { elemental: true }, levels: [1, 1, 1, 2, 2], prize: 15 },
  { stars: 2, rules: { same: true, elemental: true }, levels: [1, 2, 2, 3, 3], prize: 20 },
  { stars: 3, rules: { same: true, plus: true, tide: true }, levels: [2, 3, 3, 3, 4], prize: 25 },
];
