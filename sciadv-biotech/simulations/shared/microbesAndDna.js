// microbesAndDna.js - Shared Quill cast for microbes, yeast, rising bubbles, DNA, plasmids, and enzymes.
// Pure canvas helpers taking (ctx, x, y, size, opts, c) plus drawBubbles(ctx, rect, t, opts, c).
// Theme tokens only (zero #hex/rgb/rgba literals). No cartoon faces on microbes or molecules.
import {
  mix, alpha, lighten, darken, rr, clamp01, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, isDay, bioPalette, cushionBody, cushionDisc, cushionPath, focusGlow,
} from './biotechStyle.js';

function drawChromosomeCoil(ctx, cx, cy, rx, ry, col, lw) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) {
    const u = (i / 40) * TAU;
    const px = Math.cos(u) * rx * (0.76 + 0.24 * Math.sin(u * 3));
    const py = Math.sin(u * 2) * ry * 0.68 + Math.cos(u * 3) * ry * 0.24;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(col, 0.36);
  ctx.lineWidth = lw + 2;
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.stroke();
  ctx.strokeStyle = alpha(lighten(col, 0.45), 0.72);
  ctx.lineWidth = Math.max(1.2, lw * 0.32);
  ctx.stroke();
  ctx.restore();
}

function drawMiniPlasmid(ctx, px, py, r, pal, recombinant = false) {
  const lw = Math.max(2.2, r * 0.36);
  ctx.save();
  ctx.beginPath();
  ctx.arc(px, py, r, 0, TAU);
  ctx.strokeStyle = darken(pal.plasmid, 0.42);
  ctx.lineWidth = lw + 2;
  ctx.stroke();
  ctx.strokeStyle = pal.plasmid;
  ctx.lineWidth = lw;
  ctx.stroke();
  if (recombinant) {
    ctx.beginPath();
    ctx.arc(px, py, r, -Math.PI * 0.75, -Math.PI * 0.15);
    ctx.strokeStyle = darken(pal.gene, 0.38);
    ctx.lineWidth = lw + 2;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = pal.gene;
    ctx.lineWidth = lw;
    ctx.stroke();
  }
  ctx.restore();
}

function drawSingleRod(ctx, cx, cy, len, wid, pal, opts, c) {
  const col = opts.color ?? pal.bacterium;
  const inner = opts.innerColor ?? pal.bacteriumInner;
  const r = wid / 2;
  const x0 = cx - len / 2;
  const y0 = cy - wid / 2;

  if (opts.glow) {
    focusGlow(ctx, () => { rr(ctx, x0, y0, len, wid, r); }, opts.glowColor ?? c.accent, 6);
  }
  // Trailing wavy flagellum
  if (opts.flagellum !== false) {
    const wave = opts.waveT ?? 0;
    const fLen = len * 0.42;
    const fx0 = x0 + 3;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(fx0, cy);
    for (let i = 1; i <= 14; i++) {
      const u = i / 14;
      const amp = wid * 0.24 * Math.sin(u * Math.PI * 2.2 + wave * TAU) * (0.35 + u * 0.65);
      ctx.lineTo(fx0 - fLen * u, cy + amp);
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = darken(col, 0.42);
    ctx.lineWidth = Math.max(2.6, wid * 0.085);
    ctx.stroke();
    ctx.strokeStyle = lighten(col, 0.12);
    ctx.lineWidth = Math.max(1.4, wid * 0.04);
    ctx.stroke();
    ctx.restore();
  }
  // Subtle pili around outer wall
  if (opts.pili) {
    const pLen = Math.max(5, wid * 0.15);
    ctx.save();
    ctx.strokeStyle = darken(col, 0.35);
    ctx.lineWidth = Math.max(1.8, wid * 0.045);
    ctx.lineCap = 'round';
    const count = 10;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * TAU + 0.25;
      const sx = cx + Math.cos(ang) * (len * 0.46);
      const sy = cy + Math.sin(ang) * (wid * 0.48);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(ang) * pLen, sy + Math.sin(ang) * pLen);
      ctx.stroke();
    }
    ctx.restore();
  }
  // Outer cell wall (chunky cushion capsule)
  cushionBody(ctx, x0, y0, len, wid, r, col, { lw: Math.max(2.2, wid * 0.055), shade: 0.2, split: 0.62 });
  // Inner plasma membrane
  const inset = Math.max(5, wid * 0.14);
  const iw = Math.max(8, len - inset * 2);
  const ih = Math.max(6, wid - inset * 2);
  rr(ctx, x0 + inset, y0 + inset, iw, ih, ih / 2);
  ctx.fillStyle = inner;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.28);
  ctx.lineWidth = Math.max(1.6, wid * 0.032);
  ctx.stroke();

  // Main coiled bacterial chromosome
  const chromRx = iw * 0.24;
  const chromRy = ih * 0.34;
  drawChromosomeCoil(ctx, cx - iw * 0.12, cy, chromRx, chromRy, darken(pal.chromosome, pal.day ? 0.08 : 0.12), Math.max(2.6, wid * 0.065));

  // Subtle ribosome stipple dots inside cytoplasm
  ctx.fillStyle = alpha(darken(col, 0.32), 0.32);
  for (const [rx, ry] of [[-0.36, -0.22], [0.04, -0.26], [0.34, 0.22], [-0.02, 0.24]]) {
    ctx.beginPath();
    ctx.arc(cx + iw * rx, cy + ih * ry, Math.max(1.5, wid * 0.032), 0, TAU);
    ctx.fill();
  }

  // Optional small plasmid rings INSIDE the cytoplasm (never outside!)
  const pCount = opts.plasmids ?? 1;
  const pr = Math.max(4.5, Math.min(ih * 0.24, iw * 0.12));
  const pSpots = [
    [cx + iw * 0.24, cy - ih * 0.06],
    [cx + iw * 0.14, cy + ih * 0.2],
    [cx - iw * 0.33, cy + ih * 0.16],
  ];
  for (let i = 0; i < Math.min(pCount, pSpots.length); i++) {
    drawMiniPlasmid(ctx, pSpots[i][0], pSpots[i][1], pr, pal, Boolean(opts.recombinant));
  }
}

