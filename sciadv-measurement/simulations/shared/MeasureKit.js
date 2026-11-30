// MeasureKit.js - the measurement course cast (canvas parts + small SVG twins).
// Course-local, written generic so it can later move to the kit as SimMeasure.
// Every canvas part: fn(ctx, c, o) with c = scene colours (loadColors) and o = options in
// design px; each returns the boxes / points a scene needs. Tokens only. Quill card shapes:
// flat fill, one cushion shade, one highlight, a darker rim; key light top-left.
// Manual: MeasureKit.md (read that, not this file).
import {
  mix, alpha, lighten, darken, luma, rr, font, ellipse, drawShadow, clamp01, pill,
} from 'simulations/base/kit/SimLook.js';

const TAU = Math.PI * 2;
const isDay = (c) => luma(c.bgDeep) > 0.5;

/** Series colour 1..8 (the stick tones: stick 1, 2, 3 = series 1, 2, 3 everywhere). */
export function toneCol(c, tone = 1) {
  return c['s' + ((((tone - 1) % 8) + 8) % 8 + 1)];
}
/** Plain wood (sticks, frames, scales). Same world in both themes, a little dimmer at night. */
export function woodCol(c) {
  return darken(mix(c.s8, c.s2, 0.45), isDay(c) ? 0.26 : 0.4);
}
/** Brushed steel (rod, dial case, steel scale). */
export function steelCol(c) {
  return isDay(c) ? mix(c.stroke, c.glass, 0.25) : mix(c.labelMuted, c.glass, 0.2);
}
/** Chalk white, readable on the board in both themes. */
export function chalkCol(c) {
  return lighten(c.glass, 0.78);
}
function boardCol(c) {
  return darken(mix(c.s3, c.stroke, 0.55), 0.74);
}

// A flat body with a cushion shade on the lower part, a highlight strip on top and a rim.
function body(ctx, x, y, w, h, r, col, o = {}) {
  rr(ctx, x, y, w, h, r); ctx.fillStyle = col; ctx.fill();
  ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
  ctx.fillStyle = darken(col, o.shade ?? 0.14);
  ctx.fillRect(x, y + h * (o.split ?? 0.62), w, h);
  ctx.fillStyle = alpha(lighten(col, 0.42), 0.85);
  rr(ctx, x + Math.min(6, w * 0.08), y + Math.max(2, h * 0.12), w - Math.min(12, w * 0.16), Math.max(2, h * 0.16), 2);
  ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, r);
  ctx.strokeStyle = darken(col, o.rim ?? 0.38); ctx.lineWidth = o.lw ?? 2; ctx.stroke();
}

// ---------------------------------------------------------------- classroom
/**
 * drawClassroom(ctx, c, { x0, x1, floorY, wallTop, bottom, side, window, door })
 * window: { x, y, w, h }; door: { x, w, h }. -> { wall: {x, y, w, h}, floorY, dadoTop }
 */
