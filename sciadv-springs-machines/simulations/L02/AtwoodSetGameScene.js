/**
 * AtwoodSetGameScene - L02 mini-game "the lift chain" (three rounds, no timer).
 * Three threads in series hang from the ceiling beam of a lift car, a bob under each.
 * Each thread pulls (mass below it) x (9.8 + a); a thread whose pull passes its rating turns red at once,
 * and snaps when the lift runs. The order of the bobs decides which thread that is.
 * Board = GameBoard (kit GameFrame); hero = a canvas inside it (MachineKit threads and bobs).
 */
import { GameBoard, mountGame, onTap, finishGame } from 'simulations/base/kit/GameFrame.js';
import { loadColors, pill, rr, lighten, darken, mix, alpha } from 'simulations/base/kit/SimLook.js';
import { drawThread, drawBob, drawStand, steelCol, toneCol } from '../shared/MachineKit.js';
import { drawPulley } from 'simulations/base/kit/SimProps.js';

const G = 9.8, MINUS = '\u2212', SQ = '\u00b2';
const FH = 520, DPR = 2;
const BEAM_Y = 96, TL = 34, FLOOR = 500, PR = 24, RUN_S = 1.4, SNAP_AT = 0.25;
const BOB_W = { 1: 62, 2: 72, 3: 80 };
const NAMES = ['top', 'middle', 'bottom'];
const ROUNDS = [
  { rating: [60, 45, 25], a: 0, lockA: true },
  { rating: [75, 40, 30], a: 2, needA: true, pre: [2, 1, 3] },
  { rating: [75, 55, 23.6], a: 2, lockA: true, exact: true },
];
const N = ROUNDS.length;
const r1 = (v) => Math.round(v * 10) / 10;
const fmt = (v) => `${r1(v)} N`;

const CSS = `
.lc { gap: 8px; }
.lc .gm-head h2 { margin: 0; font-size: 30px; line-height: 1.15; }
.lc .kicker { display: none; }
.lc .play { display: flex; gap: 14px; align-items: stretch; flex: 1 1 auto; min-height: 0; }
.lc .board { position: relative; flex: 0 0 64%; height: 100%; border-radius: var(--sim-radius-md, 12px); overflow: hidden;
  border: 3px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent); }
.lc .board canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.lc .panel { flex: 1 1 auto; display: flex; flex-direction: column; gap: 8px; min-width: 0; padding-top: 2px; }
.lc .gm-head { padding-right: 78px; }
.lc .round { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-weight: 800; font-size: 26px; line-height: 1.2; }
.lc .dots { display: flex; gap: 6px; }
.lc .dot { width: 18px; height: 18px; border-radius: 50%; border: 2px solid var(--sim-stroke); background: var(--sim-bg-surface); }
.lc .dot[data-on="1"] { background: var(--sim-good); border-color: var(--sim-good); }
.lc .row { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
.lc .row .lab { font-size: 26px; font-weight: 800; }
.lc .row .lab { display: none; }
.lc .bob { flex: 1 1 0; min-width: 0; min-height: 54px; padding: 0 8px; font-family: var(--sim-font-display); font-size: 26px; font-weight: 700; }
.lc .bob[aria-pressed="true"] { opacity: 0.45; }
.lc .clear { min-height: 54px; padding: 0 10px; font-size: 26px; font-weight: 800; }
.lc .dial .btn { min-width: 54px; min-height: 54px; padding: 0; font-size: 30px; font-weight: 800; }
.lc .dial .val { min-width: 96px; text-align: center; font-family: var(--sim-font-display); font-size: 28px; font-weight: 700; }
.lc .lift { min-height: 54px; padding: 0 20px; font-size: 28px; font-weight: 800; }
.lc .dial .lift { padding: 0 20px; }
.lc .again, .lc .next { display: none; min-height: 54px; padding: 0 18px; font-weight: 800; font-size: 26px; }
.lc .again[data-on="1"], .lc .next[data-on="1"] { display: inline-flex; align-items: center; }
.lc .say { margin: 0; flex: 1 1 100%; font-size: 26px; line-height: 1.22; font-weight: 800; }
.lc .say[data-k="good"] { color: var(--sim-good); }
.lc .say[data-k="miss"] { color: var(--sim-bad); }
.sim-dom-root--portrait .lc .play { flex-direction: column-reverse; gap: 10px; }
.sim-dom-root--portrait .lc .board { flex: 0 0 auto; width: 100%; height: auto; aspect-ratio: 680 / 520; }
.sim-dom-root--portrait .lc .panel { gap: 10px; }
.sim-dom-root--portrait .lc .gm-head h2 { font-size: 21px; }
.sim-dom-root--portrait .lc .gm-head { padding-right: 0; }
.sim-dom-root--portrait .lc .round { font-size: 15px; gap: 6px 12px; }
.sim-dom-root--portrait .lc .dot { width: 14px; height: 14px; }
.sim-dom-root--portrait .lc .row .lab { display: none; }
.sim-dom-root--portrait .lc .bob { flex: 1 1 0; min-width: 0; min-height: 48px; padding: 0 4px; font-size: 20px; }
.sim-dom-root--portrait .lc .panel { padding-top: 0; }
.sim-dom-root--portrait .lc .gm-head h2 { line-height: 1.2; }
.sim-dom-root--portrait .lc .clear { min-height: 48px; padding: 0 14px; font-size: 16px; }
.sim-dom-root--portrait .lc .dial .btn { min-width: 48px; min-height: 48px; font-size: 24px; }
.sim-dom-root--portrait .lc .dial .val { min-width: 74px; font-size: 19px; }
.sim-dom-root--portrait .lc .lift { flex: 1 1 auto; justify-content: center; min-height: 48px; padding: 0 22px; font-size: 19px; }
.sim-dom-root--portrait .lc .again, .sim-dom-root--portrait .lc .next { min-height: 48px; font-size: 17px; }
.sim-dom-root--portrait .lc .say { font-size: 16px; line-height: 1.35; flex: 1 1 180px; }
`;

