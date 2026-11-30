// FactoryRaceChallengeScene.js - L02 mini-game@1: 8-hour bacterial growth race within budget 5.
// Model: Budget = 5, Target = 1,000,000 cells in 8 h (480 min).
//   Starting cells: Tiny (1, cost 0) | Large (1,000, cost 3)
//   Tank warmth:    Cool 15 C (60-min, cost 0, x256) | Warm 37 C (20-min, cost 2, x16.8M)
//   Feed:           Plain water (cost 0, x1) | Sugar + simple nitrogen (cost 1) | Rich broth (cost 4)
// Unique win within budget 5: Tiny (0) + Warm (2) + Sugar+N (1) = Cost 3 (hits 1M at 6 h 40 min, 16.8M at 8 h).
// Warm + Rich = Cost 6 > 5 (over budget, blocked). Fair near miss: Large (3) + Cool (0) + Sugar+N (1) = Cost 4 -> 256,000 cells.
// Mount state: Tiny + Cool + Plain water (Cost 0 — never pre-selects the winner).
import { GameBoard, mountGame, onTap, finishGame } from 'simulations/base/kit/GameFrame.js';
import { loadColors, alpha, mix, lighten, darken, rr, font, clamp01, inkOn } from 'simulations/base/kit/SimLook.js';
import { burst, emitSolved } from 'simulations/base/kit/SimFind.js';
import { esc } from 'simulations/base/SimUi.js';
import { bioPalette, drawFermenterTank, drawBacterium } from '../shared/index.js';

const GOAL = 1_000_000;
const BUDGET = 5;
const SHIFT_MIN = 480;          // 8 simulated hours
const RUN_SECONDS = 5.6;        // smooth 8-hour shift animation (~4.67 s to 1M crossing)
const LOG_MAX = Math.log10(20_000_000);
const LOG_GOAL = Math.log10(GOAL);

const LAND_W = 912;
const LAND_H = 216;
const PORT_W = 540;
const PORT_H = 180;
const DPR = 2;

const STARTS = [
  { id: 'tiny', label: 'Tiny (1)', sub: 'Free', cells: 1, cost: 0 },
  { id: 'large', label: 'Large (1,000)', sub: 'Cost 3', cells: 1_000, cost: 3 },
];

const TEMPS = [
  { id: 'cool', label: 'Cool (15 \u00b0C)', sub: '60-min \u00b7 Free', doubling: 60, cost: 0 },
  { id: 'warm', label: 'Warm (37 \u00b0C)', sub: '20-min \u00b7 Cost 2', doubling: 20, cost: 2 },
];

const FEEDS = [
  { id: 'water', label: 'Plain water', sub: 'Free', grows: false, cost: 0 },
  { id: 'sugar', label: 'Sugar + N', sub: 'Cost 1', grows: true, cost: 1, aria: 'Sugar plus simple nitrogen, cost 1' },
  { id: 'rich', label: 'Rich broth', sub: 'Cost 4', grows: true, cost: 4 },
];

// Deterministic positions inside normalized unit circle for zoomed bacterial rods
const ROD_SLOTS = [
  { ux: 0.00, uy: 0.00, ang: -0.25, sz: 1.00 },
  { ux: -0.44, uy: -0.26, ang: 0.52, sz: 0.92 },
  { ux: 0.42, uy: 0.24, ang: -0.68, sz: 0.90 },
  { ux: 0.36, uy: -0.40, ang: 0.28, sz: 0.86 },
  { ux: -0.38, uy: 0.38, ang: -0.44, sz: 0.88 },
  { ux: -0.04, uy: -0.56, ang: 0.14, sz: 0.82 },
  { ux: 0.06, uy: 0.56, ang: -0.18, sz: 0.82 },
  { ux: -0.62, uy: 0.06, ang: 0.82, sz: 0.78 },
  { ux: 0.62, uy: -0.08, ang: -0.76, sz: 0.78 },
  { ux: -0.26, uy: -0.08, ang: -0.95, sz: 0.76 },
  { ux: 0.26, uy: 0.08, ang: 0.88, sz: 0.76 },
  { ux: -0.48, uy: -0.54, ang: 0.36, sz: 0.72 },
  { ux: 0.48, uy: 0.52, ang: -0.38, sz: 0.72 },
  { ux: -0.52, uy: 0.52, ang: 0.64, sz: 0.70 },
  { ux: 0.54, uy: -0.48, ang: -0.58, sz: 0.70 },
  { ux: -0.14, uy: 0.30, ang: 0.20, sz: 0.72 },
];

function fmtCount(n) {
  return Math.round(n).toLocaleString('en-US');
}

function fmtShort(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(Math.round(n));
}

