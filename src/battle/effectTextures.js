import * as THREE from 'three';

// Every small picture the battle effects are made of, painted in code once at start-up. White pictures are masks that
// take their colour from the effect that uses them; coloured ones are used as they are.

const TAU = Math.PI * 2;

/** Cells of the particle atlas, in painting order. */
export const PARTICLE_CELLS = [
  'glow', 'spark', 'star', 'puff',
  'flame', 'shard', 'flake', 'petal',
  'feather', 'drop', 'ring', 'cross',
  'chip', 'wisp', 'glyph', 'curl',
];
export const ATLAS_COLUMNS = 4;

/** Order of the badges in the status atlas. */
export const STATUS_ICONS = ['aegis', 'marked', 'burn', 'chill', 'taunt', 'hat'];

/** Repeatable scatter in 0..1, so the pictures look the same on every visit. */
const scatter = (n) => Math.abs(Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1;

function paint(width, height, draw, { colorSpace = THREE.SRGBColorSpace, repeat = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = colorSpace;
  texture.anisotropy = 4;
  if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

const white = (alpha) => `rgba(255, 255, 255, ${alpha})`;
const grey = (level, alpha = 1) => `rgba(${level}, ${level}, ${level}, ${alpha})`;

function radial(ctx, x, y, radius, stops) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  return gradient;
}

function linear(ctx, x0, y0, x1, y1, stops) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([at, color]) => gradient.addColorStop(at, color));
  return gradient;
}

function polygon(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
}

function disc(ctx, x, y, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fill();
}

