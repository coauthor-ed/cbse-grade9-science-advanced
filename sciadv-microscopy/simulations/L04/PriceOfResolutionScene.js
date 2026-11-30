// PriceOfResolutionScene.js - L04 blk-l04-s09 (3 beats, budget-1cr) & L05 blk-l05-s05-brief
// (2 beats, budget-10l + breakIt g-budget-refusal).
// Right-pane compact FIT=true DomSimulation (WIDTH <= 430, HEIGHT <= 360, PORTRAIT_HEIGHT <= 540).
// - 3 compact instrument cards (Light, SEM, TEM) using SpecimenKit.parameciumSvg.
// - 5 budget notches: ₹10k, ₹1L, ₹10L, ₹30L, ₹1Cr so dragging down greys out TEM (₹50L+)
//   at ₹30L, then SEM (₹20-50L) at ₹10L ("one after another").
// - Beat 0: price & prep side by side (0.4 s accent sweep).
// - Beat 1: detail vs living cells (0.4 s payment/living badge pulse).
// - Beat 2: animated 0.6 s budget notch glide ₹1Cr -> ₹30L -> ₹10L (greying TEM then SEM).
// - WORLDS: budget-1cr ({ budgetLakh: 100, specimen: 'virus' }),
//           budget-10l ({ budgetLakh: 10, specimen: 'protozoa' }).
// - Interactive bench pairing buttons (Light / SEM / TEM): worldValues().refused = 1 when
//   pairing live protozoa with TEM/SEM (live-in-vacuum) OR picking a machine above budgetLakh
//   (over-budget), flashing a crisp refusal banner for L05 breakIt (g-budget-refusal).
// Tokens only: zero hardcoded colour literals.

import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { esc } from 'simulations/base/SimUi.js';
import { parameciumSvg } from '../shared/SpecimenKit.js';

const MAP_3 = [
  [{ idx: 0, dwellMs: null }], // Beat 0: price tags & prep times side by side
  [{ idx: 1, dwellMs: null }], // Beat 1: image rows & living-cells badge pulse (0.4 s)
  [{ idx: 2, dwellMs: null }], // Beat 2: budget notch glide ₹1Cr -> ₹30L -> ₹10L (0.6 s)
];
const MAP_2 = [
  [{ idx: 0, dwellMs: null }], // L05 s05-brief Beat 0: budget-10l guardrails
  [{ idx: 1, dwellMs: null }], // L05 s05-brief Beat 1: 5 jobs / ₹73L overview
];

const BUDGET_NOTCHES = [
  { lakh: 0.1, tick: '₹10k', label: '₹10,000' },
  { lakh: 1, tick: '₹1L', label: '₹1 lakh' },
  { lakh: 10, tick: '₹10L', label: '₹10 lakh' },
  { lakh: 30, tick: '₹30L', label: '₹30 lakh' },
  { lakh: 100, tick: '₹1Cr', label: '₹1 crore' },
];

const INSTRUMENTS = [
  {
    id: 'light',
    name: 'Light',
    floorLakh: 0.1,
    price: '₹10k–50k',
    res: '0.2 µm',
    mag: '~1,000×',
    prep: 'Min · No vac',
    alive: true,
    view: 'light',
  },
  {
    id: 'sem',
    name: 'SEM',
    floorLakh: 20,
    price: '₹20–50L',
    res: 'Few nm',
    mag: '2M×',
    prep: 'Hrs · Vacuum',
    alive: false,
    view: 'sem',
  },
  {
    id: 'tem',
    name: 'TEM',
    floorLakh: 50,
    price: '₹50L+',
    res: '0.1 nm',
    mag: '50M×',
    prep: 'Days · Vacuum',
    alive: false,
    view: 'tem',
  },
];
const BY_ID = Object.fromEntries(INSTRUMENTS.map((item) => [item.id, item]));

