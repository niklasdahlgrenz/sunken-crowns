// The three who wait at the ends of the sky: what they say, what they warn of, what comes of their tricks, and how it ends. How each
// trick works by itself is in voyage-tale.test.mjs; here the whole battles are played, at the first, a middle and the hardest wind.

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, test } from 'node:test';

import { HERO_DEFS } from '../src/data/roster.js';
import { CAST } from '../src/data/spriteCast.js';
import { TRIAD_CARDS } from '../src/data/triad.js';
import { REGIONS } from '../src/data/voyage/battlefields.js';
import { BOSSES, TRICKS } from '../src/data/voyage/bosses.js';
import { LAID_CARDS } from '../src/data/voyage/laidCards.js';
import { DUEL_TIERS, VOYAGE_DUELISTS } from '../src/data/voyage/duelists.js';
import { installStorage } from './helpers/browserless.mjs';

installStorage();
const { describePhaseAhead, describeTrick, getHpAfter, resolveSkill, settlePhaseDuel, startTurn } = await import('../src/battle/rules.js');
const { CampaignState } = await import('../src/state.js');
const { getBossTalk } = await import('../src/voyage/bossTalk.js');
const { listDuelDeeds } = await import('../src/voyage/duels.js');
const { VoyageLedger } = await import('../src/voyage/ledger.js');
const { createPreviewRun } = await import('../src/voyage/preview.js');
const { SKILLS } = await import('../src/data/roster.js');
const { openVoyageBattle, playVoyageBattle } = await import('./helpers/voyageBattle.mjs');

const IDS = REGIONS.map(({ boss }) => boss);
const FIVE = ['tala', 'kaelen', 'astrid', 'elowen', 'corvus'];

function openLedger(boss, { wind = 0, seed = 7, crew = FIVE, more = '' } = {}) {
  const campaign = new CampaignState();
  campaign.persist = false;
  const query = `seed=${seed}&region=${IDS.indexOf(boss)}&step=boss&wind=${wind}&crew=${crew}${more}`;
  campaign.world.voyage.run = createPreviewRun(new URLSearchParams(query));
  return new VoyageLedger(campaign);
}

/** The battle as it begins, with whoever it is about at hand. */
function meet(boss, options) {
  const battle = openVoyageBattle(openLedger(boss, options));
  const { grid, units } = battle;
  const heroes = units.filter(({ heroId }) => heroId);
  return { ...battle, heroes, boss: units.find(({ isBoss }) => isBoss), trick: () => describeTrick(units, grid, units.find(({ isBoss }) => isBoss)) };
}

/** Puts units onto the free tiles right beside another one. */
function putBeside({ grid, units }, target, ones) {
  const free = [[1, 0], [-1, 0], [0, 1], [0, -1]]
    .map(([dx, dz]) => ({ gx: target.gx + dx, gz: target.gz + dz }))
    .filter(({ gx, gz }) => grid.isWalkable(gx, gz) && !units.some((u) => u.alive && u.gx === gx && u.gz === gz));
  assert.ok(free.length >= ones.length, 'enough room');
  ones.forEach((one, i) => Object.assign(one, free[i]));
}

const strike = ({ grid, units }, attacker, target, luck = 1) =>
  resolveSkill({ grid, units, attacker, skill: SKILLS[attacker.basicSkill], gx: target.gx, gz: target.gz, rng: () => luck }).events;

const listTexts = (value) =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(listTexts) : [];

