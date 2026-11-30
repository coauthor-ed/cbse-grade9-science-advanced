// SteeringLeversScene - L01 explain (blk-l01-s03, 3 beats): the steering wheel and its column as
// two levers on one shaft. Beat 0: a long bar to the rim (R) and a short bar to the column's edge (r)
// turn together. Beat 1: 1 N at the rim acts like 10 N at the column (arrows 1 : 10, each
// perpendicular to its bar). Beat 2: drag the handles; MA = R / r updates live.
// Design note: SteeringLeversScene.design.md.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, drawSpotlight, drawCard, pill, leader, font, mix, alpha, darken, lighten, luma, clamp,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { drawSteeringWheel, drawHandsOnRim, drawForce, toneCol, TONES, steelCol } from '../shared/MachineKit.js';

const D = Math.PI / 180;
const PX_CM = 6;                                   // R 30 cm = 180 px: the wheel is the hero, centred
const C0 = { x: 340, y: 290 };
const L1N = 50;                                    // arrow length for 1 N
const CAP = 150;                                   // a longer arrow is drawn capped with break marks (stays inside the rim)
const SWING_S = 2.4, SWING_DEG = 20;
const TH_RIM = 340, TH_COL = 160;                  // bar directions in the wheel frame: the rim bar ends at the right hand (2 o'clock)
const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

