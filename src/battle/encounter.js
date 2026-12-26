// What a battle takes from the campaign and gives back to it: who stands where when it starts, what a walk, a level
// or a boss phase changes on the way, and what a victory pays. No rendering, DOM or timers here, so the game and the
// playtest lab (tools/playtest) go by the same rules.
//
// `ledger` is the campaign or, in The Endless Sky, the voyage under way (src/voyage/ledger.js). What only a battle of the
// campaign does, asks for `campaign`.
//
// `battle` is anything that keeps count of a battle in these fields; the game passes itself:
//   encounter        { kind: 'chapter' | 'contract' | 'arena' | 'voyage', def, party, veteran, wave }
//   units            everyone in the battle, the fallen as well
//   squadCaptainId   the hero whose aura the company fights under
//   battleStats      heroId -> { damage, healing, kills }
//   valor            the shared Valor of the company, 0 to MAX_VALOR
//   heroKoCount, playerTurns, valorUsedCount, battleExpTotal

import { CONSUMABLES } from '../data/runes.js';
import { CAPTAIN_AURAS } from '../data/skillTrees.js';
import { VETERAN_LEVELS } from '../data/contracts.js';
import { getHeroRole } from '../data/roster.js';
import {
  addCaptainBonus,
  applyStepSurface,
  collectChestAt,
  createEnemyUnit,
  createHeroUnit,
  faceToward,
  tickSurfaces,
} from './rules.js';

const GALE_THEMES = ['highland', 'canyon', 'harbor']; // the sky of a boss phase turns to wind here, elsewhere to eclipse
const MAX_VALOR = 100;
const NO_DEEDS = { damage: 0, healing: 0, kills: 0 };

// ---------------------------------------------------------------------------
// The start
// ---------------------------------------------------------------------------
/** Who fights on which tile, as [{ id, gx, gz }]. Contracts fill deploySpots, chapters place the squad on heroSpawns. */
export function placeParty(ledger, def, party) {
  const isUnlocked = (id) => ledger.unlockedHeroes.includes(id);
  if (def.deploySpots) return party.map((id, i) => ({ id, ...def.deploySpots[i] })).filter(({ id }) => isUnlocked(id));
  const cap = def.maxParty || def.heroSpawns.length;
  const chosen = (party?.length ? party : ledger.getDefaultBattleParty(def)).filter(isUnlocked).slice(0, cap);
  const usedIdx = new Set();
  return chosen.map((id) => {
    let idx = def.heroSpawns.findIndex((s, i) => s.id === id && !usedIdx.has(i));
    if (idx < 0) idx = def.heroSpawns.findIndex((_, i) => !usedIdx.has(i));
    usedIdx.add(idx);
    return { id, gx: def.heroSpawns[idx].gx, gz: def.heroSpawns[idx].gz };
  });
}

/** The mode of the campaign with the strength it gives the foes of this battle, see DIFFICULTY_MODES. A voyage has winds instead. */
function getFoeStrength(ledger, def) {
  const mode = ledger.getDifficulty();
  const isOpening = def.id === 1 || !ledger.completedChapters.includes(1) || ledger.world.ngPlusCount > 0;
  return isOpening ? { ...mode, ...mode.opening } : mode;
}

/** A hero of the company, just as the ledger knows them. */
export function createPartyHero(ledger, id, { gx, gz, captainAura }) {
  const { total: stats } = ledger.getHeroComputedStats(id);
  const { hp, mp } = ledger.getHeroVitals(id, captainAura);
  const bonds = ledger.getHeroBondsMap(id);
  const loadout = ledger.getHeroBattleLoadout(id);
  return createHeroUnit(id, { level: ledger.heroes[id].level, stats, gx, gz, hp, mp, bonds, loadout, captainAura });
}

/**
 * Everyone who is there when the battle starts, with the captain and the Valor the company begins with. A `def` may bring an
 * aura of its own.
 */
export function createEncounterUnits(ledger, { def, party, veteran }) {
  const placed = placeParty(ledger, def, party);
  const captainId = ledger.getSquadCaptain(placed.map(({ id }) => id));
  const captainAura = def.captainAura ?? CAPTAIN_AURAS[captainId] ?? null;
  const heroes = placed.map(({ id, gx, gz }) => createPartyHero(ledger, id, { gx, gz, captainAura }));
  const difficulty = getFoeStrength(ledger, def);
  const extraLevels = (veteran ? VETERAN_LEVELS : 0) + (ledger.world.ngPlusCount || 0) * 2;
  const enemies = def.enemies.map((spawn, i) => createEnemyUnit(spawn, i, extraLevels, difficulty));
  return { units: [...heroes, ...enemies], captainId, valor: captainAura?.startValor || 0 };
}

