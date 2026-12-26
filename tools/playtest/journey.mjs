// How strong is the company when a fight opens? A traveler plays the whole campaign on the real CampaignState: talks
// to people, takes quests, duels, shops, learns skills and fights every battle with the rules of the game. The save
// from the moment a fight opens is what the battle reports start from.
//
// What a traveler does is an assumption, so it is written down in TRAVELERS and in the comments below. What it earns,
// pays and becomes is not: that is all counted by the game itself.

import { findWay } from '../../src/data/areas.js';
import { getCityScenes } from '../../src/data/cityScenes.js';
import { TOWNSFOLK } from '../../src/data/townsfolk.js';
import { TRIAD_CARDS, TRIAD_CHALLENGERS, TRIAD_TOURNAMENTS, getTournamentRound } from '../../src/data/triad.js';
import { WORLD_CITIES, WORLD_SHOPS } from '../../src/data/worldData.js';
import { Battle, playBattle } from './battle.mjs';
import { FIGHTS, deploy, getFight, pickParty } from './fights.mjs';
import { goShopping, trainHeroes } from './outfit.mjs';
import { createDice, mixSeed, withDice } from './random.mjs';
import { saveCampaign, startCampaign } from './saves.mjs';
import { createStrategy } from './strategies.mjs';
import { nameRound, pickSpoil, pickStrongestDeck, playMatch, sumDeck, takeHand } from './triad.mjs';

/**
 *   sideFights   bounties and contracts taken before each chapter, the easiest first
 *   talks        share of the townspeople and secrets the traveler comes across
 *   duels        attempts at each card challenger per visit; 0 only plays the one the story asks for
 *   cups         how often the entry fee of a cup is paid before the traveler gives it up
 *   buysSingles  after a row of lost duels, buys the card that helps this hand most instead of a pack
 *   forge        uses the anvil, runes, card junctions and bond scenes
 */
export const TRAVELERS = {
  novice: { sideFights: 1, talks: 0.3, duels: 1, cups: 1, forge: false, battle: 'beginner', triad: 'beginner' },
  story: { sideFights: 0, talks: 0, duels: 0, cups: 0, forge: false, battle: 'careful', triad: 'casual' },
  chooser: { sideFights: 0, talks: 0, duels: 0, cups: 0, buysSingles: true, forge: false, battle: 'careful', triad: 'casual' },
  normal: { sideFights: 2, talks: 0.6, duels: 2, cups: 3, forge: true, battle: 'careful', triad: 'casual' },
  thorough: { sideFights: Infinity, talks: 1, duels: 5, cups: 10, forge: true, battle: 'careful', triad: 'good' },
};

const DUEL_FOR_THE_STORY = 'astrid_table'; // opens the Watchtower
const MAX_STORY_DUELS = 40; // if the way is still closed then, the lab lets that one pass as well, and reports it
const CARDS_AFTER = 3; // duels lost in a row before the traveler buys cards
const TRIES = 3; // defeats in a row before the traveler looks for something easier
const MAX_DEFEATS = 9; // then the lab lets it pass and reports it

const sumLevels = (camp, ids) => ids.reduce((sum, id) => sum + camp.heroes[id].level, 0);
const getAverageLevel = (camp, ids) => sumLevels(camp, ids) / ids.length;

export class Journey {
  /** `from` names the traveler, `seed` the dice of its battles, duels, packs and chance finds. */
  constructor({ from = 'normal', seed = 1, onStep = () => {} }) {
    this.habits = TRAVELERS[from];
    this.seed = mixSeed('journey', from, seed);
    this.dice = createDice(this.seed);
    this.camp = startCampaign();
    this.onStep = onStep;
    this.moments = {}; // fight key -> { opens, ready, played }, and `end` when the story is over
    this.album = {}; // challenger id or round of a cup -> the deck the traveler had at the first match
    this.steps = []; // every fight played: see fight()
    this.ledger = []; // { step, source, gold, shards, reputation }
    this.duels = {}; // challenger or cup id -> { played, isWon, isForced }
    this.chances = new Map(); // which people and secrets this traveler finds
    this.fightCount = 0;
    this.lastTry = new Map(); // challenger or cup id -> how many fights had been fought then
  }

