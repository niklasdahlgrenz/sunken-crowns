// Plays the studio orchestral soundtrack in assets/music/*.mp3 with smooth crossfades, voice-ducking,
// and automatic fallback to the procedural WebAudio score in src/data/score.js.
//
// The tunes of the towns and of the sky map know the hour: it is always the same tune, softer in the evening, and at night
// also slower, its drums, basses and bright strings far away or silent (see HOUR_TONES). While a tune sounds, one
// way of playing it wanders into the other, so the phrase that is being played is never cut off.

import { arrange } from './audio/arranger.js';
import { INSTRUMENTS, sampleKey, sampleSpeed } from './audio/instruments.js';
import { mixer } from './audio/mixer.js';
import { frequencyOf } from './audio/notes.js';
import { CAN_RENDER, getSample } from './audio/samples.js';
import { TRACKS } from './data/score.js';
import { settings } from './settings.js';

const AHEAD = 2.5; // seconds of procedural notes that are always scheduled
const LOOK = 600; // milliseconds between two looks at the clock
const LEAD_IN = 0.08; // seconds before the first note of a track
const CROSS_FADE = 1.4; // seconds in which the last track leaves
const AMBIENCE_FADE = 2;
const OST_GAIN = 0.86; // balanced stereo gain so voice acting always shines clearly
const OST_CACHE_LIMIT = 3; // cap decoded stereo PCM buffers (~75 MB max vs ~540 MB unbounded)
const TONE_FADE = 9; // seconds in which one hour's way of playing becomes another
const PACE_FADE = 30; // the pitch of a recording follows its pace: slow enough that nobody hears it slide

const CAN_PLAY_OST = typeof fetch === 'function' && typeof AudioBuffer === 'function';
const CAN_PLAY_SCORE = CAN_RENDER;
const CAN_PLAY = CAN_PLAY_OST || CAN_PLAY_SCORE;

// Maps every game track ID to its studio-mastered orchestral MP3 in assets/music/.
export const OST_TRACKS = Object.freeze({
  title: { file: 'title', title: 'Elegy of the Sunken Sky', subtitle: 'Main Theme', loop: true, fadeIn: 0.35 },
  map: { file: 'map', title: 'Winds Across the Broken Sky', subtitle: 'World Overworld', loop: true, fadeIn: 0.7 },
  'city:banaue_aerie': { file: 'besaid_haven', title: 'Sunlit Breeze Over Banaue', subtitle: 'Banaue Aerie', loop: true, fadeIn: 0.7 },
  'city:port_solis': { file: 'port_solis', title: 'Sails of Port Solis', subtitle: 'Port Solis Sky-Harbor', loop: true, fadeIn: 0.65 },
  'city:watchtower_outpost': { file: 'watchtower', title: 'Bastion Above the Clouds', subtitle: 'Weeping Watchtower', loop: true, fadeIn: 0.7 },
  'city:observatory_quarter': { file: 'starlight_mystic', title: 'Starlight Observatory', subtitle: 'Observatory & Mist', loop: true, fadeIn: 0.8 },
  'city:mist_hollow': { file: 'starlight_mystic', title: 'Starlight Observatory', subtitle: 'Observatory & Mist', loop: true, fadeIn: 0.8 },
  'city:stormwall_bastion': { file: 'stormwall', title: 'Anvil of the Stormwall', subtitle: 'Stormwall Bastion', loop: true, fadeIn: 0.7 },
  battle: { file: 'battle', title: 'Blades of the Sky-Anchors', subtitle: 'Tactical Battle', loop: true, fadeIn: 0.25 },
  boss: { file: 'boss', title: 'Sovereign of the Sunken Crown', subtitle: 'Royal Boss Clash', loop: true, fadeIn: 0.25 },
  act2_boss: { file: 'act2_boss', title: 'Requiem of the Sky-Anchors', subtitle: 'Act II Sovereign Showdown', loop: true, fadeIn: 0.25 },
  bond_camp: { file: 'bond_camp', title: 'Hearthlight & Starlight', subtitle: 'Campfire Bonds', loop: true, fadeIn: 0.6 },
  omen_crown: { file: 'omen_crown', title: 'Omen of the Sun Crown', subtitle: 'Imperial Shadow', loop: true, fadeIn: 0.45 },
  lanterns_remember: { file: 'lanterns_remember', title: 'Lanterns Remember', subtitle: 'Piano & Cello Elegy', loop: true, fadeIn: 0.75 },
  wings_free_sky: { file: 'wings_free_sky', title: 'Wings of a Free Sky', subtitle: 'Grand Finale & Credits', loop: true, fadeIn: 0.55 },
  triad: { file: 'triad', title: 'Shuffle of the Sky-Taverns', subtitle: 'Aerie Triple Triad', loop: true, fadeIn: 0.3 },
  triad_final: { file: 'triad', title: 'Shuffle of the Sky-Taverns', subtitle: 'Aerie Triple Triad', loop: true, fadeIn: 0.3 },
  victory: { file: 'victory', title: 'Banner Raised in Sunlight', subtitle: 'Victory Fanfare', loop: true, fadeIn: 0.08 },
  defeat: { file: 'title', title: 'Elegy of the Sunken Sky', subtitle: 'Fallen Echo', loop: true, fadeIn: 0.8 },
});

