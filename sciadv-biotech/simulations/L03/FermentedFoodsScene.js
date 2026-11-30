// FermentedFoodsScene.js - L03 blk-l03-s04 (3 beats):
// Compact 2x3 Indian fermented-foods counter (DomSimulation, WIDTH=520, FIT=true)
// with crisp token-only SVGs, accurate microbes (Lactobacillus for dairy;
// Lactic acid bacteria + Yeast for idli/dosa/dhokla — never yeast alone),
// benefit chips, gentle finite bubble cue on batter picks, and a high-contrast
// Chosen starter vs Left open control strip. Zero leaked meta-notes.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { esc } from 'simulations/base/SimUi.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // B0: Counter overview + Curd -> Lactobacillus
  [{ idx: 1, dwellMs: null }], // B1: Batters (idli/dosa/dhokla) -> Lactic acid bacteria + Yeast
  [{ idx: 2, dwellMs: null }], // B2: Control strip -> Chosen starter vs Left open
];

const DAIRY_FOODS = [
  {
    id: 'curd',
    name: 'Curd',
    group: 'dairy',
    microbe: 'Lactobacillus',
    benefits: ['Taste', 'Probiotics'],
    svg: `<path d="M11 34h42l-4 13a10 10 0 0 1-9.5 7h-15A10 10 0 0 1 15 47z" fill="var(--sim-series-2)" stroke="var(--sim-stroke)" stroke-width="2.4" stroke-linejoin="round" />`
      + `<ellipse cx="32" cy="34" rx="21" ry="6.5" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2.4" />`
      + `<path d="M18 33a14 4.5 0 0 1 28 0" fill="color-mix(in oklab, var(--sim-series-2) 22%, var(--sim-bg-surface))" />`
      + `<path d="M40 29l11-12" stroke="var(--sim-stroke)" stroke-width="3.2" stroke-linecap="round" />`,
  },
  {
    id: 'cheese',
    name: 'Cheese',
    group: 'dairy',
    microbe: 'Lactobacillus',
    benefits: ['Taste', 'Keeps longer'],
    svg: `<path d="M10 34L44 16l10 11v20H10z" fill="var(--sim-warning)" stroke="var(--sim-stroke)" stroke-width="2.4" stroke-linejoin="round" />`
      + `<path d="M10 34h44v13H10z" fill="color-mix(in oklab, var(--sim-warning) 75%, var(--sim-bg-surface))" stroke="var(--sim-stroke)" stroke-width="2.4" stroke-linejoin="round" />`
      + `<circle cx="22" cy="40" r="3" fill="var(--sim-stroke)" opacity="0.35" />`
      + `<circle cx="35" cy="42" r="2.5" fill="var(--sim-stroke)" opacity="0.35" />`
      + `<circle cx="44" cy="38" r="2.2" fill="var(--sim-stroke)" opacity="0.35" />`,
  },
  {
    id: 'buttermilk',
    name: 'Buttermilk',
    group: 'dairy',
    microbe: 'Lactobacillus',
    benefits: ['Taste', 'Probiotics'],
    svg: `<path d="M20 14h24l-3 36a4 4 0 0 1-4 4H27a4 4 0 0 1-4-4z" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2.4" stroke-linejoin="round" />`
      + `<path d="M21 24h22l-2 25a3 3 0 0 1-3 3H26a3 3 0 0 1-3-3z" fill="color-mix(in oklab, var(--sim-series-2) 32%, var(--sim-bg-surface))" />`
      + `<ellipse cx="32" cy="24" rx="11" ry="3" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="1.8" />`
      + `<path d="M27 34q5 3 10 0" fill="none" stroke="var(--sim-series-2)" stroke-width="2.4" stroke-linecap="round" />`,
  },
];