/**
 * Rod-shaped bacterium (E. coli / Lactobacillus) with outer wall, inner membrane,
 * coiled main chromosome, optional small plasmid ring(s) inside, and optional splitT (0..1).
 * Signature: drawBacterium(ctx, x, y, size, opts, c)
 */
export function drawBacterium(ctx, x, y, size = 140, opts = {}, c) {
  const splitT = clamp01(opts.splitT ?? 0);
  if (splitT > 0.005) {
    return drawMicrobeDivision(ctx, x, y, size, { ...opts, splitT }, c);
  }
  const pal = bioPalette(c);
  const wid = size * 0.46;
  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);
  drawSingleRod(ctx, 0, 0, size, wid, pal, opts, c);
  ctx.restore();
  return { x, y, w: size, h: wid };
}

/**
 * Animated binary fission: bacterium elongates (0..0.35), copies chromosome & plasmids,
 * pinches at the septum (0.35..0.72), and splits cleanly into 2 daughter rods (0.72..1).
 * Signature: drawMicrobeDivision(ctx, x, y, size, opts, c)
 */
export function drawMicrobeDivision(ctx, x, y, size = 130, opts = {}, c) {
  const t = clamp01(opts.splitT ?? 0.5);
  const pal = bioPalette(c);
  const col = opts.color ?? pal.bacterium;
  const inner = opts.innerColor ?? pal.bacteriumInner;
  const wid = size * 0.44;
  const r = wid / 2;
  const pCount = opts.plasmids ?? 1;
  const recomb = Boolean(opts.recombinant);

  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);

  if (t >= 0.74) {
    // Separated phase: two full daughter rods drifting smoothly apart
    const sep = clamp01((t - 0.74) / 0.26);
    const ease = 1 - Math.pow(1 - sep, 2);
    const dLen = size * (0.86 + 0.1 * ease);
    const dWid = wid * 0.96;
    const offset = dLen * 0.52 + size * 0.16 * ease;
    drawSingleRod(ctx, -offset, 0, dLen, dWid, pal, { ...opts, flagellum: opts.flagellum !== false }, c);
    ctx.save();
    ctx.scale(-1, 1);
    drawSingleRod(ctx, -offset, 0, dLen, dWid, pal, { ...opts, flagellum: opts.flagellum !== false }, c);
    ctx.restore();
    ctx.restore();
    return { phase: 'split', leftX: x - offset, rightX: x + offset, y };
  }

  // Elongation + pinching phase (0..0.74)
  const elong = clamp01(t / 0.42);
  const pinchRaw = clamp01((t - 0.22) / 0.52);
  const pinch = 0.5 - 0.5 * Math.cos(pinchRaw * Math.PI);
  const totalLen = size * (1 + 0.62 * elong);
  const halfL = totalLen / 2;
  const waist = r * (1 - 0.88 * pinch);
  const lobeX = halfL - r;

  // Peanut / pinched rod contour path with clear hourglass waist
  const rodPath = () => {
    ctx.beginPath();
    ctx.arc(-lobeX, 0, r, Math.PI * 0.5, Math.PI * 1.5);
    ctx.bezierCurveTo(-lobeX * 0.32, -r, -lobeX * 0.22, -waist, 0, -waist);
    ctx.bezierCurveTo(lobeX * 0.22, -waist, lobeX * 0.32, -r, lobeX, -r);
    ctx.arc(lobeX, 0, r, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.bezierCurveTo(lobeX * 0.32, r, lobeX * 0.22, waist, 0, waist);
    ctx.bezierCurveTo(-lobeX * 0.22, waist, -lobeX * 0.32, r, -lobeX, r);
    ctx.closePath();
  };

  if (opts.glow) focusGlow(ctx, rodPath, opts.glowColor ?? c.accent, 6);

  // Subtle trailing flagellum
  if (opts.flagellum !== false) {
    ctx.beginPath();
    ctx.moveTo(-halfL + 2, 0);
    ctx.quadraticCurveTo(-halfL - size * 0.16, -wid * 0.22, -halfL - size * 0.3, wid * 0.08);
    ctx.strokeStyle = darken(col, 0.42);
    ctx.lineWidth = Math.max(2.4, wid * 0.08);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  cushionPath(ctx, rodPath, { x: -halfL, y: -r, w: totalLen, h: wid }, col, { lw: Math.max(2.2, wid * 0.055), split: 0.62 });

  // Inner membrane contour
  const inset = Math.max(4.5, wid * 0.14);
  const ir = Math.max(4, r - inset);
  const iWaist = Math.max(1.5, waist - inset * 0.8);
  const iLobe = Math.max(2, lobeX);
  ctx.beginPath();
  ctx.arc(-iLobe, 0, ir, Math.PI * 0.5, Math.PI * 1.5);
  ctx.quadraticCurveTo(0, -iWaist, iLobe, -ir);
  ctx.arc(iLobe, 0, ir, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.quadraticCurveTo(0, iWaist, -iLobe, ir);
  ctx.closePath();
  ctx.fillStyle = inner;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.28);
  ctx.lineWidth = Math.max(1.5, wid * 0.03);
  ctx.stroke();

  // Septum ring forming across the middle pinch
  if (pinch > 0.18) {
    ctx.beginPath();
    ctx.moveTo(0, -waist + 2);
    ctx.lineTo(0, waist - 2);
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = darken(col, 0.48);
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Chromosomes & plasmids separating toward the two poles
  const poleShift = lobeX * (0.28 + 0.62 * elong);
  const cRx = ir * 0.62;
  const cRy = ir * 0.56;
  drawChromosomeCoil(ctx, -poleShift, 0, cRx, cRy, pal.chromosome, Math.max(2, wid * 0.052));
  drawChromosomeCoil(ctx, poleShift, 0, cRx, cRy, pal.chromosome, Math.max(2, wid * 0.052));

  const pr = Math.max(4, ir * 0.34);
  if (pCount > 0) {
    drawMiniPlasmid(ctx, -poleShift * 0.55 - ir * 0.25, -ir * 0.26, pr, pal, recomb);
    drawMiniPlasmid(ctx, poleShift * 0.55 + ir * 0.25, ir * 0.22, pr, pal, recomb);
    if (pCount > 1) {
      drawMiniPlasmid(ctx, -poleShift * 0.45, ir * 0.3, pr * 0.88, pal, recomb);
      drawMiniPlasmid(ctx, poleShift * 0.45, -ir * 0.3, pr * 0.88, pal, recomb);
    }
  }
  ctx.restore();
  return { phase: pinch > 0.2 ? 'pinch' : 'elongate', leftX: x - poleShift, rightX: x + poleShift, y };
}

/**
 * Oval budding yeast cell (Saccharomyces) with thick wall, vacuole, nucleus, and budT (0..1).
 * Signature: drawYeast(ctx, x, y, size, opts, c)
 */
export function drawYeast(ctx, x, y, size = 92, opts = {}, c) {
  const pal = bioPalette(c);
  const col = opts.color ?? pal.yeast;
  const inner = pal.yeastInner;
  const budT = clamp01(opts.budT ?? 0);
  const rx = size * 0.5;
  const ry = size * 0.39;

  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);

  // Budding daughter cell sprouting from upper-right shoulder
  if (budT > 0.04) {
    const budScale = 0.22 + 0.42 * clamp01(budT / 0.82);
    const sep = clamp01((budT - 0.78) / 0.22);
    const bx = rx * (0.78 + 0.42 * budScale + 0.22 * sep);
    const by = -ry * (0.44 + 0.28 * budScale + 0.14 * sep);
    const brx = rx * budScale;
    const bry = ry * budScale * 1.05;
    const budPath = () => {
      ctx.beginPath();
      ctx.ellipse(bx, by, brx, bry, -0.35, 0, TAU);
    };
    cushionPath(ctx, budPath, { x: bx - brx, y: by - bry, w: brx * 2, h: bry * 2 }, col, { lw: Math.max(2, size * 0.026) });
    ctx.beginPath();
    ctx.ellipse(bx, by, brx * 0.72, bry * 0.72, -0.35, 0, TAU);
    ctx.fillStyle = inner;
    ctx.fill();
    if (budT > 0.42) {
      cushionDisc(ctx, bx - brx * 0.12, by + bry * 0.08, Math.max(3, brx * 0.28), mix(pal.chromosome, c.s8, 0.35), { lw: 1.5 });
    }
  }

  // Main oval yeast body
  const mainPath = () => {
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  };
  if (opts.glow) focusGlow(ctx, mainPath, opts.glowColor ?? c.gold, 6);
  cushionPath(ctx, mainPath, { x: -rx, y: -ry, w: rx * 2, h: ry * 2 }, col, { lw: Math.max(2.4, size * 0.03) });

  // Inner membrane + cytoplasm
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.78, ry * 0.75, 0, 0, TAU);
  ctx.fillStyle = inner;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.26);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Large glossy vacuole
  const vr = ry * 0.36;
  cushionDisc(ctx, -rx * 0.18, ry * 0.05, vr, lighten(c.glass, pal.day ? 0.45 : 0.16), { shade: 0.12, rim: 0.28, lw: 1.6 });
  // Compact nucleus
  cushionDisc(ctx, rx * 0.26, -ry * 0.12, ry * 0.22, mix(pal.chromosome, c.s8, 0.32), { lw: 1.8 });
  // Bud scar ring on opposite pole
  ctx.beginPath();
  ctx.arc(-rx * 0.88, ry * 0.12, Math.max(3, size * 0.05), -0.9, 0.9);
  ctx.strokeStyle = darken(col, 0.46);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.restore();
  return { x, y, rx, ry };
}

