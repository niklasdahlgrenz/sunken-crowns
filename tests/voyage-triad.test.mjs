// The card table of voyages: embroidery, the nailed card, nearly the same, the upside-down table, and matches that a
// voyage brings to the table itself. Without those rules everything must be as it was before voyages.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { installStorage } from './helpers/browserless.mjs';
import {
  ELEMENTS,
  TALE_RULES,
  TRIAD_CARDS,
  TRIAD_CARD_ORDER,
  TRIAD_CHALLENGERS,
  TRIAD_RULES,
  chooseTriadAIMove,
  doesLowerWin,
  evaluateTriadPlacement,
  generateElementalBoard,
  getActiveRules,
  getEffectiveRank,
  getShownRanks,
  getTableRules,
  getTriadContacts,
  getTriadThread,
} from '../src/data/triad.js';

installStorage();
const { TriadController } = await import('../src/triadUI.js');

const createRng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// The engine reads ranks and elements from TRIAD_CARDS and nothing else, so the tests deal cards of their own.
function card(top, right, bottom, left, element = 'earth') {
  const id = `voyage_test_${top}_${right}_${bottom}_${left}_${element}`;
  TRIAD_CARDS[id] = { id, name: id, level: 1, ranks: [top, right, bottom, left], element };
  return id;
}

const mine = (cardId, more = {}) => ({ cardId, owner: 'player', ...more });
const theirs = (cardId, more = {}) => ({ cardId, owner: 'opponent', ...more });
const boardOf = (cells) => Array.from({ length: 9 }, (_, i) => cells[i] ?? null);
const PLAIN = Array(9).fill(null);
const lay = (cells, rules, cell, cardId, { owner = 'player', tiles = PLAIN } = {}) =>
  evaluateTriadPlacement(boardOf(cells), tiles, rules, cell, cardId, owner);
const sewn = (cardId, thread, owner = 'player') => ({ threads: { player: {}, opponent: {}, [owner]: { [cardId]: thread } } });

const FIVES = card(5, 5, 5, 5);
const SIXES = card(6, 6, 6, 6);

// =========================================================================
// NOTHING CHANGES WITHOUT THE NEW RULES
// =========================================================================