  /** Plays to the end of the story. */
  run() {
    return withDice(createDice(mixSeed(this.seed, 'world')), () => {
      this.visitTowns();
      for (let chapter = this.nextChapter(); chapter; chapter = this.nextChapter()) {
        for (let i = 0; i < this.habits.sideFights; i++) {
          const side = this.findSideFights(chapter.level + 1)[0];
          if (!side) break;
          this.attempt(side, 1);
        }
        this.winStory(chapter);
      }
      this.moments.end = this.takeMoment(getFight('arena:1'));
      return this;
    });
  }

  // -------------------------------------------------------------------------
  // Money
  // -------------------------------------------------------------------------
  /** Runs an action and books what it earned or cost. */
  book(source, action) {
    const { camp, ledger } = this;
    const { gold, world: { shards, reputation } } = camp;
    const result = action();
    const entry = { step: this.steps.length, source, gold: camp.gold - gold, shards: camp.world.shards - shards, reputation: camp.world.reputation - reputation };
    if (entry.gold || entry.shards || entry.reputation) ledger.push(entry);
    return result;
  }

  // -------------------------------------------------------------------------
  // Fights
  // -------------------------------------------------------------------------
  listOpen(filter = () => true) {
    return FIGHTS.filter((fight) => fight.isOpen(this.camp) && !fight.isWon(this.camp) && filter(fight));
  }

  nextChapter() {
    return this.listOpen((fight) => fight.isStory).sort((a, b) => a.def.id - b.def.id)[0] ?? null;
  }

  /** Bounties and contracts whose notice does not frighten the traveler, the easiest first. */
  findSideFights(maxLevel) {
    const { camp } = this;
    return this.listOpen((fight) => {
      const level = getAverageLevel(camp, pickParty(camp, fight));
      return !fight.isStory && fight.level <= Math.max(maxLevel, level + 1) && !this.wasLostLately(fight);
    });
  }

  wasLostLately(fight) {
    const last = this.steps.findLast((step) => step.key === fight.key);
    return !!last && last.result !== 'victory' && this.steps.length - this.steps.indexOf(last) < 4;
  }

  /** Fights until the battle is won or `tries` are used up. Returns whether it was won. */
  attempt(fight, tries = TRIES) {
    for (let i = 0; i < tries; i++) {
      this.visitTowns();
      if (this.fight(fight) === 'victory') {
        this.visitTowns();
        return true;
      }
    }
    return false;
  }

  /** A chapter has to be won. After a few defeats the traveler trains, and in the end the lab lets it pass. */
  winStory(chapter) {
    let defeats = 0;
    while (!chapter.isWon(this.camp)) {
      if (this.attempt(chapter)) return;
      defeats += TRIES;
      if (defeats >= MAX_DEFEATS) {
        this.book('chapter', () => this.camp.completeChapter(chapter.def.id));
        this.steps.at(-1).isForced = true;
        this.visitTowns();
        return;
      }
      this.train();
    }
  }

  /** Something easier for the EXP: an open side fight, else one that was won before. */
  train() {
    const { camp } = this;
    const level = getAverageLevel(camp, camp.unlockedHeroes);
    const [side] = this.findSideFights(level);
    const known = FIGHTS.filter((fight) => fight.isWon(camp) && fight.isOpen(camp)).at(-1);
    if (side || known) this.attempt(side || known, 1);
  }

