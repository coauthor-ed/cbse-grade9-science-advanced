// DropTuneGameScene.js - L06 s06 mini-game (tie level L2): compact fold-safe 3-round
// DOM challenge where the learner matches a flat paper sheet's landing time to an
// equal-mass crumpled paper ball's landing time (within 0.05 s) by shrinking cross-
// sectional area (Round 1), pumping out air (Round 2), or combining both (Round 3).
// Strict L06 fence: zero g, mg, or 9.8 anywhere. Theme tokens only. Pure rAF animation.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { SIM_LOOK_DOM_CSS, applyToneInks, burst } from 'simulations/base/kit/SimLookDom.js';
import { clamp } from 'simulations/base/kit/SimLook.js';

const T0 = 0.64;        // s - ball's schematic 2.0 m tube fall time (no air slowdown)
const GAP_WIN = 0.05;   // s - landing-time match tolerance
const ADVANCE_MS = 550; // pause after Round 1/2 win before opening next round
const BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];

// Never name round config variable `c` (BAR.md §4 contrast-lint heuristic: use `rc`).
const ROUND_CFGS = [
  { id: 'r1', short: 'R1', lock: 'air',  hint: 'Shrink sheet area',  portHint: 'Shrink sheet' },
  { id: 'r2', short: 'R2', lock: 'area', hint: 'Pump air out',       portHint: 'Pump air out' },
  { id: 'r3', short: 'R3', lock: 'none', hint: 'Use either or both', portHint: 'Both sliders open' },
];

function computeSheetTime(areaPct, airPct) {
  return T0 * (1 + 0.60 * (areaPct / 100) * (airPct / 100));
}

function fmtSec(val) {
  return val.toFixed(2) + ' s';
}

