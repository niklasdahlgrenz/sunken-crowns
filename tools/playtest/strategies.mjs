// Four players of different skill, and the enemy planner as a yardstick. A strategy looks at a battle and returns
// the next order (see Battle.give); it never changes anything itself.
//
//   beginner    walks to the nearest enemy and hits it, remembers the other skills now and then, forgets Valor
//   aggressive  takes the most damage it can get now, wherever that leaves the hero
//   careful     heals early, finishes off the wounded, strikes and steps back, stays out of reach when hurt
//   expert      weighs the same things, then plays the best ideas through up to the next hero turn and compares
//   mirror      the enemy planner leads the heroes; it knows neither items nor Valor

import { planEnemyTurn } from '../../src/battle/ai.js';
import {
  BURN_DAMAGE,
  SHRINE_HEAL,
  computeConsumableTiles,
  getDistance,
  getObjectAt,
  getUsableSkills,
  parseTileKey,
  tileKey,
} from '../../src/battle/rules.js';
import { lookAhead } from './lookahead.mjs';
import {
  WAIT,
  canHeal,
  findNearest,
  findWayTo,
  getExpectedDamage,
  getFoes,
  getHeroes,
  hpShare,
  isAttack,
  isKill,
  isRanged,
  listPlans,
  listStops,
  moveTo,
  surveyDanger,
  use,
} from './tactics.mjs';

const pickBest = (list, rate) => {
  let best = null;
  let bestScore = -Infinity;
  for (const entry of list) {
    const score = rate(entry);
    if (score > bestScore) [best, bestScore] = [entry, score];
  }
  return best;
};

/** Where a used item helps, as orders. */
function listItemOrders({ grid, units, hero }, itemId) {
  if (hero.acted) return [];
  return [...computeConsumableTiles(grid, units, hero, itemId)].map((key) => {
    const [gx, gz] = parseTileKey(key);
    const target =
      units.find((u) => u.alive && u.team === 'player' && u.gx === gx && u.gz === gz) ||
      units.find((u) => !u.alive && u.team === 'player' && u.gx === gx && u.gz === gz);
    return { do: 'item', itemId, gx, gz, target };
  });
}

// ---------------------------------------------------------------------------
// Beginner
// ---------------------------------------------------------------------------
const REMEMBERS_A_SKILL = 0.25;
const REMEMBERS_THE_POUCH = 0.5;

function createBeginner(dice) {
  let turn = null; // what this turn is about, decided once
  return {
    decide(battle) {
      const { units, hero, grid } = battle;
      if (turn?.number !== battle.turns) {
        const skills = getUsableSkills(hero, grid).filter((skill) => skill.id !== hero.basicSkill);
        const isInspired = skills.length > 0 && dice() < REMEMBERS_A_SKILL;
        const skill = isInspired ? skills[Math.floor(dice() * skills.length)] : null;
        turn = { number: battle.turns, skill, wantsPotion: hpShare(hero) < 0.35 && dice() < REMEMBERS_THE_POUCH };
      }
      if (hero.acted) return WAIT;
      if (turn.wantsPotion) {
        const potion = battle.getItems().find(({ item }) => item.healHp && !item.revive);
        const order = potion && listItemOrders(battle, potion.id).find(({ target }) => target === hero);
        if (order) return order;
      }
      const basic = getUsableSkills(hero, grid).filter((skill) => skill.id === hero.basicSkill);
      const nearest = findNearest(getFoes(units), hero);
      const stops = listStops(battle);
      for (const skills of [turn.skill ? [turn.skill] : [], basic]) {
        const plans = listPlans(battle, stops, skills);
        const wanted = plans.filter((plan) => !isAttack(plan.skill) || plan.hits.some(({ unit }) => unit === nearest));
        const plan = pickBest(wanted, ({ stop }) => -stop.steps);
        if (plan) return plan.stop.steps > 0 ? moveTo(plan.stop) : use(plan);
      }
      if (!hero.moved) {
        const stop = findWayTo(battle, stops, [nearest]);
        if (stop.steps > 0) return moveTo(stop);
      }
      const consolation = listPlans(battle, stops.slice(0, 1), basic)[0]; // somebody else stands in reach
      return consolation ? use(consolation) : WAIT;
    },
  };
}

// ---------------------------------------------------------------------------
// Aggressive
// ---------------------------------------------------------------------------
/** Damage a plan does right now, with a little extra for a knock-out. Friends caught in a blast count against it. */
function rateDamage({ hits }) {
  let score = 0;
  for (const hit of hits) {
    if (hit.isHeal) continue;
    score += (getExpectedDamage(hit, hit.unit) + (isKill(hit) ? 15 : 0)) * (hit.unit.team === 'enemy' ? 1 : -1);
  }
  return score;
}