  fight(fight) {
    const { camp, habits } = this;
    this.book('travel', () => camp.travelToCity(fight.cityId));
    this.book('inn', () => camp.restAtCity());
    this.moments[fight.key].played ??= this.takeMoment(fight);
    const party = pickParty(camp, fight);
    const step = { key: fight.key, code: fight.code, party, level: getAverageLevel(camp, party), goldBefore: camp.gold };
    this.steps.push(step); // first, so that the ledger books the reward after the fight
    const encounter = this.book('travel', () => deploy(camp, fight, party));
    const seed = mixSeed(this.seed, fight.key, this.fightCount++);
    const battle = new Battle(camp, encounter, { dice: createDice(seed) });
    const source = fight.isStory ? 'chapter' : fight.kind === 'chapter' ? 'bounty' : 'contract';
    this.book(source, () => playBattle(battle, createStrategy(habits.battle, createDice(seed + 1))));
    const { result, round: rounds, playerTurns: heroTurns } = battle;
    Object.assign(step, { result, rounds, heroTurns, levelAfter: getAverageLevel(camp, party) });
    this.onStep(step, this);
    return result;
  }

  /** Remembers the company of the first time a fight is open, and of the first time it is up to the level shown. */
  takeMoments() {
    const { camp, moments } = this;
    let save = null;
    for (const fight of FIGHTS) {
      if (!fight.isOpen(camp) || moments[fight.key]?.ready) continue;
      save ??= saveCampaign(camp);
      const moment = this.takeMoment(fight, save);
      moments[fight.key] ??= { opens: moment, ready: null, played: null };
      if (moment.level >= fight.level - 0.25) moments[fight.key].ready = moment;
    }
  }

  takeMoment(fight, save = saveCampaign(this.camp)) {
    const { camp, steps } = this;
    const party = pickParty(camp, fight);
    return { save, party, level: getAverageLevel(camp, party), step: steps.length, gold: camp.gold, reputation: camp.world.reputation };
  }

  // -------------------------------------------------------------------------
  // Towns
  // -------------------------------------------------------------------------
  /** A tour of every town that is open: everything new gets a look, then the money goes where it helps most. */
  visitTowns() {
    const { camp, habits } = this;
    const listOpenTowns = () => WORLD_CITIES.filter((city) => camp.isCityUnlocked(city.id));
    for (let seen = 0; seen < listOpenTowns().length; ) {
      const towns = listOpenTowns();
      seen = towns.length;
      for (const city of towns) this.visitTown(city);
    }
    goShopping(this, habits);
    this.book('bonds', () => trainHeroes(camp, habits));
    this.takeMoments();
  }

  comesAcross(id) {
    if (!this.chances.has(id)) this.chances.set(id, this.dice() < this.habits.talks);
    return this.chances.get(id);
  }

  visitTown(city) {
    const { camp } = this;
    this.book('travel', () => camp.travelToCity(city.id));
    for (const scene of getCityScenes(city.id)) {
      if (findWay(city.id, scene.id, camp)) this.visitScene(scene, city); // an area may open later than its city
    }
  }

  visitScene(scene, city) {
    const { camp } = this;
    for (const secret of camp.getSceneSecrets(scene.id)) {
      if ((secret.isHiddenUntil?.(camp) ?? true) && this.comesAcross(secret.id)) {
        this.book('secret', () => camp.discoverSecret(city.id, secret.id));
      }
    }
    for (const person of TOWNSFOLK[scene.id] || []) {
      if (this.comesAcross(person.id)) this.book('people', () => camp.meetTownsfolk(person.id));
    }
    for (const spot of scene.spots) {
      const isThere = (spot.isHiddenUntil?.(camp) ?? true) && (spot.isUnlocked?.(camp) ?? true);
      if (!isThere) continue;
      if (spot.questId) this.book('quest', () => camp.acceptQuest(spot.questId));
      if (spot.kind === 'npc') this.meet(spot, city);
      if (spot.kind === 'tournament' && this.habits.cups > 0) this.playCup(spot.tournamentId);
    }
  }

  meet(spot, city) {
    const { camp } = this;
    if (spot.challengerId && (spot.challengerRequires?.(camp) ?? true)) this.challenge(spot.challengerId, city.id);
    if (spot.recruitHeroId && (spot.recruitRequires?.(camp) ?? true)) {
      this.book('quest', () => camp.recruitHero(spot.recruitHeroId));
    }
  }

  // -------------------------------------------------------------------------
  // Cards
  // -------------------------------------------------------------------------
  /** New since the last fight: nobody loses to the same person all evening. */
  isWorthATry(id) {
    if (this.lastTry.get(id) === this.steps.length) return false;
    this.lastTry.set(id, this.steps.length);
    return true;
  }

