import assert from 'node:assert/strict';
import { openPreview, reachPlayerTurn, winMatch, worldModal } from '../steps.mjs';

const PHONE = { width: 390, height: 844, touch: true };
const NARROW_PHONE = { width: 360, height: 640, touch: true };
const TABLET = { width: 820, height: 1180, touch: true };
const PHONE_ON_ITS_SIDE = { width: 844, height: 390, touch: true };
const LARGE_LETTERS = { width: 683, height: 384 }; // a laptop at twice the size, for eyes that need it

const TOWN_READY = `window.__tactics?.ui?.worldUI?.walkEngine?.isHeld() === false`;

/** Whether the middle of an element can be seen and pressed. */
const isInReach = (page, selector) =>
  page.eval((sel) => {
    const element = [...document.querySelectorAll(sel)].at(-1);
    if (!element) return false;
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint((left + right) / 2, (top + bottom) / 2));
  }, selector);

/** Scrolls as a player does, with a finger or the wheel, until the last element that matches can be pressed. */
async function scrollTo(page, { width, height, touch }, selector) {
  const [x, y] = [Math.round(width / 2), Math.round(height * 0.75)];
  for (let i = 0; i < 12; i++) {
    if (await isInReach(page, selector)) return;
    if (touch) await page.slideFingers(Array.from({ length: 10 }, (_, step) => ({ x, y: y - step * height * 0.05 })));
    else await page.call('Input.dispatchMouseEvent', { type: 'mouseWheel', x, y, deltaX: 0, deltaY: height / 3 });
    await page.sleep(350);
  }
  assert.fail(`${selector} cannot be reached in a window of ${width} × ${height}`);
}

const boxes = (page, selector) =>
  page.eval((sel) => [...document.querySelectorAll(sel)].filter((e) => e.checkVisibility()).map((e) => {
    const { left, right, top, bottom } = e.getBoundingClientRect();
    return { left, right, top, bottom, text: e.innerText.trim().slice(0, 30) };
  }), selector);

