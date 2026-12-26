// A voyage is told, not lived: whatever happens in its battles, the campaign must not notice. The ledger is what stands between.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, describe, test } from 'node:test';

import { CONSUMABLES } from '../src/data/runes.js';
import { installStorage } from './helpers/browserless.mjs';
import { answerAsk, playStep } from './helpers/voyage.mjs';

const storage = installStorage();
const { CampaignState } = await import('../src/state.js');
const { bookEvent } = await import('../src/battle/encounter.js');
const { suggestDuelHand } = await import('../src/voyage/cargo.js');
const { MOST_BUTTONS_FOUND, VoyageLedger } = await import('../src/voyage/ledger.js');
const { createPreviewRun } = await import('../src/voyage/preview.js');
const { createDice } = await import('../src/voyage/random.js');
const { beginBattle, settleDuel } = await import('../src/voyage/run.js');
const { computeTellersStats } = await import('../src/voyage/tellersStats.js');
const { openVoyageBattle, playVoyageBattle } = await import('./helpers/voyageBattle.mjs');

const preview = (query) => createPreviewRun(new URLSearchParams(query));

/** The campaign behind glass: every write that does not go into `world.voyage` throws. */
function guard(target, path = 'campaign') {
  const isOpen = path.startsWith('campaign.world.voyage');
  const refuse = (key) => {
    throw new Error(`The voyage has touched ${path}.${String(key)}`);
  };
  return new Proxy(target, {
    get(object, key, receiver) {
      const value = Reflect.get(object, key, receiver);
      const isFixed = Object.getOwnPropertyDescriptor(object, key)?.configurable === false;
      return value && typeof value === 'object' && !isFixed ? guard(value, `${path}.${String(key)}`) : value;
    },
    set(object, key, value) {
      if (!isOpen) refuse(key);
      object[key] = value;
      return true;
    },
    deleteProperty: (object, key) => (isOpen ? delete object[key] : refuse(key)),
    defineProperty: (object, key, field) => (isOpen ? Reflect.defineProperty(object, key, field) : refuse(key)),
  });
}

/** Everything about a campaign but its voyage, as text. */
function describeCampaign(campaign) {
  return JSON.stringify(campaign, (key, value) => (key === 'voyage' ? undefined : value));
}

/** A campaign in the middle, with something in every pocket. */
function createCampaign() {
  const campaign = new CampaignState();
  campaign.persist = false;
  for (const chapterId of [1, 2, 3]) campaign.completeChapter(chapterId);
  campaign.gold = 1234;
  campaign.grantConsumable('healing_draught', 2, { save: false });
  return campaign;
}

let campaign;
beforeEach(() => {
  storage.clear();
  campaign = createCampaign();
});

const openLedger = (query, target = campaign) => {
  target.world.voyage.run = preview(query);
  return new VoyageLedger(target);
};

