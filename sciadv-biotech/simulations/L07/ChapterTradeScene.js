// ChapterTradeScene.js - L07 blk-l07-s07 (3 beats):
// Compact 7-lesson synthesis board (WIDTH=520, HEIGHT<=420, FIT=true) covering all seven chapter
// stops accurately from Beat 0 (never blank above fold). B0 shows all 7 tappable cards with their
// gain/bill lines; B1 spotlights selected card (GM Crops default) with animated twin Gain and
// Bill-to-settle bars; B2 highlights the unified 7-card synthesis strip.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { esc } from 'simulations/base/SimUi.js';
import { applyToneInks } from 'simulations/base/kit/SimLookDom.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // B0: all 7 lesson cards populated with gain/bill lines
  [{ idx: 1, dwellMs: null }], // B1: spotlights GM Crops + animated Gain & Bill bars
  [{ idx: 2, dwellMs: null }], // B2: unified 7-card synthesis strip lit
];

const LESSONS = [
  {
    id: 'curd',
    num: 1,
    title: 'Curd & Yeast',
    shortGain: 'Kitchen ease',
    shortBill: 'Spoils fast',
    gainText: 'Kitchen fermentation needs no factory.',
    billText: 'Short shelf life — spoils within days.',
    gainPct: 48,
    billPct: 40,
  },
  {
    id: 'microbes',
    num: 2,
    title: 'Fast Microbes',
    shortGain: 'Fast doubling',
    shortBill: 'Sterile care',
    gainText: 'Doubles rapidly on cheap nutrient broth.',
    billText: 'Needs strict sterile contamination control.',
    gainPct: 64,
    billPct: 54,
  },
  {
    id: 'enzymes',
    num: 3,
    title: 'Enzymes & Oil',
    shortGain: 'Cold & oil',
    shortBill: 'Heat/pH limit',
    gainText: 'Cold-water stain wash and oil clean-up.',
    billText: 'Narrow heat and pH range limits action.',
    gainPct: 72,
    billPct: 60,
  },
  {
    id: 'crops',
    num: 4,
    title: 'GM Crops',
    shortGain: 'Bt & Vit A',
    shortBill: 'Border/refuge',
    gainText: 'Less spraying (Bt) and beta-carotene rice.',
    billText: 'Needs border bands and refuge strips.',
    gainPct: 84,
    billPct: 78,
  },
  {
    id: 'insulin',
    num: 5,
    title: 'Bacterial Insulin',
    shortGain: 'Steady supply',
    shortBill: 'Lab cost & price',
    gainText: 'Steady human insulin grown in bacteria.',
    billText: 'High lab purification cost and drug price.',
    gainPct: 90,
    billPct: 76,
  },
  {
    id: 'fermenters',
    num: 6,
    title: 'Fermenters',
    shortGain: 'Tonne scale',
    shortBill: 'Energy & cooling',
    gainText: 'Tonne-scale batches with steady control.',
    billText: 'High energy, cooling, and batch-spoil risk.',
    gainPct: 86,
    billPct: 82,
  },
  {
    id: 'society',
    num: 7,
    title: 'Field & Society',
    shortGain: 'Biosafety rules',
    shortBill: 'Patents & access',
    gainText: 'Biosafety and ethics guide safe choices.',
    billText: 'Balancing patents, seed saving, and access.',
    gainPct: 78,
    billPct: 88,
  },
];

function cardHtml(item) {
  return `<button type="button" class="ct-card" data-ct-id="${item.id}" aria-pressed="false">
    <span class="ct-ctitle">${esc(item.title)}</span>
    <span class="ct-cline ct-cgain">+ ${esc(item.shortGain)}</span>
    <span class="ct-cline ct-cbill">\u2212 ${esc(item.shortBill)}</span>
  </button>`;
}