export class AtwoodSetGameScene extends GameBoard {
  static HEIGHT = 405;
  static ARIA_LABEL = 'A three-round lift game. Three threads hang in series from the ceiling of a lift, one bob under each. '
    + 'Tap the 1 kg, 2 kg and 3 kg bobs to hang them, top first. Each thread pulls the mass below it times 9.8 plus the lift acceleration, '
    + 'shown as a bar against the thread rating; a thread over its rating turns red. Press Lift: a red thread snaps. '
    + 'Round 2 lifts at 2 metres per second squared; in round 3 the bottom thread must pull exactly 23.6 N.';
  static OBJECTIVE = { prompt: { en: 'Hang the three bobs so no thread breaks in all three rounds, and in the last round so the bottom thread pulls exactly its rating.' } };

  constructor(container, config) {
    super(container, config);
    this._reset();
  }

  _reset() {
    this.round = 0;
    this.order = [];
    this.acc = 0;
    this.result = null;        // null | { kind: 'pass' | 'break' | 'inexact', broke: [i...] }
    this.won = [];
    this.allWon = false;
    this._go = null;
  }

  async setup() {
    await super.setup();
    mountGame(this, {
      check: false,
      css: CSS,
      onResize: () => this.paint(),
      html: `<div class="gm lc">
        <div class="play">
          <div class="board"><canvas aria-hidden="true"></canvas></div>
          <div class="panel">
            <div class="gm-head"><p class="kicker">Lift chain</p><h2>Hang the bobs</h2></div>
            <div class="round"><span class="rtxt" aria-live="polite"></span><span class="dots">${ROUNDS.map(() => '<span class="dot"></span>').join('')}</span></div>
            <div class="row rack"><span class="lab">Hang:</span>
              ${[1, 2, 3].map((m) => `<button type="button" class="tap btn bob" data-m="${m}" aria-pressed="false">${m} kg</button>`).join('')}
              <button type="button" class="tap btn clear">Clear</button></div>
            <div class="row dial"><span class="lab">Lift a:</span>
              <button type="button" class="tap btn am" aria-label="Less lift acceleration">${MINUS}</button><span class="val av" aria-live="polite"></span>
              <button type="button" class="tap btn ap" aria-label="More lift acceleration">+</button>
              <button type="button" class="tap btn lift">Lift</button></div>
            <div class="row acts"><button type="button" class="tap btn again">Try again</button><button type="button" class="tap btn next">Next round</button>
              <p class="say" aria-live="polite"></p></div>
          </div>
        </div>
      </div>`,
    });
    const q = (s) => this.root?.querySelector(s);
    if (!q('.lift')) return;
    this.root.querySelectorAll('.bob').forEach((el) => onTap(el, () => this.hang(Number(el.dataset.m))));
    onTap(q('.clear'), () => this.clear());
    onTap(q('.am'), () => this.nudge(-0.5));
    onTap(q('.ap'), () => this.nudge(0.5));
    onTap(q('.lift'), () => this.lift());
    onTap(q('.again'), () => this.again());
    onTap(q('.next'), () => this.nextRound());
    this.acc = this.cfg.lockA ? this.cfg.a : 0;
    this.ui();
  }

