// RampEquationsScene.js - L03 s03: Settling the 3rd-second prediction, revealing
// s = ut + 1/2 a t^2, and exploring three worlds (Steep ramp, Gentle ramp, Steady speed)
// via an inline animated SVG strobe strip + subtraction bracket + n slider.
// 3 prose beats + 2 inline asks = 5 host steps mapped explicitly in BEAT_MAPS (with 3 fallback).
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const ORD = ['1st', '2nd', '3rd', '4th'];
const DROP_DUR_S = 1.6;

const MAP_5 = [
  [{ idx: 0, dwellMs: null }], // Step 0 (Beat 0): Steep ramp verdict n=3, formula hidden
  [{ idx: 1, dwellMs: null }], // Step 1 (Ask a1): Steep ramp hold + subtle 2nd-sec cue
  [{ idx: 2, dwellMs: null }], // Step 2 (Beat 1): Steep ramp n=3, formula tag revealed
  [{ idx: 3, dwellMs: null }], // Step 3 (Beat 2): Steep ramp n=2, worlds live
  [{ idx: 4, dwellMs: null }], // Step 4 (Ask a2): Steady speed preset (equal 4 m gaps)
];
const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
];


const CSS = SIM_LOOK_DOM_CSS + `
.re-root {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.re-strip-card {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 10px;
}
.re-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sim-space-2);
  flex-wrap: wrap;
}
.re-head .sim-title {
  margin: 0;
  font-size: var(--sim-text-md);
}
.re-params {
  font-size: var(--sim-text-sm);
  color: var(--sim-label-muted);
  font-weight: 700;
}
.re-svg {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
}
.re-svg-track {
  fill: var(--sim-bg-cell);
  stroke: var(--sim-stroke);
  stroke-width: 2;
}
.re-svg-seg-cov {
  fill: var(--sim-track);
}
.re-svg-seg-now {
  fill: color-mix(in oklab, var(--sim-accent) 34%, var(--sim-bg-surface));
  stroke: var(--sim-accent);
  stroke-width: 2.5;
}
.re-svg-seg-ask {
  fill: color-mix(in oklab, var(--sim-series-2) 22%, var(--sim-bg-surface));
  stroke: var(--sim-series-2);
  stroke-width: 2;
  stroke-dasharray: 5 4;
}
.re-svg-dot-zero {
  fill: var(--sim-series-1);
  stroke: var(--sim-stroke);
  stroke-width: 2;
}
.re-svg-dot {
  fill: var(--sim-accent);
  stroke: var(--sim-stroke);
  stroke-width: 2;
}
.re-svg-car-body {
  fill: var(--sim-series-6);
  stroke: var(--sim-stroke);
  stroke-width: 2;
}
.re-svg-car-cab {
  fill: var(--sim-bg-surface);
  stroke: var(--sim-stroke);
  stroke-width: 1.5;
}
.re-svg-wheel {
  fill: var(--sim-label);
}
.re-svg-brk {
  fill: none;
  stroke: var(--sim-accent);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.re-svg-lbl {
  fill: var(--sim-label);
  font-size: 14px;
  font-weight: 700;
  text-anchor: middle;
}
.re-svg-sub {
  fill: var(--sim-label-muted);
  font-size: 14px;
  font-weight: 700;
  text-anchor: middle;
}
.re-svg-brk-txt {
  fill: var(--sim-label);
  font-size: 15px;
  font-weight: 800;
  text-anchor: middle;
}
.re-cards {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--sim-space-2);
  align-items: stretch;
}
.re-read-card {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 10px;
}
.re-lab {
  font-size: var(--sim-text-sm);
  color: var(--sim-label-muted);
  font-weight: 700;
}
.re-big {
  font-size: var(--sim-text-xl);
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
.re-formula {
  align-self: flex-start;
  margin-top: 2px;
  padding: 2px var(--sim-space-2);
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
  background: color-mix(in oklab, var(--sim-series-1) 18%, var(--sim-bg-surface));
  border-color: var(--sim-series-1);
}
.re-formula.is-fresh {
  animation: re-pop 0.45s ease-out both;
}
@keyframes re-pop {
  from { opacity: 0; translate: 0 4px; }
}
.re-sub-pill {
  align-self: flex-start;
  margin-top: 2px;
  padding: 2px var(--sim-space-2);
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  border-color: var(--sim-accent);
  font-variant-numeric: tabular-nums;
}
.re-controls {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
}
.re-slider-box {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.re-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sim-space-2);
}
.re-nval {
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
}
.re-range {
  width: 100%;
  min-height: 22px;
  margin: 0;
  accent-color: var(--sim-accent);
}
.re-ticks {
  display: flex;
  justify-content: space-between;
  padding: 0 2px;
}
.re-ticks span {
  font-size: var(--sim-text-sm);
  font-weight: 700;
  color: var(--sim-label-muted);
  line-height: 1.1;
}
.re-btn {
  min-height: 44px;
  min-width: 84px;
  padding: var(--sim-space-1) var(--sim-space-3);
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-surface-raised);
  color: var(--sim-label);
  font-size: var(--sim-text-md);
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke);
}
.re-btn:hover {
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-surface-raised));
}
.sim-dom-root--portrait .re-root {
  gap: 5px;
}
.sim-dom-root--portrait .re-strip-card {
  padding: 5px 8px;
}
.sim-dom-root--portrait .re-head .sim-title {
  font-size: 16px;
}
.sim-dom-root--portrait .re-params {
  font-size: 15px;
}
.sim-dom-root--portrait .re-svg-lbl,
.sim-dom-root--portrait .re-svg-sub,
.sim-dom-root--portrait .re-svg-brk-txt {
  font-size: 15px;
}
.sim-dom-root--portrait .re-cards {
  gap: 5px;
}
.sim-dom-root--portrait .re-read-card {
  padding: 5px 8px;
}
.sim-dom-root--portrait .re-lab,
.sim-dom-root--portrait .re-formula,
.sim-dom-root--portrait .re-sub-pill,
.sim-dom-root--portrait .re-nval,
.sim-dom-root--portrait .re-ticks span {
  font-size: 15px;
}
.sim-dom-root--portrait .re-controls {
  padding: 5px 8px;
  gap: 8px;
}
.sim-dom-root--portrait .re-big {
  font-size: 20px;
}
.sim-dom-root--portrait .re-btn {
  font-size: 15px;
  min-width: 72px;
  padding: 4px 10px;
}
`;

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function fmtM(v) {
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}

