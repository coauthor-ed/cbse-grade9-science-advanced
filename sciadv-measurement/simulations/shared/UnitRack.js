// UnitRack.js - the course's one unit rack (L02 SevenSlotsScene, L03 SevenSlotsScene-setup
// and SevenSlotsScene-fill). A wooden lab rack hung on a tiled lab wall: two shelves,
// four cubbies above (length, mass, time, temperature) and three wider ones below
// (electric current, luminous intensity, amount of substance). Each cubby holds the unit
// as a big painted block; a brass plate under it names the quantity; a small drawn icon
// sits in the cubby beside the block. Canvas only, design px of the 680 x 520 frame.
// Manual: UnitRack.md. Colours: this.colors tokens only.
import { alpha, mix, darken, lighten, inkOn, font, clamp01, rr, ellipse, outBack } from 'simulations/base/kit/SimLook.js';
import { woodCol, steelCol } from '../shared/MeasureKit.js';

export const RACK_W = 668;
export const RACK_H = 340;
const PAD = 10, GAP = 8;
const TOP_W = (RACK_W - 2 * PAD - 3 * GAP) / 4;     // 156
const BOT_W = (RACK_W - 2 * PAD - 2 * GAP) / 3;     // 210
const CUB_H = 90, TOP_PLATE_H = 44, BOT_PLATE_H = 60;
const ROW1_Y = 12, ROW2_Y = 168;

// The seven quantities, in slot order. tone = series colour of the unit block.
export const RACK_QTY = [
  { key: 'length', lines: ['length'], icon: 'ruler', tone: 1 },
  { key: 'mass', lines: ['mass'], icon: 'weight', tone: 2 },
  { key: 'time', lines: ['time'], icon: 'stopwatch', tone: 3 },
  { key: 'temperature', lines: ['temperature'], icon: 'thermometer', tone: 6 },
  { key: 'current', lines: ['electric', 'current'], icon: 'battery', tone: 5 },
  { key: 'light', lines: ['luminous', 'intensity'], icon: 'lamp', tone: 8 },
  { key: 'amount', lines: ['amount of', 'substance'], icon: 'beaker', tone: 4 },
];
export const SI_UNITS = ['m', 'kg', 's', 'K', 'A', 'cd', 'mol'];

const tone = (c, n) => c['s' + n];

/** Slot boxes in frame px for a rack whose top-left is (x, y) at scale s. */
export function rackSlots(x, y, s = 1) {
  const out = [];
  for (let i = 0; i < 7; i++) {
    const top = i < 4;
    const w = top ? TOP_W : BOT_W;
    const lx = PAD + (top ? i * (TOP_W + GAP) : (i - 4) * (BOT_W + GAP));
    const ly = top ? ROW1_Y : ROW2_Y;
    const ph = top ? TOP_PLATE_H : BOT_PLATE_H;
    const cub = { x: x + lx * s, y: y + ly * s, w: w * s, h: CUB_H * s };
    const plate = { x: cub.x + 2 * s, y: cub.y + (CUB_H + 4) * s, w: (w - 4) * s, h: ph * s };
    // block centre: right of the icon in the cubby
    const bx = cub.x + (w * 0.5 + 18) * s, by = cub.y + (CUB_H * 0.5 + 2) * s;
    const ix = cub.x + 30 * s, iy = cub.y + (CUB_H * 0.5) * s;
    out.push({ i, cub, plate, bx, by, ix, iy, s });
  }
  return out;
}