function clockText(min) {
  const m = Math.round(min);
  const hrs = Math.floor(m / 60);
  const rem = m % 60;
  return `${hrs} h ${String(rem).padStart(2, '0')} m`;
}

function optionBtn(kind, opt) {
  const aria = opt.aria ? ` aria-label="${esc(opt.aria)}"` : '';
  return `<button type="button" class="tap btn fr-opt" data-kind="${kind}" data-id="${opt.id}" aria-pressed="false"${aria}>
    <b>${esc(opt.label)}</b><small>${esc(opt.sub)}</small></button>`;
}

const CSS = `
.fr { gap: 7px; padding: 8px 12px; }
.fr .gm-head { display: none; }
.fr .fr-stage { position: relative; width: 100%; flex: 0 0 auto; aspect-ratio: 912 / 216;
  border-radius: var(--sim-radius-md, 12px); overflow: hidden;
  border: 2.5px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: var(--sim-bg-surface); }
.fr .fr-stage canvas { display: block; width: 100%; height: 100%; pointer-events: none; }

.fr .fr-controls { display: grid; grid-template-columns: minmax(0, 0.90fr) minmax(0, 1.02fr) minmax(0, 1.28fr); gap: 8px; align-items: stretch; }
.fr .fr-group { display: flex; flex-direction: column; gap: 5px; padding: 6px 8px;
  border-radius: var(--sim-radius-md, 12px); border: var(--sim-border); background: var(--sim-bg-surface); min-width: 0; }
.fr .fr-glabel { margin: 0; font-size: 14px; font-weight: 800; color: var(--sim-label); line-height: 1.15; }
.fr .fr-opts { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 6px; }

.gm .fr-opt { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px;
  min-height: 46px; padding: 4px 6px; text-align: center; line-height: 1.15; }
.gm .fr-opt b { font-size: 14px; font-weight: 800; color: inherit; white-space: nowrap; }
.gm .fr-opt small { font-size: 14px; font-weight: 600; color: var(--sim-label-muted); white-space: nowrap; }
.gm .fr-opt[aria-pressed="true"] {
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  border-color: color-mix(in oklab, var(--sim-accent) 68%, var(--sim-label));
}
.gm .fr-opt[aria-pressed="true"] small {
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  opacity: 0.92;
}
.gm .fr-opt:disabled { opacity: 0.58; cursor: default; }

.fr .fr-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding: 5px 8px; border-radius: var(--sim-radius-md, 12px); border: var(--sim-border);
  background: var(--sim-bg-surface); min-height: 52px; }
.fr .fr-bar[data-state="win"] { border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface)); }
.fr .fr-bar[data-state="miss"] { border-color: var(--sim-warning, var(--sim-accent));
  background: color-mix(in oklab, var(--sim-warning, var(--sim-accent)) 14%, var(--sim-bg-surface)); }
.fr .fr-bar[data-state="over"] { border-color: var(--sim-error, var(--sim-bad));
  background: color-mix(in oklab, var(--sim-error, var(--sim-bad)) 14%, var(--sim-bg-surface)); }

.fr .fr-info { display: flex; align-items: center; gap: 8px; flex: 1 1 auto; min-width: 0; }
.fr .fr-budget { flex: 0 0 auto; padding: 5px 10px; border-radius: var(--sim-radius-pill, 999px);
  border: var(--sim-border); background: var(--sim-bg-cell, var(--sim-bg-deep)); color: var(--sim-label);
  font-family: var(--sim-font-display, var(--sim-font)); font-size: 15px; font-weight: 800;
  white-space: nowrap; font-variant-numeric: tabular-nums; }
.fr .fr-budget[data-over="1"] { background: var(--sim-bad); color: var(--sim-ink-on-bad, var(--sim-bg-deep));
  border-color: var(--sim-bad); }
.fr .fr-status { margin: 0; font-size: 14px; font-weight: 700; color: var(--sim-label); line-height: 1.25; }

.fr .fr-acts { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }
.gm .fr-acts .btn { min-height: 44px; padding: 0 13px; font-size: 15px; font-weight: 800; white-space: nowrap; }
.gm .fr-go { background: var(--sim-accent); color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)); }
.gm .fr-go[data-over="1"] { background: var(--sim-bg-cell, var(--sim-bg-deep)); color: var(--sim-label-muted);
  border-color: var(--sim-bad); }

.fr-shake { animation: fr-shake 0.42s ease; }
@keyframes fr-shake { 25% { transform: translateX(-4px); } 50% { transform: translateX(4px); } 75% { transform: translateX(-2px); } }
@media (prefers-reduced-motion: reduce) { .fr-shake { animation: none; } }

.sim-dom-root--portrait .fr { padding: 4px; gap: 4px; }
.sim-dom-root--portrait .fr .fr-stage { flex: 0 0 auto; aspect-ratio: 540 / 180; min-height: 108px; }
.sim-dom-root--portrait .fr .fr-controls { grid-template-columns: minmax(0, 1fr); gap: 4px; }
.sim-dom-root--portrait .fr .fr-group { padding: 4px 5px; gap: 3px; }
.sim-dom-root--portrait .gm .fr-opt { min-height: 44px; padding: 2px 3px; }
.sim-dom-root--portrait .gm .fr-opt b { font-size: 14px; white-space: normal; }
.sim-dom-root--portrait .gm .fr-opt small { font-size: 14px; white-space: normal; }
.sim-dom-root--portrait .fr .fr-bar { flex-direction: column; align-items: stretch; gap: 4px; padding: 5px; min-height: 0; }
.sim-dom-root--portrait .fr .fr-info { flex-wrap: nowrap; gap: 6px; }
.sim-dom-root--portrait .fr .fr-status { font-size: 14px; line-height: 1.15; }
.sim-dom-root--portrait .fr .fr-acts { width: 100%; }
.sim-dom-root--portrait .gm .fr-acts .btn { flex: 1 1 0; min-height: 44px; padding: 0 8px; font-size: 15px; }
`;

