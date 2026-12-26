import * as THREE from 'three';
import { prefersReducedMotion } from '../settings.js';
import { createArticulatedBattleRig } from './articulatedView.js';
import { STATUS_ICONS } from './effectTextures.js';

// On-screen body of a battle unit: sprite, foot ring, HP bar and status badges. The unit itself stays plain data
// (see rules.js); the view only reads it. `group` always stands on the unit's tile; whatever moves the body for a
// moment (a lunge, a jump, a recoil) is a pose on top of that, so an interrupted animation can never strand a unit.

const SPRITE_SIZE = 1.06;
const SPRITE_TILT = -0.18; // leans the billboard slightly toward the camera
const SPRITE_BIAS = 0.22; // toward the camera, so feet never sink into stairs or neighbouring tiles
const STAIR_MARK_LIFT = 0.2; // the treads rise above the point a unit stands on
const TALLER_HEROES = new Set(['astrid', 'lucian']);

const TEAM_COLORS = { player: 0x56f0e4, enemy: 0xff6257, boss: 0xffcf4d };
const HP_COLORS = { player: 0x3fdc8c, enemy: 0xee4a40, boss: 0xf5b832 };
const SILHOUETTE_COLORS = { player: 0x4fe0ff, enemy: 0xff5a4c, boss: 0xffb52e };

const GHOST_DELAY = 0.45; // seconds before the lost part of an HP bar starts to drain
const GHOST_SPEED = 0.9; // bars per second

const REST_POSE = { advance: 0, lift: 0, lean: 0, stretch: 1 };
const POSE_KEYS = ['advance', 'lift', 'lean', 'stretch'];
const TURN_FLIP_SPEED = 22; // ~90ms crisp paper-turn across 0
const POSE_SPRING_PACE = 30; // tight critically damped spring preserving action velocity

// Shared by every unit and never disposed. Subdivided 8x12 plane enables smooth Vanillaware-style
// vertex breathing, wind-blown hair/cape ripple, and velocity drag while keeping feet anchored at y = 0.
const groundGeometry = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const spriteGeometry = new THREE.PlaneGeometry(1, 1, 8, 12).translate(0, 0.5, 0);
const companionGeometry = new THREE.PlaneGeometry(1, 1);
const barGeometry = new THREE.PlaneGeometry(1, 1);
const cameraSpin = new THREE.Quaternion();

const HERO_COMPANIONS = {
  tala: { kind: 'eagle', color: 0xffffff, size: 0.48 },
  dorian: { kind: 'cards', count: 3, colors: [0xffe488, 0xd8a8ff, 0x76e8ff], size: 0.22 },
  elowen: { kind: 'motes', count: 3, colors: [0xfff2a8, 0x8ef5c8, 0xffffff], size: 0.14 },
  corvus: { kind: 'orbs', count: 2, colors: [0xc478ff, 0xff5a3c], size: 0.15 },
  astrid: { kind: 'halo', color: 0xffe488, size: 0.44 },
  lucian: { kind: 'orbs', count: 2, colors: [0x76e0ff, 0xd8f8ff], size: 0.14 },
  kaelen: { kind: 'motes', count: 2, colors: [0xffa048, 0xffe488], size: 0.13 },
  vaan: { kind: 'orbs', count: 2, colors: [0x6ef8e8, 0xffe066], size: 0.14 },
};

const VERTEX_DEFORM_UNIFORMS = `
  uniform float uTime;
  uniform float uPhase;
  uniform float uBreath;
  uniform float uWind;
  uniform float uShear;
`;

const VERTEX_DEFORM_BODY = `
  #include <begin_vertex>
  float h = clamp(position.y, 0.0, 1.0);
  // Anchored torso breathing (feet at h == 0 stay pinned; head stays steady)
  float chest = sin(clamp(h / 0.72, 0.0, 1.0) * 3.14159265) * (1.0 - smoothstep(0.60, 0.76, h));
  transformed.x *= 1.0 + chest * uBreath;
  transformed.y += h * uBreath * 0.24;
  // Subtle cloak/hem wind ripple ONLY on lower/outer edges (never warps the head/face above h = 0.65)
  float edgeMask = smoothstep(0.18, 0.44, abs(position.x));
  float cloakBand = smoothstep(0.08, 0.28, h) * (1.0 - smoothstep(0.54, 0.70, h));
  transformed.x += sin(uTime * 3.2 + uPhase + h * 4.4 + position.x * 2.5) * edgeMask * cloakBand * uWind;
  // Velocity-driven upper-body shear / smear during lunges, jumps & recoils
  transformed.x += pow(h, 1.35) * uShear;
`;