/** A long pointed diamond, the ray of a star. */
function ray(ctx, angle, length, width, fill) {
  ctx.save();
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  polygon(ctx, [[0, -width], [length, 0], [0, width], [-width, 0]]);
  ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Particle atlas. Each painter works in a 128 px cell with the origin in its middle.
// ---------------------------------------------------------------------------
const cellPainters = {
  glow(ctx) {
    const glow = [[0, white(1)], [0.22, white(0.62)], [0.55, white(0.18)], [1, white(0)]];
    disc(ctx, 0, 0, 60, radial(ctx, 0, 0, 60, glow));
  },

  spark(ctx) {
    ctx.fillStyle = linear(ctx, -58, 0, 58, 0, [[0, white(0)], [0.55, white(0.5)], [0.9, white(1)], [1, white(0.9)]]);
    ctx.beginPath();
    ctx.moveTo(-58, 0);
    ctx.quadraticCurveTo(20, -11, 46, -7);
    ctx.quadraticCurveTo(60, 0, 46, 7);
    ctx.quadraticCurveTo(20, 11, -58, 0);
    ctx.fill();
  },

  star(ctx) {
    disc(ctx, 0, 0, 34, radial(ctx, 0, 0, 34, [[0, white(0.9)], [0.4, white(0.3)], [1, white(0)]]));
    for (let i = 0; i < 4; i++) ray(ctx, (i * TAU) / 4, 60, 5, white(1));
    for (let i = 0; i < 4; i++) ray(ctx, ((i + 0.5) * TAU) / 4, 28, 4, white(0.8));
  },

  puff(ctx) {
    const lobes = [[-18, 10, 30], [16, 14, 32], [0, -10, 34], [-26, -8, 22], [28, -6, 22]];
    for (const [x, y, radius] of lobes) {
      const shade = radial(ctx, x - 7, y - 9, radius, [[0, white(0.72)], [0.6, grey(236, 0.42)], [1, grey(205, 0)]]);
      disc(ctx, x, y, radius, shade);
    }
  },

  flame(ctx) {
    const tongue = (scale, fill) => {
      ctx.save();
      ctx.translate(0, 46 * (1 - scale));
      ctx.scale(scale, scale);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(0, 54);
      ctx.bezierCurveTo(-40, 50, -40, 4, -14, -14);
      ctx.bezierCurveTo(-4, -24, -10, -42, 8, -60);
      ctx.bezierCurveTo(8, -34, 38, -14, 34, 20);
      ctx.bezierCurveTo(32, 44, 16, 54, 0, 54);
      ctx.fill();
      ctx.restore();
    };
    tongue(1, grey(200, 0.62));
    tongue(0.72, grey(232, 0.8));
    tongue(0.42, white(1));
  },

  shard(ctx) {
    polygon(ctx, [[0, -60], [15, -22], [11, 38], [0, 58], [-13, 34], [-15, -18]]);
    ctx.fillStyle = grey(214, 0.94);
    ctx.fill();
    polygon(ctx, [[0, -60], [-15, -18], [-13, 34], [0, 58], [-3, -10]]);
    ctx.fillStyle = white(1);
    ctx.fill();
    polygon(ctx, [[0, -60], [15, -22], [5, -8]]);
    ctx.fillStyle = grey(240, 0.95);
    ctx.fill();
  },

  flake(ctx) {
    ctx.strokeStyle = white(0.95);
    ctx.lineCap = 'round';
    for (let arm = 0; arm < 6; arm++) {
      ctx.save();
      ctx.rotate((arm * TAU) / 6);
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(54, 0);
      ctx.stroke();
      ctx.lineWidth = 4.5;
      for (const [at, size] of [[24, 14], [40, 10]]) {
        ctx.beginPath();
        ctx.moveTo(at + size * 0.6, -size);
        ctx.lineTo(at, 0);
        ctx.lineTo(at + size * 0.6, size);
        ctx.stroke();
      }
      ctx.restore();
    }
    disc(ctx, 0, 0, 9, white(1));
  },

  petal(ctx) {
    ctx.fillStyle = linear(ctx, -30, -46, 26, 52, [[0, white(1)], [0.55, grey(226)], [1, grey(168)]]);
    ctx.beginPath();
    ctx.moveTo(2, 56);
    ctx.bezierCurveTo(-34, 34, -56, -10, -30, -44);
    ctx.bezierCurveTo(-18, -56, -6, -50, 0, -38);
    ctx.bezierCurveTo(10, -54, 30, -54, 40, -34);
    ctx.bezierCurveTo(52, -4, 32, 34, 2, 56);
    ctx.fill();
    ctx.strokeStyle = grey(150, 0.5);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(2, 50);
    ctx.quadraticCurveTo(-6, 10, 0, -30);
    ctx.stroke();
  },

  feather(ctx) {
    ctx.rotate(-0.12);
    ctx.fillStyle = linear(ctx, 0, -58, 0, 50, [[0, white(1)], [0.7, grey(232)], [1, grey(196)]]);
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.bezierCurveTo(-26, 26, -24, -30, 6, -60);
    ctx.bezierCurveTo(26, -34, 24, 18, 0, 40);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out'; // notches between the barbs
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = white(0.7);
    for (const [y, side] of [[-20, 1], [2, 1], [-6, -1], [18, -1]]) {
      ctx.beginPath();
      ctx.moveTo(side * 26, y - 14);
      ctx.lineTo(side * 6, y);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = grey(176, 0.95);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-2, 60);
    ctx.quadraticCurveTo(-1, 0, 6, -54);
    ctx.stroke();
  },

  drop(ctx) {
    ctx.fillStyle = radial(ctx, -4, 14, 50, [[0, grey(205, 0.72)], [0.7, white(0.92)], [1, white(1)]]);
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.bezierCurveTo(12, -26, 34, -4, 34, 20);
    ctx.arc(0, 20, 34, 0, Math.PI);
    ctx.bezierCurveTo(-34, -4, -12, -26, 0, -56);
    ctx.fill();
    ctx.save();
    ctx.translate(-13, 12);
    ctx.rotate(0.4);
    ctx.scale(0.55, 1);
    disc(ctx, 0, 0, 13, white(1));
    ctx.restore();
  },

  ring(ctx) {
    ctx.fillStyle = radial(ctx, 0, 0, 60, [
      [0, white(0)], [0.62, white(0)], [0.8, white(0.9)], [0.88, white(1)], [1, white(0)],
    ]);
    ctx.fillRect(-64, -64, 128, 128);
  },

  cross(ctx) {
    disc(ctx, 0, 0, 58, radial(ctx, 0, 0, 58, [[0, white(0.5)], [1, white(0)]]));
    ctx.fillStyle = white(1);
    ctx.beginPath();
    ctx.roundRect(-10, -38, 20, 76, 7);
    ctx.roundRect(-38, -10, 76, 20, 7);
    ctx.fill();
  },

  chip(ctx) {
    polygon(ctx, [[-30, -26], [6, -44], [40, -12], [30, 32], [-10, 42], [-42, 14]]);
    ctx.fillStyle = grey(206);
    ctx.fill();
    polygon(ctx, [[-30, -26], [6, -44], [40, -12], [4, -4]]);
    ctx.fillStyle = white(1);
    ctx.fill();
    polygon(ctx, [[4, -4], [40, -12], [30, 32], [-10, 42]]);
    ctx.fillStyle = grey(158);
    ctx.fill();
  },

  wisp(ctx) {
    const curve = (t) => [-56 + t * 96, Math.sin(t * 5.2) * 15 * (1 - t)];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const [x, y] = curve(t);
      const radius = 3 + t * t * 20;
      disc(ctx, x, y, radius, radial(ctx, x, y, radius, [[0, white(0.16 + t * 0.4)], [1, white(0)]]));
    }
    disc(ctx, 38, 0, 11, white(0.95));
  },

  glyph(ctx) {
    ctx.strokeStyle = white(0.95);
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(0, 52);
    ctx.moveTo(-26, -30);
    ctx.lineTo(0, -4);
    ctx.lineTo(26, -30);
    ctx.moveTo(-22, 34);
    ctx.lineTo(0, 12);
    ctx.lineTo(22, 34);
    ctx.stroke();
    disc(ctx, 0, -4, 8, white(1));
  },

  curl(ctx) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = white(0.9);
    for (let i = 0; i < 40; i++) {
      const at = (k) => {
        const angle = 0.6 + k * 5.4;
        const radius = 8 + (1 - k) * 46;
        return [Math.cos(angle) * radius, Math.sin(angle) * radius * 0.8];
      };
      ctx.lineWidth = 1 + Math.sin((i / 40) * Math.PI) * 7;
      ctx.beginPath();
      ctx.moveTo(...at(i / 40));
      ctx.lineTo(...at((i + 1) / 40));
      ctx.stroke();
    }
  },
};

