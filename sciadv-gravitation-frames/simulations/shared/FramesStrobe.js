// FramesStrobe.js - Shared strobe strips (inclined ramp + flat road), 1-second mark dots
// (always including t=0), tick-by-tick drop stepper, animated interval gap brackets
// (s_n vs s(n) and subtraction brackets), and live stopwatch readout. Theme tokens ONLY.
import {
  W, mix, alpha, lighten, darken, luma, inkOn, font, rr, clamp, clamp01, outBack,
} from 'simulations/base/kit/SimLook.js';
import { trackSpec, drawTrack } from 'simulations/base/kit/SimTrack.js';
import { drawStopwatch } from 'simulations/base/kit/SimApparatus.js';

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const SIZE = 26;
const fmt = (v) => (Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v)) : String(+v.toFixed(1)));
const toneOf = (c, t) => (typeof t === 'number' ? c['s' + (((Math.max(1, t | 0) - 1) % 8) + 1)] : (c[t] ?? c.annot));

function haloText(ctx, c, text, x, y, o = {}) {
  const size = Math.max(14, o.size ?? SIZE);
  ctx.save();
  ctx.font = font(c, o.weight ?? 800, size, o.display ?? true);
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.globalAlpha *= clamp01(o.alpha ?? 1);
  ctx.strokeStyle = alpha(c.bgSurface, 0.94);
  ctx.lineWidth = Math.max(5, size * 0.28);
  ctx.strokeText(String(text), x, y);
  ctx.fillStyle = o.col ?? c.label;
  ctx.fillText(String(text), x, y);
  const w = ctx.measureText(String(text)).width;
  ctx.restore();
  return { x0: x - w / 2, y0: y - size * 0.6, w, h: size * 1.2 };
}

// ---- Pure Kinematics & Tick-by-Tick Strobe Helpers -------------------------------------

/** Exact positions at i = 0, 1, ..., n seconds (ALWAYS includes t = 0!). */
export function strobePositions(u, a, n, dt = 1) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i * dt;
    out.push(u * t + 0.5 * a * t * t);
  }
  return out;
}

/** Exact distance covered during the n-th second (n >= 1): s_n = u + (a/2)*(2n - 1). */
export function nthSecondGap(u, a, n) {
  if (n < 1) return 0;
  return u + 0.5 * a * (2 * n - 1);
}

/**
 * strobeAtTime(u, a, t, maxT, dt)
 * Pure stateless tick-by-tick drop helper synced to elapsed time `t`.
 * Returns current car position/speed plus every dropped strobe dot (including i=0 at t=0)
 * with spring pop-in factor `pop` (0..1) so newly dropped marks animate cleanly and settle.
 */
export function strobeAtTime(u, a, t, maxT = 4, dt = 1) {
  const tt = clamp(t, 0, maxT);
  const done = tt >= maxT - 1e-4;
  const carPos = u * tt + 0.5 * a * tt * tt;
  const carV = u + a * tt;
  const lastIdx = Math.floor(tt / dt + 1e-9);
  const dots = [];
  for (let i = 0; i <= lastIdx; i++) {
    const tMark = i * dt;
    const pos = u * tMark + 0.5 * a * tMark * tMark;
    const age = tt - tMark;
    const pop = (i === 0 || done) ? 1 : outBack(clamp01(age / 0.26));
    dots.push({ i, tMark, pos, age, pop });
  }
  return { t: tt, carPos, carV, dots, activeCount: dots.length, done };
}

// ---- Strobe Strip Geometry (Flat Road OR Inclined Ramp) --------------------------------

/**
 * strobeStripSpec(o)
 * Builds a unified coordinate mapping for either a flat road/track or an inclined ramp.
 * o: { from = 0, to = 20, x0 = 60, x1 = 620, y0 = 330, slopeDeg = 0 }
 * Returns { toPt(m), toPx(m), slopeRad, tangent, normal, lenPx, from, to, y, x0, x1 }.
 */
