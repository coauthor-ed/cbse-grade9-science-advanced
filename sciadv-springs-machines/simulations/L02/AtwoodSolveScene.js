// AtwoodSolveScene - the book's two masses over one pulley (blk-l02-s05), on the L02 iron stand.
// Beat 0: the heavier side wins: left 0.55 kg goes down, right 0.5 kg goes up, speeding up; equal a arrows.
// Beat 1: one equation for each mass: weight down and T up on each bob, to scale; left read first, then both.
// Beat 2: T strikes out, the lines merge into 0.05g = 1.05a; a and T in big type; T lies between the weights.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, pill, rr, drawBackdrop, drawFloor, clamp01, font } from 'simulations/base/kit/SimLook.js';
import { drawPulley } from 'simulations/base/kit/SimProps.js';
import { drawStand, drawThread, drawBob, drawForce, toneCol, steelCol } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const G = 9.8, M1 = 0.55, M2 = 0.5;
const ACC = (M1 - M2) * G / (M1 + M2);          // 0.4667 m/s2
const TEN = M2 * (G + ACC);                      // 5.133 N
const W1 = M1 * G, W2 = M2 * G;                  // 5.39 N, 4.9 N
const PX_N = 25;                                 // arrow px per newton: 4.9 N 122 px < T 128 px < 5.39 N 135 px
const GROUND = 488, ROD_X = 640, PX = 380, R = 56, SR = R - 5;
const XL = PX - SR, XR = PX + SR;
const BW2 = 76, BW1 = Math.round(BW2 * Math.cbrt(M1 / M2));
const Y0 = 318, Y1 = 292, D = 40, START = 0.3, RUN_S = 2.5;
const fmt = (v, n) => v.toFixed(n);
const outCubic = (u) => 1 - Math.pow(1 - clamp01(u), 3);

