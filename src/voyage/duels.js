// A card table of the voyage as `startGuestMatch` of src/triadUI.js wants it.

import { HERO_DEFS } from '../data/roster.js';
import { TRIAD_CARDS } from '../data/triad.js';
import { REGIONS } from '../data/voyage/battlefields.js';
import { FALCONER } from '../data/voyage/bosses.js';
import { DUEL_TIERS, VOYAGE_DUELISTS } from '../data/voyage/duelists.js';
import { getThread, hasKeepsake, isDuelHand } from './cargo.js';
import { getCaptain } from './crew.js';
import { openStream } from './random.js';
import { getStopNumber } from './route.js';

const MIRROR_RULES = DUEL_TIERS[1].rules;
const ONE_THREAD = [1, 1, 1, 1];

const getThreadsOf = (run, cards) =>
  Object.fromEntries(cards.map((id) => [id, getThread(run, id)]).filter(([, thread]) => thread.some(Boolean)));

/** The captain plays for the company. */
const getPlayer = (run) => ({ name: HERO_DEFS[getCaptain(run)].name, spriteKey: getCaptain(run) });

/** In the mirror sits whoever looks into it. */
const getMirror = (run) => ({ name: 'Yourself, More or Less', spriteKey: getCaptain(run), quote: '‘I never lose to him.’' });

/** The rules of a table with everything the keepsakes and the embroidery of the company change. */
function getTableRules(run, rules, hand, rivalThreads) {
  return {
    ...rules,
    ...(hasKeepsake(run, 'upside_down_table') && { lowWins: true }),
    ...(hasKeepsake(run, 'nailed_card') && { nailed: 'player' }),
    ...(hasKeepsake(run, 'nearly_the_same') && { same: true, nearSame: 'player' }),
    threads: { player: getThreadsOf(run, hand), opponent: rivalThreads },
  };
}

/** The table of the duel under way. `hand` are the five cards the player has chosen, null if they are not five of the hand. */
export function setDuelTable(run, hand) {
  const { stop } = run;
  if (stop?.kind !== 'duel' || !isDuelHand(run, hand)) return null;
  const duelist = VOYAGE_DUELISTS.find(({ id }) => id === stop.duelist);
  const isMirror = !duelist;
  const rules = isMirror ? MIRROR_RULES : DUEL_TIERS[run.region].rules;
  const rivalThreads = isMirror ? getThreadsOf(run, hand) : stop.sewn ? { [stop.sewn]: ONE_THREAD } : {};
  return {
    player: getPlayer(run),
    challenger: isMirror ? getMirror(run) : { name: duelist.name, spriteKey: duelist.speaker, quote: duelist.quote },
    hand: [...hand],
    deck: isMirror ? [...hand] : [...stop.deck],
    rules: getTableRules(run, rules, hand, rivalThreads),
    difficulty: stop.stars,
    starter: stop.starter,
    tileElements: [...stop.tiles],
    random: openStream(run.seed, 'duel', getStopNumber(run), 'match'),
    venue: { name: isMirror ? 'The Table with One Chair' : 'A game of cards', place: REGIONS[run.region].name },
  };
}

/** What a finished match is remembered for (src/data/voyage/feats.js). `captures` come from the table. */
export function listDuelDeeds(captures = []) {
  const isSparrowAndQueen = ({ owner, by, card }) => owner === 'player' && by === 'village_sparrow' && TRIAD_CARDS[card].level === 5;
  return captures.some(isSparrowAndQueen) ? ['sparrow_queen'] : [];
}

/** The First Falconer's table in the middle of her battle. */
export function setFalconerTable(run, hand) {
  if (!isDuelHand(run, hand)) return null;
  const { duel, dialogue } = FALCONER;
  const { speaker: name, title, spriteKey } = dialogue[0];
  return {
    player: getPlayer(run),
    challenger: { name, title, spriteKey, quote: '‘I have not sat across from anyone in six hundred years. Do you play?’' },
    hand: [...hand],
    deck: [...duel.deck],
    rules: getTableRules(run, duel.rules, hand, {}),
    difficulty: duel.stars,
    random: openStream(run.seed, 'duel', getStopNumber(run), 'falconer', run.attempt),
    venue: { name: 'One Hand of Cards', place: REGIONS[run.region].name },
    painting: REGIONS[run.region].painting, // she plays where she stands, not in somebody's card room
  };
}
