// The tunes of the towns at the four hours: always the same tune, played softer, slower and with fewer voices.

import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import { arrange } from '../src/audio/arranger.js';
import { TRACKS } from '../src/data/score.js';
import { HOURS } from '../src/data/townHours.js';
import { installStorage } from './helpers/browserless.mjs';
import { createFakeMixer, fakeBuffer } from './helpers/fakeAudio.mjs';

installStorage();
const { HOUR_TONES, MusicEngine, OST_TRACKS, StudioTrackPlayer, TrackPlayer, pickTone } = await import('../src/music.js');

const TOWNS = Object.keys(TRACKS).filter((id) => id.startsWith('city:'));

/** A track of the score as it sounds in a fake context: its player, and every note that was started. */
function playScore(id, hour) {
  const mixer = createFakeMixer();
  const track = arrange(TRACKS[id]);
  const buffers = new Map(track.samples.map((key) => [key, fakeBuffer(1)]));
  const player = new TrackPlayer(mixer.graph, { track, buffers }, 0, HOUR_TONES[hour]);
  return { mixer, player, track };
}

describe('how a track is played', () => {
  test('only the tunes of places know the hour', () => {
    for (const id of [...TOWNS, 'map']) assert.equal(pickTone(id, 'night'), HOUR_TONES.night, id);
    for (const id of ['battle', 'boss', 'title', 'triad', 'bond_camp', null, undefined]) assert.equal(pickTone(id, 'night'), HOUR_TONES.day, id);
  });

  test('the Jukebox plays every track as it was recorded', () => {
    assert.equal(pickTone('city:port_solis', 'night', { fromJukebox: true }), HOUR_TONES.day);
  });

  test('the day is the recording itself, and it gets softer from day to evening to night', () => {
    const { hour, ...day } = HOUR_TONES.day;
    assert.deepEqual(day, { level: 1, deep: 0, bright: 0, pace: 1 });
    assert.ok(HOUR_TONES.evening.level < day.level && HOUR_TONES.night.level < HOUR_TONES.evening.level);
    assert.ok(HOUR_TONES.night.bright < HOUR_TONES.evening.bright && HOUR_TONES.night.deep < HOUR_TONES.evening.deep);
    assert.ok(HOUR_TONES.night.pace < 1);
    const semitones = 12 * Math.log2(HOUR_TONES.night.pace);
    assert.ok(Math.abs(semitones - Math.round(semitones)) < 1e-9, 'a slower recording must stay in tune');
    assert.deepEqual(HOURS.map((name) => HOUR_TONES[name].hour), HOURS);
  });
});

describe('the recordings', () => {
  const play = (tone) => {
    const mixer = createFakeMixer();
    const ost = OST_TRACKS['city:banaue_aerie'];
    return { mixer, player: new StudioTrackPlayer(mixer.graph, { file: ost.file, ost, buffer: fakeBuffer(90) }, 0, { tone }) };
  };

  test('an hour that comes while a tune sounds turns it slowly, and the recording goes on', () => {
    const { mixer, player } = play(HOUR_TONES.evening);
    const { source } = player;
    mixer.graph.context.currentTime = 30;
    player.setTone(HOUR_TONES.night);
    assert.equal(player.source, source);
    assert.equal(source.stopped, null);
    assert.equal(mixer.built('BufferSource').length, 1);
    for (const param of [player.level.gain, player.deep.gain, player.bright.gain, source.playbackRate]) {
      const [, start, constant] = param.turns.at(-1);
      assert.ok(start === 30 && constant >= 3, 'it changes at once');
    }
    assert.ok(source.playbackRate.turns.at(-1)[2] >= 10, 'one can hear the pitch slide');
  });

  test('a tune that begins at night is a night tune from its first note', () => {
    const { player } = play(HOUR_TONES.night);
    assert.equal(player.level.gain.value, HOUR_TONES.night.level);
    assert.equal(player.source.playbackRate.value, HOUR_TONES.night.pace);
    assert.equal(player.level.gain.turns.length, 0);
  });
});

describe('the score, where there are no recordings', () => {
  test('fewer voices play at night, but somebody always plays, and the melody stays', () => {
    for (const id of [...TOWNS, 'map']) {
      const { form, parts, rests } = TRACKS[id];
      assert.ok(rests?.night, `${id} has no night`);
      for (const [hour, names] of Object.entries(rests)) {
        for (const name of names.split(' ')) assert.ok(parts[name], `${id}: ${name}`);
        const isOut = (name) => !names.split(' ').includes(name);
        for (const row of form) assert.ok(row.parts.split(' ').some(isOut), `${id}, ${hour}: nobody plays "${row.bars}"`);
        const singers = Object.keys(parts).filter((name) => parts[name].line === 'lead');
        const rows = form.filter((row) => row.parts.split(' ').some((name) => singers.includes(name)));
        for (const row of rows) {
          assert.ok(row.parts.split(' ').some((name) => singers.includes(name) && isOut(name)), `${id}, ${hour}: "${row.bars}" lost its melody`);
        }
      }
    }
  });

  test('the parts that rest fall silent, the others keep their place', () => {
    const { player, track } = playScore('city:port_solis', 'day');
    player.setTone(HOUR_TONES.night);
    track.parts.forEach((part, i) => {
      assert.equal(player.channels[i].gain.value, track.rests.night.includes(i) ? 0 : part.level, part.instrument);
    });
    assert.ok(player.dry.gain.value < 1);
  });

  test('it slows down from its next note on: no gap, no note twice', () => {
    const { mixer, player, track } = playScore('city:banaue_aerie', 'day');
    const times = [];
    player.play = (note, time) => times.push(time);
    player.schedule(10);
    const next = player.timeOf(track.notes[player.next].time);
    player.setTone(HOUR_TONES.night);
    assert.ok(Math.abs(player.timeOf(track.notes[player.next].time) - next) < 1e-9, 'the next note comes when it should');
    mixer.graph.context.currentTime = 9;
    player.schedule(20);
    const written = track.notes.slice(0, times.length).map(({ time }) => time);
    for (let i = 1; i < times.length; i++) {
      const pause = times[i] - times[i - 1];
      const stretch = pause / (written[i] - written[i - 1] || pause);
      assert.ok(pause >= 0 && stretch > 0.999 && stretch < 1.07, `note ${i}: ${stretch}`);
    }
  });
});

describe('the engine', () => {
  test('it tells the hour to the track that sounds, once', () => {
    const engine = new MusicEngine(createFakeMixer());
    const tones = [];
    engine.current = 'city:mist_hollow';
    engine.player = {
      tone: HOUR_TONES.day,
      setTone(tone) {
        this.tone = tone;
        tones.push(tone.hour);
      },
    };
    engine.setHour('evening');
    engine.setHour('evening');
    engine.setHour('night');
    assert.deepEqual(tones, ['evening', 'night']);
  });

  test('while the music is off, an hour makes no sound', () => {
    const mixer = createFakeMixer();
    const engine = new MusicEngine(mixer);
    const before = mixer.graph.context.nodes.length;
    HOURS.forEach((hour) => engine.setHour(hour));
    assert.equal(mixer.graph.context.nodes.length, before);
    assert.equal(engine.player, null);
  });
});
