// The playtest lab (tools/playtest) is only worth something if it plays by the rules: its battles end like the same
// battles in the rules of the game, the same seed gives the same result, and no strategy sees or does what a player cannot.

import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';

import {
  advanceClock,
  applyWaitBonus,
  computeReachable,
  createGrid,
  faceToward,
  getBattleResult,
  getEffectiveSkill,
  resolveSkill,
  startTurn,
  tileKey,
} from '../src/battle/rules.js';
import { planEnemyTurn } from '../src/battle/ai.js';
import { createEncounterUnits } from '../src/battle/encounter.js';
import { DEFAULT_TRIAD_DECK, TRIAD_CARDS, TRIAD_CHALLENGERS, TRIAD_TOURNAMENTS, getDeckStars, isUniqueTriadCard } from '../src/data/triad.js';
import { Battle, listSkillOrders, playBattle } from '../tools/playtest/battle.mjs';
import { changeBattle, changeCompany, readExperiments } from '../tools/playtest/experiments.mjs';
import { FIGHTS, deploy, getFight, pickParty } from '../tools/playtest/fights.mjs';
import { doJob } from '../tools/playtest/jobs.mjs';
import { Journey } from '../tools/playtest/journey.mjs';
import { lookAhead } from '../tools/playtest/lookahead.mjs';
import { addUp, describeSums, getWinMargin, measureBattle } from '../tools/playtest/measure.mjs';
import { runJobs } from '../tools/playtest/pool.mjs';
import { createDice } from '../tools/playtest/random.mjs';
import { runBattles } from '../tools/playtest/reportBattles.mjs';
import { loadCampaign, saveCampaign, startCampaign } from '../tools/playtest/saves.mjs';
import { PLAYERS, createStrategy } from '../tools/playtest/strategies.mjs';
import { pickStrongestDeck, playMatch, sumDeck, takeHand } from '../tools/playtest/triad.mjs';

const COMPANY = ['tala', 'kaelen', 'astrid', 'lucian', 'elowen', 'corvus'];

/** A company of the highest level, where no EXP changes anybody in the middle of a battle. */
function createCompany(level = 12) {
  const campaign = startCampaign();
  campaign.unlockedHeroes = [...COMPANY];
  for (const id of COMPANY) campaign.heroes[id].level = level;
  return campaign;
}

function openBattle({ key = 'chapter:3', level, dice = createDice(7), campaign = createCompany(level), ...more } = {}) {
  const fight = getFight(key);
  return new Battle(campaign, deploy(campaign, fight, pickParty(campaign, fight)), { dice, ...more });
}

const describeBoard = ({ units, valor, grid }) =>
  JSON.stringify([
    units.map(({ id, gx, gz, hp, mp, ct, alive, moved, acted, statuses, stats, dir, skills, phaseIndex }) =>
      ({ id, gx, gz, hp, mp, ct, alive, moved, acted, statuses, stats, dir, skills, phaseIndex })),
    valor,
    [...grid.surfaces],
    grid.objects.map(({ intact }) => intact),
  ]);