const BATTER_FOODS = [
  {
    id: 'idli',
    name: 'Idli',
    group: 'batter',
    microbe: 'Lactic acid bacteria + Yeast',
    benefits: ['Soft rise', 'Vitamins'],
    svg: `<ellipse cx="32" cy="48" rx="23" ry="6" fill="var(--sim-series-1)" stroke="var(--sim-stroke)" stroke-width="2.2" />`
      + `<ellipse cx="25" cy="41" rx="12" ry="6.5" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2.2" />`
      + `<ellipse cx="39" cy="41" rx="12" ry="6.5" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2.2" />`
      + `<ellipse cx="32" cy="32" rx="13" ry="7" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2.2" />`
      + `<circle cx="28" cy="31" r="1.4" fill="var(--sim-stroke)" opacity="0.4" />`
      + `<circle cx="35" cy="33" r="1.4" fill="var(--sim-stroke)" opacity="0.4" />`,
  },
  {
    id: 'dosa',
    name: 'Dosa',
    group: 'batter',
    microbe: 'Lactic acid bacteria + Yeast',
    benefits: ['Soft rise', 'Vitamins'],
    svg: `<ellipse cx="32" cy="47" rx="23" ry="6" fill="var(--sim-series-3)" stroke="var(--sim-stroke)" stroke-width="2.2" />`
      + `<path d="M12 42L50 22c3 3 3 10-1 14L17 48c-4 0-6-3-5-6z" fill="var(--sim-warning)" stroke="var(--sim-stroke)" stroke-width="2.3" stroke-linejoin="round" />`
      + `<ellipse cx="50" cy="29" rx="4.5" ry="7" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2" />`,
  },
  {
    id: 'dhokla',
    name: 'Dhokla',
    group: 'batter',
    microbe: 'Lactic acid bacteria + Yeast',
    benefits: ['Soft rise', 'Vitamins'],
    svg: `<ellipse cx="32" cy="49" rx="22" ry="5.5" fill="var(--sim-series-3)" stroke="var(--sim-stroke)" stroke-width="2.2" />`
      + `<rect x="14" y="28" width="17" height="17" rx="3" fill="var(--sim-warning)" stroke="var(--sim-stroke)" stroke-width="2.2" />`
      + `<rect x="33" y="28" width="17" height="17" rx="3" fill="var(--sim-warning)" stroke="var(--sim-stroke)" stroke-width="2.2" />`
      + `<rect x="23" y="16" width="18" height="14" rx="3" fill="color-mix(in oklab, var(--sim-warning) 86%, var(--sim-bg-surface))" stroke="var(--sim-stroke)" stroke-width="2.2" />`
      + `<circle cx="29" cy="21" r="1.5" fill="var(--sim-good)" />`
      + `<circle cx="35" cy="24" r="1.5" fill="var(--sim-stroke)" opacity="0.55" />`,
  },
];

const ALL_FOODS = [...DAIRY_FOODS, ...BATTER_FOODS];
const FOOD_BY_ID = Object.fromEntries(ALL_FOODS.map((f) => [f.id, f]));

const MICROBE_SVG = {
  dairy: `<svg class="ff-micro-svg" viewBox="0 0 36 24" width="32" height="22" aria-hidden="true">`
    + `<rect x="5" y="6" width="26" height="12" rx="6" fill="var(--sim-series-2)" stroke="var(--sim-stroke)" stroke-width="2.2" />`
    + `<path d="M11 12c3-2 6 2 9 0s4 1 5 0" fill="none" stroke="var(--sim-bg-surface)" stroke-width="2" stroke-linecap="round" />`
    + `</svg>`,
  batter: `<svg class="ff-micro-svg" viewBox="0 0 42 24" width="38" height="22" aria-hidden="true">`
    + `<rect x="3" y="8" width="18" height="9" rx="4.5" fill="var(--sim-series-2)" stroke="var(--sim-stroke)" stroke-width="2" />`
    + `<ellipse cx="30" cy="13" rx="8" ry="6.5" fill="var(--sim-warning)" stroke="var(--sim-stroke)" stroke-width="2" />`
    + `<circle cx="36" cy="7" r="3" fill="var(--sim-warning)" stroke="var(--sim-stroke)" stroke-width="1.6" />`
    + `</svg>`,
};

