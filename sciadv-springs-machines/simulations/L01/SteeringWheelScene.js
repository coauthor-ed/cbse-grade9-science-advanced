// SteeringWheelScene - L01 hook (blk-l01-s01, 3 beats) and predict setup (blk-l01-s02).
// Beat 0: a loaded truck stuck in mud after rain, outdoors. Beats 1-2: the cab; the steering wheel
// face-on (rim R 30 cm, column r 3 cm, drawn 10 : 1 on one centre), the driver's hands on the rim.
// Beat 1 turns the wheel by itself, then the learner drags the rim; the top-view card swings the
// front wheels (steer = wheel angle / 15). Beat 2 lights the two radii. Setup: one push at the rim
// and a hand on a bare column that does not turn. Design note: SteeringWheelScene.design.md.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, drawCard, pill, leader, rr, mix, alpha, darken, lighten, luma, clamp, inOutSine,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { drawFigure, figureFor, figureLook } from 'simulations/base/kit/SimFigure.js';
import {
  drawSteeringWheel, drawHandsOnRim, drawHandOnBar, drawMudRoad, drawStuckTruck, drawTruckTopView,
  drawForce, toneCol, TONES, mudCol, steelCol,
} from '../shared/MachineKit.js';

const D = Math.PI / 180;
const PX_CM = 5;                                   // the cab view's scale: 5 px per cm
const RIM_CM = 30, COL_CM = 3;                     // the slide's two radii
const WC = { x: 320, y: 262 };                     // wheel centre in the cab view
const STEER_K = 15, STEER_MAX = 35;                // steer angle = wheel angle / 15, clamped
const AUTO_TURN = 475, AUTO_S = 1.2, FADE_S = 0.6;
const GRIP = [200, 340];                           // hands at 10 and 2
const TRUCK = { x: 330, y: 404, length: 480, sink: 0.5 };
const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

