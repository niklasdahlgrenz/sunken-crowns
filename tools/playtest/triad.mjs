// Triad matches without the table. The rules and the opponent are the game's own (src/data/triad.js); this file
// repeats the course of a match in src/triadUI.js: who begins, whose turn it is, Sudden Death and the result.

import {
  TRIAD_CARDS,
  chooseTriadAIMove,
  computeTriadScores,
  evaluateTriadPlacement,
  generateElementalBoard,
  getDeckStars,
  getSuddenDeathHands,
  isDeckLegalForCap,
  isUniqueTriadCard,
  settleTriadBoard,
} from '../../src/data/triad.js';

const DECK_SIZE = 5;
const PLAYER_BEGINS = 0.6; // as in TriadUI.startMatch()
const rivalOf = (owner) => (owner === 'player' ? 'opponent' : 'player');

/**
 * The people at the player's side of the table. They think like the game's opponents of one to four stars, which is
 * a fair scale: both sides see both hands and nobody knows what the other will play.
 */
export const TRIAD_PLAYERS = { beginner: 1, casual: 2, good: 3, master: 4 };

/** The move of the player: the opponent's own reasoning, seen from the other side of the board. */
function choosePlayerMove({ board, tileElements, rules, hands }, skill, dice) {
  const mirrored = board.map((cell) => cell && { ...cell, owner: rivalOf(cell.owner) });
  return chooseTriadAIMove(mirrored, tileElements, rules, hands.player, TRIAD_PLAYERS[skill], {
    playerHand: hands.opponent,
    random: dice,
  });
}

/**
 * Plays one match and returns { outcome: 'win' | 'lose' | 'draw', starter, replays, moves, scores }.
 *   table       { rules, deck, difficulty, maxStars }: a challenger or a round of a cup
 *   playerDeck  five card ids; the game lets nobody sit down whose hand is over the star cap, and neither does the lab
 *   skill       a key of TRIAD_PLAYERS
 */
export function playMatch({ table, playerDeck, skill, dice }) {
  const { rules, deck, difficulty, maxStars } = table;
  if (!isDeckLegalForCap(playerDeck, maxStars)) throw new Error(`Not allowed: ${getDeckStars(playerDeck)} stars at a table for ${maxStars}`);
  let starter = dice() < PLAYER_BEGINS ? 'player' : 'opponent';
  const match = {
    rules,
    board: Array(9).fill(null),
    tileElements: generateElementalBoard(rules.elemental, dice),
    hands: { player: [...playerDeck], opponent: [...deck] },
  };
  const firstStarter = starter;
  const moves = [];
  for (let replays = 0; ; replays++) {
    for (let turn = starter; match.board.includes(null); turn = rivalOf(turn)) {
      const { board, tileElements, hands } = match;
      const { cardId, handIdx, cellIdx } =
        turn === 'player'
          ? choosePlayerMove(match, skill, dice)
          : chooseTriadAIMove(board, tileElements, rules, hands.opponent, difficulty, { playerHand: hands.player, random: dice });
      const { nextBoard, flippedCells } = evaluateTriadPlacement(board, tileElements, rules, cellIdx, cardId, turn);
      hands[turn].splice(handIdx, 1);
      match.board = nextBoard;
      moves.push({ owner: turn, cardId, cellIdx, flips: flippedCells.length });
    }
    const { player, opponent } = match.hands;
    const scores = computeTriadScores(match.board, player.length, opponent.length);
    const outcome = settleTriadBoard(scores, rules, replays);
    if (outcome !== 'replay') return { outcome, starter: firstStarter, replays, moves, scores };
    const { playerHand, opponentHand } = getSuddenDeathHands(match.board, player, opponent);
    match.hands = { player: playerHand, opponent: opponentHand };
    match.board = Array(9).fill(null);
    starter = rivalOf(starter);
  }
}

export const getCardSum = (cardId) => TRIAD_CARDS[cardId].ranks.reduce((sum, rank) => sum + rank, 0);

export const sumDeck = (deck) => deck.reduce((sum, id) => sum + getCardSum(id), 0);

/**
 * The hand with the highest ranks that an album and a star cap allow. The game no longer fills a hand by itself, so
 * this is somebody who builds it with care: a careless player sits down with less.
 */
export function pickStrongestDeck(ownedCards, maxStars = null) {
  const cards = Object.keys(ownedCards)
    .flatMap((id) => Array(Math.min(ownedCards[id], DECK_SIZE)).fill(id))
    .sort((a, b) => getCardSum(b) - getCardSum(a));
  // hands.get('3|7') is the best hand of three cards that weighs seven stars, of the cards looked at so far
  const hands = new Map([['0|0', []]]);
  for (const id of cards) {
    for (const hand of [...hands.values()]) {
      const next = [...hand, id];
      if (next.length > DECK_SIZE || !isDeckLegalForCap(next, maxStars)) continue;
      const key = `${next.length}|${getDeckStars(next)}`;
      if (!hands.has(key) || sumDeck(next) > sumDeck(hands.get(key))) hands.set(key, next);
    }
  }
  const full = [...hands.values()].filter((hand) => hand.length === DECK_SIZE);
  return full.sort((a, b) => sumDeck(b) - sumDeck(a) || getDeckStars(a) - getDeckStars(b))[0];
}

const HAND_SLOTS = { open: 0, commoner: 1, tactician: 2 }; // Main Hand, Commoner Hand and Tactician Hand of the deck hall
const COMMONER_STARS = 10;

/** Takes the hand slot meant for such a table and lays the strongest legal hand into it, as a player does by hand. */
export function takeHand(camp, maxStars) {
  camp.selectTriadDeckSlot(!maxStars ? HAND_SLOTS.open : maxStars <= COMMONER_STARS ? HAND_SLOTS.commoner : HAND_SLOTS.tactician);
  camp.setTriadDeck(pickStrongestDeck(camp.triad.ownedCards, maxStars));
}

/** The name of a round of a cup in albums and reports. */
export const nameRound = (cup, round) => `${cup.id} ${round + 1}/${cup.rounds.length}`;

/** The card worth taking after a win: a new one first, and of those the highest. The game offers it the same way. */
export function pickSpoil(deck, ownedCards) {
  const free = deck.filter((id) => !(isUniqueTriadCard(id) && ownedCards[id] > 0));
  const value = (id) => getCardSum(id) + (ownedCards[id] ? 0 : 40);
  return (free.length > 0 ? free : [...deck]).sort((a, b) => value(b) - value(a))[0];
}