  // ---- the model
  get cfg() { return ROUNDS[this.round]; }
  /** Pull in each thread (N), null for a thread with no bob under it yet. */
  pulls(order = this.order, a = this.acc) {
    return [0, 1, 2].map((i) => (order.length > i ? order.slice(i).reduce((s, m) => s + m, 0) * (G + a) : null));
  }
  over(order = this.order, a = this.acc) {
    const p = this.pulls(order, a);
    return p.map((v, i) => v != null && r1(v) > this.cfg.rating[i] + 1e-9);
  }
  canLift() { return this.order.length === 3 && !this._go && !this.result && (!this.cfg.needA || this.acc === this.cfg.a); }
  busy() { return !!this._go; }
  testState() { return { round: this.round, order: this.order.join(''), a: this.acc, pulls: this.pulls().map((v) => (v == null ? '-' : r1(v))).join('/'), red: this.over().map(Number).join(''), result: this.result?.kind ?? '', won: this.won.filter(Boolean).length }; }

  // ---- input
  _locked() { return !!this._go || !!this.result; }
  hang(m) {
    if (this._locked() || this.order.includes(m) || this.order.length >= 3) return;
    this.order = [...this.order, m];
    this.ui();
  }
  clear() { if (this._locked()) return; this.order = []; this.ui(); }
  nudge(d) {
    if (this._locked() || this.cfg.lockA) return;
    const v = Math.max(0, Math.min(2, this.acc + d));
    if (v === this.acc) return;
    this.acc = v;
    this.ui();
  }
  lift() {
    if (!this.canLift()) return;
    const red = this.over(), broke = red.map((b, i) => (b ? i : -1)).filter((i) => i >= 0);
    let kind = 'pass';
    if (broke.length) kind = 'break';
    else if (this.cfg.exact && Math.abs(this.pulls()[2] - this.cfg.rating[2]) > 0.05) kind = 'inexact';
    this._go = { kind, broke, round: this.round, t0: performance.now() };
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { this._finish(); return; }
    this.ui();
    this._spin();
  }
  _prog() { return this._go ? Math.min(1, (performance.now() - this._go.t0) / 1000 / RUN_S) : 1; }
  _spin() {
    if (!this._go) return;
    if (this._prog() >= 1) { this._finish(); return; }
    this.paint();
    requestAnimationFrame(() => this._spin());
  }
  _finish() {
    const go = this._go;
    this._go = null;
    if (!go || go.round !== this.round) { this.ui(); return; }
    this.result = { kind: go.kind, broke: go.broke };
    if (go.kind === 'pass') {
      this.won[this.round] = true;
      if (this.round === N - 1) {
        this.allWon = true;
        finishGame(this);
        this.quill?.perform?.('hop');
      }
    }
    this.ui();
  }
  again() { if (this._go) return; this.result = null; this.ui(); }
  nextRound() {
    if (this._go || this.result?.kind !== 'pass' || this.round >= N - 1) return;
    this.round += 1;
    this.order = [...(this.cfg.pre ?? [])];
    this.acc = this.cfg.lockA ? this.cfg.a : 0;
    this.result = null;
    this.ui();
  }