function createAggressive() {
  return {
    decide(battle) {
      const { units, hero, valor } = battle;
      if (hero.acted) return WAIT;
      const stops = listStops(battle);
      const plan = pickBest(listPlans(battle, stops), (p) => rateDamage(p) - p.stop.steps * 0.01);
      if (plan && rateDamage(plan) > 0) {
        if (valor >= 100 && getFoes(units).length > 1) return { do: 'order', orderId: 'sovereign_union' };
        if (valor >= 40 && valor < 80) return { do: 'order', orderId: 'second_wind' };
        return plan.stop.steps > 0 ? moveTo(plan.stop) : use(plan);
      }
      if (!hero.moved) {
        const stop = findWayTo(battle, stops, getFoes(units));
        if (stop.steps > 0) return moveTo(stop);
      }
      const potion = battle.getItems().find(({ item }) => item.healHp && !item.revive);
      const hurt = potion && listItemOrders(battle, potion.id).find(({ target }) => target.alive && hpShare(target) < 0.5);
      return hurt || WAIT;
    },
  };
}

// ---------------------------------------------------------------------------
// Careful, and the ideas the expert starts from
// ---------------------------------------------------------------------------
const CAREFUL = { caution: 0.45, rangedCaution: 0.8, healFrom: 0.6 };
const KILL = 30; // on top of the HP, for the turns the foe will not have
const PATIENCE = 2; // turns the hero waits outside the danger zone before it goes and gets them

/** Reads the board once per decision: what every tile, blow and cure is worth, in HP. */
function createJudge(battle, { caution, rangedCaution, healFrom }, { isImpatient = false } = {}) {
  const { grid, units, hero } = battle;
  const getDanger = surveyDanger(battle);
  const foes = getFoes(units);
  const heroes = getHeroes(units);
  const worth = new Map(foes.map((foe) => [foe, Math.max(foe.stats.atk, foe.stats.mag) * (canHeal(foe) ? 1.2 : 0.8)]));
  const fear = (isRanged(hero) ? rangedCaution : caution) * (isImpatient ? 0.3 : 1);

  const rateStop = ({ ghost, steps }, hpLeft = hero.hp) => {
    const danger = getDanger(ghost);
    let score = -Math.min(danger, hpLeft * 1.2) * fear * (hpShare(hero) < 0.5 ? 1.5 : 1) - steps * 0.05;
    if (danger >= hpLeft) score -= 25 * fear * 2;
    const cell = grid.getCell(ghost.gx, ghost.gz);
    if (cell.t === 'shrine') score += Math.min(SHRINE_HEAL, hero.stats.maxHp - hpLeft) + 2;
    score += cell.h * 0.8;
    if (grid.surfaces.get(tileKey(ghost.gx, ghost.gz))?.kind === 'burning') score -= 12;
    if (getObjectAt(grid, ghost.gx, ghost.gz, 'chest')) score += 14;
    if (grid.objects.some((o) => o.kind === 'keg' && o.intact && Math.max(Math.abs(o.gx - ghost.gx), Math.abs(o.gz - ghost.gz)) <= 1)) score -= 6;
    return score;
  };

  const rateCure = (target, amount) => {
    const missing = target.stats.maxHp - target.hp;
    const share = hpShare(target);
    if (share > healFrom + 0.2) return Math.min(missing, amount) * 0.25;
    return Math.min(missing, amount) * (share < 0.35 ? 1.5 : share < healFrom ? 1.1 : 0.7);
  };

  const rateHits = ({ skill, hits }) => {
    let score = -skill.mpCost * 0.35;
    for (const hit of hits) {
      const { unit: target } = hit;
      if (hit.isHeal) {
        if (hit.amount > 0) score += rateCure(target, hit.amount);
        const ailing = ['marked', 'burn', 'chill'].filter((status) => target.statuses[status] > 0).length;
        if (skill.cleanse) score += ailing * 6;
        if (skill.grantBuff === 'aegis' && target.statuses.aegis < 1) score += 9;
        if (skill.grantTaunt && target.statuses.taunt < 1) score += hpShare(target) > 0.6 ? 8 : -10;
        if (skill.grantCt) score += skill.grantCt * 0.25;
        continue;
      }
      const dealt = getExpectedDamage(hit, target);
      const side = target.team === 'enemy' ? 1 : -1.5;
      score += side * dealt * (1 + 0.5 * (dealt / target.hp)); // the same damage is worth more on the wounded
      if (isKill(hit)) score += side * (KILL + (worth.get(target) || 20));
      else {
        if (skill.inflict === 'marked') score += 7;
        if (skill.inflict === 'burn') score += BURN_DAMAGE;
        if (skill.inflict === 'chill') score += 5;
        if (skill.delayCt) score += skill.delayCt * 0.3;
      }
    }
    if (skill.selfBuff === 'aegis') score += 7;
    if (skill.allySplashHeal) score += heroes.filter((u) => getDistance(u, hero) <= 1 && hpShare(u) < 0.9).length * 5;
    if (skill.drain) score += hits.length > 0 ? Math.min(hero.stats.maxHp - hero.hp, 12) : 0;
    return score;
  };

  const rateItem = ({ item, target }) => {
    if (!target.alive) return item.revive ? 70 : -Infinity;
    if (item.revive) return hpShare(target) < 0.3 ? 30 : -Infinity; // the feather is for the fallen
    let score = -10; // it will be missed later
    if (item.healHp) score += rateCure(target, item.healHp) - (hpShare(target) > healFrom ? 20 : 0);
    if (item.restoreMp) score += Math.min(item.restoreMp, target.stats.maxMp - target.mp) * (target.mp < 8 ? 0.9 : 0.3);
    return score;
  };
  return { foes, heroes, rateStop, rateHits, rateItem };
}