const createParticleAtlas = () =>
  paint(512, 512, (ctx) => {
    PARTICLE_CELLS.forEach((name, i) => {
      ctx.save();
      ctx.translate((i % ATLAS_COLUMNS) * 128 + 64, Math.floor(i / ATLAS_COLUMNS) * 128 + 64);
      cellPainters[name](ctx);
      ctx.restore();
    });
  });

// ---------------------------------------------------------------------------
// Large effect pictures
// ---------------------------------------------------------------------------
function paintShockRing(ctx, w) {
  ctx.translate(w / 2, w / 2);
  ctx.fillStyle = radial(ctx, 0, 0, 122, [
    [0, white(0)], [0.5, white(0.03)], [0.78, white(0.26)], [0.9, white(1)], [0.95, white(0.5)], [1, white(0)],
  ]);
  ctx.fillRect(-w / 2, -w / 2, w, w);
  for (let i = 0; i < 46; i++) {
    ctx.save();
    ctx.rotate((i / 46) * TAU + scatter(i) * 0.1);
    const inner = 58 + scatter(i + 60) * 26;
    ctx.fillStyle = linear(ctx, inner, 0, 114, 0, [[0, white(0)], [1, white(0.42)]]);
    ctx.fillRect(inner, -1.6, 114 - inner, 3.2);
    ctx.restore();
  }
}

function paintLightColumn(ctx, w, h) {
  ctx.fillStyle = linear(ctx, 0, 0, w, 0, [
    [0, white(0)], [0.24, white(0.1)], [0.42, white(0.62)], [0.5, white(1)],
    [0.58, white(0.62)], [0.76, white(0.1)], [1, white(0)],
  ]);
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 9; i++) {
    const x = w * (0.2 + scatter(i) * 0.6);
    const brightest = scatter(i + 9) * 0.5 + 0.2;
    ctx.fillStyle = linear(ctx, 0, 0, 0, h, [[0, white(0)], [brightest, white(0.5)], [1, white(0.15)]]);
    ctx.fillRect(x, 0, 1.6 + scatter(i + 20) * 2, h);
  }
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = linear(ctx, 0, 0, 0, h, [[0, white(0)], [0.35, white(0.75)], [0.9, white(1)], [1, white(0)]]);
  ctx.fillRect(0, 0, w, h);
}

/** Tongues of fire over each other, from dark red outside to a white-hot heart. */
function paintFireColumn(ctx, w, h) {
  const layers = [
    ['rgba(196, 32, 18, 0.72)', 1, 9],
    ['rgba(255, 92, 26, 0.85)', 0.8, 8],
    ['rgba(255, 174, 48, 0.92)', 0.58, 7],
    ['rgba(255, 240, 176, 0.96)', 0.32, 5],
  ];
  layers.forEach(([color, spread, tongues], layer) => {
    ctx.fillStyle = color;
    for (let i = 0; i < tongues; i++) {
      const seed = layer * 20 + i;
      const x = w / 2 + ((i + 0.5) / tongues - 0.5) * w * 0.56 * spread;
      const centred = 1 - Math.abs((x - w / 2) / (w / 2));
      const top = h * (1 - (0.24 + centred * 0.6 + scatter(seed) * 0.12) * (1 - layer * 0.13));
      const half = w * 0.1 * (0.7 + spread * 0.4);
      const lean = (scatter(seed + 7) - 0.5) * w * 0.16;
      ctx.beginPath();
      ctx.moveTo(x - half, h * 0.96);
      ctx.bezierCurveTo(x - half * 1.5, h * 0.7, x - half * 0.3 + lean, h * 0.55, x + lean, top);
      ctx.bezierCurveTo(x + half * 0.5 + lean, h * 0.5, x + half * 1.6, h * 0.72, x + half, h * 0.96);
      ctx.fill();
    }
  });
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = linear(ctx, 0, 0, 0, h, [[0, white(0.5)], [0.3, white(1)], [0.72, white(1)], [0.95, white(0)]]);
  ctx.fillRect(0, 0, w, h);
}

/** A crown of water: leaning jets that rise from a foaming ring. */
function paintSplash(ctx, w, h) {
  const base = h * 0.88;
  const jet = (t, height, half, bulb, stops) => {
    const x = w / 2 + t * w * 0.42;
    const tipX = x + t * w * 0.42;
    const tipY = base - height;
    const bend = x + t * w * 0.06;
    ctx.fillStyle = linear(ctx, 0, base, 0, tipY - bulb, stops);
    ctx.beginPath();
    ctx.moveTo(x - half, base);
    ctx.quadraticCurveTo(bend - half * 0.5, base - height * 0.55, tipX - bulb, tipY);
    ctx.arc(tipX, tipY, bulb, Math.PI, 0);
    ctx.quadraticCurveTo(bend + half * 0.7, base - height * 0.5, x + half, base);
    ctx.fill();
    return { tipX, tipY };
  };
  const back = [[0, 'rgba(16, 84, 152, 0.9)'], [0.6, 'rgba(44, 146, 206, 0.86)'], [1, 'rgba(150, 224, 248, 0.92)']];
  const front = [
    [0, 'rgba(30, 118, 184, 0.92)'], [0.55, 'rgba(92, 196, 232, 0.9)'], [1, 'rgba(242, 254, 255, 0.98)'],
  ];
  for (let i = 0; i < 6; i++) jet(i / 5 - 0.5, h * (0.5 + scatter(i + 3) * 0.16), 24, 5, back);
  for (let i = 0; i < 7; i++) {
    const t = (i / 6 - 0.5) * 1.12;
    const height = h * (0.24 + (1 - Math.abs(t) * 1.5) * 0.18 + scatter(i + 11) * 0.12);
    const { tipX, tipY } = jet(t, height, 19, 6 + scatter(i) * 3, front);
    disc(ctx, tipX + t * 24, tipY - 20 - scatter(i + 30) * 18, 3 + scatter(i + 40) * 4, 'rgba(226, 249, 255, 0.95)');
  }
  for (let i = 0; i < 24; i++) {
    const angle = (i / 23) * Math.PI;
    const x = w / 2 + Math.cos(angle) * w * 0.31;
    const y = base + Math.sin(angle) * h * 0.06;
    disc(ctx, x, y, 6 + scatter(i + 70) * 6, 'rgba(232, 250, 255, 0.8)');
  }
}