/** A plain lab wall: painted upper wall, a band of white wall tiles, a bench along the foot. */
export function drawLabWall(ctx, c, o = {}) {
  const FW = 680, FH = 520;
  const benchY = o.benchY ?? 470, tileTop = o.tileTop ?? 300;
  const wall = mix(c.bgSurface, c.glass, 0.1);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, FW, FH);
  // key light from the top-left
  const g = ctx.createRadialGradient(90, 30, 10, 90, 30, 520);
  g.addColorStop(0, alpha(lighten(wall, 0.5), 0.55));
  g.addColorStop(1, alpha(wall, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FW, FH);
  // tile band
  ctx.fillStyle = alpha(mix(c.bgSurface, c.glass, 0.22), 0.9);
  ctx.fillRect(0, tileTop, FW, benchY - tileTop);
  ctx.strokeStyle = alpha(c.stroke, 0.22);
  ctx.lineWidth = 2;
  for (let y = tileTop; y < benchY; y += 34) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(FW, y); ctx.stroke(); }
  for (let x = 17; x < FW; x += 34) { ctx.beginPath(); ctx.moveTo(x, tileTop); ctx.lineTo(x, benchY); ctx.stroke(); }
  ctx.fillStyle = alpha(c.stroke, 0.3);
  ctx.fillRect(0, tileTop - 4, FW, 5);
  // bench: worktop with a front lip and a dark cabinet below
  const top = mix(c.stroke, c.label, 0.25);
  ctx.fillStyle = darken(c.stroke, 0.35);
  ctx.fillRect(0, benchY + 18, FW, FH - benchY);
  ctx.fillStyle = alpha(c.bgDeep, 0.25);
  for (let x = 40; x < FW; x += 160) { rr(ctx, x, benchY + 30, 140, FH, 8); ctx.fill(); }
  rr(ctx, -10, benchY + 4, FW + 20, 18, 6); ctx.fillStyle = darken(top, 0.3); ctx.fill();
  rr(ctx, -10, benchY, FW + 20, 16, 6); ctx.fillStyle = top; ctx.fill();
  ctx.fillStyle = alpha(lighten(top, 0.4), 0.7);
  ctx.fillRect(0, benchY + 2, FW, 3);
}

function woodBox(ctx, c, x, y, w, h, r, col) {
  rr(ctx, x, y + 5, w, h, r); ctx.fillStyle = darken(col, 0.42); ctx.fill();        // rim / drop
  rr(ctx, x, y, w, h, r); ctx.fillStyle = col; ctx.fill();
  rr(ctx, x, y + h * 0.55, w, h * 0.45, r); ctx.fillStyle = alpha(darken(col, 0.12), 0.7); ctx.fill();  // cushion shade
  rr(ctx, x + 6, y + 3, w - 12, 5, 3); ctx.fillStyle = alpha(lighten(col, 0.35), 0.8); ctx.fill();      // highlight
}

/** The rack body only (frame, shelf, cubby recesses). */
function drawFrame(ctx, c, x, y, s) {
  const wood = woodCol(c);
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  // wall shadow
  rr(ctx, 8, 12, RACK_W, RACK_H, 16); ctx.fillStyle = alpha(darken(c.bgDeep, 0.5), 0.18); ctx.fill();
  woodBox(ctx, c, 0, 0, RACK_W, RACK_H, 16, wood);
  // grain
  ctx.strokeStyle = alpha(darken(wood, 0.3), 0.35); ctx.lineWidth = 2;
  for (const gy of [6, RACK_H - 9]) { ctx.beginPath(); ctx.moveTo(30, gy); ctx.bezierCurveTo(200, gy - 2, 420, gy + 2, RACK_W - 30, gy); ctx.stroke(); }
  // shelf board between the rows
  const sy = ROW1_Y + CUB_H + 4 + TOP_PLATE_H + 4;
  rr(ctx, 4, sy - 2, RACK_W - 8, 12, 5); ctx.fillStyle = darken(wood, 0.2); ctx.fill();
  rr(ctx, 4, sy - 4, RACK_W - 8, 6, 3); ctx.fillStyle = alpha(lighten(wood, 0.3), 0.7); ctx.fill();
  // hanging screws
  for (const hx of [22, RACK_W - 22]) {
    ellipse(ctx, hx, 8, 5, 5); ctx.fillStyle = steelCol(c); ctx.fill();
  }
  ctx.restore();
}