const SPECIMENS = {
  virus: { id: 'virus', short: 'Swap: Virus', label: '100 nm virus' },
  protozoa: { id: 'protozoa', short: 'Swap: Live cell', label: 'Live protozoa' },
};

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (u) => 1 - (1 - u) ** 3;

function notchForLakh(lakh) {
  const num = Number(lakh);
  let best = 4;
  let bestDiff = Infinity;
  BUDGET_NOTCHES.forEach((n, idx) => {
    const diff = Math.abs(n.lakh - num);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = idx;
    }
  });
  return best;
}

const CSS = SIM_LOOK_DOM_CSS + `
.pc {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px 6px;
  color: var(--sim-label);
  font-family: var(--sim-font);
  box-sizing: border-box;
}
.pc * { box-sizing: border-box; }
.pc-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  align-items: stretch;
}
.pc-card {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 3px 5px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  min-width: 0;
  transition: opacity 0.25s ease, border-color 0.25s ease, background-color 0.25s ease, box-shadow 0.25s ease;
}
.pc-card[data-afford="false"] {
  border-style: dashed;
  border-color: var(--sim-label-muted);
  background: var(--sim-bg-cell);
}
.pc-card[data-afford="false"] .pc-thumb,
.pc-card[data-afford="false"] .pc-price,
.pc-card[data-afford="false"] .pc-img-row,
.pc-card[data-afford="false"] .pc-pay-row {
  opacity: 0.46;
}
.pc-card--sel {
  border-color: var(--sim-accent);
  box-shadow: 0 0 0 1.5px var(--sim-accent);
}
.pc-card--refused {
  border-color: var(--sim-error);
  box-shadow: 0 0 0 1.5px var(--sim-error);
}
.pc-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.pc-name {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.1;
  color: var(--sim-label);
}
.pc-thumb {
  width: 24px;
  height: 20px;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 5px;
  background: var(--sim-bg-cell);
  overflow: hidden;
}
.pc-thumb svg {
  display: block;
  width: 22px;
  height: 22px;
}
.pc-price {
  margin: 0;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.2;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
}
.pc-img-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 2px 4px;
  border-radius: var(--sim-radius-sm);
  border: 1px solid transparent;
  background: var(--sim-bg-cell);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.24;
  color: var(--sim-label);
  transform-origin: center;
}
.pc[data-b="1"] .pc-img-row {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface));
}
.pc-pay-row {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.18;
  color: var(--sim-label-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.pc-card-foot {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.pc-life {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 1px 5px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.18;
  white-space: nowrap;
  transform-origin: center;
}
.pc-life--yes {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 20%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.pc-life--no {
  border-color: var(--sim-stroke);
  background: var(--sim-bg-cell);
  color: var(--sim-label-muted);
}
.pc-stat {
  font-size: 14px;
  font-weight: 700;
  line-height: 1.18;
  padding: 1px 5px;
  border-radius: var(--sim-radius-sm);
  border: 1px solid var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
  text-align: center;
  white-space: nowrap;
}
.pc-stat--over {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 16%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.pc-pulse {
  border-color: var(--sim-accent);
  box-shadow: 0 0 0 2px color-mix(in oklab, var(--sim-accent) 55%, transparent);
}
.pc-slider-box {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 3px 7px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
}
.pc-slider-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.18;
}
.pc-slider-val {
  padding: 1px 7px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  color: var(--sim-label);
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.pc-range {
  width: 100%;
  height: 18px;
  margin: 0;
  accent-color: var(--sim-accent);
  cursor: pointer;
}
.pc-ticks {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  font-size: 14px;
  font-weight: 700;
  line-height: 1.16;
  color: var(--sim-label-muted);
  font-variant-numeric: tabular-nums;
}
.pc-ticks span { text-align: center; }
.pc-ticks span:first-child { text-align: left; }
.pc-ticks span:last-child { text-align: right; }
.pc-ticks span.is-on { color: var(--sim-label); }
.pc-bench {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 3px 6px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
}
.pc-bench-row {
  display: grid;
  grid-template-columns: minmax(0, 1.48fr) repeat(3, minmax(0, 1fr));
  gap: 4px;
  align-items: stretch;
}
.pc-btn {
  appearance: none;
  min-height: 44px;
  padding: 4px 5px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  color: var(--sim-label);
  font: 700 14px/1.1 var(--sim-font);
  cursor: pointer;
  text-align: center;
  white-space: nowrap;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}
.pc-btn:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.pc-btn--spec {
  background: var(--sim-bg-cell);
  font-weight: 800;
}
.pc-btn[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1.5px var(--sim-accent);
}
.pc-btn--refused[aria-pressed="true"] {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 20%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1.5px var(--sim-error);
}
.pc-banner {
  margin: 0;
  padding: 3px 6px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.16;
  color: var(--sim-label);
  transform-origin: left center;
}
.pc-banner--ok {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.pc-banner--bad {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 16%, var(--sim-bg-surface));
}

.sim-dom-root--portrait .pc {
  padding: 4px 5px;
  gap: 5px;
}
.sim-dom-root--portrait .pc-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
}
.sim-dom-root--portrait .pc-card {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  gap: 4px 8px;
  align-items: center;
  padding: 5px 7px;
}
.sim-dom-root--portrait .pc-card-foot {
  margin-top: 0;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  grid-column: 1 / -1;
}
.sim-dom-root--portrait .pc-img-row {
  flex-direction: row;
  justify-content: space-between;
  gap: 4px;
}
.sim-dom-root--portrait .pc-bench-row {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.sim-dom-root--portrait .pc-btn--spec {
  grid-column: 1 / -1;
}
@media (prefers-reduced-motion: reduce) {
  .pc-card, .pc-btn { transition: none; }
}
`;

