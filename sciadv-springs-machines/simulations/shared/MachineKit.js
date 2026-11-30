// MachineKit.js - the machines course cast (canvas parts). Course-local, written generic so it
// can later move to the kit as SimMachines. Every part: fn(ctx, c, o) with c = scene colours
// (loadColors) and o = options in design px; each returns the points / boxes a scene needs.
// Tokens only. Quill card shapes: flat fill, one cushion shade, one highlight, a darker rim;
// key light top-left. Angles in DEGREES, screen sense (0 = right, 90 = down) unless noted.
// Frames depend only on the inputs (seeded patterns only). Manual: MachineKit.md.
import {
  mix, alpha, lighten, darken, luma, rr, ellipse, drawShadow, pill, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import { drawTruck } from 'simulations/base/kit/SimVehicles.js';
import { drawSack, drawCrate } from 'simulations/base/kit/SimApparatus.js';
import { figureLook } from 'simulations/base/kit/SimFigure.js';

const TAU = Math.PI * 2;
const D = Math.PI / 180;
const isDay = (c) => luma(c.bgDeep) > 0.5;

/** One series tone per thing, the same in every scene of the module. */
export const TONES = { effort: 8, load: 6, pull: 5, rim: 1, column: 4, gearA: 2, gearB: 1, gearC: 3 };

/** Series colour 1..8. */
export function toneCol(c, tone = 1) {
  return c['s' + ((((tone - 1) % 8) + 8) % 8 + 1)];
}
/** Brushed steel (cable, hub, case, column). */
export function steelCol(c) {
  return isDay(c) ? lighten(mix(c.waste, c.glass, 0.3), 0.32) : lighten(mix(c.waste, c.glass, 0.3), 0.12);
}
/** Black rubber (steering rim, tyres). */
export function rubberCol(c) {
  return darken(mix(c.waste, c.stroke, 0.25), isDay(c) ? 0.42 : 0.3);
}
/** Plain wood (winch stand, drums). */
export function woodCol(c) {
  return darken(mix(c.s8, c.s2, 0.45), isDay(c) ? 0.22 : 0.36);
}
/** Grey concrete (beam, crane foot, building frame). */
export function concreteCol(c) {
  return isDay(c) ? lighten(c.waste, 0.42) : lighten(c.waste, 0.22);
}
/** Wet village mud. */
export function mudCol(c) {
  return darken(mix(c.s8, c.waste, 0.6), isDay(c) ? 0.18 : 0.42);
}
/** Brass (watch gears, the brass gear tone). */
export function brassCol(c) {
  return darken(mix(c.s2, c.gold, 0.5), isDay(c) ? 0.02 : 0.1);
}
function lightInk(c) { return isDay(c) ? c.bgDeep : c.label; }
function darkInk(c) { return isDay(c) ? c.label : c.bgDeep; }
function skinCol(c, skin = 1) {
  try { return figureLook(c, { skin }).skin; } catch (e) { return mix(c.s8, c.gold, 0.4); }
}
const pt = (x, y) => ({ x, y });

// A flat body: fill, cushion shade on the lower part, a highlight strip, a rim.
function body(ctx, x, y, w, h, r, col, o = {}) {
  rr(ctx, x, y, w, h, r); ctx.fillStyle = col; ctx.fill();
  ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
  ctx.fillStyle = darken(col, o.shade ?? 0.16);
  if (o.side) ctx.fillRect(x + w * (o.split ?? 0.6), y, w, h);
  else ctx.fillRect(x, y + h * (o.split ?? 0.62), w, h);
  ctx.fillStyle = alpha(lighten(col, 0.42), 0.8);
  if (o.side) rr(ctx, x + Math.max(2, w * 0.12), y + Math.min(5, h * 0.08), Math.max(2, w * 0.14), h - Math.min(10, h * 0.16), 2);
  else rr(ctx, x + Math.min(6, w * 0.08), y + Math.max(2, h * 0.12), w - Math.min(12, w * 0.16), Math.max(2, h * 0.14), 2);
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, r); ctx.strokeStyle = darken(col, o.rim ?? 0.4); ctx.lineWidth = o.lw ?? 2.5; ctx.stroke();
}
// A disc lit from the top-left: fill, lower-right crescent shade, small highlight, rim.
function disc(ctx, x, y, r, col, o = {}) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = col; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.arc(x - r * 0.22, y - r * 0.22, r * 0.98, 0, TAU, true);
  ctx.fillStyle = darken(col, o.shade ?? 0.2); ctx.fill('evenodd');
  ctx.restore();
  if (o.hi !== false && r > 5) {
    ctx.beginPath(); ctx.arc(x, y, r * 0.68, 200 * D, 250 * D);
    ctx.strokeStyle = alpha(lighten(col, 0.5), 0.85); ctx.lineWidth = Math.max(2, r * 0.14); ctx.lineCap = 'round'; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.strokeStyle = darken(col, o.rim ?? 0.42); ctx.lineWidth = o.lw ?? 2.5; ctx.stroke();
}
// Soft glow under a path (the part the beat is about).
function glow(ctx, path, col, w) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  path(); ctx.strokeStyle = alpha(col, 0.22); ctx.lineWidth = w + 18; ctx.stroke();
  path(); ctx.strokeStyle = alpha(col, 0.45); ctx.lineWidth = w + 8; ctx.stroke();
  ctx.restore();
}
function poly(ctx, pts) {
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
}
function seg(ctx, x0, y0, x1, y1, col, w) {
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke();
}

// ---------------------------------------------------------------- 1. steering wheel
/**
 * drawSteeringWheel(ctx, c, { cx, cy, R, r, angle = 0, view = 'face', tilt = 0.45, spokes = 3,
 *   grip = true, column = true, hilite: null | 'rim' | 'column', alpha })
 * R = radius of the rim's centre line (where hands grip), r = steering column radius. angle (deg,
 * + = clockwise, a right turn). -> { centre, R, r, t, angle, view, tilt, rimAt(theta), columnAt(theta), rimBox }
 * rimAt / columnAt take theta in the WHEEL frame (deg, screen sense) so a point turns with the wheel.
 */