/**
 * Rising CO2 or aeration bubble particles inside a rect, with optional surface foam.
 * Signature: drawBubbles(ctx, rect, t, opts, c)
 * rect: { x, y, w, h }, t: 0..1+ phase. opts: { count = 14, seed = 7, minR = 4, maxR = 11, tint, foam = false }
 */
export function drawBubbles(ctx, rect, t = 0, opts = {}, c) {
  const { x, y, w, h } = rect;
  const count = opts.count ?? 14;
  const minR = opts.minR ?? 4;
  const maxR = opts.maxR ?? 11;
  const rng = mulberry32(opts.seed ?? 17);
  const tint = opts.tint ?? lighten(c.glass, isDay(c) ? 0.55 : 0.24);
  const rim = darken(opts.tint ?? c.water, 0.32);

  ctx.save();
  // Optional frothy surface foam band (for yeast+sugar fermentation)
  if (opts.foam) {
    const fCount = Math.max(6, Math.round(w / 14));
    for (let i = 0; i < fCount; i++) {
      const fx = x + ((i + 0.5) / fCount) * w;
      const fr = 6 + (i % 3) * 2.4;
      const fy = y + 3 + Math.sin(i * 1.9 + t * TAU) * 1.4;
      cushionDisc(ctx, fx, fy, fr, lighten(c.glass, isDay(c) ? 0.82 : 0.35), {
        shade: 0.1, rimCol: alpha(rim, 0.55), lw: 1.6,
      });
    }
  }
  for (let i = 0; i < count; i++) {
    const u0 = rng();
    const phase = rng();
    const spd = 0.7 + rng() * 0.65;
    const baseR = minR + rng() * (maxR - minR);
    const wobAmp = 3 + rng() * 6;
    const wobFreq = 1.5 + rng() * 2;
    const prog = ((t * spd + phase) % 1 + 1) % 1;
    const bx = x + 8 + u0 * Math.max(4, w - 16) + Math.sin(prog * TAU * wobFreq + phase * 6) * wobAmp;
    const by = y + h - prog * Math.max(8, h - 8);
    const br = baseR * (0.65 + 0.45 * prog);
    const fade = prog > 0.88 ? (1 - prog) / 0.12 : prog < 0.08 ? prog / 0.08 : 1;
    ctx.globalAlpha = clamp01(fade) * (opts.alpha ?? 0.9);
    // Translucent glossy bubble
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, TAU);
    ctx.fillStyle = alpha(tint, 0.45);
    ctx.fill();
    ctx.strokeStyle = alpha(rim, 0.75);
    ctx.lineWidth = Math.max(1.5, br * 0.2);
    ctx.stroke();
    // Specular highlight dot top-left
    ctx.beginPath();
    ctx.arc(bx - br * 0.32, by - br * 0.32, Math.max(1.4, br * 0.26), 0, TAU);
    ctx.fillStyle = alpha(lighten(tint, 0.75), 0.92);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Double-stranded DNA with highlighted gene band and animated staggered sticky-end cut (cutT 0..1).
 * Signature: drawDnaStrand(ctx, x, y, size, opts, c)
 * opts: { height, angle = 0, pairs = 12, geneRange = [0.32, 0.68], cutT = 0, excise = false,
 *         overhang = 'match'|'mismatch', mode = 'helix'|'ladder', geneColor, backboneColor, glow }
 */
export function drawDnaStrand(ctx, x, y, size = 220, opts = {}, c) {
  const pal = bioPalette(c);
  const h = opts.height ?? size * 0.26;
  const pairs = opts.pairs ?? 12;
  const geneRange = opts.geneRange ?? [0.3, 0.7];
  const cutT = clamp01(opts.cutT ?? 0);
  const ladder = opts.mode === 'ladder' || cutT > 0.01;
  const geneCol = opts.geneColor ?? pal.gene;
  const backCol = opts.backboneColor ?? mix(c.s5, c.stroke, pal.day ? 0.15 : 0.05);
  const overhang = opts.overhang ?? 'match';
  const basePairCols = [c.s2, c.s3, c.s4, c.s7];

  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);

  if (!ladder) {
    // Rich helical DNA double-strand ribbon (for intact chromosome/gene display)
    const halfW = size / 2;
    const amp = h * 0.46;
    const cycles = opts.cycles ?? 2.2;
    // Base-pair rungs first
    for (let i = 0; i <= pairs; i++) {
      const u = i / pairs;
      const rx = -halfW + u * size;
      const inGene = u >= geneRange[0] && u <= geneRange[1];
      const y1 = Math.sin(u * cycles * TAU) * amp;
      const y2 = -y1;
      const colA = inGene ? geneCol : basePairCols[i % basePairCols.length];
      const colB = inGene ? lighten(geneCol, 0.28) : basePairCols[(i + 2) % basePairCols.length];
      const midY = (y1 + y2) / 2;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(3.5, h * 0.09);
      ctx.beginPath(); ctx.moveTo(rx, y1); ctx.lineTo(rx, midY); ctx.strokeStyle = colA; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(rx, midY); ctx.lineTo(rx, y2); ctx.strokeStyle = colB; ctx.stroke();
    }
    // Two chunky intertwined backbones with darker rim + sheen
    for (const sign of [1, -1]) {
      const traceRange = (uStart, uEnd, col) => {
        ctx.beginPath();
        const steps = 40;
        for (let i = 0; i <= steps; i++) {
          const u = uStart + (uEnd - uStart) * (i / steps);
          const px = -halfW + u * size;
          const py = sign * Math.sin(u * cycles * TAU) * amp;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = darken(col, 0.42);
        ctx.lineWidth = Math.max(7.5, h * 0.17);
        ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(4.5, h * 0.105);
        ctx.stroke();
        ctx.strokeStyle = alpha(lighten(col, 0.48), 0.78);
        ctx.lineWidth = Math.max(1.8, h * 0.035);
        ctx.stroke();
      };
      traceRange(0, 1, backCol);
      if (geneRange) {
        if (opts.glow && sign === 1) {
          focusGlow(ctx, () => {
            ctx.beginPath();
            ctx.moveTo(-halfW + geneRange[0] * size, 0);
            ctx.lineTo(-halfW + geneRange[1] * size, 0);
          }, geneCol, h * 0.5);
        }
        traceRange(geneRange[0], geneRange[1], geneCol);
      }
    }
    ctx.restore();
    return { x, y, w: size, h };
  }

  // Ladder / sticky-end cut mode: shows staggered restriction overhang teeth clearly
  const sep = cutT * size * 0.16;
  const halfH = h * 0.36;
  const barW = Math.max(5.5, h * 0.14);
  const stepX = size / pairs;
  const stagger = stepX * 1.45;
  const drawSeg = (xA, xB, topExtraL, topExtraR, botExtraL, botExtraR, segCol, shiftX, shiftY) => {
    ctx.save();
    ctx.translate(shiftX, shiftY);
    const tL = xA + topExtraL;
    const tR = xB + topExtraR;
    const bL = xA + botExtraL;
    const bR = xB + botExtraR;
    // Rungs inside double-stranded region
    const rStart = Math.max(tL, bL) + stepX * 0.35;
    const rEnd = Math.min(tR, bR) - stepX * 0.35;
    let idx = 0;
    for (let rx = rStart; rx <= rEnd; rx += stepX) {
      const colA = segCol === geneCol ? geneCol : basePairCols[idx % 4];
      ctx.beginPath();
      ctx.moveTo(rx, -halfH);
      ctx.lineTo(rx, halfH);
      ctx.strokeStyle = darken(colA, 0.32);
      ctx.lineWidth = Math.max(4, h * 0.09);
      ctx.stroke();
      ctx.strokeStyle = colA;
      ctx.lineWidth = Math.max(2.6, h * 0.06);
      ctx.stroke();
      idx++;
    }
    // Exposed single-strand sticky-end teeth!
    const drawTeeth = (startX, endX, isTop) => {
      if (endX - startX < stepX * 0.35) return;
      const toothDir = isTop ? 1 : -1;
      const baseY = isTop ? -halfH : halfH;
      const tLen = halfH * 0.72;
      for (let tx = startX + stepX * 0.35; tx <= endX - stepX * 0.2; tx += stepX * 0.65) {
        ctx.beginPath();
        if (overhang === 'mismatch') {
          ctx.moveTo(tx - 4, baseY);
          ctx.lineTo(tx, baseY + toothDir * tLen);
          ctx.lineTo(tx + 4, baseY);
        } else {
          ctx.moveTo(tx, baseY);
          ctx.lineTo(tx, baseY + toothDir * tLen);
        }
        ctx.strokeStyle = darken(segCol, 0.38);
        ctx.lineWidth = Math.max(3.6, h * 0.085);
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = lighten(segCol, 0.16);
        ctx.lineWidth = Math.max(2, h * 0.048);
        ctx.stroke();
      }
    };
    if (tR > bR) drawTeeth(bR, tR, true);
    if (bL < tL) drawTeeth(bL, tL, false);
    if (tL < bL) drawTeeth(tL, bL, true);
    if (bR > tR) drawTeeth(tR, bR, false);

    // Top & bottom backbone bars (cushioned)
    cushionBody(ctx, tL, -halfH - barW / 2, Math.max(6, tR - tL), barW, barW / 2, segCol, { lw: 2 });
    cushionBody(ctx, bL, halfH - barW / 2, Math.max(6, bR - bL), barW, barW / 2, segCol, { lw: 2 });
    ctx.restore();
  };

  const halfW = size / 2;
  if (opts.excise) {
    const g0 = -halfW + geneRange[0] * size;
    const g1 = -halfW + geneRange[1] * size;
    // Left flank, excised center gene with sticky ends, right flank
    drawSeg(-halfW, g0, 0, stagger * 0.5, 0, -stagger * 0.5, backCol, -sep, 0);
    drawSeg(g0, g1, stagger * 0.5, stagger * 0.5, -stagger * 0.5, -stagger * 0.5, geneCol, 0, -sep * 0.55);
    drawSeg(g1, halfW, stagger * 0.5, 0, -stagger * 0.5, 0, backCol, sep, 0);
  } else {
    // Single cut at centre (0) creating matching staggered sticky ends
    drawSeg(-halfW, 0, 0, stagger * 0.6, 0, -stagger * 0.6, geneCol, -sep, 0);
    drawSeg(0, halfW, stagger * 0.6, 0, -stagger * 0.6, 0, backCol, sep, 0);
  }
  ctx.restore();
  return { x, y, w: size + sep * 2, h };
}

/**
 * Circular bacterial plasmid ring with cut -> sticky-end gene insertion -> ligase seal animation.
 * Signature: drawPlasmidRing(ctx, x, y, size, opts, c)
 * size = outer diameter (default 150).
 * opts: { cutT (0..1), insertT (0..1), sealT (0..1), match = true, recombinant = false,
 *         ringColor, geneColor, glow }
 */
export function drawPlasmidRing(ctx, x, y, size = 150, opts = {}, c) {
  const pal = bioPalette(c);
  const recomb = Boolean(opts.recombinant);
  const cutT = recomb ? 1 : clamp01(opts.cutT ?? 0);
  const insertT = recomb ? 1 : clamp01(opts.insertT ?? 0);
  const sealT = recomb ? 1 : clamp01(opts.sealT ?? 0);
  const match = opts.match !== false;
  const ringCol = opts.ringColor ?? pal.plasmid;
  const geneCol = opts.geneColor ?? pal.gene;
  const R = size * 0.43;
  const tubeW = Math.max(10, size * 0.11);

  ctx.save();
  ctx.translate(x, y);

  // Gap centered at top (-PI/2)
  const maxGap = 0.62; // half-angle in radians (~35 deg each side = 70 deg total gap)
  const gapHalf = cutT * maxGap;
  const topA = -Math.PI / 2;

  const drawArcTube = (a0, a1, col, rad, width, glowIt = false) => {
    const pFn = () => {
      ctx.beginPath();
      ctx.arc(0, 0, rad, a0, a1);
    };
    if (glowIt) focusGlow(ctx, pFn, col, width);
    ctx.lineCap = 'butt';
    // Dark rim
    pFn();
    ctx.strokeStyle = darken(col, 0.42);
    ctx.lineWidth = width + 4.4;
    ctx.stroke();
    // Cushion shadow arc (slightly offset down-right)
    ctx.save();
    ctx.translate(1.4, 1.8);
    pFn();
    ctx.strokeStyle = darken(col, 0.22);
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.restore();
    // Base fill
    pFn();
    ctx.strokeStyle = col;
    ctx.lineWidth = width * 0.88;
    ctx.stroke();
    // Inner top-left sheen
    ctx.save();
    ctx.translate(-1, -1.2);
    pFn();
    ctx.strokeStyle = alpha(lighten(col, 0.48), 0.72);
    ctx.lineWidth = Math.max(2, width * 0.24);
    ctx.stroke();
    ctx.restore();
    // Subtle base-pair tick notches
    const span = a1 - a0;
    const ticks = Math.max(4, Math.round((span * rad) / 13));
    ctx.strokeStyle = alpha(darken(col, 0.42), 0.45);
    ctx.lineWidth = 1.6;
    for (let i = 1; i < ticks; i++) {
      const ta = a0 + (i / ticks) * span;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ta) * (rad - width * 0.34), Math.sin(ta) * (rad - width * 0.34));
      ctx.lineTo(Math.cos(ta) * (rad + width * 0.34), Math.sin(ta) * (rad + width * 0.34));
      ctx.stroke();
    }
  };

  if (gapHalf < 0.01) {
    drawArcTube(0, TAU, ringCol, R, tubeW, Boolean(opts.glow));
  } else {
    // Open plasmid arc from right lip around bottom to left lip
    const aStart = topA + gapHalf;
    const aEnd = topA + TAU - gapHalf;
    drawArcTube(aStart, aEnd, ringCol, R, tubeW, Boolean(opts.glow && insertT < 0.5));

    // Sticky-end overhang notches on open plasmid lips (visible before seal completes)
    if (sealT < 0.92) {
      const ovAlpha = 1 - sealT;
      ctx.save();
      ctx.globalAlpha *= ovAlpha;
      const ovAngle = 0.14;
      for (const [edgeA, dirSign] of [[aStart, -1], [aEnd, 1]]) {
        ctx.beginPath();
        ctx.arc(0, 0, R + tubeW * 0.24 * dirSign, edgeA, edgeA + ovAngle * dirSign, dirSign < 0);
        ctx.strokeStyle = darken(ringCol, 0.45);
        ctx.lineWidth = Math.max(4, tubeW * 0.38);
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = lighten(ringCol, 0.2);
        ctx.lineWidth = Math.max(2, tubeW * 0.2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Donor gene arc sliding down into the gap!
    if (insertT > 0.01) {
      const easeIn = insertT * (0.45 + 0.55 * insertT);
      const liftY = match
        ? (1 - easeIn) * (-size * 0.44)
        : -size * 0.26 - Math.sin(insertT * Math.PI) * size * 0.09;
      const tilt = match ? 0 : Math.sin(insertT * Math.PI) * 0.22;
      ctx.save();
      ctx.translate(0, liftY);
      ctx.rotate(tilt);
      const gPad = sealT > 0.85 ? 0 : 0.05 * (1 - sealT);
      drawArcTube(topA - gapHalf + gPad, topA + gapHalf - gPad, geneCol, R, tubeW, Boolean(opts.glow && insertT >= 0.4));
      // Matching sticky-end overhang lips on the donor gene while sliding in
      if (match && sealT < 0.8) {
        ctx.save();
        ctx.globalAlpha *= (1 - sealT);
        for (const [edgeA, dirSign] of [[topA - gapHalf + gPad, 1], [topA + gapHalf - gPad, -1]]) {
          ctx.beginPath();
          ctx.arc(0, 0, R - tubeW * 0.24 * dirSign, edgeA, edgeA - 0.12 * dirSign, dirSign > 0);
          ctx.strokeStyle = darken(geneCol, 0.42);
          ctx.lineWidth = Math.max(4, tubeW * 0.36);
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.strokeStyle = lighten(geneCol, 0.26);
          ctx.lineWidth = Math.max(2, tubeW * 0.18);
          ctx.stroke();
        }
        ctx.restore();
      }
      // Mismatched jagged ends if match === false
      if (!match) {
        ctx.strokeStyle = pal.danger;
        ctx.lineWidth = 2.6;
        for (const sgn of [-1, 1]) {
          const ex = Math.cos(topA + sgn * gapHalf) * R;
          const ey = Math.sin(topA + sgn * gapHalf) * R;
          ctx.beginPath();
          ctx.moveTo(ex - 6, ey - 6); ctx.lineTo(ex + 6, ey + 6);
          ctx.moveTo(ex + 6, ey - 6); ctx.lineTo(ex - 6, ey + 6);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Ligase seal glow pulses at the two splice junctions during sealT
    if (match && sealT > 0.02 && sealT < 0.98) {
      const pulse = Math.sin(sealT * Math.PI);
      for (const jA of [topA - gapHalf, topA + gapHalf]) {
        const jx = Math.cos(jA) * R;
        const jy = Math.sin(jA) * R;
        ctx.beginPath();
        ctx.arc(jx, jy, tubeW * (0.55 + 0.55 * pulse), 0, TAU);
        ctx.fillStyle = alpha(pal.ligase, 0.55 * pulse);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(jx, jy, tubeW * 0.34, 0, TAU);
        ctx.fillStyle = lighten(pal.ligase, 0.35);
        ctx.fill();
      }
    }
  }

  ctx.restore();
  return {
    x, y, r: R,
    leftLip: { x: x + Math.cos(topA - gapHalf) * R, y: y + Math.sin(topA - gapHalf) * R },
    rightLip: { x: x + Math.cos(topA + gapHalf) * R, y: y + Math.sin(topA + gapHalf) * R },
    top: { x, y: y - R },
  };
}

/**
 * Restriction enzyme molecular jaws with recognition notch; clamps shut along cutT (0..1).
 * Signature: drawRestrictionEnzyme(ctx, x, y, size, opts, c)
 */
export function drawRestrictionEnzyme(ctx, x, y, size = 72, opts = {}, c) {
  const pal = bioPalette(c);
  const col = opts.color ?? pal.restriction;
  const cutT = clamp01(opts.cutT ?? 0);
  // Jaw clamps down at cutT = 0.55 while always keeping a crisp visible stepped recognition cleft
  const snap = cutT < 0.6 ? clamp01(cutT / 0.55) : 1 - 0.35 * clamp01((cutT - 0.6) / 0.4);
  const openAng = (1 - snap) * 0.34 + 0.16;
  const r = size * 0.46;

  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);

  if (opts.glow) {
    focusGlow(ctx, () => { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); }, col, 6);
  }

  // Distinct upper & lower stepped molecular jaws hinged at left (-r*0.35, 0)
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.translate(-r * 0.35, 0);
    ctx.rotate(sign * openAng);
    const jawPath = () => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(r * 0.62, sign * r * 0.1);
      // Crisp stepped recognition tooth
      ctx.lineTo(r * 0.78, sign * r * 0.36);
      ctx.lineTo(r * 1.24, sign * r * 0.22);
      ctx.quadraticCurveTo(r * 1.28, sign * r * 0.85, r * 0.45, sign * r * 0.94);
      ctx.quadraticCurveTo(-r * 0.42, sign * r * 0.88, -r * 0.42, 0);
      ctx.closePath();
    };
    cushionPath(ctx, jawPath, { x: -r * 0.5, y: sign > 0 ? 0 : -r, w: r * 1.8, h: r }, col, { lw: 2.4, split: sign > 0 ? 0.5 : 0.68 });
    ctx.restore();
  }
  // Hinge pivot boss
  cushionDisc(ctx, -r * 0.35, 0, r * 0.22, lighten(col, 0.28), { lw: 2 });

  // Cut flash spark right at the recognition cleft when clamped
  if (snap > 0.78) {
    const sp = (snap - 0.78) / 0.22;
    ctx.strokeStyle = alpha(c.gold, 0.9 * sp);
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    const sx = r * 0.72;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + 0.4;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * 3, Math.sin(a) * 3);
      ctx.lineTo(sx + Math.cos(a) * (8 + 5 * sp), Math.sin(a) * (8 + 5 * sp));
      ctx.stroke();
    }
  }
  ctx.restore();
  return { x, y, r };
}