/**
 * How a tune is played at an hour: its `level`; `deep` and `bright`, the decibels that drums and basses and the high
 * strings gain; its `pace`, 1 as recorded. A recording at another pace changes its pitch, so the night is exactly one
 * semitone lower and stays in tune with everything else. The score can do better: there whole parts rest at an `hour`,
 * see `rests` in src/data/score.js.
 */
export const HOUR_TONES = Object.freeze({
  morning: { hour: 'morning', level: 0.88, deep: -2, bright: 0, pace: 1 },
  day: { hour: 'day', level: 1, deep: 0, bright: 0, pace: 1 },
  evening: { hour: 'evening', level: 0.76, deep: -2.5, bright: -3.5, pace: 1 },
  night: { hour: 'night', level: 0.6, deep: -7, bright: -9, pace: 2 ** (-1 / 12) },
});
const DEEP = 170; // hertz: drums and basses are below
const BRIGHT = 1900; // the shine of strings, bells and cymbals is above

/** Whether a track is the tune of a place, which has hours. Battles, stories and cards do not. */
const hasHours = (trackId) => trackId === 'map' || Boolean(trackId?.startsWith('city:'));

/** How a track is played at an hour. Whoever chose it in the Jukebox hears it as it was recorded. */
export const pickTone = (trackId, hour, { fromJukebox = false } = {}) =>
  (hasHours(trackId) && !fromJukebox && HOUR_TONES[hour]) || HOUR_TONES.day;

// Unique soundtrack catalogue for the in-game Jukebox (16 original studio orchestral themes).
export const JUKEBOX_TRACKS = Object.freeze([
  { id: 'title', file: 'title', title: 'Elegy of the Sunken Sky', subtitle: 'Title Screen · Solo Piano & Cello' },
  { id: 'map', file: 'map', title: 'Winds Across the Broken Sky', subtitle: 'Overworld · Symphonic March' },
  { id: 'city:banaue_aerie', file: 'besaid_haven', title: 'Sunlit Breeze Over Banaue', subtitle: 'Banaue Aerie · Highland Sanctuary' },
  { id: 'city:port_solis', file: 'port_solis', title: 'Sails of Port Solis', subtitle: 'Port Solis · Mediterranean Sky-Harbor' },
  { id: 'city:watchtower_outpost', file: 'watchtower', title: 'Bastion Above the Clouds', subtitle: 'Weeping Watchtower · Frontier Keep' },
  { id: 'city:observatory_quarter', file: 'starlight_mystic', title: 'Starlight Observatory', subtitle: 'Observatory & Mist Hollow · Nocturne' },
  { id: 'city:stormwall_bastion', file: 'stormwall', title: 'Anvil of the Stormwall', subtitle: 'Stormwall Bastion · Sky-Forge Fortress' },
  { id: 'bond_camp', file: 'bond_camp', title: 'Hearthlight & Starlight', subtitle: 'Campfire Bonds · Guitar & Cello Duet' },
  { id: 'lanterns_remember', file: 'lanterns_remember', title: 'Lanterns Remember', subtitle: 'Story Elegy · Intimate Piano & Cello' },
  { id: 'omen_crown', file: 'omen_crown', title: 'Omen of the Sun Crown', subtitle: 'Imperial Intrigue · Dark Orchestra' },
  { id: 'battle', file: 'battle', title: 'Blades of the Sky-Anchors', subtitle: 'Tactical Battle · Orchestral Clash' },
  { id: 'boss', file: 'boss', title: 'Sovereign of the Sunken Crown', subtitle: 'Boss Battle · Citadel Showdown' },
  { id: 'act2_boss', file: 'act2_boss', title: 'Requiem of the Sky-Anchors', subtitle: 'Act II Finale · Sovereign Reckoning' },
  { id: 'triad', file: 'triad', title: 'Shuffle of the Sky-Taverns', subtitle: 'Aerie Triple Triad · Tavern Groove' },
  { id: 'victory', file: 'victory', title: 'Banner Raised in Sunlight', subtitle: 'Victory · Brass Fanfare & March' },
  { id: 'wings_free_sky', file: 'wings_free_sky', title: 'Wings of a Free Sky', subtitle: 'Grand Finale & Credits · Dawn Symphony' },
]);

