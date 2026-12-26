// A whole battle without pictures. The rules, the enemy planner, the start and the rewards are the game's own; this
// file only repeats the order of a turn in src/game.js. Players act through orders, and an order that the game's
// interface would refuse throws, so no strategy can cheat.
//
// Not covered: rival talks and cut-ins (they change nothing), undoing a move (a strategy thinks before it walks),
// and leaving or restarting a battle.

import { planEnemyTurn } from '../../src/battle/ai.js';
import {
  bookEvent,
  createBattleStats,
  createEncounterUnits,
  earnExp,
  finishWalk,
  gainValor,
  getPhaseWeather,
  grantChestLoot,
  settleVictory,
  tickRound,
} from '../../src/battle/encounter.js';
import {
  advanceClock,
  applyWaitBonus,
  computeConsumableTiles,
  computeReachable,
  computeSkillTiles,
  createGrid,
  faceToward,
  getBattleResult,
  getEffectiveSkill,
  getObjectAt,
  getSkillAffectedCoords,
  getSkillTargets,
  getValorGainFromEvents,
  parseTileKey,
  resolveConsumable,
  resolveSkill,
  resolveValorOrder,
  startTurn,
  tileKey,
} from '../../src/battle/rules.js';
import { getSkillElement } from '../../src/data/battleWeather.js';
import { CONSUMABLES, VALOR_ORDERS } from '../../src/data/runes.js';

const MAX_TURNS = 600; // a battle that is not over by then never will be
const MAX_ORDERS_PER_TURN = 12;

/** Whether the interface would accept the tile: somebody to affect, a keg to blow up or water to freeze. */
export function canAimAt(grid, units, unit, skill, gx, gz) {
  if (getSkillTargets(units, unit, skill, gx, gz).length > 0) return true;
  if (skill.target !== 'enemy') return false;
  const isFrost = getSkillElement(skill) === 'frost';
  return getSkillAffectedCoords(unit, skill, gx, gz).some(
    ([x, z]) => getObjectAt(grid, x, z, 'keg') || (isFrost && grid.getCell(x, z)?.t === 'water')
  );
}

export class Battle {
  #dice;
  #orders = 0;

  /**
   * `encounter` is what the game starts a battle with: { kind, def, party, veteran, wave }. `onDeed` hears about
   * everything that is done: { round, unit, kind: 'start' | 'walk' | 'skill' | 'item' | 'order' | 'wait', events, ... }.
   */
  constructor(campaign, encounter, { dice, onDeed = () => {} }) {
    this.campaign = campaign;
    this.encounter = encounter;
    this.#dice = dice;
    this.onDeed = onDeed;
    this.grid = createGrid(encounter.def.map);
    const { units, captainId, valor } = createEncounterUnits(campaign, encounter);
    this.units = units;
    this.squadCaptainId = captainId;
    this.valor = valor;
    this.battleStats = createBattleStats(units);
    this.battleExpTotal = 0;
    this.valorUsedCount = 0;
    this.heroKoCount = 0;
    this.playerTurns = 0;
    this.roundActors = new Set();
    this.round = 0;
    this.turns = 0;
    this.hero = null; // whose orders are awaited
    this.isFormation = true; // heroes may still change places
    this.result = null; // 'victory' | 'defeat' | 'timeout'
    this.rewards = null; // what a victory paid
  }

  // -------------------------------------------------------------------------
  // What a player sees
  // -------------------------------------------------------------------------
  /** Tiles the hero can walk to, as a Map of tile key -> path. */
  getReachable() {
    return !this.hero || this.hero.moved ? new Map() : computeReachable(this.grid, this.units, this.hero);
  }

  /** The pouch: [{ id, count, item }]. */
  getItems() {
    return Object.entries(this.campaign.world.consumables || {})
      .filter(([id, count]) => count > 0 && CONSUMABLES[id])
      .map(([id, count]) => ({ id, count, item: CONSUMABLES[id] }));
  }

