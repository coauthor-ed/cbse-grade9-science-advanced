// HoldTheLogChallengeScene.js - L06 mini-game@1: hold continuous culture in the Log band for 24 h.
// Bio/Axis: Y-axis 0-100% population density -> Washout <25% (bottom), Log band 25-75% (middle),
// Stationary crowding >75% (top). Side-by-side at 1280 (cast fermenter left + live 24h plot right),
// compact stacked at 390, fitting all sliders + Run/Pause/Reset cleanly above fold.
import { GameBoard, mountGame, onTap, finishGame } from 'simulations/base/kit/GameFrame.js';
import { loadColors, alpha, mix, lighten, darken, rr, font, clamp01 } from 'simulations/base/kit/SimLook.js';
import { burst, emitSolved } from 'simulations/base/kit/SimFind.js';
import { bioPalette, drawFermenterTank, drawProcessArrow } from '../shared/index.js';

const RUN_HOURS = 24;
const RUN_SECONDS = 8.0; // 24 simulated hours in 8 s (3 h/s, smooth & responsive)
const DT = 0.05;
const BAND_LO = 25;      // Below 25% = Washout
const BAND_HI = 75;      // Above 75% = Crowded Stationary
const WIN_HOURS = 22.0;  // Fair grace window (2 h forgiveness, never zero-tolerance 23.95 h fail)
const D0 = 50;
const N0 = 0.75;
const W0 = 0.15;

// Canvas design sizes
const LAND_W = 912;
const LAND_H = 258;
const PORT_W = 640;
const PORT_H = 456;
const DPR = 2;

const CSS = `
.hl { gap: 6px; padding: 6px 12px; }
.hl .gm-head { display: none; }
.hl .hl-stage { position: relative; width: 100%; flex: 1 1 auto; min-height: 175px;
  border-radius: var(--sim-radius-md, 12px); overflow: hidden;
  border: 2.5px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: var(--sim-bg-surface); }
.hl .hl-stage canvas { display: block; width: 100%; height: 100%; pointer-events: none; }
.hl .hl-bar { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto; gap: 8px; align-items: center; }
.hl .hl-dial { display: flex; flex-direction: column; gap: 2px; padding: 5px 10px;
  border-radius: var(--sim-radius-md, 12px); border: var(--sim-border); background: var(--sim-bg-surface); min-width: 0; }
.hl .hl-dhead { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; }
.hl .hl-dlabel { font-size: 15px; font-weight: 800; color: var(--sim-label); }
.hl .hl-dval { font-family: var(--sim-font-display, var(--sim-font)); font-size: 16px; font-weight: 800; color: var(--sim-accent); font-variant-numeric: tabular-nums; }
.hl .hl-range { width: 100%; height: 24px; margin: 0; accent-color: var(--sim-accent); cursor: pointer; }
.hl .hl-acts { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; }
.hl .hl-acts .btn { min-height: 42px; padding: 0 14px; font-size: 15px; font-weight: 800; white-space: nowrap; }
.hl .hl-run { background: var(--sim-accent) !important; color: var(--sim-ink-on-accent, var(--sim-bg-deep)) !important;
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)) !important; }
.hl .hl-foot { display: flex; justify-content: space-between; align-items: center; gap: 10px; min-height: 32px;
  padding: 4px 10px; border-radius: var(--sim-radius-md, 12px); border: var(--sim-border); background: var(--sim-bg-surface); }
.hl .hl-status { font-size: 15px; font-weight: 700; color: var(--sim-label); margin: 0; }
.hl .hl-foot[data-state="win"] { border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface)); }
.hl .hl-foot[data-state="miss"] { border-color: var(--sim-error, var(--sim-bad));
  background: color-mix(in oklab, var(--sim-error, var(--sim-bad)) 14%, var(--sim-bg-surface)); }
.hl .hl-clock { font-family: var(--sim-font-display, var(--sim-font)); font-size: 16px; font-weight: 800;
  color: var(--sim-label); white-space: nowrap; font-variant-numeric: tabular-nums; }

.sim-dom-root--portrait .hl { padding: 6px; gap: 6px; }
.sim-dom-root--portrait .hl .hl-stage { flex: 0 0 auto; aspect-ratio: 640 / 456; min-height: 195px; }
.sim-dom-root--portrait .hl .hl-bar { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 6px; }
.sim-dom-root--portrait .hl .hl-dial { padding: 6px 8px; gap: 2px; }
.sim-dom-root--portrait .hl .hl-dlabel { font-size: 14px; }
.sim-dom-root--portrait .hl .hl-dval { font-size: 15px; }
.sim-dom-root--portrait .hl .hl-range { height: 24px; }
.sim-dom-root--portrait .hl .hl-acts { grid-column: 1 / -1; justify-content: stretch; gap: 6px; }
.sim-dom-root--portrait .hl .hl-acts .btn { flex: 1 1 0; min-height: 46px; padding: 0 8px; font-size: 15px; }
.sim-dom-root--portrait .hl .hl-foot { padding: 5px 8px; min-height: 32px; }
.sim-dom-root--portrait .hl .hl-status { font-size: 15px; line-height: 1.25; }
.sim-dom-root--portrait .hl .hl-clock { font-size: 15px; }
`;

