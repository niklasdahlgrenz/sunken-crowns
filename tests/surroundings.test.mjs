// What the towns sound like at the four hours: the choice of sounds, the samples behind them, and how one hour becomes another.

import assert from 'node:assert/strict';
import { after, describe, test } from 'node:test';

import { AMBIENCE, CALLS } from '../src/audio/ambience.js';
import { renderSample } from '../src/audio/instruments.js';
import { AREAS } from '../src/data/areas.js';
import { CALL_KINDS, SURROUNDINGS, getPlaceOfSounds } from '../src/data/surroundings.js';
import { HOURS } from '../src/data/townHours.js';
import { WORLD_CITIES } from '../src/data/worldData.js';
import { installStorage } from './helpers/browserless.mjs';
import { createFakeMixer, fakeBuffer } from './helpers/fakeAudio.mjs';

installStorage();
const { settings } = await import('../src/settings.js');
const { Surroundings, pickSurroundings } = await import('../src/surroundings.js');

const PLACES = Object.keys(SURROUNDINGS);

const rmsOf = new Map(); // bed -> how loud its sample is, for the crickets are made softer than the wind
function getRms(name) {
  if (!rmsOf.has(name)) {
    const samples = renderSample(`${name} 0`);
    rmsOf.set(name, Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length));
  }
  return rmsOf.get(name);
}
const namesAt = (place, hour) => {
  const { beds, calls } = pickSurroundings(place, hour);
  return [...beds.map(([name]) => name), ...calls.map(({ name }) => name)];
};

describe('what is heard', () => {
  test('every town and the sky map have sounds of their own at every hour', () => {
    for (const { id } of WORLD_CITIES) assert.ok(SURROUNDINGS[id], id);
    for (const place of PLACES) {
      for (const hour of HOURS) assert.ok(pickSurroundings(place, hour).beds.length > 0, `${place} is silent: ${hour}`);
    }
    const characters = PLACES.map((place) => namesAt(place, 'day').sort().join(' '));
    assert.equal(new Set(characters).size, PLACES.length, 'two places sound the same');
  });

  test('all sounds exist, and all pauses are long enough not to be a loop', () => {
    for (const [place, { beds, calls }] of Object.entries(SURROUNDINGS)) {
      for (const [name, hours] of Object.entries(beds)) {
        assert.ok(AMBIENCE[name], `${place}: ${name}`);
        for (const [hour, level] of Object.entries(hours)) assert.ok(HOURS.includes(hour) && level > 0 && level < 0.1, `${place}: ${name} ${hour}`);
      }
      for (const [name, hours] of Object.entries(calls)) {
        assert.ok(CALLS[name] && CALL_KINDS[name], `${place}: ${name}`);
        for (const [hour, [level, shortest, longest]] of Object.entries(hours)) {
          assert.ok(HOURS.includes(hour) && level > 0 && level < 0.1, `${place}: ${name} ${hour}`);
          assert.ok(shortest >= 2 && longest > shortest * 1.8, `${place}: ${name} ${hour} comes too regularly`);
        }
      }
    }
  });

  test('the night is quieter than the day everywhere, and less happens', () => {
    const loudness = (place, hour) => Math.hypot(...pickSurroundings(place, hour).beds.map(([name, level]) => level * getRms(name)));
    const callsPerMinute = (place, hour) => pickSurroundings(place, hour).calls.reduce((sum, { pauses }) => sum + 120 / (pauses[0] + pauses[1]), 0);
    for (const place of PLACES) {
      assert.ok(loudness(place, 'night') < loudness(place, 'day') * 0.9, `${place}: ${loudness(place, 'night')}`);
      assert.ok(callsPerMinute(place, 'night') < 18, `${place}: too much happens at night`);
    }
  });

  test('birds sing in the morning, crickets and owls after dark, and people sleep', () => {
    for (const place of PLACES) {
      const night = namesAt(place, 'night');
      for (const name of ['songbird', 'thrush', 'rooster', 'gull', 'hawk', 'murmur', 'hammer', 'crate']) {
        assert.ok(!night.includes(name), `${place}: ${name} at night`);
      }
      for (const hour of ['morning', 'day']) {
        for (const name of ['owl', 'chorus']) assert.ok(!namesAt(place, hour).includes(name), `${place}: ${name}, ${hour}`);
      }
    }
    const birds = PLACES.filter((place) => namesAt(place, 'morning').some((name) => ['songbird', 'thrush', 'gull'].includes(name)));
    assert.ok(birds.length >= 5, birds.join(' '));
  });

  test('a market is quieter in the evening, and water and wind stay', () => {
    const levelOf = (place, name, hour) => Object.fromEntries(pickSurroundings(place, hour).beds)[name] ?? 0;
    assert.ok(levelOf('port_solis', 'murmur', 'evening') < levelOf('port_solis', 'murmur', 'day') / 2);
    for (const [place, name] of [['banaue_aerie', 'stream'], ['port_solis', 'waves'], ['watchtower_outpost', 'canyon'], ['stormwall_bastion', 'gale']]) {
      for (const hour of HOURS) assert.ok(levelOf(place, name, hour) > 0, `${place}: ${name} ${hour}`);
    }
  });

  test('behind the walls of a hall nothing of the city is heard, and every other area sounds like its city', () => {
    for (const { id, cityId, sounds } of Object.values(AREAS)) assert.equal(getPlaceOfSounds(id, cityId), sounds ? id : cityId);
    assert.equal(getPlaceOfSounds('port_solis', 'port_solis'), 'port_solis');
    for (const id of ['mist_chapel', 'stormwall_vault']) {
      assert.ok(AREAS[id].sounds, id);
      for (const hour of HOURS) {
        for (const name of ['murmur', 'gale', 'thunder', 'hammer', 'crate', 'songbird', 'thrush']) assert.ok(!namesAt(id, hour).includes(name), `${id}: ${name}, ${hour}`);
      }
    }
  });

  test('an unknown place or hour is silent', () => {
    assert.deepEqual(pickSurroundings('nowhere', 'day'), { beds: [], calls: [] });
    assert.deepEqual(pickSurroundings(undefined, undefined), { beds: [], calls: [] });
  });
});

