import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ELEMENTS,
  TRIAD_CARDS,
  TRIAD_RULES,
  computeTriadScores,
  countCardsToTide,
  evaluateTriadPlacement,
  formatRank,
  generateElementalBoard,
  getActiveRules,
  getEffectiveRank,
  getSuddenDeathHands,
  isLowTide,
  settleTriadBoard,
} from '../src/data/triad.js';

// The engine reads ranks and elements from TRIAD_CARDS and nothing else, so the tests deal cards of their own.
function card(top, right, bottom, left, element = 'earth') {
  const id = `test_${top}_${right}_${bottom}_${left}_${element}`;
  TRIAD_CARDS[id] = { id, ranks: [top, right, bottom, left], element };
  return id;
}

const mine = (cardId) => ({ cardId, owner: 'player' });
const theirs = (cardId) => ({ cardId, owner: 'opponent' });
const boardOf = (cells) => Array.from({ length: 9 }, (_, i) => cells[i] ?? null);
const lay = (cells, rules, cell, cardId, tiles) =>
  evaluateTriadPlacement(boardOf(cells), tiles ?? Array(9).fill(null), rules, cell, cardId, 'player');
const kinds = (result) => result.triggers.map((t) => t.kind);

const LOW = card(1, 1, 1, 1);
const FIVES = card(5, 5, 5, 5);

const createRng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test('a higher number takes the card it touches, an equal one does not', () => {
  const won = lay({ 1: theirs(FIVES) }, {}, 4, card(6, 1, 1, 1));
  assert.deepEqual(won.flippedCells, [1]);
  assert.equal(won.nextBoard[1].owner, 'player');
  assert.deepEqual(won.triggers, [{ kind: 'BASIC', from: 4, cells: [1] }]);
  assert.deepEqual(lay({ 1: theirs(FIVES) }, {}, 4, FIVES).flippedCells, []);
  assert.deepEqual(lay({ 1: mine(LOW) }, {}, 4, FIVES).flippedCells, [], 'your own cards never flip');
});

test('every side meets the side that faces it', () => {
  const guard = { 1: card(9, 9, 4, 9), 5: card(9, 9, 9, 4), 7: card(4, 9, 9, 9), 3: card(9, 4, 9, 9) };
  const cells = Object.fromEntries(Object.entries(guard).map(([cell, id]) => [cell, theirs(id)]));
  assert.deepEqual(lay(cells, {}, 4, FIVES).flippedCells.sort(), [1, 3, 5, 7]);
});

test('cards on opposite rims never touch', () => {
  assert.deepEqual(lay({ 3: theirs(LOW) }, {}, 2, FIVES).flippedCells, []);
  assert.deepEqual(lay({ 6: theirs(LOW) }, {}, 0, FIVES).flippedCells, []);
});

test('the given board stays untouched', () => {
  const board = boardOf({ 1: theirs(LOW), 3: theirs(FIVES) });
  const before = structuredClone(board);
  evaluateTriadPlacement(board, Array(9).fill(null), { same: true, plus: true }, 4, FIVES, 'player');
  assert.deepEqual(board, before);
});

test('Same needs two matching sides and takes the rival cards among them', () => {
  const pair = { 1: theirs(card(9, 9, 5, 9)), 3: theirs(card(9, 5, 9, 9)) };
  const both = lay(pair, { same: true }, 4, FIVES);
  assert.deepEqual(both.triggers, [{ kind: 'SAME', from: 4, cells: [1, 3], sides: [0, 3] }]);
  assert.deepEqual(lay(pair, {}, 4, FIVES).flippedCells, [], 'without the rule nothing happens');
  assert.deepEqual(lay({ 1: pair[1] }, { same: true }, 4, FIVES).flippedCells, [], 'one match is not enough');
});

test('your own card counts toward Same, but a pair of your own cards wins nothing', () => {
  const helper = mine(card(9, 9, 5, 9));
  assert.deepEqual(lay({ 1: helper, 3: theirs(card(9, 5, 9, 9)) }, { same: true }, 4, FIVES).flippedCells, [3]);
  assert.deepEqual(lay({ 1: helper, 3: mine(card(9, 5, 9, 9)) }, { same: true }, 4, FIVES).triggers, []);
});

test('Plus takes rival cards whose touching pairs share a sum', () => {
  const laid = card(2, 1, 1, 4);
  const pair = { 1: theirs(card(9, 9, 7, 9)), 3: theirs(card(9, 5, 9, 9)) };
  assert.deepEqual(lay(pair, { plus: true }, 4, laid).triggers, [
    { kind: 'PLUS', from: 4, cells: [1, 3], sides: [0, 3] },
  ]);
  assert.deepEqual(lay(pair, { same: true }, 4, laid).flippedCells, []);
  assert.deepEqual(lay({ 1: mine(pair[1].cardId), 3: pair[3] }, { plus: true }, 4, laid).flippedCells, [3]);
});