export class HoldTheLogChallengeScene extends GameBoard {
  static WIDTH = 940;
  static HEIGHT = 398;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 604;
  static ARIA_LABEL = 'Hold the Log continuous-culture challenge. Adjust Feed in and Harvest out sliders so the microbe population curve stays inside the middle Log phase band (25 to 75 percent) for 24 simulated hours, avoiding Crowded Stationary above 75 percent and Washout below 25 percent.';
  static OBJECTIVE = {
    prompt: {
      en: 'Adjust feed in and harvest out so the culture stays inside the log band for all 24 hours, without climbing into stationary above or washing out below.',
    },
  };
  static WORLDS = {
    'batch-crash': { label: { en: 'Batch crash' }, params: { feed: 0, harvest: 0 } },
    'continuous-log': { label: { en: 'Continuous log' }, params: { feed: 5.5, harvest: 4.5 } },
  };

  constructor(container, config) {
    super(container, config);
    this._feed = 3.5;       // Default unbalanced (climbs toward Stationary) so learner must balance
    this._harvest = 0.5;
    this._initRunState();
    this._frameId = 0;
    this._prevFrameTs = 0;
    this._colors = null;
    this._celebrated = false;
  }

  _initRunState() {
    this._playState = 'idle'; // 'idle' | 'playing' | 'paused' | 'done'
    this._h = 0;
    this._D = D0;
    this._N = N0;
    this._W = W0;
    this._hoursIn = 0;
    this._cause = null;       // null | 'stationary' | 'washout'
    this._causeHour = null;
    this._verdict = null;
    this._pts = [{ h: 0, d: D0 }];
    this._spinAngle = 0;
    this._flowPhase = 0;
  }

  async setup() {
    await super.setup();
    mountGame(this, {
      check: false,
      mascot: false,
      css: CSS,
      onResize: () => this._paintCanvas(),
      html: `<div class="gm hl">
        <div class="gm-head"><h2>Hold the Log</h2></div>
        <div class="hl-stage"><canvas class="hl-cv" aria-hidden="true"></canvas></div>
        <div class="hl-bar">
          <div class="hl-dial">
            <div class="hl-dhead"><label class="hl-dlabel" for="hl-feed">Feed in</label><output class="hl-dval" id="hl-feed-v">3.5 L/h</output></div>
            <input class="hl-range" id="hl-feed" type="range" min="0" max="10" step="0.5" value="3.5" aria-label="Feed in, litres per hour">
          </div>
          <div class="hl-dial">
            <div class="hl-dhead"><label class="hl-dlabel" for="hl-harvest">Harvest out</label><output class="hl-dval" id="hl-harvest-v">0.5 L/h</output></div>
            <input class="hl-range" id="hl-harvest" type="range" min="0" max="10" step="0.5" value="0.5" aria-label="Harvest out, litres per hour">
          </div>
          <div class="hl-acts">
            <button type="button" class="tap btn hl-run" id="hl-run">Run</button>
            <button type="button" class="tap btn" id="hl-pause">Pause</button>
            <button type="button" class="tap btn" id="hl-reset">Reset</button>
          </div>
        </div>
        <div class="hl-foot" id="hl-foot" data-state="idle">
          <p class="hl-status" id="hl-status" aria-live="polite">Balance Feed in and Harvest out, then press Run for 24 h.</p>
          <span class="hl-clock" id="hl-clock">0.0 / 24 h</span>
        </div>
      </div>`,
    });

    const q = (s) => this.root?.querySelector(s);
    this._cv = q('.hl-cv');
    this._feedEl = q('#hl-feed');
    this._harvestEl = q('#hl-harvest');
    this._feedValEl = q('#hl-feed-v');
    this._harvestValEl = q('#hl-harvest-v');
    this._runBtn = q('#hl-run');
    this._pauseBtn = q('#hl-pause');
    this._resetBtn = q('#hl-reset');
    this._footEl = q('#hl-foot');
    this._statusEl = q('#hl-status');
    this._clockEl = q('#hl-clock');

    this._feedEl?.addEventListener('input', () => {
      this._feed = Number(this._feedEl.value);
      this._syncUi();
      this._paintCanvas();
    });
    this._harvestEl?.addEventListener('input', () => {
      this._harvest = Number(this._harvestEl.value);
      this._syncUi();
      this._paintCanvas();
    });
    if (this._runBtn) onTap(this._runBtn, () => this._onRun());
    if (this._pauseBtn) onTap(this._pauseBtn, () => this._onPause());
    if (this._resetBtn) onTap(this._resetBtn, () => this._onReset());

    this._colors = loadColors(this.container || this.root);
    this._syncUi();
    this._paintCanvas();
  }

