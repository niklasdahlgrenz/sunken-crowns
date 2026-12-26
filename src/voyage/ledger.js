// Where a battle of The Endless Sky reads its heroes from, and where it writes what they earn. It answers to the names that the
// battle asks the campaign for (`game.ledger` in src/game.js), but everything comes from the voyage under way and goes back into it.
// The campaign itself is only touched to be saved, because the voyage lies in `campaign.world.voyage`.
//
// One ledger belongs to one attempt at a battle, and the battle has begun (`beginBattle` in run.js) before it is opened.

import { CONSUMABLES } from '../data/runes.js';
import { addButtons, addSupply, useSupply } from './cargo.js';
import { getCaptain } from './crew.js';
import { noteDeed } from './effects.js';
import { getPlace } from './results.js';
import { resumeRun, settleBattle } from './run.js';
import { getSailorStats, getSailorVitals, getTellersEquip, getTellersLevel } from './tellersStats.js';

const GOLD_PER_BUTTON = 10;
export const MOST_BUTTONS_FOUND = 10; // in one battle, however much gold lies about

export class VoyageLedger {
  /** `kind` is 'tale' or 'daily': both may be under way at the same time. */
  constructor(campaign, kind = 'tale') {
    this.campaign = campaign;
    this.place = getPlace(kind);
    this.goldFound = 0;
  }

  get run() {
    return this.campaign.world.voyage[this.place];
  }

  change(run) {
    this.campaign.world.voyage[this.place] = run;
  }

  save() {
    return this.campaign.save();
  }

  // -------------------------------------------------------------------------
  // The heroes
  // -------------------------------------------------------------------------
  get unlockedHeroes() {
    return this.run.crew;
  }

  get heroes() {
    const { crew, region } = this.run;
    return Object.fromEntries(crew.map((id) => [id, { level: getTellersLevel(region), exp: 0, equip: getTellersEquip(id, region) }]));
  }

  getHeroComputedStats(heroId) {
    return getSailorStats(this.run, heroId);
  }

  getHeroVitals(heroId, captainAura = null) {
    return getSailorVitals(this.run, heroId, captainAura);
  }

  /** No skill trees, runes or junctions: everybody has the skills of the level. */
  getHeroBattleLoadout() {
    return null;
  }

  /** Who is inseparable from this hero, as { heroId: rank }. */
  getHeroBondsMap(heroId) {
    const pairs = Object.entries(this.run.bonds).map(([pair, rank]) => [pair.split('+'), rank]);
    return Object.fromEntries(pairs.filter(([pair]) => pair.includes(heroId)).map(([pair, rank]) => [pair.find((id) => id !== heroId), rank]));
  }

  getSquadCaptain(deployedIds = null) {
    return this.run.crew.find((id) => !deployedIds?.length || deployedIds.includes(id)) ?? getCaptain(this.run);
  }

  /** The one who stays with the ship. */
  getRestingHero() {
    return this.run.crew.find((id) => !this.run.choices.party.includes(id)) ?? null;
  }

  getDifficulty() {
    return { enemyHpMult: 1, enemyDmgMult: 1 };
  }

  /** Something worth a feat has happened in the middle of the battle. */
  noteDeeds(deeds) {
    this.change(deeds.reduce(noteDeed, this.run));
  }

  // -------------------------------------------------------------------------
  // The pouch and buttons
  // -------------------------------------------------------------------------
  /** What a battle looks up in the open world. A copy, so whoever writes into it changes nothing. */
  get world() {
    return { consumables: { ...this.run.supplies }, ngPlusCount: 0, seenCutscenes: [], completedChapters: [] };
  }

  get completedChapters() {
    return [];
  }

  isConsumableUnlocked(id) {
    return (this.run.supplies[id] ?? 0) > 0;
  }

  useConsumable(id) {
    const next = useSupply(this.run, id);
    if (next === this.run) return false;
    this.change(next);
    this.save();
    return true;
  }

  /** Gold is worth little here: ten pieces make a button. Returns how many buttons this gold has completed. */
  addGold(amount) {
    const count = () => Math.min(MOST_BUTTONS_FOUND, Math.floor(this.goldFound / GOLD_PER_BUTTON));
    const before = count();
    this.goldFound += Math.max(0, amount);
    const gained = count() - before;
    if (gained > 0) this.change(addButtons(this.run, gained));
    return gained;
  }

  /** Gold that a blow has knocked out of somebody's pocket. Returns what to call it. */
  pocketGold(amount) {
    const buttons = this.addGold(amount);
    if (buttons === 0) return `+${amount} coins`;
    this.save();
    return `+${buttons} ${buttons === 1 ? 'BUTTON' : 'BUTTONS'}`;
  }

  /** What was in a chest, in a few words each. Of a treasure of the campaign only buttons and things for the pouch are left. */
  takeLoot({ gold = 0, consumable = null }) {
    const buttons = this.addGold(gold);
    const parts = buttons > 0 ? [`+${buttons} ${buttons === 1 ? 'button' : 'buttons'}`] : [];
    if (CONSUMABLES[consumable]) {
      const next = addSupply(this.run, consumable);
      if (next !== this.run) parts.push(`+1 ${CONSUMABLES[consumable].name}`);
      this.change(next);
    }
    this.save();
    return parts;
  }

  // -------------------------------------------------------------------------
  // What means something only in the campaign
  // -------------------------------------------------------------------------
  addBondPoints() {
    return null;
  }

  recordDefeatedEnemy() {}

  // -------------------------------------------------------------------------
  // How it ended
  // -------------------------------------------------------------------------
  /**
   * The battle is decided. `units` are all units, `turns` the turns the company has had, `valor` what is left of it and `tale` the
   * living state of the battle. Returns the run as it goes on.
   */
  settle(outcome, { units, turns, valor, tale }) {
    const fought = units.filter(({ heroId }) => heroId);
    const heroes = Object.fromEntries(
      fought.map(({ heroId, alive, hp, mp, stats }) => [heroId, { hp: alive ? hp / stats.maxHp : 0, mp: mp / Math.max(1, stats.maxMp) }])
    );
    const standingCards = units.filter(({ alive, team, cardId }) => alive && team === 'player' && cardId).map(({ cardId }) => cardId);
    this.change(settleBattle(this.run, { outcome, heroes, turns, valor, used: tale.used, tally: tale.tally, standingCards }));
    this.save();
    return this.run;
  }

  /** The battle was left before it was decided. It begins again from its preparation. */
  interrupt() {
    this.change(resumeRun(this.run));
    this.save();
  }
}