/** Crystals that burst out of one spot: tall in the middle, leaning outward at the sides. */
function paintIceSpikes(ctx, w, h) {
  const spikes = [
    [-0.95, 0.42, 26], [0.98, 0.46, 26], [-0.62, 0.62, 30], [0.64, 0.58, 30],
    [-0.26, 0.78, 34], [0.3, 0.7, 32], [0.02, 0.9, 38],
  ];
  for (const [lean, reach, width] of spikes) {
    ctx.save();
    ctx.translate(w / 2 + lean * 44, h * 0.95);
    ctx.rotate(lean * 0.62);
    const tall = h * reach;
    const half = width / 2;
    const facet = (points, stops) => {
      polygon(ctx, points);
      ctx.fillStyle = linear(ctx, 0, 0, 0, -tall, stops);
      ctx.fill();
    };
    facet(
      [[-half, 0], [-half * 0.9, -tall * 0.72], [0, -tall], [0, 0]],
      [[0, 'rgba(122, 196, 238, 0.82)'], [1, 'rgba(250, 255, 255, 0.98)']]
    );
    facet(
      [[half, 0], [half * 0.9, -tall * 0.66], [0, -tall], [0, 0]],
      [[0, 'rgba(62, 128, 196, 0.86)'], [1, 'rgba(186, 236, 255, 0.98)']]
    );
    facet(
      [[-half * 0.5, -tall * 0.2], [-half * 0.62, -tall * 0.68], [-half * 0.2, -tall * 0.8]],
      [[0, white(0.2)], [1, white(0.95)]]
    );
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'destination-in';
  ctx.fillStyle = linear(ctx, 0, 0, 0, h, [[0, white(1)], [0.82, white(1)], [0.96, white(0)]]);
  ctx.fillRect(0, 0, w, h);
}

/** Jagged lightning from the top edge to the bottom edge, with two side branches. */
function paintLightning(ctx, w, h) {
  const bolt = (x0, y0, x1, y1, steps, sway, seed) => {
    const points = [[x0, y0]];
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      points.push([x0 + (x1 - x0) * t + (scatter(seed + i) - 0.5) * sway, y0 + (y1 - y0) * t]);
    }
    points.push([x1, y1]);
    return points;
  };
  const stroke = (points, width, color, blur) => {
    ctx.shadowColor = white(0.9);
    ctx.shadowBlur = blur;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.stroke();
  };
  ctx.lineJoin = 'miter';
  const trunk = bolt(w * 0.5, 0, w * 0.5, h, 9, w * 0.5, 4);
  const branches = [
    bolt(...trunk[3], w * 0.12, h * 0.62, 4, w * 0.2, 31),
    bolt(...trunk[5], w * 0.9, h * 0.84, 4, w * 0.2, 47),
  ];
  stroke(trunk, 9, white(0.4), 16);
  branches.forEach((points) => stroke(points, 3, white(0.75), 8));
  stroke(trunk, 4.5, white(1), 6);
}

/** Light trail with its bright head on the right: arrows, bullets and drained life. */
function paintBeam(ctx, w, h) {
  const mid = h / 2;
  const layers = [[0.92, white(0.16)], [0.5, white(0.4)], [0.2, white(1)]];
  for (const [thickness, color] of layers) {
    const half = mid * thickness;
    ctx.fillStyle = linear(ctx, 0, 0, w, 0, [[0, white(0)], [0.7, color], [1, color]]);
    ctx.beginPath();
    ctx.moveTo(4, mid);
    ctx.quadraticCurveTo(w * 0.7, mid - half, w - half - 4, mid - half);
    ctx.arc(w - half - 4, mid, half, -Math.PI / 2, Math.PI / 2);
    ctx.quadraticCurveTo(w * 0.7, mid + half, 4, mid);
    ctx.fill();
  }
}