export function drawSteeringWheel(ctx, c, o = {}) {
  const cx = o.cx ?? 340, cy = o.cy ?? 260, R = o.R ?? 160, r = o.r ?? R / 10, ang = o.angle ?? 0;
  const tiltView = o.view === 'tilt', k = tiltView ? (o.tilt ?? 0.45) : 1;
  const t = Math.max(14, R * 0.17);                                     // rim tube thickness
  const rub = rubberCol(c), steel = steelCol(c), hub = mix(rub, c.waste, 0.35);
  const at = (rad, th) => pt(cx + rad * Math.cos((th + ang) * D), cy + rad * k * Math.sin((th + ang) * D));
  const rimTone = toneCol(c, TONES.rim), colTone = toneCol(c, TONES.column);
  ctx.save(); ctx.globalAlpha *= o.alpha ?? 1;
  // column (tilt view: a tube running down-back from the hub, radius r on screen)
  const colLen = R * 0.95, colEnd = pt(cx + R * 0.1, cy + colLen);
  if (o.column !== false && tiltView) {
    const colPath = () => { poly(ctx, [[cx - r, cy], [cx + r, cy], [colEnd.x + r, colEnd.y], [colEnd.x - r, colEnd.y]]); };
    if (o.hilite === 'column') glow(ctx, colPath, colTone, 2);
    const ccol = o.hilite === 'column' ? mix(steel, colTone, 0.55) : steel;
    colPath(); ctx.fillStyle = ccol; ctx.fill();
    poly(ctx, [[cx + r * 0.25, cy], [cx + r, cy], [colEnd.x + r, colEnd.y], [colEnd.x + r * 0.25, colEnd.y]]);
    ctx.fillStyle = darken(ccol, 0.2); ctx.fill();
    seg(ctx, cx - r * 0.5, cy, colEnd.x - r * 0.5, colEnd.y, alpha(lighten(ccol, 0.5), 0.9), Math.max(2, r * 0.25));
    colPath(); ctx.strokeStyle = darken(ccol, 0.42); ctx.lineWidth = 2.5; ctx.stroke();
    // the dashboard shroud the column disappears into
    ctx.beginPath(); ctx.ellipse(colEnd.x, colEnd.y, r * 2.2, r * 1.1, 0, 0, TAU);
    ctx.fillStyle = darken(rub, 0.05); ctx.fill(); ctx.strokeStyle = darken(rub, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
  }
  // rim glow
  if (o.hilite === 'rim') glow(ctx, () => { ctx.beginPath(); ctx.ellipse(cx, cy, R, R * k, 0, 0, TAU); }, rimTone, t);
  // spokes (behind the rim's front edge, over the back): hub to rim
  const hubR = Math.max(r * 1.9, R * 0.27);
  const sAngles = (o.spokes ?? 3) === 4 ? [45, 135, 225, 315] : (o.spokes ?? 3) === 2 ? [0, 180] : [0, 180, 90];
  for (const sa of sAngles) {
    const a0 = at(hubR * 0.7, sa), a1 = at(R, sa), nrm = (sa + ang + 90) * D;
    const wd0 = t * 0.62, wd1 = t * 0.44, nx = Math.cos(nrm), ny = Math.sin(nrm) * k;
    const sp = [[a0.x - nx * wd0, a0.y - ny * wd0], [a1.x - nx * wd1, a1.y - ny * wd1], [a1.x + nx * wd1, a1.y + ny * wd1], [a0.x + nx * wd0, a0.y + ny * wd0]];
    poly(ctx, sp); ctx.fillStyle = hub; ctx.fill();
    poly(ctx, [sp[0], sp[1], [(sp[1][0] + sp[2][0]) / 2, (sp[1][1] + sp[2][1]) / 2], [(sp[0][0] + sp[3][0]) / 2, (sp[0][1] + sp[3][1]) / 2]]);
    ctx.fillStyle = alpha(lighten(hub, 0.25), 0.7); ctx.fill();
    poly(ctx, sp); ctx.strokeStyle = darken(hub, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  }
  // rim: a padded rubber tube with a cushion shade, a sheen and finger ridges
  const ro = R + t / 2, ri = R - t / 2;
  const ring = () => { ctx.beginPath(); ctx.ellipse(cx, cy, ro, R * k + t / 2, 0, 0, TAU); ctx.ellipse(cx, cy, ri, Math.max(2, R * k - t / 2), 0, 0, TAU, true); };
  const rimFill = o.hilite === 'rim' ? mix(rub, rimTone, 0.35) : rub;
  ring(); ctx.fillStyle = rimFill; ctx.fill('evenodd');
  ctx.save(); ring(); ctx.clip('evenodd');
  ctx.beginPath(); ctx.ellipse(cx + t * 0.28, cy + t * 0.28, R, R * k, 0, 0, TAU);
  ctx.strokeStyle = darken(rimFill, 0.3); ctx.lineWidth = t * 0.55; ctx.stroke();
  if (o.grip !== false) {                                              // rubber grip ridges, turning with the rim
    ctx.strokeStyle = darken(rimFill, 0.42); ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let th = 0; th < 360; th += 9) {
      if (sAngles.some((sa) => Math.abs(((th - sa + 540) % 360) - 180) < 14)) continue;
      const p0 = at(ri + 3, th), p1 = at(ro - 3, th);
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
  }
  ctx.beginPath(); ctx.ellipse(cx - t * 0.2, cy - t * 0.2, R, R * k, 0, 0, TAU);
  ctx.strokeStyle = alpha(lighten(rimFill, 0.38), 0.75); ctx.lineWidth = t * 0.18; ctx.stroke();
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(cx, cy, ro - t * 0.35, (R * k + t / 2) - t * 0.35, 0, 200 * D, 255 * D);
  ctx.strokeStyle = alpha(lighten(rimFill, 0.65), 0.9); ctx.lineWidth = Math.max(3, t * 0.16); ctx.lineCap = 'round'; ctx.stroke();
  ring(); ctx.strokeStyle = darken(rimFill, 0.55); ctx.lineWidth = 2.5; ctx.stroke();
  // hub and horn pad
  ctx.beginPath(); ctx.ellipse(cx, cy, hubR, hubR * k, 0, 0, TAU); ctx.fillStyle = hub; ctx.fill();
  ctx.strokeStyle = darken(hub, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  const padR = hubR * 0.8;
  ctx.beginPath(); ctx.ellipse(cx, cy, padR, padR * k, 0, 0, TAU); ctx.fillStyle = darken(rub, 0.05); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, padR, padR * k, 0, 0, TAU); ctx.clip();
  ctx.beginPath(); ctx.ellipse(cx + padR * 0.25, cy + padR * 0.25 * k, padR, padR * k, 0, 0, TAU); ctx.ellipse(cx, cy, padR * 1.4, padR * 1.4, 0, 0, TAU, true);
  ctx.fillStyle = alpha(lighten(rub, 0.18), 0.8); ctx.fill('evenodd');
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(cx, cy, padR, padR * k, 0, 0, TAU); ctx.strokeStyle = darken(rub, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  // the steering column's end, radius r, at the centre (face view)
  if (o.column !== false && !tiltView) {
    if (o.hilite === 'column') glow(ctx, () => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); }, colTone, 2);
    disc(ctx, cx, cy, r, o.hilite === 'column' ? mix(steel, colTone, 0.55) : steel, { lw: 2.5 });
    const b = at(r * 0.5, 0); ctx.beginPath(); ctx.arc(cx, cy, Math.max(2.5, r * 0.22), 0, TAU); ctx.fillStyle = darken(steel, 0.45); ctx.fill();
    seg(ctx, cx, cy, b.x, b.y, darken(steel, 0.45), Math.max(2.5, r * 0.16));
  }
  ctx.restore();
  return {
    centre: pt(cx, cy), R, r, t, angle: ang, view: tiltView ? 'tilt' : 'face', tilt: k,
    rimAt: (th) => at(R, th),
    columnAt: (th) => (tiltView ? pt(cx + r * Math.cos((th + ang) * D), cy + r * 0.45 * Math.sin((th + ang) * D)) : at(r, th)),
    rimBox: { x0: cx - ro, y0: cy - (R * k + t / 2), w: ro * 2, h: (R * k + t / 2) * 2 },
  };
}

// ---------------------------------------------------------------- 2. hands
function sleeveCol(c, sleeve) {
  return typeof sleeve === 'number' ? darken(toneCol(c, sleeve), 0.08) : sleeve ?? darken(toneCol(c, 5), 0.1);
}
// A forearm from (x0, y0) (the wrist) to (x1, y1) (off-stage), sleeve on the lower part.
function forearm(ctx, c, x0, y0, x1, y1, w, skin, sleeve, cuffAt = 0.45) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  const P = (u, hw) => [[x0 + dx * u + nx * hw, y0 + dy * u + ny * hw], [x0 + dx * u - nx * hw, y0 + dy * u - ny * hw]];
  const [a, b] = P(0, w * 0.42), [cc, d] = P(1, w * 0.62);
  poly(ctx, [a, cc, d, b]); ctx.fillStyle = skin; ctx.fill();
  poly(ctx, [a, cc, [(cc[0] + d[0]) / 2, (cc[1] + d[1]) / 2], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]]);
  ctx.fillStyle = alpha(darken(skin, 0.14), 0.9); ctx.fill();
  poly(ctx, [a, cc, d, b]); ctx.strokeStyle = darken(skin, 0.35); ctx.lineWidth = 2.5; ctx.stroke();
  const [s0, s1] = P(cuffAt, w * 0.56), [e0, e1] = P(1.05, w * 0.72), sc = sleeveCol(c, sleeve);
  poly(ctx, [s0, e0, e1, s1]); ctx.fillStyle = sc; ctx.fill();
  poly(ctx, [s0, e0, [(e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2], [(s0[0] + s1[0]) / 2, (s0[1] + s1[1]) / 2]]);
  ctx.fillStyle = alpha(darken(sc, 0.16), 0.9); ctx.fill();
  poly(ctx, [s0, e0, e1, s1]); ctx.strokeStyle = darken(sc, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
  seg(ctx, s0[0], s0[1], s1[0], s1[1], darken(sc, 0.4), 4);           // cuff hem
}
/**
 * drawHandsOnRim(ctx, c, { wheel, thetas = [150, 30], skin = 1, sleeve = 5, bottom = 520 })
 * wheel = drawSteeringWheel's return. thetas in the wheel frame (deg, screen sense, y down):
 * 150 = lower left, 210 = upper left (a 10-and-2 grip is [210, 330]), 30 = lower right.
 * Fingers wrap over the rim, thumb inside, a forearm with a sleeve runs to the stage bottom.
 * Everything turns rigidly with wheel.angle. -> { hands: [{ x, y }] }
 */
export function drawHandsOnRim(ctx, c, o = {}) {
  const w = o.wheel, th = o.thetas ?? [150, 30], skin = skinCol(c, o.skin ?? 1), bottom = o.bottom ?? 520;
  const { centre: C, t } = w, k = w.tilt ?? 1;
  const hands = [];
  for (const th0 of th) {
    const P = w.rimAt(th0), a = (th0 + w.angle) * D;
    const ux = Math.cos(a), uy = Math.sin(a) * k;                        // outward (radial) on screen
    const ul = Math.hypot(ux, uy), rx = ux / ul, ry = uy / ul, tx = -ry, ty = rx;
    const palm = t * 1.25, fw = Math.max(7, palm * 0.4);
    // index side: the finger nearer the top of the wheel at rest (rigid with the wheel after that)
    const idx = Math.cos(th0 * D) > 0 ? 1 : -1;                          // +t points up at rest on the right half
    const side = Math.sign(P.x - C.x) || 1;
    const H = pt(P.x + rx * (t * 0.5 + palm * 0.5), P.y + ry * (t * 0.5 + palm * 0.5));
    // forearm: from the lower stage edge up to the back of the hand (never from the top)
    const B = pt(H.x + side * t * 2.4, bottom + 40), dl = Math.hypot(B.x - H.x, B.y - H.y);
    const wr = pt(H.x + (B.x - H.x) / dl * palm * 0.55, H.y + (B.y - H.y) / dl * palm * 0.55);
    forearm(ctx, c, wr.x, wr.y, B.x, B.y, t * 1.45, skin, o.sleeve ?? 5, 0.42);
    // back of the hand, outside the rim: knuckle row toward the rim, cushion shade below
    ctx.save(); ctx.translate(H.x, H.y); ctx.rotate(Math.atan2(ry, rx));
    rr(ctx, -palm * 0.62, -fw * 2.15, palm * 1.25, fw * 4.3, fw * 1.1); ctx.fillStyle = skin; ctx.fill();
    ctx.save(); rr(ctx, -palm * 0.62, -fw * 2.15, palm * 1.25, fw * 4.3, fw * 1.1); ctx.clip();
    ctx.fillStyle = darken(skin, 0.12); ctx.fillRect(-palm, fw * 0.9, palm * 2, fw * 3);
    ctx.fillStyle = darken(skin, 0.2); ctx.fillRect(-palm * 0.7, -fw * 3, palm * 0.24, fw * 6);   // knuckle shade
    ctx.restore();
    rr(ctx, -palm * 0.62, -fw * 2.15, palm * 1.25, fw * 4.3, fw * 1.1); ctx.strokeStyle = darken(skin, 0.38); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
    // four separate fingers curled over the tube, tips tucked past the inner edge
    const lens = [0.86, 1, 0.97, 0.78];
    for (let i = 0; i < 4; i++) {
      const s = (1.5 - i) * fw * 1.02 * idx;                              // i = 0 is the index finger
      const bx = P.x + tx * s, by = P.y + ty * s;
      const reach = t * 0.5 + fw * 0.45 * lens[i];
      const x0 = bx + rx * (t * 0.5 + palm * 0.12), y0 = by + ry * (t * 0.5 + palm * 0.12);
      const x1 = bx - rx * reach, y1 = by - ry * reach;
      seg(ctx, x0, y0, x1, y1, darken(skin, 0.4), fw + 2.5);
      seg(ctx, x0, y0, x1, y1, skin, fw - 1.5);
      const kx = bx + rx * t * 0.28, ky = by + ry * t * 0.28;               // knuckle shading over the outer edge
      seg(ctx, x0, y0, kx, ky, darken(skin, 0.13), fw - 2.5);
      seg(ctx, x0 - tx * fw * 0.2 * idx, y0 - ty * fw * 0.2 * idx, x1 - tx * fw * 0.2 * idx, y1 - ty * fw * 0.2 * idx, alpha(lighten(skin, 0.3), 0.75), Math.max(2, fw * 0.2));
      const jx = bx - rx * t * 0.12, jy = by - ry * t * 0.12, h = fw * 0.32;   // middle-joint crease
      seg(ctx, jx - tx * h, jy - ty * h, jx + tx * h, jy + ty * h, darken(skin, 0.32), 2);
    }
    // thumb on the inner side, lying along the rim from beside the index finger
    const s0 = (1.5 * fw * 1.02 + fw * 0.4) * idx;
    const r0 = pt(P.x + tx * s0 - rx * t * 0.35, P.y + ty * s0 - ry * t * 0.35);
    const r1 = pt(P.x + tx * (s0 - idx * fw * 2.3) - rx * (t * 0.5 + fw * 0.55), P.y + ty * (s0 - idx * fw * 2.3) - ry * (t * 0.5 + fw * 0.55));
    seg(ctx, r0.x, r0.y, r1.x, r1.y, darken(skin, 0.4), fw * 1.15 + 2.5);
    seg(ctx, r0.x, r0.y, r1.x, r1.y, skin, fw * 1.15 - 1.5);
    seg(ctx, r0.x + rx * fw * 0.2, r0.y + ry * fw * 0.2, r1.x + rx * fw * 0.2, r1.y + ry * fw * 0.2, alpha(lighten(skin, 0.3), 0.75), Math.max(2, fw * 0.22));
    ellipse(ctx, r1.x + (r0.x - r1.x) * 0.12, r1.y + (r0.y - r1.y) * 0.12, fw * 0.32, fw * 0.24, Math.atan2(r0.y - r1.y, r0.x - r1.x));
    ctx.fillStyle = alpha(lighten(skin, 0.45), 0.85); ctx.fill();
    hands.push(P);
  }
  return { hands };
}
/**
 * drawHandOnBar(ctx, c, { x, y, w = 40, angle = 0, arm = 90, armLen = 160, skin = 1, sleeve = 5 })
 * A fist round a bare rod at (x, y); the rod runs along angle (deg); the forearm leaves along arm (deg).
 * -> { grip: { x, y }, box }
 */
export function drawHandOnBar(ctx, c, o = {}) {
  const x = o.x ?? 200, y = o.y ?? 200, w = o.w ?? 40, skin = skinCol(c, o.skin ?? 1);
  // the forearm always enters from the lower stage edge: its direction is bent downward
  const arm = (o.arm ?? 90) * D, L = o.armLen ?? 160;
  let ax = Math.cos(arm), ay = Math.max(Math.sin(arm), 0.75); const al = Math.hypot(ax, ay); ax /= al; ay /= al;
  const reach = Math.max(L, (560 - y) / ay);
  forearm(ctx, c, x + ax * w * 0.35, y + ay * w * 0.35, x + ax * reach, y + ay * reach, w * 0.9, skin, o.sleeve ?? 5, 0.5);
  ctx.save(); ctx.translate(x, y); ctx.rotate((o.angle ?? 0) * D);
  const fh = w * 0.62, fw = w / 4, rim = darken(skin, 0.38);
  // palm behind the fingers
  rr(ctx, -w / 2, -fh * 0.5, w, fh, fh * 0.4); ctx.fillStyle = darken(skin, 0.1); ctx.fill();
  // four separate finger rolls round the rod, knuckle shading on top, a crease each
  for (let i = 0; i < 4; i++) {
    const fx = -w / 2 + fw * i + 0.5, hh = fh * (i === 0 || i === 3 ? 0.98 : 1.1);
    rr(ctx, fx, -hh * 0.55, fw - 1, hh, (fw - 1) / 2); ctx.fillStyle = skin; ctx.fill();
    ctx.save(); rr(ctx, fx, -hh * 0.55, fw - 1, hh, (fw - 1) / 2); ctx.clip();
    ctx.fillStyle = darken(skin, 0.16); ctx.fillRect(fx, -hh * 0.55, fw, hh * 0.26);
    ctx.fillStyle = darken(skin, 0.1); ctx.fillRect(fx, hh * 0.18, fw, hh);
    ctx.restore();
    seg(ctx, fx + fw * 0.3, -hh * 0.2, fx + fw * 0.3, hh * 0.05, alpha(lighten(skin, 0.3), 0.75), 2);
    seg(ctx, fx + fw * 0.2, hh * 0.12, fx + fw * 0.8, hh * 0.12, darken(skin, 0.3), 2);
    rr(ctx, fx, -hh * 0.55, fw - 1, hh, (fw - 1) / 2); ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
  }
  // thumb wrapped over the front of the fingers
  ctx.save(); ctx.translate(-w * 0.5, -fh * 0.05); ctx.rotate(-0.35);
  rr(ctx, -fw * 0.2, -fw * 0.55, w * 0.62, fw * 1.1, fw * 0.55); ctx.fillStyle = skin; ctx.fill();
  ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
  ellipse(ctx, w * 0.32, -fw * 0.12, fw * 0.3, fw * 0.22); ctx.fillStyle = alpha(lighten(skin, 0.45), 0.85); ctx.fill();
  ctx.restore();
  ctx.restore();
  return { grip: pt(x, y), box: { x0: x - w / 2, y0: y - w / 2, w, h: w } };
}

// ---------------------------------------------------------------- 3. mud road + stuck truck
/**
 * drawMudRoad(ctx, c, { x0 = 0, x1 = 680, y, depth = 70, puddles = 3, ruts = true, seed = 7 })
 * y = the road surface. A grass verge behind, wet mud with a darker wet band, ruts, puddles
 * holding the sky, a front verge. -> { surfaceY(x), box }
 */
export function drawMudRoad(ctx, c, o = {}) {
  const x0 = o.x0 ?? 0, x1 = o.x1 ?? 680, y = o.y ?? 380, dep = o.depth ?? 70, day = isDay(c);
  const rnd = mulberry32(o.seed ?? 7), mud = mudCol(c), grass = darken(mix(c.s3, c.waste, 0.35), day ? 0.12 : 0.45);
  const sy = (x) => y + 2.5 * Math.sin(x * 0.021) + 1.5 * Math.sin(x * 0.057 + 1);
  // back verge
  ctx.fillStyle = grass; ctx.fillRect(x0, y - 16, x1 - x0, 20);
  ctx.fillStyle = darken(grass, 0.15);
  for (let x = x0 + 6; x < x1; x += 15 + rnd() * 10) poly(ctx, [[x, y - 14], [x + 4, y - 26 - rnd() * 8], [x + 8, y - 14]]), ctx.fill();
  // road body
  ctx.beginPath(); ctx.moveTo(x0, sy(x0));
  for (let x = x0; x <= x1; x += 10) ctx.lineTo(x, sy(x));
  ctx.lineTo(x1, y + dep); ctx.lineTo(x0, y + dep); ctx.closePath(); ctx.fillStyle = mud; ctx.fill();
  ctx.fillStyle = darken(mud, 0.18); ctx.fillRect(x0, y + dep * 0.5, x1 - x0, dep * 0.5);       // cushion: the near half
  ctx.fillStyle = alpha(darken(mud, 0.32), 0.85); ctx.fillRect(x0, y + 3, x1 - x0, dep * 0.16); // wet band at the top
  ctx.beginPath(); ctx.moveTo(x0, sy(x0));
  for (let x = x0; x <= x1; x += 10) ctx.lineTo(x, sy(x));
  ctx.strokeStyle = alpha(lighten(mud, 0.3), 0.9); ctx.lineWidth = 3; ctx.stroke();               // lit lip
  if (o.ruts !== false) {
    for (const [fy, lw] of [[0.36, 9], [0.7, 12]]) {
      ctx.beginPath();
      for (let x = x0; x <= x1; x += 12) { const yy = y + dep * fy + 2 * Math.sin(x * 0.03 + fy * 9); x === x0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); }
      ctx.strokeStyle = darken(mud, 0.35); ctx.lineWidth = lw; ctx.stroke();
      ctx.save(); ctx.translate(0, -lw * 0.55); ctx.strokeStyle = alpha(lighten(mud, 0.22), 0.8); ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
    }
  }
  // puddles: the sky in the mud
  const sky = day ? lighten(mix(c.setSkyLow, c.glass, 0.4), 0.15) : mix(c.setSkyLow, c.setSkyTop, 0.4);
  for (let i = 0; i < (o.puddles ?? 3); i++) {
    const px = x0 + (x1 - x0) * ((i + 0.5) / (o.puddles ?? 3)) + (rnd() - 0.5) * 60, py = y + dep * (0.42 + rnd() * 0.36);
    const rx = 34 + rnd() * 26, ry = 6 + rnd() * 3;
    ellipse(ctx, px, py, rx + 3, ry + 2.5); ctx.fillStyle = darken(mud, 0.4); ctx.fill();
    ellipse(ctx, px, py, rx, ry); ctx.fillStyle = sky; ctx.fill();
    seg(ctx, px - rx * 0.5, py - ry * 0.2, px - rx * 0.05, py - ry * 0.2, alpha(lighten(sky, 0.6), 0.9), 3);
    if (!day) { ctx.beginPath(); ctx.arc(px + rx * 0.4, py, 2, 0, TAU); ctx.fillStyle = c.setStar; ctx.fill(); }
  }
  // pebbles
  for (let i = 0; i < 18; i++) {
    const px = x0 + rnd() * (x1 - x0), py = y + 8 + rnd() * (dep - 14);
    ellipse(ctx, px, py, 3 + rnd() * 2.5, 2 + rnd() * 1.5); ctx.fillStyle = lighten(mud, 0.28); ctx.fill();
  }
  // front verge
  ctx.fillStyle = darken(grass, 0.05); ctx.fillRect(x0, y + dep, x1 - x0, 520);
  ctx.fillStyle = lighten(grass, 0.1);
  for (let x = x0 + 4; x < x1; x += 13 + rnd() * 9) poly(ctx, [[x, y + dep + 2], [x + 5, y + dep - 10 - rnd() * 8], [x + 10, y + dep + 2]]), ctx.fill();
  return { surfaceY: sy, box: { x0, y0: y - 16, w: x1 - x0, h: dep + 16 } };
}
// A mound of mud over the lower part of a wheel (or a pile anywhere).
function mudPile(ctx, c, x, y, w, h) {
  const mud = mudCol(c);
  ctx.beginPath(); ctx.moveTo(x - w / 2, y);
  ctx.bezierCurveTo(x - w * 0.42, y - h * 0.9, x - w * 0.12, y - h * 1.15, x + w * 0.05, y - h * 0.82);
  ctx.bezierCurveTo(x + w * 0.22, y - h * 1.1, x + w * 0.44, y - h * 0.7, x + w / 2, y); ctx.closePath();
  ctx.fillStyle = darken(mud, 0.06); ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = darken(mud, 0.24); ctx.fillRect(x - w / 2, y - h * 0.4, w, h); ctx.restore();
  ctx.strokeStyle = darken(mud, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  seg(ctx, x - w * 0.3, y - h * 0.62, x - w * 0.12, y - h * 0.86, alpha(lighten(mud, 0.35), 0.9), 3.5);
}
/**
 * drawStuckTruck(ctx, c, { x, y, length = 300, sink = 0.45, steer = 0, tone = 8 })
 * (x, y) = centre on the road surface. The truck tilts nose-down so its front wheel sinks by
 * sink x its diameter; mud is piled over the wheel; the open bed carries a load under a tarp
 * tied with ropes. steer (deg) turns the front wheel's tread toward the viewer.
 * -> { box, frontWheel: { x, y, r }, cab, bed, tilt }
 */
export function drawStuckTruck(ctx, c, o = {}) {
  const x = o.x ?? 340, y = o.y ?? 380, L = o.length ?? 300, sink = o.sink ?? 0.45;
  const r = 0.075 * L, drop = sink * 2 * r * 1.7, rearX = x - 0.34 * L, frontX = x + 0.36 * L;
  const tilt = Math.atan2(drop, frontX - rearX), base = drop * 0.18;
  const T = (lx, ly) => {                                              // local truck point -> screen
    const dx = lx - rearX, dy = ly - y;
    return pt(rearX + dx * Math.cos(tilt) - dy * Math.sin(tilt), y + base + dx * Math.sin(tilt) + dy * Math.cos(tilt));
  };
  ctx.save();
  ctx.translate(rearX, y + base); ctx.rotate(tilt); ctx.translate(-rearX, -y);
  const tr = drawTruck(ctx, c, { x, y, length: L, tone: o.tone ?? 8, kind: 'open' });
  // the load under a tarpaulin, with ropes
  const b = tr.anchors.bed, tarp = darken(mix(c.s1, c.waste, 0.35), isDay(c) ? 0.05 : 0.3), hh = 0.17 * L;
  ctx.beginPath(); ctx.moveTo(b.x0 + 2, b.y);
  ctx.bezierCurveTo(b.x0 + 4, b.y - hh * 1.05, b.x0 + (b.x1 - b.x0) * 0.25, b.y - hh * 1.12, (b.x0 + b.x1) / 2, b.y - hh * 1.1);
  ctx.bezierCurveTo(b.x0 + (b.x1 - b.x0) * 0.75, b.y - hh * 1.12, b.x1 - 4, b.y - hh * 1.05, b.x1 - 2, b.y); ctx.closePath();
  ctx.fillStyle = tarp; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = darken(tarp, 0.16); ctx.fillRect(b.x0, b.y - hh * 0.45, b.x1 - b.x0, hh);
  ctx.fillStyle = alpha(lighten(tarp, 0.35), 0.8); rr(ctx, b.x0 + 16, b.y - hh * 1.0, (b.x1 - b.x0) * 0.5, 5, 2.5); ctx.fill();
  ctx.strokeStyle = darken(tarp, 0.26); ctx.lineWidth = 2.5;
  for (let i = 1; i < 4; i++) { const fx = b.x0 + (b.x1 - b.x0) * i / 4; ctx.beginPath(); ctx.moveTo(fx - 6, b.y - hh * 1.05); ctx.quadraticCurveTo(fx + 4, b.y - hh * 0.5, fx - 2, b.y); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = darken(tarp, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  const rope = lighten(woodCol(c), 0.3);
  for (let i = 0; i < 3; i++) {
    const ax = b.x0 + (b.x1 - b.x0) * (0.15 + i * 0.35);
    seg(ctx, ax - 22, b.y + 2, ax + 26, b.y - hh * 0.98, darken(rope, 0.35), 5);
    seg(ctx, ax - 22, b.y + 2, ax + 26, b.y - hh * 0.98, rope, 3);
  }
  // steer: the front wheel turned toward the viewer (its side face narrows, the tread shows beside it)
  const st = Math.abs(o.steer ?? 0) * D;
  if (st > 0.01) {
    const wx = frontX, wy = y - r, kx = Math.max(0.3, Math.cos(st)), tw = r * 0.62 * Math.sin(st), tyre = rubberCol(c);
    ctx.beginPath(); ctx.arc(wx, wy, r + 2, 0, TAU); ctx.fillStyle = darken(toneCol(c, o.tone ?? 8), 0.6); ctx.fill();
    rr(ctx, wx + r * kx - tw * 0.3, wy - r * 0.96, tw + r * 0.1, r * 1.92, Math.min(r * 0.4, (tw + r * 0.1) / 2));
    ctx.fillStyle = darken(tyre, 0.15); ctx.fill(); ctx.strokeStyle = darken(tyre, 0.5); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = lighten(tyre, 0.18); ctx.lineWidth = 2.5;
    for (let i = -3; i <= 3; i++) seg(ctx, wx + r * kx - tw * 0.2, wy + i * r * 0.26, wx + r * kx + tw * 0.8, wy + i * r * 0.26 + 3, lighten(tyre, 0.16), 2.5);
    ellipse(ctx, wx, wy, r * kx, r); ctx.fillStyle = tyre; ctx.fill(); ctx.strokeStyle = darken(tyre, 0.45); ctx.stroke();
    const hub = mix(c.bgSurface, c.label, 0.4);
    ellipse(ctx, wx, wy, r * 0.58 * kx, r * 0.58); ctx.fillStyle = hub; ctx.fill(); ctx.strokeStyle = darken(hub, 0.38); ctx.stroke();
    ellipse(ctx, wx, wy, r * 0.16 * kx, r * 0.16); ctx.fillStyle = lighten(hub, 0.3); ctx.fill();
  }
  ctx.restore();
  const fw = T(frontX, y - r), cab = T(tr.anchors.cab.x, tr.anchors.cab.y);
  // a mud bank in front of the sunk front wheel: its lower half is hidden, mud splashed on wheel and bumper
  const bankTop = fw.y + r * 0.05, bankBase = Math.max(y + 18, fw.y + r + 10), mud = mudCol(c), rnd = mulberry32(11);
  mudPile(ctx, c, fw.x - r * 0.1, bankBase, r * 4.6, (bankBase - bankTop) / 0.9);
  const bump = T(x + 0.49 * L, y - 0.1 * L);
  for (let i = 0; i < 9; i++) {
    const onBump = i < 3, bx = onBump ? bump.x - 6 + rnd() * 14 : fw.x + (rnd() - 0.5) * r * 1.5, by = onBump ? bump.y + rnd() * 10 : fw.y - rnd() * r * 0.8;
    ellipse(ctx, bx, by, 3 + rnd() * 4, 2.5 + rnd() * 3, rnd() * 3); ctx.fillStyle = darken(mud, 0.12); ctx.fill();
    ctx.strokeStyle = darken(mud, 0.4); ctx.lineWidth = 2; ctx.stroke();
  }
  for (const lx of [-0.34 * L, -0.19 * L]) { const p = T(x + lx, y); mudPile(ctx, c, p.x, y + 6, r * 2.4, r * 0.55); }
  return {
    box: { x0: x - L * 0.55, y0: y - L * 0.5, w: L * 1.1, h: L * 0.5 }, frontWheel: { x: fw.x, y: fw.y, r }, cab,
    bed: { x0: T(b.x0, b.y).x, x1: T(b.x1, b.y).x, y: T((b.x0 + b.x1) / 2, b.y - hh).y }, tilt: tilt / D,
  };
}
/**
 * drawTruckTopView(ctx, c, { cx, cy, len = 160, steer = 0, tone = 8 }) -> { box, wheels: [{x, y}] }
 * The truck's front seen from above (nose up): cab, bonnet, front axle, two front wheels turned by steer (deg).
 */
export function drawTruckTopView(ctx, c, o = {}) {
  const cx = o.cx ?? 120, cy = o.cy ?? 120, L = o.len ?? 160, col = toneCol(c, o.tone ?? 8), st = (o.steer ?? 0) * D;
  const w = L * 0.56, top = cy - L / 2, rub = rubberCol(c), steel = steelCol(c), mud = mudCol(c);
  // ground under the truck, seen from above: a mud card with two wheel tracks
  const gx = cx - L * 0.62, gy = top - L * 0.1, gw = L * 1.24, gh = L * 1.16;
  const gnd = lighten(mud, 0.12);
  rr(ctx, gx, gy, gw, gh, 12); ctx.fillStyle = gnd; ctx.fill();
  ctx.save(); rr(ctx, gx, gy, gw, gh, 12); ctx.clip(); ctx.fillStyle = darken(gnd, 0.08); ctx.fillRect(gx, gy + gh * 0.75, gw, gh); ctx.restore();
  rr(ctx, gx, gy, gw, gh, 12); ctx.strokeStyle = darken(gnd, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
  for (const sx of [-1, 1]) rr(ctx, cx + sx * w * 0.52 - L * 0.04, gy + 6, L * 0.08, gh - 12, L * 0.04), ctx.fillStyle = darken(mud, 0.06), ctx.fill();
  // the bed behind the cab (its front part)
  const bedY = top + L * 0.5;
  body(ctx, cx - w * 0.52, bedY, w * 1.04, top + L - bedY, 6, woodCol(c), { side: true });
  ctx.strokeStyle = darken(woodCol(c), 0.3); ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) seg(ctx, cx - w * 0.52 + w * 1.04 * i / 4, bedY + 6, cx - w * 0.52 + w * 1.04 * i / 4, top + L - 6, darken(woodCol(c), 0.28), 2);
  // bonnet (narrower, in front) then the cab roof with the windscreen along its front edge
  const bw = w * 0.7, ay = top + L * 0.1, ww = L * 0.11, wh = L * 0.2, ax = bw / 2 + ww * 0.75;
  body(ctx, cx - bw / 2, top, bw, L * 0.26, 8, col, { side: true });
  seg(ctx, cx, top + L * 0.15, cx, top + L * 0.22, darken(col, 0.25), 2);
  const cabY = top + L * 0.22, cabH = L * 0.27;
  body(ctx, cx - w / 2, cabY, w, cabH, 8, col, { side: true });
  poly(ctx, [[cx - w * 0.44, cabY + 4], [cx + w * 0.44, cabY + 4], [cx + w * 0.38, cabY + cabH * 0.32], [cx - w * 0.38, cabY + cabH * 0.32]]);
  ctx.fillStyle = mix(c.glass, darkInk(c), 0.3); ctx.fill(); ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 2; ctx.stroke();
  seg(ctx, cx - w * 0.3, cabY + 8, cx - w * 0.08, cabY + 8, alpha(lighten(c.glass, 0.5), 0.9), 2.5);
  rr(ctx, cx - w * 0.36, cabY + cabH * 0.45, w * 0.72, cabH * 0.42, 5); ctx.strokeStyle = darken(col, 0.22); ctx.lineWidth = 2; ctx.stroke();   // roof panel
  // front axle: a steel bar across the front of the bonnet, a front wheel on each end turning about its pivot
  seg(ctx, cx - ax, ay, cx + ax, ay, darken(steel, 0.45), 9); seg(ctx, cx - ax, ay, cx + ax, ay, steel, 5);
  const wheels = [];
  for (const sx of [-1, 1]) {
    const wx = cx + sx * ax;
    ctx.save(); ctx.translate(wx, ay); ctx.rotate(st);
    body(ctx, -ww / 2, -wh / 2, ww, wh, ww * 0.35, rub, { side: true, shade: 0.25, rim: 0.55 });
    for (let i = -2; i <= 2; i++) seg(ctx, -ww * 0.3, i * wh * 0.17, ww * 0.3, i * wh * 0.17, darken(rub, 0.3), 2);
    ctx.restore();
    disc(ctx, wx, ay, Math.max(3, L * 0.025), steel, { hi: false, lw: 2 });   // the pivot
    wheels.push(pt(wx, ay));
  }
  return { box: { x0: gx, y0: gy, w: gw, h: gh }, wheels };
}

// ---------------------------------------------------------------- 5. gears
function gearCol(c, o) {
  if (o.metal === 'brass' || (o.metal == null && o.tone === 2)) return brassCol(c);
  if (o.metal === 'steel') return steelCol(c);
  return mix(toneCol(c, o.tone ?? 1), steelCol(c), 0.4);
}
function gearPath(ctx, cx, cy, r, n, a) {
  const p = TAU / n, h = Math.min(r * 0.32, (TAU * r / n) * 0.55), rT = r + h * 0.55, rR = r - h * 0.45;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const m = a + i * p;
    const P = (rad, u) => [cx + rad * Math.cos(m + u * p), cy + rad * Math.sin(m + u * p)];
    const q = [P(rR, -0.5), P(rR, -0.27), P(rT, -0.15), P(rT, 0.15), P(rR, 0.27)];
    q.forEach(([x, y], j) => (i === 0 && j === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  }
  ctx.closePath();
  return { rT, rR };
}
function oneGear(ctx, c, cx, cy, r, n, a, col, o) {
  const g = () => gearPath(ctx, cx, cy, r, n, a);
  const { rR } = g();
  if (o.hilite) { ctx.save(); g(); ctx.strokeStyle = alpha(o.hilite, 0.4); ctx.lineWidth = 14; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore(); }
  g(); ctx.fillStyle = col; ctx.fill();
  ctx.save(); g(); ctx.clip();
  ctx.beginPath(); ctx.arc(cx, cy, r * 2, 0, TAU); ctx.arc(cx - r * 0.16, cy - r * 0.16, r * 1.02, 0, TAU, true); ctx.fillStyle = darken(col, 0.2); ctx.fill('evenodd');
  ctx.restore();
  g(); ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
  if (r >= 28) {                                                       // recessed web inside the rim
    const wr = rR * 0.78;
    ctx.beginPath(); ctx.arc(cx, cy, wr, 0, TAU); ctx.fillStyle = darken(col, 0.1); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, wr, 200 * D, 250 * D); ctx.strokeStyle = darken(col, 0.32); ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, wr, 20 * D, 70 * D); ctx.strokeStyle = alpha(lighten(col, 0.4), 0.9); ctx.lineWidth = 3; ctx.stroke();
    const sp = o.spokes ?? 0;
    if (sp) {                                                          // lightening holes between spokes
      const hr = wr * 0.62, hubR = Math.max(8, r * 0.2);
      for (let i = 0; i < sp; i++) {
        const m = a + (i + 0.5) * TAU / sp, half = (TAU / sp) * 0.5 - Math.asin(Math.min(0.9, (r * 0.07 + 4) / ((wr + hubR) / 2)));
        ctx.beginPath(); ctx.arc(cx, cy, wr - 6, m - half, m + half); ctx.arc(cx, cy, hubR + 7, m + half, m - half, true); ctx.closePath();
        ctx.fillStyle = darken(col, 0.55); ctx.fill(); ctx.strokeStyle = darken(col, 0.6); ctx.lineWidth = 2.5; ctx.stroke();
        ctx.beginPath(); ctx.arc(cx, cy, wr - 6, m - half, m - half + 0.25); ctx.strokeStyle = alpha(lighten(col, 0.3), 0.9); ctx.lineWidth = 2.5; ctx.stroke();
      }
      void hr;
    }
  }
  if (o.hub !== false) {
    const hb = Math.max(5, r * 0.2);
    disc(ctx, cx, cy, hb, lighten(col, 0.1), { lw: 2.5, hi: hb > 8 });
    ctx.beginPath(); ctx.arc(cx, cy, hb * 0.42, 0, TAU); ctx.fillStyle = darken(col, 0.6); ctx.fill();
    if (hb > 8) { ctx.fillStyle = darken(col, 0.6); ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.fillRect(-hb * 0.12, -hb * 0.62, hb * 0.24, hb * 0.3); ctx.restore(); }
  }
}
/**
 * drawGear(ctx, c, { cx, cy, r, teeth, angle = 0, tone = 1, metal: 'brass' | 'steel', hub = true,
 *   spokes = 0 | 4 | 5, pinion: null | { r, teeth, tone }, hilite: colour | null })
 * r = pitch radius. Gears that mesh need the same tooth pitch: teeth / r equal (r 20 -> 8, 60 -> 24).
 * -> { pitchR, tipR, pinionR }
 */
export function drawGear(ctx, c, o = {}) {
  const cx = o.cx ?? 200, cy = o.cy ?? 200, r = o.r ?? 60, n = o.teeth ?? Math.max(6, Math.round(r / 2.5));
  const a = (o.angle ?? 0) * D, col = gearCol(c, o);
  oneGear(ctx, c, cx, cy, r, n, a, col, o);
  let pinionR = null;
  if (o.pinion) {
    const pr = o.pinion.r, pn = o.pinion.teeth ?? Math.max(6, Math.round(pr / 2.5));
    oneGear(ctx, c, cx, cy, pr, pn, a, gearCol(c, { tone: o.pinion.tone ?? o.tone, metal: o.pinion.metal ?? (o.tone === 2 ? 'steel' : 'brass') }), { hub: true });
    pinionR = pr;
  }
  const h = Math.min(r * 0.32, (TAU * r / n) * 0.55);
  return { pitchR: r, tipR: r + h * 0.55, pinionR };
}
/**
 * meshAngle(g1, g2, angle1) -> angle2 (deg). g = { cx, cy, r, teeth }. Teeth interlock at the
 * contact point and the tooth speed is equal: angle2 = -angle1 x r1 / r2 + phase.
 */
export function meshAngle(g1, g2, angle1) {
  const th = Math.atan2(g2.cy - g1.cy, g2.cx - g1.cx) / D;
  return th + 180 - 180 / g2.teeth + (th - angle1) * (g1.r / g2.r);
}

// ---------------------------------------------------------------- 6. watch
/**
 * drawWatch(ctx, c, { cx, cy, r = 90, h = 10, m = 10, s = 30, back = false, strap = true })
 * Front: dial with 12 marks and three hands. back: the open case back with a round window
 * (the scene fills it). -> { dial: { cx, cy, r }, backBox: { cx, cy, r }, crown: { x, y } }
 */
export function drawWatch(ctx, c, o = {}) {
  const cx = o.cx ?? 200, cy = o.cy ?? 200, r = o.r ?? 90, steel = steelCol(c);
  if (o.strap !== false) {
    const sc = darken(mix(c.s8, c.waste, 0.45), isDay(c) ? 0.2 : 0.35), sw = r * 1.15;
    for (const dir of [-1, 1]) {
      const y0 = dir < 0 ? cy - r * 2.2 : cy + r * 0.6;
      body(ctx, cx - sw / 2, y0, sw, r * 1.6, 12, sc, { side: true, shade: 0.14 });
      ctx.setLineDash([6, 6]); rr(ctx, cx - sw / 2 + 7, y0 + 6, sw - 14, r * 1.6 - 12, 8);
      ctx.strokeStyle = alpha(lighten(sc, 0.35), 0.9); ctx.lineWidth = 2.5; ctx.stroke(); ctx.setLineDash([]);
      if (dir > 0) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx, y0 + r * 0.7 + i * r * 0.28, Math.max(3, r * 0.05), 0, TAU); ctx.fillStyle = darken(sc, 0.5); ctx.fill(); }
    }
    for (const dir of [-1, 1]) { rr(ctx, cx - r * 0.62, cy + dir * r * 0.82 - r * 0.14, r * 1.24, r * 0.28, 6); ctx.fillStyle = darken(steel, 0.12); ctx.fill(); ctx.strokeStyle = darken(steel, 0.45); ctx.lineWidth = 2.5; ctx.stroke(); }
  }
  // crown
  const crown = pt(cx + r * 1.08, cy);
  body(ctx, cx + r * 0.94, cy - r * 0.13, r * 0.2, r * 0.26, 4, steel, { side: true });
  for (let i = 1; i < 4; i++) seg(ctx, cx + r * 0.94 + r * 0.05 * i, cy - r * 0.1, cx + r * 0.94 + r * 0.05 * i, cy + r * 0.1, darken(steel, 0.35), 2);
  disc(ctx, cx, cy, r, steel, { lw: 3 });
  const inner = r * 0.84;
  if (!o.back) {
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.9, 0, TAU); ctx.fillStyle = darken(steel, 0.18); ctx.fill();   // bezel step
    const dial = mix(lightInk(c), c.s2, 0.08);
    disc(ctx, cx, cy, inner, dial, { shade: 0.06, hi: false, rim: 0.3 });
    const ink = darken(mix(c.waste, c.stroke, 0.4), 0.45);
    for (let i = 0; i < 12; i++) {
      const a = i * 30 * D, big = i % 3 === 0, r0 = inner * (big ? 0.72 : 0.8), r1 = inner * 0.92;
      seg(ctx, cx + r0 * Math.cos(a), cy + r0 * Math.sin(a), cx + r1 * Math.cos(a), cy + r1 * Math.sin(a), ink, big ? Math.max(4, r * 0.07) : Math.max(2.5, r * 0.035));
    }
    const hand = (deg, len, w, col, tail = 0) => {
      const a = (deg - 90) * D;
      seg(ctx, cx - Math.cos(a) * tail, cy - Math.sin(a) * tail, cx + Math.cos(a) * len, cy + Math.sin(a) * len, darken(col, 0.3), w + 2);
      seg(ctx, cx - Math.cos(a) * tail, cy - Math.sin(a) * tail, cx + Math.cos(a) * len, cy + Math.sin(a) * len, col, w);
    };
    const hh = ((o.h ?? 10) % 12) * 30 + (o.m ?? 10) * 0.5, mm = (o.m ?? 10) * 6 + (o.s ?? 0) * 0.1;
    hand(hh, inner * 0.5, Math.max(6, r * 0.1), ink);
    hand(mm, inner * 0.8, Math.max(4, r * 0.065), ink);
    hand((o.s ?? 30) * 6, inner * 0.86, 3, c.s6, inner * 0.2);
    disc(ctx, cx, cy, Math.max(4, r * 0.07), c.s6, { hi: false });
  } else {
    for (let i = 0; i < 8; i++) {                                       // case-back screw notches
      const a = (i * 45 + 22) * D; ctx.save(); ctx.translate(cx + r * 0.9 * Math.cos(a), cy + r * 0.9 * Math.sin(a)); ctx.rotate(a);
      rr(ctx, -4, -6, 8, 12, 3); ctx.fillStyle = darken(steel, 0.38); ctx.fill(); ctx.restore();
    }
    ctx.beginPath(); ctx.arc(cx, cy, inner, 0, TAU); ctx.fillStyle = darken(mix(steel, c.bgDeep, 0.5), 0.45); ctx.fill();
    ctx.strokeStyle = darken(steel, 0.5); ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, inner, 200 * D, 250 * D); ctx.strokeStyle = alpha(lighten(steel, 0.5), 0.8); ctx.lineWidth = 3; ctx.stroke();
  }
  return { dial: { cx, cy, r: inner }, backBox: { cx, cy, r: inner }, crown };
}
/** drawWatchMotor(ctx, c, { x, y, s = 40, angle = 0 }): a tiny stepper motor - a copper coil on a
 * steel C-stator and a round two-pole magnet rotor at (x, y). -> { rotor: { x, y, r } } */
