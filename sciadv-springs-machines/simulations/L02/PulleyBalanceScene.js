// PulleyBalanceScene - one gram is enough: a pulley on the iron stand with a 200 g brass bob on each side.
// Setup mount (blk-l02-s02): the balanced rig, a 1 g washer held in tweezers above the left bob.
// Beat 0: the washer lands; the left side goes down, slowly then faster (trail dots), the right rides up.
// Beat 1: at rest after the run; the string lit; equal tension arrows on both bobs.
// Beat 2: washer off, bobs level; on each bob T up and weight down, equal: balanced.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, pill, rr, drawBackdrop, drawFloor, clamp01 } from 'simulations/base/kit/SimLook.js';
import { drawPulley } from 'simulations/base/kit/SimProps.js';
import { drawStand, drawThread, drawBob, drawWasher, drawForce, toneCol, steelCol, rubberCol } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const GROUND = 488, ROD_X = 140, PX = 430, R = 58, SR = R - 5;
const XL = PX - SR, XR = PX + SR, BOB_W = 58, BOB_H = Math.round(BOB_W * 1.12);
const Y0 = 285, D = 80, PAD_Y = Y0 + 16 + BOB_H + D;      // the left bob lands on the pad
const DROP_S = 0.4, RUN_S = 3, START = 0.25, ARROW = 60, GROW_S = 0.5, DOTS = 6;
const outCubic = (u) => 1 - Math.pow(1 - clamp01(u), 3);

