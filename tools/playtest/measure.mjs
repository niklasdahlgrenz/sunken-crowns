// Plays one battle and counts what matters to a player: who won, how long it took, who fell, what every skill did,
// and how many turns went by in which nothing happened.

import { Battle, playBattle } from './battle.mjs';
import { changeBattle, changeCompany, changeDefinition } from './experiments.mjs';
import { deploy, getFight, pickParty } from './fights.mjs';
import { createDice, mixSeed } from './random.mjs';
import { loadCampaign } from './saves.mjs';
import { createStrategy } from './strategies.mjs';

const HURTS = ['damage', 'assist', 'reaction'];
const HELPS = ['heal', 'buff', 'status', 'revive', 'phase', 'keg', 'knockback'];
const isFoe = (unit) => unit.team === 'enemy';

/** Listens to the deeds of a battle. Give `onDeed` to the Battle and read the counts afterwards. */
function createTally() {
  const skills = {}; // skill id -> { uses, damage, healing, kills }, heroes only
  const used = { items: {}, orders: {} };
  const acted = new Set(); // foes who got to do something to somebody
  const phasesBeforeActing = new Map(); // boss -> phases it was beaten into before it did anything
  const turns = { hero: 0, heroIdle: 0, heroApproach: 0, foe: 0, foeIdle: 0 };
  // Blows and crits are those of the heroes' own skills. fromFull counts the foes felled by one of them at full HP.
  const totals = { dealt: 0, taken: 0, friendlyFire: 0, crits: 0, blows: 0, kills: 0, fromFull: 0, union: 0 };
  let current = null; // the turn that is running
  let isInContact = false; // somebody has been hit

  const closeTurn = () => {
    if (!current) return;
    const { unit, hasEffect } = current;
    if (isFoe(unit)) {
      turns.foe += 1;
      if (!hasEffect) turns.foeIdle += 1;
    } else {
      turns.hero += 1;
      if (!hasEffect) turns[isInContact ? 'heroIdle' : 'heroApproach'] += 1;
    }
    current = null;
  };

  const countBlows = (unit, events, entry) => {
    for (const event of events) {
      if (HURTS.includes(event.type)) {
        const isAgainstFoe = isFoe(event.unit);
        if (isAgainstFoe) totals.dealt += event.amount;
        else totals.taken += event.amount;
        if (!isFoe(unit) && !isAgainstFoe) totals.friendlyFire += event.amount;
        if (isAgainstFoe && event.type === 'damage' && event.source === 'valor') totals.union += event.amount;
        if (entry && isAgainstFoe && event.type === 'damage' && event.source === 'skill') {
          totals.blows += 1;
          if (event.crit) totals.crits += 1;
          if (event.killed) {
            totals.kills += 1;
            if (event.amount >= event.unit.stats.maxHp) totals.fromFull += 1;
          }
        }
        if (entry && isAgainstFoe && event.type === 'damage') {
          entry.damage += event.amount;
          if (event.killed) entry.kills += 1;
        }
      } else if (event.type === 'heal' && entry) entry.healing += event.amount;
    }
  };

  const onDeed = (deed) => {
    const { unit, kind, events } = deed;
    if (kind === 'start') {
      closeTurn();
      countBlows(unit, events, null); // burning
      if (unit.alive) current = { unit, hasEffect: false };
      return;
    }
    const isBlow = events.some(({ type }) => HURTS.includes(type));
    const isHelp = events.some(({ type, amount }) => HELPS.includes(type) && !(type === 'heal' && amount === 0 && events.length === 1));
    if (current && (isBlow || isHelp || deed.loot)) current.hasEffect = true;
    let entry = null;
    if (!isFoe(unit) && kind === 'skill') {
      entry = skills[deed.skill.id] ??= { uses: 0, damage: 0, healing: 0, kills: 0 };
      entry.uses += 1;
    }
    if (kind === 'item') used.items[deed.itemId] = (used.items[deed.itemId] || 0) + 1;
    if (kind === 'order') used.orders[deed.orderId] = (used.orders[deed.orderId] || 0) + 1;
    for (const { type, unit: boss } of events) {
      if (type === 'phase' && !acted.has(boss.id)) phasesBeforeActing.set(boss.id, (phasesBeforeActing.get(boss.id) || 0) + 1);
    }
    if (isFoe(unit) && kind === 'skill') acted.add(unit.id);
    countBlows(unit, events, entry);
    if (isBlow) isInContact = true;
  };
  return { skills, used, acted, phasesBeforeActing, turns, totals, onDeed, closeTurn };
}

/**
 * Plays a fight from a save and returns its counts.
 *   moment      { save, party } of a journey; without a party the traveler picks one
 *   difficulty  overrides the mode of the save
 *   changes     experiments to try, see readExperiments()
 *   listen      hears every deed too, to tell the battle in words
 */