export function strobeStripSpec(o = {}) {
  const from = o.from ?? 0, to = o.to ?? 20;
  const x0 = o.x0 ?? 60, x1 = o.x1 ?? 620, y0 = o.y0 ?? 330;
  const slopeRad = (o.slopeDeg ?? 0) * D2R;
  const lenPx = Math.abs(x1 - x0) / Math.max(0.2, Math.cos(slopeRad));
  const tx = Math.cos(slopeRad), ty = Math.sin(slopeRad);
  const nx = ty, ny = -tx; // upward normal from strip
  const span = Math.max(1e-6, to - from);
  const toDist = (m) => ((m - from) / span) * lenPx;
  const toPt = (m, lift = 0) => {
    const s = toDist(m);
    return { x: x0 + tx * s + nx * lift, y: y0 + ty * s + ny * lift };
  };
  return {
    from, to, x0, x1, y0, y: y0, slopeRad, lenPx,
    tangent: { x: tx, y: ty }, normal: { x: nx, y: ny },
    scale: lenPx / span,
    toPx: (m) => x0 + tx * toDist(m),
    toPt,
  };
}

/**
 * drawStrobeStrip(ctx, c, spec, o)
 * Draws either a flat Quill road/track (via SimTrack.drawTrack) or an inclined strobe ramp.
 * o: { kind: 'road' | 'track' | 'ramp', every, unit = 'm', size = 26, ticks = true, scroll }
 */