function drawCubby(ctx, c, sl, empty) {
  const { cub, s } = sl;
  const wood = woodCol(c);
  const back = darken(wood, 0.45);
  rr(ctx, cub.x, cub.y, cub.w, cub.h, 10 * s); ctx.fillStyle = darken(wood, 0.6); ctx.fill();
  rr(ctx, cub.x + 3 * s, cub.y + 4 * s, cub.w - 6 * s, cub.h - 6 * s, 8 * s); ctx.fillStyle = back; ctx.fill();
  // inner shadow under the top edge (light from the top-left)
  rr(ctx, cub.x + 3 * s, cub.y + 4 * s, cub.w - 6 * s, 12 * s, 8 * s); ctx.fillStyle = alpha(darken(back, 0.5), 0.6); ctx.fill();
  // floor of the cubby
  rr(ctx, cub.x + 4 * s, cub.y + cub.h - 12 * s, cub.w - 8 * s, 8 * s, 4 * s); ctx.fillStyle = alpha(lighten(wood, 0.1), 0.9); ctx.fill();
  if (empty === 'dashed' || empty === 'ask') {
    ctx.save();
    ctx.setLineDash([10 * s, 7 * s]);
    ctx.lineWidth = 3 * s;
    ctx.strokeStyle = alpha(lighten(wood, 0.55), 0.95);
    rr(ctx, cub.x + 12 * s, cub.y + 12 * s, cub.w - 24 * s, cub.h - 26 * s, 8 * s); ctx.stroke();
    ctx.restore();
  }
}

/** A brass plate; lines shown only when the quantity is named. */
export function drawPlate(ctx, c, box, lines, o = {}) {
  const s = o.s ?? 1;
  const lit = o.lit ?? 1;
  const brass = mix(darken(c.gold, 0.35), c.gold, lit);
  const dull = mix(brass, woodCol(c), 0.55 * (1 - lit));
  rr(ctx, box.x, box.y + 3 * s, box.w, box.h, 8 * s); ctx.fillStyle = darken(dull, 0.45); ctx.fill();
  rr(ctx, box.x, box.y, box.w, box.h, 8 * s); ctx.fillStyle = dull; ctx.fill();
  rr(ctx, box.x + 5 * s, box.y + 3 * s, box.w - 10 * s, 4 * s, 2 * s); ctx.fillStyle = alpha(lighten(dull, 0.45), 0.8); ctx.fill();
  let size = (o.size ?? 24) * s;
  const show = lines && lines.length && size >= 23.5 && (o.textAlpha ?? 1) > 0.02;
  let tw = 0;
  if (show) {
    ctx.font = font(c, 800, size, o.display ?? false);
    tw = Math.max(...lines.map((t) => ctx.measureText(t).width));
    if (tw > box.w - 10 * s) { size = Math.max(22.5 * s, size * (box.w - 10 * s) / tw); ctx.font = font(c, 800, size, o.display ?? false); tw = Math.max(...lines.map((t) => ctx.measureText(t).width)); }
  }
  if (!show || tw < box.w - 34 * s) for (const sx of [box.x + 9 * s, box.x + box.w - 9 * s]) { ellipse(ctx, sx, box.y + box.h / 2, 3 * s, 3 * s); ctx.fillStyle = darken(dull, 0.35); ctx.fill(); }
  if (!show) return;
  ctx.save();
  ctx.globalAlpha *= o.textAlpha ?? 1;
  ctx.font = font(c, 800, size, o.display ?? false);
  ctx.fillStyle = inkOn(c, dull);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lh = size * 1.08;
  const cy = box.y + box.h / 2 - ((lines.length - 1) * lh) / 2 + 1 * s;
  lines.forEach((t, k) => ctx.fillText(t, box.x + box.w / 2, cy + k * lh));
  ctx.restore();
}

