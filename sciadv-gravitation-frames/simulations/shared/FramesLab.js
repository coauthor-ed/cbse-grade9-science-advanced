// FramesLab.js - Shared vacuum/air drop-tube apparatus, flat paper sheet, crumpled paper
// ball, equal-mass badge, and animated air-lag vs vacuum simultaneous fall helper for L06.
// Context-true lab bench visuals, Quill chunky shapes, theme tokens ONLY.
import {
  mix, alpha, lighten, darken, luma, inkOn, font, rr, ellipse, drawShadow, mulberry32, clamp, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { drawBadgePill } from './FramesArrows.js';

const TAU = Math.PI * 2;
const isDay = (c) => luma(c.bgDeep) > 0.5;
const steelOf = (c) => (isDay(c) ? lighten(mix(c.waste, c.glass, 0.3), 0.3) : lighten(mix(c.waste, c.glass, 0.3), 0.14));
const paperOf = (c) => (isDay(c) ? lighten(mix(c.bgDeep, c.gold, 0.1), 0.04) : lighten(mix(c.label, c.gold, 0.12), 0.04));

function cushionRect(ctx, x, y, w, h, r, col, o = {}) {
  if (o.lip) {
    ctx.save(); ctx.translate(0, o.lip);
    rr(ctx, x, y, w, h, r); ctx.fillStyle = darken(col, 0.44); ctx.fill();
    ctx.restore();
  }
  rr(ctx, x, y, w, h, r); ctx.fillStyle = col; ctx.fill();
  ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
  ctx.fillStyle = darken(col, o.shade ?? 0.18);
  ctx.fillRect(x, y + h * 0.62, w, h);
  ctx.fillStyle = alpha(lighten(col, 0.45), 0.72);
  rr(ctx, x + 5, y + 3, Math.max(4, w - 10), Math.max(3, h * 0.14), 2); ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, r);
  ctx.strokeStyle = darken(col, 0.42); ctx.lineWidth = o.lw ?? 2.5; ctx.stroke();
}

// ---- Pure Fall Stepper (Air Resistance vs Vacuum) --------------------------------------

/**
 * dropFallStep(t, o)
 * Pure stateless fall stepper returning normalized position `yNorm` in [0, 1] (0 = top latch,
 * 1 = resting cleanly on tube floor).
 * o: { vacuum = false, kind: 'ball' | 'sheet', fallTime = 1.05 }
 * - vacuum = true: BOTH sheet and ball follow exact y = (t / fallTime)^2 -> simultaneous landing!
 * - vacuum = false: ball lands near ~1.06 * fallTime; flat sheet hits strong air resistance,
 *   approaches terminal speed, flutters gently, and lands cleanly later (~2.15 * fallTime).
 */
export function dropFallStep(t, o = {}) {
  const tt = Math.max(0, t);
  const T = Math.max(0.2, o.fallTime ?? 1.05);
  const vacuum = Boolean(o.vacuum);
  const kind = o.kind ?? 'ball';

  if (vacuum) {
    const u = clamp01(tt / T);
    const yNorm = clamp01(u * u);
    const landed = tt >= T;
    return { yNorm, vNorm: landed ? 0 : 2 * u / T, flutter: 0, swayX: 0, landed, airDragRatio: 0 };
  }

  if (kind === 'ball') {
    // Small cross-sectional area -> tiny air drag (lands very slightly after vacuum time)
    const Tb = T * 1.07;
    const u = clamp01(tt / Tb);
    const yNorm = clamp01(u * u);
    const landed = tt >= Tb;
    return { yNorm, vNorm: landed ? 0 : 2 * u / Tb, flutter: 0, swayX: 0, landed, airDragRatio: landed ? 0 : 0.14 * u };
  }

  // Flat paper sheet in air: rapid approach to terminal velocity (y ~ v_term * (t - tau*(1 - e^-t/tau)))
  const tau = 0.24 * T;
  const vTerm = 0.56 / T;
  const rawY = vTerm * (tt - tau * (1 - Math.exp(-tt / tau)));
  const yNorm = clamp01(rawY);
  const landed = rawY >= 1;
  const vNorm = landed ? 0 : vTerm * (1 - Math.exp(-tt / tau));
  const airDragRatio = landed ? 0 : clamp01(1 - Math.exp(-tt / tau)) * 0.92;
  const flutter = landed ? 0 : Math.sin(tt * 7.2) * 0.24 * (1 - yNorm * 0.25);
  const swayX = landed ? 0 : Math.sin(tt * 4.4) * 14 * (1 - yNorm * 0.3);
  return { yNorm, vNorm, flutter, swayX, landed, airDragRatio };
}