export function drawWatchMotor(ctx, c, o = {}) {
  const x = o.x ?? 100, y = o.y ?? 100, s = o.s ?? 40, steel = steelCol(c), cu = darken(mix(c.s8, c.gold, 0.35), 0.1);
  const rr0 = s * 0.32;
  // stator: two arms from the coil to the rotor
  body(ctx, x - s * 1.6, y - s * 0.52, s * 1.25, s * 0.22, 4, steel);
  body(ctx, x - s * 1.6, y + s * 0.3, s * 1.25, s * 0.22, 4, steel);
  body(ctx, x - s * 0.5, y - s * 0.52, s * 0.3, s * 1.04, 4, steel, { side: true });
  // coil
  body(ctx, x - s * 1.5, y - s * 0.32, s * 0.9, s * 0.64, s * 0.2, cu);
  for (let i = 1; i < 8; i++) seg(ctx, x - s * 1.5 + s * 0.11 * i, y - s * 0.28, x - s * 1.5 + s * 0.11 * i, y + s * 0.28, darken(cu, 0.28), 2);
  // rotor magnet: two halves
  const a = (o.angle ?? 0) * D;
  ctx.beginPath(); ctx.arc(x, y, rr0, a - Math.PI / 2, a + Math.PI / 2); ctx.closePath(); ctx.fillStyle = c.s6; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, rr0, a + Math.PI / 2, a + Math.PI * 1.5); ctx.closePath(); ctx.fillStyle = c.s1; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, rr0, 0, TAU); ctx.strokeStyle = darken(steel, 0.5); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, Math.max(2.5, s * 0.06), 0, TAU); ctx.fillStyle = steel; ctx.fill();
  return { rotor: { x, y, r: rr0 } };
}