const CSS = SIM_LOOK_DOM_CSS + `
.gm.dt-wrap {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 6px 8px;
  background: var(--sim-bg-surface);
  border-radius: var(--sim-radius-md);
  font-family: var(--sim-font);
  color: var(--sim-label);
  box-sizing: border-box;
}
.gm.dt-wrap * { box-sizing: border-box; }

/* GameFrame button contract: BOTH .gm .tap and .gm .btn with explicit high-contrast tokens */
.gm .tap {
  min-height: 44px;
  cursor: pointer;
  user-select: none;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  font-family: var(--sim-font);
  color: var(--sim-label);
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-stroke) 72%, var(--sim-bg-deep));
  transition: border-color 140ms ease, background 140ms ease, transform 80ms ease;
}
.gm .tap:active:not(:disabled) { transform: translateY(calc(1.5px * var(--look-lip, 1))); }
.gm .tap:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
.gm .btn {
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  font-size: var(--sim-text-md);
  font-weight: 800;
  padding: 8px 14px;
}
.gm .tap.btn.dt-drop {
  width: 100%;
  background: var(--sim-accent);
  border-color: color-mix(in oklab, var(--sim-accent) 60%, var(--sim-label));
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  font-size: 16px;
  letter-spacing: 0.01em;
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-bg-deep));
}
.gm .tap.btn.dt-drop:disabled {
  background: var(--sim-bg-cell);
  border-color: var(--sim-stroke);
  color: color-mix(in oklab, var(--sim-label) 68%, var(--sim-bg-cell));
  box-shadow: none;
  cursor: default;
}

/* Slim top bar: R1 / R2 / R3 pills + 1-line prompt */
.dt-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-cell);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-surface));
}
.dt-rounds {
  display: flex;
  align-items: center;
  gap: 5px;
  flex: 0 0 auto;
}
.dt-rpill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-width: 40px;
  height: 26px;
  padding: 0 8px;
  border-radius: var(--sim-radius-pill);
  border: 2px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}
.dt-rpill[data-cur="1"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface));
}
.dt-rpill[data-won="1"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 22%, var(--sim-bg-surface));
}
.dt-prompt {
  margin: 0;
  flex: 1 1 auto;
  text-align: right;
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  line-height: 1.2;
}

/* Main 2-column desktop body */
.dt-main {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
  gap: 8px;
  align-items: stretch;
}
.dt-left {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.dt-tubes {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 8px;
}
.dt-tube-box {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.dt-tube {
  position: relative;
  height: 130px;
  padding: 5px 6px 6px;
  border-radius: var(--sim-radius-md);
  border: 2.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.dt-air {
  position: absolute;
  inset: 0;
  background: var(--sim-series-1);
  opacity: 0.34;
  pointer-events: none;
  transition: opacity 120ms ease;
}
.dt-shelf {
  position: relative;
  z-index: 1;
  width: 62%;
  height: 6px;
  border-radius: 3px;
  background: color-mix(in oklab, var(--sim-label) 28%, var(--sim-bg-surface));
}
.dt-lane {
  position: relative;
  z-index: 1;
  flex: 1 1 auto;
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding-top: 4px;
}
.dt-pad {
  position: relative;
  z-index: 1;
  width: 78%;
  height: 9px;
  border-radius: 4px;
  background: color-mix(in oklab, var(--sim-label) 36%, var(--sim-bg-surface));
}
.dt-paper {
  will-change: transform;
  background: var(--sim-gold);
  border: 2.5px solid color-mix(in oklab, var(--sim-gold) 42%, var(--sim-label));
  box-shadow: inset 0 2px 0 color-mix(in oklab, var(--sim-gold) 35%, var(--sim-bg-surface));
}
.dt-paper--sheet {
  width: 86px;
  height: 16px;
  border-radius: 4px;
}
.dt-paper--ball {
  width: 22px;
  height: 22px;
  border-radius: var(--sim-radius-pill);
}
.dt-tlabel {
  text-align: center;
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}

/* Time readout row */
.dt-readout {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-cell);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-surface));
}
.dt-times {
  display: flex;
  align-items: baseline;
  gap: 10px;
  flex-wrap: wrap;
}
.dt-tval {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dt-tval b {
  font-size: 15px;
  font-weight: 800;
  color: var(--sim-label);
  margin-left: 3px;
}
.dt-verdict {
  display: inline-flex;
  align-items: center;
  padding: 2px 10px;
  border-radius: var(--sim-radius-pill);
  border: 2px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}
.dt-verdict[data-state="win"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 24%, var(--sim-bg-surface));
}
.dt-verdict[data-state="miss"] {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 20%, var(--sim-bg-surface));
}

/* Right column: 2 compact slider cards + primary Drop button */
.dt-right {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 5px;
}
.dt-slcard {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 5px 8px;
}
.dt-slcard.is-locked {
  background: color-mix(in oklab, var(--sim-bg-cell) 72%, var(--sim-bg-surface));
}
.dt-sltop {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.dt-sllab {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  white-space: nowrap;
}
.dt-slval {
  font-size: 15px;
  font-weight: 800;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dt-fixed {
  display: inline-flex;
  align-items: center;
  padding: 1px 7px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 22%, var(--sim-bg-surface));
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  white-space: nowrap;
}
.dt-fixed[hidden], .dt-slval[hidden] { display: none; }
.dt-range {
  width: 100%;
  min-height: 20px;
  margin: 0;
  accent-color: var(--sim-accent);
  cursor: pointer;
}
.dt-range:disabled {
  opacity: 0.52;
  cursor: default;
}
.dt-ticks {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
  line-height: 1.05;
}

/* Compact 1-line schematic footer */
.dt-note {
  margin: 0;
  font-size: 14px;
  color: var(--sim-label-muted);
  text-align: center;
  line-height: 1.15;
}

/* Portrait phone layout (320 x <= 316, 1:1 scale at 390 so Drop >= 44px and stays above Focus bubble) */
.sim-dom-root--portrait.sim-ui {
  padding: 2px;
}
.sim-dom-root--portrait .gm.dt-wrap {
  padding: 3px 4px;
  gap: 3px;
}
.sim-dom-root--portrait .dt-head {
  padding: 2px 5px;
  gap: 4px;
}
.sim-dom-root--portrait .dt-rpill {
  min-width: 32px;
  height: 22px;
  padding: 0 5px;
  font-size: 14px;
}
.sim-dom-root--portrait .dt-prompt {
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.sim-dom-root--portrait .dt-main {
  grid-template-columns: minmax(0, 1fr);
  gap: 3px;
}
.sim-dom-root--portrait .dt-left {
  gap: 2px;
}
.sim-dom-root--portrait .dt-tubes {
  gap: 5px;
}
.sim-dom-root--portrait .dt-tube-box {
  gap: 1px;
}
.sim-dom-root--portrait .dt-tube {
  height: 68px;
  padding: 3px 5px 4px;
}
.sim-dom-root--portrait .dt-tlabel {
  line-height: 1.05;
}
.sim-dom-root--portrait .dt-readout {
  padding: 2px 5px;
  gap: 4px;
  flex-wrap: nowrap;
}
.sim-dom-root--portrait .dt-times {
  gap: 6px;
  flex-wrap: nowrap;
}
.sim-dom-root--portrait .dt-verdict {
  padding: 1px 6px;
}
.sim-dom-root--portrait .dt-right {
  gap: 3px;
}
.sim-dom-root--portrait .dt-slcard {
  padding: 2px 6px;
  gap: 1px;
}
.sim-dom-root--portrait .dt-ticks {
  display: none;
}
.sim-dom-root--portrait .dt-range {
  min-height: 44px;
}
.sim-dom-root--portrait .gm .tap.btn.dt-drop {
  order: -1;
  min-height: 44px;
  padding: 6px 12px;
}
.sim-dom-root--portrait .dt-note {
  display: none;
}
`;