export function drawStrobeStrip(ctx, c, spec, o = {}) {
  const kind = o.kind ?? (Math.abs(spec.slopeRad) > 0.01 ? 'ramp' : 'road');
  if (kind !== 'ramp' && Math.abs(spec.slopeRad) < 0.01) {
    const tSpec = trackSpec({ from: spec.from, to: spec.to, x0: spec.x0, x1: spec.x1, y: spec.y0 });
    return drawTrack(ctx, c, tSpec, {
      kind, every: o.every, unit: o.unit ?? 'm', size: o.size ?? SIZE, ticks: o.ticks, scroll: o.scroll, origin: o.origin,
    });
  }

  // Inclined ramp strip with wooden/slate body, support leg, and metre ticks
  const th = o.thickness ?? 24;
  const wood = darken(mix(c.s8, c.s2, 0.45), luma(c.bgDeep) > 0.5 ? 0.16 : 0.32);
  const pEnd = spec.toPt(spec.to, 0);
  const groundY = Math.max(spec.y0, pEnd.y) + th + 16;

  ctx.save();
  if (Math.abs(spec.slopeRad) > 0.01) {
    const legX = spec.slopeRad > 0 ? spec.x0 + 28 : pEnd.x - 28;
    const legY = spec.slopeRad > 0 ? spec.y0 + th : pEnd.y + th;
    rr(ctx, legX - 20, legY - 4, 40, groundY - legY + 4, 5);
    ctx.fillStyle = darken(wood, 0.22); ctx.fill();
    ctx.strokeStyle = darken(wood, 0.48); ctx.lineWidth = 2.5; ctx.stroke();
  }
  ctx.translate(spec.x0, spec.y0);
  ctx.rotate(spec.slopeRad);
  rr(ctx, -6, 4, spec.lenPx + 12, th, 6); ctx.fillStyle = darken(wood, 0.44); ctx.fill();
  rr(ctx, -6, 0, spec.lenPx + 12, th, 6); ctx.fillStyle = wood; ctx.fill();
  ctx.save(); rr(ctx, -6, 0, spec.lenPx + 12, th, 6); ctx.clip();
  ctx.fillStyle = darken(wood, 0.18); ctx.fillRect(-6, th * 0.62, spec.lenPx + 12, th);
  ctx.fillStyle = alpha(lighten(wood, 0.42), 0.7); ctx.fillRect(-2, 2, spec.lenPx + 4, 3);
  ctx.restore();
  rr(ctx, -6, 0, spec.lenPx + 12, th, 6); ctx.strokeStyle = darken(wood, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();

  if (o.ticks !== false) {
    const span = spec.to - spec.from;
    const every = o.every ?? (span <= 10 ? 2 : span <= 25 ? 5 : 10);
    const size = o.size ?? SIZE;
    for (let m = Math.ceil(spec.from / every) * every; m <= spec.to + 1e-9; m += every) {
      const p0 = spec.toPt(m, -th);
      const p1 = spec.toPt(m, -th - 10);
      ctx.save();
      ctx.strokeStyle = c.label; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      ctx.restore();
      const lbl = m + every > spec.to + 1e-9 ? `${fmt(m)} ${o.unit ?? 'm'}` : fmt(m);
      const lp = spec.toPt(m, -th - 28);
      haloText(ctx, c, lbl, lp.x, lp.y, { size, col: m === 0 ? c.annot : c.label });
    }
  }
  return { groundY, start: { x: spec.x0, y: spec.y0 }, end: pEnd };
}

/**
 * drawStrobeDots(ctx, c, spec, dots, o)
 * Draws 1-second mark dots (ALWAYS including t = 0) along a flat or inclined strobe strip,
 * with non-overlapping staggered time labels (`0 s`, `1 s`, ...).
 * dots: array of numbers (positions) OR objects `{ i, tMark, pos, pop }` from `strobeAtTime`.
 */
export function drawStrobeDots(ctx, c, spec, dots, o = {}) {
  const col = toneOf(c, o.tone ?? 'annot');
  const size = o.size ?? SIZE;
  const lift = o.lift ?? 0;
  const rBase = o.r ?? 8.5;
  const showLabels = o.labels !== false;
  const rowEnds = [];
  const drawn = [];

  for (let idx = 0; idx < dots.length; idx++) {
    const d = typeof dots[idx] === 'number' ? { i: idx, tMark: idx * (o.dt ?? 1), pos: dots[idx], pop: 1 } : dots[idx];
    const p = spec.toPt(d.pos, lift);
    const r = Math.max(2, rBase * (d.pop ?? 1));
    ctx.save();
    ctx.beginPath(); ctx.arc(p.x, p.y, r + 2, 0, TAU);
    ctx.fillStyle = alpha(c.bgSurface, 0.85); ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU);
    ctx.fillStyle = d.i === 0 ? c.s1 : col; ctx.fill();
    ctx.strokeStyle = darken(d.i === 0 ? c.s1 : col, 0.45);
    ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x - r * 0.28, p.y - r * 0.28, r * 0.26, 0, TAU);
    ctx.fillStyle = alpha(lighten(col, 0.6), 0.85); ctx.fill();
    ctx.restore();

    let lblBox = null;
    if (showLabels) {
      const txt = o.timeLabels?.[idx] ?? `${fmt(d.tMark)} s`;
      const estW = txt.length * size * 0.58 + 10;
      let row = 0;
      while (rowEnds[row] != null && rowEnds[row] > p.x - estW / 2 - 6) row++;
      rowEnds[row] = p.x + estW / 2;
      const lp = spec.toPt(d.pos, lift + 26 + row * (size + 8));
      if (row > 0) {
        ctx.save();
        ctx.strokeStyle = alpha(c.labelMuted, 0.55); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p.x, p.y - r); ctx.lineTo(lp.x, lp.y + size * 0.45); ctx.stroke();
        ctx.restore();
      }
      lblBox = haloText(ctx, c, txt, clamp(lp.x, 42, W - 42), lp.y, { size, col: c.label });
    }
    drawn.push({ ...d, x: p.x, y: p.y, labelBox: lblBox });
  }
  return drawn;
}

/**
 * drawGapBrackets(ctx, c, spec, positions, o)
 * Draws interval gap brackets (`s_n`) between adjacent strobe dots OR a cumulative total
 * bracket (`s(n)`) from position[0] to position[end].
 * o: { mode: 'interval' | 'total', lift = 72, unit = 'm', focusIdx = null, tone = 2,
 *      size = 26, reveal = 1 (0..1 animation), labels: [str] }
 */
