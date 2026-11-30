// ReleaseSpeedScene - the spring gives it back.
// Beat 0: the launcher's k = 100 N/m spring is stretched 6 cm with a 0.5 kg ball; it is let go (slow motion) and the
//         Elastic bar falls as the Kinetic bar rises, their sum fixed. Beat 1: back at 6 cm, the store is 0.18 J.
// Beat 2: the ball at the rest mark, all 0.18 J kinetic, the gauge needle at 0.85 m/s.
// Release runs the ball from 6 cm; at the end the button reads Again and runs it once more from 6 cm.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { mix, alpha, darken, lighten, rr, pill, drawBackdrop, drawFloor, drawCard, font } from 'simulations/base/kit/SimLook.js';
import { drawSpeedometer } from 'simulations/base/kit/SimTrack.js';
import { drawLauncher, toneCol, steelCol } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const K = 100, M = 0.5, X0 = 0.06;                       // N/m, kg, m (the slide's numbers)
const U0 = 0.5 * K * X0 * X0;                             // 0.18 J
const OMEGA = Math.sqrt(K / M);                           // rad/s
const V_END = X0 * OMEGA;                                 // 0.849 m/s
const RUN_S = 1.5;                                        // slow motion: the real quarter swing is pi / (2 omega) = 0.11 s
const LX = 86, BENCH_Y = 250, PPC = 36, CM = 6;
const BARS = { x: 18, y: 300, w: 310, h: 208 }, GAUGE = { x: 342, y: 300, w: 320, h: 208 };
const BAR_H = 96, BAR_W = 64;
const j2 = (v) => v.toFixed(2) + ' J';