// Shared kinematics for the drawn strip and the what-if grid's static outcome():
// compute it once so grid truth and on-screen marks can never disagree.
function posAt(u, a, t) {
  return u * t + 0.5 * a * t * t;
}

function round1(v) {
  return Math.round(v * 10) / 10;
}

export class RampEquationsScene extends withBeats(DomSimulation) {
  static WIDTH = 580;
  static HEIGHT = 342;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 335;
  static FIT = true;
  static SETTING = 'none';
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP_5;
  static BEAT_MAPS = { 5: MAP_5, 3: MAP_3 };
  static WORLDS = {
    steep_ramp:    { label: 'Steep ramp',   params: { u: 0, a: 4, maxM: 32, n: 3 } },
    steady_ramp:   { label: 'Gentle ramp',  params: { u: 0, a: 2, maxM: 16, n: 3 } },
    flat_constant: { label: 'Steady speed', params: { u: 4, a: 0, maxM: 16, n: 3 } },
  };
  static CONTROLS = [];

  // Truth for the block's what-if grid (simulation-authoring 4.8). Pure: only its
  // params, same helper the strip draws with, rounded as fmtM rounds the slide text.
  static outcome({ u, a, n, maxM }) { // maxM: track length only, drawn not computed
    const total = posAt(u, a, n);
    const before = posAt(u, a, n - 1);
    const nth = total - before;
    return {
      totalAfterN: round1(total),
      nthSecond: round1(nth),
      gapPattern: a === 0 ? 'steady' : 'growing',
    };
  }
  static ARIA_LABEL = 'Interactive strobe strip showing total distance after n seconds, the distance in the nth second as a subtraction of two totals, and three ramp worlds.';

  async setup() {
    this._u = 0;
    this._a = 4;
    this._maxM = 32;
    this._worldId = 'steep_ramp';
    this._n = 3;
    this._stepIdx = 0;
    this._dropT = DROP_DUR_S;
    this._animHandle = 0;
    this._animPrevTs = null;
    this._els = null;

    await super.setup();
    this.render({ css: CSS, rootClass: 're-root' });
    this._build();

    this._onInput = (e) => {
      if (!e.target || e.target.id !== 're-n-range') return;
      this._n = Number(e.target.value);
      this._paint();
    };
    this._onClick = (e) => {
      const btn = e.target?.closest?.('[data-re-action="replay"]');
      if (btn) this._startDrop();
    };
    this.root.addEventListener('input', this._onInput);
    this.root.addEventListener('click', this._onClick);

    this.onStep(this.stepIndex || 0);
  }