export function drawClassroom(ctx, c, o = {}) {
  const x0 = o.x0 ?? 0, x1 = o.x1 ?? 680, floorY = o.floorY ?? 390, top = o.wallTop ?? 0;
  const bottom = o.bottom ?? 520, side = o.side ?? 40;
  const xa = x0 + side, xb = x1 - side, day = isDay(c);
  const paint = day ? mix(c.bgSurface, c.s2, 0.13) : mix(c.bgSurface, c.s2, 0.1);
  const dado = darken(mix(paint, c.s3, 0.32), day ? 0.08 : 0.04);
  // ceiling and side walls (left lit, right in shade)
  ctx.fillStyle = darken(paint, 0.05); ctx.fillRect(x0, 0, x1 - x0, floorY);
  if (top > 0) {
    ctx.fillStyle = lighten(paint, day ? 0.35 : 0.04);
    ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x1, 0); ctx.lineTo(xb, top); ctx.lineTo(xa, top); ctx.closePath(); ctx.fill();
  }
  const sideWall = (xo, xi, k) => {
    ctx.fillStyle = darken(paint, k);
    ctx.beginPath(); ctx.moveTo(xo, 0); ctx.lineTo(xi, top); ctx.lineTo(xi, floorY); ctx.lineTo(xo, bottom); ctx.closePath(); ctx.fill();
  };
  if (side > 0) { sideWall(x0, xa, 0.06); sideWall(x1, xb, 0.16); }
  // back wall
  const wallH = floorY - top;
  ctx.fillStyle = paint; ctx.fillRect(xa, top, xb - xa, wallH);
  // key light from the top left (day) or a lamp pool from above (night)
  const g = ctx.createRadialGradient(day ? xa + 60 : (xa + xb) / 2, top, 10, day ? xa + 60 : (xa + xb) / 2, top, (xb - xa) * 0.8);
  g.addColorStop(0, alpha(day ? lighten(paint, 0.6) : c.gold, day ? 0.5 : 0.16));
  g.addColorStop(1, alpha(paint, 0));
  ctx.fillStyle = g; ctx.fillRect(xa, top, xb - xa, wallH);
  // dado band, its rail, skirting
  const dadoTop = floorY - Math.min(96, wallH * 0.3);
  ctx.fillStyle = dado; ctx.fillRect(xa, dadoTop, xb - xa, floorY - dadoTop);
  ctx.fillStyle = darken(dado, 0.1); ctx.fillRect(xa, floorY - (floorY - dadoTop) * 0.35, xb - xa, (floorY - dadoTop) * 0.35);
  ctx.fillStyle = lighten(dado, 0.25); ctx.fillRect(xa, dadoTop - 6, xb - xa, 4);
  ctx.fillStyle = darken(dado, 0.3); ctx.fillRect(xa, dadoTop - 2, xb - xa, 2);
  ctx.fillStyle = darken(dado, 0.38); ctx.fillRect(xa, floorY - 9, xb - xa, 9);
  ctx.fillStyle = alpha(lighten(dado, 0.3), 0.7); ctx.fillRect(xa, floorY - 9, xb - xa, 2);
  // side-wall dado continues in perspective
  if (side > 0) {
    for (const [xo, xi, k] of [[x0, xa, 0.08], [x1, xb, 0.2]]) {
      const yo = bottom - (bottom - floorY) * 0 - (floorY - dadoTop) * 1.25;
      ctx.fillStyle = darken(dado, k);
      ctx.beginPath(); ctx.moveTo(xi, dadoTop); ctx.lineTo(xo, yo); ctx.lineTo(xo, bottom); ctx.lineTo(xi, floorY); ctx.closePath(); ctx.fill();
    }
  }
  // floor: stone slabs in quiet perspective
  const fl = day ? mix(c.bgDeep, c.labelMuted, 0.3) : mix(c.bgDeep, c.labelMuted, 0.18);
  ctx.fillStyle = fl;
  ctx.beginPath(); ctx.moveTo(xa, floorY); ctx.lineTo(xb, floorY); ctx.lineTo(x1, bottom); ctx.lineTo(x0, bottom); ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.moveTo(xa, floorY); ctx.lineTo(xb, floorY); ctx.lineTo(x1, bottom); ctx.lineTo(x0, bottom); ctx.closePath(); ctx.clip();
  ctx.strokeStyle = alpha(darken(fl, 0.3), 0.45); ctx.lineWidth = 2;
  const vx = (xa + xb) / 2, n = 8;
  for (let i = 0; i <= n; i++) {
    const bx = x0 - 120 + (x1 - x0 + 240) * i / n, tx = xa + (xb - xa) * i / n;
    ctx.beginPath(); ctx.moveTo(tx, floorY); ctx.lineTo(bx, bottom); ctx.stroke();
  }
  for (let k = 1; k < 5; k++) {
    const yy = floorY + (bottom - floorY) * Math.pow(k / 5, 1.45);
    ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x1, yy); ctx.stroke();
  }
  ctx.fillStyle = alpha(darken(fl, 0.4), day ? 0.18 : 0.35);       // shade along the wall foot
  ctx.fillRect(x0, floorY, x1 - x0, 10);
  ctx.restore();
  void vx;
  // window
  if (o.window) {
    const w = o.window;
    body(ctx, w.x - 8, w.y - 8, w.w + 16, w.h + 16, 6, woodCol(c), { split: 0.9 });
    const sky = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
    sky.addColorStop(0, c.setSkyTop); sky.addColorStop(1, c.setSkyLow);
    ctx.fillStyle = sky; ctx.fillRect(w.x, w.y, w.w, w.h);
    if (!day) {
      ctx.fillStyle = c.setStar;
      [[0.2, 0.25], [0.7, 0.18], [0.45, 0.55], [0.85, 0.7]].forEach(([u, v]) => {
        ctx.beginPath(); ctx.arc(w.x + w.w * u, w.y + w.h * v, 2, 0, TAU); ctx.fill();
      });
    } else {
      ctx.fillStyle = alpha(lighten(c.setSkyLow, 0.7), 0.7);
      ellipse(ctx, w.x + w.w * 0.32, w.y + w.h * 0.36, w.w * 0.16, w.h * 0.06); ctx.fill();
    }
    ctx.fillStyle = woodCol(c);
    ctx.fillRect(w.x + w.w / 2 - 3, w.y, 6, w.h); ctx.fillRect(w.x, w.y + w.h / 2 - 3, w.w, 6);
    if (day) {                                                          // daylight patch on the floor
      ctx.fillStyle = alpha(lighten(fl, 0.7), 0.35);
      ctx.beginPath(); ctx.moveTo(w.x + 10, floorY + 4); ctx.lineTo(w.x + w.w + 10, floorY + 4);
      ctx.lineTo(w.x + w.w + 60, floorY + 60); ctx.lineTo(w.x + 50, floorY + 60); ctx.closePath(); ctx.fill();
    }
  }
  if (o.door) {
    const d = o.door, dh = d.h ?? wallH * 0.68, dy = floorY - dh;
    body(ctx, d.x - 6, dy - 6, d.w + 12, dh + 6, 4, darken(woodCol(c), 0.1), { split: 0.95 });
    body(ctx, d.x, dy, d.w, dh, 3, woodCol(c), { split: 0.7, shade: 0.1 });
    ctx.strokeStyle = darken(woodCol(c), 0.3); ctx.lineWidth = 2;
    rr(ctx, d.x + 8, dy + 10, d.w - 16, dh * 0.38, 3); ctx.stroke();
    rr(ctx, d.x + 8, dy + dh * 0.5, d.w - 16, dh * 0.42, 3); ctx.stroke();
    ctx.beginPath(); ctx.arc(d.x + d.w - 12, dy + dh * 0.5, 4, 0, TAU); ctx.fillStyle = c.gold; ctx.fill();
  }
  return { wall: { x: xa, y: top, w: xb - xa, h: wallH }, floorY, dadoTop };
}

// ---------------------------------------------------------------- blackboard
/** Chalk writing: Fredoka in chalk white with a soft fixed-pattern edge. -> width */
export function chalkText(ctx, c, text, x, y, o = {}) {
  const size = o.size ?? 40, col = chalkCol(c), a = o.alpha ?? 1;
  ctx.save();
  ctx.font = font(c, 600, size, true);
  ctx.textAlign = o.align ?? 'left'; ctx.textBaseline = 'middle';
  ctx.globalAlpha = a * 0.3; ctx.fillStyle = col;
  ctx.fillText(text, x + 1.2, y + 1);
  ctx.globalAlpha = a * 0.92;
  ctx.fillText(text, x, y);
  const w = ctx.measureText(text).width;
  // chalk grain: thin board-coloured scratches through the letters, fixed pattern
  const x0 = (o.align === 'center') ? x - w / 2 : (o.align === 'right') ? x - w : x;
  ctx.globalAlpha = a * 0.35; ctx.strokeStyle = boardCol(c); ctx.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) {
    const yy = y - size * 0.3 + i * size * 0.19;
    ctx.beginPath(); ctx.moveTo(x0, yy + (i % 2)); ctx.lineTo(x0 + w, yy - (i % 2)); ctx.stroke();
  }
  ctx.restore();
  return w;
}

/**
 * drawBlackboard(ctx, c, { x, y, w, h, lines: [text | {text, size, alpha}], size })
 * -> { box (writing area), write(lines) }
 */