// ==========================================
// STUDIO OST BUFFERS & PROCEDURAL SAMPLES
// ==========================================

const ostBuffers = new Map(); // file -> Promise<AudioBuffer | null> (strict LRU, capped at OST_CACHE_LIMIT)
const preparedScores = new Map(); // track id -> promise of procedural fallback payload
let activeOstFile = null;

function pruneOstCache() {
  if (ostBuffers.size <= OST_CACHE_LIMIT) return;
  for (const key of ostBuffers.keys()) {
    if (ostBuffers.size <= OST_CACHE_LIMIT) break;
    if (key === activeOstFile) continue;
    ostBuffers.delete(key);
  }
}

function loadOstBuffer(file) {
  if (!CAN_PLAY_OST) return Promise.resolve(null);
  if (ostBuffers.has(file)) {
    const cached = ostBuffers.get(file);
    ostBuffers.delete(file);
    ostBuffers.set(file, cached);
    return cached;
  }
  const pending = (async () => {
    try {
      await mixer.ready;
      if (!mixer.graph) return null;
      const res = await fetch(`./assets/music/${file}.mp3`);
      if (!res.ok) return null;
      const arr = await res.arrayBuffer();
      if (!mixer.graph) return null;
      return await mixer.graph.context.decodeAudioData(arr);
    } catch {
      return null;
    }
  })().then((buf) => {
    // Drop transient failures so a later play attempt can recover cleanly.
    if (!buf && ostBuffers.get(file) === pending) ostBuffers.delete(file);
    return buf;
  });
  ostBuffers.set(file, pending);
  pruneOstCache();
  return pending;
}

/** Loads the studio orchestral MP3 when available, falling back cleanly to the procedural score. */
async function prepare(id) {
  const ost = OST_TRACKS[id];
  if (ost && CAN_PLAY_OST) {
    const buffer = await loadOstBuffer(ost.file);
    if (buffer) return { kind: 'ost', id, file: ost.file, ost, buffer };
  }
  if (!CAN_PLAY_SCORE || !TRACKS[id]) return null;
  if (!preparedScores.has(id)) {
    const pending = (async () => {
      const track = arrange(TRACKS[id]);
      const entries = await Promise.all(track.samples.map(async (key) => [key, await getSample(key)]));
      if (entries.some(([, buf]) => !buf)) {
        preparedScores.delete(id);
        return null;
      }
      return { kind: 'score', id, track, buffers: new Map(entries) };
    })();
    preparedScores.set(id, pending);
  }
  return preparedScores.get(id);
}

// ==========================================
// STUDIO ORCHESTRAL TRACK PLAYER
// ==========================================

export class StudioTrackPlayer {
  constructor({ context, music }, { file, ost, buffer }, start, { fadeIn = null, tone = HOUR_TONES.day } = {}) {
    this.context = context;
    this.file = file;
    this.ost = ost;
    this.start = start;
    this.finished = false;
    this.onDone = null;

    this.gain = context.createGain();
    this.gain.gain.value = 0.0001;
    this.gain.gain.setValueAtTime(0.0001, start);
    this.gain.gain.linearRampToValueAtTime(OST_GAIN, start + (fadeIn ?? ost.fadeIn ?? 0.5));
    this.gain.connect(music.input);
    this.level = context.createGain();
    this.deep = this.createShelf('lowshelf', DEEP);
    this.bright = this.createShelf('highshelf', BRIGHT);
    this.deep.connect(this.bright).connect(this.level).connect(this.gain);

    this.source = context.createBufferSource();
    this.source.buffer = buffer;
    this.source.loop = ost.loop !== false;
    this.source.connect(this.deep);
    this.setTone(tone, 0);
    this.source.onended = () => {
      try {
        for (const node of [this.source, this.deep, this.bright, this.level, this.gain]) node.disconnect();
      } catch {
        // Ignore already-disconnected nodes.
      }
      this.onDone?.(this);
    };
    this.source.start(start);
  }

