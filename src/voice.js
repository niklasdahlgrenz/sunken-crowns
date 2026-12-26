// Sunken Crowns — Multi-Variant Neural Voice Acting & Non-Repeating Bark System
//
// Combines studio-recorded Gemini TTS .mp3 clips (with mixer music ducking) and a Fisher-Yates shuffle bag
// across 200+ personality-rich character lines so players never hear or see the same reaction back-to-back.

import { mixer } from './audio/mixer.js';
import { settings } from './settings.js';
import { sfx } from './sfx.js';
import { BOSS_VOICE_BANKS, CITY_ARRIVAL_REMARKS, HERO_VOICE_BANKS, SKILL_VOICE_VARIANTS } from './data/voiceBarks.js';
import { RECORDED_VOICE_CLIPS } from './data/voiceManifest.js';

export const VOICE_CLIPS = new Set(RECORDED_VOICE_CLIPS);
const MAX_VOICE_BUFFERS = 48;

class VoicePlayer {
  constructor() {
    this.cache = new Map(); // clipId -> HTMLAudioElement (pre-gesture fallback only)
    this.bufferCache = new Map(); // clipId -> Promise<AudioBuffer | null> (LRU capped)
    this.activeAudio = null; // HTMLAudioElement if fallback is active
    this.activeSource = null; // AudioBufferSourceNode if WebAudio is active
    this.activeGain = null;
    this.pendingSeq = -1;
    this.playSeq = 0; // guards async buffer decode races against stop()/newer play()
    this.bags = new Map(); // bagKey -> { remaining: number[], lastIndex: number }
    this.lastBarkAt = new Map(); // throttleKey -> timestamp ms
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.stop();
      });
    }
    mixer.onUpdate(() => {
      // Once WebAudio opens, release pre-gesture HTMLAudioElement fallback cache.
      if (mixer.graph && this.cache.size > 0) {
        for (const audio of this.cache.values()) {
          if (audio === this.activeAudio) continue;
          try {
            audio.src = '';
          } catch {}
        }
        this.cache.clear();
      }
    });
    settings.onChange((key) => {
      if (key === 'muted' && settings.get('muted')) {
        this.stop();
      } else if (key === 'sfxVolume') {
        if (settings.get('sfxVolume') <= 0) {
          this.stop();
          return;
        }
        if (this.activeAudio) this.activeAudio.volume = this.computeVolume();
        if (this.activeGain && mixer.graph) {
          this.activeGain.gain.setTargetAtTime(this.computeVolume(), mixer.graph.context.currentTime, 0.015);
        }
      }
    });
  }

  get isSpeaking() {
    return Boolean(this.activeSource || this.activeAudio || this.pendingSeq === this.playSeq);
  }

  hasClip(clipId) {
    return VOICE_CLIPS.has(clipId);
  }

  /**
   * Non-repeating shuffle-bag picker: exhausts every item in `list` before reshuffling,
   * and never repeats the same entry back-to-back across reshuffle boundaries.
   */
  pickFromBag(bagKey, list) {
    if (!Array.isArray(list) || list.length === 0) return null;
    if (list.length === 1) return list[0];
    let bag = this.bags.get(bagKey);
    if (!bag || bag.size !== list.length) {
      bag = { size: list.length, remaining: [], lastIndex: -1 };
      this.bags.set(bagKey, bag);
    }
    if (bag.remaining.length === 0) {
      const indices = Array.from({ length: list.length }, (_, i) => i);
      for (let i = indices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [indices[i], indices[j]] = [indices[j], indices[i]];
      }
      // Prevent back-to-back repeat across reshuffle!
      if (indices[indices.length - 1] === bag.lastIndex && indices.length > 1) {
        [indices[0], indices[indices.length - 1]] = [indices[indices.length - 1], indices[0]];
      }
      bag.remaining = indices;
    }
    const idx = bag.remaining.pop();
    bag.lastIndex = idx;
    return list[idx];
  }

  /**
   * Picks a non-repeating combat or exploration bark `{ text, clipId, speaker, spriteKey }` for a hero & category.
   * When recorded MP3s exist for this hero/category, rotates strictly across the voiced variants so actions always speak aloud.
   */
  pickHeroLine(heroId, category) {
    const bank = HERO_VOICE_BANKS[heroId];
    const pool = bank?.[category];
    if (!pool?.length) return null;
    const entries = pool.map((entry, idx) => {
      const text = typeof entry === 'string' ? entry : entry.text;
      const clipId = typeof entry === 'string' ? `bark_${heroId}_${category}_${idx}` : entry.clipId;
      return { text, clipId: VOICE_CLIPS.has(clipId) ? clipId : null };
    });
    const recorded = entries.filter((item) => item.clipId);
    const activePool = recorded.length > 0 ? recorded : entries;
    const chosen = this.pickFromBag(`hero:${heroId}:${category}`, activePool);
    if (!chosen) return null;
    return {
      heroId,
      speaker: bank.speaker,
      spriteKey: bank.spriteKey,
      text: chosen.text,
      clipId: chosen.clipId,
    };
  }

  /** True when a major boss carries a dedicated multi-category voice bark bank. */
  hasBossBank(bossId) {
    return Boolean(bossId && BOSS_VOICE_BANKS[bossId]);
  }

  /**
   * Picks a non-repeating combat bark `{ text, clipId, speaker, spriteKey }` for a major boss & category.
   * Prefers recorded MP3s when present, otherwise returns the line so `speakReaction()` uses the boss's synthesized timbre.
   */
  pickBossLine(bossId, category) {
    const bank = BOSS_VOICE_BANKS[bossId];
    const pool = bank?.[category];
    if (!pool?.length) return null;
    const entries = pool.map((entry, idx) => {
      const text = typeof entry === 'string' ? entry : entry.text;
      const clipId = typeof entry === 'string' ? `bark_${bossId}_${category}_${idx}` : entry.clipId;
      return { text, clipId: VOICE_CLIPS.has(clipId) ? clipId : null };
    });
    const recorded = entries.filter((item) => item.clipId);
    const activePool = recorded.length > 0 ? recorded : entries;
    const chosen = this.pickFromBag(`boss:${bossId}:${category}`, activePool);
    if (!chosen) return null;
    return {
      bossId,
      speaker: bank.speaker,
      spriteKey: bank.spriteKey,
      text: chosen.text,
      clipId: chosen.clipId,
    };
  }

  /**
   * Picks a special-ability cut-in `{ text, clipId }`.
   * Always prefers recorded MP3 clips so cut-ins NEVER go silent: when only 1 clip is recorded for a skill,
   * always play it with its matching subtitle; as soon as `_v2`/`_v3` MP3s exist, rotate across all of them!
   */
  pickSkillCutIn(skillId, fallbackText = '') {
    const variants = SKILL_VOICE_VARIANTS[skillId];
    if (!variants?.length) {
      const baseClip = `cutin_${skillId}`;
      return { text: fallbackText, clipId: VOICE_CLIPS.has(baseClip) ? baseClip : null };
    }
    const recorded = variants.filter((v) => VOICE_CLIPS.has(v.clipId));
    const pool = recorded.length > 0 ? recorded : variants;
    const chosen = this.pickFromBag(`skill:${skillId}`, pool);
    return {
      text: chosen.text,
      clipId: VOICE_CLIPS.has(chosen.clipId) ? chosen.clipId : null,
    };
  }

  /** Picks a non-repeating city arrival remark blending city-specific observations and voiced hero barks. */
  pickCityArrival(cityId, unlockedHeroes = ['tala']) {
    const unlocked = new Set(unlockedHeroes);
    const citySpecific = (CITY_ARRIVAL_REMARKS[cityId] || []).filter(
      (r) => unlocked.has(r.heroId) && HERO_VOICE_BANKS[r.heroId]
    );
    const voicedHeroes = unlockedHeroes.filter((id) => {
      const pool = HERO_VOICE_BANKS[id]?.cityArrive;
      return pool?.some((_, idx) => VOICE_CLIPS.has(`bark_${id}_cityArrive_${idx}`));
    });
    const generalSource = voicedHeroes.length > 0
      ? voicedHeroes
      : unlockedHeroes.filter((id) => HERO_VOICE_BANKS[id]?.cityArrive?.length);
    const general = generalSource.map((heroId) => ({ heroId, general: true }));
    const candidates = [...citySpecific, ...general];
    if (candidates.length === 0) return null;
    const pick = this.pickFromBag(`city_arrive:${cityId}`, candidates);
    if (!pick) return null;
    if (pick.general) return this.pickHeroLine(pick.heroId, 'cityArrive');
    const bank = HERO_VOICE_BANKS[pick.heroId];
    return {
      heroId: pick.heroId,
      speaker: bank.speaker,
      spriteKey: bank.spriteKey,
      text: pick.text,
      clipId: null,
    };
  }

  /** Picks a non-repeating reaction from any unlocked hero (favoring a specific hero or voiced heroes when available). */
  pickCompanyReaction(unlockedHeroes = ['tala'], category, preferredHeroId = null) {
    const eligible = unlockedHeroes.filter((id) => HERO_VOICE_BANKS[id]?.[category]?.length);
    if (eligible.length === 0) return null;
    const voicedEligible = eligible.filter((id) =>
      HERO_VOICE_BANKS[id][category].some((_, idx) => VOICE_CLIPS.has(`bark_${id}_${category}_${idx}`))
    );
    let heroId;
    if (preferredHeroId && eligible.includes(preferredHeroId)) {
      heroId = preferredHeroId;
    } else {
      const speakers = voicedEligible.length > 0 ? voicedEligible : eligible;
      heroId = this.pickFromBag(`company_speaker:${category}`, speakers);
    }
    return this.pickHeroLine(heroId, category);
  }

  /** Checks whether a throttle key is ready to bark again. */
  canBark(key, cooldownMs = 1800) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const last = this.lastBarkAt.get(key) || -Infinity;
    if (now - last < cooldownMs) return false;
    this.lastBarkAt.set(key, now);
    return true;
  }

  /** Plays a clip if recorded, or falls back to a crisp character-pitched vocalization cadence. */
  speakReaction(reaction, { mood = 'neutral', duckMusic = true } = {}) {
    if (!reaction) return false;
    if (reaction.clipId && this.play(reaction.clipId, { duckMusic })) return true;
    if (reaction.spriteKey) sfx.speak(reaction.spriteKey, mood);
    return false;
  }

  computeVolume(scale = 0.96) {
    const sfxVol = settings.get('sfxVolume');
    return Math.min(1, Math.max(0, sfxVol * scale));
  }

  getAudio(clipId) {
    if (typeof Audio !== 'function') return null;
    let audio = this.cache.get(clipId);
    if (!audio) {
      audio = new Audio(`./assets/voice/${clipId}.mp3`);
      audio.preload = 'auto';
      this.cache.set(clipId, audio);
    }
    return audio;
  }

  loadBuffer(clipId) {
    if (typeof fetch !== 'function' || !mixer.graph) return Promise.resolve(null);
    let pending = this.bufferCache.get(clipId);
    if (pending) {
      // Touch LRU order
      this.bufferCache.delete(clipId);
      this.bufferCache.set(clipId, pending);
      return pending;
    }
    pending = fetch(`./assets/voice/${clipId}.mp3`)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((arr) => (arr && mixer.graph ? mixer.graph.context.decodeAudioData(arr) : null))
      .catch(() => null)
      .then((buf) => {
        if (!buf && this.bufferCache.get(clipId) === pending) this.bufferCache.delete(clipId);
        return buf;
      });
    this.bufferCache.set(clipId, pending);
    if (this.bufferCache.size > MAX_VOICE_BUFFERS) {
      const oldest = this.bufferCache.keys().next().value;
      if (oldest !== undefined) this.bufferCache.delete(oldest);
    }
    return pending;
  }

  preload(clipIds = []) {
    for (const id of clipIds) {
      if (!VOICE_CLIPS.has(id)) continue;
      if (mixer.graph) this.loadBuffer(id);
      else if (typeof Audio === 'function') this.getAudio(id);
    }
  }

  stop() {
    this.playSeq += 1;
    this.pendingSeq = -1;
    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // Ignore already-stopped source errors.
      }
      this.activeSource = null;
    }
    if (this.activeGain) {
      try {
        this.activeGain.disconnect();
      } catch {}
      this.activeGain = null;
    }
    if (this.activeAudio) {
      try {
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
        this.activeAudio.pause();
        if (this.activeAudio.readyState >= 1) this.activeAudio.currentTime = 0;
      } catch {
        // Ignore media state errors during rapid skip.
      }
      this.activeAudio = null;
    }
    mixer.setDuck(false);
  }

  play(clipId, { volume = 0.96, duckMusic = true, onEnded = null } = {}) {
    if (settings.get('muted') || settings.get('sfxVolume') <= 0 || !VOICE_CLIPS.has(clipId)) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;
    this.stop();
    const seq = this.playSeq;
    let endedCalled = false;
    const fireEnded = () => {
      if (endedCalled || seq !== this.playSeq) return;
      endedCalled = true;
      onEnded?.();
    };

    // Prefer WebAudio playback through the game's already-unlocked AudioContext (avoids HTMLAudioElement range/autoplay quirks).
    if (mixer.graph && typeof fetch === 'function') {
      this.pendingSeq = seq;
      if (duckMusic) mixer.setDuck(true);
      this.loadBuffer(clipId).then((buffer) => {
        if (this.pendingSeq === seq) this.pendingSeq = -1;
        if (seq !== this.playSeq || !buffer || !mixer.graph || settings.get('muted') || settings.get('sfxVolume') <= 0) {
          if (seq === this.playSeq) {
            mixer.setDuck(false);
            fireEnded();
          }
          return;
        }
        const { context, compressor } = mixer.graph;
        if (context.state === 'suspended') context.resume().catch(() => {});
        const source = context.createBufferSource();
        source.buffer = buffer;
        const gain = context.createGain();
        gain.gain.value = this.computeVolume(volume);
        source.connect(gain).connect(compressor || context.destination);
        this.activeSource = source;
        this.activeGain = gain;
        source.onended = () => {
          try {
            source.disconnect();
            gain.disconnect();
          } catch {}
          if (this.activeSource === source) {
            this.activeSource = null;
            this.activeGain = null;
            mixer.setDuck(false);
          }
          fireEnded();
        };
        try {
          source.start(0);
        } catch {
          try {
            source.disconnect();
            gain.disconnect();
          } catch {}
          if (this.activeSource === source) {
            this.activeSource = null;
            this.activeGain = null;
            mixer.setDuck(false);
          }
          fireEnded();
        }
      });
      return true;
    }

    // Fallback: HTMLAudioElement (for before the first WebAudio context opens).
    const audio = this.getAudio(clipId);
    if (!audio) return false;
    audio.volume = this.computeVolume(volume);
    try {
      if (audio.readyState >= 1) audio.currentTime = 0;
    } catch {}
    this.activeAudio = audio;
    if (duckMusic) mixer.setDuck(true);

    const cleanup = () => {
      if (seq !== this.playSeq) return;
      if (this.activeAudio === audio) {
        audio.onended = null;
        audio.onerror = null;
        this.activeAudio = null;
        mixer.setDuck(false);
      }
      fireEnded();
    };
    audio.onended = cleanup;
    audio.onerror = cleanup;

    try {
      const result = audio.play();
      if (result && typeof result.catch === 'function') {
        result.catch(() => cleanup());
      }
    } catch {
      cleanup();
      return false;
    }
    return true;
  }
}

export const voice = new VoicePlayer();
