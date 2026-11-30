// TwoRampsScene - the long way costs more.
// Setup (s02): one shelf, two rough ramps, a crate and a worker at each foot, a "paid: ?" slip per ramp.
// Beat 0: both crates pushed up together; gravity bars end equal, friction grows with the path.
// Beat 1: a closed loop: gravity's bar goes up and back to empty, friction's only grows.
// Beat 2: the gravity share is kept as U on the shelf; the friction share is heat on the ramp faces.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, lighten, rr, pill, drawBackdrop, drawFloor, drawCard, drawShelf, drawSpotlight, clamp01, lerp, ellipse, font, chipSize } from 'simulations/base/kit/SimLook.js';
import { figureFor, drawFigure } from 'simulations/base/kit/SimFigure.js';
import { drawCrate } from 'simulations/base/kit/SimApparatus.js';
import { woodCol } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const FLOOR = 460, RISE = 125, PXM = 83.5, FIG_H = 146;
const GF = 72, GT = 300, ST = 512, SF = 602;                 // gentle foot, gentle top, steep top, steep foot
const SHELF_Y = FLOOR - RISE, CW = 52, CH = 48;
// Model (design note): crate 40 kg, g 9.8, shelf 1.5 m, mu 0.25.
const M_KG = 40, G = 9.8, MU = 0.25, H_M = RISE / PXM;
const W_GRAV = M_KG * G * H_M;
const fric = (runPx) => MU * M_KG * G * (runPx / PXM);       // mu m g cos(theta) L = mu m g (horizontal run)
const RAMPS = [
  { key: 'gentle', foot: { x: GF, y: FLOOR }, top: { x: GT, y: SHELF_Y }, endX: GT + CW / 2 + 46, card: { x: 20, y: 24, w: 252 } },
  { key: 'steep', foot: { x: SF, y: FLOOR }, top: { x: ST, y: SHELF_Y }, endX: ST - CW / 2 - 46, card: { x: 408, y: 24, w: 252 } },
].map((r) => {
  const dx = r.top.x - r.foot.x, dy = r.top.y - r.foot.y, L = Math.hypot(dx, dy);
  const u = { x: dx / L, y: dy / L }, n = { x: u.y * Math.sign(u.x), y: -Math.abs(u.x) };
  return { ...r, L, u, n, ang: Math.atan2(dy, dx) + (dx < 0 ? Math.PI : 0), f: fric(Math.abs(dx)) };
});
const T_MAX = W_GRAV + Math.max(...RAMPS.map((r) => r.f));
const BAR_MAX = 220, S0 = 52, CLIMB = 3, LOOP = 4;
// The closed loop: up the steep ramp, across the shelf, down the gentle ramp, back along the front of the floor.
const LOOP_PTS = [[SF, FLOOR], [ST, SHELF_Y], [GT, SHELF_Y], [GF, FLOOR], [44, FLOOR + 18], [SF + 16, FLOOR + 18], [SF, FLOOR]];
const LOOP_SEG = LOOP_PTS.slice(1).map((p, i) => Math.hypot(p[0] - LOOP_PTS[i][0], p[1] - LOOP_PTS[i][1]));
const LOOP_LEN = LOOP_SEG.reduce((a, b) => a + b, 0);
const LOOP_FMAX = fric(LOOP_PTS.slice(1).reduce((a, p, i) => a + Math.abs(p[0] - LOOP_PTS[i][0]), 0));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));

