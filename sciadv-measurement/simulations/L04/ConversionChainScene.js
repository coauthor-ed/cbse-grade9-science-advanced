// ConversionChainScene - blk-l04-s04 (explain, 3 beats). REBUILT 2026-11-12 (wave 2, agent H) as a
// canvas SimScene. Top: one drawn thing that never changes size (b0 a road to the 5 km stone,
// b1 a classroom clock with 2 h shaded, b2 a bus at a speed sign). Middle: a shelf of four factor
// chips in the unit-rack block look. Bottom: one value strip, before -> working -> after.
// Each beat plays its conversion at rest: the used chip lights, its factor flies into the
// working box, the old unit is struck out, the new reading springs in. Tap a chip to replay.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, darken, lighten, mix, inkOn, font, clamp01, rr } from 'simulations/base/kit/SimLook.js';
import { spring } from 'simulations/base/kit/SimAnim.js';
import { drawUnitBlock } from '../shared/UnitRack.js';
import { drawClassroom, woodCol, chalkCol, toneCol } from '../shared/MeasureKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

const CHIPS = [
  { id: 'km', a: '1 km =', b: '1000 m', tone: 1 },
  { id: 'm', a: '1 m =', b: '100 cm', tone: 1 },
  { id: 'kg', a: '1 kg =', b: '1000 g', tone: 2 },
  { id: 'h', a: '1 h =', b: '3600 s', tone: 3 },
];
const CHIP = { w: 150, h: 84, y: 306 };
const chipX = (i) => 340 + (i - 1.5) * 160;

// one row per beat: before (number, unit), the chips used with the token each sends, the working, after
const BEATS = [
  { n: '5', u: 'km', uses: [{ id: 'km', tok: '\u00d7 1000', slot: 'top' }], top: '5 \u00d7 1000 m', bot: null, after: '5000 m', pic: 'road' },
  { n: '2', u: 'h', uses: [{ id: 'h', tok: '\u00d7 3600', slot: 'top' }], top: '2 \u00d7 3600 s', bot: null, after: '7200 s', pic: 'clock' },
  { n: '9', u: 'km/h', uses: [{ id: 'km', tok: '\u00d7 1000', slot: 'top' }, { id: 'h', tok: '3600 s', slot: 'bot' }], top: '9 \u00d7 1000 m', bot: '3600 s', after: '2.5 m/s', pic: 'bus' },
];

const PANEL = { x: 20, y: 10, w: 640, h: 230 };
const STRIP = { x: 20, y: 362, w: 640, h: 148 };
const BOX = { before: { x: 36, w: 150 }, mid: { x: 226, w: 236 }, after: { x: 500, w: 144 } };
const T = { glow: 0.4, fly: 0.4, flyDur: 0.6, mid: 0.95, strike: 1.05, after: 1.35, done: 2.3 };
const ease = (u) => { const k = clamp01(u); return k * k * (3 - 2 * k); };

