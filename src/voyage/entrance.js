// Who may hear The Endless Sky, and who may sail in it.

import { CREW_SIZE } from '../data/voyage/dials.js';
import { HERO_ORDER } from '../data/roster.js';

const FIRST_TALE = 3; // the chapter that ends with the lantern feast
const CERTAIN_HEROES = ['tala', 'kaelen', 'astrid', 'lucian', 'elowen', 'corvus']; // everyone who has joined by then

/** The fire is lit after Chapter III. Whoever has heard a tale to its end finds it in New Game+ from the first evening on. */
export function isVoyageOpen(campaign) {
  return campaign.completedChapters.includes(FIRST_TALE) || campaign.world.voyage.records.wins > 0;
}

/**
 * The heroes a crew can be chosen from. Tonight's tale is the same at every fire, so it lends everybody. Another tale takes who has
 * joined or has sailed before; if that is no crew, as in a young New Game+, the company of Chapter III.
 */
export function listSailors(campaign, kind = 'tale') {
  if (kind === 'daily') return [...HERO_ORDER];
  const known = new Set([...campaign.unlockedHeroes, ...campaign.world.voyage.records.sailors]);
  if (known.size < CREW_SIZE) CERTAIN_HEROES.forEach((id) => known.add(id));
  return HERO_ORDER.filter((id) => known.has(id));
}