export class TwoRampsScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP, 0: [[{ idx: 3, dwellMs: null }]], 1: [[{ idx: 3, dwellMs: null }]] };   // the s02 setup mount: stage 3, the still life
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A loading shelf with two rough ramps up to it: a short steep one and a long gentle one. A worker pushes the same crate up each. Bars show the work against gravity, equal on both, and against friction, larger on the long ramp. Around a closed loop the gravity bar returns to empty while the friction bar keeps growing. The gravity share is stored as U; the friction share becomes heat.';

  constructor(container, config) {
    super(container, config);
    this._t0 = 0.3;
  }

  get _isSetup() { return this.hostRole === 'setup' || this.stage === 3; }
  enter() { this._t0 = 0.3; }
  _run(dur) { return clamp01((this.age - this._t0) / dur); }
  busy() {
    if (this._isSetup) return false;
    const d = this.stage === 0 ? CLIMB : this.stage === 1 ? LOOP : 0.8;
    return this.age < this._t0 + d + 0.1;
  }

  // Climb progress 0..1 (stage 0 runs it; later stages show it finished; setup shows the start).
  _climb() { return this._isSetup ? 0 : this.stage === 0 ? this._run(CLIMB) : 1; }
  _crate(r, p) {
    const a = clamp01(p / 0.85), b = clamp01((p - 0.85) / 0.15), s = S0 + (r.L - S0) * ease(a);
    let x = r.foot.x + r.u.x * s, y = r.foot.y + r.u.y * s;
    x = lerp(x, r.endX, ease(b)); y = lerp(y, SHELF_Y, b);
    return { x, y, ang: lerp(r.ang, 0, ease(b)), slid: s - S0 };
  }
  _bars(r, p) { const a = clamp01(p / 0.85); return { g: W_GRAV * a, f: r.f * a }; }
  _loopAt() {
    const p = this.stage === 1 ? this._run(LOOP) : 0;
    let d = ease(p) * LOOP_LEN, fr = 0, i = 0;
    for (; i < LOOP_SEG.length - 1 && d > LOOP_SEG[i]; i++) { d -= LOOP_SEG[i]; fr += Math.abs(LOOP_PTS[i + 1][0] - LOOP_PTS[i][0]); }
    const k = Math.min(1, d / LOOP_SEG[i]), A = LOOP_PTS[i], B = LOOP_PTS[i + 1];
    const x = lerp(A[0], B[0], k), y = lerp(A[1], B[1], k);
    fr += Math.abs(B[0] - A[0]) * k;
    const h = Math.max(0, FLOOR - Math.min(y, FLOOR));
    return { x, y, p, g: M_KG * G * h / PXM, f: fric(fr), peaked: p > 0.25, ang: Math.atan2(B[1] - A[1], B[0] - A[0]) };
  }
  _px(v, max = T_MAX) { return BAR_MAX * v / max; }

  testState() {
    const p = this._climb(), [g, s] = RAMPS.map((r) => this._bars(r, p)), L = this._loopAt();
    return { stage: this.stage, setup: this._isSetup, p: Math.round(p * 100) / 100,
      gG: Math.round(this._px(g.g)), gS: Math.round(this._px(s.g)), fG: Math.round(this._px(g.f)), fS: Math.round(this._px(s.f)),
      tG: Math.round(this._px(g.g + g.f)), tS: Math.round(this._px(s.g + s.f)), loopG: Math.round(L.g), loopF: Math.round(L.f), cards: !this._isSetup };
  }

  draw(ctx, c) {
    const s = this._isSetup ? -1 : this.stage, t = this.clock, p = this._climb();
    drawBackdrop(ctx, c, 'plain', { setting: 'sky', t });
    drawFloor(ctx, c, FLOOR);
    if (s === 2) drawSpotlight(ctx, c, (GT + ST) / 2, SHELF_Y - 20, 90, 0.8);
    ctx.save();
    if (s === 1) ctx.globalAlpha = 0.32;
    this._drawShelf(ctx, c);
    this._drawRamps(ctx, c, s === 2);
    for (const [i, r] of RAMPS.entries()) {
      const k = this._crate(r, p);
      ctx.save(); ctx.globalAlpha *= s === 2 ? 0.45 : 1; this._drawWorker(ctx, c, r, i, Math.min(k.slid, r.L - S0), p >= 0.85, k); ctx.restore();
      ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.ang); drawCrate(ctx, c, { x: 0, y: 0, w: CW, h: CH, held: true }); ctx.restore();
    }
    ctx.restore();
    if (s === -1) {
      pill(ctx, c, 'paid: ?', 200, 250, { bg: mix(c.bgSurface, c.label, 0.08), size: 26 });
      pill(ctx, c, 'paid: ?', 590, 230, { bg: mix(c.bgSurface, c.label, 0.08), size: 26 });
      return;
    }
    if (s === 0) for (const r of RAMPS) this._drawCard(ctx, c, r, this._bars(r, p), 'all');
    if (s === 1) this._drawLoop(ctx, c);
    if (s === 2) this._drawStored(ctx, c);
  }

  _drawShelf(ctx, c) {
    const wood = mix(woodCol(c), c.bgSurface, 0.2), x0 = GT, w = ST - GT;
    rr(ctx, x0, SHELF_Y, w, RISE, 4); ctx.fillStyle = darken(wood, 0.1); ctx.fill();
    ctx.save(); rr(ctx, x0, SHELF_Y, w, RISE, 4); ctx.clip();
    ctx.fillStyle = darken(wood, 0.25);
    for (let y = SHELF_Y + 28; y < FLOOR; y += 26) ctx.fillRect(x0, y, w, 3);
    ctx.fillRect(x0 + w - 12, SHELF_Y, 12, RISE);
    ctx.restore();
    rr(ctx, x0, SHELF_Y, w, RISE, 4); ctx.strokeStyle = darken(wood, 0.38); ctx.lineWidth = 2.5; ctx.stroke();
    drawShelf(ctx, c, x0 - 6, x0 + w + 6, SHELF_Y);
  }

  _drawRamps(ctx, c, heat) {
    const wood = mix(woodCol(c), c.labelMuted, 0.25), side = darken(wood, 0.22), T = 13;
    for (const r of RAMPS) {
      const f = r.foot, tp = r.top, n = r.n;
      // Side frame under the deck: a shaded triangle with two struts and a rim.
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(tp.x, tp.y); ctx.lineTo(tp.x, FLOOR); ctx.closePath();
      ctx.fillStyle = side; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = darken(side, 0.14); ctx.fillRect(Math.min(f.x, tp.x), FLOOR - 12, Math.abs(tp.x - f.x), 12);
      ctx.strokeStyle = darken(side, 0.2); ctx.lineWidth = 7;
      for (const q of [0.45, 0.75]) { const sx = lerp(f.x, tp.x, q); ctx.beginPath(); ctx.moveTo(sx, FLOOR); ctx.lineTo(sx, lerp(f.y, tp.y, q)); ctx.stroke(); }
      ctx.restore();
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(tp.x, tp.y); ctx.lineTo(tp.x, FLOOR); ctx.closePath();
      ctx.strokeStyle = darken(side, 0.35); ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
      // The deck: one thick plank along the slope, light top edge, plank seams, dark rim.
      const P = [[f.x, f.y], [tp.x, tp.y], [tp.x - n.x * T, tp.y - n.y * T], [f.x - n.x * T, f.y - n.y * T]];
      const deck = () => { ctx.beginPath(); P.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
      deck(); ctx.fillStyle = wood; ctx.fill();
      ctx.save(); deck(); ctx.clip();
      ctx.strokeStyle = darken(wood, 0.16); ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(f.x - n.x * (T - 2), f.y - n.y * (T - 2)); ctx.lineTo(tp.x - n.x * (T - 2), tp.y - n.y * (T - 2)); ctx.stroke();
      ctx.strokeStyle = alpha(lighten(wood, 0.4), 0.9); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(f.x - n.x * 2, f.y - n.y * 2); ctx.lineTo(tp.x - n.x * 2, tp.y - n.y * 2); ctx.stroke();
      ctx.strokeStyle = darken(wood, 0.32); ctx.lineWidth = 2;
      for (let d = 46; d < r.L - 10; d += 46) {
        const x = f.x + r.u.x * d, y = f.y + r.u.y * d;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - n.x * T, y - n.y * T); ctx.stroke();
      }
      ctx.restore();
      deck(); ctx.strokeStyle = darken(wood, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
    }
    // Rough grit pressed into both faces.
    const grit = darken(wood, 0.45);
    for (const r of RAMPS) {
      for (let s = 10, i = 0; s < r.L - 6; s += 11, i++) {
        const x = r.foot.x + r.u.x * s - r.n.x * (3 + (i % 3) * 2), y = r.foot.y + r.u.y * s - r.n.y * (3 + (i % 3) * 2);
        ctx.fillStyle = i % 2 ? grit : alpha(grit, 0.6); ellipse(ctx, x, y, 2.4, 1.6); ctx.fill();
      }
    }
    if (!heat) return;
    // Beat 2: friction's share is heat at the rubbing faces, marks in proportion to the friction work.
    ctx.save(); ctx.strokeStyle = c.flame ?? c.s8; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    for (const r of RAMPS) {
      const n = Math.max(1, Math.round(r.f / 75));
      for (let i = 0; i < n; i++) {
        const s = r.L * (i + 0.6) / (n + 0.2), bx = r.foot.x + r.u.x * s + r.n.x * 8, by = r.foot.y + r.u.y * s + r.n.y * 8;
        const wob = Math.sin(this.clock * 3 + i) * 1.5;
        ctx.beginPath(); ctx.moveTo(bx, by);
        ctx.bezierCurveTo(bx + 7 + wob, by - 7, bx - 7 - wob, by - 13, bx, by - 20); ctx.stroke();
      }
    }
    ctx.restore();
    pill(ctx, c, 'heat', 150, 330, { bg: c.flame ?? c.s8, size: 26 });
  }

  _drawWorker(ctx, c, r, i, slid, rest, k) {
    // Climbing: the pose solved at the foot, translated rigidly up the slope.
    // At the top: one pose solved on the shelf, hands on the back of the crate's END spot,
    // carried with the crate over its last few px along the shelf.
    const facing = Math.sign(r.u.x), slope = (x) => {
      const q = (x - r.foot.x) / (r.top.x - r.foot.x);
      return q <= 0 ? FLOOR : FLOOR - RISE * Math.min(1, q);
    };
    let hand, hand2, dx = 0, dy = 0;
    if (rest) {
      hand = { x: r.endX - facing * (CW / 2 + 1), y: SHELF_Y - CH * 0.55 };
      hand2 = { x: hand.x, y: hand.y - 6 };
      dx = k.x - r.endX;
    } else {
      const b0 = { x: r.foot.x + r.u.x * S0, y: r.foot.y + r.u.y * S0 };
      hand = { x: b0.x - r.u.x * (CW / 2 + 1) + r.n.x * CH * 0.55, y: b0.y - r.u.y * (CW / 2 + 1) + r.n.y * CH * 0.55 };
      hand2 = { x: hand.x + r.n.x * -6, y: hand.y + r.n.y * -6 };
      dx = r.u.x * slid; dy = r.u.y * slid;
    }
    const fx = hand.x - facing * FIG_H * 0.2;
    const spec = figureFor(this, { role: 'worker', x: fx, y: slope(fx), height: FIG_H, facing, pose: 'push', autoReach: false, hands: [hand, hand2], ground: slope, i: i + 4 });
    ctx.save(); ctx.translate(dx, dy);
    drawFigure(ctx, c, spec, spec.look);
    ctx.restore();
  }

  _bar(ctx, c, x, y, parts, o = {}) {
    const H = o.h ?? 18, R = H / 2;
    rr(ctx, x, y, BAR_MAX, H, R); ctx.fillStyle = mix(c.bgSurface, c.label, 0.12); ctx.fill();
    let cx = x;
    for (const [w, col] of parts) {
      if (w < 0.5) continue;
      ctx.save(); rr(ctx, x, y, BAR_MAX, H, R); ctx.clip();
      ctx.fillStyle = col; ctx.fillRect(cx, y, w, H);
      ctx.fillStyle = darken(col, 0.2); ctx.fillRect(cx, y + H * 0.66, w, H * 0.34);
      ctx.fillStyle = alpha(lighten(col, 0.4), 0.8); ctx.fillRect(cx + 3, y + 2.5, Math.max(0, w - 6), 3);
      ctx.restore();
      cx += w;
    }
    if (o.ghost) { ctx.save(); ctx.setLineDash([6, 5]); rr(ctx, x, y, o.ghost, H, R); ctx.strokeStyle = o.ghostCol; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore(); }
    rr(ctx, x, y, BAR_MAX, H, R); ctx.strokeStyle = mix(c.bgSurface, c.label, 0.35); ctx.lineWidth = 2; ctx.stroke();
  }

  _label(ctx, c, text, x, y, col) {
    ctx.font = font(c, 700, 26); ctx.fillStyle = col ?? c.label; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillText(text, x, y);
  }

  // A titled panel per ramp (gentle / steep): one stacked bar, gravity then friction.
  // The two parts are named once, under the gentle bar (its parts are the longer ones).
  _drawCard(ctx, c, r, v, rows) {
    const { x, y, w } = r.card, gCol = c.s6, fCol = c.s7, named = r.key === 'gentle';
    const h = named ? 132 : 98;
    drawCard(ctx, c, x, y, w, h);
    ctx.font = font(c, 700, 32, true); ctx.fillStyle = c.label; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillText(r.key, x + 16, y + 38);
    const gw = this._px(v.g), fw = rows === 'all' ? this._px(v.f) : 0;
    this._bar(ctx, c, x + 16, y + 54, [[gw, gCol], [fw, fCol]], { h: 28 });
    if (!named) return;
    ctx.font = font(c, 700, 26); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.fillStyle = darken(gCol, 0.25); ctx.fillText('gravity', x + 16, y + 112);
    if (rows === 'all' && fw > 4) { ctx.textAlign = 'right'; ctx.fillStyle = darken(fCol, 0.25); ctx.fillText('friction', x + w - 16, y + 112); }
  }

  _tag(ctx, c, text, right, y, bg) {
    const sz = chipSize(ctx, c, text, 26);
    pill(ctx, c, text, right - sz.w / 2, y, { bg, size: 26 });
  }

  _drawLoop(ctx, c) {
    const L = this._loopAt();
    // The dashed closed path, with direction chevrons.
    ctx.save(); ctx.setLineDash([10, 8]); ctx.lineWidth = 4; ctx.strokeStyle = c.accent; ctx.lineJoin = 'round';
    ctx.beginPath(); LOOP_PTS.forEach(([x, y], i) => { const yy = y - 10; i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); }); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.translate(L.x, L.y - 10); ctx.rotate(L.ang); drawCrate(ctx, c, { x: 0, y: 10, w: 30, h: 28, held: true }); ctx.restore();
    const x = 140, y = 30, w = 400;
    drawCard(ctx, c, x, y, w, 132);
    this._label(ctx, c, 'gravity', x + 16, y + 32);
    this._tag(ctx, c, 'conservative', x + w - 14, y + 22, c.s6);
    this._bar(ctx, c, x + 16, y + 42, [[this._px(L.g, LOOP_FMAX), c.s6]], { ghost: L.peaked ? this._px(W_GRAV, LOOP_FMAX) : 0, ghostCol: c.s6 });
    this._label(ctx, c, 'friction', x + 16, y + 94);
    this._tag(ctx, c, 'non-conservative', x + w - 14, y + 84, c.s7);
    this._bar(ctx, c, x + 16, y + 104, [[this._px(L.f, LOOP_FMAX), c.s7]]);
  }

  _drawStored(ctx, c) {
    // The ramp panels step aside: this beat is about the stored share only (on the same bar scale).
    const fill = clamp01(this._run(0.8)), x = 190, y = 40, w = 300;
    drawCard(ctx, c, x, y, w, 78);
    this._label(ctx, c, 'U stored', x + 16, y + 30);
    this._tag(ctx, c, 'W = -\u0394U', x + w - 14, y + 24, mix(c.bgSurface, c.label, 0.08));
    this._bar(ctx, c, x + 16, y + 42, [[this._px(W_GRAV) * ease(fill), c.s6]]);
  }
}
