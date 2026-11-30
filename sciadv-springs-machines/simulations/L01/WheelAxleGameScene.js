/**
 * WheelAxleGameScene - L01 mini-game "the winch yard" (three rounds, no timer).
 * A worker turns a winch: handle on the wheel (radius R), rope on the axle drum (radius r).
 * Turn lifts the load only when effort = load x r / R fits the round's budget, else the
 * worker strains and the load stays on the ground. Round 3: two drums on one shaft
 * (24 cm and 6 cm), rope on the 6 cm drum; the learner picks which drum gets the handle.
 * Board = GameBoard (kit GameFrame); hero = a canvas inside it (MachineKit winch + SimFigure).
 */
import { GameBoard, mountGame, onTap, finishGame } from 'simulations/base/kit/GameFrame.js';
import { loadColors, pill, drawBackdrop, drawFloor, lighten, darken, mix, alpha } from 'simulations/base/kit/SimLook.js';
import { figureFor, drawFigure, solveFigure } from 'simulations/base/kit/SimFigure.js';
import { drawWinch, drawLoad, woodCol, steelCol, concreteCol, toneCol, TONES } from '../shared/MachineKit.js';

const TIMES = '\u00d7', DIV = '\u00f7', APPROX = '\u2248', MINUS = '\u2212';
const FW = 680, FH = 520, GY = 470, AXLE_Y = 224, WX = 400, DPR = 2;
const CROP_T = 14, CROP_B = 34;                 // portrait board: sky and floor trimmed (design px) so the controls stay above the fold
// one scale for wheel AND axle (R : r exact): 9 px per cm, shrinking only so the larger radius stays within 200 px;
// round 3: wide drum 24 cm = 192 px
const scOf = (R, r) => Math.min(9, 200 / Math.max(R, r, 1)), PX_CM3 = 8;
const REST = 182, RISE = 112;                   // handle rest angle (screen deg), load rise (px)
// the pass stroke: 80 deg, shortened on a big wheel so the hands travel at most about 110 px (they stay in reach)
const sweepOf = (Hp) => Math.min(80, (110 / Math.max(1, Hp)) * 57.3);
const DUR = { pass: 1.0, fail: 0.7 };
const ROUNDS = [
  { load: 900, budget: 120, kind: 'sack' },
  { load: 2400, budget: 150, kind: 'crate' },
  { load: 600, budget: 200, kind: 'sack', drums: true },
];
const WIDE = 24, NARROW = 6;
const N = ROUNDS.length;
const ease = (p) => 1 - Math.pow(1 - p, 3);
const fmtN = (v) => (Math.abs(v - Math.round(v)) < 1e-9 ? `= ${Math.round(v)} N` : `${APPROX} ${Math.round(v)} N`);

