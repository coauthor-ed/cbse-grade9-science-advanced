// cropsAndWorld.js - Shared Quill cast for crops, rice, insect gut, cloth stains, oil slick, and Fig 10.9 fermenter.
// Pure canvas helpers taking (ctx, x, y, size, opts, c). Theme tokens only (zero #hex/rgb/rgba literals).
import {
  mix, alpha, lighten, darken, rr, drawShadow, clamp01, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc, cushionPath, focusGlow,
} from './biotechStyle.js';
import { drawBubbles } from './microbesAndDna.js';

function drawLeaf(ctx, x, y, len, wid, angle, col, lw = 2.2) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const pathFn = () => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(len * 0.25, -wid * 0.72, len * 0.72, -wid * 0.56, len, 0);
    ctx.bezierCurveTo(len * 0.72, wid * 0.56, len * 0.25, wid * 0.72, 0, 0);
    ctx.closePath();
  };
  cushionPath(ctx, pathFn, { x: 0, y: -wid * 0.65, w: len, h: wid * 1.3 }, col, { lw });
  // Crisp leaf midrib vein
  ctx.beginPath();
  ctx.moveTo(len * 0.08, 0);
  ctx.lineTo(len * 0.84, 0);
  ctx.strokeStyle = alpha(lighten(col, 0.42), 0.75);
  ctx.lineWidth = Math.max(1.6, wid * 0.08);
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();
}

/**
 * Cotton plant anchored at ground base (x, y) with broad leafy stem and fluffy white cotton bolls.
 * Signature: drawCottonPlant(ctx, x, y, size, opts, c)
 * opts: { damaged = false | 0..1, btGlow = false, sway = 0, bolls = 4 }
 */