// The rules as they were in the commit before voyages came to the card table, with the shorter low tide that all tables have got
// since. Do not mend or tidy them.
const before = (() => {
  function getActiveRules(rules) {
    return Object.values(TRIAD_RULES).filter(({ id }) => (id === 'combo' ? rules.same || rules.plus : rules[id]));
  }

  const ACE = 10;
  const HUMBLE = 2; // the ranks up to here topple an Ace under Fallen Ace
  const NEIGHBORS = [];
  const RIM_SIDES = [];
  for (let idx = 0; idx < 9; idx++) {
    const row = Math.floor(idx / 3);
    const col = idx % 3;
    const around = [
      { side: 0, facing: 2, cell: idx - 3, exists: row > 0 },
      { side: 1, facing: 3, cell: idx + 1, exists: col < 2 },
      { side: 2, facing: 0, cell: idx + 3, exists: row < 2 },
      { side: 3, facing: 1, cell: idx - 1, exists: col > 0 },
    ];
    NEIGHBORS.push(around.filter((n) => n.exists).map(({ side, facing, cell }) => ({ side, facing, cell })));
    RIM_SIDES.push(around.filter((n) => !n.exists).map((n) => n.side));
  }

  function getElementModifier(cardId, tileElement) {
    if (!tileElement) return 0;
    const card = TRIAD_CARDS[cardId];
    if (!card) return 0;
    return card.element === tileElement ? 1 : -1;
  }

  function getEffectiveRank(cardId, sideIdx, tileElement) {
    const card = TRIAD_CARDS[cardId];
    if (!card) return 1;
    return Math.max(1, Math.min(ACE, card.ranks[sideIdx] + getElementModifier(cardId, tileElement)));
  }

  function isLowTide(board) {
    let laid = 0;
    for (const cell of board) if (cell) laid++;
    return laid >= 3 && laid < 5;
  }

  function beats(attack, defend, fallenAce, lowTide) {
    const winner = lowTide ? defend : attack;
    const loser = lowTide ? attack : defend;
    return winner > loser || (fallenAce === true && winner <= HUMBLE && loser === ACE);
  }

  function getTriadContacts(board, cellIdx, cardId, owner) {
    const { ranks } = TRIAD_CARDS[cardId];
    const contacts = [];
    for (const { side, facing, cell } of NEIGHBORS[cellIdx]) {
      const other = board[cell];
      if (!other) continue;
      const theirs = TRIAD_CARDS[other.cardId].ranks[facing];
      contacts.push({ cell, side, rival: other.owner !== owner, mine: ranks[side], theirs, sum: ranks[side] + theirs });
    }
    return contacts;
  }

  function evaluateTriadPlacement(board, tileElements, rules, cellIdx, cardId, owner) {
    const nextBoard = board.slice();
    nextBoard[cellIdx] = { cardId, owner };
    const flippedCells = [];
    const triggers = [];
    const contacts = getTriadContacts(board, cellIdx, cardId, owner);
    if (contacts.length === 0) return { nextBoard, flippedCells, triggers };

    const lowTide = rules.tide === true && isLowTide(board);
    const isRival = (cell) => nextBoard[cell] !== null && nextBoard[cell].owner !== owner;
    const capture = (kind, from, cells, details) => {
      if (cells.length === 0) return;
      for (const cell of cells) nextBoard[cell] = { cardId: nextBoard[cell].cardId, owner };
      flippedCells.push(...cells);
      triggers.push({ kind, from, cells, ...details });
    };
    const captureAround = (kind, from) => {
      const { cardId: attacker } = nextBoard[from];
      const cells = [];
      for (const { side, facing, cell } of NEIGHBORS[from]) {
        if (!isRival(cell)) continue;
        const attack = getEffectiveRank(attacker, side, tileElements?.[from]);
        const defend = getEffectiveRank(nextBoard[cell].cardId, facing, tileElements?.[cell]);
        if (beats(attack, defend, rules.fallenAce, lowTide)) cells.push(cell);
      }
      capture(kind, from, cells);
    };

    if (rules.same) {
      const matches = contacts.filter((c) => c.mine === c.theirs);
      const walls = rules.sameWall ? RIM_SIDES[cellIdx].filter((side) => TRIAD_CARDS[cardId].ranks[side] === ACE) : [];
      if (matches.length + walls.length >= 2) {
        const cells = matches.filter((c) => c.rival).map((c) => c.cell);
        capture('SAME', cellIdx, cells, { sides: [...matches.map((c) => c.side), ...walls] });
      }
    }

    if (rules.plus && contacts.length >= 2) {
      const pairs = contacts.filter((a) =>
        contacts.some((b) => a !== b && a.sum === b.sum && (isRival(a.cell) || isRival(b.cell)))
      );
      const cells = pairs.map((c) => c.cell).filter(isRival);
      capture('PLUS', cellIdx, cells, { sides: pairs.map((c) => c.side) });
    }

    const chain = flippedCells.slice();
    captureAround('BASIC', cellIdx);
    for (const from of chain) {
      const taken = flippedCells.length;
      captureAround('COMBO', from);
      chain.push(...flippedCells.slice(taken));
    }

    return { nextBoard, flippedCells, triggers };
  }

  const PLAY_STYLES = [
    { attention: 0.45, rulesSense: 0.3, foresight: 0, placement: 0.3, whim: 0.8, countsOut: 0 },
    { attention: 0.8, rulesSense: 0.7, foresight: 0, placement: 0.7, whim: 0.5, countsOut: 2 },
    { attention: 0.9, rulesSense: 0.9, foresight: 0.05, placement: 0.9, whim: 0.5, countsOut: 3 },
    { attention: 1, rulesSense: 1, foresight: 0.1, placement: 1, whim: 0.5, countsOut: 4 },
  ];

  const rivalOf = (owner) => (owner === 'player' ? 'opponent' : 'player');
  const withoutCard = (hand, handIdx) => hand.filter((_, i) => i !== handIdx);

  function listMoves(board, hand) {
    const moves = [];
    hand.forEach((cardId, handIdx) => {
      if (hand.indexOf(cardId) !== handIdx) return;
      for (let cellIdx = 0; cellIdx < 9; cellIdx++) {
        if (!board[cellIdx]) moves.push({ handIdx, cardId, cellIdx });
      }
    });
    return moves;
  }

  function countLead(board, hand, rivalHand, owner) {
    let lead = hand.length - rivalHand.length;
    for (const cell of board) if (cell) lead += cell.owner === owner ? 1 : -1;
    return lead;
  }

  function playOut(board, tileElements, rules, hand, rivalHand, owner, alpha, beta) {
    const moves = listMoves(board, hand);
    if (moves.length === 0) return countLead(board, hand, rivalHand, owner);
    let best = -Infinity;
    for (const { handIdx, cardId, cellIdx } of moves) {
      const { nextBoard } = evaluateTriadPlacement(board, tileElements, rules, cellIdx, cardId, owner);
      const rest = withoutCard(hand, handIdx);
      const floor = Math.max(alpha, best);
      best = Math.max(best, -playOut(nextBoard, tileElements, rules, rivalHand, rest, rivalOf(owner), -beta, -floor));
      if (best >= beta) break;
    }
    return best;
  }

  function ratePlacement(board, tileElements, cellIdx, cardId, lowTide) {
    const strength = (side) => {
      const rank = getEffectiveRank(cardId, side, tileElements?.[cellIdx]);
      return lowTide ? ACE + 1 - rank : rank;
    };
    let rating = 0;
    for (const side of RIM_SIDES[cellIdx]) rating += (7 - strength(side)) * 0.03;
    for (const { side, cell } of NEIGHBORS[cellIdx]) if (!board[cell]) rating += (strength(side) - 5) * 0.06;
    return rating;
  }

  function countBestCapture(board, tileElements, rules, hand, owner) {
    let most = 0;
    for (const { cardId, cellIdx } of listMoves(board, hand)) {
      const { flippedCells } = evaluateTriadPlacement(board, tileElements, rules, cellIdx, cardId, owner);
      most = Math.max(most, flippedCells.length);
    }
    return most;
  }

  function chooseTriadAIMove(
    board, tileElements, rules, aiHand, difficulty = 2, { playerHand = [], random = Math.random } = {}
  ) {
    const moves = listMoves(board, aiHand);
    if (moves.length === 0) return null;
    const style = PLAY_STYLES[Math.max(1, Math.min(PLAY_STYLES.length, difficulty)) - 1];
    const knownRules = random() < style.rulesSense ? rules : { tide: rules.tide };
    const noticed = moves.filter(() => random() < style.attention);

    const options = (noticed.length > 0 ? noticed : moves).map((move) => {
      const { cardId, cellIdx } = move;
      const placed = evaluateTriadPlacement(board, tileElements, knownRules, cellIdx, cardId, 'opponent');
      const lowTideNext = rules.tide === true && isLowTide(placed.nextBoard);
      let liking = placed.flippedCells.length + random() * style.whim;
      liking += style.placement * ratePlacement(board, tileElements, cellIdx, cardId, lowTideNext);
      if (style.foresight > 0) {
        liking -= style.foresight * countBestCapture(placed.nextBoard, tileElements, knownRules, playerHand, 'player');
      }
      return { move, liking };
    });
    options.sort((a, b) => b.liking - a.liking);

    const openCells = board.filter((cell) => !cell).length;
    if (openCells > style.countsOut) return options[0].move;
    let best = { value: -Infinity };
    for (const { move } of options) {
      const { nextBoard } = evaluateTriadPlacement(board, tileElements, rules, move.cellIdx, move.cardId, 'opponent');
      const rest = withoutCard(aiHand, move.handIdx);
      const value = -playOut(nextBoard, tileElements, rules, playerHand, rest, 'player', -Infinity, -best.value);
      if (value > best.value) best = { move, value };
    }
    return best.move;
  }

  return { getActiveRules, getEffectiveRank, getTriadContacts, evaluateTriadPlacement, chooseTriadAIMove };
})();

