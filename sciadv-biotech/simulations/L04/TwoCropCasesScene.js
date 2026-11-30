// TwoCropCasesScene.js - L04 blk-l04-s05 (3 beats):
// Compact split-pane DOM comparison board (WIDTH=520, FIT=true) showing the 5 crop
// traits strip, side-by-side Bt cotton vs Golden Rice rows (missing trait, added gene
// & source, crisp "Toxin protein" vs "Enzymes -> pigment" row for Q-63b), and Row 4
// interactive benefit chips (Farmer / Family / Soil, >=44px, dark-safe tone inks).
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { esc } from 'simulations/base/SimUi.js';
import { applyToneInks } from 'simulations/base/kit/SimLookDom.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // B0: 5-trait strip + Rows 1-2 (missing trait; gene & source)
  [{ idx: 1, dwellMs: null }], // B1: Row 3 (Plant builds: Toxin protein vs Enzymes -> pigment)
  [{ idx: 2, dwellMs: null }], // B2: Row 4 interactive benefit chips (Farmer / Family / Soil)
];

const TRAITS = [
  { id: 'stress', label: 'Stress tolerance' },
  { id: 'viral', label: 'Viral resistance' },
  { id: 'yield', label: 'Higher yield' },
  { id: 'insect', label: 'Insect resistance', tag: 'Bt', tone: 'good' },
  { id: 'nutrition', label: 'Better nutrition', tag: 'Rice', tone: 'warn' },
];

const BENEFIT_OPTS = [
  { id: 'farmer', label: 'Farmer' },
  { id: 'family', label: 'Family' },
  { id: 'soil', label: 'Soil' },
];

const CHECKS = {
  cotton: {
    farmer: { tone: 'good', glyph: '\u2713', text: 'Bt cotton \u2192 Farmer (protects bolls).' },
    family: { tone: 'warn', glyph: '\u2013', text: 'Bt cotton defends leaves, not meals.' },
    soil: { tone: 'bad', glyph: '\u2717', text: 'Bt acts in caterpillars, not soil.' },
  },
  rice: {
    family: { tone: 'good', glyph: '\u2713', text: 'Golden Rice \u2192 Family (vitamin A).' },
    farmer: { tone: 'warn', glyph: '\u2013', text: 'Golden Rice adds nutrition, not defence.' },
    soil: { tone: 'bad', glyph: '\u2717', text: 'Pigment builds in grain, not soil.' },
  },
};

const COTTON_SVG = `<svg class="tcc-ico" viewBox="0 0 32 32" width="20" height="20" aria-hidden="true">`
  + `<path d="M16 27v-7" stroke="var(--sim-good)" stroke-width="2.6" stroke-linecap="round" />`
  + `<path d="M16 22l-7-3 4 5zM16 22l7-3-4 5z" fill="var(--sim-good)" stroke="var(--sim-stroke)" stroke-width="1.4" stroke-linejoin="round" />`
  + `<circle cx="11.5" cy="14.5" r="5" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="1.8" />`
  + `<circle cx="20.5" cy="14.5" r="5" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="1.8" />`
  + `<circle cx="16" cy="10.5" r="5.4" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="1.8" />`
  + `</svg>`;

const RICE_SVG = `<svg class="tcc-ico" viewBox="0 0 32 32" width="20" height="20" aria-hidden="true">`
  + `<ellipse cx="16" cy="15" rx="10" ry="6.5" fill="var(--sim-warning)" stroke="var(--sim-stroke)" stroke-width="1.8" />`
  + `<path d="M5 16h22c-1 7-5 10-11 10S6 23 5 16z" fill="var(--sim-series-1)" stroke="var(--sim-stroke)" stroke-width="1.8" stroke-linejoin="round" />`
  + `<line x1="4" y1="16" x2="28" y2="16" stroke="var(--sim-stroke)" stroke-width="2" stroke-linecap="round" />`
  + `</svg>`;