test('two different sums can score Plus in one move', () => {
  const laid = card(1, 2, 3, 4);
  const cells = {
    1: theirs(card(9, 9, 8, 9)), // 1 + 8 = 9
    3: theirs(card(9, 5, 9, 9)), // 4 + 5 = 9
    5: theirs(card(9, 9, 9, 9)), // 2 + 9 = 11
    7: theirs(card(8, 9, 9, 9)), // 3 + 8 = 11
  };
  const [plus] = lay(cells, { plus: true }, 4, laid).triggers;
  assert.deepEqual([...plus.cells].sort(), [1, 3, 5, 7]);
  assert.deepEqual([...plus.sides].sort(), [0, 1, 2, 3]);
});

test('Combo carries on from cards won by Same or Plus, link after link', () => {
  // 4 wins 1 and 3 by Same; 1 beats 0 and 2 with its sides, 2 beats 5 below it.
  const cells = {
    1: theirs(card(9, 8, 5, 8)),
    3: theirs(card(1, 5, 1, 1)),
    0: theirs(card(1, 7, 7, 1)),
    2: theirs(card(1, 1, 6, 7)),
    5: theirs(card(5, 9, 9, 9)),
  };
  const result = lay(cells, { same: true }, 4, FIVES);
  assert.deepEqual(result.triggers, [
    { kind: 'SAME', from: 4, cells: [1, 3], sides: [0, 3] },
    { kind: 'COMBO', from: 1, cells: [2, 0] },
    { kind: 'COMBO', from: 2, cells: [5] },
  ]);
  assert.ok(result.nextBoard.filter(Boolean).every((cell) => cell.owner === 'player'));
});

test('a plain capture starts no Combo', () => {
  const cells = { 1: theirs(card(9, 9, 4, 9)), 2: theirs(LOW) };
  assert.deepEqual(lay(cells, { same: true, plus: true }, 4, FIVES).flippedCells, [1]);
});

test('Same, Plus, plain captures and Combo resolve in that order', () => {
  const laid = card(5, 5, 9, 5);
  const cells = {
    1: theirs(card(9, 9, 5, 9)), // Same with 3
    3: theirs(card(9, 5, 1, 9)),
    7: theirs(card(4, 9, 9, 9)), // plain capture, 9 beats 4
    5: mine(card(9, 9, 9, 5)), // a third equal side
    6: theirs(LOW),
    2: theirs(card(1, 1, 1, 8)), // Combo from 1
  };
  const result = lay(cells, { same: true, plus: true }, 4, laid);
  assert.deepEqual(kinds(result), ['SAME', 'BASIC', 'COMBO']);
  assert.deepEqual(result.flippedCells, [1, 3, 7, 2]);

  const sums = { 1: theirs(card(9, 9, 6, 9)), 3: theirs(card(9, 6, 9, 9)), 7: theirs(LOW) };
  const plusFirst = lay(sums, { plus: true }, 4, FIVES);
  assert.deepEqual(kinds(plusFirst), ['PLUS', 'BASIC']);
});

test('Elemental tiles shift plain captures and Combo, never Same or Plus', () => {
  const tiles = Array(9).fill(null);
  tiles[4] = 'fire';
  const flame = card(5, 5, 5, 5, 'fire');
  assert.equal(getEffectiveRank(flame, 0, 'fire'), 6);
  assert.equal(getEffectiveRank(FIVES, 0, 'fire'), 4);
  assert.deepEqual(lay({ 1: theirs(FIVES) }, { elemental: true }, 4, flame, tiles).flippedCells, [1]);
  assert.deepEqual(lay({ 1: theirs(card(1, 1, 4, 1)) }, { elemental: true }, 4, FIVES, tiles).flippedCells, []);

  const pair = { 1: theirs(card(9, 9, 5, 9)), 3: theirs(card(9, 5, 9, 9)) };
  assert.deepEqual(kinds(lay(pair, { same: true, elemental: true }, 4, FIVES, tiles)), ['SAME']);
  const sums = { 1: theirs(card(9, 9, 6, 9)), 3: theirs(card(9, 6, 9, 9)) };
  assert.deepEqual(kinds(lay(sums, { plus: true, elemental: true }, 4, FIVES, tiles)), ['PLUS']);
});