/** A unit block: painted wooden block with the symbol. o: { w, h, size, a, glow, col } */
export function drawUnitBlock(ctx, c, text, cx, cy, o = {}) {
  const s = o.s ?? 1;
  const col = o.col ?? c.s1;
  const w = (o.w ?? (text.length > 2 ? 96 : 84)) * s, h = (o.h ?? 64) * s;
  const a = o.a ?? 1;
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= a;
  if (o.glow > 0) {
    ctx.save();
    ctx.shadowColor = alpha(c.gold, 0.9 * o.glow);
    ctx.shadowBlur = 26 * s * o.glow;
    rr(ctx, cx - w / 2 - 6 * s, cy - h / 2 - 6 * s, w + 12 * s, h + 12 * s, 14 * s);
    ctx.fillStyle = alpha(c.gold, 0.55 * o.glow); ctx.fill();
    ctx.restore();
  }
  rr(ctx, cx - w / 2, cy - h / 2 + 5 * s, w, h, 12 * s); ctx.fillStyle = darken(col, 0.4); ctx.fill();
  rr(ctx, cx - w / 2, cy - h / 2, w, h, 12 * s); ctx.fillStyle = col; ctx.fill();
  rr(ctx, cx - w / 2, cy, w, h / 2, 12 * s); ctx.fillStyle = alpha(darken(col, 0.1), 0.6); ctx.fill();
  rr(ctx, cx - w / 2 + 8 * s, cy - h / 2 + 4 * s, w - 16 * s, 6 * s, 3 * s); ctx.fillStyle = alpha(lighten(col, 0.45), 0.85); ctx.fill();
  const size = (o.size ?? 40) * s;
  ctx.font = font(c, 700, size, true);
  ctx.fillStyle = inkOn(c, col);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 2 * s);
  ctx.restore();
}

