/**
 * ChemLabBench.js — Flagship Illustrated Chemistry & Cell Osmosis Lab Bench (SimScene + SimChemLab).
 *
 * Designed for W=680 × H=520 (BENCH_Y=404) using CoAuthor's real illustrated kit helpers:
 *   1. 'osmosis-tonicity'    -> Illustrated glass tank with an organic multi-layered Plant/Animal cell
 *                               (curved double cellulose wall, plasma membrane, swelling/shrinking central
 *                               vacuole, nucleus + chloroplasts) paired with a live 40-particle
 *                               semi-permeable phospholipid-bilayer membrane cross-section (blue H2O dots
 *                               zipping through pores, 3D amber solute hexagons bouncing off).
 *   2. 'cell-wall-turgor'    -> Organic Animal cell (swelling to lysis) vs Plant cell (turgid against
 *                               double cellulose wall) + live SimChemLab osmometer column.
 *   3. 'tyndall-beam'        -> 3 glass beakers on a wooden lab bench (A: Salt Solution, B: Milk Colloid,
 *                               C: Chalk Suspension) + sleek red laser pointer firing a glowing beam
 *                               (invisible in A, vivid Tyndall cone in B & C) + Microscope Zoom overlay.
 *   4. 'chemical-purity'     -> Bench beakers (Distilled Water vs Fresh Milk) + live Microscope Zoom &
 *                               Laser Test revealing pure single-type particles vs colloidal mixture.
 *   5. 'mass-percent'        -> Glass beaker with dissolving solute crystals + live mass-balance readout
 *                               highlighting Mass % = Solute / (Solute + Solvent) × 100 vs solvent-only trap.
 *   6. 'closed-mass-balance' -> Sealed vs Open Erlenmeyer flask on a digital lab balance with bubbling
 *                               reaction, animated rubber stopper, and trapped vs escaping CO2 gas.
 *   7. 'excess-reactant'     -> Sealed reaction flask + stoichiometry bar for 3 g C + 8 g O2 -> 11 g CO2
 *                               showing leftover unreacted O2 molecules.
 *   8. 'polyatomic-brackets' -> Glowing 3D-shaded molecular clusters comparing Ca(OH)2 (1 Ca + two intact
 *                               O-H groups) vs the wrong CaOH2 single-oxygen trap.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, H, rr, drawBackdrop, drawFloor, drawShadow, pill, alpha, darken, lighten, mix,
  clamp, clamp01, lerp, font, inkOn, Burst, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import { drawOsmometer } from 'simulations/base/kit/SimChemLab.js';
import { emitObservation } from 'simulations/base/SceneWorlds.js';

const BENCH_Y = 404;
const ACTIONS = ['initial-mix', 'add-reagent-or-stress', 'equilibrium-readout'];
const WATER_COUNT = 40;

// ---------------------------------------------------------------------------
// Shared Illustrated Lab Primitives
// ---------------------------------------------------------------------------

function drawLabBeaker(ctx, c, x, y, w, h, {
  fillFrac = 0.72,
  liquidCol = '#38bdf8',
  liquidAlpha = 0.42,
  t = 0,
  label = '',
  milkiness = 0,
  settlingGrains = 0,
  waveAmp = 1.6,
} = {}) {
  ctx.save();
  drawShadow(ctx, c, x + w / 2, y + h + 3, w * 0.48, 6);

  const liqH = Math.max(0, (h - 12) * clamp01(fillFrac));
  const liqY = y + h - 5 - liqH;

  // Back glass body
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = alpha(c.bgSurface, 0.68);
  ctx.fill();

  // Liquid volume with gentle wave meniscus
  if (liqH > 2) {
    ctx.save();
    rr(ctx, x + 3, y + 3, w - 6, h - 6, 8);
    ctx.clip();

    const grad = ctx.createLinearGradient(0, liqY, 0, y + h);
    grad.addColorStop(0, alpha(lighten(liquidCol, 0.25), liquidAlpha));
    grad.addColorStop(1, alpha(darken(liquidCol, 0.12), Math.min(0.92, liquidAlpha + 0.16)));

    ctx.beginPath();
    ctx.moveTo(x + 3, liqY);
    for (let px = 0; px <= w - 6; px += 7) {
      const wy = liqY + Math.sin(t * 2.5 + px * 0.08) * waveAmp;
      ctx.lineTo(x + 3 + px, wy);
    }
    ctx.lineTo(x + w - 3, y + h);
    ctx.lineTo(x + 3, y + h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    if (milkiness > 0) {
      ctx.fillStyle = alpha('#f8fafc', milkiness);
      ctx.fill();
    }

    // Settling chalk grains (suspension)
    if (settlingGrains > 0) {
      for (let i = 0; i < settlingGrains; i++) {
        const isSettled = i < Math.floor(settlingGrains * 0.45);
        const gx = x + 10 + ((i * 29 + (isSettled ? 0 : Math.sin(t * 1.1 + i) * 4)) % Math.max(12, w - 20));
        const gy = isSettled
          ? y + h - 9 - (i % 3) * 3.5
          : liqY + 14 + (((i * 23 + t * 5) % Math.max(18, liqH - 22)));
        ctx.beginPath();
        ctx.arc(gx, gy, isSettled ? 2.8 : 2.3, 0, Math.PI * 2);
        ctx.fillStyle = alpha('#f8fafc', isSettled ? 0.92 : 0.78);
        ctx.fill();
        ctx.strokeStyle = alpha('#94a3b8', 0.6);
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
    }

    // Bright meniscus rim
    ctx.strokeStyle = lighten(liquidCol, 0.42);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x + 6, liqY + 1);
    ctx.lineTo(x + w - 6, liqY + 1);
    ctx.stroke();
    ctx.restore();
  }

  // Outer glass walls + rim
  rr(ctx, x, y, w, h, 10);
  ctx.strokeStyle = darken(c.stroke, 0.24);
  ctx.lineWidth = 2.5;
  ctx.stroke();

  rr(ctx, x - 5, y - 4, w + 10, 8, 4);
  ctx.fillStyle = alpha(c.bgSurface, 0.96);
  ctx.fill();
  ctx.strokeStyle = darken(c.stroke, 0.24);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Graduated tick marks
  ctx.strokeStyle = alpha(c.labelMuted, 0.48);
  ctx.lineWidth = 1.3;
  for (let k = 1; k <= 4; k++) {
    const ty = y + h - 14 - k * ((h - 28) / 4);
    ctx.beginPath();
    ctx.moveTo(x + 8, ty);
    ctx.lineTo(x + (k % 2 === 0 ? 17 : 12), ty);
    ctx.stroke();
  }

  // Specular glass highlight
  ctx.strokeStyle = alpha('#ffffff', 0.72);
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w - 10, y + 16);
  ctx.lineTo(x + w - 10, y + h - 16);
  ctx.stroke();

  if (label) {
    pill(ctx, c, label, x + w / 2, y + h + 16, {
      bg: alpha(c.bgSurface, 0.95),
      ink: c.label,
      size: 10.8,
    });
  }
  ctx.restore();
}

function drawSoluteHexagon(ctx, x, y, r, col) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 6;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.12, x, y, r);
  g.addColorStop(0, lighten(col, 0.52));
  g.addColorStop(1, col);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.36);
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
}

function drawSphere3D(ctx, x, y, r, col, label = '', labelCol = '#ffffff', fontSize = 12) {
  ctx.save();
  const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.12, x, y, r);
  g.addColorStop(0, lighten(col, 0.55));
  g.addColorStop(0.65, col);
  g.addColorStop(1, darken(col, 0.35));
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.42);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Specular highlight dot
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.34, r * 0.22, r * 0.14, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = alpha('#ffffff', 0.68);
  ctx.fill();

  if (label) {
    ctx.font = font(fontSize, 900);
    ctx.fillStyle = labelCol;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y + 1);
  }
  ctx.restore();
}

function drawOrganicPlantCell(ctx, cx, cy, {
  wallW = 126,
  wallH = 108,
  turgorFrac = 0.55, // 0 = plasmolyzed, 0.5 = isotonic, 1 = turgid
  t = 0,
} = {}) {
  ctx.save();
  // Outer cellulose wall (rich double-layered organic rounded shape)
  rr(ctx, cx - wallW / 2, cy - wallH / 2, wallW, wallH, 22);
  ctx.fillStyle = alpha('#15803d', 0.18);
  ctx.fill();
  ctx.strokeStyle = '#14532d';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Inner wall bevel
  rr(ctx, cx - wallW / 2 + 4, cy - wallH / 2 + 4, wallW - 8, wallH - 8, 18);
  ctx.fillStyle = alpha('#dcfce7', 0.28);
  ctx.fill();
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Flexible plasma membrane (pulls away cleanly in hypertonic = plasmolysis!)
  const pW = lerp(wallW * 0.56, wallW - 14, clamp01(turgorFrac));
  const pH = lerp(wallH * 0.54, wallH - 14, clamp01(turgorFrac));
  const indent = (1 - clamp01(turgorFrac)) * 7;

  ctx.beginPath();
  const pts = 48;
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const ca = Math.cos(a), sa = Math.sin(a);
    // Superellipse for organic rounded-square protoplast
    const sx = Math.sign(ca) * Math.pow(Math.abs(ca), 0.78);
    const sy = Math.sign(sa) * Math.pow(Math.abs(sa), 0.78);
    const pinch = indent * Math.sin(a * 4) * 0.45;
    const px = cx + sx * (pW / 2 - pinch);
    const py = cy + sy * (pH / 2 - pinch);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const cytoGrad = ctx.createRadialGradient(cx - 8, cy - 8, 6, cx, cy, pW * 0.6);
  cytoGrad.addColorStop(0, turgorFrac < 0.25 ? alpha('#fef08a', 0.88) : alpha('#dcfce7', 0.92));
  cytoGrad.addColorStop(1, turgorFrac < 0.25 ? alpha('#fde047', 0.82) : alpha('#86efac', 0.84));
  ctx.fillStyle = cytoGrad;
  ctx.fill();
  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Large translucent blue central vacuole (swells taut vs shrinks!)
  const vW = pW * lerp(0.32, 0.70, clamp01(turgorFrac));
  const vH = pH * lerp(0.30, 0.66, clamp01(turgorFrac));
  const vx = cx + pW * 0.08;
  const vy = cy + pH * 0.03;
  ctx.beginPath();
  ctx.ellipse(vx, vy, vW / 2, vH / 2, -0.1, 0, Math.PI * 2);
  const vGrad = ctx.createRadialGradient(vx - vW * 0.16, vy - vH * 0.16, 2, vx, vy, Math.max(vW, vH) * 0.55);
  vGrad.addColorStop(0, alpha('#bae6fd', 0.88));
  vGrad.addColorStop(1, alpha('#0284c7', 0.56));
  ctx.fillStyle = vGrad;
  ctx.fill();
  ctx.strokeStyle = '#0369a1';
  ctx.lineWidth = 1.7;
  ctx.stroke();

  // Vacuole glossy highlight
  ctx.beginPath();
  ctx.ellipse(vx - vW * 0.18, vy - vH * 0.18, vW * 0.14, vH * 0.09, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = alpha('#ffffff', 0.65);
  ctx.fill();

  // Nucleus + nucleolus
  const nx = cx - pW * 0.27;
  const ny = cy - pH * 0.16;
  ctx.beginPath();
  ctx.arc(nx, ny, 9.5, 0, Math.PI * 2);
  const nGrad = ctx.createRadialGradient(nx - 2.5, ny - 2.5, 1.5, nx, ny, 9.5);
  nGrad.addColorStop(0, '#c084fc');
  nGrad.addColorStop(1, '#7e22ce');
  ctx.fillStyle = nGrad;
  ctx.fill();
  ctx.strokeStyle = '#581c87';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(nx + 1.5, ny - 1, 2.8, 0, Math.PI * 2);
  ctx.fillStyle = '#3b0764';
  ctx.fill();

  // Green oval chloroplasts nestled in cytoplasm perimeter
  const chloroOffsets = [
    [-0.24, 0.26, 0.3],
    [0.04, -0.34, -0.2],
    [0.32, -0.22, 0.6],
    [0.28, 0.26, -0.4],
    [-0.08, 0.33, 0.1],
  ];
  for (let i = 0; i < chloroOffsets.length; i++) {
    const [fx, fy, rot] = chloroOffsets[i];
    const chx = cx + fx * pW + Math.sin(t * 1.4 + i) * 1.1;
    const chy = cy + fy * pH + Math.cos(t * 1.2 + i) * 1.1;
    ctx.save();
    ctx.translate(chx, chy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#16a34a';
    ctx.fill();
    ctx.strokeStyle = '#14532d';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.strokeStyle = '#86efac';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(-3.2, 0);
    ctx.lineTo(3.2, 0);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawOrganicAnimalCell(ctx, cx, cy, {
  baseR = 46,
  scale = 1.0,
  crenated = false,
  burst = false,
  t = 0,
} = {}) {
  ctx.save();
  const rad = baseR * scale;
  const lobes = crenated ? 12 : 0;

  ctx.beginPath();
  for (let i = 0; i <= 64; i++) {
    const ang = (i / 64) * Math.PI * 2;
    const wobble = lobes > 0
      ? Math.sin(ang * lobes + t * 0.4) * 4.2
      : Math.sin(ang * 3 + t * 1.2) * (burst ? 3.2 : 1.1);
    const rr0 = rad + wobble;
    const px = cx + Math.cos(ang) * rr0;
    const py = cy + Math.sin(ang) * rr0;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  const grad = ctx.createRadialGradient(cx - rad * 0.25, cy - rad * 0.25, 4, cx, cy, rad);
  grad.addColorStop(0, burst ? alpha('#fecdd3', 0.45) : alpha('#fce7f3', 0.92));
  grad.addColorStop(1, burst ? alpha('#f43f5e', 0.22) : alpha('#f472b6', 0.72));
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = burst ? '#e11d48' : '#be185d';
  ctx.lineWidth = 3;
  if (burst) ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle inner lipid membrane ring
  if (!burst) {
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.86, 0, Math.PI * 2);
    ctx.strokeStyle = alpha('#f9a8d4', 0.65);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Nucleus + nucleolus
  const nx = cx - rad * 0.2;
  const ny = cy - rad * 0.12;
  ctx.beginPath();
  ctx.arc(nx, ny, Math.min(12.5, rad * 0.28), 0, Math.PI * 2);
  const nGrad = ctx.createRadialGradient(nx - 3, ny - 3, 1.5, nx, ny, 12);
  nGrad.addColorStop(0, '#c084fc');
  nGrad.addColorStop(1, '#7e22ce');
  ctx.fillStyle = nGrad;
  ctx.fill();
  ctx.strokeStyle = '#581c87';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Tiny pink/orange mitochondria ovals
  const orgs = [[0.26, 0.18, 0.5], [0.18, -0.28, -0.4], [-0.15, 0.30, 0.2]];
  for (const [fx, fy, rot] of orgs) {
    ctx.save();
    ctx.translate(cx + fx * rad, cy + fy * rad);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 2.7, 0, 0, Math.PI * 2);
    ctx.fillStyle = alpha('#fb923c', burst ? 0.45 : 0.85);
    ctx.fill();
    ctx.strokeStyle = '#c2410c';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  // Lysis spray droplets if burst
  if (burst) {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const dist = rad + 6 + ((t * 18 + i * 7) % 16);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = alpha('#f43f5e', 0.72);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawErlenmeyerFlask(ctx, c, cx, bottomY, {
  neckW = 34,
  baseW = 144,
  bodyH = 148,
  fillFrac = 0.48,
  liquidCol = '#38bdf8',
  bubbling = true,
  sealed = true,
  corkT = 1,
  gasCol = '#ef4444',
  gasParticles = [],
  t = 0,
} = {}) {
  ctx.save();
  const neckY = bottomY - bodyH;
  const shoulderY = neckY + 34;

  const traceFlask = () => {
    ctx.beginPath();
    ctx.moveTo(cx - neckW / 2, neckY);
    ctx.lineTo(cx - neckW / 2, shoulderY);
    ctx.lineTo(cx - baseW / 2, bottomY - 12);
    ctx.quadraticCurveTo(cx - baseW / 2 - 2, bottomY, cx - baseW / 2 + 12, bottomY);
    ctx.lineTo(cx + baseW / 2 - 12, bottomY);
    ctx.quadraticCurveTo(cx + baseW / 2 + 2, bottomY, cx + baseW / 2, bottomY - 12);
    ctx.lineTo(cx + neckW / 2, shoulderY);
    ctx.lineTo(cx + neckW / 2, neckY);
    ctx.closePath();
  };

  // Subtle back glass fill
  traceFlask();
  ctx.fillStyle = alpha(c.bgSurface, 0.72);
  ctx.fill();

  // Clip interior for liquid, bubbles, and trapped gas particles
  ctx.save();
  traceFlask();
  ctx.clip();

  const liqH = (bodyH - 36) * clamp01(fillFrac);
  const liqY = bottomY - liqH;
  const grad = ctx.createLinearGradient(0, liqY, 0, bottomY);
  grad.addColorStop(0, alpha(lighten(liquidCol, 0.2), 0.56));
  grad.addColorStop(1, alpha(darken(liquidCol, 0.14), 0.78));

  ctx.beginPath();
  ctx.moveTo(cx - baseW / 2 - 6, liqY);
  for (let dx = -baseW / 2; dx <= baseW / 2; dx += 8) {
    const wy = liqY + Math.sin(t * 3.4 + dx * 0.1) * (bubbling ? 2.2 : 1.0);
    ctx.lineTo(cx + dx, wy);
  }
  ctx.lineTo(cx + baseW / 2 + 6, bottomY + 4);
  ctx.lineTo(cx - baseW / 2 - 6, bottomY + 4);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  // Rising fizz bubbles in liquid
  if (bubbling) {
    for (let i = 0; i < 10; i++) {
      const ph = (t * (0.7 + (i % 3) * 0.25) + i * 0.23) % 1;
      const bx = cx + ((i * 23) % 86) - 43 + Math.sin(t * 3 + i) * 3;
      const by = bottomY - 8 - ph * (liqH - 8);
      ctx.beginPath();
      ctx.arc(bx, by, 2.2 + (i % 3) * 1.1, 0, Math.PI * 2);
      ctx.fillStyle = alpha('#ffffff', 0.7);
      ctx.fill();
      ctx.strokeStyle = alpha('#ffffff', 0.92);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Trapped gas particles swirling in headspace when sealed
  if (sealed) {
    for (let i = 0; i < gasParticles.length; i++) {
      const gp = gasParticles[i];
      const gx = cx + (gp.u - 0.5) * 68;
      const gy = shoulderY + 12 + gp.v * Math.max(20, liqY - shoulderY - 18);
      ctx.beginPath();
      ctx.arc(gx, gy, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = alpha(gasCol, 0.85);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gx - 1, gy - 1, 1.1, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
  }
  ctx.restore();

  // Crisp glass outline + lip
  traceFlask();
  ctx.strokeStyle = darken(c.stroke, 0.26);
  ctx.lineWidth = 2.8;
  ctx.stroke();

  rr(ctx, cx - neckW / 2 - 4, neckY - 3, neckW + 8, 7, 3.5);
  ctx.fillStyle = alpha(c.bgSurface, 0.96);
  ctx.fill();
  ctx.strokeStyle = darken(c.stroke, 0.26);
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glass specular streak
  ctx.strokeStyle = alpha('#ffffff', 0.75);
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx + neckW / 2 + 6, shoulderY + 14);
  ctx.lineTo(cx + baseW / 2 - 14, bottomY - 18);
  ctx.stroke();

  // Rubber stopper (trapezoid animating cleanly into neck)
  const corkY = lerp(neckY - 62, neckY - 14, corkT);
  ctx.beginPath();
  ctx.moveTo(cx - neckW / 2 - 3, corkY);
  ctx.lineTo(cx + neckW / 2 + 3, corkY);
  ctx.lineTo(cx + neckW / 2 - 2, corkY + 24);
  ctx.lineTo(cx - neckW / 2 + 2, corkY + 24);
  ctx.closePath();
  ctx.fillStyle = '#92400e';
  ctx.fill();
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Escaping gas stream when open
  if (!sealed) {
    for (let i = 0; i < 9; i++) {
      const ph = (t * 0.85 + i * 0.14) % 1;
      const gx = cx + Math.sin(ph * 7 + i * 1.4) * (10 + ph * 20);
      const gy = neckY - 8 - ph * 74;
      ctx.beginPath();
      ctx.arc(gx, gy, 3.5 + ph * 3.5, 0, Math.PI * 2);
      ctx.fillStyle = alpha(gasCol, (1 - ph) * 0.72);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Main ChemLabBench Scene
// ---------------------------------------------------------------------------

export class ChemLabBench extends SimScene {
  static WORKBENCH_PRESETS = {
    explore: { label: 'explore' },
    compare: { label: 'compare' },
    'chemical-purity': { label: 'chemical-purity' },
    'mass-percent': { label: 'mass-percent' },
    'tyndall-beam': { label: 'tyndall-beam' },
    'closed-mass-balance': { label: 'closed-mass-balance' },
    'excess-reactant': { label: 'excess-reactant' },
    'polyatomic-brackets': { label: 'polyatomic-brackets' },
    'osmosis-tonicity': { label: 'osmosis-tonicity' },
    'cell-wall-turgor': { label: 'cell-wall-turgor' },
  };
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static DRAGGABLE = true;
  static ARIA_LABEL = 'Interactive chemistry and cell osmosis lab bench with living plant and animal cells, 40-particle semi-permeable membrane cross-section, 3-beaker Tyndall laser bench, dissolving mass-percent beaker, sealed conservation balance flask, and 3D polyatomic ion clusters.';
  static CONTROLS = [
    {
      type: 'segmented',
      id: 'labAction',
      label: 'Lab Step',
      value: 'initial-mix',
      options: [
        { value: 'initial-mix', label: 'Initial Setup' },
        { value: 'add-reagent-or-stress', label: 'Apply Stress' },
        { value: 'equilibrium-readout', label: 'Equilibrium' },
      ],
    },
  ];

  enter() {
    this._rng = mulberry32(42);
    this._s = {
      scenarioMode: 'osmosis-tonicity',
      labAction: 'initial-mix',
      hideObsText: false,
      // Osmosis state
      bath: 'hypertonic', // 'hypotonic' | 'isotonic' | 'hypertonic'
      cellType: 'plant',  // 'plant' | 'animal'
      cellScale: 0.78,
      // Cell wall turgor
      waterIn: 0.78,
      // Tyndall & purity
      laserOn: true,
      microscopeZoom: false,
      sizeFrac: 0.72,
      // Mass balance & excess reactant
      sealed: true,
      corkT: 1,
      extraO2: 12,
      // Polyatomic brackets
      bracketsOn: true,
      // Purity zoom
      zoomFrac: 0.72,
      // Mass percent
      soluteG: 10,
      solventG: 90,
      t: 0,
      burst: null,
    };
    this._initParticles();
    this._hitZones = [];
    this._dragging = null;
    this.animateFor(5000);
  }

  _initParticles() {
    const r = this._rng || mulberry32(42);
    // 40 live H2O molecules for the semi-permeable membrane cross-section
    this._waterPts = [];
    for (let i = 0; i < WATER_COUNT; i++) {
      const side = i < WATER_COUNT / 2 ? 0 : 1; // 0 = Inside Cell, 1 = Outside Bath
      this._waterPts.push({
        side,
        u: 0.08 + r() * 0.84,
        v: 0.08 + r() * 0.84,
        vx: (r() - 0.5) * 0.65,
        vy: (r() - 0.5) * 0.65,
        flash: 0,
      });
    }
    // Solute hexagons (left: 6 fixed inside cell; right: up to 14 outside)
    this._soluteIn = [];
    for (let i = 0; i < 6; i++) {
      this._soluteIn.push({
        u: 0.16 + ((i * 0.31) % 0.68),
        v: 0.16 + ((i * 0.27) % 0.68),
        vx: (r() - 0.5) * 0.24,
        vy: (r() - 0.5) * 0.24,
      });
    }
    this._soluteOut = [];
    for (let i = 0; i < 14; i++) {
      this._soluteOut.push({
        u: 0.16 + ((i * 0.29) % 0.68),
        v: 0.14 + ((i * 0.33) % 0.72),
        vx: (r() - 0.5) * 0.26,
        vy: (r() - 0.5) * 0.26,
      });
    }
    // Trapped gas particles for Erlenmeyer flask
    this._gasPts = [];
    for (let i = 0; i < 14; i++) {
      this._gasPts.push({
        u: 0.15 + r() * 0.7,
        v: 0.15 + r() * 0.7,
        vx: (r() - 0.5) * 0.9,
        vy: (r() - 0.5) * 0.9,
      });
    }
  }

  getControlValue(id) {
    if (id === 'labAction') return this._s?.labAction ?? 'initial-mix';
    return undefined;
  }

  applyPreset(presetId, preset) {
    if (!this._s) this.enter();
    const p = preset && typeof preset.params === 'object' ? preset.params : (preset || {});
    const known = new Set([
      'osmosis-tonicity', 'cell-wall-turgor', 'tyndall-beam',
      'closed-mass-balance', 'polyatomic-brackets', 'chemical-purity',
      'mass-percent', 'excess-reactant',
    ]);
    let mode = p.scenarioMode || (known.has(presetId) ? presetId : 'osmosis-tonicity');
    if (!known.has(mode)) mode = 'osmosis-tonicity';
    this._s.scenarioMode = mode;
    this._s.labAction = ACTIONS.includes(p.labAction) ? p.labAction : 'initial-mix';
    this._s.hideObsText = Boolean(p.hideObsText ?? p.hideSpoilers ?? false);

    if (typeof p.extSolute === 'number') {
      this._s.bath = p.extSolute > 0.55 ? 'hypertonic' : p.extSolute < 0.42 ? 'hypotonic' : 'isotonic';
    } else if (typeof p.bath === 'string') {
      this._s.bath = p.bath;
    } else {
      this._s.bath = 'hypertonic';
    }
    this._s.cellScale = this._s.bath === 'hypotonic' ? 1.18 : this._s.bath === 'isotonic' ? 1.0 : 0.76;
    if (typeof p.waterIn === 'number') this._s.waterIn = clamp(p.waterIn, 0.1, 1.0);
    if (typeof p.sizeFrac === 'number') this._s.sizeFrac = clamp(p.sizeFrac, 0.05, 0.95);
    if (typeof p.laserOn === 'boolean') this._s.laserOn = p.laserOn;
    else this._s.laserOn = true;
    this._s.microscopeZoom = Boolean(p.microscopeZoom || false);

    if (typeof p.corkFrac === 'number') {
      this._s.sealed = p.corkFrac > 0.5;
      this._s.corkT = this._s.sealed ? 1 : 0;
    } else if (typeof p.sealed === 'boolean') {
      this._s.sealed = p.sealed;
      this._s.corkT = this._s.sealed ? 1 : 0;
    } else {
      this._s.sealed = mode === 'closed-mass-balance' ? false : true;
      this._s.corkT = this._s.sealed ? 1 : 0;
    }
    if (typeof p.bracketOn === 'number') this._s.bracketsOn = p.bracketOn > 0.5;
    if (typeof p.zoomFrac === 'number') this._s.zoomFrac = clamp(p.zoomFrac, 0.1, 1.0);
    if (typeof p.soluteG === 'number') this._s.soluteG = clamp(p.soluteG, 5, 50);
    if (typeof p.solventG === 'number') this._s.solventG = clamp(p.solventG, 40, 140);
    if (typeof p.extraO2 === 'number') this._s.extraO2 = clamp(p.extraO2, 0, 42);
    this._s.burst = null;
    this.animateFor(6000);
  }

  onControlChange(id, value) {
    if (!this._s) this.enter();
    if (id === 'labAction' && ACTIONS.includes(value)) {
      this._s.labAction = value;
      const m = this._s.scenarioMode;
      if (m === 'osmosis-tonicity') {
        if (value === 'initial-mix') this._s.bath = 'isotonic';
        else if (value === 'add-reagent-or-stress') this._s.bath = 'hypertonic';
        else {
          this._s.bath = 'hypotonic';
          this._triggerCelebration(165, 240);
        }
      } else if (m === 'tyndall-beam') {
        if (value === 'initial-mix') {
          this._s.laserOn = false;
          this._s.microscopeZoom = false;
        } else if (value === 'add-reagent-or-stress') {
          this._s.laserOn = true;
          this._s.microscopeZoom = false;
        } else {
          this._s.laserOn = true;
          this._s.microscopeZoom = true;
        }
      } else if (m === 'chemical-purity') {
        this._s.laserOn = value !== 'initial-mix';
        this._s.microscopeZoom = value === 'equilibrium-readout';
      } else if (m === 'closed-mass-balance') {
        this._s.sealed = value !== 'initial-mix';
      } else if (m === 'polyatomic-brackets') {
        this._s.bracketsOn = value !== 'initial-mix';
      } else if (m === 'cell-wall-turgor') {
        this._s.waterIn = value === 'initial-mix' ? 0.35 : 0.92;
      } else if (m === 'mass-percent') {
        this._s.soluteG = value === 'initial-mix' ? 10 : value === 'add-reagent-or-stress' ? 25 : 40;
      } else if (m === 'excess-reactant') {
        this._s.extraO2 = value === 'initial-mix' ? 0 : value === 'add-reagent-or-stress' ? 16 : 32;
      }
      this.animateFor(8000);
      if (!this._applyingEpisodeState) {
        emitObservation(this, { control: id, value, source: 'learner' });
      }
    }
  }

  _triggerCelebration(x, y) {
    try {
      this._s.burst = new Burst(x, y, { n: 16 });
    } catch {
      this._s.burst = null;
    }
  }

  update(dt) {
    if (!this._s) return;
    const d = Math.min(0.05, dt || 0.016);
    this._s.t += d;

    if (this._s.burst) {
      this._s.burst.update(d);
      if (this._s.burst.done) this._s.burst = null;
    }

    const targetScale = this._s.bath === 'hypotonic' ? 1.18 : this._s.bath === 'isotonic' ? 1.0 : 0.76;
    if (Math.abs(this._s.cellScale - targetScale) > 0.004) {
      this._s.cellScale += (targetScale - this._s.cellScale) * Math.min(1, d * 5.5);
    } else {
      this._s.cellScale = targetScale;
    }

    const targetCork = this._s.sealed ? 1 : 0;
    if (Math.abs(this._s.corkT - targetCork) > 0.005) {
      this._s.corkT += (targetCork - this._s.corkT) * Math.min(1, d * 7);
    } else {
      this._s.corkT = targetCork;
    }

    // Update 40-particle semi-permeable membrane physics
    if (this._s.scenarioMode === 'osmosis-tonicity' && this._waterPts) {
      const bath = this._s.bath;
      // Bias drift toward higher solute side across selective membrane pores
      const bias = bath === 'hypotonic' ? -0.45 : bath === 'hypertonic' ? 0.45 : 0;
      const poreVs = [0.22, 0.50, 0.78];

      for (const w of this._waterPts) {
        w.u += (w.vx + bias) * d;
        w.v += w.vy * d;
        if (w.v < 0.06) { w.v = 0.06; w.vy = Math.abs(w.vy); }
        if (w.v > 0.94) { w.v = 0.94; w.vy = -Math.abs(w.vy); }

        // Crossing the central membrane through one of the 3 pores
        const nearPore = poreVs.some((pv) => Math.abs(w.v - pv) < 0.11);
        if (w.side === 0 && w.u > 0.97) {
          if (nearPore && (bath !== 'hypotonic' || Math.abs(w.vx) > 0.2)) {
            w.side = 1;
            w.u = 0.04;
            w.flash = 0.55;
          } else {
            w.u = 0.96;
            w.vx = -Math.abs(w.vx) - 0.12;
          }
        } else if (w.side === 1 && w.u < 0.03) {
          if (nearPore && (bath !== 'hypertonic' || Math.abs(w.vx) > 0.2)) {
            w.side = 0;
            w.u = 0.96;
            w.flash = 0.55;
          } else {
            w.u = 0.04;
            w.vx = Math.abs(w.vx) + 0.12;
          }
        }
        // Outer walls
        if (w.side === 0 && w.u < 0.04) { w.u = 0.04; w.vx = Math.abs(w.vx); }
        if (w.side === 1 && w.u > 0.96) { w.u = 0.96; w.vx = -Math.abs(w.vx); }
        if (w.flash > 0) w.flash = Math.max(0, w.flash - d);
      }

      // Solute hexagons bounce off membrane (never cross!)
      const stepSolute = (arr) => {
        for (const p of arr) {
          p.u += p.vx * d;
          p.v += p.vy * d;
          if (p.u < 0.12) { p.u = 0.12; p.vx = Math.abs(p.vx); }
          if (p.u > 0.88) { p.u = 0.88; p.vx = -Math.abs(p.vx); }
          if (p.v < 0.14) { p.v = 0.14; p.vy = Math.abs(p.vy); }
          if (p.v > 0.86) { p.v = 0.86; p.vy = -Math.abs(p.vy); }
        }
      };
      stepSolute(this._soluteIn);
      stepSolute(this._soluteOut);
    }

    // Update trapped gas particles in flask modes
    if ((this._s.scenarioMode === 'closed-mass-balance' || this._s.scenarioMode === 'excess-reactant') && this._gasPts) {
      for (const g of this._gasPts) {
        g.u += g.vx * d;
        g.v += g.vy * d;
        if (g.u < 0.1) { g.u = 0.1; g.vx = Math.abs(g.vx); }
        if (g.u > 0.9) { g.u = 0.9; g.vx = -Math.abs(g.vx); }
        if (g.v < 0.1) { g.v = 0.1; g.vy = Math.abs(g.vy); }
        if (g.v > 0.9) { g.v = 0.9; g.vy = -Math.abs(g.vy); }
      }
    }
  }

  busy() {
    if (!this._s) return false;
    const targetScale = this._s.bath === 'hypotonic' ? 1.18 : this._s.bath === 'isotonic' ? 1.0 : 0.76;
    return Boolean(
      Math.abs(this._s.cellScale - targetScale) > 0.004
      || Math.abs(this._s.corkT - (this._s.sealed ? 1 : 0)) > 0.005
      || this._s.burst
      || this._s.t < 5
    );
  }

  pointerDown(pt) {
    if (this._workbenchReadOnly || !this._s) return;
    for (const z of this._hitZones) {
      if (pt.x >= z.x && pt.x <= z.x + z.w && pt.y >= z.y && pt.y <= z.y + z.h) {
        if (z.kind === 'slider') {
          this._dragging = z;
          this._applySlider(z, pt.x);
          this.animateFor(6000);
          return;
        }
        if (z.kind === 'button') {
          z.onClick();
          this.animateFor(7000);
          this.requestUiUpdate?.();
          return;
        }
      }
    }
  }

  pointerMove(pt) {
    if (!this._dragging || this._workbenchReadOnly) return;
    this._applySlider(this._dragging, pt.x);
    this.animateFor(4000);
  }

  pointerUp() {
    this._dragging = null;
  }

  _applySlider(z, px) {
    const u = clamp01((px - z.x) / Math.max(1, z.w));
    if (z.id === 'waterIn') {
      this._s.waterIn = 0.1 + u * 0.9;
    } else if (z.id === 'soluteG') {
      this._s.soluteG = Math.round((5 + u * 45) / 5) * 5;
    } else if (z.id === 'extraO2') {
      this._s.extraO2 = Math.round(u * 42);
    } else if (z.id === 'zoomFrac') {
      this._s.zoomFrac = 0.1 + u * 0.9;
    }
    this._s.labAction = 'add-reagent-or-stress';
    emitObservation(this, { control: 'labAction', value: this._s.labAction, source: 'learner' });
  }

  _drawButton(ctx, c, x, y, w, h, label, active, onClick, tone = null) {
    if (this._workbenchReadOnly) return;
    this._hitZones.push({ kind: 'button', x, y, w, h, onClick });
    const col = tone || c.accent;
    const bg = active ? col : c.bgSurface;
    ctx.save();
    rr(ctx, x, y + 3, w, h, 10);
    ctx.fillStyle = active ? darken(col, 0.28) : darken(c.stroke, 0.14);
    ctx.fill();
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = active ? darken(col, 0.2) : c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = font(12, 800);
    ctx.fillStyle = active ? '#ffffff' : c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2);
    ctx.restore();
  }

  _drawSlider(ctx, c, id, x, y, w, u, label, valueText) {
    if (this._workbenchReadOnly) return;
    this._hitZones.push({ kind: 'slider', id, x, y: y - 14, w, h: 36 });
    ctx.save();
    ctx.font = font(11.5, 800);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, x, y - 8);
    ctx.textAlign = 'right';
    ctx.fillStyle = darken(c.accent, 0.12);
    ctx.fillText(valueText, x + w, y - 8);

    rr(ctx, x, y, w, 10, 5);
    ctx.fillStyle = alpha(c.stroke, 0.45);
    ctx.fill();
    rr(ctx, x, y, Math.max(10, w * u), 10, 5);
    ctx.fillStyle = c.accent;
    ctx.fill();

    const kx = x + w * u;
    ctx.beginPath();
    ctx.arc(kx, y + 5, 10.5, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  _drawLabBackdrop(ctx, c, title, subtitle) {
    drawBackdrop(ctx, c, 'lab');
    drawFloor(ctx, c, BENCH_Y, { seams: true });

    ctx.save();
    rr(ctx, 16, 10, W - 32, 46, 12);
    ctx.fillStyle = alpha(c.bgSurface, 0.93);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.5);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = font(15, 900);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, 28, 16);
    if (subtitle) {
      ctx.font = font(11.3, 600);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(subtitle, 28, 36);
    }
    ctx.restore();
  }

  draw(ctx, c) {
    if (!this._s) this.enter();
    this._hitZones = [];
    const m = this._s.scenarioMode;
    if (m === 'cell-wall-turgor') this._drawCellWallTurgor(ctx, c);
    else if (m === 'tyndall-beam') this._drawTyndallBeam(ctx, c);
    else if (m === 'closed-mass-balance') this._drawClosedMassBalance(ctx, c);
    else if (m === 'polyatomic-brackets') this._drawPolyatomicBrackets(ctx, c);
    else if (m === 'chemical-purity') this._drawChemicalPurity(ctx, c);
    else if (m === 'mass-percent') this._drawMassPercent(ctx, c);
    else if (m === 'excess-reactant') this._drawExcessReactant(ctx, c);
    else this._drawOsmosisTonicity(ctx, c);

    if (this._s.burst) this._s.burst.draw(ctx, c);
  }

  // ---------------------------------------------------------------------------
  // 1. OSMOSIS & TONICITY: Organic Living Cell + 40-Particle Phospholipid Membrane
  // ---------------------------------------------------------------------------
  _drawOsmosisTonicity(ctx, c) {
    const s = this._s;
    const hide = s.hideObsText;
    const bath = s.bath;
    const isPlant = s.cellType === 'plant';
    const sc = s.cellScale;
    const turgorFrac = clamp01((sc - 0.76) / 0.42);

    this._drawLabBackdrop(
      ctx, c,
      'Osmosis & Tonicity Lab: Living Cell & 40-Particle Membrane',
      'Switch bath tonicity & cell type to watch H₂O zip through membrane pores while solute hexagons bounce off.'
    );

    // LEFT: Illustrated Glass Tank with Organic Living Cell
    const bx = 30, by = 112, bw = 252, bh = 268;
    const bathCol = bath === 'hypotonic' ? '#38bdf8' : bath === 'isotonic' ? '#2dd4bf' : '#f59e0b';
    const bathAlpha = bath === 'hypotonic' ? 0.30 : bath === 'isotonic' ? 0.36 : 0.34;
    const bathLabel = bath === 'hypotonic'
      ? 'Hypotonic Bath (0% salt)'
      : bath === 'isotonic'
        ? 'Isotonic Bath (0.9% salt)'
        : 'Hypertonic Bath (5% salt)';

    drawLabBeaker(ctx, c, bx, by, bw, bh, {
      fillFrac: 0.79,
      liquidCol: bathCol,
      liquidAlpha: bathAlpha,
      t: s.t,
      label: bathLabel,
    });

    // Plant / Animal toggle above tank
    this._drawButton(ctx, c, bx + 4, 70, 118, 30, 'Plant Cell', isPlant, () => { s.cellType = 'plant'; }, '#16a34a');
    this._drawButton(ctx, c, bx + 130, 70, 118, 30, 'Animal Cell', !isPlant, () => { s.cellType = 'animal'; }, '#db2777');

    // Floating amber solute hexagons in the tank bath
    const extSoluteN = bath === 'hypotonic' ? 3 : bath === 'isotonic' ? 10 : 22;
    const cx = bx + bw / 2;
    const cy = by + bh * 0.61;
    for (let i = 0; i < extSoluteN; i++) {
      const sx = bx + 18 + ((i * 53 + Math.sin(s.t * 1.4 + i) * 5) % (bw - 36));
      const sy = by + 68 + ((i * 37 + Math.cos(s.t * 1.2 + i * 1.7) * 5) % (bh - 84));
      if (Math.hypot(sx - cx, sy - cy) < 68) continue;
      drawSoluteHexagon(ctx, sx, sy, 4.4, bath === 'hypertonic' ? '#d97706' : '#0f766e');
    }

    // Organic Living Cell suspended inside glass tank
    if (isPlant) {
      drawOrganicPlantCell(ctx, cx, cy, { wallW: 126, wallH: 108, turgorFrac, t: s.t });
    } else {
      drawOrganicAnimalCell(ctx, cx, cy, {
        baseR: 46,
        scale: sc,
        crenated: bath === 'hypertonic',
        burst: false,
        t: s.t,
      });
    }

    // Animated water-flow arrows around cell membrane
    const dir = bath === 'hypotonic' ? -1 : bath === 'hypertonic' ? 1 : 0;
    if (dir !== 0) {
      const arrowCol = bath === 'hypotonic' ? '#0284c7' : '#ea580c';
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + Math.PI / 4;
        const ph = (s.t * 1.5 + i * 0.25) % 1;
        const rStart = dir < 0 ? 88 - ph * 22 : 54 + ph * 24;
        const rEnd = dir < 0 ? rStart - 14 : rStart + 14;
        const x1 = cx + Math.cos(ang) * rStart;
        const y1 = cy + Math.sin(ang) * rStart;
        const x2 = cx + Math.cos(ang) * rEnd;
        const y2 = cy + Math.sin(ang) * rEnd;
        ctx.strokeStyle = arrowCol;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();
    }

    const cellStatus = bath === 'hypotonic'
      ? (isPlant ? 'Turgid Vacuole (H₂O IN)' : 'Swells (H₂O IN)')
      : bath === 'isotonic'
        ? 'Balanced (Equal In & Out)'
        : (isPlant ? 'Plasmolysis (H₂O OUT)' : 'Crenated (H₂O OUT)');
    pill(ctx, c, cellStatus, cx, by + 26, {
      bg: bath === 'hypotonic' ? '#0284c7' : bath === 'isotonic' ? '#0f766e' : '#ea580c',
      ink: '#ffffff',
      size: 10.8,
    });

    // Magnifier connector dashed lines
    const zx = 316, zy = 70, zw = 348, zh = 310;
    ctx.save();
    ctx.strokeStyle = alpha(c.accent, 0.55);
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(cx + 58, cy - 28);
    ctx.lineTo(zx, zy + 24);
    ctx.moveTo(cx + 58, cy + 28);
    ctx.lineTo(zx, zy + zh - 24);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // RIGHT PANEL: Live 40-Particle Semi-Permeable Phospholipid Membrane Cross-Section
    ctx.save();
    rr(ctx, zx, zy, zw, zh, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = bath === 'hypertonic' ? '#d97706' : bath === 'hypotonic' ? '#0284c7' : c.stroke;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.font = font(12, 900);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Live 40-Particle Membrane Cross-Section', zx + 14, zy + 10);

    const ix = zx + 12, iy = zy + 36, iw = zw - 24, ih = 204;
    const midX = ix + iw / 2;

    ctx.save();
    rr(ctx, ix, iy, iw, ih, 10);
    ctx.clip();

    // Two-chamber liquid gradients
    const gL = ctx.createLinearGradient(0, iy, 0, iy + ih);
    gL.addColorStop(0, alpha('#86efac', 0.22));
    gL.addColorStop(1, alpha('#16a34a', 0.14));
    ctx.fillStyle = gL;
    ctx.fillRect(ix, iy, iw / 2, ih);

    const gR = ctx.createLinearGradient(0, iy, 0, iy + ih);
    gR.addColorStop(0, alpha(bathCol, 0.22));
    gR.addColorStop(1, alpha(bathCol, 0.14));
    ctx.fillStyle = gR;
    ctx.fillRect(midX, iy, iw / 2, ih);

    // Phospholipid bilayer with 3 selective water pores (OsmosisLabScene aesthetic!)
    const poreVs = [0.22, 0.50, 0.78];
    for (let py = iy + 6; py <= iy + ih - 6; py += 10) {
      const pv = (py - iy) / ih;
      const isPore = poreVs.some((p) => Math.abs(pv - p) < 0.065);
      if (isPore) {
        // Subtle aquaporin channel glow
        ctx.fillStyle = alpha('#38bdf8', 0.22);
        ctx.fillRect(midX - 7, py - 4, 14, 8);
      } else {
        // Hydrophobic lipid tails
        ctx.strokeStyle = alpha('#0f766e', 0.55);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(midX - 5, py);
        ctx.lineTo(midX + 5, py);
        ctx.stroke();
        // Double row of hydrophilic lipid heads
        for (const dx of [-5.5, 5.5]) {
          ctx.beginPath();
          ctx.arc(midX + dx, py, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = '#0d9488';
          ctx.fill();
          ctx.strokeStyle = '#115e59';
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
      }
    }

    // 40 Animated blue H2O dots (flash brighter when crossing pores!)
    const halfW = iw / 2 - 12;
    for (const w of this._waterPts) {
      const wx = w.side === 0 ? ix + 6 + w.u * halfW : midX + 6 + w.u * halfW;
      const wy = iy + w.v * ih;
      const r = w.flash > 0 ? 5.0 : 3.6;
      ctx.beginPath();
      ctx.arc(wx, wy, r, 0, Math.PI * 2);
      ctx.fillStyle = w.flash > 0 ? '#38bdf8' : '#0284c7';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(wx - 1.1, wy - 1.1, 1.1, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    // Larger 3D amber/purple solute hexagons (blocked by membrane pores!)
    for (const p of this._soluteIn) {
      drawSoluteHexagon(ctx, ix + 10 + p.u * (halfW - 10), iy + p.v * ih, 8.2, '#9333ea');
    }
    const outCount = bath === 'hypotonic' ? 1 : bath === 'isotonic' ? 6 : 13;
    for (let i = 0; i < outCount; i++) {
      const p = this._soluteOut[i];
      drawSoluteHexagon(ctx, midX + 10 + p.u * (halfW - 10), iy + p.v * ih, 8.2, '#d97706');
    }

    pill(ctx, c, 'Inside Cell', ix + iw * 0.25, iy + 15, { bg: alpha(c.bgSurface, 0.92), ink: c.label, size: 10 });
    pill(ctx, c, 'Outside Bath', ix + iw * 0.75, iy + 15, { bg: alpha(c.bgSurface, 0.92), ink: c.label, size: 10 });

    const netText = bath === 'hypotonic'
      ? '← Net H₂O IN (cell swells)'
      : bath === 'isotonic'
        ? '⇄ Dynamic Balance (0 net)'
        : 'Net H₂O OUT (cell shrinks) →';
    pill(ctx, c, netText, midX, iy + ih - 18, {
      bg: bath === 'hypotonic' ? '#0284c7' : bath === 'isotonic' ? '#0f766e' : '#ea580c',
      ink: '#ffffff',
      size: 10.6,
    });
    ctx.restore();

    // Chamber glass frame
    rr(ctx, ix, iy, iw, ih, 10);
    ctx.strokeStyle = alpha(c.stroke, 0.75);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Legend & takeaway
    ctx.font = font(10.5, 700);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Blue dots = H₂O (crosses pores) · Hexagons = Solute (bounces off)', zx + zw / 2, zy + 249);
    if (!hide) {
      pill(ctx, c, 'H₂O moves: Lower Solute → Higher Solute', zx + zw / 2, zy + 284, {
        bg: alpha(c.good, 0.2),
        ink: c.label,
        size: 11,
      });
    }
    ctx.restore();

    // Dedicated bottom control tray
    this._drawButton(ctx, c, 24, 444, 198, 42, 'Hypotonic (Swells)', bath === 'hypotonic', () => {
      s.bath = 'hypotonic';
      s.labAction = 'equilibrium-readout';
      this._triggerCelebration(cx, cy);
      emitObservation(this, { control: 'labAction', value: s.labAction, source: 'learner' });
    }, '#0284c7');
    this._drawButton(ctx, c, 241, 444, 198, 42, 'Isotonic (Balanced)', bath === 'isotonic', () => {
      s.bath = 'isotonic';
      s.labAction = 'initial-mix';
      emitObservation(this, { control: 'labAction', value: s.labAction, source: 'learner' });
    }, '#0f766e');
    this._drawButton(ctx, c, 458, 444, 198, 42, 'Hypertonic (Shrinks)', bath === 'hypertonic', () => {
      s.bath = 'hypertonic';
      s.labAction = 'add-reagent-or-stress';
      this._triggerCelebration(cx, cy);
      emitObservation(this, { control: 'labAction', value: s.labAction, source: 'learner' });
    }, '#ea580c');
  }

  // ---------------------------------------------------------------------------
  // 2. CELL WALL TURGOR: Organic Animal Lysis vs Turgid Plant Cell + Osmometer
  // ---------------------------------------------------------------------------
  _drawCellWallTurgor(ctx, c) {
    const s = this._s;
    const hide = s.hideObsText;
    const wIn = s.waterIn;
    const burst = wIn > 0.74;

    this._drawLabBackdrop(
      ctx, c,
      'Plant Cell Wall & Turgor Pressure in Pure Water',
      'Animal cells lack a rigid wall and burst in pure water; plant cellulose walls push back to stay turgid!'
    );

    // Left: Animal cell in beaker
    drawLabBeaker(ctx, c, 28, 124, 184, 238, {
      fillFrac: 0.78, liquidCol: '#38bdf8', liquidAlpha: 0.28, t: s.t, label: 'Animal Cell (No Wall)',
    });
    drawOrganicAnimalCell(ctx, 120, 266, {
      baseR: 38,
      scale: 0.88 + wIn * 0.56,
      crenated: false,
      burst,
      t: s.t,
    });
    pill(ctx, c, burst ? 'Bursts! (Lysis)' : 'Swelling...', 120, 152, {
      bg: burst ? c.bad : '#db2777', ink: '#ffffff', size: 11,
    });

    // Middle: Organic Plant cell in beaker
    drawLabBeaker(ctx, c, 232, 124, 194, 238, {
      fillFrac: 0.78, liquidCol: '#38bdf8', liquidAlpha: 0.28, t: s.t, label: 'Plant Cell (Cellulose Wall)',
    });
    drawOrganicPlantCell(ctx, 329, 266, {
      wallW: 122,
      wallH: 102,
      turgorFrac: clamp01(0.25 + wIn * 0.75),
      t: s.t,
    });
    pill(ctx, c, wIn > 0.65 ? 'Turgid & Intact!' : 'Filling Vacuole', 329, 152, {
      bg: c.good, ink: inkOn(c.good), size: 11,
    });

    // Right: Live Thistle-Funnel Osmometer from SimChemLab
    drawOsmometer(ctx, c, 464, 212, 178, 154, {
      level: 0.2 + wIn * 0.72,
      initialLevel: 0.22,
      t: s.t,
    });
    pill(ctx, c, hide ? 'Osmotic Pressure' : `Turgor: ${Math.round(wIn * 100)}%`, 553, 382, {
      bg: alpha(c.bgSurface, 0.95), ink: c.label, size: 11,
    });

    this._drawSlider(ctx, c, 'waterIn', 32, 468, 390, (wIn - 0.1) / 0.9, 'Water Inflow (Pure Water Bath)', `${Math.round(wIn * 100)}%`);
    this._drawButton(
      ctx, c, 452, 446, 200, 40,
      burst ? 'Reset Water Bath' : 'Flood with Pure Water',
      burst,
      () => {
        s.waterIn = burst ? 0.30 : 0.95;
        if (!burst) this._triggerCelebration(329, 266);
        emitObservation(this, { control: 'labAction', value: burst ? 'initial-mix' : 'add-reagent-or-stress', source: 'learner' });
      },
      '#0284c7'
    );
  }

  // ---------------------------------------------------------------------------
  // 3. TYNDALL BEAM: 3 Glass Beakers on Wooden Bench + Red Laser + Microscope Zoom
  // ---------------------------------------------------------------------------
  _drawTyndallBeam(ctx, c) {
    const s = this._s;
    const hide = s.hideObsText;
    const laserOn = s.laserOn;
    const zoomOn = s.microscopeZoom;

    this._drawLabBackdrop(
      ctx, c,
      'Tyndall Effect: 3-Beaker Laser Bench (Solution · Colloid · Suspension)',
      'Fire the red laser across all 3 beakers: invisible in Salt Solution (A), vivid glowing cone in Milk (B) & Chalk (C)!'
    );

    const beamY = 278;

    // Sleek Red Laser Pointer on left
    ctx.save();
    drawShadow(ctx, c, 74, BENCH_Y + 2, 46, 5);
    // Stand post
    ctx.fillStyle = '#475569';
    ctx.fillRect(66, beamY + 14, 16, BENCH_Y - beamY - 14);
    rr(ctx, 42, BENCH_Y - 10, 64, 10, 4);
    ctx.fillStyle = '#334155';
    ctx.fill();

    // Metallic laser barrel
    rr(ctx, 26, beamY - 14, 96, 28, 8);
    const bodyG = ctx.createLinearGradient(0, beamY - 14, 0, beamY + 14);
    bodyG.addColorStop(0, '#64748b');
    bodyG.addColorStop(0.5, '#334155');
    bodyG.addColorStop(1, '#1e293b');
    ctx.fillStyle = bodyG;
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Red power button
    rr(ctx, 56, beamY - 18, 22, 6, 3);
    ctx.fillStyle = laserOn ? '#ef4444' : '#94a3b8';
    ctx.fill();

    // Brass/ruby emitter nozzle
    rr(ctx, 118, beamY - 10, 12, 20, 4);
    ctx.fillStyle = '#dc2626';
    ctx.fill();
    ctx.strokeStyle = '#7f1d1d';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    // 3 Glass Beakers on bench: A (Salt Solution), B (Milk Colloid), C (Chalk Suspension)
    const beakers = [
      { key: 'A', x: 162, w: 138, label: 'A: Salt Solution', sub: 'Clear (< 1 nm)', col: '#38bdf8', alpha: 0.24, milk: 0, grains: 0, scatters: false },
      { key: 'B', x: 332, w: 138, label: 'B: Milk Colloid', sub: 'Milky (1–1000 nm)', col: '#e2e8f0', alpha: 0.56, milk: 0.54, grains: 0, scatters: true },
      { key: 'C', x: 502, w: 138, label: 'C: Chalk Suspension', sub: 'Cloudy (> 1000 nm)', col: '#cbd5e1', alpha: 0.42, milk: 0.26, grains: 22, scatters: true },
    ];
    const by = 180, bh = 188;

    for (const b of beakers) {
      drawLabBeaker(ctx, c, b.x, by, b.w, bh, {
        fillFrac: 0.76,
        liquidCol: b.col,
        liquidAlpha: b.alpha,
        milkiness: b.milk,
        settlingGrains: b.grains,
        t: s.t,
        label: b.label,
      });
      pill(ctx, c, b.sub, b.x + b.w / 2, by - 18, {
        bg: alpha(c.bgSurface, 0.92),
        ink: c.labelMuted,
        size: 10,
      });
    }

    // Glowing Red Laser Beam across all 3 beakers
    if (laserOn) {
      ctx.save();
      // Air segments (subtle faint red line between beakers)
      const airSegs = [
        [130, 162],
        [300, 332],
        [470, 502],
        [640, 666],
      ];
      for (const [x0, x1] of airSegs) {
        ctx.strokeStyle = alpha('#ef4444', 0.35);
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(x0, beamY);
        ctx.lineTo(x1, beamY);
        ctx.stroke();

        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x0, beamY);
        ctx.lineTo(x1, beamY);
        ctx.stroke();
      }

      // Inside Beaker A: NO visible path (only faint glass entry/exit dots)
      for (const gx of [165, 297]) {
        ctx.beginPath();
        ctx.arc(gx, beamY, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = alpha('#ef4444', 0.65);
        ctx.fill();
      }

      // Inside Beaker B (Milk Colloid): Vivid glowing Tyndall cone!
      const drawTyndallCone = (bx, bw, spread, sparkleN) => {
        // Outer soft red glow cone
        ctx.beginPath();
        ctx.moveTo(bx + 4, beamY - 7);
        ctx.lineTo(bx + bw - 4, beamY - spread);
        ctx.lineTo(bx + bw - 4, beamY + spread);
        ctx.lineTo(bx + 4, beamY + 7);
        ctx.closePath();
        ctx.fillStyle = alpha('#ef4444', 0.34);
        ctx.fill();

        // Bright ruby core beam
        ctx.beginPath();
        ctx.moveTo(bx + 4, beamY - 3.5);
        ctx.lineTo(bx + bw - 4, beamY - spread * 0.45);
        ctx.lineTo(bx + bw - 4, beamY + spread * 0.45);
        ctx.lineTo(bx + 4, beamY + 3.5);
        ctx.closePath();
        ctx.fillStyle = alpha('#f87171', 0.78);
        ctx.fill();

        // Sparkling scattered colloidal particles
        for (let i = 0; i < sparkleN; i++) {
          const px = bx + 12 + ((i * 23 + Math.sin(s.t * 2.2 + i) * 5) % (bw - 24));
          const py = beamY + Math.sin(i * 2.7 + s.t * 1.8) * (spread * 0.55);
          ctx.beginPath();
          ctx.arc(px, py, 2.2 + (i % 2) * 1.2, 0, Math.PI * 2);
          ctx.fillStyle = '#fecaca';
          ctx.fill();
        }
      };

      drawTyndallCone(332, 138, 18, 12);
      drawTyndallCone(502, 138, 22, 15);

      if (!hide) {
        pill(ctx, c, 'No Beam Path', 231, 132, { bg: alpha(c.stroke, 0.32), ink: c.label, size: 10.5 });
        pill(ctx, c, 'Tyndall Cone!', 401, 132, { bg: '#dc2626', ink: '#ffffff', size: 10.5 });
        pill(ctx, c, 'Scatters & Settles!', 571, 132, { bg: '#dc2626', ink: '#ffffff', size: 10.5 });
      }
      ctx.restore();
    } else {
      pill(ctx, c, 'Laser OFF — click "Fire Laser" below to test all 3 beakers', W / 2, 114, {
        bg: alpha(c.warning, 0.25), ink: c.label, size: 11.5,
      });
    }

    // Optional Microscope Zoom Overlay comparing particle sizes
    if (zoomOn) {
      ctx.save();
      rr(ctx, 48, 72, W - 96, 294, 16);
      ctx.fillStyle = alpha(c.bgSurface, 0.97);
      ctx.fill();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.font = font(13, 900);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('Microscope Zoom: Why Colloids & Suspensions Scatter Light', W / 2, 84);

      const lenses = [
        { cx: 158, title: 'A: Salt Solution', note: 'Ions < 1 nm (too tiny)', kind: 'solution', col: '#0284c7' },
        { cx: 340, title: 'B: Milk Colloid', note: 'Droplets 1–1000 nm', kind: 'colloid', col: '#d97706' },
        { cx: 522, title: 'C: Chalk Suspension', note: 'Grains > 1000 nm', kind: 'suspension', col: '#dc2626' },
      ];
      for (const l of lenses) {
        const ly = 204, R = 70;
        ctx.save();
        ctx.beginPath();
        ctx.arc(l.cx, ly, R, 0, Math.PI * 2);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.clip();

        // Red laser beam crossing lens
        if (laserOn) {
          ctx.fillStyle = alpha('#ef4444', l.kind === 'solution' ? 0.14 : 0.42);
          ctx.fillRect(l.cx - R, ly - 10, R * 2, 20);
        }

        if (l.kind === 'solution') {
          for (let i = 0; i < 18; i++) {
            const px = l.cx - 50 + ((i * 29) % 100);
            const py = ly - 46 + ((i * 37) % 92);
            ctx.beginPath();
            ctx.arc(px, py, 1.8, 0, Math.PI * 2);
            ctx.fillStyle = '#38bdf8';
            ctx.fill();
          }
        } else if (l.kind === 'colloid') {
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2 + s.t * 0.4;
            const r0 = i === 0 ? 0 : 34;
            const px = l.cx + Math.cos(a) * r0;
            const py = ly + Math.sin(a) * r0;
            ctx.beginPath();
            ctx.arc(px, py, 7.5, 0, Math.PI * 2);
            ctx.fillStyle = '#fde68a';
            ctx.fill();
            if (laserOn && Math.abs(py - ly) < 20) {
              ctx.strokeStyle = '#f87171';
              ctx.lineWidth = 1.4;
              for (let k = 0; k < 4; k++) {
                const sa = k * Math.PI / 2 + 0.5;
                ctx.beginPath();
                ctx.moveTo(px, py);
                ctx.lineTo(px + Math.cos(sa) * 18, py + Math.sin(sa) * 18);
                ctx.stroke();
              }
            }
          }
        } else {
          for (let i = 0; i < 6; i++) {
            const px = l.cx - 34 + (i % 3) * 34 + Math.sin(s.t + i) * 3;
            const py = ly - 18 + Math.floor(i / 3) * 38;
            drawSoluteHexagon(ctx, px, py, 12.5, '#cbd5e1');
          }
        }
        ctx.restore();

        ctx.beginPath();
        ctx.arc(l.cx, ly, R, 0, Math.PI * 2);
        ctx.strokeStyle = l.col;
        ctx.lineWidth = 3.5;
        ctx.stroke();

        pill(ctx, c, l.title, l.cx, ly + R + 18, { bg: l.col, ink: '#ffffff', size: 10.5 });
        ctx.font = font(10.5, 700);
        ctx.fillStyle = c.labelMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(l.note, l.cx, ly + R + 36);
      }
      ctx.restore();
    }

    // Dedicated bottom control tray
    this._drawButton(ctx, c, 84, 444, 240, 42, laserOn ? 'Laser: ON (Turn Off)' : 'Fire Laser Beam', laserOn, () => {
      s.laserOn = !s.laserOn;
      if (s.laserOn) this._triggerCelebration(401, beamY);
      emitObservation(this, { control: 'labAction', value: s.laserOn ? 'add-reagent-or-stress' : 'initial-mix', source: 'learner' });
    }, '#dc2626');
    this._drawButton(ctx, c, 356, 444, 240, 42, zoomOn ? 'Close Microscope Zoom' : 'Microscope Zoom', zoomOn, () => {
      s.microscopeZoom = !s.microscopeZoom;
      emitObservation(this, { control: 'labAction', value: s.microscopeZoom ? 'equilibrium-readout' : 'add-reagent-or-stress', source: 'learner' });
    }, '#0284c7');
  }

  // ---------------------------------------------------------------------------
  // 4. CHEMICAL PURITY: Pure Distilled Water vs Fresh Milk Mixture (Bench + Zoom)
  // ---------------------------------------------------------------------------
  _drawChemicalPurity(ctx, c) {
    const s = this._s;
    const hide = s.hideObsText;
    const laserOn = s.laserOn;
    const zoomOn = s.microscopeZoom;

    this._drawLabBackdrop(
      ctx, c,
      'Chemical Purity: Distilled Water vs Everyday "Pure" Milk',
      'In chemistry, "pure" means ONE single type of particle. Test with the laser or zoom in with the microscope!'
    );

    // Two lab beakers on bench
    drawLabBeaker(ctx, c, 94, 174, 174, 194, {
      fillFrac: 0.76, liquidCol: '#38bdf8', liquidAlpha: 0.28, t: s.t, label: 'Distilled Water (Pure)',
    });
    drawLabBeaker(ctx, c, 412, 174, 174, 194, {
      fillFrac: 0.76, liquidCol: '#e2e8f0', liquidAlpha: 0.56, milkiness: 0.58, t: s.t, label: 'Fresh Milk (Mixture)',
    });

    // Optional laser beam across both beakers
    if (laserOn) {
      const ly = 278;
      ctx.save();
      ctx.strokeStyle = alpha('#ef4444', 0.45);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(24, ly);
      ctx.lineTo(94, ly);
      ctx.moveTo(268, ly);
      ctx.lineTo(412, ly);
      ctx.stroke();

      // Scattered Tyndall cone ONLY in milk!
      ctx.beginPath();
      ctx.moveTo(416, ly - 6);
      ctx.lineTo(582, ly - 18);
      ctx.lineTo(582, ly + 18);
      ctx.lineTo(416, ly + 6);
      ctx.closePath();
      ctx.fillStyle = alpha('#ef4444', 0.45);
      ctx.fill();
      ctx.restore();
    }

    // Dual Microscope Zoom Bubbles above / centered
    const drawLens = (lx, ly, R, title, col, isMilk) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, R, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.bgSurface, 0.97);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, R - 2, 0, Math.PI * 2);
      ctx.clip();
      if (!isMilk) {
        for (let i = 0; i < 9; i++) {
          const a = (i / 8) * Math.PI * 2 + s.t * 0.45;
          const r0 = i === 0 ? 0 : R * 0.52;
          drawSphere3D(ctx, lx + Math.cos(a) * r0, ly + Math.sin(a) * r0, 10, '#0ea5e9', 'H₂O', '#ffffff', 8);
        }
      } else {
        const items = [
          [-0.42, -0.32, '#0ea5e9', 9, 'H₂O'],
          [0.36, -0.30, '#f59e0b', 15, 'Fat'],
          [-0.24, 0.36, '#16a34a', 13, 'Prot'],
          [0.40, 0.32, '#0ea5e9', 9, 'H₂O'],
          [0.02, 0.02, '#f59e0b', 14, 'Fat'],
          [-0.48, 0.06, '#9333ea', 11, 'Sugar'],
        ];
        for (const [dx, dy, pcol, pr, lbl] of items) {
          drawSphere3D(ctx, lx + dx * R + Math.sin(s.t + dx * 5) * 2, ly + dy * R, pr, pcol, lbl, '#ffffff', 8);
        }
      }
      ctx.restore();
      pill(ctx, c, title, lx, ly + R + 16, { bg: col, ink: '#ffffff', size: 10.8 });
      ctx.restore();
    };

    if (zoomOn) {
      drawLens(181, 210, 88, 'Only H₂O molecules', '#0284c7', false);
      drawLens(499, 210, 88, 'Water + Fat + Protein + Sugar', '#d97706', true);
    } else {
      drawLens(181, 134, 52, '1 Particle Type', '#0284c7', false);
      drawLens(499, 134, 52, 'Many Particle Types', '#d97706', true);
    }

    if (!hide) {
      pill(ctx, c, 'Fresh milk is a MIXTURE — only distilled water is chemically pure!', W / 2, 419, {
        bg: alpha(c.warning, 0.28), ink: c.label, size: 11.5,
      });
    }

    this._drawButton(ctx, c, 84, 444, 240, 42, laserOn ? 'Laser Test: ON' : 'Fire Laser Test', laserOn, () => {
      s.laserOn = !s.laserOn;
      emitObservation(this, { control: 'labAction', value: s.laserOn ? 'add-reagent-or-stress' : 'initial-mix', source: 'learner' });
    }, '#dc2626');
    this._drawButton(ctx, c, 356, 444, 240, 42, zoomOn ? 'Normal Bench View' : 'Microscope Zoom', zoomOn, () => {
      s.microscopeZoom = !s.microscopeZoom;
      emitObservation(this, { control: 'labAction', value: s.microscopeZoom ? 'equilibrium-readout' : 'add-reagent-or-stress', source: 'learner' });
    }, '#0284c7');
  }

  // ---------------------------------------------------------------------------
  // 5. MASS PERCENT: Dissolving Solute Crystals + Mass-Balance Formula Card
  // ---------------------------------------------------------------------------
  _drawMassPercent(ctx, c) {
    const s = this._s;
    const hide = s.hideObsText;
    const sol = s.soluteG;
    const solv = s.solventG;
    const total = sol + solv;
    const truePct = ((sol / total) * 100).toFixed(1);
    const wrongPct = ((sol / solv) * 100).toFixed(1);

    this._drawLabBackdrop(
      ctx, c,
      'Mass Percentage = Solute / (Solute + Solvent) × 100',
      'Slide Solute Mass to watch crystals dissolve and see why you MUST divide by TOTAL solution mass!'
    );

    // LEFT: Illustrated Glass Beaker with animated dissolving solute crystals
    const bx = 38, by = 132, bw = 186, bh = 232;
    drawLabBeaker(ctx, c, bx, by, bw, bh, {
      fillFrac: clamp(total / 160, 0.45, 0.88),
      liquidCol: mix('#38bdf8', '#f59e0b', clamp01(sol / 90)),
      liquidAlpha: 0.44,
      t: s.t,
      label: `Total Solution = ${total} g`,
    });

    // Animated falling & dissolving amber solute crystals inside beaker
    ctx.save();
    const crystalN = Math.round(6 + sol * 0.45);
    for (let i = 0; i < crystalN; i++) {
      const ph = (s.t * 0.55 + i * 0.17) % 1;
      const cx = bx + 24 + ((i * 31 + Math.sin(s.t * 2 + i) * 10) % (bw - 48));
      const cy = by + 48 + ph * (bh - 66);
      const sz = Math.max(2.2, 6.2 * (1 - ph * 0.55));
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(s.t * 1.5 + i);
      rr(ctx, -sz / 2, -sz / 2, sz, sz, 1.5);
      ctx.fillStyle = alpha('#f59e0b', 0.9 - ph * 0.45);
      ctx.fill();
      ctx.strokeStyle = alpha('#b45309', 0.85 - ph * 0.45);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
    pill(ctx, c, `+${sol} g Solute Dissolving`, bx + bw / 2, by - 18, {
      bg: '#d97706', ink: '#ffffff', size: 10.8,
    });
    ctx.restore();

    // RIGHT: Live Mass-Balance & Formula Breakdown Card
    const px = 252, py = 92, pw = 402, ph = 282;
    ctx.save();
    rr(ctx, px, py, pw, ph, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = font(12.5, 900);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Live Mass-Balance Readout', px + 18, py + 14);

    // Stacked proportional bar
    const barX = px + 20, barY = py + 66, barW = pw - 40, barH = 38;
    const wSol = Math.max(24, (sol / total) * barW);
    rr(ctx, barX, barY, wSol, barH, 6);
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    rr(ctx, barX + wSol, barY, barW - wSol, barH, 6);
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
    rr(ctx, barX, barY, barW, barH, 6);
    ctx.strokeStyle = darken(c.stroke, 0.2);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    pill(ctx, c, `Solute: ${sol} g`, barX + Math.max(46, wSol / 2), barY - 17, { bg: '#d97706', ink: '#ffffff', size: 10.5 });
    pill(ctx, c, `Solvent: ${solv} g`, barX + wSol + (barW - wSol) / 2, barY - 17, { bg: '#0284c7', ink: '#ffffff', size: 10.5 });

    // Formula box
    rr(ctx, px + 20, py + 122, pw - 40, 44, 10);
    ctx.fillStyle = alpha(c.raised, 0.65);
    ctx.fill();
    ctx.font = font(12.5, 800);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Mass % = (${sol} / (${sol} + ${solv})) × 100`, px + pw / 2, py + 144);

    if (!hide) {
      pill(ctx, c, `Correct Mass % = ${sol}/${total} × 100 = ${truePct}%`, px + pw / 2, py + 196, {
        bg: c.good, ink: inkOn(c.good), size: 12.8,
      });
      pill(ctx, c, `Trap: ${sol}/${solv} = ${wrongPct}% (solvent only!)`, px + pw / 2, py + 246, {
        bg: alpha(c.bad, 0.16), ink: darken(c.bad, 0.15), size: 10.8,
      });
    }
    ctx.restore();

    // Dedicated bottom control tray: Solute Mass slider + Solvent quick toggle
    this._drawSlider(ctx, c, 'soluteG', 32, 468, 410, (sol - 5) / 45, 'Solute Mass (Salt / Sugar)', `${sol} g solute (+ ${solv} g water = ${total} g)`);
    this._drawButton(ctx, c, 464, 446, 188, 40, `Water: ${solv} g (Swap)`, false, () => {
      s.solventG = solv === 90 ? 100 : 90;
      emitObservation(this, { control: 'labAction', value: 'add-reagent-or-stress', source: 'learner' });
    }, '#0284c7');
  }

  // ---------------------------------------------------------------------------
  // 6. CLOSED MASS BALANCE: Sealed vs Open Erlenmeyer Flask on Lab Balance
  // ---------------------------------------------------------------------------
  _drawClosedMassBalance(ctx, c) {
    const s = this._s;
    const hide = s.hideObsText;
    const sealed = s.sealed;
    const ct = s.corkT;
    const mass = sealed ? 120.0 : 120.0 - (1 - ct) * 4.4;

    this._drawLabBackdrop(
      ctx, c,
      'Law of Conservation of Mass: Sealed vs Open Erlenmeyer Flask',
      'Toggle the rubber stopper: trapped CO₂ keeps total mass 100% conserved at 120.0 g!'
    );

    const cx = 232, scaleY = BENCH_Y - 58;
    ctx.save();
    drawShadow(ctx, c, cx, BENCH_Y + 3, 132, 7);

    // Stainless balance pan
    rr(ctx, cx - 86, scaleY - 10, 172, 12, 5);
    ctx.fillStyle = '#94a3b8';
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Digital Lab Balance Body
    rr(ctx, cx - 120, scaleY, 240, 56, 12);
    const bodyG = ctx.createLinearGradient(0, scaleY, 0, scaleY + 56);
    bodyG.addColorStop(0, '#f1f5f9');
    bodyG.addColorStop(1, '#cbd5e1');
    ctx.fillStyle = bodyG;
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Glowing LCD readout
    rr(ctx, cx - 78, scaleY + 11, 156, 34, 7);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.font = font(19, 900);
    ctx.fillStyle = sealed ? '#4ade80' : '#fbbf24';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hide ? '---.- g' : `${mass.toFixed(1)} g`, cx, scaleY + 28);
    ctx.restore();

    // Illustrated Erlenmeyer Flask resting on pan
    drawErlenmeyerFlask(ctx, c, cx, scaleY - 10, {
      fillFrac: 0.46,
      liquidCol: '#38bdf8',
      bubbling: true,
      sealed,
      corkT: ct,
      gasCol: '#ef4444',
      gasParticles: this._gasPts,
      t: s.t,
    });

    // Right status & accounting card
    const rx = 398, ry = 92, rw = 256, rh = 278;
    ctx.save();
    rr(ctx, rx, ry, rw, rh, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = sealed ? c.good : c.bad;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.font = font(13, 900);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(sealed ? 'Closed System (Sealed)' : 'Open System (Unsealed)', rx + rw / 2, ry + 16);

    pill(ctx, c, 'Before Reaction: 120.0 g', rx + rw / 2, ry + 64, {
      bg: alpha(c.raised, 0.9), ink: c.label, size: 11.5,
    });
    pill(ctx, c, hide ? 'After Reaction: ??? g' : `After Reaction: ${mass.toFixed(1)} g`, rx + rw / 2, ry + 108, {
      bg: sealed ? c.good : c.warning, ink: sealed ? inkOn(c.good) : inkOn(c.warning), size: 12,
    });

    ctx.font = font(11.3, 600);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    if (sealed) {
      ctx.fillText('Rubber stopper traps all', rx + rw / 2, ry + 154);
      ctx.fillText('CO₂ gas molecules inside.', rx + rw / 2, ry + 172);
      pill(ctx, c, '100% Mass Conserved!', rx + rw / 2, ry + 230, { bg: c.good, ink: inkOn(c.good), size: 12 });
    } else {
      ctx.fillText('4.4 g of CO₂ gas escapes', rx + rw / 2, ry + 154);
      ctx.fillText('into the air — balance drops!', rx + rw / 2, ry + 172);
      pill(ctx, c, 'Gas Escaped ↑ (-4.4 g)', rx + rw / 2, ry + 230, { bg: c.bad, ink: '#ffffff', size: 12 });
    }
    ctx.restore();

    // Dedicated bottom control tray: Sealed vs Open toggle buttons
    this._drawButton(ctx, c, 94, 444, 232, 42, 'Sealed Flask (Closed)', sealed, () => {
      s.sealed = true;
      this._triggerCelebration(cx, scaleY - 150);
      emitObservation(this, { control: 'labAction', value: 'equilibrium-readout', source: 'learner' });
    }, '#16a34a');
    this._drawButton(ctx, c, 354, 444, 232, 42, 'Open Flask (Gas Escapes)', !sealed, () => {
      s.sealed = false;
      emitObservation(this, { control: 'labAction', value: 'initial-mix', source: 'learner' });
    }, '#dc2626');
  }

  // ---------------------------------------------------------------------------
  // 7. EXCESS REACTANT: Sealed Reaction Flask + 3:8 Constant Proportion Card
  // ---------------------------------------------------------------------------
  _drawExcessReactant(ctx, c) {
    const s = this._s;
    const hide = s.hideObsText;
    const extra = s.extraO2;

    this._drawLabBackdrop(
      ctx, c,
      'Law of Constant Proportions: 3 g C + 8 g O₂ → 11 g CO₂',
      'Extra oxygen stays unreacted in the sealed flask once all 3 g of carbon is used up!'
    );

    // Left: Sealed Erlenmeyer Flask on Balance showing 11 g CO2 + extra O2
    const cx = 148, scaleY = BENCH_Y - 54;
    ctx.save();
    drawShadow(ctx, c, cx, BENCH_Y + 3, 98, 6);
    rr(ctx, cx - 94, scaleY, 188, 50, 11);
    ctx.fillStyle = '#e2e8f0';
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    rr(ctx, cx - 64, scaleY + 10, 128, 30, 6);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.font = font(15, 900);
    ctx.fillStyle = '#4ade80';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Total: ${11 + extra} g`, cx, scaleY + 25);
    ctx.restore();

    drawErlenmeyerFlask(ctx, c, cx, scaleY - 4, {
      neckW: 30,
      baseW: 124,
      bodyH: 142,
      fillFrac: 0.34,
      liquidCol: '#16a34a',
      bubbling: false,
      sealed: true,
      corkT: 1,
      gasCol: extra > 0 ? '#f59e0b' : '#16a34a',
      gasParticles: this._gasPts.slice(0, Math.min(14, 4 + Math.round(extra / 3))),
      t: s.t,
    });
    pill(ctx, c, 'Sealed Flask', cx, scaleY - 178, { bg: '#0f766e', ink: '#ffffff', size: 10.5 });

    // Right: Fixed 3:8 Stoichiometry Bar Card
    const bx = 278, by = 92, bw = 376, bh = 278;
    ctx.save();
    rr(ctx, bx, by, bw, bh, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = font(12.5, 900);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Reactants Supplied (Fixed 3:8 Ratio)', bx + 18, by + 16);

    const sc = (bw - 40) / 56;
    const x0 = bx + 20;
    rr(ctx, x0, by + 54, Math.max(18, 3 * sc), 34, 4);
    ctx.fillStyle = '#334155';
    ctx.fill();
    rr(ctx, x0 + Math.max(18, 3 * sc), by + 54, 8 * sc, 34, 4);
    ctx.fillStyle = '#0ea5e9';
    ctx.fill();
    if (extra > 0) {
      rr(ctx, x0 + Math.max(18, 3 * sc) + 8 * sc, by + 54, extra * sc, 34, 4);
      ctx.fillStyle = alpha('#f59e0b', 0.72);
      ctx.fill();
    }

    ctx.font = font(10.5, 700);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(`3 g C  +  8 g O₂ reacted  +  ${extra} g leftover O₂`, x0, by + 96);

    // Product bar (always locked at 11 g CO2!)
    rr(ctx, x0, by + 136, Math.max(18, 3 * sc) + 8 * sc, 36, 6);
    ctx.fillStyle = '#16a34a';
    ctx.fill();
    pill(ctx, c, '11 g CO₂ Formed (Fixed!)', x0 + 96, by + 154, { bg: '#16a34a', ink: '#ffffff', size: 11 });

    if (!hide) {
      pill(ctx, c, `${extra} g O₂ stays unreacted (3:8 ratio)`, bx + bw / 2, by + 224, {
        bg: alpha(c.warning, 0.28), ink: c.label, size: 11.8,
      });
    }
    ctx.restore();

    this._drawSlider(ctx, c, 'extraO2', 100, 468, 480, extra / 42, 'Extra Oxygen Added', `+${extra} g O₂ (Total ${8 + extra} g O₂)`);
  }

  // ---------------------------------------------------------------------------
  // 8. POLYATOMIC BRACKETS: 3D Molecular Clusters Ca(OH)2 vs CaOH2 Trap
  // ---------------------------------------------------------------------------
  _drawPolyatomicBrackets(ctx, c) {
    const s = this._s;
    const hide = s.hideObsText;
    const on = s.bracketsOn;

    this._drawLabBackdrop(
      ctx, c,
      'Polyatomic Ion Brackets: Ca(OH)₂ vs CaOH₂ Molecular Clusters',
      'Toggle brackets around (OH)- to see 2 intact hydroxide groups vs the wrong single-oxygen trap!'
    );

    const cx = W / 2;
    ctx.save();
    rr(ctx, 42, 74, W - 84, 306, 16);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = on ? c.good : c.bad;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Formula header badge
    pill(ctx, c, on ? 'Ca(OH)₂  (Brackets ON)' : 'CaOH₂  (Missing Brackets!)', cx, 114, {
      bg: on ? '#0284c7' : '#e11d48',
      ink: '#ffffff',
      size: 18,
    });

    const molY = 232;
    const bob = Math.sin(s.t * 2.2) * 3;

    if (on) {
      // CORRECT: 1 glowing Ca2+ flanked by TWO intact (O-H)- hydroxide clusters!
      const drawOHGroup = (gx, gy, side) => {
        ctx.save();
        // Glowing bracket halo around intact (O-H) unit
        rr(ctx, gx - 54, gy - 36, 108, 72, 16);
        ctx.fillStyle = alpha('#22c55e', 0.14);
        ctx.fill();
        ctx.strokeStyle = '#16a34a';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Covalent bond stick between O and H
        const ox = gx - side * 14;
        const hx = gx + side * 26;
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(ox, gy);
        ctx.lineTo(hx, gy);
        ctx.stroke();

        drawSphere3D(ctx, ox, gy, 22, '#ef4444', 'O', '#ffffff', 13);
        drawSphere3D(ctx, hx, gy, 14, '#e2e8f0', 'H', '#0f172a', 11);

        pill(ctx, c, '(OH)-', gx, gy + 48, { bg: '#16a34a', ink: '#ffffff', size: 10.5 });
        ctx.restore();
      };

      // Ionic attraction dashed lines
      ctx.strokeStyle = alpha('#0284c7', 0.45);
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(cx - 110, molY + bob);
      ctx.lineTo(cx + 110, molY + bob);
      ctx.stroke();
      ctx.setLineDash([]);

      drawOHGroup(cx - 156, molY + bob, -1);
      drawOHGroup(cx + 156, molY - bob, 1);
      drawSphere3D(ctx, cx, molY, 32, '#0284c7', 'Ca²+', '#ffffff', 14);
    } else {
      // WRONG TRAP (CaOH2): 1 Ca + ONLY ONE O + 2 H
      ctx.strokeStyle = alpha('#dc2626', 0.5);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 110, molY);
      ctx.lineTo(cx + 18, molY);
      ctx.moveTo(cx + 18, molY);
      ctx.lineTo(cx + 92, molY - 26);
      ctx.moveTo(cx + 18, molY);
      ctx.lineTo(cx + 92, molY + 26);
      ctx.stroke();

      drawSphere3D(ctx, cx - 110, molY, 32, '#0284c7', 'Ca', '#ffffff', 14);
      drawSphere3D(ctx, cx + 18, molY + bob * 0.5, 22, '#f97316', 'O', '#ffffff', 13);
      drawSphere3D(ctx, cx + 92, molY - 26, 14, '#e2e8f0', 'H', '#0f172a', 11);
      drawSphere3D(ctx, cx + 92, molY + 26, 14, '#e2e8f0', 'H', '#0f172a', 11);

      pill(ctx, c, 'Only 1 Oxygen!', cx + 18, molY + 46, { bg: '#dc2626', ink: '#ffffff', size: 10.5 });
    }

    pill(
      ctx, c,
      hide ? 'Count total Ca, O, and H atoms' : (on ? '1 Ca · 2 O · 2 H — Correct! Brackets double BOTH O & H' : '1 Ca · 1 O · 2 H — WRONG! Missing brackets only double H'),
      cx, 346,
      { bg: on ? c.good : c.bad, ink: '#ffffff', size: 12.2 }
    );
    ctx.restore();

    this._drawButton(
      ctx, c, 170, 444, 340, 42,
      on ? 'Remove Brackets (Show CaOH₂ Trap)' : 'Add Brackets (OH)₂',
      on,
      () => {
        s.bracketsOn = !s.bracketsOn;
        if (s.bracketsOn) this._triggerCelebration(cx, 118);
        emitObservation(this, { control: 'labAction', value: s.bracketsOn ? 'equilibrium-readout' : 'initial-mix', source: 'learner' });
      },
      on ? '#16a34a' : '#dc2626'
    );
  }
}

export default ChemLabBench;
