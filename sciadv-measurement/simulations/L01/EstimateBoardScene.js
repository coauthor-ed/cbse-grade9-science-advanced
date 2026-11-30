// EstimateBoardScene.js - measurement L01 s04: guess the blackboard's length, then measure it.
// Rebuilt 2026-11-11 (agent B) as a canvas SimScene on ../shared/MeasureKit.js (the old DOM
// bench with an entry field and a Confirm button is gone).
// World: 100 px per metre, the classroom of StickWallScene. The board is 3.6 m (360 px).
// b0: the learner sets a guess with - and + (1.0-6.0 m, step 0.1, cold start 4.0); a dashed
//     end mark sits on the board's top edge at the guessed length, to the same scale.
// b1: a metre scale is laid along the top edge 3 times end to end, a 4th reads 0.6 m: 3.6 m.
// b2: the gap between the guess mark and the board's end is lit; guess - measured = error.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, darken, lighten, pill, font, rr, outBack } from 'simulations/base/kit/SimLook.js';
import { figureFor, drawFigure } from 'simulations/base/kit/SimFigure.js';
import {
  drawClassroom, drawBlackboard, drawMetreScale,
} from '../shared/MeasureKit.js';

const PXM = 100;
const FLOOR = 392, FEET = 398;
const BX = 56, BY = 200, BW = 360, BH = 104;     // the board: 3.6 m, bottom 0.88 m above the floor
const TRUE10 = 36;                               // board length in tenths of a metre
const SC_T = 26, SC_Y = BY - 10 - SC_T;          // scales lie on the board frame's top edge
const LAY0 = 0.3, LAY_GAP = 0.55, LAY_S = 0.5;
const MAP3 = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

const fmt = (t10) => (t10 / 10).toFixed(1);

export class EstimateBoardScene extends SimScene {
  static BEAT_STEP_MAP = MAP3;
  static NOTE_STAGE = -1;
  static IRIS = false;
  static CONTROLS_IN_SIGHT = true;
  static CONTROLS = [
    { type: 'button', id: 'minus', label: '-' },
    { type: 'button', id: 'plus', label: '+' },
  ];
  static ARIA_LABEL = 'A classroom wall with a blackboard. A dashed mark on the board\'s top edge shows your guess of its length, 4.0 m to start; set it with minus and plus. A metre scale is laid along the top edge 3 times end to end and a fourth reads 0.6 m: the board is 3.6 m long. The gap between the guess mark and the board\'s end is the error: 4.0 m - 3.6 m = 0.4 m.';

  constructor(container, config) {
    super(container, config);
    this._g = 40;          // the learner's guess in tenths of a metre; carries across beats
  }

  _st() { return this.stage === Number.MAX_SAFE_INTEGER ? 0 : Math.max(0, Math.min(2, this.stage | 0)); }

  enter() { if (this._st() === 1) this.animateFor((LAY0 + 3 * LAY_GAP + LAY_S) * 1000 + 600); }

  busy() { return this._st() === 1 && this.age < LAY0 + 3 * LAY_GAP + LAY_S + 0.3; }