export function measureBattle({ key, moment, player, seed, difficulty, changes = [], listen, onStart }) {
  const campaign = loadCampaign(moment.save);
  if (difficulty) campaign.setDifficulty(difficulty);
  changeCompany(campaign, changes);
  const tally = createTally();
  const onDeed = (deed) => {
    tally.onDeed(deed);
    listen?.(deed);
  };
  const fight = getFight(key);
  const encounter = deploy(campaign, { ...fight, def: changeDefinition(fight.def, changes) }, moment.party || pickParty(campaign, fight));
  const battle = new Battle(campaign, encounter, { dice: createDice(mixSeed(seed, 'battle')), onDeed });
  changeBattle(battle, changes);
  onStart?.(battle);
  playBattle(battle, createStrategy(player, createDice(mixSeed(seed, 'player'))));
  tally.closeTurn();

  const heroes = battle.units.filter((unit) => unit.heroId);
  const foes = battle.units.filter(isFoe);
  const bosses = foes.filter((unit) => unit.phases?.length > 0);
  const sum = (list, read) => list.reduce((total, entry) => total + read(entry), 0);
  return {
    result: battle.result,
    rounds: battle.round,
    turns: tally.turns,
    totals: tally.totals,
    lost: heroes.filter((unit) => !unit.alive).length,
    knockOuts: battle.heroKoCount,
    hpLeft: sum(heroes, (unit) => unit.hp) / sum(heroes, (unit) => unit.stats.maxHp),
    silentFoes: foes.filter((unit) => !tally.acted.has(unit.id)).length / foes.length,
    bosses: {
      met: bosses.length,
      silent: bosses.filter((unit) => !unit.alive && !tally.acted.has(unit.id)).length,
      phases: sum(bosses, (unit) => unit.phases.length),
      skipped: sum(bosses, (unit) => tally.phasesBeforeActing.get(unit.id) || 0),
    },
    skills: tally.skills,
    known: Object.fromEntries([...new Set(heroes.flatMap((u) => [u.basicSkill, ...u.skills]))].map((id) => [id, heroes.filter((u) => u.basicSkill === id || u.skills.includes(id)).length])),
    ...tally.used,
  };
}

const addInto = (sums, counts) => {
  for (const [name, value] of Object.entries(counts)) {
    if (typeof value === 'number') sums[name] = (sums[name] || 0) + value;
    else sums[name] = addInto(sums[name] || {}, value);
  }
  return sums;
};

/** Adds up records of measureBattle(), so that parts of a run can be counted apart and put together afterwards. */
export function addUp(records) {
  const sums = { games: 0, wins: 0, timeouts: 0 };
  for (const { result, games, ...counts } of records) {
    if (games === undefined) addInto(sums, { games: 1, wins: Number(result === 'victory'), timeouts: Number(result === 'timeout') });
    addInto(sums, games === undefined ? counts : { games, ...counts });
  }
  return sums;
}

const share = (part, whole) => (whole > 0 ? part / whole : 0);

/**
 * How far a win rate may be off (95%). Battles from the same save are much alike, a short one often comes out the very
 * same, so the campaigns are counted and not the battles. Without at least two campaigns nobody can tell.
 */
export function getWinMargin(byJourney = {}) {
  const rates = Object.values(byJourney).map(({ played, won }) => won / played);
  if (rates.length < 2) return null;
  const mean = rates.reduce((sum, rate) => sum + rate, 0) / rates.length;
  const variance = rates.reduce((sum, rate) => sum + (rate - mean) ** 2, 0) / (rates.length - 1);
  return 2 * Math.sqrt(variance / rates.length);
}

/** The averages of what addUp() returned. */
export function describeSums(sums) {
  const { games, turns, totals, skills, known } = sums;
  const uses = Object.values(skills).reduce((total, { uses: n }) => total + n, 0);
  const skillRows = Object.fromEntries(
    Object.entries(known).map(([id, owners]) => {
      const { uses: n, damage, healing, kills } = skills[id] || { uses: 0, damage: 0, healing: 0, kills: 0 };
      return [id, {
        usesPerBattle: share(n, owners), shareOfActions: share(n, uses),
        damagePerUse: share(damage, n), healingPerUse: share(healing, n), killsPerUse: share(kills, n), uses: n, owners,
      }];
    })
  );
  const [topSkill, top] = Object.entries(skillRows).sort(([, a], [, b]) => b.shareOfActions - a.shareOfActions)[0];
  return {
    games,
    winRate: share(sums.wins, games),
    winMargin: getWinMargin(sums.byJourney),
    timeouts: sums.timeouts,
    rounds: share(sums.rounds, games),
    heroTurns: share(turns.hero, games),
    heroesLost: share(sums.lost, games),
    knockOuts: share(sums.knockOuts, games),
    hpLeft: share(sums.hpLeft, games),
    quietTurns: share(turns.heroIdle + turns.foeIdle, turns.hero + turns.foe),
    approachTurns: share(turns.heroApproach, turns.hero),
    heroQuiet: share(turns.heroIdle, turns.hero),
    foeQuiet: share(turns.foeIdle, turns.foe),
    silentFoes: share(sums.silentFoes, games),
    silentBosses: share(sums.bosses.silent, sums.bosses.met),
    skippedPhases: share(sums.bosses.skipped, sums.bosses.phases),
    critRate: share(totals.crits, totals.blows),
    oneBlowKills: share(totals.fromFull, totals.kills),
    unionShare: share(totals.union, totals.dealt),
    damageDealt: share(totals.dealt, games),
    damageTaken: share(totals.taken, games),
    itemsUsed: share(Object.values(sums.items || {}).reduce((a, b) => a + b, 0), games),
    ordersUsed: share(Object.values(sums.orders || {}).reduce((a, b) => a + b, 0), games),
    topSkill,
    topSkillShare: top.shareOfActions,
    skills: skillRows,
  };
}
