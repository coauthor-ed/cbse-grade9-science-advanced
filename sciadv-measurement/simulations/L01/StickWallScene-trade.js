// StickWallScene-trade.js - measurement L01 s03: the explain slide - 30, 15 and 10 all name one wall.
// Rebuilt 2026-11-11 on the course cast (../shared/MeasureKit.js), in the same classroom as
// StickWallScene.js (100 px per metre, wall x 40..640, sticks 20 / 40 / 60 px).
// b0: three rows on the floor at the foot of the wall (stick 1 x 30, stick 2 x 15, stick 3 x 10)
//     lay out and end flush at the right end; the board reads the three counts.
// b1: the trade: one stick 2 lifts and splits into two stick 1s, three stick 1s join into one
//     stick 3; the counts roll once (row 1: 15 to 30, row 3: 30 to 10); both brackets rest.
// b2: a bracket Q over the whole wall and one line 30 x stick 1 = 15 x stick 2 = 10 x stick 3,
//     each term lit in turn with its row. Beat-driven only: no controls.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, lighten, font, pill } from 'simulations/base/kit/SimLook.js';
import {
  drawClassroom, drawBlackboard, drawStick, drawStickRow, toneCol,
} from '../shared/MeasureKit.js';

const W0 = 40, W1 = 640, FLOOR = 360;            // floor raised so three rows and their counts fit
const UNIT = { 1: 20, 2: 40, 3: 60 };
const COUNT = { 1: 30, 2: 15, 3: 10 };
const ROW_Y = { 1: 390, 2: 446, 3: 502 };
const BOARD = { x: 56, y: 40, w: 240, h: 168 };
const WINDOW = { x: 452, y: 46, w: 140, h: 104 };
const MAP3 = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
// b0 timing: each row lays out in 0.7 s, staggered
const LAY0 = 0.2, LAY_D = 0.7, LAY_STAG = 0.45;
// b1 exhibits: magnified 2.5 x as they lift toward the viewer
const MAG = 2.5;
const EX = { split: { cx: 190, y: 300, src: 3 }, join: { cx: 470, y: 300, src: 22 } };
const T_SPLIT = [0.3, 0.9, 1.5], T_JOIN = [1.8, 2.4, 3.0];   // lift start, change start, change end
// b2 timing: term i lit at 0.4 + 0.6 i
const LIT0 = 0.4, LIT_STEP = 0.6;
const EQ_Y = 296, Q_Y = 240;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => 1 - Math.pow(1 - clamp01(v), 3);
const lerp = (a, b, k) => a + (b - a) * k;

export class StickWallSceneTrade extends SimScene {
  static BEAT_STEP_MAP = MAP3;
  static NOTE_STAGE = -1;
  static IRIS = false;
  static ARIA_LABEL = 'The classroom wall with three rows of sticks along its foot: stick 1 fits 30 times, stick 2 fits 15 times, stick 3 fits 10 times, and all three rows end at the end of the wall. One stick 2 splits into two stick 1s; three stick 1s join into one stick 3. The wall Q equals 30 x stick 1 = 15 x stick 2 = 10 x stick 3.';

  enter() { this.animateFor(this._runLen() * 1000 + 400); }

  _runLen() {
    const st = this._st();
    return st === 0 ? LAY0 + 2 * LAY_STAG + LAY_D + 0.4 : st === 1 ? T_JOIN[2] + 0.4 : LIT0 + 3 * LIT_STEP;
  }

  _st() { return this.stage === Number.MAX_SAFE_INTEGER ? 0 : Math.max(0, Math.min(2, this.stage | 0)); }

  busy() { return this.age < this._runLen(); }

  // --- pieces ---
  _countText(ctx, c, g, text, lit, a = 1) {
    const x = W1 - 4, y = ROW_Y[g] - 12;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.font = font(c, 700, 40, true); ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = alpha(c.bgSurface, 0.92);
    ctx.strokeText(text, x, y);
    if (lit) { ctx.shadowColor = alpha(toneCol(c, g), 0.8); ctx.shadowBlur = 14; }
    ctx.fillStyle = c['s' + g + 'ink'] ?? c.label;
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  _row(ctx, c, g, count, o = {}) {
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    drawStickRow(ctx, c, { x: W0, y: ROW_Y[g], unitLen: UNIT[g], count, tone: g, thick: 14, highlight: o.highlight });
    ctx.restore();
  }

  // the bright line at the wall's right end: all rows finish together
  _endLine(ctx, c, a) {
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.strokeStyle = c.annot; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(W1, FLOOR - 4); ctx.lineTo(W1, ROW_Y[3] + 12); ctx.stroke();
    ctx.strokeStyle = alpha(c.label, 0.45); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(W0, FLOOR - 4); ctx.lineTo(W0, ROW_Y[3] + 12); ctx.stroke();
    ctx.restore();
  }

  // a square bracket over [x0, x1] at y with text above
  _bracket(ctx, c, x0, x1, y, text, a) {
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.strokeStyle = c.label; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y + 10); ctx.lineTo(x0, y); ctx.lineTo(x1, y); ctx.lineTo(x1, y + 10); ctx.stroke();
    ctx.font = font(c, 700, 26); ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = alpha(c.bgSurface, 0.9);
    ctx.strokeText(text, (x0 + x1) / 2, y - 6);
    ctx.fillStyle = c.label; ctx.fillText(text, (x0 + x1) / 2, y - 6);
    ctx.restore();
  }

