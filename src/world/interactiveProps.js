import * as THREE from 'three';
import { prefersReducedMotion } from '../settings.js';
import { createRng, paintTexture } from './paint.js';
import { hash2 } from './shapes.js';
import { STEP_RISE } from './terrain.js';

// Interactive battlefield objects (Explosive Aether Kegs & Treasure Chests)
// and dynamic elemental tile surfaces ('burning' | 'frozen' | 'wet').

const CHEST_OPEN_ANGLE = -Math.PI * 0.62;

let sharedTextures = null;
let sharedSurfaceGeos = null;

function markShared(geo) {
  geo.userData.shared = true;
  return geo;
}

function getSharedSurfaceGeos() {
  if (sharedSurfaceGeos) return sharedSurfaceGeos;
  sharedSurfaceGeos = {
    plane92: markShared(new THREE.PlaneGeometry(0.92, 0.92)),
    plane94: markShared(new THREE.PlaneGeometry(0.94, 0.94)),
    plane95: markShared(new THREE.PlaneGeometry(0.95, 0.95)),
    unitPlane: markShared(new THREE.PlaneGeometry(1, 1)),
    sparkOcta: markShared(new THREE.OctahedronGeometry(0.028, 0)),
    frostSlabWater: markShared(new THREE.BoxGeometry(0.96, 0.16, 0.96)),
    frostSlabLand: markShared(new THREE.BoxGeometry(0.96, 0.085, 0.96)),
    frostRim: markShared(new THREE.BoxGeometry(0.985, 0.022, 0.985)),
    frostCone: markShared(new THREE.ConeGeometry(0.055, 0.16, 5)),
    wetRing: markShared(new THREE.RingGeometry(0.14, 0.22, 20)),
  };
  return sharedSurfaceGeos;
}

function getSharedTextures() {
  if (sharedTextures || typeof document === 'undefined') return sharedTextures;
  sharedTextures = {
    scorch: paintTexture(128, 128, drawScorchDecal),
    burning: paintTexture(128, 128, drawBurningDecal),
    flame: paintTexture(64, 128, drawFlameCard),
    frost: paintTexture(128, 128, drawFrostSlab),
    wet: paintTexture(128, 128, drawWetPuddle),
    glow: paintTexture(64, 64, drawSoftGlow),
  };
  return sharedTextures;
}

function drawScorchDecal(ctx, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const rnd = createRng(9101);
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.46);
  grad.addColorStop(0, 'rgba(18, 13, 12, 0.92)');
  grad.addColorStop(0.52, 'rgba(34, 24, 20, 0.72)');
  grad.addColorStop(0.8, 'rgba(72, 36, 18, 0.3)');
  grad.addColorStop(1, 'rgba(18, 12, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(255, 118, 42, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + rnd() * 0.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6);
    ctx.lineTo(cx + Math.cos(a + 0.14) * (18 + rnd() * 14), cy + Math.sin(a + 0.14) * (18 + rnd() * 14));
    ctx.stroke();
  }
}

function drawBurningDecal(ctx, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const rnd = createRng(9202);
  const base = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.48);
  base.addColorStop(0, 'rgba(255, 112, 28, 0.85)');
  base.addColorStop(0.38, 'rgba(180, 42, 12, 0.72)');
  base.addColorStop(0.72, 'rgba(42, 18, 12, 0.62)');
  base.addColorStop(1, 'rgba(20, 10, 8, 0)');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255, 220, 96, 0.9)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + rnd() * 0.3;
    const midR = 16 + rnd() * 14;
    const endR = 32 + rnd() * 16;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5);
    ctx.lineTo(cx + Math.cos(a + 0.18) * midR, cy + Math.sin(a + 0.18) * midR);
    ctx.lineTo(cx + Math.cos(a - 0.12) * endR, cy + Math.sin(a - 0.12) * endR);
    ctx.stroke();
  }
}

