// FramesTorque.js - Shared torque & turning-effect apparatus for L08:
// top-down classroom door (ALWAYS left hinge per D07), nut + adjustable spanner,
// crowbar on triangular fulcrum + rock, and slotted seesaw/balance beam with hanging
// weights & angled pull rope + live theta arc. Theme tokens ONLY.
import {
  mix, alpha, lighten, darken, luma, inkOn, font, rr, ellipse, drawShadow, clamp, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { drawArrow, drawAngleArc, drawBadgePill } from './FramesArrows.js';

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const isDay = (c) => luma(c.bgDeep) > 0.5;
const steelOf = (c) => (isDay(c) ? lighten(mix(c.waste, c.glass, 0.3), 0.3) : lighten(mix(c.waste, c.glass, 0.3), 0.14));
const woodOf = (c) => darken(mix(c.s8, c.s2, 0.48), isDay(c) ? 0.14 : 0.3);
const wallOf = (c) => (isDay(c) ? lighten(c.waste, 0.34) : lighten(c.waste, 0.12));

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
  ctx.fillStyle = alpha(lighten(col, 0.44), 0.72);
  rr(ctx, x + 5, y + 2, Math.max(4, w - 10), Math.max(3, h * 0.16), 2); ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, r);
  ctx.strokeStyle = darken(col, 0.44); ctx.lineWidth = o.lw ?? 2.5; ctx.stroke();
}

// ---- Pure Torque Physics & Motion Helpers ----------------------------------------------

/** Exact torque magnitude tau = F * d * sin(thetaDeg). */
export function computeTorque(F, d, thetaDeg = 90) {
  return F * d * Math.sin(thetaDeg * D2R);
}

/**
 * doorSwingAngle(tau, t, o)
 * Pure stateless door swing angle (radians; negative = swings open upward/into room around left hinge).
 * Strictly proportional to torque: sticks at 0 when tau === 0 (d = 0 or theta = 0/180 deg).
 */
export function doorSwingAngle(tau, t, o = {}) {
  const maxRad = (o.maxDeg ?? 58) * D2R;
  const tauRef = o.tauRef ?? 20;
  if (Math.abs(tau) < 1e-4) return 0;
  const target = clamp(tau / tauRef, -1, 1) * maxRad;
  const tt = Math.max(0, t);
  const dur = o.dur ?? 0.9;
  const u = clamp01(tt / dur);
  // Smooth ease-out with slight spring settle
  const ease = u >= 1 ? 1 : 1 - Math.exp(-5.2 * u) * Math.cos(3.2 * u);
  return -target * ease;
}

/**
 * wrenchTurnStep(tau, threshold, t, o)
 * If tau < threshold -> brief effort shake that settles back to 0 (nut refuses to budge).
 * If tau >= threshold -> smooth turn proportional to excess torque, landing cleanly at rest.
 */
export function wrenchTurnStep(tau, threshold, t, o = {}) {
  const tt = Math.max(0, t);
  const dur = o.dur ?? 1.0;
  const u = clamp01(tt / dur);
  if (Math.abs(tau) < threshold) {
    // Effort wiggle that settles cleanly to 0
    const shake = u >= 1 ? 0 : Math.sin(u * Math.PI * 4) * (1 - u) * 0.045 * Math.sign(tau || 1);
    return { angle: shake, turned: false, stuck: true };
  }
  const excess = clamp((Math.abs(tau) - threshold) / Math.max(1, threshold), 0.35, 1.4);
  const target = excess * ((o.turnDeg ?? 55) * D2R) * Math.sign(tau);
  const ease = u * u * (3 - 2 * u);
  return { angle: target * ease, turned: u >= 0.95, stuck: false };
}

/**
 * beamTipAngle(netTorque, t, o)
 * Smooth damped balance-beam tilt (radians; + = clockwise / right side down).
 * Settles level (0) when netTorque === 0, or leans cleanly proportional to netTorque.
 */