export function drawGapBrackets(ctx, c, spec, positions, o = {}) {
  if (!positions || positions.length < 2) return [];
  const mode = o.mode ?? 'interval';
  const lift = o.lift ?? 72;
  const size = o.size ?? SIZE;
  const unit = o.unit ?? 'm';
  const col = toneOf(c, o.tone ?? 2);
  const ink = typeof o.tone === 'number' ? (c['s' + o.tone + 'ink'] ?? col) : col;
  const reveal = clamp01(o.reveal ?? 1);
  const pairs = mode === 'total'
    ? [[positions[0], positions[positions.length - 1], 0]]
    : positions.slice(0, -1).map((m0, i) => [m0, positions[i + 1], i]);

  const out = [];
  for (const [m0, m1, i] of pairs) {
    const isFocus = o.focusIdx != null && o.focusIdx === i;
    const dim = o.focusIdx != null && !isFocus ? 0.56 : 1;
    const m1Anim = m0 + (m1 - m0) * reveal;
    const a = spec.toPt(m0, lift);
    const b = spec.toPt(m1Anim, lift);
    const aFoot = spec.toPt(m0, lift - 10);
    const bFoot = spec.toPt(m1Anim, lift - 10);
    const bCol = isFocus ? c.annot : col;
    const tCol = isFocus ? c.annot : ink;

    ctx.save();
    ctx.globalAlpha *= dim;
    ctx.strokeStyle = bCol;
    ctx.lineWidth = isFocus ? 4.5 : 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(aFoot.x, aFoot.y);
    ctx.lineTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(bFoot.x, bFoot.y);
    ctx.stroke();
    ctx.restore();

    const spanPx = Math.hypot(b.x - a.x, b.y - a.y);
    const txt = o.labels?.[i] ?? `${fmt(Math.abs(m1 - m0))} ${unit}`;
    const stagger = spanPx < txt.length * size * 0.62 ? (i % 2) * (size + 6) : 0;
    const mid = spec.toPt((m0 + m1Anim) * 0.5, lift + 20 + stagger);
    const box = haloText(ctx, c, txt, clamp(mid.x, 36, W - 36), mid.y, { size, col: tCol, alpha: dim * reveal });
    out.push({ m0, m1, a, b, label: txt, box });
  }
  return out;
}

/**
 * drawStopwatchReadout(ctx, c, o)
 * Live stopwatch readout (`style: 'dial' | 'digital'`). Uses SimApparatus.drawStopwatch for
 * 'dial' or a chunky Fredoka digital stopwatch card for 'digital' (both >= 26 px text).
 */
export function drawStopwatchReadout(ctx, c, o = {}) {
  const sec = o.seconds ?? 0;
  const txt = o.text ?? `${sec.toFixed(o.decimals ?? 1)} s`;
  if (o.style === 'dial') {
    return drawStopwatch(ctx, c, {
      x: o.x ?? 580, y: o.y ?? 100, r: o.r ?? 50, seconds: sec,
      dialSeconds: o.dialSeconds ?? 10, text: txt, size: o.size ?? SIZE, tone: o.tone,
    });
  }
  const x = o.x ?? 560, y = o.y ?? 64, size = Math.max(SIZE, o.size ?? 28);
  const w = o.w ?? 132, h = o.h ?? 50;
  const bezel = mix(c.waste, c.stroke, 0.35);
  const screen = mix(c.bgDeep, c.label, 0.12);
  ctx.save();
  // Top crown button
  rr(ctx, x - 16, y - h / 2 - 9, 32, 10, 4);
  ctx.fillStyle = c.gold; ctx.fill();
  ctx.strokeStyle = darken(c.gold, 0.45); ctx.lineWidth = 2; ctx.stroke();
  // Case with lip
  rr(ctx, x - w / 2, y - h / 2 + 4, w, h, 12); ctx.fillStyle = darken(bezel, 0.45); ctx.fill();
  rr(ctx, x - w / 2, y - h / 2, w, h, 12); ctx.fillStyle = bezel; ctx.fill();
  ctx.strokeStyle = darken(bezel, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  // Digital face
  rr(ctx, x - w / 2 + 7, y - h / 2 + 7, w - 14, h - 14, 7);
  ctx.fillStyle = screen; ctx.fill();
  ctx.font = font(c, 800, size, true);
  ctx.fillStyle = inkOn(c, screen);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(txt, x, y + 1);
  ctx.restore();
  return { x0: x - w / 2, y0: y - h / 2 - 9, w, h: h + 13 };
}