export function drawBlackboard(ctx, c, o = {}) {
  const x = o.x ?? 80, y = o.y ?? 100, w = o.w ?? 240, h = o.h ?? 150, f = 10;
  const wood = woodCol(c), board = boardCol(c);
  drawShadow(ctx, c, x + w / 2 + 6, y + h + 26, w * 0.45, 6, 0.6);
  body(ctx, x - f, y - f, w + 2 * f, h + 2 * f, 6, wood, { split: 0.92 });
  ctx.fillStyle = board; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = darken(board, 0.25); ctx.fillRect(x, y + h * 0.7, w, h * 0.3);   // cushion shade
  ctx.fillStyle = alpha(lighten(board, 0.25), 0.5);                                  // sheen top-left
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w * 0.35, y); ctx.lineTo(x, y + h * 0.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = alpha(chalkCol(c), 0.07);                                          // old chalk dust
  [[0.22, 0.4, 0.16, 0.08], [0.62, 0.3, 0.2, 0.07], [0.45, 0.78, 0.25, 0.06]].forEach(([u, v, rx, ry]) => {
    ellipse(ctx, x + w * u, y + h * v, w * rx, h * ry, -0.1); ctx.fill();
  });
  ctx.strokeStyle = darken(board, 0.5); ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
  // chalk tray with two sticks of chalk
  body(ctx, x - 4, y + h + f - 2, w + 8, 10, 3, darken(wood, 0.06), { split: 0.5 });
  const ch = chalkCol(c);
  [[0.2, 22], [0.3, 16]].forEach(([u, l]) => {
    rr(ctx, x + w * u, y + h + f - 7, l, 6, 3); ctx.fillStyle = ch; ctx.fill();
    ctx.strokeStyle = alpha(darken(ch, 0.35), 0.8); ctx.lineWidth = 1.5; ctx.stroke();
  });
  const box = { x, y, w, h };
  const write = (lines, wo = {}) => {
    const size = wo.size ?? o.size ?? 38, gap = size * 1.25;
    const y0 = y + h / 2 - ((lines.length - 1) * gap) / 2;
    lines.forEach((ln, i) => {
      const L = typeof ln === 'string' ? { text: ln } : ln;
      chalkText(ctx, c, L.text, x + (wo.align === 'left' ? 18 : w / 2), y0 + i * gap,
        { size: L.size ?? size, align: wo.align ?? 'center', alpha: L.alpha ?? 1 });
    });
  };
  if (o.lines) write(o.lines);
  return { box, write };
}

// ---------------------------------------------------------------- sticks
/**
 * drawStick(ctx, c, { x, y, len, thick = 14, tone = 1, ghost, label, shade, shadow, glow, alpha })
 * (x, y) = left end on the centre line. shade: +1 lighter, -1 darker body. -> box
 */
export function drawStick(ctx, c, o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, len = o.len ?? 60, t = o.thick ?? 14, tone = o.tone ?? 1;
  const box = { x, y: y - t / 2, w: len, h: t };
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  if (o.ghost) {
    rr(ctx, x, y - t / 2, len, t, t / 2);
    ctx.setLineDash([6, 5]); ctx.strokeStyle = alpha(c.label, 0.55); ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    return box;
  }
  if (o.shadow) drawShadow(ctx, c, x + len / 2, y + t / 2 + 2, len * 0.5, 3.5, 0.9);
  if (o.glow) {
    ctx.save(); ctx.shadowColor = alpha(toneCol(c, tone), 0.9); ctx.shadowBlur = 16;
    rr(ctx, x, y - t / 2, len, t, t / 2); ctx.fillStyle = toneCol(c, tone); ctx.fill(); ctx.restore();
  }
  let col = mix(woodCol(c), toneCol(c, tone), 0.22);
  if (o.shade > 0) col = lighten(col, 0.16 * o.shade);
  if (o.shade < 0) col = darken(col, 0.14 * -o.shade);
  const r = Math.min(t / 2, len / 2);
  rr(ctx, x, y - t / 2, len, t, r); ctx.fillStyle = col; ctx.fill();
  ctx.save(); rr(ctx, x, y - t / 2, len, t, r); ctx.clip();
  ctx.fillStyle = darken(col, 0.16); ctx.fillRect(x, y + t * 0.12, len, t);      // cushion shade
  ctx.strokeStyle = alpha(darken(col, 0.32), 0.55); ctx.lineWidth = 1.2;          // grain
  for (let i = 0; i < 2; i++) {
    const gy = y - t * 0.12 + i * t * 0.26, ph = (len * 0.37 + i * 11) % 23;
    ctx.beginPath(); ctx.moveTo(x + 2, gy);
    for (let s = 8; s < len; s += 16) ctx.quadraticCurveTo(x + s - 4, gy + (((s + ph) % 3) - 1) * 1.3, x + s + 4, gy);
    ctx.stroke();
  }
  const cap = Math.min(t * 0.85, len * 0.2), tc = toneCol(c, tone);              // painted end caps
  for (const cx of [x, x + len - cap]) {
    ctx.fillStyle = tc; ctx.fillRect(cx, y - t / 2, cap, t);
    ctx.fillStyle = darken(tc, 0.2); ctx.fillRect(cx, y + t * 0.12, cap, t);
  }
  ctx.fillStyle = alpha(lighten(col, 0.55), 0.9);                                // top highlight
  ctx.fillRect(x + r * 0.6, y - t / 2 + 2, len - r * 1.2, Math.max(1.5, t * 0.14));
  ctx.restore();
  rr(ctx, x, y - t / 2, len, t, r);
  ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  if (o.label) {
    const size = o.labelSize ?? 26;
    pill(ctx, c, o.label, x + len + 12, y, { size, align: 'left', bg: toneCol(c, tone) });
  }
  return box;
}

/**
 * drawStickRow(ctx, c, { x, y, unitLen, count, tone, thick, gap = 0, highlight, shadow = true })
 * Sticks end to end, alternating light / dark so each length can be counted. A fractional
 * count draws the last stick whole, partly past the end. highlight: index or 'all'.
 * -> { end (x at count lengths), boxes }
 */