const CSS = `
.tcc-wrap {
  display: flex;
  flex-direction: column;
  gap: 5px;
  color: var(--sim-label);
  font-family: var(--sim-font);
}
.tcc-traits {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px 6px;
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 60%, transparent);
}
.tcc-trait {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 7px;
  border-radius: var(--sim-radius-pill, 999px);
  border: 1.5px solid color-mix(in oklab, var(--sim-stroke) 42%, transparent);
  background: color-mix(in oklab, var(--sim-bg-cell) 55%, var(--sim-bg-surface));
  color: var(--sim-label-muted);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.15;
}
.tcc-trait--good {
  color: var(--sim-label);
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.tcc-trait--warn {
  color: var(--sim-label);
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 16%, var(--sim-bg-surface));
}
.tcc-trait-tag {
  padding: 0 5px;
  border-radius: var(--sim-radius-pill, 999px);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
}
.tcc-trait--good .tcc-trait-tag {
  background: var(--sim-good);
  color: var(--sim-ink-on-good, var(--sim-bg-deep));
}
.tcc-trait--warn .tcc-trait-tag {
  background: var(--sim-warning);
  color: var(--sim-ink-on-warning, var(--sim-bg-deep));
}

.tcc-board {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px;
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
}
.tcc-heads {
  display: grid;
  grid-template-columns: 102px minmax(0, 1fr) minmax(0, 1fr);
  gap: 6px;
  align-items: center;
}
.tcc-head-spacer {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label-muted);
  padding-left: 4px;
}
.tcc-head {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 3px 7px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 45%, transparent);
  background: color-mix(in oklab, var(--sim-bg-cell) 50%, var(--sim-bg-surface));
}
.tcc-head--cotton {
  border-color: color-mix(in oklab, var(--sim-good) 65%, var(--sim-stroke));
  background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface));
}
.tcc-head--rice {
  border-color: color-mix(in oklab, var(--sim-warning) 75%, var(--sim-stroke));
  background: color-mix(in oklab, var(--sim-warning) 14%, var(--sim-bg-surface));
}
.tcc-ico { flex: 0 0 auto; display: block; }
.tcc-head-title {
  margin: 0;
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 15px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}

.tcc-band {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 4px 6px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 32%, transparent);
  background: color-mix(in oklab, var(--sim-bg-cell) 42%, var(--sim-bg-surface));
  transition: border-color 0.25s ease, background 0.25s ease, opacity 0.25s ease;
}
.tcc-band--row {
  display: grid;
  grid-template-columns: 102px minmax(0, 1fr) minmax(0, 1fr);
  gap: 6px;
  align-items: center;
}
.tcc-band--hi {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 11%, var(--sim-bg-surface));
}
.tcc-band--dim {
  opacity: 0.74;
}
.tcc-band-lbl {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label-muted);
  line-height: 1.15;
}
.tcc-band--hi .tcc-band-lbl {
  color: var(--sim-label);
}
.tcc-pair {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 6px;
}
.tcc-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label);
  line-height: 1.18;
}

.tcc-badge {
  display: inline-block;
  align-self: flex-start;
  padding: 1px 7px;
  border-radius: var(--sim-radius-pill, 999px);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
}
.tcc-badge--protein {
  background: var(--sim-good);
  color: var(--sim-ink-on-good, var(--sim-bg-deep));
}
.tcc-badge--enzyme {
  background: var(--sim-warning);
  color: var(--sim-ink-on-warning, var(--sim-bg-deep));
}
.tcc-sub {
  font-size: 14px;
  color: var(--sim-label-muted);
  line-height: 1.15;
}

.tcc-chip-group {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.tcc-chip {
  flex: 1 1 0;
  min-width: 60px;
  min-height: 44px;
  padding: 2px 5px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font: inherit;
  font-size: 14px;
  font-weight: 800;
  cursor: pointer;
  text-align: center;
}
.tcc-chip:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.tcc-chip[aria-pressed="true"] {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}
.tcc-chip[data-tone="good"] {
  background: var(--sim-good);
  border-color: var(--sim-good);
  color: var(--sim-ink-on-good, var(--sim-bg-deep));
}
.tcc-chip[data-tone="warn"] {
  background: var(--sim-warning);
  border-color: var(--sim-warning);
  color: var(--sim-ink-on-warning, var(--sim-bg-deep));
}
.tcc-chip[data-tone="bad"] {
  background: var(--sim-bad);
  border-color: var(--sim-bad);
  color: var(--sim-ink-on-bad, var(--sim-bg-deep));
}

.tcc-check {
  margin: 1px 0 0;
  padding: 3px 7px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 40%, transparent);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.18;
}
.tcc-check[data-tone="good"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.tcc-check[data-tone="warn"] {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 16%, var(--sim-bg-surface));
}
.tcc-check[data-tone="bad"] {
  border-color: var(--sim-bad);
  background: color-mix(in oklab, var(--sim-bad) 14%, var(--sim-bg-surface));
}

.sim-dom-root--portrait .tcc-wrap { gap: 3px; }
.sim-dom-root--portrait .tcc-traits { padding: 2px 4px; gap: 2px 3px; }
.sim-dom-root--portrait .tcc-trait { padding: 1px 4px; gap: 2px; font-size: 14.5px; font-weight: 600; line-height: 1.08; letter-spacing: -0.02em; }
.sim-dom-root--portrait .tcc-trait-tag { padding: 0 4px; font-size: 14.5px; }
.sim-dom-root--portrait .tcc-board { padding: 3px 4px; gap: 2px; }
.sim-dom-root--portrait .tcc-heads,
.sim-dom-root--portrait .tcc-band--row { grid-template-columns: 56px minmax(0, 1fr) minmax(0, 1fr); gap: 4px; }
.sim-dom-root--portrait .tcc-head-spacer { font-size: 14.5px; padding-left: 2px; }
.sim-dom-root--portrait .tcc-head { padding: 2px 4px; gap: 3px; }
.sim-dom-root--portrait .tcc-head-title { font-size: 14.5px; }
.sim-dom-root--portrait .tcc-band { padding: 2px 4px; gap: 1px; border-width: 1.5px; }
.sim-dom-root--portrait .tcc-band-lbl { font-size: 14.5px; line-height: 1.06; letter-spacing: -0.02em; }
.sim-dom-root--portrait .tcc-pair { gap: 4px; }
.sim-dom-root--portrait .tcc-cell { font-size: 14.5px; line-height: 1.08; gap: 1px; letter-spacing: -0.02em; }
.sim-dom-root--portrait .tcc-badge { padding: 0 4px; font-size: 14.5px; line-height: 1.1; white-space: nowrap; letter-spacing: -0.03em; }
.sim-dom-root--portrait .tcc-sub { font-size: 14.5px; line-height: 1.06; }
.sim-dom-root--portrait .tcc-chip-group { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2px; }
.sim-dom-root--portrait .tcc-chip { min-width: 0; padding: 2px 1px; font-size: 14.5px; min-height: 44px; letter-spacing: -0.03em; }
.sim-dom-root--portrait .tcc-check { padding: 2px 5px; font-size: 14.5px; line-height: 1.1; }
`;