const CSS = `
.wx { gap: 0; }
.wx .gm-head { display: none; }
.wx .play { display: flex; gap: 12px; align-items: stretch; flex: 1 1 auto; min-height: 0; }
.wx .board { position: relative; flex: 0 0 63%; height: 100%; border-radius: var(--sim-radius-md, 12px); overflow: hidden;
  border: 3px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent); }
.wx .board canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.wx .panel { flex: 1 1 auto; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.wx .ctl { display: contents; }
.wx .dial .vl { display: none; }
.wx .round { order: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 0 12px; padding-right: 78px; font-weight: 800; font-size: 26px; line-height: 1.15; }
.wx .round .rn { font-family: var(--sim-font-display); font-size: 30px; font-weight: 700; }
.wx .round .rl { flex: 1 1 100%; }
.wx .round b { font-family: var(--sim-font-display); font-weight: 700; }
.wx .dots { display: flex; gap: 6px; }
.wx .dot { width: 16px; height: 16px; border-radius: 50%; border: 2px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.wx .dot[data-on="1"] { background: var(--sim-good); border-color: var(--sim-good); }
.wx .dials { order: 1; display: flex; gap: 16px; }
.wx .dial { display: grid; grid-template-columns: 50px minmax(0, 1fr) 50px; grid-template-rows: auto auto; gap: 0 4px; align-items: center; flex: 1 1 0; min-width: 0; }
.wx .dial .lab { grid-column: 1 / -1; text-align: center; font-size: 26px; font-weight: 800; line-height: 1.15; }
.wx .dial .vbox { display: contents; }
.wx .dial .btn { min-width: 50px; width: 50px; min-height: 52px; padding: 0; font-size: 30px; font-weight: 800; }
.wx .dial .val { text-align: center; font-family: var(--sim-font-display); font-size: 28px; font-weight: 700; white-space: nowrap; }
.wx .picks { order: 1; display: none; flex-wrap: wrap; gap: 0 12px; align-items: center; }
.wx[data-r3="1"] .picks { display: flex; }
.wx[data-r3="1"] .dials { display: none; }
.wx .picks .lab { flex: 1 1 100%; font-size: 26px; font-weight: 800; line-height: 1.15; }
.wx .pick { flex: 1 1 0; min-height: 52px; padding: 0 10px; font-size: 26px; font-weight: 800; white-space: nowrap; }
.wx .pick .ho { display: none; }
.wx .pick[aria-pressed="true"] { background: var(--sim-series-8); color: var(--sim-bg-surface); border-color: var(--sim-series-8); }
.wx .work { order: 2; margin: 0; font-size: 26px; font-weight: 700; line-height: 1.15; }
.wx .work b { font-family: var(--sim-font-display); font-size: 28px; }
.wx .meters { order: 3; display: flex; flex-direction: column; gap: 4px; }
.wx .m { display: grid; grid-template-columns: 104px minmax(0, 1fr) 96px; align-items: center; gap: 8px; font-size: 26px; font-weight: 800; line-height: 1.15; }
.wx .m .bar { position: relative; height: 20px; border-radius: 10px; background: color-mix(in oklab, var(--sim-stroke) 18%, var(--sim-bg-surface));
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 45%, transparent); overflow: hidden; }
.wx .m .bar i { position: absolute; left: 0; top: 0; bottom: 0; width: 0; border-radius: 8px; transition: width 0.35s; }
.wx .m.need .bar i { background: var(--sim-series-8); }
.wx .m.need[data-over="1"] .bar i { background: var(--sim-bad); }
.wx .m.bud .bar i { background: var(--sim-good); }
.wx .m .mv { font-family: var(--sim-font-display); font-size: 28px; font-weight: 700; text-align: right; white-space: nowrap; }
.wx .acts { order: 4; display: flex; gap: 6px 12px; align-items: center; }
.wx .acts .btn { flex: 0 0 auto; min-height: 52px; padding: 0 18px; font-weight: 800; font-size: 26px; white-space: nowrap; }
.wx .turn { font-size: 28px !important; padding: 0 30px !important; }
.wx .again, .wx .next { display: none; }
.wx .again[data-on="1"], .wx .next[data-on="1"] { display: inline-flex; align-items: center; }
.wx .say { position: absolute; width: 1px; height: 1px; margin: 0; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; font-size: 26px; }
.wx .say[data-k="good"] { color: var(--sim-good); }
.wx .say[data-k="miss"] { color: var(--sim-bad); }
.sim-dom-root--portrait .wx .play { flex-direction: column; gap: 8px; }
.sim-dom-root--portrait .wx .panel { display: contents; }
.sim-dom-root--portrait .wx .round { order: 0; font-size: 15px; gap: 0 8px; padding-right: 64px; }
.sim-dom-root--portrait .wx .round .rn { font-size: 18px; }
.sim-dom-root--portrait .wx .dot { width: 13px; height: 13px; }
.sim-dom-root--portrait .wx .board { order: 1; flex: 0 0 auto; width: 100%; height: auto; aspect-ratio: 680 / 472; }
.sim-dom-root--portrait .wx .ctl { order: 2; display: grid; grid-template-columns: minmax(0, 1fr) 116px; grid-template-rows: 46px 46px;
  grid-template-areas: "dl turn" "dl act"; gap: 6px 8px; }
.sim-dom-root--portrait .wx .dials, .sim-dom-root--portrait .wx .picks { grid-area: dl; flex-direction: column; flex-wrap: nowrap; gap: 6px; }
.sim-dom-root--portrait .wx .dial { flex: 1 1 0; grid-template-columns: 44px minmax(0, 1fr) 44px; grid-template-rows: 1fr; gap: 0 4px; }
.sim-dom-root--portrait .wx .dial .lab { display: none; }
.sim-dom-root--portrait .wx .dial .vbox { display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.05; min-width: 0; }
.sim-dom-root--portrait .wx .dial .vbox .vl { display: block;  font-size: 13px; font-weight: 800; color: var(--sim-label-muted); }
.sim-dom-root--portrait .wx .dial .btn { min-width: 44px; width: 44px; min-height: 46px; font-size: 24px; }
.sim-dom-root--portrait .wx .dial .val { font-size: 19px; }
.sim-dom-root--portrait .wx .picks .lab { display: none; }
.sim-dom-root--portrait .wx .pick { flex: 1 1 0; min-height: 46px; padding: 0 8px; font-size: 15px; line-height: 1.1; display: flex; flex-direction: column; justify-content: center; }
.sim-dom-root--portrait .wx .pick .ho { display: block; font-size: 13px; }
.sim-dom-root--portrait .wx .acts { display: contents; }
.sim-dom-root--portrait .wx .acts .btn { min-height: 46px; padding: 0 6px; font-size: 17px; justify-content: center; }
.sim-dom-root--portrait .wx .turn { grid-area: turn; font-size: 20px !important; padding: 0 6px !important; display: inline-flex; align-items: center; }
.sim-dom-root--portrait .wx .again, .sim-dom-root--portrait .wx .next { grid-area: act; }
.sim-dom-root--portrait .wx .work { order: 3; font-size: 15px; }
.sim-dom-root--portrait .wx .work b { font-size: 18px; }
.sim-dom-root--portrait .wx .meters { order: 4; gap: 6px; }
.sim-dom-root--portrait .wx .m { grid-template-columns: 64px minmax(0, 1fr) 70px; font-size: 15px; }
.sim-dom-root--portrait .wx .m .bar { height: 18px; }
.sim-dom-root--portrait .wx .m .mv { font-size: 19px; }
`;

