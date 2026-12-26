import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { closeWorldModal, onScreen, openPreview, openTitle, reachPlayerTurn, worldModal } from '../steps.mjs';

const CITY_ROUTES = ['world_banaue', 'world_solis', 'world_watchtower', 'world_observatory', 'world_mist', 'world_stormwall'];

export default {
  async title({ page, url, shot }) {
    await openTitle(page, url);
    await shot('title');
    assert.equal(await page.eval(`document.querySelector('#btn-continue-campaign').disabled`), true);

    await page.click('#btn-new-campaign');
    await page.waitFor(`(() => {
      if (window.__tactics.screen === 'prologue') window.__tactics.ui.skipStory();
      return ${onScreen('camp')};
    })()`);
    await page.eval(() => window.__tactics.ui.skipStory());
    await page.waitFor(`!window.__tactics.dialogueActive`);
    const state = () =>
      page.eval(() => {
        const { gold, unlockedHeroes, activeSlot, world } = window.__tactics.campaign;
        return { gold, unlockedHeroes, activeSlot, city: world.currentCityId };
      });
    const started = await state();
    assert.deepEqual(started.unlockedHeroes, ['tala'], 'a new story starts with Tala alone');

    await openTitle(page, url, { withSave: true });
    await page.click('#btn-continue-campaign');
    await page.waitFor(onScreen('camp'));
    assert.deepEqual(await state(), started, 'Continue restores the saved story');
  },

  /** What must never happen to a saved adventure: on the title, with a key held down, in a lost battle and in two windows. */
  async nothingLost({ page, url, shot }) {
    const SLOT = 'sunken_crowns_save_slot_1';
    const raw = await readFile(new URL('../../fixtures/saves/midgame.json', import.meta.url), 'utf8');
    const readSlot = () => page.eval((key) => localStorage.getItem(key), SLOT);
    const getGold = () => page.eval(() => window.__tactics.campaign.gold);
    await page.goto(`${url}/`);
    await page.waitFor(onScreen('title'));
    await page.eval((key, data) => localStorage.setItem(key, data), SLOT, raw);

    await openTitle(page, url, { withSave: true });
    await page.click('#screen-title [data-open-settings]');
    await page.waitFor(`!!document.querySelector('dialog[open] [data-difficulty]')`);
    await page.eval(() => document.querySelector('dialog[open] [data-difficulty][value="story"]').click());
    await page.press('Escape');
    assert.equal(await readSlot(), raw, 'a setting on the title leaves the save alone');

    await page.eval(() => document.querySelector('#btn-new-campaign').focus());
    await page.hold('Enter', 25);
    await page.sleep(400);
    assert.equal(await page.eval(() => window.__tactics.screen), 'title', 'a key held down answers no question');
    assert.equal(await readSlot(), raw);

    await openTitle(page, url, { withSave: true });
    await page.click('#btn-continue-campaign');
    await page.waitFor(onScreen('camp'));
    const { gold } = JSON.parse(raw);
    assert.equal(await getGold(), gold);

    await page.eval(() => {
      const { worldUI } = window.__tactics.ui;
      worldUI.modal = { kind: 'shop', data: { shopId: 'mina_curios', tab: 'buy' } };
      worldUI.render();
      document.querySelector('[data-buy-pack]:not([disabled])').focus();
    });
    const countCards = () => page.eval(() => Object.values(window.__tactics.campaign.triad.ownedCards).reduce((sum, n) => sum + n, 0));
    const cards = await countCards();
    await page.hold('Enter', 25);
    assert.equal((await countCards()) - cards, 3, 'a key held down buys one pack');

    const rich = await getGold();
    await page.eval(async () => {
      const game = window.__tactics;
      const { grantChestLoot } = await import('/src/battle/encounter.js');
      game.startChapter(1);
      grantChestLoot(game.campaign, { gold: 500 });
    });
    assert.equal(await getGold(), rich + 500, 'a chest pays at once');
    await reachPlayerTurn(page);
    await page.waitFor(`getComputedStyle(document.querySelector('#recruit-modal')).visibility === 'hidden'`);
    await page.click('#btn-camp');
    await page.waitFor(`(() => {
      document.querySelector('dialog[open] [value="confirm"]')?.click();
      return ${onScreen('camp')};
    })()`);
    assert.equal(await getGold(), rich, 'and is given back when the battle is left');

    const theirs = JSON.stringify({ ...JSON.parse(await readSlot()), gold: 12345 });
    await page.eval((key, data) => {
      const other = document.body.appendChild(document.createElement('iframe')); // it has a window of its own
      other.contentWindow.localStorage.setItem(key, data);
    }, SLOT, theirs);
    await page.waitFor(`!!document.querySelector('dialog[open]')`);
    await shot('two-windows');
    await page.eval(() => window.__tactics.campaign.commit());
    assert.equal(await readSlot(), theirs, 'the older window writes nothing over the newer one');
    await page.click('dialog[open] [value="confirm"]');
    await page.waitFor(`window.__tactics.campaign.gold === 12345`);
  },

  /** The quest log without a mouse, and the walk into an area and back with the same two companions. */
  async logAndWalk({ page, url }) {
    await page.goto(`${url}/?preview=area&id=banaue_camp`);
    await page.waitFor(`window.__tactics.ui.worldUI.walkEngine?.isHeld() === false`);
    await page.click('#btn-open-quests');
    await page.waitFor(worldModal);
    const getScroll = () => page.eval(() => document.querySelector('.world-modal-box .modal-scroll').scrollTop);
    const start = await getScroll();
    await page.press('ArrowDown');
    await page.press('ArrowDown');
    assert.ok((await getScroll()) > start, 'the arrow keys read on in the quest log');
    await closeWorldModal(page);
    assert.equal(await page.eval(() => document.activeElement.id), 'btn-open-quests', 'the focus goes back to where it came from');

    const getCompany = () => page.eval(() => window.__tactics.ui.worldUI.walkEngine.companions.map(({ id }) => id));
    const goTo = async (sceneId) => {
      await page.eval((id) => window.__tactics.ui.worldUI.enterScene(id), sceneId);
      await page.waitFor(`window.__tactics.campaign.getCurrentScene().id === '${sceneId}' && window.__tactics.ui.worldUI.walkEngine?.isHeld() === false`);
    };
    const company = await getCompany();
    assert.equal(company.length, 2);
    for (const sceneId of ['banaue_aerie', 'banaue_camp', 'banaue_aerie']) {
      await goTo(sceneId);
      assert.deepEqual(await getCompany(), company, `the same two come along to ${sceneId}`);
    }
  },

  /** A player of the first public version comes back: their save opens and every screen works with it. */
  async oldSaves({ page, url, shot }) {
    for (const name of ['before-slots', 'midgame', 'finished']) {
      const raw = await readFile(new URL(`../../fixtures/saves/${name}.json`, import.meta.url), 'utf8');
      const key = name === 'before-slots' ? 'sunken_crowns_poc_save_v1' : 'sunken_crowns_save_slot_1';
      await page.goto(`${url}/`);
      await page.waitFor(onScreen('title'));
      await page.eval((slot, data) => {
        localStorage.clear();
        localStorage.setItem(slot, data);
      }, key, raw);
      await openTitle(page, url, { withSave: true });
      await page.click('#btn-continue-campaign');
      await page.waitFor(onScreen('camp'));
      const { gold, completedChapters } = JSON.parse(raw);
      const opened = await page.eval(() => {
        const { campaign } = window.__tactics;
        return { gold: campaign.gold, completedChapters: campaign.completedChapters };
      });
      assert.deepEqual(opened, { gold, completedChapters });
      for (const tab of ['map', 'party', 'deck', 'city']) {
        await page.click(`[data-camp-tab="${tab}"]`);
        await page.sleep(150);
        await shot(`save-${name}-${tab}`);
      }
    }
  },

  /** The hour goes on with a rest, the player chooses it at an inn, and town and rooms follow. */
  async hours({ page, url, shot }) {
    const hours = () => page.eval(() => {
      const { campaign, ui } = window.__tactics;
      const { hour, stage } = ui.worldUI.walkEngine;
      return [campaign.world.hour, hour, stage?.daylight.hour];
    });
    await openPreview(page, url, 'world_solis');
    await page.waitFor(`!!window.__tactics.ui.worldUI.walkEngine?.stage`);
    assert.deepEqual(await hours(), ['evening', 'evening', 'evening']);
    await page.waitFor(`window.__tactics.ui.worldUI.walkEngine.isComplete`);
    await page.moveMouse(600, 500); // in a quiet moment the buttons are gone until the mouse moves
    await page.waitFor(`!document.querySelector('.town-silent')`);
    await page.click('#btn-rest-city');
    await page.waitFor(`window.__tactics.ui.worldUI.walkEngine.stage.daylight.hour === 'night'`, { timeout: 60000 });
    await shot('hour-night');
    assert.match(await page.eval(() => document.querySelector('.city-hour').textContent), /Night/);

    await page.eval(() => {
      const { worldUI } = window.__tactics.ui;
      worldUI.enterInterior('solis_inn');
    });
    await page.waitFor(`!!window.__tactics.ui.worldUI.walkEngine?.stage`);
    assert.deepEqual(await hours(), ['night', 'night', 'night'], 'it is night in the inn as well');
    await page.eval(() => {
      const { worldUI } = window.__tactics.ui;
      const { spots } = worldUI.getActiveSceneCity();
      worldUI.openModal('inn', { cityId: 'port_solis', spot: spots.find((spot) => spot.opensInnCityId) });
    });
    await page.click('[data-rest-until="day"]');
    await page.waitFor(`window.__tactics.ui.worldUI.walkEngine.stage.daylight.hour === 'day'`, { timeout: 40000 });
    await shot('hour-inn-day');
    assert.equal(await page.eval(`!!${worldModal}`), false, 'the room can be seen while the light changes');
  },

  async cities({ page, url, shot }) {
    for (const route of CITY_ROUTES) {
      await openPreview(page, url, route);
      await page.waitFor(`window.__tactics.ui.worldUI.walkEngine?.isHeld() === false`); // Tala walks once the living town is there
      const position = () => page.eval(() => ({ ...window.__tactics.ui.worldUI.walkEngine.player }));
      const before = await position();
      for (const key of ['d', 'a', 'w', 's']) {
        await page.keyDown(key);
        await page.sleep(160);
        await page.keyUp(key);
      }
      const after = await position();
      assert.notDeepEqual([after.x, after.y], [before.x, before.y], `${route}: Tala walks`);
      await shot(route);

      const spots = await page.eval(() => {
        const { campaign } = window.__tactics;
        return campaign.getCurrentCity().spots
          .filter((s) => s.kind !== 'battle' && !(s.isHiddenUntil && !s.isHiddenUntil(campaign)))
          .filter((s) => !s.isUnlocked || s.isUnlocked(campaign))
          .map((s) => s.id);
      });
      for (const id of spots) {
        const enteredInterior = await page.eval((spotId) => {
          const { campaign, ui } = window.__tactics;
          ui.worldUI.handleSpotInteraction(campaign.getCurrentCity().spots.find((s) => s.id === spotId));
          return ui.worldUI.activeInteriorId || null;
        }, id);
        if (enteredInterior) {
          await page.waitFor(
            `window.__tactics.ui.worldUI.activeInteriorId === '${enteredInterior}' && !!window.__tactics.ui.worldUI.walkEngine?.player`
          );
          const hasKeeper = await page.eval(() => {
            const { ui } = window.__tactics;
            const scene = ui.worldUI.getActiveSceneCity();
            const spot = scene?.spots?.find((s) => s.opensShopId || s.opensInnCityId);
            if (spot) ui.worldUI.handleSpotInteraction(spot);
            return Boolean(spot);
          });
          if (hasKeeper) {
            await page.waitFor(`${worldModal}?.innerText.trim().length > 20`);
            await closeWorldModal(page);
          }
          await page.eval(() => window.__tactics.ui.worldUI.exitInterior());
          await page.waitFor(
            `!window.__tactics.ui.worldUI.activeInteriorId && !!window.__tactics.ui.worldUI.walkEngine?.player`
          );
        } else {
          await page.waitFor(`${worldModal}?.innerText.trim().length > 20`);
          await closeWorldModal(page);
        }
      }
      for (const button of ['#btn-open-quests', '#btn-open-feats', '#btn-open-saves']) {
        await page.click(button);
        await page.waitFor(`!!${worldModal}`);
        await closeWorldModal(page);
      }
    }
  },

  async map({ page, url, shot }) {
    await openPreview(page, url, 'world_mist');
    const cities = await page.eval(async () => (await import('/src/data/worldData.js')).WORLD_CITIES.map((c) => c.id));
    for (const id of cities) {
      await page.click('[data-camp-tab="map"]');
      await page.waitFor(`!!document.querySelector('[data-map-city="${id}"]')`);
      await page.click(`[data-map-city="${id}"]`);
      if (id === cities[0]) await shot('map');
      await page.click('[data-travel-to], #btn-enter-current-city');
      await page.waitFor(
        `window.__tactics.campaign.world.currentCityId === '${id}' && !!document.querySelector('#city-walk-canvas')`
      );
      await page.waitFor(`!document.querySelector('#scene-transition-wipe.active')`); // it takes the clicks while it plays
    }
  },

  async shops({ page, url, shot }) {
    await openPreview(page, url, 'world_mist');
    const shops = await page.eval(async () => {
      const { campaign } = window.__tactics;
      campaign.gold = 90000;
      campaign.world.reputation = 900;
      campaign.world.shards = 90;
      return Object.keys((await import('/src/data/worldData.js')).WORLD_SHOPS);
    });
    // Gold alone proves nothing here, because a purchase can complete a quest that pays more than it cost.
    const owned = () => page.eval(() => {
      const { inventory, triad, world } = window.__tactics.campaign;
      const cards = Object.values(triad.ownedCards).reduce((sum, n) => sum + n, 0);
      return inventory.length + cards + world.keyItems.length;
    });
    const openShop = (shopId, tab = 'buy') =>
      page.eval((data) => {
        const { worldUI } = window.__tactics.ui;
        worldUI.modal = { kind: 'shop', data };
        worldUI.render();
      }, { shopId, tab });

    for (const shopId of shops) {
      for (const goods of ['[data-buy-pack]', '[data-buy-card]', '[data-buy-item]', '[data-buy-key]']) {
        await openShop(shopId);
        await page.waitFor(`!!${worldModal}`);
        if (!(await page.eval(`!!document.querySelector('${goods}:not([disabled])')`))) continue;
        const before = await owned();
        await page.click(`${goods}:not([disabled])`);
        assert.ok((await owned()) > before, `${shopId}: ${goods} delivers`);
      }
      await shot(`shop-${shopId}`);
    }

    const smithy = await page.eval(async () => {
      const { WORLD_SHOPS } = await import('/src/data/worldData.js');
      return Object.values(WORLD_SHOPS).find((s) => s.hasUpgradeAnvil).id;
    });
    await openShop(smithy, 'anvil');
    await page.click('[data-upgrade-item]:not([disabled])');
    await page.waitFor(`Object.values(window.__tactics.campaign.world.itemUpgrades).some((level) => level > 0)`);
    await shot('anvil');
  },

  async party({ page, url, shot }) {
    await openPreview(page, url, 'world_observatory');
    await page.eval(async () => {
      const { ITEMS } = await import('/src/data/items.js');
      window.__tactics.campaign.inventory = Object.keys(ITEMS);
    });
    await page.click('[data-camp-tab="party"]');
    const heroes = await page.eval(() => window.__tactics.campaign.unlockedHeroes);
    for (const id of heroes) {
      await page.click(`[data-select-hero="${id}"]`);
      const gear = () => page.eval((hero) => ({ ...window.__tactics.campaign.heroes[hero].equip }), id);
      await page.click('#btn-auto-equip');
      const best = await gear();
      assert.ok(best.weapon && best.armor, `${id} wears a weapon and armor`);
      await page.click('[data-unequip]');
      assert.notDeepEqual(await gear(), best, `${id} takes a piece off`);
      await page.click('[data-equip-idx]:not([disabled])');
    }
    await shot('party');
  },

  /** Sound and speed choices belong to the player, not to a save: they are still there after a reload. */
  async settings({ page, url }) {
    const stored = () =>
      page.eval(async () => {
        const { settings } = await import('/src/settings.js');
        return Object.fromEntries(['muted', 'music', 'battleSpeed'].map((key) => [key, settings.get(key)]));
      });
    await openPreview(page, url, 'ch2');
    const before = await stored();
    await page.eval(() => window.__tactics.ui.skipStory());
    await page.waitFor(`!window.__tactics.dialogueActive`);
    for (const button of ['#btn-music', '#btn-mute', '#btn-speed']) await page.click(button);
    const changed = await stored();
    assert.deepEqual(changed, { muted: !before.muted, music: !before.music, battleSpeed: 1.5 });
    await openPreview(page, url, 'ch2');
    assert.deepEqual(await stored(), changed, 'the choices survive a reload');
    assert.equal(await page.eval(() => window.__tactics.timeline.speed), 1.5);
  },
};