export class DropTuneGameScene extends withChallenge(DomSimulation) {
  static WIDTH = 640;
  static HEIGHT = 336;
  static PORTRAIT_WIDTH = 320;
  static PORTRAIT_HEIGHT = 368;
  static FIT = true;
  static SETTING = 'none';
  static SELF_CHECKING = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static SCORING = { mode: 'accuracy' };
  static ARIA_LABEL =
    'Land Them Together mini-game: adjust sheet area and air in the tubes, then press Drop so the flat sheet and equal-mass crumpled ball land within 0.05 seconds across all three rounds.';
  static OBJECTIVE = {
    prompt: {
      en: 'Land the sheet and ball within 0.05 s across 3 rounds using the area and air sliders.',
    },
  };

  async setup() {
    this._round = 0;
    this._won = [false, false, false];
    this._area = 100;
    this._air = 100;
    this._together = false;
    this._animHandle = 0;
    this._fallRun = null;
    this._afterIds = new Set();
    this._requestedCheck = false;
    this._portrait = false;

    await super.setup();
    this.render({ css: CSS, html: this._buildHtml() });
    applyToneInks(this.root);

    const q = (sel) => this.root?.querySelector(sel);
    const qa = (sel) => [...(this.root?.querySelectorAll?.(sel) ?? [])];
    this._rPills = qa('[data-dt-round]');
    this._promptEl = q('#dt-prompt');
    this._airFills = qa('[data-dt-air]');
    this._sheetEl = q('#dt-obj-sheet');
    this._ballEl = q('#dt-obj-ball');
    this._sheetLane = q('#dt-lane-sheet');
    this._tSheetEl = q('#dt-t-sheet');
    this._tBallEl = q('#dt-t-ball');
    this._verdictEl = q('#dt-verdict');
    this._areaCard = q('#dt-card-area');
    this._airCard = q('#dt-card-air');
    this._areaFixed = q('#dt-fix-area');
    this._airFixed = q('#dt-fix-air');
    this._areaIn = q('#dt-area');
    this._airIn = q('#dt-air');
    this._areaVal = q('#dt-area-val');
    this._airVal = q('#dt-air-val');
    this._dropBtn = q('#dt-drop');

    this._onInput = (e) => {
      const id = e.target?.id;
      if (this.busy()) return;
      const rc = ROUND_CFGS[this._round];
      if (id === 'dt-area' && rc.lock !== 'area') {
        this._area = clamp(Math.round(Number(e.target.value) / 5) * 5, 5, 100);
      } else if (id === 'dt-air' && rc.lock !== 'air') {
        this._air = clamp(Math.round(Number(e.target.value) / 25) * 25, 0, 100);
      } else {
        return;
      }
      this._resetPositions();
      this._paint();
      this._paintVisuals();
    };

    this._onClick = (e) => {
      const btn = e.target?.closest?.('button[data-action="drop"]');
      if (!btn || btn.disabled || this.busy()) return;
      this._startDrop();
    };

    this.root.addEventListener('input', this._onInput);
    this.root.addEventListener('click', this._onClick);

    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this._onResize());
      this._ro.observe(this.root);
    }

    this._portrait = !!this.root?.classList.contains('sim-dom-root--portrait');
    this._paint();
    this._paintVisuals();
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  _buildHtml() {
    const pills = ROUND_CFGS.map((rc, i) =>
      `<span class="dt-rpill" data-dt-round="${i}" data-cur="${i === 0 ? '1' : '0'}" data-won="0">${rc.short}</span>`
    ).join('');

    return `<div class="gm dt-wrap">
      <div class="dt-head">
        <div class="dt-rounds" role="group" aria-label="Rounds">${pills}</div>
        <p class="dt-prompt" id="dt-prompt">${ROUND_CFGS[0].hint}</p>
      </div>

      <div class="dt-main">
        <div class="dt-left">
          <div class="dt-tubes">
            <div class="dt-tube-box">
              <div class="dt-tube" aria-label="Paper sheet drop tube">
                <div class="dt-air" data-dt-air="sheet"></div>
                <div class="dt-shelf" aria-hidden="true"></div>
                <div class="dt-lane" id="dt-lane-sheet">
                  <div class="dt-paper dt-paper--sheet" id="dt-obj-sheet"></div>
                </div>
                <div class="dt-pad" aria-hidden="true"></div>
              </div>
              <span class="dt-tlabel">Paper sheet</span>
            </div>
            <div class="dt-tube-box">
              <div class="dt-tube" aria-label="Crumpled paper ball drop tube">
                <div class="dt-air" data-dt-air="ball"></div>
                <div class="dt-shelf" aria-hidden="true"></div>
                <div class="dt-lane" id="dt-lane-ball">
                  <div class="dt-paper dt-paper--ball" id="dt-obj-ball"></div>
                </div>
                <div class="dt-pad" aria-hidden="true"></div>
              </div>
              <span class="dt-tlabel">Crumpled ball</span>
            </div>
          </div>

          <div class="dt-readout" aria-live="polite">
            <div class="dt-times">
              <span class="dt-tval">Sheet:<b id="dt-t-sheet">--</b></span>
              <span class="dt-tval">Ball:<b id="dt-t-ball">--</b></span>
            </div>
            <span class="dt-verdict" id="dt-verdict" data-state="idle">Ready</span>
          </div>
        </div>

        <div class="dt-right">
          <section class="sim-card dt-slcard" id="dt-card-area">
            <div class="dt-sltop">
              <label class="dt-sllab" for="dt-area">Sheet area</label>
              <span class="dt-slval" id="dt-area-val">100%</span>
              <span class="dt-fixed" id="dt-fix-area" hidden>Fixed at 100%</span>
            </div>
            <input id="dt-area" class="dt-range" type="range" min="5" max="100" step="5" value="100" aria-label="Sheet area percent">
            <div class="dt-ticks"><span>5%</span><span>50%</span><span>100%</span></div>
          </section>

          <section class="sim-card dt-slcard" id="dt-card-air">
            <div class="dt-sltop">
              <label class="dt-sllab" for="dt-air">Air in tubes</label>
              <span class="dt-slval" id="dt-air-val">100%</span>
              <span class="dt-fixed" id="dt-fix-air" hidden>Fixed at 100%</span>
            </div>
            <input id="dt-air" class="dt-range" type="range" min="0" max="100" step="25" value="100" aria-label="Air in tubes percent">
            <div class="dt-ticks"><span>0%</span><span>50%</span><span>100%</span></div>
          </section>

          <button id="dt-drop" class="tap btn dt-drop" type="button" data-action="drop">Drop</button>
        </div>
      </div>

      <p class="dt-note">Equal-mass paper in both tubes — match times within 0.05 s.</p>
    </div>`;
  }

  after(ms, fn) {
    const id = setTimeout(() => {
      this._afterIds.delete(id);
      if (this.root) fn();
    }, ms);
    this._afterIds.add(id);
    return () => {
      clearTimeout(id);
      this._afterIds.delete(id);
    };
  }

  _clearTimers() {
    if (this._animHandle && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animHandle);
    }
    this._animHandle = 0;
    this._fallRun = null;
    for (const id of this._afterIds) clearTimeout(id);
    this._afterIds.clear();
  }

  busy() {
    return this._animHandle !== 0 || this._afterIds.size > 0;
  }

  _travelPx() {
    const laneH = this._sheetLane?.clientHeight || (this._portrait ? 72 : 120);
    const objH = 22;
    return Math.max(36, laneH - objH - 4);
  }

  _resetPositions() {
    if (this._sheetEl) this._sheetEl.style.transform = 'translateY(0px)';
    if (this._ballEl) this._ballEl.style.transform = 'translateY(0px)';
  }

  _startDrop() {
    this._clearTimers();
    const roundIdx = this._round;
    const tBall = T0;
    const tSheet = computeSheetTime(this._area, this._air);
    const travel = this._travelPx();

    this._together = false;
    this._resetPositions();
    if (this._tSheetEl) this._tSheetEl.textContent = '--';
    if (this._tBallEl) this._tBallEl.textContent = '--';
    if (this._verdictEl) {
      this._verdictEl.textContent = 'Falling...';
      this._verdictEl.dataset.state = 'idle';
    }

    const reduce = typeof matchMedia === 'function'
      && matchMedia('(prefers-reduced-motion: reduce)').matches;

    const run = {
      round: roundIdx,
      tBall,
      tSheet,
      travel,
      t0: null,
      ballLanded: false,
    };

    if (reduce || typeof requestAnimationFrame !== 'function') {
      if (this._ballEl) this._ballEl.style.transform = `translateY(${travel.toFixed(1)}px)`;
      if (this._sheetEl) this._sheetEl.style.transform = `translateY(${travel.toFixed(1)}px)`;
      if (this._tBallEl) this._tBallEl.textContent = fmtSec(tBall);
      this._finishDrop(run);
      return;
    }

    this._fallRun = run;
    this._paint(); // locks Drop & sliders while falling

    const tick = (ts) => {
      this._animHandle = 0;
      const an = this._fallRun;
      if (!an || !this.root) return;
      if (an.t0 === null) an.t0 = ts;
      const elapsed = Math.max(0, (ts - an.t0) / 1000);

      const uBall = clamp(elapsed / an.tBall, 0, 1);
      const uSheet = clamp(elapsed / an.tSheet, 0, 1);
      const yBall = uBall * uBall * an.travel;
      const ySheet = uSheet * uSheet * an.travel;

      if (this._ballEl) this._ballEl.style.transform = `translateY(${yBall.toFixed(1)}px)`;
      if (this._sheetEl) this._sheetEl.style.transform = `translateY(${ySheet.toFixed(1)}px)`;

      if (!an.ballLanded && elapsed >= an.tBall) {
        an.ballLanded = true;
        if (this._tBallEl) this._tBallEl.textContent = fmtSec(an.tBall);
      }

      if (elapsed >= an.tSheet) {
        if (!an.ballLanded && this._tBallEl) this._tBallEl.textContent = fmtSec(an.tBall);
        if (this._ballEl) this._ballEl.style.transform = `translateY(${an.travel.toFixed(1)}px)`;
        if (this._sheetEl) this._sheetEl.style.transform = `translateY(${an.travel.toFixed(1)}px)`;
        this._fallRun = null;
        this._finishDrop(an);
        return;
      }

      this._animHandle = requestAnimationFrame(tick);
    };
    this._animHandle = requestAnimationFrame(tick);
  }

  _finishDrop(an) {
    const gap = an.tSheet - an.tBall;
    const ok = gap <= GAP_WIN + 1e-9;
    this._together = ok;

    if (this._tSheetEl) this._tSheetEl.textContent = fmtSec(an.tSheet);
    if (this._tBallEl) this._tBallEl.textContent = fmtSec(an.tBall);
    if (this._verdictEl) {
      this._verdictEl.textContent = ok ? 'Landed together!' : `Gap: ${fmtSec(gap)}`;
      this._verdictEl.dataset.state = ok ? 'win' : 'miss';
    }

    if (ok && !this._won[an.round]) {
      this._won[an.round] = true;
      this.celebrate(an.round);

      if (an.round < ROUND_CFGS.length - 1) {
        this._paint();
        this.after(ADVANCE_MS, () => {
          this._round = an.round + 1;
          this._area = 100;
          this._air = 100;
          this._together = false;
          this._resetPositions();
          if (this._tSheetEl) this._tSheetEl.textContent = '--';
          if (this._tBallEl) this._tBallEl.textContent = '--';
          if (this._verdictEl) {
            this._verdictEl.textContent = 'Ready';
            this._verdictEl.dataset.state = 'idle';
          }
          this._paint();
          this._paintVisuals();
        });
        return;
      }

      // Round 3 cleared -> complete objective & notify host once
      if (!this._requestedCheck) {
        this._requestedCheck = true;
        this.requestCheck?.();
      }
    }

    this._paint();
  }

  celebrate(roundIdx = this._round) {
    if (!this.root) return;
    burst(this.root, 20, { el: this._verdictEl || this.root, key: `drop-r${roundIdx}` });
  }

  _paint() {
    if (!this.root) return;
    const rc = ROUND_CFGS[this._round];
    const allWon = this._won.every(Boolean);
    const isBusy = this.busy();
    const lockArea = rc.lock === 'area';
    const lockAir = rc.lock === 'air';

    this._rPills?.forEach((el, i) => {
      const won = !!this._won[i];
      el.dataset.cur = i === this._round && !allWon ? '1' : '0';
      el.dataset.won = won ? '1' : '0';
      el.textContent = won ? `${ROUND_CFGS[i].short} \u2713` : ROUND_CFGS[i].short;
      if (i === this._round && !allWon) el.setAttribute('aria-current', 'step');
      else el.removeAttribute('aria-current');
    });

    if (this._promptEl) {
      this._promptEl.textContent = allWon
        ? 'All 3 matched!'
        : (this._portrait ? rc.portHint : rc.hint);
    }

    if (this._areaIn) {
      this._areaIn.value = String(this._area);
      this._areaIn.disabled = lockArea || isBusy;
    }
    if (this._airIn) {
      this._airIn.value = String(this._air);
      this._airIn.disabled = lockAir || isBusy;
    }
    if (this._areaVal) {
      this._areaVal.textContent = `${this._area}%`;
      this._areaVal.hidden = lockArea;
    }
    if (this._airVal) {
      this._airVal.textContent = `${this._air}%`;
      this._airVal.hidden = lockAir;
    }
    if (this._areaFixed) this._areaFixed.hidden = !lockArea;
    if (this._airFixed) this._airFixed.hidden = !lockAir;
    this._areaCard?.classList.toggle('is-locked', lockArea);
    this._airCard?.classList.toggle('is-locked', lockAir);

    if (this._dropBtn) {
      this._dropBtn.disabled = isBusy;
      this._dropBtn.textContent = isBusy ? 'Dropping...' : 'Drop';
    }
    this._paintRanges();
  }

  _paintVisuals() {
    if (!this.root) return;
    const normArea = (this._area - 5) / 95;
    if (this._sheetEl) {
      const minW = this._portrait ? 20 : 22;
      const maxW = this._portrait ? 74 : 86;
      const w = minW + (maxW - minW) * normArea;
      const h = 21 - 5 * normArea;
      const rad = 11 - 7 * normArea;
      this._sheetEl.style.width = `${w.toFixed(1)}px`;
      this._sheetEl.style.height = `${h.toFixed(1)}px`;
      this._sheetEl.style.borderRadius = `${rad.toFixed(1)}px`;
    }
    const mistOp = (0.34 * (this._air / 100)).toFixed(3);
    for (const el of this._airFills || []) {
      el.style.opacity = mistOp;
    }
  }

  _onResize() {
    if (!this.root) return;
    const isPort = this.root.classList.contains('sim-dom-root--portrait');
    if (isPort !== this._portrait) {
      this._portrait = isPort;
      this._paintVisuals();
    }
  }

  checkObjective() {
    if (!this._won.every(Boolean)) return null;
    return { ok: true };
  }

  resetChallenge() {
    super.resetChallenge();
    this._clearTimers();
    this._round = 0;
    this._won = [false, false, false];
    this._area = 100;
    this._air = 100;
    this._together = false;
    this._requestedCheck = false;
    this._resetPositions();
    if (this._tSheetEl) this._tSheetEl.textContent = '--';
    if (this._tBallEl) this._tBallEl.textContent = '--';
    if (this._verdictEl) {
      this._verdictEl.textContent = 'Ready';
      this._verdictEl.dataset.state = 'idle';
    }
    this._paint();
    this._paintVisuals();
  }

  testState() {
    const rc = ROUND_CFGS[this._round];
    return {
      round: this._round,
      won: this._won.map((w) => (w ? '1' : '0')).join(''),
      areaPct: this._area,
      airPct: this._air,
      together: this._together,
      locked: rc.lock === 'none' ? '' : rc.lock,
      busy: this.busy(),
      solved: !!this.solved,
      inputs: 'area,air',
    };
  }

  destroy() {
    this._clearTimers();
    if (this._ro) {
      this._ro.disconnect();
      this._ro = null;
    }
    if (this.root && this._onInput) {
      this.root.removeEventListener('input', this._onInput);
      this.root.removeEventListener('click', this._onClick);
    }
    super.destroy();
  }
}