const FLAGS = Object.keys(TRIAD_RULES).filter((id) => id !== 'capture' && id !== 'combo');

test('with empty new fields 1,000 random boards give what they gave before voyages', () => {
  const random = createRng(20261225);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const cards = TRIAD_CARD_ORDER.filter((id) => !id.startsWith('voyage_test_'));
  const emptyFields = [
    {},
    { threads: {}, lowWins: false, nailed: null, nearSame: null },
    { threads: { player: {}, opponent: {} }, lowWins: undefined, nailed: undefined, nearSame: undefined },
    { threads: { player: { village_sparrow: [0, 0, 0, 0] }, opponent: {} }, lowWins: false, nailed: false, nearSame: false },
  ];
  const seen = { placements: 0, captures: 0, special: 0, moves: 0 };

  for (let round = 0; round < 1000; round++) {
    const oldRules = Object.fromEntries(FLAGS.map((flag) => [flag, random() < 0.5]));
    const rules = { ...oldRules, ...emptyFields[round % emptyFields.length] };
    const tiles = generateElementalBoard(oldRules.elemental, random);
    const laid = Math.floor(random() * 9);
    const board = Array(9).fill(null);
    for (let i = 0; i < laid; i++) {
      board[pick([...board.keys()].filter((cell) => !board[cell]))] = {
        cardId: pick(cards),
        owner: pick(['player', 'opponent']),
      };
    }

    assert.deepEqual(getActiveRules(rules), before.getActiveRules(oldRules));
    for (let i = 0; i < 36; i++) {
      const cell = i % 9;
      if (board[cell]) continue;
      const cardId = pick(cards);
      const owner = i % 2 === 0 ? 'player' : 'opponent';
      const args = [cell, cardId, owner];
      for (let side = 0; side < 4; side++) {
        assert.equal(getEffectiveRank(cardId, side, tiles[cell]), before.getEffectiveRank(cardId, side, tiles[cell]));
      }
      assert.deepEqual(getTriadContacts(board, ...args), before.getTriadContacts(board, ...args));
      const now = evaluateTriadPlacement(board, tiles, rules, ...args);
      assert.deepEqual(now, before.evaluateTriadPlacement(board, tiles, oldRules, ...args));
      seen.placements++;
      seen.captures += now.flippedCells.length;
      seen.special += now.triggers.filter(({ kind }) => kind !== 'BASIC').length;
    }

    // The opponent thinks the same thoughts with the same dice, and throws them equally often.
    const open = board.filter((cell) => !cell).length;
    const aiHand = Array.from({ length: Math.ceil(open / 2) }, () => pick(cards));
    const playerHand = Array.from({ length: Math.floor(open / 2) }, () => pick(cards));
    const difficulty = 1 + (round % 4);
    const seed = 1 + round;
    const [diceNow, diceBefore] = [createRng(seed), createRng(seed)];
    assert.deepEqual(
      chooseTriadAIMove(board, tiles, rules, aiHand, difficulty, { playerHand, random: diceNow }),
      before.chooseTriadAIMove(board, tiles, oldRules, aiHand, difficulty, { playerHand, random: diceBefore })
    );
    assert.equal(diceNow(), diceBefore());
    seen.moves++;
  }
  assert.ok(seen.placements > 15000 && seen.captures > 3000 && seen.special > 300, JSON.stringify(seen));
});

