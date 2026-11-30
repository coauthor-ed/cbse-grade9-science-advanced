/**
 * GravityProbeGameScene - L07 s07 mini-game@1 ("Two Ways to One g").
 * Compact fold-safe 2-column side-by-side DOM mini-game (both desktop & phone).
 * Three rounds: target g = 7.35, 5.88, 4.90 m/s² (match band ±0.05 m/s²).
 * Left column: tower probe above surface, g(h) = 9.8 * (6400 / (6400 + h))².
 * Right column: shaft probe below surface, g(d) = 9.8 * (1 - d / 6400).
 * Tie level L2: BOTH probes must match the target g to clear each round.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { SIM_LOOK_DOM_CSS, applyToneInks, burst } from 'simulations/base/kit/SimLookDom.js';
import { clamp } from 'simulations/base/kit/SimLook.js';

const G0 = 9.8;
const R_KM = 6400;
const BAND = 0.05;
const TARGETS = [7.35, 5.88, 4.9];
const H_MAX = 4000;
const D_MAX = 6400;
const WIN_PAUSE_MS = 600;

const gTower = (h) => G0 * (R_KM / (R_KM + h)) ** 2;
const gShaft = (d) => G0 * (1 - d / R_KM);
const matches = (g, t) => Math.abs(g - t) <= BAND + 1e-9;
const r2 = (x) => Number(x.toFixed(2));

function towerSvg(h, hit) {
  const frac = clamp(h / H_MAX, 0, 1);
  const surfY = 62;
  const maxTower = 38;
  const towerH = 6 + frac * maxTower;
  const topY = surfY - towerH;
  const probeY = topY - 7;

  // Horizontal lattice rungs along the tower
  let rungs = '';
  for (let y = surfY - 6; y > topY + 2; y -= 7) {
    rungs += `<line x1="105" y1="${y.toFixed(1)}" x2="115" y2="${y.toFixed(1)}" stroke="var(--sim-bg-surface)" stroke-width="1.4" opacity="0.7"/>`;
  }

  return `<svg class="gp-svg" viewBox="0 0 220 76" role="img" aria-label="Tower schematic at ${h} km above Earth surface">
    <rect x="0" y="0" width="220" height="76" rx="10" class="gp-space-bg"/>
    <circle cx="24" cy="14" r="1.6" class="gp-star"/>
    <circle cx="58" cy="24" r="1.3" class="gp-star"/>
    <circle cx="174" cy="15" r="1.6" class="gp-star"/>
    <circle cx="196" cy="32" r="1.3" class="gp-star"/>
    <circle cx="38" cy="42" r="1.2" class="gp-star"/>
    <circle cx="184" cy="46" r="1.4" class="gp-star"/>
    <circle cx="110" cy="228" r="170" class="gp-earth-arc"/>
    <path d="M 16 67 Q 110 52 204 67" fill="none" class="gp-earth-hi"/>
    <rect x="95" y="${(surfY - 3).toFixed(1)}" width="30" height="6" rx="3" class="gp-base"/>
    <rect id="gp-tw" x="105" y="${topY.toFixed(1)}" width="10" height="${towerH.toFixed(1)}" rx="3" class="gp-tower"/>
    ${rungs}
    ${hit ? `<circle cx="110" cy="${probeY.toFixed(1)}" r="12" class="gp-hit-ring"/>` : ''}
    <g id="gp-hp" transform="translate(110 ${probeY.toFixed(1)})">
      <rect x="-7" y="-7" width="14" height="14" rx="5" class="gp-probe"/>
      <circle cx="-1.8" cy="-1.8" r="2.2" class="gp-probe-glint"/>
    </g>
  </svg>`;
}

function shaftSvg(d, hit) {
  const frac = clamp(d / D_MAX, 0, 1);
  const cx = 110;
  const cy = 38;
  const outerR = 31;
  const innerR = Math.max(3.5, outerR * (1 - frac));
  const surfY = cy - outerR;
  const probeY = surfY + frac * outerR;
  const shaftH = Math.max(4, probeY - surfY);

  return `<svg class="gp-svg" viewBox="0 0 220 76" role="img" aria-label="Earth cutaway schematic at ${d} km shaft depth">
    <rect x="0" y="0" width="220" height="76" rx="10" class="gp-cut-bg"/>
    <circle cx="${cx}" cy="${cy}" r="${outerR}" class="gp-shell"/>
    <circle cx="${cx}" cy="${cy}" r="${innerR.toFixed(1)}" class="gp-core"/>
    ${innerR > 9 ? `<circle cx="${(cx - innerR * 0.28).toFixed(1)}" cy="${(cy - innerR * 0.28).toFixed(1)}" r="${(innerR * 0.22).toFixed(1)}" class="gp-core-hi"/>` : ''}
    <rect id="gp-sh" x="${cx - 4}" y="${(surfY - 1).toFixed(1)}" width="8" height="${(shaftH + 2).toFixed(1)}" rx="2.5" class="gp-shaft"/>
    <circle cx="${cx}" cy="${cy}" r="2.8" class="gp-centre-dot"/>
    ${hit ? `<circle cx="${cx}" cy="${probeY.toFixed(1)}" r="10.5" class="gp-hit-ring"/>` : ''}
    <g id="gp-dp" transform="translate(${cx} ${probeY.toFixed(1)})">
      <rect x="-6" y="-6" width="12" height="12" rx="4.5" class="gp-probe"/>
      <circle cx="-1.6" cy="-1.6" r="1.9" class="gp-probe-glint"/>
    </g>
  </svg>`;
}

const CSS = SIM_LOOK_DOM_CSS + `
.gm.gp-wrap {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 5px 7px;
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font-family: var(--sim-font);
  border-radius: var(--sim-radius-md);
  box-sizing: border-box;
}
.gm.gp-wrap * { box-sizing: border-box; }

/* Top target bar */
.gp-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 8px;
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-cell);
  border: 2px solid color-mix(in oklab, var(--sim-accent) 60%, var(--sim-stroke));
}
.gp-bar.is-win {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
}
.gp-bar-left {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.gp-round-pill {
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-surface);
  border: 2px solid var(--sim-accent);
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}
.gp-pips {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.gp-pip {
  width: 22px;
  height: 22px;
  border-radius: var(--sim-radius-pill);
  border: 2px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 800;
}
.gp-pip[data-cur="1"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface));
}
.gp-pip[data-won="1"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 24%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.gp-bar-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 0;
}
.gp-target {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 17px;
  font-weight: 800;
  line-height: 1.2;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.gp-status {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.2;
  color: var(--sim-good);
  white-space: nowrap;
}
.gp-status:empty { display: none; }

/* 2-column side-by-side grid on BOTH desktop & phone */
.gp-cols {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 7px;
  min-width: 0;
}
.gp-col {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 5px 6px;
  min-width: 0;
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface);
  border: 2px solid var(--sim-stroke);
  box-shadow: 0 calc(3px * var(--look-lip, 1)) 0 var(--sim-stroke);
}
.gp-col.is-hit {
  border-color: var(--sim-good);
  box-shadow: 0 calc(3px * var(--look-lip, 1)) 0 var(--sim-good);
}