export function drawCottonPlant(ctx, x, y, size = 180, opts = {}, c) {
  const pal = bioPalette(c);
  const dmg = typeof opts.damaged === 'number' ? clamp01(opts.damaged) : (opts.damaged ? 1 : 0);
  const sway = opts.sway ?? 0;
  const leafCol = mix(pal.leaf, mix(c.s8, c.waste, 0.5), dmg * 0.55);
  const bollCol = mix(pal.cotton, mix(c.s8, c.waste, 0.45), dmg * 0.75);
  const bollRim = mix(pal.cottonRim, darken(c.s8, 0.35), dmg * 0.6);

  ctx.save();
  ctx.translate(x, y);
  drawShadow(ctx, c, 0, 2, size * 0.28, size * 0.06, 0.85);

  if (opts.btGlow) {
    focusGlow(ctx, () => { ctx.beginPath(); ctx.arc(0, -size * 0.56, size * 0.34, 0, TAU); }, c.good, 10);
  }

  // Sturdy branching main stem
  const topX = sway * size * 0.06;
  const topY = -size * 0.84;
  const drawBranch = (x0, y0, cx1, cy1, x1, y1, w) => {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx1, cy1, x1, y1);
    ctx.lineCap = 'round';
    ctx.strokeStyle = darken(pal.stem, 0.42);
    ctx.lineWidth = w + 3.6;
    ctx.stroke();
    ctx.strokeStyle = pal.stem;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  drawBranch(0, 0, -size * 0.04, -size * 0.4, topX, topY, Math.max(5, size * 0.042));
  drawBranch(-size * 0.02, -size * 0.35, -size * 0.18, -size * 0.44, -size * 0.28 + topX * 0.5, -size * 0.56 + dmg * size * 0.06, Math.max(4, size * 0.028));
  drawBranch(size * 0.01, -size * 0.46, size * 0.16, -size * 0.54, size * 0.28 + topX * 0.6, -size * 0.64 + dmg * size * 0.06, Math.max(4, size * 0.028));
  drawBranch(0, -size * 0.22, size * 0.14, -size * 0.28, size * 0.22 + topX * 0.3, -size * 0.36 + dmg * size * 0.04, Math.max(3.5, size * 0.024));

  // Broad cotton leaves
  const droop = dmg * 0.35;
  drawLeaf(ctx, -size * 0.03, -size * 0.28, size * 0.26, size * 0.16, -2.55 - droop, leafCol);
  drawLeaf(ctx, size * 0.02, -size * 0.24, size * 0.24, size * 0.15, -0.45 + droop, leafCol);
  drawLeaf(ctx, -size * 0.15, -size * 0.48, size * 0.22, size * 0.14, -2.2 - droop, leafCol);
  drawLeaf(ctx, size * 0.15, -size * 0.56, size * 0.22, size * 0.14, -0.75 + droop, leafCol);
  drawLeaf(ctx, topX, -size * 0.72, size * 0.2, size * 0.12, -2.1 - droop, leafCol);

  // Fluffy cotton bolls cradled in green pointed bracts
  const bollSpots = [
    [topX, topY, size * 0.115],
    [-size * 0.28 + topX * 0.5, -size * 0.56 + dmg * size * 0.06, size * 0.105],
    [size * 0.28 + topX * 0.6, -size * 0.64 + dmg * size * 0.06, size * 0.105],
    [size * 0.22 + topX * 0.3, -size * 0.36 + dmg * size * 0.04, size * 0.092],
  ];
  const nBolls = Math.min(opts.bolls ?? 4, bollSpots.length);
  for (let i = 0; i < nBolls; i++) {
    const [bx, by, br] = bollSpots[i];
    // Pointed sepal bracts behind boll
    for (const sgn of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(bx, by + br * 0.65);
      ctx.lineTo(bx + sgn * br * 0.95, by + br * 0.15);
      ctx.lineTo(bx + sgn * br * 0.35, by + br * 0.95);
      ctx.closePath();
      ctx.fillStyle = darken(leafCol, 0.12);
      ctx.fill();
      ctx.strokeStyle = darken(leafCol, 0.45);
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    // 4 fluffy lobes
    const puffs = [[-0.42, 0.06, 0.64], [0.42, 0.06, 0.64], [0, -0.34, 0.68], [0, 0.18, 0.6]];
    for (const [ox, oy, sc] of puffs) {
      cushionDisc(ctx, bx + ox * br, by + oy * br, br * sc, bollCol, {
        shade: 0.14, rimCol: bollRim, lw: 2,
      });
    }
    // Chewed bollworm burrow hole when damaged
    if (dmg > 0.35) {
      ctx.beginPath();
      ctx.arc(bx + br * 0.16, by - br * 0.04, br * 0.24 * dmg, 0, TAU);
      ctx.fillStyle = darken(c.waste, 0.65);
      ctx.fill();
      ctx.strokeStyle = darken(c.s8, 0.5);
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
  ctx.restore();
  return { x, y, topY: y + topY, bolls: nBolls };
}

/**
 * Arching rice plant panicle anchored at ground base (x, y); grains shift white -> golden (goldT 0..1).
 * Signature: drawRicePlant(ctx, x, y, size, opts, c)
 */
export function drawRicePlant(ctx, x, y, size = 180, opts = {}, c) {
  const pal = bioPalette(c);
  const goldT = clamp01(opts.goldT ?? 0);
  const grainCol = mix(pal.riceWhite, pal.riceGold, goldT);
  const sway = opts.sway ?? 0;
  const stems = opts.stems ?? 3;

  ctx.save();
  ctx.translate(x, y);
  drawShadow(ctx, c, 0, 2, size * 0.26, size * 0.055, 0.8);

  // Slender arching grass blades at base
  const blades = [[-0.28, -0.45, -0.18], [0.26, -0.42, 0.16], [-0.14, -0.58, -0.06], [0.16, -0.54, 0.08]];
  for (const [ex, ey, cx] of blades) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(cx * size, ey * size * 0.6, ex * size, ey * size);
    ctx.lineCap = 'round';
    ctx.strokeStyle = darken(pal.leaf, 0.42);
    ctx.lineWidth = Math.max(5.5, size * 0.036);
    ctx.stroke();
    ctx.strokeStyle = pal.leaf;
    ctx.lineWidth = Math.max(3, size * 0.02);
    ctx.stroke();
  }

  // Arching panicle stalks + drooping grain clusters
  const stalkDefs = [
    { dir: -1, h: 0.82, lean: -0.24 },
    { dir: 1, h: 0.9, lean: 0.22 },
    { dir: 1, h: 0.72, lean: 0.36 },
  ];
  for (let s = 0; s < Math.min(stems, stalkDefs.length); s++) {
    const st = stalkDefs[s];
    const leanX = (st.lean + sway * 0.08) * size;
    const tipY = -st.h * size;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(leanX * 0.15, tipY * 0.55, leanX * 0.65, tipY * 1.05, leanX * 1.18, tipY * 0.82);
    ctx.lineCap = 'round';
    ctx.strokeStyle = darken(pal.stem, 0.4);
    ctx.lineWidth = Math.max(4.8, size * 0.03);
    ctx.stroke();
    ctx.strokeStyle = mix(pal.leaf, pal.stem, 0.35);
    ctx.lineWidth = Math.max(2.6, size * 0.017);
    ctx.stroke();

    // Cluster of plump grains along the drooping panicle tip
    for (let g = 0; g < 9; g++) {
      const u = 0.46 + (g / 8) * 0.54;
      const iu = 1 - u;
      const gx = 3 * iu * iu * u * (leanX * 0.15) + 3 * iu * u * u * (leanX * 0.65) + u * u * u * (leanX * 1.18);
      const gy = 3 * iu * iu * u * (tipY * 0.55) + 3 * iu * u * u * (tipY * 1.05) + u * u * u * (tipY * 0.82);
      const side = g % 2 === 0 ? 1 : -1;
      const gAng = side * 0.55 + st.dir * 0.35;
      const grx = Math.max(5.5, size * 0.044);
      const gry = grx * 0.54;
      ctx.save();
      ctx.translate(gx + side * grx * 0.55, gy + grx * 0.25);
      ctx.rotate(gAng);
      const gPath = () => { ctx.beginPath(); ctx.ellipse(0, 0, grx, gry, 0, 0, TAU); };
      cushionPath(ctx, gPath, { x: -grx, y: -gry, w: grx * 2, h: gry * 2 }, grainCol, { lw: 1.6, rim: 0.42 });
      ctx.restore();
    }
  }
  ctx.restore();
  return { x, y, topY: y - size * 0.9 };
}

/**
 * Ceramic bowl heaped with rice grains smoothly transitioning white -> golden beta-carotene (goldT 0..1).
 * Signature: drawRiceBowl(ctx, x, y, size, opts, c)
 */
export function drawRiceBowl(ctx, x, y, size = 150, opts = {}, c) {
  const pal = bioPalette(c);
  const goldT = clamp01(opts.goldT ?? 0);
  const grainCol = mix(pal.riceWhite, pal.riceGold, goldT);
  const bowlCol = opts.bowlColor ?? pal.ceramic;
  const hw = size * 0.48;
  const bh = size * 0.34;
  const rimY = y - bh * 0.12;

  ctx.save();
  drawShadow(ctx, c, x, y + bh * 0.92, hw * 0.72, bh * 0.18, 0.85);

  // Subtle warm steam curls if requested
  if (opts.steamT != null) {
    const st = opts.steamT;
    ctx.strokeStyle = alpha(c.labelMuted, 0.45);
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (const ox of [-hw * 0.32, 0, hw * 0.32]) {
      ctx.beginPath();
      const base = rimY - bh * 0.55;
      ctx.moveTo(x + ox, base);
      ctx.bezierCurveTo(
        x + ox - 8 * Math.sin(st * TAU + ox), base - 14,
        x + ox + 8 * Math.cos(st * TAU + ox), base - 26,
        x + ox, base - 38
      );
      ctx.stroke();
    }
  }

  // Heaped mound of rice behind rim
  const moundPath = () => {
    ctx.beginPath();
    ctx.ellipse(x, rimY + 2, hw * 0.88, bh * 0.72, 0, Math.PI, TAU);
    ctx.closePath();
  };
  cushionPath(ctx, moundPath, { x: x - hw * 0.88, y: rimY - bh * 0.72, w: hw * 1.76, h: bh * 0.76 }, grainCol, { lw: 2.2, rim: 0.38 });

  // Distinct individual plump grains across the mound
  const rng = mulberry32(31);
  for (let i = 0; i < 24; i++) {
    const u = rng() * 2 - 1;
    const v = rng();
    const gx = x + u * hw * 0.74 * Math.sqrt(1 - v * 0.45);
    const gy = rimY - 3 - v * bh * 0.54 * (1 - u * u * 0.55);
    const ang = (rng() - 0.5) * 1.2;
    const grx = Math.max(4.5, size * 0.048);
    const gry = grx * 0.52;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(ang);
    ctx.beginPath();
    ctx.ellipse(0, 0, grx, gry, 0, 0, TAU);
    ctx.fillStyle = i % 3 === 0 ? lighten(grainCol, 0.22) : grainCol;
    ctx.fill();
    ctx.strokeStyle = darken(grainCol, 0.38);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }

  // Bowl foot ring
  cushionBody(ctx, x - hw * 0.36, y + bh * 0.68, hw * 0.72, bh * 0.24, 5, darken(bowlCol, 0.18), { lw: 2.2 });

  // Main ceramic bowl basin
  const basinPath = () => {
    ctx.beginPath();
    ctx.moveTo(x - hw, rimY);
    ctx.bezierCurveTo(x - hw * 0.96, y + bh * 0.72, x - hw * 0.42, y + bh * 0.78, x, y + bh * 0.78);
    ctx.bezierCurveTo(x + hw * 0.42, y + bh * 0.78, x + hw * 0.96, y + bh * 0.72, x + hw, rimY);
    ctx.closePath();
  };
  cushionPath(ctx, basinPath, { x: x - hw, y: rimY, w: hw * 2, h: bh * 0.9 }, bowlCol, { lw: 2.6, split: 0.54 });

  // Thick top rim lip
  cushionBody(ctx, x - hw * 1.03, rimY - 5, hw * 2.06, 12, 6, lighten(bowlCol, 0.16), { lw: 2.2 });
  ctx.restore();
  return { x, y, w: hw * 2, h: bh * 1.6 };
}

/**
 * Segmented bollworm caterpillar (no cartoon human face!). Supports crawlT wave & sickT (0..1).
 * Signature: drawCaterpillar(ctx, x, y, size, opts, c)
 */
export function drawCaterpillar(ctx, x, y, size = 120, opts = {}, c) {
  const pal = bioPalette(c);
  const sickT = clamp01(opts.sickT ?? 0);
  const crawlT = (opts.crawlT ?? 0) * (1 - sickT * 0.92);
  const facing = opts.facing ?? 1;
  const col = mix(pal.caterpillar, c.waste, sickT * 0.45);
  const stripe = mix(pal.caterpillarStripe, darken(c.waste, 0.2), sickT * 0.5);
  const segs = 6;
  const segR = size * 0.12;
  const span = size * 0.72;

  ctx.save();
  ctx.translate(x, y);
  if (opts.angle) ctx.rotate(opts.angle);
  if (facing < 0) ctx.scale(-1, 1);
  if (sickT > 0.35) ctx.rotate(0.28 * sickT);

  // Tail-to-head body segments
  for (let i = 0; i < segs; i++) {
    const u = i / (segs - 1);
    const sx = -span * 0.52 + u * span * (1 - 0.12 * sickT);
    const arch = Math.sin(u * Math.PI) * size * (0.09 * (1 - sickT)) * (0.6 + 0.4 * Math.sin(crawlT * TAU + u * 2));
    const sy = -arch + sickT * segR * 0.3;
    const rad = segR * (0.76 + 0.28 * Math.sin(u * Math.PI * 0.85 + 0.25));
    // Stubby prolegs underneath middle segments
    if (i >= 1 && i <= 4) {
      ctx.beginPath();
      ctx.moveTo(sx - rad * 0.25, sy + rad * 0.75);
      ctx.lineTo(sx - rad * 0.15, sy + rad * 1.18);
      ctx.lineCap = 'round';
      ctx.strokeStyle = darken(col, 0.45);
      ctx.lineWidth = Math.max(3, rad * 0.28);
      ctx.stroke();
    }
    cushionDisc(ctx, sx, sy, rad, col, { lw: 2.2 });
    // Natural dorsal stripe band + tiny spiracle dot
    ctx.beginPath();
    ctx.arc(sx, sy, rad * 0.68, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.strokeStyle = alpha(stripe, 0.72);
    ctx.lineWidth = Math.max(2.2, rad * 0.22);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, sy + rad * 0.22, Math.max(1.5, rad * 0.12), 0, TAU);
    ctx.fillStyle = darken(stripe, 0.35);
    ctx.fill();
  }

  // Chitinous head capsule on right (no cartoon eyes/mouth)
  const hx = span * 0.52 * (1 - 0.12 * sickT) + segR * 0.55;
  const hy = sickT * segR * 0.35;
  const hr = segR * 0.94;
  cushionDisc(ctx, hx, hy, hr, mix(stripe, c.s8, 0.35), { lw: 2.2 });
  // Small antennae & tiny mandibles
  ctx.strokeStyle = darken(stripe, 0.45);
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx + hr * 0.55, hy - hr * 0.45);
  ctx.quadraticCurveTo(hx + hr * 1.1, hy - hr * 0.95, hx + hr * 1.35, hy - hr * 0.7);
  ctx.moveTo(hx + hr * 0.65, hy + hr * 0.42);
  ctx.lineTo(hx + hr * 1.05, hy + hr * 0.58);
  ctx.stroke();

  ctx.restore();
  return { x, y, w: size, h: segR * 2.6 };
}

/**
 * Zoomed insect / mammal gut cross-section (Fig 10.5).
 * actionT (0..1): in alkaline insect gut (acidic=false), Bt crystal dissolves -> binds receptors -> opens pores;
 * in acidic mammal gut (acidic=true), crystals stay intact and pass safely over sealed gut cells.
 * Signature: drawGutCrossSection(ctx, x, y, size, opts, c)
 */
export function drawGutCrossSection(ctx, x, y, size = 220, opts = {}, c) {
  const pal = bioPalette(c);
  const w = size;
  const h = opts.height ?? size * 0.6;
  const actionT = clamp01(opts.actionT ?? 0.5);
  const acidic = Boolean(opts.acidic);
  const x0 = x - w / 2;
  const y0 = y - h / 2;

  ctx.save();
  // Cutaway viewport panel
  rr(ctx, x0, y0, w, h, 14);
  ctx.fillStyle = acidic ? pal.acidic : pal.alkaline;
  ctx.fill();
  ctx.save();
  rr(ctx, x0, y0, w, h, 14);
  ctx.clip();

  // Basement membrane strip at bottom
  const wallY = y0 + h * 0.52;
  const cellH = h * 0.36;
  ctx.fillStyle = darken(pal.gutWall, 0.22);
  ctx.fillRect(x0, wallY + cellH, w, h - (wallY - y0) - cellH);

  // Columnar epithelial cells lining the gut wall
  const nCells = 5;
  const cellW = w / nCells;
  const poreT = acidic ? 0 : clamp01((actionT - 0.52) / 0.48);

  for (let i = 0; i < nCells; i++) {
    const gapL = poreT * (i === 1 || i === 3 ? cellW * 0.22 : 0);
    const gapR = poreT * (i === 0 || i === 2 ? cellW * 0.22 : 0);
    const cx = x0 + i * cellW + gapL + 2;
    const cw = Math.max(8, cellW - gapL - gapR - 4);
    cushionBody(ctx, cx, wallY, cw, cellH, 8, pal.gutWall, { lw: 2, shade: 0.16 });
    // Cell nucleus
    cushionDisc(ctx, cx + cw / 2, wallY + cellH * 0.62, Math.min(cw, cellH) * 0.2, darken(pal.gutWall, 0.34), { lw: 1.5 });

    // Insect-specific Y-shaped gut receptors on top edge (absent in mammal gut!)
    if (!acidic) {
      const rx = cx + cw / 2;
      ctx.beginPath();
      ctx.moveTo(rx, wallY);
      ctx.lineTo(rx, wallY - 9);
      ctx.moveTo(rx - 6, wallY - 14);
      ctx.lineTo(rx, wallY - 9);
      ctx.lineTo(rx + 6, wallY - 14);
      ctx.strokeStyle = darken(pal.gutWall, 0.48);
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
  }

  // Open ruptured pores & lumen contents seeping through insect gut wall
  if (poreT > 0.08) {
    for (const idx of [1, 3]) {
      const px = x0 + idx * cellW;
      const pw = Math.max(8, poreT * cellW * 0.42);
      ctx.fillStyle = darken(c.bgDeep, 0.15);
      rr(ctx, px - pw * 0.5, wallY - 3, pw, cellH + 8, 4);
      ctx.fill();
      ctx.strokeStyle = c.s6;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // Active particles leaking through the open pore into body cavity
      cushionDisc(ctx, px, wallY + cellH * (0.22 + 0.55 * poreT), 4.6, pal.btCrystal, { lw: 1.4 });
      cushionDisc(ctx, px + 2, wallY + cellH * (0.58 + 0.35 * poreT), 3.6, c.s6, { lw: 1.2 });
    }
  }

  // Bt protein crystals in lumen
  if (opts.showCrystals !== false) {
    const spots = [0.22, 0.5, 0.78];
    for (let i = 0; i < spots.length; i++) {
      if (acidic) {
        // Acidic mammal gut: intact solid diamonds drifting harmlessly rightward
        const dx = x0 + (((spots[i] + actionT * 0.45) % 0.92) + 0.04) * w;
        const dy = y0 + h * (0.22 + 0.06 * Math.sin(i * 2 + actionT * 4));
        const dr = Math.max(7, h * 0.085);
        const dPath = () => {
          ctx.beginPath();
          ctx.moveTo(dx, dy - dr);
          ctx.lineTo(dx + dr * 0.8, dy);
          ctx.lineTo(dx, dy + dr);
          ctx.lineTo(dx - dr * 0.8, dy);
          ctx.closePath();
        };
        cushionPath(ctx, dPath, { x: dx - dr, y: dy - dr, w: dr * 2, h: dr * 2 }, pal.btCrystal, { lw: 2 });
      } else {
        // Alkaline insect gut: crystal (0..0.3) -> dissolves to active wedge -> docks on receptor (0.3..0.65)
        const dissolve = clamp01((actionT - 0.18) / 0.26);
        const dock = clamp01((actionT - 0.34) / 0.3);
        const cellIdx = i === 0 ? 1 : i === 1 ? 2 : 3;
        const targetX = x0 + (cellIdx + 0.5) * cellW;
        const cx = mixNum(x0 + spots[i] * w, targetX, dock);
        const cy = mixNum(y0 + h * 0.2, wallY - 14, dock);
        const dr = Math.max(7, h * 0.085);
        if (dissolve < 0.75) {
          ctx.save();
          ctx.globalAlpha *= (1 - dissolve * 0.85);
          const dPath = () => {
            ctx.beginPath();
            ctx.moveTo(cx, cy - dr);
            ctx.lineTo(cx + dr * 0.8, cy);
            ctx.lineTo(cx, cy + dr);
            ctx.lineTo(cx - dr * 0.8, cy);
            ctx.closePath();
          };
          cushionPath(ctx, dPath, { x: cx - dr, y: cy - dr, w: dr * 2, h: dr * 2 }, pal.btCrystal, { lw: 2 });
          ctx.restore();
        }
        if (dissolve > 0.2) {
          // Active toxin wedge docking into Y-receptor
          ctx.save();
          ctx.globalAlpha *= clamp01((dissolve - 0.2) / 0.5);
          const wPath = () => {
            ctx.beginPath();
            ctx.moveTo(cx - dr * 0.75, cy - dr * 0.65);
            ctx.lineTo(cx + dr * 0.75, cy - dr * 0.65);
            ctx.lineTo(cx, cy + dr * 0.65);
            ctx.closePath();
          };
          cushionPath(ctx, wPath, { x: cx - dr, y: cy - dr, w: dr * 2, h: dr * 2 }, c.s6, { lw: 2 });
          ctx.restore();
        }
      }
    }
  }
  ctx.restore();
  // Crisp outer rim of cutaway frame
  rr(ctx, x0, y0, w, h, 14);
  ctx.strokeStyle = darken(acidic ? pal.acidic : pal.alkaline, 0.45);
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
  return { x: x0, y: y0, w, h, wallY };
}

function mixNum(a, b, t) { return a + (b - a) * t; }

/**
 * Woven cloth swatch with protein / starch / fat stain that fractures into shrinking soluble fragments (breakT 0..1).
 * Signature: drawClothSwatch(ctx, x, y, size, opts, c)
 */
export function drawClothSwatch(ctx, x, y, size = 150, opts = {}, c) {
  const pal = bioPalette(c);
  const w = size;
  const h = opts.height ?? size * 0.76;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const kind = opts.stainKind ?? 'protein';
  const stainCol = kind === 'starch' ? pal.stainStarch : kind === 'fat' ? pal.stainFat : pal.stainProtein;
  const breakT = clamp01(opts.breakT ?? 0);

  ctx.save();
  drawShadow(ctx, c, x, y0 + h + 4, w * 0.44, 7, 0.65);
  cushionBody(ctx, x0, y0, w, h, 14, pal.cloth, { lw: 2.5, shade: 0.12 });

  // Woven criss-cross fabric texture clipped inside swatch
  ctx.save();
  rr(ctx, x0 + 3, y0 + 3, w - 6, h - 6, 11);
  ctx.clip();
  const step = Math.max(10, Math.round(w / 12));
  ctx.strokeStyle = alpha(darken(pal.cloth, 0.25), 0.34);
  ctx.lineWidth = 1.6;
  for (let gx = x0 + step; gx < x0 + w; gx += step) {
    ctx.beginPath(); ctx.moveTo(gx, y0); ctx.lineTo(gx, y0 + h); ctx.stroke();
  }
  for (let gy = y0 + step; gy < y0 + h; gy += step) {
    ctx.beginPath(); ctx.moveTo(x0, gy); ctx.lineTo(x0 + w, gy); ctx.stroke();
  }
  // Dashed stitched hem
  rr(ctx, x0 + 8, y0 + 8, w - 16, h - 16, 8);
  ctx.setLineDash([5, 4]);
  ctx.strokeStyle = alpha(darken(pal.cloth, 0.38), 0.55);
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.setLineDash([]);

  // Organic stain blotch breaking into shrinking soluble fragments
  const coreScale = Math.max(0, 1 - breakT * 1.15);
  if (coreScale > 0.04) {
    const sr = Math.min(w, h) * 0.3 * coreScale;
    const blotchPath = () => {
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * TAU;
        const rad = sr * (0.86 + 0.16 * Math.sin(a * 3 + 0.4) + 0.1 * Math.cos(a * 5));
        const px = x + Math.cos(a) * rad * 1.12;
        const py = y + Math.sin(a) * rad * 0.88;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    ctx.save();
    ctx.globalAlpha *= clamp01(1 - breakT * 0.5);
    cushionPath(ctx, blotchPath, { x: x - sr * 1.2, y: y - sr, w: sr * 2.4, h: sr * 2 }, stainCol, { lw: 2, shade: 0.14 });
    ctx.restore();
  }

  // Soluble stain fragments lifting off and shrinking away during breakT
  if (breakT > 0.06 && breakT < 0.98) {
    const fragFade = breakT < 0.7 ? 1 : (0.98 - breakT) / 0.28;
    ctx.save();
    ctx.globalAlpha *= clamp01(fragFade);
    const frags = 8;
    for (let i = 0; i < frags; i++) {
      const a = (i / frags) * TAU + 0.3;
      const dist = Math.min(w, h) * (0.14 + 0.34 * breakT);
      const fx = x + Math.cos(a) * dist * 1.1;
      const fy = y + Math.sin(a) * dist * 0.82 - breakT * 8;
      const fr = Math.max(2.6, Math.min(w, h) * 0.085 * (1 - breakT * 0.62));
      cushionDisc(ctx, fx, fy, fr, stainCol, { lw: 1.5 });
    }
    ctx.restore();
  }
  ctx.restore();
  ctx.restore();
  return { x: x0, y: y0, w, h };
}

/**
 * Water strip with dark oil slick.
 * eatT (0..1): rod microbes digest the slick so oil shrinks away with CO2 bubbles.
 * disperseT (0..1): chemical dispersant breaks slick into lingering suspended oil droplets (oil still present!).
 * Signature: drawOilSlick(ctx, x, y, size, opts, c)
 */
export function drawOilSlick(ctx, x, y, size = 240, opts = {}, c) {
  const pal = bioPalette(c);
  const w = size;
  const h = opts.height ?? size * 0.46;
  const x0 = x - w / 2;
  const y0 = y - h / 2;
  const eatT = clamp01(opts.eatT ?? 0);
  const dispT = clamp01(opts.disperseT ?? 0);
  const waveT = opts.waveT ?? 0;
  const surfY = y0 + h * 0.3;

  ctx.save();
  rr(ctx, x0, y0, w, h, 14);
  ctx.fillStyle = alpha(c.setSkyLow, pal.day ? 0.14 : 0.22);
  ctx.fill();
  ctx.save();
  rr(ctx, x0, y0, w, h, 14);
  ctx.clip();

  // Upper water body + deeper band
  ctx.beginPath();
  ctx.moveTo(x0, y0 + h);
  ctx.lineTo(x0, surfY);
  for (let i = 0; i <= 20; i++) {
    const u = i / 20;
    const wy = surfY + Math.sin(u * TAU * 2 + waveT * TAU) * 3;
    ctx.lineTo(x0 + u * w, wy);
  }
  ctx.lineTo(x0 + w, y0 + h);
  ctx.closePath();
  ctx.fillStyle = pal.water;
  ctx.fill();
  ctx.fillStyle = pal.waterDeep;
  ctx.fillRect(x0, surfY + (h * 0.7) * 0.48, w, h * 0.5);

  // Surface oil slick hugging the wavy water surface (tapered fluid puddle, not a stiff pill)
  const slickFrac = Math.max(0, (1 - eatT * 0.92) * (1 - dispT * 0.78));
  if (slickFrac > 0.04) {
    const sw = w * 0.8 * slickFrac;
    const sh = Math.max(6, h * 0.15 * (0.45 + 0.55 * slickFrac));
    const sx0 = x - sw / 2;
    const slickPath = () => {
      ctx.beginPath();
      ctx.moveTo(sx0, surfY + 1);
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const px = sx0 + u * sw;
        const arch = Math.sin(u * Math.PI);
        const py = surfY - sh * 0.45 * arch + Math.sin(u * TAU * 1.5 + waveT * TAU) * 2;
        ctx.lineTo(px, py);
      }
      for (let i = 14; i >= 0; i--) {
        const u = i / 14;
        const px = sx0 + u * sw;
        const arch = Math.sin(u * Math.PI);
        const py = surfY + sh * 0.62 * arch + Math.sin(u * TAU * 1.5 + waveT * TAU) * 2;
        ctx.lineTo(px, py);
      }
      ctx.closePath();
    };
    cushionPath(ctx, slickPath, { x: sx0, y: surfY - sh * 0.6, w: sw, h: sh * 1.3 }, pal.oil, { lw: 2, shade: 0.25, hiAlpha: 0.3 });
    // Iridescent oil sheen ribbon
    ctx.beginPath();
    ctx.moveTo(sx0 + sw * 0.2, surfY);
    ctx.quadraticCurveTo(x, surfY - sh * 0.28, sx0 + sw * 0.76, surfY + 1);
    ctx.strokeStyle = alpha(pal.oilSheen, 0.68);
    ctx.lineWidth = Math.max(2.2, sh * 0.22);
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Bioremediation mode: tiny rod microbes along slick underside + clean CO2 bubbles rising
  if (opts.microbes || eatT > 0.02) {
    const mCount = 6;
    const activeW = w * 0.66 * Math.max(0.25, 1 - eatT * 0.7);
    for (let i = 0; i < mCount; i++) {
      const u = (i + 0.5) / mCount - 0.5;
      const mx = x + u * activeW;
      const my = surfY + h * 0.14 + Math.sin(i * 2.1 + waveT * TAU) * 3;
      cushionBody(ctx, mx - 8, my - 3.5, 16, 7, 3.5, pal.bacterium, { lw: 1.5, hi: false });
    }
    if (eatT > 0.08) {
      drawBubbles(ctx, { x: x - w * 0.3, y: y0 + 4, w: w * 0.6, h: surfY - y0 + 10 }, eatT + waveT, {
        count: 6, seed: 41, minR: 2.8, maxR: 5.5,
      }, c);
    }
  }

  // Chemical dispersant mode: lingering dark oil droplets suspended throughout water column!
  if (dispT > 0.04) {
    const rng = mulberry32(53);
    const nDrops = 16;
    for (let i = 0; i < nDrops; i++) {
      const ux = rng();
      const depth = rng();
      const dx = x0 + 16 + ux * (w - 32);
      const dy = surfY + 6 + depth * (h * 0.56) * dispT;
      const dr = (3.5 + rng() * 4.5) * (0.5 + 0.5 * dispT);
      cushionDisc(ctx, dx, dy, dr, pal.oil, { lw: 1.4, hiAlpha: 0.45 });
    }
  }

  ctx.restore();
  rr(ctx, x0, y0, w, h, 14);
  ctx.strokeStyle = darken(pal.water, 0.45);
  ctx.lineWidth = 2.6;
  ctx.stroke();
  ctx.restore();
  return { x: x0, y: y0, w, h, surfY };
}

/**
 * Signature Fig 10.9 stainless-steel stirred-tank bioreactor / fermenter.
 * Supports rotating 3-tier impeller (spinAngle radians), rising air bubbles (bubbleT),
 * flowing cooling jacket arrows (coolantT), liquid level, turbidity, highlightPart, and ports.
 * Returns { bounds, parts } anchor map for Focus cues and labels.
 * Signature: drawFermenterTank(ctx, x, y, size, opts, c)
 */
export function drawFermenterTank(ctx, x, y, size = 260, opts = {}, c) {
  const pal = bioPalette(c);
  const h = size;
  const tankW = h * 0.54;
  const tankH = h * 0.64;
  const tankX = x - tankW / 2;
  const tankY = y - tankH * 0.46;
  const spin = opts.spinAngle ?? 0;
  const bubbleT = opts.bubbleT ?? 0;
  const coolantT = opts.coolantT ?? 0;
  const level = clamp01(opts.level ?? 0.72);
  const turb = clamp01(opts.turbidity ?? 0.45);
  const hiPart = opts.highlightPart ?? null;
  const steel = pal.steel;
  const brothBase = opts.brothColor ?? mix(pal.broth, darken(pal.broth, 0.25), turb * 0.6);
  const brothCol = opts.tempHot ? mix(brothBase, pal.warm, 0.38) : brothBase;
  const jacketW = Math.max(10, tankW * 0.11);
  const jacketTop = tankY + tankH * 0.24;
  const jacketH = tankH * 0.62;

  ctx.save();
  drawShadow(ctx, c, x, tankY + tankH + h * 0.12, tankW * 0.56, h * 0.036, 0.85);

  // Support legs
  for (const sgn of [-1, 1]) {
    const lx = x + sgn * tankW * 0.36;
    cushionBody(ctx, lx - 5, tankY + tankH * 0.86, 10, h * 0.18, 4, darken(steel, 0.2), { lw: 2 });
  }

  // Outer double-walled cooling jacket (left & right sleeves wrapping lower vessel)
  const drawJacketGlow = hiPart === 'jacket';
  if (drawJacketGlow) {
    focusGlow(ctx, () => {
      rr(ctx, tankX - jacketW, jacketTop, tankW + jacketW * 2, jacketH, 10);
    }, pal.coolant, 8);
  }
  const coolCol = opts.tempHot ? mix(pal.coolant, pal.warm, 0.35) : pal.coolant;
  cushionBody(ctx, tankX - jacketW, jacketTop, jacketW + 4, jacketH, 7, coolCol, { lw: 2.2, side: true });
  cushionBody(ctx, tankX + tankW - 4, jacketTop, jacketW + 4, jacketH, 7, coolCol, { lw: 2.2, side: true });
  // Jacket inlet (bottom-left) & outlet (top-right) stubs + flowing coolant chevrons
  cushionBody(ctx, tankX - jacketW - 14, jacketTop + jacketH - 18, 16, 10, 4, darken(steel, 0.1), { lw: 2 });
  cushionBody(ctx, tankX + tankW + jacketW - 2, jacketTop + 8, 16, 10, 4, darken(steel, 0.1), { lw: 2 });
  ctx.strokeStyle = pal.day ? darken(coolCol, 0.55) : lighten(coolCol, 0.45);
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [jx, dirUp] of [[tankX - jacketW * 0.5, true], [tankX + tankW + jacketW * 0.5, true]]) {
    for (let k = 0; k < 3; k++) {
      const prog = ((coolantT + k / 3) % 1 + 1) % 1;
      const cy = jacketTop + jacketH - 10 - prog * (jacketH - 20);
      const dy = dirUp ? 4 : -4;
      ctx.beginPath();
      ctx.moveTo(jx - 3.5, cy + dy);
      ctx.lineTo(jx, cy - dy);
      ctx.lineTo(jx + 3.5, cy + dy);
      ctx.stroke();
    }
  }

  // Top & side pipes (Nutrient Inlet, Exhaust, Acid/Base Inlet, Bottom Product Outlet)
  const pipeCol = darken(steel, 0.1);
  // Top-left Nutrient Inlet
  if (hiPart === 'inlet') focusGlow(ctx, () => { rr(ctx, tankX + tankW * 0.14, tankY - 28, 12, 30, 4); }, c.s3, 6);
  cushionBody(ctx, tankX + tankW * 0.16, tankY - 26, 11, 28, 4, pipeCol, { lw: 2, side: true });
  // Top-right Exhaust Outlet
  cushionBody(ctx, tankX + tankW * 0.72, tankY - 24, 10, 26, 4, pipeCol, { lw: 2, side: true });
  // Right upper Acid/Base Inlet
  cushionBody(ctx, tankX + tankW - 2, tankY + tankH * 0.14, 22, 10, 4, pipeCol, { lw: 2 });
  // Bottom Product Harvest Outlet + valve handle
  const outY = tankY + tankH - 2;
  if (hiPart === 'outlet') focusGlow(ctx, () => { rr(ctx, x - 8, outY, 16, 26, 4); }, c.s2, 6);
  cushionBody(ctx, x - 7, outY, 14, 24, 4, pipeCol, { lw: 2, side: true });
  cushionBody(ctx, x - 14, outY + 10, 28, 8, 4, c.s6, { lw: 1.8 });

  // Main stainless domed tank shell
  const tankRad = tankW * 0.24;
  cushionBody(ctx, tankX, tankY, tankW, tankH, tankRad, steel, { lw: 2.8, side: true, split: 0.68 });
  // Bolted top head-plate flange
  cushionBody(ctx, tankX - 4, tankY + tankRad * 0.52, tankW + 8, 10, 5, darken(steel, 0.12), { lw: 2.2 });

  // Cutaway interior chamber showing broth, impeller, sparger & bubbles
  const inPad = Math.max(8, tankW * 0.09);
  const inX = tankX + inPad;
  const inY = tankY + tankRad * 0.75;
  const inW = tankW - inPad * 2;
  const inH = tankH - tankRad * 1.1;
  rr(ctx, inX, inY, inW, inH, tankRad * 0.55);
  ctx.fillStyle = pal.day ? mix(c.bgSurface, steel, 0.35) : darken(c.bgSurface, 0.15);
  ctx.fill();

  ctx.save();
  rr(ctx, inX, inY, inW, inH, tankRad * 0.55);
  ctx.clip();

  // Broth liquid filled to `level`
  const liqH = inH * Math.max(0.08, level);
  const liqY = inY + inH - liqH;
  if (hiPart === 'broth') {
    focusGlow(ctx, () => { ctx.beginPath(); ctx.rect(inX, liqY, inW, liqH); }, brothCol, 8);
  }
  ctx.fillStyle = brothCol;
  ctx.fillRect(inX, liqY, inW, liqH);
  // Deeper bottom shade + lighter surface meniscus
  ctx.fillStyle = darken(brothCol, 0.18);
  ctx.fillRect(inX, liqY + liqH * 0.65, inW, liqH * 0.35);
  ctx.fillStyle = alpha(lighten(brothCol, 0.42), 0.7);
  ctx.fillRect(inX, liqY, inW, 5);

  // Subtle suspended turbidity flecks when dense culture
  if (turb > 0.15) {
    const rng = mulberry32(71);
    ctx.fillStyle = alpha(darken(brothCol, 0.35), turb * 0.48);
    const nDots = Math.round(12 + turb * 20);
    for (let i = 0; i < nDots; i++) {
      const dx = inX + 6 + rng() * (inW - 12);
      const dy = liqY + 8 + rng() * Math.max(4, liqH - 14);
      ctx.beginPath();
      ctx.arc(dx, dy, 1.8 + rng() * 1.6, 0, TAU);
      ctx.fill();
    }
  }

  // Rising air bubbles from bottom sparger (animated via bubbleT)
  if (opts.bubbles !== false) {
    drawBubbles(ctx, { x: inX + 6, y: liqY + 4, w: inW - 12, h: Math.max(12, liqH - 16) }, bubbleT, {
      count: 14, seed: 89, minR: 2.8, maxR: 6.2,
    }, c);
  }

  // Bottom perforated Air Sparger ring + air feed tube
  const spargerY = inY + inH - 12;
  if (hiPart === 'sparger') {
    focusGlow(ctx, () => { rr(ctx, x - inW * 0.34, spargerY - 4, inW * 0.68, 8, 4); }, c.water, 6);
  }
  cushionBody(ctx, x - inW * 0.32, spargerY - 4, inW * 0.64, 8, 4, steel, { lw: 1.8 });
  ctx.fillStyle = darken(steel, 0.55);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.arc(x + i * inW * 0.11, spargerY, 2, 0, TAU);
    ctx.fill();
  }

  // Central rotating shaft + 3 tiers of flat-blade impeller paddles (spinAngle radians!)
  const shaftW = Math.max(6, tankW * 0.052);
  cushionBody(ctx, x - shaftW / 2, inY - 6, shaftW, inH - 18, 2, steel, { lw: 1.8, side: true });
  const tierYs = [inY + inH * 0.32, inY + inH * 0.56, inY + inH * 0.78];
  const maxBladeW = inW * 0.34;
  const bladeH = Math.max(8, h * 0.04);
  for (let tIdx = 0; tIdx < tierYs.length; tIdx++) {
    const ty = tierYs[tIdx];
    const phase = spin + tIdx * 0.7;
    const wA = Math.max(5, Math.abs(Math.cos(phase)) * maxBladeW);
    const wB = Math.max(5, Math.abs(Math.sin(phase)) * maxBladeW * 0.82);
    if (hiPart === 'impeller') {
      focusGlow(ctx, () => { rr(ctx, x - maxBladeW, ty - bladeH / 2, maxBladeW * 2, bladeH, 4); }, c.accent, 6);
    }
    // Back blades
    cushionBody(ctx, x - wB, ty - bladeH * 0.42, wB * 2, bladeH * 0.84, 3, darken(steel, 0.16), { lw: 1.6 });
    // Front blades
    cushionBody(ctx, x - wA, ty - bladeH / 2, wA, bladeH, 3, lighten(steel, 0.1), { lw: 1.8 });
    cushionBody(ctx, x, ty - bladeH / 2, wA, bladeH, 3, steel, { lw: 1.8 });
    // Hub collar
    cushionBody(ctx, x - shaftW * 0.85, ty - bladeH * 0.62, shaftW * 1.7, bladeH * 1.24, 3, darken(steel, 0.2), { lw: 1.8 });
  }
  ctx.restore();

  // Cutaway glass highlight + rim
  rr(ctx, inX, inY, inW, inH, tankRad * 0.55);
  ctx.strokeStyle = darken(steel, 0.44);
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Top external Motor housing driving the central shaft
  const motW = tankW * 0.32;
  const motH = h * 0.13;
  const motX = x - motW / 2;
  const motY = tankY - motH - 2;
  if (hiPart === 'motor') focusGlow(ctx, () => { rr(ctx, motX, motY, motW, motH, 8); }, c.s8, 7);
  cushionBody(ctx, motX, motY, motW, motH, 8, mix(c.s1, steel, 0.42), { lw: 2.4, side: true });
  // Cooling fins on motor housing
  ctx.strokeStyle = darken(steel, 0.45);
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    const fy = motY + (i / 4) * motH;
    ctx.beginPath(); ctx.moveTo(motX + 4, fy); ctx.lineTo(motX + motW - 4, fy); ctx.stroke();
  }

  // Single Fig 10.9 lower-wall Sensor Probe (pH / DO / Temp) angled into broth
  const probeOuterX = tankX + tankW + jacketW + 14;
  const probeOuterY = tankY + tankH * 0.68;
  const probeTipX = tankX + tankW * 0.72;
  const probeTipY = tankY + tankH * 0.76;
  if (hiPart === 'probe') {
    focusGlow(ctx, () => {
      ctx.beginPath(); ctx.moveTo(probeOuterX, probeOuterY); ctx.lineTo(probeTipX, probeTipY);
    }, c.s5, 8);
  }
  ctx.beginPath();
  ctx.moveTo(probeOuterX, probeOuterY);
  ctx.lineTo(probeTipX, probeTipY);
  ctx.lineCap = 'round';
  ctx.strokeStyle = darken(steel, 0.48);
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = lighten(steel, 0.12);
  ctx.lineWidth = 5;
  ctx.stroke();
  // Accent sensor cap & electrode tip
  cushionDisc(ctx, probeOuterX, probeOuterY, 6.5, c.s5, { lw: 2 });
  cushionDisc(ctx, probeTipX, probeTipY, 3.8, c.gold, { lw: 1.5 });

  ctx.restore();
  return {
    bounds: { x: tankX - jacketW, y: motY, w: tankW + jacketW * 2, h: (outY + 24) - motY },
    parts: {
      motor: { x, y: motY + motH / 2 },
      impeller: { x, y: tierYs[1] },
      jacket: { x: tankX - jacketW * 0.5, y: jacketTop + jacketH * 0.5 },
      sparger: { x, y: spargerY },
      probe: { x: probeOuterX, y: probeOuterY },
      inlet: { x: tankX + tankW * 0.2, y: tankY - 22 },
      exhaust: { x: tankX + tankW * 0.76, y: tankY - 20 },
      acidInlet: { x: tankX + tankW + 14, y: tankY + tankH * 0.16 },
      outlet: { x, y: outY + 14 },
      broth: { x: x - inW * 0.2, y: liqY + liqH * 0.35 },
    },
  };
}