test('no table of the campaign has a rule of the tale', () => {
  for (const { id, rules } of TRIAD_CHALLENGERS) {
    assert.ok(Object.keys(TALE_RULES).every((rule) => rules[rule] === undefined), id);
  }
  assert.ok(Object.keys(TALE_RULES).every((rule) => !TRIAD_RULES[rule]), 'the rule book of the hall stays as it is');
});

// =========================================================================
// EMBROIDERY
// =========================================================================

test('embroidery raises the numbers a card shows, never above A', () => {
  const uneven = card(9, 2, 5, 10);
  assert.deepEqual(getShownRanks(uneven), [9, 2, 5, 10]);
  assert.deepEqual(getShownRanks(uneven, [3, 1, 0, 2]), [10, 3, 5, 10]);
  assert.deepEqual(TRIAD_CARDS[uneven].ranks, [9, 2, 5, 10], 'the card itself stays as printed');
  assert.equal(getEffectiveRank(uneven, 1, null, [3, 1, 0, 2]), 3);
  assert.equal(getEffectiveRank(uneven, 1, 'earth', [3, 1, 0, 2]), 4);
  assert.equal(getEffectiveRank(uneven, 0, 'fire', [3, 1, 0, 2]), 9, 'an A on a wrong tile is a 9, embroidered or not');
});

test('an embroidered card wins with its thread and keeps it when it is turned', () => {
  const rules = sewn(FIVES, [2, 0, 0, 0]);
  assert.deepEqual(lay({ 1: theirs(SIXES) }, {}, 4, FIVES).flippedCells, []);
  const won = lay({ 1: theirs(SIXES), 5: theirs(SIXES) }, rules, 4, FIVES);
  assert.deepEqual(won.flippedCells, [1], 'only the raised side is stronger');
  assert.deepEqual(won.nextBoard[4], mine(FIVES, { thread: [2, 0, 0, 0] }));
  assert.deepEqual(won.nextBoard[1], mine(SIXES), 'other cards get nothing');

  const eights = card(8, 8, 8, 8);
  const lost = evaluateTriadPlacement(won.nextBoard, PLAIN, rules, 3, eights, 'opponent');
  assert.deepEqual(lost.nextBoard[4], theirs(FIVES, { thread: [2, 0, 0, 0] }));
  const sevens = card(7, 7, 7, 7);
  const from = (cell) => evaluateTriadPlacement(boardOf({ 4: lost.nextBoard[4] }), PLAIN, rules, cell, SIXES, 'player');
  assert.deepEqual(from(1).flippedCells, [], 'the thread now guards the card for the other side');
  assert.deepEqual(from(7).flippedCells, [4]);
  assert.deepEqual(lay({ 4: lost.nextBoard[4] }, rules, 1, sevens).flippedCells, [], '7 against 5 and 2');
});