.gp-svg-box {
  width: 100%;
  border-radius: var(--sim-radius-sm);
  overflow: hidden;
  border: 1.5px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
}
.gp-svg-box--tower {
  background: color-mix(in oklab, var(--sim-series-1) 18%, var(--sim-bg-deep));
}
.gp-svg-box--shaft {
  background: color-mix(in oklab, var(--sim-series-2) 10%, var(--sim-bg-deep));
}
.gp-svg {
  display: block;
  width: 100%;
  height: 74px;
}

/* SVG schematic tokens (light & dark safe) */
.gp-space-bg {
  fill: color-mix(in oklab, var(--sim-series-1) 18%, var(--sim-bg-deep));
}
.gp-cut-bg {
  fill: color-mix(in oklab, var(--sim-series-2) 10%, var(--sim-bg-deep));
}
.gp-star {
  fill: var(--sim-gold);
  opacity: 0.72;
}
.gp-earth-arc {
  fill: var(--sim-series-1);
  stroke: color-mix(in oklab, var(--sim-series-1) 60%, black);
  stroke-width: 2.5;
}
.gp-earth-hi {
  stroke: color-mix(in oklab, var(--sim-series-1) 50%, white);
  stroke-width: 3;
  opacity: 0.45;
  stroke-linecap: round;
}
.gp-base {
  fill: color-mix(in oklab, var(--sim-series-4) 75%, var(--sim-label));
  stroke: var(--sim-label);
  stroke-width: 1.5;
}
.gp-tower {
  fill: var(--sim-series-4);
  stroke: var(--sim-label);
  stroke-width: 1.8;
}
.gp-shell {
  fill: color-mix(in oklab, var(--sim-series-1) 26%, var(--sim-bg-surface));
  stroke: var(--sim-label-muted);
  stroke-width: 2;
  stroke-dasharray: 5 4;
}
.gp-core {
  fill: var(--sim-series-2);
  stroke: color-mix(in oklab, var(--sim-series-2) 60%, black);
  stroke-width: 2;
}
.gp-core-hi {
  fill: color-mix(in oklab, var(--sim-series-2) 45%, white);
  opacity: 0.55;
}
.gp-shaft {
  fill: var(--sim-bg-deep);
  stroke: var(--sim-label-muted);
  stroke-width: 1.4;
}
.gp-centre-dot {
  fill: var(--sim-label);
}
.gp-probe {
  fill: var(--sim-gold);
  stroke: var(--sim-label);
  stroke-width: 2;
}
.gp-probe-glint {
  fill: color-mix(in oklab, var(--sim-gold) 35%, white);
}
.gp-hit-ring {
  fill: color-mix(in oklab, var(--sim-good) 28%, transparent);
  stroke: var(--sim-good);
  stroke-width: 2.5;
}

