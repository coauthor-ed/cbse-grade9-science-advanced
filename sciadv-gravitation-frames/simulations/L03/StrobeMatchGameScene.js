// StrobeMatchGameScene.js - L03 s09 mini-game (tie level L2): match three real strobe strips
// (started from rest, already rolling, slowing down) by tuning starting speed u (m/s) and
// acceleration a (m/s²) so all three hollow predicted rings land on the solid evidence marks
// at t = 1, 2, 3 s (s = ut + 1/2 at²). Compact fold-safe DOM+SVG board with animated car &
// strobe playback, non-key resetting defaults, Light & Dark >= 4.5:1 contrast.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withChallenge } from 'simulations/base/ChallengeMode.js';
import { SIM_LOOK_DOM_CSS, applyToneInks, burst } from 'simulations/base/kit/SimLookDom.js';
import { clamp } from 'simulations/base/kit/SimLook.js';

const SCALE_M = 30;
const TOL_M = 0.5;
const RUN_MS = 1200; // 0.4 s per 1-second strobe tick (t = 1, 2, 3 s)
const BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];

// Fixed 3 rounds with non-key resetting defaults (never inherits previous round's a or u).
const ROUNDS = [
  {
    id: 'rest',
    title: 'Started from rest',
    marks: [1, 4, 9],      // key: u = 0, a = +2
    initU: 3,
    initA: 0,              // rings at 3, 6, 9 m (non-key)
  },
  {
    id: 'rolling',
    title: 'Already rolling',
    marks: [5, 12, 21],    // key: u = 4, a = +2
    initU: 1,
    initA: 0,              // rings at 1, 2, 3 m (resets a from +2!)
  },
  {
    id: 'slowing',
    title: 'Slowing down',
    marks: [7, 12, 15],    // key: u = 8, a = -2 (near miss u=6, a=+2 -> 7, 16, 27)
    initU: 2,
    initA: 1,              // rings at 2.5, 6, 10.5 m (non-key)
  },
];

const LAND_BOX = { w: 740, h: 104, padL: 24, padR: 24, trackY: 62, carY: 40, labelY: 14, axisY: 92 };
const PORT_BOX = { w: 320, h: 98, padL: 16, padR: 16, trackY: 57, carY: 36, labelY: 14, axisY: 86 };