  _el(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  _posAt(t) {
    return posAt(this._u, this._a, t);
  }

  _build() {
    const E = (this._els = {});

    // ---- Top card: SVG strobe strip ----
    const stripCard = this._el('section', 'sim-card re-strip-card');
    stripCard.setAttribute('data-narr', 'strobe-strip');

    const head = this._el('div', 're-head');
    E.worldTitle = this._el('h2', 'sim-title', 'Steep ramp');
    E.worldParams = this._el('span', 're-params', 'u = 0 m/s, a = 4 m/s\u00b2');
    head.appendChild(E.worldTitle);
    head.appendChild(E.worldParams);
    stripCard.appendChild(head);

    E.svg = svgEl('svg', {
      class: 're-svg',
      role: 'img',
      'aria-label': 'Strobe strip with car, 1-second chalk marks, and highlighted nth-second gap',
    });
    E.trackRect = svgEl('rect', { class: 're-svg-track', rx: 8, ry: 8 });
    E.svg.appendChild(E.trackRect);

    E.segRects = [];
    for (let i = 0; i < 4; i++) {
      const r = svgEl('rect', { rx: 4, ry: 4 });
      E.segRects.push(r);
      E.svg.appendChild(r);
    }

    E.askCue = svgEl('rect', { class: 're-svg-seg-ask', rx: 5, ry: 5, hidden: 'true' });
    E.svg.appendChild(E.askCue);
    E.askText = svgEl('text', { class: 're-svg-sub' });
    E.askText.textContent = '2nd s: ?';
    E.svg.appendChild(E.askText);

    // Subtraction bracket below the track
    E.brkGroup = svgEl('g', { 'data-narr': 'sub-bracket' });
    E.brkPath = svgEl('path', { class: 're-svg-brk' });
    E.brkLabel = svgEl('text', { class: 're-svg-brk-txt' });
    E.brkGroup.appendChild(E.brkPath);
    E.brkGroup.appendChild(E.brkLabel);
    E.svg.appendChild(E.brkGroup);

    // 5 strobe dots (t = 0..4 s) + labels
    E.dots = [];
    E.dotLabels = [];
    for (let i = 0; i <= 4; i++) {
      const dot = svgEl('circle', { class: i === 0 ? 're-svg-dot-zero' : 're-svg-dot', r: 7 });
      const lbl = svgEl('text', { class: 're-svg-lbl' });
      E.dots.push(dot);
      E.dotLabels.push(lbl);
      E.svg.appendChild(dot);
      E.svg.appendChild(lbl);
    }

    // Animated miniature car riding above the track
    E.carGroup = svgEl('g');
    E.carGroup.appendChild(svgEl('rect', { class: 're-svg-car-body', x: -16, y: -16, width: 32, height: 12, rx: 4 }));
    E.carGroup.appendChild(svgEl('rect', { class: 're-svg-car-cab', x: -8, y: -23, width: 16, height: 8, rx: 3 }));
    E.carGroup.appendChild(svgEl('circle', { class: 're-svg-wheel', cx: -9, cy: -4, r: 4 }));
    E.carGroup.appendChild(svgEl('circle', { class: 're-svg-wheel', cx: 9, cy: -4, r: 4 }));
    E.svg.appendChild(E.carGroup);

    stripCard.appendChild(E.svg);

    // ---- Middle row: Total card & nth-second card ----
    const cards = this._el('div', 're-cards');

    const totalCard = this._el('section', 'sim-card re-read-card');
    totalCard.setAttribute('data-narr', 'total-card');
    E.totalLab = this._el('div', 're-lab', 'Total after 3 s');
    E.totalVal = this._el('div', 're-big', '18 m');
    E.formula = this._el('span', 'sim-tag re-formula', 's = ut + \u00bdat\u00b2');
    E.formula.setAttribute('data-narr', 'formula-tag');
    totalCard.appendChild(E.totalLab);
    totalCard.appendChild(E.totalVal);
    totalCard.appendChild(E.formula);

    const nthCard = this._el('section', 'sim-card sim-card--accent re-read-card');
    nthCard.setAttribute('data-narr', 'nth-card');
    E.nthLab = this._el('div', 're-lab', 'In the 3rd second');
    E.nthVal = this._el('div', 're-big', '10 m');
    E.subPill = this._el('span', 'sim-tag re-sub-pill', '18 m \u2212 8 m = 10 m');
    E.subPill.setAttribute('data-narr', 'sub-bracket');
    nthCard.appendChild(E.nthLab);
    nthCard.appendChild(E.nthVal);
    nthCard.appendChild(E.subPill);

    cards.appendChild(totalCard);
    cards.appendChild(nthCard);

    // ---- Bottom bar: n slider + Replay button ----
    const controls = this._el('section', 'sim-card re-controls');
    const sliderBox = this._el('div', 're-slider-box');
    sliderBox.setAttribute('data-narr', 'n-slider');

    const sh = this._el('div', 're-slider-head');
    sh.appendChild(this._el('span', 're-lab', 'Pick second (n)'));
    E.nVal = this._el('span', 're-nval', 'n = 3 (3rd second)');
    sh.appendChild(E.nVal);
    sliderBox.appendChild(sh);

    E.range = this._el('input', 're-range');
    E.range.id = 're-n-range';
    E.range.type = 'range';
    E.range.min = '1';
    E.range.max = '4';
    E.range.step = '1';
    E.range.value = '3';
    E.range.setAttribute('aria-label', 'Select second n from 1 to 4');
    sliderBox.appendChild(E.range);

    const ticks = this._el('div', 're-ticks');
    ['1 s', '2 s', '3 s', '4 s'].forEach((t) => ticks.appendChild(this._el('span', null, t)));
    sliderBox.appendChild(ticks);

    E.replayBtn = this._el('button', 're-btn', 'Replay');
    E.replayBtn.type = 'button';
    E.replayBtn.setAttribute('data-re-action', 'replay');

    controls.appendChild(sliderBox);
    controls.appendChild(E.replayBtn);

    this.root.appendChild(stripCard);
    this.root.appendChild(cards);
    this.root.appendChild(controls);
  }

  _stopAnim() {
    if (this._animHandle && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animHandle);
    }
    this._animHandle = 0;
    this._animPrevTs = null;
  }