describe('the samples', () => {
  const peakOf = (samples) => samples.reduce((max, v) => Math.max(max, Math.abs(v)), 0);

  test('every call is clean, neither clips nor ends with a click, and no two takes are the same', () => {
    for (const [name, { takes }] of Object.entries(CALL_KINDS)) {
      const rendered = Array.from({ length: takes }, (_, take) => renderSample(`${name} ${take}`));
      for (const samples of rendered) {
        assert.ok(Math.abs(peakOf(samples) - 0.9) < 1e-3, `${name}: peak ${peakOf(samples)}`);
        assert.ok(Math.abs(samples.at(-1)) < 1e-3 && Math.abs(samples[0]) < 0.05, `${name}: a click`);
      }
      assert.equal(new Set(rendered.map((samples) => samples.slice(0, 9000).join())).size, takes, name);
    }
  });

  test('every loop closes without a seam', () => {
    for (const name of new Set(PLACES.flatMap((place) => Object.keys(SURROUNDINGS[place].beds)))) {
      const samples = renderSample(`${name} 0`);
      const steps = samples.slice(1).map((v, i) => Math.abs(v - samples[i]));
      assert.ok(Math.abs(samples.at(-1) - samples[0]) <= peakOf(steps), `${name}: jumps where the loop closes`);
      assert.ok(peakOf(samples) < 1 && samples.length > 12 * 32000, name);
    }
  });
});

describe('from one hour to another', () => {
  const players = [];
  after(() => players.forEach(({ timer }) => clearTimeout(timer)));

  async function startAt(place, hour, options = {}) {
    const mixer = Object.assign(createFakeMixer(), options);
    const player = new Surroundings(mixer, async () => fakeBuffer());
    players.push(player);
    const now = { place, hour, indoors: false };
    player.follow(() => ({ ...now }));
    const settle = () => new Promise((done) => setImmediate(done));
    await settle();
    return { mixer, player, now, look: () => (player.look(), settle()) };
  }

  test('what stays is only turned down, and what goes fades before it stops', async () => {
    const { mixer, player, now, look } = await startAt('port_solis', 'day');
    const waves = player.beds.get('waves');
    const murmur = player.beds.get('murmur');
    now.hour = 'night';
    mixer.graph.context.currentTime = 20;
    await look();
    assert.equal(player.beds.get('waves'), waves, 'the sea starts anew');
    assert.ok(waves.sources.every(({ stopped }) => stopped === null));
    assert.equal(waves.gain.gain.value, SURROUNDINGS.port_solis.beds.waves.night);
    const [value, start, constant] = murmur.gain.gain.turns.at(-1);
    assert.deepEqual([value, start], [0, 20]);
    assert.ok(murmur.sources.every(({ stopped }) => stopped > 20 + constant * 4), 'the market is cut off');
    assert.ok(constant >= 2, 'the hour changes slowly');
    assert.deepEqual([...player.beds.keys()].sort(), ['chorus', 'waves']);
  });

  test('looking again and again changes nothing', async () => {
    const { mixer, look } = await startAt('banaue_aerie', 'morning');
    const count = mixer.built('BufferSource').filter(({ loop }) => loop).length;
    for (let i = 0; i < 5; i++) await look();
    assert.equal(mixer.built('BufferSource').filter(({ loop }) => loop).length, count);
    assert.equal(count, 2 * 2, 'two beds, each on both sides');
  });

  test('behind a door everything is muffled', async () => {
    const { player, now, look } = await startAt('port_solis', 'day');
    const outside = { hertz: player.bus.door.frequency.value, level: player.bus.level.gain.value };
    now.indoors = true;
    await look();
    assert.ok(player.bus.door.frequency.value < outside.hertz / 10);
    assert.ok(player.bus.level.gain.value < outside.level);
  });

  test('nothing is built for a player who cannot hear it', async () => {
    const { mixer } = await startAt('mist_hollow', 'night', { audible: false });
    assert.equal(mixer.built('BufferSource').length, 0);
    const { player, look } = await startAt('mist_hollow', 'night');
    settings.set('sfxVolume', 0);
    await look();
    assert.equal(player.beds.size + player.calls.length, 0);
    settings.set('sfxVolume', 0.9);
    await look();
    assert.ok(player.beds.size > 0);
  });

  test('nobody chirps while somebody speaks', async () => {
    const { mixer, player } = await startAt('banaue_aerie', 'morning', { ducked: true });
    player.sing(300);
    await new Promise((done) => setImmediate(done));
    assert.equal(mixer.built('BufferSource').filter(({ loop }) => !loop).length, 0);
    mixer.ducked = false;
    player.sing(600);
    await new Promise((done) => setImmediate(done));
    assert.ok(mixer.built('BufferSource').filter(({ loop }) => !loop).length > 20);
  });

  test('outside of the towns there is silence', async () => {
    const { player } = await startAt('port_solis', 'day');
    player.whereabouts = () => null;
    player.look();
    assert.equal(player.beds.size + player.calls.length, 0);
  });
});