  refreshTheme() {
    super.refreshTheme();
    this._colors = loadColors(this.container || this.root);
    this._paintCanvas();
  }

  applyWorldParams(p) {
    if (!p || typeof p !== 'object') return;
    if (Number.isFinite(Number(p.feed))) this._feed = Math.max(0, Math.min(10, Number(p.feed)));
    if (Number.isFinite(Number(p.harvest))) this._harvest = Math.max(0, Math.min(10, Number(p.harvest)));
    this._stopLoop();
    this._initRunState();
    this._syncUi();
    this._paintCanvas();
  }

  worldValues() {
    return {
      ...super.worldValues(),
      feed: this._feed,
      harvest: this._harvest,
      density: Math.round(this._D),
      inLogBand: this._D >= BAND_LO && this._D <= BAND_HI,
      hoursInLog: Math.round(this._hoursIn * 10) / 10,
    };
  }

  _syncUi() {
    if (this._feedEl && Number(this._feedEl.value) !== this._feed) this._feedEl.value = String(this._feed);
    if (this._harvestEl && Number(this._harvestEl.value) !== this._harvest) this._harvestEl.value = String(this._harvest);
    if (this._feedValEl) this._feedValEl.textContent = `${this._feed.toFixed(1)} L/h`;
    if (this._harvestValEl) this._harvestValEl.textContent = `${this._harvest.toFixed(1)} L/h`;
    if (this._clockEl) this._clockEl.textContent = `${this._h.toFixed(1)} / 24 h`;
    if (this._runBtn) {
      this._runBtn.disabled = this._playState === 'playing';
      this._runBtn.textContent = this._playState === 'paused' ? 'Resume' : 'Run';
    }
    if (this._pauseBtn) {
      this._pauseBtn.disabled = this._playState !== 'playing';
    }
    if (this._footEl && this._statusEl) {
      if (this._playState === 'idle') {
        this._footEl.dataset.state = 'idle';
        this._statusEl.textContent = 'Balance Feed in and Harvest out, then press Run for 24 h.';
      } else if (this._playState === 'playing') {
        this._footEl.dataset.state = 'live';
        if (this._D > BAND_HI) {
          this._statusEl.textContent = 'Too crowded (Stationary > 75%) \u2014 raise Harvest out!';
        } else if (this._D < BAND_LO) {
          this._statusEl.textContent = 'Washing out (< 25%) \u2014 lower Harvest out or raise Feed in!';
        } else {
          this._statusEl.textContent = `Steady in Log band (${Math.round(this._D)}%) \u2014 ${this._hoursIn.toFixed(1)} h held.`;
        }
      } else if (this._playState === 'paused') {
        this._footEl.dataset.state = 'idle';
        this._statusEl.textContent = `Paused at ${this._h.toFixed(1)} h \u2014 adjust sliders and press Resume.`;
      }
    }
  }

  _onRun() {
    if (this._playState === 'playing') return;
    if (this._playState === 'done') {
      this._initRunState();
    }
    this._playState = 'playing';
    this._prevFrameTs = 0;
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
    this._initRunState();
    this._syncUi();
    this._paintCanvas();
  }

