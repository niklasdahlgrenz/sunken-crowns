// The sounds of a place behind the music: water, wind, birds, frogs, a market. src/data/surroundings.js says what is
// heard where and at which hour, src/audio/ambience.js makes the samples.
//
// They belong to the sound effects: the master mute and the volume of the effects rule them, and whoever switches the
// music off still hears the town. The beds are loops of different lengths, each played twice at slightly different
// speeds; every call is chosen anew. So nothing comes back often enough to be noticed. A place costs the audio thread a
// handful of buffers and one filter, and what cannot be heard is not played.

import { mixer } from './audio/mixer.js';
import { sampleKey } from './audio/instruments.js';
import { forgetSample, getSample } from './audio/samples.js';
import { CALL_KINDS, SURROUNDINGS } from './data/surroundings.js';
import { settings } from './settings.js';

const LOOK = 900; // milliseconds between two looks at where the company is
const AHEAD = 2.2; // seconds of calls that are always scheduled
const HOUR_FADE = 7; // seconds in which one hour becomes another, about as long as the light takes
const PLACE_FADE = 2.4; // seconds for going somewhere else
const DOOR_FADE = 0.6; // and for a door
const TAIL = 3; // time constants until a fade has reached its end
// Heard through an open sky the beds lie about 12 decibels under the music: there when one listens, gone when one does not.
const OUTSIDE = { hertz: 15000, level: 1.4 };
const BEHIND_WALLS = { hertz: 520, level: 0.85 };
const SIDES = [[-0.7, 0.984], [0.7, 1.017]]; // [pan, speed] of the two copies of a bed

/** What is heard at a place and an hour: `beds` as [name, level], `calls` as { name, level, pauses, … }. */
export function pickSurroundings(place, hour) {
  const { beds = {}, calls = {} } = SURROUNDINGS[place] ?? {};
  return {
    beds: Object.entries(beds).flatMap(([name, levels]) => (levels[hour] ? [[name, levels[hour]]] : [])),
    calls: Object.entries(calls).flatMap(([name, hours]) => {
      if (!hours[hour]) return [];
      const [level, ...pauses] = hours[hour];
      return [{ name, level, pauses, ...CALL_KINDS[name] }];
    }),
  };
}

export class Surroundings {
  /** `findSample(key)` returns a promise of an AudioBuffer or null; `random` is Math.random, except for checks. */
  constructor(audio, findSample = getSample, random = Math.random) {
    this.mixer = audio;
    this.findSample = findSample;
    this.random = random;
    this.whereabouts = () => null; // see follow()
    this.heard = null; // { place, hour, indoors } of what sounds now
    this.bus = null; // the door that everything goes through
    this.beds = new Map(); // name -> { level, sources, gain }; gain is null until the sample is there
    this.calls = []; // as pickSurroundings() gives them, and `next`: when it is heard again
    this.timer = null;
    audio.onUpdate(() => this.look());
  }

  /** `whereabouts()` returns { place, hour, indoors }, or null while the company is nowhere to be heard. */
  follow(whereabouts) {
    this.whereabouts = whereabouts;
    this.look();
  }

  /** Follows the company to another place, hour or side of a door. Called often; without a change it only schedules. */
  look() {
    clearTimeout(this.timer);
    this.timer = null;
    if (!this.mixer.audible) return; // the mixer calls again
    const now = settings.get('sfxVolume') > 0 ? this.whereabouts() : null;
    if (now?.place !== this.heard?.place || now?.hour !== this.heard?.hour) this.change(now);
    if (now && now.indoors !== this.heard?.indoors) this.moveDoor(now.indoors, this.heard ? DOOR_FADE : 0);
    this.heard = now;
    this.sing(this.mixer.graph.context.currentTime + AHEAD);
    this.timer = setTimeout(() => this.look(), LOOK);
  }

  openBus() {
    const { context, effects } = this.mixer.graph;
    const door = context.createBiquadFilter();
    door.type = 'lowpass';
    door.frequency.value = OUTSIDE.hertz;
    const level = context.createGain();
    door.connect(level).connect(effects.input);
    this.bus = { door, level };
  }