/** How far two boxes lie over each other, in CSS pixels of the narrower side. */
const getOverlap = (a, b) =>
  Math.min(Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

function assertApart(list, allowed, where) {
  list.forEach((a, i) => list.slice(i + 1).forEach((b) => {
    assert.ok(getOverlap(a, b) <= allowed, `${where}: “${a.text}” and “${b.text}” lie over each other`);
  }));
}

export default {
  /** What a player has to press can be reached in every window: in the dialogs of a town, on the map and after a match. */
  async smallWindows({ page, url, shot }) {
    for (const window of [PHONE, PHONE_ON_ITS_SIDE, LARGE_LETTERS]) {
      const size = `${window.width}x${window.height}`;
      await page.resize(window);
      await openPreview(page, url, 'world_banaue');
      await page.waitFor(TOWN_READY);
      const dialogs = [
        ['npc', '.npc-dialog-actions button', (ui, camp) => ui.handleSpotInteraction(camp.getCurrentCity().spots.find((s) => s.challengerId))],
        ['saves', '.world-modal-box button', (ui) => ui.openModal('saves')],
        ['deploy', '[data-launch-chapter]', (ui) => ui.openModal('deploy', { chapterId: 1, party: ['tala'] })],
      ];
      for (const [name, last, open] of dialogs) {
        await page.eval(`(${open})(window.__tactics.ui.worldUI, window.__tactics.campaign)`);
        await page.waitFor(`!!${worldModal}`);
        await scrollTo(page, window, last);
        await shot(`small-${size}-${name}`);
        assert.ok(await isInReach(page, '#btn-close-world-modal'), `${size}: ${name} can be closed from everywhere`);
        const [box] = await boxes(page, '.world-modal-box');
        for (const button of await boxes(page, '.world-modal-box button')) {
          assert.ok(button.right <= box.right && button.left >= box.left, `${size}: “${button.text}” sticks out of ${name}`);
        }
        await page.eval(() => window.__tactics.ui.worldUI.closeModal());
      }

      await page.click('[data-camp-tab="map"]');
      await page.waitFor(`!!document.querySelector('[data-map-city]')`);
      await page.click('[data-map-city="port_solis"]');
      await page.eval(() => (document.querySelector('#camp-body').scrollTop = 0));
      await scrollTo(page, window, '[data-travel-to]');
      await shot(`small-${size}-map`);

      await page.eval(() => window.__tactics.ui.worldUI.startDuel('kaelen_camp'));
      await page.waitFor(`!!window.__tactics.ui.triad.match`);
      const isWide = await page.eval(() => {
        const body = document.querySelector('#camp-body');
        return body.scrollWidth > body.clientWidth + 1;
      });
      assert.equal(isWide, false, `${size}: the card table does not scroll sideways`);
      for (const count of await boxes(page, '.tt-count')) assert.ok(count.left >= 0 && count.right <= window.width, `${size}: the score is on the page`);
      await page.eval(() => (document.querySelector('#camp-body').scrollTop = 1e4));
      await winMatch(page);
      await page.waitFor(`!document.querySelector('.tt-result').hidden`);
      await page.sleep(500);
      await shot(`small-${size}-result`);
      assert.ok(await isInReach(page, '.tt-result-box h2'), `${size}: the result is in view`);
    }
  },

  /** The pictures of a town and its areas hang beside each other, and the header of a town stands in one row. */
  async cityPlans({ page, url, shot }) {
    const listAreas = () => page.eval(async () => Object.values((await import('/src/data/areas.js')).AREAS).map(({ id, cityId }) => ({ id, cityId })));
    const sizes = [{ width: 1280, height: 720 }, PHONE, LARGE_LETTERS];
    await openPreview(page, url, 'world_banaue');
    const cities = Map.groupBy(await listAreas(), ({ cityId }) => cityId);
    for (const [cityId, ways] of cities) {
      await page.goto(`${url}/?preview=area&id=${ways[0].id}`);
      await page.waitFor(TOWN_READY);
      await page.eval((ids) => {
        const { campaign, ui } = window.__tactics;
        campaign.world.visitedAreas = [...new Set([...campaign.world.visitedAreas, ...ids])];
        ui.worldUI.render();
      }, ways.map(({ id }) => id));
      for (const size of sizes) {
        const where = `${cityId} at ${size.width}`;
        await page.resize(size);
        assertApart(await boxes(page, '.city-header-left > *, .city-header-right > *'), 0, where);
        await page.eval(() => window.__tactics.ui.worldUI.openModal('plan'));
        await page.waitFor(`document.querySelectorAll('.plan-card').length > 1`);
        await page.sleep(300);
        const cards = await boxes(page, '.plan-card');
        const [plan] = await boxes(page, '.city-plan');
        await shot(`plan-${cityId}-${size.width}`);
        assert.equal(cards.length, ways.length + 1);
        assertApart(cards, 12, where); // they are pinned a little askew
        for (const card of cards) assert.ok(card.top >= plan.top - 6 && card.bottom <= plan.bottom + 6, `${where}: “${card.text}” is cut off`);
        await page.eval(() => window.__tactics.ui.worldUI.closeModal());
      }
    }
  },

  /** A battle with fingers: one slides the island, two bring it closer, a tap shows the forecast and the next one strikes. */
  async fingers({ page, url, shot }) {
    await page.resize(PHONE);
    await openPreview(page, url, 'bounty1');
    await page.waitFor(`(() => {
      const game = window.__tactics;
      if (game.dialogueActive) game.ui.skipStory();
      return game.formationMode;
    })()`);
    for (const size of [PHONE, NARROW_PHONE, PHONE_ON_ITS_SIDE, TABLET]) {
      await page.resize(size);
      await page.sleep(200);
      const panels = await boxes(page, '#formation-bar, #unit-card');
      assert.equal(panels.length, 2);
      assertApart(panels, 0, `a formation at ${size.width} × ${size.height}`);
      await shot(`fingers-formation-${size.width}`);
    }
    await page.resize(PHONE);
    await reachPlayerTurn(page);
    await page.sleep(1800); // the camera glides to the hero first
    await shot('fingers');
    const view = () => page.eval(() => {
      const { activeUnit, stage, world } = window.__tactics;
      const { x, y } = stage.rig.toScreen(world.standPosition(activeUnit.gx, activeUnit.gz));
      return { x, y, zoom: stage.rig.zoom };
    });
    const before = await view();
    await page.slideFingers(Array.from({ length: 11 }, (_, i) => ({ x: 120 + i * 8, y: 330 })));
    await page.sleep(300);
    const slid = await view();
    assert.ok(Math.abs(slid.x - before.x - 80) < 15 && Math.abs(slid.y - before.y) < 15, `the island follows the finger: ${JSON.stringify([before, slid])}`);
    await page.slideFingers(
      Array.from({ length: 11 }, (_, i) => ({ x: 160 - i * 6, y: 330 })),
      Array.from({ length: 11 }, (_, i) => ({ x: 230 + i * 6, y: 330 }))
    );
    await page.sleep(900);
    assert.ok((await view()).zoom > slid.zoom * 1.3, 'two fingers bring it closer');
    assert.equal(await page.eval('visualViewport.scale'), 1, 'and not the page');

    const foe = await page.eval(async () => {
      const game = window.__tactics;
      const { activeUnit: hero, stage, world } = game;
      const target = game.units.find((u) => u.team === 'enemy' && !u.boss);
      const [gx, gz] = [[0, 1], [1, 0], [0, -1], [-1, 0]]
        .map(([x, z]) => [target.gx + x, target.gz + z])
        .find(([x, z]) => world.isWalkable(x, z) && !game.getUnitAt(x, z) && Math.abs(world.getCell(x, z).h - world.getCell(target.gx, target.gz).h) <= 1);
      Object.assign(hero, { gx, gz });
      hero.view.standAt(game.getFooting(gx, gz));
      game.setCommandMode('skill', hero.basicSkill);
      stage.rig.zoomBy(-5);
      stage.rig.focusOn(world.standPosition(target.gx, target.gz));
      return target.id;
    });
    await page.sleep(1500);
    const look = () => page.eval((id) => {
      const game = window.__tactics;
      const target = game.units.find((u) => u.id === id);
      const spot = game.world.standPosition(target.gx, target.gz);
      spot.y += 0.35;
      const { x, y } = game.stage.rig.toScreen(spot);
      return { x, y, hp: target.hp, isTold: document.querySelector('#forecast-tip').classList.contains('show'), acted: game.activeUnit.acted };
    }, foe);
    const aimed = await look();
    await page.tap(aimed.x, aimed.y);
    await page.waitFor(`document.querySelector('#forecast-tip').classList.contains('show')`);
    await shot('fingers-forecast');
    const told = await look();
    assert.deepEqual([told.hp, told.acted], [aimed.hp, false], 'the first tap only shows what would happen');
    await page.tap(told.x, told.y);
    await page.waitFor(`window.__tactics.busy || window.__tactics.activeUnit.acted`, { timeout: 5000 });
  },
};