test('embroidery belongs to one hand: the same card across the table is plain', () => {
  const rules = sewn(FIVES, [3, 3, 3, 3]);
  assert.deepEqual(getTriadThread(rules, 'player', FIVES), [3, 3, 3, 3]);
  assert.equal(getTriadThread(rules, 'opponent', FIVES), null);
  assert.equal(getTriadThread({}, 'player', FIVES), null);
  assert.deepEqual(lay({}, rules, 0, FIVES, { owner: 'opponent' }).nextBoard[0], theirs(FIVES));
});

test('Same, Plus and Combo read the numbers with their thread', () => {
  const pair = { 1: theirs(card(9, 9, 7, 9)), 3: theirs(card(9, 7, 9, 9)) };
  const twos = [2, 2, 2, 2];
  const [contact] = getTriadContacts(boardOf(pair), 4, FIVES, 'player', twos);
  assert.deepEqual(contact, { cell: 1, side: 0, rival: true, mine: 7, theirs: 7, sum: 14 });
  assert.equal(lay(pair, { same: true, ...sewn(FIVES, twos) }, 4, FIVES).triggers[0].kind, 'SAME');
  assert.deepEqual(lay(pair, { same: true }, 4, FIVES).triggers, []);

  const uneven = { 1: theirs(card(9, 9, 6, 9)), 3: theirs(card(9, 8, 9, 9)) }; // 5 + 6, and 5 + 8 without the thread
  assert.equal(lay(uneven, { plus: true, ...sewn(FIVES, [2, 0, 0, 0]) }, 4, FIVES).triggers[0].kind, 'PLUS');
  assert.deepEqual(lay(uneven, { plus: true }, 4, FIVES).triggers, []);

  const chain = { ...pair, 0: theirs(SIXES) }; // cell 1 meets it with a 3 that is embroidered to 7
  chain[1] = theirs(card(9, 9, 7, 3), { thread: [0, 0, 0, 4] });
  const combo = lay(chain, { same: true, ...sewn(FIVES, twos) }, 4, FIVES);
  assert.ok(combo.triggers.some(({ kind, from, cells }) => kind === 'COMBO' && from === 1 && cells.includes(0)));
});

test('six fires make a Terrace Sparrow that beats a queen', () => {
  const rules = sewn('village_sparrow', [6, 6, 6, 6]);
  assert.deepEqual(getShownRanks('village_sparrow', [6, 6, 6, 6]), [9, 8, 8, 9]);
  const wins = [1, 3, 5, 7].filter(
    (cell) => lay({ [cell]: theirs('sky_queen_card') }, rules, 4, 'village_sparrow').flippedCells.length > 0
  );
  assert.ok(wins.length > 0, 'from at least one side');
  assert.deepEqual(lay({ 1: theirs('sky_queen_card') }, {}, 4, 'village_sparrow').flippedCells, []);
});

// =========================================================================
// THE NAILED CARD, NEARLY THE SAME, UPSIDE DOWN
// =========================================================================

test('the card you lay in the middle is nailed down, and only that one', () => {
  const rules = { nailed: 'player' };
  const nines = card(9, 9, 9, 9);
  const board = lay({}, rules, 4, FIVES).nextBoard;
  assert.deepEqual(board[4], mine(FIVES, { nailed: true }));
  assert.deepEqual(evaluateTriadPlacement(board, PLAIN, rules, 1, nines, 'opponent').flippedCells, []);
  assert.deepEqual(lay({}, rules, 0, FIVES).nextBoard[0], mine(FIVES), 'not beside the middle');
  assert.deepEqual(lay({}, rules, 4, FIVES, { owner: 'opponent' }).nextBoard[4], theirs(FIVES), 'not for the rival');
});

test('neither Same, Plus nor Combo turns a nailed card, but it still counts for them', () => {
  const nailedFives = mine(FIVES, { nailed: true });
  const other = mine(card(5, 9, 9, 9));
  const same = evaluateTriadPlacement(boardOf({ 4: nailedFives, 2: mine(card(9, 9, 9, 5)) }), PLAIN, { same: true }, 1, FIVES, 'opponent');
  assert.deepEqual(same.triggers[0], { kind: 'SAME', from: 1, cells: [2], sides: [1, 2] });
  const plus = evaluateTriadPlacement(boardOf({ 4: nailedFives, 8: other }), PLAIN, { plus: true }, 5, FIVES, 'opponent');
  assert.deepEqual(plus.triggers[0], { kind: 'PLUS', from: 5, cells: [8], sides: [2, 3] });
  const alone = evaluateTriadPlacement(boardOf({ 4: nailedFives, 2: theirs(card(9, 9, 9, 5)) }), PLAIN, { same: true }, 1, FIVES, 'opponent');
  assert.deepEqual(alone.triggers, [], 'a nailed card and one of your own win nothing');

  const chain = boardOf({ 4: nailedFives, 1: mine(card(9, 9, 9, 6)), 3: mine(card(6, 9, 9, 9)) });
  const combo = evaluateTriadPlacement(chain, PLAIN, { same: true }, 0, SIXES, 'opponent');
  assert.deepEqual(combo.triggers.map(({ kind }) => kind), ['SAME'], 'the 9s of the turned cards stop at the nail');
  assert.equal(combo.nextBoard[4].owner, 'player');
});