function fmtM(v) {
  const r = Math.round(v * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

function fmtA(a) {
  if (a > 0) return `+${a} m/s\u00b2`;
  if (a < 0) return `\u2212${Math.abs(a)} m/s\u00b2`;
  return `0 m/s\u00b2`;
}

function predictMarks(u, a) {
  return [1, 2, 3].map((t) => u * t + 0.5 * a * t * t);
}

function carSvg(cx, cy, portrait) {
  const s = portrait ? 0.78 : 0.92;
  const x = cx.toFixed(1);
  const y = cy.toFixed(1);
  return `<g class="smg-car" transform="translate(${x} ${y}) scale(${s})">
    <rect class="smg-car-body" x="-18" y="-11" width="36" height="13" rx="5"/>
    <path class="smg-car-cab" d="M -9 -11 L -4 -19 L 8 -19 L 13 -11 Z"/>
    <circle class="smg-car-wheel" cx="-10" cy="3" r="4.5"/>
    <circle class="smg-car-wheel" cx="10" cy="3" r="4.5"/>
    <circle class="smg-car-hub" cx="-10" cy="3" r="1.8"/>
    <circle class="smg-car-hub" cx="10" cy="3" r="1.8"/>
  </g>`;
}

function renderStripSvg(rd, u, a, state, box, portrait) {
  const { w, h, padL, padR, trackY, carY, labelY, axisY } = box;
  const spanW = w - padL - padR;
  const X = (m) => padL + (clamp(m, 0, SCALE_M) / SCALE_M) * spanW;
  const pred = predictMarks(u, a);
  const minGap = portrait ? 34 : 38;

  let out = '';

  // Base road-strip bar
  out += `<rect class="smg-track${state.cleared ? ' is-cleared' : ''}" x="${padL}" y="${trackY - 8}" width="${spanW}" height="16" rx="8"/>`;

  // 5 m ticks + crisp metre labels
  for (let m = 0; m <= SCALE_M; m += 5) {
    const tx = X(m);
    const anchor = m === 0 ? 'start' : m === SCALE_M ? 'end' : 'middle';
    const lbl = m === SCALE_M ? `${m} m` : String(m);
    out += `<line class="smg-tick-line" x1="${tx.toFixed(1)}" y1="${trackY + 8}" x2="${tx.toFixed(1)}" y2="${trackY + 15}"/>`;
    out += `<text class="smg-tick-txt" x="${tx.toFixed(1)}" y="${axisY}" text-anchor="${anchor}">${lbl}</text>`;
  }

  // Non-overlapping positions for the 3 solid evidence metre labels
  const rawXs = rd.marks.map((m) => X(m));
  const lblXs = [...rawXs];
  for (let i = 1; i < lblXs.length; i++) {
    if (lblXs[i] - lblXs[i - 1] < minGap) {
      lblXs[i] = lblXs[i - 1] + minGap;
    }
  }
  const maxLx = w - padR - 12;
  if (lblXs[2] > maxLx) {
    const shift = lblXs[2] - maxLx;
    for (let i = 0; i < lblXs.length; i++) lblXs[i] -= shift;
  }

  // Solid evidence dots (drop sequentially on round start)
  for (let i = 0; i < 3; i++) {
    const k = state.evVis[i];
    if (k <= 0.02) continue;
    const mx = rawXs[i];
    const r = (portrait ? 5.8 : 6.4) * (0.4 + 0.6 * k);
    out += `<line class="smg-drop-stem" x1="${mx.toFixed(1)}" y1="${labelY + 5}" x2="${mx.toFixed(1)}" y2="${trackY - 10}" opacity="${k.toFixed(2)}"/>`;
    out += `<text class="smg-mark-lbl" x="${lblXs[i].toFixed(1)}" y="${labelY}" text-anchor="middle" opacity="${k.toFixed(2)}">${rd.marks[i]} m</text>`;
    out += `<circle class="smg-dot" cx="${mx.toFixed(1)}" cy="${trackY}" r="${r.toFixed(1)}" opacity="${k.toFixed(2)}"/>`;
  }

  // Hollow predicted rings (with overflow clamp ticks when < 0 or > 30 m)
  let clampLeft = false;
  let clampRight = false;
  for (let i = 0; i < 3; i++) {
    const k = state.predVis[i];
    if (k <= 0.02) continue;
    const p = pred[i];
    const px = X(p);
    const hit = Math.abs(p - rd.marks[i]) <= TOL_M + 1e-9;
    const r = (portrait ? 10 : 11.2) * (0.5 + 0.5 * k);
    out += `<circle class="smg-ring${hit ? ' is-hit' : ''}" cx="${px.toFixed(1)}" cy="${trackY}" r="${r.toFixed(1)}" opacity="${k.toFixed(2)}"/>`;
    if (p < 0) clampLeft = true;
    if (p > SCALE_M) clampRight = true;
  }
  if (clampLeft) {
    out += `<line class="smg-clamp" x1="${padL}" y1="${trackY - 15}" x2="${padL}" y2="${trackY + 15}"/>`;
  }
  if (clampRight) {
    out += `<line class="smg-clamp" x1="${padL + spanW}" y1="${trackY - 15}" x2="${padL + spanW}" y2="${trackY + 15}"/>`;
  }

  // Miniature car marker gliding along the strip
  const carPosM = state.carM != null ? state.carM : pred[2];
  const carX = clamp(X(carPosM), padL + 14, padL + spanW - 14);
  out += carSvg(carX, carY, portrait);

  const aria = `Strip ${state.round + 1} of 3 (${rd.title}): solid evidence marks at ${rd.marks.join(', ')} metres; your predicted rings at ${pred.map(fmtM).join(', ')} metres.`;
  return `<svg class="smg-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${aria}">${out}</svg>`;
}

const CSS = SIM_LOOK_DOM_CSS + `
.gm.smg-wrap {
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
.gm.smg-wrap * { box-sizing: border-box; }

/* GameFrame button tokens: every button carries BOTH .gm .tap and .gm .btn */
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
  padding: 6px 14px;
}
.gm .tap:disabled {
  background: var(--sim-bg-cell);
  color: color-mix(in oklab, var(--sim-label) 68%, var(--sim-bg-cell));
  border-color: var(--sim-stroke);
  box-shadow: none;
  cursor: default;
}

.smg-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 10px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-cell);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-surface));
}
.smg-head.is-cleared {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.smg-title-group {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}
.smg-step {
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label-muted);
  white-space: nowrap;
}
.smg-rtitle {
  margin: 0;
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: var(--sim-text-lg);
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}
.smg-pips {
  display: flex;
  align-items: center;
  gap: 5px;
  flex: 0 0 auto;
}
.smg-pip {
  width: 28px;
  height: 28px;
  border-radius: var(--sim-radius-pill);
  border: 2px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: var(--sim-text-sm);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.smg-pip[data-cur="1"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface));
}
.smg-pip[data-done="1"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 20%, var(--sim-bg-surface));
}

.smg-stage {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 4px 8px;
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-cell);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 70%, var(--sim-bg-surface));
}
.smg-stage.is-cleared {
  border-color: var(--sim-good);
}
.smg-svg {
  display: block;
  width: 100%;
  height: auto;
}

/* SVG strip tokens (Light & Dark >= 4.5:1 safe) */
.smg-track {
  fill: var(--sim-bg-surface);
  stroke: var(--sim-stroke);
  stroke-width: 2;
}
.smg-track.is-cleared {
  fill: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
  stroke: var(--sim-good);
}
.smg-tick-line {
  stroke: var(--sim-label-muted);
  stroke-width: 2;
  stroke-linecap: round;
}
.smg-tick-txt {
  fill: var(--sim-label);
  font-size: 15px;
  font-weight: 700;
  font-family: var(--sim-font-numeral, var(--sim-font));
}
.smg-drop-stem {
  stroke: var(--sim-label-muted);
  stroke-width: 1.5;
  stroke-dasharray: 3 3;
}
.smg-mark-lbl {
  fill: var(--sim-label);
  font-size: 15px;
  font-weight: 800;
  font-family: var(--sim-font-numeral, var(--sim-font));
}
.smg-dot {
  fill: var(--sim-label);
  stroke: var(--sim-bg-surface);
  stroke-width: 2;
}
.smg-ring {
  fill: none;
  stroke: var(--sim-accent);
  stroke-width: 3;
}
.smg-ring.is-hit {
  stroke: var(--sim-good);
  stroke-width: 3.5;
}
.smg-clamp {
  stroke: var(--sim-accent);
  stroke-width: 3;
  stroke-linecap: round;
}
.smg-car-body {
  fill: var(--sim-series-6, var(--sim-accent));
  stroke: var(--sim-label);
  stroke-width: 1.8;
}
.smg-car-cab {
  fill: var(--sim-bg-surface);
  stroke: var(--sim-label);
  stroke-width: 1.6;
  stroke-linejoin: round;
}
.smg-car-wheel {
  fill: var(--sim-label);
}
.smg-car-hub {
  fill: var(--sim-bg-surface);
}

.smg-legend {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 12px;
  padding: 2px 4px 0;
}
.smg-keys {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
.smg-key {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: var(--sim-text-sm);
  font-weight: 700;
  color: var(--sim-label);
}
.smg-key-dot {
  width: 11px;
  height: 11px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-label);
  display: inline-block;
}
.smg-key-ring {
  width: 14px;
  height: 14px;
  border-radius: var(--sim-radius-pill);
  border: 2.5px solid var(--sim-accent);
  display: inline-block;
}
.smg-status {
  margin: 0;
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
}
.smg-status[data-ok="1"] {
  color: var(--sim-good);
}

.smg-dials {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 6px;
}
.smg-dial {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 5px 9px;
}
.smg-dial-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}
.smg-dial-lab {
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
}
.smg-val {
  font-family: var(--sim-font-numeral, var(--sim-font));
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.smg-range {
  width: 100%;
  min-height: 22px;
  margin: 0;
  accent-color: var(--sim-accent);
}
.smg-ends {
  display: flex;
  justify-content: space-between;
  font-size: var(--sim-text-sm);
  font-weight: 700;
  line-height: 1.05;
  color: var(--sim-label-muted);
}

.smg-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.smg-run {
  flex: 0 0 auto;
  min-width: 120px;
}
.smg-next {
  flex: 1 1 auto;
}
.smg-next[data-ready="1"] {
  border-color: var(--sim-accent);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  box-shadow: 0 var(--sim-lift) 0 color-mix(in oklab, var(--sim-accent) 55%, var(--sim-bg-deep));
}
.smg-done-pill {
  flex: 1 1 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 6px 12px;
  border-radius: var(--sim-radius-md);
  border: 2px solid var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 18%, var(--sim-bg-surface));
  color: var(--sim-label);
  font-size: var(--sim-text-md);
  font-weight: 800;
}

/* Portrait phone layout (340 x <= 335, strictly above 766 px phone bar) */
.sim-dom-root--portrait .gm.smg-wrap {
  padding: 4px 5px;
  gap: 4px;
}
.sim-dom-root--portrait .smg-head {
  padding: 3px 7px;
}
.sim-dom-root--portrait .smg-title-group {
  gap: 4px;
}
.sim-dom-root--portrait .smg-step {
  font-size: 14px;
}
.sim-dom-root--portrait .smg-rtitle {
  font-size: 15px;
}
.sim-dom-root--portrait .smg-pip {
  width: 25px;
  height: 25px;
  font-size: 14px;
}
.sim-dom-root--portrait .smg-stage {
  padding: 3px 5px;
  gap: 2px;
}
.sim-dom-root--portrait .smg-legend {
  padding: 0 2px;
  gap: 2px 8px;
}
.sim-dom-root--portrait .smg-tick-txt,
.sim-dom-root--portrait .smg-mark-lbl {
  font-size: 15px;
}
.sim-dom-root--portrait .smg-dials {
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
}
.sim-dom-root--portrait .smg-dial {
  padding: 3px 8px;
  gap: 1px;
}
.sim-dom-root--portrait .smg-dial-lab {
  font-size: 14px;
}
.sim-dom-root--portrait .smg-val {
  font-size: 15px;
}
.sim-dom-root--portrait .smg-range {
  min-height: 22px;
}
.sim-dom-root--portrait .smg-ends {
  display: none;
}
.sim-dom-root--portrait .smg-keys {
  gap: 8px;
}
`;

export class StrobeMatchGameScene extends withChallenge(DomSimulation) {
  static WIDTH = 776;
  static HEIGHT = 308;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 335;
  static FIT = true;
  static SETTING = 'none';
  static SELF_CHECKING = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static SCORING = { mode: 'accuracy' };
  static ARIA_LABEL =
    'Match the Strobe Strip game: adjust starting speed u and acceleration a so your three predicted hollow rings land on the three solid marks at 1, 2, and 3 seconds across all three strips.';
  static OBJECTIVE = {
    prompt: {
      en: 'Set starting speed u and acceleration a so your rings match all three strips (from rest, rolling, slowing down).',
    },
  };

  async setup() {
    this._round = 0;
    this._cleared = [false, false, false];
    this._u = ROUNDS[0].initU;
    this._a = ROUNDS[0].initA;
    this._celebrated = false;
    this._requestedCheck = false;
    this._portrait = false;
    this._anim = null;
    this._animHandle = 0;
    this._evVis = [1, 1, 1];
    this._predVis = [1, 1, 1];
    this._carM = null;

    await super.setup();
    this.render({
      css: CSS,
      html: `<div class="gm smg-wrap">
        <div class="smg-head" id="smg-head">
          <div class="smg-title-group">
            <span class="smg-step" id="smg-step">Strip 1 of 3</span>
            <h2 class="smg-rtitle" id="smg-rtitle">Started from rest</h2>
          </div>
          <div class="smg-pips" aria-label="Strip progress">
            ${ROUNDS.map((_r, i) =>
              `<span class="smg-pip" data-pip="${i}" data-cur="${i === 0 ? '1' : '0'}" data-done="0">${i + 1}</span>`
            ).join('')}
          </div>
        </div>

        <div class="smg-stage" id="smg-stage">
          <div id="smg-svg-host"></div>
          <div class="smg-legend">
            <div class="smg-keys">
              <span class="smg-key"><span class="smg-key-dot" aria-hidden="true"></span>Real marks (1, 2, 3 s)</span>
              <span class="smg-key"><span class="smg-key-ring" aria-hidden="true"></span>Your rings</span>
            </div>
            <p class="smg-status" id="smg-status" aria-live="polite"></p>
          </div>
        </div>

        <div class="smg-dials">
          <section class="sim-card smg-dial">
            <div class="smg-dial-head">
              <label class="smg-dial-lab" for="smg-u">Starting speed u</label>
              <span class="smg-val" id="smg-u-val"></span>
            </div>
            <input id="smg-u" class="smg-range" type="range" min="0" max="10" step="1" value="${ROUNDS[0].initU}" aria-label="Starting speed u in metres per second">
            <div class="smg-ends"><span>0 m/s</span><span>10 m/s</span></div>
          </section>
          <section class="sim-card smg-dial">
            <div class="smg-dial-head">
              <label class="smg-dial-lab" for="smg-a">Acceleration a</label>
              <span class="smg-val" id="smg-a-val"></span>
            </div>
            <input id="smg-a" class="smg-range" type="range" min="-4" max="4" step="1" value="${ROUNDS[0].initA}" aria-label="Acceleration a in metres per second squared">
            <div class="smg-ends"><span>\u22124 m/s\u00b2</span><span>+4 m/s\u00b2</span></div>
          </section>
        </div>

        <div class="smg-actions">
          <button id="smg-run" class="tap btn smg-run" type="button" data-action="run">Test run</button>
          <button id="smg-next" class="tap btn smg-next" type="button" data-action="next" data-ready="0" disabled>Next strip</button>
          <span id="smg-done" class="smg-done-pill" hidden>All 3 strips cleared</span>
        </div>
      </div>`,
    });
    applyToneInks(this.root);

    const q = (sel) => this.root?.querySelector(sel);
    const qa = (sel) => [...(this.root?.querySelectorAll?.(sel) ?? [])];
    this._headEl = q('#smg-head');
    this._stepEl = q('#smg-step');
    this._titleEl = q('#smg-rtitle');
    this._pips = qa('[data-pip]');
    this._stageEl = q('#smg-stage');
    this._svgHost = q('#smg-svg-host');
    this._statusEl = q('#smg-status');
    this._uIn = q('#smg-u');
    this._aIn = q('#smg-a');
    this._uVal = q('#smg-u-val');
    this._aVal = q('#smg-a-val');
    this._runBtn = q('#smg-run');
    this._nextBtn = q('#smg-next');
    this._donePill = q('#smg-done');

    this._onInput = (e) => {
      const id = e.target?.id;
      if (id !== 'smg-u' && id !== 'smg-a') return;
      if (id === 'smg-u') this._u = clamp(Math.round(Number(e.target.value)), 0, 10);
      else this._a = clamp(Math.round(Number(e.target.value)), -4, 4);
      this._stopAnim();
      this._evVis = [1, 1, 1];
      this._predVis = [1, 1, 1];
      this._carM = null;
      const justCleared = this._judge();
      this._sync();
      if (justCleared) this._startAnim('test');
    };
    this._onClick = (e) => {
      const btn = e.target?.closest?.('button[data-action]');
      if (!btn || btn.disabled) return;
      if (btn.dataset.action === 'run') this._runTest();
      else if (btn.dataset.action === 'next') this._nextRound();
    };
    this.root.addEventListener('input', this._onInput);
    this.root.addEventListener('click', this._onClick);

    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this._onResize());
      this._ro.observe(this.root);
    }

    this._portrait = !!this.root?.classList.contains('sim-dom-root--portrait');
    this._sync();
    this._startAnim('intro');
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  _runTest() {
    this._judge();
    this._sync();
    this._startAnim('test');
  }

  _startAnim(mode) {
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || typeof requestAnimationFrame !== 'function') {
      this._stopAnim();
      this._evVis = [1, 1, 1];
      this._predVis = [1, 1, 1];
      this._carM = null;
      this._paintSvg();
      return;
    }

    this._stopAnim();
    if (mode === 'intro') {
      this._evVis = [0, 0, 0];
      this._predVis = [1, 1, 1];
      this._carM = null;
    } else {
      this._evVis = [1, 1, 1];
      this._predVis = [0, 0, 0];
      this._carM = 0;
    }
    this._paintSvg();

    this._anim = { mode, t0: null, u: this._u, a: this._a, round: this._round };
    const tick = (ts) => {
      this._animHandle = 0;
      const an = this._anim;
      if (!an || !this.root) return;
      if (an.t0 === null) an.t0 = ts;
      const frac = clamp((ts - an.t0) / RUN_MS, 0, 1);
      const simT = frac * 3; // 0..3 s over 1.2 s (0.4 s per tick)

      if (an.mode === 'intro') {
        this._evVis = [1, 2, 3].map((markT) => clamp((simT - (markT - 0.5)) / 0.5, 0, 1));
        this._predVis = [1, 1, 1];
        this._carM = null;
      } else {
        this._evVis = [1, 1, 1];
        this._carM = an.u * simT + 0.5 * an.a * simT * simT;
        this._predVis = [1, 2, 3].map((markT) => clamp((simT - markT + 0.12) / 0.24, 0, 1));
      }

      this._paintSvg();
      if (frac < 1) {
        this._animHandle = requestAnimationFrame(tick);
      } else {
        this._anim = null;
        this._evVis = [1, 1, 1];
        this._predVis = [1, 1, 1];
        this._carM = null;
        this._judge();
        this._sync();
      }
    };
    this._animHandle = requestAnimationFrame(tick);
  }

  _stopAnim() {
    if (this._animHandle && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animHandle);
    }
    this._animHandle = 0;
    this._anim = null;
  }

  busy() {
    return this._animHandle !== 0;
  }

  _isMatched() {
    const marks = ROUNDS[this._round].marks;
    const pred = predictMarks(this._u, this._a);
    return marks.every((m, i) => Math.abs(pred[i] - m) <= TOL_M + 1e-9);
  }

  _judge() {
    const r = this._round;
    if (this._cleared[r]) return false;
    if (!this._isMatched()) return false;
    this._cleared[r] = true;
    if (this._cleared.every(Boolean)) {
      if (!this._celebrated) {
        this._celebrated = true;
        this.celebrate();
      }
      if (!this._requestedCheck) {
        this._requestedCheck = true;
        this.requestCheck?.();
      }
    }
    return true;
  }

  celebrate() {
    if (!this.root) return;
    burst(this.root, 20, { el: this._stageEl || this.root, key: 'strobe-all-cleared' });
  }

  _nextRound() {
    if (!this._cleared[this._round]) return;
    if (this._round >= ROUNDS.length - 1) return;
    this._round += 1;
    const nextRd = ROUNDS[this._round];
    // Explicit non-key dial reset on every round transition (never inherit prior u or a)
    this._u = nextRd.initU;
    this._a = nextRd.initA;
    this._sync();
    this._startAnim('intro');
  }

  _paintSvg() {
    if (!this._svgHost) return;
    const rd = ROUNDS[this._round];
    const box = this._portrait ? PORT_BOX : LAND_BOX;
    this._svgHost.innerHTML = renderStripSvg(
      rd,
      this._u,
      this._a,
      {
        round: this._round,
        cleared: this._cleared[this._round],
        evVis: this._evVis,
        predVis: this._predVis,
        carM: this._carM,
      },
      box,
      this._portrait,
    );
  }

  _sync() {
    if (!this.root) return;
    this._portrait = !!this.root.classList.contains('sim-dom-root--portrait');
    const r = this._round;
    const rd = ROUNDS[r];
    const cleared = this._cleared[r];
    const allDone = this._cleared.every(Boolean);
    const pred = predictMarks(this._u, this._a);

    if (this._stepEl) this._stepEl.textContent = `Strip ${r + 1} of 3`;
    if (this._titleEl) this._titleEl.textContent = rd.title;
    this._headEl?.classList.toggle('is-cleared', cleared);
    this._stageEl?.classList.toggle('is-cleared', cleared);

    this._pips?.forEach((pip, i) => {
      pip.dataset.cur = i === r && !allDone ? '1' : '0';
      pip.dataset.done = this._cleared[i] ? '1' : '0';
      if (i === r && !allDone) pip.setAttribute('aria-current', 'step');
      else pip.removeAttribute('aria-current');
      pip.setAttribute('aria-label', `Strip ${i + 1}${this._cleared[i] ? ', cleared' : ''}`);
    });

    if (this._uIn) this._uIn.value = String(this._u);
    if (this._aIn) this._aIn.value = String(this._a);
    if (this._uVal) this._uVal.textContent = `${this._u} m/s`;
    if (this._aVal) this._aVal.textContent = fmtA(this._a);

    if (this._statusEl) {
      if (cleared) {
        this._statusEl.textContent = allDone ? 'All 3 strips matched!' : 'Matched all 3 marks!';
        this._statusEl.dataset.ok = '1';
      } else {
        this._statusEl.textContent = `Rings: ${pred.map(fmtM).join(', ')} m`;
        this._statusEl.dataset.ok = '0';
      }
    }

    if (this._nextBtn && this._donePill) {
      const canAdvance = cleared && r < ROUNDS.length - 1;
      this._nextBtn.hidden = allDone;
      this._nextBtn.disabled = !canAdvance;
      this._nextBtn.dataset.ready = canAdvance ? '1' : '0';
      this._donePill.hidden = !allDone;
    }

    this._paintSvg();
  }

  _onResize() {
    if (!this.root) return;
    const isPort = this.root.classList.contains('sim-dom-root--portrait');
    if (isPort !== this._portrait) {
      this._portrait = isPort;
      this._sync();
    }
  }

  checkObjective() {
    if (!this._cleared.every(Boolean)) return null;
    return { ok: true };
  }

  resetChallenge() {
    super.resetChallenge();
    this._stopAnim();
    this._round = 0;
    this._cleared = [false, false, false];
    this._u = ROUNDS[0].initU;
    this._a = ROUNDS[0].initA;
    this._celebrated = false;
    this._requestedCheck = false;
    this._evVis = [1, 1, 1];
    this._predVis = [1, 1, 1];
    this._carM = null;
    this._sync();
    this._startAnim('intro');
  }

  testState() {
    return {
      round: this._round,
      cleared: [...this._cleared],
      u: this._u,
      a: this._a,
      marks: [...ROUNDS[this._round].marks],
      pred: predictMarks(this._u, this._a),
      solved: !!this.solved,
    };
  }

  destroy() {
    this._stopAnim();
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
