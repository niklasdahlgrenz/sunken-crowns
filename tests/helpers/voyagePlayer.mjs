// People who tell a voyage in Node, from the first keepsake to the end: with the real chart, the real battles, cards and shops,
// only without pictures. For measuring how hard the mode is (tools/measure-voyages.mjs, tests/voyage-balance.test.mjs).
//
// Foes are always led by the planner of the game. How the heroes are led depends on who plays:
//   newcomer   strikes as hard as possible at once and thinks of nothing else; no pouch, no orders, everything else by chance
//   plain      somebody who has played three chapters: fights like the planner, minds the goal, opens the pouch, calls an order
//              when it is ready, and picks what looks good
//   keen       knows what things are worth, likes foes with names, and uses every point of Valor
// None of them plans around keepsakes. A person who finds a combination does better than any of them.

import { planEnemyTurn } from '../../src/battle/ai.js';
import {
  computeCombatOutcome, computeReachable, explorePaths, getDistance, getMoveRange, getUnitAt, getUsableSkills, getValorOrder, isInRange,
  tileKey,
} from '../../src/battle/rules.js';
import {
  chooseTriadAIMove, computeTriadScores, evaluateTriadPlacement, settleTriadBoard,
} from '../../src/data/triad.js';
import { KEEPSAKES } from '../../src/data/voyage/keepsakes.js';
import { LAID_CARDS } from '../../src/data/voyage/laidCards.js';
import { countAwake, getLayLimit, hasKeepsake, listHand, suggestDuelHand } from '../../src/voyage/cargo.js';
import { canBond, suggestParty } from '../../src/voyage/crew.js';
import { listDuelDeeds, setDuelTable, setFalconerTable } from '../../src/voyage/duels.js';
import { VoyageLedger } from '../../src/voyage/ledger.js';
import { createDice, pickOne, shuffle } from '../../src/voyage/random.js';
import { listNextStops } from '../../src/voyage/route.js';
import {
  answerEvent, beginBattle, buy, canLeave, choose, leaveStop, listGoods, restAtFire, sailTo, settleDuel, startRun,
} from '../../src/voyage/run.js';
import { describeEvent } from '../../src/voyage/telling.js';
import { playVoyageBattle } from './voyageBattle.mjs';

const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);
const pickBest = (list, rate) => list.map((entry) => [rate(entry), entry]).reduce((best, pair) => (pair[0] > best[0] ? pair : best))[1];
const getHealth = (run) => sum(run.crew.map((id) => run.vitals[id].hp)) / run.crew.length;

// ---------------------------------------------------------------------------
// In battle
// ---------------------------------------------------------------------------
const listHeroes = (units) => units.filter((u) => u.alive && u.heroId);
const share = ({ hp, stats }) => hp / stats.maxHp;

/** Where the unit can end its walk, as paths from where it stands. */
const listWalks = ({ grid, units }, unit) => [[{ gx: unit.gx, gz: unit.gz }], ...computeReachable(grid, units, unit).values()];

/** The hardest blow that can be struck at once, whatever comes of it. */
function strikeHard(battle, unit) {
  const { grid, units } = battle;
  const foes = units.filter((u) => u.alive && u.team === 'enemy');
  let best = null;
  for (const path of listWalks(battle, unit)) {
    const there = { ...unit, ...path.at(-1) };
    const cast = units.map((u) => (u === unit ? there : u));
    for (const skill of getUsableSkills(unit, grid).filter(({ target }) => target === 'enemy')) {
      for (const foe of foes.filter(({ gx, gz }) => isInRange(there, skill, gx, gz, grid))) {
        const worth = Math.min(foe.hp, computeCombatOutcome(grid, cast, there, skill, foe).amount) - path.length * 0.1;
        if (!best || worth > best.worth) best = { worth, path, skill, tx: foe.gx, tz: foe.gz };
      }
    }
  }
  return best;
}

/** The planner's turn from a tile the unit walks to first. */
function planFrom({ grid, units }, unit, path) {
  const rooted = { ...unit, ...path.at(-1), stats: { ...unit.stats, mov: 0 } };
  const plan = planEnemyTurn({ grid, units: units.map((u) => (u === unit ? rooted : u)), unit: rooted });
  return { ...plan, path: [...path, ...(plan?.path.slice(1) ?? [])] };
}