/** All ideas for the turn with their scores: walk and act, act and walk away, use an item, or hold back. */
function listIdeas(battle, judge) {
  const stops = listStops(battle);
  const [here] = stops;
  const values = new Map(stops.map((stop) => [stop, judge.rateStop(stop)]));
  const shelter = pickBest(stops, (stop) => values.get(stop));
  const ideas = [];
  if (!battle.hero.acted) {
    for (const plan of listPlans(battle, stops)) {
      const gain = judge.rateHits(plan);
      if (gain <= 0) continue;
      ideas.push({ kind: 'act', plan, gain, score: gain + values.get(plan.stop), orders: toOrders(plan) });
      // Strike first and walk afterwards. From another tile than its own a hero has no steps left for that.
      if (plan.stop === here && !battle.hero.moved && shelter !== here) {
        ideas.push({ kind: 'act', plan, gain, score: gain + values.get(shelter), orders: [use(plan), moveTo(shelter)] });
      }
    }
    for (const { id, item } of battle.getItems()) {
      for (const order of listItemOrders(battle, id)) {
        const gain = judge.rateItem({ item, target: order.target });
        if (gain <= 0) continue;
        const orders = shelter === here || battle.hero.moved ? [order] : [order, moveTo(shelter)];
        ideas.push({ kind: 'item', gain, score: gain + values.get(shelter), orders });
      }
    }
  }
  return { ideas, stops, shelter, values };
}

const toOrders = (plan) => (plan.stop.steps > 0 ? [moveTo(plan.stop), use(plan)] : [use(plan)]);

/** The Valor order worth giving now, or null. */
function pickValorOrder({ valor }, judge, bestGain) {
  const missing = judge.heroes.reduce((sum, u) => sum + Math.min(32, u.stats.maxHp - u.hp), 0);
  const inPeril = judge.heroes.filter((u) => hpShare(u) < 0.45).length;
  if (valor >= 100) return 'sovereign_union';
  if (valor >= 60 && inPeril >= 2 && missing >= 60) return 'formation_rally';
  const isDecided = judge.foes.length <= 2 && inPeril === 0; // an extra turn only helps where one more blow ends it
  if (valor >= 40 && valor < 60 && bestGain >= 45 && isDecided) return 'second_wind';
  return null;
}

/** Sturdy heroes to the front, archers and healers behind them. */
function arrangeByStrength(battle) {
  const heroes = getHeroes(battle.units);
  const foes = getFoes(battle.units);
  const sturdiness = (u) => (isRanged(u) ? 0 : 1000) + u.hp + u.stats.def * 4;
  const tiles = heroes
    .map(({ gx, gz }) => ({ gx, gz, distance: Math.min(...foes.map((foe) => getDistance(foe, { gx, gz }))) }))
    .sort((a, b) => a.distance - b.distance);
  const order = [...heroes].sort((a, b) => sturdiness(b) - sturdiness(a));
  order.forEach((hero, i) => {
    const taken = heroes.find((u) => u.gx === tiles[i].gx && u.gz === tiles[i].gz);
    if (taken !== hero) battle.swap(hero.heroId, taken.heroId);
  });
}

/** The next step of a plan. When a blow has pushed somebody onto the tile to walk to, the hero looks for another. */
function goOn(battle, orders, habits) {
  const order = orders.shift();
  if (order?.do !== 'move' || battle.getReachable().has(tileKey(order.gx, order.gz))) return order || WAIT;
  const judge = createJudge(battle, habits);
  const stop = pickBest(listStops(battle), (s) => judge.rateStop(s));
  return stop.steps > 0 ? moveTo(stop) : WAIT;
}