/**
 * DNA Ligase sealing clasp/ring enzyme; arms close smoothly around a DNA nick along sealT (0..1).
 * Signature: drawLigase(ctx, x, y, size, opts, c)
 */
export function drawLigase(ctx, x, y, size = 68, opts = {}, c) {
  const pal = bioPalette(c);
  const col = opts.color ?? pal.ligase;
  const sealT = clamp01(opts.sealT ?? 0.5);
  const r = size * 0.44;
  const gap = (1 - sealT) * 0.46 + 0.08;

  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);

  if (opts.glow || sealT > 0.6) {
    focusGlow(ctx, () => { ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, TAU); }, col, 6);
  }

  // Two curved clasp arms forming a sealing C-ring
  const thick = r * 0.42;
  const drawArm = (a0, a1) => {
    const armPath = () => {
      ctx.beginPath();
      ctx.arc(0, 0, r, a0, a1);
      ctx.arc(0, 0, r - thick, a1, a0, true);
      ctx.closePath();
    };
    cushionPath(ctx, armPath, { x: -r, y: -r, w: r * 2, h: r * 2 }, col, { lw: 2.2 });
  };
  drawArm(gap, Math.PI - 0.12);
  drawArm(Math.PI + 0.12, TAU - gap);

  // Back spine connector & clasp tips
  cushionDisc(ctx, -r + thick * 0.5, 0, thick * 0.58, lighten(col, 0.16), { lw: 2 });
  const tipR = thick * 0.44;
  const midR = r - thick * 0.5;
  cushionDisc(ctx, Math.cos(gap) * midR, Math.sin(gap) * midR, tipR, c.gold, { lw: 1.8 });
  cushionDisc(ctx, Math.cos(-gap) * midR, Math.sin(-gap) * midR, tipR, c.gold, { lw: 1.8 });

  // Sealing bond glow at mouth when closed
  if (sealT > 0.55) {
    const s = (sealT - 0.55) / 0.45;
    ctx.beginPath();
    ctx.arc(midR, 0, tipR * (1.2 + 0.5 * s), 0, TAU);
    ctx.fillStyle = alpha(c.gold, 0.45 * s);
    ctx.fill();
  }
  ctx.restore();
  return { x, y, r };
}