export class FactoryRaceChallengeScene extends GameBoard {
  static WIDTH = 940;
  static HEIGHT = 398;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 480;
  static ARIA_LABEL =
    'Factory race challenge: choose starting cell count, tank warmth, and feed within a budget of 5, '
    + 'then run the 8-hour culture shift to reach 1,000,000 cells.';
  static OBJECTIVE = {
    prompt: {
      en: 'Reach 1 million cells within the 8-hour shift without spending more than your budget of 5.',
    },
  };

  constructor(container, config) {
    super(container, config);
    this._startId = 'tiny';
    this._tempId = 'cool';
    this._feedId = 'water';
    this._initRunState();
    this._frameId = 0;
    this._prevFrameTs = 0;
    this._colors = null;
    this._celebrated = false;
  }

  _initRunState() {
    this._playState = 'idle'; // 'idle' | 'playing' | 'paused' | 'done'
    this._simMin = 0;
    this._doublings = 0;
    this._cells = this._startOpt().cells;
    this._displayCells = this._cells;
    this._hitGoalMin = null;
    this._verdict = null;
    this._refuseNote = '';
    this._spinAngle = 0;
    this._bubblePhase = 0;
  }

  _startOpt() { return STARTS.find((o) => o.id === this._startId) || STARTS[0]; }
  _tempOpt() { return TEMPS.find((o) => o.id === this._tempId) || TEMPS[0]; }
  _feedOpt() { return FEEDS.find((o) => o.id === this._feedId) || FEEDS[0]; }

  _cost() {
    return this._startOpt().cost + this._tempOpt().cost + this._feedOpt().cost;
  }

  _doublingMin() {
    if (!this._feedOpt().grows) return null;
    return this._tempOpt().doubling;
  }

  async setup() {
    await super.setup();
    mountGame(this, {
      check: false,
      mascot: false,
      css: CSS,
      onResize: () => this._paintCanvas(),
      html: `<div class="gm fr">
        <div class="gm-head"><h2>Factory Race</h2></div>
        <div class="fr-stage"><canvas class="fr-cv" aria-hidden="true"></canvas></div>
        <div class="fr-controls" data-el="controls">
          <div class="fr-group">
            <p class="fr-glabel">Starting cells</p>
            <div class="fr-opts">${STARTS.map((o) => optionBtn('start', o)).join('')}</div>
          </div>
          <div class="fr-group">
            <p class="fr-glabel">Tank warmth</p>
            <div class="fr-opts">${TEMPS.map((o) => optionBtn('temp', o)).join('')}</div>
          </div>
          <div class="fr-group">
            <p class="fr-glabel">Feed</p>
            <div class="fr-opts">${FEEDS.map((o) => optionBtn('feed', o)).join('')}</div>
          </div>
        </div>
        <div class="fr-bar" data-el="bar" data-state="idle">
          <div class="fr-info">
            <span class="fr-budget" data-el="budget" data-over="0">Cost 0 / 5</span>
            <p class="fr-status" data-el="status" aria-live="polite">Choose cells, warmth, and feed, then press Start.</p>
          </div>
          <div class="fr-acts">
            <button type="button" class="tap btn fr-go" data-act="start">Start</button>
            <button type="button" class="tap btn" data-act="pause" disabled>Pause</button>
            <button type="button" class="tap btn" data-act="reset">Reset</button>
          </div>
        </div>
      </div>`,
    });

    const q = (sel) => this.root?.querySelector(sel) || null;
    this._cv = q('.fr-cv');
    this._controlsEl = q('[data-el="controls"]');
    this._barEl = q('[data-el="bar"]');
    this._budgetEl = q('[data-el="budget"]');
    this._statusEl = q('[data-el="status"]');
    this._startBtn = q('[data-act="start"]');
    this._pauseBtn = q('[data-act="pause"]');
    this._resetBtn = q('[data-act="reset"]');

    this._controlsEl?.addEventListener('click', (e) => {
      const btn = e.target.closest?.('.fr-opt');
      if (btn) this._pick(btn.dataset.kind, btn.dataset.id);
    });
    if (this._startBtn) onTap(this._startBtn, () => this._onStart());
    if (this._pauseBtn) onTap(this._pauseBtn, () => this._onPause());
    if (this._resetBtn) onTap(this._resetBtn, () => this._onReset());
    this._budgetEl?.addEventListener('animationend', () => {
      this._budgetEl?.classList.remove('fr-shake');
    });

    this._colors = loadColors(this.container || this.root);
    this._syncUi();
    this._paintCanvas();
  }

