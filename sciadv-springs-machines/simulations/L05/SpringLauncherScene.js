// SpringLauncherScene - a spring launcher on a lab bench (the k = 100 N/m coil), its steel ball pulled back.
// Beat 0: pulled back 3 cm, held by the catch; the pull arrow reads 3 N. Beat 1: pulled on to 6 cm;
// the arrow reads 6 N, twice as long, with a faint 3 N arrow from a dashed outline of the ball at 3 cm. The learner drags the ball
// 0-8 cm (the drag lags more as the stretch grows); release snaps to the nearest cm notch and holds.
// Setup mount (s02): two still lifes stacked, 3 cm / 3 N and 6 cm / 6 N. The ball never flies.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { mix, alpha, darken, lighten, rr, pill, drawBackdrop, drawFloor, clamp, inOutSine } from 'simulations/base/kit/SimLook.js';
import { drawLauncher, drawForce, steelCol, toneCol, TONES } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const SET = [[{ idx: 2, dwellMs: null }]];
const LX = 96, BENCH_Y = 402, PPC = 28, PX_PER_N = 20, K_N_PER_CM = 1, MAX_CM = 8, EASE_S = 0.8;
const RINGS = [600, 626];
// Main view framing: the launcher drawn 1.12x, raised so the hero sits mid-board (design -> screen).
const VS = 1.12, VX = -49, VY = -100, FLOOR_Y = 392;
const toScreen = (x, y) => ({ x: VX + VS * x, y: VY + VS * y });
const fingerOf = (p) => p + 0.1 * p * p;                                // finger travel (cm) for a pull p (cm)
const pullOf = (d) => (Math.sqrt(1 + 0.4 * Math.max(0, d)) - 1) / 0.2;  // its inverse