  challenge(challengerId, cityId) {
    const { camp, habits } = this;
    const isNeeded = () => challengerId === DUEL_FOR_THE_STORY && !camp.isCityUnlocked('watchtower_outpost');
    if (habits.duels === 0 && !isNeeded()) return;
    if (camp.triad.beatenChallengers.includes(challengerId) || !this.isWorthATry(challengerId)) return;
    const table = TRIAD_CHALLENGERS.find((c) => c.id === challengerId);
    const tally = (this.duels[challengerId] ??= { played: 0, isWon: false });
    for (let i = 1; !tally.isWon && (i <= habits.duels || (isNeeded() && i <= MAX_STORY_DUELS)); i++) {
      tally.played += 1;
      tally.isWon = this.playTable(table, { id: challengerId, challengerId, cityId }) === 'win';
      if (!tally.isWon && i % CARDS_AFTER === 0) this.buyCards(table);
    }
    if (isNeeded()) {
      tally.isForced = true;
      this.book('duel', () => camp.recordTriadMatch(challengerId, 'win', { cityId }));
    }
  }

  /** Sits down with the strongest five cards the table allows and takes the best spoil after a win. */
  playTable(table, { id, challengerId, cityId }) {
    const { camp, habits, dice } = this;
    takeHand(camp, table.maxStars);
    this.album[id] ??= [...camp.triad.deck];
    const { outcome } = playMatch({ table, playerDeck: camp.triad.deck, skill: habits.triad, dice });
    this.book('duel', () => camp.recordTriadMatch(challengerId, outcome, { cityId }));
    if (outcome === 'win') this.book('duel', () => camp.addTriadCard(pickSpoil(table.deck, camp.triad.ownedCards)));
    return outcome;
  }

  playCup(tournamentId) {
    const { camp, habits } = this;
    const tally = (this.duels[tournamentId] ??= { played: 0, isWon: false });
    if (tally.isWon || tally.played >= habits.cups || !this.isWorthATry(tournamentId)) return;
    takeHand(camp, TRIAD_TOURNAMENTS.find(({ id }) => id === tournamentId).maxStars); // the desk weighs it first
    if (!this.book('cup', () => camp.enterTournament(tournamentId)).ok) return;
    tally.played += 1;
    let status = 'advanced';
    while (status === 'advanced' || status === 'replay') {
      const { tournament, round } = camp.getTournamentRun();
      const table = getTournamentRound(tournament, round);
      const outcome = this.playTable(table, { id: nameRound(tournament, round), challengerId: table.challenger, cityId: tournament.cityId });
      ({ status } = this.book('cup', () => camp.finishTournamentRound(outcome)));
    }
    tally.isWon = status === 'champion';
  }

  /** One pack from the card stalls, or the one card that makes the hand for this table stronger than any other. */
  buyCards({ maxStars }) {
    const { camp, habits } = this;
    const { ownedCards } = camp.triad;
    const stalls = Object.values(WORLD_SHOPS).filter((shop) => camp.isCityUnlocked(shop.cityId) && shop.kind === 'card');
    const listOffers = (goods) => stalls.flatMap((shop) => shop[goods].filter(({ minRep }) => camp.world.reputation >= minRep).map(({ id }) => id));
    if (!habits.buysSingles) {
      const [packId] = listOffers('packs');
      if (packId) this.book('cards', () => camp.buyBoosterPack(packId));
      return;
    }
    const rate = (cards) => sumDeck(pickStrongestDeck(cards, maxStars));
    const [best] = listOffers('cards')
      .filter((id) => camp.canGainCard(id) && camp.gold >= TRIAD_CARDS[id].price)
      .map((id) => ({ id, gain: rate({ ...ownedCards, [id]: (ownedCards[id] || 0) + 1 }) - rate(ownedCards) }))
      .sort((a, b) => b.gain - a.gain);
    if (best?.gain > 0) this.book('cards', () => camp.buyCard(best.id));
  }
}