/* Gauge readout strip (single row on desktop, compact spaced stack on portrait) */
.gp-gauge {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 4px 7px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-cell);
  border: 1.5px solid color-mix(in oklab, var(--sim-stroke) 70%, transparent);
}
.gp-col.is-hit .gp-gauge {
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
  border-color: var(--sim-good);
}
.gp-gauge-txt {
  display: flex;
  flex-direction: row;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  flex: 1;
  min-width: 0;
}
.gp-gauge-lab {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.25;
  white-space: nowrap;
}
.gp-gauge-val {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 16px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.gp-tick {
  flex: none;
  width: 24px;
  height: 24px;
  border-radius: var(--sim-radius-pill);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 800;
  background: var(--sim-bg-surface);
  border: 2px solid var(--sim-stroke);
  color: var(--sim-label-muted);
}
.gp-tick[data-ok="1"] {
  border-color: var(--sim-good);
  background: var(--sim-good);
  color: var(--sim-ink-on-good, var(--sim-bg-deep));
}

/* Slider block: explicit high-contrast var(--sim-label) on var(--sim-bg-surface) */
.gp-ctrl {
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 2px 5px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-surface);
}
.gp-ctrl-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px;
}
.gp-ctrl-lab {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  background: var(--sim-bg-surface);
  line-height: 1.2;
  white-space: nowrap;
}
.gp-ctrl-val {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  background: var(--sim-bg-surface);
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.gp-range {
  width: 100%;
  min-height: 44px;
  margin: 0;
  accent-color: var(--sim-accent);
}

/* Slim single-line footer */
.gp-foot {
  margin: 0;
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--sim-label-muted);
  background: var(--sim-bg-surface);
}