export class SteeringLeversScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A steering wheel seen face-on as two levers on one shaft: a long bar from the centre to the rim and a short bar to the steering column\'s edge. 1 N at the rim acts like 10 N at the column. Drag the bar ends to change the radii; the mechanical advantage R / r updates.';

  constructor(container, config) {
    super(container, config);
    this._R = 30; this._r = 3;     // cm
    this._ang = 0;                 // deg, + = clockwise
    this._swing = null;            // { t } on beat 0
    this._hold = null;             // { kind: 'rim' | 'R' | 'r', last }
    this._found = false;
  }

  enter(stage) {
    this._R = 30; this._r = 3; this._ang = 0; this._hold = null;
    this._swing = stage === 0 && !reducedMotion() ? { t: 0 } : null;
  }

  update(d) {
    if (!this._swing) return;
    this._swing.t += d;
    const u = this._swing.t / SWING_S;
    if (u >= 1) { this._swing = null; this._ang = 0; return; }
    this._ang = SWING_DEG * Math.sin(u * Math.PI * 2) * (1 - 0.35 * u);
  }

  busy() { return !!(this._swing || this._hold); }

  _geom() {
    const Rp = this._R * PX_CM, rp = this._r * PX_CM;
    const ar = (TH_RIM + this._ang) * D, ac = (TH_COL + this._ang) * D;
    const rim = { x: C0.x + Rp * Math.cos(ar), y: C0.y + Rp * Math.sin(ar) };
    const col = { x: C0.x + rp * Math.cos(ac), y: C0.y + rp * Math.sin(ac) };
    // clockwise tangents (the same turning sense at both points)
    const tr = { x: -Math.sin(ar), y: Math.cos(ar) }, tc = { x: -Math.sin(ac), y: Math.cos(ac) };
    return { Rp, rp, rim, col, tr, tc };
  }

  _ma() { return this._R / this._r; }
  _maText() {
    const m = this._ma(), r1 = Math.round(m * 10) / 10;
    const exact = Math.abs(m - r1) < 1e-9;
    const v = Number.isInteger(r1) ? String(r1) : r1.toFixed(1);
    return `MA = R / r = ${this._R} / ${this._r} ${exact ? '=' : '\u2248'} ${v}`;
  }

  testState() {
    const g = this._geom();
    return { stage: this.stage, R: this._R, r: this._r, ma: Math.round(this._ma() * 10) / 10, armRim: g.Rp, armCol: g.rp, lenRim: L1N, lenCol: Math.round(L1N * this._R / this._r), angle: Math.round(this._ang) };
  }

  // ------------------------------------------------------------------ drawing
  draw(ctx, c) {
    const st = this.stage, g = this._geom();
    drawBackdrop(ctx, c, 'dots');
    this._dash(ctx, c);
    drawSpotlight(ctx, c, C0.x, C0.y, 260, 0.8);
    const wheel = drawSteeringWheel(ctx, c, { cx: C0.x, cy: C0.y, R: g.Rp, r: Math.max(4, g.rp), angle: this._ang, column: false });
    const rimC = toneCol(c, TONES.rim), colC = toneCol(c, TONES.column);
    // the axle (steering column) end: a steel disc of radius r, lit pink
    const steel = mix(steelCol(c), colC, 0.5);
    ctx.save();
    for (const [lw, a] of [[20, 0.2], [10, 0.4]]) { ctx.beginPath(); ctx.arc(C0.x, C0.y, g.rp, 0, Math.PI * 2); ctx.strokeStyle = alpha(colC, a); ctx.lineWidth = lw; ctx.stroke(); }
    ctx.beginPath(); ctx.arc(C0.x, C0.y, g.rp, 0, Math.PI * 2); ctx.fillStyle = steel; ctx.fill();
    ctx.beginPath(); ctx.arc(C0.x - g.rp * 0.2, C0.y - g.rp * 0.2, g.rp * 0.62, 200 * D, 250 * D); ctx.strokeStyle = alpha(lighten(steel, 0.5), 0.9); ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(C0.x, C0.y, g.rp, 0, Math.PI * 2); ctx.strokeStyle = darken(colC, 0.45); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    // the two lever bars from the one centre
    this._bar(ctx, C0, g.rim, rimC, 13);
    this._bar(ctx, C0, g.col, colC, 8);
    ctx.beginPath(); ctx.arc(C0.x, C0.y, 6, 0, Math.PI * 2); ctx.fillStyle = darken(steel, 0.5); ctx.fill();
    if (st === 0) this._tags(ctx, c, g, 'wheel', 'axle (column)');
    if (st === 2) {
      this._tags(ctx, c, g, `R = ${this._R} cm`, `r = ${this._r} cm`);
      this._handles(ctx, c, g);
      this._readout(ctx, c);
    }
    if (st === 1) drawHandsOnRim(ctx, c, { wheel, thetas: [200, 340] });
    if (st >= 1) this._arrows(ctx, c, g);
  }

  // the cab's dashboard (as SteeringWheelScene): the wheel stands in front of it
  _dash(ctx, c) {
    const day = luma(c.bgDeep) > 0.5, dash = darken(mix(c.waste, c.stroke, 0.4), day ? 0.12 : 0.42);
    const top = () => { ctx.beginPath(); ctx.moveTo(0, 392); ctx.quadraticCurveTo(340, 350, 680, 392); ctx.lineTo(680, 520); ctx.lineTo(0, 520); ctx.closePath(); };
    top(); ctx.fillStyle = dash; ctx.fill();
    ctx.save(); top(); ctx.clip(); ctx.fillStyle = darken(dash, 0.18); ctx.fillRect(0, 450, 680, 80); ctx.restore();
    ctx.beginPath(); ctx.moveTo(0, 394); ctx.quadraticCurveTo(340, 352, 680, 394);
    ctx.strokeStyle = alpha(lighten(dash, 0.4), 0.9); ctx.lineWidth = 4; ctx.stroke();
  }

  _bar(ctx, a, b, col, w) {
    ctx.save(); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = alpha(col, 0.3); ctx.lineWidth = w + 14; ctx.stroke();
    ctx.strokeStyle = darken(col, 0.42); ctx.lineWidth = w + 5; ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
    const n = Math.hypot(b.x - a.x, b.y - a.y) || 1, ox = -(b.y - a.y) / n * w * 0.22, oy = (b.x - a.x) / n * w * 0.22;
    ctx.beginPath(); ctx.moveTo(a.x - ox, a.y - oy); ctx.lineTo(b.x - ox, b.y - oy);
    ctx.strokeStyle = alpha(lighten(col, 0.45), 0.85); ctx.lineWidth = Math.max(2, w * 0.25); ctx.stroke();
    ctx.restore();
  }

  _room(p, u) {               // distance from p along u to 24 px inside the frame
    let t = 1e9;
    if (u.x > 1e-6) t = Math.min(t, (656 - p.x) / u.x); if (u.x < -1e-6) t = Math.min(t, (24 - p.x) / u.x);
    if (u.y > 1e-6) t = Math.min(t, (496 - p.y) / u.y); if (u.y < -1e-6) t = Math.min(t, (24 - p.y) / u.y);
    return t;
  }

  _arrows(ctx, c, g) {
    const fCol = this._ma(), lenC = L1N * fCol, room = Math.min(CAP, this._room(g.col, g.tc)), capped = lenC > room;
    const lc = capped ? room : lenC, v = Math.round(fCol * 10) / 10;
    const lab = `${Number.isInteger(v) ? v : v.toFixed(1)} N`;
    const off = this.stage === 2 ? 30 : 0;                 // past the rim handle so the arrow reads
    drawForce(ctx, c, { x: g.rim.x + g.tr.x * off, y: g.rim.y + g.tr.y * off, dx: g.tr.x * L1N, dy: g.tr.y * L1N, tone: 'effort', label: '1 N', side: -1 });
    drawForce(ctx, c, { x: g.col.x, y: g.col.y, dx: g.tc.x * lc, dy: g.tc.y * lc, tone: 'load', label: lab, side: 1, broken: capped });
  }

  _tags(ctx, c, g, rimText, colText) {
    const rimC = toneCol(c, TONES.rim), colC = toneCol(c, TONES.column);
    const a = { x: 590, y: 120 }, b = { x: 130, y: 486 };
    const rm = { x: (C0.x + g.rim.x * 3) / 4, y: (C0.y + g.rim.y * 3) / 4 };
    leader(ctx, a.x - 20, a.y + 18, rm.x, rm.y, darken(rimC, 0.2), 1);
    pill(ctx, c, rimText, a.x, a.y, { bg: rimC, size: 26 });
    leader(ctx, b.x + 40, b.y - 18, g.col.x, g.col.y, darken(colC, 0.2), 1);
    pill(ctx, c, colText, b.x, b.y, { bg: colC, size: 26 });
  }

  _handles(ctx, c, g) {
    const rimC = toneCol(c, TONES.rim), colC = toneCol(c, TONES.column);
    const pulse = this._hold ? 1 : 0;
    ctx.save();
    ctx.beginPath(); ctx.arc(g.rim.x, g.rim.y, 24 + pulse * 3, 0, Math.PI * 2); ctx.strokeStyle = darken(rimC, 0.45); ctx.lineWidth = 11; ctx.stroke();
    ctx.strokeStyle = rimC; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(g.rim.x, g.rim.y, 24 + pulse * 3, 200 * D, 250 * D); ctx.strokeStyle = alpha(lighten(rimC, 0.5), 0.9); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(g.col.x, g.col.y, 22, 0, Math.PI * 2); ctx.strokeStyle = darken(colC, 0.45); ctx.lineWidth = 9; ctx.stroke();
    ctx.strokeStyle = colC; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.arc(g.col.x, g.col.y, 5, 0, Math.PI * 2); ctx.fillStyle = colC; ctx.fill();
    ctx.restore();
  }

  _readout(ctx, c) {
    const text = this._maText();
    ctx.save(); ctx.font = font(c, 700, 40, true);
    const w = ctx.measureText(text).width;
    drawCard(ctx, c, 14, 14, w + 36, 66, 1);
    ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 32, 48);
    ctx.restore();
  }

  // ------------------------------------------------------------------ input
  pointerDown(p) {
    const g = this._geom();
    const dR = Math.hypot(p.x - g.rim.x, p.y - g.rim.y), dr = Math.hypot(p.x - g.col.x, p.y - g.col.y);
    let kind = null;
    if (this.stage === 2 && Math.min(dR, dr) <= 44) kind = dr < dR ? 'r' : 'R';
    else if (Math.abs(Math.hypot(p.x - C0.x, p.y - C0.y) - g.Rp) <= 36) kind = 'rim';
    if (!kind) return;
    this._swing = null;
    this._hold = { kind, last: Math.atan2(p.y - C0.y, p.x - C0.x) / D };
    this.animateFor(600);
  }

  pointerMove(p) {
    const h = this._hold;
    if (!h) return false;
    if (h.kind === 'rim') {
      const a = Math.atan2(p.y - C0.y, p.x - C0.x) / D;
      let da = a - h.last; if (da > 180) da -= 360; if (da < -180) da += 360;
      h.last = a; this._ang += da;
    } else {
      const th = ((h.kind === 'R' ? TH_RIM : TH_COL) + this._ang) * D;
      const along = (p.x - C0.x) * Math.cos(th) + (p.y - C0.y) * Math.sin(th);
      const cm = Math.round(along / PX_CM);
      if (h.kind === 'R') { this._R = clamp(cm, 10, 30); this._r = Math.min(this._r, this._R); }
      else this._r = clamp(cm, 3, this._R);
      if (this._r === this._R && !this._found) { this._found = true; const g = this._geom(); this.celebrate(g.col.x, g.col.y, 18); }
    }
    this.animateFor(600);
    return false;
  }

  pointerUp() { this._hold = null; this.animateFor(300); }
}