/** A small drawn icon of the quantity, about 2r across, centred on (x, y). */
export function drawIcon(ctx, c, kind, x, y, r = 20) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const ink = darken(c.stroke, 0.3);
  const rim = (w) => { ctx.lineWidth = w; ctx.strokeStyle = ink; ctx.stroke(); };
  if (kind === 'ruler') {
    ctx.rotate(-0.5);
    rr(ctx, -r * 0.35, -r, r * 0.7, r * 2, r * 0.12); ctx.fillStyle = lighten(woodCol(c), 0.35); ctx.fill(); rim(2);
    ctx.strokeStyle = ink; ctx.lineWidth = 2;
    for (let k = 0; k < 6; k++) { const yy = -r * 0.8 + k * r * 0.32; ctx.beginPath(); ctx.moveTo(-r * 0.35, yy); ctx.lineTo(-r * (k % 2 ? 0.12 : 0.02), yy); ctx.stroke(); }
  } else if (kind === 'weight') {
    ctx.beginPath(); ctx.arc(0, -r * 0.62, r * 0.3, Math.PI, 0); ctx.lineWidth = 4; ctx.strokeStyle = steelCol(c); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.55, -r * 0.55); ctx.lineTo(r * 0.55, -r * 0.55); ctx.lineTo(r * 0.85, r * 0.85); ctx.lineTo(-r * 0.85, r * 0.85); ctx.closePath();
    ctx.fillStyle = steelCol(c); ctx.fill(); rim(2);
    ctx.fillStyle = alpha(lighten(steelCol(c), 0.5), 0.8); ctx.fillRect(-r * 0.45, -r * 0.4, r * 0.25, r * 1.1);
  } else if (kind === 'stopwatch') {
    rr(ctx, -r * 0.18, -r * 1.05, r * 0.36, r * 0.3, 3); ctx.fillStyle = steelCol(c); ctx.fill();
    ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.82, 0, Math.PI * 2); ctx.fillStyle = steelCol(c); ctx.fill(); rim(2);
    ctx.beginPath(); ctx.arc(0, r * 0.12, r * 0.62, 0, Math.PI * 2); ctx.fillStyle = lighten(c.glass, 0.7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, r * 0.12); ctx.lineTo(r * 0.3, -r * 0.3); ctx.lineWidth = 3; ctx.strokeStyle = c.s6; ctx.stroke();
  } else if (kind === 'thermometer') {
    ctx.rotate(0.35);
    rr(ctx, -r * 0.2, -r * 1.05, r * 0.4, r * 1.6, r * 0.2); ctx.fillStyle = lighten(c.glass, 0.6); ctx.fill(); rim(2);
    ctx.beginPath(); ctx.arc(0, r * 0.65, r * 0.34, 0, Math.PI * 2); ctx.fillStyle = c.s6; ctx.fill(); rim(2);
    ctx.fillStyle = c.s6; ctx.fillRect(-r * 0.07, -r * 0.4, r * 0.14, r * 1.0);
  } else if (kind === 'battery') {
    ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.5); ctx.bezierCurveTo(-r * 1.1, -r * 1.1, r * 1.1, -r * 1.1, r * 0.3, -r * 0.5);
    ctx.lineWidth = 3.5; ctx.strokeStyle = c.s8; ctx.stroke();
    rr(ctx, -r * 0.85, -r * 0.5, r * 1.7, r * 1.2, r * 0.2); ctx.fillStyle = c.s5; ctx.fill(); rim(2);
    rr(ctx, -r * 0.85, -r * 0.5, r * 0.55, r * 1.2, r * 0.2); ctx.fillStyle = lighten(c.s5, 0.4); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = inkOn(c, c.s5);
    ctx.beginPath(); ctx.moveTo(r * 0.25, r * 0.1); ctx.lineTo(r * 0.65, r * 0.1); ctx.moveTo(r * 0.45, -r * 0.1); ctx.lineTo(r * 0.45, r * 0.3); ctx.stroke();
  } else if (kind === 'lamp') {
    ctx.strokeStyle = alpha(c.gold, 0.95); ctx.lineWidth = 3;
    for (let k = 0; k < 5; k++) { const a = -Math.PI * 0.9 + k * Math.PI * 0.2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.8, -r * 0.2 + Math.sin(a) * r * 0.8); ctx.lineTo(Math.cos(a) * r * 1.05, -r * 0.2 + Math.sin(a) * r * 1.05); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, -r * 0.2, r * 0.58, 0, Math.PI * 2); ctx.fillStyle = lighten(c.gold, 0.3); ctx.fill(); rim(2);
    rr(ctx, -r * 0.3, r * 0.35, r * 0.6, r * 0.5, 3); ctx.fillStyle = steelCol(c); ctx.fill(); rim(1.5);
  } else if (kind === 'beaker') {
    ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.9); ctx.lineTo(-r * 0.6, r * 0.85); ctx.lineTo(r * 0.6, r * 0.85); ctx.lineTo(r * 0.7, -r * 0.9); ctx.closePath();
    ctx.fillStyle = alpha(lighten(c.glass, 0.6), 0.9); ctx.fill(); rim(2);
    ctx.fillStyle = c.s4;
    for (let k = 0; k < 9; k++) { const gx = -r * 0.42 + (k % 3) * r * 0.42, gy = r * 0.62 - Math.floor(k / 3) * r * 0.3; ellipse(ctx, gx, gy, r * 0.15, r * 0.13); ctx.fill(); }
  }
  ctx.restore();
}

/**
 * The whole rack. o: { x, y, s = 1, slots: [7 x state] , glowAll = 0, plateText = 1 }
 * slot state: { unit: 'm' | null, drop: 0..1 (block arrival; 1 = at rest), lift: 0..1 (block leaving),
 *   named: bool (plate text + icon), lit: 0..1 (plate brightness), dim: 0..1 (slot greyed),
 *   glow: 0..1 (gold glow on the block), empty: 'blank' | 'dashed' | 'ask', ring: 0..1 (gold rim on the cubby) }
 * Returns rackSlots(x, y, s).
 */