export function beamTipAngle(netTorque, t, o = {}) {
  const maxRad = (o.maxDeg ?? 18) * D2R;
  const scale = o.scale ?? 12;
  const target = maxRad * Math.tanh(netTorque / scale);
  const tt = Math.max(0, t);
  const dur = o.dur ?? 1.1;
  if (tt >= dur) return target;
  const u = tt / dur;
  const env = Math.exp(-3.8 * u) * Math.cos(5.2 * u);
  return target * (1 - env);
}

// ---- 1. Top-Down Classroom Door (ALWAYS Left Hinge per D07) ----------------------------

/**
 * drawTopDownDoor(ctx, c, o)
 * Top-down classroom door ALWAYS hinged at the LEFT end (hingeX, hingeY), opening upward
 * (negative `openAngle` in radians). Includes wall frame jambs, circular steel hinge pin,
 * chunky wooden door slab, brass handle near outer right edge, swing arc, and optional
 * push-point markers & force arrow + live theta angle arc.
 * o: { hingeX = 160, hingeY = 300, width = 260, thick = 20, openAngle = 0,
 *      markers: [frac0..1], activeFrac = null, force: null | { frac, forceN, angleDeg, scale, label },
 *      showSwingArc = true, showWall = true }
 * Returns { hinge, handle, tip, pushAt(frac), box }.
 */
