// KinematicsStepsScene.js - L03 s04: Worked 4th-second numerical (u = 5 m/s, a = 2 m/s^2, n = 4)
// solved two ways — subtracting two totals (36 - 24 = 12 m) and the folded 4th equation
// (5 + 7 = 12 m) — built strictly on the DOM scene kit (>= 14 px floor, pure rAF animation).
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';

const ANSWER = 12;
const GIVEN_ANIM_S = 1.2;
const COUNT_ANIM_S = 0.7;

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const HEADERS = [
  'Step 1: List what is given',
  'Step 2: Subtract two totals',
  'Step 3: Compare both routes',
];

const CSS = SIM_LOOK_DOM_CSS + `
.ks-root {
  display: flex;
  flex-direction: column;
  gap: var(--sim-space-2);
}
.ks-top {
  display: flex;
  flex-direction: column;
  gap: var(--sim-space-2);
  padding: var(--sim-space-3);
}
.ks-top .sim-title {
  margin: 0;
  font-size: var(--sim-text-lg);
}
.ks-given {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sim-space-2);
}
.ks-chip {
  display: inline-flex;
  align-items: center;
  padding: 6px var(--sim-space-3);
  border-radius: var(--sim-radius-pill);
  border: var(--sim-border);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font-size: var(--sim-text-md);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  transition: background 0.25s, border-color 0.25s;
}
.ks-chip.is-lit {
  background: color-mix(in oklab, var(--sim-series-1) 22%, var(--sim-bg-surface));
  border-color: var(--sim-series-1);
}
.ks-routes {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--sim-space-2);
  align-items: stretch;
}
.ks-routes.ks-single {
  grid-template-columns: minmax(0, 1fr);
}
.ks-route {
  display: flex;
  flex-direction: column;
  gap: var(--sim-space-2);
  padding: var(--sim-space-3);
}
.ks-route.is-done {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 10%, var(--sim-bg-surface));
}
.ks-route.is-fresh {
  animation: ks-in 0.35s ease-out both;
}
@keyframes ks-in {
  from { opacity: 0; translate: 0 6px; }
}
.ks-rhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sim-space-2);
}
.ks-rtitle {
  margin: 0;
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label);
}
.ks-badge {
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
  background: color-mix(in oklab, var(--sim-good) 24%, var(--sim-bg-surface));
  border-color: var(--sim-good);
}
.ks-lines {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ks-eq {
  margin: 0;
  font-size: var(--sim-text-sm);
  font-weight: 700;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
}
.ks-eq-muted {
  color: var(--sim-label-muted);
}
.ks-check-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--sim-space-2);
  margin-top: auto;
}
.ks-expr {
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
}
.ks-inp {
  width: 66px;
  min-height: 44px;
  padding: 6px 8px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font-size: var(--sim-text-md);
  font-weight: 800;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.ks-inp:disabled {
  background: var(--sim-bg-cell);
  opacity: 0.88;
}
.ks-unit {
  font-size: var(--sim-text-md);
  font-weight: 700;
  color: var(--sim-label-muted);
}
.ks-btn {
  min-height: 44px;
  padding: 6px var(--sim-space-3);
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-surface-raised);
  color: var(--sim-label);
  font-size: var(--sim-text-md);
  font-weight: 800;
  cursor: pointer;
  box-shadow: 0 var(--sim-lift) 0 var(--sim-stroke);
}
.ks-btn:hover:not(:disabled) {
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-surface-raised));
}
.ks-btn:disabled {
  opacity: 0.6;
  cursor: default;
}
.ks-fb {
  margin: 0;
  font-size: var(--sim-text-sm);
  font-weight: 700;
  color: var(--sim-error);
  line-height: 1.2;
}
.ks-fb:empty {
  display: none;
}
.ks-fb.is-ok {
  color: var(--sim-good);
}
.ks-answer {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--sim-space-2);
  padding: var(--sim-space-2) var(--sim-space-3);
  transition: border-color 0.25s, background 0.25s;
}
.ks-answer.is-lit {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface));
}
.ks-answer.is-pulse {
  animation: ks-pulse 0.5s ease-out both;
}
@keyframes ks-pulse {
  0% { box-shadow: 0 0 0 0 var(--sim-good); }
  50% { box-shadow: 0 0 0 6px color-mix(in oklab, var(--sim-good) 35%, transparent); }
  100% { box-shadow: 0 0 0 0 transparent; }
}
.ks-ans-left {
  display: flex;
  align-items: baseline;
  gap: var(--sim-space-2);
}
.ks-ans-lab {
  font-size: var(--sim-text-sm);
  font-weight: 700;
  color: var(--sim-label-muted);
}
.ks-ans-val {
  font-size: var(--sim-text-2xl);
  font-weight: 800;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
}
.ks-agree {
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
  background: color-mix(in oklab, var(--sim-good) 24%, var(--sim-bg-surface));
  border-color: var(--sim-good);
}
.ks-eq sub {
  font-size: 0.85em;
  line-height: 0;
  vertical-align: baseline;
  position: relative;
  bottom: -0.2em;
}
.sim-dom-root--portrait .ks-root {
  gap: 3px;
}
.sim-dom-root--portrait .ks-top,
.sim-dom-root--portrait .ks-route,
.sim-dom-root--portrait .ks-answer {
  padding: 4px 7px;
  gap: 2px;
}
.sim-dom-root--portrait .ks-routes {
  grid-template-columns: minmax(0, 1fr);
  gap: 3px;
}
.sim-dom-root--portrait .ks-top .sim-title,
.sim-dom-root--portrait .ks-rtitle {
  font-size: 16px;
}
.sim-dom-root--portrait .ks-given {
  gap: 4px;
}
.sim-dom-root--portrait .ks-lines {
  gap: 1px;
}
.sim-dom-root--portrait .ks-eq {
  font-size: 16px;
  line-height: 1.15;
}
.sim-dom-root--portrait .ks-eq sub {
  font-size: 15px;
}
.sim-dom-root--portrait .ks-chip {
  padding: 2px 6px;
  font-size: 15.5px;
}
.sim-dom-root--portrait .ks-badge,
.sim-dom-root--portrait .ks-fb,
.sim-dom-root--portrait .ks-ans-lab,
.sim-dom-root--portrait .ks-agree {
  font-size: 16px;
}
.sim-dom-root--portrait .ks-expr,
.sim-dom-root--portrait .ks-unit {
  font-size: 16px;
}
.sim-dom-root--portrait .ks-inp {
  width: 56px;
  min-height: 44px;
  padding: 4px 6px;
  font-size: 16px;
}
.sim-dom-root--portrait .ks-btn {
  min-height: 44px;
  padding: 4px 10px;
  font-size: 16px;
}
.sim-dom-root--portrait .ks-ans-val {
  font-size: 18px;
}
`;

