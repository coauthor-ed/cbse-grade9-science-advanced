// RingThreadKit.js - the drawing kit shared by L05's two whirl scenes (WhirlRingScene,
// WhirlRingCutScene): one top-down apparatus and one pair of arrow conventions.
// A pivot (a fingertip, or the Sun) with a thread out to a steel ring; two arrows ride the
// ring at a right angle: "pull" along the thread toward the pivot, "velocity" on the tangent.
// The sense of the swing is fixed: the tangent always points the way the ring travels, so a
// cut leaves the ring along exactly the arrow it was carrying.
// Pure drawing: nothing here reads a beat, a dial or the clock. Colours come from `c`.
import { alpha, mix, clamp, pill, vectorArrow } from 'simulations/base/kit/SimLook.js';

export const RING_R = 13;      // the steel ring's drawn radius, px
export const PIVOT_R = 8;      // the fingertip's drawn radius, px
export const PULL_PX = 42;     // the default pull arrow length, px
export const VEL_PX = 54;      // the default velocity arrow length, px
export const BALANCE_REV = 2.0; // rev/s: below this the thread goes slack (both scenes' model, not a measured value)
const TAU = Math.PI * 2;

export const pullCol = (c) => c.gold;   // the pull is the thread's tension (or the Sun's)
export const velCol = (c) => c.s4;      // the velocity, and the straight flight it carries

export function orbitPoint(cx, cy, r, ang) {
  return { x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r };
}

/** Unit vector from the ring toward the pivot (call it t); the tangent is (t.y, -t.x). */
export function threadUnit(ring, pivot) {
  const dx = pivot.x - ring.x, dy = pivot.y - ring.y;
  const d = Math.hypot(dx, dy) || 1;
  return { x: dx / d, y: dy / d };
}

/** Unit tangent at a ring angle, pointing the way the swing travels (screen coords). */
export function tangentUnit(ang) {
  return { x: -Math.sin(ang), y: Math.cos(ang) };
}

/** 'finger': a fingertip seen from above. 'sun': a lit disc with short rays. */
export function drawPivot(ctx, c, x, y, kind = 'finger') {
  ctx.save();
  if (kind === 'sun') {
    ctx.fillStyle = alpha(c.gold, 0.15);
    ctx.beginPath(); ctx.arc(x, y, 46, 0, TAU); ctx.fill();
    ctx.strokeStyle = alpha(c.gold, 0.55);
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.2;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * 30, y + Math.sin(a) * 30);
      ctx.lineTo(x + Math.cos(a) * 36, y + Math.sin(a) * 36);
      ctx.stroke();
    }
    ctx.fillStyle = mix(c.gold, c.label, 0.16);
    ctx.beginPath(); ctx.arc(x, y, 24, 0, TAU); ctx.fill();
    ctx.strokeStyle = mix(c.gold, c.bgDeep, 0.3);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = alpha(c.label, 0.45);
    ctx.beginPath(); ctx.arc(x - 7, y - 8, 7, 0, TAU); ctx.fill();
    ctx.restore();
    return { r: 24 };
  }
  ctx.fillStyle = mix(c.labelMuted, c.label, 0.42);
  ctx.beginPath(); ctx.arc(x, y, PIVOT_R, 0, TAU); ctx.fill();
  ctx.strokeStyle = mix(c.labelMuted, c.bgDeep, 0.32);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = alpha(c.label, 0.6);
  ctx.beginPath(); ctx.arc(x - 2.3, y - 2.7, 2.5, 0, TAU); ctx.fill();
  ctx.restore();
  return { r: PIVOT_R };
}

/** The steel ring: a flat annulus, one cushion shade, one key-light arc. */
export function drawRing(ctx, c, x, y, r = RING_R) {
  ctx.save();
  ctx.fillStyle = c.glass;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = c.bgDeep;                        // the hole: the floor shows through
  ctx.beginPath(); ctx.arc(x, y, r * 0.5, 0, TAU); ctx.fill();
  ctx.strokeStyle = mix(c.glass, c.bgDeep, 0.4);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 1, 0, TAU); ctx.stroke();
  ctx.strokeStyle = alpha(c.label, 0.7);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r - 3, Math.PI * 1.02, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
}

/**
 * A thread from (x0,y0) to (x1,y1). o: { slack 0..1 (0 = taut), cutAt 0..1 (draws only that far,
 * then a frayed end), t (seconds, ripples the slack), col, width }. Returns the drawn end.
 */