/** Adds vertex deformation, a coloured flash and a glowing dissolve to the sprite. */
function patchSprite(shader) {
  Object.assign(shader.uniforms, this.userData.uniforms);
  shader.vertexShader = `${VERTEX_DEFORM_UNIFORMS}\n${shader.vertexShader}`.replace(
    '#include <begin_vertex>',
    VERTEX_DEFORM_BODY
  );
  shader.fragmentShader = `
    uniform vec4 flash;
    uniform float dissolve;
    uniform vec3 embers;
    uniform sampler2D noiseMap;
    ${shader.fragmentShader}`.replace(
    '#include <alphatest_fragment>',
    `#include <alphatest_fragment>
    diffuseColor.rgb = mix(diffuseColor.rgb, flash.rgb, flash.a);
    if (dissolve > 0.0) {
      float grain = texture2D(noiseMap, vMapUv * 1.6).r * 0.7 + vMapUv.y * 0.3;
      if (grain < dissolve) discard;
      diffuseColor.rgb += embers * (1.0 - smoothstep(dissolve, dissolve + 0.12, grain)) * 2.4;
    }`
  );
}

/** Paints the whole sprite in one flat colour with identical vertex deformation. */
function patchSilhouette(shader) {
  Object.assign(shader.uniforms, this.userData.uniforms);
  shader.vertexShader = `${VERTEX_DEFORM_UNIFORMS}\n${shader.vertexShader}`.replace(
    '#include <begin_vertex>',
    VERTEX_DEFORM_BODY
  );
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <alphatest_fragment>',
    '#include <alphatest_fragment>\n    diffuseColor.rgb = diffuse;'
  );
}

const barVertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const barFragmentShader = /* glsl */ `
  uniform vec2 size;
  uniform vec2 span; // the solid part and the ghost part, both 0..1
  uniform vec3 fill;
  uniform vec3 ghost;
  uniform vec3 marks; // where a boss changes phase
  uniform float alert;
  uniform float opacity;
  varying vec2 vUv;

  float roundedBox(vec2 p, vec2 extent) {
    vec2 d = abs(p) - extent + extent.y;
    return length(max(d, 0.0)) - extent.y;
  }

  void main() {
    vec2 p = (vUv - 0.5) * size;
    float soft = fwidth(p.y);
    float border = size.y * 0.2;
    float outside = roundedBox(p, size * 0.5);
    float inside = roundedBox(p, size * 0.5 - border);
    float x = (p.x + size.x * 0.5 - border) / (size.x - border * 2.0);
    vec3 color = vec3(0.028, 0.018, 0.02);
    if (x < span.y) color = ghost;
    if (x < span.x) color = fill * mix(0.62, 1.25, smoothstep(0.2, 0.8, vUv.y)) + alert * 0.5;
    float pixel = fwidth(x);
    for (int i = 0; i < 3; i++) {
      if (marks[i] > 0.0) color = mix(vec3(0.02), color, smoothstep(pixel, pixel * 2.0, abs(x - marks[i])));
    }
    color = mix(color, vec3(0.012, 0.008, 0.01), smoothstep(-soft, soft, inside));
    gl_FragColor = vec4(color, opacity * (1.0 - smoothstep(-soft, soft, outside)));
  }
`;

export class UnitView {
  /**
   * `footing` is { position, stair }: where a unit stands on its tile and whether that is a stair. `sprites` is the
   * active sprite bank, `art` the effect textures, `scale` the Style Lab's sprite scale.
   */
  constructor(unit, { footing, sprites, shadowTexture, art, tint, scale, cameraPitch }) {
    this.unit = unit;
    this.look = unit.isBoss ? 'boss' : unit.team;
    this.facing = unit.team === 'player' ? 'right' : 'left';
    this.visualFacing = this.facing;
    this.flipProgress = 1; // 1 = steady, smoothly animates 1 -> 0 -> 1 when turning
    this.facingInitialized = false;
    this.phase = Math.random() * 6;
    this.cameraPitch = cameraPitch;
    this.tintHex = tint;
    this.materials = [];

    this.actionState = 'idle';
    this.stridePhase = 0;
    this.swingProgress = 0;
    this.windStrength = 1;
    this.articulatedRig = null;
    this.rigGroup = null;
    this.rigSourceImage = null;

    this.pose = { ...REST_POSE };
    this.visPose = { ...REST_POSE };
    this.poseVel = { advance: 0, lift: 0, lean: 0, stretch: 0 };
    this.poseTurn = 0; // the newest pose wins when two overlap
    this.heading = new THREE.Vector3(); // unit vector on the ground; `pose.advance` moves the body along it
    this.shiver = 0;
    this.fade = 1; // 0 once the unit has been knocked out
    this.clock = 0;
    this.realClock = 0;
    this.shear = 0;
    this.prevWorldPos = new THREE.Vector3();
    this.hasPrevPos = false;
    this.companions = [];

    this.group = new THREE.Group();
    this.body = new THREE.Vector3(); // offset of the sprite's feet from the group
    this.createGroundMarks(shadowTexture, art);
    this.createSprite(art, tint);
    this.createCompanions(art);
    this.createHpBar();
    this.createBadges(art);
    this.standAt(footing);
    this.setSprites(sprites);
    this.setScale(scale);
    this.showStatuses();
  }