  createShelf(type, hertz) {
    const shelf = this.context.createBiquadFilter();
    shelf.type = type;
    shelf.frequency.value = hertz;
    return shelf;
  }

  /** Wanders to another way of playing; the recording goes on where it is. With 0 seconds it is there at once. */
  setTone(tone, seconds = TONE_FADE) {
    this.tone = tone;
    const { level, deep, bright, pace } = tone;
    const wander = (param, value, time) => {
      if (time === 0) param.value = value;
      else param.setTargetAtTime(value, this.context.currentTime, time / 3);
    };
    wander(this.level.gain, level, seconds);
    wander(this.deep.gain, deep, seconds);
    wander(this.bright.gain, bright, seconds);
    wander(this.source.playbackRate, pace, seconds && Math.max(seconds, PACE_FADE));
  }

  schedule() {}

  finish(seconds) {
    const now = this.context.currentTime;
    if (this.finished && seconds > 0.2) return;
    this.finished = true;
    const dur = Math.max(0.02, seconds);
    if (now < this.start || seconds <= 0.02) {
      try {
        this.gain.gain.cancelScheduledValues(now);
        this.gain.gain.setValueAtTime(0.0001, now);
      } catch {}
      try {
        this.source.stop(now);
      } catch {}
      return;
    }
    // Sample live gain BEFORE cancelling scheduled ramps so WebAudio never snaps to 1.0 or 0.0001.
    const current = Math.max(0.0001, this.gain.gain.value);
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setValueAtTime(current, now);
    this.gain.gain.setTargetAtTime(0.0001, now, dur / 4);
    try {
      this.source.stop(now + dur * 1.6);
    } catch {
      // Ignore already-stopped source errors.
    }
  }
}

// ==========================================
// ONE TRACK WHILE IT SOUNDS
// ==========================================

export class TrackPlayer {
  constructor({ context, music }, { track, buffers }, start, tone = HOUR_TONES.day) {
    Object.assign(this, { context, track, buffers, start });
    this.stretch = 1; // how much longer than written everything lasts
    this.next = 0; // index of the next note
    this.sources = []; // { source, end } of everything that is scheduled
    this.finished = false;
    this.onDone = null;
    this.cleanupTimer = null;
    this.allNodes = [];
    this.dry = context.createGain();
    this.dry.connect(music.input);
    this.wet = context.createGain();
    this.wet.connect(music.echo);
    this.channels = track.parts.map((part) => this.openChannel(part));
    for (const [name, level] of Object.entries(track.ambience)) this.startAmbience(name, level);
    this.setTone(tone, 0);
  }

  /** Wanders to another way of playing: some parts rest, and from its next note on the track keeps another pace. */
  setTone(tone, seconds = TONE_FADE) {
    this.tone = tone;
    const wander = (param, value) => {
      if (seconds === 0) param.value = value;
      else param.setTargetAtTime(value, this.context.currentTime, seconds / 3);
    };
    wander(this.dry.gain, tone.level);
    wander(this.wet.gain, tone.level);
    const resting = this.track.rests[tone.hour] ?? [];
    this.track.parts.forEach((part, i) => wander(this.channels[i].gain, resting.includes(i) ? 0 : part.level));
    const next = this.track.notes[this.next]?.time ?? this.track.length;
    const stretch = 1 / tone.pace;
    this.start += next * (this.stretch - stretch);
    this.stretch = stretch;
  }

  /** When something of the track is heard, on the clock of the context. */
  timeOf(seconds) {
    return this.start + seconds * this.stretch;
  }

  openChannel({ level, pan = 0, echo = 0 }) {
    const channel = this.context.createGain();
    const panner = this.context.createStereoPanner();
    const send = this.context.createGain();
    channel.gain.value = level;
    panner.pan.value = pan;
    send.gain.value = echo;
    channel.connect(panner).connect(this.dry);
    panner.connect(send).connect(this.wet);
    this.allNodes.push(channel, panner, send);
    return channel;
  }

  /** The same loop on both sides, at different positions, surrounds the player. */
  startAmbience(name, level) {
    for (const pan of [-0.8, 0.8]) {
      const channel = this.openChannel({ level: 0, pan });
      channel.gain.setValueAtTime(0, this.start);
      channel.gain.linearRampToValueAtTime(level, this.start + AMBIENCE_FADE);
      const source = this.context.createBufferSource();
      source.buffer = this.buffers.get(sampleKey(name));
      source.loop = true;
      source.connect(channel);
      source.start(this.start, Math.random() * source.buffer.duration);
      this.sources.push({ source, end: Infinity });
    }
  }