const CSS = `
.ff-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: var(--sim-label);
  font-family: var(--sim-font);
}
.ff-counter {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 7px;
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
}
.ff-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  padding: 3px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid transparent;
}
.ff-row--hi {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 13%, var(--sim-bg-surface));
}
.ff-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-height: 70px;
  padding: 6px 4px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 45%, transparent);
  background: color-mix(in oklab, var(--sim-bg-cell) 52%, var(--sim-bg-surface));
  color: var(--sim-label);
  font: inherit;
  cursor: pointer;
}
.ff-card:focus-visible,
.ff-ctrl-btn:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.ff-card[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
}
.ff-card--dairy[aria-pressed="true"] {
  border-color: var(--sim-series-2);
  background: color-mix(in oklab, var(--sim-series-2) 18%, var(--sim-bg-surface));
}
.ff-card--batter[aria-pressed="true"] {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 18%, var(--sim-bg-surface));
}
.ff-card__svg {
  width: 40px;
  height: 40px;
  display: block;
  flex: 0 0 auto;
}
.ff-card__name {
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}
.ff-detail {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: var(--sim-radius-md);
  border: 2px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  overflow: hidden;
}
.ff-detail--dairy {
  border-color: var(--sim-series-2);
  background: color-mix(in oklab, var(--sim-series-2) 10%, var(--sim-bg-surface));
}
.ff-detail--batter {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 12%, var(--sim-bg-surface));
}
.ff-detail__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.ff-detail__food {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label);
}
.ff-micro-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border-radius: var(--sim-radius-pill);
  font-size: var(--sim-text-sm);
  font-weight: 800;
  background: var(--sim-series-2);
  color: var(--sim-bg-surface);
}
.ff-micro-pill--batter {
  background: var(--sim-accent);
  color: var(--sim-bg-surface);
}
.ff-micro-svg {
  display: block;
  flex: 0 0 auto;
}
.ff-chips {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}
.ff-chip {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: var(--sim-radius-pill);
  font-size: var(--sim-text-sm);
  font-weight: 700;
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
}
.ff-bubbles {
  position: absolute;
  right: 10px;
  bottom: 6px;
  display: flex;
  gap: 5px;
  pointer-events: none;
}
.ff-bubbles i {
  display: block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  border: 2px solid var(--sim-accent);
  background: color-mix(in oklab, var(--sim-warning) 35%, var(--sim-bg-surface));
  opacity: 0;
  animation: ff-bub-rise 1.2s ease-out 2 forwards;
}
.ff-bubbles i:nth-child(2) { width: 9px; height: 9px; animation-delay: 0.25s; }
.ff-bubbles i:nth-child(3) { width: 6px; height: 6px; animation-delay: 0.5s; }
@keyframes ff-bub-rise {
  0% { transform: translateY(4px) scale(0.75); opacity: 0; }
  35% { opacity: 0.95; }
  100% { transform: translateY(-16px) scale(1.05); opacity: 0; }
}
.ff-control {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: var(--sim-radius-md);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
  background: var(--sim-bg-surface);
}
.ff-control--hi {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface));
}
.ff-ctrl-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.ff-ctrl-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 6px 10px;
  border-radius: var(--sim-radius-pill);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 60%, transparent);
  background: color-mix(in oklab, var(--sim-bg-cell) 50%, var(--sim-bg-surface));
  color: var(--sim-label);
  font: inherit;
  font-size: var(--sim-text-sm);
  font-weight: 800;
  cursor: pointer;
}
.ff-ctrl-btn--starter[aria-pressed="true"] {
  background: var(--sim-good);
  border-color: var(--sim-good);
  color: var(--sim-bg-surface);
}
.ff-ctrl-btn--open[aria-pressed="true"] {
  background: var(--sim-error);
  border-color: var(--sim-error);
  color: var(--sim-bg-surface);
}
.ff-status {
  margin: 0;
  font-size: var(--sim-text-sm);
  font-weight: 700;
  color: var(--sim-label);
  line-height: 1.25;
}
.sim-dom-root--portrait .ff-wrap { gap: 4px; }
.sim-dom-root--portrait .ff-counter { padding: 4px; gap: 3px; }
.sim-dom-root--portrait .ff-row { gap: 4px; padding: 1px; }
.sim-dom-root--portrait .ff-card { min-height: 46px; padding: 2px 2px; gap: 1px; }
.sim-dom-root--portrait .ff-card__svg { width: 24px; height: 24px; }
.sim-dom-root--portrait .ff-card__name { font-size: 14px; }
.sim-dom-root--portrait .ff-detail { padding: 4px 7px; gap: 3px; }
.sim-dom-root--portrait .ff-detail__top { gap: 4px; }
.sim-dom-root--portrait .ff-detail__food { font-size: 15px; }
.sim-dom-root--portrait .ff-micro-pill { font-size: 14px; padding: 2px 6px; gap: 4px; }
.sim-dom-root--portrait .ff-micro-svg { width: 24px; height: 16px; }
.sim-dom-root--portrait .ff-chip { font-size: 14px; padding: 1px 7px; }
.sim-dom-root--portrait .ff-control { padding: 4px 7px; gap: 3px; }
.sim-dom-root--portrait .ff-ctrl-btn { font-size: 14.5px; min-height: 44px; padding: 4px 6px; }
.sim-dom-root--portrait .ff-status { font-size: 14px; line-height: 1.2; }
@media (prefers-reduced-motion: reduce) {
  .ff-bubbles { display: none; }
}
`;