  // -------------------------------------------------------------------------
  // Orders
  // -------------------------------------------------------------------------
  /** Two heroes change places before the first turn. */
  swap(heroId, otherId) {
    this.#demand(this.isFormation, 'heroes change places only before the battle');
    const [a, b] = [heroId, otherId].map((id) => this.units.find((u) => u.heroId === id));
    this.#demand(a && b && a !== b, `no such pair: ${heroId}, ${otherId}`);
    [a.gx, a.gz, b.gx, b.gz] = [b.gx, b.gz, a.gx, a.gz];
  }

  begin() {
    this.#demand(this.isFormation, 'the battle has begun');
    this.isFormation = false;
    this.#advance();
  }

  /**
   * Carries out one order of the hero whose turn it is:
   *   { do: 'move', gx, gz }               { do: 'item', itemId, gx, gz }
   *   { do: 'skill', skillId, gx, gz }     { do: 'order', orderId }          { do: 'wait' }
   */
  give(order) {
    this.#demand(this.hero && !this.result, 'nobody is waiting for orders');
    this.#orders += 1;
    this.#demand(this.#orders <= MAX_ORDERS_PER_TURN, 'the turn never ends');
    const carryOut = { move: this.#move, skill: this.#useSkill, item: this.#useItem, order: this.#useOrder, wait: this.#wait };
    this.#demand(carryOut[order.do], `unknown order: ${order.do}`);
    carryOut[order.do].call(this, order);
  }

  #demand(isAllowed, reason) {
    if (!isAllowed) throw new Error(`Not allowed: ${reason}`);
  }

  #move({ gx, gz }) {
    const { hero } = this;
    this.#demand(!hero.moved, `${hero.id} has moved`);
    const path = this.getReachable().get(tileKey(gx, gz));
    this.#demand(path, `${hero.id} cannot walk to ${gx},${gz}`);
    this.#walk(hero, path);
    if (this.#isOver()) return;
    if (!hero.alive || hero.acted) this.#advance();
  }

  #useSkill({ skillId, gx, gz }) {
    const { hero, grid, units } = this;
    this.#demand(!hero.acted, `${hero.id} has acted`);
    this.#demand(skillId === hero.basicSkill || hero.skills.includes(skillId), `${hero.id} does not know ${skillId}`);
    const skill = getEffectiveSkill(hero, skillId, grid);
    this.#demand(hero.mp >= skill.mpCost, `${skillId} costs ${skill.mpCost} MP, ${hero.id} has ${hero.mp}`);
    this.#demand(computeSkillTiles(grid, hero, skill).has(tileKey(gx, gz)), `${skillId} does not reach ${gx},${gz}`);
    this.#demand(canAimAt(grid, units, hero, skill, gx, gz), `${skillId} hits nothing at ${gx},${gz}`);
    this.#strike(hero, skill, gx, gz);
    if (!this.#isOver() && (hero.moved || !hero.alive)) this.#advance(); // a counter-strike may have felled the hero
  }