// ---- Drop Tube, Valve, Gauge, Paper Sheet & Crumpled Ball ------------------------------

/**
 * drawDropTube(ctx, c, o)
 * Tall transparent glass drop tube with steel end caps, release latch, rubber cushion floor,
 * optional air dots (when vacuum = false), and side vacuum valve + pressure gauge.
 * o: { cx = 220, topY = 92, w = 132, h = 330, vacuum = false, pressure = (vacuum ? 0 : 1),
 *      valveOpen = false, valveSide = 1 (1 right, -1 left), showValve = true, label, seed = 7 }
 * Returns { interior: { x0, y0, w, h, topDropY, floorY, yAt(yNorm) }, valve, gauge, box }.
 */
export function drawDropTube(ctx, c, o = {}) {
  const cx = o.cx ?? 220, topY = o.topY ?? 92, w = o.w ?? 132, h = o.h ?? 330;
  const vacuum = Boolean(o.vacuum);
  const pressure = clamp01(o.pressure ?? (vacuum ? 0 : 1));
  const steel = steelOf(c), glass = c.glass;
  const x0 = cx - w / 2, botY = topY + h;
  const capH = 20;
  const intTop = topY + capH + 10, intBot = botY - capH - 8;

  ctx.save();
  drawShadow(ctx, c, cx, botY + 10, w * 0.62, 8, 0.85);

  // Glass interior fill (slightly cooler/clearer in vacuum, faint air tint when filled with air)
  rr(ctx, x0, topY + capH - 4, w, h - capH * 2 + 8, 8);
  ctx.fillStyle = alpha(glass, vacuum ? 0.08 : 0.16);
  ctx.fill();

  // Subtle air-molecule dots inside tube proportional to pressure
  if (pressure > 0.08) {
    const rnd = mulberry32(o.seed ?? 17);
    const nDots = Math.round(22 * pressure);
    ctx.fillStyle = alpha(c.labelMuted, 0.34 * pressure);
    for (let i = 0; i < nDots; i++) {
      const dx = x0 + 14 + rnd() * (w - 28);
      const dy = intTop + 10 + rnd() * (intBot - intTop - 20);
      ctx.beginPath(); ctx.arc(dx, dy, 2.2, 0, TAU); ctx.fill();
    }
  }

  // Rubber floor cushion inside bottom cap
  rr(ctx, x0 + 6, intBot, w - 12, 10, 4);
  ctx.fillStyle = darken(c.waste, 0.35); ctx.fill();

  // Top release latch prongs
  rr(ctx, cx - 22, topY + capH - 2, 44, 9, 4);
  ctx.fillStyle = darken(steel, 0.25); ctx.fill();

  // Left specular highlight strip + right shade strip on glass cylinder
  ctx.fillStyle = alpha(lighten(glass, 0.7), 0.52);
  rr(ctx, x0 + 8, topY + capH + 4, 8, h - capH * 2 - 8, 4); ctx.fill();
  ctx.fillStyle = alpha(darken(glass, 0.35), 0.22);
  rr(ctx, x0 + w - 12, topY + capH + 4, 6, h - capH * 2 - 8, 3); ctx.fill();

  // Glass walls outline
  rr(ctx, x0, topY + capH - 4, w, h - capH * 2 + 8, 8);
  ctx.strokeStyle = darken(glass, 0.34); ctx.lineWidth = 3; ctx.stroke();

  // Chunky steel top & bottom end caps + base foot
  cushionRect(ctx, x0 - 8, topY, w + 16, capH, 7, steel, { lip: 2 });
  cushionRect(ctx, x0 - 12, botY - capH, w + 24, capH, 7, steel, { lip: 4 });
  cushionRect(ctx, x0 - 20, botY - 4, w + 40, 12, 5, darken(steel, 0.14), { lip: 3 });

  // Side vacuum valve & pressure gauge
  let valvePt = null, gaugePt = null;
  if (o.showValve !== false) {
    const dir = o.valveSide === -1 ? -1 : 1;
    const vx = cx + dir * (w / 2 + 12), vy = botY - capH - 26;
    // Pipe stub
    cushionRect(ctx, dir > 0 ? cx + w / 2 - 2 : vx - 18, vy - 5, 22, 10, 3, steel, { lw: 2 });
    // Valve wheel / lever
    const lx = cx + dir * (w / 2 + 24);
    ctx.beginPath(); ctx.arc(lx, vy, 9, 0, TAU);
    ctx.fillStyle = vacuum ? c.s3 : c.s8; ctx.fill();
    ctx.strokeStyle = darken(vacuum ? c.s3 : c.s8, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
    // Valve handle bar (horizontal = open/pumped, vertical = closed/air)
    const hAng = o.valveOpen || vacuum ? 0 : Math.PI / 2;
    ctx.strokeStyle = darken(steel, 0.45); ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx - Math.cos(hAng) * 10, vy - Math.sin(hAng) * 10);
    ctx.lineTo(lx + Math.cos(hAng) * 10, vy + Math.sin(hAng) * 10);
    ctx.stroke();
    valvePt = { x: lx, y: vy };

    // Small analog pressure gauge above valve
    const gx = lx + dir * 2, gy = vy - 34, gr = 18;
    ctx.strokeStyle = darken(steel, 0.35); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, vy - 9); ctx.lineTo(gx, gy + gr); ctx.stroke();
    ctx.beginPath(); ctx.arc(gx, gy, gr, 0, TAU); ctx.fillStyle = steel; ctx.fill();
    ctx.strokeStyle = darken(steel, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
    const face = lighten(mix(c.bgSurface, c.label, 0.1), isDay(c) ? 0.08 : 0.72);
    ctx.beginPath(); ctx.arc(gx, gy, gr - 4, 0, TAU); ctx.fillStyle = face; ctx.fill();
    // Needle: left (-135 deg) = 0 (vacuum), right (-45 deg) = 1 (air)
    const nAng = -Math.PI * 0.8 + pressure * Math.PI * 0.6;
    ctx.strokeStyle = vacuum ? c.s3 : c.bad; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(nAng) * (gr - 6), gy + Math.sin(nAng) * (gr - 6)); ctx.stroke();
    ctx.beginPath(); ctx.arc(gx, gy, 2.5, 0, TAU); ctx.fillStyle = darken(steel, 0.5); ctx.fill();
    gaugePt = { x: gx, y: gy, r: gr };
  }

  let labelBox = null;
  if (o.label) {
    labelBox = drawBadgePill(ctx, c, o.label, cx, topY - 22, {
      bg: vacuum ? c.s7 : c.s8, size: o.labelSize ?? 26,
    });
  }
  ctx.restore();

  const topDropY = intTop + 18;
  const floorY = intBot - 12;
  return {
    interior: {
      x0: x0 + 6, y0: intTop, w: w - 12, h: intBot - intTop,
      topDropY, floorY,
      yAt: (yNorm) => topDropY + clamp01(yNorm) * (floorY - topDropY),
    },
    valve: valvePt,
    gauge: gaugePt,
    labelBox,
    box: { x0: x0 - 20, y0: topY, w: w + 40, h: h + 12 },
  };
}