  moveDoor(indoors, seconds) {
    if (!this.bus) this.openBus();
    const { hertz, level } = indoors ? BEHIND_WALLS : OUTSIDE;
    this.glide(this.bus.door.frequency, hertz, seconds);
    this.glide(this.bus.level.gain, level, seconds);
  }

  /** Lets a value wander, from wherever it is now. */
  glide(param, value, seconds) {
    param.setTargetAtTime(value, this.mixer.graph.context.currentTime, Math.max(0.01, seconds / TAIL));
  }

  change(now) {
    if (!this.bus) this.openBus();
    const { beds, calls } = pickSurroundings(now?.place, now?.hour);
    const seconds = now?.place === this.heard?.place ? HOUR_FADE : PLACE_FADE;
    for (const name of [...this.beds.keys()]) {
      if (!beds.some(([other]) => other === name)) this.endBed(name, seconds);
    }
    for (const [name, level] of beds) this.setBed(name, level, seconds);
    const { currentTime } = this.mixer.graph.context;
    this.calls = calls.map((call) => ({ ...call, next: currentTime + this.pause(call) * this.random() }));
  }

  pause({ pauses: [shortest, longest] }) {
    return shortest + (longest - shortest) * this.random();
  }

  async setBed(name, level, seconds) {
    const playing = this.beds.get(name);
    if (playing) {
      playing.level = level;
      if (playing.gain) this.glide(playing.gain.gain, level, seconds);
      return;
    }
    const bed = { level, sources: [], gain: null };
    this.beds.set(name, bed);
    const buffer = await this.findSample(sampleKey(name));
    if (this.beds.get(name) !== bed) return; // gone before it could be heard
    if (!buffer) {
      this.beds.delete(name);
      return;
    }
    const { context } = this.mixer.graph;
    bed.gain = context.createGain();
    bed.gain.gain.value = 0;
    bed.gain.connect(this.bus.door);
    for (const [side, speed] of SIDES) {
      const source = context.createBufferSource();
      const pan = context.createStereoPanner();
      source.buffer = buffer;
      source.loop = true;
      source.playbackRate.value = speed;
      pan.pan.value = side;
      source.connect(pan).connect(bed.gain);
      source.start(context.currentTime, this.random() * buffer.duration);
      bed.sources.push(source);
    }
    this.glide(bed.gain.gain, bed.level, seconds);
  }

  endBed(name, seconds) {
    const { sources, gain } = this.beds.get(name);
    this.beds.delete(name);
    forgetSample(sampleKey(name));
    if (!gain) return;
    this.glide(gain.gain, 0, seconds);
    const { currentTime } = this.mixer.graph.context;
    sources.forEach((source) => source.stop(currentTime + seconds * 2));
    sources[0].onended = () => gain.disconnect();
  }

  /** Schedules every call that begins before `until`. Nobody chirps while somebody speaks. */
  sing(until) {
    for (const call of this.calls) {
      while (call.next < until) {
        if (!this.mixer.ducked) this.call(call, call.next);
        call.next += this.pause(call);
      }
    }
  }

  async call({ name, level, takes, spread, echo }, time) {
    const { heard } = this;
    const { context, effects } = this.mixer.graph;
    const take = Math.floor(this.random() * takes);
    const distance = 0.45 + 0.55 * this.random();
    const side = (this.random() * 2 - 1) * spread;
    const buffer = await this.findSample(sampleKey(name, take));
    if (!buffer || heard?.place !== this.heard?.place) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    const pan = context.createStereoPanner();
    source.buffer = buffer;
    source.playbackRate.value = 0.97 + 0.06 * this.random();
    gain.gain.value = level * distance;
    pan.pan.value = side;
    source.connect(gain).connect(pan).connect(this.bus.door);
    const nodes = [gain, pan];
    if (echo > 0 && !heard?.indoors) {
      const send = context.createGain();
      send.gain.value = echo * (1.5 - distance); // the farther away, the more of it is echo
      pan.connect(send).connect(effects.echo);
      nodes.push(send);
    }
    source.onended = () => nodes.forEach((node) => node.disconnect());
    source.start(Math.max(time, context.currentTime));
  }
}

export const surroundings = new Surroundings(mixer);