// ---------------------------------------------------------------- 7. crane
function lattice(ctx, c, x0, y0, x1, y1, w, col, n) {
  // a straight lattice member from (x0, y0) to (x1, y1), w wide: two chords and zig-zag braces
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = (-dy / L) * w / 2, ny = (dx / L) * w / 2;
  const brace = darken(col, 0.16);
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, s = i % 2 ? 1 : -1;
    seg(ctx, x0 + dx * u0 + nx * s, y0 + dy * u0 + ny * s, x0 + dx * u1 - nx * s, y0 + dy * u1 - ny * s, darken(brace, 0.35), 5.5);
    seg(ctx, x0 + dx * u0 + nx * s, y0 + dy * u0 + ny * s, x0 + dx * u1 - nx * s, y0 + dy * u1 - ny * s, brace, 3);
  }
  for (const s of [-1, 1]) {
    seg(ctx, x0 + nx * s, y0 + ny * s, x1 + nx * s, y1 + ny * s, darken(col, 0.45), 8.5);
    seg(ctx, x0 + nx * s, y0 + ny * s, x1 + nx * s, y1 + ny * s, s < 0 ? lighten(col, 0.12) : col, 5.5);
  }
}
/**
 * drawCrane(ctx, c, { baseX, groundY, mastH = 330, jibL = 300, counterL = 110, trolleyX, building = true })
 * A tower crane: concrete foot, lattice mast, operator cab, jib to the right, counter-jib with
 * counterweights and the hoist drum, trolley with its sheave; a quiet building frame behind.
 * -> { drum: { x, y, r }, cableFrom: { x, y }, trolleySheave: { x, y, r }, mastTop, cab, box, jibY }
 */
