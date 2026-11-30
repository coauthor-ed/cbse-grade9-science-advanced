// BohrAtom.js - Shared Quill Bohr atom (quantized orbits + classical spiral-collapse)
// and true-proportion 1 - 1/n^2 energy ladder with wavy photon packet.
// Built on SimAtom & SimLook primitives. Tokens only (zero hex/rgb/rgba). Zero faces on atoms.
import {
  mix, alpha, lighten, darken, rr, font, inkOn, clamp01, inOutSine,
} from 'simulations/base/kit/SimLook.js';
import {
  drawNucleus, drawShell, drawElectron, drawSeat,
} from 'simulations/base/kit/SimAtom.js';
import { isLightLab, drawFocusHalo } from './LabBackdrop.js';
import { wavelengthColor } from './SpectrumApparatus.js';

const TAU = Math.PI * 2;

export const BOHR_LEVELS = [
  { n: 1, shell: 'K', energyFrac: 0 },
  { n: 2, shell: 'L', energyFrac: 1 - 1 / 4 },   // 0.7500
  { n: 3, shell: 'M', energyFrac: 1 - 1 / 9 },   // 0.8889
  { n: 4, shell: 'N', energyFrac: 1 - 1 / 16 },  // 0.9375
];

export const BALMER_JUMPS = [
  { from: 3, to: 2, nm: 656.5, label: '656 nm', colorKey: 's6' },
  { from: 4, to: 2, nm: 486.3, label: '486 nm', colorKey: 's7' },
  { from: 5, to: 2, nm: 434.2, label: '434 nm', colorKey: 's1' },
  { from: 6, to: 2, nm: 410.3, label: '410 nm', colorKey: 's5' },
];

function resolvePhotonColor(t, photon = {}) {
  if (photon.color) return photon.color;
  if (photon.nm != null) return wavelengthColor(t, photon.nm);
  if (photon.colorToken && t[photon.colorToken]) return t[photon.colorToken];
  return t.s6;
}

/**
 * Draw an animated wavy sinusoidal photon packet from (x0, y0) to (x1, y1) with arrowhead & glow.
 * opts: { color, colorToken, nm, amp = 6, cycles = 4.5, phase = 0, width = 3.2, alpha = 1 }
 */
export function drawPhotonWave(ctx, t, x0, y0, x1, y1, opts = {}) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 6) return;

  const ux = dx / len;
  const uy = dy / len;
  const nx = -uy;
  const ny = ux;
  const col = resolvePhotonColor(t, opts);
  const amp = opts.amp ?? 6.5;
  const cycles = opts.cycles ?? Math.max(3, Math.round(len / 18));
  const phase = opts.phase ?? 0;
  const lw = opts.width ?? 3.4;
  const vis = clamp01(opts.alpha ?? 1);
  const arrowLen = 11;
  const waveLen = Math.max(4, len - arrowLen);
  const steps = Math.max(24, Math.round(waveLen / 2.2));

  ctx.save();
  ctx.globalAlpha *= vis;

  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const u = i / steps;
    const dist = u * waveLen;
    // Taper amplitude smoothly at start and arrow join
    const env = Math.sin(u * Math.PI);
    const wave = Math.sin(u * cycles * TAU - phase) * amp * Math.min(1, env * 2.8);
    const px = x0 + ux * dist + nx * wave;
    const py = y0 + uy * dist + ny * wave;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.lineTo(x1 - ux * (arrowLen * 0.45), y1 - uy * (arrowLen * 0.45));

  // Soft outer glow
  ctx.strokeStyle = alpha(col, 0.36);
  ctx.lineWidth = lw + 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Crisp bright wave core
  ctx.strokeStyle = lighten(col, 0.14);
  ctx.lineWidth = lw;
  ctx.stroke();

  // Solid rounded arrowhead pointing along direction of travel
  const tipX = x1;
  const tipY = y1;
  const backX = x1 - ux * arrowLen;
  const backY = y1 - uy * arrowLen;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(backX + nx * 6, backY + ny * 6);
  ctx.lineTo(backX - nx * 6, backY - ny * 6);
  ctx.closePath();
  ctx.fillStyle = lighten(col, 0.16);
  ctx.fill();
  ctx.strokeStyle = darken(col, 0.3);
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw the shared Bohr atom (or classical spiral-collapse prediction) inside `rect = { x, y, w, h }`.
 * opts: {
 *   mode: 'bohr' | 'spiral',       // default 'bohr'
 *   maxN: number,                  // 1..4 (default 4)
 *   radiusScale: 'schematic'|'true', // schematic = clear spacing; true = n^2 ratios
 *   shellLabels: 'both'|'n'|'letter'|'none', // default 'letter'
 *   orbitN: number,                // active steady orbit (1..maxN)
 *   angle: number,                 // electron angle in radians (default -0.55)
 *   jumpFrom: number|null,         // orbit index starting jump
 *   jumpTo: number|null,           // orbit index ending jump
 *   jumpT: number,                 // 0..1 jump interpolation
 *   photon: { dir: 'in'|'out', colorToken?, nm?, color?, t: 0..1 } | null,
 *   spiralT: number,               // 0..1 classical spiral-in progress (mode === 'spiral')
 *   focusId: 'nucleus'|'orbits'|'electron'|'photon'|'spiral'|'n1'|'n2'|'n3'|'n4'|null,
 *   labelSize: number,             // design px (default 24)
 * }
 */