test('element tiles keep ranks between 1 and A', () => {
  assert.equal(getEffectiveRank(card(10, 1, 5, 5, 'wind'), 0, 'wind'), 10);
  assert.equal(getEffectiveRank(card(10, 1, 5, 5, 'wind'), 1, 'fire'), 1);
  assert.equal(formatRank(10), 'A');
  assert.equal(formatRank(9), '9');
});

test('Same Wall lets the rim stand in for an A', () => {
  const laid = card(10, 5, 1, 1);
  const cells = { 2: theirs(card(9, 9, 9, 5)) };
  const result = lay(cells, { same: true, sameWall: true }, 1, laid);
  assert.deepEqual(result.triggers, [{ kind: 'SAME', from: 1, cells: [2], sides: [1, 0] }]);
  assert.deepEqual(lay(cells, { same: true }, 1, laid).flippedCells, [], 'only with the rule');
  assert.deepEqual(lay(cells, { sameWall: true }, 1, laid).flippedCells, [], 'only on top of Same');
  assert.deepEqual(lay(cells, { same: true, sameWall: true }, 1, card(9, 5, 1, 1)).flippedCells, [], 'only for an A');
});

test('two walls without a matching card win nothing', () => {
  const corner = card(10, 2, 2, 10);
  assert.deepEqual(lay({ 1: theirs(FIVES) }, { same: true, sameWall: true }, 0, corner).triggers, []);
  assert.deepEqual(lay({ 1: mine(card(1, 1, 1, 2)) }, { same: true, sameWall: true }, 0, corner).triggers, []);
});

test('a card won through Same Wall goes on to Combo', () => {
  const cells = { 2: theirs(card(9, 9, 8, 5)), 5: theirs(card(7, 9, 9, 9)) };
  const result = lay(cells, { same: true, sameWall: true }, 1, card(10, 5, 1, 1));
  assert.deepEqual(kinds(result), ['SAME', 'COMBO']);
  assert.deepEqual(result.flippedCells, [2, 5]);
});

test('Fallen Ace lets the humblest numbers take an A, and nothing else', () => {
  const ace = theirs(card(9, 9, 10, 9));
  const nine = theirs(card(9, 9, 9, 9));
  for (const humble of [1, 2]) {
    assert.deepEqual(lay({ 1: ace }, { fallenAce: true }, 4, card(humble, 1, 1, 1)).flippedCells, [1]);
    assert.deepEqual(lay({ 1: nine }, { fallenAce: true }, 4, card(humble, 1, 1, 1)).flippedCells, []);
    assert.deepEqual(lay({ 1: ace }, {}, 4, card(humble, 1, 1, 1)).flippedCells, []);
  }
  assert.deepEqual(lay({ 1: ace }, { fallenAce: true }, 4, card(3, 1, 1, 1)).flippedCells, []);
  const proud = lay({ 1: theirs(LOW) }, { fallenAce: true }, 4, card(10, 1, 1, 1));
  assert.deepEqual(proud.flippedCells, [1], 'an A still wins');
});

test('Fallen Ace reads the numbers after the element tile', () => {
  const tiles = Array(9).fill(null);
  tiles[1] = 'fire';
  const ace = { 1: theirs(card(9, 9, 10, 9, 'earth')) };
  assert.deepEqual(lay(ace, { fallenAce: true }, 4, card(2, 1, 1, 1), tiles).flippedCells, [], 'the A is a 9 here');
  tiles[1] = 'earth';
  tiles[4] = 'fire';
  assert.deepEqual(lay(ace, { fallenAce: true }, 4, card(3, 1, 1, 1), tiles).flippedCells, [1], 'the 3 is a 2 here');
});

test('the water falls after three cards and is back after two more', () => {
  const boards = Array.from({ length: 9 }, (_, laid) =>
    boardOf(Object.fromEntries(Array.from({ length: laid }, (_unused, i) => [i, mine(FIVES)])))
  );
  const low = boards.map(isLowTide);
  assert.deepEqual(low, [false, false, false, true, true, false, false, false, false]);
  const byStarter = low.filter((_, laid) => laid % 2 === 0);
  const byRival = low.filter((_, laid) => laid % 2 === 1);
  assert.equal(byStarter.filter(Boolean).length, byRival.filter(Boolean).length, 'each side lays one card at low tide');
  assert.deepEqual(boards.map(countCardsToTide), [3, 2, 1, 2, 1, 0, 0, 0, 0]);
});