/** The empty sheet that bookEvent() fills in, for everyone who fights. */
export const createBattleStats = (units) =>
  Object.fromEntries(units.filter((u) => u.heroId).map((u) => [u.heroId, { ...NO_DEEDS }]));

// ---------------------------------------------------------------------------
// On the way
// ---------------------------------------------------------------------------
/**
 * Call it for whoever is next. A round is over when somebody has a second turn in it; fire, ice and wet ground then
 * last one round less. Returns true when some of it is gone.
 */
export function tickRound(grid, units, unit, roundActors) {
  const isNewRound = roundActors.has(unit.id);
  if (isNewRound) roundActors.clear();
  roundActors.add(unit.id);
  return isNewRound && tickSurfaces(grid, units);
}

/**
 * Puts a unit where its walk ends, looking the way of its last step, and returns the `chest` it opens and the
 * `scorch` it steps into, or null.
 */
export function finishWalk(grid, units, unit, path) {
  const { gx, gz } = path.at(-1);
  if (path.length > 1) faceToward(unit, gx, gz, path.at(-2));
  Object.assign(unit, { gx, gz, moved: true, tilesMovedThisTurn: path.length - 1 });
  if (grid.tale) unit.walkedPath = path;
  return { chest: collectChestAt(grid, unit), scorch: applyStepSurface(grid, unit, units) };
}

/** A boss phase stirs a clear sky up. Returns the new weather, or null when it stays as it is. */
export function getPhaseWeather(weather, theme) {
  if (weather !== 'clear') return null;
  return GALE_THEMES.includes(theme) ? 'gale' : 'eclipse';
}

/** Pays the loot of a battlefield chest and returns what it was, in words. */
export function grantChestLoot(campaign, loot = {}) {
  const { added, overflowGold } = campaign.takeFind(loot);
  const { gold, shards, consumable, item } = loot;
  return [
    gold > 0 && `+${gold} G`,
    shards > 0 && `+${shards} Sky-Shard${shards > 1 ? 's' : ''}`,
    added > 0 && `+1 ${CONSUMABLES[consumable].name}`,
    overflowGold > 0 && `+${overflowGold} G`,
    item && `+${item}`,
  ].filter(Boolean);
}

/** Fills the shared Valor meter, which stops at its brim. */
export function gainValor(battle, amount) {
  battle.valor = Math.min(MAX_VALOR, battle.valor + amount);
}

/**
 * Books what an event of the rules means beyond the battlefield: deeds and knock-outs for the report, Valor for the
 * company, gold, bonds and the bestiary for the ledger. `attacker` is whoever used the skill. Returns what is worth telling:
 * the bond that grew, or what to call the gold.
 */
export function bookEvent(ledger, battle, event, attacker = null) {
  const { type, unit, amount, killed } = event;
  if (type === 'valor') gainValor(battle, amount);
  if (type === 'steal') return ledger.pocketGold(amount);
  if (type === 'bond') {
    const bond = ledger.addBondPoints(event.a, event.b, amount);
    // Rank A unlocks the Chain Assist right away.
    if (bond?.leveledUp) for (const u of battle.units) if (u.heroId) u.bonds = ledger.getHeroBondsMap(u.heroId);
    return bond;
  }
  const doer = { damage: attacker, heal: attacker, assist: event.ally, reaction: event.actor }[type];
  const deeds = battle.battleStats[doer?.heroId];
  if (type === 'heal') {
    if (deeds) deeds.healing += amount;
  } else if (type === 'damage' || type === 'assist' || type === 'reaction') {
    if (deeds) deeds.damage += amount;
    if (deeds && killed) deeds.kills += 1;
    if (killed && unit.team === 'enemy' && unit.archetype) ledger.recordDefeatedEnemy(unit.archetype);
    if (killed && unit.heroId) battle.heroKoCount += 1;
  }
  return null;
}

/** Gives a hero in the battle what the campaign says about the new level: stats, skills, some HP and all MP. */
function raiseLevel(campaign, hero, newLevel) {
  const stats = addCaptainBonus(campaign.getHeroComputedStats(hero.heroId).total, hero.captainAura);
  const hpGain = Math.max(15, stats.maxHp - hero.stats.maxHp);
  const loadout = campaign.getHeroBattleLoadout(hero.heroId);
  hero.level = newLevel;
  hero.role = getHeroRole(hero.heroId, newLevel, loadout.branch);
  hero.skills = loadout.skills;
  hero.skillRanks = loadout.skillRanks;
  hero.stats = stats;
  hero.hp = Math.min(stats.maxHp, hero.hp + hpGain);
  hero.mp = stats.maxMp;
}

