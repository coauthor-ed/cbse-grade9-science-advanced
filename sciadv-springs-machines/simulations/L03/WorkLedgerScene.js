// WorkLedgerScene - the work gravity does on a throw.
// Beat 0: way up: gravity down, motion up, W = -(0.5 x 9.8 x h); the stored gauge fills.
// Beat 1: way down: gravity down, motion down, W = +(0.5 x 9.8 x h); the gauge empties.
// Beat 2: the round trip adds to zero at every height (drag the top tick or use the slider).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { mix, darken, lighten, alpha, rr, pill, drawBackdrop, drawFloor, drawCard, font, clamp, clamp01 } from 'simulations/base/kit/SimLook.js';
import { figureFor, drawFigure } from 'simulations/base/kit/SimFigure.js';
import { drawBall } from 'simulations/base/kit/SimApparatus.js';
import { drawForce } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const FLOOR = 500, MASS = 0.5, G = 9.8, H_MIN = 2, H_MAX = 6, H_DEF = 5;
const HAND = { x: 420, y: 334 }, BALL_R = 21, Y0 = HAND.y - BALL_R, PXM = 43;
const RAIL_X = 572, GAUGE = { x: 622, w: 40 }, LEG = 1.2, TRIP = 1.8;
const FIG = { x: 340, h: 240 };
const CARD = { x: 12, y: 14, w: 272 }, HEAD_H = 54, DONE_H = 48, NOW_H = 128;
const fmt = (v) => String(Number(v.toFixed(2)));
const work = (h) => Math.round(MASS * G * h * 100) / 100;
const yOf = (h) => Y0 - h * PXM;