test('nearly the same is enough for the one it helps', () => {
  const near = { 1: theirs(card(9, 9, 6, 9)), 3: theirs(card(9, 6, 9, 9)) };
  const rules = { same: true, nearSame: 'player' };
  assert.deepEqual(lay(near, rules, 4, FIVES).triggers, [{ kind: 'SAME', from: 4, cells: [1, 3], sides: [0, 3] }]);
  assert.deepEqual(lay(near, { same: true }, 4, FIVES).triggers, []);
  const swapped = { 1: mine(near[1].cardId), 3: mine(near[3].cardId) };
  assert.deepEqual(lay(swapped, rules, 4, FIVES, { owner: 'opponent' }).triggers, [], 'the rival needs the exact number');
  const far = { 1: theirs(card(9, 9, 7, 9)), 3: near[3] };
  assert.deepEqual(lay(far, rules, 4, FIVES).triggers, [], 'two apart is too far');
  const rim = { 1: theirs(card(9, 9, 9, 6)) };
  assert.deepEqual(lay(rim, { ...rules, sameWall: true }, 0, card(9, 5, 1, 1)).triggers[0].sides, [1, 0], 'a 9 at the rim');
});

test('upside down the lower number wins, and the low tide turns it back', () => {
  const low = card(1, 1, 1, 1);
  assert.deepEqual(lay({ 1: theirs(FIVES) }, { lowWins: true }, 4, low).flippedCells, [1]);
  assert.deepEqual(lay({ 1: theirs(FIVES) }, { lowWins: true }, 4, SIXES).flippedCells, []);
  assert.deepEqual(lay({ 1: theirs(FIVES) }, { lowWins: true }, 4, FIVES).flippedCells, []);

  const lowTide = boardOf({ 0: mine(FIVES), 1: theirs(FIVES), 2: mine(FIVES) });
  const both = { lowWins: true, tide: true };
  assert.equal(doesLowerWin(boardOf({}), both), true);
  assert.equal(doesLowerWin(lowTide, both), false);
  assert.equal(doesLowerWin(lowTide, { tide: true }), true);
  assert.equal(doesLowerWin(lowTide, {}), false);
  assert.deepEqual(evaluateTriadPlacement(lowTide, PLAIN, both, 4, SIXES, 'player').flippedCells, [1]);
  assert.deepEqual(evaluateTriadPlacement(lowTide, PLAIN, both, 4, low, 'player').flippedCells, []);
});

// =========================================================================
// THE OPPONENT AND THE RULE BOOK
// =========================================================================

test('an opponent who forgets rules still sees thread, nail and an upside-down table', () => {
  const forgetful = () => 0.999; // no sense for rules, no attention, and every whim is alike
  const choose = (cells, rules, hand) =>
    chooseTriadAIMove(boardOf(cells), PLAIN, rules, hand, 1, { random: forgetful });
  const low = card(1, 1, 1, 1);
  const tens = card(10, 10, 10, 10);
  // All cells but 1 and 7 are taken. In cell 1 four fives of the player wait, in cell 7 only cards of the opponent.
  const cells = { 0: mine(FIVES), 2: mine(FIVES), 4: mine(FIVES), 3: mine(FIVES), 5: mine(FIVES), 6: theirs(FIVES), 8: theirs(FIVES) };
  assert.equal(choose(cells, {}, [low, tens]).cardId, tens);
  assert.equal(choose(cells, { lowWins: true }, [low, tens]).cardId, low);
  assert.equal(choose(cells, sewn(low, [9, 9, 9, 9], 'opponent'), [FIVES, low]).cardId, low);

  const nailed = { ...cells, 0: theirs(FIVES), 2: theirs(FIVES), 4: mine(FIVES, { nailed: true }), 6: mine(FIVES) };
  assert.equal(choose(nailed, { nailed: 'player' }, [tens]).cellIdx, 7, 'nothing can be won beside the nail');
});

test('an opponent turns the embroidered side of a card toward the open cells', () => {
  const choose = (rules) => chooseTriadAIMove(boardOf({}), PLAIN, rules, [FIVES], 4, { random: () => 0.5 }).cellIdx;
  assert.equal(choose({}), 0, 'a card with four equal sides feels at home in the first corner');
  assert.equal(choose(sewn(FIVES, [5, 0, 0, 0], 'opponent')), 6, 'with a strong top it goes to the bottom');
  assert.equal(choose({ lowWins: true, ...sewn(FIVES, [5, 0, 0, 0], 'opponent') }), 1, 'upside down it hides that top at the rim');
});