export function drawCrane(ctx, c, o = {}) {
  const bx = o.baseX ?? 160, gy = o.groundY ?? 470, mh = o.mastH ?? 330, jl = o.jibL ?? 300, cl = o.counterL ?? 110;
  const day = isDay(c), yel = darken(mix(c.s2, c.gold, 0.4), day ? 0 : 0.12), org = darken(c.s8, day ? 0 : 0.12);
  const conc = concreteCol(c), steel = steelCol(c), mw = Math.max(26, mh * 0.09);
  const top = gy - mh, jibY = top, jibH = 22;
  // building frame (quiet, behind)
  if (o.building !== false) {
    const fx0 = bx + mw * 1.6, fx1 = bx + jl * 0.92, fh = mh * 0.52, floors = 4, fc = alpha(mix(conc, c.bgDeep, day ? 0.25 : 0.35), 0.9);
    for (let i = 0; i <= floors; i++) {
      const yy = gy - (fh * i) / floors; rr(ctx, fx0 - 6, yy - 9, fx1 - fx0 + 12, 9, 2); ctx.fillStyle = fc; ctx.fill();
      ctx.fillStyle = alpha(darken(fc, 0.2), 0.9); ctx.fillRect(fx0 - 6, yy - 3, fx1 - fx0 + 12, 3);
    }
    for (let j = 0; j <= 4; j++) { const xx = fx0 + ((fx1 - fx0) * j) / 4; ctx.fillStyle = fc; ctx.fillRect(xx - 5, gy - fh, 10, fh); ctx.fillStyle = alpha(darken(fc, 0.15), 0.9); ctx.fillRect(xx + 1, gy - fh, 4, fh); }
    for (let j = 0; j < 3; j++) { const xx = fx0 + ((fx1 - fx0) * (j + 0.5)) / 4; seg(ctx, xx, gy - fh - 2, xx, gy - fh - 26, alpha(darken(c.s8, 0.3), 0.6), 3); }   // rebar
  }
  // foot
  drawShadow(ctx, c, bx, gy + 2, mw * 1.7, 7);
  body(ctx, bx - mw * 1.3, gy - 22, mw * 2.6, 24, 4, conc);
  // mast
  lattice(ctx, c, bx, gy - 22, bx, top + 26, mw, yel, Math.max(4, Math.round(mh / 34)));
  // slewing ring + tower head with pendants
  body(ctx, bx - mw * 0.75, top + 14, mw * 1.5, 16, 4, org);
  const apex = pt(bx, top - 70);
  poly(ctx, [[bx - mw * 0.4, top], [apex.x - 5, apex.y], [apex.x + 5, apex.y], [bx + mw * 0.4, top]]); ctx.fillStyle = yel; ctx.fill();
  ctx.strokeStyle = darken(yel, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  // jib and counter-jib
  lattice(ctx, c, bx, jibY + jibH / 2, bx + jl, jibY + jibH / 2, jibH, yel, Math.round(jl / 26));
  lattice(ctx, c, bx - cl, jibY + jibH / 2, bx, jibY + jibH / 2, jibH, yel, Math.round(cl / 26));
  for (const [ex, ey] of [[bx + jl * 0.66, jibY], [bx - cl + 10, jibY]]) {
    seg(ctx, apex.x, apex.y, ex, ey, darken(steel, 0.4), 5); seg(ctx, apex.x, apex.y, ex, ey, steel, 2.5);
  }
  // counterweights
  for (let i = 0; i < 3; i++) body(ctx, bx - cl + 6 + i * 20, jibY + jibH, 18, 48, 3, conc, { side: true });
  // hoist drum on the counter-jib, cable wound
  const drum = { x: bx - cl * 0.36, y: jibY - 14, r: 15 };
  body(ctx, drum.x - 26, drum.y - drum.r, 52, drum.r * 2, 6, darken(steel, 0.25));
  ctx.save(); rr(ctx, drum.x - 20, drum.y - drum.r + 2, 40, drum.r * 2 - 4, 4); ctx.clip();
  ctx.fillStyle = steel; ctx.fillRect(drum.x - 20, drum.y - drum.r, 40, drum.r * 2);
  for (let i = -6; i < 6; i++) seg(ctx, drum.x + i * 4.5, drum.y - drum.r, drum.x + i * 4.5 + 6, drum.y + drum.r, darken(steel, 0.35), 2.5);
  ctx.fillStyle = alpha(lighten(steel, 0.5), 0.8); ctx.fillRect(drum.x - 20, drum.y - drum.r + 4, 40, 3);
  ctx.restore();
  for (const s of [-1, 1]) body(ctx, drum.x + s * 23 - 4, drum.y - drum.r - 6, 8, drum.r * 2 + 12, 4, org, { side: true });
  body(ctx, drum.x + 27, drum.y - 6, 12, 12, 3, darken(steel, 0.2));
  // cab under the jib root
  const cab = { x: bx + mw * 0.5, y: jibY + jibH, w: 46, h: 40 };
  body(ctx, cab.x, cab.y, cab.w, cab.h, 7, yel, { side: true });
  rr(ctx, cab.x + 8, cab.y + 7, cab.w - 16, cab.h * 0.45, 4); ctx.fillStyle = mix(c.glass, darkInk(c), 0.25); ctx.fill();
  ctx.strokeStyle = darken(yel, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  seg(ctx, cab.x + 12, cab.y + 11, cab.x + 22, cab.y + 11, alpha(lighten(c.glass, 0.5), 0.9), 3);
  // trolley + sheave
  const tx = Math.max(bx + mw + 30, Math.min(bx + jl - 20, o.trolleyX ?? bx + jl * 0.7)), ty = jibY + jibH;
  body(ctx, tx - 22, ty - 2, 44, 16, 4, org);
  for (const s of [-1, 1]) disc(ctx, tx + s * 13, ty - 2, 5, darken(steel, 0.2), { hi: false });
  const sheave = { x: tx, y: ty + 22, r: 10 };
  body(ctx, tx - 5, ty + 10, 10, 14, 2, org, { side: true });
  disc(ctx, sheave.x, sheave.y, sheave.r, steel, {});
  ctx.beginPath(); ctx.arc(sheave.x, sheave.y, 3.5, 0, TAU); ctx.fillStyle = darken(steel, 0.5); ctx.fill();
  return {
    drum, cableFrom: pt(drum.x + 6, drum.y - drum.r), trolleySheave: sheave, mastTop: pt(bx, top), cab,
    jibY: jibY + jibH / 2, box: { x0: bx - cl, y0: apex.y, w: cl + jl, h: gy - apex.y },
  };
}

// ---------------------------------------------------------------- 8. cable
/** drawCable(ctx, c, { pts: [[x, y], ...], width = 5, taut = true, tone: null | colour, hilite })
 * A steel wire rope along a polyline: rim, body, diagonal lay marks, sheen. hilite: colour of a glow. */
export function drawCable(ctx, c, o = {}) {
  const P = o.pts ?? [], w = o.width ?? 5, col = o.tone ?? darken(steelCol(c), 0.08);
  if (P.length < 2) return;
  const path = () => { ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (o.hilite) glow(ctx, path, o.hilite, w);
  path(); ctx.strokeStyle = darken(col, 0.5); ctx.lineWidth = w + 3; ctx.stroke();
  path(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  if (w >= 4) {
    ctx.strokeStyle = darken(col, 0.32); ctx.lineWidth = 2;
    for (let i = 1; i < P.length; i++) {
      const [x0, y0] = P[i - 1], [x1, y1] = P[i], L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L;
      const nx = -uy, ny = ux, step = Math.max(5, w * 1.3);
      ctx.beginPath();
      for (let s = step / 2; s < L; s += step) {
        const cx = x0 + ux * s, cy = y0 + uy * s, h = w * 0.42;
        ctx.moveTo(cx - nx * h - ux * h * 0.8, cy - ny * h - uy * h * 0.8); ctx.lineTo(cx + nx * h + ux * h * 0.8, cy + ny * h + uy * h * 0.8);
      }
      ctx.stroke();
    }
  }
  ctx.translate(-w * 0.18, -w * 0.18);
  path(); ctx.strokeStyle = alpha(lighten(col, 0.55), 0.7); ctx.lineWidth = Math.max(1.5, w * 0.25); ctx.stroke();
  ctx.restore();
}
/** drawCableLoose(ctx, c, { x0, y0, x1, y1, sag = 30, width = 5 }): a slack piece (a sagging curve). */
export function drawCableLoose(ctx, c, o = {}) {
  const { x0 = 0, y0 = 0, x1 = 100, y1 = 0 } = o, sag = o.sag ?? 30, pts = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 4 * sag * u * (1 - u)]); }
  drawCable(ctx, c, { pts, width: o.width ?? 5, tone: o.tone, hilite: o.hilite });
  return { mid: pt((x0 + x1) / 2, (y0 + y1) / 2 + sag) };
}

// ---------------------------------------------------------------- 9. hook block + beam
/** drawHookBlock(ctx, c, { x, y, s = 1 }): (x, y) = where the cable enters the block (top centre).
 * Striped side plates over a sheave, a swivel and a hook with a latch. -> { hookTip, box } */
export function drawHookBlock(ctx, c, o = {}) {
  const x = o.x ?? 300, y = o.y ?? 200, s = o.s ?? 1, yel = mix(c.s2, c.gold, 0.4), steel = steelCol(c);
  const w = 48 * s, h = 54 * s;
  disc(ctx, x, y + h * 0.35, w * 0.36, steel, {});
  body(ctx, x - w / 2, y + 4 * s, w, h, 10 * s, yel, { side: true });
  ctx.save(); rr(ctx, x - w / 2, y + 4 * s, w, h, 10 * s); ctx.clip();
  ctx.strokeStyle = alpha(darken(yel, 0.6), 0.85); ctx.lineWidth = 7 * s;
  for (let i = -3; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * 16 * s - 20 * s, y + h + 10 * s); ctx.lineTo(x + i * 16 * s + 20 * s, y); ctx.stroke(); }
  ctx.restore();
  rr(ctx, x - w / 2, y + 4 * s, w, h, 10 * s); ctx.strokeStyle = darken(yel, 0.5); ctx.lineWidth = 2.5; ctx.stroke();
  disc(ctx, x, y + h * 0.45, 7 * s, steel, { hi: false });
  // swivel
  body(ctx, x - 7 * s, y + h + 2 * s, 14 * s, 14 * s, 4, steel, { side: true });
  // hook
  const hy = y + h + 16 * s, R = 17 * s;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, hy); ctx.lineTo(x, hy + 10 * s); ctx.arc(x - R, hy + 10 * s + R * 0.2, R, 0, Math.PI * 0.95, false);
  ctx.strokeStyle = darken(steel, 0.5); ctx.lineWidth = 13 * s; ctx.stroke();
  ctx.strokeStyle = steel; ctx.lineWidth = 8.5 * s; ctx.stroke();
  ctx.beginPath(); ctx.arc(x - R, hy + 10 * s + R * 0.2, R, 0.15 * Math.PI, 0.6 * Math.PI);
  ctx.strokeStyle = alpha(lighten(steel, 0.5), 0.7); ctx.lineWidth = 3 * s; ctx.stroke();
  seg(ctx, x - 2 * R + 2 * s, hy + 6 * s, x - 3 * s, hy + 6 * s, darken(steel, 0.3), 3.5 * s);   // latch
  const hookTip = pt(x - R, hy + 10 * s + R * 1.2 - 4 * s);
  return { hookTip, box: { x0: x - Math.max(w / 2, 2 * R + 8 * s), y0: y, w: Math.max(w, 2 * R + 8 * s + w / 2), h: hy + 2 * R + 14 * s - y } };
}
/** drawBeam(ctx, c, { cx, top, w = 260, h = 44, slings = true, hook: { x, y }, seed = 3 })
 * A precast concrete beam (top face, front face, aggregate speckle, rebar stubs) with two slings
 * up to the hook. -> { box, slings: [{ x, y }] } */
export function drawBeam(ctx, c, o = {}) {
  const cx = o.cx ?? 340, top = o.top ?? 300, w = o.w ?? 260, h = o.h ?? 44, conc = concreteCol(c);
  const x0 = cx - w / 2, depth = h * 0.32, rnd = mulberry32(o.seed ?? 3), rust = darken(mix(c.s8, c.waste, 0.4), 0.2);
  const hook = o.hook ?? pt(cx, top - h * 2);
  const att = [pt(cx - w * 0.3, top + depth * 0.5), pt(cx + w * 0.3, top + depth * 0.5)];
  // rebar stubs
  for (const [ex, dir] of [[x0, -1], [x0 + w, 1]]) for (let i = 0; i < 3; i++) {
    const yy = top + depth + 8 + i * ((h - 16) / 2);
    seg(ctx, ex, yy, ex + dir * 16, yy, darken(rust, 0.4), 6); seg(ctx, ex, yy, ex + dir * 16, yy, rust, 3.5);
  }
  // top face
  poly(ctx, [[x0, top + depth], [x0 + depth, top], [x0 + w - depth * 0.2, top], [x0 + w, top + depth]]);
  ctx.fillStyle = lighten(conc, 0.16); ctx.fill(); ctx.strokeStyle = darken(conc, 0.42); ctx.lineWidth = 2.5; ctx.stroke();
  body(ctx, x0, top + depth, w, h, 4, conc, { split: 0.6 });
  ctx.save(); rr(ctx, x0, top + depth, w, h, 4); ctx.clip();
  for (let i = 0; i < Math.round(w / 6); i++) {
    ellipse(ctx, x0 + rnd() * w, top + depth + 4 + rnd() * (h - 8), 1.8 + rnd() * 1.6, 1.4 + rnd());
    ctx.fillStyle = rnd() > 0.5 ? darken(conc, 0.22) : lighten(conc, 0.2); ctx.fill();
  }
  ctx.restore();
  if (o.slings !== false) {
    const sl = darken(c.s3, 0.12);
    for (const a of att) { seg(ctx, a.x, a.y, hook.x, hook.y, darken(sl, 0.45), 9); seg(ctx, a.x, a.y, hook.x, hook.y, sl, 6); }
  }
  return { box: { x0, y0: top, w, h: h + depth }, slings: att };
}

// ---------------------------------------------------------------- 10. magnifier
/** drawMagnifier(ctx, c, { x, y, r = 70, from: [x, y], bg }) : a round callout with a rim and a
 * cone to the point it enlarges. Call clip(fn) to draw inside (the rim is redrawn on top).
 * -> { clip(fn), cx, cy, r } */
export function drawMagnifier(ctx, c, o = {}) {
  const x = o.x ?? 500, y = o.y ?? 150, r = o.r ?? 70, [fx, fy] = o.from ?? [x - 120, y + 80];
  const rimC = darken(steelCol(c), 0.2), bg = o.bg ?? mix(c.bgSurface, lightInk(c), 0.25);
  const d = Math.hypot(x - fx, y - fy), a = Math.atan2(y - fy, x - fx), b = Math.asin(Math.min(0.99, r / d));
  poly(ctx, [[fx, fy], [fx + Math.cos(a - b) * d * Math.cos(b), fy + Math.sin(a - b) * d * Math.cos(b)], [fx + Math.cos(a + b) * d * Math.cos(b), fy + Math.sin(a + b) * d * Math.cos(b)]]);
  ctx.fillStyle = alpha(lightInk(c), 0.16); ctx.fill();
  ctx.beginPath(); ctx.arc(fx, fy, 6, 0, TAU); ctx.strokeStyle = rimC; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = bg; ctx.fill();
  const rim = () => {
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.strokeStyle = darken(rimC, 0.35); ctx.lineWidth = 11; ctx.stroke();
    ctx.strokeStyle = rimC; ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, r, 200 * D, 245 * D); ctx.strokeStyle = alpha(lighten(rimC, 0.55), 0.9); ctx.lineWidth = 3; ctx.stroke();
  };
  rim();
  return {
    cx: x, cy: y, r,
    clip(fn) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - 3, 0, TAU); ctx.clip(); fn(ctx); ctx.restore(); rim(); },
  };
}

// ---------------------------------------------------------------- 11. winch + loads
/**
 * drawWinch(ctx, c, { x, groundY, wheelR = 110, axleR = 28, angle = 0, drums: null | [{ r, label }, { r, label }],
 *   handleOn = 1, rope = true, ropeLen = 140, hilite: null | 'wheel' | 'axle' })
 * Side view along the shaft: a wooden A-stand, the big spoked wheel with a handle on its rim and
 * the axle drum (rope wound) in front on the same shaft; the rope leaves the drum's right side
 * (two drums: drum 0 right, drum 1 left). -> { axle, handle, ropeX, ropes: [{ x, y0, y1 }], wheelBox }
 */
export function drawWinch(ctx, c, o = {}) {
  const x = o.x ?? 300, gy = o.groundY ?? 470, R = o.wheelR ?? 110, ar = o.axleR ?? 28, ang = (o.angle ?? 0) * D;
  const cy = gy - R - 40, wood = woodCol(c), steel = steelCol(c), wcol = mix(toneCol(c, TONES.rim), steel, 0.45);
  // stand
  for (const s of [-1, 1]) {
    poly(ctx, [[x - 6, cy - 8], [x + 6, cy - 8], [x + s * R * 0.55 + 10, gy], [x + s * R * 0.55 - 10, gy]]);
    ctx.fillStyle = s < 0 ? lighten(wood, 0.06) : darken(wood, 0.1); ctx.fill(); ctx.strokeStyle = darken(wood, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  }
  body(ctx, x - R * 0.7, gy - 14, R * 1.4, 14, 4, darken(wood, 0.05));
  drawShadow(ctx, c, x, gy + 1, R * 0.8, 6);
  // wheel
  if (o.hilite === 'wheel') glow(ctx, () => { ctx.beginPath(); ctx.arc(x, cy, R, 0, TAU); }, toneCol(c, TONES.rim), 12);
  for (let i = 0; i < 6; i++) {
    const a = ang + (i * TAU) / 6;
    seg(ctx, x, cy, x + Math.cos(a) * R, cy + Math.sin(a) * R, darken(wcol, 0.45), 11);
    seg(ctx, x, cy, x + Math.cos(a) * R, cy + Math.sin(a) * R, wcol, 7);
  }
  ctx.beginPath(); ctx.arc(x, cy, R, 0, TAU); ctx.strokeStyle = darken(wcol, 0.45); ctx.lineWidth = 17; ctx.stroke();
  ctx.strokeStyle = wcol; ctx.lineWidth = 12; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, cy, R + 2.5, 0, TAU); ctx.strokeStyle = darken(wcol, 0.2); ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, cy, R - 2, 195 * D, 255 * D); ctx.strokeStyle = alpha(lighten(wcol, 0.5), 0.9); ctx.lineWidth = 3.5; ctx.stroke();
  // handle on the rim (a peg and a wooden grip)
  const ha = ang - Math.PI / 4, handleOn = o.handleOn ?? 1, handle = pt(x + Math.cos(ha) * R, cy + Math.sin(ha) * R);
  if (handleOn) {
    disc(ctx, handle.x, handle.y, 12, darken(steel, 0.1), { hi: false });
    body(ctx, handle.x - 9, handle.y - 30, 18, 34, 9, wood, { side: true });
  }
  // drums and rope (in front, on the same shaft)
  const drums = o.drums ?? [{ r: ar }], ropes = [];
  const rope = lighten(woodCol(c), 0.28);
  drums.slice().sort((a, b) => b.r - a.r).forEach((d) => {
    if (o.hilite === 'axle') glow(ctx, () => { ctx.beginPath(); ctx.arc(x, cy, d.r, 0, TAU); }, toneCol(c, TONES.column), 6);
    disc(ctx, x, cy, d.r + 4, darken(wood, 0.1), { hi: false });
    ctx.beginPath(); ctx.arc(x, cy, d.r - 3, 0, TAU); ctx.strokeStyle = darken(rope, 0.35); ctx.lineWidth = 9; ctx.stroke();
    ctx.strokeStyle = rope; ctx.lineWidth = 6; ctx.stroke();
    ctx.save(); ctx.strokeStyle = darken(rope, 0.3); ctx.lineWidth = 2;
    for (let i = 0; i < Math.round(d.r * 0.6); i++) { const a = ang + (i * TAU) / Math.round(d.r * 0.6); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (d.r - 7), cy + Math.sin(a) * (d.r - 7)); ctx.lineTo(x + Math.cos(a + 0.12) * (d.r + 1), cy + Math.sin(a + 0.12) * (d.r + 1)); ctx.stroke(); }
    ctx.restore();
  });
  disc(ctx, x, cy, Math.max(7, ar * 0.32), steel, { hi: false });
  drums.forEach((d, i) => {
    const rx = i === 0 ? x + d.r - 1 : x - d.r + 1, y1 = cy + (o.ropeLen ?? 140) + (i ? 20 : 0);
    if (o.rope !== false) { seg(ctx, rx, cy, rx, y1, darken(rope, 0.4), 7); seg(ctx, rx, cy, rx, y1, rope, 4.5); }
    ropes.push({ x: rx, y0: cy, y1 });
    if (d.label) pill(ctx, c, String(d.label), rx + (i === 0 ? 1 : -1) * 44, cy + 64 + i * 40, { size: 26 });
  });
  return { axle: pt(x, cy), handle, ropeX: ropes[0].x, ropes, wheelBox: { x0: x - R - 9, y0: cy - R - 9, w: 2 * R + 18, h: 2 * R + 18 } };
}
/** drawLoad(ctx, c, { x, y, kind: 'sack' | 'crate' | 'bucket', w }): (x, y) = the rope end; the load
 * hangs below it. sack = SimApparatus drawSack, crate = SimApparatus drawCrate (with a rope sling),
 * bucket = own drawing. -> { box } */