const CSS = `
.ct-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--sim-label);
  font-family: var(--sim-font);
}
.ct-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm, 8px);
  border: 1.5px solid color-mix(in oklab, var(--sim-stroke) 42%, transparent);
  background: var(--sim-bg-surface);
}
.ct-kicker {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
}
.ct-legend {
  display: flex;
  align-items: center;
  gap: 6px;
}
.ct-pill {
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill, 999px);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  white-space: nowrap;
}
.ct-pill--gain {
  background: var(--sim-good);
  color: var(--sim-ink-on-good, var(--sim-bg-deep));
}
.ct-pill--bill {
  background: var(--sim-bad);
  color: var(--sim-ink-on-bad, var(--sim-bg-deep));
}

.ct-cards {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ct-row {
  display: grid;
  gap: 5px;
}
.ct-row--4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.ct-row--3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }

.ct-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-height: 54px;
  padding: 5px 5px;
  border-radius: var(--sim-radius-sm, 10px);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 48%, transparent);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease, opacity 0.2s ease, box-shadow 0.2s ease;
}
.ct-card:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 1px;
}
.ct-card--dim {
  opacity: 0.62;
}
.ct-card--unified {
  border-color: color-mix(in oklab, var(--sim-accent) 72%, var(--sim-stroke));
  background: color-mix(in oklab, var(--sim-accent) 8%, var(--sim-bg-surface));
}
.ct-card[aria-pressed="true"] {
  opacity: 1;
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  box-shadow: 0 2px 0 color-mix(in oklab, var(--sim-accent) 45%, transparent);
}
.ct-ctitle {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}
.ct-cline {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.12;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.ct-cgain { color: var(--sim-good); }
.ct-cbill { color: var(--sim-bad); }

.ct-detail {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 10px;
  border-radius: var(--sim-radius-md, 12px);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 48%, transparent);
  background: var(--sim-bg-surface);
  transition: border-color 0.25s ease, background 0.25s ease;
}
.ct-detail--lit {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 9%, var(--sim-bg-surface));
}
.ct-dhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.ct-dtitle {
  margin: 0;
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 16px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}
.ct-dstep {
  padding: 1px 8px;
  border-radius: var(--sim-radius-pill, 999px);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  font-size: 14px;
  font-weight: 800;
  white-space: nowrap;
}

.ct-meters {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ct-mrow {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.ct-mtop {
  display: flex;
  align-items: center;
  gap: 8px;
}
.ct-mlabel {
  flex: 0 0 92px;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
}
.ct-mlabel--gain { color: var(--sim-good); }
.ct-mlabel--bill { color: var(--sim-bad); }
.ct-track {
  flex: 1 1 auto;
  height: 11px;
  border-radius: var(--sim-radius-pill, 999px);
  background: var(--sim-bg-cell);
  border: 1px solid color-mix(in oklab, var(--sim-stroke) 42%, transparent);
  overflow: hidden;
}
.ct-fill {
  display: block;
  height: 100%;
  width: 0%;
  border-radius: var(--sim-radius-pill, 999px);
  transition: width 0.36s ease;
}
.ct-fill--gain { background: var(--sim-good); }
.ct-fill--bill { background: var(--sim-bad); }
.ct-mtext {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label);
  line-height: 1.22;
}

.ct-summary {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: var(--sim-radius-md, 12px);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 45%, transparent);
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  transition: border-color 0.25s ease, background 0.25s ease;
}
.ct-summary--lit {
  border-color: var(--sim-accent);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}
.ct-sum-arrow {
  font-weight: 800;
}

@media (prefers-reduced-motion: reduce) {
  .ct-fill, .ct-card, .ct-detail, .ct-summary { transition: none; }
}

.sim-dom-root--portrait .ct-wrap { gap: 3px; }
.sim-dom-root--portrait .ct-head { padding: 2px 6px; gap: 4px; }
.sim-dom-root--portrait .ct-kicker { font-size: 14px; }
.sim-dom-root--portrait .ct-pill { padding: 1px 6px; font-size: 14px; }
.sim-dom-root--portrait .ct-cards { gap: 3px; }
.sim-dom-root--portrait .ct-row { gap: 3px; }
.sim-dom-root--portrait .ct-row--4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.sim-dom-root--portrait .ct-row--3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.sim-dom-root--portrait .ct-card {
  min-height: 44px;
  padding: 2px 3px;
  gap: 0;
  align-items: center;
  justify-content: center;
  text-align: center;
}
.sim-dom-root--portrait .ct-cline { display: none; }
.sim-dom-root--portrait .ct-ctitle { font-size: 14px; line-height: 1.06; }
.sim-dom-root--portrait .ct-detail { padding: 4px 6px; gap: 2px; }
.sim-dom-root--portrait .ct-dtitle { font-size: 15px; }
.sim-dom-root--portrait .ct-dstep { font-size: 14px; padding: 1px 7px; }
.sim-dom-root--portrait .ct-meters { gap: 2px; }
.sim-dom-root--portrait .ct-mrow { gap: 1px; }
.sim-dom-root--portrait .ct-mlabel { flex: 0 0 auto; white-space: nowrap; font-size: 14px; }
.sim-dom-root--portrait .ct-track { height: 7px; }
.sim-dom-root--portrait .ct-mtext { font-size: 14px; line-height: 1.12; }
.sim-dom-root--portrait .ct-summary { padding: 3px 6px; font-size: 14px; text-align: center; }
`;