  isControlDisabled(id) {
    if (id === 'minus') return this._g <= 10;
    if (id === 'plus') return this._g >= 60;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'minus') this._g = Math.max(10, this._g - 1);
    if (id === 'plus') this._g = Math.min(60, this._g + 1);
    this.animateFor(200);
  }

  _student(ctx, c, o) {
    const spec = figureFor(this, { role: 'student', scale: PXM, x: o.x, y: FEET, facing: o.facing ?? 0, pose: o.pose ?? 'stand', i: 1, autoReach: false, ...(o.hands ? { hands: o.hands } : {}) });
    spec.look = { ...spec.look, top: lighten(c.glass, 0.86), bottom: darken(c.s1, 0.3), outfit: spec.look.outfit === 'kurti' ? 'kurti' : 'shirt', pattern: 'plain' };
    return drawFigure(ctx, c, spec, spec.look);
  }

  draw(ctx, c) {
    const st = this._st();
    const gx = BX + this._g * PXM / 10, ex = BX + BW;
    drawClassroom(ctx, c, { x0: 0, x1: 680, floorY: FLOOR, wallTop: 18, bottom: 520, side: 40, window: { x: 470, y: 46, w: 130, h: 96 } });
    const bb = drawBlackboard(ctx, c, { x: BX, y: BY, w: BW, h: BH });

    // the student: b0 stands back and looks; b1, b2 a step closer, relaxed
    if (st === 0) this._student(ctx, c, { x: 600, facing: -1, pose: 'stand' });
    else this._student(ctx, c, { x: 560, facing: -1, pose: 'relax' });

    // b1, b2: the metre scales, end to end along the top edge
    if (st >= 1) this._scales(ctx, c, st, bb);

    // the guess mark (dims on b1, lit again on b2)
    this._guessMark(ctx, c, gx, st === 1 ? 0.4 : 1);

    if (st === 2) this._gap(ctx, c, gx, ex);
  }

  _scales(ctx, c, st, bb) {
    const t = st === 1 ? this.age : 99;
    const k = 1;
    for (let i = 0; i < 4; i++) {
      const u = Math.max(0, Math.min(1, (t - LAY0 - i * LAY_GAP) / LAY_S));
      if (u <= 0) continue;
      const e = outBack(u);
      ctx.save(); ctx.globalAlpha = Math.min(1, u * 2) * k;
      drawMetreScale(ctx, c, { x: BX + i * PXM + 30 * (1 - e), y: SC_Y - 30 * (1 - e), len: PXM, thick: SC_T, numbersEvery: 1000, numberSize: 24 });
      ctx.restore();
      if (u >= 1 && i < 3 && st === 1) {           // count each whole scale
        pill(ctx, c, String(i + 1), BX + i * PXM + PXM / 2, SC_Y - 24, { size: 28, align: 'center', display: true });
      }
    }
    const done = t >= LAY0 + 3 * LAY_GAP + LAY_S;
    if (!done) return;
    // the part read off: the 4th scale's 60 cm mark at the board's end
    const ex = BX + BW;
    ctx.save(); ctx.globalAlpha = k;
    ctx.strokeStyle = c.accent; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ex, SC_Y - 6); ctx.lineTo(ex, BY + 6); ctx.stroke();
    ctx.restore();
    if (st === 1) pill(ctx, c, '0.6 m', ex, SC_Y - 26, { size: 26, bg: c.accent, align: 'center', display: true });
    bb.write([{ text: '3.6 m', size: st === 1 ? 60 : 50, alpha: st === 1 ? 1 : 0.7 }]);
  }

  _guessMark(ctx, c, gx, a) {
    const top = SC_Y - 70, bot = BY + 2;
    ctx.save(); ctx.globalAlpha = a;
    ctx.strokeStyle = c.annot ?? c.accent; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.moveTo(gx, top); ctx.lineTo(gx, bot); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = c.annot ?? c.accent;                     // a small foot on the edge
    ctx.beginPath(); ctx.moveTo(gx, bot + 2); ctx.lineTo(gx - 9, bot - 12); ctx.lineTo(gx + 9, bot - 12); ctx.closePath(); ctx.fill();
    const cx = Math.max(130, Math.min(560, gx));
    ctx.font = font(c, 700, 26, true);
    pill(ctx, c, 'your guess ' + fmt(this._g) + ' m', cx, top - 22, { size: 28, bg: c.annot ?? c.accent, align: 'center', display: true });
    ctx.restore();
  }

  _gap(ctx, c, gx, ex) {
    const g = this._g, d = Math.abs(g - TRUE10);
    const x0 = Math.min(gx, ex), x1 = Math.max(gx, ex), y = SC_Y - 22;
    if (d > 0) {
      ctx.save();
      ctx.shadowColor = alpha(c.accent, 0.7); ctx.shadowBlur = 14;
      ctx.beginPath(); rr(ctx, x0, y - 9, Math.max(6, x1 - x0), 18, 6);
      ctx.fillStyle = c.accent; ctx.fill();
      ctx.restore();
      ctx.beginPath(); rr(ctx, x0, y - 9, Math.max(6, x1 - x0), 18, 6);
      ctx.strokeStyle = darken(c.accent, 0.35); ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = lighten(c.accent, 0.35); ctx.fillRect(x0 + 4, y - 6, Math.max(0, x1 - x0 - 8), 3);
    }
    // the sum, on a card across the floor: the reading biggest
    const line = g >= TRUE10
      ? 'guess ' + fmt(g) + ' m - measured 3.6 m = '
      : 'measured 3.6 m - guess ' + fmt(g) + ' m = ';
    const res = fmt(d) + ' m';
    ctx.font = font(c, 600, 28, true); const lw = ctx.measureText(line).width;
    ctx.font = font(c, 700, 44, true); const rw = ctx.measureText(res).width;
    const w = lw + rw + 48, x = 340 - w / 2, cy = 462, h = 70;
    ctx.fillStyle = darken(c.raised, 0.2);
    ctx.beginPath(); rr(ctx, x, cy - h / 2 + 5, w, h, 16); ctx.fill();
    ctx.beginPath(); rr(ctx, x, cy - h / 2, w, h, 16);
    ctx.fillStyle = c.raised; ctx.fill();
    ctx.strokeStyle = darken(c.raised, 0.35); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = font(c, 600, 28, true); ctx.fillStyle = c.label;
    ctx.fillText(line, x + 22, cy + 2);
    ctx.font = font(c, 700, 44, true); ctx.fillStyle = c.label;
    ctx.fillText(res, x + 22 + lw + 4, cy + 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    if (d > 0) pill(ctx, c, 'error ' + res, x0 - 14, y, { size: 26, bg: c.accent, align: 'right', display: true });
  }

  testState() { return { stage: this.stage, guess: this._g / 10, error: Math.abs(this._g - TRUE10) / 10 }; }
}