function foodCardHtml(food) {
  return `<button type="button" class="ff-card ff-card--${food.group}" data-food="${food.id}" aria-pressed="false">`
    + `<svg class="ff-card__svg" viewBox="0 0 64 64" width="40" height="40" aria-hidden="true">${food.svg}</svg>`
    + `<span class="ff-card__name">${esc(food.name)}</span>`
    + `</button>`;
}

export class FermentedFoodsScene extends withBeats(DomSimulation) {
  static FIT = true;
  static WIDTH = 520;
  static HEIGHT = 416;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 324;
  static CONTINUOUS = false;
  static SETTING = 'none';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 3: BEAT_STEP_MAP };
  static CONTROLS = [];
  static ARIA_LABEL = 'A 2 by 3 counter of six Indian fermented foods: curd, cheese, buttermilk, idli, dosa, and dhokla. Tap any food to view its microbe and benefits, or switch between chosen starter and left open.';

  constructor(container, config) {
    super(container, config);
    this._stepIdx = 0;
    this._selectedId = 'curd';
    this._controlMode = 'starter'; // 'starter' | 'open'
    this._bubbleSeq = 0;
    this._els = null;
    this._onClick = null;
  }

  async setup() {
    await super.setup();
    const dairyHtml = DAIRY_FOODS.map(foodCardHtml).join('');
    const batterHtml = BATTER_FOODS.map(foodCardHtml).join('');

    this.render({
      css: CSS,
      html: `<div class="ff-wrap">
        <div class="ff-counter" data-narr="counter">
          <div class="ff-row" id="ff-dairy">${dairyHtml}</div>
          <div class="ff-row" id="ff-batters" data-narr="batters">${batterHtml}</div>
        </div>
        <div class="ff-detail" id="ff-detail" data-narr="microbe" aria-live="polite"></div>
        <div class="ff-control" id="ff-control" data-narr="control">
          <div class="ff-ctrl-row">
            <button type="button" class="ff-ctrl-btn ff-ctrl-btn--starter" data-ctrl="starter" aria-pressed="true">Chosen starter</button>
            <button type="button" class="ff-ctrl-btn ff-ctrl-btn--open" data-ctrl="open" aria-pressed="false">Left open</button>
          </div>
          <p class="ff-status" id="ff-status"></p>
        </div>
      </div>`,
    });

    this._els = {
      batters: this.root.querySelector('#ff-batters'),
      detail: this.root.querySelector('#ff-detail'),
      control: this.root.querySelector('#ff-control'),
      status: this.root.querySelector('#ff-status'),
      starterBtn: this.root.querySelector('[data-ctrl="starter"]'),
      openBtn: this.root.querySelector('[data-ctrl="open"]'),
    };

    this._onClick = (ev) => {
      const foodBtn = ev.target?.closest?.('.ff-card');
      if (foodBtn && foodBtn.dataset.food) {
        this._selectedId = foodBtn.dataset.food;
        this._bubbleSeq += 1;
        this._paint();
        return;
      }
      const ctrlBtn = ev.target?.closest?.('.ff-ctrl-btn');
      if (ctrlBtn && ctrlBtn.dataset.ctrl) {
        this._controlMode = ctrlBtn.dataset.ctrl === 'open' ? 'open' : 'starter';
        this._paint();
      }
    };
    this.root.addEventListener('click', this._onClick);

    this.onStep(this.stepIndex);
  }

  onStep(stepIdx) {
    const s = Number.isFinite(stepIdx) ? Math.max(0, Math.min(2, Math.trunc(stepIdx))) : 0;
    this._stepIdx = s;
    if (s === 0) {
      this._selectedId = 'curd';
      this._controlMode = 'starter';
    } else if (s === 1) {
      this._selectedId = 'idli';
      this._controlMode = 'starter';
      this._bubbleSeq += 1;
    } else {
      this._selectedId = 'curd';
      this._controlMode = 'open';
    }
    this._paint();
  }

  _paint() {
    const els = this._els;
    if (!els || !this.root) return;

    const food = FOOD_BY_ID[this._selectedId] || FOOD_BY_ID.curd;
    const isBatter = food.group === 'batter';
    const isOpen = this._controlMode === 'open';

    this.root.querySelectorAll('.ff-card').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.food === food.id ? 'true' : 'false');
    });

    if (els.batters) {
      els.batters.classList.toggle('ff-row--hi', this._stepIdx === 1 || isBatter);
    }

    if (els.detail) {
      els.detail.classList.toggle('ff-detail--dairy', !isBatter);
      els.detail.classList.toggle('ff-detail--batter', isBatter);
      const pillCls = isBatter ? 'ff-micro-pill ff-micro-pill--batter' : 'ff-micro-pill';
      const chipsHtml = food.benefits.map((b) => `<span class="ff-chip">${esc(b)}</span>`).join('');
      const bubHtml = isBatter
        ? `<span class="ff-bubbles" data-seq="${this._bubbleSeq}" aria-hidden="true"><i></i><i></i><i></i></span>`
        : '';
      els.detail.innerHTML = `<div class="ff-detail__top">`
        + `<span class="ff-detail__food">${esc(food.name)}</span>`
        + `<span class="${pillCls}">${MICROBE_SVG[food.group]}<span>${esc(food.microbe)}</span></span>`
        + `</div>`
        + `<div class="ff-chips">${chipsHtml}</div>`
        + bubHtml;
    }

    if (els.control) {
      els.control.classList.toggle('ff-control--hi', this._stepIdx === 2);
    }
    if (els.starterBtn) els.starterBtn.setAttribute('aria-pressed', isOpen ? 'false' : 'true');
    if (els.openBtn) els.openBtn.setAttribute('aria-pressed', isOpen ? 'true' : 'false');
    if (els.status) {
      els.status.textContent = isOpen
        ? 'Left open: random airborne microbes spoil plain milk quickly.'
        : 'Chosen starter + steady warmth: safe, tasty, and keeps for days.';
    }
  }

  testState() {
    const food = FOOD_BY_ID[this._selectedId] || FOOD_BY_ID.curd;
    return {
      stepIdx: this._stepIdx,
      selected: food.id,
      microbe: food.microbe,
      benefits: food.benefits.join(','),
      controlMode: this._controlMode,
      foodCount: ALL_FOODS.length,
      yeastAloneAnywhere: ALL_FOODS.some((f) => f.microbe.toLowerCase() === 'yeast'),
    };
  }

  destroy() {
    if (this._onClick && this.root) this.root.removeEventListener('click', this._onClick);
    this._onClick = null;
    this._els = null;
    super.destroy();
  }
}