export class WheelAxleGameScene extends GameBoard {
  static HEIGHT = 405;   // the kit landscape frame (GAME_H): 470 showed at 0.91 scale at 1280x800
  static ARIA_LABEL = 'A three-round winch game. A worker turns a winch: a handle on a wheel of radius R and a rope on an axle drum '
    + 'of radius r lifting a load. Each round gives a load and an effort budget. Set R and r with the plus and minus buttons and press Turn: '
    + 'the load rises only if effort = load times r divided by R fits the budget. In round 3 two drums sit on one shaft, 24 cm and 6 cm, '
    + 'with the rope on the 6 cm drum; choose which drum gets the handle.';
  static OBJECTIVE = { prompt: { en: 'Lift all three loads within their effort budgets by setting the wheel and axle radii, and in the last round by choosing the drum for the handle.' } };

  constructor(container, config) {
    super(container, config);
    this._reset();
  }

  _reset() {
    this.round = 0;
    this.R = 12; this.r = 4;
    this.pick = null;           // round 3: 'wide' | 'narrow'
    this.result = null;         // null | 'pass' | 'fail' for this attempt
    this.won = [];
    this.allWon = false;
    this._run = null;
    this._sk = null;
  }

  async setup() {
    await super.setup();
    mountGame(this, {
      check: false,
      css: CSS,
      onResize: () => this.paint(),
      html: `<div class="gm wx">
        <div class="gm-head"><p class="kicker">Winch yard</p><h2>Lift every load</h2></div>
        <div class="play">
          <div class="board"><canvas aria-hidden="true"></canvas></div>
          <div class="panel">
            <div class="round" aria-live="polite"><span class="rn"></span><span class="dots">${ROUNDS.map(() => '<span class="dot"></span>').join('')}</span><span class="rl"></span></div>
            <div class="ctl">
              <div class="dials">
                <div class="dial"><span class="lab">wheel R</span><button type="button" class="tap btn rm" aria-label="Smaller wheel radius">${MINUS}</button><span class="vbox"><span class="vl">wheel R</span><span class="val rv"></span></span><button type="button" class="tap btn rp" aria-label="Bigger wheel radius">+</button></div>
                <div class="dial"><span class="lab">axle r</span><button type="button" class="tap btn am" aria-label="Smaller axle radius">${MINUS}</button><span class="vbox"><span class="vl">axle r</span><span class="val av"></span></span><button type="button" class="tap btn ap" aria-label="Bigger axle radius">+</button></div>
              </div>
              <div class="picks"><span class="lab">Put the handle on a drum:</span>
                <button type="button" class="tap btn pick" data-p="wide" aria-pressed="false"><span class="ho">handle on</span>wide 24 cm</button>
                <button type="button" class="tap btn pick" data-p="narrow" aria-pressed="false"><span class="ho">handle on</span>narrow 6 cm</button></div>
              <div class="acts"><button type="button" class="tap btn turn">Turn</button>
                <button type="button" class="tap btn again">Try again</button><button type="button" class="tap btn next">Next round</button>
                <p class="say" aria-live="polite"></p></div>
            </div>
            <p class="work" aria-live="polite"></p>
            <div class="meters">
              <div class="m need"><span>effort</span><span class="bar"><i></i></span><span class="mv nv"></span></div>
              <div class="m bud"><span>budget</span><span class="bar"><i></i></span><span class="mv bv"></span></div>
            </div>
          </div>
        </div>
      </div>`,
    });
    const q = (s) => this.root?.querySelector(s);
    if (!q('.turn')) return;
    onTap(q('.rm'), () => this.nudge('R', -1));
    onTap(q('.rp'), () => this.nudge('R', 1));
    onTap(q('.am'), () => this.nudge('r', -1));
    onTap(q('.ap'), () => this.nudge('r', 1));
    this.root.querySelectorAll('.pick').forEach((el) => onTap(el, () => this.choose(el.dataset.p)));
    onTap(q('.turn'), () => this.turn());
    onTap(q('.again'), () => this.again());
    onTap(q('.next'), () => this.nextRound());
    this.ui();
  }