/** Uneven starburst for gun muzzles and heavy contact. */
function paintBurst(ctx, w) {
  ctx.translate(w / 2, w / 2);
  for (let i = 0; i < 15; i++) {
    const length = 52 + scatter(i) * 72;
    ray(ctx, (i / 15) * TAU + (scatter(i + 20) - 0.5) * 0.22, length, 8 + scatter(i + 40) * 6, white(0.86));
  }
  disc(ctx, 0, 0, 64, radial(ctx, 0, 0, 64, [[0, white(1)], [0.45, white(0.72)], [1, white(0)]]));
}

function paintCracks(ctx, w) {
  ctx.translate(w / 2, w / 2);
  ctx.strokeStyle = white(0.95);
  ctx.lineCap = 'round';
  const crack = (x, y, angle, length, width, seed, depth) => {
    for (let i = 0; i < 5; i++) {
      const bend = angle + (scatter(seed + i) - 0.5) * 1.1;
      const nextX = x + Math.cos(bend) * (length / 5);
      const nextY = y + Math.sin(bend) * (length / 5);
      ctx.lineWidth = width * (1 - i / 5.5);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(nextX, nextY);
      ctx.stroke();
      if (depth > 0 && i === 2) {
        crack(nextX, nextY, bend + 0.8 - scatter(seed) * 1.6, length * 0.42, width * 0.6, seed + 9, 0);
      }
      [x, y] = [nextX, nextY];
    }
  };
  for (let i = 0; i < 9; i++) {
    crack(0, 0, (i / 9) * TAU + scatter(i) * 0.4, 82 + scatter(i + 5) * 36, 8, i * 17 + 3, 1);
  }
}

/** The Haribon as an eagle of light, heading right. `sweep` folds the wings: 0 spread for the strike, 1 in a dive. */
function paintEagle(ctx, sweep) {
  const mix = (open, folded) => open + (folded - open) * sweep;
  const feather = (x, y, angle, length, width, [root, tip]) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = linear(ctx, 0, 0, length, 0, [[0, root], [0.72, root], [0.8, tip], [1, tip]]);
    ctx.beginPath();
    ctx.moveTo(0, -width * 0.45);
    ctx.quadraticCurveTo(length * 0.6, -width, length, 0);
    ctx.quadraticCurveTo(length * 0.6, width * 0.8, 0, width * 0.45);
    ctx.fill();
    ctx.strokeStyle = 'rgba(74, 44, 24, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  };
  const FLIGHT = ['#b9824d', '#f7e2b4'];
  const COVERT = ['#e2b878', '#fff3d4'];
  const DOWN = ['#fff6e0', '#f1cf94'];

  ctx.shadowColor = 'rgba(255, 226, 138, 0.95)';
  ctx.shadowBlur = 9;
  // Tail fan
  for (let i = -2; i <= 2; i++) feather(94, 128 + i * 3, Math.PI + i * mix(0.2, 0.09), 66, 9, FLIGHT);
  for (const side of [-1, 1]) {
    // `side` -1 is the far wing, painted first and a little shorter
    const reach = side < 0 ? 0.9 : 1;
    const shoulder = [152, 128 + side * 8];
    const armAngle = side * mix(1.62, 2.42);
    const arm = 42 * reach;
    const wrist = [shoulder[0] + Math.cos(armAngle) * arm, shoulder[1] + Math.sin(armAngle) * arm];
    for (let i = 0; i < 6; i++) {
      const t = i / 6;
      const x = shoulder[0] + (wrist[0] - shoulder[0]) * t;
      const y = shoulder[1] + (wrist[1] - shoulder[1]) * t;
      feather(x, y, side * mix(2.62 - t * 0.3, 2.92), mix(56, 60) * reach, 9, FLIGHT);
    }
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const angle = side * mix(2.3 - t * 1.06, 2.86 - t * 0.4);
      feather(...wrist, angle, (58 + Math.sin(t * 2.6) * 24) * reach, 8.5, FLIGHT);
    }
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const x = shoulder[0] + (wrist[0] - shoulder[0]) * t;
      const y = shoulder[1] + (wrist[1] - shoulder[1]) * t;
      feather(x, y, side * mix(2.5 - t * 0.5, 2.8), 30 * reach, 9, COVERT);
    }
  }
  // Body, breast and shaggy crest
  ctx.fillStyle = linear(ctx, 90, 110, 100, 146, [[0, '#d9a765'], [0.45, '#fff1d2'], [1, '#fffaf0']]);
  ctx.beginPath();
  ctx.moveTo(88, 128);
  ctx.bezierCurveTo(110, 104, 160, 106, 188, 118);
  ctx.bezierCurveTo(196, 128, 190, 138, 180, 142);
  ctx.bezierCurveTo(150, 154, 108, 150, 88, 128);
  ctx.fill();
  for (let i = 0; i < 6; i++) feather(186 - i * 2, 116 + i * 2.4, Math.PI + 0.62 - i * 0.2, 27, 5, DOWN);
  disc(ctx, 192, 126, 13, '#fff2d8');
  // Hooked beak, brow and eye
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#6d7f92';
  ctx.beginPath();
  ctx.moveTo(200, 118);
  ctx.quadraticCurveTo(222, 118, 222, 138);
  ctx.quadraticCurveTo(212, 131, 201, 134);
  ctx.fill();
  disc(ctx, 197, 123, 3.6, '#2a4a7c');
  disc(ctx, 198, 122, 1.3, '#ffffff');
  ctx.strokeStyle = 'rgba(92, 56, 30, 0.9)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(190, 117);
  ctx.lineTo(202, 119);
  ctx.stroke();
  // Talons reach forward when the wings are open
  if (sweep < 0.5) {
    ctx.strokeStyle = '#f0b040';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const [y, tip] of [[142, 158], [148, 170]]) {
      ctx.beginPath();
      ctx.moveTo(164, y);
      ctx.quadraticCurveTo(190, y + 6, 206, tip);
      ctx.stroke();
      for (const claw of [-7, 0, 7]) {
        ctx.beginPath();
        ctx.moveTo(206, tip);
        ctx.lineTo(217, tip + claw + 2);
        ctx.stroke();
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Marks on units and tiles
// ---------------------------------------------------------------------------
/** Gilded crest that turns under the acting unit. */
function paintCrest(ctx, w) {
  ctx.translate(w / 2, w / 2);
  ctx.shadowColor = 'rgba(255, 214, 96, 0.9)';
  ctx.shadowBlur = 8;
  const circle = (radius, width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TAU);
    ctx.stroke();
  };
  circle(92, 7, '#ffd45c');
  circle(79, 2.5, '#fff6d2');
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 8);
    const tall = i % 2 === 0;
    ctx.fillStyle = tall ? '#fff0b4' : '#ffd45c';
    polygon(ctx, [[-(tall ? 13 : 8), -97], [0, tall ? -122 : -111], [tall ? 13 : 8, -97]]);
    ctx.fill();
    disc(ctx, 0, -86, tall ? 5 : 3, '#ffffff');
    ctx.restore();
  }
}

