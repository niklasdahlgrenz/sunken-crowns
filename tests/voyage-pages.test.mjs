// Every page of a voyage is a piece of text, so all of them can be read without a browser. What they look like is the business of
// tests/browser; here nothing may be missing in them.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { WINDS } from '../src/data/voyage/winds.js';
import { installStorage } from './helpers/browserless.mjs';
import { begin, hearEveryTale, playVoyage } from './helpers/voyage.mjs';

installStorage();
const { CampaignState } = await import('../src/state.js');
const { TriadController } = await import('../src/triadUI.js');
const { buildMapCardHTML, buildMapFireHTML } = await import('../src/voyageSign.js');
const { VoyageUI } = await import('../src/voyageUI.js');
const { buildBattle } = await import('../src/voyage/battleBuilder.js');
const { suggestDuelHand } = await import('../src/voyage/cargo.js');
const { VoyageLedger } = await import('../src/voyage/ledger.js');
const { createPreviewRun } = await import('../src/voyage/preview.js');
const { answerEvent, beginBattle, choose, sitDown } = await import('../src/voyage/run.js');

const HOLES = /undefined|NaN|Infinity|\[object|>null<|[{]\w+[}]/;

/** The screens without a page to lay them on. The pictures that the browser would fetch ahead are left out. */
function openScreens(t) {
  const stubs = { ResizeObserver: class {}, Image: class {}, window: { addEventListener() {} } };
  for (const [name, value] of Object.entries(stubs)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
    t.after(() => (old ? Object.defineProperty(globalThis, name, old) : delete globalThis[name]));
  }
  const campaign = new CampaignState();
  campaign.completedChapters.push(1, 2, 3);
  const game = { campaign };
  const triad = Object.assign(Object.create(TriadController.prototype), { game });
  return new VoyageUI({ game, triad, worldUI: { mode: 'voyage' }, cutscene: { isCurtainMoving: false }, getPortraitUrl: () => 'face.png' });
}

function read(screens, where) {
  const { html } = screens.findPage().build();
  const [hole] = HOLES.exec(html) ?? [];
  assert.equal(hole, undefined, `${where}: ${html.slice(Math.max(0, html.search(HOLES) - 90), html.search(HOLES) + 40)}`);
  assert.ok(html.length > 100, where);
}

describe('the pages', () => {
  test('of whole tales have no holes, and neither has the chart beside them', (t) => {
    const screens = openScreens(t);
    const steps = new Set();
    const look = (run) => {
      if (run.step === 'battle') return; // the battle itself; whoever comes back from it stands before it again
      const { kind, step, seed } = run;
      screens.campaign.world.voyage[kind === 'daily' ? 'daily' : 'run'] = run;
      for (const isPeeking of step === 'ended' ? [false] : [false, true]) {
        Object.assign(screens, { view: 'tale', kind, isPeeking, pick: {} });
        read(screens, `seed ${seed}, ${step}`);
      }
      steps.add(step);
    };
    for (const wind of WINDS.keys()) {
      playVoyage(begin(wind + 1, { wind }), { winChance: 0.9, onStep: look });
      playVoyage(begin(wind + 70, { kind: 'daily', dateKey: '2026-12-25' }), { winChance: 0.9, onStep: look });
    }
    assert.deepEqual([...steps].sort(), ['chart', 'duel', 'ended', 'event', 'fire', 'merchant', 'prepare', 'reward', 'treasure']);
  });

  test('by the fire and in the book have none either, before the first tale and after many', (t) => {
    const screens = openScreens(t);
    const readAll = (when) => {
      screens.enterFireside();
      for (const wish of ['tale', 'daily']) {
        screens.table = { ...screens.getTable(), wish };
        read(screens, `${wish}, ${when}`);
      }
      screens.view = 'book';
      for (const tab of ['pages', 'keepsakes', 'stories', 'tellings']) {
        screens.pick = { tab };
        read(screens, `${tab}, ${when}`);
      }
      for (const html of [buildMapCardHTML(screens.ui), buildMapFireHTML(screens.ui)]) assert.doesNotMatch(html, HOLES, when);
    };
    readAll('at first');
    hearEveryTale(screens.campaign);
    readAll('later');
  });
});

test('an event shows the cards that got a golden thread, once nothing is asked anymore', (t) => {
  const screens = openScreens(t);
  const tell = (run) => {
    screens.campaign.world.voyage.run = run;
    screens.view = 'tale';
    return screens.findPage().build().html;
  };
  const isAdmired = (html) => html.includes('vg-admired');
  const met = createPreviewRun(new URLSearchParams('step=event&seed=3'));
  const drawn = answerEvent({ ...met, stop: { ...met.stop, event: 'mapmaker' } }, 1);
  const once = choose(drawn, 'cloud_koi');
  assert.deepEqual([drawn, once].map((run) => isAdmired(tell(run))), [false, false]);
  const html = tell(choose(once, 'village_sparrow'));
  assert.match(html, /vg-admired.*Cloud Koi.*Terrace Sparrow/s);
  assert.match(html, /<li>Embroidered: /);
  assert.equal(screens.run.asks.length, 0);
});

test('the crew has the health that it has in battle, also under The Glass Kampilan', (t) => {
  const screens = openScreens(t);
  const readHealth = (keepsakes) => {
    screens.campaign.world.voyage.run = createPreviewRun(new URLSearchParams(`step=prepare&seed=3&region=1&keepsakes=${keepsakes}`));
    screens.view = 'tale';
    const { html } = screens.findPage().build();
    const { crew } = screens.run;
    const ledger = new VoyageLedger(screens.campaign);
    for (const id of crew) {
      const { hp, maxHp } = ledger.getHeroVitals(id);
      assert.ok(html.includes(`Health ${hp} of ${maxHp},`), `${id}: ${hp} of ${maxHp}`);
    }
    return ledger.getHeroVitals(crew[0]).maxHp;
  };
  assert.equal(readHealth('glass_kampilan'), Math.round(readHealth('big_spoon') * 0.75));
});

test('before a battle everybody who goes has the health that the captain’s aura gives, and who rests has not', (t) => {
  const screens = openScreens(t);
  const crew = 'astrid,tala,kaelen,elowen,corvus';
  const readPoints = (pick = {}) => {
    Object.assign(screens, { view: 'tale', pick });
    const { html } = screens.findPage().build();
    return [...html.matchAll(/Health \d+ of (\d+),/g)].map(([, points]) => Number(points));
  };
  const open = (more) => (screens.campaign.world.voyage.run = createPreviewRun(new URLSearchParams(`crew=${crew}&seed=3&cards=astrid_card&${more}`)));

  const plain = open('step=chart&column=1').crew.map((id) => new VoyageLedger(screens.campaign).getHeroVitals(id).maxHp);
  open('step=prepare');
  const gains = (pick) => readPoints(pick).map((points, i) => points - plain[i]);
  assert.deepEqual(gains({ resting: 'corvus', laid: [] }), [10, 10, 10, 10, 0]);
  assert.deepEqual(gains({ resting: 'astrid', laid: [] }), [0, 0, 0, 0, 0], 'without Astrid it is Tala’s aura');
  assert.deepEqual(gains({ resting: 'corvus', laid: ['astrid_card'] }), [20, 20, 20, 20, 0], 'and her card brings it once more');

  const { campaign } = screens;
  const begun = beginBattle(campaign.world.voyage.run, { party: crew.split(',').slice(0, 4), laid: ['astrid_card'] });
  const { captainAura } = buildBattle(begun);
  assert.equal(new VoyageLedger({ world: { voyage: { run: begun } } }).getHeroVitals('tala', captainAura).maxHp, plain[1] + 20, 'as in the battle');
});

test('nobody is asked about the weather where a twist holds it', (t) => {
  const screens = openScreens(t);
  const build = (twist) => {
    screens.campaign.world.voyage.run = createPreviewRun(new URLSearchParams(`step=prepare&seed=3&keepsakes=weathervane&cards=harbor_lighthouse&twist=${twist}`));
    screens.view = 'tale';
    screens.pick = {};
    const { html } = screens.findPage().build();
    const isOff = (id) => new RegExp(`data-lay="${id}"[^>]*disabled`).test(html);
    return { koi: isOff('cloud_koi'), lighthouse: isOff('harbor_lighthouse'), isAsked: html.includes('The weathervane has opinions') };
  };
  assert.deepEqual(build('midnight'), { koi: true, lighthouse: false, isAsked: false }, 'the lighthouse still gives crit');
  assert.deepEqual(build('kite_day'), { koi: true, lighthouse: false, isAsked: false });
  assert.deepEqual(build('powder_day'), { koi: false, lighthouse: false, isAsked: true });
});

test('a game of cards goes on under its page, and has been interrupted once nobody sits at the table', (t) => {
  const screens = openScreens(t);
  const run = createPreviewRun(new URLSearchParams('step=duel&seed=7'));
  screens.campaign.world.voyage.run = sitDown(run, suggestDuelHand(run));
  screens.ui.triad.match = { isGuest: true };
  screens.settleView();
  assert.deepEqual([screens.run.step, screens.run.interruptions], ['match', 0]);
  read(screens, 'under the table');
  screens.ui.triad.match = null;
  screens.settleView();
  screens.settleView();
  assert.deepEqual([screens.run.step, screens.run.interruptions], ['duel', 1]);
});

test('nothing on a page can be clicked while the curtain is closing over it', (t) => {
  const screens = openScreens(t);
  const button = { dataset: { goodNight: '' } };
  let count = 0;
  screens.close = () => (count += 1);
  const click = () => screens.handleClick({ target: { closest: () => button } });
  click();
  screens.ui.cutscene.isCurtainMoving = true; // the first click draws it
  click();
  assert.equal(count, 1);
});
