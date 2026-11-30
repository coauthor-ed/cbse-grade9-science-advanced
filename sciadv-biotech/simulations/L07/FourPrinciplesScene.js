// FourPrinciplesScene.js - L07 blk-l07-s05 (3 beats):
// Compact 2x2 bioethics principle matrix (WIDTH=520, FIT=true) implementing the exact
// textbook p. 82 quadrant memberships. B0 lights top row (Beneficence, Non-maleficence),
// B1 lights bottom row (Autonomy, Justice), B2 auto-selects GMO crops lighting
// Beneficence + Autonomy + Justice (NOT Non-maleficence). Woven tech chips show a
// crisp 1-line plain English gloss on tap.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { esc } from 'simulations/base/SimUi.js';
import { applyToneInks } from 'simulations/base/kit/SimLookDom.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // B0: top row lit (Beneficence + Non-maleficence)
  [{ idx: 1, dwellMs: null }], // B1: bottom row lit (Autonomy + Justice)
  [{ idx: 2, dwellMs: null }], // B2: auto-selects GMO crops (Beneficence + Autonomy + Justice)
];

const QUADS = [
  { id: 'bene', narr: 'quad-bene', row: 'top', name: 'Beneficence', gloss: 'Doing good', tone: 'good' },
  { id: 'mal', narr: 'quad-mal', row: 'top', name: 'Non-maleficence', gloss: 'Doing no harm', tone: 'bad' },
  { id: 'auto', narr: 'quad-auto', row: 'bot', name: 'Autonomy', gloss: 'Freedom to choose', tone: 'series2' },
  { id: 'just', narr: 'quad-just', row: 'bot', name: 'Justice', gloss: 'Fairness', tone: 'warn' },
];

// Exact p. 82 figure quadrant memberships (FIGURES.md):
// Beneficence: GMO crops, Designer babies
// Non-maleficence: Gene drives
// Autonomy: GMO crops, Designer babies
// Justice: GMO crops, Designer babies, Xenotransplants, Genetic testing
const TECHS = [
  {
    id: 'gmo',
    label: 'GMO crops',
    lit: ['bene', 'auto', 'just'],
    gloss: 'Crops given a new gene for yield, nutrition, or pest defence.',
  },
  {
    id: 'drives',
    label: 'Gene drives',
    lit: ['mal'],
    gloss: 'Engineered genes made to spread fast through wild populations.',
  },
  {
    id: 'babies',
    label: 'Designer babies',
    lit: ['bene', 'auto', 'just'],
    gloss: 'Editing human embryos to choose traits before birth.',
  },
  {
    id: 'xeno',
    label: 'Xenotransplants',
    lit: ['just'],
    gloss: 'Placing organs grown in engineered animals into human patients.',
  },
  {
    id: 'testing',
    label: 'Genetic testing',
    lit: ['just'],
    gloss: 'Reading a person\'s DNA to check inherited health risks.',
  },
];

function quadIconSvg(id) {
  if (id === 'bene') {
    return `<svg class="fp-ico" viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">`
      + `<circle cx="14" cy="14" r="11" fill="var(--sim-good)" stroke="var(--sim-stroke)" stroke-width="1.8" />`
      + `<path d="M14 9v10M9 14h10" stroke="var(--sim-ink-on-good, var(--sim-bg-deep))" stroke-width="2.6" stroke-linecap="round" />`
      + `</svg>`;
  }
  if (id === 'mal') {
    return `<svg class="fp-ico" viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">`
      + `<path d="M14 4l9 3.5v6.5c0 5.5-3.8 9.2-9 11-5.2-1.8-9-5.5-9-11V7.5z" fill="var(--sim-bad)" stroke="var(--sim-stroke)" stroke-width="1.8" stroke-linejoin="round" />`
      + `<path d="M10.5 14h7" stroke="var(--sim-ink-on-bad, var(--sim-bg-deep))" stroke-width="2.6" stroke-linecap="round" />`
      + `</svg>`;
  }
  if (id === 'auto') {
    return `<svg class="fp-ico" viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">`
      + `<circle cx="14" cy="14" r="11" fill="var(--sim-series-2)" stroke="var(--sim-stroke)" stroke-width="1.8" />`
      + `<path d="M9 14h10M15 10l4 4-4 4" fill="none" stroke="var(--sim-ink-on-2, var(--sim-bg-deep))" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />`
      + `</svg>`;
  }
  return `<svg class="fp-ico" viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">`
    + `<circle cx="14" cy="14" r="11" fill="var(--sim-warning)" stroke="var(--sim-stroke)" stroke-width="1.8" />`
    + `<path d="M8 12h12M14 9v10M10.5 19h7" fill="none" stroke="var(--sim-ink-on-warning, var(--sim-bg-deep))" stroke-width="2.2" stroke-linecap="round" />`
    + `</svg>`;
}