  // ---- DOM
  ui() {
    const q = (s) => this.root?.querySelector(s);
    if (!q('.lift')) return;
    const rc = this.cfg, lock = this._locked();
    q('.rtxt').textContent = `Round ${this.round + 1} of ${N}` + (rc.needA ? `: lift at 2 m/s${SQ}` : rc.exact ? ': bottom thread exactly 23.6 N' : ': lift at rest');
    this.root.querySelectorAll('.dot').forEach((d, i) => { d.dataset.on = this.won[i] ? '1' : '0'; });
    this.root.querySelectorAll('.bob').forEach((b) => {
      const used = this.order.includes(Number(b.dataset.m));
      b.setAttribute('aria-pressed', String(used)); b.disabled = lock || used;
    });
    q('.clear').disabled = lock || !this.order.length;
    q('.av').textContent = `${this.acc} m/s${SQ}`;
    q('.am').disabled = lock || rc.lockA || this.acc <= 0;
    q('.ap').disabled = lock || rc.lockA || this.acc >= 2;
    q('.lift').disabled = !this.canLift();
    q('.again').dataset.on = this.result && this.result.kind !== 'pass' ? '1' : '0';
    q('.next').dataset.on = this.result?.kind === 'pass' && this.round < N - 1 ? '1' : '0';
    const say = q('.say'), p = this.pulls();
    say.dataset.k = '';
    if (this.result?.kind === 'pass') {
      say.dataset.k = 'good';
      say.textContent = this.allWon ? 'Round 3 of 3: the bottom thread pulls exactly 23.6 N. All three rounds cleared.' : `Round ${this.round + 1} of ${N}: no thread broke.`;
    } else if (this.result?.kind === 'break') {
      say.dataset.k = 'miss';
      const b = this.result.broke;
      say.textContent = b.length === 1 ? `The ${NAMES[b[0]]} thread broke at ${fmt(p[b[0]])}.`
        : `The ${b.map((i) => NAMES[i]).join(' and ')} threads broke (${b.map((i) => fmt(p[i])).join(', ')}).`;
    } else if (this.result?.kind === 'inexact') {
      say.dataset.k = 'miss';
      say.textContent = `No thread broke, but the bottom thread pulls ${fmt(p[2])}, not exactly 23.6 N.`;
    } else if (this.order.length < 3) {
      say.textContent = 'Tap a bob to hang it in the next thread, top first.';
    } else if (rc.needA && this.acc !== rc.a) {
      say.textContent = `Set the lift to 2 m/s${SQ}, then Lift.`;
    } else say.textContent = 'Ready: press Lift.';
    this.requestUiUpdate?.();
    this.paint();
  }

  // ---- drawing
  canvasCtx(cv) {
    // design height is fixed (520); the design width follows the board's own shape,
    // so the wide desktop board and the 680 x 520 phone board draw the same rig
    const el = cv.parentElement;
    const w = Math.max(160, Math.round(el?.clientWidth || 340));
    const h = Math.max(120, Math.round(el?.clientHeight || (w * FH) / 680));
    const fw = this.fw = Math.max(640, Math.min(1000, Math.round((FH * w) / h)));
    this.cx = fw < 800 ? 196 : 300;          // the chain hangs from the pulley's right side
    this.barX = this.cx + 92;
    cv.width = w * DPR; cv.height = h * DPR;
    const ctx = cv.getContext('2d');
    ctx.setTransform((DPR * w) / fw, 0, 0, (DPR * h) / FH, 0, 0);
    ctx.clearRect(0, 0, fw, FH);
    return ctx;
  }