export class PulleyBalanceScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP, [Number.MAX_SAFE_INTEGER]: [[{ idx: 3, dwellMs: null }]] };   // the setup mount: its own stage
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A pulley hangs from an iron stand with a 200 g brass bob on each side of one string. A 1 g washer on the left bob makes the left side go down, slowly and then faster, while the right bob rides up. The string pulls each bob up with equal tension arrows. Without the washer each bob has tension up and weight down, equal: balanced.';

  constructor(container, config) {
    super(container, config);
    this._runAt = START;
    this._replayBox = null;
  }

  _setup() { return this.hostRole === 'setup' || this.stage === 3; }
  enter() { this._runAt = START; }
  busy() {
    if (this._setup()) return false;
    if (this.stage === 0) return this.age < this._runAt + DROP_S + RUN_S + 0.1;
    return this.age < GROW_S + 0.1;
  }

  // left bob displacement down (px); the right goes up by the same
  get _s() {
    if (this._setup() || this.stage === 2) return 0;
    if (this.stage === 1) return D;
    const u = clamp01((this.age - this._runAt - DROP_S) / RUN_S);
    return D * u * u;
  }

  pointerDown(p) {
    const b = this._replayBox;
    if (this.stage === 0 && !this._setup() && b && p.x > b.x - 12 && p.x < b.x + b.w + 12 && p.y > b.y - 12 && p.y < b.y + b.h + 12) {
      this._runAt = this.age;
    }
  }

  testState() {
    const k = [0, 2, 4, 6].map((i) => Math.round(D * Math.pow(i / DOTS, 2)));
    return { stage: this.stage, setup: this._setup(), s: Math.round(this._s), gaps: [k[1] - k[0], k[2] - k[1], k[3] - k[2]].join(','), arrows: this._arrowLens() };
  }
  _arrowLens() {
    if (this._setup() || this.stage === 0) return '';
    const L = Math.round(ARROW * outCubic(this.age / GROW_S));
    return this.stage === 1 ? `${L},${L}` : `${L},${L},${L},${L}`;
  }

  draw(ctx, c) {
    const st = this.stage, setup = this._setup(), s = this._s;
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    drawFloor(ctx, c, GROUND, { setting: 'lab' });
    const stand = drawStand(ctx, c, { x: ROD_X, groundY: GROUND, h: 410, arm: PX - ROD_X + 10 });
    const PY = stand.armY + 62;
    // the floor mark: a rubber pad under the left side
    rr(ctx, XL - 40, PAD_Y, 80, GROUND - PAD_Y + 2, 5); ctx.fillStyle = rubberCol(c); ctx.fill();
    ctx.strokeStyle = darken(rubberCol(c), 0.4); ctx.lineWidth = 2; ctx.stroke();
    // fork from the arm to the pulley axle
    rr(ctx, PX - 6, stand.armY, 12, PY - stand.armY, 5); ctx.fillStyle = steelCol(c); ctx.fill();
    ctx.strokeStyle = darken(steelCol(c), 0.45); ctx.lineWidth = 2.5; ctx.stroke();
    // start marks, outside each strand
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = alpha(c.label, 0.7); ctx.lineWidth = 4; ctx.setLineDash([8, 6]);
    for (const [a, b] of [[XL - 74, XL - 30], [XR + 30, XR + 74]]) { ctx.beginPath(); ctx.moveTo(a, Y0); ctx.lineTo(b, Y0); ctx.stroke(); }
    ctx.restore();
    const lTop = Y0 + s, rTop = Y0 - s, lit = st === 1 && !setup;
    // the string: two strands and the arc over the groove
    if (lit) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const path = () => { ctx.beginPath(); ctx.moveTo(XL, lTop); ctx.lineTo(XL, PY); ctx.arc(PX, PY, SR, Math.PI, 0); ctx.lineTo(XR, rTop); };
      path(); ctx.strokeStyle = alpha(toneCol(c, 5), 0.25); ctx.lineWidth = 22; ctx.stroke();
      path(); ctx.strokeStyle = alpha(toneCol(c, 5), 0.5); ctx.lineWidth = 11; ctx.stroke();
      ctx.restore();
    }
    drawPulley(ctx, c, PX, PY, R);
    // a steel rim and axle so the wheel reads at night too
    ctx.beginPath(); ctx.arc(PX, PY, R - 1, 0, Math.PI * 2);
    ctx.strokeStyle = darken(steelCol(c), 0.5); ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = steelCol(c); ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(PX, PY, 9, 0, Math.PI * 2); ctx.fillStyle = steelCol(c); ctx.fill();
    ctx.strokeStyle = darken(steelCol(c), 0.5); ctx.lineWidth = 2.5; ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a0 = Math.PI + (i / 12) * Math.PI, a1 = Math.PI + ((i + 1) / 12) * Math.PI;
      drawThread(ctx, c, { x0: PX + SR * Math.cos(a0), y0: PY + SR * Math.sin(a0), x1: PX + SR * Math.cos(a1), y1: PY + SR * Math.sin(a1), w: 3.5 });
    }
    drawThread(ctx, c, { x0: XL, y0: PY, x1: XL, y1: lTop + 2, w: 3.5 });
    drawThread(ctx, c, { x0: XR, y0: PY, x1: XR, y1: rTop + 2, w: 3.5 });
    const bl = drawBob(ctx, c, { x: XL, top: lTop, w: BOB_W, metal: 'brass' });
    const br = drawBob(ctx, c, { x: XR, top: rTop, w: BOB_W, metal: 'brass' });
    // the washer
    const washerOn = !setup && st < 2;
    if (washerOn) {
      const land = st === 0 ? clamp01((this.age - this._runAt) / DROP_S) : 1;
      drawWasher(ctx, c, { x: XL, y: lTop + 20 - 70 * (1 - land * land), r: 14 });
    } else if (setup) {
      const wy = lTop - 34;
      drawWasher(ctx, c, { x: XL, y: wy, r: 14 });
      this._tweezers(ctx, c, XL - 13, wy - 8);
    } else {
      drawWasher(ctx, c, { x: 610, y: GROUND - 1, r: 14 });
    }
    // trail dots between the strands: equal times, growing gaps
    if (st === 0 && !setup) {
      for (let k = 0; k <= DOTS; k++) {
        const sk = D * Math.pow(k / DOTS, 2);
        if (sk > s + 0.5) break;
        ctx.beginPath(); ctx.arc(PX, bl.centre.y - s + sk, 6, 0, Math.PI * 2);
        ctx.fillStyle = toneCol(c, 8); ctx.fill(); ctx.strokeStyle = darken(toneCol(c, 8), 0.4); ctx.lineWidth = 2; ctx.stroke();
      }
    }
    // mass pills outside the bobs
    const heavy = washerOn ? '201 g' : '200 g';
    pill(ctx, c, heavy, XL - BOB_W / 2 - 12, bl.centre.y, { size: 26, align: 'right', bg: c.raised });
    pill(ctx, c, '200 g', XR + BOB_W / 2 + 12, br.centre.y, { size: 26, align: 'left', bg: c.raised });
    if (!setup && st >= 1) {
      const L = ARROW * outCubic(this.age / GROW_S);
      if (L > 4) {
        drawForce(ctx, c, { x: XL, y: lTop, dx: 0, dy: -L, tone: 'pull', width: 13, label: 'T', side: -1 });
        drawForce(ctx, c, { x: XR, y: rTop, dx: 0, dy: -L, tone: 'pull', width: 13, label: 'T', side: 1 });
        if (st === 2) {
          drawForce(ctx, c, { x: XL, y: bl.centre.y, dx: 0, dy: L, tone: 'load', width: 13, label: 'weight', side: 1 });
          drawForce(ctx, c, { x: XR, y: br.centre.y, dx: 0, dy: L, tone: 'load', width: 13, label: 'weight', side: -1 });
        }
      }
      if (st === 1) pill(ctx, c, 'tension', XL - 18, PY + 74, { size: 26, align: 'right', bg: mix(c.raised, toneCol(c, 5), 0.3) });
      if (st === 2) pill(ctx, c, 'balanced', PX, 26, { size: 26, align: 'center', bg: mix(c.raised, toneCol(c, 3), 0.3) });
    }
    if (st === 0 && !setup) {
      this._replayBox = pill(ctx, c, 'Replay', 610, GROUND - 40, { size: 26, align: 'center', bg: mix(c.raised, toneCol(c, 1), 0.25) });
    } else this._replayBox = null;
  }

  // steel tweezers from the upper left, tips pinching the washer's edge at (x, y)
  _tweezers(ctx, c, x, y) {
    const col = steelCol(c), rim = darken(col, 0.45);
    ctx.save(); ctx.lineCap = 'round';
    for (const [dx, dy] of [[-6, -3], [6, 3]]) {
      ctx.beginPath(); ctx.moveTo(x - 120, y - 92); ctx.lineTo(x + dx * 0.3, y + dy);
      ctx.strokeStyle = rim; ctx.lineWidth = 8; ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 4.5; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(x - 120, y - 92, 6, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }
}