export function drawThread(ctx, c, x0, y0, x1, y1, o = {}) {
  const len = Math.hypot(x1 - x0, y1 - y0) || 1;
  const ux = (x1 - x0) / len, uy = (y1 - y0) / len;
  const slack = clamp(o.slack ?? 0, 0, 1);
  const end = o.cutAt ? clamp(o.cutAt, 0.05, 1) : 1;
  const amp = slack * Math.min(12, len * 0.1);
  const humps = Math.max(2, Math.round(len / 34));
  const seg = 24;
  ctx.save();
  ctx.strokeStyle = o.col ?? c.gold;
  ctx.lineWidth = o.width ?? 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i <= seg; i++) {
    const f = (i / seg) * end;
    const off = amp * Math.sin(f * humps * TAU + (o.t ?? 0) * 2.2) * Math.sin(Math.PI * f);
    const qx = x0 + ux * len * f - uy * off;
    const qy = y0 + uy * len * f + ux * off;
    if (i) ctx.lineTo(qx, qy); else ctx.moveTo(qx, qy);
  }
  ctx.stroke();
  ctx.restore();
  return { x: x0 + ux * len * end, y: y0 + uy * len * end, ang: Math.atan2(uy, ux) };
}

/** Three short strands at a severed thread end. */
export function drawFray(ctx, c, x, y, ang, len = 10, t = 0, col) {
  ctx.save();
  ctx.strokeStyle = col ?? c.gold;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let k = -1; k <= 1; k++) {
    const a = ang + k * 0.38;
    const l = len * (0.78 + 0.22 * Math.sin((t ?? 0) * 3 + k * 2));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(
      x + Math.cos(a) * l * 0.6 - k * 2,
      y + Math.sin(a) * l * 0.6 + k * 2,
      x + Math.cos(a) * l,
      y + Math.sin(a) * l,
    );
    ctx.stroke();
  }
  ctx.restore();
}

/** The kept path: the dashed circle the pull was holding the object on. */
export function drawKeptPath(ctx, c, cx, cy, r, o = {}) {
  ctx.save();
  ctx.strokeStyle = alpha(c.labelMuted, o.alpha ?? 0.6);
  ctx.lineWidth = o.width ?? 2;
  ctx.setLineDash(o.dash ?? [7, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.stroke();
  ctx.restore();
}

/** A small right-angle mark between two unit directions, drawn at (x, y). */
export function drawRightAngle(ctx, c, x, y, a, b, col, s = 11) {
  ctx.save();
  ctx.strokeStyle = alpha(col, 0.85);
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + a.x * s, y + a.y * s);
  ctx.lineTo(x + (a.x + b.x) * s, y + (a.y + b.y) * s);
  ctx.lineTo(x + b.x * s, y + b.y * s);
  ctx.stroke();
  ctx.restore();
}

/**
 * The two arrows that ride the ring. (x, y) is the ring's centre, (tx, ty) the unit thread
 * direction, threadUnit(ring, pivot). o: { pullA, velA, labels, pullLen, velLen }.
 * Each arrow starts at the ring's edge; the right-angle mark is drawn while both show.
 */
export function drawRideArrows(ctx, c, x, y, tx, ty, o = {}) {
  const vx = ty, vy = -tx;                       // tangent: the way the swing travels
  const pullA = o.pullA ?? 1, velA = o.velA ?? 1;
  const pin = pullCol(c), vel = velCol(c);
  const labels = o.labels !== false;
  const pl = o.pullLen ?? PULL_PX, vl = o.velLen ?? VEL_PX;
  if (pullA > 0.02) {
    const sx = x + tx * (RING_R + 2), sy = y + ty * (RING_R + 2);
    vectorArrow(ctx, c, sx, sy, { angle: Math.atan2(ty, tx), length: pl, col: pin, width: 4, head: 11, alpha: pullA });
    if (labels) pill(ctx, c, 'pull', sx + tx * pl * 0.5 - vx * 26, sy + ty * pl * 0.5 - vy * 26, { bg: pin, size: 14, alpha: pullA });
  }
  if (velA > 0.02) {
    const sx = x + vx * (RING_R + 2), sy = y + vy * (RING_R + 2);
    vectorArrow(ctx, c, sx, sy, { angle: Math.atan2(vy, vx), length: vl, col: vel, width: 4, head: 11, alpha: velA });
    if (labels) pill(ctx, c, 'velocity', sx + vx * vl * 0.55 - tx * 18, sy + vy * vl * 0.55 - ty * 18, { bg: vel, size: 14, alpha: velA });
  }
  if (pullA > 0.15 && velA > 0.15) drawRightAngle(ctx, c, x, y, { x: tx, y: ty }, { x: vx, y: vy }, mix(pin, vel, 0.5));
  return { pullA, velA };
}