test('at low tide the lower number wins, and the third card still plays at high tide', () => {
  const tide = { tide: true };
  const strong = card(8, 8, 8, 8);
  const weak = card(2, 2, 2, 2);
  const three = { 1: theirs(FIVES), 6: mine(FIVES), 8: mine(FIVES) };
  assert.deepEqual(lay(three, tide, 4, strong).flippedCells, []);
  assert.deepEqual(lay(three, tide, 4, weak).flippedCells, [1]);
  assert.deepEqual(lay(three, {}, 4, weak).flippedCells, [], 'only under the rule');

  const two = { 1: theirs(FIVES), 6: mine(FIVES) };
  assert.deepEqual(lay(two, tide, 4, strong).flippedCells, [1]);
  assert.deepEqual(lay(two, tide, 4, weak).flippedCells, []);
});

test('the tide turns Combo around but leaves Same and Plus alone', () => {
  const cells = { 1: theirs(card(9, 3, 5, 9)), 3: theirs(card(9, 5, 9, 9)), 2: theirs(card(9, 9, 9, 6)) };
  const result = lay(cells, { same: true, tide: true }, 4, FIVES);
  assert.deepEqual(kinds(result), ['SAME', 'COMBO']);
  assert.deepEqual(result.flippedCells, [1, 3, 2], 'the 3 takes the 6 at low tide');
});

test('Fallen Ace turns around with the tide', () => {
  const rules = { tide: true, fallenAce: true };
  const cells = { 1: theirs(card(9, 9, 2, 9)), 6: mine(FIVES), 8: mine(FIVES) };
  assert.deepEqual(lay(cells, rules, 4, card(10, 1, 1, 1)).flippedCells, [1], 'at low tide an A is humble enough');
  assert.deepEqual(lay(cells, rules, 4, card(9, 1, 1, 1)).flippedCells, []);
});

// An independent reading of the rules, written without looking at the engine, to check every combination of flags.
function referee(board, tiles, rules, cell, cardId, owner) {
  const next = board.map((c) => (c ? { ...c } : null));
  next[cell] = { cardId, owner };
  const laid = board.filter(Boolean).length;
  const low = rules.tide && (laid === 3 || laid === 4);
  const [row, col] = [Math.floor(cell / 3), cell % 3];
  const at = (r, c) => (r < 0 || r > 2 || c < 0 || c > 2 ? 'wall' : r * 3 + c);
  const around = (r, c) => [
    { at: at(r - 1, c), me: 0, you: 2 },
    { at: at(r, c + 1), me: 1, you: 3 },
    { at: at(r + 1, c), me: 2, you: 0 },
    { at: at(r, c - 1), me: 3, you: 1 },
  ];
  const rank = (at, side) => {
    const c = TRIAD_CARDS[next[at].cardId];
    const shift = !tiles[at] ? 0 : tiles[at] === c.element ? 1 : -1;
    return Math.min(10, Math.max(1, c.ranks[side] + shift));
  };
  const wins = (a, d) => {
    if (low ? a < d : a > d) return true;
    if (!rules.fallenAce) return false;
    return low ? a === 10 && d <= 2 : a <= 2 && d === 10;
  };
  const special = new Set();
  const print = (at, side) => TRIAD_CARDS[next[at].cardId].ranks[side];
  const sides = around(row, col);
  const cards = sides.filter((s) => s.at !== 'wall' && next[s.at]);
  if (rules.same) {
    const equal = cards.filter((s) => print(cell, s.me) === print(s.at, s.you));
    const walls = sides.filter((s) => s.at === 'wall' && rules.sameWall && print(cell, s.me) === 10).length;
    if (equal.length + walls >= 2) for (const s of equal) if (next[s.at].owner !== owner) special.add(s.at);
  }
  if (rules.plus) {
    for (const a of cards) for (const b of cards) {
      if (a.at === b.at || print(cell, a.me) + print(a.at, a.you) !== print(cell, b.me) + print(b.at, b.you)) continue;
      for (const s of [a, b]) if (next[s.at].owner !== owner) special.add(s.at);
    }
  }
  const taken = new Set(special);
  for (const at of special) next[at].owner = owner;
  const spread = (from) => around(Math.floor(from / 3), from % 3).filter((s) =>
    s.at !== 'wall' && next[s.at] && next[s.at].owner !== owner && wins(rank(from, s.me), rank(s.at, s.you)));
  const direct = spread(cell).map((s) => s.at);
  for (const at of direct) next[at].owner = owner;
  direct.forEach((at) => taken.add(at));
  for (const from of special) for (const { at } of spread(from)) {
    next[at].owner = owner;
    taken.add(at);
    special.add(at);
  }
  return { next, taken: [...taken].sort() };
}