export function drawLoad(ctx, c, o = {}) {
  const x = o.x ?? 300, y = o.y ?? 300, kind = o.kind ?? 'sack', rope = lighten(woodCol(c), 0.28);
  disc(ctx, x, y + 4, 6, darken(steelCol(c), 0.1), { hi: false });
  if (kind === 'sack') return drawSack(ctx, c, { x, y: y + 92, held: true, w: o.w });
  if (kind === 'crate') {
    const w = o.w ?? 80, h = w * 0.8;
    for (const s of [-1, 1]) seg(ctx, x, y + 6, x + s * w * 0.42, y + 40, darken(rope, 0.4), 5), seg(ctx, x, y + 6, x + s * w * 0.42, y + 40, rope, 3);
    return drawCrate(ctx, c, { x, y: y + 40 + h, w, h, held: true });
  }
  const w = o.w ?? 70, h = w * 0.9, st = steelCol(c), top = y + 34;
  ctx.beginPath(); ctx.arc(x, top, w * 0.55, Math.PI, 0); ctx.strokeStyle = darken(st, 0.45); ctx.lineWidth = 5; ctx.stroke();
  poly(ctx, [[x - w / 2, top], [x + w / 2, top], [x + w * 0.38, top + h], [x - w * 0.38, top + h]]); ctx.fillStyle = st; ctx.fill();
  poly(ctx, [[x + w * 0.1, top], [x + w / 2, top], [x + w * 0.38, top + h], [x + w * 0.06, top + h]]); ctx.fillStyle = darken(st, 0.18); ctx.fill();
  poly(ctx, [[x - w / 2, top], [x + w / 2, top], [x + w * 0.38, top + h], [x - w * 0.38, top + h]]); ctx.strokeStyle = darken(st, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
  for (const f of [0.3, 0.7]) seg(ctx, x - w * (0.5 - f * 0.12), top + h * f, x + w * (0.5 - f * 0.12), top + h * f, darken(st, 0.3), 3);
  ellipse(ctx, x, top, w / 2, 6); ctx.fillStyle = darken(st, 0.4); ctx.fill();
  return { box: { x0: x - w / 2, y0: y, w, h: h + 34 } };
}

// ---------------------------------------------------------------- 12. force arrow
/**
 * drawForce(ctx, c, { x, y, dx, dy, tone: 'effort' | 'load' | 'pull' | 1..8, label, side = 1,
 *   width = 14, broken = false, size = 26 })
 * A chunky arrow from its point of action (x, y) to (x + dx, y + dy): filled body, highlight, rim.
 * label: a pill beside the head on the `side` (+1 = the normal (-dy, dx)), never on the shaft;
 * at: 'tip' puts it just past the tip instead. The pill is kept inside the 680 frame (frameW). broken: two bars across the shaft (a capped length). -> { tip, tail, labelBox }
 */
export function drawForce(ctx, c, o = {}) {
  const x = o.x ?? 100, y = o.y ?? 100, dx = o.dx ?? 0, dy = o.dy ?? 80, L = Math.hypot(dx, dy) || 1;
  const col = typeof o.tone === 'number' ? toneCol(c, o.tone) : toneCol(c, TONES[o.tone ?? 'effort'] ?? 8);
  const w = o.width ?? 14, hl = Math.min(L * 0.5, w * 2.1), hw = w * 1.15;
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const bx = x + ux * (L - hl), by = y + uy * (L - hl);
  const shape = [
    [x + nx * w / 2, y + ny * w / 2], [bx + nx * w / 2, by + ny * w / 2], [bx + nx * hw, by + ny * hw], [x + dx, y + dy],
    [bx - nx * hw, by - ny * hw], [bx - nx * w / 2, by - ny * w / 2], [x - nx * w / 2, y - ny * w / 2],
  ];
  ctx.save(); ctx.lineJoin = 'round';
  poly(ctx, shape); ctx.fillStyle = col; ctx.fill();
  poly(ctx, [shape[0], shape[1], [bx, by], [x, y]]); ctx.fillStyle = (nx + ny) < 0 ? alpha(lighten(col, 0.3), 0.9) : alpha(darken(col, 0.14), 0.9); ctx.fill();
  poly(ctx, shape); ctx.strokeStyle = darken(col, 0.42); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, w * 0.45, 0, TAU); ctx.fillStyle = darken(col, 0.3); ctx.fill();   // the point of action
  if (o.broken) {
    for (const f of [0.4, 0.55]) {
      const mx = x + ux * (L - hl) * f, my = y + uy * (L - hl) * f;
      seg(ctx, mx - nx * w * 1.1 - ux * 4, my - ny * w * 1.1 - uy * 4, mx + nx * w * 1.1 + ux * 4, my + ny * w * 1.1 + uy * 4, darken(col, 0.45), 6);
      seg(ctx, mx - nx * w * 1.1 - ux * 4, my - ny * w * 1.1 - uy * 4, mx + nx * w * 1.1 + ux * 4, my + ny * w * 1.1 + uy * 4, lightInk(c), 3);
    }
  }
  ctx.restore();
  let labelBox = null;
  if (o.label != null) {
    const s = o.side ?? 1, size = o.size ?? 26;
    const tipGap = size * 0.9 + 8;
    const px = o.at === 'tip' ? x + dx + ux * tipGap * 1.6 : x + dx - ux * hl * 0.6 + nx * s * (hw + 12);
    const py = o.at === 'tip' ? y + dy + uy * tipGap : y + dy - uy * hl * 0.6 + ny * s * (hw + 12);
    let align = o.at === 'tip' ? 'center' : Math.abs(nx * s) > 0.3 ? (nx * s > 0 ? 'left' : 'right') : 'center';
    ctx.save(); ctx.font = `800 ${size}px ${c.fontBody}`; const tw = ctx.measureText(String(o.label)).width + size * 1.2; ctx.restore();
    let lx = px;
    const fw = o.frameW ?? 680;
    if (align === 'right' && lx - tw < 6) { align = 'left'; lx = 6; }
    else if (align === 'left' && lx + tw > fw - 6) { align = 'right'; lx = fw - 6; }
    else if (align === 'center') lx = Math.max(6 + tw / 2, Math.min(fw - 6 - tw / 2, lx));
    labelBox = pill(ctx, c, String(o.label), lx, py + (o.at !== 'tip' && Math.abs(nx) < 0.3 ? ny * s * size * 0.6 : 0), { size, bg: col, align });
  }
  return { tip: pt(x + dx, y + dy), tail: pt(x, y), labelBox };
}

// ---------------------------------------------------------------- 13. lab stand, thread, bobs (L02, L04)
/** Painted cast iron (the stand base and boss-head clamp). */
export function ironCol(c) {
  const b = mix(c.waste, c.s1, 0.18);
  return isDay(c) ? darken(b, 0.32) : lighten(b, 0.06);
}
/** The white of a thread, the same in day and night. */
function threadWhite(c) { return lighten(lightInk(c), 0.35); }

/**
 * drawStand(ctx, c, { x, groundY, h = 380, arm = 300, armY, baseW, alpha })
 * A heavy iron retort stand: cast base plate on the floor (it runs toward the arm side), a steel rod
 * of height h at x, a boss-head clamp with thumbscrews, and a steel cross-rod of length arm (negative
 * = to the left) with a capped end. -> { armTip, armY, rodX, top, armAt(f), box }
 */
export function drawStand(ctx, c, o = {}) {
  const x = o.x ?? 140, gy = o.groundY ?? 470, h = o.h ?? 380, arm = o.arm ?? 300;
  const dir = arm < 0 ? -1 : 1, L = Math.abs(arm);
  const iron = ironCol(c), steel = steelCol(c), bh = 26;
  const bw = o.baseW ?? Math.max(170, Math.min(300, L * 0.75));
  const bx0 = dir > 0 ? x - 46 : x + 46 - bw;
  const top = gy - bh - h, armY = o.armY ?? top + 30;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  drawShadow(ctx, c, bx0 + bw / 2, gy + 2, bw * 0.56, 9);
  // cast base: bevelled plate, cushion shade, lit top bevel, rim
  const base = [[bx0, gy], [bx0 + 10, gy - bh], [bx0 + bw - 10, gy - bh], [bx0 + bw, gy]];
  poly(ctx, base); ctx.fillStyle = iron; ctx.fill();
  ctx.save(); poly(ctx, base); ctx.clip();
  ctx.fillStyle = darken(iron, 0.22); ctx.fillRect(bx0, gy - bh * 0.42, bw, bh);
  ctx.fillStyle = alpha(lighten(iron, 0.45), 0.85); ctx.fillRect(bx0, gy - bh, bw, 4);
  ctx.restore();
  poly(ctx, base); ctx.strokeStyle = darken(iron, 0.5); ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
  // cast boss where the rod enters, and two levelling feet
  for (const fx of [bx0 + 16, bx0 + bw - 16]) body(ctx, fx - 10, gy - 3, 20, 7, 3, darken(iron, 0.15), { lw: 2 });
  body(ctx, x - 17, gy - bh - 12, 34, 16, 6, iron, { lw: 2.5 });
  // the rod
  body(ctx, x - 7, top, 14, h + 2, 6, steel, { side: true, split: 0.58, lw: 2.5 });
  disc(ctx, x, top + 2, 8, steel, { lw: 2.5 });
  // the cross-rod (drawn before the clamp so the clamp sits over its root)
  const ax0 = dir > 0 ? x : x + arm, aw = L;
  body(ctx, ax0, armY - 6, aw, 12, 6, steel, { split: 0.6, lw: 2.5 });
  body(ctx, x + arm - dir * 10 - 7, armY - 9, 14, 18, 5, darken(steel, 0.08), { lw: 2.5 });
  // boss-head clamp with thumbscrews (one behind the rod, one on top)
  const cx0 = x - 18;
  body(ctx, cx0, armY - 19, 36, 38, 7, iron, { side: true, split: 0.6, lw: 2.5 });
  seg(ctx, x - dir * 18, armY + 8, x - dir * 34, armY + 8, darken(steel, 0.1), 5);
  disc(ctx, x - dir * 38, armY + 8, 7, steel, { lw: 2 });
  seg(ctx, x, armY - 19, x, armY - 32, darken(steel, 0.1), 5);
  body(ctx, x - 9, armY - 40, 18, 9, 4, steel, { lw: 2 });
  ctx.restore();
  const tipX = x + arm - dir * 10;
  return {
    armTip: pt(tipX, armY), armY, rodX: x, top,
    armAt: (f) => pt(x + (tipX - x) * f, armY),
    box: { x0: Math.min(bx0, x - 45), y0: armY - 40, x1: Math.max(bx0 + bw, x + arm), y1: gy },
  };
}

/**
 * drawThread(ctx, c, { x0, y0, x1, y1, w = 3, lit: false | true | colour })
 * A white thread with a thin dark rim, so it reads on the day sky and at night. lit = a glow in the
 * pull tone (or the colour given) for the beat that is about the thread.
 */
export function drawThread(ctx, c, o = {}) {
  const x0 = o.x0 ?? 0, y0 = o.y0 ?? 0, x1 = o.x1 ?? x0, y1 = o.y1 ?? y0 + 100, w = o.w ?? 3;
  const path = () => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); };
  if (o.lit) glow(ctx, path, typeof o.lit === 'string' ? o.lit : toneCol(c, TONES.pull), w);
  ctx.save(); ctx.lineCap = 'round';
  path(); ctx.strokeStyle = alpha(darken(steelCol(c), 0.55), 0.9); ctx.lineWidth = w + 2.5; ctx.stroke();
  path(); ctx.strokeStyle = threadWhite(c); ctx.lineWidth = w; ctx.stroke();
  ctx.restore();
}

function metalCol(c, metal) {
  if (metal === 'steel') return steelCol(c);
  if (metal === 'iron') return ironCol(c);
  return brassCol(c);
}

/**
 * drawBob(ctx, c, { x, top, mass = 0.2 (kg), metal: 'brass' | 'steel' | 'iron', form: 'cylinder' | 'slotted',
 *   w, label, labelSize = 26, lit })
 * A hanging metal bob: an eye at (x, top) for the thread, then a solid cylinder (side view, lit top
 * face, sheen, shade side) or a slotted stack (hanger rod, discs with slots, base plate). Width grows
 * with the cube root of mass (0.2 kg -> 34 px, 1 kg -> 58, 3 kg -> 84). label sits on an embossed plate on the
 * body when it fits at labelSize, else as a pill under it.
 * -> { hook, centre, bottom, w, h, box, labelBox }
 */