  /** Schedules every note that begins before `until`. */
  schedule(until) {
    const { notes, length, loopStart } = this.track;
    const now = this.context.currentTime;
    this.sources = this.sources.filter(({ end }) => end > now);
    for (;;) {
      if (this.next === notes.length) {
        if (loopStart === null) return;
        this.next = notes.findIndex(({ time }) => time >= loopStart);
        this.start += (length - loopStart) * this.stretch;
      }
      const note = notes[this.next];
      const time = this.timeOf(note.time);
      if (time > until) return;
      if (time >= now) this.play(note, time);
      this.next += 1;
    }
  }

  play({ part, midi, level, length }, time) {
    const { instrument } = this.track.parts[part];
    const { attack, release, opens } = INSTRUMENTS[instrument] ?? {};
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = this.buffers.get(sampleKey(instrument, midi));
    source.playbackRate.value = sampleSpeed(instrument, midi);
    const voice = opens ? source.connect(this.createOpening(frequencyOf(midi), opens, time)) : source;
    voice.connect(gain).connect(this.channels[part]);

    let end = time + source.buffer.duration / source.playbackRate.value;
    let offset = 0;
    gain.gain.setValueAtTime(attack ? 0 : level, time);
    if (attack) {
      gain.gain.linearRampToValueAtTime(level, time + attack);
      source.loop = true;
      offset = Math.random() * source.buffer.duration;
      end = Infinity;
    }
    if (release) {
      const over = time + Math.max(attack ?? 0, length * this.stretch);
      gain.gain.setTargetAtTime(0, over, release / 3);
      end = Math.min(end, over + release * 2);
    }
    source.start(time, offset);
    source.stop(end);
    this.sources.push({ source, end });
  }

  /** The lowpass of a player who leans into a note, then relaxes. */
  createOpening(pitch, [from, to], time) {
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(pitch * from, time);
    filter.frequency.exponentialRampToValueAtTime(pitch * to, time + 0.09);
    filter.frequency.setTargetAtTime(pitch * to * 0.6, time + 0.12, 0.3);
    return filter;
  }

  /** The first beat after `time`, so that a track of the same tempo can take over in step. */
  nextBeat(time) {
    const beat = this.track.beat * this.stretch;
    return this.start + Math.ceil((time - this.start) / beat) * beat;
  }

  finish(seconds) {
    if (this.finished && seconds > 0.2) return;
    this.finished = true;
    const dur = Math.max(0.02, seconds);
    const now = this.context.currentTime;
    for (const { gain } of [this.dry, this.wet]) {
      const cur = Math.max(0.0001, gain.value);
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(cur, now);
      gain.setTargetAtTime(0, now, dur / 4);
    }
    for (const { source } of this.sources) {
      try {
        source.stop(now + dur * 1.5);
      } catch {
        // Ignore sources that already ended.
      }
    }
    this.sources = [];
    clearTimeout(this.cleanupTimer);
    this.cleanupTimer = setTimeout(() => {
      try {
        this.dry.disconnect();
        this.wet.disconnect();
        for (const node of this.allNodes) node.disconnect();
      } catch {}
      this.onDone?.(this);
    }, Math.ceil(dur * 1600) + 120);
  }
}

// ==========================================
// WHAT THE GAME CALLS
// ==========================================

export class MusicEngine {
  constructor(audio) {
    this.mixer = audio;
    this.current = null; // the track the game asked for
    this.wanted = null; // the track that should sound: null while the music is off
    this.player = null; // plays the track that does sound
    this.fadingPlayers = new Set(); // active fade-outs tracked so rapid switches never stack 3+ tracks
    this.changeSeq = 0;
    this.jukeboxLocked = false;
    this.hour = 'day'; // one of HOURS, see setHour()
    this.timer = null;
    this.nextFadeSeconds = null;
    this.trackListeners = new Set();
    audio.onUpdate(() => this.refresh());
  }

  /** Subscribes to track switches: `fn({ id, file, title, subtitle })` or `fn(null)` on intentional silence. */
  onTrackChange(fn) {
    this.trackListeners.add(fn);
    return () => this.trackListeners.delete(fn);
  }

  getNowPlaying() {
    return this.current ? OST_TRACKS[this.current] || null : null;
  }

  /** Tells the hour of the campaign. The tune of a place wanders into the way it is played then. */
  setHour(hour) {
    this.hour = hour;
    this.retune();
  }