/** Pays the EXP of one action, and lets the hero grow at once when it is enough. Returns what grantExp() says. */
export function earnExp(campaign, battle, hero, exp) {
  battle.battleExpTotal += exp;
  const growth = campaign.grantExp(hero.heroId, exp);
  if (growth.leveledUp) raiseLevel(campaign, hero, growth.newLevel);
  if (growth.promotion) hero.promoted = true;
  return growth;
}

// ---------------------------------------------------------------------------
// The end
// ---------------------------------------------------------------------------
function findMvp(deployed, battleStats) {
  let mvp = null;
  let bestScore = -1;
  for (const u of deployed) {
    const st = battleStats[u.heroId] || NO_DEEDS;
    const score = st.damage + st.healing * 1.15 + st.kills * 35;
    if (score > bestScore) {
      bestScore = score;
      mvp = { heroId: u.heroId, name: u.name, ...st, bonusSp: 25, bonusExp: 25 };
    }
  }
  return mvp;
}

/** Pays the bonus objective, if it was met, and returns it for the result window. */
function settleBonusObjective(campaign, battle, deployed) {
  const { heroKoCount: koCount, playerTurns: turns, valorUsedCount: valorUsed } = battle;
  const bonusTarget = battle.encounter.def.bonusObjective || {
    label: koCount === 0 ? 'Unbroken Line (Zero Hero KOs)' : 'Swift Command (≤ 14 Hero Turns)',
    check: () => koCount === 0,
    gold: 65,
    shards: 1,
    sp: 25,
  };
  const isCleared = typeof bonusTarget.check === 'function' ? bonusTarget.check({ turns, koCount, valorUsed }) : koCount === 0;
  if (!isCleared) return null;
  const { label } = bonusTarget;
  const [gold, shards, sp] = [bonusTarget.gold || 65, bonusTarget.shards || 1, bonusTarget.sp || 25];
  campaign.grantRewards({ gold, shards, rep: 15 });
  for (const u of deployed) campaign.grantSp(u.heroId, sp);
  return { label, gold, shards, sp };
}

/**
 * Everything a victory pays, for the result window: skill points, MVP, bonus objective, reserve EXP and rewards. The
 * campaign settles quests and saves once, when all of it is paid.
 */
export const settleVictory = (campaign, battle) => campaign.batch(() => payVictory(campaign, battle));

function payVictory(campaign, battle) {
  const { encounter, units, battleStats, playerTurns } = battle;
  const { def, kind, veteran, wave } = encounter;
  const deployed = units.filter((u) => u.heroId);
  campaign.keepFinds();
  campaign.recordBattleVitals(deployed);
  if (kind !== 'arena') campaign.passTime(); // ten waves in the arena are one long afternoon

  const spGrants = {};
  for (const u of deployed) {
    const earnedSp = 20 + (battleStats[u.heroId] || NO_DEEDS).kills * 10 + (u.alive ? 5 : 0);
    campaign.grantSp(u.heroId, earnedSp);
    spGrants[u.heroId] = earnedSp;
  }
  const mvp = findMvp(deployed, battleStats);
  if (mvp) campaign.recordBattleMvp(mvp.heroId);
  const bonusObjective = settleBonusObjective(campaign, battle, deployed);

  const reserveExp = Math.max(12, Math.round((battle.battleExpTotal / Math.max(1, deployed.length)) * 0.5));
  const reserveUpdates = campaign.grantReserveExp(deployed.map((u) => u.heroId), reserveExp);
  const baseReward =
    kind === 'arena'
      ? { ...campaign.recordArenaWave(wave), arenaWave: wave }
      : kind === 'contract'
        ? campaign.completeContract(def.id, { turns: playerTurns, veteran })
        : campaign.completeChapter(def.id);
  const goldMult = CAPTAIN_AURAS[battle.squadCaptainId]?.goldMult;
  if (goldMult && baseReward?.goldEarned > 0) {
    const extraGold = Math.round(baseReward.goldEarned * (goldMult - 1));
    if (extraGold > 0) {
      campaign.gold += extraGold;
      baseReward.goldEarned += extraGold;
      campaign.save();
    }
  }
  return { ...baseReward, reserveUpdates, spGrants, mvp, bonusObjective };
}