/** What the goal asks for, if it can be done now: a chest, or the bell. */
function reachForGoal(battle, unit) {
  const { grid, units } = battle;
  const { goal } = grid.tale;
  if (!unit.heroId || !['chests', 'reach'].includes(goal.kind)) return null;
  const wanted = goal.kind === 'reach' ? [goal] : grid.objects.filter(({ kind, intact }) => kind === 'chest' && intact);
  const isWanted = (tile) => wanted.some(({ gx, gz }) => gx === tile.gx && gz === tile.gz);
  const path = listWalks(battle, unit).find((way) => isWanted(way.at(-1)));
  if (path) return goal.kind === 'reach' ? { path } : planFrom(battle, unit, path);
  return { otherwise: () => walkTowards({ grid, units }, unit, wanted.filter((tile) => !getUnitAt(units, tile.gx, tile.gz))) };
}

/** As far as the legs carry on the way to the nearest of some tiles. */
function walkTowards({ grid, units }, unit, tiles) {
  const ways = explorePaths(grid, units, unit);
  const [nearest] = tiles.map(({ gx, gz }) => ways.get(tileKey(gx, gz))).filter(Boolean).sort((a, b) => a.length - b.length);
  if (!nearest) return null;
  let path = nearest.slice(0, getMoveRange(unit, grid) + 1);
  while (path.length > 1 && getUnitAt(units, path.at(-1).gx, path.at(-1).gz)) path = path.slice(0, -1);
  return { path };
}

const REMEDIES = ['starlight_elixir', 'healing_draught', 'gale_draught', 'remedy_herb'];

/** Something from the pouch for whoever needs it most and can be reached. */
function openPouch(battle, unit, least) {
  const { ledger, units } = battle;
  const { supplies } = ledger.run;
  const giveFrom = (range, { gx, gz }, item) => {
    const path = listWalks(battle, unit).find((way) => getDistance(way.at(-1), { gx, gz }) <= range && !(way.length > 1 && gx === unit.gx && gz === unit.gz));
    return path ? { path, item, tx: gx, tz: gz } : null;
  };
  const fallen = units.find((u) => u.heroId && !u.alive && !getUnitAt(units, u.gx, u.gz));
  if (fallen && supplies.phoenix_feather > 0) {
    const plan = giveFrom(2, fallen, 'phoenix_feather');
    if (plan) return plan;
  }
  const item = REMEDIES.find((id) => supplies[id] > 0);
  const [weakest] = listHeroes(units).filter((u) => share(u) < least).sort((a, b) => share(a) - share(b));
  return item && weakest ? giveFrom(1, weakest, item) : null;
}

/** The planner goes for the one with the hat as if he taunted. */
function planWithGoal({ grid, units }, unit) {
  const marked = units.find((u) => u.alive && u.id === grid.tale.goal.unitId);
  if (!marked || marked.statuses.taunt > 0) return planEnemyTurn({ grid, units, unit });
  marked.statuses.taunt = 1;
  const plan = planEnemyTurn({ grid, units, unit });
  marked.statuses.taunt = 0;
  return plan;
}

function planSoundly(battle, unit, least) {
  if (unit.heroId) {
    const remedy = openPouch(battle, unit, least);
    if (remedy) return remedy;
  }
  const goal = reachForGoal(battle, unit);
  if (goal?.path) return goal;
  const plan = planWithGoal(battle, unit);
  return plan?.skill ? plan : goal?.otherwise() ?? plan;
}

function chooseOrderSoundly({ grid, units, valor }, { usesSecondWind }) {
  const canGive = (id) => valor >= getValorOrder(id, grid).cost;
  const heroes = listHeroes(units);
  const hurt = heroes.filter((u) => share(u) < 0.55).length;
  if (canGive('formation_rally') && hurt >= Math.min(2, heroes.length)) return 'formation_rally';
  if (canGive('sovereign_union') && units.filter((u) => u.alive && u.team === 'enemy').length >= 2) return 'sovereign_union';
  return usesSecondWind && valor >= 80 && hurt === 0 ? 'second_wind' : null;
}