export class ChapterTradeScene extends withBeats(DomSimulation) {
  static FIT = true;
  static WIDTH = 520;
  static HEIGHT = 378;
  static PORTRAIT_WIDTH = 354;
  static PORTRAIT_HEIGHT = 290;
  static CONTINUOUS = false;
  static SETTING = 'none';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 3: BEAT_STEP_MAP };
  static CONTROLS = [];
  static ARIA_LABEL = 'Seven chapter trade-off cards from curd and yeast to field and society, each pairing useful gain against a bill to settle, with a live comparison panel and synthesis strip.';

  constructor(container, config) {
    super(container, config);
    this._stepIdx = 0;
    this._selectedId = 'curd';
    this._els = null;
    this._onClick = null;
  }

  async setup() {
    await super.setup();
    const rowTop = LESSONS.slice(0, 4).map(cardHtml).join('');
    const rowBot = LESSONS.slice(4).map(cardHtml).join('');

    this.render({
      css: CSS,
      html: `<div class="ct-wrap">
        <div class="ct-head">
          <span class="ct-kicker">Seven chapter moves</span>
          <div class="ct-legend" data-narr="benefit-cost">
            <span class="ct-pill ct-pill--gain">+ Gain</span>
            <span class="ct-pill ct-pill--bill">\u2212 Bill</span>
          </div>
        </div>
        <div class="ct-cards" data-narr="seven-cards" role="group" aria-label="Seven chapter topic cards">
          <div class="ct-row ct-row--4">${rowTop}</div>
          <div class="ct-row ct-row--3">${rowBot}</div>
        </div>
        <section class="ct-detail" data-narr="trade-detail" aria-live="polite">
          <div class="ct-dhead">
            <h3 class="ct-dtitle" id="ct-dtitle"></h3>
            <span class="ct-dstep" id="ct-dstep"></span>
          </div>
          <div class="ct-meters" data-narr="meter-pair">
            <div class="ct-mrow">
              <div class="ct-mtop">
                <span class="ct-mlabel ct-mlabel--gain">Gain</span>
                <div class="ct-track"><span class="ct-fill ct-fill--gain" id="ct-gain-fill"></span></div>
              </div>
              <p class="ct-mtext" id="ct-gain-text"></p>
            </div>
            <div class="ct-mrow">
              <div class="ct-mtop">
                <span class="ct-mlabel ct-mlabel--bill">Bill to settle</span>
                <div class="ct-track"><span class="ct-fill ct-fill--bill" id="ct-bill-fill"></span></div>
              </div>
              <p class="ct-mtext" id="ct-bill-text"></p>
            </div>
          </div>
        </section>
        <div class="ct-summary" data-narr="trade-summary">
          <span>Useful work</span>
          <span class="ct-sum-arrow" aria-hidden="true">\u2194</span>
          <span>Control, risk &amp; access</span>
        </div>
      </div>`,
    });

    applyToneInks(this.root);

    const q = (sel) => this.root?.querySelector(sel);
    this._els = {
      cards: Array.from(this.root.querySelectorAll('.ct-card')),
      detail: q('.ct-detail'),
      dtitle: q('#ct-dtitle'),
      dstep: q('#ct-dstep'),
      gainFill: q('#ct-gain-fill'),
      billFill: q('#ct-bill-fill'),
      gainText: q('#ct-gain-text'),
      billText: q('#ct-bill-text'),
      summary: q('.ct-summary'),
    };

    this._onClick = (ev) => {
      const btn = ev.target?.closest?.('.ct-card');
      if (!btn) return;
      const id = btn.dataset.ctId;
      if (!id || id === this._selectedId) return;
      this._selectedId = id;
      this.animateFor(420);
      this._paint();
    };
    this.root.addEventListener('click', this._onClick);
    this._paint();
  }

  refreshTheme() {
    super.refreshTheme();
    if (this.root) applyToneInks(this.root);
  }

  onStep(idx) {
    this._stepIdx = idx;
    // Cold-start deterministic selection per beat: B0 curd, B1 GM Crops spotlight, B2 society/unified
    this._selectedId = idx === 0 ? 'curd' : (idx === 1 ? 'crops' : 'society');
    this.animateFor(420);
    this._paint();
  }

  _paint() {
    if (!this.root || !this._els) return;
    const active = LESSONS.find((item) => item.id === this._selectedId) || LESSONS[0];
    this.root.dataset.step = String(this._stepIdx);
    this.root.dataset.selected = active.id;

    for (const card of this._els.cards) {
      const isSelected = card.dataset.ctId === active.id;
      card.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      card.classList.toggle('ct-card--dim', this._stepIdx === 1 && !isSelected);
      card.classList.toggle('ct-card--unified', this._stepIdx === 2);
    }

    if (this._els.detail) {
      this._els.detail.classList.toggle('ct-detail--lit', this._stepIdx === 1);
    }
    if (this._els.dtitle) this._els.dtitle.textContent = `Lesson ${active.num} trade-off`;
    if (this._els.dstep) this._els.dstep.textContent = `${active.num} of 7`;
    if (this._els.gainFill) this._els.gainFill.style.width = `${active.gainPct}%`;
    if (this._els.billFill) this._els.billFill.style.width = `${active.billPct}%`;
    if (this._els.gainText) this._els.gainText.textContent = active.gainText;
    if (this._els.billText) this._els.billText.textContent = active.billText;
    if (this._els.summary) {
      this._els.summary.classList.toggle('ct-summary--lit', this._stepIdx === 2);
    }
  }

  testState() {
    const active = LESSONS.find((item) => item.id === this._selectedId) || LESSONS[0];
    return {
      step: this._stepIdx,
      order: LESSONS.map((item) => item.id).join(','),
      selected: active.id,
      gainPct: active.gainPct,
      billPct: active.billPct,
      cardCount: LESSONS.length,
    };
  }

  destroy() {
    if (this._onClick && this.root) {
      this.root.removeEventListener('click', this._onClick);
    }
    this._onClick = null;
    this._els = null;
    super.destroy();
  }
}