/** Ring under every unit with an arrow at the top for the way it faces. White, so each team can tint it. */
function paintFootRing(ctx, w) {
  ctx.translate(w / 2, w / 2);
  ctx.lineJoin = 'round';
  const arrow = [[0, -122], [27, -88], [0, -98], [-27, -88]];
  const trace = (width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, 76, 0, TAU);
    ctx.stroke();
    polygon(ctx, arrow);
    ctx.stroke();
  };
  trace(17, 'rgba(22, 14, 16, 0.55)');
  trace(8, white(1));
  polygon(ctx, arrow);
  ctx.fillStyle = white(1);
  ctx.fill();
}

/** The golden gem that floats above the acting unit. */
function paintTurnMarker(ctx, w, h) {
  const outline = [[w * 0.14, h * 0.2], [w * 0.5, h * 0.06], [w * 0.86, h * 0.2], [w * 0.5, h * 0.94]];
  polygon(ctx, outline);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#2a1a0c';
  ctx.stroke();
  ctx.fillStyle = '#ffc840';
  ctx.fill();
  polygon(ctx, [outline[0], [w * 0.5, h * 0.3], outline[3]]);
  ctx.fillStyle = '#ffe48a';
  ctx.fill();
  polygon(ctx, [outline[0], outline[1], outline[2], [w * 0.5, h * 0.3]]);
  ctx.fillStyle = '#fffbe2';
  ctx.fill();
}

const badgePainters = {
  aegis(ctx) {
    ctx.fillStyle = linear(ctx, 0, -20, 0, 22, [[0, '#d5f3ff'], [1, '#4a9be8']]);
    ctx.beginPath();
    ctx.moveTo(0, -21);
    ctx.quadraticCurveTo(9, -14, 17, -14);
    ctx.quadraticCurveTo(18, 12, 0, 22);
    ctx.quadraticCurveTo(-18, 12, -17, -14);
    ctx.quadraticCurveTo(-9, -14, 0, -21);
    ctx.fill();
    ctx.fillStyle = '#fff3b8';
    ctx.fillRect(-2.5, -12, 5, 24);
    ctx.fillRect(-9, -5, 18, 5);
  },
  marked(ctx) {
    ctx.strokeStyle = '#ffb3f2';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * TAU) / 4);
      ctx.fillStyle = '#ffd9f8';
      ctx.fillRect(-2.5, -23, 5, 12);
      ctx.restore();
    }
    disc(ctx, 0, 0, 5, '#ffffff');
  },
  burn(ctx) {
    ctx.scale(0.4, 0.4);
    for (const [scale, color] of [[1, '#ff5a2a'], [0.7, '#ffb03a'], [0.4, '#fff3b0']]) {
      ctx.save();
      ctx.translate(0, 46 * (1 - scale));
      ctx.scale(scale, scale);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 54);
      ctx.bezierCurveTo(-44, 50, -42, 4, -14, -14);
      ctx.bezierCurveTo(-4, -24, -10, -42, 8, -60);
      ctx.bezierCurveTo(8, -34, 42, -14, 38, 20);
      ctx.bezierCurveTo(34, 44, 16, 54, 0, 54);
      ctx.fill();
      ctx.restore();
    }
  },
  chill(ctx) {
    ctx.strokeStyle = '#e9fbff';
    ctx.lineCap = 'round';
    for (let arm = 0; arm < 6; arm++) {
      ctx.save();
      ctx.rotate((arm * TAU) / 6);
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(21, 0);
      ctx.moveTo(18, -7);
      ctx.lineTo(12, 0);
      ctx.lineTo(18, 7);
      ctx.stroke();
      ctx.restore();
    }
  },
  taunt(ctx) {
    // Crossed golden-amber challenge blades
    ctx.strokeStyle = '#ffd77a';
    ctx.lineCap = 'round';
    ctx.lineWidth = 4.2;
    for (const dir of [-1, 1]) {
      ctx.save();
      ctx.rotate(dir * 0.72);
      ctx.beginPath();
      ctx.moveTo(0, -19);
      ctx.lineTo(0, 15);
      ctx.moveTo(-7, 7);
      ctx.lineTo(7, 7);
      ctx.stroke();
      ctx.restore();
    }
    disc(ctx, 0, -2, 3.6, '#fff8dc');
  },
  hat(ctx) {
    // Not a status: whoever wears it is the only one that counts in a voyage (goal 'captain')
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.quadraticCurveTo(-13, -16, 0, -13);
    ctx.quadraticCurveTo(13, -16, 12, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 9, 21, 5.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#b3402a';
    ctx.fillRect(-12, 1, 24, 5);
  },
};
const BADGE_COLORS = { aegis: '#7cc8ff', marked: '#f07be0', burn: '#ff8a3c', chill: '#8fe6ff', taunt: '#ffae42', hat: '#ffd24a' };