  // ---- the model
  get cfg() { return ROUNDS[this.round]; }
  /** Wheel (handle) and axle (rope) radii in cm for the current state; null before the round-3 pick. */
  radii() {
    if (!this.cfg.drums) return { R: this.R, r: this.r };
    if (!this.pick) return null;
    return { R: this.pick === 'wide' ? WIDE : NARROW, r: NARROW };
  }
  effort() { const k = this.radii(); return k ? (this.cfg.load * k.r) / k.R : null; }
  fits() { const k = this.radii(); return !!k && this.cfg.load * k.r <= this.cfg.budget * k.R; }
  busy() { return !!this._run; }

  // ---- input
  nudge(which, d) {
    if (this._run || this.result === 'pass' || this.cfg.drums) return;
    const v = Math.max(2, Math.min(40, this[which] + d));
    if (v === this[which]) return;
    this[which] = v;
    this.result = null;
    this.ui();
  }
  choose(p) {
    if (this._run || this.result === 'pass' || !this.cfg.drums) return;
    this.pick = p;
    this.result = null;
    this.ui();
  }
  turn() {
    if (this._run || this.result || !this.radii()) return;
    const kind = this.fits() ? 'pass' : 'fail';
    this._run = { kind, round: this.round, t0: performance.now() };
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { this._finish(); return; }
    this.ui();
    this._spin();
  }
  _spin() {
    if (!this._run) return;
    if (this._prog() >= 1) { this._finish(); return; }
    this.paint();
    requestAnimationFrame(() => this._spin());
  }
  _prog() { return this._run ? Math.min(1, (performance.now() - this._run.t0) / 1000 / DUR[this._run.kind]) : 1; }
  _finish() {
    const run = this._run;
    this._run = null;
    if (!run || run.round !== this.round) { this.ui(); return; }
    this.result = run.kind;
    if (run.kind === 'pass') {
      this.won[this.round] = true;
      if (this.round === N - 1) {
        this.allWon = true;
        finishGame(this);
        this.quill?.perform?.('hop');
      }
    }
    this.ui();
  }
  again() { if (this._run) return; this.result = null; this.ui(); }
  nextRound() {
    if (this._run || this.result !== 'pass' || this.round >= N - 1) return;
    this.round += 1;
    this.R = 12; this.r = 4; this.pick = null; this.result = null;
    this.ui();
  }