export function drawStickRow(ctx, c, o = {}) {
  const x = o.x ?? 0, y = o.y ?? 0, u = o.unitLen ?? 40, n = o.count ?? 0, gap = o.gap ?? 0;
  const boxes = [];
  for (let i = 0; i < Math.ceil(n - 1e-9); i++) {
    const hi = o.highlight === 'all' || o.highlight === i;
    boxes.push(drawStick(ctx, c, {
      x: x + i * (u + gap), y, len: u, thick: o.thick ?? 14, tone: o.tone ?? 1,
      shade: i % 2 ? -1 : 1, shadow: o.shadow ?? true, glow: hi,
    }));
  }
  return { end: x + n * (u + gap) - (n > 0 ? gap : 0), boxes };
}

// ---------------------------------------------------------------- metre scale
/**
 * drawMetreScale(ctx, c, { x, y, len (px per 1 m), metres = 1, thick = 34, numbersEvery = 10,
 *   steel, numberSize = 22 }) (x, y) = the 0 mark, top edge. -> { toPx(cm), box }
 */
export function drawMetreScale(ctx, c, o = {}) {
  const x = o.x ?? 40, y = o.y ?? 200, L = o.len ?? 500, m = o.metres ?? 1, t = o.thick ?? 34;
  const total = 100 * m, pxcm = L / 100, pad = 10, ns = o.numberSize ?? 22;
  const every = o.numbersEvery ?? (pxcm * 10 >= ns * 1.6 ? 10 : 20);
  const col = o.steel ? steelCol(c) : lighten(woodCol(c), 0.35);
  const toPx = (cm) => x + cm * pxcm;
  drawShadow(ctx, c, x + (L * m) / 2, y + t + 4, (L * m) / 2 + pad, 4, 0.7);
  body(ctx, x - pad, y, L * m + 2 * pad, t, 4, col, { split: 0.78, shade: 0.12 });
  // ink from the body's own lightness: dark wood at night gets light ink (contrast in both themes)
  const ink = luma(col) < 0.45 ? lighten(col, 0.85) : darken(col, 0.75);
  ctx.strokeStyle = ink; ctx.lineCap = 'butt';
  const step = pxcm >= 3 ? 1 : pxcm * 5 >= 3 ? 5 : 10;
  for (let cm = 0; cm <= total + 1e-9; cm += step) {
    const big = cm % 10 === 0, mid = cm % 5 === 0;
    const h = big ? t * 0.46 : mid ? t * 0.32 : t * 0.2;
    ctx.lineWidth = big ? 2.2 : 1.4;
    ctx.beginPath(); ctx.moveTo(toPx(cm), y + 1); ctx.lineTo(toPx(cm), y + h); ctx.stroke();
  }
  ctx.font = font(c, 700, ns, true); ctx.fillStyle = ink;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  // end numbers sit inside the scale (0 left-aligned, the last one right-aligned), so two
  // scales laid end to end never run "100" into the next "0"
  const inset = o.endInset ?? true;
  for (let cm = 0; cm <= total + 1e-9; cm += every) {
    const end = cm === 0 ? 'left' : Math.abs(cm - total) < 1e-6 ? 'right' : 'center';
    // "0" starts just right of its tick; the last number ends at the body's end (not past it)
    const tw = ctx.measureText(String(cm)).width;
    const dx = !inset ? 0 : end === 'left' ? Math.max(0, tw / 2 - 1) : end === 'right' ? Math.min(0, pad - tw / 2 - 1) : 0;
    ctx.textAlign = 'center';
    ctx.fillText(String(cm), toPx(cm) + dx, y + t - 4);
  }
  ctx.textAlign = 'center';
  return { toPx, box: { x: x - pad, y, w: L * m + 2 * pad, h: t } };
}

// ---------------------------------------------------------------- dial scale
/**
 * drawDialScale(ctx, c, { cx, cy, r = 110, kg = 0, rings, numberSize }) - ONE hanging spring
 * scale: kg ring inside, lb ring outside, both true to 1 kg = 2.2046 lb, ONE needle.
 * rings: [{ unit:'kg', max:10, major:1 }, { unit:'lb', max:22, major:2 }]; lbSize; lit (crossed numbers in needle red)
 * -> { hookBottom, needleTip, box, angle(kg) }
 */
