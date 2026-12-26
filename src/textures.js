import { createRng, dab, paintTexture } from './world/paint.js';

// Painted once at start-up and shared by all battles: board highlights, spell circles and the storybook shrub. The
// diorama itself is painted in world/.

export function createTextures() {
  // Softly glowing board tiles with a crisp inner line
  function makeGlowTile(coreRgba, edgeColor, innerGlow) {
    return paintTexture(128, 128, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const pad = 9;
      const r = 10;

      // Soft translucent luminous fill
      ctx.beginPath();
      ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, r);
      const grad = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w * 0.52);
      grad.addColorStop(0, coreRgba);
      grad.addColorStop(1, innerGlow);
      ctx.fillStyle = grad;
      ctx.fill();

      // Radiant neon-storybook glowing rim
      ctx.save();
      ctx.shadowColor = edgeColor;
      ctx.shadowBlur = 12;
      ctx.strokeStyle = edgeColor;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(pad + 2, pad + 2, w - (pad + 2) * 2, h - (pad + 2) * 2, r);
      ctx.stroke();

      // Crisp inner highlight line
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pad + 4, pad + 4, w - (pad + 4) * 2, h - (pad + 4) * 2, r - 2);
      ctx.stroke();
      ctx.restore();
    });
  }

  const cursorTile = makeGlowTile(
    'rgba(255, 255, 255, 0.14)',
    '#ffffff',
    'rgba(255, 248, 200, 0.34)'
  );

  const shadowTex = paintTexture(128, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 54);
    grad.addColorStop(0, 'rgba(24, 34, 48, 0.56)');
    grad.addColorStop(0.6, 'rgba(24, 34, 48, 0.32)');
    grad.addColorStop(1, 'rgba(24, 34, 48, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });

  // Gilded board tiles of the storybook look, with diamonds in the corners
  function makeFiligreeTile(fillRgba, borderHex, cornerHex) {
    return paintTexture(128, 128, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const pad = 10;

      // Soft painterly translucent tint
      ctx.fillStyle = fillRgba;
      ctx.beginPath();
      ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, 6);
      ctx.fill();

      // Ornate double-line illuminated frame
      ctx.save();
      ctx.shadowColor = borderHex;
      ctx.shadowBlur = 8;
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(pad + 2, pad + 2, w - (pad + 2) * 2, h - (pad + 2) * 2);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 246, 214, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(pad + 7, pad + 7, w - (pad + 7) * 2, h - (pad + 7) * 2);

      // Gilded diamond filigree corners
      const pts = [
        [pad + 2, pad + 2],
        [w - pad - 2, pad + 2],
        [pad + 2, h - pad - 2],
        [w - pad - 2, h - pad - 2],
      ];
      pts.forEach(([cx, cy]) => {
        ctx.fillStyle = cornerHex;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 5);
        ctx.lineTo(cx + 5, cy);
        ctx.lineTo(cx, cy + 5);
        ctx.lineTo(cx - 5, cy);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    });
  }

  const uoMoveTile = makeFiligreeTile(
    'rgba(58, 148, 216, 0.22)',
    '#7ad4ff',
    '#fff2b8'
  );
  const uoAttackTile = makeFiligreeTile(
    'rgba(218, 142, 42, 0.26)',
    '#f5c85c',
    '#fff4c2'
  );
  const uoAoeTile = makeFiligreeTile(
    'rgba(214, 72, 52, 0.30)',
    '#ff8b66',
    '#ffe4a8'
  );

  // Hand-painted Vanillaware flowering storybook shrub cutout
  const paintedShrubTex = paintTexture(128, 128, (ctx, w, h) => {
    const rnd = createRng(4343);
    ctx.clearRect(0, 0, w, h);
    const blobs = [
      [64, 86, 44, 28, '#2b5224'],
      [38, 86, 26, 22, '#3a6b2e'],
      [90, 88, 26, 22, '#2d5426'],
      [62, 68, 36, 26, '#568f38'],
      [52, 58, 22, 16, '#8fc44f'],
      [78, 66, 20, 15, '#72ab42'],
    ];
    blobs.forEach(([x, y, rx, ry]) => dab(ctx, x, y, rx + 3, ry + 3, 0, '#241911'));
    blobs.forEach(([x, y, rx, ry, col]) => dab(ctx, x, y, rx, ry, 0, col));
    // Little warm cream/gold meadow blossoms
    for (let i = 0; i < 7; i++) {
      const fx = 34 + rnd() * 60;
      const fy = 56 + rnd() * 34;
      dab(ctx, fx, fy, 3.2, 3.2, 0, i % 2 === 0 ? '#fff5c4' : '#f2c25c');
    }
  });

  // Luminous arcane magic rune circle projected onto target tiles during spells
  const runeCircleTex = paintTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2;
    const cy = h / 2;

    // Soft radial cyan/gold arcane glow
    const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, 118);
    g.addColorStop(0, 'rgba(130, 252, 255, 0.36)');
    g.addColorStop(0.55, 'rgba(255, 224, 112, 0.22)');
    g.addColorStop(1, 'rgba(80, 230, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = '#5ef8ff';
    ctx.shadowBlur = 14;

    // Outer & inner luminous rings
    ctx.strokeStyle = '#ffe588';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 102, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#8efaff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 84, 0, Math.PI * 2);
    ctx.stroke();

    // 6-pointed arcane star geometry
    ctx.strokeStyle = '#fff3b8';
    ctx.lineWidth = 2.6;
    for (let s = 0; s < 2; s++) {
      ctx.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = (i * Math.PI * 2) / 3 + (s * Math.PI) / 3;
        const x = Math.cos(a) * 82;
        const y = Math.sin(a) * 82;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Glowing rune pips around outer ring
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#ffe27a';
      ctx.fillRect(Math.cos(a) * 93 - 3, Math.sin(a) * 93 - 3, 6, 6);
    }
    ctx.restore();
  });

  const uoHealTile = makeFiligreeTile(
    'rgba(62, 196, 134, 0.24)',
    '#7cf2ba',
    '#fff5c4'
  );

  // In a battle of The Endless Sky: what the goal is about, and what will catch fire next round. Stronger
  // than a range, because they have to be seen on every ground.
  const goalTile = makeFiligreeTile('rgba(255, 214, 64, 0.46)', '#fff2a0', '#ffffff');
  const emberTile = makeFiligreeTile('rgba(255, 70, 10, 0.56)', '#ffc24a', '#fff4c2');

  // Subtle crimson diagonal-hatched enemy Threat / Danger Zone tile
  const dangerTile = paintTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(220, 42, 60, 0.22)';
    ctx.fillRect(4, 4, w - 8, h - 8);
    ctx.save();
    ctx.beginPath();
    ctx.rect(5, 5, w - 10, h - 10);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 92, 108, 0.48)';
    ctx.lineWidth = 4;
    for (let d = -w; d < w * 2; d += 22) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + h, h);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255, 110, 120, 0.85)';
    ctx.lineWidth = 3;
    ctx.strokeRect(5, 5, w - 10, h - 10);
  });

  // Fiery Crimson Flare rune circle
  const fireRuneTex = paintTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, 118);
    g.addColorStop(0, 'rgba(255, 112, 56, 0.42)');
    g.addColorStop(0.55, 'rgba(255, 196, 68, 0.25)');
    g.addColorStop(1, 'rgba(255, 68, 36, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = '#ff5c2e';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = '#ff9848';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 102, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ffe48a';
    ctx.lineWidth = 2.6;
    for (let s = 0; s < 2; s++) {
      ctx.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = (i * Math.PI * 2) / 3 + (s * Math.PI) / 3;
        const x = Math.cos(a) * 84;
        const y = Math.sin(a) * 84;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  });

  // Warm Golden-Emerald Sanctuary Cure rune circle
  const sanctuaryRuneTex = paintTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, 118);
    g.addColorStop(0, 'rgba(138, 255, 206, 0.4)');
    g.addColorStop(0.55, 'rgba(255, 234, 138, 0.26)');
    g.addColorStop(1, 'rgba(110, 240, 185, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.shadowColor = '#84ffc8';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = '#ffe994';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 100, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#9effd6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 76, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(Math.cos(a) * 88 - 3, Math.sin(a) * 88 - 3, 6, 6);
    }
    ctx.restore();
  });

  return {
    uoMoveTile,
    uoAttackTile,
    uoAoeTile,
    uoHealTile,
    goalTile,
    emberTile,
    dangerTile,
    cursorTile,
    shadowTex,
    paintedShrubTex,
    runeCircleTex,
    fireRuneTex,
    sanctuaryRuneTex,
  };
}