// ---------------------------------------------------------------------------
describe('what they say', () => {
  const talk = (boss, options) => getBossTalk(openLedger(boss, options).run);

  test('everybody who speaks has a face, and every line is spelled like the others', () => {
    for (const id of IDS) {
      const { dialogue, warning, farewell, realFarewell, gloat, guise } = BOSSES[id];
      const beats = [...dialogue, warning, ...farewell, realFarewell, gloat];
      for (const { speaker, title, spriteKey, mood, side, line } of beats) {
        assert.ok(CAST[spriteKey], spriteKey);
        assert.ok(speaker && title && mood && ['left', 'right'].includes(side) && line, `${id}: ${line}`);
        assert.ok(line.length <= 170, `${id}: ${line.length} letters are too many for one page: ${line}`);
      }
      assert.ok(CAST[guise.speaksAs ?? 'first_falconer']);
    }
    for (const text of listTexts([BOSSES, TRICKS])) assert.doesNotMatch(text, /['"]/, text);
  });

  test('the answer to the trick is said aloud before the battle', () => {
    const said = (id, wind) => talk(id, { wind }).intro.map(({ line }) => line).join(' ');
    assert.match(said('reyna', 0), /Two witnesses/);
    assert.match(said('hadrik', 0), /Gale before breakfast, rain at noon, ash .* Whoever stands higher than he does/);
    assert.match(said('falconer', 0), /keep your best cards ready/);
  });

  test('the hardest wind has one more warning and one more last word, the others do not', () => {
    for (const id of IDS) {
      const [fair, real] = [7, 8].map((wind) => talk(id, { wind }));
      assert.equal(real.intro.length, fair.intro.length + 1);
      assert.equal(real.intro.at(-1).line, BOSSES[id].warning.line);
      assert.equal(real.victory.length, fair.victory.length + 1);
      assert.ok(real.victory.some(({ line }) => line === BOSSES[id].realFarewell.line));
    }
    assert.match(BOSSES.reyna.warning.line, /three/);
    assert.match(BOSSES.hadrik.warning.line, /mother.*ANYBODY/);
    assert.match(BOSSES.falconer.warning.line, /last card/);
  });

  test('nobody speaks who has stayed with the ship', () => {
    const { run } = openLedger('reyna');
    const speakers = (id, party) =>
      getBossTalk({ ...run, stop: { ...run.stop, boss: id }, choices: { ...run.choices, party } }).intro.filter(({ spriteKey }) => HERO_DEFS[spriteKey]);
    for (const id of IDS) {
      for (const party of [['elowen', 'corvus', 'vaan', 'dorian'], ['kaelen', 'lucian', 'elowen', 'corvus'], FIVE.slice(0, 4)]) {
        const heroes = speakers(id, party);
        assert.ok(heroes.length > 0);
        assert.ok(heroes.every(({ spriteKey }) => party.includes(spriteKey)), `${id}: ${heroes.map(({ speaker }) => speaker)}`);
        assert.equal(new Set(heroes.map(({ spriteKey }) => spriteKey)).size, heroes.length, 'nobody takes two parts');
      }
    }
    const [first, second] = speakers('reyna', ['elowen', 'corvus', 'vaan', 'dorian']);
    assert.deepEqual([first.speaker, first.title, first.line], ['Elowen', HERO_DEFS.elowen.title, 'She says that you exaggerate.']);
    assert.match(second.line, /With two witnesses/, 'only Kaelen has been in court');
    assert.deepEqual(speakers('reyna', FIVE.slice(0, 4)).map(({ anyone }) => anyone), [undefined, undefined]);
  });

  test('the end of the last boss is told on the battlefield, because no reward follows it', () => {
    assert.equal(talk('falconer').victory.at(-1).line, BOSSES.falconer.beaten);
    assert.equal(talk('reyna').victory.at(-1).line, BOSSES.reyna.farewell[0].line);
    for (const id of IDS) assert.deepEqual(talk(id).defeat, [BOSSES[id].gloat]);
  });
});

// ---------------------------------------------------------------------------
describe('a fair warning in the battle', () => {
  test('Reyna: how many witnesses stand there, and what the blow would bring back', () => {
    const battle = meet('reyna');
    const { boss, heroes, trick, grid } = battle;
    assert.equal(trick().line, 'Witnesses beside her: 0 of 2');
    assert.match(trick().rule, /^Below 66% of her health .* With 2 heroes right beside her/);
    putBeside(battle, boss, heroes.slice(0, 1));
    assert.deepEqual([trick().line, trick().isAnswered], ['Witnesses beside her: 1 of 2', false]);
    boss.hp = Math.ceil(boss.stats.maxHp * 0.66) + 1;
    startTurn(grid, boss, battle.units);
    const events = strike(battle, heroes[0], boss);
    const phase = events.find(({ type }) => type === 'phase');
    const [back] = events.filter(({ source }) => source === 'take_back');
    assert.equal(describePhaseAhead(grid, phase, events), `She takes it back: +${back.amount}`);

    putBeside(battle, boss, heroes.slice(1, 2));
    assert.deepEqual([trick().line, trick().isAnswered], ['Enough witnesses: 2 of 2', true]);
    boss.hp = Math.ceil(boss.stats.maxHp * 0.33) + 1;
    const more = strike(battle, heroes[0], boss);
    assert.equal(describePhaseAhead(grid, more.find(({ type }) => type === 'phase'), more), 'Witnessed: it stays');
    assert.equal(trick(), null, 'nothing is left up her sleeve');
  });

  test('Reyna at the hardest wind: the third time she needs three', () => {
    const { boss, trick } = meet('reyna', { wind: 8 });
    boss.phaseIndex = 2;
    assert.equal(trick().line, 'Witnesses beside her: 0 of 3');
    assert.match(trick().rule, /^Below 20%/);
  });

  test('Hadrik: the next weather, or the hero to whom the storm listens', () => {
    const { grid, units, boss, heroes, trick } = meet('hadrik', { wind: 8 });
    const names = { gale: 'Highland Gale', rain: 'Storm Rain', ashfall: 'Volcanic Ashfall' };
    for (const hero of heroes) hero.gz = 0;
    const flat = { ...grid, getCell: (gx, gz) => ({ ...grid.getCell(gx, gz), h: 1 }) };
    assert.equal(describeTrick(units, flat, boss).line, `On his turn: ${names[grid.tale.nextWeather]}`);
    assert.match(trick().rule, /Below 20% of his health it turns whenever anybody’s turn begins\.$/);
    const steep = { ...grid, getCell: (gx, gz) => ({ ...grid.getCell(gx, gz), h: gx === heroes[1].gx && gz === heroes[1].gz ? 9 : 1 }) };
    Object.assign(heroes[1], { gx: 0, gz: 0 });
    const heard = describeTrick(units, steep, boss);
    assert.deepEqual([heard.line, heard.isAnswered], [`The storm listens to ${heroes[1].name.split(' ')[0]}`, true]);
    boss.turnsWheelForAll = true;
    assert.match(describeTrick(units, flat, boss).line, /^On any turn: /);
  });

  test('the First Falconer: the game, and at the hardest wind the card she keeps', () => {
    const calm = meet('falconer');
    assert.equal(calm.trick().line, 'Below 50%: a game of cards');
    assert.doesNotMatch(calm.trick().rule, /she keeps/);
    const { grid, units, boss, trick } = meet('falconer', { wind: 8 });
    assert.match(trick().rule, /The last card that she lays, she keeps, and below 20% she lays it here\.$/);
    boss.phaseIndex = 1;
    settlePhaseDuel({ grid, units, unit: boss, outcome: 'draw', card: { cardId: 'chrono_monk_card', name: 'Chrono Monk', ...LAID_CARDS.chrono_monk_card } });
    assert.equal(trick().line, 'She has kept: Chrono Monk');
    assert.ok(trick().rule.endsWith(LAID_CARDS.chrono_monk_card.line));
    assert.equal(describePhaseAhead(grid, { unit: boss, phase: BOSSES.falconer.lastPhase }, []), 'She lays Chrono Monk');
  });

  test('no word is left out of a sentence, and nobody else has a trick', () => {
    for (const id of IDS) {
      for (const wind of [0, 8]) {
        const { grid, units, boss } = meet(id, { wind });
        for (boss.phaseIndex = 0; boss.phaseIndex < boss.phases.length; boss.phaseIndex++) {
          const said = describeTrick(units, grid, boss);
          assert.doesNotMatch(`${said.name} ${said.line} ${said.rule}`, /[{}]|undefined|NaN/);
          assert.ok(describePhaseAhead(grid, { unit: boss, phase: boss.phases[boss.phaseIndex] }, []));
        }
        assert.equal(describeTrick(units, grid, units.find((u) => u.team === 'enemy' && !u.isBoss)), null);
        assert.equal(describeTrick(units, grid, { ...boss, alive: false }), null);
      }
    }
  });
});

// ---------------------------------------------------------------------------
describe('at the card table', () => {
  const sitDown = (wind) => {
    const battle = meet('falconer', { wind });
    const { boss, heroes } = battle;
    putBeside(battle, boss, heroes.slice(0, 2));
    return battle;
  };

  test('she sits until the game is over: nothing fells her and no other phase begins', () => {
    const battle = sitDown(8);
    const { grid, units, boss, heroes } = battle;
    boss.hp = 20; // far below both of her phases
    const events = strike(battle, heroes[0], boss);
    assert.deepEqual(events.filter(({ type }) => type === 'phase').map(({ phase }) => phase.trick), ['duel']);
    assert.equal(getHpAfter(boss, 999), 1);
    strike(battle, heroes[1], boss);
    assert.ok(boss.alive);

    const card = { cardId: 'chrono_monk_card', name: 'Chrono Monk', ...LAID_CARDS.chrono_monk_card };
    const more = settlePhaseDuel({ grid, units, unit: boss, outcome: 'win', card });
    assert.deepEqual(more.filter(({ type }) => type === 'phase').map(({ phase }) => phase.trick), ['lay_card'], 'and then she lays what she kept');
    assert.ok(more.some(({ type, unit }) => type === 'summon' && unit.archetype === 'chrono_monk' && unit.team === 'enemy'));
    assert.ok(more.some(({ text }) => text === 'CHRONO MONK'), 'the card is named');
    assert.ok(boss.alive, 'the last phase is still told');
    assert.equal(getHpAfter(boss, 999), 0, 'after that she can be beaten');
  });

  test('at a fair wind a good hand may be the last blow', () => {
    const battle = sitDown(0);
    const { grid, units, boss, heroes } = battle;
    boss.hp = 20;
    strike(battle, heroes[0], boss);
    settlePhaseDuel({ grid, units, unit: boss, outcome: 'win' });
    assert.equal(boss.alive, false);
  });
});

// ---------------------------------------------------------------------------
describe('the whole battles', () => {
  const TELLS = { reyna: ['take_back', 'take_back'], hadrik: [undefined], falconer: ['duel'] };

  for (const id of IDS) {
    for (const wind of [0, 2, 8]) {
      test(`${id} at wind ${wind}, won and lost`, () => {
        for (const [i, duelOutcome] of ['win', 'draw', 'lose'].entries()) {
          const ledger = openLedger(id, { wind, seed: 40 + i });
          const told = [];
          const seen = new Set();
          const { outcome } = playVoyageBattle(ledger, {
            duelOutcome,
            onTurn: ({ events, grid, units }) => {
              for (const event of events) {
                if (event.type === 'phase' && event.unit.isBoss) told.push(event.phase.trick);
                if (event.type === 'weather') seen.add(event.weather);
              }
              describeTrick(units, grid, units.find(({ isBoss }) => isBoss));
            },
          });
          const phases = [...TELLS[id], ...(wind === 8 ? [BOSSES[id].lastPhase.trick] : [])];
          if (outcome === 'victory') assert.deepEqual(told, phases, 'every phase is told once, in its order');
          else assert.deepEqual(told, phases.slice(0, told.length));
          if (id === 'hadrik' && outcome === 'victory') assert.ok(seen.size >= 1, 'the sky has turned');
        }

        const won = openLedger(id, { wind });
        playVoyageBattle(won, { winner: 'heroes' });
        assert.equal(won.run.step, id === 'falconer' ? 'ended' : 'reward');
        if (id === 'falconer') assert.equal(won.run.ending.isWon, true);

        const lost = openLedger(id, { wind });
        playVoyageBattle(lost, { winner: 'foes' });
        assert.equal(lost.run.step, wind === 8 ? 'ended' : 'prepare', 'the hardest wind takes nothing back');
      });
    }
  }
});

// ---------------------------------------------------------------------------
describe('on the screen', () => {
  test('the HUD does not wear the class of the voyage screens, or their dark paper would cover the battlefield', async () => {
    const [ui, screens, sheet] = await Promise.all(['src/ui.js', 'src/voyageUI.js', 'styles/battle.css'].map((path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8').catch(() => '')));
    const worn = ui.match(/elHud\.classList\.toggle\('([\w-]+)', Boolean\(tale\)\)/)?.[1];
    assert.ok(worn, 'the HUD of a voyage battle can be told from the others');
    assert.ok(sheet.includes(`#battle-hud.${worn} `), 'and the style sheet uses it');
    assert.notEqual(worn, screens.match(/root\.className = '([\w-]+)'/)?.[1] ?? 'voyage');
  });
});

describe('duelists', () => {
  test('everybody at a table has a face, a name and something to say', () => {
    assert.equal(new Set(VOYAGE_DUELISTS.map(({ id }) => id)).size, VOYAGE_DUELISTS.length);
    for (const { speaker, name, quote } of VOYAGE_DUELISTS) {
      assert.ok(CAST[speaker], speaker);
      assert.match(quote, /^‘.+’$/, name);
    }
    for (const { levels, prize, stars } of DUEL_TIERS) {
      assert.equal(levels.length, 5);
      assert.ok(prize > 0 && stars >= 1 && stars < 4, 'one star better is still a star');
      for (const level of levels) assert.ok(Object.values(TRIAD_CARDS).filter((card) => card.level === level).length > 2);
    }
  });

  test('a sparrow that turns a queen is remembered, whoever sits there', () => {
    const queen = 'first_falconer_card';
    assert.deepEqual(listDuelDeeds([{ owner: 'player', by: 'village_sparrow', card: queen }]), ['sparrow_queen']);
    assert.deepEqual(listDuelDeeds([{ owner: 'opponent', by: 'village_sparrow', card: queen }, { owner: 'player', by: 'haribon', card: queen }]), []);
    assert.deepEqual(listDuelDeeds([{ owner: 'player', by: 'village_sparrow', card: 'haribon' }]), []);
    assert.deepEqual(listDuelDeeds(), []);
    const ledger = openLedger('falconer');
    ledger.noteDeeds(['sparrow_queen']);
    ledger.noteDeeds([]);
    assert.deepEqual(ledger.run.deeds, ['sparrow_queen']);
    playVoyageBattle(ledger, { winner: 'foes' });
    assert.deepEqual([ledger.run.step, ledger.run.deeds], ['prepare', ['sparrow_queen']], 'also if the battle is told again');
  });
});