// ---------------------------------------------------------------------------
// At the card table
// ---------------------------------------------------------------------------
const swapSides = ({ player, opponent } = {}) => ({ player: opponent, opponent: player });
const swapOwner = { player: 'opponent', opponent: 'player' };

/** The table as the other side sees it, so that the opponent's mind can play for the player as well. */
const turnTable = (board, { threads, nailed, nearSame, ...rules }) => ({
  board: board.map((cell) => cell && { ...cell, owner: swapOwner[cell.owner] }),
  rules: { ...rules, ...(threads && { threads: swapSides(threads) }), ...(nailed && { nailed: swapOwner[nailed] }), ...(nearSame && { nearSame: swapOwner[nearSame] }) },
});

/** Plays a game at a table of src/voyage/duels.js. Returns { outcome, captures, lastLaid } like `startGuestMatch`. */
export function playDuel(table, stars, dice) {
  const { rules, tileElements = Array(9).fill(null), random } = table;
  const hands = { player: [...table.hand], opponent: [...table.deck] };
  const captures = [];
  const lastLaid = {};
  let board = Array(9).fill(null);
  let owner = table.starter ?? (random() < 0.6 ? 'player' : 'opponent');
  while (board.includes(null)) {
    const isOurs = owner === 'player';
    const seen = isOurs ? turnTable(board, rules) : { board, rules };
    const move = chooseTriadAIMove(seen.board, tileElements, seen.rules, hands[owner], isOurs ? stars : table.difficulty, {
      playerHand: hands[swapOwner[owner]], random: isOurs ? dice : random,
    });
    const before = board;
    board = evaluateTriadPlacement(before, tileElements, rules, move.cellIdx, move.cardId, owner).nextBoard;
    hands[owner].splice(move.handIdx, 1);
    lastLaid[owner] = move.cardId;
    for (const [i, cell] of board.entries()) {
      if (before[i] && before[i].owner !== cell.owner) captures.push({ owner, by: move.cardId, card: cell.cardId });
    }
    owner = swapOwner[owner];
  }
  return { outcome: settleTriadBoard(computeTriadScores(board, hands.player.length, hands.opponent.length), {}), captures, lastLaid };
}

// ---------------------------------------------------------------------------
// What things look like, and what they are worth
// ---------------------------------------------------------------------------
const RARITY_WORTH = { common: 1, uncommon: 2, rare: 3, great: 4 };
const KIND_WORTH = { figure: 3, opening: 2, lend: 2, aura: 2, weather: 1 };

const matches = (run, id) => run.keepsakes.filter((other) => KEEPSAKES[id].goesWith.includes(other) || KEEPSAKES[other].goesWith.includes(id)).length;

/** How much a player likes the look of a stop, by its letter. */
const rateStop = (run, { likesElites }) => ({ letter }) => {
  const health = getHealth(run);
  const worth = {
    t: 3, v: 2, d: 1.6, o: 1, f: 1, k: 1,
    m: run.buttons >= 40 ? 2.6 : 1,
    b: health > 0.6 ? 1.6 : 0.4,
    e: health > (likesElites ? 0.6 : 0.75) ? (likesElites ? 3.4 : 2) : 0,
  };
  return worth[letter];
};

export const PLAYERS = {
  newcomer: {
    stars: 1,
    plan: (battle, unit) => strikeHard(battle, unit) ?? planEnemyTurn({ ...battle, unit }),
    chooseOrder: () => null,
    whim: 100, // everything outside a battle is chosen by chance
    laysCards: 0.6,
  },
  plain: {
    stars: 2,
    plan: (battle, unit) => planSoundly(battle, unit, 0.35),
    chooseOrder: (battle) => chooseOrderSoundly(battle, {}),
    whim: 1.5,
    laysCards: 0.9,
  },
  keen: {
    stars: 3,
    plan: (battle, unit) => planSoundly(battle, unit, 0.45),
    chooseOrder: (battle) => chooseOrderSoundly(battle, { usesSecondWind: true }),
    whim: 0.3,
    laysCards: 1,
    likesElites: true,
  },
  /** The planner of the foes in the seats of the heroes, without cards, pouch or keepsakes: the ruler for everything else. */
  planner: {
    stars: 2,
    plan: (battle, unit) => planEnemyTurn({ ...battle, unit }),
    chooseOrder: () => null,
    whim: 1.5,
    laysCards: 0,
    takesNothing: true,
  },
};

