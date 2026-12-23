// Sound effects, synthesised live from the layers in src/data/sounds.js: sfx.slash(), sfx.coin(), sfx.cardFlip().
// A sound that nobody can hear is skipped: muted, in a hidden tab, before the first gesture, without audio device.

import { mixer } from './audio/mixer.js';
import { frequencyOf, readSteps } from './audio/notes.js';
import { RINGS, SOUNDS } from './data/sounds.js';
import { settings } from './settings.js';

const MAX_SOUNDS = 12; // at the same time; the oldest one makes room
const REPEAT_GAP = 0.03; // seconds: a skill that hits five units at once sounds like one hit
const COMBO_GAP = 1.6; // seconds in which the next card combo still belongs to the same chain
const SILENCE = 6.9; // time constants until a fading sound is 60 dB down

let noiseBuffer = null;

function getNoise(context) {
  if (noiseBuffer) return noiseBuffer;
  noiseBuffer = context.createBuffer(1, 2 * context.sampleRate, context.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

/** Turns the layers of one sound into audio nodes. Every kind of layer returns the time at which it has faded. */
class Voice {
  constructor(context, out, start, pitch) {
    Object.assign(this, { context, out, start, pitch });
  }

  /** Plays `source`, heard through `node`, with a short attack and a natural fade. */
  shape(source, node, { at = 0, attack = 0.004, fade, level }) {
    const begin = this.start + at;
    const end = begin + attack + fade;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0, begin);
    gain.gain.linearRampToValueAtTime(level, begin + attack);
    gain.gain.setTargetAtTime(0, begin + attack, fade / SILENCE);
    node.connect(gain).connect(this.out);
    source.start(begin, Math.random()); // an oscillator ignores the offset; noise is never the same twice
    source.stop(end);
    return end;
  }

  sweep(param, { from, to = from, at = 0, attack = 0.004, fade }) {
    param.setValueAtTime(from * this.pitch, this.start + at);
    param.exponentialRampToValueAtTime(to * this.pitch, this.start + at + attack + fade * 0.6);
  }

  tone(layer) {
    const osc = this.context.createOscillator();
    osc.type = layer.wave ?? 'sine';
    this.sweep(osc.frequency, layer);
    const end = this.shape(osc, osc, layer);
    if (layer.vibrato) this.vibrate(osc.frequency, layer.vibrato, end);
    return end;
  }

  vibrate(param, [rate, depth], end) {
    const lfo = this.context.createOscillator();
    const amount = this.context.createGain();
    lfo.frequency.value = rate;
    amount.gain.value = depth;
    lfo.connect(amount).connect(param);
    lfo.start(this.start);
    lfo.stop(end);
  }

  noise(layer) {
    const source = this.context.createBufferSource();
    source.buffer = getNoise(this.context);
    source.loop = true;
    const filter = this.context.createBiquadFilter();
    filter.type = layer.kind ?? 'bandpass';
    filter.Q.value = layer.q ?? 1;
    this.sweep(filter.frequency, layer);
    source.connect(filter);
    return this.shape(source, filter, layer);
  }

  ring({ body, pitch, fade, level, ...rest }) {
    const ends = RINGS[body].map(([ratio, share, time]) =>
      this.tone({ ...rest, from: pitch * ratio, fade: fade * time, level: level * share })
    );
    return Math.max(...ends);
  }

  chime({ notes, every, at = 0, ...rest }) {
    const ends = readSteps(notes).flatMap(({ step, notes: chord }) =>
      chord.map((midi) => this.ring({ ...rest, pitch: frequencyOf(midi), at: at + step * every }))
    );
    return Math.max(...ends);
  }
}

// [sound, semitones from A4]
export const VOICES = {
  tala: ['voiceClear', 3], kaelen: ['voiceWarm', -7], astrid: ['voiceWarm', 0], lucian: ['voiceWarm', -9],
  elowen: ['voiceClear', 5], corvus: ['voiceRough', -12], vaan: ['voiceWarm', 1], dorian: ['voiceWarm', -3],
  alaric: ['voiceWarm', -10], captain_varo: ['voiceRough', -11], warden_malrik: ['voiceRough', -13],
  archon_valerius: ['voiceRough', -14], inquisitor_vespera: ['voiceClear', -2], sovereign_echo: ['voiceRough', -16],
  first_falconer: ['voiceClear', 1], old_tomas: ['voiceWarm', -11],
  soldier: ['voiceRough', -12], enemy_archer: ['voiceWarm', -4], enemy_mage: ['voiceRough', -11],
};
const MOOD_PITCH = { happy: 1.2, fierce: 2, surprised: 2.9, thoughtful: -1.4 };

class SoundFX {
  constructor(audio) {
    this.mixer = audio;
    this.playing = []; // { out, end }, oldest first
    this.startedAt = {}; // by name
    this.combo = { link: 0, at: -Infinity };
  }

  get muted() {
    return settings.get('muted');
  }

  set muted(value) {
    settings.set('muted', value);
  }

  play(name, semitones = 0) {
    if (!this.mixer.audible) return;
    const { context, effects } = this.mixer.graph;
    const now = context.currentTime;
    if (now - this.startedAt[name] < REPEAT_GAP) return;
    this.startedAt[name] = now;
    this.makeRoom(now);

    const { layers, echo = 0.12, drift = 0 } = SOUNDS[name];
    const out = context.createGain();
    const send = context.createGain();
    send.gain.value = echo;
    out.connect(effects.input);
    out.connect(send).connect(effects.echo);
    const pitch = 2 ** ((semitones + (Math.random() * 2 - 1) * drift) / 12);
    const voice = new Voice(context, out, now + 0.005, pitch);
    this.playing.push({ out, end: Math.max(...layers.map((layer) => voice[layer.type](layer))) });
  }

  makeRoom(now) {
    this.playing = this.playing.filter(({ end }) => end > now);
    if (this.playing.length >= MAX_SOUNDS) this.playing.shift().out.gain.setTargetAtTime(0, now, 0.01);
  }

  impact(heavy = false) {
    this.play(heavy ? 'heavyImpact' : 'impact');
  }

  cardReveal(rarity = 'common') {
    this.play({ common: 'revealCommon', rare: 'revealRare' }[rarity] ?? 'revealEpic');
  }

  /** One syllable of a line being typed. */
  speak(spriteKey, mood) {
    const [voice, semitones] = VOICES[spriteKey] || ['voiceWarm', -8];
    this.play(voice, semitones + (MOOD_PITCH[mood] || 0));
  }

  /** Every further link of a chain sounds a step higher. */
  cardCombo() {
    const now = performance.now() / 1000;
    const link = now - this.combo.at < COMBO_GAP ? Math.min(this.combo.link + 1, 5) : 0;
    this.combo = { link, at: now };
    this.play('cardCombo', link * 2);
  }
}

for (const name of Object.keys(SOUNDS)) {
  SoundFX.prototype[name] ??= function playSound() {
    this.play(name);
  };
}

export const sfx = new SoundFX(mixer);