  _startLoop() {
    this._stopLoop();
    if (typeof requestAnimationFrame !== 'function') {
      // Headless fallback: integrate full 24h cleanly
      this._stepModel(RUN_HOURS);
      this._finishRun();
      return;
    }
    const tick = (ts) => {
      this._frameId = 0;
      if (this._playState !== 'playing' || !this.root) return;
      const dtReal = this._prevFrameTs ? Math.min(0.05, Math.max(0, (ts - this._prevFrameTs) / 1000)) : 0.016;
      this._prevFrameTs = ts;
      const dHours = dtReal * (RUN_HOURS / RUN_SECONDS);
      this._spinAngle += dtReal * 5.2;
      this._flowPhase = (this._flowPhase + dtReal * 1.4) % 1;
      this._stepModel(dHours);
      this._syncUi();
      this._paintCanvas();
      if (this._h >= RUN_HOURS) {
        this._finishRun();
        return;
      }
      this._frameId = requestAnimationFrame(tick);
    };
    this._frameId = requestAnimationFrame(tick);
  }

  _stopLoop() {
    if (this._frameId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._frameId);
    }
    this._frameId = 0;
  }

  _stepModel(dHours) {
    const targetH = Math.min(RUN_HOURS, this._h + dHours);
    while (this._h < targetH - 1e-9) {
      const dh = Math.min(DT, targetH - this._h);
      const F = this._feed;
      const H = this._harvest;
      const demand = 0.045 * (this._D / 50) * (1 + 0.006 * this._h);
      this._N = clamp01(this._N + (0.015 * F - demand - 0.01 * H * this._N) * dh);
      this._W = clamp01(this._W + (0.032 * (this._D / 50) - 0.009 * H * (0.4 + this._W)) * dh);
      const mu = (0.28 + 0.042 * F) * (0.35 + 0.85 * this._N) * (1 - 0.35 * this._W);
      const logistic = Math.max(0, 1 - this._D / 92);
      const washRate = 0.046 * H;
      const starve = (F < 0.5 && H < 0.5) ? -0.05 * Math.max(0, this._W - 0.55) * (1 - this._N) * this._D : 0;
      const dD = (mu * logistic * this._D - washRate * this._D + starve + 0.4 * Math.sin(this._h * 0.45)) * dh;
      this._D = Math.max(2, Math.min(96, this._D + dD));
      this._h = Math.min(RUN_HOURS, this._h + dh);

      if (this._D >= BAND_LO && this._D <= BAND_HI) {
        this._hoursIn += dh;
      } else if (!this._cause) {
        this._cause = this._D > BAND_HI ? 'stationary' : 'washout';
        this._causeHour = this._h;
      }

      const lastPt = this._pts[this._pts.length - 1];
      if (this._h - lastPt.h >= 0.2 || this._h >= RUN_HOURS) {
        this._pts.push({ h: this._h, d: this._D });
      }
    }
  }

  celebrate() {
    if (this._celebrated) return;
    this._celebrated = true;
    try {
      if (this._footEl) burst(this._footEl, 26);
      emitSolved?.('hold-the-log');
    } catch { /* ignore in headless */ }
  }

  _finishRun() {
    this._stopLoop();
    this._playState = 'done';
    const hrs = Math.round(this._hoursIn * 10) / 10;
    const endsInBand = this._D >= BAND_LO && this._D <= BAND_HI;
    const ok = this._hoursIn >= WIN_HOURS && endsInBand;

    if (ok) {
      this._verdict = { ok: true };
      if (this._footEl) this._footEl.dataset.state = 'win';
      if (this._statusEl) {
        this._statusEl.textContent = `Held the Log band (${hrs}/24 h)! Balanced feed and harvest kept division steady.`;
        this._statusEl.setAttribute('data-sim-found', '');
      }
      this.celebrate();
      finishGame(this);
    } else {
      const reason = this._cause === 'washout' || this._D < BAND_LO
        ? 'Washed out below 25%'
        : 'Crowded into Stationary above 75%';
      this._verdict = { ok: false, value: hrs, target: RUN_HOURS, hint: `${reason}. Try Feed 5\u20136 L/h with Harvest 4\u20135 L/h.` };
      if (this._footEl) this._footEl.dataset.state = 'miss';
      if (this._statusEl) {
        this._statusEl.textContent = `${reason} (${hrs}/24 h in Log). Balance Feed and Harvest, then Reset.`;
      }
    }
    this._syncUi();
    this._paintCanvas();
    this.requestUiUpdate?.();
  }

  checkObjective() {
    return this._verdict;
  }

  testState() {
    return {
      playState: this._playState,
      hour: Math.round(this._h * 10) / 10,
      density: Math.round(this._D * 10) / 10,
      hoursIn: Math.round(this._hoursIn * 10) / 10,
      feed: this._feed,
      harvest: this._harvest,
      cause: this._cause,
      ok: this._verdict ? this._verdict.ok === true : null,
      celebrated: this._celebrated,
    };
  }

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
    ctx.fillStyle = pal.day ? lighten(c.bgSurface, 0.25) : c.bgDeep;
    ctx.fillRect(0, 0, W, H);

    if (portrait) {
      // Compact stacked layout: tank top-left + gauges top-right; 24h plot across bottom
      this._drawTankPanel(ctx, c, pal, { x: 10, y: 8, w: W - 20, h: 174 }, true);
      this._drawPlotPanel(ctx, c, pal, { x: 10, y: 190, w: W - 20, h: H - 198 }, true);
    } else {
      // Side-by-side: cast fermenter left + live 24h plot right
      this._drawTankPanel(ctx, c, pal, { x: 10, y: 10, w: 326, h: H - 20 }, false);
      this._drawPlotPanel(ctx, c, pal, { x: 346, y: 10, w: W - 356, h: H - 20 }, false);
    }
    ctx.restore();
  }

  _drawTankPanel(ctx, c, pal, rect, portrait) {
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fillStyle = pal.day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.3);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.lineWidth = 2;
    ctx.stroke();

    const tankSize = portrait ? 146 : 186;
    const tx = portrait ? rect.x + 150 : rect.x + rect.w * 0.48;
    const ty = portrait ? rect.y + 90 : rect.y + rect.h * 0.54;
    const turb = clamp01(this._D / 95);
    const hot = this._D > BAND_HI;

    const tank = drawFermenterTank(ctx, tx, ty, tankSize, {
      spinAngle: this._spinAngle,
      bubbleT: this._flowPhase,
      coolantT: this._flowPhase,
      level: 0.55 + 0.22 * clamp01(this._D / 80),
      turbidity: turb,
      tempHot: hot,
      bubbles: true,
    }, c);

    // Animated Feed-in arrow (top-left into inlet) & Harvest-out arrow (bottom-right out of outlet)
    const feedActive = this._feed > 0;
    const harvActive = this._harvest > 0;
    const feedCol = feedActive ? c.s3 : c.labelMuted;
    const harvCol = harvActive ? c.s2 : c.labelMuted;

    drawProcessArrow(ctx, tank.bounds.x - 46, tank.parts.inlet.y + 22, 42, {
      x2: tank.parts.inlet.x - 10,
      y2: tank.parts.inlet.y + 22,
      color: feedCol,
      width: feedActive ? 6 : 3,
      progress: 1,
    }, c);
    drawProcessArrow(ctx, tank.parts.outlet.x + 10, tank.parts.outlet.y - 6, 46, {
      x2: tank.bounds.x + tank.bounds.w + 46,
      y2: tank.parts.outlet.y - 6,
      color: harvCol,
      width: harvActive ? 6 : 3,
      progress: 1,
    }, c);

    // Pipe labels
    const fs = portrait ? 24 : 18;
    ctx.font = font(c, 800, fs, true);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = feedActive ? (pal.day ? darken(c.s3, 0.35) : lighten(c.s3, 0.3)) : c.labelMuted;
    ctx.textAlign = 'left';
    ctx.fillText(`Feed ${this._feed.toFixed(1)}`, rect.x + 12, rect.y + 24);

    ctx.fillStyle = harvActive ? (pal.day ? darken(c.s2, 0.35) : lighten(c.s2, 0.3)) : c.labelMuted;
    ctx.textAlign = 'right';
    ctx.fillText(`Harvest ${this._harvest.toFixed(1)}`, rect.x + rect.w - 12, rect.y + rect.h - 20);

    // Compact nutrient & waste gauges in portrait right side or landscape top-right corner
    const gx = portrait ? rect.x + 318 : rect.x + rect.w - 118;
    const gy = portrait ? rect.y + 52 : rect.y + 18;
    const gw = portrait ? rect.w - 334 : 104;
    this._drawMiniBar(ctx, c, pal, gx, gy, gw, 'Food', this._N, c.s3, portrait ? 22 : 16);
    this._drawMiniBar(ctx, c, pal, gx, gy + (portrait ? 54 : 38), gw, 'Waste', this._W, c.s6, portrait ? 22 : 16);
  }

  _drawMiniBar(ctx, c, pal, x, y, w, label, frac, col, fs) {
    ctx.font = font(c, 700, fs);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(label, x, y);
    const by = y + fs + 4;
    const bh = 12;
    ctx.fillStyle = alpha(c.stroke, 0.22);
    rr(ctx, x, by, w, bh, 6);
    ctx.fill();
    ctx.fillStyle = col;
    rr(ctx, x, by, Math.max(4, w * clamp01(frac)), bh, 6);
    ctx.fill();
  }

  _drawPlotPanel(ctx, c, pal, rect, portrait) {
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
    ctx.fillStyle = pal.day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.3);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.lineWidth = 2;
    ctx.stroke();

    const padL = portrait ? 78 : 68;
    const padR = 18;
    const padT = portrait ? 20 : 18;
    const padB = portrait ? 56 : 38;
    const px0 = rect.x + padL;
    const py0 = rect.y + padT;
    const pw = rect.w - padL - padR;
    const ph = rect.h - padT - padB;

    const xOf = (h) => px0 + (h / RUN_HOURS) * pw;
    const yOf = (d) => py0 + ph - (d / 100) * ph;

    // 3 biological bands (CORRECT ORDER: Stationary ABOVE >75%, Log MIDDLE 25-75%, Washout BOTTOM <25%)
    const y100 = yOf(100);
    const y75 = yOf(BAND_HI);
    const y25 = yOf(BAND_LO);
    const y0 = yOf(0);

    // Top band: Stationary (>75%)
    ctx.fillStyle = alpha(c.s2, 0.16);
    ctx.fillRect(px0, y100, pw, y75 - y100);
    // Middle band: Target Log (25-75%)
    ctx.fillStyle = alpha(c.s3, 0.18);
    ctx.fillRect(px0, y75, pw, y25 - y75);
    // Bottom band: Washout (<25%)
    ctx.fillStyle = alpha(c.bad, 0.14);
    ctx.fillRect(px0, y25, pw, y0 - y25);

    // Dashed Log boundaries at 75% and 25%
    ctx.strokeStyle = alpha(c.s3, 0.65);
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    for (const yy of [y75, y25]) {
      ctx.beginPath();
      ctx.moveTo(px0, yy);
      ctx.lineTo(px0 + pw, yy);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Band labels (clean, crisp, >= 12px on screen)
    const labFs = portrait ? 22 : 17;
    ctx.font = font(c, 800, labFs, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.day ? darken(c.s2, 0.42) : lighten(c.s2, 0.32);
    ctx.fillText('Stationary (>75%)', px0 + pw - 8, (y100 + y75) / 2);

    ctx.fillStyle = pal.day ? darken(c.s3, 0.42) : lighten(c.s3, 0.32);
    ctx.fillText('Log band (25\u201375%)', px0 + pw - 8, (y75 + y25) / 2);

    ctx.fillStyle = pal.day ? darken(c.bad, 0.25) : lighten(c.bad, 0.35);
    ctx.fillText('Washout (<25%)', px0 + pw - 8, (y25 + y0) / 2);

    // Axes & ticks
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(px0, py0);
    ctx.lineTo(px0, y0);
    ctx.lineTo(px0 + pw, y0);
    ctx.stroke();

    const tickFs = portrait ? 22 : 16;
    ctx.font = font(c, 700, tickFs);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const v of [0, 25, 75, 100]) {
      ctx.fillText(`${v}%`, px0 - 8, yOf(v));
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const hr of [0, 6, 12, 18, 24]) {
      ctx.fillText(`${hr}h`, xOf(hr), y0 + 7);
    }

    // Live population density curve
    if (this._pts.length > 0) {
      const lineCol = (this._D > BAND_HI || this._D < BAND_LO) ? c.bad : c.accent;
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      this._pts.forEach((pt, idx) => {
        const xx = xOf(pt.h);
        const yy = yOf(pt.d);
        if (idx === 0) ctx.moveTo(xx, yy);
        else ctx.lineTo(xx, yy);
      });
      ctx.stroke();

      // Current head dot + vertical cursor
      const last = this._pts[this._pts.length - 1];
      const lx = xOf(last.h);
      const ly = yOf(last.d);
      if (this._h > 0) {
        ctx.strokeStyle = alpha(c.labelMuted, 0.5);
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(lx, py0);
        ctx.lineTo(lx, y0);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = lineCol;
      ctx.beginPath();
      ctx.arc(lx, ly, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.bgSurface;
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
  }

  destroy() {
    this._stopLoop();
    this._cv = null;
    this._feedEl = null;
    this._harvestEl = null;
    this._runBtn = null;
    this._pauseBtn = null;
    this._resetBtn = null;
    super.destroy();
  }
}
