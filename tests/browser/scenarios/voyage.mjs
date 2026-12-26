import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { onScreen, openTitle, startAutoplay, stopAutoplay } from '../steps.mjs';

const SIZES = [[1280, 720], [390, 844]];
const PAGE = `document.querySelector('.voyage .vg-page')`;
const STEPS = ['gift', 'chart', 'prepare', 'elite', 'boss', 'reward', 'event', 'duel', 'merchant', 'treasure', 'fire', 'ended'];

const isStep = (step) => `${onScreen('camp')} && window.__tactics.ui.voyage.run?.step === '${step}' && !!${PAGE}`;
const readRun = (page) => page.eval(() => window.__tactics.campaign.world.voyage.run);
const resize = (page, [width, height]) =>
  page.call('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });

/** What does not fit: a page wider than the window, and anything on it that reaches out at the sides or loses its last words. */
const findMisfits = (page) =>
  page.eval(() => {
    const root = document.querySelector('dialog[open]') ?? document.querySelector('.voyage .vg-page');
    const misfits = root.scrollWidth > root.clientWidth + 1 ? [`the page is ${root.scrollWidth - root.clientWidth} too wide`] : [];
    for (const el of root.querySelectorAll('h1, h2, p, b, strong, small, button, img, .vg-paper')) {
      if (el.closest('.vg-hand, .triad-card, .vc-sheet')) continue; // the hand is a row to push along
      const { left, right, width } = el.getBoundingClientRect();
      if (width > 0 && (left < -1 || right > innerWidth + 1)) misfits.push(`${el.tagName} “${el.textContent.trim().slice(0, 30)}” is outside`);
    }
    return misfits;
  });

/** Lays another place of a tale on the table, without loading the game again. */
const showPlace = (page, step, keepsakes = 'weathervane,long_rope') =>
  page.eval(async (wanted, held) => {
    const { createPreviewRun } = await import('/src/voyage/preview.js');
    const { campaign, ui } = window.__tactics;
    campaign.world.voyage.run = createPreviewRun(new URLSearchParams(`step=${wanted}&seed=7&region=1&keepsakes=${held}&buttons=60`));
    ui.voyage.goOn('tale');
  }, step, keepsakes);

/** The name of the music comes up for a moment. Returns whether any keepsake in the line on top lies under it. */
const coversKeepsakes = (page) =>
  page.eval(async () => {
    const { OST_TRACKS } = await import('/src/music.js');
    window.__tactics.ui.showNowPlaying(OST_TRACKS.boss);
    const name = document.getElementById('now-playing-pill').getBoundingClientRect();
    const icons = [...document.querySelectorAll('.vg-carried > *')].map((icon) => icon.getBoundingClientRect());
    if (icons.length < 9) throw new Error(`only ${icons.length} keepsakes`);
    return icons.some((icon) => name.left < icon.right && name.right > icon.left && name.top < icon.bottom && name.bottom > icon.top);
  });

/** Fights a battle of a tale until its last words are said. The foes are nearly beaten already, so it is won. */
async function winBattle(page) {
  await page.waitFor(`${onScreen('battle')} && window.__tactics.units.some((unit) => unit.team !== 'player')`);
  await page.eval(() => window.__tactics.units.forEach((unit) => { if (unit.team !== 'player') unit.hp = 1; }));
  await startAutoplay(page);
  await page.waitFor(`${onScreen('camp')} && !!${PAGE}`, { timeout: 150000 });
  await stopAutoplay(page);
}

export default {
  /** Every place of a tale, on a wide screen and on a phone, and the ways that keys take through them. */
  async voyagePages({ page, url, shot }) {
    await page.goto(`${url}/?preview=voyage&seed=7&step=gift`);
    await page.waitFor(isStep('gift'), { timeout: 90000 }); // the first page of a cold game
    for (const size of SIZES) {
      await resize(page, size);
      for (const step of STEPS) {
        await showPlace(page, step);
        await page.sleep(700);
        assert.deepEqual(await findMisfits(page), [], `${step} at ${size.join(' x ')}`);
        await shot(`voyage-${step}-${size[0]}`);
      }
      await showPlace(page, 'chart');
      await page.press('c');
      await page.waitFor(`!!document.querySelector('.voyage-dialog.satchel[open]')`);
      assert.deepEqual(await findMisfits(page), [], 'the satchel');
      await shot(`voyage-satchel-${size[0]}`);
      await page.click('.voyage-dialog [value="close"]');
      await page.waitFor(`!document.querySelector('dialog[open]')`);
    }
    await resize(page, SIZES[0]);
    await showPlace(page, 'prepare', 'rude_wind,buttered_deck,friendly_flame,long_candle,stolen_minute,big_spoon,misers_bell,other_hat,heavy_crown');
    await page.sleep(300);
    assert.equal(await coversKeepsakes(page), false, 'the name of the music leaves the keepsakes free');
    await shot('voyage-music-name');
    await showPlace(page, 'chart');
    await page.sleep(300);
    await page.press('1');
    await page.waitFor(`window.__tactics.ui.voyage.run.step !== 'chart'`);
  },

  /** An old save: from the sky map to the fire, through a first battle with a reload in the middle, and on to the next stop. */
  async voyageTale({ page, url, shot }) {
    const raw = await readFile(new URL('../../fixtures/saves/finished.json', import.meta.url), 'utf8');
    await page.goto(`${url}/`);
    await page.waitFor(onScreen('title'));
    await page.eval((data) => localStorage.setItem('sunken_crowns_save_slot_1', data), raw);
    const openSave = async () => {
      await openTitle(page, url, { withSave: true });
      await page.click('#btn-continue-campaign');
      await page.waitFor(onScreen('camp'));
      await page.click('[data-camp-tab="map"]');
    };
    await openSave();
    /** All that a save keeps of the campaign, but not the voyage itself. */
    const describeCampaign = () => page.eval(() => {
      const { gold, unlockedHeroes, completedChapters, heroes, inventory, triad, world } = window.__tactics.campaign;
      const { voyage, ...rest } = world;
      return JSON.parse(JSON.stringify({ gold, unlockedHeroes, completedChapters, heroes, inventory, triad, world: rest }));
    });
    const before = await describeCampaign();
    assert.ok(before.heroes.tala, 'the heroes are among what is compared');
    await page.click('#btn-voyage-fire');
    await page.waitFor(`!!document.querySelector('.vg-page.fireside [data-begin]')`);
    await page.sleep(900);
    await shot('voyage-fireside');
    await page.click('[data-begin]');
    await page.waitFor(isStep('gift'));
    await page.click('[data-take]');
    await page.click('[data-confirm]');
    await page.waitFor(isStep('chart'));
    await page.sleep(400);
    await page.click('.vc-stop.next');
    await page.waitFor(isStep('prepare'));
    await page.click('[data-lay]');
    await page.click('[data-fight]');
    await page.waitFor(onScreen('battle'));

    await openSave(); // in the middle of the battle
    await page.click('#btn-voyage');
    await page.waitFor(isStep('prepare'));
    assert.equal((await readRun(page)).choices.laid.length, 1, 'the card lies on the chart again');
    await page.click('[data-fight]');
    await page.waitFor(onScreen('battle'));
    await winBattle(page);
    assert.deepEqual(await describeCampaign(), before, 'nothing of the campaign has changed');
    await page.waitFor(isStep('reward'));
    await page.click('[data-take]');
    await page.click('[data-confirm]');
    await page.waitFor(isStep('chart'));
    assert.equal((await readRun(page)).trail, 'o');
    await shot('voyage-second-stop');
  },

  /** A stop where something odd happens, a game of cards with its table, a shop, and a tale that ends before the edge of the sky. */
  async voyageStops({ page, url, shot }) {
    await page.goto(`${url}/?preview=voyage&seed=7&step=event`);
    await page.waitFor(isStep('event'));
    await page.press('1');
    await page.waitFor(`window.__tactics.ui.voyage.run.stop.answer !== null`);
    await page.sleep(500);
    await shot('voyage-event-told');

    await showPlace(page, 'duel');
    await page.click('[data-play-duel]');
    await page.waitFor(`!!window.__tactics.ui.triad.match`);
    await page.sleep(500);
    await shot('voyage-table');
    assert.equal((await readRun(page)).step, 'match', 'a window that is closed now interrupts the tale');
    await page.eval(() => {
      const { triad, voyage } = window.__tactics.ui;
      triad.leaveMatch();
      voyage.goOn('tale');
    });
    const { step, interruptions, choices } = await readRun(page);
    assert.deepEqual([step, interruptions, choices.hand.length], ['duel', 1, 5]);
    await page.click('[data-play-duel]');
    await page.waitFor(`!!window.__tactics.ui.triad.match`);
    await page.eval(async () => {
      const { triad } = window.__tactics.ui;
      const { match } = triad;
      match.playerHand = match.playerHand.map(() => 'sky_queen_card');
      match.opponentHand = match.opponentHand.map(() => 'village_sparrow');
      for (let i = 0; i < 800 && !match.finished; i++) {
        if (match.turn === 'player' && !match.busy) triad.playCardAt('player', 0, match.board.findIndex((cell) => !cell));
        await new Promise((resolve) => setTimeout(resolve, 25));
      }
    });
    assert.equal((await readRun(page)).step, 'reward', 'the result is written down while the table still stands');
    await page.waitFor(`!!document.querySelector('#btn-triad-hall')`);
    await page.click('#btn-triad-hall');
    await page.waitFor(isStep('reward'));
    assert.equal((await readRun(page)).stop.outcome, 'win');
    assert.deepEqual(await findMisfits(page), [], 'after the game');
    await page.sleep(500);
    await shot('voyage-after-the-table');

    await showPlace(page, 'merchant');
    await page.click('[data-good]:not(:disabled)');
    assert.equal((await readRun(page)).buttons, 60, 'choosing costs nothing');
    await page.waitFor(`!!document.querySelector('[data-buy]')`);
    assert.deepEqual(await findMisfits(page), [], 'at the shop');
    await shot('voyage-shop-chosen');
    await page.click('[data-buy]');
    assert.ok((await readRun(page)).buttons < 60, 'the big button pays');

    await page.press('Escape'); // asks whether the rest should wait until tomorrow
    await page.waitFor(`!!document.querySelector('.voyage-dialog[open]')`);
    await page.click('.voyage-dialog [value="home"]');
    await page.waitFor(`!!document.querySelector('.confirm-dialog[open]')`);
    await page.click('.confirm-dialog [value="confirm"]');
    await page.waitFor(isStep('ended'));
    await page.click('[data-again]');
    await page.waitFor(`!!document.querySelector('.vg-page.fireside [data-begin]')`);
    assert.equal(await readRun(page), null, 'the tale is put away');
  },
};