export function drawTopDownDoor(ctx, c, o = {}) {
  const hx = o.hingeX ?? 160, hy = o.hingeY ?? 300;
  const L = o.width ?? 260, th = o.thick ?? 20;
  const ang = o.openAngle ?? 0; // negative = opens upward into room
  const wood = woodOf(c), wall = wallOf(c), steel = steelOf(c);
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const pushAt = (frac) => ({ x: hx + ca * L * frac, y: hy + sa * L * frac });

  ctx.save();
  // Faint floor swing arc showing the door's sweep
  if (o.showSwingArc !== false) {
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.45);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hx, hy, L, -Math.PI * 0.42, 0);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Left & right wall jambs forming the doorway
  if (o.showWall !== false) {
    cushionRect(ctx, hx - 76, hy - th * 0.7, 72, th * 1.4, 5, wall);
    cushionRect(ctx, hx + L + 8, hy - th * 0.7, 72, th * 1.4, 5, wall);
  }

  // Wooden door slab rotated cleanly about the LEFT hinge (hx, hy)
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(ang);
  cushionRect(ctx, 0, -th / 2, L, th, 6, wood, { lip: 3, shade: 0.2 });
  // Wood grain inner accent line
  ctx.strokeStyle = alpha(darken(wood, 0.35), 0.55); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(L - 18, 0); ctx.stroke();
  // Brass door handles on both faces near the right free edge
  const hPos = L * 0.88;
  for (const sy of [-1, 1]) {
    rr(ctx, hPos - 14, sy * (th / 2 + 1) - (sy > 0 ? 0 : 7), 28, 7, 3.5);
    ctx.fillStyle = c.gold; ctx.fill();
    ctx.strokeStyle = darken(c.gold, 0.45); ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.restore();

  // Left circular steel hinge pin (ALWAYS on the left!)
  ctx.beginPath(); ctx.arc(hx, hy, th * 0.58, 0, TAU);
  ctx.fillStyle = steel; ctx.fill();
  ctx.strokeStyle = darken(steel, 0.48); ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(hx, hy, th * 0.22, 0, TAU);
  ctx.fillStyle = darken(steel, 0.45); ctx.fill();

  // Optional push-point markers along the door
  if (Array.isArray(o.markers)) {
    for (const frac of o.markers) {
      const mp = pushAt(frac);
      const isAct = o.activeFrac != null && Math.abs(o.activeFrac - frac) < 0.03;
      ctx.beginPath(); ctx.arc(mp.x, mp.y, isAct ? 8 : 6, 0, TAU);
      ctx.fillStyle = isAct ? c.annot : c.s1; ctx.fill();
      ctx.strokeStyle = darken(isAct ? c.annot : c.s1, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
    }
  }
  ctx.restore();

  // Optional applied force arrow + live theta angle arc between lever arm and force
  let forceArrow = null, angleArc = null;
  if (o.force) {
    const frac = clamp01(o.force.frac ?? 0.88);
    const pt = pushAt(frac);
    // thetaDeg = angle between lever arm (door axis outward from hinge) and force direction
    // 90 deg = perpendicular pushing upward into room (-PI/2 relative to door)
    // 180 deg = pushing straight inward toward left hinge
    const thDeg = o.force.angleDeg ?? 90;
    const fRad = ang - thDeg * D2R;
    const len = o.force.length ?? clamp((o.force.forceN ?? 20) * (o.force.scale ?? 4.2), 36, 130);
    forceArrow = drawArrow(ctx, c, {
      x: pt.x, y: pt.y, angle: fRad, length: len, kind: o.force.kind ?? 'force',
      label: o.force.label, labelAt: 'tip', labelSize: o.force.labelSize ?? 26,
    });
    if (o.force.showAngle && thDeg > 1 && thDeg < 179) {
      angleArc = drawAngleArc(ctx, c, {
        cx: pt.x, cy: pt.y, r: 34, startAngle: ang, endAngle: fRad,
        label: o.force.angleLabel ?? `${Math.round(thDeg)}°`, labelSize: 26,
      });
    }
  }

  return {
    hinge: { x: hx, y: hy },
    handle: pushAt(0.88),
    tip: pushAt(1),
    pushAt,
    forceArrow,
    angleArc,
    box: { x0: hx - 76, y0: hy - L * 0.6, w: L + 160, h: L * 0.6 + th * 2 },
  };
}

// ---- 2. Hexagonal Nut + Adjustable Spanner ---------------------------------------------

/**
 * drawNutAndSpanner(ctx, c, o)
 * Hexagonal steel nut & bolt head at (cx, cy) with chunky steel spanner fitted over it,
 * rotated by `angle` (radians). Returns { nut, gripAt(frac), handleEnd, box }.
 */
export function drawNutAndSpanner(ctx, c, o = {}) {
  const cx = o.cx ?? 210, cy = o.cy ?? 260, len = o.len ?? 195, nutR = o.nutR ?? 22;
  const ang = o.angle ?? -0.18;
  const steel = steelOf(c), rim = darken(steel, 0.45);
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const gripAt = (frac) => ({ x: cx + ca * len * frac, y: cy + sa * len * frac });

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  // Spanner shaft
  cushionRect(ctx, nutR * 0.65, -12, len - nutR * 0.65, 24, 11, steel, { lip: 3 });
  // Inner grip recess slot on handle
  rr(ctx, nutR * 1.4, -5, len - nutR * 2.2, 10, 5);
  ctx.fillStyle = darken(steel, 0.16); ctx.fill();
  // Spanner C-jaw wrapping around nut
  ctx.beginPath();
  ctx.arc(0, 0, nutR * 1.55, 0.45, TAU - 0.45);
  ctx.lineTo(nutR * 0.4, -nutR * 0.72);
  ctx.lineTo(-nutR * 0.75, -nutR * 0.72);
  ctx.lineTo(-nutR * 0.75, nutR * 0.72);
  ctx.lineTo(nutR * 0.4, nutR * 0.72);
  ctx.closePath();
  ctx.fillStyle = steel; ctx.fill();
  ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();

  // Hexagonal brass/steel nut
  const nutCol = c.gold;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    const vx = Math.cos(a) * nutR, vy = Math.sin(a) * nutR;
    if (i === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
  }
  ctx.closePath();
  ctx.fillStyle = nutCol; ctx.fill();
  ctx.strokeStyle = darken(nutCol, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  // Inner threaded bolt circle
  ctx.beginPath(); ctx.arc(0, 0, nutR * 0.48, 0, TAU);
  ctx.fillStyle = darken(steel, 0.25); ctx.fill();
  ctx.strokeStyle = rim; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();

  return { nut: { x: cx, y: cy, r: nutR }, gripAt, handleEnd: gripAt(0.9) };
}

// ---- 3. Crowbar on Triangular Fulcrum + Rock -------------------------------------------

/**
 * drawCrowbarLever(ctx, c, o)
 * Wooden/iron crowbar resting on a chunky triangular orange fulcrum, wedged under a heavy rock.
 * o: { pivotX = 430, groundY = 390, shortArm = 72, longArm = 185, tiltAngle = -0.14 (rad, + lifts rock) }
 */
export function drawCrowbarLever(ctx, c, o = {}) {
  const px = o.pivotX ?? 430, gy = o.groundY ?? 390;
  const shortArm = o.shortArm ?? 72, longArm = o.longArm ?? 185;
  const ang = o.tiltAngle ?? -0.14; // tilting left end down (negative? wait: left is -x, down is +y -> CCW = negative ang raises right!)
  const fulH = o.fulcrumH ?? 48;
  const pivY = gy - fulH;
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const effortPt = { x: px - ca * longArm, y: pivY - sa * longArm };
  const rockTip = { x: px + ca * shortArm, y: pivY + sa * shortArm };
  const rockLift = Math.max(0, (gy - 22) - rockTip.y);

  ctx.save();
  drawShadow(ctx, c, px, gy + 2, 160, 7, 0.8);
  // Heavy dark boulder on right short arm
  const rx = px + shortArm + 22, ry = gy - 32 - rockLift * 0.65;
  const rockCol = darken(mix(c.waste, c.s8, 0.25), isDay(c) ? 0.16 : 0.26);
  ctx.beginPath();
  ctx.moveTo(rx - 44, ry + 30);
  ctx.quadraticCurveTo(rx - 48, ry - 18, rx - 10, ry - 34);
  ctx.quadraticCurveTo(rx + 36, ry - 36, rx + 46, ry + 4);
  ctx.quadraticCurveTo(rx + 48, ry + 32, rx + 18, ry + 34);
  ctx.closePath();
  ctx.fillStyle = rockCol; ctx.fill();
  ctx.strokeStyle = darken(rockCol, 0.45); ctx.lineWidth = 2.5; ctx.stroke();

  // Crowbar beam rotated about (px, pivY)
  ctx.save();
  ctx.translate(px, pivY);
  ctx.rotate(ang);
  cushionRect(ctx, -longArm, -10, longArm + shortArm, 16, 6, woodOf(c), { lip: 2 });
  ctx.restore();

  // Chunky triangular fulcrum block
  const fCol = c.s8;
  ctx.beginPath();
  ctx.moveTo(px, pivY);
  ctx.lineTo(px + 28, gy);
  ctx.lineTo(px - 28, gy);
  ctx.closePath();
  ctx.fillStyle = fCol; ctx.fill();
  ctx.strokeStyle = darken(fCol, 0.45); ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.arc(px, pivY + 2, 5, 0, TAU);
  ctx.fillStyle = steelOf(c); ctx.fill();
  ctx.restore();

  return { pivot: { x: px, y: pivY }, effortPoint: effortPt, rockPoint: rockTip, rockLift };
}

// ---- 4. Slotted Seesaw / Balance Beam with Weights & Angled Pull -----------------------

/**
 * drawTorqueBeam(ctx, c, o)
 * Chunky wooden seesaw / torque beam on a sturdy triangular A-frame pivot with marked
 * equal-distance slots (-slots..+slots), hanging slotted weights, and optional angled pull
 * rope with live theta angle arc strictly between lever arm and pull vector.
 * o: { cx = 340, pivotY = 290, groundY = 408, halfLen = 220, slots = 4, angle = 0 (rad, + CW),
 *      weights: [{ slot, forceN, label, tone }],
 *      pull: null | { slot, forceN, angleDeg (angle from outward arm, e.g. 30 or 90), label, showAngle } }
 */
export function drawTorqueBeam(ctx, c, o = {}) {
  const cx = o.cx ?? 340, py = o.pivotY ?? 290, gy = o.groundY ?? 408;
  const halfLen = o.halfLen ?? 220, slots = o.slots ?? 4;
  const ang = o.angle ?? 0;
  const wood = woodOf(c), steel = steelOf(c);
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const slotStep = (halfLen - 22) / slots;
  const slotAt = (s) => ({ x: cx + ca * (s * slotStep), y: py + sa * (s * slotStep) });

  ctx.save();
  drawShadow(ctx, c, cx, gy + 3, 120, 8, 0.85);
  // Sturdy triangular A-frame fulcrum
  const baseHalf = 46;
  const frameCol = darken(wood, 0.16);
  ctx.beginPath();
  ctx.moveTo(cx, py);
  ctx.lineTo(cx + baseHalf, gy);
  ctx.lineTo(cx - baseHalf, gy);
  ctx.closePath();
  ctx.fillStyle = frameCol; ctx.fill();
  ctx.strokeStyle = darken(frameCol, 0.45); ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
  cushionRect(ctx, cx - baseHalf - 16, gy - 10, (baseHalf + 16) * 2, 14, 6, steel);

  // Beam plank rotated about pivot
  ctx.save();
  ctx.translate(cx, py);
  ctx.rotate(ang);
  cushionRect(ctx, -halfLen, -11, halfLen * 2, 22, 8, wood, { lip: 3 });
  // Equal-distance slot notches + small slot numbers
  for (let s = -slots; s <= slots; s++) {
    const sx = s * slotStep;
    ctx.beginPath(); ctx.arc(sx, 0, s === 0 ? 5.5 : 4, 0, TAU);
    ctx.fillStyle = s === 0 ? c.gold : darken(wood, 0.42); ctx.fill();
  }
  ctx.restore();

  // Pivot pin cap
  ctx.beginPath(); ctx.arc(cx, py, 10, 0, TAU);
  ctx.fillStyle = steel; ctx.fill();
  ctx.strokeStyle = darken(steel, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();

  // Hanging slotted weights (always hang straight vertically down!)
  let netTorque = 0;
  const weights = o.weights ?? [];
  for (const wt of weights) {
    const pt = slotAt(wt.slot);
    const fN = wt.forceN ?? 10;
    netTorque += wt.slot * fN; // +slot on right creates CW (+) torque
    const cordLen = wt.cordLen ?? 38;
    const wCol = wt.tone != null ? (typeof wt.tone === 'number' ? c['s' + wt.tone] : c[wt.tone]) : c.s1;
    const lbl = wt.label ?? `${fN} N`;
    const bw = Math.max(54, lbl.length * 12 + 16, clamp(34 + fN * 1.1, 46, 72));
    const bh = clamp(28 + fN * 0.85, 32, 48);
    ctx.save();
    ctx.strokeStyle = darken(steel, 0.4); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(pt.x, pt.y + 8); ctx.lineTo(pt.x, pt.y + cordLen); ctx.stroke();
    cushionRect(ctx, pt.x - bw / 2, pt.y + cordLen, bw, bh, 7, wCol, { lip: 3 });
    ctx.font = font(c, 800, 20, true);
    ctx.fillStyle = inkOn(c, wCol);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(lbl, pt.x, pt.y + cordLen + bh / 2 + 1);
    ctx.restore();
  }

  // Optional angled pull rope with force arrow + live theta angle arc between arm & force
  let pullInfo = null;
  if (o.pull) {
    const pSlot = o.pull.slot ?? 3;
    const pt = slotAt(pSlot);
    const thDeg = o.pull.angleDeg ?? 30;
    const fN = o.pull.forceN ?? 20;
    const dirSign = pSlot >= 0 ? 1 : -1;
    // Outward arm direction from pivot to slot
    const armAng = ang + (dirSign > 0 ? 0 : Math.PI);
    // Downward pull at angle thetaDeg from outward arm
    const pullAng = armAng + dirSign * thDeg * D2R;
    netTorque += pSlot * fN * Math.sin(thDeg * D2R);
    const len = o.pull.length ?? clamp(fN * 4.2, 46, 120);
    const arrow = drawArrow(ctx, c, {
      x: pt.x, y: pt.y, angle: pullAng, length: len, kind: 'force',
      label: o.pull.label ?? `${fN} N`, labelAt: 'tip', labelSize: 26,
    });
    let arc = null;
    if (o.pull.showAngle !== false) {
      arc = drawAngleArc(ctx, c, {
        cx: pt.x, cy: pt.y, r: 34, startAngle: armAng, endAngle: pullAng,
        label: o.pull.angleLabel ?? `${Math.round(thDeg)}°`, labelSize: 26,
      });
    }
    pullInfo = { pt, arrow, arc };
  }

  return { pivot: { x: cx, y: py }, slotAt, angle: ang, netTorque, pull: pullInfo };
}
