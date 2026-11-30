// ProductShelfScene.js - L02 blk-l02-s07 (2 beats):
// Compact 3x3 shelf of 9 everyday biotech items with crisp unclipped token-only
// SVG icons and ONE high-contrast status banner distinguishing living microbes
// (e.g. curd) from non-living helper molecules made earlier by microbes
// (detergent & drain cleaner). Zero reserved _beat field; 1:1 data-narr cues
// (shelf, cleaners, maker).
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { esc } from 'simulations/base/SimUi.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // B0: Explore all 9 items on the shelf
  [{ idx: 1, dwellMs: null }], // B1: Contrast living microbes (curd) vs non-living helpers (cleaners)
];

const ITEMS = [
  {
    id: 'curd',
    name: 'Curd',
    kind: 'living',
    badge: 'Living microbes',
    maker: 'Living bacteria thicken warm milk right inside the bowl.',
    svg: `<path d="M10 34h44l-4 13a10 10 0 0 1-9.5 7h-17A10 10 0 0 1 14 47z" fill="var(--sim-series-3)" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linejoin="round" />`
      + `<ellipse cx="32" cy="34" rx="22" ry="6.5" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2.2" />`
      + `<path d="M19 33a13 4.5 0 0 1 26 0" fill="color-mix(in oklab, var(--sim-good) 24%, var(--sim-bg-surface))" />`
      + `<path d="M40 28l11-12" stroke="var(--sim-stroke)" stroke-width="3" stroke-linecap="round" />`,
  },
  {
    id: 'bread',
    name: 'Bread',
    kind: 'living',
    badge: 'Living microbes',
    maker: 'Living yeast puffs up the dough with gas bubbles before baking.',
    svg: `<path d="M10 47V34a22 14 0 0 1 44 0v13a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5z" fill="var(--sim-series-4)" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linejoin="round" />`
      + `<path d="M11 33a21 13 0 0 1 42 0v3c-14 4-28 4-42 0z" fill="var(--sim-warning)" opacity="0.55" />`
      + `<path d="M22 29l-3 7M32 27l-3 7M42 29l-3 7" stroke="var(--sim-bg-surface)" stroke-width="2.6" stroke-linecap="round" />`,
  },
  {
    id: 'batter',
    name: 'Idli batter',
    kind: 'living',
    badge: 'Living microbes',
    maker: 'Living microbes sour and fluff the wet batter overnight.',
    svg: `<rect x="13" y="29" width="38" height="24" rx="6" fill="var(--sim-series-2)" stroke="var(--sim-stroke)" stroke-width="2.2" />`
      + `<path d="M16 29c2-9 10-13 16-13s14 4 16 13z" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2.2" />`
      + `<circle cx="26" cy="24" r="2.2" fill="var(--sim-stroke)" opacity="0.35" />`
      + `<circle cx="36" cy="22" r="2.5" fill="var(--sim-stroke)" opacity="0.35" />`
      + `<rect x="10" y="27" width="44" height="6" rx="3" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2" />`,
  },
  {
    id: 'detergent',
    name: 'Detergent',
    kind: 'helper',
    cleaner: true,
    badge: 'Non-living helpers',
    maker: 'Non-living helper molecules made earlier by microbes—no living cells inside.',
    svg: `<rect x="24" y="10" width="14" height="8" rx="2.5" fill="var(--sim-stroke)" />`
      + `<path d="M18 18h24l9 10v20a6 6 0 0 1-6 6H19a6 6 0 0 1-6-6V28z" fill="var(--sim-series-1)" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linejoin="round" />`
      + `<path d="M44 26h5a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-4" fill="none" stroke="var(--sim-stroke)" stroke-width="2.6" stroke-linecap="round" />`
      + `<rect x="19" y="33" width="22" height="14" rx="3" fill="var(--sim-bg-surface)" />`
      + `<path d="M30 36v8M26 40h8" stroke="var(--sim-series-1)" stroke-width="2.4" stroke-linecap="round" />`,
  },
  {
    id: 'drain',
    name: 'Drain cleaner',
    kind: 'helper',
    cleaner: true,
    badge: 'Non-living helpers',
    maker: 'Non-living helper molecules made earlier by microbes—no living cells inside.',
    svg: `<rect x="26" y="9" width="12" height="8" rx="2" fill="var(--sim-stroke)" />`
      + `<path d="M23 17h18v9l6 8v15a5 5 0 0 1-5 5H22a5 5 0 0 1-5-5V34l6-8z" fill="var(--sim-error)" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linejoin="round" />`
      + `<rect x="22" y="35" width="20" height="13" rx="3" fill="var(--sim-bg-surface)" />`
      + `<path d="M32 37c3 4 4 6 4 7.5a4 4 0 0 1-8 0c0-1.5 1-3.5 4-7.5z" fill="var(--sim-error)" />`,
  },
  {
    id: 'rice',
    name: 'Golden rice',
    kind: 'gene',
    badge: 'Moved-in gene',
    maker: 'Grain grown from a rice plant carrying a moved-in gene.',
    svg: `<path d="M12 36h40l-4 11a10 10 0 0 1-9 6H25a10 10 0 0 1-9-6z" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linejoin="round" />`
      + `<path d="M15 36c3-12 11-18 17-18s14 6 17 18z" fill="var(--sim-warning)" stroke="var(--sim-stroke)" stroke-width="2" />`
      + `<ellipse cx="26" cy="30" rx="4" ry="2" fill="var(--sim-bg-surface)" opacity="0.6" />`
      + `<ellipse cx="37" cy="28" rx="4" ry="2" fill="var(--sim-bg-surface)" opacity="0.6" />`
      + `<ellipse cx="32" cy="33" rx="4" ry="2" fill="var(--sim-bg-surface)" opacity="0.5" />`,
  },
  {
    id: 'cotton',
    name: 'Cotton shirt',
    kind: 'gene',
    badge: 'Moved-in gene',
    maker: 'Cloth from a cotton plant carrying a moved-in gene.',
    svg: `<path d="M24 13h16l13 8-6 10-5-3v23a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V28l-5 3-6-10z" fill="var(--sim-good)" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linejoin="round" />`
      + `<path d="M25 13a7 5 0 0 0 14 0" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2" />`
      + `<line x1="32" y1="20" x2="32" y2="53" stroke="var(--sim-bg-surface)" stroke-width="2" opacity="0.6" />`,
  },
  {
    id: 'insulin',
    name: 'Insulin vial',
    kind: 'helper',
    badge: 'Made by microbes',
    maker: 'Purified medicine made earlier by bacteria carrying a human gene.',
    svg: `<rect x="26" y="9" width="12" height="6" rx="2" fill="var(--sim-stroke)" />`
      + `<rect x="23" y="15" width="18" height="7" rx="2.5" fill="var(--sim-series-6)" stroke="var(--sim-stroke)" stroke-width="2" />`
      + `<rect x="21" y="22" width="22" height="31" rx="5" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2.2" />`
      + `<rect x="24" y="34" width="16" height="16" rx="3" fill="var(--sim-series-6)" opacity="0.85" />`
      + `<path d="M32 25v6M29 28h6" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linecap="round" />`,
  },
  {
    id: 'biofuel',
    name: 'Biofuel can',
    kind: 'product',
    badge: 'Made from bio-oil',
    maker: 'Liquid fuel made from plant oil or microbe-processed crops.',
    svg: `<path d="M18 20h20l8 8v20a5 5 0 0 1-5 5H19a5 5 0 0 1-5-5V25a5 5 0 0 1 4-5z" fill="var(--sim-series-5)" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linejoin="round" />`
      + `<path d="M38 20l8-7 5 5-8 7z" fill="var(--sim-series-5)" stroke="var(--sim-stroke)" stroke-width="2" stroke-linejoin="round" />`
      + `<rect x="19" y="31" width="22" height="14" rx="3" fill="var(--sim-bg-surface)" />`
      + `<path d="M30 34c3 3 4 5 4 6.5a4 4 0 0 1-8 0c0-1.5 1-3.5 4-6.5z" fill="var(--sim-good)" />`,
  },
];