  #useItem({ itemId, gx, gz }) {
    const { hero, grid, units } = this;
    this.#demand(!hero.acted, `${hero.id} has acted`);
    this.#demand(computeConsumableTiles(grid, units, hero, itemId).has(tileKey(gx, gz)), `${itemId} helps nobody at ${gx},${gz}`);
    this.#demand(this.campaign.useConsumable(itemId), `no ${itemId} left`);
    faceToward(hero, gx, gz);
    const { events } = resolveConsumable({ units, actor: hero, consumableId: itemId, gx, gz });
    this.#book({ unit: hero, kind: 'item', itemId, gx, gz, events });
    if (hero.moved) this.#advance();
  }

  #useOrder({ orderId }) {
    const { hero, grid, units } = this;
    const order = VALOR_ORDERS[orderId];
    this.#demand(order && this.valor >= order.cost, `${orderId} costs more than ${this.valor} Valor`);
    this.valor -= order.cost;
    this.valorUsedCount += 1;
    const { events } = resolveValorOrder({ grid, units, activeUnit: hero, orderId });
    this.#book({ unit: hero, kind: 'order', orderId, events });
    this.#isOver();
  }

  #wait() {
    const { hero } = this;
    if (!hero.acted) this.#book({ unit: hero, kind: 'wait', ...applyWaitBonus(hero), events: [] });
    this.#advance();
  }

  // -------------------------------------------------------------------------
  // The flow of src/game.js
  // -------------------------------------------------------------------------
  /** Lets the enemies act until a hero is next or the battle is over. */
  #advance() {
    const { grid, units, roundActors } = this;
    this.hero = null;
    this.#orders = 0;
    while (!this.#isOver()) {
      const unit = advanceClock(units);
      tickRound(grid, units, unit, roundActors);
      if (roundActors.size === 1) this.round += 1;
      this.turns += 1;
      this.#book({ unit, kind: 'start', events: startTurn(grid, unit, units) });
      if (!unit.alive) continue;
      if (unit.team === 'player') {
        this.playerTurns += 1;
        this.hero = unit;
        return;
      }
      this.#playEnemy(unit);
    }
  }

  #playEnemy(enemy) {
    const { grid, units } = this;
    const plan = planEnemyTurn({ grid, units, unit: enemy });
    if (plan?.path?.length > 1) {
      this.#walk(enemy, plan.path);
      if (this.#isOver() || !enemy.alive) return; // burning ground
    }
    if (plan?.skill) this.#strike(enemy, plan.skill, plan.tx, plan.tz);
    else this.#book({ unit: enemy, kind: 'wait', ...applyWaitBonus(enemy), events: [] });
    if (enemy.alive && plan?.face) faceToward(enemy, plan.face.gx, plan.face.gz);
  }

  #walk(unit, path) {
    const { chest, scorch } = finishWalk(this.grid, this.units, unit, path);
    const loot = chest ? grantChestLoot(this.campaign, chest.loot) : null;
    const events = scorch ? [scorch, ...(scorch.phaseEvents || [])] : [];
    this.#book({ unit, kind: 'walk', path, loot, events });
  }

  #strike(attacker, skill, gx, gz) {
    const { grid, units } = this;
    faceToward(attacker, gx, gz);
    const { events, exp } = resolveSkill({ grid, units, attacker, skill, gx, gz, rng: this.#dice });
    gainValor(this, getValorGainFromEvents(attacker, events));
    this.#book({ unit: attacker, kind: 'skill', skill, gx, gz, events }, attacker);
    if (exp > 0 && attacker.heroId) earnExp(this.campaign, this, attacker, exp);
  }

  #book(deed, attacker = null) {
    const { grid, encounter } = this;
    for (const event of deed.events) {
      if (event.type === 'phase') grid.weather = getPhaseWeather(grid.weather, encounter.def.map.theme) ?? grid.weather;
      else bookEvent(this.campaign, this, event, attacker);
    }
    this.onDeed({ round: this.round, ...deed });
  }

  #isOver() {
    if (this.result) return true;
    this.result = getBattleResult(this.units) || (this.turns >= MAX_TURNS ? 'timeout' : null);
    if (!this.result) return false;
    this.hero = null;
    if (this.result === 'victory') this.rewards = settleVictory(this.campaign, this);
    else {
      this.campaign.returnFinds();
      this.campaign.restAtCity(this.campaign.world.currentCityId, { free: true });
    }
    return true;
  }
}

/** Every order the hero could give from the tile it stands on, for strategies and tests: [{ do, ... }]. */
export function listSkillOrders({ grid, units, hero }) {
  if (!hero || hero.acted) return [];
  const orders = [];
  for (const skillId of new Set([hero.basicSkill, ...hero.skills])) {
    const skill = getEffectiveSkill(hero, skillId, grid);
    if (!skill || hero.mp < skill.mpCost) continue;
    for (const key of computeSkillTiles(grid, hero, skill)) {
      const [gx, gz] = parseTileKey(key);
      if (canAimAt(grid, units, hero, skill, gx, gz)) orders.push({ do: 'skill', skillId, gx, gz });
    }
  }
  return orders;
}

/** Plays a battle to its end. `strategy` has decide(battle) -> an order, and maybe arrange(battle) for the formation. */
export function playBattle(battle, strategy) {
  strategy.arrange?.(battle);
  battle.begin();
  while (!battle.result) battle.give(strategy.decide(battle));
  return battle;
}
