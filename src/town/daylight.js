import * as THREE from 'three';
import { HOURS } from '../data/townHours.js';
import { blendLight, getHoursBetween, getHoursOf, getLight } from './hourLight.js';

// The hour of a living town, and how one hour turns into the next. All shaders of a town share these uniforms, so a new
// hour costs nothing but writing a few numbers.

// Which field of a light (see data/townHours.js) each uniform holds. `uLift` also carries `vivid`.
const FIELDS = {
  uLit: 'lit', uDim: 'dim', uPale: 'pale', uRim: 'rim',
  uSkyLow: 'skyLow', uSkyMiddle: 'skyMiddle', uSkyHigh: 'skyHigh', uSkyTop: 'skyTop', uSkyOwn: 'skyOwn',
  uFaceLit: 'faceLit', uFaceDim: 'faceDim', uFaceVivid: 'faceVivid',
  uAir: 'air', uWindows: 'windows', uLamplight: 'lamplight', uDaylight: 'daylight', uPane: 'pane', uMoon: 'moon',
  uSun: 'sun', uShade: 'shade', uShadow: 'shadow', uCast: 'cast', uHazeColor: 'haze', uMistTop: 'mistTop', uMistBottom: 'mistBottom',
  uWarm: 'warm', uCool: 'cool', uRich: 'rich', uBeam: 'beam', uReach: 'reach', uBloom: 'bloom', uVignette: 'vignette', uGrain: 'grain',
};
const VECTORS = { 2: THREE.Vector2, 3: THREE.Vector3, 4: THREE.Vector4 };

const ease = (t) => t * t * (3 - 2 * t);

export class Daylight {
  constructor(sceneId, evening, hour) {
    this.lights = Object.fromEntries(HOURS.map((name) => [name, getLight(sceneId, evening, name)]));
    const { painted, sky, skyBy } = getHoursOf(sceneId);
    this.hour = this.lights[hour] ? hour : painted;
    this.now = this.lights[this.hour]; // the light at this moment; may lie between two hours
    this.ahead = []; // the hours that still have to pass
    this.seconds = 1; // for each of them
    this.age = 0;
    this.uniforms = { uLift: { value: new THREE.Vector4() }, uSkySteps: { value: new THREE.Vector3(...sky) }, uSkyBy: { value: new THREE.Vector3(...skyBy) } };
    for (const [name, field] of Object.entries(FIELDS)) {
      const value = this.now[field];
      this.uniforms[name] = { value: typeof value === 'number' ? value : new VECTORS[value.length]() };
    }
    this.write();
  }

  /** Turns to another hour: at once, or through all hours between, each in some seconds. */
  turnTo(hour, seconds = 0) {
    if (!this.lights[hour]) return;
    if (seconds > 0) {
      this.ahead.push(...getHoursBetween(this.ahead.at(-1) ?? this.hour, hour));
      this.seconds = seconds;
      return;
    }
    Object.assign(this, { hour, now: this.lights[hour], ahead: [], age: 0 });
    this.write();
  }

  update(dt) {
    const [next] = this.ahead;
    if (!next) return;
    this.age = Math.min(1, this.age + dt / this.seconds);
    this.now = blendLight(this.lights[this.hour], this.lights[next], ease(this.age));
    if (this.age === 1) Object.assign(this, { hour: next, now: this.lights[next], age: 0, ahead: this.ahead.slice(1) });
    this.write();
  }

  write() {
    const { now, uniforms } = this;
    for (const [name, field] of Object.entries(FIELDS)) {
      const value = now[field];
      if (typeof value === 'number') uniforms[name].value = value;
      else uniforms[name].value.fromArray(value);
    }
    uniforms.uLift.value.set(...now.lift, now.vivid);
  }
}