export const LB_PER_KG = 2.2046;
export function drawDialScale(ctx, c, o = {}) {
  const cx = o.cx ?? 340, cy = o.cy ?? 200, r = o.r ?? 110;
  const rings = o.rings ?? [{ unit: 'kg', max: 10, major: 1 }, { unit: 'lb', max: 22, major: 2 }];
  const kin = rings[0], kout = rings[1];
  const kgMax = kin.max;
  // 0 at about half past 7, full scale at about half past 4 (270 degrees of sweep): the
  // wide bottom gap keeps the "kg" name clear of the "0" and "10"
  const A0 = Math.PI * 0.75, SW = Math.PI * 1.5;
  const angle = (kgv) => A0 + SW * clamp01(kgv / kgMax);
  const toKg = (u, v) => (u === 'lb' ? v / LB_PER_KG : v);
  const day = isDay(c), steel = steelCol(c);
  const face = day ? c.bgSurface : mix(c.bgSurface, c.label, 0.1), ink = c.label;
  const band = day ? mix(face, c.s5, 0.2) : mix(face, c.s5, 0.3);
  const rIn = r * 0.70, rB = r * 0.94;                    // inner face edge, outer band edge
  const P = (a, rad) => [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad];
  // top ring and stem
  ctx.strokeStyle = darken(steel, 0.25); ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy - r - 30, 13, 0, TAU); ctx.stroke();
  ctx.strokeStyle = lighten(steel, 0.3); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy - r - 30, 13, Math.PI * 1.05, Math.PI * 1.6); ctx.stroke();
  body(ctx, cx - 6, cy - r - 18, 12, 22, 3, steel, { split: 0.5 });
  // case: shadow, steel, lower cushion shade, rim
  ctx.beginPath(); ctx.arc(cx + 3, cy + 6, r, 0, TAU); ctx.fillStyle = alpha(darken(c.bgDeep, 0.5), day ? 0.18 : 0.45); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = steel; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip();
  ctx.fillStyle = darken(steel, 0.18); ctx.fillRect(cx - r, cy + r * 0.3, 2 * r, r);
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.strokeStyle = darken(steel, 0.42); ctx.lineWidth = 2.5; ctx.stroke();
  // outer band (lb): tinted ring with its own rims
  ctx.beginPath(); ctx.arc(cx, cy, rB, 0, TAU); ctx.fillStyle = band; ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, rB, 0, TAU); ctx.strokeStyle = darken(band, 0.35); ctx.lineWidth = 2; ctx.stroke();
  // inner face (kg): its own disc, rim and lower shade
  ctx.beginPath(); ctx.arc(cx, cy, rIn, 0, TAU); ctx.fillStyle = face; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, rIn, 0, TAU); ctx.clip();
  ctx.fillStyle = alpha(darken(face, 0.5), 0.07); ctx.fillRect(cx - r, cy + rIn * 0.45, 2 * r, r);
  ctx.restore();
  ctx.beginPath(); ctx.arc(cx, cy, rIn, 0, TAU); ctx.strokeStyle = darken(band, 0.35); ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = alpha(c.bgSurface, 0.55);                // glass glint
  ellipse(ctx, cx - r * 0.42, cy - r * 0.62, r * 0.24, r * 0.06, -0.55); ctx.fill();
  const kgSize = o.numberSize ?? Math.max(26, Math.round(r * 0.23));
  const lbSize = o.lbSize ?? Math.max(18, Math.round(r * 0.17));
  const tick = (a, r0, r1, lw) => {
    const [x0, y0] = P(a, r0), [x1, y1] = P(a, r1);
    ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  };
  ctx.strokeStyle = ink; ctx.lineCap = 'round';
  // lb ticks hang from the band's outer edge; lb numbers sit in the band
  const lbNums = [];
  for (let v = 0; v <= kout.max + 1e-9; v += kout.major / 2) {
    const kgv = toKg(kout.unit, v); if (kgv > kgMax + 1e-6) break;
    const maj = Math.abs(v / kout.major - Math.round(v / kout.major)) < 1e-6;
    tick(angle(kgv), rB * (maj ? 0.88 : 0.93), rB * 0.985, maj ? 3 : 2);
  }
  for (let v = 0; v <= kout.max + 1e-9; v += kout.major * (o.lbEvery ?? 2)) {
    const kgv = toKg(kout.unit, v); if (kgv > kgMax + 1e-6) break;
    lbNums.push({ a: angle(kgv), t: String(v) });
  }
  // kg ticks stand on the inner face's edge; kg numbers inside them
  const kgNums = [];
  for (let v = 0; v <= kin.max + 1e-9; v += kin.major / 2) {
    const maj = Math.abs(v / kin.major - Math.round(v / kin.major)) < 1e-6;
    tick(angle(v), rIn * (maj ? 0.83 : 0.89), rIn * 0.97, maj ? 3.5 : 2);
  }
  for (let v = 0; v <= kin.max + 1e-9; v += kin.major * (o.kgEvery ?? 1)) kgNums.push({ a: angle(v), t: String(v) });
  const rLb = (rIn + rB * 0.88) / 2, rKg = rIn * 0.70;
  const write = (list, rad, size, col, halo) => {
    ctx.font = font(c, 700, size, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const n of list) {
      const [x, y] = P(n.a, rad);
      if (halo) { ctx.strokeStyle = halo; ctx.lineWidth = Math.max(5, size * 0.32); ctx.strokeText(n.t, x, y); }
      ctx.fillStyle = col; ctx.fillText(n.t, x, y);
    }
  };
  write(lbNums, rLb, lbSize, ink);
  write(kgNums, rKg, kgSize, ink);
  // ring names: "kg" in the inner face, "lb" in the band, both in the bottom gap
  ctx.font = font(c, 800, Math.round(kgSize * 0.85), true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = ink; ctx.fillText(kin.unit, cx, cy + rIn * 0.34);
  ctx.font = font(c, 800, lbSize, true); ctx.fillStyle = c.s5ink ?? ink; ctx.fillText(kout.unit, cx, cy + rLb);
  // the one needle: pivot to the band's outer edge, crossing both rings
  const a = angle(o.kg ?? 0), L = rB * 0.97;
  const [tx, ty] = P(a, L);
  const tip = { x: tx, y: ty };
  const nx = -Math.sin(a), ny = Math.cos(a), hw = Math.max(3, r * 0.032);
  const needle = () => {
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(cx + nx * hw - Math.cos(a) * r * 0.14, cy + ny * hw - Math.sin(a) * r * 0.14);
    ctx.lineTo(cx - nx * hw - Math.cos(a) * r * 0.14, cy - ny * hw - Math.sin(a) * r * 0.14);
    ctx.closePath();
  };
  ctx.save(); ctx.translate(2, 3); needle(); ctx.fillStyle = alpha(darken(c.bgDeep, 0.5), 0.3); ctx.fill(); ctx.restore();
  needle(); ctx.fillStyle = c.s6; ctx.fill(); ctx.strokeStyle = darken(c.s6, 0.4); ctx.lineWidth = 1.5; ctx.stroke();
  // numbers the needle crosses come back on top, haloed, so the reading stays legible
  const near = (n) => Math.abs(Math.atan2(Math.sin(n.a - a), Math.cos(n.a - a))) < 0.16;
  // lit: the crossed numbers turn the needle's colour (the beat's reading)
  const litCol = o.lit ? darken(c.s6, 0.12) : ink;
  write(kgNums.filter(near), rKg, kgSize, litCol, face);
  write(lbNums.filter(near), rLb, lbSize, litCol, band);
  // small pivot cap
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.065, 0, TAU); ctx.fillStyle = darken(steel, 0.3); ctx.fill();
  ctx.beginPath(); ctx.arc(cx - r * 0.02, cy - r * 0.02, r * 0.025, 0, TAU); ctx.fillStyle = lighten(steel, 0.5); ctx.fill();
  // hook below
  const hy = cy + r;
  body(ctx, cx - 5, hy - 2, 10, 20, 3, steel, { split: 0.5 });
  ctx.strokeStyle = darken(steel, 0.3); ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, hy + 16); ctx.lineTo(cx, hy + 30);
  ctx.arc(cx - 10, hy + 30, 10, 0, Math.PI * 0.95); ctx.stroke();
  ctx.strokeStyle = lighten(steel, 0.3); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx - 1.5, hy + 17); ctx.lineTo(cx - 1.5, hy + 28); ctx.stroke();
  return { hookBottom: { x: cx - 10, y: hy + 40 }, needleTip: tip, box: { x: cx - r, y: cy - r - 45, w: 2 * r, h: 2 * r + 85 }, angle };
}

