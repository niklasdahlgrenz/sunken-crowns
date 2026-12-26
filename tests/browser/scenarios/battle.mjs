import assert from 'node:assert/strict';
import { callbacksPerFrame, clickTile, onScreen, openPreview, playBattle, reachPlayerTurn } from '../steps.mjs';

/** Plays every matching chapter one after the other in the same page, which also shows whether anything piles up. */
function battles(matches) {
  return async ({ page, url, shot }) => {
    await openPreview(page, url, 'ch3');
    const chapters = await page.eval(async () =>
      (await import('/src/data/chapters.js')).CHAPTERS.map(({ id, isBounty }) => ({ id, isBounty: !!isBounty }))
    );
    for (const { id } of chapters.filter(matches)) {
      await page.eval((chapterId) => {
        const { campaign } = window.__tactics;
        campaign.unlockedHeroes.forEach((hero) => (campaign.heroes[hero].level = 8));
        window.__tactics.startChapter(chapterId);
      }, id);
      await page.sleep(400);
      await shot(`chapter-${id}`);
      const result = await playBattle(page);
      assert.ok(result.won ? result.foes === 0 : result.heroes === 0, `chapter ${id} ends cleanly`);
      await page.click('#btn-res-camp');
      await page.waitFor(onScreen('camp'));
    }
  };
}

function contracts(half) {
  return async ({ page, url, shot }) => {
    await openPreview(page, url, 'world_mist');
    const ids = await page.eval(async () => (await import('/src/data/contracts.js')).CONTRACTS.map((c) => c.id));
    for (const id of ids.filter((_, i) => i % 2 === half)) {
      await page.eval((contractId) => {
        const { campaign } = window.__tactics;
        campaign.unlockedHeroes.forEach((hero) => (campaign.heroes[hero].level = 8));
        window.__tactics.startContract(contractId, { force: true });
      }, id);
      await page.waitFor(onScreen('battle'));
      await page.sleep(400);
      await shot(id);
      const result = await playBattle(page);
      assert.ok(result.won ? result.foes === 0 : result.heroes === 0, `${id} ends cleanly`);
      await page.click('#btn-res-camp');
      await page.waitFor(onScreen('camp'));
    }
  };
}

const activeHero = (page) =>
  page.eval(() => {
    const { activeUnit: u } = window.__tactics;
    return { id: u.id, gx: u.gx, gz: u.gz, moved: u.moved, acted: u.acted };
  });