const CSS = `
.ps-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--sim-label);
  font-family: var(--sim-font);
}
.ps-shelf {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  padding: 7px;
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
}
.ps-cleaners {
  grid-column: span 2;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  padding: 3px;
  margin: -3px;
  border-radius: var(--sim-radius-md);
  border: 2px solid transparent;
}
.ps-cleaners--hi {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 12%, var(--sim-bg-surface));
}
.ps-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-height: 64px;
  padding: 5px 4px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 45%, transparent);
  background: color-mix(in oklab, var(--sim-bg-cell) 50%, var(--sim-bg-surface));
  color: var(--sim-label);
  font: inherit;
  cursor: pointer;
}
.ps-item:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.ps-item[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
}
.ps-item--living[aria-pressed="true"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
}
.ps-item--helper[aria-pressed="true"] {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 18%, var(--sim-bg-surface));
}
.ps-item__svg {
  width: 40px;
  height: 40px;
  display: block;
  flex: 0 0 auto;
}
.ps-item__name {
  font-size: var(--sim-text-sm);
  font-weight: 700;
  color: var(--sim-label);
  text-align: center;
  line-height: 1.12;
}
.ps-banner {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 7px 9px;
  border-radius: var(--sim-radius-md);
  border: 2px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  min-height: 58px;
}
.ps-banner--living {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface));
}
.ps-banner--helper {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 14%, var(--sim-bg-surface));
}
.ps-banner__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.ps-banner__title {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: var(--sim-text-md);
  font-weight: 800;
  color: var(--sim-label);
}
.ps-pill {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill);
  font-size: var(--sim-text-sm);
  font-weight: 800;
  background: var(--sim-accent);
  color: var(--sim-bg-surface);
}
.ps-pill--living {
  background: var(--sim-good);
  color: var(--sim-bg-surface);
}
.ps-pill--helper {
  background: var(--sim-error);
  color: var(--sim-bg-surface);
}
.ps-banner__text {
  margin: 0;
  font-size: var(--sim-text-sm);
  color: var(--sim-label);
  line-height: 1.28;
}
.ps-compare {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.ps-cmp-box {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 6px 7px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-surface);
  border: 2px solid var(--sim-stroke);
  font-size: var(--sim-text-sm);
  line-height: 1.25;
}
.ps-cmp-box--living { border-color: var(--sim-good); }
.ps-cmp-box--helper { border-color: var(--sim-error); }
.ps-key-row {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}
.sim-dom-root--portrait .ps-wrap { gap: 4px; }
.sim-dom-root--portrait .ps-shelf { gap: 4px; padding: 5px; }
.sim-dom-root--portrait .ps-cleaners { gap: 4px; padding: 2px; margin: -2px; }
.sim-dom-root--portrait .ps-item { min-height: 50px; padding: 3px 2px; gap: 2px; }
.sim-dom-root--portrait .ps-item__svg { width: 28px; height: 28px; }
.sim-dom-root--portrait .ps-item__name { font-size: 16px; line-height: 1.1; }
.sim-dom-root--portrait .ps-banner { padding: 5px 7px; min-height: 44px; gap: 3px; }
.sim-dom-root--portrait .ps-banner__title { font-size: 16px; }
.sim-dom-root--portrait .ps-banner__text { font-size: 16px; line-height: 1.15; }
.sim-dom-root--portrait .ps-pill { padding: 2px 6px; font-size: 15.5px; }
.sim-dom-root--portrait .ps-compare { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; }
.sim-dom-root--portrait .ps-cmp-box { padding: 4px 6px; gap: 2px; font-size: 15.5px; line-height: 1.15; }
`;