export class ConversionChainScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'Unit conversion one factor at a time. A shelf of four factor chips: 1 km = 1000 m, 1 m = 100 cm, 1 kg = 1000 g, 1 h = 3600 s. Beat 1: 5 km becomes 5 x 1000 m = 5000 m on a road to the 5 km stone. Beat 2: 2 h becomes 2 x 3600 s = 7200 s on a classroom clock. Beat 3: a bus at 9 km/h; the km chip changes the top and the h chip the bottom: 9 x 1000 m / 3600 s = 2.5 m/s. Tap the lit chip to play it again.';
  static CONTROLS = [];

  constructor(container, config) {
    super(container, config);
    this._t0 = 0;
  }

  enter() { this._t0 = 0; }

  update() {}

  busy() { return this.age - this._t0 < T.done; }

  _beat() { return BEATS[Math.max(0, Math.min(2, this.stage))]; }

  pointerDown(p) {
    if (p.y < CHIP.y - CHIP.h / 2 - 8 || p.y > CHIP.y + CHIP.h / 2 + 8) return;
    const i = CHIPS.findIndex((ch, k) => Math.abs(p.x - chipX(k)) <= CHIP.w / 2 + 5);
    if (i < 0) return;
    const used = this._beat().uses.some((u) => u.id === CHIPS[i].id);
    if (used) { this._t0 = this.age; this.animateFor(2600); } else this.oops(chipX(i), CHIP.y);
  }

  draw(ctx, c) {
    const b = this._beat(), p = this.age - this._t0;
    ctx.fillStyle = c.bgDeep; ctx.fillRect(0, 0, 680, 520);
    this._drawPicture(ctx, c, b, p);
    this._drawShelf(ctx, c, b, p);
    this._drawStrip(ctx, c, b, p);
    this._drawTokens(ctx, c, b, p);
  }

  // ---------- the picture: one drawn thing, same size before and after ----------
  _drawPicture(ctx, c, b, p) {
    const P = PANEL;
    ctx.save();
    rr(ctx, P.x, P.y + 6, P.w, P.h, 24); ctx.fillStyle = darken(c.stroke, 0.2); ctx.fill();
    rr(ctx, P.x, P.y, P.w, P.h, 24); ctx.save(); ctx.clip();
    if (b.pic === 'clock') this._clockRoom(ctx, c, b, p); else this._roadWorld(ctx, c, b, p);
    ctx.restore();
    ctx.lineWidth = 4; ctx.strokeStyle = darken(c.stroke, 0.1); rr(ctx, P.x, P.y, P.w, P.h, 24); ctx.stroke();
    ctx.restore();
  }

  _swapLabel(ctx, c, b, p, x, y, size, bg) {
    const k = clamp01((p - T.after) / 0.35);
    const before = b.n + ' ' + b.u;
    if (k < 1) this._tag(ctx, c, before, x, y, size, bg, 1 - k);
    if (k > 0) this._tag(ctx, c, b.after, x, y, size, c.gold, k);
  }

  _tag(ctx, c, text, x, y, size, bg, a) {
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.font = font(c, 700, size, true);
    const w = ctx.measureText(text).width + size * 0.9, h = size * 1.5;
    rr(ctx, x - w / 2, y - h / 2 + 5, w, h, h / 2); ctx.fillStyle = darken(bg, 0.35); ctx.fill();
    rr(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fillStyle = bg; ctx.fill();
    rr(ctx, x - w / 2 + h * 0.4, y - h / 2 + 4, w - h * 0.8, 5, 2.5); ctx.fillStyle = alpha(lighten(bg, 0.5), 0.8); ctx.fill();
    ctx.fillStyle = inkOn(c, bg); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 1);
    ctx.restore();
  }

  _roadWorld(ctx, c, b, p) {
    const P = PANEL, x0 = P.x, x1 = P.x + P.w, gy = P.y + 150;
    const sky = ctx.createLinearGradient(0, P.y, 0, gy);
    sky.addColorStop(0, c.setSkyTop); sky.addColorStop(1, c.setSkyLow);
    ctx.fillStyle = sky; ctx.fillRect(x0, P.y, P.w, gy - P.y);
    // far hills, two soft bands
    ctx.fillStyle = c.setGroundFar;
    ctx.beginPath(); ctx.moveTo(x0, gy);
    for (let x = x0; x <= x1; x += 20) ctx.lineTo(x, gy - 22 - 14 * Math.sin(x / 70) - 8 * Math.sin(x / 23));
    ctx.lineTo(x1, gy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c.setGround; ctx.fillRect(x0, gy, P.w, P.y + P.h - gy);
    ctx.fillStyle = alpha(lighten(c.setGround, 0.25), 0.7); ctx.fillRect(x0, gy, P.w, 6);
    // the road
    const ry = gy + 22, rh = 50;
    const road = mix(c.track, c.stroke, 0.45);
    ctx.fillStyle = darken(road, 0.25); ctx.fillRect(x0, ry + rh - 6, P.w, 10);
    ctx.fillStyle = road; ctx.fillRect(x0, ry, P.w, rh);
    ctx.fillStyle = alpha(lighten(road, 0.3), 0.8); ctx.fillRect(x0, ry, P.w, 4);
    ctx.fillStyle = alpha(chalkCol(c), 0.85);
    for (let x = x0 + 10; x < x1; x += 56) { rr(ctx, x, ry + rh / 2 - 3, 30, 6, 3); ctx.fill(); }
    if (b.pic === 'road') {
      const sx0 = 70, sx1 = 590;
      this._stone(ctx, c, sx0, gy + 18, '0 km', 1);
      this._stone(ctx, c, sx1, gy + 18, '5 km', 1.1);
      // the distance: one brace above the road, the same length before and after
      const by = P.y + 64;
      ctx.save();
      ctx.strokeStyle = c.gold; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx0, by + 14); ctx.lineTo(sx0, by); ctx.lineTo(sx1, by); ctx.lineTo(sx1, by + 14); ctx.stroke();
      ctx.restore();
      this._swapLabel(ctx, c, b, p, (sx0 + sx1) / 2, P.y + 32, 30, c.raised);
    } else {
      this._bus(ctx, c, 70, ry + 4);
      this._speedSign(ctx, c, b, p, 560, P.y + 92);
    }
  }

  _stone(ctx, c, x, y, text, s) {
    // an Indian highway milestone: white stone, yellow dome, the reading painted on
    const w = 70 * s, h = 92 * s, body = chalkCol(c), cap = c.gold;
    ctx.save();
    ctx.fillStyle = alpha(darken(c.setGround, 0.4), 0.5);
    ctx.beginPath(); ctx.ellipse(x, y, w * 0.7, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
    const top = y - h;
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, top + w / 2); ctx.arc(x, top + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w / 2, y); ctx.closePath();
    ctx.fillStyle = body; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = cap; ctx.fillRect(x - w / 2, top, w, w * 0.55);
    ctx.fillStyle = alpha(darken(body, 0.25), 0.6); ctx.fillRect(x + w * 0.22, top, w * 0.3, h);
    ctx.fillStyle = alpha(lighten(cap, 0.5), 0.7); ctx.fillRect(x - w * 0.36, top + 8, 7, w * 0.4);
    ctx.restore();
    ctx.lineWidth = 3; ctx.strokeStyle = darken(c.stroke, 0.2); ctx.stroke();
    ctx.font = font(c, 700, Math.max(26, Math.round(24 * s)), true);
    ctx.fillStyle = inkOn(c, body); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x - 2, top + h * 0.66);
    ctx.restore();
  }

  _bus(ctx, c, x, y) {
    const w = 330, h = 120, body = c.s4, top = y - h;
    ctx.save();
    ctx.fillStyle = alpha(darken(c.track, 0.5), 0.4);
    ctx.beginPath(); ctx.ellipse(x + w / 2, y + 22, w * 0.52, 10, 0, 0, Math.PI * 2); ctx.fill();
    rr(ctx, x, top + 6, w, h, 18); ctx.fillStyle = darken(body, 0.35); ctx.fill();
    rr(ctx, x, top, w, h, 18); ctx.fillStyle = body; ctx.fill();
    rr(ctx, x, top + h * 0.62, w, h * 0.38, 18); ctx.fillStyle = darken(body, 0.14); ctx.fill();
    rr(ctx, x + 14, top + 6, w - 28, 7, 3.5); ctx.fillStyle = alpha(lighten(body, 0.5), 0.8); ctx.fill();
    ctx.fillStyle = chalkCol(c); ctx.fillRect(x + 6, top + h * 0.58, w - 12, 8);
    // windows, then the door at the front (right)
    const glass = mix(c.glass, c.setSkyLow, 0.4);
    for (let i = 0; i < 5; i++) {
      const wx = x + 18 + i * 52;
      rr(ctx, wx, top + 20, 42, 40, 8); ctx.fillStyle = glass; ctx.fill();
      rr(ctx, wx + 5, top + 24, 10, 30, 5); ctx.fillStyle = alpha(lighten(glass, 0.6), 0.6); ctx.fill();
    }
    rr(ctx, x + w - 52, top + 14, 40, 52, 10); ctx.fillStyle = glass; ctx.fill();
    rr(ctx, x + w - 60, top + 24, 6, h - 34, 3); ctx.fillStyle = darken(body, 0.4); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = darken(body, 0.45); rr(ctx, x, top, w, h, 18); ctx.stroke();
    // lamp, wheels with hubs
    rr(ctx, x + w - 12, top + h * 0.7, 10, 16, 4); ctx.fillStyle = c.gold; ctx.fill();
    for (const wx of [x + 66, x + w - 80]) {
      ctx.beginPath(); ctx.arc(wx, y, 26, 0, Math.PI * 2); ctx.fillStyle = darken(c.stroke, 0.45); ctx.fill();
      ctx.beginPath(); ctx.arc(wx, y, 12, 0, Math.PI * 2); ctx.fillStyle = mix(c.glass, c.stroke, 0.4); ctx.fill();
      ctx.beginPath(); ctx.arc(wx - 3, y - 3, 4, 0, Math.PI * 2); ctx.fillStyle = alpha(chalkCol(c), 0.8); ctx.fill();
    }
    ctx.restore();
  }

  _speedSign(ctx, c, b, p, x, y) {
    const r = 70;
    ctx.save();
    rr(ctx, x - 6, y, 12, PANEL.y + 182 - y, 5); ctx.fillStyle = mix(c.stroke, c.glass, 0.3); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + 5, r, 0, Math.PI * 2); ctx.fillStyle = darken(c.bad, 0.4); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = c.bad; ctx.fill();
    const face = chalkCol(c);
    ctx.beginPath(); ctx.arc(x, y, r - 13, 0, Math.PI * 2); ctx.fillStyle = face; ctx.fill();
    ctx.beginPath(); ctx.arc(x - 18, y - 24, 14, 0, Math.PI * 2); ctx.fillStyle = alpha(lighten(face, 0.6), 0.5); ctx.fill();
    const k = clamp01((p - T.after) / 0.35);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = inkOn(c, face);
    const say = (n, u, a) => {
      ctx.globalAlpha = a;
      ctx.font = font(c, 700, 40, true); ctx.fillText(n, x, y - 12);
      ctx.font = font(c, 700, 26, true); ctx.fillText(u, x, y + 24);
    };
    if (k < 1) say(b.n, b.u, 1 - k);
    if (k > 0) say('2.5', 'm/s', k);
    ctx.restore();
  }

  _clockRoom(ctx, c, b, p) {
    const P = PANEL;
    drawClassroom(ctx, c, { x0: P.x, x1: P.x + P.w, floorY: P.y + 212, wallTop: 0, bottom: P.y + P.h, side: 0 });
    const cx = 220, cy = P.y + 112, r = 92;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx + 4, cy + 7, r + 12, 0, Math.PI * 2); ctx.fillStyle = alpha(darken(c.stroke, 0.4), 0.35); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r + 12, 0, Math.PI * 2); ctx.fillStyle = woodCol(c); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = darken(woodCol(c), 0.35); ctx.stroke();
    const face = chalkCol(c);
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = face; ctx.fill();
    // the two hours, shaded from 12 to 2
    const a0 = -Math.PI / 2, a1 = a0 + (Math.PI / 6) * 2 * ease(p / 0.6);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r - 4, a0, a1); ctx.closePath();
    ctx.fillStyle = alpha(toneCol(c, 3), 0.42); ctx.fill();
    const ink = inkOn(c, face);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6, big = i % 3 === 0;
      ctx.beginPath();
      ctx.moveTo(cx + Math.sin(a) * (r - 6), cy - Math.cos(a) * (r - 6));
      ctx.lineTo(cx + Math.sin(a) * (r - (big ? 20 : 14)), cy - Math.cos(a) * (r - (big ? 20 : 14)));
      ctx.lineWidth = big ? 5 : 3; ctx.strokeStyle = ink; ctx.lineCap = 'round'; ctx.stroke();
    }
    ctx.font = font(c, 700, 26, true); ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    [[12, 0], [3, 3], [6, 6], [9, 9], [1, 1], [2, 2]].forEach(([n, i]) => {
      const a = (i * Math.PI) / 6; ctx.fillText(String(n), cx + Math.sin(a) * (r - 38), cy - Math.cos(a) * (r - 38) + 1);
    });
    // hands: minute at 12, hour at 2
    const hand = (a, len, w) => { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(a) * len, cy - Math.cos(a) * len); ctx.lineWidth = w; ctx.strokeStyle = darken(c.stroke, 0.4); ctx.stroke(); };
    hand(0, r - 24, 6); hand(Math.PI / 3, r - 46, 9);
    ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fillStyle = c.bad; ctx.fill();
    ctx.restore();
    // the outside arc 12 -> 2 and the reading
    ctx.save();
    ctx.strokeStyle = c.gold; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r + 24, a0 + 0.05, a1 - 0.05); ctx.stroke();
    ctx.restore();
    this._swapLabel(ctx, c, b, p, 470, cy, 40, c.raised);
  }

  // ---------- the chip shelf ----------
  _drawShelf(ctx, c, b, p) {
    const sy = CHIP.y + CHIP.h / 2 + 6;
    ctx.save();
    const wood = woodCol(c);
    rr(ctx, 26, sy + 4, 628, 16, 6); ctx.fillStyle = darken(wood, 0.35); ctx.fill();
    rr(ctx, 26, sy, 628, 14, 6); ctx.fillStyle = wood; ctx.fill();
    ctx.fillStyle = alpha(lighten(wood, 0.4), 0.7); ctx.fillRect(34, sy + 2, 612, 3);
    ctx.restore();
    const glow = ease(p / T.glow);
    CHIPS.forEach((ch, i) => {
      const used = b.uses.some((u) => u.id === ch.id);
      const x = chipX(i), col = toneCol(c, ch.tone);
      const a = used ? 1 : 0.38;
      drawUnitBlock(ctx, c, '', x, CHIP.y - (used ? 4 * glow : 0), { w: CHIP.w, h: CHIP.h, col, a, glow: used ? glow : 0 });
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.fillStyle = inkOn(c, col); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = font(c, 700, 26, true);
      const yy = CHIP.y - (used ? 4 * glow : 0);
      ctx.fillText(ch.a, x, yy - 15);
      ctx.fillText(ch.b, x, yy + 19);
      ctx.restore();
    });
  }

  // ---------- the value strip ----------
  _box(ctx, c, x, y, w, h, o = {}) {
    const bg = o.bg ?? c.bgSurface;
    rr(ctx, x, y + 5, w, h, 16); ctx.fillStyle = darken(o.rim ?? c.stroke, 0.15); ctx.fill();
    rr(ctx, x, y, w, h, 16); ctx.fillStyle = bg; ctx.fill();
    rr(ctx, x + 12, y + 5, w - 24, 5, 2.5); ctx.fillStyle = alpha(lighten(bg, 0.5), 0.6); ctx.fill();
    ctx.lineWidth = o.lw ?? 3; ctx.strokeStyle = o.rim ?? c.stroke; rr(ctx, x, y, w, h, 16); ctx.stroke();
  }

  _fit(ctx, c, text, maxW, size) {
    let s = size;
    ctx.font = font(c, 700, s, true);
    while (s > 26 && ctx.measureText(text).width > maxW) { s -= 2; ctx.font = font(c, 700, s, true); }
    return s;
  }

  _arrow(ctx, c, x0, x1, y, a) {
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.strokeStyle = c.labelMuted; ctx.fillStyle = c.labelMuted; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1 - 10, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x1 - 14, y - 11); ctx.lineTo(x1 - 14, y + 11); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  _drawStrip(ctx, c, b, p) {
    const S = STRIP, y = S.y + 14, h = S.h - 30, cy = y + h / 2;
    ctx.save();
    rr(ctx, S.x, S.y, S.w, S.h - 4, 22); ctx.fillStyle = mix(c.raised, c.bgDeep, 0.35); ctx.fill();
    // before
    const B = BOX.before;
    this._box(ctx, c, B.x, y, B.w, h);
    const size = 40;
    ctx.font = font(c, 700, size, true);
    const nW = ctx.measureText(b.n + ' ').width, uW = ctx.measureText(b.u).width;
    const s0 = Math.min(size, Math.floor(size * (B.w - 20) / (nW + uW)));
    ctx.font = font(c, 700, s0, true);
    const nW2 = ctx.measureText(b.n + ' ').width, uW2 = ctx.measureText(b.u).width;
    const tx = B.x + B.w / 2 - (nW2 + uW2) / 2;
    ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(b.n + ' ', tx, cy);
    const strike = ease((p - T.strike) / 0.3);
    ctx.globalAlpha = 1 - 0.45 * strike;
    ctx.fillText(b.u, tx + nW2, cy);
    ctx.globalAlpha = 1;
    if (strike > 0) {
      ctx.strokeStyle = c.bad; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(tx + nW2 - 4, cy + 12); ctx.lineTo(tx + nW2 - 4 + (uW2 + 8) * strike, cy - 12); ctx.stroke();
    }
    this._arrow(ctx, c, B.x + B.w + 6, BOX.mid.x - 6, cy, 1);
    // working
    const M = BOX.mid, ma = clamp01((p - T.mid) / 0.3);
    this._box(ctx, c, M.x, y, M.w, h, { rim: ma > 0.5 ? toneCol(c, 1) : c.stroke });
    if (b.bot) {
      ctx.save(); ctx.globalAlpha *= ma;
      const s1 = this._fit(ctx, c, b.top, M.w - 24, 32);
      ctx.fillStyle = c.label; ctx.textAlign = 'center';
      ctx.font = font(c, 700, s1, true); ctx.fillText(b.top, M.x + M.w / 2, cy - 24);
      ctx.fillRect(M.x + 30, cy - 2, M.w - 60, 4);
      ctx.font = font(c, 700, s1, true); ctx.fillText(b.bot, M.x + M.w / 2, cy + 26);
      ctx.restore();
    } else {
      ctx.save(); ctx.globalAlpha *= ma;
      const s1 = this._fit(ctx, c, b.top, M.w - 24, 34);
      ctx.fillStyle = c.label; ctx.textAlign = 'center';
      ctx.font = font(c, 700, s1, true); ctx.fillText(b.top, M.x + M.w / 2, cy);
      ctx.restore();
    }
    this._arrow(ctx, c, M.x + M.w + 6, BOX.after.x - 6, cy, ma);
    // after: the reading, big, springing in
    const A = BOX.after, k = spring(p - T.after), ak = clamp01((p - T.after) / 0.2);
    ctx.save();
    ctx.globalAlpha *= ak;
    const sc = 0.7 + 0.3 * k, ax = A.x + A.w / 2;
    ctx.translate(ax, cy); ctx.scale(sc, sc); ctx.translate(-ax, -cy);
    if (ak > 0) {
      ctx.save();
      ctx.shadowColor = alpha(c.gold, 0.8); ctx.shadowBlur = 22;
      rr(ctx, A.x - 4, y - 4, A.w + 8, h + 8, 18); ctx.fillStyle = alpha(c.gold, 0.5); ctx.fill();
      ctx.restore();
    }
    this._box(ctx, c, A.x, y, A.w, h, { bg: mix(c.bgSurface, c.gold, 0.2), rim: darken(c.gold, 0.2), lw: 4 });
    const parts = b.after.split(' ');
    ctx.fillStyle = c.label; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const s2 = this._fit(ctx, c, parts[0], A.w - 18, 46);
    ctx.font = font(c, 700, s2, true); ctx.fillText(parts[0], ax, cy - 17);
    ctx.font = font(c, 700, 32, true); ctx.fillText(parts[1], ax, cy + 26);
    ctx.restore();
    ctx.restore();
  }

  // ---------- the factor tokens flying from the chip into the working ----------
  _drawTokens(ctx, c, b, p) {
    const k = ease((p - T.fly) / T.flyDur);
    if (k <= 0 || k >= 1) return;
    const M = BOX.mid, y = STRIP.y + 14, h = STRIP.h - 30;
    b.uses.forEach((u, j) => {
      const i = CHIPS.findIndex((ch) => ch.id === u.id);
      const x0 = chipX(i), y0 = CHIP.y;
      const x1 = M.x + M.w / 2, y1 = b.bot ? (u.slot === 'top' ? y + h / 2 - 24 : y + h / 2 + 26) : y + h / 2;
      const kk = clamp01(k * 1.1 - j * 0.1);
      const x = x0 + (x1 - x0) * kk, yy = y0 + (y1 - y0) * kk - Math.sin(kk * Math.PI) * 40;
      ctx.save();
      ctx.font = font(c, 700, 28, true);
      const w = ctx.measureText(u.tok).width + 30;
      drawUnitBlock(ctx, c, '', x, yy, { w, h: 50, col: toneCol(c, CHIPS[i].tone), a: 1 - 0.4 * clamp01((kk - 0.8) / 0.2) });
      ctx.fillStyle = inkOn(c, toneCol(c, CHIPS[i].tone)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(u.tok, x, yy + 2);
      ctx.restore();
    });
  }

  testState() {
    const b = this._beat();
    return { stage: this.stage, before: b.n + ' ' + b.u, after: b.after, chips: b.uses.map((u) => u.id), settled: !this.busy() };
  }
}