  // ---- DOM
  ui() {
    const q = (s) => this.root?.querySelector(s);
    if (!q('.turn')) return;
    const rc = this.cfg, k = this.radii(), e = this.effort(), done = this.result === 'pass';
    q('.wx').dataset.r3 = rc.drums ? '1' : '0';
    q('.rn').textContent = `Round ${this.round + 1} of ${N}`;
    q('.rl').innerHTML = `load <b>${rc.load} N</b>, budget <b>${rc.budget} N</b>`;
    this.root.querySelectorAll('.dot').forEach((d, i) => { d.dataset.on = this.won[i] ? '1' : '0'; });
    q('.rv').textContent = `${this.R} cm`;
    q('.av').textContent = `${this.r} cm`;
    const lock = !!this._run || done;
    q('.rm').disabled = lock || this.R <= 2; q('.rp').disabled = lock || this.R >= 40;
    q('.am').disabled = lock || this.r <= 2; q('.ap').disabled = lock || this.r >= 40;
    this.root.querySelectorAll('.pick').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.p === this.pick)); b.disabled = lock; });
    q('.work').innerHTML = k
      ? `effort = load ${TIMES} r ${DIV} R = ${rc.load} ${TIMES} ${k.r} ${DIV} ${k.R} <b>${fmtN(e)}</b>`
      : 'Pick the drum that gets the handle.';
    const top = Math.max(e ?? 0, rc.budget) || 1;
    const need = q('.need');
    need.dataset.over = e != null && !this.fits() ? '1' : '0';
    need.querySelector('i').style.width = `${e == null ? 0 : (100 * e) / top}%`;
    q('.nv').textContent = e == null ? '?' : `${Math.round(e)} N`;
    q('.bud i').style.width = `${(100 * rc.budget) / top}%`;
    q('.bv').textContent = `${rc.budget} N`;
    q('.turn').disabled = !!this._run || !!this.result || !k;
    q('.again').dataset.on = this.result === 'fail' ? '1' : '0';
    q('.next').dataset.on = done && this.round < N - 1 ? '1' : '0';
    const say = q('.say');
    if (this.result === 'pass') {
      say.dataset.k = 'good';
      say.textContent = this.allWon ? 'Round 3 of 3: within budget. All three loads lifted.' : `Round ${this.round + 1} of ${N}: within budget. The load rises.`;
    } else if (this.result === 'fail') {
      say.dataset.k = 'miss';
      say.textContent = `Round ${this.round + 1} of ${N}: over budget by ${Math.round(e - rc.budget)} N. The load stays down.`;
    } else { say.dataset.k = ''; say.textContent = ''; }
    this.requestUiUpdate?.();
    this.paint();
  }

  // ---- drawing
  canvasCtx(cv) {
    // the rig is drawn in a 680 x 520 design box; the wide desktop board shows more yard at the
    // sides (design width from the board shape), the phone board crops sky and floor (CROP_T, CROP_B)
    const el = cv.parentElement, port = !!this.root?.classList.contains('sim-dom-root--portrait');
    const w = Math.max(160, Math.round(el?.clientWidth || 340));
    const ct = port ? CROP_T : 0, vh = FH - ct - (port ? CROP_B : 0);
    const h = Math.max(120, Math.round(el?.clientHeight || (w * vh) / FW));
    let s = h / vh, fw = w / s;
    if (fw < FW) { s = w / FW; fw = FW; }
    const fh = h / s;
    cv.width = w * DPR; cv.height = h * DPR;
    const ctx = cv.getContext('2d');
    ctx.setTransform(DPR * s, 0, 0, DPR * s, 0, 0);
    ctx.clearRect(0, 0, fw, fh);
    this._ox = (fw - FW) / 2; this._oy = -ct + Math.max(0, (fh - vh) / 2); this._ct = ct;
    return ctx;
  }

  _loadDrop(kind) {   // hang point to the load's bottom, measured once from the kit drawing
    this._drops = this._drops || {};
    if (this._drops[kind] == null) {
      const cv = document.createElement('canvas'); cv.width = 4; cv.height = 4;
      const b = drawLoad(cv.getContext('2d'), this.colors, { x: 0, y: 0, kind, w: 84 });
      const box = b?.box ?? b;
      this._drops[kind] = box ? box.y0 + box.h : 100;
    }
    return this._drops[kind];
  }

  paint() {
    const cv = this.root?.querySelector('.board canvas');
    if (!cv) return;
    this.colors = this.colors || loadColors(this.root);
    const c = this.colors, ctx = this.canvasCtx(cv), cfg = this.cfg;
    drawBackdrop(ctx, c, 'plain', { setting: 'field' });
    drawFloor(ctx, c, GY + this._oy, { setting: 'field' });
    ctx.save(); ctx.translate(this._ox, this._oy);
    this._paintRig(ctx, c, cfg);
    ctx.restore();
    // the attempt's verdict, short, in the calm sky top-left (the DOM line under the buttons is for screen readers)
    if (this.result && !this._run) {
      const e = Math.round(this.effort() ?? 0), ok = this.result === 'pass';
      const txt = ok ? (this.allWon ? 'All three lifted' : 'Within budget') : `Over by ${e - cfg.budget} N`;
      pill(ctx, c, txt, 22, 36, { size: 30, display: true, align: 'left', bg: mix(c.raised, ok ? c.good : c.bad, 0.4) });
    }
  }

  _paintRig(ctx, c, cfg) {
    const r3 = !!cfg.drums, sc = r3 ? PX_CM3 : scOf(this.R, this.r);
    const wheelCm = r3 ? WIDE : this.R, axleCm = r3 ? NARROW : this.r;
    const Rp = wheelCm * sc, rp = axleCm * sc;
    const handleCm = r3 ? (this.pick === 'narrow' ? NARROW : this.pick === 'wide' ? WIDE : null) : this.R;
    const Hp = handleCm == null ? null : handleCm * sc;

    // state from the round alone: rest, a run in flight, or the attempt's end
    const run = this._run && this._run.round === this.round ? this._run : null, p = run ? this._prog() : 1;
    const kind = run ? run.kind : this.result;
    let ha = REST, rise = 0, shake = 0;
    if (kind === 'pass') { const e = run ? ease(p) : 1; ha = REST - sweepOf(Hp ?? 1) * e; rise = RISE * e; }
    else if (kind === 'fail' && run) { ha = REST - 6 * Math.sin(Math.PI * p); shake = 2.5 * Math.sin(p * 46) * (1 - p); }

    // stone pier under the stand, so the axle height stays fixed for every wheel size
    const standY = AXLE_Y + Rp + 40;
    this._pier(ctx, c, WX, standY, Math.max(110, Rp * 1.5 + 30));

    const ang = ha + 45;
    const hy0 = GY - this._loadDrop(cfg.kind), hy = Math.max(hy0 - rise, Math.min(hy0, AXLE_Y + rp + 70));   // a lifted load stops below the drum
    const w = drawWinch(ctx, c, {
      x: WX, groundY: standY, wheelR: Rp, axleR: rp, angle: ang + shake * 0.4,
      drums: [{ r: rp }], handleOn: r3 ? (this.pick === 'wide' ? 1 : 0) : 1,
      ropeLen: hy - AXLE_Y, hilite: null,
    });
    // round 3: the handle on the narrow drum (the kit puts it on the wheel only)
    let grip = null;
    if (Hp != null) {
      const a = (ha * Math.PI) / 180;
      const hx = WX + Math.cos(a) * Hp, hyy = AXLE_Y + Math.sin(a) * Hp;
      if (r3 && this.pick === 'narrow') this._handle(ctx, c, hx, hyy);
      grip = { x: hx, y: hyy - 13 };
    }
    // round 3 before the pick: the two places a handle can go
    if (r3 && !this.pick) {
      const a = (REST * Math.PI) / 180;
      for (const hr of [WIDE * sc, NARROW * sc]) this._ghost(ctx, c, WX + Math.cos(a) * hr, AXLE_Y + Math.sin(a) * hr - 13);
    }
    const lb = drawLoad(ctx, c, { x: w.ropes[0].x + shake, y: hy, kind: cfg.kind, w: 84 });
    const box = lb?.box ?? lb;

    // radius tags: R along the wheel (up-right), r along the drum to the rope
    const blue = toneCol(c, TONES.rim), pink = toneCol(c, TONES.column);
    const tag = (x0, y0, x1, y1, col) => {
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = darken(col, 0.4); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
    };
    const ra = (-50 * Math.PI) / 180;
    tag(WX, AXLE_Y, WX + Math.cos(ra) * Rp, AXLE_Y + Math.sin(ra) * Rp, blue);
    tag(WX, AXLE_Y, WX + rp, AXLE_Y, pink);
    const Rlab = r3 ? `wide ${WIDE} cm` : `R = ${this.R} cm`, rlab = r3 ? `narrow ${NARROW} cm` : `r = ${this.r} cm`;
    // R and r tags in the calm sky top-right, off the wheel, each with a leader to the middle of its radius line
    const right = FW + this._ox - 10, ty = 34 + this._ct;
    const lead = (x0, y0, x1, y1, col) => {
      ctx.save(); ctx.lineCap = 'round'; ctx.setLineDash([2, 7]);
      ctx.strokeStyle = darken(col, 0.35); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.restore();
      ctx.beginPath(); ctx.arc(x1, y1, 5, 0, Math.PI * 2); ctx.fillStyle = darken(col, 0.35); ctx.fill();
    };
    const ts = this._ox > 20 ? 32 : 26;
    const tw = (t) => { ctx.save(); ctx.font = `800 ${ts}px ${c.fontBody}`; const v = ctx.measureText(t).width + 32; ctx.restore(); return v; };
    const Rw = tw(Rlab), rw = tw(rlab);
    lead(right - Rw - 4, ty, WX + Math.cos(ra) * Rp * 0.6, AXLE_Y + Math.sin(ra) * Rp * 0.6, blue);
    lead(right - rw - 4, ty + ts * 1.9, WX + rp * 0.5, AXLE_Y, pink);
    pill(ctx, c, Rlab, right, ty, { size: ts, bg: blue, align: 'right' });
    pill(ctx, c, rlab, right, ty + ts * 1.9, { size: ts, bg: pink, align: 'right' });
    if (box) pill(ctx, c, `${cfg.load} N`, w.ropes[0].x + shake, box.y0 + box.h * 0.62, { size: this._ox > 20 ? 32 : 26, display: true });

    // the worker, hands on the handle (one pose per handle radius; only the arms follow the handle)
    const mood = kind === 'pass' && !run ? 'happy' : kind === 'fail' ? 'effort' : 'smile';
    const fx = this._standX(Hp ?? WIDE * sc) + shake;
    const hands = grip ? [{ x: grip.x + shake, y: grip.y + 7 }, { x: grip.x + shake, y: grip.y - 8 }] : undefined;
    const spec = figureFor(this, { role: 'worker', x: fx, y: GY, height: 300, facing: 1, mood, pose: grip ? 'pull' : 'stand', autoReach: false, hands });
    this._sk = drawFigure(ctx, c, spec, spec.look);
  }

  /** Where the worker stands for a handle on radius Hp: the nearest stand-off (from the stroke's top grip) at which both
   * hands reach the grip at both ends of the stroke. Pure solve, cached per Hp, so the legs never move during a turn. */
  _standX(Hp) {
    this._stand = this._stand || new Map();
    if (this._stand.has(Hp)) return this._stand.get(Hp);
    const at = (deg) => { const a = (deg * Math.PI) / 180; return { x: WX + Math.cos(a) * Hp, y: AXLE_Y + Math.sin(a) * Hp - 13 }; };
    const g0 = at(REST), g1 = at(REST - sweepOf(Hp));
    let best = g0.x - 100, bestMiss = Infinity;
    for (let d = 40; d <= 200; d += 4) {
      let miss = 0;
      for (const g of [g0, g1]) {
        const spec = figureFor(this, { role: 'worker', x: g0.x - d, y: GY, height: 300, facing: 1, pose: 'pull', autoReach: false,
          hands: [{ x: g.x, y: g.y + 7 }, { x: g.x, y: g.y - 8 }] });
        for (const w of solveFigure(spec).warnings || []) miss += Math.max(1, w.over || 0);
      }
      if (miss < bestMiss) { bestMiss = miss; best = g0.x - d; }
      if (miss === 0) break;
    }
    this._stand.set(Hp, best);
    return best;
  }

  _pier(ctx, c, x, top, w) {
    const st = concreteCol(c), h = GY - top + 6, x0 = x - w / 2;
    if (h < 8) return;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x0, top, w, h, 8); ctx.fillStyle = st; ctx.fill();
    ctx.beginPath(); ctx.roundRect(x0 + w * 0.62, top, w * 0.38, h, [0, 8, 8, 0]); ctx.fillStyle = darken(st, 0.12); ctx.fill();
    ctx.strokeStyle = darken(st, 0.28); ctx.lineWidth = 2.5;
    for (let y = top + 22, row = 0; y < GY - 4; y += 22, row++) {
      ctx.beginPath(); ctx.moveTo(x0 + 3, y); ctx.lineTo(x0 + w - 3, y); ctx.stroke();
      for (let xx = x0 + (row % 2 ? 22 : 44); xx < x0 + w - 8; xx += 44) { ctx.beginPath(); ctx.moveTo(xx, y - 22); ctx.lineTo(xx, y); ctx.stroke(); }
    }
    ctx.beginPath(); ctx.roundRect(x0 + 4, top + 3, w - 8, 6, 3); ctx.fillStyle = alpha(lighten(st, 0.45), 0.9); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x0, top, w, h, 8); ctx.strokeStyle = darken(st, 0.45); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }

  _handle(ctx, c, x, y) {
    const wood = woodCol(c), steel = steelCol(c);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fillStyle = darken(steel, 0.1); ctx.fill();
    ctx.strokeStyle = darken(steel, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(x - 9, y - 30, 18, 34, 9); ctx.fillStyle = wood; ctx.fill();
    ctx.beginPath(); ctx.roundRect(x + 1, y - 30, 8, 34, [0, 9, 9, 0]); ctx.fillStyle = darken(wood, 0.14); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x - 6, y - 26, 4, 22, 2); ctx.fillStyle = alpha(lighten(wood, 0.4), 0.9); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x - 9, y - 30, 18, 34, 9); ctx.strokeStyle = darken(wood, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }

  _ghost(ctx, c, x, y) {
    const col = toneCol(c, TONES.effort);
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fillStyle = alpha(mix(col, c.bgDeep, 0.2), 0.35); ctx.fill();
    ctx.setLineDash([7, 6]); ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
  }

  refreshTheme() { if (this.root?.querySelector('.board canvas')) { this.colors = loadColors(this.root); this.paint(); } }

  resetChallenge() {
    super.resetChallenge?.();
    this._reset();
    this.ui();
  }

  checkObjective() { return this.allWon && this.won.filter(Boolean).length === N ? { ok: true } : null; }
}