// ---------------------------------------------------------------- rod
/** drawRod(ctx, c, { x, y, len, thick = 18 }) (x, y) = left end, centre line. -> box */
export function drawRod(ctx, c, o = {}) {
  const x = o.x ?? 40, y = o.y ?? 200, L = o.len ?? 400, t = o.thick ?? 18;
  const st = steelCol(c);
  drawShadow(ctx, c, x + L / 2, y + t / 2 + 6, L / 2, 4, 0.8);
  ctx.fillStyle = st; ctx.fillRect(x, y - t / 2, L, t);
  ctx.fillStyle = darken(st, 0.2); ctx.fillRect(x, y + t * 0.08, L, t * 0.42);
  ctx.fillStyle = alpha(lighten(st, 0.65), 0.95); ctx.fillRect(x + 4, y - t * 0.3, L - 8, t * 0.18);
  ctx.strokeStyle = darken(st, 0.45); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - t / 2); ctx.lineTo(x + L, y - t / 2);
  ctx.moveTo(x, y + t / 2); ctx.lineTo(x + L, y + t / 2); ctx.stroke();
  for (const ex of [x, x + L]) {                                    // end faces
    ellipse(ctx, ex, y, t * 0.22, t / 2); ctx.fillStyle = ex === x ? lighten(st, 0.2) : darken(st, 0.08); ctx.fill();
    ctx.strokeStyle = darken(st, 0.45); ctx.stroke();
  }
  return { x: x - t * 0.22, y: y - t / 2, w: L + t * 0.44, h: t };
}

// ---------------------------------------------------------------- thermometer
/**
 * drawThermometer(ctx, c, { x, y, len = 320, angle = 0, reading = 37, thick = 24, numberSize = 22 })
 * Clinical, 35-42 degC. (x, y) = bulb centre; the tube runs along angle. -> { box, tip }
 */
export function drawThermometer(ctx, c, o = {}) {
  const x = o.x ?? 80, y = o.y ?? 300, L = o.len ?? 320, ang = o.angle ?? 0, t = o.thick ?? 24;
  const ns = o.numberSize ?? 22, rb = t * 0.62, sh = ns + 10;     // sh = printed scale strip height
  const s0 = rb + L * 0.12, s1 = L - t * 0.8;                     // 35 and 42 along the tube
  const at = (v) => s0 + (s1 - s0) * (v - 35) / 7;
  const day = isDay(c);
  const glass = day ? mix(c.bgSurface, c.glass, 0.35) : mix(c.bgSurface, c.glass, 0.25);
  const strip = day ? mix(c.bgSurface, c.s2, 0.06) : mix(c.bgSurface, c.label, 0.12);
  const fluid = c.s6;
  const v = Math.max(35, Math.min(42, o.reading ?? 37));
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ellipse(ctx, L / 2, t * 0.8, L / 2, 4); ctx.fillStyle = alpha(darken(c.bgDeep, 0.5), day ? 0.14 : 0.4); ctx.fill();
  // one glass body: the tube with the printed scale strip fused along its top
  const top = -t / 2 - sh;
  body(ctx, rb * 0.4, top, L - rb * 0.4, t + sh, Math.min(t / 2 + 4, 16), glass, { split: 0.8, shade: 0.08, rim: 0.4 });
  rr(ctx, s0 - ns * 0.9, top + 3, s1 - s0 + ns * 1.8, sh - 2, 5);
  ctx.fillStyle = strip; ctx.fill();
  ctx.strokeStyle = alpha(darken(strip, 0.3), 0.8); ctx.lineWidth = 1.5; ctx.stroke();
  // the bore and the column (cushion shaded)
  const bw = Math.max(5, t * 0.3), by = t * 0.08;
  rr(ctx, rb * 0.5, by - bw / 2, s1 + t * 0.3 - rb * 0.5, bw, bw / 2); ctx.fillStyle = alpha(darken(glass, 0.15), 0.6); ctx.fill();
  rr(ctx, rb * 0.5, by - bw / 2, at(v) - rb * 0.5, bw, bw / 2); ctx.fillStyle = fluid; ctx.fill();
  ctx.fillStyle = darken(fluid, 0.22); ctx.fillRect(rb * 0.5, by + bw * 0.1, at(v) - rb * 0.5 - bw / 2, bw * 0.4);
  ctx.fillStyle = alpha(lighten(fluid, 0.6), 0.8); ctx.fillRect(rb * 0.8, by - bw * 0.35, at(v) - rb - bw / 2, Math.max(1.5, bw * 0.18));
  // ticks hang from the strip's lower edge into the glass; numbers printed on the strip
  ctx.strokeStyle = c.label; ctx.lineCap = 'round';
  const tickTop = -t / 2 + 1;
  for (let k = 0; k <= 70; k++) {
    const big = k % 10 === 0, mid = k % 5 === 0, px = at(35 + k / 10);
    if (!mid && (s1 - s0) / 70 < 2.4) continue;
    ctx.lineWidth = big ? 2.2 : 1.2;
    ctx.beginPath(); ctx.moveTo(px, tickTop); ctx.lineTo(px, tickTop + (big ? t * 0.36 : mid ? t * 0.26 : t * 0.15)); ctx.stroke();
  }
  const step = (s1 - s0) / 7 >= ns * 1.35 ? 1 : 2;
  ctx.font = font(c, 700, ns, true); ctx.fillStyle = c.label; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let d = 35; d <= 42; d += step) ctx.fillText(String(d), at(d), top + sh / 2 + 1);
  // constriction just above the bulb
  ctx.fillStyle = alpha(darken(glass, 0.3), 0.6); ctx.fillRect(rb + L * 0.05, by - bw, 3, bw * 2);
  ctx.fillStyle = alpha(c.bgSurface, 0.6); ctx.fillRect(rb, t * 0.32, L - rb - t, 2.5);   // glass glint
  // bulb: glass, fluid with a lower cushion shade and a highlight, rim
  ctx.beginPath(); ctx.arc(0, by, rb, 0, TAU); ctx.fillStyle = glass; ctx.fill();
  ctx.beginPath(); ctx.arc(0, by, rb * 0.74, 0, TAU); ctx.fillStyle = fluid; ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(0, by, rb * 0.74, 0, TAU); ctx.clip();
  ctx.fillStyle = darken(fluid, 0.22); ctx.fillRect(-rb, by + rb * 0.15, 2 * rb, rb);
  ctx.restore();
  ctx.beginPath(); ctx.arc(-rb * 0.28, by - rb * 0.3, rb * 0.2, 0, TAU); ctx.fillStyle = alpha(lighten(fluid, 0.7), 0.85); ctx.fill();
  ctx.beginPath(); ctx.arc(0, by, rb, 0, TAU); ctx.strokeStyle = darken(glass, 0.4); ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  const ex = x + Math.cos(ang) * L, ey = y + Math.sin(ang) * L;
  return { box: { x: Math.min(x, ex) - rb, y: Math.min(y, ey) - rb - ns, w: Math.abs(ex - x) + 2 * rb, h: Math.abs(ey - y) + 2 * rb + ns }, tip: { x: x + Math.cos(ang) * at(v), y: y + Math.sin(ang) * at(v) } };
}