// ---------------------------------------------------------------------------
// Between the battles
// ---------------------------------------------------------------------------
/** The best of a list as this player sees it. */
const pickLiked = (player, dice, list, rate) => pickBest(list, (entry) => rate(entry) + dice() * player.whim);

const strengthOf = (id, run) => listHand({ ...run, hand: { [id]: 1 } })[0].strength;

const ANSWER_ASK = {
  keepsake: (run, { options }, player, dice) => player.takesNothing ? null : pickLiked(player, dice, options, (id) => RARITY_WORTH[KEEPSAKES[id].rarity] + matches(run, id)),
  card: (run, { options }, player, dice) => pickLiked(player, dice, options, (id) => strengthOf(id, run) / 8),
  double: (run, { options }, player, dice) => pickLiked(player, dice, options, (id) => strengthOf(id, run) / 8),
  thread: (run) => listHand(run).find(({ ranks }) => ranks.some((rank) => rank < 10)).id,
  lose: (run) => listHand(run).at(-1).id,
  bond: (run, question, player, dice) => pickOne(listFreePairs(run), dice),
};

const listFreePairs = (run) => run.crew.flatMap((a, i) => run.crew.slice(i + 1).map((b) => [a, b])).filter(([a, b]) => canBond(run, a, b));

function chooseLaid(run, player, dice) {
  const laid = [];
  while (laid.length < getLayLimit(run) && dice() < player.laysCards) {
    const awake = Object.keys(run.hand).filter((id) => countAwake(run, id) > laid.filter((other) => other === id).length);
    if (awake.length === 0) break;
    laid.push(pickLiked(player, dice, awake, (id) => KIND_WORTH[LAID_CARDS[id].kind]));
  }
  return laid;
}

function chooseWeather(run, dice) {
  if (!hasKeepsake(run, 'weathervane')) return null;
  if (hasKeepsake(run, 'moon_in_a_bucket')) return 'eclipse';
  return hasKeepsake(run, 'thunder_in_a_jar') ? 'rain' : pickOne(['clear', 'rain', 'gale', 'ashfall', 'eclipse'], dice);
}

function goShopping(run, player, dice) {
  const goods = listGoods(run).filter(({ canBuy }) => canBuy);
  const isWanted = {
    keepsake: () => true,
    soup: () => getHealth(run) < 0.8,
    supply: ({ id }) => [...REMEDIES, 'phoenix_feather'].includes(id) && (run.supplies[id] ?? 0) < 3,
    card: () => false,
  };
  const wanted = player.whim > 10 ? shuffle(goods, dice).slice(0, 1) : goods.filter((good) => isWanted[good.kind](good));
  if (wanted.length === 0) return leaveStop(run);
  const bought = pickLiked(player, dice, wanted, ({ kind, id }) => (kind === 'keepsake' ? 2 + RARITY_WORTH[KEEPSAKES[id].rarity] : 1));
  return buy(run, bought.kind, bought.id);
}

const PLAY = {
  chart: (run, player, dice) => sailTo(run, pickLiked(player, dice, listNextStops(run), rateStop(run, player)).lane),
  prepare: (run, player, dice) =>
    beginBattle(run, { party: suggestParty(run), laid: chooseLaid(run, player, dice), weather: chooseWeather(run, dice) }),
  event: (run, player, dice) => {
    const open = describeEvent(run).answers.filter(({ bar }) => bar === null);
    return answerEvent(run, pickOne(open, dice).index);
  },
  duel: (run, player, dice) => {
    const hand = suggestDuelHand(run);
    const { outcome, captures } = playDuel(setDuelTable(run, hand), player.stars, dice);
    return settleDuel(run, { outcome, hand, deeds: listDuelDeeds(captures) });
  },
  merchant: goShopping,
  fire: (run, player, dice) => {
    if (getHealth(run) < 0.75) return restAtFire(run, { choice: 'rest' });
    const [pair] = listFreePairs(run);
    if (pair && dice() < 0.5) return restAtFire(run, { choice: 'story', heroes: pair });
    const card = listHand(run).find(({ ranks }) => ranks.some((rank) => rank < 10))?.id;
    return restAtFire(run, card ? { choice: 'embroider', card } : { choice: 'rest' });
  },
};