function itemBtnHtml(item) {
  return `<button type="button" class="ps-item ps-item--${item.kind}" data-obj="${item.id}" aria-pressed="false">`
    + `<svg class="ps-item__svg" viewBox="0 0 64 64" width="40" height="40" aria-hidden="true">${item.svg}</svg>`
    + `<span class="ps-item__name">${esc(item.name)}</span>`
    + `</button>`;
}

export class ProductShelfScene extends withBeats(DomSimulation) {
  static WIDTH = 520;
  static HEIGHT = 395;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 318;
  static FIT = true;
  static CONTINUOUS = false;
  static SETTING = 'none';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 2: BEAT_STEP_MAP };
  static CONTROLS = [];
  static ARIA_LABEL = 'A 3 by 3 shelf of nine everyday biotech items. Tap any item to see whether living microbes or non-living helper molecules made it.';

  constructor(container, config) {
    super(container, config);
    this._stepIdx = 0;
    this._selectedId = null;
    this._els = null;
  }

  async setup() {
    await super.setup();
    const row1 = ITEMS.slice(0, 3).map(itemBtnHtml).join('');
    const cleaners = ITEMS.slice(3, 5).map(itemBtnHtml).join('');
    const rice = itemBtnHtml(ITEMS[5]);
    const row3 = ITEMS.slice(6, 9).map(itemBtnHtml).join('');

    this.render({
      css: CSS,
      html: `<div class="ps-wrap">
        <div class="ps-shelf" data-narr="shelf">
          ${row1}
          <div class="ps-cleaners" id="ps-cleaners" data-narr="cleaners">${cleaners}</div>
          ${rice}
          ${row3}
        </div>
        <div class="ps-banner" id="ps-banner" data-narr="maker" aria-live="polite"></div>
      </div>`,
    });

    this._els = {
      cleaners: this.root.querySelector('#ps-cleaners'),
      banner: this.root.querySelector('#ps-banner'),
    };

    this.root.querySelector('.ps-shelf')?.addEventListener('click', (ev) => {
      const btn = ev.target.closest?.('.ps-item');
      if (!btn) return;
      const id = btn.dataset.obj;
      this._selectedId = this._selectedId === id ? null : id;
      this._paint();
    });

    this._paint();
    this.onStep(this.stepIndex);
  }

  onStep(step) {
    this._stepIdx = Number.isFinite(step) ? step : 0;
    this._selectedId = null;
    this._paint();
  }

  _paint() {
    const els = this._els;
    if (!els || !this.root) return;

    const compareMode = this._stepIdx === 1 && !this._selectedId;
    const activeIds = new Set(
      this._selectedId
        ? [this._selectedId]
        : (compareMode ? ['curd', 'detergent', 'drain'] : []),
    );

    this.root.querySelectorAll('.ps-item').forEach((btn) => {
      btn.setAttribute('aria-pressed', activeIds.has(btn.dataset.obj) ? 'true' : 'false');
    });

    if (els.cleaners) {
      els.cleaners.classList.toggle(
        'ps-cleaners--hi',
        compareMode || this._selectedId === 'detergent' || this._selectedId === 'drain',
      );
    }

    if (!els.banner) return;
    els.banner.classList.remove('ps-banner--living', 'ps-banner--helper');

    if (this._selectedId) {
      const item = ITEMS.find((x) => x.id === this._selectedId);
      if (!item) return;
      const pillCls = item.kind === 'living'
        ? 'ps-pill ps-pill--living'
        : (item.cleaner ? 'ps-pill ps-pill--helper' : 'ps-pill');
      if (item.kind === 'living') els.banner.classList.add('ps-banner--living');
      if (item.cleaner) els.banner.classList.add('ps-banner--helper');
      els.banner.innerHTML = `<div class="ps-banner__top">`
        + `<span class="ps-banner__title">${esc(item.name)}</span>`
        + `<span class="${pillCls}">${esc(item.badge)}</span>`
        + `</div>`
        + `<p class="ps-banner__text">${esc(item.maker)}</p>`;
      return;
    }

    if (compareMode) {
      els.banner.innerHTML = `<div class="ps-compare">`
        + `<div class="ps-cmp-box ps-cmp-box--living">`
        + `<span class="ps-pill ps-pill--living">Curd: living</span>`
        + `<span>Living bacteria thicken milk right inside the bowl.</span>`
        + `</div>`
        + `<div class="ps-cmp-box ps-cmp-box--helper">`
        + `<span class="ps-pill ps-pill--helper">Cleaners: helpers</span>`
        + `<span>Non-living helper molecules made earlier—no cells in bottle.</span>`
        + `</div>`
        + `</div>`;
      return;
    }

    els.banner.innerHTML = `<div class="ps-banner__top">`
      + `<span class="ps-banner__title">Tap an item</span>`
      + `<div class="ps-key-row">`
      + `<span class="ps-pill ps-pill--living">Living</span>`
      + `<span class="ps-pill ps-pill--helper">Helpers</span>`
      + `<span class="ps-pill">Moved gene</span>`
      + `</div>`
      + `</div>`
      + `<p class="ps-banner__text">Living cells, helper products, or a moved-in crop gene.</p>`;
  }

  testState() {
    return {
      stepIdx: this._stepIdx,
      selected: this._selectedId,
      compareMode: this._stepIdx === 1 && !this._selectedId,
      order: ITEMS.map((x) => x.id),
    };
  }

  destroy() {
    this._els = null;
    super.destroy();
  }
}
