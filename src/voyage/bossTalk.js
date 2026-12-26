// What is said on the battlefield before and after a boss, in the shape that `playDialogue` of src/ui.js wants. The words are in
// src/data/voyage/bosses.js.

import { HERO_DEFS } from '../data/roster.js';
import { REGIONS } from '../data/voyage/battlefields.js';
import { BOSSES } from '../data/voyage/bosses.js';
import { getWindRules } from './winds.js';

const STORYTELLER = { speaker: 'Lola Sabel', title: 'By the Fire', spriteKey: 'lola_sabel', mood: 'neutral', side: 'left' };

/** Only who is in the battle can speak in it. For a hero who stayed with the ship somebody else of the party says the line. */
function castHeroes(beats, party) {
  const speaking = new Set(beats.map(({ spriteKey }) => spriteKey));
  return beats.map(({ anyone, ...beat }) => {
    const isAway = HERO_DEFS[beat.spriteKey] && !party.includes(beat.spriteKey);
    if (!isAway) return beat;
    const id = party.find((heroId) => !speaking.has(heroId)) ?? party[0];
    speaking.add(id);
    const { name, title, spriteKey } = HERO_DEFS[id];
    return { ...beat, speaker: name.split(' ')[0], title, spriteKey, line: anyone ?? beat.line };
  });
}

/**
 * The words around the battle that has begun: { intro, victory, defeat }. After the last boss no reward follows that could tell how
 * it ended, so it is told on the battlefield.
 */
export function getBossTalk({ stop, wind, region, choices }) {
  const boss = BOSSES[stop.boss];
  const isReal = Boolean(getWindRules(wind).lastPhase);
  const isLast = region === REGIONS.length - 1;
  return {
    intro: castHeroes([...boss.dialogue, ...(isReal ? [boss.warning] : [])], choices.party),
    victory: [...boss.farewell, ...(isReal ? [boss.realFarewell] : []), ...(isLast ? [{ ...STORYTELLER, line: boss.beaten }] : [])],
    defeat: [boss.gloat],
  };
}