/* Portrait phone tuning (348 x <= 290, 2-col stays side-by-side, text >= 14px, 44px range touch) */
.sim-dom-root--portrait .gm.gp-wrap {
  padding: 4px 5px;
  gap: 3px;
}
.sim-dom-root--portrait .gp-bar {
  padding: 3px 6px;
  flex-wrap: nowrap;
  gap: 4px;
}
.sim-dom-root--portrait .gp-round-pill {
  font-size: 14px;
  padding: 2px 6px;
}
.sim-dom-root--portrait .gp-pip {
  width: 20px;
  height: 20px;
  font-size: 14px;
}
.sim-dom-root--portrait .gp-target {
  font-size: 15px;
}
.sim-dom-root--portrait .gp-cols {
  gap: 5px;
}
.sim-dom-root--portrait .gp-col {
  padding: 4px 4px;
  gap: 3px;
}
.sim-dom-root--portrait .gp-svg {
  height: 60px;
}
.sim-dom-root--portrait .gp-gauge {
  padding: 3px 4px;
  gap: 3px;
}
.sim-dom-root--portrait .gp-gauge-txt {
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
}
.sim-dom-root--portrait .gp-gauge-lab {
  font-size: 14px;
}
.sim-dom-root--portrait .gp-gauge-val {
  font-size: 15px;
}
.sim-dom-root--portrait .gp-tick {
  width: 22px;
  height: 22px;
  font-size: 14px;
}
.sim-dom-root--portrait .gp-ctrl {
  padding: 2px 3px;
  gap: 0;
}
.sim-dom-root--portrait .gp-ctrl-head {
  flex-direction: row;
  align-items: baseline;
  justify-content: space-between;
  gap: 4px;
}
.sim-dom-root--portrait .gp-ctrl-lab {
  font-size: 14px;
}
.sim-dom-root--portrait .gp-ctrl-val {
  font-size: 14px;
}
.sim-dom-root--portrait .gp-foot {
  font-size: 14px;
}
`;

export class GravityProbeGameScene extends withChallenge(DomSimulation) {
  static WIDTH = 560;
  static HEIGHT = 305;
  static PORTRAIT_WIDTH = 348;
  static PORTRAIT_HEIGHT = 295;
  static FIT = true;
  static SETTING = 'none';
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static CONTROLS = [];
  static SCORING = { mode: 'accuracy' };
  static ARIA_LABEL =
    'Two Ways to One g mini-game: three rounds. Set tower height and shaft depth so both Tower g and Shaft g match the round target g within 0.05 m/s².';
  static OBJECTIVE =
    "Match both the tower and shaft gauges to each round's target g across 3 rounds.";

  _winTimer = null;

  after(ms, fn) {
    this._clearTimer();
    this._winTimer = setTimeout(() => {
      this._winTimer = null;
      if (this.root && this._st) fn();
    }, ms);
  }

  _clearTimer() {
    if (this._winTimer != null) {
      clearTimeout(this._winTimer);
      this._winTimer = null;
    }
  }

  async setup() {
    this._st = {
      round: 1,
      won: [false, false, false],
      h: 0,
      d: 0,
      advancing: false,
      statusMsg: '',
      done: false,
      checked: false,
    };

    await super.setup();
    this.render({
      css: CSS,
      html: `<div class="gm gp-wrap">
        <div class="gp-bar" id="gp-bar" data-spn="target-card">
          <div class="gp-bar-left">
            <span class="gp-round-pill" id="gp-round" data-spn="round-tag">Round 1/3</span>
            <div class="gp-pips" id="gp-pips" aria-label="Rounds completed">
              <span class="gp-pip" data-pip="0" data-cur="1" data-won="0">1</span>
              <span class="gp-pip" data-pip="1" data-cur="0" data-won="0">2</span>
              <span class="gp-pip" data-pip="2" data-cur="0" data-won="0">3</span>
            </div>
          </div>
          <div class="gp-bar-right">
            <span class="gp-target" id="gp-target">Target g: 7.35 m/s\u00b2</span>
            <span class="gp-status" id="gp-status" aria-live="polite"></span>
          </div>
        </div>

        <div class="gp-cols">
          <section class="gp-col" id="gp-col-h">
            <div class="gp-svg-box gp-svg-box--tower" id="gp-svg-h">${towerSvg(0, false)}</div>
            <div class="gp-gauge">
              <div class="gp-gauge-txt">
                <span class="gp-gauge-lab">Tower g</span>
                <span class="gp-gauge-val" id="gp-gh">9.80 m/s\u00b2</span>
              </div>
              <span class="gp-tick" id="gp-tick-h" data-ok="0" aria-label="Tower probe match">\u2014</span>
            </div>
            <div class="gp-ctrl">
              <div class="gp-ctrl-head">
                <label class="gp-ctrl-lab" for="spn-h">Height</label>
                <span class="gp-ctrl-val" id="h-val" data-spn="h-val">0 km</span>
              </div>
              <input id="spn-h" class="gp-range" type="range" min="0" max="${H_MAX}" step="10" value="0" aria-label="Tower height in kilometres" aria-valuetext="0 km">
            </div>
          </section>

          <section class="gp-col" id="gp-col-d">
            <div class="gp-svg-box gp-svg-box--shaft" id="gp-svg-d">${shaftSvg(0, false)}</div>
            <div class="gp-gauge">
              <div class="gp-gauge-txt">
                <span class="gp-gauge-lab">Shaft g</span>
                <span class="gp-gauge-val" id="gp-gd">9.80 m/s\u00b2</span>
              </div>
              <span class="gp-tick" id="gp-tick-d" data-ok="0" aria-label="Shaft probe match">\u2014</span>
            </div>
            <div class="gp-ctrl">
              <div class="gp-ctrl-head">
                <label class="gp-ctrl-lab" for="spn-d">Depth</label>
                <span class="gp-ctrl-val" id="d-val" data-spn="d-val">0 km</span>
              </div>
              <input id="spn-d" class="gp-range" type="range" min="0" max="${D_MAX}" step="10" value="0" aria-label="Shaft depth in kilometres" aria-valuetext="0 km">
            </div>
          </section>
        </div>

        <p class="gp-foot">Match both within \u00b10.05 m/s\u00b2 \u00b7 uniform density</p>
      </div>`,
    });
    applyToneInks(this.root);

    const q = (sel) => this.root?.querySelector(sel);
    this._barEl = q('#gp-bar');
    this._roundEl = q('#gp-round');
    this._pipEls = [...(this.root?.querySelectorAll('[data-pip]') ?? [])];
    this._targetEl = q('#gp-target');
    this._statusEl = q('#gp-status');
    this._colH = q('#gp-col-h');
    this._colD = q('#gp-col-d');
    this._svgH = q('#gp-svg-h');
    this._svgD = q('#gp-svg-d');
    this._ghEl = q('#gp-gh');
    this._gdEl = q('#gp-gd');
    this._tickH = q('#gp-tick-h');
    this._tickD = q('#gp-tick-d');
    this._hIn = q('#spn-h');
    this._dIn = q('#spn-d');
    this._hValEl = q('#h-val');
    this._dValEl = q('#d-val');

    this._inputHandler = (e) => {
      const id = e.target?.id;
      if (id === 'spn-h') this._onInput('h', e.target.value);
      else if (id === 'spn-d') this._onInput('d', e.target.value);
    };
    this.root.addEventListener('input', this._inputHandler);

    this._setSlider('h', 0);
    this._setSlider('d', 0);
    this._sync();
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  _onInput(name, value) {
    const st = this._st;
    if (!st || st.advancing) return;
    const v = Number(value);
    if (!Number.isFinite(v)) return;
    if (name === 'h') {
      st.h = clamp(Math.round(v), 0, H_MAX);
      if (this._hValEl) this._hValEl.textContent = `${st.h} km`;
      this._hIn?.setAttribute('aria-valuetext', `${st.h} km`);
    } else if (name === 'd') {
      st.d = clamp(Math.round(v), 0, D_MAX);
      if (this._dValEl) this._dValEl.textContent = `${st.d} km`;
      this._dIn?.setAttribute('aria-valuetext', `${st.d} km`);
    } else {
      return;
    }
    this._sync();
    this._maybeWin();
  }

  _setSlider(action, v) {
    const el = action === 'h' ? this._hIn : this._dIn;
    const valEl = action === 'h' ? this._hValEl : this._dValEl;
    if (el) {
      el.value = String(v);
      const min = Number(el.min || 0);
      const max = Number(el.max || 100);
      const pct = max > min ? ((v - min) / (max - min)) * 100 : 0;
      el.style.setProperty('--sim-range-p', `${clamp(pct, 0, 100).toFixed(1)}%`);
      el.setAttribute('aria-valuetext', `${v} km`);
    }
    if (valEl) valEl.textContent = `${v} km`;
  }

  _setSlidersLocked(locked) {
    if (this._hIn) this._hIn.disabled = locked;
    if (this._dIn) this._dIn.disabled = locked;
  }

  _maybeWin() {
    const st = this._st;
    if (!st || st.done || st.advancing) return;
    const target = TARGETS[st.round - 1];
    if (!(matches(gTower(st.h), target) && matches(gShaft(st.d), target))) return;

    const wonRound = st.round;
    st.won[wonRound - 1] = true;

    if (wonRound < 3) {
      st.advancing = true;
      st.statusMsg = `Round ${wonRound} matched!`;
      this._setSlidersLocked(true);
      this._sync();
      this._celebrate();
      this.after(WIN_PAUSE_MS, () => {
        if (!this._st) return;
        this._st.advancing = false;
        this._st.round = wonRound + 1;
        this._st.h = 0;
        this._st.d = 0;
        this._st.statusMsg = '';
        this._setSlidersLocked(false);
        this._setSlider('h', 0);
        this._setSlider('d', 0);
        this._sync();
      });
    } else {
      st.done = true;
      st.statusMsg = 'All 3 rounds matched!';
      this._sync();
      this._celebrate();
      if (!st.checked) {
        st.checked = true;
        this.requestCheck?.();
      }
    }
  }

  _sync() {
    const st = this._st;
    if (!st || !this.root) return;
    const target = TARGETS[st.round - 1];
    const gh = gTower(st.h);
    const gd = gShaft(st.d);
    const hitH = matches(gh, target);
    const hitD = matches(gd, target);

    if (this._roundEl) {
      this._roundEl.textContent = st.done ? 'Round 3/3' : `Round ${st.round}/3`;
    }
    if (this._targetEl) {
      this._targetEl.textContent = `Target g: ${target.toFixed(2)} m/s\u00b2`;
    }
    if (this._statusEl) {
      this._statusEl.textContent = st.statusMsg;
    }
    this._barEl?.classList.toggle('is-win', st.done || st.advancing);

    this._pipEls?.forEach((el, i) => {
      const won = st.won[i];
      el.dataset.won = won ? '1' : '0';
      el.dataset.cur = !st.done && i === st.round - 1 ? '1' : '0';
      el.textContent = won ? '\u2713' : String(i + 1);
    });

    if (this._ghEl) this._ghEl.textContent = `${gh.toFixed(2)} m/s\u00b2`;
    if (this._gdEl) this._gdEl.textContent = `${gd.toFixed(2)} m/s\u00b2`;
    if (this._tickH) {
      this._tickH.textContent = hitH ? '\u2713' : '\u2014';
      this._tickH.dataset.ok = hitH ? '1' : '0';
    }
    if (this._tickD) {
      this._tickD.textContent = hitD ? '\u2713' : '\u2014';
      this._tickD.dataset.ok = hitD ? '1' : '0';
    }
    this._colH?.classList.toggle('is-hit', hitH);
    this._colD?.classList.toggle('is-hit', hitD);

    if (this._svgH) this._svgH.innerHTML = towerSvg(st.h, hitH);
    if (this._svgD) this._svgD.innerHTML = shaftSvg(st.d, hitD);
  }

  _celebrate() {
    if (this.root && this._barEl) burst(this.root, 18, this._barEl);
  }

  checkObjective() {
    return this._st && this._st.done ? { ok: true } : null;
  }

  resetChallenge() {
    super.resetChallenge();
    this._clearTimer();
    this._st = {
      round: 1,
      won: [false, false, false],
      h: 0,
      d: 0,
      advancing: false,
      statusMsg: '',
      done: false,
      checked: false,
    };
    this._setSlidersLocked(false);
    this._setSlider('h', 0);
    this._setSlider('d', 0);
    this._sync();
  }

  testState() {
    const st = this._st;
    return {
      round: st.round,
      target: TARGETS[st.round - 1],
      h: st.h,
      d: st.d,
      gh: r2(gTower(st.h)),
      gd: r2(gShaft(st.d)),
      won1: st.won[0],
      won2: st.won[1],
      won3: st.won[2],
      advancing: st.advancing,
      done: st.done,
    };
  }

  destroy() {
    this._clearTimer();
    if (this.root && this._inputHandler) {
      this.root.removeEventListener('input', this._inputHandler);
    }
    this._st = null;
    super.destroy();
  }
}