// ---------------------------------------------------------------- tile floor
/**
 * drawTileFloor(ctx, c, { x, y, cols, rows, tile, mark: { c0, r0, n }, markTone })
 * Top view. -> { tileBox(col, row), box, markBox }
 */
export function drawTileFloor(ctx, c, o = {}) {
  const x = o.x ?? 40, y = o.y ?? 40, nc = o.cols ?? 12, nr = o.rows ?? 16, T = o.tile ?? 24;
  const g = Math.max(1.5, T * 0.07), day = isDay(c);
  const grout = day ? mix(c.stroke, c.bgDeep, 0.3) : mix(c.bgDeep, c.stroke, 0.35);
  const base = day ? mix(c.bgSurface, c.s2, 0.14) : mix(c.bgSurface, c.labelMuted, 0.2);
  ctx.fillStyle = grout; rr(ctx, x - g, y - g, nc * T + 2 * g, nr * T + 2 * g, 4); ctx.fill();
  const tileBox = (ci, ri) => ({ x: x + ci * T, y: y + ri * T, w: T, h: T });
  for (let ri = 0; ri < nr; ri++) for (let ci = 0; ci < nc; ci++) {
    const b = tileBox(ci, ri), k = ((ci * 7 + ri * 13) % 5) * 0.012;
    const col = darken(base, k);
    ctx.fillStyle = col; ctx.fillRect(b.x + g / 2, b.y + g / 2, T - g, T - g);
    ctx.fillStyle = darken(col, 0.1); ctx.fillRect(b.x + g / 2, b.y + T * 0.72, T - g, T * 0.28 - g / 2);
    ctx.fillStyle = alpha(lighten(col, 0.5), 0.7); ctx.fillRect(b.x + g / 2 + 1, b.y + g / 2 + 1, T * 0.4, Math.max(1.5, T * 0.07));
  }
  let markBox = null;
  if (o.mark) {
    const m = o.mark, tc = o.markTone ? toneCol(c, o.markTone) : c.annot;
    markBox = { x: x + m.c0 * T, y: y + m.r0 * T, w: m.n * T, h: m.n * T };
    ctx.fillStyle = alpha(tc, 0.16); ctx.fillRect(markBox.x, markBox.y, markBox.w, markBox.h);
    rr(ctx, markBox.x, markBox.y, markBox.w, markBox.h, 3);
    ctx.strokeStyle = darken(tc, 0.25); ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = tc; ctx.lineWidth = 3.5; ctx.stroke();
  }
  return { tileBox, box: { x, y, w: nc * T, h: nr * T }, markBox };
}

// ---------------------------------------------------------------- SVG twins (CSS vars only)
const SV = (n) => 'var(--sim-series-' + n + ')';
const WOOD = 'color-mix(in srgb, var(--sim-series-8) 55%, var(--sim-series-2))';
// Relative colours (no named or hex colours): darker, lighter, see-through.
const dk = (x, k) => 'hsl(from ' + x + ' h s calc(l * ' + (1 - k) + '))';
const lt = (x, k) => 'hsl(from ' + x + ' h s calc(l + (100 - l) * ' + k + '))';
const al = (x, a) => 'hsl(from ' + x + ' h s l / ' + a + ')';

/** stickSvg({ len, thick = 14, tone = 1 }) -> an <svg> string, len x thick (+2 px margin). */
export function stickSvg(o = {}) {
  const L = o.len ?? 60, t = o.thick ?? 14, tone = o.tone ?? 1, cap = Math.min(t * 0.85, L * 0.2), r = Math.min(t / 2, L / 2);
  const body = dk(WOOD, 0.22);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ' + (L + 4) + ' ' + (t + 4) + '" width="' + (L + 4) + '" height="' + (t + 4) + '">'
    + '<defs><clipPath id="sk' + L + 't' + tone + '"><rect width="' + L + '" height="' + t + '" rx="' + r + '"/></clipPath></defs>'
    + '<g clip-path="url(#sk' + L + 't' + tone + ')">'
    + '<rect width="' + L + '" height="' + t + '" style="fill:' + body + '"/>'
    + '<rect y="' + (t * 0.62) + '" width="' + L + '" height="' + t + '" style="fill:' + dk(body, 0.16) + '"/>'
    + '<rect width="' + cap + '" height="' + t + '" style="fill:' + SV(tone) + '"/>'
    + '<rect x="' + (L - cap) + '" width="' + cap + '" height="' + t + '" style="fill:' + SV(tone) + '"/>'
    + '<rect x="' + (r * 0.6) + '" y="2" width="' + (L - r * 1.2) + '" height="' + Math.max(1.5, t * 0.14) + '" style="fill:' + lt(body, 0.5) + '"/>'
    + '</g><rect width="' + L + '" height="' + t + '" rx="' + r + '" style="fill:none;stroke:' + dk(body, 0.45) + ';stroke-width:2"/></svg>';
}