const CSS = `
.fp-wrap {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: var(--sim-label);
  font-family: var(--sim-font);
}
.fp-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.fp-quad {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 9px 10px;
  border-radius: var(--sim-radius-md);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 45%, transparent);
  background: var(--sim-bg-surface);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-stroke) 20%, transparent);
  transition: opacity 0.25s ease, border-color 0.25s ease, background 0.25s ease, box-shadow 0.25s ease;
}
.fp-quad--dim {
  opacity: 0.42;
  box-shadow: none;
}
.fp-quad--lit[data-tone="good"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-good) 35%, transparent);
}
.fp-quad--lit[data-tone="bad"] {
  border-color: var(--sim-bad);
  background: color-mix(in oklab, var(--sim-bad) 13%, var(--sim-bg-surface));
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-bad) 35%, transparent);
}
.fp-quad--lit[data-tone="series2"] {
  border-color: var(--sim-series-2);
  background: color-mix(in oklab, var(--sim-series-2) 14%, var(--sim-bg-surface));
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-series-2) 35%, transparent);
}
.fp-quad--lit[data-tone="warn"] {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 16%, var(--sim-bg-surface));
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-warning) 35%, transparent);
}
.fp-qhead {
  display: flex;
  align-items: center;
  gap: 6px;
}
.fp-ico {
  flex: 0 0 auto;
  display: block;
}
.fp-qname {
  margin: 0;
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 15px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}
.fp-qfoot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.fp-qgloss {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label-muted);
  line-height: 1.18;
}
.fp-qbadge {
  display: inline-block;
  flex: 0 0 auto;
  padding: 1px 8px;
  border-radius: var(--sim-radius-pill, 999px);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  background: var(--sim-bg-cell);
  color: var(--sim-label-muted);
}
.fp-quad--lit[data-tone="good"] .fp-qbadge {
  background: var(--sim-good);
  color: var(--sim-ink-on-good, var(--sim-bg-deep));
}
.fp-quad--lit[data-tone="bad"] .fp-qbadge {
  background: var(--sim-bad);
  color: var(--sim-ink-on-bad, var(--sim-bg-deep));
}
.fp-quad--lit[data-tone="series2"] .fp-qbadge {
  background: var(--sim-series-2);
  color: var(--sim-ink-on-2, var(--sim-bg-deep));
}
.fp-quad--lit[data-tone="warn"] .fp-qbadge {
  background: var(--sim-warning);
  color: var(--sim-ink-on-warning, var(--sim-bg-deep));
}

.fp-gloss-bar {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 9px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 45%, transparent);
  background: var(--sim-bg-surface);
}
.fp-count-pill {
  flex: 0 0 auto;
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill, 999px);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  font-size: 14px;
  font-weight: 800;
  line-height: 1.2;
  white-space: nowrap;
}
.fp-gloss-text {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label);
  line-height: 1.24;
}

.fp-tray {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.fp-chip {
  flex: 1 1 auto;
  min-height: 44px;
  padding: 6px 10px;
  border-radius: var(--sim-radius-pill, 999px);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font: inherit;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  cursor: pointer;
  text-align: center;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}
.fp-chip:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.fp-chip[aria-pressed="true"] {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}

.sim-dom-root--portrait .fp-wrap { gap: 4px; }
.sim-dom-root--portrait .fp-grid { gap: 4px; }
.sim-dom-root--portrait .fp-quad { padding: 4px 6px; gap: 2px; }
.sim-dom-root--portrait .fp-qhead { gap: 4px; }
.sim-dom-root--portrait .fp-ico { width: 16px; height: 16px; }
.sim-dom-root--portrait .fp-qname { font-size: 14px; line-height: 1.08; white-space: nowrap; }
.sim-dom-root--portrait .fp-qfoot { gap: 4px; }
.sim-dom-root--portrait .fp-qgloss { font-size: 14px; line-height: 1.08; white-space: nowrap; }
.sim-dom-root--portrait .fp-qbadge { display: none; }
.sim-dom-root--portrait .fp-gloss-bar { padding: 3px 6px; gap: 5px; align-items: center; }
.sim-dom-root--portrait .fp-count-pill { padding: 1px 6px; font-size: 14px; line-height: 1.1; }
.sim-dom-root--portrait .fp-gloss-text { font-size: 14px; line-height: 1.12; }
.sim-dom-root--portrait .fp-tray { gap: 4px; }
.sim-dom-root--portrait .fp-chip { min-height: 51px; padding: 2px 5px; font-size: 14px; white-space: nowrap; }
`;