test('the same dice give the same match, whatever the rules', () => {
  const rules = {
    same: true, plus: true, tide: true, lowWins: true, nailed: 'player', nearSame: 'player',
    ...sewn('cloud_koi', [1, 1, 1, 1]),
  };
  const play = (seed) => {
    const random = createRng(seed);
    const hands = {
      player: ['village_sparrow', 'cloud_koi', 'haribon', 'sky_poacher', 'wood_buckler'],
      opponent: [...TRIAD_CHALLENGERS[3].deck],
    };
    const moves = [];
    let board = Array(9).fill(null);
    for (let turn = 0; board.includes(null); turn++) {
      const owner = turn % 2 === 0 ? 'opponent' : 'player';
      const move =
        owner === 'player'
          ? { handIdx: 0, cardId: hands.player[0], cellIdx: board.indexOf(null) }
          : chooseTriadAIMove(board, PLAIN, rules, hands.opponent, 3, { playerHand: hands.player, random });
      board = evaluateTriadPlacement(board, PLAIN, rules, move.cellIdx, move.cardId, owner).nextBoard;
      hands[owner].splice(move.handIdx, 1);
      moves.push(move);
    }
    return { moves, board };
  };
  assert.deepEqual(play(5), play(5));
  assert.equal(play(5).board.filter((cell) => cell.nailed).length <= 1, true);
});