export function drawRack(ctx, c, o = {}) {
  const x = o.x ?? 16, y = o.y ?? 112, s = o.s ?? 1;
  const slots = rackSlots(x, y, s);
  drawFrame(ctx, c, x, y, s);
  slots.forEach((sl, i) => {
    const st = (o.slots && o.slots[i]) || {};
    const q = RACK_QTY[i];
    const hasBlock = st.unit && (st.drop ?? 1) > 0;
    drawCubby(ctx, c, sl, hasBlock && (st.drop ?? 1) >= 1 ? 'blank' : (st.empty ?? 'blank'));
    if (st.named) drawIcon(ctx, c, q.icon, sl.ix, sl.iy, 19 * s);
    const plateLines = st.empty === 'ask' && !st.named ? ['?'] : (st.named ? q.lines : null);
    drawPlate(ctx, c, sl.plate, plateLines, { s, lit: st.lit ?? (st.named ? 1 : 0), textAlpha: o.plateText ?? 1, size: plateLines && plateLines[0] === '?' ? 30 : 24, display: plateLines && plateLines[0] === '?' });
    if (hasBlock) {
      const u = clamp01(st.drop ?? 1), e = outBack(u);
      const lift = clamp01(st.lift ?? 0);
      const dy = -(1 - e) * 70 * s - lift * 40 * s;
      drawUnitBlock(ctx, c, st.unit, sl.bx, sl.by + dy, { s, col: tone(c, q.tone), a: clamp01(u * 3) * (1 - lift), glow: st.glow ?? 0 });
    }
    if ((st.ring ?? 0) > 0) {
      ctx.save();
      ctx.lineWidth = 5 * s; ctx.strokeStyle = alpha(c.gold, st.ring);
      rr(ctx, sl.cub.x - 4 * s, sl.cub.y - 4 * s, sl.cub.w + 8 * s, sl.plate.y + sl.plate.h - sl.cub.y + 10 * s, 14 * s); ctx.stroke();
      ctx.restore();
    }
    if ((st.dim ?? 0) > 0) {
      rr(ctx, sl.cub.x - 2 * s, sl.cub.y - 2 * s, sl.cub.w + 4 * s, sl.plate.y + sl.plate.h - sl.cub.y + 8 * s, 12 * s);
      ctx.fillStyle = alpha(mix(woodCol(c), c.bgDeep, 0.5), 0.55 * st.dim); ctx.fill();
    }
  });
  if ((o.glowAll ?? 0) > 0) {
    ctx.save();
    ctx.shadowColor = alpha(c.gold, 0.8 * o.glowAll); ctx.shadowBlur = 30 * s;
    ctx.lineWidth = 6 * s; ctx.strokeStyle = alpha(c.gold, 0.85 * o.glowAll);
    rr(ctx, x - 3 * s, y - 3 * s, RACK_W * s + 6 * s, RACK_H * s + 6 * s, 18 * s); ctx.stroke();
    ctx.restore();
  }
  return slots;
}

/** Box around a run of slots (for a bracket or a ring): returns { x0, x1, y0, y1 }. */
export function slotsBox(slots, from, to) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = from; i <= to; i++) {
    const s = slots[i];
    x0 = Math.min(x0, s.cub.x); x1 = Math.max(x1, s.cub.x + s.cub.w);
    y0 = Math.min(y0, s.cub.y); y1 = Math.max(y1, s.plate.y + s.plate.h);
  }
  return { x0, x1, y0, y1 };
}

/** Arrival progress 0..1 of something that starts at `at` seconds and takes `dur`. */
export const arrive = (age, at, dur = 0.55) => clamp01((age - at) / dur);