const createStatusAtlas = () =>
  paint(STATUS_ICONS.length * 64, 64, (ctx) => {
    STATUS_ICONS.forEach((name, i) => {
      ctx.save();
      ctx.translate(i * 64 + 32, 32);
      disc(ctx, 0, 0, 30, '#1c1524');
      ctx.strokeStyle = BADGE_COLORS[name];
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 27.5, 0, TAU);
      ctx.stroke();
      badgePainters[name](ctx);
      ctx.restore();
    });
  });

/** Four corner brackets, `reach` pixels long, `inset` from the edge. */
function brackets(ctx, w, inset, reach, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(w / 2, w / 2);
    ctx.rotate((i * TAU) / 4);
    const edge = w / 2 - inset;
    ctx.beginPath();
    ctx.moveTo(-edge, -edge + reach);
    ctx.lineTo(-edge, -edge);
    ctx.lineTo(-edge + reach, -edge);
    ctx.stroke();
    ctx.restore();
  }
}

/** Danger under another highlight: only the corners turn red, so the tile below keeps its own colour. */
function paintDangerCorners(ctx, w) {
  brackets(ctx, w, 9, 34, 13, 'rgba(52, 6, 14, 0.75)');
  brackets(ctx, w, 9, 32, 8, 'rgba(255, 66, 84, 1)');
}

/** The tile an enemy is about to strike. */
function paintTargetTile(ctx, w) {
  const stops = [[0, 'rgba(255, 62, 48, 0.2)'], [1, 'rgba(255, 34, 34, 0.72)']];
  ctx.fillStyle = radial(ctx, w / 2, w / 2, w * 0.62, stops);
  ctx.fillRect(6, 6, w - 12, w - 12);
  brackets(ctx, w, 11, 38, 15, 'rgba(60, 4, 8, 0.8)');
  brackets(ctx, w, 11, 36, 9, '#ffe2cc');
  ctx.strokeStyle = '#ffd2b8';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(w / 2, w / 2, 17, 0, TAU);
  ctx.stroke();
}

/** Seamless cloudy noise. Sprites and flames dissolve along it. */
function paintNoise(ctx, w) {
  const image = ctx.createImageData(w, w);
  const wrap = (n, cells) => ((n % cells) + cells) % cells;
  const lattice = (x, y, cells) => scatter(wrap(x, cells) * 7.13 + wrap(y, cells) * 39.7 + cells);
  const smooth = (t) => t * t * (3 - 2 * t);
  const octave = (x, y, cells) => {
    const [fx, fy] = [(x / w) * cells, (y / w) * cells];
    const [ix, iy] = [Math.floor(fx), Math.floor(fy)];
    const [tx, ty] = [smooth(fx - ix), smooth(fy - iy)];
    const top = lattice(ix, iy, cells) * (1 - tx) + lattice(ix + 1, iy, cells) * tx;
    const bottom = lattice(ix, iy + 1, cells) * (1 - tx) + lattice(ix + 1, iy + 1, cells) * tx;
    return top * (1 - ty) + bottom * ty;
  };
  for (let y = 0; y < w; y++) {
    for (let x = 0; x < w; x++) {
      const value = octave(x, y, 5) * 0.55 + octave(x, y, 11) * 0.3 + octave(x, y, 23) * 0.15;
      const level = Math.max(0, Math.min(255, (value - 0.5) * 1.5 * 255 + 128));
      image.data.set([level, level, level, 255], (y * w + x) * 4);
    }
  }
  ctx.putImageData(image, 0, 0);
}