  paint() {
    const cv = this.root?.querySelector('.board canvas');
    if (!cv) return;
    this.colors = this.colors || loadColors(this.root);
    const c = this.colors, ctx = this.canvasCtx(cv), cfg = this.cfg;
    const go = this._go && this._go.round === this.round ? this._go : null;
    const p = go ? this._prog() : (this.result ? 1 : 0);
    const kind = go ? go.kind : this.result?.kind ?? null;
    const broke = go ? go.broke : this.result?.broke ?? [];
    const rise = kind ? 150 * p * p : 0;
    this._car(ctx, c, rise);
    this._rig(ctx, c, this.over()[0]);

    const pulls = this.pulls(), red = this.over();
    const snapK = kind === 'break' ? (go ? Math.max(0, (p - SNAP_AT) / (1 - SNAP_AT)) : 1) : 0;
    const cut = broke.length ? broke[0] : 3;
    // the chain: thread i, then bob i under it; everything from a snapped thread down falls
    let y = BEAM_Y;
    const bobs = [];
    let snapAt = null;
    const tops = [];
    for (let i = 0; i < 3; i++) {
      const m = this.order[i], fall = i >= cut ? snapK : 0;
      const yTop = y, yBot = y + TL;
      tops[i] = yTop;
      if (m == null) {
        // the next place to fill: a ghost thread and a ghost bob, then fainter ghosts below
        this._ghost(ctx, c, yTop, 0.42, true);
        y = yTop + TL + this._bobH(2);
        bobs.push({ top: yBot, bottom: y, empty: true });
        for (let j = i + 1; j < 3; j++) { tops[j] = y; this._ghost(ctx, c, y, 0.22, false); y += TL + this._bobH(2); }
        break;
      }
      const drop = this._drop(i, cut, fall);
      if (i === cut && snapK > 0) {
        drawThread(ctx, c, { x0: this.cx, y0: yTop, x1: this.cx, y1: yTop + TL * 0.42, w: 3.5, lit: toneCol(c, 6) });
        this._fray(ctx, c, this.cx, yTop + TL * 0.42, -1);
        drawThread(ctx, c, { x0: this.cx, y0: yTop + TL * 0.58 + drop, x1: this.cx, y1: yBot + drop, w: 3.5, lit: toneCol(c, 6) });
        this._fray(ctx, c, this.cx, yTop + TL * 0.58 + drop, 1);
        snapAt = yTop + TL * 0.58 + drop + 4;
      } else {
        drawThread(ctx, c, { x0: this.cx, y0: yTop + (i > cut ? drop : 0), x1: this.cx, y1: yBot + drop, w: 3.5, lit: red[i] ? toneCol(c, 6) : undefined });
      }
      // the mass on the bob's own body (a side pill would sit on the tie-off thread)
      const b = drawBob(ctx, c, { x: this.cx, top: yBot + drop, mass: m, w: BOB_W[m], metal: 'iron', label: `${m} kg`, labelSize: 26 });
      bobs.push({ top: yBot, bottom: b.bottom - drop });
      y = b.bottom - drop;
    }
    // a bar card beside each thread with a bob under it
    for (let i = 0; i < 3; i++) {
      const ym = (tops[i] ?? BEAM_Y) + TL / 2;
      this._bar(ctx, c, i, ym, pulls[i], cfg.rating[i], red[i], cfg.exact && i === 2, kind === 'break' && broke.includes(i) && snapK > 0);
    }
    if (snapAt != null) pill(ctx, c, 'snap', this.cx - 18, snapAt, { size: 26, align: 'right', bg: toneCol(c, 6) });
    if (this.acc > 0) {
      const col = toneCol(c, 1);
      pill(ctx, c, `a = ${this.acc} m/s${SQ}`, this.fw - 48, FLOOR - 36, { size: 28, align: 'right', bg: mix(c.raised, col, 0.3) });
      this._upArrow(ctx, c, this.fw - 48 - 222, FLOOR - 36, col);
    }
    if (kind === 'pass' && !go) pill(ctx, c, 'no thread broke', (this.barX + this.fw) / 2, FLOOR - 96, { size: 26, align: 'center', bg: mix(c.raised, c.good, 0.35) });
  }

  /** A bob's drawn height (eye to base), measured once from the kit drawing. */
  _bobH(m) {
    this._bh = this._bh || {};
    if (this._bh[m] == null) {
      const cv = document.createElement('canvas'); cv.width = 4; cv.height = 4;
      const b = drawBob(cv.getContext('2d'), this.colors, { x: 0, top: 0, mass: m, w: BOB_W[m], metal: 'iron' });
      this._bh[m] = b?.bottom ?? BOB_W[m] * 1.3;
    }
    return this._bh[m];
  }

  // where the chain below a snapped thread has fallen to (px), by snap progress: down to the car floor
  _drop(i, cut, k) {
    if (i < cut || k <= 0) return 0;
    let bottom = BEAM_Y;
    for (let j = 0; j < 3; j++) bottom += TL + this._bobH(this.order[j]);
    return Math.max(8, FLOOR - bottom - 2) * Math.min(1, k * k * 1.6);
  }