  /** Lets the track that sounds wander into the way it should be played now. */
  retune() {
    if (this.player && this.player.tone !== this.tone) this.player.setTone(this.tone);
  }

  /** How the current track is played now. */
  get tone() {
    return pickTone(this.current, this.hour, { fromJukebox: this.jukeboxLocked });
  }

  /** Changes to a track of the score. Asking for the current one changes nothing; `'silence'` or unknown means silence. */
  play(trackId, { fadeSeconds = null, fromJukebox = false, preserveJukebox = false } = {}) {
    if (preserveJukebox && this.jukeboxLocked) return;
    if (trackId === 'silence' || trackId === null) {
      this.jukeboxLocked = false;
      this.fadeOut(fadeSeconds ?? CROSS_FADE);
      return;
    }
    this.jukeboxLocked = Boolean(fromJukebox);
    this.nextFadeSeconds = fadeSeconds;
    this.current = trackId in TRACKS ? trackId : null;
    this.refresh();
  }

  /** Fades the active music smoothly into intentional dramatic silence. */
  fadeOut(seconds = 1.1) {
    this.jukeboxLocked = false;
    this.nextFadeSeconds = seconds;
    this.current = null;
    this.refresh();
  }

  stop() {
    this.jukeboxLocked = false;
    this.nextFadeSeconds = null;
    this.current = null;
    this.refresh();
  }

  refresh() {
    if (!CAN_PLAY) return;
    // Defer fetching multi-megabyte MP3s until the audio graph opens and music is actually audible.
    const silent = !this.mixer.graph || settings.get('muted') || settings.get('musicVolume') <= 0;
    const wanted = settings.get('music') && !silent ? this.current : null;
    if (wanted === this.wanted) {
      this.retune();
      this.look();
      return;
    }
    this.wanted = wanted;
    if (wanted) this.changeTo(wanted);
    else this.crossFade(null);
  }

  /** The last track goes on until everything for the next one is ready. */
  async changeTo(id) {
    const seq = ++this.changeSeq;
    const fadeSeconds = this.nextFadeSeconds;
    this.nextFadeSeconds = null;
    const next = await prepare(id);
    await this.mixer.ready;
    if (seq !== this.changeSeq || this.wanted !== id || !next) return;
    const goesOn = next.kind === 'ost' ? this.player?.file === next.file : this.player?.track === next.track;
    if (goesOn) {
      this.retune();
      return;
    }
    this.crossFade(next, fadeSeconds);
    if (next.kind === 'score') TRACKS[id].followedBy?.forEach(prepare);
  }

  /** Begins `next` while the last track leaves. Without a next one there is silence afterwards. */
  crossFade(next, fadeSeconds = null) {
    const fade = fadeSeconds ?? this.nextFadeSeconds ?? CROSS_FADE;
    this.nextFadeSeconds = null;
    const last = this.player;
    this.player = null;

    // Quickly wind down any stale fading players so rapid track hops never layer 3+ tracks or double the same MP3.
    for (const stale of [...this.fadingPlayers]) {
      const immediate = next?.kind === 'ost' && stale.file === next.file;
      stale.finish(immediate ? 0.01 : Math.min(fade, 0.25));
    }

    if (next) {
      const { graph } = this.mixer;
      const soon = graph.context.currentTime + LEAD_IN;
      if (next.kind === 'ost') {
        activeOstFile = next.file;
        this.player = new StudioTrackPlayer(graph, next, soon, { fadeIn: fadeSeconds, tone: this.tone });
        this.trackListeners.forEach((fn) => fn({ id: next.id, ...next.ost }));
      } else {
        activeOstFile = null;
        const inStep = last?.track?.beat === next.track.beat;
        this.player = new TrackPlayer(graph, next, inStep ? last.nextBeat(soon) : soon, this.tone);
      }
    } else if (last) {
      activeOstFile = null;
      this.trackListeners.forEach((fn) => fn(null));
    }
    if (last) {
      this.fadingPlayers.add(last);
      last.onDone = (p) => this.fadingPlayers.delete(p);
      last.finish(fade);
    }
    this.look();
  }

  look() {
    clearTimeout(this.timer);
    this.timer = null;
    if (!this.player || this.player.file || this.player.finished || !this.mixer.audible) return;
    this.player.schedule(this.mixer.graph.context.currentTime + AHEAD);
    this.timer = setTimeout(() => this.look(), LOOK);
  }
}

export const music = new MusicEngine(mixer);