  refreshTheme() {
    super.refreshTheme();
    this._colors = loadColors(this.container || this.root);
    this._paintCanvas();
  }

  _pick(kind, id) {
    if (this._playState === 'playing') return;
    if (kind === 'start') this._startId = id;
    else if (kind === 'temp') this._tempId = id;
    else if (kind === 'feed') this._feedId = id;
    this._stopLoop();
    this._initRunState();
    if (this._cost() > BUDGET) {
      this._shakeBudget();
    }
    this._syncUi();
    this._paintCanvas();
  }

  _shakeBudget() {
    const el = this._budgetEl;
    if (!el) return;
    el.classList.remove('fr-shake');
    void el.offsetWidth;
    el.classList.add('fr-shake');
  }

  _onStart() {
    if (this._playState === 'playing') return;
    const cost = this._cost();
    if (cost > BUDGET) {
      this._refuseNote = `Over budget (${cost} / ${BUDGET}) \u2014 trim total cost to ${BUDGET} or less to start.`;
      this._shakeBudget();
      this._syncUi();
      return;
    }
    if (this._playState === 'done' || this._playState === 'idle') {
      this._initRunState();
    }
    this._refuseNote = '';
    this._playState = 'playing';
    this._prevFrameTs = 0;
    this.animateFor?.(7000);
    this._syncUi();
    this._startLoop();
  }

  _onPause() {
    if (this._playState !== 'playing') return;
    this._stopLoop();
    this._playState = 'paused';
    this._syncUi();
    this._paintCanvas();
  }

  _onReset() {
    this._stopLoop();
    this._startId = 'tiny';
    this._tempId = 'cool';
    this._feedId = 'water';
    this._initRunState();
    this._syncUi();
    this._paintCanvas();
  }

  _startLoop() {
    this._stopLoop();
    if (typeof requestAnimationFrame !== 'function') {
      this._advanceTo(SHIFT_MIN);
      this._finishRun();
      return;
    }
    const frame = (ts) => {
      this._frameId = 0;
      if (this._playState !== 'playing' || !this.root) return;
      const dtReal = this._prevFrameTs ? Math.min(0.05, Math.max(0, (ts - this._prevFrameTs) / 1000)) : 0.016;
      this._prevFrameTs = ts;
      const dMin = dtReal * (SHIFT_MIN / RUN_SECONDS);
      this._spinAngle += dtReal * (this._tempId === 'warm' ? 5.6 : 2.8);
      if (this._feedOpt().grows) {
        this._bubblePhase = (this._bubblePhase + dtReal * (this._tempId === 'warm' ? 1.5 : 0.65)) % 1;
      }
      this._advanceTo(this._simMin + dMin);
      this._syncUi();
      this._paintCanvas();
      if (this._simMin >= SHIFT_MIN) {
        this._finishRun();
        return;
      }
      this._frameId = requestAnimationFrame(frame);
    };
    this._frameId = requestAnimationFrame(frame);
  }