describe('the campaign stays as it was', () => {
  test('the glass holds: a stray write is noticed', () => {
    const guarded = guard(campaign);
    assert.throws(() => (guarded.gold += 1), /campaign\.gold/);
    assert.throws(() => guarded.world.consumables.push?.(1) ?? (guarded.world.consumables.phoenix_feather = 1), /consumables/);
    assert.throws(() => (guarded.heroes.tala.exp = 5), /heroes\.tala\.exp/);
    assert.throws(() => guarded.grantExp('tala', 50), /has touched/);
    guarded.world.voyage.run = null;
  });

  test('three battles, an interruption, a duel and an event write nothing but the voyage', () => {
    const before = describeCampaign(campaign);
    const guarded = guard(campaign);
    for (const query of ['seed=3&region=0', 'seed=4&region=1&step=elite&keepsakes=misers_bell,loud_toast', 'seed=5&region=2&step=boss']) {
      const ledger = openLedger(query, guarded);
      const { units } = openVoyageBattle(ledger);
      ledger.useConsumable('healing_draught');
      ledger.takeLoot({ gold: 70, shards: 2, consumable: 'gale_draught', item: 'gale_rune' });
      ledger.addBondPoints('tala', 'kaelen', 5);
      ledger.recordDefeatedEnemy(units.at(-1).archetype);
      ledger.interrupt();
      assert.equal(ledger.run.step, 'prepare');
      ledger.change(beginBattle(ledger.run, ledger.run.choices));
      const { outcome } = playVoyageBattle(ledger, { winner: 'heroes' });
      assert.equal(outcome, 'victory', query);
    }
    const duel = openLedger('seed=6&step=duel', guarded);
    duel.change(settleDuel(duel.run, { outcome: 'win', hand: suggestDuelHand(duel.run) }));
    const event = openLedger('seed=7&step=event', guarded);
    const dice = createDice(7);
    const wasAt = event.run;
    event.change(event.run.asks.length > 0 ? answerAsk(event.run, dice) : playStep(event.run, dice));
    assert.notEqual(event.run, wasAt);
    assert.equal(describeCampaign(campaign), before);
  });

  test('a real save differs in nothing but the voyage', () => {
    campaign.persist = true;
    campaign.save();
    const [slot] = [...storage.map.keys()].filter((key) => storage.getItem(key).includes('"unlockedHeroes"'));
    const readSave = () => {
      const { savedAt, ...save } = JSON.parse(storage.getItem(slot));
      const { voyage, ...world } = save.world;
      return { rest: { ...save, world }, voyage };
    };
    const before = readSave();
    const ledger = openLedger('seed=3&region=1&keepsakes=broken_hourglass');
    ledger.takeLoot({ gold: 45, consumable: 'remedy_herb' });
    playVoyageBattle(ledger, { winner: 'heroes' });
    const after = readSave();
    assert.deepEqual(after.rest, before.rest);
    assert.equal(after.voyage.run.step, 'reward', 'and the voyage has been saved');
  });
});

describe('who fights', () => {
  test('everybody has the kit of the teller, whatever the campaign has made of them', () => {
    campaign.heroes.tala.level = 19;
    const ledger = openLedger('seed=3&region=1');
    assert.deepEqual(ledger.getHeroComputedStats('tala'), computeTellersStats('tala', 1));
    assert.ok(ledger.heroes.tala.level < 19);
    assert.equal(ledger.heroes.tala.exp, 0);
    assert.equal(ledger.getHeroBattleLoadout('tala'), null);
    assert.deepEqual(ledger.getDifficulty(), { enemyHpMult: 1, enemyDmgMult: 1 });
  });

  test('health is a share, also of what an aura gives', () => {
    const ledger = openLedger('seed=3');
    const { run } = ledger;
    ledger.change({ ...run, vitals: { ...run.vitals, tala: { hp: 0.5, mp: 0.25 } } });
    const { maxHp, maxMp } = ledger.getHeroComputedStats('tala').total;
    const { hp, mp } = ledger.getHeroVitals('tala');
    assert.deepEqual([hp, mp], [Math.round(maxHp / 2), Math.round(maxMp / 4)]);
    assert.equal(ledger.getHeroVitals('tala', { statBonus: { maxHp: 40 } }).hp, Math.round((maxHp + 40) / 2));
    ledger.change({ ...run, vitals: { ...run.vitals, tala: { hp: 0, mp: 0 } } });
    assert.equal(ledger.getHeroVitals('tala').hp, 1, 'nobody begins a battle on the floor');
  });

  test('the Glass Kampilan leaves three quarters of the health', () => {
    const { maxHp } = openLedger('seed=3').getHeroComputedStats('astrid').total;
    assert.equal(openLedger('seed=3&keepsakes=glass_kampilan').getHeroComputedStats('astrid').total.maxHp, Math.round(maxHp * 0.75));
  });

  test('friends of the voyage know each other, and one stays with the ship', () => {
    const ledger = openLedger('seed=3');
    ledger.change({ ...ledger.run, bonds: { 'astrid+tala': 'A' } });
    assert.deepEqual(ledger.getHeroBondsMap('tala'), { astrid: 'A' });
    assert.deepEqual(ledger.getHeroBondsMap('kaelen'), {});
    assert.ok(!ledger.run.choices.party.includes(ledger.getRestingHero()));
    assert.equal(ledger.getSquadCaptain(['kaelen', 'tala']), 'tala');
    assert.equal(ledger.getSquadCaptain(['astrid', 'kaelen']), 'kaelen', 'without the captain the next of the crew leads');
  });
});