  _startDrop() {
    this._stopAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._dropT = DROP_DUR_S;
      this._paint();
      return;
    }
    this._dropT = 0;
    this._paint();
    const loop = (ts) => {
      if (!this.root || !this._els) { this._stopAnim(); return; }
      if (this._animPrevTs == null) this._animPrevTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - this._animPrevTs) / 1000));
      this._animPrevTs = ts;
      this._dropT = Math.min(DROP_DUR_S, this._dropT + dt);
      this._paint();
      if (this._dropT < DROP_DUR_S) {
        this._animHandle = requestAnimationFrame(loop);
      } else {
        this._animHandle = 0;
        this._animPrevTs = null;
      }
    };
    this._animHandle = requestAnimationFrame(loop);
  }

  applyWorldParams(params, worldId) {
    if (!params && !worldId) return;
    const p = params || {};
    // What-if grid levers may set u / a / maxM and the n slider; the scene must
    // draw every param a lever changes (slider included), so n lands on the range.
    if (p.u != null) this._u = Number(p.u);
    if (p.a != null) this._a = Number(p.a);
    if (p.maxM != null) this._maxM = Number(p.maxM);
    if (p.n != null) {
      const n = Math.round(Number(p.n));
      if (n >= 1 && n <= 4) {
        this._n = n;
        if (this._els) this._els.range.value = String(n);
      }
    }
    if (worldId && RampEquationsScene.WORLDS[worldId]) {
      this._worldId = worldId;
      // Fill any param the caller left out from the world's own values, so a
      // world-only lever switches the whole board (u, a, track length and n).
      const wp = RampEquationsScene.WORLDS[worldId].params;
      if (p.u == null && wp.u != null) this._u = Number(wp.u);
      if (p.a == null && wp.a != null) this._a = Number(wp.a);
      if (p.maxM == null && wp.maxM != null) this._maxM = Number(wp.maxM);
      if (p.n == null && wp.n != null) {
        this._n = Math.round(Number(wp.n));
        if (this._els) this._els.range.value = String(this._n);
      }
    }
    this._startDrop();
  }

  worldValues() {
    return { u: this._u, a: this._a, maxM: this._maxM, n: this._n, world: this._worldId };
  }

  _setWorldSilent(id) {
    const w = RampEquationsScene.WORLDS[id];
    if (!w) return;
    this._worldId = id;
    this._u = w.params.u;
    this._a = w.params.a;
    this._maxM = w.params.maxM;
    // Beats switch worlds too: tell the host so its world lever marks the drawn world.
    if (this.currentWorld?.() !== id) {
      try { this.worldChanged(id, { ...w.params }, 'beat'); } catch (e) { /* no host lever */ }
    }
  }

  onStep(step) {
    this._stepIdx = step;
    if (step === 0) {
      this._setWorldSilent('steep_ramp');
      this._n = 3;
      if (this._els) {
        this._els.range.value = '3';
        this._startDrop();
      }
    } else if (step === 1) {
      this._setWorldSilent('steep_ramp');
      this._n = 3;
      this._stopAnim();
      this._dropT = DROP_DUR_S;
      if (this._els) {
        this._els.range.value = '3';
        this._paint();
      }
    } else if (step === 2) {
      this._setWorldSilent('steep_ramp');
      this._n = 3;
      this._stopAnim();
      this._dropT = DROP_DUR_S;
      if (this._els) {
        this._els.range.value = '3';
        this._els.formula.classList.remove('is-fresh');
        this._els.formula.classList.add('is-fresh');
        this._paint();
      }
    } else if (step === 3) {
      this._setWorldSilent('steep_ramp');
      this._n = 2;
      this._stopAnim();
      this._dropT = DROP_DUR_S;
      if (this._els) {
        this._els.range.value = '2';
        this._paint();
      }
    } else {
      this._setWorldSilent('flat_constant');
      this._n = 3;
      if (this._els) {
        this._els.range.value = '3';
        this._startDrop();
      }
    }
    this._paintRanges?.();
    this.refit?.();
  }

  _paint() {
    const E = this._els;
    if (!E) return;

    const n = this._n;
    const wDef = RampEquationsScene.WORLDS[this._worldId] || RampEquationsScene.WORLDS.steep_ramp;
    E.worldTitle.textContent = wDef.label;
    E.worldParams.textContent = `u = ${this._u} m/s, a = ${this._a} m/s\u00b2`;

    const total = this._posAt(n);
    const before = this._posAt(n - 1);
    const nth = total - before;

    E.totalLab.textContent = `Total after ${n} s`;
    E.totalVal.textContent = `${fmtM(total)} m`;
    E.formula.hidden = this._stepIdx < 2;

    E.nthLab.textContent = `In the ${ORD[n - 1]} second`;
    E.nthVal.textContent = `${fmtM(nth)} m`;
    E.subPill.textContent = `${fmtM(total)} \u2212 ${fmtM(before)} = ${fmtM(nth)} m`;
    E.nVal.textContent = this._isPortrait ? `n = ${n} (${ORD[n - 1]} s)` : `n = ${n} (${ORD[n - 1]} second)`;

    // SVG dimensions match current orientation so 1 SVG unit == 1 design px (15px+ on portrait!)
    const W = this._isPortrait ? 316 : 552;
    const H = this._isPortrait ? 94 : 92;
    const padX = this._isPortrait ? 22 : 26;
    const trackY = 30;
    const trackH = 14;
    const spanPx = W - padX * 2;
    const maxM = Math.max(1, this._maxM);
    const xOf = (m) => padX + (m / maxM) * spanPx;

    E.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    E.trackRect.setAttribute('x', String(padX));
    E.trackRect.setAttribute('y', String(trackY));
    E.trackRect.setAttribute('width', String(spanPx));
    E.trackRect.setAttribute('height', String(trackH));

    // Drop animation progress: simT runs 0..4 s
    const prog = DROP_DUR_S > 0 ? Math.min(1, this._dropT / DROP_DUR_S) : 1;
    const simT = prog * 4;
    const carM = this._posAt(simT);
    const carX = xOf(Math.min(maxM, carM));
    E.carGroup.setAttribute('transform', `translate(${carX.toFixed(1)}, ${trackY - 1})`);

    // Track segments
    for (let i = 0; i < 4; i++) {
      const m0 = this._posAt(i);
      const m1 = this._posAt(i + 1);
      const x0 = xOf(m0);
      const x1 = xOf(m1);
      const seg = E.segRects[i];
      const revealed = simT >= i + 0.99;
      seg.setAttribute('x', x0.toFixed(1));
      seg.setAttribute('y', String(trackY));
      seg.setAttribute('width', Math.max(0, x1 - x0).toFixed(1));
      seg.setAttribute('height', String(trackH));
      if (!revealed) {
        seg.setAttribute('visibility', 'hidden');
      } else {
        seg.setAttribute('visibility', 'visible');
        if (i === n - 1) {
          seg.setAttribute('class', 're-svg-seg-now');
        } else if (i < n - 1) {
          seg.setAttribute('class', 're-svg-seg-cov');
        } else {
          seg.setAttribute('visibility', 'hidden');
        }
      }
    }

    // Step 1 Ask a1 subtle non-spoiling cue over 2nd second (t=1..2 s)
    const showAskCue = this._stepIdx === 1 && this._worldId === 'steep_ramp';
    if (showAskCue) {
      const ax0 = xOf(this._posAt(1));
      const ax1 = xOf(this._posAt(2));
      E.askCue.removeAttribute('hidden');
      E.askCue.setAttribute('visibility', 'visible');
      E.askCue.setAttribute('x', ax0.toFixed(1));
      E.askCue.setAttribute('y', String(trackY - 4));
      E.askCue.setAttribute('width', Math.max(12, ax1 - ax0).toFixed(1));
      E.askCue.setAttribute('height', String(trackH + 8));
      E.askText.setAttribute('visibility', 'visible');
      E.askText.setAttribute('x', ((ax0 + ax1) * 0.5).toFixed(1));
      E.askText.setAttribute('y', '14');
    } else {
      E.askCue.setAttribute('visibility', 'hidden');
      E.askText.setAttribute('visibility', 'hidden');
    }

    // 5 strobe dots + non-overlapping distance labels
    let lastLblX = -999;
    const minLblGap = this._isPortrait ? 46 : 34;
    for (let i = 0; i <= 4; i++) {
      const m = this._posAt(i);
      const cx = xOf(m);
      const dot = E.dots[i];
      const lbl = E.dotLabels[i];
      const shown = simT + 1e-4 >= i;
      dot.setAttribute('cx', cx.toFixed(1));
      dot.setAttribute('cy', String(trackY + trackH * 0.5));
      dot.setAttribute('visibility', shown ? 'visible' : 'hidden');
      lbl.textContent = `${fmtM(m)} m`;
      lbl.setAttribute('x', Math.max(24, Math.min(W - 24, cx)).toFixed(1));
      lbl.setAttribute('y', '60');
      const fits = shown && (cx - lastLblX >= minLblGap || i === 4);
      lbl.setAttribute('visibility', fits ? 'visible' : 'hidden');
      if (fits) lastLblX = cx;
    }

    // Live subtraction bracket under active nth gap
    const brkShown = simT >= n - 0.05;
    E.brkGroup.setAttribute('visibility', brkShown ? 'visible' : 'hidden');
    if (brkShown) {
      const bx0 = xOf(before);
      const bx1 = xOf(total);
      const by = 72;
      const dPath = `M ${bx0.toFixed(1)} ${by - 6} L ${bx0.toFixed(1)} ${by} L ${bx1.toFixed(1)} ${by} L ${bx1.toFixed(1)} ${by - 6}`;
      E.brkPath.setAttribute('d', dPath);
      const midX = Math.max(82, Math.min(W - 82, (bx0 + bx1) * 0.5));
      E.brkLabel.setAttribute('x', midX.toFixed(1));
      E.brkLabel.setAttribute('y', '89');
      E.brkLabel.textContent = `${fmtM(total)} \u2212 ${fmtM(before)} = ${fmtM(nth)} m`;
    }
  }

  testState() {
    const total = this._posAt(this._n);
    const before = this._posAt(this._n - 1);
    return {
      stepIdx: this._stepIdx,
      world: this._worldId,
      u: this._u,
      a: this._a,
      n: this._n,
      total,
      nth: total - before,
      formulaShown: this._stepIdx >= 2,
    };
  }

  destroy() {
    this._stopAnim();
    if (this.root && this._onInput) this.root.removeEventListener('input', this._onInput);
    if (this.root && this._onClick) this.root.removeEventListener('click', this._onClick);
    this._els = null;
    super.destroy();
  }
}
