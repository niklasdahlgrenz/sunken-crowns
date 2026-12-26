import * as THREE from 'three';
import { prefersReducedMotion } from '../settings.js';
import { PAINTED } from './layerShaders.js';
import { PolishedFloor } from './polishedFloor.js';

// Clear, shallow water that people wade through: it closes around their legs, rings run away from them, and it shows them
// upside down. What lies below it, a mosaic or slabs, is painted.
//
// Only a scene with `shallows` has it: {
//   shape    the outline of the water. Where nobody can walk it may reach as far as it likes
//   depth    how deep it gets, in units of space (1): a grown-up in Banaue is 5.4 units tall
//   shore    how far it is from the outline to where it is that deep, in percent (5)
//   mirror   how clearly it shows people, 0..1 (0.5)
//   color    [r, g, b] of the light on the rings
// }

const RINGS = [0.27, 0.42]; // how far they run from somebody who stands and from somebody who walks, in sizes
const MOON = [0.8, 0.95, 1];

const RINGS_VERTEX = /* glsl */ `
  varying vec2 vSpot;
  void main() {
    vSpot = position.xz * 2.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const RINGS_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uBreath;
  uniform float uWalk;
  uniform float uFade;
  uniform float uWet;
  uniform vec3 uColor;
  varying vec2 vSpot;
  void main() {
    float r = length(vSpot);
    if (r > 1.0) discard;
    float walk = min(uWalk, 1.0);
    float angle = atan(vSpot.y, vSpot.x);
    float uneven = sin(angle * 3.0 + uBreath + uTime * 0.6) * 0.035 + sin(angle * 5.0 - uTime * 0.9) * 0.02;
    float wave = sin((r + uneven) * 15.0 - uTime * mix(1.7, 5.0, walk) + uBreath);
    float broken = 0.55 + 0.45 * sin(angle * 4.0 + r * 9.0 + uBreath * 3.0);
    float crest = smoothstep(0.55, 1.0, wave) * broken;
    float trough = smoothstep(0.5, 1.0, -wave) * broken;
    float reach = smoothstep(1.0, 0.35, r) * smoothstep(0.1, 0.3, r) * uFade * uWet;
    float light = crest * reach * mix(0.6, 0.85, walk);
    gl_FragColor = vec4(uColor * light, light + trough * reach * 0.3);
  }
`;

/** How far a spot is inside an outline, in percent of the painting; 0 outside. */
function depthInside(shape, x, y) {
  let isInside = false;
  let nearest = Infinity;
  shape.forEach(([x0, y0], i) => {
    const [x1, y1] = shape[(i + 1) % shape.length];
    if (y0 > y !== y1 > y && x < x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)) isInside = !isInside;
    const [dx, dy] = [x1 - x0, y1 - y0];
    const share = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)));
    nearest = Math.min(nearest, Math.hypot(x - x0 - dx * share, y - y0 - dy * share));
  });
  return isInside ? nearest : 0;
}

export class Shallows extends PolishedFloor {
  constructor(stage, { shape, depth = 1, shore = 5, mirror = 0.5, color = MOON }) {
    super(stage, { mirror: [[0, mirror], [100, mirror]] });
    this.disc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    stage.disposables.push(this.disc);
    Object.assign(this, { shape, depth, shore, color });
  }

  /** How deep the water is at a spot of the painting, in units of space. */
  depthAt(x, y) {
    return Math.min(1, depthInside(this.shape, x, y) / this.shore) * this.depth;
  }

  /** Lets a puppet `size` units tall stand in the water at x, y. */
  wade(puppet, { x, y }, size) {
    const { uniforms } = puppet;
    const depth = this.depthAt(x, y);
    const share = depth / this.depth;
    this.reflect(puppet, y);
    puppet.reflection.visible = share > 0;
    uniforms.uMirror.value *= share;
    uniforms.uWade.value = depth / size;
    puppet.rings ??= this.addRings(puppet);
    puppet.rings.visible = share > 0;
    uniforms.uWet.value = Math.min(1, share * 1.4);
    const reach = (RINGS[0] + (RINGS[1] - RINGS[0]) * Math.min(1, uniforms.uWalk.value)) * size;
    puppet.rings.scale.set(reach * 2, 1, reach * 2);
    puppet.rings.position.y = depth; // they run on the surface
  }

  addRings(puppet) {
    Object.assign(puppet.uniforms, { uWet: { value: 0 }, uColor: { value: new THREE.Vector3(...this.color) } });
    const uniforms = prefersReducedMotion() ? { ...puppet.uniforms, uTime: { value: 0 } } : puppet.uniforms;
    const mesh = new THREE.Mesh(this.disc, new THREE.ShaderMaterial({
      ...PAINTED, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // for the lens nothing glows here
      uniforms, vertexShader: RINGS_VERTEX, fragmentShader: RINGS_FRAGMENT,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 3.6; // on the water, below everything that stands in it
    puppet.add(mesh);
    return mesh;
  }
}