  draw(ctx, c) {
    const st = this._st(), t = this.age;
    drawClassroom(ctx, c, { x0: 0, x1: 680, floorY: FLOOR, wallTop: 18, bottom: 520, side: W0, window: WINDOW });
    ctx.save();
    if (st !== 0) ctx.globalAlpha = 0.3;
    const bb = drawBlackboard(ctx, c, BOARD);
    bb.write(['Group 1: 30', 'Group 2: 15', 'Group 3: 10'].map((s) => ({ text: s, size: 32 })));
    ctx.restore();
    if (st === 0) this._drawB0(ctx, c, t);
    else if (st === 1) this._drawB1(ctx, c, t);
    else this._drawB2(ctx, c, t);
  }

  _drawB0(ctx, c, t) {
    for (const g of [1, 2, 3]) {
      const k = clamp01((t - LAY0 - (g - 1) * LAY_STAG) / LAY_D);
      const n = Math.floor(k * COUNT[g] + 1e-6);
      this._row(ctx, c, g, n);
      if (k >= 1) {
        const born = LAY0 + (g - 1) * LAY_STAG + LAY_D;
        this._countText(ctx, c, g, String(COUNT[g]), true, ease((t - born) / 0.3));
      }
    }
    const endAt = LAY0 + 2 * LAY_STAG + LAY_D;
    this._endLine(ctx, c, ease((t - endAt) / 0.4));
  }

  _drawB1(ctx, c, t) {
    const sp = EX.split, jn = EX.join;
    // rows dimmed; the source sticks glow
    this._row(ctx, c, 1, 30, { alpha: 0.55 });
    this._row(ctx, c, 2, 15, { alpha: 0.55 });
    this._row(ctx, c, 3, 10, { alpha: 0.55 });
    drawStick(ctx, c, { x: W0 + sp.src * UNIT[2], y: ROW_Y[2], len: UNIT[2], thick: 14, tone: 2, glow: true });
    for (let i = 0; i < 3; i++) drawStick(ctx, c, { x: W0 + (jn.src + i) * UNIT[1], y: ROW_Y[1], len: UNIT[1], thick: 14, tone: 1, glow: true });

    // the counts roll once: row 1 from 15 to 30 (split), row 3 from 30 to 10 (join)
    const kS = clamp01((t - T_SPLIT[1]) / (T_SPLIT[2] - T_SPLIT[1]));
    const kJ = clamp01((t - T_JOIN[1]) / (T_JOIN[2] - T_JOIN[1]));
    this._countText(ctx, c, 1, String(Math.round(lerp(15, 30, kS))), kS > 0 && kS < 1);
    this._countText(ctx, c, 2, '15', false);
    this._countText(ctx, c, 3, String(Math.round(lerp(30, 10, kJ))), kJ > 0 && kJ < 1);

    // exhibit 1: stick 2 lifts (top line), then its two halves, two stick 1s, drop out below it
    const DROP = 38;
    const lS = ease((t - T_SPLIT[0]) / (T_SPLIT[1] - T_SPLIT[0]));
    if (lS > 0) {
      const L2 = UNIT[2] * MAG, x0 = sp.cx - L2 / 2;
      const fromX = W0 + sp.src * UNIT[2];
      const y = lerp(ROW_Y[2], sp.y, lS), th = lerp(14, 28, lS);
      drawStick(ctx, c, { x: lerp(fromX, x0, lS), y, len: lerp(UNIT[2], L2, lS), thick: th, tone: 2, glow: kS <= 0 });
      if (kS > 0) {
        const e = ease(kS), gap = 8 * e, half = (L2 - gap) / 2;
        ctx.save(); ctx.globalAlpha *= Math.min(1, kS * 3);
        for (const j of [0, 1]) drawStick(ctx, c, { x: x0 + j * (half + gap), y: sp.y + DROP * e, len: half, thick: 28, tone: 1, shade: j ? -1 : 1, glow: kS >= 1 });
        ctx.restore();
      }
      if (kS >= 1) this._bracket(ctx, c, x0, x0 + L2, sp.y - 24, '1 stick 2 = 2 stick 1', ease((t - T_SPLIT[2]) / 0.3));
    }
    // exhibit 2: three stick 1s lift (top line), then one stick 3 of the same length forms below them
    const lJ = ease((t - T_JOIN[0]) / (T_JOIN[1] - T_JOIN[0]));
    if (lJ > 0) {
      const L3 = UNIT[3] * MAG, x0 = jn.cx - L3 / 2, fromX = W0 + jn.src * UNIT[1];
      const y = lerp(ROW_Y[1], jn.y, lJ), th = lerp(14, 28, lJ);
      const piece = lerp(UNIT[1], (L3 - 16) / 3, lJ), gap = 8 * lJ;
      const sx = lerp(fromX, x0, lJ);
      for (let i = 0; i < 3; i++) drawStick(ctx, c, { x: sx + i * (piece + gap), y, len: piece, thick: th, tone: 1, shade: i % 2 ? -1 : 1, glow: kJ <= 0 });
      if (kJ > 0) {
        const e = ease(kJ);
        ctx.save(); ctx.globalAlpha *= Math.min(1, kJ * 3);
        drawStick(ctx, c, { x: x0, y: jn.y + DROP * e, len: L3, thick: 28, tone: 3, glow: kJ >= 1 });
        ctx.restore();
      }
      if (kJ >= 1) {
        const a = ease((t - T_JOIN[2]) / 0.3);
        this._bracket(ctx, c, x0, x0 + L3, jn.y - 24, '3 stick 1 = 1 stick 3', a);
        ctx.save(); ctx.globalAlpha *= a;
        pill(ctx, c, 'unit', x0 + L3 + 14, jn.y + DROP / 2, { size: 26, bg: toneCol(c, 3), align: 'left' });
        ctx.restore();
      }
    }
    this._endLine(ctx, c, 0.5);
  }