function benefitChipsHtml(colId) {
  return BENEFIT_OPTS.map((opt) => (
    `<button type="button" class="tcc-chip" data-col="${colId}" data-opt="${opt.id}" aria-pressed="false">${esc(opt.label)}</button>`
  )).join('');
}

export class TwoCropCasesScene extends withBeats(DomSimulation) {
  static FIT = true;
  static WIDTH = 560;
  static HEIGHT = 362;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 298;
  static CONTINUOUS = false;
  static SETTING = 'none';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 3: BEAT_STEP_MAP };
  static CONTROLS = [];
  static ARIA_LABEL = 'Side-by-side comparison of Bt cotton and Golden Rice under the five crop-engineering traits: missing trait, added gene and source, toxin protein versus pigment-making enzymes, and interactive who-benefits chips.';

  constructor(container, config) {
    super(container, config);
    this._stepIdx = 0;
    this._pick = { cotton: null, rice: null };
    this._lastCol = null;
    this._els = null;
    this._onClick = null;
  }

  async setup() {
    await super.setup();
    const traitsHtml = TRAITS.map((tr) => {
      const cls = tr.tone ? ` tcc-trait--${tr.tone}` : '';
      const tag = tr.tag ? `<span class="tcc-trait-tag">${esc(tr.tag)}</span>` : '';
      return `<span class="tcc-trait${cls}">${esc(tr.label)}${tag}</span>`;
    }).join('');

    this.render({
      css: CSS,
      html: `<div class="tcc-wrap">
        <div class="tcc-traits" data-narr="trait-strip" aria-label="Five crop engineering traits">${traitsHtml}</div>
        <div class="tcc-board" data-narr="cases-board" aria-label="Bt cotton and Golden Rice comparison board">
          <div class="tcc-heads">
            <span class="tcc-head-spacer">Row</span>
            <div class="tcc-head tcc-head--cotton">${COTTON_SVG}<h3 class="tcc-head-title">Bt cotton</h3></div>
            <div class="tcc-head tcc-head--rice">${RICE_SVG}<h3 class="tcc-head-title">Golden Rice</h3></div>
          </div>

          <div class="tcc-band tcc-band--row" id="tcc-r1">
            <span class="tcc-band-lbl">1. Lacks</span>
            <div class="tcc-cell">Bollworm defence</div>
            <div class="tcc-cell">Beta-carotene</div>
          </div>

          <div class="tcc-band tcc-band--row" id="tcc-r2">
            <span class="tcc-band-lbl">2. Gene</span>
            <div class="tcc-cell">Bt (soil bacteria)</div>
            <div class="tcc-cell">2 (maize, bacteria)</div>
          </div>

          <div class="tcc-band tcc-band--row" id="tcc-r3" data-narr="makes-row">
            <span class="tcc-band-lbl">3. Builds</span>
            <div class="tcc-cell">
              <span class="tcc-badge tcc-badge--protein">Toxin protein</span>
              <span class="tcc-sub">leaves &amp; stems</span>
            </div>
            <div class="tcc-cell">
              <span class="tcc-badge tcc-badge--enzyme">Enzymes \u2192 pigment</span>
              <span class="tcc-sub">in grain</span>
            </div>
          </div>

          <div class="tcc-band" id="tcc-r4" data-narr="benefit-row">
            <span class="tcc-band-lbl">4. Who benefits?</span>
            <div class="tcc-pair">
              <div class="tcc-chip-group" role="group" aria-label="Who benefits from Bt cotton">${benefitChipsHtml('cotton')}</div>
              <div class="tcc-chip-group" role="group" aria-label="Who benefits from Golden Rice">${benefitChipsHtml('rice')}</div>
            </div>
            <p class="tcc-check" id="tcc-check" data-tone="idle" aria-live="polite"></p>
          </div>
        </div>
      </div>`,
    });

    applyToneInks(this.root);

    this._els = {
      r1: this.root.querySelector('#tcc-r1'),
      r2: this.root.querySelector('#tcc-r2'),
      r3: this.root.querySelector('#tcc-r3'),
      r4: this.root.querySelector('#tcc-r4'),
      check: this.root.querySelector('#tcc-check'),
      chips: Array.from(this.root.querySelectorAll('.tcc-chip')),
    };

    this._onClick = (ev) => {
      const btn = ev.target?.closest?.('.tcc-chip');
      if (!btn) return;
      const col = btn.dataset.col;
      const opt = btn.dataset.opt;
      if (!CHECKS[col] || !CHECKS[col][opt]) return;
      this._pick[col] = opt;
      this._lastCol = col;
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
    this._paint();
  }

  _paint() {
    if (!this._els) return;
    const s = this._stepIdx;

    // Beat focus: B0 highlights Rows 1-2; B1 highlights Row 3; B2 highlights Row 4
    this._els.r1?.classList.toggle('tcc-band--hi', s === 0);
    this._els.r2?.classList.toggle('tcc-band--hi', s === 0);
    this._els.r1?.classList.toggle('tcc-band--dim', s === 1);
    this._els.r2?.classList.toggle('tcc-band--dim', s === 1);

    this._els.r3?.classList.toggle('tcc-band--hi', s === 1);
    this._els.r3?.classList.toggle('tcc-band--dim', s === 0);

    this._els.r4?.classList.toggle('tcc-band--hi', s === 2);
    this._els.r4?.classList.toggle('tcc-band--dim', s < 2 && !this._pick.cotton && !this._pick.rice);

    for (const btn of this._els.chips) {
      const col = btn.dataset.col;
      const opt = btn.dataset.opt;
      const selected = this._pick[col] === opt;
      btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
      if (selected) {
        btn.dataset.tone = CHECKS[col][opt].tone;
      } else {
        delete btn.dataset.tone;
      }
    }

    if (this._els.check) {
      const bothRight = this._pick.cotton === 'farmer' && this._pick.rice === 'family';
      if (bothRight) {
        this._els.check.dataset.tone = 'good';
        this._els.check.textContent = '\u2713 Matched: Farmer (Bt) & Family (Rice).';
      } else if (this._lastCol && this._pick[this._lastCol]) {
        const res = CHECKS[this._lastCol][this._pick[this._lastCol]];
        this._els.check.dataset.tone = res.tone;
        this._els.check.textContent = `${res.glyph} ${res.text}`;
      } else {
        this._els.check.dataset.tone = 'idle';
        this._els.check.textContent = s === 2
          ? 'Tap Farmer, Family, or Soil for each crop.'
          : 'Pick who benefits in Row 4.';
      }
    }
  }

  testState() {
    return {
      step: this._stepIdx,
      pick: { ...this._pick },
      bothRight: this._pick.cotton === 'farmer' && this._pick.rice === 'family',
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