  // a faded thread and a faded 2 kg bob: where the next bob will hang
  _ghost(ctx, c, y, a, ask) {
    ctx.save(); ctx.globalAlpha = a;
    drawThread(ctx, c, { x0: this.cx, y0: y, x1: this.cx, y1: y + TL, w: 3.5 });
    const b = drawBob(ctx, c, { x: this.cx, top: y + TL, mass: 2, w: BOB_W[2], metal: 'iron' });
    ctx.restore();
    if (ask) pill(ctx, c, '?', this.cx, b.centre.y, { size: 30, display: true, align: 'center', bg: c.raised });
  }

  _fray(ctx, c, x, y, dir) {
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = toneCol(c, 6); ctx.lineWidth = 3;
    for (const dx of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx, y + dir * 9); ctx.stroke(); }
    ctx.restore();
  }

  _upArrow(ctx, c, x, y, col) {
    ctx.save();
    ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x + 14, y - 4); ctx.lineTo(x + 5, y - 4); ctx.lineTo(x + 5, y + 18);
    ctx.lineTo(x - 5, y + 18); ctx.lineTo(x - 5, y - 4); ctx.lineTo(x - 14, y - 4); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = darken(col, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }

  // the bar beside thread i: its pull against its rating
  _bar(ctx, c, i, ym, v, rating, isRed, exact, snapped) {
    const x = this.barX, w = Math.min(this.fw - this.barX - 46, 480), h = 54, y = ym - h / 2;
    const card = c.raised, ghost = v == null;
    ctx.save();
    if (ghost) ctx.globalAlpha = 0.55;
    rr(ctx, x, y + 4, w, h, 12); ctx.fillStyle = darken(card, 0.16); ctx.fill();
    rr(ctx, x, y, w, h, 12); ctx.fillStyle = card; ctx.fill();
    ctx.strokeStyle = isRed ? toneCol(c, 6) : darken(card, 0.25); ctx.lineWidth = isRed ? 3.5 : 2; ctx.stroke();
    // leader to the thread
    ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = alpha(c.label, 0.4); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(this.cx + 10, ym); ctx.lineTo(x - 4, ym); ctx.stroke(); ctx.restore();
    // value
    ctx.save();
    ctx.font = `700 ${this.fw < 800 ? 30 : 34}px ${c.fontDisplay}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillStyle = isRed ? toneCol(c, 6) : c.label;
    ctx.fillText(ghost ? '? N' : fmt(v), x + 12, ym + 1);
    // the bar: full scale = 1.4 x rating, the rating as a thick mark
    const big = this.fw >= 800, bx = x + (big ? 146 : 132), bw = w - (big ? 146 + 120 : 132 + 108), bh = 20, by = ym - bh / 2, full = rating * 1.4;
    rr(ctx, bx, by, bw, bh, 9); ctx.fillStyle = mix(c.bgSurface, c.label, 0.12); ctx.fill();
    if (!ghost) {
      const fw = Math.max(bh, Math.min(1, v / full) * bw);
      rr(ctx, bx, by, fw, bh, 9); ctx.fillStyle = isRed ? toneCol(c, 6) : toneCol(c, 5); ctx.fill();
    }
    const mx = bx + (rating / full) * bw;
    ctx.fillStyle = c.label; rr(ctx, mx - 3, by - 7, 6, bh + 14, 3); ctx.fill();
    // rating
    ctx.font = `800 ${this.fw < 800 ? 26 : 32}px ${c.fontBody}`; ctx.fillStyle = c.label; ctx.textAlign = 'left';
    ctx.fillText(exact ? `= ${rating} N` : `${rating} N`, bx + bw + 10, ym + 1);
    ctx.restore();
    ctx.restore();
  }

  // the lift car: steel walls with a shaft rail each side, a ceiling beam; marks slide down as it rises
  _car(ctx, c, rise) {
    const steel = steelCol(c), dark = mix(c.bgDeep, steel, 0.35);
    const FW = this.fw;
    ctx.fillStyle = dark; ctx.fillRect(0, 0, FW, FH);
    // shaft rails at the sides, with bracket marks that slide down
    for (const x0 of [0, FW - 26]) {
      ctx.fillStyle = darken(steel, 0.25); ctx.fillRect(x0, 0, 26, FH);
      ctx.fillStyle = lighten(steel, 0.1); ctx.fillRect(x0 + 10, 0, 6, FH);
      for (let k = -1; k < 6; k++) {
        const yy = ((k * 110 + rise) % 660 + 660) % 660 - 60;
        rr(ctx, x0 + 3, yy, 20, 16, 4); ctx.fillStyle = darken(steel, 0.5); ctx.fill();
      }
    }
    // car walls: panels, one cushion shade, a highlight edge
    const wall = mix(c.raised, steel, 0.35), x = 30, w = FW - 60, top = 36;
    // the hoist: two steel ropes from the shaft top down to a crosshead on the car roof
    const hx = x + w * 0.62;
    for (const dx of [-12, 12]) {
      ctx.fillStyle = darken(steel, 0.45); ctx.fillRect(hx + dx - 3, 0, 6, top - 6);
      ctx.fillStyle = alpha(lighten(steel, 0.4), 0.8); ctx.fillRect(hx + dx - 1, 0, 2, top - 6);
    }
    rr(ctx, hx - 52, top - 12, 104, 16, 5); ctx.fillStyle = steel; ctx.fill();
    ctx.strokeStyle = darken(steel, 0.5); ctx.lineWidth = 2.5; ctx.stroke();
    rr(ctx, x, top, w, FH - top, 14); ctx.fillStyle = wall; ctx.fill();
    for (let k = 0; k < 4; k++) {
      const px = x + 12 + k * (w - 24) / 4;
      rr(ctx, px + 4, 96, (w - 24) / 4 - 8, FLOOR - 108, 10); ctx.fillStyle = mix(wall, c.bgSurface, 0.25); ctx.fill();
      rr(ctx, px + 4, 96, 8, FLOOR - 108, 4); ctx.fillStyle = alpha(lighten(wall, 0.35), 0.6); ctx.fill();
    }
    rr(ctx, x, top, w, FH - top, 14); ctx.strokeStyle = darken(wall, 0.4); ctx.lineWidth = 3; ctx.stroke();
    // floor
    rr(ctx, x, FLOOR, w, FH - FLOOR + 10, 6); ctx.fillStyle = darken(steel, 0.35); ctx.fill();
    for (let k = 0; k < Math.floor((w - 28) / 44); k++) { ctx.fillStyle = alpha(lighten(steel, 0.2), 0.5); ctx.fillRect(x + 14 + k * 44, FLOOR + 8, 26, 4); }
  }

  // the iron stand on the car floor; a pulley hangs from its arm, the top thread runs over it
  // from a cleat on the rod, so the chain hangs from the pulley's right side
  _rig(ctx, c, topRed) {
    const px = this.cx - PR, rodX = this.cx - (this.fw < 800 ? 132 : 190), armY = BEAM_Y - PR - 16;
    drawStand(ctx, c, { x: rodX, groundY: FLOOR, h: FLOOR - armY + 8, arm: px - rodX + 10, armY, baseW: 150 });
    const cleatY = BEAM_Y + 150, lit = topRed ? toneCol(c, 6) : undefined;
    drawThread(ctx, c, { x0: px - PR, y0: BEAM_Y, x1: rodX + 8, y1: cleatY, w: 3.5, lit });
    const st = steelCol(c);
    rr(ctx, rodX - 12, cleatY - 7, 24, 14, 5); ctx.fillStyle = st; ctx.fill();
    ctx.strokeStyle = darken(st, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
    drawPulley(ctx, c, px, BEAM_Y, PR);
    if (lit) { ctx.save(); ctx.beginPath(); ctx.arc(px, BEAM_Y, PR + 4, -Math.PI, 0); ctx.strokeStyle = lit; ctx.lineWidth = 4; ctx.stroke(); ctx.restore(); }
  }

  refreshTheme() { if (this.root?.querySelector('.board canvas')) { this.colors = loadColors(this.root); this.paint(); } }

  resetChallenge() {
    super.resetChallenge?.();
    this._reset();
    this.acc = this.cfg.lockA ? this.cfg.a : 0;
    this.ui();
  }

  checkObjective() { return this.allWon && this.won.filter(Boolean).length === N ? { ok: true } : null; }
}