/** Ornate gilded Triple Triad card for Dorian Hale's card-slinging animations. */
function paintTriadCard(ctx, w, h) {
  ctx.save();
  ctx.translate(w / 2, h / 2);
  const cw = w * 0.72;
  const ch = h * 0.82;
  ctx.fillStyle = linear(ctx, -cw / 2, -ch / 2, cw / 2, ch / 2, [
    [0, '#1e3568'], [0.5, '#132044'], [1, '#3b1530'],
  ]);
  ctx.beginPath();
  ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd978';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 245, 200, 0.78)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-cw / 2 + 10, -ch / 2 + 10, cw - 20, ch - 20);
  // Central golden astral star crest
  disc(ctx, 0, 0, 22, radial(ctx, 0, 0, 22, [[0, '#fffbe0'], [0.55, '#ffd466'], [1, 'rgba(255, 200, 80, 0)']]));
  for (let i = 0; i < 4; i++) ray(ctx, (i * TAU) / 4, 34, 4.5, '#fff6c8');
  for (let i = 0; i < 4; i++) ray(ctx, ((i + 0.5) * TAU) / 4, 20, 3.2, '#ffbe4a');
  ctx.restore();
}

/** Luminous Golden Rose kite shield emblem for paladin shield slams and Aegis domes. */
function paintShieldCrest(ctx, w) {
  ctx.save();
  ctx.translate(w / 2, w / 2);
  ctx.fillStyle = radial(ctx, 0, -14, 108, [
    [0, 'rgba(255, 248, 210, 0.96)'], [0.55, 'rgba(248, 198, 84, 0.88)'], [1, 'rgba(130, 208, 255, 0.45)'],
  ]);
  ctx.beginPath();
  ctx.moveTo(0, -104);
  ctx.lineTo(82, -68);
  ctx.quadraticCurveTo(86, 28, 0, 108);
  ctx.quadraticCurveTo(-86, 28, -82, -68);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#fff4c8';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = '#ff9cb4';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -76);
  ctx.lineTo(0, 74);
  ctx.moveTo(-52, -16);
  ctx.lineTo(52, -16);
  ctx.stroke();
  disc(ctx, 0, -16, 18, '#ff7ca2');
  disc(ctx, 0, -16, 8, '#fff6d0');
  ctx.restore();
}

/** Intricate Astral Astrolabe / Chrono Clockface for time-shattering & eclipse magic. */
function paintChronoDial(ctx, w) {
  ctx.save();
  ctx.translate(w / 2, w / 2);
  ctx.strokeStyle = white(0.95);
  ctx.lineWidth = 5;
  for (const r of [112, 92, 62, 26]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    ctx.save();
    ctx.rotate((i * TAU) / 12);
    ctx.lineWidth = i % 3 === 0 ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(92, 0);
    ctx.lineTo(112, 0);
    ctx.stroke();
    if (i % 3 === 0) ray(ctx, 0, 58, 4, white(0.72));
    ctx.restore();
  }
  // Clock hands frozen just before midnight
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-16, -84);
  ctx.moveTo(0, 0);
  ctx.lineTo(48, -32);
  ctx.stroke();
  disc(ctx, 0, 0, 10, white(1));
  ctx.restore();
}

/** Faceted basalt runestone / meteor boulder for seismic quakes and starfall impacts. */
function paintBoulder(ctx, w) {
  ctx.save();
  ctx.translate(w / 2, w / 2);
  polygon(ctx, [[-44, -18], [-12, -52], [36, -34], [52, 8], [26, 48], [-28, 44], [-50, 12]]);
  ctx.fillStyle = '#483f4d';
  ctx.fill();
  polygon(ctx, [[-44, -18], [-12, -52], [36, -34], [6, -6]]);
  ctx.fillStyle = '#7e7187';
  ctx.fill();
  polygon(ctx, [[6, -6], [36, -34], [52, 8], [26, 48]]);
  ctx.fillStyle = '#2d2633';
  ctx.fill();
  ctx.strokeStyle = '#ff9f48';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-22, -28);
  ctx.lineTo(6, -6);
  ctx.lineTo(30, 18);
  ctx.moveTo(6, -6);
  ctx.lineTo(-14, 28);
  ctx.stroke();
  ctx.restore();
}

export function createEffectTextures() {
  return {
    particles: createParticleAtlas(),
    shockRing: paint(256, 256, paintShockRing),
    lightColumn: paint(128, 256, paintLightColumn),
    fireColumn: paint(192, 256, paintFireColumn),
    splash: paint(256, 256, paintSplash),
    iceSpikes: paint(256, 256, paintIceSpikes),
    lightning: paint(128, 256, paintLightning),
    beam: paint(256, 64, paintBeam),
    burst: paint(256, 256, paintBurst),
    cracks: paint(256, 256, paintCracks),
    eagleDive: paint(256, 256, (ctx) => paintEagle(ctx, 1)),
    eagleSpread: paint(256, 256, (ctx) => paintEagle(ctx, 0)),
    triadCard: paint(128, 176, paintTriadCard),
    shieldCrest: paint(256, 256, paintShieldCrest),
    chronoDial: paint(256, 256, paintChronoDial),
    boulder: paint(128, 128, paintBoulder),
    footRing: paint(256, 256, paintFootRing),
    crest: paint(256, 256, paintCrest),
    turnMarker: paint(64, 80, paintTurnMarker),
    statusIcons: createStatusAtlas(),
    dangerCorners: paint(128, 128, paintDangerCorners),
    targetTile: paint(128, 128, paintTargetTile),
    noise: paint(64, 64, paintNoise, { colorSpace: THREE.NoColorSpace, repeat: true }),
  };
}