export class SpringLauncherScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 2: MAP, 0: SET, 1: SET, [Number.MAX_SAFE_INTEGER]: SET };   // s02 setup mount: stage 2
  static NOTE_STAGE = -1;
  static CONTROLS_IN_SIGHT = true;
  static CONTROLS = [{ type: 'button', id: 'reset', label: 'Reset' }];
  static ARIA_LABEL = 'A spring launcher on a lab bench: a coil spring with k = 100 N/m in a slot under a rail, a steel ball on a sled, a catch and a centimetre ruler. Pulling the ball back 3 cm needs a pull of 3 N; pulling it to 6 cm needs 6 N, an arrow twice as long. Two flight rings wait at the end of the bench.';

  constructor(container, config) {
    super(container, config);
    this._p = 0; this._to = 0; this._from = 0; this._easeT = 1; this._grab = null; this._dragged = false; this._found = false;
  }

  get _isSetup() { return this.hostRole === 'setup' || this.stage === 2; }

  enter(stage) {
    this._grab = null; this._dragged = false;
    if (stage === 2) { this._p = this._to = 6; this._easeT = 1; return; }
    const from = stage === 1 ? 3 : 0, to = stage === 1 ? 6 : 3;
    this._from = from; this._to = to; this._p = from; this._easeT = 0;
    if (reducedMotion()) { this._p = to; this._easeT = 1; }
  }
  busy() { return !!this._grab || this._easeT < 1 || Math.abs(this._p - this._to) > 0.004; }
  isControlHidden(id) { return id === 'reset' && this._isSetup; }

  update(dt) {
    if (this._isSetup) return;
    if (this._easeT < 1) {                                  // the beat's own pull, eased in
      this._easeT = Math.min(1, this._easeT + dt / EASE_S);
      this._p = this._from + (this._to - this._from) * inOutSine(this._easeT);
      return;
    }
    const k = Math.min(1, dt * 12);                          // the ball trails the finger
    this._p += (this._to - this._p) * k;
    if (!this._grab && Math.abs(this._p - this._to) < 0.004) this._p = this._to;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'reset') { this._grab = null; this._easeT = 1; this._to = 0; this._dragged = true; }
  }
  _ballAt(p) { return toScreen(this._rest() - p * PPC, BENCH_Y - 124 - 20); }   // screen coords (main view)
  _rest() { return LX + 485 - 36 - 14 - 121 + 28; }        // drawLauncher's restX for this launcher (len 485)
  pointerDown(pt) {
    if (this._isSetup) return;
    const b = this._ballAt(this._p);
    if (Math.hypot(pt.x - b.x, pt.y - b.y) < 46) {
      this._easeT = 1; this._grab = { x0: pt.x, d0: fingerOf(this._p) }; this._dragged = true;
    }
  }
  pointerMove(pt) {
    if (!this._grab) return;
    const d = this._grab.d0 + (this._grab.x0 - pt.x) / (PPC * VS);
    this._to = clamp(pullOf(d), 0, MAX_CM);
  }
  pointerUp() {
    if (!this._grab) return;
    this._grab = null;
    this._to = clamp(Math.round(this._to), 0, MAX_CM);       // the catch drops into the nearest notch
    if (this._to === 6 && !this._found) {
      this._found = true;
      const b = this._ballAt(6);
      this.after(0.4, () => this.celebrate(b.x - 72, b.y - 40));
    }
  }

  testState() {
    return { stage: this.stage, setup: this._isSetup, pull: +this._p.toFixed(2), to: +this._to.toFixed(2), arrowPx: Math.round(this._p * K_N_PER_CM * PX_PER_N * (this._isSetup ? 1 : VS)), reading: this._reading(this._p) };
  }
  _reading(p) {
    const F = p * K_N_PER_CM;
    return (Math.abs(F - Math.round(F)) < 0.05 ? String(Math.round(F)) : F.toFixed(1)) + ' N';
  }

  // Two blank flight rings on posts, standing on the bench at ball height.
  _rings(ctx, c, benchY, ballY, a) {
    const st = steelCol(c), ring = mix(toneCol(c, 3), st, 0.35);
    ctx.save(); ctx.globalAlpha *= a;
    for (const x of RINGS) {
      rr(ctx, x - 14, benchY - 10, 28, 10, 4); ctx.fillStyle = darken(st, 0.25); ctx.fill();
      ctx.strokeStyle = darken(st, 0.55); ctx.lineWidth = 2; ctx.stroke();
      rr(ctx, x - 3, ballY + 24, 6, benchY - 10 - ballY - 24, 3); ctx.fillStyle = st; ctx.fill();
      ctx.strokeStyle = darken(st, 0.5); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, ballY, 9, 26, 0, 0, Math.PI * 2);
      ctx.strokeStyle = darken(ring, 0.45); ctx.lineWidth = 9; ctx.stroke();
      ctx.strokeStyle = ring; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, ballY, 9, 26, 0, Math.PI * 1.1, Math.PI * 1.4);
      ctx.strokeStyle = alpha(lighten(ring, 0.6), 0.9); ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  }

  // One launcher on its bench (drawn in design coords; the caller may scale the frame).
  _launcher(ctx, c, y, p, o = {}) {
    const L = drawLauncher(ctx, c, {
      x: LX, y, len: 485, pull: p, pxPerCm: PPC, cm: MAX_CM, marks: [3, 6], markTone: toneCol(c, TONES.pull),
      endLabel: '1 N per cm', bench: o.bench ?? { x0: 30, x1: 678, depth: o.depth ?? 36 }, hilite: o.hilite ?? null,
    });
    this._rings(ctx, c, y, L.ballCentre.y, 0.55);
    if (o.ghost) {                                              // where the ball sat for the earlier pull
      const gx = L.restX - o.ghost * PPC, gy = L.ballCentre.y;
      ctx.save(); ctx.globalAlpha *= 0.5;
      ctx.beginPath(); ctx.arc(gx, gy, L.ballR, 0, Math.PI * 2);
      ctx.fillStyle = alpha(steelCol(c), 0.25); ctx.fill();
      ctx.setLineDash([6, 5]); ctx.strokeStyle = darken(steelCol(c), 0.45); ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }
    return L;
  }

  // Pull arrows in screen space: from the ball top, k px per N; the ghost from the old ball outline.
  _arrows(ctx, c, L, p, T, pxN, o = {}) {
    const top = (x) => T(x, L.ballCentre.y - L.ballR);
    if (o.ghost) {
      const g = top(L.restX - o.ghost * PPC);
      ctx.save(); ctx.globalAlpha *= 0.45;
      drawForce(ctx, c, { x: g.x, y: g.y, dx: -o.ghost * K_N_PER_CM * pxN, dy: 0, tone: 'pull', label: this._reading(o.ghost), size: 26 });
      ctx.restore();
    }
    const b = top(L.ballCentre.x);
    if (p > 0.05) drawForce(ctx, c, { x: b.x, y: b.y, dx: -p * K_N_PER_CM * pxN, dy: 0, tone: 'pull', label: this._reading(p), at: 'tip', size: 40 });
  }

  // A span bracket ON the ruler's tick strip (above its digits), a to b cm; a stem drops between two
  // digits to its words on the floor. Screen space.
  _span(ctx, c, L, a, b, text, lit, side = 0) {
    const rTop = L.railY + 70;
    const p0 = toScreen(L.xAt(b), rTop + 2), p1 = toScreen(L.xAt(a), rTop + 17);
    const sx = toScreen(L.xAt((a + b) / 2), 0).x, py = FLOOR_Y + 48;
    const col = lit ? toneCol(c, TONES.pull) : mix(c.labelMuted, c.bgDeep, 0.2);
    ctx.save(); ctx.globalAlpha *= lit ? 1 : 0.6;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [w, s] of [[9, darken(col, 0.4)], [5, col]]) {
      ctx.beginPath(); ctx.moveTo(p0.x + 3, p0.y); ctx.lineTo(p0.x + 3, p1.y); ctx.lineTo(p1.x - 3, p1.y); ctx.lineTo(p1.x - 3, p0.y);
      ctx.moveTo(sx, p1.y); ctx.lineTo(sx, py - 18);
      ctx.strokeStyle = s; ctx.lineWidth = w; ctx.stroke();
    }
    ctx.restore();
    ctx.save(); ctx.globalAlpha *= lit ? 1 : 0.85;                    // words stay readable when dimmed
    pill(ctx, c, text, side < 0 ? sx + 24 : side > 0 ? sx - 24 : sx, py, { size: 26, align: side < 0 ? 'right' : side > 0 ? 'left' : 'center', bg: lit ? col : mix(c.bgSurface, c.labelMuted, 0.45) });
    ctx.restore();
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    const id = (x, y) => ({ x, y });
    if (this._isSetup) {
      drawFloor(ctx, c, 500, { setting: 'lab' });
      for (const [y, p] of [[228, 3], [476, 6]]) { const L = this._launcher(ctx, c, y, p, { depth: 14 }); this._arrows(ctx, c, L, p, id, PX_PER_N); }
      return;
    }
    drawFloor(ctx, c, FLOOR_Y, { setting: 'lab' });
    const st = this.stage, p = this._p;
    const settled = this._easeT >= 1 && !this._grab;
    const ghost = st === 1 && p > 3.5 ? 3 : 0;
    ctx.save(); ctx.translate(VX, VY); ctx.scale(VS, VS);
    const L = this._launcher(ctx, c, BENCH_Y, p, {
      ghost, bench: { x0: 40, x1: 720, depth: 36 },
      hilite: st === 0 && settled && Math.abs(p - Math.round(p)) < 0.04 ? 'catch' : null,
    });
    ctx.restore();
    this._arrows(ctx, c, L, p, toScreen, PX_PER_N * VS, { ghost });
    if (st === 0) this._span(ctx, c, L, 0, 3, 'first 3 cm', true);
    else { this._span(ctx, c, L, 0, 3, 'first 3 cm', false, 1); this._span(ctx, c, L, 3, 6, 'second 3 cm', true, -1); }
    if (!this._dragged) {
      pill(ctx, c, 'drag the ball', 664, 40, { size: 26, align: 'right', bg: c.accent });
    }
  }
}