export class ReleaseSpeedScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static CONTROLS_IN_SIGHT = true;
  static CONTROLS = [{ type: 'button', id: 'release', label: 'Release' }, { type: 'button', id: 'again', label: 'Again' }];
  static ARIA_LABEL = 'A spring launcher with the k = 100 N/m spring stretched 6 cm and a 0.5 kg ball on its sled. Released, the ball speeds up as the spring shortens: the Elastic energy bar falls and the Kinetic bar rises by the same amount, their sum 0.18 J. At the rest mark all 0.18 J is kinetic and the speed gauge reads 0.85 m/s.';

  constructor(container, config) {
    super(container, config);
    this._th = 0; this._run = null; this._found = false;
  }

  enter(stage) {
    this._run = null;
    if (stage === 2) { this._th = Math.PI / 2; return; }
    this._th = 0;
    if (stage === 0) this._launch(false);
  }
  _launch(byLearner) {
    if (reducedMotion()) { this._th = Math.PI / 2; this._run = null; this._done(byLearner, this.stage); return; }
    this._th = 0; this._run = { stage: this.stage, t: 0, byLearner };
  }
  _done(byLearner, stage) {
    if (byLearner && stage === 2 && !this._found) {
      this._found = true;
      this.celebrate(GAUGE.x + 110, GAUGE.y + 110);
    }
  }
  busy() { return !!this._run; }
  isControlDisabled(id) { return id === 'release' ? !!this._run : super.isControlDisabled(id); }
  // one button at a time: Release while armed or running, Again once the run has ended
  isControlHidden(id) {
    const ended = !this._run && this._th > 0.01;
    return id === 'again' ? !ended : id === 'release' ? ended : super.isControlHidden(id);
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if ((id !== 'release' && id !== 'again') || this._run) return;
    // Again re-arms at 6 cm and runs once more in the same press
    this._launch(true);
    this.requestUiUpdate?.();
  }

  update(dt) {
    const r = this._run;
    if (!r) return;
    r.t += dt;
    this._th = Math.min(Math.PI / 2, (r.t / RUN_S) * (Math.PI / 2));
    if (r.t >= RUN_S) { this._run = null; this._done(r.byLearner, r.stage); this.requestUiUpdate?.(); }
  }

  // the model at the current phase
  get _str() { return X0 * Math.cos(this._th); }               // stretch, m
  get _ela() { return 0.5 * K * this._str * this._str; }           // elastic, J
  get _kin() { return U0 - this._ela; }                          // kinetic, J (no loss)
  get _vel() { return Math.sqrt(2 * this._kin / M); }            // speed, m/s

  testState() {
    const eH = BAR_H * this._ela / U0, kH = BAR_H * this._kin / U0;
    return { stage: this.stage, running: !!this._run, stretchCm: +(this._str * 100).toFixed(2), U: +this._ela.toFixed(3), K: +this._kin.toFixed(3),
      v: +this._vel.toFixed(2), vEnd: +V_END.toFixed(2), U0: +U0.toFixed(2), barSum: +(eH + kH).toFixed(3), barH: BAR_H };
  }

  _bar(ctx, c, x, base, h, col, lit) {
    rr(ctx, x, base - BAR_H, BAR_W, BAR_H, 9); ctx.fillStyle = mix(c.bgSurface, c.track, 0.4); ctx.fill();
    ctx.strokeStyle = mix(c.track, c.label, 0.2); ctx.lineWidth = 2.5; ctx.stroke();
    if (h < 1) return;
    ctx.save(); if (!lit) ctx.globalAlpha *= 0.45;
    rr(ctx, x, base - h, BAR_W, h, 9); ctx.fillStyle = col; ctx.fill();
    rr(ctx, x + 8, base - h + 6, 12, Math.max(0, h - 12), 5); ctx.fillStyle = alpha(lighten(col, 0.55), 0.6); ctx.fill();
    rr(ctx, x, base - h, BAR_W, h, 9); ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  _bars(ctx, c, st) {
    drawCard(ctx, c, BARS.x, BARS.y, BARS.w, BARS.h, 1);
    const base = BARS.y + 124, xe = BARS.x + 56, xk = BARS.x + BARS.w - 56 - BAR_W;
    const eCol = toneCol(c, 5), kCol = toneCol(c, 3);
    const eLit = st !== 2, kLit = st !== 1;
    this._bar(ctx, c, xe, base, BAR_H * this._ela / U0, eCol, eLit);
    this._bar(ctx, c, xk, base, BAR_H * this._kin / U0, kCol, kLit);
    // the fixed total: one dashed line across both frames
    ctx.save(); ctx.setLineDash([8, 7]); ctx.lineWidth = 3; ctx.strokeStyle = mix(c.label, c.bgSurface, 0.35);
    ctx.beginPath(); ctx.moveTo(xe - 12, base - BAR_H); ctx.lineTo(xk + BAR_W + 12, base - BAR_H); ctx.stroke(); ctx.restore();
    const still = !this._run;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    for (const [x, name, val, lit] of [[xe, 'Elastic', this._ela, eLit], [xk, 'Kinetic', this._kin, kLit]]) {
      ctx.globalAlpha = lit ? 1 : 0.55;
      ctx.font = font(c, 800, 26); ctx.fillStyle = c.label; ctx.fillText(name, x + BAR_W / 2, base + 30);
      if (still) { ctx.font = font(c, 600, 26, true); ctx.fillText(j2(Math.abs(val) < 0.0005 ? 0 : val), x + BAR_W / 2, base + 58); }
    }
    ctx.restore();
  }

  _gauge(ctx, c, st) {
    drawCard(ctx, c, GAUGE.x, GAUGE.y, GAUGE.w, GAUGE.h, 1);
    const lit = st !== 1;
    ctx.save(); if (!lit) ctx.globalAlpha *= 0.4; else if (st === 0) ctx.globalAlpha *= 0.75;
    drawSpeedometer(ctx, c, { x: GAUGE.x + 112, y: GAUGE.y + 106, r: 94, max: 1, major: 0.5, minor: 0.1, value: this._vel, unit: 'm/s', size: 26 });
    ctx.restore();
    if (st === 2 && !this._run && this._th > 1.5) {
      const rx = GAUGE.x + 262;
      ctx.save(); ctx.textAlign = 'center';
      ctx.font = font(c, 600, 48, true); ctx.fillStyle = c.label; ctx.fillText(this._vel.toFixed(2), rx, GAUGE.y + 112);
      ctx.font = font(c, 800, 26); ctx.fillStyle = c.labelMuted; ctx.fillText('m/s', rx, GAUGE.y + 146);
      ctx.restore();
    }
  }

  draw(ctx, c) {
    const st = this.stage;
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    drawFloor(ctx, c, 290, { setting: 'lab' });
    const L = drawLauncher(ctx, c, {
      x: LX, y: BENCH_Y, pull: this._str * 100, pxPerCm: PPC, cm: CM, marks: [6], markTone: toneCol(c, 5),
      bench: { x0: 14, x1: 666, depth: 30 }, hilite: st === 1 ? 'spring' : null,
    });
    // beat 1: a ghost of the ball where the release will leave it
    if (st === 1) {
      const gx = L.xAt ? L.xAt(0) : L.restX;
      ctx.save(); ctx.globalAlpha *= 0.3;
      ctx.beginPath(); ctx.arc(gx, L.ballCentre.y, L.ballR, 0, Math.PI * 2); ctx.fillStyle = steelCol(c); ctx.fill();
      ctx.setLineDash([6, 5]); ctx.strokeStyle = c.label; ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      const ux = (L.ballCentre.x + L.xAt(0)) / 2 + 40;
      pill(ctx, c, 'U = ' + j2(U0), ux, L.ballCentre.y - 52, { size: 32, align: 'center', bg: mix(c.raised, toneCol(c, 5), 0.4) });
    }
    if (this._run) pill(ctx, c, 'slow motion', 664, 34, { size: 24, align: 'right', bg: c.raised });
    pill(ctx, c, '0.5 kg', L.ballCentre.x, L.ballCentre.y - L.ballR - 26, { size: 24, align: 'center', bg: c.raised, alpha: st === 1 ? 0 : 1 });
    this._bars(ctx, c, st);
    this._gauge(ctx, c, st);
  }
}