/** Fights the battle that has begun. Returns what there is to know about it, and the run goes on in the ledger. */
function fight(ledger, player, dice, onTurn) {
  const { stop, choices, region, column, retellings, keepsakes, buttons } = ledger.run;
  const { run } = ledger;
  const playFalconer = () => {
    const { outcome, lastLaid } = playDuel(setFalconerTable(ledger.run, suggestDuelHand(ledger.run)), player.stars, dice);
    duel = outcome;
    return { outcome, cardId: lastLaid.opponent };
  };
  let duel = null;
  const { outcome, units, grid, rounds } = playVoyageBattle(ledger, { mind: player, duelOutcome: playFalconer, onTurn });
  const heroes = units.filter(({ heroId }) => heroId);
  return {
    region, column, kind: stop.boss ?? stop.kind, battlefield: stop.battlefield, roster: stop.roster, goal: stop.goal, twist: stop.twist,
    quirks: stop.quirks, laid: choices.laid, party: choices.party, keepsakes, buttons, retellings, duel, rounds,
    healthBefore: sum(choices.party.map((id) => run.vitals[id].hp)) / choices.party.length,
    isWon: outcome === 'victory', turns: grid.tale.turns, heroTurns: grid.tale.heroTurns,
    standing: heroes.filter(({ alive }) => alive).length,
    healthLeft: sum(heroes.map((u) => (u.alive ? share(u) : 0))) / heroes.length,
  };
}

/** Tells a voyage to its end. Returns { run, battles, duels, earned, spent }. */
export function tellVoyage(run, player, { playerSeed = run.seed, onTurn = null, onStep = null } = {}) {
  const dice = createDice(playerSeed ^ 0x5a17);
  const voyage = { run };
  const ledger = new VoyageLedger({ world: { voyage }, save: () => true }, 'tale');
  ledger.place = 'run';
  const told = { battles: [], duels: [], earned: 0, spent: 0 };
  for (let steps = 0; voyage.run.step !== 'ended'; steps++) {
    const now = voyage.run;
    if (steps > 800) throw new Error(`Stuck at ${now.step}: ${JSON.stringify([now.stop, now.asks])}`);
    if (now.asks.length > 0) voyage.run = choose(now, ANSWER_ASK[now.asks[0].kind](now, now.asks[0], player, dice));
    else if (now.step === 'battle') told.battles.push(fight(ledger, player, dice, onTurn));
    else if (canLeave(now) && now.step !== 'merchant') voyage.run = leaveStop(now);
    else voyage.run = PLAY[now.step](now, player, dice);
    if (voyage.run === now) throw new Error(`Nothing happened at ${now.step}: ${JSON.stringify([now.stop, now.asks])}`);
    if (now.step === 'duel') told.duels.push({ region: now.region, outcome: voyage.run.stop.outcome });
    const gained = voyage.run.buttons - now.buttons;
    if (gained > 0) told.earned += gained;
    else told.spent -= gained;
    onStep?.(voyage.run, now);
  }
  return { ...told, run: voyage.run };
}

const CERTAIN_HEROES = ['tala', 'kaelen', 'astrid', 'lucian', 'elowen', 'corvus'];

/** A tale nobody has heard yet, with five of the six heroes who are certain to have joined. */
export function beginVoyage(seed, { wind = 0, crew = null } = {}) {
  return startRun({ seed, wind, crew: crew ?? shuffle(CERTAIN_HEROES, createDice(seed ^ 0x2b)).slice(0, 5) });
}