describe('a battle in the lab', () => {
  test('goes like the same battle in the bare rules, turn by turn', () => {
    // The harbor has neither chests nor kegs, and the mirror gives no Valor orders: what is left are the rules alone.
    const key = FIGHTS.find(({ def }) => !JSON.stringify(def.map).match(/chest|keg/) && def.enemies.length >= 4)?.key || 'chapter:1';
    const lab = [];
    const battle = openBattle({
      key,
      onDeed: ({ unit, kind }) => kind !== 'start' && kind !== 'walk' && lab.push([unit.id, battle.units.map((u) => u.hp)]),
    });
    playBattle(battle, createStrategy('mirror'));

    const campaign = createCompany();
    const fight = getFight(key);
    const encounter = deploy(campaign, fight, pickParty(campaign, fight));
    const grid = createGrid(encounter.def.map);
    const { units } = createEncounterUnits(campaign, encounter);
    const dice = createDice(7);
    const bare = [];
    while (!getBattleResult(units)) {
      const unit = advanceClock(units);
      startTurn(grid, unit, units);
      if (!unit.alive) continue;
      const { path, skill, tx, tz, face } = planEnemyTurn({ grid, units, unit });
      if (path.length > 1) {
        const { gx, gz } = path.at(-1);
        faceToward(unit, gx, gz);
        Object.assign(unit, { gx, gz, moved: true, tilesMovedThisTurn: path.length - 1 });
      }
      if (skill) {
        faceToward(unit, tx, tz);
        resolveSkill({ grid, units, attacker: unit, skill, gx: tx, gz: tz, rng: dice });
      } else applyWaitBonus(unit);
      if (face && !unit.heroId) faceToward(unit, face.gx, face.gz);
      bare.push([unit.id, units.map((u) => u.hp)]);
    }
    assert.equal(battle.result, getBattleResult(units));
    assert.ok(bare.length > 3);
    assert.deepEqual(lab, bare);
  });

  test('refuses what the interface would refuse', () => {
    const battle = openBattle();
    assert.throws(() => battle.give({ do: 'wait' }), /Not allowed/, 'nobody acts before the battle begins');
    battle.begin();
    const { hero, grid, units } = battle;
    const reachable = computeReachable(grid, units, hero);
    const foe = units.find((unit) => !unit.heroId);
    const board = describeBoard(battle);
    const notAllowed = [
      { do: 'move', gx: foe.gx, gz: foe.gz },
      { do: 'move', gx: -1, gz: 0 },
      { do: 'skill', skillId: 'midnight_toll', gx: foe.gx, gz: foe.gz },
      { do: 'item', itemId: 'phoenix_feather', gx: hero.gx, gz: hero.gz },
      { do: 'order', orderId: 'sovereign_union' },
      { do: 'dance' },
    ];
    for (const order of notAllowed) assert.throws(() => battle.give(order), /Not allowed/, JSON.stringify(order));
    assert.equal(describeBoard(battle), board, 'a refused order changes nothing');

    const [goal] = [...reachable.keys()].filter((key) => key !== tileKey(hero.gx, hero.gz)).map((key) => key.split(',').map(Number));
    battle.give({ do: 'move', gx: goal[0], gz: goal[1] });
    assert.throws(() => battle.give({ do: 'move', gx: hero.gx, gz: hero.gz }), /has moved/);
    assert.throws(() => battle.swap('tala', 'elowen'), /before the battle/);
  });

  test('takes the MP a skill costs and strikes only once', () => {
    const battle = openBattle({ key: 'chapter:1' });
    battle.begin();
    const { hero } = battle;
    for (let i = 0; i < 40 && battle.hero && listSkillOrders(battle).length === 0; i++) battle.give({ do: 'wait' });
    const order = listSkillOrders(battle)[0];
    assert.ok(order, 'somebody comes into reach');
    const actor = battle.hero;
    const { mpCost } = getEffectiveSkill(actor, order.skillId, battle.grid);
    const { mp } = actor;
    battle.give(order);
    assert.ok(actor.mp <= mp && (mpCost === 0 || actor.mp < mp || actor.mp === actor.stats.maxMp));
    if (battle.hero === actor) assert.throws(() => battle.give(order), /has acted/);
    assert.ok(hero);
  });
});

describe('the players', () => {
  for (const name of [...PLAYERS, 'mirror']) {
    test(`${name}: thinking changes nothing on the board, and every order is a legal one`, () => {
      const battle = openBattle({ key: 'chapter:3', level: 5 });
      const strategy = createStrategy(name, createDice(3));
      strategy.arrange?.(battle);
      battle.begin();
      for (let i = 0; i < 400 && !battle.result; i++) {
        const board = describeBoard(battle);
        const pouch = JSON.stringify(battle.getItems());
        const order = strategy.decide(battle);
        assert.equal(describeBoard(battle), board, `after thinking about order ${i}`);
        assert.equal(JSON.stringify(battle.getItems()), pouch);
        battle.give(order); // throws when it is not allowed
      }
      assert.ok(battle.result, 'the battle ends');
    });
  }

  test('the expert is not afraid of the next phase of a boss, which has to come anyway', () => {
    const battle = openBattle();
    battle.begin();
    const { grid, hero, units } = battle;
    const boss = units.find((unit) => unit.phases?.length > 0);
    for (const foe of units) if (foe.team === 'enemy' && foe !== boss) Object.assign(foe, { alive: false, hp: 0 });
    const [gx, gz] = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dz]) => [hero.gx + dx, hero.gz + dz])
      .find(([x, z]) => grid.isWalkable(x, z) && !units.some((unit) => unit.alive && unit.gx === x && unit.gz === z));
    Object.assign(boss, { gx, gz, hp: Math.ceil(boss.phases[0].hpBelow * boss.stats.maxHp) });
    const strike = { do: 'skill', skillId: hero.basicSkill, gx, gz };
    assert.ok(lookAhead(battle, [strike]) > lookAhead(battle, [{ do: 'wait' }]));
    battle.give(strike);
    assert.equal(boss.phaseIndex, 1, 'the blow really was the one that starts the phase');
  });

  test('the expert stops thinking when he falls and only the help is left that a dying boss has called', () => {
    const battle = openBattle({ key: 'chapter:7' });
    battle.begin();
    const { hero, units } = battle;
    const boss = units.find((unit) => unit.phases?.some(({ summon }) => summon?.length > 0));
    for (const foe of units) if (foe.team === 'enemy' && foe !== boss) Object.assign(foe, { alive: false, hp: 0 });
    // The fire takes the hero at once, starts the phase on the boss's first turn and kills the boss on the second.
    const phaseIndex = boss.phases.findIndex(({ summon }) => summon?.length > 0);
    Object.assign(boss, { hp: 5, phaseIndex, phases: boss.phases.slice(0, phaseIndex + 1), statuses: { ...boss.statuses, burn: 3 } });
    Object.assign(hero, { alive: false, hp: 0 });
    let looks = 0; // a loop without end has to fail here and not hang
    const { spd } = boss.stats;
    const other = units.find((unit) => unit.team === 'player' && unit !== hero);
    Object.defineProperty(other.stats, 'spd', { configurable: true, enumerable: true, set() {}, get() {
      if (++looks > 100000) throw new Error('the expert never stops thinking');
      return spd;
    } });
    const board = describeBoard(battle);
    assert.ok(Number.isFinite(lookAhead(battle, [{ do: 'wait' }])));
    assert.equal(describeBoard(battle), board, 'and everything is taken back');
  });

  test('nobody can read the dice of the battle', () => {
    let rolls = 0;
    const battle = openBattle({ level: 5, dice: () => (rolls++, 0.5) });
    battle.begin();
    const strategies = [...PLAYERS, 'mirror'].map((name) => createStrategy(name, createDice(3)));
    const before = rolls; // foes may have acted already
    for (const strategy of strategies) strategy.decide(battle);
    assert.equal(rolls, before);
    assert.ok(!Object.values(battle).some((value) => typeof value === 'function' && value() === 0.5), 'the dice are private');
  });
});