function createCareful() {
  const waited = new Map(); // hero id -> turns in a row in which it held back
  let turn = null;
  return {
    arrange: arrangeByStrength,
    decide(battle) {
      const { hero } = battle;
      if (turn?.number === battle.turns) return goOn(battle, turn.orders, CAREFUL);
      const isImpatient = (waited.get(hero.id) || 0) >= PATIENCE;
      const judge = createJudge(battle, CAREFUL, { isImpatient });
      const { ideas, stops, shelter, values } = listIdeas(battle, judge);
      const best = pickBest(ideas, ({ score }) => score);
      const orderId = !hero.acted && pickValorOrder(battle, judge, best?.gain || 0);
      if (orderId) return { do: 'order', orderId };
      if (best && best.score > values.get(shelter)) {
        waited.set(hero.id, 0);
        turn = { number: battle.turns, orders: best.orders.slice(1) };
        return best.orders[0];
      }
      turn = { number: battle.turns, orders: [] };
      if (hero.moved) return WAIT;
      waited.set(hero.id, (waited.get(hero.id) || 0) + 1);
      // Closer to the foes, but not where they can strike first; once patience runs out, whatever it takes.
      const target = findWayTo(battle, stops, judge.foes, (stop) => (isImpatient ? 0 : values.get(stop) * 2));
      return target.steps > 0 ? moveTo(target) : WAIT;
    },
  };
}

// ---------------------------------------------------------------------------
// Expert
// ---------------------------------------------------------------------------
const FORESIGHTED = { caution: 0.6, rangedCaution: 0.9, healFrom: 0.5 };
const IDEAS_TO_TRY = 7;
const BOREDOM = 8; // what every further turn without a blow costs, so that nobody sits a battle out

function createExpert() {
  const waited = new Map(); // hero id -> turns in a row without a blow
  let turn = null;
  return {
    arrange: arrangeByStrength,
    decide(battle) {
      if (turn?.number === battle.turns) return goOn(battle, turn.orders, FORESIGHTED);
      const { hero } = battle;
      const patience = waited.get(hero.id) || 0;
      const isImpatient = patience >= PATIENCE;
      const judge = createJudge(battle, FORESIGHTED, { isImpatient });
      const { ideas, stops, shelter, values } = listIdeas(battle, judge);
      ideas.sort((a, b) => b.score - a.score);
      const orderId = pickValorOrder(battle, judge, ideas[0]?.gain || 0);
      if (orderId) return { do: 'order', orderId };
      const advance = findWayTo(battle, stops, judge.foes, (stop) => (isImpatient ? 0 : values.get(stop)));
      const quiet = (isImpatient ? [advance] : [shelter, advance]).map((stop) => ({
        orders: stop.steps > 0 ? [moveTo(stop), WAIT] : [WAIT],
      }));
      const strikes = ({ plan }) => !!plan && isAttack(plan.skill);
      const best = pickBest(
        [...pickDifferent(ideas, IDEAS_TO_TRY), ...quiet],
        (idea) => lookAhead(battle, idea.orders) - (strikes(idea) ? 0 : patience * BOREDOM)
      );
      waited.set(hero.id, strikes(best) ? 0 : patience + 1);
      turn = { number: battle.turns, orders: best.orders.slice(1) };
      return best.orders[0];
    },
  };
}

/** The best ideas, but no more than two that use the same skill on the same tile. */
function pickDifferent(ideas, count) {
  const seen = new Map();
  const picked = [];
  for (const idea of ideas) {
    const key = idea.plan ? `${idea.plan.skill.id}@${idea.plan.gx},${idea.plan.gz}` : 'item';
    if ((seen.get(key) || 0) >= 2) continue;
    seen.set(key, (seen.get(key) || 0) + 1);
    picked.push(idea);
    if (picked.length === count) break;
  }
  return picked;
}

// ---------------------------------------------------------------------------
// Mirror
// ---------------------------------------------------------------------------
function createMirror() {
  let turn = null;
  return {
    decide(battle) {
      const { grid, units, hero } = battle;
      if (turn?.number !== battle.turns) {
        const plan = planEnemyTurn({ grid, units, unit: hero });
        const orders = [];
        if (plan.path.length > 1) orders.push({ do: 'move', gx: plan.path.at(-1).gx, gz: plan.path.at(-1).gz });
        if (plan.skill) orders.push({ do: 'skill', skillId: plan.skill.id, gx: plan.tx, gz: plan.tz });
        turn = { number: battle.turns, orders };
      }
      return turn.orders.shift() || WAIT;
    },
  };
}

const CREATE = {
  beginner: createBeginner,
  aggressive: createAggressive,
  careful: createCareful,
  expert: createExpert,
  mirror: createMirror,
};
export const PLAYERS = ['beginner', 'aggressive', 'careful', 'expert'];

/** A new player for one battle. `dice` are the player's own whims, never the dice of the battle. */
export function createStrategy(name, dice) {
  if (!Object.hasOwn(CREATE, name)) throw new Error(`No such player: ${name}`);
  return { name, ...CREATE[name](dice) };
}