export class SteeringWheelScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static IRIS = false;
  static ARIA_LABEL = 'A loaded truck stuck in mud after rain; then the cab, where the driver turns the steering wheel with both hands and the front wheels swing. The rim is 30 cm from the centre, the steering column 3 cm.';

  constructor(container, config) {
    super(container, config);
    this._ang = 0;            // wheel angle, deg (+ = clockwise)
    this._turn = null;        // { t } auto turn on beat 1
    this._fade = null;        // { from: 'out' | 'cab', t }
    this._view = 'out';
    this._grab = null;        // { last } while the rim is dragged
  }

  enter(stage) {
    const view = stage === 0 ? 'out' : 'cab';
    this._fade = view !== this._view && !reducedMotion() ? { from: this._view, t: 0 } : null;
    this._view = view;
    this._grab = null;
    this._turn = null;
    this._ang = 0;
    if (stage === 1 && !this._setup()) {
      if (reducedMotion()) this._ang = AUTO_TURN;
      else this._turn = { t: 0 };
    }
  }

  _setup() { return this.hostRole === 'setup'; }

  update(d) {
    if (this._fade) { this._fade.t += d; if (this._fade.t >= FADE_S) this._fade = null; }
    if (this._turn) {
      this._turn.t += d;
      const u = clamp(this._turn.t / AUTO_S, 0, 1);
      this._ang = AUTO_TURN * inOutSine(u);
      if (u >= 1) this._turn = null;
    }
  }

  busy() { return !!(this._turn || this._fade || this._grab); }

  steer() { return clamp(this._ang / STEER_K, -STEER_MAX, STEER_MAX); }

  testState() {
    return { stage: this.stage, angle: Math.round(this._ang), steer: Math.round(this.steer()), R: RIM_CM * PX_CM, r: COL_CM * PX_CM, ratio: RIM_CM / COL_CM };
  }

  // ------------------------------------------------------------------ drawing
  draw(ctx, c) {
    this._paintView(ctx, c, this._view);
    if (this._fade) {
      ctx.save(); ctx.globalAlpha = 1 - inOutSine(clamp(this._fade.t / FADE_S, 0, 1));
      this._paintView(ctx, c, this._fade.from);
      ctx.restore();
    }
  }

  _paintView(ctx, c, view) {
    if (view === 'out') this._outdoor(ctx, c);
    else this._cab(ctx, c);
  }

  _outdoor(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'field' });
    drawMudRoad(ctx, c, { x0: 0, x1: 680, y: 372, depth: 100, puddles: 3, seed: 5 });
    const tr = drawStuckTruck(ctx, c, { ...TRUCK, steer: 0 });
    // the driver, seen through the cab window (in the truck's tilted frame)
    const L = TRUCK.length, r = 0.075 * L, drop = TRUCK.sink * 2 * r * 1.7, rearX = TRUCK.x - 0.34 * L;
    const tilt = Math.atan2(drop, 0.7 * L), base = drop * 0.18, X = TRUCK.x, Y = TRUCK.y;
    ctx.save();
    ctx.translate(rearX, Y + base); ctx.rotate(tilt); ctx.translate(-rearX, -Y);
    ctx.beginPath();
    ctx.moveTo(X + 0.27 * L, Y - 0.4 * L); ctx.lineTo(X + 0.372 * L, Y - 0.4 * L); ctx.lineTo(X + 0.435 * L, Y - 0.302 * L); ctx.lineTo(X + 0.27 * L, Y - 0.302 * L); ctx.closePath();
    ctx.clip();
    const hip = { x: X + 0.33 * L, y: Y - 0.19 * L };
    const spec = figureFor(this, { role: 'adult', pose: 'sit', x: hip.x, y: hip.y + 40, height: 150, facing: 1 });
    spec.hip = hip; spec.autoReach = false;
    drawFigure(ctx, c, spec, figureLook(c, { skin: 1, hairStyle: 'braid' }));
    ctx.fillStyle = alpha(c.glass, 0.22); ctx.fillRect(X + 0.25 * L, Y - 0.42 * L, 0.2 * L, 0.14 * L);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.6), 0.7); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(X + 0.36 * L, Y - 0.395 * L); ctx.lineTo(X + 0.33 * L, Y - 0.31 * L); ctx.stroke();
    ctx.restore();
    // the sunk front wheel is what the beat is about: a glow round its visible top
    const fw = tr.frontWheel;
    ctx.save(); ctx.lineCap = 'round';
    for (const [w, a] of [[16, 0.22], [8, 0.5]]) {
      ctx.beginPath(); ctx.arc(fw.x, fw.y, fw.r + 9, 196 * D, 344 * D);
      ctx.strokeStyle = alpha(c.accent, a); ctx.lineWidth = w; ctx.stroke();
    }
    ctx.restore();
  }

  _cab(ctx, c) {
    const day = luma(c.bgDeep) > 0.5, setup = this._setup(), st = this.stage;
    // through the windscreen: the sky and the muddy road ahead
    drawBackdrop(ctx, c, 'plain', { setting: 'field' });
    drawMudRoad(ctx, c, { x0: 0, x1: 680, y: 226, depth: 64, puddles: 2, ruts: true, seed: 3 });
    // windscreen frame: header and A-pillars
    const trim = darken(mix(c.waste, c.stroke, 0.3), day ? 0.3 : 0.5);
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(680, 0); ctx.lineTo(680, 30); ctx.quadraticCurveTo(340, 52, 0, 30); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(54, 0); ctx.lineTo(18, 300); ctx.lineTo(0, 300); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(680, 0); ctx.lineTo(626, 0); ctx.lineTo(662, 300); ctx.lineTo(680, 300); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = darken(trim, 0.35); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(680, 30); ctx.quadraticCurveTo(340, 52, 0, 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(54, 0); ctx.lineTo(18, 300); ctx.moveTo(626, 0); ctx.lineTo(662, 300); ctx.stroke();
    // dashboard: a wide moulded top with a lit lip and a cushion shade
    const dash = darken(mix(c.waste, c.stroke, 0.4), day ? 0.12 : 0.42);
    const top = () => { ctx.beginPath(); ctx.moveTo(0, 304); ctx.quadraticCurveTo(340, 262, 680, 304); ctx.lineTo(680, 520); ctx.lineTo(0, 520); ctx.closePath(); };
    top(); ctx.fillStyle = dash; ctx.fill();
    ctx.save(); top(); ctx.clip(); ctx.fillStyle = darken(dash, 0.18); ctx.fillRect(0, 380, 680, 140); ctx.restore();
    ctx.beginPath(); ctx.moveTo(0, 306); ctx.quadraticCurveTo(340, 264, 680, 306);
    ctx.strokeStyle = alpha(lighten(dash, 0.4), 0.9); ctx.lineWidth = 4; ctx.stroke();
    for (const vx of [34, 610]) {                    // air vents at the two ends
      ctx.fillStyle = darken(dash, 0.3); rr(ctx, vx, 330, 40, 26, 7); ctx.fill();
      ctx.strokeStyle = lighten(dash, 0.18); ctx.lineWidth = 2;
      for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(vx + 5, 330 + i * 8.7); ctx.lineTo(vx + 35, 330 + i * 8.7); ctx.stroke(); }
    }
    // the wheel, the column end and the driver's hands: one rigid body, one angle
    const ang = this._ang;
    const w = drawSteeringWheel(ctx, c, { cx: WC.x, cy: WC.y, R: RIM_CM * PX_CM, r: COL_CM * PX_CM, angle: ang, hilite: this._grab ? 'rim' : null });
    drawHandsOnRim(ctx, c, { wheel: w, thetas: GRIP, skin: 1, sleeve: 5, bottom: 520 });
    if (setup) return this._setupLayer(ctx, c, w);
    if (st === 1) this._topCard(ctx, c);
    if (st === 2) this._radii(ctx, c, w, day);
  }

  _topCard(ctx, c) {
    drawCard(ctx, c, 488, 12, 180, 192, 1);
    const L = 128, tv = drawTruckTopView(ctx, c, { cx: 578, cy: 108, len: L, steer: this.steer() });
    // dashed ghost of each front wheel pointing straight ahead, so the swing reads
    ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = alpha(c.label, 0.75); ctx.lineWidth = 2;
    for (const p of tv.wheels) { rr(ctx, p.x - L * 0.055, p.y - L * 0.1, L * 0.11, L * 0.2, L * 0.04); ctx.stroke(); }
    ctx.restore();
  }

  _radii(ctx, c, w, day) {
    // dim everything, then light the two radii from the one centre
    ctx.fillStyle = alpha(day ? lighten(c.bgDeep, 0.05) : darken(c.bgDeep, 0.1), 0.62);
    ctx.fillRect(0, 0, 680, 520);
    const C = w.centre, rimC = toneCol(c, TONES.rim), colC = toneCol(c, TONES.column);
    const p = w.rimAt(45), q = w.columnAt(270);
    // rim radius line (long) and the rim ring it reaches
    ctx.save(); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(C.x, C.y, w.R, 0, Math.PI * 2); ctx.strokeStyle = alpha(rimC, 0.55); ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(C.x, C.y); ctx.lineTo(p.x, p.y); ctx.strokeStyle = darken(rimC, 0.4); ctx.lineWidth = 12; ctx.stroke();
    ctx.strokeStyle = rimC; ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, Math.PI * 2); ctx.fillStyle = rimC; ctx.fill(); ctx.strokeStyle = darken(rimC, 0.45); ctx.lineWidth = 3; ctx.stroke();
    // the column end: its disc and its short radius
    for (const [lw, a] of [[22, 0.22], [12, 0.45]]) { ctx.beginPath(); ctx.arc(C.x, C.y, w.r, 0, Math.PI * 2); ctx.strokeStyle = alpha(colC, a); ctx.lineWidth = lw; ctx.stroke(); }
    ctx.beginPath(); ctx.arc(C.x, C.y, w.r, 0, Math.PI * 2); ctx.fillStyle = mix(steelCol(c), colC, 0.55); ctx.fill();
    ctx.strokeStyle = darken(colC, 0.45); ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(C.x, C.y); ctx.lineTo(q.x, q.y); ctx.strokeStyle = darken(colC, 0.55); ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(C.x, C.y, 4, 0, Math.PI * 2); ctx.fillStyle = darken(colC, 0.55); ctx.fill();
    ctx.restore();
    // tags outside the wheel, on leaders
    const mid = { x: (C.x + p.x) / 2, y: (C.y + p.y) / 2 };
    leader(ctx, 540, 452, mid.x + 6, mid.y + 6, darken(rimC, 0.2), 1);
    pill(ctx, c, 'rim, 30 cm', 540, 462, { bg: rimC, size: 26 });
    leader(ctx, C.x, 62, q.x, q.y - 4, darken(colC, 0.2), 1);
    pill(ctx, c, 'column, 3 cm', C.x, 58, { bg: colC, size: 26 });
  }

  _setupLayer(ctx, c, w) {
    // one push at the rim, tangent, no number
    const P = w.rimAt(GRIP[0]), a = (GRIP[0] + w.angle) * D, tx = -Math.sin(a), ty = Math.cos(a);
    drawForce(ctx, c, { x: P.x, y: P.y, dx: tx * 104, dy: ty * 104, tone: 'effort' });
    // the bare column: a hand on it, the same push, and it is stuck in the mud
    const x0 = 474, y0 = 14, cw = 192, ch = 176;
    drawCard(ctx, c, x0, y0, cw, ch, 1);
    ctx.save(); rr(ctx, x0 + 4, y0 + 4, cw - 8, ch - 8, 10); ctx.clip();
    const rx = x0 + 58, rw = COL_CM * PX_CM * 2, steel = steelCol(c), mud = mudCol(c);
    ctx.fillStyle = steel; ctx.fillRect(rx - rw / 2, y0 + 10, rw, ch - 30);
    ctx.fillStyle = darken(steel, 0.18); ctx.fillRect(rx + rw * 0.12, y0 + 10, rw * 0.38, ch - 30);
    ctx.fillStyle = alpha(lighten(steel, 0.5), 0.9); ctx.fillRect(rx - rw * 0.32, y0 + 10, 4, ch - 30);
    ctx.strokeStyle = darken(steel, 0.45); ctx.lineWidth = 2.5; ctx.strokeRect(rx - rw / 2, y0 + 10, rw, ch - 30);
    ctx.beginPath(); ctx.ellipse(rx, y0 + ch - 16, 70, 22, 0, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = mud; ctx.fill(); ctx.strokeStyle = darken(mud, 0.45); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(rx - 22, y0 + ch - 28, 16, 4, -0.3, 0, Math.PI * 2); ctx.fillStyle = alpha(lighten(mud, 0.35), 0.9); ctx.fill();
    drawHandOnBar(ctx, c, { x: rx, y: y0 + 66, w: 40, angle: 90, arm: 100, armLen: 160, skin: 1, sleeve: 5 });
    drawForce(ctx, c, { x: rx + 22, y: y0 + 66, dx: 104, dy: 0, tone: 'effort', width: 12 });
    ctx.restore();
    pill(ctx, c, 'stuck', rx + 74, y0 + ch - 34, { bg: mud, size: 26 });
  }

  // ------------------------------------------------------------------ input: drag the rim
  _onRim(p) {
    const d = Math.hypot(p.x - WC.x, p.y - WC.y), R = RIM_CM * PX_CM;
    return Math.abs(d - R) <= 40;
  }

  pointerDown(p) {
    if (this._setup() || this.stage === 0 || !this._onRim(p)) return;
    this._turn = null;
    this._grab = { last: Math.atan2(p.y - WC.y, p.x - WC.x) / D };
    this.animateFor(600);
  }

  pointerMove(p) {
    if (!this._grab) return false;
    const a = Math.atan2(p.y - WC.y, p.x - WC.x) / D;
    let da = a - this._grab.last; if (da > 180) da -= 360; if (da < -180) da += 360;
    this._grab.last = a;
    this._ang = clamp(this._ang + da, -STEER_K * STEER_MAX, STEER_K * STEER_MAX);
    this.animateFor(600);
    return false;
  }

  pointerUp() { this._grab = null; this.animateFor(300); }
}