test('the engine agrees with an independent referee on every mix of rules', () => {
  const flags = ['same', 'plus', 'elemental', 'sameWall', 'fallenAce', 'tide'];
  const random = createRng(42);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const real = Object.keys(TRIAD_CARDS).filter((id) => !id.startsWith('test_'));
  const randomRanks = () => Array.from({ length: 4 }, () => pick([1, 2, 2, 3, 5, 9, 10, 10]));
  const wild = Array.from({ length: 40 }, () => card(...randomRanks()));
  const seen = new Set();
  for (let round = 0; round < 24000; round++) {
    const rules = Object.fromEntries(flags.map((flag, i) => [flag, Boolean((round >> i) & 1)]));
    const deck = round % 2 ? real : wild;
    const order = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => random() - 0.5);
    const board = Array(9).fill(null);
    const laid = Math.floor(random() * 9);
    for (let i = 0; i < laid; i++) board[order[i]] = { cardId: pick(deck), owner: pick(['player', 'opponent']) };
    const tiles = generateElementalBoard(rules.elemental, random);
    const owner = pick(['player', 'opponent']);
    const cardId = pick(deck);

    const result = evaluateTriadPlacement(board, tiles, rules, order[laid], cardId, owner);
    const expected = referee(board, tiles, rules, order[laid], cardId, owner);
    const scene = JSON.stringify({ board, tiles, rules, cell: order[laid], cardId, owner });
    assert.deepEqual(result.nextBoard, expected.next, scene);
    assert.deepEqual([...result.flippedCells].sort(), expected.taken, scene);
    assert.deepEqual(result.triggers.flatMap((t) => t.cells), result.flippedCells, 'triggers tell every capture once');
    result.triggers.forEach((t) => seen.add(t.kind));
  }
  assert.deepEqual([...seen].sort(), ['BASIC', 'COMBO', 'PLUS', 'SAME']);
});

test('the score counts cards on the board and in hand and always adds up to ten', () => {
  const full = Array.from({ length: 9 }, (_, i) => (i < 4 ? mine(LOW) : theirs(LOW)));
  assert.deepEqual(computeTriadScores(full, 1, 0), { player: 5, opponent: 5 });
  assert.deepEqual(computeTriadScores(Array(9).fill(null), 5, 5), { player: 5, opponent: 5 });
});

test('a draw stands unless Sudden Death can still replay it, three times at most', () => {
  const even = { player: 5, opponent: 5 };
  assert.equal(settleTriadBoard({ player: 6, opponent: 4 }, { suddenDeath: true }), 'win');
  assert.equal(settleTriadBoard({ player: 3, opponent: 7 }, { suddenDeath: true }), 'lose');
  assert.equal(settleTriadBoard(even, {}), 'draw');
  const settled = [0, 1, 2, 3].map((replays) => settleTriadBoard(even, { suddenDeath: true }, replays));
  assert.deepEqual(settled, ['replay', 'replay', 'replay', 'draw']);
});

test('in a Sudden Death replay each side plays the cards it holds', () => {
  const board = boardOf({
    0: mine('haribon'), 1: theirs('tala_card'), 2: mine('astrid_card'), 3: theirs('dusk_owl'), 4: mine('kaelen_card'),
    5: theirs('banaue_arch'), 6: mine('haribon'), 7: theirs('synod_mage'), 8: theirs('captain_varo'),
  });
  const hands = getSuddenDeathHands(board, ['lantern_moth'], []);
  assert.deepEqual(hands.playerHand.sort(), ['astrid_card', 'haribon', 'haribon', 'kaelen_card', 'lantern_moth']);
  assert.deepEqual(hands.opponentHand.sort(), ['banaue_arch', 'captain_varo', 'dusk_owl', 'synod_mage', 'tala_card']);
});

test('an elemental board has three tiles with real elements, a plain one none', () => {
  assert.ok(generateElementalBoard(false).every((tile) => tile === null));
  for (let i = 0; i < 200; i++) {
    const tiles = generateElementalBoard(true).filter(Boolean);
    assert.equal(tiles.length, 3);
    assert.ok(tiles.every((tile) => ELEMENTS[tile]));
  }
});

test('active rules come with a name and an explanation, and Combo follows Same and Plus', () => {
  const ids = (rules) => getActiveRules(rules).map((rule) => rule.id);
  assert.deepEqual(ids({}), []);
  assert.deepEqual(ids({ elemental: true }), ['elemental']);
  assert.deepEqual(ids({ same: true }), ['same', 'combo']);
  assert.deepEqual(ids({ plus: true, tide: true, suddenDeath: true }), ['plus', 'combo', 'tide', 'suddenDeath']);
  for (const [id, rule] of Object.entries(TRIAD_RULES)) {
    assert.equal(rule.id, id);
    assert.ok(rule.label && rule.text.length > 20);
  }
});