/**
 * drawTwinDropTubes(ctx, c, o)
 * Draws a matched pair of side-by-side glass drop tubes (e.g., Air vs Vacuum).
 * o: { cx = 340, gap = 196, topY = 96, w = 138, h = 326,
 *      left: { vacuum, label, ... }, right: { vacuum, label, ... } }
 */
export function drawTwinDropTubes(ctx, c, o = {}) {
  const cx = o.cx ?? 340, gap = o.gap ?? 196, topY = o.topY ?? 96, w = o.w ?? 138, h = o.h ?? 326;
  const left = drawDropTube(ctx, c, {
    cx: cx - gap / 2, topY, w, h, vacuum: false, valveSide: -1, label: 'Air', seed: 11, ...(o.left ?? {}),
  });
  const right = drawDropTube(ctx, c, {
    cx: cx + gap / 2, topY, w, h, vacuum: true, valveSide: 1, label: 'Vacuum', seed: 29, ...(o.right ?? {}),
  });
  return { left, right };
}

/**
 * drawFlatPaperSheet(ctx, c, o)
 * Chunky curved flat paper sheet (wide cross-sectional area) with subtle flutter tilt & highlight.
 * o: { x, y, w = 52, h = 14, flutter = 0 (rad) }
 */
export function drawFlatPaperSheet(ctx, c, o = {}) {
  const x = o.x ?? 200, y = o.y ?? 200, w = o.w ?? 52, h = o.h ?? 13, fl = o.flutter ?? 0;
  const col = paperOf(c), rim = darken(col, 0.42);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(fl);
  const arch = Math.sin(fl * 2.5) * 4;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h * 0.25);
  ctx.quadraticCurveTo(0, -h * 0.85 + arch, w / 2, -h * 0.25);
  ctx.lineTo(w / 2 - 4, h * 0.45);
  ctx.quadraticCurveTo(0, -h * 0.1 + arch, -w / 2 + 4, h * 0.45);
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
  // Ruled paper crease line
  ctx.strokeStyle = alpha(c.s1, 0.45); ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-w * 0.34, 0); ctx.quadraticCurveTo(0, -h * 0.3 + arch, w * 0.34, 0); ctx.stroke();
  ctx.restore();
  return { x, y, w, h };
}