  // -------------------------------------------------------------------------
  // Parts
  // -------------------------------------------------------------------------
  add(geometry, material, { order = 0, size = 1 } = {}) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.scale.setScalar(size);
    mesh.renderOrder = order;
    this.group.add(mesh);
    this.materials.push(material);
    return mesh;
  }

  createGroundMarks(shadowTexture, art) {
    const mark = (map, size, order, color = 0xffffff) =>
      this.add(groundGeometry, new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false }), {
        order,
        size,
      });
    this.shadow = mark(shadowTexture, 0.86, -9);
    this.footRing = mark(art.footRing, 1.22, -8, TEAM_COLORS[this.look]);
    this.crest = mark(art.crest, 1.5, -7);
    this.crest.visible = false;
    const marker = new THREE.MeshBasicMaterial({ map: art.turnMarker, transparent: true, depthTest: false });
    this.turnMarker = this.add(barGeometry, marker, { order: 13 });
    this.turnMarker.scale.set(0.24, 0.3, 1);
    this.turnMarker.visible = false;
  }

  createSprite(art, tint) {
    this.uniforms = {
      flash: { value: new THREE.Vector4(1, 1, 1, 0) },
      dissolve: { value: 0 },
      embers: { value: new THREE.Color(0xffc45c) },
      noiseMap: { value: art.noise },
      uTime: { value: 0 },
      uPhase: { value: this.phase },
      uBreath: { value: 0 },
      uWind: { value: 0.014 },
      uShear: { value: 0 },
    };
    const material = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      color: tint,
      userData: { uniforms: this.uniforms },
    });
    material.onBeforeCompile = patchSprite;
    material.customProgramCacheKey = () => 'unit-sprite-deform-v1';
    this.sprite = this.add(spriteGeometry, material);
    this.sprite.rotation.order = 'YXZ';

    // Seen only where terrain stands in front of the unit.
    const silhouette = new THREE.MeshBasicMaterial({
      transparent: true,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      color: SILHOUETTE_COLORS[this.look],
      opacity: 0.55,
      depthWrite: false,
      depthFunc: THREE.GreaterDepth,
      userData: { uniforms: this.uniforms },
    });
    silhouette.onBeforeCompile = patchSilhouette;
    silhouette.customProgramCacheKey = () => 'unit-silhouette-deform-v1';
    this.silhouette = this.add(spriteGeometry, silhouette, { order: -1 });
    this.silhouette.rotation.order = 'YXZ';
  }

  /** Subtle living secondary companions & signature aura elements for the 8 playable heroes. */
  createCompanions(art) {
    const spec = this.unit.heroId && HERO_COMPANIONS[this.unit.heroId];
    if (!spec) return;
    if (spec.kind === 'eagle' && art.eagleSpread) {
      const mat = new THREE.MeshBasicMaterial({
        map: art.eagleSpread, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
      });
      const mesh = this.add(companionGeometry, mat, { order: 3, size: spec.size });
      this.companions.push({ kind: 'eagle', mesh, size: spec.size });
    } else if (spec.kind === 'cards' && art.triadCard) {
      for (let i = 0; i < spec.count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          map: art.triadCard, color: spec.colors[i % spec.colors.length], transparent: true, opacity: 0.84,
          depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
        });
        const mesh = this.add(companionGeometry, mat, { order: 3, size: spec.size });
        this.companions.push({ kind: 'cards', mesh, idx: i, count: spec.count, size: spec.size });
      }
    } else if (spec.kind === 'halo' && art.shieldCrest) {
      const mat = new THREE.MeshBasicMaterial({
        map: art.shieldCrest, color: spec.color, transparent: true, opacity: 0.28,
        depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true,
      });
      const mesh = this.add(companionGeometry, mat, { order: -2, size: spec.size });
      this.companions.push({ kind: 'halo', mesh, size: spec.size });
    } else if (spec.kind === 'motes' || spec.kind === 'orbs') {
      const tex = art.burst;
      for (let i = 0; i < spec.count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          map: tex, color: spec.colors[i % spec.colors.length], transparent: true, opacity: 0.65,
          depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true,
        });
        const mesh = this.add(companionGeometry, mat, { order: 3, size: spec.size });
        this.companions.push({ kind: spec.kind, mesh, idx: i, count: spec.count, size: spec.size });
      }
    }
  }

  createHpBar() {
    const size = this.unit.isBoss ? new THREE.Vector2(0.92, 0.125) : new THREE.Vector2(0.66, 0.1);
    const marks = (this.unit.phases || []).slice(0, 3).map((phase) => phase.hpBelow);
    this.bar = {
      solid: this.unit.hp / this.unit.stats.maxHp,
      ghost: this.unit.hp / this.unit.stats.maxHp,
      wait: 0,
    };
    this.barUniforms = {
      size: { value: size },
      span: { value: new THREE.Vector2(this.bar.solid, this.bar.ghost) },
      fill: { value: new THREE.Color(HP_COLORS[this.look]) },
      ghost: { value: new THREE.Color(0xfff0c0) },
      marks: { value: new THREE.Vector3(marks[0] || 0, marks[1] || 0, marks[2] || 0) },
      alert: { value: 0 },
      opacity: { value: 1 },
    };
    this.hpBar = this.add(
      barGeometry,
      new THREE.ShaderMaterial({
        uniforms: this.barUniforms,
        vertexShader: barVertexShader,
        fragmentShader: barFragmentShader,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
      { order: 10 }
    );
    this.hpBar.scale.set(size.x, size.y, 1);
  }

  /** Up to four badges in one mesh; its corners are rewritten when the statuses change. */
  createBadges(art) {
    this.badgeGeometry = new THREE.BufferGeometry();
    const corners = STATUS_ICONS.length * 4;
    this.badgeGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(corners * 3), 3));
    this.badgeGeometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(corners * 2), 2));
    this.badgeGeometry.setIndex(STATUS_ICONS.flatMap((_, i) => [0, 2, 1, 1, 2, 3].map((corner) => i * 4 + corner)));
    this.badges = this.add(
      this.badgeGeometry,
      new THREE.MeshBasicMaterial({ map: art.statusIcons, transparent: true, depthTest: false, depthWrite: false }),
      { order: 11 }
    );
    this.badges.frustumCulled = false;
    this.shownStatuses = [];
  }

  // -------------------------------------------------------------------------
  // Looks
  // -------------------------------------------------------------------------
  setSprites(sprites) {
    this.frames = sprites[this.unit.spriteKey];
    this.updateFrame();
  }

  setTint(tint) {
    this.tintHex = tint;
    this.sprite.material.color.setHex(tint);
    this.articulatedRig?.setTint(tint);
  }

  /** Sets the unit's articulated combat/movement pose ('idle' | 'walk' | 'windup' | 'strike' | 'cast' | 'recoil'). */
  setActionState(state = 'idle', opts = {}) {
    this.actionState = state || 'idle';
    if (typeof opts.stridePhase === 'number') this.stridePhase = opts.stridePhase;
    if (typeof opts.swingProgress === 'number') this.swingProgress = opts.swingProgress;
    else if (this.actionState === 'idle') this.swingProgress = 0;
  }

  /** Scales cape/hair/cloak wind ripple (1 = calm breeze, 2.5+ during Highland Gale or Storm Rain). */
  setWindStrength(strength = 1) {
    const next = Number(strength);
    this.windStrength = Number.isFinite(next) ? Math.max(0, next) : 1;
  }

  /** Upgrades the unit to an articulated body-part rig once its canonical sprite canvas has finished cutting. */
  syncArticulatedRig() {
    const rightTex = this.frames?.right?.idle0;
    const sourceImage = rightTex?.image;
    if (this.articulatedRig) {
      if (sourceImage && sourceImage !== this.rigSourceImage) {
        this.articulatedRig.setFacingTexture(rightTex, this.visualFacing);
        if (this.articulatedRig.sourceImage === sourceImage) this.rigSourceImage = sourceImage;
      } else {
        this.articulatedRig.setFacing(this.visualFacing);
      }
      return;
    }
    const rig = createArticulatedBattleRig(rightTex, this.unit.spriteKey, {
      uniforms: this.uniforms,
      tint: this.tintHex,
      facing: this.visualFacing,
      phase: this.phase,
    });
    if (!rig) {
      this.sprite.material.visible = true;
      return;
    }
    this.articulatedRig = rig;
    this.rigGroup = rig.group;
    this.rigSourceImage = sourceImage;
    this.group.add(this.rigGroup);
    // Keep `this.sprite` visible with its `map` intact so `pickBodies` raycasting and `fx.afterimage` still work,
    // while suppressing the flat quad's draw call via `material.visible = false`.
    this.sprite.material.visible = false;
  }

  setScale(scale) {
    const stature = this.unit.isBoss ? 1.1 : TALLER_HEROES.has(this.unit.heroId) ? 1.03 : 1;
    this.width = SPRITE_SIZE * scale * stature;
    // The camera looks down on the diorama, so upright sprites are stretched to keep their proportions on screen.
    this.height = this.width / Math.cos(this.cameraPitch * 0.72);
  }

  updateFrame() {
    const texture = this.frames[this.visualFacing].idle0;
    for (const { material } of [this.sprite, this.silhouette]) {
      if (material.map === texture) continue;
      if (!material.map) material.needsUpdate = true;
      material.map = texture;
    }
    this.syncArticulatedRig();
  }

  /** Turns the sprite the way the unit really faces. Smoothly paper-flips unless reduced motion or first frame. */
  turnToCamera(rig, dt = 0) {
    const side = rig.screenRightness(this.unit.dir);
    if (Math.abs(side) > 0.05) this.facing = side > 0 ? 'right' : 'left';
    if (!this.facingInitialized || prefersReducedMotion() || dt <= 0) {
      this.facingInitialized = true;
      this.visualFacing = this.facing;
      this.flipProgress = 1;
      this.updateFrame();
      return;
    }
    if (this.visualFacing !== this.facing) {
      this.flipProgress = Math.max(0, this.flipProgress - dt * TURN_FLIP_SPEED);
      if (this.flipProgress <= 0.02) {
        this.visualFacing = this.facing;
        this.updateFrame();
      }
    } else if (this.flipProgress < 1) {
      this.flipProgress = Math.min(1, this.flipProgress + dt * TURN_FLIP_SPEED);
    }
  }

  /** Lights the whole sprite up in one colour for a moment. */
  flash(color, strength) {
    const { r, g, b } = new THREE.Color(color);
    this.uniforms.flash.value.set(r, g, b, strength);
  }

  // -------------------------------------------------------------------------
  // HP and statuses
  // -------------------------------------------------------------------------
  /** Lost HP stays visible as a pale segment that drains away; healed HP lights up first and then fills. */
  showHp(hp) {
    const ratio = Math.max(0, hp / this.unit.stats.maxHp);
    const { bar } = this;
    if (ratio < bar.solid) {
      bar.ghost = Math.max(bar.ghost, bar.solid);
      bar.solid = ratio;
      bar.wait = GHOST_DELAY;
      bar.healing = false;
    } else {
      bar.ghost = ratio;
      bar.wait = GHOST_DELAY * 0.5;
      bar.healing = true;
    }
    this.barUniforms.ghost.value.setHex(bar.healing ? 0xb8ffd8 : 0xfff0c0);
  }

  /** Reads the unit's statuses and lines up their badges above the HP bar. */
  showStatuses() {
    const active = STATUS_ICONS.filter((status) => this.unit.statuses[status] > 0 || (status === 'hat' && this.unit.wearsHat));
    if (active.join() === this.shownStatuses.join()) return;
    this.shownStatuses = active;
    const { position, uv } = this.badgeGeometry.attributes;
    active.forEach((status, i) => {
      const left = (i - active.length / 2) * 0.27;
      const cell = STATUS_ICONS.indexOf(status);
      for (let corner = 0; corner < 4; corner++) {
        const [cx, cy] = [corner >> 1, corner & 1];
        position.setXYZ(i * 4 + corner, left + cx * 0.26, cy * 0.26 - 0.13, 0);
        uv.setXY(i * 4 + corner, (cell + cx) / STATUS_ICONS.length, cy);
      }
    });
    position.needsUpdate = true;
    uv.needsUpdate = true;
    this.badgeGeometry.setDrawRange(0, active.length * 6);
    this.badges.visible = active.length > 0;
  }

  updateHpBar(dt) {
    const { bar } = this;
    if (bar.wait > 0) bar.wait -= dt;
    else if (bar.healing) bar.solid = Math.min(bar.ghost, bar.solid + GHOST_SPEED * dt);
    else bar.ghost = Math.max(bar.solid, bar.ghost - GHOST_SPEED * dt);
    this.barUniforms.span.value.set(bar.solid, bar.ghost);
    this.barUniforms.alert.value = this.isWeary ? Math.max(0, Math.sin(this.clock * 7)) : 0;
  }

  // -------------------------------------------------------------------------
  // Body
  // -------------------------------------------------------------------------
  /** Puts the unit on a tile, standing still. */
  standAt(footing) {
    this.group.position.copy(footing.position);
    this.setGround(footing);
    this.settle();
  }

  /** Lifts shadow and foot ring onto the treads of a stair. */
  setGround({ stair }) {
    this.markLift = stair ? STAIR_MARK_LIFT : 0;
  }

  /** Back to the rest pose at once. */
  settle() {
    this.poseTurn += 1;
    Object.assign(this.pose, REST_POSE);
    Object.assign(this.visPose, REST_POSE);
    this.poseVel = { advance: 0, lift: 0, lean: 0, stretch: 0 };
    this.shiver = 0;
    this.actionState = 'idle';
    this.swingProgress = 0;
  }

  /** Aims the pose at a world position; `pose.advance` moves the body that way. */
  headFor(position) {
    this.heading.subVectors(position, this.group.position).setY(0);
    if (this.heading.lengthSq() > 0) this.heading.normalize();
  }

  /** Eases the body into a pose; keys that are left out go back to rest. Resolves to false if a newer pose won. */
  async poseTo(timeline, pose, seconds, ease, onStep = null) {
    const from = { ...this.pose };
    const to = { ...REST_POSE, ...pose };
    const turn = ++this.poseTurn;
    const step = (k) => {
      if (turn !== this.poseTurn) return;
      for (const key of Object.keys(to)) this.pose[key] = from[key] + (to[key] - from[key]) * k;
      onStep?.(k);
    };
    await timeline.tween(seconds, step, ease);
    return turn === this.poseTurn;
  }

  /** World position on the body, `height` above its feet. */
  getPoint(height) {
    const point = this.group.position.clone().add(this.body);
    point.y += height;
    return point;
  }

  /** Which way the sprite looks on screen: 1 right, -1 left. */
  get side() {
    return this.facing === 'right' ? 1 : -1;
  }

  /** Nearly beaten: breathes heavily, and the HP bar throbs. */
  get isWeary() {
    return this.bar.solid > 0 && this.bar.solid < 0.26;
  }

  /** `dt` is battle time (0 during hit-stop), `realDt` keeps impact shiver & smooth flips alive during hit-stop. */
  update(dt, { rig, isActive, isHovered, isResting, realDt = dt }) {
    if (!this.group.visible) return;
    const motionDt = realDt > 0 ? realDt : dt;
    this.clock += dt;
    this.realClock += motionDt;
    this.turnToCamera(rig, motionDt);
    this.syncArticulatedRig();
    this.updateHpBar(dt);
    this.uniforms.flash.value.w *= Math.exp(-motionDt * 15);
    if (dt > 0) this.shiver *= Math.exp(-dt * 7);

    // Critically damped spring smoothing for pose transitions (preserves velocity across wind-up -> lunge -> recovery)
    const { pose, visPose, poseVel, body, sprite, silhouette } = this;
    if (dt > 0) {
      const reduced = prefersReducedMotion();
      for (const key of POSE_KEYS) {
        if (reduced) {
          visPose[key] = pose[key];
          poseVel[key] = 0;
        } else {
          const offset = visPose[key] - pose[key];
          const drift = (poseVel[key] + POSE_SPRING_PACE * offset) * dt;
          const decay = Math.exp(-POSE_SPRING_PACE * dt);
          poseVel[key] = (poseVel[key] - POSE_SPRING_PACE * drift) * decay;
          visPose[key] = pose[key] + (offset + drift) * decay;
        }
      }
    }

    body.copy(this.heading).multiplyScalar(visPose.advance);
    body.y = visPose.lift;

    // Velocity-driven upper-body shear for Vanillaware fluid motion feel
    const curX = this.group.position.x + body.x;
    const curZ = this.group.position.z + body.z;
    if (this.hasPrevPos && dt > 0.001) {
      const vx = (curX - this.prevWorldPos.x) / dt;
      const vz = (curZ - this.prevWorldPos.z) / dt;
      const screenVx = rig.screenRightness({ x: vx, z: vz });
      const targetShear = THREE.MathUtils.clamp(-screenVx * 0.016, -0.14, 0.14);
      this.shear += (targetShear - this.shear) * (1 - Math.exp(-dt * 18));
    } else if (dt > 0) {
      this.shear *= Math.exp(-dt * 12);
    }
    this.prevWorldPos.set(curX, this.group.position.y + body.y, curZ);
    this.hasPrevPos = true;

    // Breathing: quicker for the acting unit, heavier when nearly beaten.
    const reduced = prefersReducedMotion();
    const pace = isActive ? 4.4 : this.isWeary ? 5 : 2.9;
    const breath = Math.sin(this.clock * pace + this.phase);
    const depth = isResting ? (this.isWeary ? 0.032 : 0.02) : 0.007;
    const stretch = visPose.stretch * (1 + breath * depth * 0.45);
    const sway = isResting && !reduced ? Math.sin(this.clock * 1.3 + this.phase * 2) * 0.012 : 0;
    // Tremble uses realClock so hit-stop freeze frames visibly vibrate with raw impact force!
    const tremble = Math.sin(this.realClock * 112) * this.shiver;
    const flipScale = 0.06 + 0.94 * (1 - (1 - this.flipProgress) ** 2);

    // Feed Vanillaware vertex deformation shader uniforms (for unrigged fallback sprites & occluded silhouette)
    this.uniforms.uTime.value = this.clock;
    this.uniforms.uBreath.value = reduced ? 0 : breath * depth * 1.45;
    this.uniforms.uWind.value = reduced ? 0 : Math.min(0.022, (isActive ? 0.015 : 0.011) * Math.min(1.5, this.windStrength));
    this.uniforms.uShear.value = reduced ? 0 : this.shear;

    const safeStretch = Math.max(0.2, stretch);
    const invSqrtStretch = 1 / Math.sqrt(safeStretch);
    const sx = this.width * invSqrtStretch * flipScale;
    const sy = this.height * safeStretch;
    const rotZ = -(visPose.lean * this.side + sway);
    sprite.position.copy(body).addScaledVector(rig.towardCamera, SPRITE_BIAS);
    sprite.position.x += Math.cos(rig.yaw) * tremble;
    sprite.position.z -= Math.sin(rig.yaw) * tremble;
    sprite.rotation.set(SPRITE_TILT, rig.yaw, rotZ);
    sprite.scale.set(sx, sy, 1);
    silhouette.position.copy(sprite.position);
    silhouette.rotation.copy(sprite.rotation);
    silhouette.scale.copy(sprite.scale);
    if (this.rigGroup && this.articulatedRig) {
      const rigStretch = Math.max(0.2, visPose.stretch);
      this.rigGroup.position.copy(sprite.position);
      this.rigGroup.rotation.set(SPRITE_TILT, rig.yaw, -(visPose.lean * this.side + sway * 0.5));
      this.rigGroup.scale.set((this.width / Math.sqrt(rigStretch)) * flipScale, this.height * rigStretch, 1);
      this.articulatedRig.updatePose({
        clock: this.clock,
        dt,
        realDt: motionDt,
        actionState: this.actionState,
        stridePhase: this.stridePhase,
        swingProgress: this.swingProgress,
        wind: this.windStrength * (isActive ? 1.18 : 1),
        weary: this.isWeary,
        hasAegis: (this.unit.statuses?.aegis ?? 0) > 0,
        hasTaunt: (this.unit.statuses?.taunt ?? 0) > 0,
        side: this.visualFacing === 'right' ? 1 : -1,
        reduced,
      });
    }
    silhouette.visible = this.fade === 1 && visPose.lift > -0.05;

    this.updateCompanions(rig, isActive);
    this.updateMarks(isActive, isHovered);
    this.updateOverhead(rig, isActive);
  }

  /** Animates subtle living companion/aura layers (Haribon eagle, Dorian's orbiting cards, lantern motes, etc.). */
  updateCompanions(rig, isActive) {
    if (!this.companions.length) return;
    const visible = this.fade > 0.12 && this.visPose.lift < 1.6 && this.visPose.lift > -0.6;
    const t = this.clock + this.phase;
    const reduced = prefersReducedMotion();
    cameraSpin.copy(rig.camera.quaternion);
    const rightX = Math.cos(rig.yaw);
    const rightZ = -Math.sin(rig.yaw);

    for (const c of this.companions) {
      c.mesh.visible = visible;
      if (!visible) continue;
      if (c.kind === 'eagle') {
        const orbit = reduced ? 0 : Math.sin(t * 1.65) * 0.16;
        const bob = reduced ? 0 : Math.sin(t * 3.4) * 0.075;
        const sideOffset = -this.side * 0.42 + orbit;
        c.mesh.position.set(
          this.body.x + rightX * sideOffset,
          this.body.y + this.height * 0.94 + bob,
          this.body.z + rightZ * sideOffset
        ).addScaledVector(rig.towardCamera, SPRITE_BIAS + 0.12);
        c.mesh.quaternion.copy(cameraSpin);
        c.mesh.rotateZ(Math.sin(t * 2.2) * 0.08 * this.side);
        const flap = reduced ? 1 : 0.94 + Math.sin(t * 6.5) * 0.08;
        c.mesh.scale.set(c.size * this.side, c.size * flap, 1);
        c.mesh.material.opacity = 0.92 * this.fade;
      } else if (c.kind === 'cards') {
        const angle = (reduced ? 0 : t * 1.35) + (c.idx * Math.PI * 2) / c.count;
        const rx = Math.cos(angle) * 0.44;
        const depth = Math.sin(angle);
        const ry = this.height * 0.54 + Math.sin(angle * 2) * 0.07;
        c.mesh.position.set(
          this.body.x + rightX * rx,
          this.body.y + ry,
          this.body.z + rightZ * rx
        ).addScaledVector(rig.towardCamera, SPRITE_BIAS + depth * 0.22);
        c.mesh.quaternion.copy(cameraSpin);
        c.mesh.rotateZ(Math.sin(angle) * 0.25);
        c.mesh.scale.set(c.size * (0.82 + depth * 0.14), c.size * 1.25 * (0.82 + depth * 0.14), 1);
        c.mesh.material.opacity = (0.58 + (depth + 1) * 0.18) * this.fade;
      } else if (c.kind === 'halo') {
        const pulse = reduced ? 1 : 1 + Math.sin(t * 2.4) * 0.06;
        c.mesh.position.set(
          this.body.x,
          this.body.y + this.height * 0.68,
          this.body.z
        ).addScaledVector(rig.towardCamera, SPRITE_BIAS - 0.08);
        c.mesh.quaternion.copy(cameraSpin);
        c.mesh.rotateZ(reduced ? 0 : t * 0.28);
        c.mesh.scale.setScalar(c.size * pulse * (isActive ? 1.12 : 1));
        c.mesh.material.opacity = (isActive ? 0.36 : 0.22) * this.fade;
      } else if (c.kind === 'motes') {
        const cycle = reduced ? 0.5 : (t * 0.48 + c.idx / c.count) % 1;
        const swirl = (c.idx * 2.1) + cycle * 4.5;
        const rx = Math.cos(swirl) * (0.28 + cycle * 0.14);
        const ry = this.height * (0.22 + cycle * 0.78);
        c.mesh.position.set(
          this.body.x + rightX * rx,
          this.body.y + ry,
          this.body.z + rightZ * rx
        ).addScaledVector(rig.towardCamera, SPRITE_BIAS + 0.14);
        c.mesh.quaternion.copy(cameraSpin);
        c.mesh.scale.setScalar(c.size * (0.7 + Math.sin(cycle * Math.PI) * 0.5));
        c.mesh.material.opacity = Math.sin(cycle * Math.PI) * (isActive ? 0.85 : 0.55) * this.fade;
      } else if (c.kind === 'orbs') {
        const angle = (reduced ? 0 : t * 1.8) + (c.idx * Math.PI * 2) / c.count;
        const rx = Math.cos(angle) * 0.42;
        const depth = Math.sin(angle);
        const ry = this.height * 0.58 + Math.sin(t * 2.2 + c.idx) * 0.1;
        c.mesh.position.set(
          this.body.x + rightX * rx,
          this.body.y + ry,
          this.body.z + rightZ * rx
        ).addScaledVector(rig.towardCamera, SPRITE_BIAS + depth * 0.2);
        c.mesh.quaternion.copy(cameraSpin);
        c.mesh.scale.setScalar(c.size * (0.85 + Math.sin(t * 4 + c.idx) * 0.2));
        c.mesh.material.opacity = (0.45 + (depth + 1) * 0.22) * this.fade;
      }
    }
  }

  updateMarks(isActive, isHovered) {
    const { shadow, footRing, crest, body, markLift } = this;
    const { x, z } = this.unit.dir;
    const height = Math.max(0, this.pose.lift);
    shadow.position.set(body.x, 0.018 + markLift, body.z);
    shadow.scale.setScalar(0.86 / (1 + height * 0.5));
    shadow.material.opacity = this.fade / (1 + height * 1.4);
    footRing.position.y = 0.022 + markLift;
    footRing.rotation.y = Math.atan2(-x, -z);
    footRing.material.opacity = this.fade * (isActive || isHovered ? 0.95 : 0.62);
    crest.visible = isActive;
    if (!isActive) return;
    crest.position.y = 0.03 + markLift;
    crest.rotation.y = this.clock * 0.7;
    crest.scale.setScalar(1.5 + Math.sin(this.clock * 3.2) * 0.05);
  }

  /** HP bar, badges and turn marker float above the head and face the camera. */
  updateOverhead(rig, isActive) {
    const { body, hpBar, badges, turnMarker } = this;
    cameraSpin.copy(rig.camera.quaternion);
    const top = body.y + this.height + 0.1;
    const visible = this.fade > 0 && this.pose.lift < 1.4 && this.pose.lift > -0.6;
    hpBar.visible = visible;
    this.barUniforms.opacity.value = this.fade;
    hpBar.position.set(body.x, top, body.z);
    hpBar.quaternion.copy(cameraSpin);
    badges.visible = visible && this.fade === 1 && this.shownStatuses.length > 0;
    badges.position.set(body.x, top + 0.23, body.z);
    badges.quaternion.copy(cameraSpin);
    turnMarker.visible = visible && isActive;
    if (!turnMarker.visible) return;
    const hop = Math.abs(Math.sin(this.clock * 3.4)) * 0.1;
    turnMarker.position.set(body.x, top + 0.28 + (badges.visible ? 0.28 : 0) + hop, body.z);
    turnMarker.quaternion.copy(cameraSpin);
  }

  dispose() {
    this.articulatedRig?.dispose();
    this.articulatedRig = null;
    this.rigGroup = null;
    this.rigSourceImage = null;
    this.group.removeFromParent();
    this.materials.forEach((m) => m.dispose());
    this.badgeGeometry.dispose();
  }
}