function drawFlameCard(ctx, w, h) {
  const cx = w / 2;
  ctx.beginPath();
  ctx.moveTo(cx, h * 0.96);
  ctx.bezierCurveTo(w * 0.92, h * 0.82, w * 0.84, h * 0.42, cx, h * 0.06);
  ctx.bezierCurveTo(w * 0.16, h * 0.42, w * 0.08, h * 0.82, cx, h * 0.96);
  ctx.closePath();
  const outer = ctx.createLinearGradient(0, h, 0, h * 0.06);
  outer.addColorStop(0, 'rgba(255, 72, 16, 0.92)');
  outer.addColorStop(0.45, 'rgba(255, 152, 32, 0.88)');
  outer.addColorStop(0.82, 'rgba(255, 234, 118, 0.72)');
  outer.addColorStop(1, 'rgba(255, 250, 200, 0)');
  ctx.fillStyle = outer;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(cx, h * 0.92);
  ctx.bezierCurveTo(w * 0.7, h * 0.82, w * 0.66, h * 0.56, cx, h * 0.34);
  ctx.bezierCurveTo(w * 0.34, h * 0.56, w * 0.3, h * 0.82, cx, h * 0.92);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 248, 198, 0.9)';
  ctx.fill();
}

function drawFrostSlab(ctx, w, h) {
  const rnd = createRng(9303);
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#c6f6ff');
  grad.addColorStop(0.5, '#76dcf8');
  grad.addColorStop(1, '#54bce8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Frosted crystalline border
  ctx.strokeStyle = 'rgba(242, 253, 255, 0.92)';
  ctx.lineWidth = 7;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Diagonal ice gleam
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.35);
  ctx.lineTo(w * 0.38, 0);
  ctx.lineTo(w * 0.62, 0);
  ctx.lineTo(0, h * 0.62);
  ctx.closePath();
  ctx.fill();

  // Sharp white-cyan frost cracks
  ctx.strokeStyle = 'rgba(245, 254, 255, 0.86)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    let x = 16 + rnd() * (w - 32);
    let y = 16 + rnd() * (h - 32);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 3; s++) {
      x += (rnd() - 0.5) * 42;
      y += (rnd() - 0.5) * 42;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawWetPuddle(ctx, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const grad = ctx.createRadialGradient(cx - 8, cy - 8, 6, cx, cy, w * 0.46);
  grad.addColorStop(0, 'rgba(138, 232, 255, 0.72)');
  grad.addColorStop(0.55, 'rgba(56, 174, 224, 0.58)');
  grad.addColorStop(0.84, 'rgba(34, 134, 186, 0.32)');
  grad.addColorStop(1, 'rgba(28, 118, 168, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w * 0.44, h * 0.4, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Soft ripple rings and highlight glint
  ctx.strokeStyle = 'rgba(220, 249, 255, 0.58)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx + 4, cy + 2, w * 0.26, h * 0.22, -0.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(235, 252, 255, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx - 6, cy - 4, w * 0.14, h * 0.11, 0.3, 0, Math.PI * 2);
  ctx.stroke();
}

function drawSoftGlow(ctx, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, w * 0.48);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.35, 'rgba(255, 236, 170, 0.55)');
  grad.addColorStop(1, 'rgba(255, 200, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

const SURFACE_KINDS = ['burning', 'frozen', 'wet'];

/**
 * Manages 3D interactive battlefield objects (Aether Kegs, Treasure Chests)
 * and dynamic elemental tile surface overlays ('burning' | 'frozen' | 'wet').
 */
export class InteractiveBattleProps {
  constructor(world) {
    this.world = world;
    this.group = new THREE.Group();
    this.group.name = 'InteractiveBattleProps';
    this.objectsGroup = new THREE.Group();
    this.surfacesGroup = new THREE.Group();
    this.group.add(this.surfacesGroup, this.objectsGroup);

    this.kegEntries = new Map(); // id -> { root, intactGroup, scorchMesh, runeRing, coreGem, beacon, phase, intact }
    this.chestEntries = new Map(); // id -> { root, lidPivot, beacon, sparkle, innerGlow, lidAngle, targetAngle, opened, phase }
    this.surfaceEntries = new Map(); // tileKey -> { kind, root, flames, sparks, mat, phase }
    this.standIns = this._createStandIns();
    this.group.add(this.standIns);
  }

  /**
   * One surface of each kind that is never seen. A shader is thrown away with the last material that uses it, so
   * without these every first sheet of ice would stop the battle until its shader is made. Stage.warmUp finds them.
   */
  _createStandIns() {
    const standIns = new THREE.Group();
    standIns.visible = false;
    const tile = this.world.cachedCells?.flat().find(Boolean);
    if (!tile) return standIns;
    for (const kind of SURFACE_KINDS) standIns.add(this._createSurfaceOverlay(tile.gx, tile.gz, kind).root);
    return standIns;
  }

  _tileTopPosition(gx, gz) {
    const cell = this.world.getCell(gx, gz);
    const pos = this.world.gridToWorld(gx, gz, cell ? cell.h : 1);
    if (!cell) return pos;
    if (cell.t === 'water') {
      pos.y = this.world.terrain.waterLevelAt(gx, gz) ?? pos.y + 0.18;
    } else if (cell.stair) {
      pos.y += STEP_RISE * 2;
    }
    return pos;
  }

  /** Syncs 3D keg and chest meshes against `this.world.objects`. */
  syncObjects() {
    const list = this.world.objects || [];
    const seenIds = new Set();

    for (const obj of list) {
      seenIds.add(obj.id);
      if (obj.kind === 'keg') {
        let entry = this.kegEntries.get(obj.id);
        if (entry && obj.intact && !entry.intact) {
          this._disposeObjectTree(entry.root);
          this.objectsGroup.remove(entry.root);
          this.kegEntries.delete(obj.id);
          entry = null;
        }
        if (!entry) {
          entry = this._createKeg(obj);
          this.kegEntries.set(obj.id, entry);
          this.objectsGroup.add(entry.root);
        }
        if (!obj.intact && entry.intact) {
          this.detonateKeg(obj.id);
        }
      } else if (obj.kind === 'chest') {
        let entry = this.chestEntries.get(obj.id);
        if (!entry) {
          entry = this._createChest(obj);
          this.chestEntries.set(obj.id, entry);
          this.objectsGroup.add(entry.root);
        }
        if (obj.intact && entry.opened) {
          entry.opened = false;
          entry.lidAngle = 0;
          entry.targetAngle = 0;
          entry.lidPivot.rotation.x = 0;
          entry.beacon.visible = true;
          entry.beacon.material.opacity = 0.72;
          entry.sparkle.visible = true;
          entry.sparkle.material.opacity = 0.92;
        } else if (!obj.intact && !entry.opened) {
          this.openChest(obj.id);
        }
      }
    }

    for (const [id, entry] of this.kegEntries) {
      if (seenIds.has(id)) continue;
      this._disposeObjectTree(entry.root);
      this.objectsGroup.remove(entry.root);
      this.kegEntries.delete(id);
    }
    for (const [id, entry] of this.chestEntries) {
      if (seenIds.has(id)) continue;
      this._disposeObjectTree(entry.root);
      this.objectsGroup.remove(entry.root);
      this.chestEntries.delete(id);
    }
  }

  _createKeg(obj) {
    const textures = getSharedTextures();
    const root = new THREE.Group();
    root.name = `keg_${obj.id}`;
    const pos = this._tileTopPosition(obj.gx, obj.gz);
    root.position.copy(pos);

    const intactGroup = new THREE.Group();
    root.add(intactGroup);

    // Stylized bulging wooden powder keg profile
    const radius = 0.25;
    const height = 0.56;
    const profile = [
      [0, 0],
      [0.78, 0],
      [0.95, 0.24],
      [1.0, 0.5],
      [0.95, 0.76],
      [0.78, 1.0],
      [0.7, 1.0],
      [0.68, 0.94],
      [0, 0.94],
    ].map(([r, y]) => new THREE.Vector2(r * radius, y * height));

    const bodyGeo = new THREE.LatheGeometry(profile, 14);
    const bodyMat = new THREE.MeshLambertMaterial({ color: 0x9b3626 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.receiveShadow = true;
    intactGroup.add(body);

    // Painted dark walnut stave accent band across the belly
    const bellyMat = new THREE.MeshLambertMaterial({ color: 0x6f2a1d });
    const bellyBand = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.006, radius * 1.006, height * 0.22, 14, 1, true), bellyMat);
    bellyBand.position.y = height * 0.5;
    intactGroup.add(bellyBand);

    // Iron and burnished brass barrel hoops
    const brassMat = new THREE.MeshLambertMaterial({ color: 0xdca442 });
    const ironMat = new THREE.MeshLambertMaterial({ color: 0x3f3734 });
    for (const [yFrac, rScale, mat] of [
      [0.14, 0.89, ironMat],
      [0.34, 0.985, brassMat],
      [0.68, 0.985, brassMat],
      [0.88, 0.89, ironMat],
    ]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(radius * rScale, 0.017, 6, 16), mat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = height * yFrac;
      intactGroup.add(hoop);
    }

    // Side brass valve bung
    const bung = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.07, 8), brassMat);
    bung.rotation.z = Math.PI / 2;
    bung.position.set(radius * 0.96, height * 0.5, 0);
    intactGroup.add(bung);

    // Pulsing volatile amber-crimson rune ring & crystal fuse core on top
    const runeMat = new THREE.MeshBasicMaterial({
      color: 0xff6b28,
      transparent: true,
      opacity: 0.94,
    });
    const runeRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.54, 0.024, 6, 18), runeMat);
    runeRing.rotation.x = Math.PI / 2;
    runeRing.position.y = height * 0.965;
    intactGroup.add(runeRing);

    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), coreMat);
    coreGem.position.y = height * 1.04;
    intactGroup.add(coreGem);

    const beaconMat = new THREE.SpriteMaterial({
      map: textures?.glow ?? null,
      color: 0xff6e30,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beacon = new THREE.Sprite(beaconMat);
    beacon.position.y = height * 1.15;
    beacon.scale.setScalar(0.58);
    intactGroup.add(beacon);

    // Subtle charred scorch decal (revealed upon detonation)
    const scorchMat = new THREE.MeshBasicMaterial({
      map: textures?.scorch ?? null,
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const scorchMesh = new THREE.Mesh(getSharedSurfaceGeos().plane92, scorchMat);
    scorchMesh.rotation.x = -Math.PI / 2;
    scorchMesh.position.y = 0.015;
    scorchMesh.visible = false;
    root.add(scorchMesh);

    const phase = hash2(obj.gx * 7, obj.gz * 11) * Math.PI * 2;
    const entry = {
      root,
      intactGroup,
      scorchMesh,
      runeRing,
      coreGem,
      beacon,
      phase,
      intact: true,
    };
    if (!obj.intact) {
      this._applyDetonatedVisual(entry);
    }
    return entry;
  }

  _applyDetonatedVisual(entry) {
    entry.intact = false;
    if (entry.intactGroup) {
      entry.intactGroup.visible = false;
      this._disposeObjectTree(entry.intactGroup);
      entry.root.remove(entry.intactGroup);
      entry.intactGroup = null;
      entry.runeRing = null;
      entry.coreGem = null;
      entry.beacon = null;
    }
    entry.scorchMesh.visible = true;
  }

  /** Cleanly hides/disposes the keg mesh and reveals a scorch decal on its tile. */
  detonateKeg(id) {
    const entry = this.kegEntries.get(id);
    if (!entry || !entry.intact) return;
    this._applyDetonatedVisual(entry);
  }

  _createChest(obj) {
    const textures = getSharedTextures();
    const root = new THREE.Group();
    root.name = `chest_${obj.id}`;
    const pos = this._tileTopPosition(obj.gx, obj.gz);
    root.position.copy(pos);
    // Orient slightly toward the camera/south-east for classic JRPG readability
    root.rotation.y = (hash2(obj.gx * 5, obj.gz * 9) - 0.5) * 0.24;

    const woodMat = new THREE.MeshLambertMaterial({ color: 0x7c4a26 });
    const darkWoodMat = new THREE.MeshLambertMaterial({ color: 0x563118 });
    const goldMat = new THREE.MeshLambertMaterial({ color: 0xe9bc4e });
    const ironMat = new THREE.MeshLambertMaterial({ color: 0x453e3a });

    const w = 0.56;
    const baseH = 0.26;
    const d = 0.38;

    // Lower wooden chest body
    const baseBox = new THREE.Mesh(new THREE.BoxGeometry(w, baseH, d), woodMat);
    baseBox.position.y = baseH / 2;
    baseBox.receiveShadow = true;
    root.add(baseBox);

    // Iron corner trim pillars & gilded straps on lower chest
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const corner = new THREE.Mesh(new THREE.BoxGeometry(0.055, baseH + 0.01, 0.055), ironMat);
        corner.position.set(sx * (w / 2 - 0.015), baseH / 2, sz * (d / 2 - 0.015));
        root.add(corner);
      }
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.052, baseH + 0.012, d + 0.016), goldMat);
      strap.position.set(sx * (w * 0.27), baseH / 2, 0);
      root.add(strap);
    }

    // Bottom plinth rim
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.045, d + 0.04), darkWoodMat);
    plinth.position.y = 0.022;
    root.add(plinth);

    // Front gilded lockplate
    const lockPlate = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.03), goldMat);
    lockPlate.position.set(0, baseH - 0.04, d / 2 + 0.012);
    root.add(lockPlate);

    // Warm treasure glint inside the chest (visible once lid opens!)
    const innerGlowMat = new THREE.MeshBasicMaterial({ color: 0xffe074 });
    const innerGlow = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, 0.05, d - 0.1), innerGlowMat);
    innerGlow.position.y = baseH - 0.02;
    root.add(innerGlow);

    // Hinged curved lid pivoting from the rear-top edge (-d/2, baseH)
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, baseH, -d / 2);
    root.add(lidPivot);

    const lidHalfCyl = new THREE.CylinderGeometry(d / 2, d / 2, w, 12, 1, false, 0, Math.PI);
    lidHalfCyl.rotateZ(Math.PI / 2);
    const lidMesh = new THREE.Mesh(lidHalfCyl, woodMat);
    lidMesh.position.set(0, 0, d / 2);
    lidPivot.add(lidMesh);

    const lidRim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.04, d + 0.02), ironMat);
    lidRim.position.set(0, 0.01, d / 2);
    lidPivot.add(lidRim);

    for (const sx of [-1, 1]) {
      const lidBand = new THREE.Mesh(
        new THREE.CylinderGeometry(d / 2 + 0.012, d / 2 + 0.012, 0.055, 12, 1, false, 0, Math.PI),
        goldMat
      );
      lidBand.rotation.z = Math.PI / 2;
      lidBand.position.set(sx * (w * 0.27), 0, d / 2);
      lidPivot.add(lidBand);
    }

    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.035), goldMat);
    clasp.position.set(0, 0.02, d + 0.014);
    lidPivot.add(clasp);

    // Hovering golden sparkle beacon while unopened
    const beaconMat = new THREE.SpriteMaterial({
      map: textures?.glow ?? null,
      color: 0xffdf72,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beacon = new THREE.Sprite(beaconMat);
    beacon.position.y = baseH + 0.36;
    beacon.scale.setScalar(0.62);
    root.add(beacon);

    const sparkleMat = new THREE.MeshBasicMaterial({
      color: 0xfff2a8,
      transparent: true,
      opacity: 0.92,
    });
    const sparkle = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), sparkleMat);
    sparkle.position.y = baseH + 0.42;
    root.add(sparkle);

    const phase = hash2(obj.gx * 13, obj.gz * 7) * Math.PI * 2;
    const entry = {
      root,
      lidPivot,
      beacon,
      sparkle,
      innerGlow,
      lidAngle: 0,
      targetAngle: 0,
      opened: false,
      phase,
    };
    if (!obj.intact) {
      entry.opened = true;
      entry.lidAngle = CHEST_OPEN_ANGLE;
      entry.targetAngle = CHEST_OPEN_ANGLE;
      entry.lidPivot.rotation.x = CHEST_OPEN_ANGLE;
      entry.beacon.visible = false;
      entry.sparkle.visible = false;
    }
    return entry;
  }

  /** Smoothly animates the treasure chest lid swinging open and extinguishes the golden beacon. */
  openChest(id) {
    const entry = this.chestEntries.get(id);
    if (!entry) return;
    entry.opened = true;
    entry.targetAngle = CHEST_OPEN_ANGLE;
    if (prefersReducedMotion()) {
      entry.lidAngle = CHEST_OPEN_ANGLE;
      entry.lidPivot.rotation.x = CHEST_OPEN_ANGLE;
      entry.beacon.visible = false;
      entry.sparkle.visible = false;
    }
  }

  /** Syncs dynamic elemental tile overlays ('burning' | 'frozen' | 'wet') from a Map<"gx,gz", { kind, turns }>. */
  syncSurfaces(surfacesMap = this.world.surfaces) {
    const map = surfacesMap instanceof Map ? surfacesMap : new Map();
    const keepKeys = new Set();

    for (const [key, data] of map.entries()) {
      if (!data || !data.kind) continue;
      keepKeys.add(key);
      const existing = this.surfaceEntries.get(key);
      if (existing && existing.kind === data.kind) continue;
      if (existing) {
        this._disposeObjectTree(existing.root);
        this.surfacesGroup.remove(existing.root);
        this.surfaceEntries.delete(key);
      }
      const [gx, gz] = key.split(',').map(Number);
      const created = this._createSurfaceOverlay(gx, gz, data.kind);
      if (created) {
        this.surfaceEntries.set(key, created);
        this.surfacesGroup.add(created.root);
      }
    }

    for (const [key, entry] of this.surfaceEntries) {
      if (keepKeys.has(key)) continue;
      this._disposeObjectTree(entry.root);
      this.surfacesGroup.remove(entry.root);
      this.surfaceEntries.delete(key);
    }
  }

  _createSurfaceOverlay(gx, gz, kind) {
    const cell = this.world.getCell(gx, gz);
    if (!cell) return null;
    const textures = getSharedTextures();
    const pos = this._tileTopPosition(gx, gz);
    const root = new THREE.Group();
    root.name = `surface_${kind}_${gx}_${gz}`;
    root.position.copy(pos);
    const phase = hash2(gx * 17, gz * 23) * Math.PI * 2;

    const geos = getSharedSurfaceGeos();

    if (kind === 'burning') {
      const decalMat = new THREE.MeshBasicMaterial({
        map: textures?.burning ?? null,
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const decal = new THREE.Mesh(geos.plane95, decalMat);
      decal.rotation.x = -Math.PI / 2;
      decal.position.y = 0.022;
      root.add(decal);

      // Flickering flame tongues (shared unit quad + single material per burning tile)
      const flames = [];
      const flameOffsets = [
        [0, 0, 0.36, 0.56],
        [-0.24, 0.18, 0.25, 0.4],
        [0.22, -0.2, 0.26, 0.42],
        [0.18, 0.22, 0.22, 0.34],
      ];
      const fMat = new THREE.MeshBasicMaterial({
        map: textures?.flame ?? null,
        color: 0xffc864,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        forceSinglePass: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      for (let i = 0; i < flameOffsets.length; i++) {
        const [ox, oz, fw, fh] = flameOffsets[i];
        const cardA = new THREE.Mesh(geos.unitPlane, fMat);
        cardA.position.set(ox, fh * 0.46, oz);
        cardA.scale.set(fw, fh, 1);
        cardA.rotation.y = i * 0.85 + 0.35;
        const cardB = new THREE.Mesh(geos.unitPlane, fMat);
        cardB.position.set(ox, fh * 0.46, oz);
        cardB.scale.set(fw, fh, 1);
        cardB.rotation.y = i * 0.85 + 0.35 + Math.PI / 2;
        root.add(cardA, cardB);
        flames.push({ a: cardA, b: cardB, baseW: fw, baseH: fh, seed: phase + i * 1.9 });
      }

      // Rising ember sparks
      const sparks = [];
      const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd268 });
      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Mesh(geos.sparkOcta, sparkMat);
        root.add(sp);
        sparks.push({
          mesh: sp,
          ox: (hash2(gx + i, gz + 3) - 0.5) * 0.54,
          oz: (hash2(gx + 5, gz + i) - 0.5) * 0.54,
          phase: hash2(i * 11, gx + gz),
          speed: 0.9 + hash2(i, gx * 3 + gz) * 0.65,
        });
      }

      return { kind, root, decalMat, flames, sparks, phase };
    }

    if (kind === 'frozen') {
      const isWater = cell.t === 'water';
      const thickness = isWater ? 0.16 : 0.085;
      const slabY = isWater ? 0.02 : thickness * 0.5 + 0.008;

      const slabMat = new THREE.MeshPhongMaterial({
        map: textures?.frost ?? null,
        color: 0xdaf8ff,
        emissive: 0x1c6f96,
        emissiveIntensity: isWater ? 0.42 : 0.3,
        specular: 0xffffff,
        shininess: 85,
        transparent: true,
        opacity: isWater ? 0.9 : 0.82,
      });
      const slab = new THREE.Mesh(isWater ? geos.frostSlabWater : geos.frostSlabLand, slabMat);
      slab.position.y = slabY;
      slab.receiveShadow = true;
      root.add(slab);

      // Bright frost crust rim highlight so Ice Bridges over water pop unmistakably
      const rimMat = new THREE.MeshBasicMaterial({
        color: 0xe6fbff,
        transparent: true,
        opacity: isWater ? 0.72 : 0.48,
      });
      const rim = new THREE.Mesh(geos.frostRim, rimMat);
      rim.position.y = slabY + thickness * 0.5 + 0.004;
      root.add(rim);

      // Tiny crystalline frost shards at corners
      const shardMat = new THREE.MeshPhongMaterial({
        color: 0xbef4ff,
        emissive: 0x3ba8d8,
        emissiveIntensity: 0.38,
        transparent: true,
        opacity: 0.85,
      });
      for (const [cx, cz, s] of [
        [-0.36, -0.34, 1.0],
        [0.37, 0.33, 0.85],
        [-0.34, 0.36, 0.72],
      ]) {
        const shard = new THREE.Mesh(geos.frostCone, shardMat);
        shard.scale.setScalar(s);
        shard.position.set(cx, slabY + thickness * 0.5 + 0.06 * s, cz);
        shard.rotation.set((cx > 0 ? 1 : -1) * 0.22, cx * 3, (cz > 0 ? -1 : 1) * 0.22);
        root.add(shard);
      }

      return { kind, root, slabMat, rimMat, phase };
    }

    if (kind === 'wet') {
      const puddleMat = new THREE.MeshBasicMaterial({
        map: textures?.wet ?? null,
        color: 0xccf4ff,
        transparent: true,
        opacity: cell.t === 'water' ? 0.35 : 0.78,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const puddle = new THREE.Mesh(geos.plane94, puddleMat);
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.y = 0.019;
      root.add(puddle);

      const sheenMat = new THREE.MeshBasicMaterial({
        color: 0xdcf9ff,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
        forceSinglePass: true,
        depthWrite: false,
      });
      const sheenRing = new THREE.Mesh(geos.wetRing, sheenMat);
      sheenRing.rotation.x = -Math.PI / 2;
      sheenRing.position.y = 0.023;
      root.add(sheenRing);

      return { kind, root, puddleMat, sheenRing, sheenMat, phase };
    }

    return null;
  }

  update(elapsed, dt) {
    const reduced = prefersReducedMotion();
    const t = reduced ? elapsed * 0.2 : elapsed;

    // 1. Animate Explosive Aether Kegs
    for (const entry of this.kegEntries.values()) {
      if (!entry.intact || !entry.runeRing) continue;
      const pulse = 0.5 + 0.5 * Math.sin(t * 4.4 + entry.phase);
      entry.runeRing.material.color.setHex(pulse > 0.55 ? 0xff9238 : 0xff4628);
      entry.runeRing.scale.setScalar(0.94 + pulse * 0.14);
      entry.coreGem.rotation.y = t * 2.1 + entry.phase;
      entry.coreGem.position.y = 0.58 + Math.sin(t * 3.2 + entry.phase) * 0.028;
      entry.beacon.material.opacity = 0.42 + pulse * 0.32;
      entry.beacon.scale.setScalar(0.5 + pulse * 0.16);
    }

    // 2. Animate Treasure Chests (hovering beacon + smooth lid swing)
    for (const entry of this.chestEntries.values()) {
      if (entry.lidAngle !== entry.targetAngle) {
        const step = Math.min(1, dt * 7.5);
        entry.lidAngle += (entry.targetAngle - entry.lidAngle) * step;
        if (Math.abs(entry.targetAngle - entry.lidAngle) < 0.005) {
          entry.lidAngle = entry.targetAngle;
        }
        entry.lidPivot.rotation.x = entry.lidAngle;
      }
      if (entry.opened) {
        if (entry.beacon.visible) {
          entry.beacon.material.opacity = Math.max(0, entry.beacon.material.opacity - dt * 3.2);
          entry.sparkle.material.opacity = Math.max(0, entry.sparkle.material.opacity - dt * 3.6);
          entry.sparkle.position.y += dt * 0.45;
          if (entry.beacon.material.opacity <= 0.01) {
            entry.beacon.visible = false;
            entry.sparkle.visible = false;
          }
        }
      } else {
        const hover = Math.sin(t * 2.8 + entry.phase);
        entry.sparkle.position.y = 0.68 + hover * 0.065;
        entry.sparkle.rotation.y = t * 1.9 + entry.phase;
        entry.beacon.position.y = 0.64 + hover * 0.045;
        entry.beacon.material.opacity = 0.56 + 0.24 * Math.sin(t * 3.6 + entry.phase);
      }
    }

    // 3. Animate Elemental Tile Surfaces
    for (const entry of this.surfaceEntries.values()) {
      if (entry.kind === 'burning') {
        entry.decalMat.opacity = 0.78 + 0.16 * Math.sin(t * 6.5 + entry.phase);
        for (const f of entry.flames) {
          const flick = 0.8 + 0.26 * Math.sin(t * 11.5 + f.seed) + 0.12 * Math.cos(t * 17.2 + f.seed);
          const sway = Math.sin(t * 7.2 + f.seed) * 0.08;
          f.a.scale.set(f.baseW * (0.92 + flick * 0.14), f.baseH * flick, 1);
          f.b.scale.set(f.baseW * (0.92 + flick * 0.14), f.baseH * flick, 1);
          f.a.position.y = f.baseH * 0.46 * flick;
          f.b.position.y = f.baseH * 0.46 * flick;
          f.a.rotation.z = sway;
          f.b.rotation.z = -sway;
        }
        for (const sp of entry.sparks) {
          const age = (t * sp.speed + sp.phase) % 1;
          sp.mesh.position.set(
            sp.ox + Math.sin(age * 6.2 + sp.phase * 10) * 0.07,
            0.08 + age * 0.72,
            sp.oz + Math.cos(age * 5.4 + sp.phase * 7) * 0.07
          );
          const s = Math.sin(age * Math.PI);
          sp.mesh.scale.setScalar(Math.max(0.01, s));
        }
      } else if (entry.kind === 'frozen') {
        const glint = 0.5 + 0.5 * Math.sin(t * 2.4 + entry.phase);
        entry.slabMat.emissiveIntensity = 0.28 + glint * 0.2;
        entry.rimMat.opacity = 0.48 + glint * 0.28;
      } else if (entry.kind === 'wet') {
        const wave = (t * 0.75 + entry.phase) % 1;
        entry.sheenRing.scale.setScalar(0.55 + wave * 1.45);
        entry.sheenMat.opacity = (1 - wave) * 0.42;
      }
    }
  }

  _disposeObjectTree(node) {
    const sharedSet = sharedTextures ? new Set(Object.values(sharedTextures)) : null;
    const geometries = new Set();
    const materials = new Set();
    node.traverse((obj) => {
      if (obj.geometry && !obj.geometry.userData?.shared) geometries.add(obj.geometry);
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) materials.add(mat);
      }
    });
    for (const geo of geometries) geo.dispose();
    for (const mat of materials) {
      if (mat.map && (!sharedSet || !sharedSet.has(mat.map))) {
        mat.map.dispose();
      }
      mat.dispose();
    }
  }

  dispose() {
    for (const entry of this.kegEntries.values()) this._disposeObjectTree(entry.root);
    for (const entry of this.chestEntries.values()) this._disposeObjectTree(entry.root);
    for (const entry of this.surfaceEntries.values()) this._disposeObjectTree(entry.root);
    this._disposeObjectTree(this.standIns);
    this.kegEntries.clear();
    this.chestEntries.clear();
    this.surfaceEntries.clear();
    this.objectsGroup.clear();
    this.surfacesGroup.clear();
    this.group.clear();
  }
}