export class PriceOfResolutionScene extends DomSimulation {
  static WIDTH = 430;
  static HEIGHT = 358;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 532;
  static FIT = true;
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = { 3: MAP_3, 2: MAP_2 };
  static CONTROLS = [];
  static ARIA_LABEL = 'Three microscope cards comparing Light, SEM, and TEM prices, resolution, preparation, and living-cell support, with a five-notch budget slider and interactive sample-pairing guardrails.';

  static WORLDS = {
    'budget-1cr': {
      label: { en: '₹1 crore · 100 nm virus' },
      params: { budgetLakh: 100, specimen: 'virus' },
    },
    'budget-10l': {
      label: { en: '₹10 lakh · live protozoa' },
      params: { budgetLakh: 10, specimen: 'protozoa' },
    },
  };

  async setup() {
    await super.setup();
    this._worldId = 'budget-1cr';
    this._budgetIdx = 4; // ₹1 crore
    this._budgetLakh = BUDGET_NOTCHES[4].lakh;
    this._specimen = 'virus';
    this._picked = null; // null | 'light' | 'sem' | 'tem'
    this._refused = 0;
    this._refusalKind = 'none';
    this._bannerText = 'Tap Light, SEM, or TEM to pair sample.';
    this._animFrame = 0;

    this.render({
      css: CSS,
      html: '<div class="pc" data-pc="root"></div>',
    });
    applyToneInks(this.root);

    this.root.addEventListener('click', (ev) => {
      const btn = ev.target?.closest?.('[data-act]');
      if (!btn) return;
      this._onAction(btn.dataset.act, btn.dataset.val);
    });
    this.root.addEventListener('input', (ev) => {
      const inp = ev.target;
      if (inp?.dataset?.act === 'budget') {
        this._setBudgetIdx(Number(inp.value), true);
      }
    });

    const initWorld = this.config?.world && PriceOfResolutionScene.WORLDS[this.config.world]
      ? this.config.world
      : null;
    if (initWorld && initWorld !== 'budget-1cr') {
      this.setWorld(initWorld, { source: 'init' });
    } else {
      this.onStep(this.stepIndex ?? 0);
    }
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  setWorld(id, opts = {}) {
    return super.setWorld(id, opts);
  }

  applyWorldParams({ budgetLakh, specimen }, id) {
    this._cancelAnim();
    if (id && PriceOfResolutionScene.WORLDS[id]) this._worldId = id;
    const prevIdx = this._budgetIdx;
    const nextIdx = budgetLakh != null ? notchForLakh(budgetLakh) : this._budgetIdx;
    if (specimen === 'virus' || specimen === 'protozoa') this._specimen = specimen;
    this._picked = null;
    this._refused = 0;
    this._refusalKind = 'none';
    this._bannerText = this._specimen === 'protozoa'
      ? 'Live protozoa ready — tap Light, SEM, or TEM.'
      : '100 nm virus ready — tap Light, SEM, or TEM.';
    this._budgetIdx = nextIdx;
    this._budgetLakh = BUDGET_NOTCHES[nextIdx].lakh;
    this._paint();
    this.refit?.();
    this.requestUiUpdate?.();
    if (prevIdx !== nextIdx) {
      this._animateBudgetGlide(prevIdx, nextIdx, 450);
    } else {
      this._animateBadgePulse(400);
    }
  }

  worldValues() {
    return {
      ...super.worldValues(),
      budgetLakh: this._budgetLakh,
      specimen: this._specimen,
      refused: this._refused,
      refusalKind: this._refusalKind,
    };
  }

  onBeatChange(beatIndex) {
    const map = PriceOfResolutionScene.BEAT_MAPS[this.beats] || MAP_3;
    const n = Number.isFinite(beatIndex) ? Math.trunc(beatIndex) : 0;
    const beat = Math.max(0, Math.min(n, map.length - 1));
    const curStep = map[beat][0].idx;
    this.stepIndex = curStep;
    if (this.root) this.root.dataset.step = String(curStep);
    this.onStep(curStep);
    this._paintRanges?.();
    this.requestUiUpdate?.();
  }

  onStep(curStep) {
    this._cancelAnim();
    if (this.root?.dataset) this.root.dataset.step = String(curStep);
    const isL05World = this._worldId === 'budget-10l' || this.config?.world === 'budget-10l';

    if (isL05World) {
      // Preserve budget-10l (₹10L + live protozoa) for L05 blk-l05-s05-brief breakIt
      this._worldId = 'budget-10l';
      this._budgetIdx = 2;
      this._budgetLakh = BUDGET_NOTCHES[2].lakh;
      this._specimen = 'protozoa';
      this._picked = null;
      this._refused = 0;
      this._refusalKind = 'none';
      this._bannerText = 'Live protozoa (₹10L) — tap TEM or SEM.';
      this._paint();
      this.refit?.();
      this._animateBadgePulse(400);
      return;
    }

    if (curStep === 0) {
      this._worldId = 'budget-1cr';
      this._budgetIdx = 4;
      this._budgetLakh = BUDGET_NOTCHES[4].lakh;
      this._specimen = 'virus';
      this._picked = null;
      this._refused = 0;
      this._refusalKind = 'none';
      this._bannerText = '₹1Cr: all 3 fit. Tap a machine to pair.';
      this.worldChanged?.('budget-1cr', PriceOfResolutionScene.WORLDS['budget-1cr'].params, 'beat');
      this._paint();
      this.refit?.();
      this._animateBadgePulse(400, '[data-narr="price-cards"]');
    } else if (curStep === 1) {
      // Beat 1: detail gained vs life given up -> pulse image-rows & life-tag (0.4 s)
      this._budgetIdx = 4;
      this._budgetLakh = BUDGET_NOTCHES[4].lakh;
      this._picked = null;
      this._refused = 0;
      this._refusalKind = 'none';
      this._bannerText = 'Only Light keeps living cells alive.';
      this._paint();
      this.refit?.();
      this._animateBadgePulse(400);
    } else {
      // Beat 2: drag budget down ₹1Cr -> ₹30L (TEM greys) -> ₹10L (SEM greys) over 0.6 s
      this._picked = null;
      this._refused = 0;
      this._refusalKind = 'none';
      this._bannerText = 'TEM drops at ₹30L, then SEM at ₹10L.';
      this._budgetIdx = 4;
      this._budgetLakh = BUDGET_NOTCHES[4].lakh;
      this._paint();
      this.refit?.();
      this._animateBudgetGlide(4, 2, 600);
    }
  }

  _onAction(act, val) {
    if (act === 'specimen') {
      this._specimen = this._specimen === 'virus' ? 'protozoa' : 'virus';
      if (this._picked) {
        this._evaluatePair(this._picked);
      } else {
        this._refused = 0;
        this._refusalKind = 'none';
        this._bannerText = `Sample: ${SPECIMENS[this._specimen].label}. Tap a machine.`;
        this._paint();
        this.requestUiUpdate?.();
      }
      return;
    }
    if (act === 'pair' && BY_ID[val]) {
      this._evaluatePair(val);
    }
  }

  _setBudgetIdx(idx, fromUser) {
    const clamped = Math.max(0, Math.min(BUDGET_NOTCHES.length - 1, Math.round(idx)));
    if (fromUser) this._cancelAnim();
    this._budgetIdx = clamped;
    this._budgetLakh = BUDGET_NOTCHES[clamped].lakh;
    if (this._picked) {
      this._evaluatePair(this._picked);
      return;
    }
    const lit = INSTRUMENTS.filter((item) => this._budgetLakh >= item.floorLakh).length;
    if (lit === 3) this._bannerText = '₹1Cr: Light, SEM, and TEM all fit.';
    else if (lit === 2) this._bannerText = '₹30L: TEM greys out; Light & SEM fit.';
    else this._bannerText = `${BUDGET_NOTCHES[clamped].tick}: TEM & SEM grey out; Light fits.`;
    this._paint();
    this.requestUiUpdate?.();
  }

  _evaluatePair(machineId) {
    const inst = BY_ID[machineId];
    if (!inst) return;
    this._picked = machineId;
    const overBudget = this._budgetLakh < inst.floorLakh;
    const liveInVacuum = this._specimen === 'protozoa' && !inst.alive;

    if (liveInVacuum) {
      this._refused = 1;
      this._refusalKind = 'live-in-vacuum';
      this._bannerText = `Refused: ${inst.name} vacuum kills live protozoa.`;
    } else if (overBudget) {
      this._refused = 1;
      this._refusalKind = 'over-budget';
      this._bannerText = `Refused: ${inst.name} (${inst.price}) exceeds ${BUDGET_NOTCHES[this._budgetIdx].tick}.`;
    } else {
      this._refused = 0;
      this._refusalKind = 'none';
      if (this._specimen === 'virus' && machineId === 'light') {
        this._bannerText = 'In budget, but 100 nm < 0.2 µm limit.';
      } else if (this._specimen === 'protozoa') {
        this._bannerText = 'Paired: Light keeps protozoa alive.';
      } else {
        this._bannerText = `Paired: ${inst.name} fits within ${BUDGET_NOTCHES[this._budgetIdx].tick}.`;
      }
    }

    this._paint();
    this.requestUiUpdate?.();
    if (this._refused === 1) {
      this._animateRefusalFlash();
    }
  }

  _cancelAnim() {
    if (this._animFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = 0;
    }
  }

  _animateBadgePulse(durMs, selector = '[data-narr="image-rows"], [data-narr="life-tag"]') {
    this._cancelAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function' || !this.root) return;
    const targets = Array.from(this.root.querySelectorAll(selector));
    if (!targets.length) return;
    targets.forEach((el) => el.classList.add('pc-pulse'));
    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const u = Math.min(1, (ts - t0) / durMs);
      const bump = Math.sin(u * Math.PI) * 0.055;
      const s = (1 + bump).toFixed(3);
      targets.forEach((el) => { el.style.transform = `scale(${s})`; });
      if (u < 1) {
        this._animFrame = requestAnimationFrame(tick);
      } else {
        targets.forEach((el) => {
          el.style.transform = '';
          el.classList.remove('pc-pulse');
        });
        this._animFrame = 0;
      }
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  _animateBudgetGlide(fromIdx, toIdx, durMs) {
    this._cancelAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._budgetIdx = toIdx;
      this._budgetLakh = BUDGET_NOTCHES[toIdx].lakh;
      this._paint();
      this.requestUiUpdate?.();
      return;
    }
    let t0 = null;
    let lastNotch = fromIdx;
    const tick = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const u = Math.min(1, (ts - t0) / durMs);
      const k = easeOutCubic(u);
      const fIdx = fromIdx + (toIdx - fromIdx) * k;
      const notch = Math.round(fIdx);
      if (notch !== lastNotch) {
        lastNotch = notch;
        this._budgetIdx = notch;
        this._budgetLakh = BUDGET_NOTCHES[notch].lakh;
        this._syncBudgetDom(fIdx);
      } else {
        const range = this.root.querySelector('[data-act="budget"]');
        if (range) range.style.setProperty('--sim-range-p', `${((fIdx / 4) * 100).toFixed(1)}%`);
      }
      if (u < 1) {
        this._animFrame = requestAnimationFrame(tick);
      } else {
        this._animFrame = 0;
        this._budgetIdx = toIdx;
        this._budgetLakh = BUDGET_NOTCHES[toIdx].lakh;
        this._paint();
        this.requestUiUpdate?.();
      }
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  _animateRefusalFlash() {
    this._cancelAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function' || !this.root) return;
    const el = this.root.querySelector('[data-pc="banner"]');
    if (!el) return;
    const dur = 350;
    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const u = Math.min(1, (ts - t0) / dur);
      const shake = Math.sin(u * Math.PI * 3) * (1 - u) * 4;
      el.style.transform = `translateX(${shake.toFixed(1)}px)`;
      if (u < 1) {
        this._animFrame = requestAnimationFrame(tick);
      } else {
        el.style.transform = '';
        this._animFrame = 0;
      }
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  _syncBudgetDom(fIdx) {
    if (!this.root) return;
    const lakh = this._budgetLakh;
    this.root.querySelectorAll('.pc-card').forEach((cardEl) => {
      const inst = BY_ID[cardEl.getAttribute('data-card')];
      if (!inst) return;
      const ok = lakh >= inst.floorLakh;
      cardEl.setAttribute('data-afford', ok ? 'true' : 'false');
      const stat = cardEl.querySelector('.pc-stat');
      if (stat) {
        stat.textContent = ok ? 'In budget' : 'Over budget';
        stat.classList.toggle('pc-stat--over', !ok);
      }
    });
    const range = this.root.querySelector('[data-act="budget"]');
    if (range) {
      range.value = String(this._budgetIdx);
      range.style.setProperty('--sim-range-p', `${((fIdx / 4) * 100).toFixed(1)}%`);
    }
    const valEl = this.root.querySelector('[data-pc="bval"]');
    if (valEl) valEl.textContent = BUDGET_NOTCHES[this._budgetIdx].label;
    this.root.querySelectorAll('.pc-ticks span').forEach((sp, i) => {
      sp.classList.toggle('is-on', i === this._budgetIdx);
    });
  }

  _paint() {
    const host = this.root?.querySelector?.('[data-pc="root"]');
    if (!host) return;
    host.dataset.b = String(this.stepIndex ?? 0);
    const notch = BUDGET_NOTCHES[this._budgetIdx];
    const pct = ((this._budgetIdx / (BUDGET_NOTCHES.length - 1)) * 100).toFixed(1);

    const cardsHtml = INSTRUMENTS.map((inst) => {
      const ok = this._budgetLakh >= inst.floorLakh;
      const isSel = this._picked === inst.id;
      const isRef = isSel && this._refused === 1;
      const cardCls = `pc-card${isRef ? ' pc-card--refused' : (isSel ? ' pc-card--sel' : '')}`;
      const lifeAttr = inst.alive ? ' data-narr="life-tag"' : '';
      return `<article class="${cardCls}" data-card="${inst.id}" data-afford="${ok ? 'true' : 'false'}">
        <div class="pc-card-top">
          <span class="pc-name">${esc(inst.name)}</span>
          <span class="pc-thumb" aria-hidden="true">${parameciumSvg({ view: inst.view, size: 26 })}</span>
        </div>
        <p class="pc-price">${esc(inst.price)}</p>
        <div class="pc-img-row" data-narr="image-rows">
          <span>${esc(inst.res)}</span>
          <span>${esc(inst.mag)}</span>
        </div>
        <div class="pc-pay-row">${esc(inst.prep)}</div>
        <div class="pc-card-foot">
          <span class="pc-life ${inst.alive ? 'pc-life--yes' : 'pc-life--no'}"${lifeAttr}>${inst.alive ? '✓ Alive' : '✗ Dead'}</span>
          <span class="pc-stat${ok ? '' : ' pc-stat--over'}">${ok ? 'In budget' : 'Over budget'}</span>
        </div>
      </article>`;
    }).join('');

    const ticksHtml = BUDGET_NOTCHES.map((n, i) => (
      `<span class="${i === this._budgetIdx ? 'is-on' : ''}">${esc(n.tick)}</span>`
    )).join('');

    const pairBtns = INSTRUMENTS.map((inst) => {
      const pressed = this._picked === inst.id;
      const refCls = pressed && this._refused === 1 ? ' pc-btn--refused' : '';
      return `<button type="button" class="pc-btn${refCls}" data-act="pair" data-val="${inst.id}" aria-pressed="${pressed ? 'true' : 'false'}">${esc(inst.name)}</button>`;
    }).join('');

    const bannerCls = this._refused === 1
      ? 'pc-banner pc-banner--bad'
      : (this._picked ? 'pc-banner pc-banner--ok' : 'pc-banner');

    host.innerHTML = `<div class="pc-grid" data-narr="price-cards">${cardsHtml}</div>
      <div class="pc-slider-box" data-narr="budget-slider">
        <div class="pc-slider-head">
          <label for="pc-budget-in">Budget</label>
          <span class="pc-slider-val" data-pc="bval">${esc(notch.label)}</span>
        </div>
        <input id="pc-budget-in" class="pc-range" type="range" min="0" max="4" step="1"
          value="${this._budgetIdx}" data-act="budget" style="--sim-range-p:${pct}%"
          aria-label="Laboratory budget: ${esc(notch.label)}"/>
        <div class="pc-ticks" aria-hidden="true">${ticksHtml}</div>
      </div>
      <div class="pc-bench">
        <div class="pc-bench-row">
          <button type="button" class="pc-btn pc-btn--spec" data-act="specimen" aria-label="Switch sample">${esc(SPECIMENS[this._specimen].short)}</button>
          ${pairBtns}
        </div>
        <p class="${bannerCls}" data-pc="banner" aria-live="polite">${esc(this._bannerText)}</p>
      </div>`;
  }

  testState() {
    return {
      stepIndex: this.stepIndex ?? 0,
      world: this._worldId,
      budgetIdx: this._budgetIdx,
      budgetLakh: this._budgetLakh,
      specimen: this._specimen,
      picked: this._picked,
      lit: INSTRUMENTS.filter((item) => this._budgetLakh >= item.floorLakh).length,
      refused: this._refused,
      refusalKind: this._refusalKind,
    };
  }

  destroy() {
    this._cancelAnim();
    super.destroy();
  }
}