export function drawBohrAtom(ctx, rect, t, opts = {}) {
  const { x, y, w, h } = rect;
  const light = isLightLab(t);
  const mode = opts.mode ?? 'bohr';
  const maxN = Math.max(1, Math.min(4, opts.maxN ?? 4));
  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const maxR = Math.min(w, h) * 0.44;
  const nucR = Math.max(14, Math.min(22, Math.round(maxR * 0.145)));
  const elecR = Math.max(8, Math.min(12, Math.round(maxR * 0.075)));
  const focusId = opts.focusId ?? null;
  const labelSize = opts.labelSize ?? 26;
  const angle = opts.angle ?? -0.58;

  // Compute orbit radii for n = 1..maxN
  const orbitRadii = {};
  const minOrbitR = nucR + Math.max(20, maxR * 0.16);
  for (let n = 1; n <= maxN; n++) {
    if (opts.radiusScale === 'true') {
      const frac = (n * n) / (maxN * maxN);
      orbitRadii[n] = nucR + 12 + (maxR - nucR - 12) * frac;
    } else {
      const u = maxN === 1 ? 1 : (n - 1) / (maxN - 1);
      orbitRadii[n] = minOrbitR + (maxR - minOrbitR) * u;
    }
  }

  ctx.save();

  let electronPos = { x: cx + (orbitRadii[1] ?? maxR * 0.4), y: cy };
  let photonBox = null;

  if (mode === 'spiral') {
    // Classical model prediction: orbiting electron radiates energy and spirals into nucleus
    const spiralT = clamp01(opts.spiralT ?? 0.72);
    const startR = maxR * 0.96;
    const endR = nucR + 6;
    const totalTurns = 3.2;
    const sampleCount = 140;

    // Faint ghost of full predicted spiral path
    ctx.beginPath();
    for (let i = 0; i <= sampleCount; i++) {
      const u = i / sampleCount;
      const r = startR + (endR - startR) * Math.pow(u, 0.85);
      const a = angle + u * totalTurns * TAU;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = alpha(t.stroke, light ? 0.34 : 0.28);
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Active travelled spiral trail (warm warning -> proton tone)
    const activeSteps = Math.max(2, Math.round(sampleCount * spiralT));
    ctx.beginPath();
    for (let i = 0; i <= activeSteps; i++) {
      const u = i / sampleCount;
      const r = startR + (endR - startR) * Math.pow(u, 0.85);
      const a = angle + u * totalTurns * TAU;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    const spiralCol = t.s8 ?? t.warning;
    ctx.strokeStyle = alpha(spiralCol, 0.28);
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = spiralCol;
    ctx.lineWidth = 3.6;
    ctx.stroke();

    // Outward classical radiation ripples emitted along the spiral
    for (let rIdx = 0; rIdx < 3; rIdx++) {
      const ru = Math.min(spiralT, 0.22 + rIdx * 0.26);
      if (spiralT < ru) continue;
      const rrRad = startR + (endR - startR) * Math.pow(ru, 0.85);
      const ra = angle + ru * totalTurns * TAU;
      const rx = cx + Math.cos(ra) * rrRad;
      const ry = cy + Math.sin(ra) * rrRad;
      const outX = rx + Math.cos(ra) * 34;
      const outY = ry + Math.sin(ra) * 34;
      drawPhotonWave(ctx, t, rx, ry, outX, outY, {
        color: mix(t.s8, t.s2, rIdx / 3),
        amp: 4.5,
        cycles: 2.5,
        width: 2.4,
        alpha: 0.72,
      });
    }

    // Electron along spiral
    const curR = startR + (endR - startR) * Math.pow(spiralT, 0.85);
    const curA = angle + spiralT * totalTurns * TAU;
    electronPos = { x: cx + Math.cos(curA) * curR, y: cy + Math.sin(curA) * curR };

    // Warm nucleus glow + nucleus
    const glow = ctx.createRadialGradient(cx, cy, nucR * 0.4, cx, cy, nucR * 2.2);
    glow.addColorStop(0, alpha(t.proton ?? t.s6, light ? 0.3 : 0.42));
    glow.addColorStop(1, alpha(t.proton ?? t.s6, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, nucR * 2.2, 0, TAU);
    ctx.fill();

    drawNucleus(ctx, t, cx, cy, { p: 1, n: 0, r: nucR, solid: true, label: '+' });
    drawElectron(ctx, t, electronPos.x, electronPos.y, elecR, { focus: focusId === 'electron' ? 1 : 0 });
  } else {
    // Quantized Bohr orbits n = 1..maxN
    const activeN = opts.jumpTo ?? opts.orbitN ?? 2;
    const shellMode = opts.shellLabels ?? 'letter';

    for (let n = 1; n <= maxN; n++) {
      const r = orbitRadii[n];
      const isFocused = focusId === `n${n}` || focusId === 'orbits';
      const isActive = n === activeN || n === opts.jumpFrom;
      drawShell(ctx, t, cx, cy, r, {
        active: isFocused || isActive,
        band: isFocused ? 10 : 6,
        line: isFocused ? 4.2 : (isActive ? 3.4 : 2.6),
      });

      // Clean orbit label staggered along lower-left arc (zero collision with neighbors or top-right jump/photon)
      if (shellMode !== 'none') {
        const info = BOHR_LEVELS[n - 1];
        const tag = shellMode === 'both' ? `${info.shell} (${n})` : (shellMode === 'n' ? `n=${n}` : info.shell);
        const arcAngles = [0.50, 0.78, 0.64, 0.54];
        const tagAngle = Math.PI * (arcAngles[n - 1] ?? 0.68);
        const lx = cx + Math.cos(tagAngle) * r;
        const ly = cy + Math.sin(tagAngle) * r;
        const fSize = Math.max(16, Math.round(labelSize));
        ctx.font = font(t, 700, fSize, true);
        const tw = ctx.measureText(tag).width + 8;
        const th = fSize + 4;
        rr(ctx, lx - tw / 2, ly - th / 2, tw, th, 7);
        ctx.fillStyle = alpha(t.bgSurface, 0.94);
        ctx.fill();
        ctx.strokeStyle = alpha(isFocused ? (t.annot ?? t.accent) : t.stroke, 0.7);
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isFocused ? (t.annot ?? t.accent) : t.label;
        ctx.fillText(tag, lx, ly + 1);
      }
    }

    // Warm glowing nucleus
    const nucGlow = ctx.createRadialGradient(cx, cy, nucR * 0.3, cx, cy, nucR * 2.1);
    nucGlow.addColorStop(0, alpha(t.proton ?? t.s6, light ? 0.32 : 0.45));
    nucGlow.addColorStop(1, alpha(t.proton ?? t.s6, 0));
    ctx.fillStyle = nucGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, nucR * 2.1, 0, TAU);
    ctx.fill();
    drawNucleus(ctx, t, cx, cy, {
      p: 1, n: 0, r: nucR, solid: true, label: '+',
      focus: focusId === 'nucleus' ? 1 : 0,
    });

    // Electron: steady OR jumping between jumpFrom -> jumpTo
    const hasJump = opts.jumpFrom != null && opts.jumpTo != null && opts.jumpFrom !== opts.jumpTo;
    if (hasJump) {
      const r0 = orbitRadii[opts.jumpFrom] ?? orbitRadii[1];
      const r1 = orbitRadii[opts.jumpTo] ?? orbitRadii[maxN];
      const jt = inOutSine(clamp01(opts.jumpT ?? 1));
      const startPos = { x: cx + Math.cos(angle) * r0, y: cy + Math.sin(angle) * r0 };
      const endPos = { x: cx + Math.cos(angle) * r1, y: cy + Math.sin(angle) * r1 };
      electronPos = {
        x: startPos.x + (endPos.x - startPos.x) * jt,
        y: startPos.y + (endPos.y - startPos.y) * jt,
      };

      // Dashed hollow origin seat on jumpFrom
      drawSeat(ctx, t, startPos.x, startPos.y, elecR, {});

      // Crisp radial jump arrow from startPos toward endPos (clearly visible beside electron)
      const arrowCol = opts.photon ? resolvePhotonColor(t, opts.photon) : (t.annot ?? t.accent);
      const adx = endPos.x - startPos.x;
      const ady = endPos.y - startPos.y;
      const alen = Math.hypot(adx, ady);
      if (alen > elecR * 1.6) {
        const ux = adx / alen;
        const uy = ady / alen;
        const perpX = -uy * (elecR * 1.15);
        const perpY = ux * (elecR * 1.15);
        const a0x = startPos.x + perpX + ux * 2;
        const a0y = startPos.y + perpY + uy * 2;
        const a1x = endPos.x + perpX - ux * 2;
        const a1y = endPos.y + perpY - uy * 2;
        ctx.strokeStyle = arrowCol;
        ctx.lineWidth = 3.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(a0x, a0y);
        ctx.lineTo(a1x, a1y);
        ctx.stroke();
        // Arrowhead
        ctx.beginPath();
        ctx.moveTo(a1x, a1y);
        ctx.lineTo(a1x - ux * 9 - uy * 5, a1y - uy * 9 + ux * 5);
        ctx.lineTo(a1x - ux * 9 + uy * 5, a1y - uy * 9 - ux * 5);
        ctx.closePath();
        ctx.fillStyle = arrowCol;
        ctx.fill();
      }
    } else {
      const r = orbitRadii[opts.orbitN ?? 2] ?? orbitRadii[1];
      electronPos = { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r };
    }

    drawElectron(ctx, t, electronPos.x, electronPos.y, elecR, {
      focus: focusId === 'electron' ? 1 : 0,
    });

    // Optional animated wavy photon packet arriving ('in') or leaving ('out')
    if (opts.photon) {
      const ph = opts.photon;
      const pt = clamp01(ph.t ?? 0.75);
      const isIn = ph.dir === 'in';
      const phAngle = angle + (isIn ? -0.45 : 0.48);
      const anchorR = hasJump
        ? ((orbitRadii[opts.jumpFrom] + orbitRadii[opts.jumpTo]) * 0.5)
        : (orbitRadii[opts.orbitN ?? 2] ?? orbitRadii[1]);
      const nearPt = {
        x: cx + Math.cos(phAngle) * (anchorR + 14),
        y: cy + Math.sin(phAngle) * (anchorR + 14),
      };
      const farDist = maxR + Math.max(36, Math.min(w, h) * 0.14);
      const farPt = {
        x: cx + Math.cos(phAngle) * farDist,
        y: cy + Math.sin(phAngle) * farDist,
      };
      const waveLenFrac = 0.58;
      let p0, p1;
      if (isIn) {
        // Travels from farPt -> nearPt
        const headU = clamp01(0.35 + pt * 0.65);
        const tailU = Math.max(0, headU - waveLenFrac);
        p0 = { x: farPt.x + (nearPt.x - farPt.x) * tailU, y: farPt.y + (nearPt.y - farPt.y) * tailU };
        p1 = { x: farPt.x + (nearPt.x - farPt.x) * headU, y: farPt.y + (nearPt.y - farPt.y) * headU };
      } else {
        // Travels from nearPt -> farPt
        const headU = clamp01(0.38 + pt * 0.62);
        const tailU = Math.max(0, headU - waveLenFrac);
        p0 = { x: nearPt.x + (farPt.x - nearPt.x) * tailU, y: nearPt.y + (farPt.y - nearPt.y) * tailU };
        p1 = { x: nearPt.x + (farPt.x - nearPt.x) * headU, y: nearPt.y + (farPt.y - nearPt.y) * headU };
      }
      drawPhotonWave(ctx, t, p0.x, p0.y, p1.x, p1.y, {
        ...ph,
        phase: pt * TAU * 1.5,
      });
      photonBox = {
        x: Math.min(p0.x, p1.x) - 10,
        y: Math.min(p0.y, p1.y) - 10,
        w: Math.abs(p1.x - p0.x) + 20,
        h: Math.abs(p1.y - p0.y) + 20,
      };
    }
  }

  const boxes = {
    nucleus: { x: cx - nucR - 6, y: cy - nucR - 6, w: (nucR + 6) * 2, h: (nucR + 6) * 2 },
    orbits: { x: cx - maxR, y: cy - maxR, w: maxR * 2, h: maxR * 2 },
    electron: { x: electronPos.x - elecR - 6, y: electronPos.y - elecR - 6, w: (elecR + 6) * 2, h: (elecR + 6) * 2 },
    photon: photonBox,
    spiral: { x: cx - maxR, y: cy - maxR, w: maxR * 2, h: maxR * 2 },
  };

  if (focusId === 'photon' && photonBox) {
    drawFocusHalo(ctx, t, photonBox.x, photonBox.y, photonBox.w, photonBox.h, 12);
  } else if (focusId === 'spiral' && mode === 'spiral') {
    drawFocusHalo(ctx, t, boxes.spiral.x, boxes.spiral.y, boxes.spiral.w, boxes.spiral.h, 16);
  }

  ctx.restore();
  return { cx, cy, orbitRadii, electronPos, boxes };
}

/**
 * Draw the vertical Bohr energy-level ladder inside `rect = { x, y, w, h }`.
 * Rungs n = 1..4 are placed STRICTLY proportional to 1 - 1/n^2:
 *   n=1: 0.0000, n=2: 0.7500, n=3: 0.8889, n=4: 0.9375 (and optional ionization n=inf at 1.0).
 * Labels use collision-free vertical de-crowding with short leader ticks so n=3 and n=4 never overlap!
 * opts: {
 *   maxN: number,         // default 4
 *   showInfinity: boolean,// dashed ionization line at 1.0 (default false)
 *   jump: { from, to, progress?: 0..1, nm?, badgeText?, colorToken?, color? } | null,
 *   focusId: 'n1'|'n2'|'n3'|'n4'|'jump'|'badge'|null,
 *   labelSize: number,    // design px (default 24)
 * }
 */
export function drawEnergyLadder(ctx, rect, t, opts = {}) {
  const { x, y, w, h } = rect;
  const light = isLightLab(t);
  const maxN = Math.max(2, Math.min(4, opts.maxN ?? 4));
  const labelSize = opts.labelSize ?? 26;
  const focusId = opts.focusId ?? null;

  const padTop = Math.max(26, Math.round(labelSize * 1.1));
  const padBot = Math.max(20, Math.round(labelSize * 0.9));
  const ladderH = Math.max(80, h - padTop - padBot);
  const yOfFrac = (frac) => (y + h - padBot) - frac * ladderH;

  // Rung horizontal span (leave left room for n=1..4 labels, right room for jump badge)
  const labelColW = Math.max(52, Math.round(labelSize * 2.55));
  const rungX0 = x + labelColW + 6;
  const rungX1 = x + w - 8;
  const rungY = {};

  ctx.save();

  // Left vertical energy axis arrow (kept cleanly at rungX0, tip well above n=4 label)
  const axisX = rungX0;
  const arrowTipY = y + 4;
  ctx.strokeStyle = alpha(t.stroke, 0.7);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(axisX, y + h - padBot + 4);
  ctx.lineTo(axisX, arrowTipY + 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(axisX, arrowTipY);
  ctx.lineTo(axisX - 5, arrowTipY + 10);
  ctx.lineTo(axisX + 5, arrowTipY + 10);
  ctx.closePath();
  ctx.fillStyle = alpha(t.stroke, 0.85);
  ctx.fill();

  // Optional ionization reference line (n = infinity at frac = 1.0)
  if (opts.showInfinity) {
    const infY = yOfFrac(1);
    ctx.strokeStyle = alpha(t.labelMuted, 0.5);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(rungX0 + 4, infY);
    ctx.lineTo(rungX1, infY);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Compute true 1 - 1/n^2 rung y-coordinates AND de-collided label y-coordinates
  const levels = BOHR_LEVELS.slice(0, maxN);
  const labelYs = [];
  for (const lv of levels) {
    const ry = yOfFrac(lv.energyFrac);
    rungY[lv.n] = ry;
    labelYs.push({ n: lv.n, trueY: ry, drawY: ry });
  }
  // Push upper labels gently apart upward if closer than minGap so n=3 & n=4 NEVER collide
  const minGap = Math.max(19, Math.round(labelSize * 1.04));
  for (let i = 1; i < labelYs.length; i++) {
    const prev = labelYs[i - 1];
    const cur = labelYs[i];
    if (prev.drawY - cur.drawY < minGap) {
      cur.drawY = prev.drawY - minGap;
    }
  }
  // Clamp topmost label inside rect top margin (clearly below axis arrowhead)
  const minTopY = y + Math.max(20, Math.round(labelSize * 0.82));
  if (labelYs[labelYs.length - 1].drawY < minTopY) {
    const shift = minTopY - labelYs[labelYs.length - 1].drawY;
    labelYs[labelYs.length - 1].drawY += shift;
    for (let i = labelYs.length - 2; i >= 1; i--) {
      if (labelYs[i].drawY - labelYs[i + 1].drawY < minGap) {
        labelYs[i].drawY = labelYs[i + 1].drawY + minGap;
      }
    }
  }

  // Draw rungs + labels + crisp short leader ticks when label is offset from true rung y
  const boxes = {};
  for (let i = 0; i < levels.length; i++) {
    const lv = levels[i];
    const ry = rungY[lv.n];
    const ly = labelYs[i].drawY;
    const isHit = focusId === `n${lv.n}` || (opts.jump && (opts.jump.from === lv.n || opts.jump.to === lv.n));
    const rungCol = isHit ? (t.accent ?? t.s1) : mix(t.stroke, t.label, light ? 0.35 : 0.45);

    ctx.strokeStyle = rungCol;
    ctx.lineWidth = isHit ? 4 : 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(rungX0 + 4, ry);
    ctx.lineTo(rungX1, ry);
    ctx.stroke();

    // Subtle leader elbow if label shifted vertically for readability
    if (Math.abs(ly - ry) > 2) {
      ctx.strokeStyle = alpha(rungCol, 0.55);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(rungX0 - 11, ly);
      ctx.lineTo(rungX0 - 5, ly);
      ctx.lineTo(rungX0 - 1, ry);
      ctx.stroke();
    }

    const fSize = Math.max(14, Math.round(labelSize));
    ctx.font = font(t, 700, fSize, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isHit ? (t.accent ?? t.label) : t.label;
    ctx.fillText(`n=${lv.n}`, rungX0 - 13, ly + 1);

    boxes[`n${lv.n}`] = { x: rungX0, y: ry - 10, w: rungX1 - rungX0, h: 20 };
  }

  // Optional transition jump arrow + photon badge
  if (opts.jump && rungY[opts.jump.from] != null && rungY[opts.jump.to] != null) {
    const jp = opts.jump;
    const y0 = rungY[jp.from];
    const y1 = rungY[jp.to];
    const prog = inOutSine(clamp01(jp.progress ?? 1));
    const curY = y0 + (y1 - y0) * prog;
    const col = resolvePhotonColor(t, jp);
    const arrowX = rungX0 + (rungX1 - rungX0) * 0.25;
    const dir = y1 > y0 ? 1 : -1;

    // Glow & shaft
    ctx.strokeStyle = alpha(col, 0.32);
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(arrowX, y0);
    ctx.lineTo(arrowX, curY);
    ctx.stroke();

    ctx.strokeStyle = col;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Arrowhead
    if (Math.abs(curY - y0) > 8) {
      ctx.beginPath();
      ctx.moveTo(arrowX, curY);
      ctx.lineTo(arrowX - 6.5, curY - dir * 10);
      ctx.lineTo(arrowX + 6.5, curY - dir * 10);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    }

    boxes.jump = {
      x: arrowX - 14,
      y: Math.min(y0, y1) - 6,
      w: 28,
      h: Math.abs(y1 - y0) + 12,
    };

    // Wavelength / photon badge cleanly beside arrow
    const badgeText = jp.badgeText ?? (jp.nm != null ? `${Math.round(jp.nm)} nm` : null);
    if (badgeText) {
      const midY = (y0 + y1) * 0.5;
      const bFontSize = Math.max(14, Math.round(labelSize * 0.96));
      ctx.font = font(t, 700, bFontSize, true);
      const bw = Math.min(rungX1 - arrowX - 8, ctx.measureText(badgeText).width + 16);
      const bh = bFontSize + 10;
      const bx = Math.min(rungX1 - bw, arrowX + 12);
      const by = midY - bh / 2;

      const badgeFill = light ? darken(col, 0.14) : col;
      rr(ctx, bx, by + 2.5, bw, bh, 9);
      ctx.fillStyle = darken(badgeFill, 0.35);
      ctx.fill();
      rr(ctx, bx, by, bw, bh, 9);
      ctx.fillStyle = badgeFill;
      ctx.fill();
      ctx.strokeStyle = darken(badgeFill, 0.3);
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = inkOn(t, badgeFill);
      ctx.fillText(badgeText, bx + bw / 2, by + bh / 2 + 1);
      boxes.badge = { x: bx, y: by, w: bw, h: bh };
    }
  }

  if (focusId && boxes[focusId]) {
    const fb = boxes[focusId];
    drawFocusHalo(ctx, t, fb.x, fb.y, fb.w, fb.h, 10);
  }

  ctx.restore();
  return { rungY, boxes };
}