/**
 * drawCrumpledPaperBall(ctx, c, o)
 * Chunky faceted crumpled paper ball (same paper tone & mass, tiny cross-sectional area).
 * o: { x, y, r = 13 }
 */
export function drawCrumpledPaperBall(ctx, c, o = {}) {
  const x = o.x ?? 260, y = o.y ?? 200, r = o.r ?? 13;
  const col = paperOf(c), rim = darken(col, 0.42);
  const verts = [
    [-0.95, -0.2], [-0.62, -0.82], [0.1, -0.98], [0.78, -0.68],
    [0.98, 0.08], [0.64, 0.8], [-0.08, 0.96], [-0.78, 0.65],
  ];
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  verts.forEach(([vx, vy], i) => (i ? ctx.lineTo(vx * r, vy * r) : ctx.moveTo(vx * r, vy * r)));
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = darken(col, 0.18); ctx.fillRect(-r, r * 0.15, r * 2, r);
  ctx.restore();
  ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
  // Inner crumple creases
  ctx.strokeStyle = darken(col, 0.32); ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r * 0.45, -r * 0.25); ctx.lineTo(r * 0.1, r * 0.12); ctx.lineTo(r * 0.52, -r * 0.28);
  ctx.moveTo(r * 0.1, r * 0.12); ctx.lineTo(-r * 0.18, r * 0.58);
  ctx.stroke();
  ctx.restore();
  return { x, y, r };
}

/**
 * drawEqualMassBadge(ctx, c, x, y, o)
 * Crisp >= 26 px badge highlighting that sheet & crumpled ball have identical mass.
 */
export function drawEqualMassBadge(ctx, c, x, y, o = {}) {
  return drawBadgePill(ctx, c, o.text ?? 'Same mass (5 g)', x, y, {
    bg: o.bg ?? c.gold, size: o.size ?? 26, avoid: o.avoid, frame: o.frame,
  });
}