export class WorkLedgerScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'A student throws a 0.5 kg ball straight up beside a height scale. On the way up gravity pulls down while the ball moves up: W = -(0.5 x 9.8 x 5) = -24.5 J and the stored gauge fills. On the way down W = +24.5 J and the gauge empties. The round trip adds to 0 J at every height.';
  static CONTROLS = [
    { type: 'slider', id: 'height', label: 'Height', min: H_MIN, max: H_MAX, step: 0.5, value: H_DEF, suffix: ' m' },
  ];

  constructor(container, config) {
    super(container, config);
    this._h = H_DEF; this._t0 = 0.3; this._drag = false; this._found = false;
  }

  enter() { this._h = H_DEF; this._t0 = 0.3; this._drag = false; this._found = false; }

  isControlHidden(id) { return id === 'height' ? this.stage !== 2 : super.isControlHidden(id); }
  getControlValue(id) { return id === 'height' ? this._h : super.getControlValue(id); }
  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'height') this._setH(Number(v), true);
  }
  _setH(h, go) {
    const nh = clamp(Math.round(h * 2) / 2, H_MIN, H_MAX);
    const changed = nh !== this._h;
    this._h = nh;
    if (go && changed) { this._t0 = this.age; this._run = { stage: this.stage }; }
    this.requestUiUpdate?.();
  }

  _dur() { return this.stage === 2 ? TRIP : LEG; }
  _u() { return clamp01((this.age - this._t0) / this._dur()); }
  busy() { return this._drag || this.age < this._t0 + this._dur() + 0.05; }

  update() {
    // The find: a learner-set height whose throw has landed (still 0 J in all).
    if (this.stage === 2 && this._run && this._run.stage === 2 && !this._found && this._u() >= 1) {
      this._found = true; this._run = null;
      this.celebrate(CARD.x + CARD.w / 2, CARD.y + HEAD_H + 2 * DONE_H + 60, 12);
    }
  }

  // Ball height (m) from the beat and its clock.
  _ballH() {
    const u = this._u(), h = this._h;
    if (this.stage === 0) return h * (1 - (1 - u) * (1 - u));
    if (this.stage === 1) return h * (1 - u * u);
    return h * 4 * u * (1 - u);
  }

  pointerDown(p) {
    if (this.stage !== 2) return;
    if (p.x > RAIL_X - 70 && p.x < GAUGE.x + GAUGE.w + 20 && Math.abs(p.y - yOf(this._h)) < 48) { this._drag = true; this._pm(p); }
  }
  pointerMove(p) { if (this._drag) this._pm(p); }
  _pm(p) { this._setH((Y0 - p.y) / PXM, false); }
  pointerUp() { if (!this._drag) return; this._drag = false; this._t0 = this.age; this._run = { stage: this.stage }; }

  testState() {
    const w = work(this._h);
    return { stage: this.stage, h: this._h, w, row1: -w, row2: w, sum: Math.round((-w + w) * 100) / 100, ballH: Math.round(this._ballH() * 100) / 100, gauge: Math.round(this._ballH() / this._h * 100) / 100 };
  }

  draw(ctx, c) {
    const s = this.stage, t = this.clock;
    drawBackdrop(ctx, c, 'plain', { setting: 'sky', t });
    drawFloor(ctx, c, FLOOR);
    this._drawLedger(ctx, c, s);
    this._drawThrow(ctx, c, s);
  }

  // A side card: the ball, the rows done so far (one line each) and the row this beat is about.
  _drawLedger(ctx, c, s) {
    const { x, y, w } = CARD, wv = work(this._h), hs = fmt(this._h), ws = fmt(wv);
    const rows = [
      { title: 'way up', res: `-${ws} J`, f: `-(0.5 x 9.8 x ${hs})` },
      { title: 'way down', res: `+${ws} J`, f: `+(0.5 x 9.8 x ${hs})` },
      { title: 'whole trip', res: '0 J', f: `-${ws} + ${ws}` },
    ];
    drawCard(ctx, c, x, y, w, HEAD_H + s * DONE_H + NOW_H + 8);
    pill(ctx, c, 'ball 0.5 kg', x + 14, y + 30, { bg: mix(c.bgSurface, c.label, 0.08), size: 26, align: 'left' });
    let ry = y + HEAD_H;
    for (let i = 0; i <= s; i++) {
      const r = rows[i];
      ctx.save(); ctx.textBaseline = 'middle';
      if (i < s) {
        ctx.fillStyle = mix(c.bgSurface, c.label, 0.15); ctx.fillRect(x + 14, ry, w - 28, 2);
        ctx.textAlign = 'left'; ctx.font = font(c, 700, 26); ctx.fillStyle = c.labelMuted; ctx.fillText(r.title, x + 18, ry + DONE_H / 2 + 1);
        ctx.textAlign = 'right'; ctx.font = font(c, 700, 30, true); ctx.fillStyle = mix(c.label, c.bgSurface, 0.2); ctx.fillText(r.res, x + w - 18, ry + DONE_H / 2 + 2);
        ry += DONE_H;
      } else {
        rr(ctx, x + 8, ry + 4, w - 16, NOW_H - 8, 14); ctx.fillStyle = mix(c.bgSurface, c.accent, 0.16); ctx.fill();
        rr(ctx, x + 8, ry + 4, w - 16, NOW_H - 8, 14); ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.stroke();
        ctx.textAlign = 'left'; ctx.font = font(c, 700, 26); ctx.fillStyle = c.labelMuted; ctx.fillText(r.title, x + 22, ry + 26);
        ctx.font = font(c, 700, 46, true); ctx.fillStyle = c.label; ctx.fillText(r.res, x + 22, ry + 66);
        ctx.font = font(c, 600, 26, true); ctx.fillStyle = c.label; ctx.fillText(r.f, x + 22, ry + 104);
      }
      ctx.restore();
    }
  }

  _drawThrow(ctx, c, s) {
    const h = this._h, topY = yOf(h), bh = this._ballH(), by = yOf(bh);
    const railCol = mix(c.label, c.bgSurface, 0.35);
    // Height rail with a tick every metre, 0 m and the top tick.
    rr(ctx, RAIL_X - 4, yOf(H_MAX) - 6, 8, Y0 - yOf(H_MAX) + 12, 4); ctx.fillStyle = mix(c.bgSurface, c.label, 0.25); ctx.fill();
    for (let m = 0; m <= H_MAX; m++) { rr(ctx, RAIL_X - 4, yOf(m) - 2, m % 5 === 0 ? 26 : 16, 4, 2); ctx.fillStyle = railCol; ctx.fill(); }
    ctx.font = font(c, 700, 26, true); ctx.fillStyle = c.label; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText('0 m', RAIL_X - 12, Y0 + 2);
    // The top tick: a handle on beat 2.
    ctx.save(); ctx.setLineDash([7, 7]); ctx.strokeStyle = railCol; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(HAND.x + BALL_R + 8, topY); ctx.lineTo(RAIL_X, topY); ctx.stroke(); ctx.restore();
    if (s === 2) {
      rr(ctx, RAIL_X - 22, topY - 22, 44, 44, 12); ctx.fillStyle = c.accent; ctx.fill();
      ctx.fillStyle = darken(c.accent, 0.25); ctx.fillRect(RAIL_X - 12, topY - 2, 24, 4);
      rr(ctx, RAIL_X - 22, topY - 22, 44, 44, 12); ctx.strokeStyle = darken(c.accent, 0.35); ctx.lineWidth = 2.5; ctx.stroke();
    }
    pill(ctx, c, `${fmt(h)} m`, RAIL_X - 30, topY - 32, { bg: mix(c.bgSurface, c.label, 0.08), size: 26, align: 'right' });
    // Stored gauge: fills with the ball's height.
    const gx = GAUGE.x, gw = GAUGE.w, gTop = yOf(H_MAX) - 6;
    rr(ctx, gx, gTop, gw, Y0 - gTop, 12); ctx.fillStyle = mix(c.bgSurface, c.label, 0.1); ctx.fill();
    if (bh > 0.02) {
      ctx.save(); rr(ctx, gx, gTop, gw, Y0 - gTop, 12); ctx.clip();
      ctx.fillStyle = c.s2; ctx.fillRect(gx, by, gw, Y0 - by);
      ctx.fillStyle = darken(c.s2, 0.18); ctx.fillRect(gx + gw - 11, by, 11, Y0 - by);
      ctx.fillStyle = alpha(lighten(c.s2, 0.45), 0.9); ctx.fillRect(gx + 6, by + 3, 7, Math.max(0, Y0 - by - 6));
      ctx.restore();
    }
    rr(ctx, gx, gTop, gw, Y0 - gTop, 12); ctx.strokeStyle = mix(c.bgSurface, c.label, 0.35); ctx.lineWidth = 2.5; ctx.stroke();
    pill(ctx, c, 'stored', gx + gw, gTop - 22, { bg: c.s2, size: 26, align: 'right' });
    if (s < 2 && this._u() >= 1) pill(ctx, c, s === 0 ? `${fmt(work(h))} J` : '0 J', gx + gw, Y0 + 34, { bg: c.s2, size: 26, align: 'right' });
    // The student, hand up under the ball's start.
    const spec = figureFor(this, { role: 'student', x: FIG.x, y: FLOOR, height: FIG.h, facing: 1, pose: 'stand', autoReach: false, hands: [{ x: HAND.x - 8, y: HAND.y + 6 }, null], i: 5 });
    drawFigure(ctx, c, spec, spec.look);
    // Mid-flight ball (faint) carries the two arrows, each tagged beside it:
    // gravity always down from the ball; motion up (beat 0) or down (beat 1) from the ball.
    if (s < 2) {
      const gy = yOf(h * 0.5), bx = HAND.x;
      ctx.save(); ctx.globalAlpha = 0.55; drawBall(ctx, c, { x: bx, y: gy, r: BALL_R, tone: 4 }); ctx.restore();
      drawForce(ctx, c, { x: bx, y: gy, dx: 0, dy: 66, tone: 'load', width: 12 });
      pill(ctx, c, 'gravity', bx + 22, gy + 40, { bg: c.s6, size: 26, align: 'left' });
      if (s === 0) {
        drawForce(ctx, c, { x: bx, y: gy - BALL_R + 2, dx: 0, dy: -62, tone: 3, width: 10 });
        pill(ctx, c, 'motion', bx - 22, gy - 52, { bg: c.s3, size: 26, align: 'right' });
      } else {
        drawForce(ctx, c, { x: bx - BALL_R - 2, y: gy, dx: 0, dy: 62, tone: 3, width: 10 });
        pill(ctx, c, 'motion', bx - BALL_R - 20, gy - 26, { bg: c.s3, size: 26, align: 'right' });
      }
    }
    drawBall(ctx, c, { x: HAND.x, y: by, r: BALL_R, tone: 4 });
  }
}