export class FourPrinciplesScene extends withBeats(DomSimulation) {
  static FIT = true;
  static WIDTH = 520;
  static HEIGHT = 344;
  static PORTRAIT_WIDTH = 384;
  static PORTRAIT_HEIGHT = 290;
  static CONTINUOUS = false;
  static SETTING = 'none';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 3: BEAT_STEP_MAP };
  static CONTROLS = [];
  static ARIA_LABEL = 'Four bioethics principles (Beneficence, Non-maleficence, Autonomy, Justice) in a 2 by 2 matrix with five tappable technology chips showing exact p. 82 quadrant memberships and plain English glosses.';

  constructor(container, config) {
    super(container, config);
    this._stepIdx = 0;
    this._picked = '';
    this._els = null;
    this._onClick = null;
  }

  async setup() {
    await super.setup();
    this.render({
      css: CSS,
      html: `<div class="fp-wrap">
        <div class="fp-grid" data-narr="quad-grid" role="group" aria-label="Four bioethics principles">
          ${QUADS.map((q) => `<article class="fp-quad" data-q="${q.id}" data-row="${q.row}" data-tone="${q.tone}" data-narr="${q.narr}">
            <div class="fp-qhead">${quadIconSvg(q.id)}<h3 class="fp-qname">${esc(q.name)}</h3></div>
            <div class="fp-qfoot"><p class="fp-qgloss">${esc(q.gloss)}</p><span class="fp-qbadge">Active</span></div>
          </article>`).join('')}
        </div>
        <div class="fp-gloss-bar" aria-live="polite">
          <span class="fp-count-pill" id="fp-pill">Top row</span>
          <p class="fp-gloss-text" id="fp-gloss"></p>
        </div>
        <div class="fp-tray" data-narr="tech-chips" role="group" aria-label="Biotechnology examples">
          ${TECHS.map((tech) => `<button type="button" class="fp-chip" data-chip="${tech.id}" aria-pressed="false">${esc(tech.label)}</button>`).join('')}
        </div>
      </div>`,
    });

    applyToneInks(this.root);

    this._els = {
      quads: Array.from(this.root.querySelectorAll('.fp-quad')),
      chips: Array.from(this.root.querySelectorAll('.fp-chip')),
      pill: this.root.querySelector('#fp-pill'),
      gloss: this.root.querySelector('#fp-gloss'),
    };

    this._onClick = (ev) => {
      const chip = ev.target?.closest?.('.fp-chip');
      if (!chip) return;
      const id = chip.dataset.chip || '';
      this._picked = this._picked === id ? '' : id;
      this.animateFor(300);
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
    // B0: top row; B1: bottom row; B2: auto-selects GMO crops (exact p. 82: bene + auto + just)
    this._picked = idx === 2 ? 'gmo' : '';
    this._paint();
  }

  _litIds() {
    const pickedTech = TECHS.find((tech) => tech.id === this._picked);
    if (pickedTech) return pickedTech.lit;
    if (this._stepIdx === 0) return ['bene', 'mal'];
    if (this._stepIdx === 1) return ['auto', 'just'];
    return ['bene', 'mal', 'auto', 'just'];
  }

  _paint() {
    if (!this.root) return;
    const litSet = new Set(this._litIds());
    const pickedTech = TECHS.find((tech) => tech.id === this._picked);
    this.root.dataset.picked = this._picked;
    this.root.dataset.lit = Array.from(litSet).join(',');

    if (!this._els) return;

    for (const quad of this._els.quads) {
      const qid = quad.dataset.q;
      const isLit = litSet.has(qid);
      quad.classList.toggle('fp-quad--lit', isLit);
      quad.classList.toggle('fp-quad--dim', !isLit);
      const badge = quad.querySelector('.fp-qbadge');
      if (badge) badge.textContent = isLit ? 'Lit' : 'Off';
    }

    for (const chip of this._els.chips) {
      chip.setAttribute('aria-pressed', chip.dataset.chip === this._picked ? 'true' : 'false');
    }

    if (this._els.pill && this._els.gloss) {
      if (pickedTech) {
        this._els.pill.textContent = `${pickedTech.lit.length} of 4`;
        this._els.gloss.textContent = `${pickedTech.label}: ${pickedTech.gloss}`;
      } else if (this._stepIdx === 0) {
        this._els.pill.textContent = 'Top row';
        this._els.gloss.textContent = 'Beneficence (doing good) and Non-maleficence (doing no harm).';
      } else if (this._stepIdx === 1) {
        this._els.pill.textContent = 'Bottom row';
        this._els.gloss.textContent = 'Autonomy (freedom to choose) and Justice (fairness).';
      } else {
        this._els.pill.textContent = 'All 4';
        this._els.gloss.textContent = 'Tap any chip below to light the principles it touches.';
      }
    }
  }

  testState() {
    const litList = this._litIds();
    return {
      step: this._stepIdx,
      picked: this._picked,
      lit: litList.length,
      litIds: litList,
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