/**
 * Catalytic bio-enzyme (protease / amylase / lipase) with distinct active-site pocket.
 * Animates substrate breakdown without being consumed (workT 0..1) and heat denaturation (unfoldT 0..1).
 * Signature: drawCatalyticEnzyme(ctx, x, y, size, opts, c)
 */
export function drawCatalyticEnzyme(ctx, x, y, size = 84, opts = {}, c) {
  const pal = bioPalette(c);
  const kind = opts.kind ?? 'protease';
  const kindCol = kind === 'amylase' ? pal.amylase : kind === 'lipase' ? pal.lipase : pal.protease;
  const col = opts.color ?? kindCol;
  const workT = clamp01(opts.workT ?? 0);
  const unfoldT = clamp01(opts.unfoldT ?? 0);
  const r = size * 0.44;

  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);

  if (unfoldT > 0.08) {
    // Heat denaturation: ghost of original globular shape + unravelled limp ribbon
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0.4, TAU - 0.4);
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = alpha(darken(col, 0.2), 0.4 * unfoldT);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const spread = 0.5 + 0.75 * unfoldT;
    const ribbonCol = mix(col, c.waste, unfoldT * 0.45);
    ctx.beginPath();
    for (let i = 0; i <= 28; i++) {
      const u = i / 28;
      const px = (u - 0.5) * size * 1.12 * spread;
      const py = Math.sin(u * Math.PI * 3.4 + unfoldT * 2.2) * r * (0.65 - 0.24 * unfoldT)
        + Math.cos(u * Math.PI * 2) * r * 0.25 * unfoldT;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = darken(ribbonCol, 0.42);
    ctx.lineWidth = Math.max(9, size * 0.16 * (1 - 0.35 * unfoldT));
    ctx.stroke();
    ctx.strokeStyle = ribbonCol;
    ctx.lineWidth = Math.max(5.5, size * 0.11 * (1 - 0.35 * unfoldT));
    ctx.stroke();
    ctx.strokeStyle = alpha(lighten(ribbonCol, 0.42), 0.7);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.restore();
    return { x, y, r, denatured: unfoldT > 0.5 };
  }

  // Subtle catalytic squeeze during middle of workT (returns unchanged!)
  const squeeze = workT > 0.3 && workT < 0.7 ? Math.sin(((workT - 0.3) / 0.4) * Math.PI) * 0.08 : 0;
  ctx.scale(1 - squeeze * 0.5, 1 + squeeze);

  // Globular enzyme body with kind-specific active-site pocket on the right
  const bodyPath = () => {
    ctx.beginPath();
    if (kind === 'amylase') {
      // Round concave scoop
      ctx.arc(0, 0, r, 0.52, TAU - 0.52);
      ctx.arc(r * 0.84, 0, r * 0.46, -Math.PI * 0.58, Math.PI * 0.58, true);
    } else if (kind === 'lipase') {
      // Stepped square pocket
      ctx.arc(0, 0, r, 0.48, TAU - 0.48);
      ctx.lineTo(r * 0.22, -r * 0.44);
      ctx.lineTo(r * 0.22, r * 0.44);
    } else {
      // Protease: sharp V-notch pocket
      ctx.arc(0, 0, r, 0.54, TAU - 0.54);
      ctx.lineTo(r * 0.06, 0);
    }
    ctx.closePath();
  };
  if (opts.glow) focusGlow(ctx, bodyPath, col, 6);
  cushionPath(ctx, bodyPath, { x: -r, y: -r, w: r * 2, h: r * 2 }, col, { lw: 2.5 });

  // Matching substrate docking -> cleaving -> drifting away as two small soluble products
  if (opts.showSubstrate) {
    const subCol = kind === 'amylase' ? pal.stainStarch : kind === 'lipase' ? pal.stainFat : pal.stainProtein;
    const dock = clamp01(workT / 0.42);
    const cleave = clamp01((workT - 0.52) / 0.48);
    const baseDist = r * (1.28 - 0.62 * dock);
    const splitSpread = cleave * r * 0.62;
    const fragFade = 1 - 0.35 * cleave;
    ctx.save();
    ctx.globalAlpha *= fragFade;
    for (const sgn of [-1, 1]) {
      const sx = baseDist + cleave * r * 0.55;
      const sy = sgn * (r * 0.16 + splitSpread);
      const sr = r * (0.28 - 0.06 * cleave);
      cushionDisc(ctx, sx, sy, sr, subCol, { lw: 2 });
    }
    // Bond line joining the two substrate halves before cleavage
    if (cleave < 0.15) {
      ctx.beginPath();
      ctx.moveTo(baseDist, -r * 0.14);
      ctx.lineTo(baseDist, r * 0.14);
      ctx.strokeStyle = darken(subCol, 0.45);
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
  return { x, y, r, denatured: false };
}