export class KinematicsStepsScene extends withBeats(DomSimulation) {
  static WIDTH = 680;
  static HEIGHT = 420;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 345;
  static FIT = true;
  static SETTING = 'none';
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = { 3: MAP_3 };
  static CONTROLS = [];
  static ARIA_LABEL = 'Worked calculation of the 4th second distance for u = 5 m/s and a = 2 m/s squared, solved by subtracting two totals and by the 4th equation.';

  async setup() {
    this._stepIdx = 0;
    this._doneA = false;
    this._doneB = false;
    this._displayVal = 0;
    this._animHandle = 0;
    this._animPrevTs = null;
    this._els = null;

    await super.setup();
    this.render({ css: CSS, rootClass: 'ks-root' });
    this._build();

    this._onClick = (e) => {
      const btn = e.target?.closest?.('[data-ks-check]');
      if (btn) this._check(btn.getAttribute('data-ks-check'));
    };
    this._onKey = (e) => {
      if (e.key !== 'Enter') return;
      const which = e.target?.getAttribute?.('data-ks-input');
      if (which) this._check(which);
    };
    this.root.addEventListener('click', this._onClick);
    this.root.addEventListener('keydown', this._onKey);

    this.onStep(this.stepIndex || 0);
  }

  _el(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text != null) el.textContent = text;
    return el;
  }

  _build() {
    const E = (this._els = {});

    // ---- Top card: step header + Given strip ----
    const top = this._el('section', 'sim-card ks-top');
    E.header = this._el('h2', 'sim-title', HEADERS[0]);
    top.appendChild(E.header);

    const given = this._el('div', 'ks-given');
    given.setAttribute('data-narr', 'given-strip');
    E.givenChips = [
      this._el('span', 'ks-chip', 'u = 5 m/s'),
      this._el('span', 'ks-chip', 'a = 2 m/s\u00b2'),
      this._el('span', 'ks-chip', 'n = 4 (4th s)'),
    ];
    E.givenChips.forEach((ch) => given.appendChild(ch));
    top.appendChild(given);

    // ---- Middle grid: Route 1 & Route 2 ----
    E.routes = this._el('div', 'ks-routes ks-single');
    E.routes.hidden = true;

    // Route 1: Two totals
    const r1 = this._el('section', 'sim-card ks-route');
    r1.setAttribute('data-narr', 'route-one');
    r1.hidden = true;
    const r1Head = this._el('div', 'ks-rhead');
    r1Head.appendChild(this._el('h3', 'ks-rtitle', 'Route 1: Two totals'));
    E.badgeA = this._el('span', 'sim-tag ks-badge', 'Done');
    E.badgeA.hidden = true;
    r1Head.appendChild(E.badgeA);
    r1.appendChild(r1Head);

    const r1Lines = this._el('div', 'ks-lines');
    r1Lines.appendChild(this._el('p', 'ks-eq', 's(3) = 5(3) + \u00bd(2)(9) = 24 m'));
    r1Lines.appendChild(this._el('p', 'ks-eq', 's(4) = 5(4) + \u00bd(2)(16) = 36 m'));
    r1.appendChild(r1Lines);

    const checkRowA = this._el('div', 'ks-check-row');
    checkRowA.setAttribute('data-narr', 'check-one');
    checkRowA.appendChild(this._el('span', 'ks-expr', '36 \u2212 24 ='));
    E.inpA = this._el('input', 'ks-inp');
    E.inpA.type = 'text';
    E.inpA.inputMode = 'numeric';
    E.inpA.setAttribute('data-ks-input', 'a');
    E.inpA.setAttribute('aria-label', '36 minus 24 in metres');
    checkRowA.appendChild(E.inpA);
    checkRowA.appendChild(this._el('span', 'ks-unit', 'm'));
    E.btnA = this._el('button', 'ks-btn', 'Check');
    E.btnA.type = 'button';
    E.btnA.setAttribute('data-ks-check', 'a');
    checkRowA.appendChild(E.btnA);
    r1.appendChild(checkRowA);

    E.fbA = this._el('p', 'ks-fb', '');
    r1.appendChild(E.fbA);

    // Route 2: 4th equation
    const r2 = this._el('section', 'sim-card ks-route');
    r2.setAttribute('data-narr', 'route-two');
    r2.hidden = true;
    const r2Head = this._el('div', 'ks-rhead');
    r2Head.appendChild(this._el('h3', 'ks-rtitle', 'Route 2: 4th equation'));
    E.badgeB = this._el('span', 'sim-tag ks-badge', 'Done');
    E.badgeB.hidden = true;
    r2Head.appendChild(E.badgeB);
    r2.appendChild(r2Head);

    const r2Lines = this._el('div', 'ks-lines');
    const r2Gen = this._el('p', 'ks-eq ks-eq-muted');
    r2Gen.innerHTML = 's<sub>n</sub> = u + (a/2)(2n &minus; 1)';
    r2Lines.appendChild(r2Gen);
    const r2Num = this._el('p', 'ks-eq');
    r2Num.innerHTML = 's<sub>4</sub> = 5 + (2/2)(2&times;4 &minus; 1) = 5 + 7';
    r2Lines.appendChild(r2Num);
    r2.appendChild(r2Lines);

    const checkRowB = this._el('div', 'ks-check-row');
    checkRowB.appendChild(this._el('span', 'ks-expr', '5 + 7 ='));
    E.inpB = this._el('input', 'ks-inp');
    E.inpB.type = 'text';
    E.inpB.inputMode = 'numeric';
    E.inpB.setAttribute('data-ks-input', 'b');
    E.inpB.setAttribute('aria-label', '5 plus 7 in metres');
    checkRowB.appendChild(E.inpB);
    checkRowB.appendChild(this._el('span', 'ks-unit', 'm'));
    E.btnB = this._el('button', 'ks-btn', 'Check');
    E.btnB.type = 'button';
    E.btnB.setAttribute('data-ks-check', 'b');
    checkRowB.appendChild(E.btnB);
    r2.appendChild(checkRowB);

    E.fbB = this._el('p', 'ks-fb', '');
    r2.appendChild(E.fbB);

    E.route1 = r1;
    E.route2 = r2;
    E.routes.appendChild(r1);
    E.routes.appendChild(r2);

    // ---- Bottom Answer card ----
    E.answerCard = this._el('section', 'sim-card ks-answer');
    E.answerCard.setAttribute('data-narr', 'answer-card');
    E.answerCard.hidden = true;

    const ansLeft = this._el('div', 'ks-ans-left');
    ansLeft.appendChild(this._el('span', 'ks-ans-lab', '4th second distance:'));
    E.ansVal = this._el('span', 'ks-ans-val', '0 m');
    ansLeft.appendChild(E.ansVal);
    E.answerCard.appendChild(ansLeft);

    E.agree = this._el('span', 'sim-tag ks-agree', 'Both routes match: 12 m');
    E.agree.hidden = true;
    E.answerCard.appendChild(E.agree);

    this.root.appendChild(top);
    this.root.appendChild(E.routes);
    this.root.appendChild(E.answerCard);
  }

  _stopAnim() {
    if (this._animHandle && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animHandle);
    }
    this._animHandle = 0;
    this._animPrevTs = null;
  }

  _runGivenAnim() {
    this._stopAnim();
    const chips = this._els?.givenChips || [];
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      chips.forEach((ch) => ch.classList.add('is-lit'));
      return;
    }
    chips.forEach((ch) => ch.classList.remove('is-lit'));
    let elapsed = 0;
    const tick = (ts) => {
      if (!this.root || !this._els) { this._stopAnim(); return; }
      if (this._animPrevTs == null) this._animPrevTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - this._animPrevTs) / 1000));
      this._animPrevTs = ts;
      elapsed = Math.min(GIVEN_ANIM_S, elapsed + dt);
      const count = Math.min(chips.length, Math.floor(elapsed / 0.36) + 1);
      chips.forEach((ch, idx) => ch.classList.toggle('is-lit', idx < count));
      if (elapsed < GIVEN_ANIM_S) {
        this._animHandle = requestAnimationFrame(tick);
      } else {
        chips.forEach((ch) => ch.classList.add('is-lit'));
        this._animHandle = 0;
        this._animPrevTs = null;
      }
    };
    this._animHandle = requestAnimationFrame(tick);
  }

  _runCountUp(fromVal, toVal) {
    this._stopAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function' || fromVal === toVal) {
      this._displayVal = toVal;
      if (this._els) this._els.ansVal.textContent = `${toVal} m`;
      return;
    }
    let elapsed = 0;
    const tick = (ts) => {
      if (!this.root || !this._els) { this._stopAnim(); return; }
      if (this._animPrevTs == null) this._animPrevTs = ts;
      const dt = Math.min(0.05, Math.max(0, (ts - this._animPrevTs) / 1000));
      this._animPrevTs = ts;
      elapsed = Math.min(COUNT_ANIM_S, elapsed + dt);
      const u = elapsed / COUNT_ANIM_S;
      const ease = 1 - (1 - u) * (1 - u);
      const cur = Math.round(fromVal + (toVal - fromVal) * ease);
      this._displayVal = cur;
      this._els.ansVal.textContent = `${cur} m`;
      if (elapsed < COUNT_ANIM_S) {
        this._animHandle = requestAnimationFrame(tick);
      } else {
        this._displayVal = toVal;
        this._els.ansVal.textContent = `${toVal} m`;
        this._animHandle = 0;
        this._animPrevTs = null;
      }
    };
    this._animHandle = requestAnimationFrame(tick);
  }

  onStep(step) {
    this._stepIdx = step;
    const E = this._els;
    if (!E) return;

    E.header.textContent = HEADERS[step] || HEADERS[0];

    if (step === 0) {
      E.routes.hidden = true;
      E.route1.hidden = true;
      E.route2.hidden = true;
      E.answerCard.hidden = true;
      this._runGivenAnim();
    } else if (step === 1) {
      this._stopAnim();
      E.givenChips.forEach((ch) => ch.classList.add('is-lit'));
      E.routes.hidden = false;
      E.routes.classList.add('ks-single');
      E.route1.hidden = false;
      E.route1.classList.add('is-fresh');
      E.route2.hidden = true;
      E.answerCard.hidden = false;
    } else {
      this._stopAnim();
      E.givenChips.forEach((ch) => ch.classList.add('is-lit'));
      E.routes.hidden = false;
      E.routes.classList.remove('ks-single');
      E.route1.hidden = false;
      E.route2.hidden = false;
      E.route2.classList.add('is-fresh');
      E.answerCard.hidden = false;
    }

    this.refit?.();
  }

  _check(which) {
    const E = this._els;
    if (!E) return;
    const isA = which === 'a';
    if (isA ? this._doneA : this._doneB) return;

    const inp = isA ? E.inpA : E.inpB;
    const btn = isA ? E.btnA : E.btnB;
    const fb = isA ? E.fbA : E.fbB;
    const card = isA ? E.route1 : E.route2;
    const badge = isA ? E.badgeA : E.badgeB;

    const raw = String(inp.value ?? '').trim();
    const val = raw === '' ? NaN : Number(raw);
    if (val !== ANSWER) {
      fb.textContent = isA ? 'Try 36 \u2212 24' : 'Try 5 + 7';
      fb.classList.remove('is-ok');
      this.refit?.();
      return;
    }

    if (isA) this._doneA = true; else this._doneB = true;
    inp.value = String(ANSWER);
    inp.disabled = true;
    btn.disabled = true;
    badge.hidden = false;
    card.classList.add('is-done');
    fb.textContent = 'Correct: 12 m';
    fb.classList.add('is-ok');

    E.answerCard.classList.add('is-lit');
    if (this._displayVal < ANSWER) {
      this._runCountUp(0, ANSWER);
    } else {
      E.answerCard.classList.remove('is-pulse');
      E.answerCard.classList.add('is-pulse');
    }

    if (this._doneA && this._doneB) {
      E.agree.hidden = false;
      E.answerCard.classList.remove('is-pulse');
      E.answerCard.classList.add('is-pulse');
    }

    this.refit?.();
  }

  testState() {
    return {
      stepIdx: this._stepIdx,
      doneA: this._doneA,
      doneB: this._doneB,
      answer: this._displayVal,
      bothMatch: this._doneA && this._doneB,
    };
  }

  destroy() {
    this._stopAnim();
    if (this.root && this._onClick) this.root.removeEventListener('click', this._onClick);
    if (this.root && this._onKey) this.root.removeEventListener('keydown', this._onKey);
    this._els = null;
    super.destroy();
  }
}