export function drawBob(ctx, c, o = {}) {
  const x = o.x ?? 300, top = o.top ?? 100, mass = o.mass ?? 0.2, metal = o.metal ?? 'brass';
  const form = o.form ?? 'cylinder';
  const w = o.w ?? Math.round(34 * Math.cbrt(mass / 0.2)), h = Math.round(w * (form === 'slotted' ? 0.95 : 1.12));
  const col = metalCol(c, metal), steel = steelCol(c), by = top + 16, bottom = by + h;
  if (o.lit) glow(ctx, () => rr(ctx, x - w / 2, by, w, h, 8), typeof o.lit === 'string' ? o.lit : toneCol(c, TONES.pull), 4);
  // eye
  ctx.beginPath(); ctx.arc(x, top + 5, 5, 0, TAU);
  ctx.strokeStyle = darken(steel, 0.45); ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = steel; ctx.lineWidth = 2.5; ctx.stroke();
  const ry = Math.max(3, w * 0.13);
  if (form === 'slotted') {
    seg(ctx, x, top + 10, x, by + 6, darken(steel, 0.45), 6);
    seg(ctx, x, top + 10, x, by + 6, steel, 3);
    const n = Math.max(2, Math.min(6, Math.round(mass * 2))), dh = (h - 6) / n;
    for (let i = 0; i < n; i++) {
      const y = by + i * dh;
      body(ctx, x - w / 2, y, w, dh - 1.5, Math.min(6, dh / 2), col, { side: true, split: 0.62, shade: 0.2, lw: 2 });
      ctx.fillStyle = darken(col, 0.55); ctx.fillRect(x - 2.5, y + 2, 5, dh - 5);   // the slot
    }
    body(ctx, x - w / 2 - 3, bottom - 7, w + 6, 8, 4, darken(steel, 0.05), { lw: 2 });
  } else {
    seg(ctx, x, top + 10, x, by + 2, darken(steel, 0.45), 6);
    seg(ctx, x, top + 10, x, by + 2, steel, 3);
    body(ctx, x - w / 2, by, w, h, Math.min(9, w * 0.2), col, { side: true, split: 0.64, shade: 0.2, lw: 2.5 });
    ctx.save(); ellipse(ctx, x, by + ry * 0.6, w / 2 - 2, ry); ctx.fillStyle = lighten(col, 0.22); ctx.fill();
    ctx.strokeStyle = darken(col, 0.35); ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
    seg(ctx, x - w * 0.18, by + ry * 2 + 4, x - w * 0.18, bottom - 6, alpha(lighten(col, 0.6), 0.9), Math.max(2, w * 0.07));
  }
  let labelBox = null;
  if (o.label != null) {
    const size = o.labelSize ?? 26;
    ctx.save(); ctx.font = `800 ${size}px ${c.fontDisplay || c.fontBody}`;
    const tw = ctx.measureText(String(o.label)).width;
    if (tw < w - 8) {
      const ly = by + h * 0.56;
      rr(ctx, x - tw / 2 - 6, ly - size * 0.55, tw + 12, size * 1.1, 6); ctx.fillStyle = mix(col, lightInk(c), 0.72); ctx.fill();
      ctx.strokeStyle = darken(col, 0.35); ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = darkInk(c); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(o.label), x - 1, by + h * 0.56);
      labelBox = { x0: x - tw / 2, y0: by + h * 0.56 - size / 2, x1: x + tw / 2, y1: by + h * 0.56 + size / 2 };
      ctx.restore();
    } else {
      ctx.restore();
      labelBox = pill(ctx, c, String(o.label), x, bottom + 10 + size * 0.6, { size, align: 'center', bg: c.raised });
    }
  }
  return { hook: pt(x, top), centre: pt(x, by + h / 2), bottom, w, h, box: { x0: x - w / 2, y0: top, x1: x + w / 2, y1: bottom }, labelBox };
}

/**
 * drawWasher(ctx, c, { x, y, r = 14 }) - a small steel washer seen from a little above, resting with its
 * lowest point at (x, y): top face with a hole, side band, rim. -> { top, box }
 */
export function drawWasher(ctx, c, o = {}) {
  const x = o.x ?? 300, y = o.y ?? 300, r = o.r ?? 14, ry = r * 0.38, th = Math.max(3, r * 0.24);
  const col = steelCol(c), rimC = darken(col, 0.5);
  ctx.save();
  ellipse(ctx, x, y - ry, r, ry); ctx.fillStyle = darken(col, 0.28); ctx.fill();
  ctx.fillStyle = darken(col, 0.28); ctx.fillRect(x - r, y - ry - th, 2 * r, th);
  ctx.beginPath(); ctx.moveTo(x - r, y - ry - th); ctx.lineTo(x - r, y - ry); ctx.ellipse(x, y - ry, r, ry, 0, Math.PI, 0, true);
  ctx.lineTo(x + r, y - ry - th); ctx.strokeStyle = rimC; ctx.lineWidth = 2; ctx.stroke();
  ellipse(ctx, x, y - ry - th, r, ry); ctx.fillStyle = lighten(col, 0.12); ctx.fill(); ctx.strokeStyle = rimC; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(x, y - ry - th, r * 0.7, ry * 0.7, 0, 200 * D, 250 * D);
  ctx.strokeStyle = alpha(lighten(col, 0.6), 0.9); ctx.lineWidth = 2; ctx.stroke();
  ellipse(ctx, x, y - ry - th, r * 0.4, ry * 0.4); ctx.fillStyle = darken(col, 0.6); ctx.fill();
  ctx.restore();
  return { top: y - th - 2 * ry, box: { x0: x - r, y0: y - th - 2 * ry, x1: x + r, y1: y } };
}

// ---------------------------------------------------------------- 11. coil spring, pointer ruler, slotted weights (L04-L05)
const WIRE = { thin: 4.5, thick: 8 };
/** Spring steel: a little bluer than the stand's steel. */
function springCol(c) { return mix(steelCol(c), c.s1, 0.12); }
// One wire stroke: dark rim, the wire, and (front turns) a highlight on the lit side.
function wireStroke(ctx, path, col, w, hi) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  path(); ctx.strokeStyle = darken(col, 0.55); ctx.lineWidth = w + 3; ctx.stroke();
  path(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  if (hi) {
    ctx.translate(-w * 0.14, -w * 0.2);
    path(); ctx.strokeStyle = alpha(lighten(col, 0.6), 0.9); ctx.lineWidth = Math.max(1.5, w * 0.32); ctx.stroke();
  }
  ctx.restore();
}

/**
 * drawCoilSpring(ctx, c, { x, top, natural, ext = 0, coils = 12, wire: 'thin' | 'thick' | px, r, col, lit, alpha })
 * A helical coil spring in 3/4 view hanging from (x, top): a round end loop at each end, the helix
 * between them with its back half-turns dark and its front half-turns lit (highlight top-left).
 * Its length, top hook to bottom hook, is exactly natural + ext; the coils open as it stretches
 * (pitch = body / coils). natural defaults to a close-wound coil. The k = 100 N/m spring of the
 * module is the default (12 coils, thin wire, r 17); 'thick' wire draws a stiffer spring.
 * lit = a glow round the coil (true = pull tone, or a colour).
 * -> { top, hook, bottom, pitch, r, body: { y0, y1 }, box }   hook = (x, bottom), where a load hangs.
 */
export function drawCoilSpring(ctx, c, o = {}) {
  const x = o.x ?? 300, top = o.top ?? 80, n = Math.max(2, o.coils ?? 12);
  const w = typeof o.wire === 'number' ? o.wire : (WIRE[o.wire] ?? WIRE.thin);
  const r = o.r ?? (o.wire === 'thick' ? 20 : 17), loopR = Math.max(7, r * 0.5), ry = r * 0.34;
  const lead = loopR * 2 + Math.max(6, r * 0.5);
  const natural = o.natural ?? Math.round(n * w * 1.08 + 2 * lead + 2 * ry);
  const bottom = top + natural + (o.ext ?? 0);
  const y0 = top + lead, y1 = Math.max(y0 + n * w * 0.9, bottom - lead), pitch = (y1 - y0) / n;
  const col = o.col ?? springCol(c), back = darken(col, isDay(c) ? 0.32 : 0.16);
  const P = (phi) => [x - r * Math.cos(phi), y0 + (phi / TAU) * pitch + ry * Math.sin(phi) - ry * Math.sin(0)];
  const half = (k) => () => {           // half-turn k: k even = front (phi k*pi .. (k+1)*pi), odd = back
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const [px, py] = P((k + i / 14) * Math.PI);
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    }
  };
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.lit) glow(ctx, () => rr(ctx, x - r - 4, y0 - ry - 4, 2 * r + 8, y1 - y0 + 2 * ry + 8, r * 0.6), typeof o.lit === 'string' ? o.lit : toneCol(c, TONES.pull), 4);
  for (let k = 1; k < 2 * n; k += 2) wireStroke(ctx, half(k), back, w * 0.92, false);
  // end loops (vertical, facing the viewer) with a neck from the first / last turn
  const end = (yEnd, sgn) => {
    const yl = sgn < 0 ? top + loopR : bottom - loopR;
    wireStroke(ctx, () => {
      ctx.beginPath(); ctx.moveTo(x - r, yEnd);
      ctx.quadraticCurveTo(x - r * 0.1, yEnd, x, yl - sgn * loopR);
    }, col, w, true);
    wireStroke(ctx, () => { ctx.beginPath(); ctx.ellipse(x, yl, loopR * 0.86, loopR, 0, 0, TAU); }, col, w, true);
  };
  end(y0, -1);
  for (let k = 0; k < 2 * n; k += 2) wireStroke(ctx, half(k), col, w, true);
  end(P(n * TAU)[1], 1);
  ctx.restore();
  return {
    top: pt(x, top), hook: pt(x, bottom), bottom, pitch, r, body: { y0, y1 },
    box: { x0: x - r - w, y0: top, x1: x + r + w, y1: bottom },
  };
}

/**
 * drawPointerRuler(ctx, c, { x, top, cm, pxPerCm, zeroY = top + 16, w = 58, side = 'left', minor = 2,
 *   fmt, every = 1, numSize = 26, pointer, pointerFrom, tone, lit, alpha })
 * A pale wooden scale standing upright, x = its left edge: ticks on the side facing the spring
 * ('left' or 'right'), a big number at every whole unit (fmt(i) -> text, default String(i)), minor
 * ticks (minor parts per unit); every = label every n-th unit. 0 sits at zeroY and values grow DOWN. pointer = a value: a steel
 * needle from pointerFrom (the spring's x) to the tick edge, ending in a coloured tab (tone, default
 * accent). Works for cm (pxPerCm 28-40) and metres (pxPerCm = px per metre, fmt i => i + ' m').
 * -> { yAt(v), pointerY, box }
 */
export function drawPointerRuler(ctx, c, o = {}) {
  const x = o.x ?? 300, top = o.top ?? 80, cm = o.cm ?? 8, ppc = o.pxPerCm ?? 30;
  const zeroY = o.zeroY ?? top + 16, w = o.w ?? 58, side = o.side ?? 'left', minor = Math.max(1, o.minor ?? 2);
  const yAt = (v) => zeroY + v * ppc, bot = yAt(cm) + 20, h = bot - top;
  const board = mix(mix(c.gold, c.s8, 0.25), lightInk(c), isDay(c) ? 0.42 : 0.12), ink = darken(board, 0.72);
  const edge = side === 'left' ? x : x + w, dir = side === 'left' ? 1 : -1;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  if (o.lit) glow(ctx, () => rr(ctx, x, top, w, h, 6), typeof o.lit === 'string' ? o.lit : c.accent, 4);
  body(ctx, x, top, w, h, 6, board, { side: true, split: 0.8, shade: 0.12, lw: 2.5 });
  ctx.lineCap = 'butt';
  const steps = Math.round(cm * minor);
  for (let i = 0; i <= steps; i++) {
    const y = yAt(i / minor), major = i % minor === 0, half = !major && minor % 2 === 0 && i % (minor / 2) === 0;
    const L = major ? w * 0.36 : half ? w * 0.24 : w * 0.15;
    ctx.beginPath(); ctx.moveTo(edge, y); ctx.lineTo(edge + dir * L, y);
    ctx.strokeStyle = ink; ctx.lineWidth = major ? 3 : 2; ctx.stroke();
  }
  const ns = o.numSize ?? 26, fmt = o.fmt ?? ((i) => String(i));
  ctx.font = `700 ${ns}px ${c.fontDisplay || c.fontBody}`; ctx.fillStyle = ink;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const nx = edge + dir * (w * 0.36 + (w * 0.64) / 2);
  const every = Math.max(1, o.every ?? 1);
  for (let i = 0; i <= Math.floor(cm + 1e-9); i += every) ctx.fillText(fmt(i), nx, yAt(i) + 1);
  let pointerY = null;
  if (o.pointer != null) {
    pointerY = yAt(o.pointer);
    const fx = o.pointerFrom ?? (edge - dir * 40), tone = o.tone ?? c.accent;
    if (o.lit) glow(ctx, () => { ctx.beginPath(); ctx.moveTo(fx, pointerY); ctx.lineTo(edge, pointerY); }, tone, 6);
    seg(ctx, fx, pointerY, edge - dir * 10, pointerY, darken(steelCol(c), 0.5), 6);
    seg(ctx, fx, pointerY, edge - dir * 10, pointerY, steelCol(c), 3);
    const tx = edge - dir * 2;
    poly(ctx, [[tx, pointerY], [tx - dir * 16, pointerY - 9], [tx - dir * 24, pointerY - 9], [tx - dir * 24, pointerY + 9], [tx - dir * 16, pointerY + 9]]);
    ctx.fillStyle = tone; ctx.fill(); ctx.strokeStyle = darken(tone, 0.45); ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  }
  ctx.restore();
  return { yAt, pointerY, box: { x0: x, y0: top, x1: x + w, y1: bot } };
}

// One slotted disc (or the base plate) in 3/4 view: side band, lit top face, slot.
function slottedDisc(ctx, c, x, y, w, dh, ry, col, slot) {
  const band = () => {
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y + dh);
    ctx.ellipse(x, y + dh, w / 2, ry, 0, Math.PI, 0, true); ctx.lineTo(x + w / 2, y); ctx.closePath();
  };
  band(); ctx.fillStyle = col; ctx.fill();
  ctx.save(); band(); ctx.clip();
  ctx.fillStyle = darken(col, 0.2); ctx.fillRect(x + w * 0.14, y, w, dh + ry + 2);
  ctx.fillStyle = alpha(lighten(col, 0.5), 0.85); ctx.fillRect(x - w * 0.36, y + 2, Math.max(2, w * 0.08), dh + ry);
  if (slot) { ctx.fillStyle = darken(col, 0.6); ctx.fillRect(x - 3, y, 6, dh + ry + 2); }
  ctx.restore();
  band(); ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  ellipse(ctx, x, y, w / 2, ry); ctx.fillStyle = lighten(col, 0.16); ctx.fill();
  ctx.strokeStyle = darken(col, 0.4); ctx.lineWidth = 2; ctx.stroke();
  if (slot) { ctx.fillStyle = darken(col, 0.6); ctx.fillRect(x - 3, y, 6, ry); }
}

/**
 * drawSlotted(ctx, c, { x, top, n, grams = 100, w = 58, hanger = true, lit, alpha })
 * A slotted-mass hanger hooked at (x, top): an S-hook, a steel rod, a base plate and n brass slotted
 * discs (grams each; the label is the scene's job) stacked on the plate, each with its slot.
 * hanger = false: just a resting stack of n discs whose top face centre is (x, top) (weights waiting
 * on a bench). -> { bottom, hook, centre, top, discs: [{ y }], w, box }   weight acts from centre.
 */
export function drawSlotted(ctx, c, o = {}) {
  const x = o.x ?? 300, top = o.top ?? 100, n = Math.max(0, Math.round(o.n ?? 1)), w = o.w ?? 58;
  const dh = Math.round(w * 0.24), ry = w * 0.15, col = brassCol(c), steel = steelCol(c);
  const hanger = o.hanger !== false;
  const rodL = hanger ? Math.max(3, n) * dh + 22 : 0;
  const plateY = hanger ? top + 14 + rodL : top + n * dh;           // top face of the base plate / floor of the stack
  const bottom = hanger ? plateY + 8 + ry : plateY + ry;
  const discs = [];
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const y0 = plateY - n * dh;
  if (o.lit) glow(ctx, () => rr(ctx, x - w / 2 - 4, (hanger ? top : y0) - 4, w + 8, bottom - (hanger ? top : y0) + 8, 10), typeof o.lit === 'string' ? o.lit : toneCol(c, TONES.load), 4);
  if (!hanger) drawShadow(ctx, c, x, bottom, w * 0.6, ry * 0.9);
  if (hanger) {
    // S-hook: open on the left, its inner top at (x, top)
    wireStroke(ctx, () => { ctx.beginPath(); ctx.arc(x, top + 7, 7, Math.PI * 0.95, Math.PI * 2.5); }, steel, 3.5, true);
    seg(ctx, x, top + 14, x, plateY, darken(steel, 0.5), 7);
    seg(ctx, x, top + 14, x, plateY, steel, 4);
    slottedDisc(ctx, c, x, plateY, w + 4, 8, ry, darken(steel, 0.08), false);
  }
  for (let i = 0; i < n; i++) {
    const y = plateY - (i + 1) * dh;
    slottedDisc(ctx, c, x, y, w, dh, ry, col, true);
    discs.unshift({ y });
  }
  if (hanger) {
    const yTop = n ? plateY - n * dh : plateY;
    seg(ctx, x, top + 14, x, yTop, darken(steel, 0.5), 7);
    seg(ctx, x, top + 14, x, yTop, steel, 4);
  }
  ctx.restore();
  const ty = hanger ? top : y0 - ry;
  return {
    bottom, hook: pt(x, top), top: ty, centre: pt(x, (Math.max(ty, y0 - ry) + bottom) / 2), discs, w,
    box: { x0: x - w / 2 - 2, y0: ty, x1: x + w / 2 + 2, y1: bottom },
  };
}