/** metreScaleSvg({ len = 400, thick = 34, numbersEvery = 10, numberSize = 22 }) -> an <svg> string: a 1 m wooden scale, cm ticks, numbers 0..100. */
export function metreScaleSvg(o = {}) {
  const L = o.len ?? 400, t = o.thick ?? 34, pad = 10, pxcm = L / 100, every = o.numbersEvery ?? 10, ns = o.numberSize ?? 22;
  const wood = lt(WOOD, 0.4);
  const step = pxcm >= 3 ? 1 : 5;
  let ticks = '', nums = '';
  for (let cm = 0; cm <= 100; cm += step) {
    const h = cm % 10 === 0 ? t * 0.46 : cm % 5 === 0 ? t * 0.32 : t * 0.2, X = pad + cm * pxcm;
    ticks += '<line x1="' + X + '" y1="1" x2="' + X + '" y2="' + h + '" stroke-width="' + (cm % 10 ? 1.4 : 2.2) + '"/>';
    if (cm % every === 0) nums += '<text x="' + (cm === 0 ? X + 3 : cm === 100 ? X - 3 : X) + '" y="' + (t - 5) + '"' + (cm === 0 ? ' text-anchor="start"' : cm === 100 ? ' text-anchor="end"' : '') + '>' + cm + '</text>';
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (L + 2 * pad) + ' ' + t + '" width="' + (L + 2 * pad) + '" height="' + t + '">'
    + '<rect x="1" y="1" width="' + (L + 2 * pad - 2) + '" height="' + (t - 2) + '" rx="4" style="fill:' + wood + ';stroke:' + dk(wood, 0.4) + ';stroke-width:2"/>'
    + '<rect x="2" y="' + (t * 0.78) + '" width="' + (L + 2 * pad - 4) + '" height="' + (t * 0.2) + '" style="fill:' + dk(wood, 0.12) + '"/>'
    + '<g style="stroke:' + dk(wood, 0.72) + '">' + ticks + '</g>'
    + '<g style="fill:' + dk(wood, 0.72) + ';font:700 ' + ns + 'px var(--sim-font-display);text-anchor:middle">' + nums + '</g></svg>';
}

/** dialSvg({ kg = 0, r = 100 }) -> an <svg> string: the one dial, kg ring inside, lb outside, one needle. */
export function dialSvg(o = {}) {
  const r = o.r ?? 100, kg = o.kg ?? 0, S = r + 6, A0 = 135, SW = 270;
  const ang = (k) => (A0 + SW * Math.max(0, Math.min(1, k / 10))) * Math.PI / 180;
  const P = (k, rad) => [S + Math.cos(ang(k)) * rad, S + Math.sin(ang(k)) * rad].map((v) => v.toFixed(1));
  let ticks = '', nums = '';
  for (let v = 0; v <= 10; v += 1) {
    const [a, b] = P(v, r * 0.56), [cc, d] = P(v, r * 0.66), [nx, ny] = P(v, r * 0.45);
    ticks += '<line x1="' + a + '" y1="' + b + '" x2="' + cc + '" y2="' + d + '" stroke-width="3"/>';
    nums += '<text x="' + nx + '" y="' + ny + '">' + v + '</text>';
  }
  for (let lb = 0; lb <= 22; lb += 2) {
    const k = lb / LB_PER_KG, [a, b] = P(k, r * 0.81), [cc, d] = P(k, r * 0.89), [nx, ny] = P(k, r * 0.74);
    ticks += '<line x1="' + a + '" y1="' + b + '" x2="' + cc + '" y2="' + d + '" stroke-width="2.5"/>';
    if (lb % 4 === 0) nums += '<text x="' + nx + '" y="' + ny + '" style="font-size:' + Math.round(r * 0.13) + 'px">' + lb + '</text>';
  }
  const [tx, ty] = P(kg, r * 0.88);
  const steel = 'color-mix(in srgb, var(--sim-stroke) 75%, var(--sim-glass))';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (2 * S) + ' ' + (2 * S) + '" width="' + (2 * S) + '" height="' + (2 * S) + '">'
    + '<circle cx="' + S + '" cy="' + S + '" r="' + r + '" style="fill:' + steel + ';stroke:' + dk(steel, 0.42) + ';stroke-width:2.5"/>'
    + '<circle cx="' + S + '" cy="' + S + '" r="' + (r * 0.9) + '" style="fill:var(--sim-bg-surface)"/>'
    + '<circle cx="' + S + '" cy="' + S + '" r="' + (r * 0.79) + '" style="fill:none;stroke:' + al('var(--sim-series-5)', 0.22) + ';stroke-width:' + (r * 0.2) + '"/>'
    + '<g style="stroke:var(--sim-label);stroke-linecap:round">' + ticks + '</g>'
    + '<g style="fill:var(--sim-label);font:700 ' + Math.round(r * 0.15) + 'px var(--sim-font-display);text-anchor:middle;dominant-baseline:central">' + nums
    + '<text x="' + S + '" y="' + (S + r * 0.5) + '">kg</text><text x="' + S + '" y="' + (S + r * 0.82) + '" style="fill:var(--sim-series-5-ink)">lb</text></g>'
    + '<line x1="' + S + '" y1="' + S + '" x2="' + tx + '" y2="' + ty + '" style="stroke:var(--sim-series-6);stroke-width:5;stroke-linecap:round"/>'
    + '<circle cx="' + S + '" cy="' + S + '" r="' + (r * 0.09) + '" style="fill:' + dk(steel, 0.3) + '"/></svg>';
}