describe('what a battle brings and takes', () => {
  test('ten gold are a button, small change adds up, and there is an end to it', () => {
    const ledger = openLedger('seed=3&buttons=20');
    assert.deepEqual([ledger.addGold(6), ledger.addGold(6), ledger.addGold(25)], [0, 1, 2]);
    assert.equal(ledger.run.buttons, 23);
    ledger.addGold(5000);
    assert.equal(ledger.run.buttons, 20 + MOST_BUTTONS_FOUND);
    assert.equal(ledger.addGold(100), 0);
  });

  test('gold out of somebody’s pocket is called what it is worth here', () => {
    const ledger = openLedger('seed=3&buttons=0');
    const book = (amount) => bookEvent(ledger, {}, { type: 'steal', amount });
    assert.deepEqual([book(6), book(6), book(20)], ['+6 coins', '+1 BUTTON', '+2 BUTTONS']);
    assert.equal(ledger.run.buttons, 3);
  });

  test('a chest gives buttons and things for the pouch, and nothing of the campaign', () => {
    const ledger = openLedger('seed=3&buttons=0');
    const had = ledger.run.supplies.gale_draught ?? 0;
    assert.deepEqual(ledger.takeLoot({ gold: 20, shards: 3, consumable: 'gale_draught' }), ['+2 buttons', `+1 ${CONSUMABLES.gale_draught.name}`]);
    assert.equal(ledger.run.supplies.gale_draught, had + 1);
    assert.deepEqual(ledger.takeLoot({}), []);
  });

  test('the pouch belongs to the voyage', () => {
    const ledger = openLedger('seed=3');
    const { healing_draught: had } = ledger.run.supplies;
    assert.ok(had > 0 && ledger.isConsumableUnlocked('healing_draught'));
    for (let i = had; i > 0; i--) assert.equal(ledger.useConsumable('healing_draught'), true);
    assert.equal(ledger.useConsumable('healing_draught'), false);
    assert.equal(ledger.isConsumableUnlocked('healing_draught'), false);
    ledger.world.consumables.healing_draught = 9; // only a copy
    assert.ok(!ledger.world.consumables.healing_draught);
  });
});

describe('how it ends', () => {
  test('a victory carries wounds on, the fallen too, and leads to the reward', () => {
    const ledger = openLedger('seed=3&region=1');
    const { units } = playVoyageBattle(ledger, { winner: 'heroes' });
    const { run } = ledger;
    assert.equal(run.step, 'reward');
    for (const unit of units.filter(({ heroId, alive }) => heroId && alive)) {
      assert.ok(run.vitals[unit.heroId].hp >= unit.hp / unit.stats.maxHp - 1e-9);
    }
    assert.ok(Object.values(run.vitals).every(({ hp, mp }) => hp > 0 && hp <= 1 && mp >= 0 && mp <= 1));
  });

  test('a defeat is taken back once, then the tale ends', () => {
    const ledger = openLedger('seed=3&region=1');
    ledger.takeLoot({ gold: 50 });
    const { buttons } = ledger.run.before;
    playVoyageBattle(ledger, { winner: 'foes' });
    assert.deepEqual([ledger.run.step, ledger.run.retellings, ledger.run.attempt], ['prepare', 0, 1]);
    assert.equal(ledger.run.buttons, buttons, 'what was found in it goes back as well');
    ledger.change(beginBattle(ledger.run, ledger.run.choices));
    playVoyageBattle(ledger, { winner: 'foes' });
    assert.equal(ledger.run.step, 'ended');
  });

  test('whoever leaves begins again from the preparation, with the cards still chosen', () => {
    const ledger = openLedger('seed=3&cards=cloud_koi');
    const { choices, interruptions } = ledger.run;
    ledger.interrupt();
    assert.deepEqual([ledger.run.step, ledger.run.interruptions], ['prepare', interruptions + 1]);
    assert.deepEqual(ledger.run.choices, choices);
    const again = beginBattle(ledger.run, ledger.run.choices);
    assert.equal(again.step, 'battle');
  });

  test('tonight’s tale has a place of its own', () => {
    const run = preview('seed=3');
    Object.assign(campaign.world.voyage, { run, daily: { ...preview('seed=4'), kind: 'daily' } });
    const ledger = new VoyageLedger(campaign, 'daily');
    playVoyageBattle(ledger, { winner: 'heroes' });
    assert.equal(campaign.world.voyage.run, run);
    assert.equal(campaign.world.voyage.daily.step, 'reward');
  });
});