test('every rule of the tale is explained the way it works at this table', () => {
  const ids = (rules) => getTableRules(rules).map(({ id }) => id);
  assert.deepEqual(ids({}), ['capture']);
  assert.deepEqual(ids({ same: true, nearSame: 'player', nailed: 'player', ...sewn(FIVES, [1, 0, 0, 0]) }), [
    'capture', 'same', 'combo', 'nearSame', 'nailed', 'threads',
  ]);
  assert.deepEqual(ids({ lowWins: true, tide: true }), ['lowWins', 'tide'], 'it takes the place of the usual capture');
  assert.deepEqual(ids({ threads: { player: { [FIVES]: [0, 0, 0, 0] } } }), ['capture'], 'no thread, no word about it');

  const text = (rules, id) => getTableRules(rules).find((rule) => rule.id === id).text;
  assert.match(text({ tide: true }, 'tide'), /the water falls, and for the next two the lower number wins/);
  assert.match(text({ tide: true, lowWins: true }, 'tide'), /the water falls, and for the next two the higher number wins/);
  assert.match(text({ nailed: 'player' }, 'nailed'), /you lay/);
  assert.match(text({ nailed: 'opponent' }, 'nailed'), /your rival lays/);

  const source = fs.readFileSync(new URL('../src/triadUI.js', import.meta.url), 'utf8');
  const pictures = source.slice(source.indexOf('const RULE_PICTURES'), source.indexOf('const EDGE_SPOTS'));
  for (const [id, rule] of Object.entries(TALE_RULES)) {
    assert.equal(rule.id, id);
    assert.ok(rule.label && rule.text.length > 20);
    assert.doesNotMatch(`${rule.text}${rule.rivalText ?? ''}`, /['"]/, 'typographic quotes only');
    assert.match(pictures, new RegExp(`\\n  ${id}: \\{`), `${id} has a picture in the rule book`);
  }
});

// =========================================================================
// A GUEST MATCH
// =========================================================================

/** A table without a page: whatever would draw or listen does nothing, and touching the campaign fails the test. */
function sitDown(options = {}) {
  const inert = [];
  const forbidden = new Proxy({}, {
    get: (_, key) => assert.fail(`a guest match reads campaign.${String(key)}`),
    set: (_, key) => assert.fail(`a guest match writes campaign.${String(key)}`),
  });
  const ui = {
    game: { campaign: forbidden },
    setScreensInert: (value) => inert.push(value),
    confirm: async () => ui.answer,
    answer: false,
  };
  const triad = new TriadController(ui);
  for (const step of ['renderMatch', 'bindPageEvents', 'openMatch', 'presentPlacement']) triad[step] = () => {};
  const host = { emptied: 0, replaceChildren() { this.emptied++; } };
  const results = [];
  triad.container = 'the hall';
  triad.startGuestMatch({
    challenger: { name: 'A Bored Ghost', spriteKey: 'vesper' },
    hand: ['village_sparrow', 'cloud_koi', 'haribon', 'sky_poacher', 'wood_buckler'],
    deck: ['militia_spear', 'terrace_hound', 'lantern_moth', 'haribon', 'dusk_owl'],
    host,
    onExit: (result) => results.push(result),
    ...options,
  });
  return { triad, ui, host, results, inert };
}

/** Lays the cards of both sides from left to right. */
function playToTheEnd(triad) {
  while (!triad.match.finished) {
    const { board, turn } = triad.match;
    triad.playCardAt(turn, 0, board.indexOf(null));
  }
}

test('a guest match runs from the first card to the last without the campaign', () => {
  const written = [];
  const { triad, host, results } = sitDown({ onResult: (result) => written.push(result) });
  assert.equal(triad.container, host);
  playToTheEnd(triad);
  const { outcome, scores, rewardSummary, captures, lastLaid } = triad.match;
  assert.equal(scores.player + scores.opponent, 10);
  assert.equal(rewardSummary, null);
  assert.equal(results.length, 0, 'the result stays on the table until the player goes');
  assert.deepEqual(written, [{ outcome, scores, captures, lastLaid }], 'but it is written down at once');
  triad.closeMatch();
  assert.deepEqual(results, [{ outcome, quit: false, scores, captures, lastLaid }]);
  assert.equal(Object.keys(lastLaid).length, 2);
  assert.equal(triad.match, null);
  assert.equal(triad.container, 'the hall');
  assert.equal(host.emptied, 1);
});

test('a guest match remembers which card has turned which', () => {
  const { triad } = sitDown({ starter: 'opponent' });
  triad.playCardAt('opponent', 0, 4);
  assert.deepEqual(triad.match.captures, []);
  triad.playCardAt('player', 2, 1); // the 3 below Haribon against the 2 on top of the watchman
  assert.deepEqual(triad.match.captures, [{ owner: 'player', by: 'haribon', card: 'militia_spear' }]);
  assert.deepEqual(triad.match.lastLaid, { opponent: 'militia_spear', player: 'haribon' });
});

test('leaving a guest match is asked for once and counts as lost', async () => {
  const { triad, ui, results } = sitDown();
  assert.equal(await triad.confirmLeave(), false);
  ui.answer = true;
  assert.equal(await triad.confirmLeave(), true);
  triad.closeMatch();
  assert.deepEqual(results, [{ outcome: 'lose', quit: true, scores: null, captures: [], lastLaid: {} }]);
  triad.closeMatch();
  assert.equal(results.length, 1, 'and is told once');

  const { triad: done, ui: silent } = sitDown();
  silent.confirm = () => assert.fail('nobody asks after the last card');
  playToTheEnd(done);
  assert.equal(await done.confirmLeave(), true);
});

test('another screen can clear a guest match away without a result', () => {
  const { triad, results, host } = sitDown();
  assert.equal(triad.leaveMatch().isGuest, true);
  assert.deepEqual([results.length, host.emptied, triad.match], [0, 1, null]);
});

test('the dice of the caller decide who begins, the board and nothing else is drawn', () => {
  const deal = (seed, more) => {
    const { match } = sitDown({ random: createRng(seed), rules: { elemental: true }, ...more }).triad;
    return { starter: match.starter, tileElements: match.tileElements };
  };
  assert.deepEqual(deal(3), deal(3));
  const seeds = Array.from({ length: 40 }, (_, i) => deal(i * 7919 + 1));
  assert.equal(new Set(seeds.map(({ starter }) => starter)).size, 2);
  assert.ok(new Set(seeds.map(({ tileElements }) => tileElements.join())).size > 30);
  assert.ok(seeds.every(({ tileElements }) => tileElements.filter((tile) => ELEMENTS[tile]).length === 3));

  const given = { starter: 'opponent', tileElements: [null, 'wind', null, null, null, null, null, null, 'fire'] };
  const dice = () => assert.fail('nothing is left to draw');
  assert.deepEqual(deal(1, { ...given, random: dice }), given);
});

test('a guest match keeps the rules it was given and leaves the hands of the caller alone', () => {
  const hand = ['village_sparrow', 'cloud_koi', 'haribon', 'sky_poacher', 'wood_buckler'];
  const rules = { nailed: 'player', ...sewn('village_sparrow', [2, 2, 2, 2]) };
  const { triad } = sitDown({ hand, rules, starter: 'player' });
  triad.playCardAt('player', 0, 4);
  assert.deepEqual(triad.match.board[4], mine('village_sparrow', { thread: [2, 2, 2, 2], nailed: true }));
  assert.equal(hand.length, 5);
  assert.throws(() => sitDown({ hand: hand.slice(1) }), /five known cards/);
  assert.throws(() => sitDown({ deck: [...hand.slice(1), 'no_such_card'] }), /five known cards/);
});