// ---------------------------------------------------------------- 12. spring launcher (L05)
/**
 * drawLauncher(ctx, c, { x, y, len, pull = 0, pxPerCm = 32, ball = true, ballR = 20, cm = 8, marks = [],
 *   markTone, endLabel, bench = true | false | { x0, x1, depth }, hilite: null | 'spring' | 'ruler' | 'ball' | 'catch', alpha })
 * A spring launcher lying on a bench, side view, firing to the RIGHT. x = left end, y = bench top.
 * A wooden beam with a steel rail cap (a ratchet rack of notches, one per cm); a slot in the beam's
 * face holds THE k = 100 N/m coil (MK drawCoilSpring's coil laid horizontal: 12 thin coils, r 17,
 * natural 121 px) hooked from a front post to a steel sled; the sled carries a cup with the steel
 * ball on the rail and a catch (pawl lever) that drops into the notch at each whole cm. Pulling
 * back (pull, cm) moves the sled and ball LEFT and stretches the coil by exactly pull x pxPerCm.
 * A cm ruler on the beam's lower face: 0 under the sled index at rest, values grow to the left;
 * marks = cm values flagged in markTone; endLabel = small text past the 0 end. Muzzle ring at the right.
 * len defaults to the shortest launcher that fits cm. ball = false leaves the ball to the scene.
 * -> { ballCentre, ballR, catchX, box, restX, xAt(v), railY, idxX, springBox, mouth }
 *    restX = ball centre at pull 0; xAt(v) = ruler x of v cm; idxX = the sled index (reads the ruler).
 */
export function drawLauncher(ctx, c, o = {}) {
  const x = o.x ?? 40, y = o.y ?? 400, ppc = o.pxPerCm ?? 32, cmMax = o.cm ?? 8, bR = o.ballR ?? 20;
  const NAT = 121, frontW = 36, rearW = 22;
  const len = o.len ?? Math.round(rearW + 24 + cmMax * ppc + bR * 2 + NAT + frontW + 18);
  const pull = Math.max(0, o.pull ?? 0);
  const railY = y - 124, yc = railY + 40, x1 = x + len, frontX = x1 - frontW;
  const postPeg = frontX - 14, restPeg = postPeg - NAT, restX = restPeg + bR + 8;
  const bx = restX - pull * ppc, by = railY - bR, peg = bx - bR - 8;
  const xAt = (v) => restPeg - v * ppc;
  const day = isDay(c), steel = steelCol(c), wood = woodCol(c), spr = springCol(c);
  const hl = o.hilite ?? null, acc = c.accent;
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;

  // bench: a thick wooden top with a front face and grain
  if (o.bench !== false) {
    const b = typeof o.bench === 'object' ? o.bench : {};
    const bx0 = b.x0 ?? x - 24, bx1 = b.x1 ?? x1 + 24, dep = b.depth ?? 36;
    const top = lighten(mix(wood, c.gold, 0.2), day ? 0.12 : 0.02);
    ctx.fillStyle = top; ctx.fillRect(bx0, y - 10, bx1 - bx0, 12);
    ctx.fillStyle = alpha(lighten(top, 0.4), 0.8); ctx.fillRect(bx0, y - 9, bx1 - bx0, 3);
    body(ctx, bx0, y + 2, bx1 - bx0, dep, 4, darken(top, 0.14), { shade: 0.18, split: 0.55 });
    ctx.strokeStyle = alpha(darken(top, 0.45), 0.5); ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const gy = y + 10 + i * 9; ctx.beginPath(); ctx.moveTo(bx0 + 10 + i * 30, gy);
      ctx.bezierCurveTo(bx0 + (bx1 - bx0) * 0.3, gy - 3, bx0 + (bx1 - bx0) * 0.6, gy + 4, bx1 - 14 - i * 20, gy); ctx.stroke();
    }
    seg(ctx, bx0, y - 10, bx1, y - 10, darken(top, 0.4), 2);
  }
  drawShadow(ctx, c, x + len / 2, y - 6, len * 0.52, 8);

  // feet and beam
  [x + 30, x1 - 40].forEach((fx) => body(ctx, fx - 14, y - 12, 28, 10, 3, darken(steel, 0.25), { shade: 0.2 }));
  body(ctx, x, railY + 10, len, y - 10 - railY - 8, 6, wood, { shade: 0.14, split: 0.7 });
  // spring slot: a dark recess in the beam face
  const sx0 = x + rearW + 6, sx1 = frontX - 4, sy0 = yc - 24, sy1 = yc + 24;
  rr(ctx, sx0, sy0, sx1 - sx0, sy1 - sy0, 8); ctx.fillStyle = darken(wood, day ? 0.5 : 0.55); ctx.fill();
  ctx.save(); rr(ctx, sx0, sy0, sx1 - sx0, sy1 - sy0, 8); ctx.clip();
  ctx.fillStyle = alpha(darken(wood, 0.8), 0.6); ctx.fillRect(sx0, sy0, sx1 - sx0, 9);
  ctx.restore();
  rr(ctx, sx0, sy0, sx1 - sx0, sy1 - sy0, 8); ctx.strokeStyle = darken(wood, 0.6); ctx.lineWidth = 2.5; ctx.stroke();
  seg(ctx, sx0 + 6, sy1 + 2, sx1 - 6, sy1 + 2, alpha(lighten(wood, 0.4), 0.7), 2);

  // rail cap with the ratchet rack (a notch at each whole cm under the pawl tip)
  body(ctx, x + 4, railY, len - 8, 12, 3, steel, { shade: 0.2, split: 0.6 });
  const tipAt = (v) => xAt(v) - 26;
  ctx.fillStyle = darken(steel, 0.55);
  for (let v = 0; v <= Math.floor(cmMax + 1e-9); v++) {
    const tx = tipAt(v);
    poly(ctx, [[tx - 7, railY], [tx + 1, railY], [tx + 1, railY + 6]]); ctx.fill();
  }

  // rear stop and front block with the post
  body(ctx, x, railY - 30, rearW, y - 10 - railY + 30, 5, darken(steel, 0.12), { side: true, split: 0.62 });
  disc(ctx, x + rearW / 2, railY - 16, 4.5, darken(steel, 0.3), { hi: false, lw: 2 });
  body(ctx, frontX, railY - 8, frontW, y - 10 - railY + 8, 6, darken(steel, 0.12), { side: true, split: 0.62 });
  body(ctx, postPeg - 6, sy0 + 4, frontX - postPeg + 8, sy1 - sy0 - 8, 3, darken(steel, 0.2), { side: true });
  [railY + 12, y - 30].forEach((ry) => disc(ctx, frontX + frontW / 2, ry, 4.5, darken(steel, 0.32), { hi: false, lw: 2 }));

  // THE coil, horizontal, from the sled peg (left) to the post peg (right)
  {
    const n = 12, w = WIRE.thin, r = 17, loopR = 8.5, ry = r * 0.34, lead = loopR * 2 + 8.5;
    const xL = peg - loopR, xR = postPeg + loopR;
    const xa = xL + lead, xb = Math.max(xa + n * w * 0.9, xR - lead), pitch = (xb - xa) / n;
    const back = darken(spr, day ? 0.32 : 0.16);
    const P = (phi) => [xa + (phi / TAU) * pitch + ry * Math.sin(phi), yc - r * Math.cos(phi)];
    const half = (k) => () => {
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) { const [px, py] = P((k + i / 14) * Math.PI); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    };
    if (hl === 'spring') glow(ctx, () => rr(ctx, xL - 4, yc - r - 6, xR - xL + 8, 2 * r + 12, r * 0.6), toneCol(c, TONES.pull), 4);
    for (let k = 1; k < 2 * n; k += 2) wireStroke(ctx, half(k), back, w * 0.92, false);
    const end = (xe, sgn) => {
      const xl = sgn < 0 ? xL + loopR : xR - loopR;
      wireStroke(ctx, () => { ctx.beginPath(); ctx.moveTo(xe, yc - r); ctx.quadraticCurveTo(xe, yc - r * 0.1, xl - sgn * loopR, yc); }, spr, w, true);
      wireStroke(ctx, () => { ctx.beginPath(); ctx.ellipse(xl, yc, loopR, loopR * 0.86, 0, 0, TAU); }, spr, w, true);
    };
    end(xa, -1);
    for (let k = 0; k < 2 * n; k += 2) wireStroke(ctx, half(k), spr, w, true);
    end(P(n * TAU)[0], 1);
    disc(ctx, postPeg, yc, 4, darken(steel, 0.1), { hi: false, lw: 2 });
  }

  // ruler on the lower face: 0 under the sled index at rest, values grow LEFT
  const rTop = railY + 70, rH = 46, rx0 = xAt(cmMax) - 20;
  let rx1 = frontX - 6;
  if (o.endLabel) { ctx.save(); ctx.font = `700 24px ${c.fontBody}`; rx1 = Math.max(rx1, xAt(0) + 30 + ctx.measureText(o.endLabel).width); ctx.restore(); }
  const board = mix(mix(c.gold, c.s8, 0.25), lightInk(c), day ? 0.42 : 0.12), ink = darken(board, 0.72);
  if (hl === 'ruler') glow(ctx, () => rr(ctx, rx0, rTop, rx1 - rx0, rH, 6), acc, 4);
  body(ctx, rx0, rTop, rx1 - rx0, rH, 6, board, { shade: 0.1, split: 0.78 });
  for (let i = 0; i <= Math.round(cmMax * 2); i++) {
    const tx = xAt(i / 2), major = i % 2 === 0;
    seg(ctx, tx, rTop + 1, tx, rTop + (major ? 14 : 8), ink, major ? 3 : 2);
  }
  ctx.font = `700 26px ${c.fontDisplay || c.fontBody}`; ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let v = 0; v <= Math.floor(cmMax + 1e-9); v++) ctx.fillText(String(v), xAt(v), rTop + 31);
  const mt = o.markTone ?? acc;
  (o.marks || []).forEach((v) => {
    const mx = xAt(v);
    seg(ctx, mx, rTop + 1, mx, rTop + 18, darken(mt, 0.2), 5);
    poly(ctx, [[mx - 9, rTop - 1], [mx + 9, rTop - 1], [mx, rTop + 11]]); ctx.fillStyle = mt; ctx.fill();
    ctx.strokeStyle = darken(mt, 0.45); ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
  });
  if (o.endLabel) {
    ctx.font = `700 24px ${c.fontBody}`; ctx.fillStyle = ink; ctx.textAlign = 'left';
    ctx.fillText(o.endLabel, xAt(0) + 20, rTop + 31);
  }

  // sled: a steel block on the rail with a cup for the ball, a tab down to the coil peg and an index
  const sX0 = bx - bR - 26, sX1 = bx - bR + 6;
  body(ctx, peg - 7, railY + 6, 14, rTop - railY - 2, 3, darken(steel, 0.08), { side: true });
  poly(ctx, [[peg - 9, rTop - 2], [peg + 9, rTop - 2], [peg, rTop + 10]]);
  ctx.fillStyle = toneCol(c, 6); ctx.fill(); ctx.strokeStyle = darken(toneCol(c, 6), 0.45); ctx.lineWidth = 2; ctx.stroke();
  disc(ctx, peg, yc, 4.5, lighten(steel, 0.1), { hi: false, lw: 2 });
  body(ctx, sX0, railY - 26, sX1 - sX0, 26, 5, steel, { shade: 0.2, split: 0.6 });
  ctx.beginPath(); ctx.moveTo(sX1 - 2, railY - 26); ctx.arc(bx, by, bR + 5, 200 * D, 160 * D, true);
  ctx.lineTo(sX1 - 2, railY); ctx.closePath(); ctx.fillStyle = darken(steel, 0.1); ctx.fill();
  ctx.strokeStyle = darken(steel, 0.45); ctx.lineWidth = 2; ctx.stroke();
  // catch: a pawl lever on the sled's rear face, tip down into the notch (rides on the rail between cm)
  const onNotch = Math.abs(pull - Math.round(pull)) < 0.04;
  const tipX = tipAt(pull), tipY = railY + (onNotch ? 5 : -1), piv = pt(sX0 + 3, railY - 14), kn = pt(sX0 - 16, railY - 20);
  if (hl === 'catch') glow(ctx, () => { ctx.beginPath(); ctx.moveTo(kn.x, kn.y); ctx.lineTo(piv.x, piv.y); ctx.lineTo(tipX, tipY); }, acc, 8);
  seg(ctx, piv.x, piv.y, tipX, tipY, darken(steel, 0.55), 9);
  seg(ctx, piv.x, piv.y, tipX, tipY, lighten(steel, 0.05), 5);
  seg(ctx, piv.x, piv.y, kn.x, kn.y, darken(steel, 0.55), 8);
  seg(ctx, piv.x, piv.y, kn.x, kn.y, steel, 4);
  disc(ctx, kn.x, kn.y, 6.5, toneCol(c, 6), { lw: 2 });
  disc(ctx, piv.x, piv.y, 4, darken(steel, 0.3), { hi: false, lw: 2 });

  // muzzle ring (back half), ball, ring front half
  const mx = frontX + frontW / 2, mR = bR + 7;
  const ring = (a0, a1) => { ctx.beginPath(); ctx.ellipse(mx, by, mR * 0.34, mR, 0, a0, a1); };
  wireStroke(ctx, () => ring(-Math.PI / 2, Math.PI / 2), darken(steel, 0.25), 7, false);
  if (o.ball !== false) {
    if (hl === 'ball') glow(ctx, () => { ctx.beginPath(); ctx.arc(bx, by, bR, 0, TAU); }, acc, 4);
    disc(ctx, bx, by, bR, lighten(steel, day ? 0.05 : 0.0), { shade: 0.3, lw: 2.5 });
    ctx.beginPath(); ctx.arc(bx - bR * 0.36, by - bR * 0.38, bR * 0.2, 0, TAU);
    ctx.fillStyle = alpha(lighten(steel, 0.8), 0.95); ctx.fill();
  }
  wireStroke(ctx, () => ring(Math.PI / 2, Math.PI * 1.5), steel, 7, true);
  ctx.restore();
  return {
    ballCentre: pt(bx, by), ballR: bR, catchX: tipX, restX, xAt, railY, idxX: peg,
    springBox: { x0: peg - 8.5, y0: yc - 17, x1: postPeg + 8.5, y1: yc + 17 },
    mouth: pt(x1, by),
    box: { x0: x, y0: railY - 52, x1, y1: y + (o.bench === false ? 0 : 38) },
  };
}