describe('the game asks the ledger', () => {
  const source = readFileSync(new URL('../src/game.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const ui = readFileSync(new URL('../src/ui.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const encounter = readFileSync(new URL('../src/battle/encounter.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  /** { name: body } of the methods of the class, which all stand two spaces in. */
  const listMethods = (text) => {
    const starts = [...text.matchAll(/^ {2}(?:async |get |set )?(\w+)\([^\n]*\{$/gm)];
    return Object.fromEntries(starts.map((match, i) => [match[1], text.slice(match.index, starts[i + 1]?.index)]));
  };
  const withoutComments = (text) => text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '');

  test('only what no voyage battle can reach still says this.campaign', () => {
    const mentions = Object.entries(listMethods(withoutComments(source))).filter(([, body]) => /this\.campaign\b/.test(body)).map(([name]) => name);
    // Starting something, the two ends of a battle of the campaign, and three places behind a look at `isVoyage`.
    const allowed = [
      'constructor', 'ledger', 'openPreview', 'startNewCampaign', 'continueCampaign', 'startChapter', 'startContract', 'startArenaWave',
      'startVoyageBattle', 'leaveBattle', 'grantBattleChestLoot', 'finishVictory', 'finishDefeat', 'grantExp',
    ];
    assert.deepEqual(mentions.filter((name) => !allowed.includes(name)), [], 'not on the list');
    assert.deepEqual(allowed.filter((name) => !mentions.includes(name)), [], 'on the list for nothing');
    const methods = listMethods(source);
    assert.match(methods.grantExp, /^[^\n]*\n {4}if \(this\.isVoyage\) return;/);
    assert.match(methods.leaveBattle, /if \(!this\.isVoyage\) this\.campaign\.returnFinds\(\);/);
    assert.match(methods.grantBattleChestLoot, /this\.isVoyage \? this\.ledger\.takeLoot\(loot\) : grantChestLoot\(this\.campaign, loot\)/);
    assert.match(methods.spawnUnits, /createEncounterUnits\(this\.ledger, encounter\)/);
    assert.match(methods.playEvent, /bookEvent\(this\.ledger, this, event, /);
    assert.match(methods.checkBattleOutcome, /if \(this\.isVoyage\) this\.finishVoyageBattle\(result\);\n {4}else if/);
  });

  test('the interface of a battle does not look past it either', () => {
    const inBattle = [
      'showBattleHUD', 'updateBattleHUD', 'renderBattleHeader', 'renderWeatherBadge', 'renderTaleRow', 'renderFormationBar',
      'renderBonusObjectiveStatus', 'renderGoal', 'renderTurnCount', 'renderTurnTimeline', 'renderUnitCard', 'formatTaleHints',
      'formatUnitBuildChips', 'formatTrick', 'renderBossBars', 'updateTerrainBadge', 'renderCommandDock', 'formatSkillInfo', 'updateForecast',
      'formatSkillHint', 'rehearseSkill', 'formatForecast',
    ];
    const methods = listMethods(withoutComments(ui));
    for (const name of inBattle) {
      assert.ok(methods[name], `${name} is gone; bring this list up to date`);
      assert.doesNotMatch(methods[name], /\bcampaign\b/, name);
    }
  });

  test('every name that is asked for exists on both sides', () => {
    const ledger = openLedger('seed=3');
    const names = new Set([...`${source}\n${ui}\n${encounter}`.matchAll(/\bledger\.(?!js\b)(\w+)/g)].map(([, name]) => name));
    const onlyCampaign = ['seenRecruitChapters', 'getDefaultBattleParty', 'getContractRecord']; // for chapters and contracts
    const onlyVoyage = ['run', 'change', 'settle', 'interrupt', 'takeLoot', 'getRestingHero', 'noteDeeds'];
    assert.ok(names.size > 15);
    for (const name of names) {
      if (!onlyVoyage.includes(name)) assert.ok(name in campaign, `the campaign has no ${name}`);
      if (!onlyCampaign.includes(name)) assert.ok(name in ledger, `the ledger has no ${name}`);
    }
  });
});