  _stopLoop() {
    if (this._frameId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._frameId);
    }
    this._frameId = 0;
  }

  _advanceTo(nextMin) {
    this._simMin = Math.min(SHIFT_MIN, Math.max(0, nextMin));
    const n0 = this._startOpt().cells;
    const dbl = this._doublingMin();
    if (!dbl) {
      this._doublings = 0;
      this._cells = n0;
      this._displayCells = n0;
      return;
    }
    const k = Math.floor(this._simMin / dbl);
    this._doublings = k;
    this._cells = n0 * (2 ** k);
    this._displayCells = n0 * (2 ** (this._simMin / dbl));
    if (this._hitGoalMin === null && this._cells >= GOAL) {
      // Exact doubling minute when cell count first reaches or passes 1,000,000
      const needDbl = Math.ceil(Math.log2(GOAL / n0));
      this._hitGoalMin = Math.min(SHIFT_MIN, needDbl * dbl);
    }
  }

  celebrate() {
    if (this._celebrated) return;
    this._celebrated = true;
    try {
      if (this._barEl) burst(this._barEl, 26, this._statusEl || null);
      emitSolved?.('factory-race');
    } catch { /* ignore in headless */ }
  }

  _finishRun() {
    this._stopLoop();
    this._playState = 'done';
    const cost = this._cost();
    const ok = this._cells >= GOAL && cost <= BUDGET;

    if (ok) {
      this._verdict = { ok: true };
      this._syncUi();
      this._paintCanvas();
      this.celebrate();
      finishGame(this);
    } else {
      let hint;
      if (!this._feedOpt().grows) {
        hint = `Only ${fmtCount(this._cells)} cells \u2014 plain water has no food for division.`;
      } else if (cost > BUDGET) {
        hint = `Cost ${cost} is over the budget of ${BUDGET}.`;
      } else {
        hint = `Reached ${fmtCount(this._cells)} cells in 8 h \u2014 short of ${fmtCount(GOAL)}. Faster doubling beats a big start.`;
      }
      this._verdict = { ok: false, value: this._cells, target: GOAL, hint };
      this._syncUi();
      this._paintCanvas();
      this.requestCheck?.();
      this.requestUiUpdate?.();
    }
  }

  _syncUi() {
    if (!this.root || !this._budgetEl) return;
    const cost = this._cost();
    const over = cost > BUDGET;
    const playing = this._playState === 'playing';

    this._budgetEl.textContent = over ? `Over: ${cost} / ${BUDGET}` : `Cost ${cost} / ${BUDGET}`;
    this._budgetEl.dataset.over = over ? '1' : '0';

    this.root.querySelectorAll('.fr-opt').forEach((btn) => {
      const kind = btn.dataset.kind;
      const cur = kind === 'start' ? this._startId : kind === 'temp' ? this._tempId : this._feedId;
      btn.setAttribute('aria-pressed', cur === btn.dataset.id ? 'true' : 'false');
      btn.disabled = playing;
    });

    if (this._startBtn) {
      this._startBtn.disabled = playing;
      this._startBtn.dataset.over = over ? '1' : '0';
      this._startBtn.textContent = this._playState === 'paused' ? 'Resume' : this._playState === 'done' ? 'Run again' : 'Start';
    }
    if (this._pauseBtn) {
      this._pauseBtn.disabled = !playing;
    }

    if (this._barEl && this._statusEl) {
      if (over) {
        this._barEl.dataset.state = 'over';
        this._statusEl.textContent = this._refuseNote
          || `Cost ${cost} exceeds budget ${BUDGET} \u2014 drop a costly choice to start.`;
      } else if (this._playState === 'playing') {
        this._barEl.dataset.state = 'live';
        if (this._hitGoalMin !== null) {
          this._statusEl.textContent = `Target 1M crossed at ${clockText(this._hitGoalMin)}! Racing to 8 h...`;
        } else if (!this._feedOpt().grows) {
          this._statusEl.textContent = 'Running 8-hour shift \u2014 no nutrients in plain water...';
        } else {
          this._statusEl.textContent = `Running 8-hour shift \u2014 ${this._doublings} doublings so far...`;
        }
      } else if (this._playState === 'paused') {
        this._barEl.dataset.state = 'idle';
        this._statusEl.textContent = `Paused at ${clockText(this._simMin)} (${fmtCount(this._cells)} cells).`;
      } else if (this._playState === 'done' && this._verdict) {
        if (this._verdict.ok) {
          this._barEl.dataset.state = 'win';
          this._statusEl.textContent = `Hit 1M at ${clockText(this._hitGoalMin)}! Finished at ${fmtCount(this._cells)} cells (cost ${cost} / ${BUDGET}).`;
          this._statusEl.setAttribute('data-sim-found', '');
        } else {
          this._barEl.dataset.state = 'miss';
          this._statusEl.textContent = this._verdict.hint;
        }
      } else {
        this._barEl.dataset.state = 'idle';
        this._statusEl.textContent = 'Choose starting cells, warmth, and feed, then press Start.';
      }
    }
  }

  /* ------------------------------------------------------------- canvas */

  _paintCanvas() {
    const cv = this._cv;
    if (!cv) return;
    const c = this._colors || loadColors(this.container || this.root);
    this._colors = c;
    const pal = bioPalette(c);
    const portrait = !!this.root?.classList.contains('sim-dom-root--portrait');
    const W = portrait ? PORT_W : LAND_W;
    const H = portrait ? PORT_H : LAND_H;
    if (cv.width !== W * DPR || cv.height !== H * DPR) {
      cv.width = W * DPR;
      cv.height = H * DPR;
    }
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(DPR, DPR);
    ctx.fillStyle = pal.day ? lighten(c.bgSurface, 0.22) : c.bgDeep;
    ctx.fillRect(0, 0, W, H);

    if (portrait) {
      this._drawTankPanel(ctx, c, pal, { x: 6, y: 6, w: 224, h: H - 12 }, true);
      this._drawRacePanel(ctx, c, pal, { x: 236, y: 6, w: W - 242, h: H - 12 }, true);
    } else {
      this._drawTankPanel(ctx, c, pal, { x: 8, y: 8, w: 360, h: H - 16 }, false);
      this._drawRacePanel(ctx, c, pal, { x: 378, y: 8, w: W - 386, h: H - 16 }, false);
    }
    ctx.restore();
  }

  _drawTankPanel(ctx, c, pal, rect, portrait) {
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fillStyle = pal.day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.32);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.lineWidth = 2;
    ctx.stroke();

    const growthFrac = clamp01(Math.log10(Math.max(1, this._displayCells)) / LOG_MAX);
    const isWarm = this._tempId === 'warm';
    const feedId = this._feedId;

    // Broth tint reflects feed type + clouding turbidity as cell count climbs
    let baseBroth;
    if (feedId === 'water') baseBroth = mix(pal.water, c.bgSurface, 0.25);
    else if (feedId === 'rich') baseBroth = mix(pal.gold, pal.warm, 0.22);
    else baseBroth = pal.broth;
    const brothColor = mix(baseBroth, pal.bact, growthFrac * 0.48);

    const tankSize = portrait ? 102 : 166;
    const tx = portrait ? rect.x + 64 : rect.x + 96;
    const ty = portrait ? rect.y + 94 : rect.y + 104;
    const tank = drawFermenterTank(ctx, tx, ty, tankSize, {
      spinAngle: this._spinAngle,
      bubbleT: this._bubblePhase,
      coolantT: this._bubblePhase,
      level: 0.68,
      turbidity: 0.08 + growthFrac * 0.86,
      brothColor,
      tempHot: isWarm,
      bubbles: this._feedOpt().grows && (this._playState === 'playing' || this._doublings > 0),
    }, c);

    // Temperature badge in top-left of tank panel
    const badgeText = isWarm ? '37 \u00b0C' : '15 \u00b0C';
    const badgeBg = isWarm ? pal.warm : pal.water;
    const bFs = portrait ? 20 : 15;
    const bw = portrait ? 70 : 58;
    const bh = portrait ? 26 : 24;
    const bx = rect.x + 8;
    const by = rect.y + 8;
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = badgeBg;
    ctx.fill();
    ctx.strokeStyle = darken(badgeBg, 0.35);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = font(c, 800, bFs, true);
    ctx.fillStyle = inkOn(c, badgeBg);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, bx + bw / 2, by + bh / 2 + 1);

    // Zoomed-in culture loupe showing multiplying cast drawBacterium rods
    const lr = portrait ? 38 : 66;
    const lx = portrait ? rect.x + rect.w - lr - 8 : rect.x + 270;
    const ly = portrait ? rect.y + 66 : rect.y + 92;

    // Leader lines from broth to loupe
    const brothAnchor = tank.parts?.broth || { x: tx, y: ty };
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.55);
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(brothAnchor.x + 12, brothAnchor.y - 10);
    ctx.lineTo(lx - lr * 0.6, ly - lr * 0.65);
    ctx.moveTo(brothAnchor.x + 12, brothAnchor.y + 12);
    ctx.lineTo(lx - lr * 0.6, ly + lr * 0.65);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Loupe interior clip
    ctx.save();
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fillStyle = mix(brothColor, pal.day ? c.bgSurface : c.bgDeep, 0.36);
    ctx.fill();
    ctx.clip();

    // Number of visible rods scales smoothly from 1 (Tiny idle) to 16 (1M+ crowd)
    const rodCount = this._displayCells <= 1.2
      ? 1
      : Math.min(ROD_SLOTS.length, Math.max(2, Math.round(1 + growthFrac * (ROD_SLOTS.length - 1))));
    const dbl = this._doublingMin();
    const splitPhase = (this._playState === 'playing' && dbl) ? (this._simMin % dbl) / dbl : 0;
    const rodBase = portrait ? 24 : 30;
    const reachedGoal = this._cells >= GOAL;

    for (let i = 0; i < rodCount; i += 1) {
      const slot = ROD_SLOTS[i];
      const rx = lx + slot.ux * (lr * 0.72);
      const ry = ly + slot.uy * (lr * 0.72);
      const activeSplit = (i < 2 && splitPhase > 0.08 && splitPhase < 0.92) ? splitPhase : 0;
      drawBacterium(ctx, rx, ry, rodBase * slot.sz, {
        angle: slot.ang,
        plasmids: 1,
        flagellum: i === 0 && rodCount <= 4,
        waveT: this._bubblePhase * 6,
        splitT: activeSplit,
        glow: reachedGoal && i < 3,
      }, c);
    }
    ctx.restore();

    // Loupe rim
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.strokeStyle = reachedGoal ? c.good : c.stroke;
    ctx.lineWidth = reachedGoal ? 3.5 : 2.6;
    ctx.stroke();

    // Clean "zoomed" pill below loupe
    const zFs = portrait ? 20 : 14;
    const zw = portrait ? 86 : 74;
    const zh = portrait ? 24 : 21;
    const zx = lx - zw / 2;
    const zy = ly + lr + (portrait ? 5 : 4);
    rr(ctx, zx, zy, zw, zh, zh / 2);
    ctx.fillStyle = pal.day ? darken(c.bgSurface, 0.06) : lighten(c.bgDeep, 0.14);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.font = font(c, 700, zFs);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('zoomed', lx, zy + zh / 2 + 1);
  }

  _drawRacePanel(ctx, c, pal, rect, portrait) {
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fillStyle = pal.day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.32);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.lineWidth = 2;
    ctx.stroke();

    const padX = portrait ? 12 : 18;
    const reachedGoal = this._cells >= GOAL;
    const countLabel = `${fmtCount(this._cells)} ${this._cells === 1 ? 'cell' : 'cells'}`;

    if (portrait) {
      // Portrait compact stacked readout
      ctx.font = font(c, 800, 28, true);
      ctx.fillStyle = reachedGoal ? c.good : c.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(countLabel, rect.x + padX, rect.y + 8);

      // Clock + shift time bar
      ctx.font = font(c, 800, 21, true);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(`${clockText(this._simMin)} / 8 h`, rect.x + padX, rect.y + 39);

      // Log growth bar
      const barX = rect.x + padX;
      const barY = rect.y + 80;
      const barW = rect.w - padX * 2;
      const barH = 22;
      this._drawGrowthBar(ctx, c, pal, barX, barY, barW, barH, true);

      // Bottom summary line
      ctx.font = font(c, 700, 21);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      const rateShort = !this._feedOpt().grows ? 'No food' : `${this._tempOpt().doubling}-min`;
      ctx.fillText(`Doublings: ${this._doublings} \u00b7 ${rateShort}`, rect.x + padX, rect.y + rect.h - 6);
      return;
    }

    // Landscape readout row: Big cell count left, 8-hour shift clock right
    ctx.font = font(c, 800, 31, true);
    ctx.fillStyle = reachedGoal ? c.good : c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(countLabel, rect.x + padX, rect.y + 12);

    const clockX = rect.x + rect.w - padX;
    ctx.font = font(c, 800, 19, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'right';
    ctx.fillText(`${clockText(this._simMin)} / 8 h`, clockX, rect.y + 14);

    // Shift-time progress strip under clock
    const tw = 156;
    const th = 7;
    const tx = clockX - tw;
    const ty = rect.y + 40;
    rr(ctx, tx, ty, tw, th, 4);
    ctx.fillStyle = alpha(c.stroke, 0.24);
    ctx.fill();
    const tFrac = clamp01(this._simMin / SHIFT_MIN);
    if (tFrac > 0) {
      rr(ctx, tx, ty, Math.max(6, tw * tFrac), th, 4);
      ctx.fillStyle = c.accent;
      ctx.fill();
    }

    // Target badge / 1M crossing pill above bar
    const barX = rect.x + padX;
    const barY = rect.y + 98;
    const barW = rect.w - padX * 2;
    const barH = 28;

    ctx.font = font(c, 700, 15);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Growth toward 1,000,000 target', barX, barY - 8);

    if (this._hitGoalMin !== null) {
      const pill = `1M hit at ${clockText(this._hitGoalMin)}`;
      const pw = 156;
      const ph = 22;
      const px = barX + barW - pw;
      const py = barY - 28;
      rr(ctx, px, py, pw, ph, 11);
      ctx.fillStyle = c.good;
      ctx.fill();
      ctx.font = font(c, 800, 14);
      ctx.fillStyle = inkOn(c, c.good);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pill, px + pw / 2, py + ph / 2 + 0.5);
    }

    this._drawGrowthBar(ctx, c, pal, barX, barY, barW, barH, false);

    // Bottom info row: Doublings left, Rate right
    const footY = rect.y + rect.h - 12;
    ctx.font = font(c, 700, 15);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`Doublings: ${this._doublings}`, barX, footY);

    const rateLabel = !this._feedOpt().grows
      ? 'No growth (plain water)'
      : `Doubles every ${this._tempOpt().doubling} min`;
    ctx.fillStyle = this._feedOpt().grows ? c.labelMuted : c.bad;
    ctx.textAlign = 'right';
    ctx.fillText(rateLabel, barX + barW, footY);
  }

  _drawGrowthBar(ctx, c, pal, x, y, w, h, portrait) {
    const frac = clamp01(Math.log10(Math.max(1, this._displayCells)) / LOG_MAX);
    const goalFrac = LOG_GOAL / LOG_MAX;
    const gx = x + w * goalFrac;

    // Track
    rr(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = alpha(c.stroke, 0.22);
    ctx.fill();

    // Fill
    const fillW = Math.max(h * 0.7, w * frac);
    const fillCol = this._cells >= GOAL
      ? c.good
      : (this._playState === 'done' ? c.s2 : c.accent);
    rr(ctx, x, y, Math.min(w, fillW), h, h / 2);
    ctx.fillStyle = fillCol;
    ctx.fill();

    // Subtle top cushion highlight on fill
    rr(ctx, x + 3, y + 3, Math.max(6, Math.min(w, fillW) - 6), h * 0.34, h / 4);
    ctx.fillStyle = alpha(lighten(fillCol, 0.5), 0.35);
    ctx.fill();

    // Target 1M vertical dashed line
    ctx.save();
    ctx.strokeStyle = this._cells >= GOAL ? c.good : c.bad;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(gx, y - 6);
    ctx.lineTo(gx, y + h + 6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Target label on portrait above goal line
    if (portrait) {
      ctx.font = font(c, 800, 23, true);
      ctx.fillStyle = this._cells >= GOAL ? c.good : c.bad;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      const lbl = this._hitGoalMin !== null ? `1M @ ${clockText(this._hitGoalMin)}` : 'Target 1M';
      ctx.fillText(lbl, x + w, y - 6);
    }

    // Exponential scale ticks
    const ticks = portrait
      ? [
          { v: 1, t: '1' },
          { v: 10_000, t: '10k' },
          { v: 1_000_000, t: '1M', goal: true },
        ]
      : [
          { v: 1, t: '1' },
          { v: 100, t: '100' },
          { v: 10_000, t: '10k' },
          { v: 1_000_000, t: '1M', goal: true },
          { v: 16_777_216, t: fmtShort(16_777_216) },
        ];

    const tFs = portrait ? 23 : 14;
    ctx.textBaseline = 'top';
    for (const tk of ticks) {
      const f = clamp01(Math.log10(tk.v) / LOG_MAX);
      const tx = x + w * f;
      ctx.font = font(c, tk.goal ? 800 : 700, tFs);
      ctx.fillStyle = tk.goal ? (this._cells >= GOAL ? c.good : c.bad) : c.labelMuted;
      ctx.textAlign = f < 0.05 ? 'left' : f > 0.92 ? 'right' : 'center';
      ctx.fillText(tk.t, tx, y + h + 7);
    }
  }

  /* ------------------------------------------------------------- contract */

  busy() {
    return this._playState === 'playing';
  }

  checkObjective() {
    return this._verdict;
  }

  resetChallenge() {
    if (super.resetChallenge) super.resetChallenge();
    this._stopLoop();
    this._startId = 'tiny';
    this._tempId = 'cool';
    this._feedId = 'water';
    this._celebrated = false;
    this._initRunState();
    this._syncUi();
    this._paintCanvas();
  }

  testState() {
    const cost = this._cost();
    return {
      playState: this._playState,
      start: this._startId,
      temp: this._tempId,
      feed: this._feedId,
      cells: this._cells,
      clockMin: Math.round(this._simMin),
      doublings: this._doublings,
      hitGoalMin: this._hitGoalMin,
      cost,
      budget: BUDGET,
      overBudget: cost > BUDGET,
      ok: this._verdict ? this._verdict.ok === true : null,
      celebrated: this._celebrated,
    };
  }

  destroy() {
    this._stopLoop();
    this._cv = null;
    this._controlsEl = null;
    this._barEl = null;
    this._budgetEl = null;
    this._statusEl = null;
    this._startBtn = null;
    this._pauseBtn = null;
    this._resetBtn = null;
    super.destroy();
  }
}