describe('campaigns', () => {
  let journey;
  before(() => {
    journey = new Journey({ from: 'story', seed: 1 }).run();
  });

  test('a saved company comes back as it was', () => {
    const campaign = createCompany(6);
    campaign.gold = 777;
    const text = saveCampaign(loadCampaign(saveCampaign(campaign))); // opening a save may hand out a new quest, once
    assert.ok(saveCampaign(loadCampaign(text)) === text);
    assert.deepEqual([loadCampaign(text).gold, loadCampaign(text).heroes.tala.level], [777, 6]);
  });

  test('a traveler plays every chapter in turn and never owes money', () => {
    const chapters = FIGHTS.filter((fight) => fight.isStory).map(({ def }) => def.id).sort((a, b) => a - b);
    assert.deepEqual(chapters.filter((id) => !journey.camp.completedChapters.includes(id)), []);
    let gold = startCampaign().gold;
    for (const entry of journey.ledger) assert.ok((gold += entry.gold) >= 0, `${entry.source} at step ${entry.step}`);
    assert.equal(gold, journey.camp.gold, 'the ledger explains every coin');
  });

  test('the same seed travels the same way', () => {
    const again = new Journey({ from: 'story', seed: 1 }).run();
    assert.deepEqual(again.steps, journey.steps);
    assert.ok(saveCampaign(again.camp) === saveCampaign(journey.camp));
  });

  test('the same seed gives the same report, however the work is shared out', async () => {
    const moments = [journey.moments['chapter:2'].played];
    const job = (first, games) => ({ job: 'battles', key: 'chapter:2', moments, player: 'careful', seed: 5, first, games });
    const whole = describeSums(doJob(job(0, 4)));
    const parts = describeSums(addUp([doJob(job(0, 2)), doJob(job(2, 2))]));
    const threads = describeSums(addUp(await runJobs([job(0, 2), job(2, 2)], { workers: 2 })));
    for (const report of [parts, threads]) {
      for (const name of ['games', 'winRate', 'rounds', 'heroesLost', 'topSkill']) assert.equal(report[name], whole[name], name);
    }
    assert.equal(whole.games, 4);
  });

  test('a fight after the end of the story is fought by as many heroes as it has seats', async () => {
    const [entry] = await runBattles({
      runJobs: async (jobs) => jobs.map(doJob),
      journeys: { story: [journey] }, fights: ['veteran:ctr_terrace_scouts'], players: ['aggressive'], games: 2, seed: 1,
    });
    const basicSkills = Object.entries(entry.sums.known).filter(([id]) => id.startsWith('basic_')); // everybody has one
    assert.equal(basicSkills.reduce((heroes, [, owners]) => heroes + owners, 0), entry.games * getFight(entry.key).seats);
  });

  test('the counts of a battle add up', () => {
    const moment = journey.moments['chapter:2'].played;
    let blows = 0;
    const record = measureBattle({
      key: 'chapter:2', moment, player: 'aggressive', seed: 9,
      listen: ({ unit, kind, events }) => {
        if (unit.heroId && kind === 'skill') for (const e of events) if (e.type === 'damage' && !e.unit.heroId) blows += e.amount;
      },
    });
    const bySkill = Object.values(record.skills).reduce((sum, { damage }) => sum + damage, 0);
    assert.equal(bySkill, blows);
    assert.ok(record.totals.dealt >= blows);
    const { hero, heroIdle, heroApproach } = record.turns;
    assert.ok(heroIdle + heroApproach <= hero);
  });
});