export class AtwoodSolveScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A pulley on an iron stand with one light string over it: a 0.55 kg mass on the left and a 0.5 kg mass on the right. The left mass moves down and the right moves up with the same acceleration a. On each mass the weight pulls down and the tension T pulls up; the two T arrows are equal. Adding the two equations gives 0.05g = 1.05a, so a = 0.47 m/s squared and T = 5.1 N, between the weights 4.9 N and 5.39 N.';

  constructor(container, config) {
    super(container, config);
    this._runAt = START;
    this._replayBox = null;
    this._cheered = false;
  }

  enter(stage) {
    this._runAt = START;
    this._cheered = false;
    if (stage === 2) this.after(2.1, () => { this._cheered = true; this.celebrate(470, 108); });
  }
  busy() {
    if (this.stage === 0) return this.age < this._runAt + RUN_S + 0.2;
    if (this.stage === 1) return this.age < 1.6;
    return this.age < 2.5;
  }

  get _s() {
    if (this.stage !== 0) return 0;
    const u = clamp01((this.age - this._runAt) / RUN_S);
    return D * u * u;
  }

  pointerDown(p) {
    const b = this._replayBox;
    if (this.stage === 0 && b && p.x > b.x - 14 && p.x < b.x + b.w + 14 && p.y > b.y - 14 && p.y < b.y + b.h + 14) this._runAt = this.age;
  }

  _lens() {
    const g = this.stage === 0 ? 0 : outCubic(this.age / 0.5);
    return { w1: W1 * PX_N * g, w2: W2 * PX_N * g, t: TEN * PX_N * g };
  }
  testState() {
    const L = this._lens();
    return { stage: this.stage, s: Math.round(this._s), w1: Math.round(L.w1 * 10) / 10, w2: Math.round(L.w2 * 10) / 10, t: Math.round(L.t * 10) / 10, a: fmt(ACC, 2), T: TEN.toFixed(1) };
  }

  draw(ctx, c) {
    const st = this.stage, s = this._s, age = this.age;
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    drawFloor(ctx, c, GROUND, { setting: 'lab' });
    const stand = drawStand(ctx, c, { x: ROD_X, groundY: GROUND, h: 358, arm: -(ROD_X - PX + 12) });
    const PY = stand.armY + 62;
    rr(ctx, PX - 6, stand.armY, 12, PY - stand.armY, 5); ctx.fillStyle = steelCol(c); ctx.fill();
    ctx.strokeStyle = darken(steelCol(c), 0.45); ctx.lineWidth = 2.5; ctx.stroke();

    const yRest = st === 0 ? Y0 : Y1;      // beats 1-2: bobs a little higher so the 5.39 N arrow ends above the floor
    const lTop = yRest + s, rTop = yRest - s;
    // beat 1: the right side waits while the left line is read
    const rightK = st === 1 ? clamp01((age - 0.55) / 0.8) : 1;
    const dimR = st === 1 ? 0.3 + 0.7 * rightK : 1;
    const glowT = st === 2 ? clamp01((age - 1.4) / 0.4) : 0;
    if (glowT > 0) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const path = () => { ctx.beginPath(); ctx.moveTo(XL, lTop); ctx.lineTo(XL, PY); ctx.arc(PX, PY, SR, Math.PI, 0); ctx.lineTo(XR, rTop); };
      path(); ctx.strokeStyle = alpha(toneCol(c, 5), 0.22 * glowT); ctx.lineWidth = 20; ctx.stroke();
      ctx.restore();
    }
    drawPulley(ctx, c, PX, PY, R);
    ctx.beginPath(); ctx.arc(PX, PY, R - 1, 0, Math.PI * 2);
    ctx.strokeStyle = darken(steelCol(c), 0.5); ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = steelCol(c); ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(PX, PY, 8, 0, Math.PI * 2); ctx.fillStyle = steelCol(c); ctx.fill();
    ctx.strokeStyle = darken(steelCol(c), 0.5); ctx.lineWidth = 2.5; ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a0 = Math.PI + (i / 12) * Math.PI, a1 = Math.PI + ((i + 1) / 12) * Math.PI;
      drawThread(ctx, c, { x0: PX + SR * Math.cos(a0), y0: PY + SR * Math.sin(a0), x1: PX + SR * Math.cos(a1), y1: PY + SR * Math.sin(a1), w: 3.5 });
    }
    drawThread(ctx, c, { x0: XL, y0: PY, x1: XL, y1: lTop + 2, w: 3.5 });
    ctx.save(); ctx.globalAlpha = dimR;
    drawThread(ctx, c, { x0: XR, y0: PY, x1: XR, y1: rTop + 2, w: 3.5 });
    ctx.restore();
    const bl = drawBob(ctx, c, { x: XL, top: lTop, w: BW1, metal: 'brass' });
    ctx.save(); ctx.globalAlpha = dimR;
    const br = drawBob(ctx, c, { x: XR, top: rTop, w: BW2, metal: 'brass' });
    ctx.restore();

    if (st === 0) this._beat0(ctx, c, bl, br);
    else this._forces(ctx, c, bl, br, lTop, rTop, rightK, glowT);
    if (st === 1) this._beat1(ctx, c, rightK);
    if (st === 2) this._beat2(ctx, c);
  }

  _beat0(ctx, c, bl, br) {
    const L = 64, col = toneCol(c, 1);
    drawForce(ctx, c, { x: XL - BW1 / 2 - 40, y: bl.centre.y - L / 2, dx: 0, dy: L, tone: 1, width: 13, label: 'a', side: 1 });
    drawForce(ctx, c, { x: XR + BW2 / 2 + 40, y: br.centre.y + L / 2, dx: 0, dy: -L, tone: 1, width: 13, label: 'a', side: 1 });
    pill(ctx, c, '0.55 kg', XL, bl.bottom + 24, { size: 26, align: 'center', bg: c.raised });
    pill(ctx, c, '0.5 kg', XR, br.bottom + 24, { size: 26, align: 'center', bg: c.raised });
    pill(ctx, c, 'same a', PX, 112, { size: 26, align: 'center', bg: mix(c.raised, col, 0.3) });
    this._replayBox = pill(ctx, c, 'Replay', 560, 112, { size: 26, align: 'center', bg: mix(c.raised, toneCol(c, 3), 0.25) });
  }

  _forces(ctx, c, bl, br, lTop, rTop, rightK, glowT) {
    this._replayBox = null;
    const L = this._lens(), st = this.stage;
    if (L.t < 4) return;
    const vals = st === 2;
    const wl = vals ? `${fmt(W1, 2)} N` : '0.55g', wr = vals ? `${fmt(W2, 1)} N` : '0.5g', tl = vals ? `${TEN.toFixed(1)} N` : 'T';
    if (glowT > 0) {
      for (const [x, y] of [[XL, lTop], [XR, rTop]]) {
        rr(ctx, x - 17, y - L.t - 8, 34, L.t + 12, 17); ctx.fillStyle = alpha(toneCol(c, 5), 0.28 * glowT); ctx.fill();
      }
    }
    drawForce(ctx, c, { x: XL, y: lTop, dx: 0, dy: -L.t, tone: 'pull', width: 13, label: tl, side: -1 });
    drawForce(ctx, c, { x: XL, y: bl.centre.y, dx: 0, dy: L.w1, tone: 'load', width: 13, label: wl, side: 1 });
    this._tTick(ctx, c, XL, bl.centre.y, L.t, 1);
    if (st === 1) pill(ctx, c, '0.55 kg', XL - BW1 / 2 - 14, bl.centre.y, { size: 26, align: 'right', bg: c.raised });
    if (rightK <= 0) return;
    ctx.save(); ctx.globalAlpha = rightK;
    drawForce(ctx, c, { x: XR, y: rTop, dx: 0, dy: -L.t, tone: 'pull', width: 13, label: tl, side: 1 });
    drawForce(ctx, c, { x: XR, y: br.centre.y, dx: 0, dy: L.w2, tone: 'load', width: 13, label: wr, side: -1 });
    this._tTick(ctx, c, XR, br.centre.y, L.t, -1);
    if (st === 1) pill(ctx, c, '0.5 kg', XR + BW2 / 2 + 14, br.centre.y, { size: 26, align: 'left', bg: c.raised });
    ctx.restore();
  }

  // the T arrow laid down beside the weight from the same centre, half see-through: the two heads
  // sit side by side, so the 0.55 kg weight reaches past T and the 0.5 kg weight stops short of it.
  _tTick(ctx, c, x, cy, lt, side) {
    ctx.save(); ctx.globalAlpha *= 0.5;
    drawForce(ctx, c, { x: x + side * 32, y: cy, dx: 0, dy: lt, tone: 'pull', width: 10 });
    ctx.restore();
  }

  // an equation card: parts drawn left to right; strike = index of the T part, k = strike progress
  _eq(ctx, c, parts, x, y, align, o = {}) {
    const size = o.size ?? 30;
    ctx.save();
    ctx.font = font(c, 600, size, true);
    const ws = parts.map((p) => ctx.measureText(p).width), tw = ws.reduce((a, b) => a + b, 0);
    const padX = 16, h = size + 22, w = tw + padX * 2;
    const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
    ctx.globalAlpha = o.a ?? 1;
    rr(ctx, x0, y - h / 2 + 4, w, h, 12); ctx.fillStyle = darken(c.raised, 0.18); ctx.fill();
    rr(ctx, x0, y - h / 2, w, h, 12); ctx.fillStyle = o.bg ?? c.raised; ctx.fill();
    ctx.strokeStyle = darken(o.bg ?? c.raised, 0.25); ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = c.label; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    let px = x0 + padX;
    parts.forEach((p, i) => {
      if (i === o.tIdx) ctx.fillStyle = toneCol(c, 5);
      ctx.fillText(p, px, y + 1);
      ctx.fillStyle = c.label;
      if (i === o.tIdx && (o.strike ?? 0) > 0) {
        ctx.beginPath(); ctx.moveTo(px - 4, y + 10); ctx.lineTo(px - 4 + (ws[i] + 8) * o.strike, y - 10);
        ctx.strokeStyle = toneCol(c, 6); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
      }
      px += ws[i];
    });
    ctx.restore();
    return { x: x0, y: y - h / 2, w, h };
  }

  _beat1(ctx, c, rightK) {
    this._eq(ctx, c, ['0.55g - ', 'T', ' = 0.55a'], 16, 52, 'left', { tIdx: 1 });
    if (rightK > 0) this._eq(ctx, c, ['T', ' - 0.5g = 0.5a'], 664, 52, 'right', { tIdx: 0, a: rightK });
  }

  _beat2(ctx, c) {
    const age = this.age;
    const k1 = clamp01((age - 0.2) / 0.5), k2 = outCubic((age - 0.8) / 0.6), k3 = clamp01((age - 1.4) / 0.5);
    if (k2 < 1) {
      const lx = 16 + (PX - 150 - 16) * k2, rx = 664 - (664 - PX - 150) * k2;
      this._eq(ctx, c, ['0.55g - ', 'T', ' = 0.55a'], lx, 52, 'left', { tIdx: 1, strike: k1, a: 1 - k2 });
      this._eq(ctx, c, ['T', ' - 0.5g = 0.5a'], rx, 52, 'right', { tIdx: 0, strike: k1, a: 1 - k2 });
    }
    if (k2 > 0) this._eq(ctx, c, ['0.05g = 1.05a'], PX - 40, 52, 'center', { a: k2 });
    if (k3 > 0) {
      const sc = 0.85 + 0.15 * outCubic(k3 / 0.7);
      ctx.save(); ctx.globalAlpha = k3;
      pill(ctx, c, `a = ${fmt(ACC, 2)} m/s\u00b2`, 16, 116, { size: 40, display: true, align: 'left', bg: mix(c.raised, toneCol(c, 1), 0.22), scale: sc });
      pill(ctx, c, `T = ${TEN.toFixed(1)} N`, 600, 116, { size: 40, display: true, align: 'right', bg: mix(c.raised, toneCol(c, 5), 0.3), scale: sc });
      this._scale(ctx, c);
      ctx.restore();
    }
  }

  // a vertical newton scale: the three forces as ticks, T between the weights
  _scale(ctx, c) {
    const x = 16, y = 178, w = 176, h = 292;
    rr(ctx, x, y + 5, w, h, 14); ctx.fillStyle = darken(c.raised, 0.18); ctx.fill();
    rr(ctx, x, y, w, h, 14); ctx.fillStyle = c.raised; ctx.fill();
    ctx.strokeStyle = darken(c.raised, 0.25); ctx.lineWidth = 2; ctx.stroke();
    const lo = 4.7, hi = 5.6, y0 = y + h - 28, y1 = y + 30, ax = x + 34;
    const Y = (v) => y0 - (v - lo) / (hi - lo) * (y0 - y1);
    ctx.save(); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax, y0); ctx.lineTo(ax, y1);
    ctx.strokeStyle = c.labelMuted; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax - 8, y1 + 10); ctx.lineTo(ax, y1); ctx.lineTo(ax + 8, y1 + 10); ctx.stroke();
    for (const [v, tone, txt] of [[W2, 6, `${fmt(W2, 1)} N`], [TEN, 5, `${TEN.toFixed(1)} N`], [W1, 6, `${fmt(W1, 2)} N`]]) {
      const yy = Y(v), col = toneCol(c, tone);
      if (tone === 5) { rr(ctx, ax - 18, yy - 14, 150, 28, 14); ctx.fillStyle = alpha(col, 0.25); ctx.fill(); }
      ctx.beginPath(); ctx.moveTo(ax - 12, yy); ctx.lineTo(ax + 12, yy); ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.stroke();
      pill(ctx, c, txt, ax + 24, yy, { size: 26, align: 'left', bg: col });
    }
    ctx.restore();
  }
}