  _drawB2(ctx, c, t) {
    const lit = (i) => clamp01((t - LIT0 - i * LIT_STEP) / 0.3);
    for (const g of [1, 2, 3]) {
      const a = lit(g - 1);
      this._row(ctx, c, g, COUNT[g], { alpha: 0.5 + 0.5 * a });
      if (a > 0) this._row(ctx, c, g, COUNT[g], { alpha: a, highlight: 'all' });   // glow fades in
      this._countText(ctx, c, g, String(COUNT[g]), a >= 1, 0.5 + 0.5 * a);
    }
    this._endLine(ctx, c, 1);
    // Q: the whole wall
    ctx.save();
    ctx.strokeStyle = c.annot; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(W0, Q_Y + 14); ctx.lineTo(W0, Q_Y); ctx.lineTo(330, Q_Y); ctx.lineTo(340, Q_Y - 10);
    ctx.lineTo(350, Q_Y); ctx.lineTo(W1, Q_Y); ctx.lineTo(W1, Q_Y + 14);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'Q', 340, Q_Y - 30, { size: 30, bg: c.annot, align: 'center', display: true });
    this._equation(ctx, c, lit);
  }

  // 30 x [stick 1] = 15 x [stick 2] = 10 x [stick 3], one line, terms lit in turn
  _equation(ctx, c, lit) {
    const SIZE = 40, GAP = 10, STICK_K = 1.3;
    ctx.save();
    ctx.font = font(c, 700, SIZE, true); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    const parts = [];
    [1, 2, 3].forEach((g, i) => {
      if (i) parts.push({ text: '=', g: 0 });
      parts.push({ text: COUNT[g] + ' \u00d7', g });
      parts.push({ stick: g });
    });
    const widths = parts.map((p) => (p.stick ? UNIT[p.stick] * STICK_K : ctx.measureText(p.text).width));
    const total = widths.reduce((s, w) => s + w, 0) + GAP * (parts.length - 1);
    // a rimmed plate behind the line, so it reads over the wall
    const px = 340 - total / 2 - 20, pw = total + 40;
    ctx.beginPath(); ctx.roundRect(px, EQ_Y - 34, pw, 68, 16);
    ctx.fillStyle = alpha(c.raised, 0.94); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = alpha(c.stroke, 0.8); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(px + 6, EQ_Y - 28, pw - 12, 8, 4);
    ctx.fillStyle = alpha(lighten(c.raised, 0.4), 0.6); ctx.fill();
    let x = 340 - total / 2;
    parts.forEach((p, i) => {
      const g = p.stick || p.g, a = g ? 0.35 + 0.65 * lit(g - 1) : 1;
      ctx.globalAlpha = a;
      if (p.stick) drawStick(ctx, c, { x, y: EQ_Y, len: widths[i], thick: 18, tone: p.stick, glow: lit(g - 1) >= 1 });
      else {
        ctx.font = font(c, 700, SIZE, true); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
        ctx.fillStyle = p.g ? (c['s' + p.g + 'ink'] ?? c.label) : c.label;
        ctx.fillText(p.text, x, EQ_Y + 2);
      }
      x += widths[i] + GAP;
    });
    ctx.restore();
  }

  testState() {
    const st = this._st();
    return {
      stage: st,
      counts: COUNT,
      rowsEndFlush: [1, 2, 3].every((g) => UNIT[g] * COUNT[g] === W1 - W0),
      product: [1, 2, 3].map((g) => UNIT[g] * COUNT[g]),
      settled: !this.busy(),
    };
  }
}