test('the margin of a win rate counts campaigns and not battles', () => {
  const [few, many] = [10, 1000].map((played) => getWinMargin({ 0: { played, won: played / 2 }, 1: { played, won: played } }));
  assert.equal(few, many);
  assert.equal(few, 0.5); // 50% and 100%: 75% on average, give or take 50 points
  assert.equal(getWinMargin({ 0: { played: 1000, won: 500 } }), null, 'one campaign alone says nothing about others');
});

describe('what-ifs', () => {
  test('change what their names say and nothing else', () => {
    const company = createCompany();
    changeCompany(company, readExperiments('noAnvil,starterGear'));
    assert.deepEqual(company.world.itemUpgrades, {});
    assert.deepEqual(company.heroes.tala.equip, startCampaign().heroes.tala.equip);

    const [plain, changed] = [openBattle(), openBattle()];
    changeBattle(changed, readExperiments('critCap:5,foeHp:2'));
    for (const [i, unit] of plain.units.entries()) {
      const { stats, hp } = changed.units[i];
      const isHero = !!unit.heroId;
      const maxHp = unit.stats.maxHp * (isHero ? 1 : 2);
      assert.deepEqual(stats, { ...unit.stats, maxHp, crit: isHero ? Math.min(5, unit.stats.crit) : unit.stats.crit });
      if (!isHero) assert.equal(hp, maxHp);
    }
  });

  test('that nobody knows are refused', () => assert.throws(() => readExperiments('moreFun:2'), /No such experiment/));
});

describe('card tables', () => {
  test('the same seed plays the same matches', () => {
    const [table] = TRIAD_CHALLENGERS;
    const job = { job: 'matches', table, decks: [DEFAULT_TRIAD_DECK], skill: 'casual', seed: 4, games: 12 };
    const tally = doJob(job);
    assert.deepEqual(doJob(job), tally);
    assert.equal(tally.win + tally.draw + tally.lose, 12);
  });

  const ALBUM = Object.fromEntries(Object.keys(TRIAD_CARDS).map((id) => [id, isUniqueTriadCard(id) ? 1 : 2]));

  test('nobody sits down with a hand over the star cap', () => {
    const table = TRIAD_CHALLENGERS.find(({ maxStars }) => maxStars);
    const playerDeck = pickStrongestDeck(ALBUM);
    assert.ok(getDeckStars(playerDeck) > table.maxStars);
    assert.throws(() => playMatch({ table, playerDeck, skill: 'casual', dice: createDice(1) }), /Not allowed/);
  });

  test('the strongest hand is the best of all that the cap allows', () => {
    const cards = ['village_sparrow', 'militia_spear', 'crimson_lancer', 'haribon', 'dusk_owl', 'synod_mage', 'tala_card', 'astrid_card', 'corvus_card'];
    const listHands = (size, from = 0) =>
      size === 0 ? [[]] : cards.slice(from).flatMap((id, i) => listHands(size - 1, from + i + 1).map((rest) => [id, ...rest]));
    const album = Object.fromEntries(cards.map((id) => [id, 1]));
    for (const maxStars of [8, 10, 11, 12, 16, null]) {
      const best = Math.max(...listHands(5).filter((hand) => !maxStars || getDeckStars(hand) <= maxStars).map(sumDeck));
      const hand = pickStrongestDeck(album, maxStars);
      assert.equal(sumDeck(hand), best, `cap ${maxStars}`);
      assert.equal(new Set(hand).size, 5);
    }
  });

  test('a player keeps a hand for every kind of table, and the cups let it in', () => {
    const campaign = startCampaign();
    Object.assign(campaign.triad.ownedCards, ALBUM);
    for (const { maxStars } of [...TRIAD_CHALLENGERS, ...TRIAD_TOURNAMENTS]) {
      takeHand(campaign, maxStars);
      const { deck, deckSlots, activeDeckSlot } = campaign.triad;
      assert.deepEqual(deckSlots[activeDeckSlot].cards, deck);
      assert.ok(!maxStars || getDeckStars(deck) <= maxStars);
    }
    assert.equal(new Set(campaign.triad.deckSlots.map(({ cards }) => sumDeck(cards))).size, 3);
    Object.assign(campaign, { gold: 500 });
    campaign.world.reputation = 100;
    takeHand(campaign, TRIAD_TOURNAMENTS[0].maxStars);
    assert.ok(campaign.enterTournament(TRIAD_TOURNAMENTS[0].id).ok);
  });
});