export default {
  story: battles((c) => !c.isBounty),
  bounties: battles((c) => c.isBounty),
  contracts1: contracts(0),
  contracts2: contracts(1),

  /** Orders with the real mouse and keyboard: move, undo, strike, camera, danger zone, speed, leave in mid-attack. */
  async controls({ page, url, shot }) {
    await openPreview(page, url, 'bounty1');
    await reachPlayerTurn(page);
    await page.sleep(1500); // the camera glides to the hero first
    const start = await activeHero(page);

    const goal = await page.eval(() => {
      const { activeUnit, reachableMap, getUnitAt } = window.__tactics;
      const tiles = [...reachableMap.keys()].map((key) => key.split(',').map(Number));
      const [gx, gz] = tiles.find(([x, z]) => (x !== activeUnit.gx || z !== activeUnit.gz) && !getUnitAt.call(window.__tactics, x, z));
      return { gx, gz };
    });
    await clickTile(page, goal);
    await page.waitFor(`window.__tactics.activeUnit.moved && !window.__tactics.busy`);
    assert.deepEqual(await activeHero(page), { ...start, ...goal, moved: true }, 'a click walks the hero there');
    await page.press('z');
    assert.deepEqual(await activeHero(page), start, 'Undo takes the walk back');

    const view = () =>
      page.eval(() => {
        const { rig } = window.__tactics.stage;
        return { focus: rig.targetFocus.toArray(), yaw: rig.turn.target };
      });
    await page.press('c');
    const framed = await view();
    await page.keyDown('d');
    await page.sleep(300);
    await page.keyUp('d');
    assert.notDeepEqual((await view()).focus, framed.focus, 'D pans the camera');
    await page.press('c');
    assert.deepEqual(await view(), framed, 'C returns to the hero');
    await page.press('e');
    assert.notEqual((await view()).yaw, framed.yaw, 'E turns the camera');
    await page.press('q');
    await page.sleep(900);

    const danger = () => page.eval(() => window.__tactics.dangerOverlays.used);
    await page.press('t');
    assert.ok((await danger()) > 0, 'T shows the danger zone');
    await shot('danger-zone');
    await page.press('t');
    assert.equal(await danger(), 0, 'T hides it again');
    const speed = () => page.eval(() => window.__tactics.timeline.speed);
    const speeds = [];
    for (let i = 0; i < 3; i++) {
      await page.press('f');
      speeds.push(await speed());
    }
    assert.deepEqual(speeds, [1.5, 2, 1], 'F cycles through the battle speeds');

    // An enemy steps up to the hero; a click on its chest must strike it, not the tile behind.
    const foe = await page.eval(() => {
      const game = window.__tactics;
      const hero = game.activeUnit;
      const near = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, z]) => ({ gx: hero.gx + x, gz: hero.gz + z }));
      const tile = near.find(
        ({ gx, gz }) =>
          game.world.isWalkable(gx, gz) &&
          !game.getUnitAt(gx, gz) &&
          game.world.getCell(gx, gz).h === game.world.getCell(hero.gx, hero.gz).h
      );
      const enemy = game.units.find((u) => u.team === 'enemy');
      Object.assign(enemy, tile);
      enemy.view.group.position.copy(game.world.standPosition(tile.gx, tile.gz));
      hero.mp = hero.maxMp;
      game.setCommandMode('skill', hero.basicSkill);
      return tile;
    });
    await clickTile(page, foe, 0.6);
    await page.waitFor(`window.__tactics.activeUnit.acted || window.__tactics.busy`, { timeout: 3000 });
    await page.sleep(120);
    await page.eval(() => window.__tactics.openCamp());
    await page.sleep(1500);
    const left = await page.eval(() => ({ screen: window.__tactics.screen, busy: window.__tactics.busy }));
    assert.deepEqual(left, { screen: 'camp', busy: false }, 'leaving in mid-attack ends the battle for good');
  },

  /** Rematches and new battlefields give back everything they took from the GPU, and one loop keeps drawing. */
  async memory({ page, url }) {
    await openPreview(page, url, 'ch3');
    const ids = await page.eval(async () => (await import('/src/data/chapters.js')).CHAPTERS.map((c) => c.id));
    const tour = async () => {
      let peak = { geometries: 0, textures: 0, programs: 0 };
      for (const id of ids) {
        const used = await page.eval(async (chapterId) => {
          const game = window.__tactics;
          game.startChapter(chapterId);
          const count = () => {
            const { memory, programs } = game.stage.renderer.info;
            return { ...memory, programs: programs.length };
          };
          // Pictures reach the graphics card when they are drawn for the first time, and a busy computer needs its time for that.
          // So the numbers count once they have rested for a second and 20 drawn frames, or as they are after 20 seconds.
          const begun = performance.now();
          let [used, restsSince, frames] = [count(), begun, 0];
          while (performance.now() - begun < 20000 && (frames < 20 || performance.now() - restsSince < 1000)) {
            await new Promise((resolve) => requestAnimationFrame(resolve));
            const now = count();
            if (Object.keys(now).some((kind) => now[kind] !== used[kind])) [used, restsSince, frames] = [now, performance.now(), 0];
            else frames += 1;
          }
          return used;
        }, id);
        peak = Object.fromEntries(Object.keys(peak).map((key) => [key, Math.max(peak[key], used[key])]));
      }
      return peak;
    };
    await tour();
    const second = await tour();
    await tour();
    const last = await tour();
    for (const kind of Object.keys(second)) {
      assert.ok(last[kind] <= second[kind], `${kind} grew from ${second[kind]} to ${last[kind]} in two more tours`);
    }
    // The second callback is Stage.judgeFrame, which measures every frame.
    assert.ok((await callbacksPerFrame(page)) < 2.2, 'one loop draws the battle');

    const visitCity = async () => {
      await page.eval(() => window.__tactics.openCamp());
      // The town loads its engine first. Counted before that, a visit would seem to have one loop less than the next one.
      await page.waitFor(`!!window.__tactics.ui.worldUI.walkEngine?.hasArrived`, { timeout: 60000 });
      return callbacksPerFrame(page);
    };
    const firstVisit = await visitCity();
    for (let i = 0; i < 4; i++) {
      await page.click('[data-camp-tab="map"]');
      await page.sleep(80);
      await page.click('[data-camp-tab="city"]');
      await page.sleep(80);
    }
    const lastVisit = await visitCity();
    assert.ok(lastVisit <= firstVisit + 0.2, `coming back to a city never adds a second loop: ${firstVisit}, then ${lastVisit}`);
  },
};
