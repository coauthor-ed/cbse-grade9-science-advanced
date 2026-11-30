/**
 * BohrScorecardScene - blk-l01-s08 (3 beats).
 * Compact two-column visual scorecard for Bohr's model + live inline SVG
 * external-field splitting demo (Zeeman / Stark), strictly distinct from
 * no-field fine structure.
 *
 * Focus IDs (blk-l01-s08.md):
 *   col-explains, col-cannot, fine-structure-card, helium-card,
 *   field-split-demo, field-toggle
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { esc } from 'simulations/base/SimUi.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { SIM_WORLD_CSS } from 'simulations/base/kit/SimWorld.js';
import { narrOn } from 'simulations/base/kit/SimNarration.js';
import { labCssTokens } from '../shared/LabBackdrop.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // b0: Explains column illuminates sequentially; Cannot dimmed
  [{ idx: 1, dwellMs: null }], // b1: Cannot column illuminates + auto-plays 1->3 Zeeman split (0.6s)
  [{ idx: 2, dwellMs: null }], // b2: Both columns balanced + 1-line summary bar (strictly beat-derived)
];

const SPLIT_MS = 600;
const REVEAL_MS = 650;

const FIELD_TARGETS = {
  none: { y: [35, 35, 35], op: [0, 1, 0], tag: 'No field · 1 line', showB: false, showE: false },
  magnetic: { y: [18, 35, 52], op: [1, 1, 1], tag: 'Zeeman (magnetic)', showB: true, showE: false },
  electric: { y: [16, 33, 54], op: [1, 1, 1], tag: 'Stark (electric)', showB: false, showE: true },
};

const inOutCubic = (u) => (u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2);
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const ICON_ORBIT = `<svg class="bsc-ico" viewBox="0 0 32 32" aria-hidden="true">
  <circle cx="16" cy="16" r="11" fill="none" stroke="var(--sim-good)" stroke-width="2.4"/>
  <circle cx="16" cy="16" r="3.6" fill="var(--sim-series-6)"/>
  <circle cx="25.5" cy="10.5" r="3.2" fill="var(--sim-accent)"/>
</svg>`;

const ICON_LINES = `<svg class="bsc-ico" viewBox="0 0 32 32" aria-hidden="true">
  <rect x="2" y="5" width="28" height="22" rx="5" fill="var(--sim-bg-deep)" stroke="var(--sim-stroke)" stroke-width="1.8"/>
  <line x1="8" y1="9" x2="8" y2="23" stroke="var(--sim-series-6)" stroke-width="2.6" stroke-linecap="round"/>
  <line x1="15" y1="9" x2="15" y2="23" stroke="var(--sim-series-7)" stroke-width="2.6" stroke-linecap="round"/>
  <line x1="20" y1="9" x2="20" y2="23" stroke="var(--sim-series-1)" stroke-width="2.4" stroke-linecap="round"/>
  <line x1="24" y1="9" x2="24" y2="23" stroke="var(--sim-series-5)" stroke-width="2.2" stroke-linecap="round"/>
</svg>`;

const ICON_SERIES = `<svg class="bsc-ico" viewBox="0 0 32 32" aria-hidden="true">
  <line x1="5" y1="26" x2="27" y2="26" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linecap="round"/>
  <line x1="5" y1="15" x2="27" y2="15" stroke="var(--sim-stroke)" stroke-width="2.2" stroke-linecap="round"/>
  <line x1="5" y1="10" x2="27" y2="10" stroke="var(--sim-stroke)" stroke-width="2" stroke-linecap="round"/>
  <line x1="5" y1="6" x2="27" y2="6" stroke="var(--sim-stroke)" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M12 15 L12 24 M19 10 L19 14 M24 6 L24 14" stroke="var(--sim-good)" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;

const ICON_RYDBERG = `<svg class="bsc-ico" viewBox="0 0 32 32" aria-hidden="true">
  <rect x="2" y="4" width="28" height="24" rx="5" fill="var(--sim-bg-cell)" stroke="var(--sim-good)" stroke-width="2"/>
  <path d="M7 22 L11 12 L16 18 L21 10 L25 14" fill="none" stroke="var(--sim-good)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
  <line x1="7" y1="24" x2="25" y2="24" stroke="var(--sim-stroke)" stroke-width="1.8" stroke-linecap="round"/>
</svg>`;

const ICON_FINE = `<svg class="bsc-ico" viewBox="0 0 32 32" aria-hidden="true">
  <rect x="2" y="5" width="28" height="22" rx="5" fill="var(--sim-bg-deep)" stroke="var(--sim-stroke)" stroke-width="1.8"/>
  <line x1="14" y1="8" x2="14" y2="24" stroke="var(--sim-warning)" stroke-width="2.2" stroke-linecap="round"/>
  <line x1="18.2" y1="8" x2="18.2" y2="24" stroke="var(--sim-warning)" stroke-width="2.2" stroke-linecap="round"/>
</svg>`;

const ICON_HELIUM = `<svg class="bsc-ico" viewBox="0 0 32 32" aria-hidden="true">
  <circle cx="16" cy="16" r="10.5" fill="none" stroke="var(--sim-stroke)" stroke-width="1.8" stroke-dasharray="3 2"/>
  <circle cx="16" cy="16" r="4" fill="var(--sim-series-6)"/>
  <circle cx="7" cy="16" r="3" fill="var(--sim-accent)"/>
  <circle cx="25" cy="16" r="3" fill="var(--sim-accent)"/>
  <path d="M10.5 11 L13 11 M19 11 L21.5 11" stroke="var(--sim-error)" stroke-width="2" stroke-linecap="round"/>
</svg>`;

const ICON_FIELDS = `<svg class="bsc-ico" viewBox="0 0 32 32" aria-hidden="true">
  <rect x="2" y="5" width="28" height="22" rx="5" fill="var(--sim-bg-deep)" stroke="var(--sim-stroke)" stroke-width="1.8"/>
  <line x1="7" y1="16" x2="13" y2="16" stroke="var(--sim-warning)" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M14 16 L24 10 M14 16 L24 16 M14 16 L24 22" stroke="var(--sim-error)" stroke-width="2.1" stroke-linecap="round"/>
</svg>`;

const EXPLAINS = [
  { icon: ICON_ORBIT, title: 'Stability', tag: 'fixed orbits' },
  { icon: ICON_LINES, title: 'H main lines', tag: 'exact jumps' },
  { icon: ICON_SERIES, title: 'All 5 series', tag: 'Lyman–Pfund' },
  { icon: ICON_RYDBERG, title: 'Rydberg rule', tag: '1/n₁² − 1/n₂²' },
];

const CANNOT = [
  { icon: ICON_FINE, title: 'Fine pairs', tag: 'no field', narr: 'fine-structure-card' },
  { icon: ICON_HELIUM, title: '2+ e⁻ (He)', tag: 'e⁻ repulsion', narr: 'helium-card' },
  { icon: ICON_FIELDS, title: 'Field split', tag: 'Zeeman & Stark', narr: '' },
];

function explainRowHtml(item, idx) {
  return `<div class="bsc-item bsc-item--good" data-idx="${idx}">
    ${item.icon}
    <div class="bsc-txt">
      <span class="bsc-name">${esc(item.title)}</span>
      <span class="bsc-sub">${esc(item.tag)}</span>
    </div>
  </div>`;
}

function cannotRowHtml(item, idx) {
  const narr = item.narr ? ` data-narr="${item.narr}"` : '';
  return `<div class="bsc-item bsc-item--bad" data-idx="${idx}"${narr}>
    ${item.icon}
    <div class="bsc-txt">
      <span class="bsc-name">${esc(item.title)}</span>
      <span class="bsc-sub">${esc(item.tag)}</span>
    </div>
  </div>`;
}

const HTML = `
<div class="bsc-wrap">
  <div class="bsc-cols">
    <section class="sim-card bsc-col bsc-col--good" data-narr="col-explains">
      <div class="bsc-head">
        <span class="bsc-mark bsc-mark--good" aria-hidden="true">✓</span>
        <h2 class="sim-title">Explains</h2>
      </div>
      <div class="bsc-list">${EXPLAINS.map(explainRowHtml).join('')}</div>
    </section>

    <section class="sim-card bsc-col bsc-col--bad" data-narr="col-cannot">
      <div class="bsc-head">
        <span class="bsc-mark bsc-mark--bad" aria-hidden="true">✕</span>
        <h2 class="sim-title">Cannot explain</h2>
      </div>
      <div class="bsc-list">${CANNOT.map(cannotRowHtml).join('')}</div>
    </section>
  </div>

  <section class="sim-card bsc-demo">
    <div class="bsc-demo-top">
      <span class="bsc-demo-title">External field</span>
      <div class="bsc-chips" role="group" aria-label="External field toggle" data-narr="field-toggle">
        <button type="button" class="bsc-chip" data-field="none" aria-pressed="true">None</button>
        <button type="button" class="bsc-chip" data-field="magnetic" aria-pressed="false">Magnetic</button>
        <button type="button" class="bsc-chip" data-field="electric" aria-pressed="false">Electric</button>
      </div>
    </div>
    <div class="bsc-stage" data-narr="field-split-demo" data-field="none">
      <svg class="bsc-svg" viewBox="0 0 340 70" role="img" aria-label="Spectral line splitting under an external field">
        <rect x="4" y="3" width="332" height="64" rx="10" class="bsc-well"/>
        <g class="bsc-bfield" opacity="0">
          <text x="26" y="24" text-anchor="middle" class="bsc-fbadge">N</text>
          <path d="M26 28 L26 40 M22 36 L26 41 L30 36" class="bsc-farrow"/>
          <text x="26" y="61" text-anchor="middle" class="bsc-fbadge">S</text>
          <text x="314" y="43" text-anchor="middle" class="bsc-fbadge">B</text>
        </g>
        <g class="bsc-efield" opacity="0">
          <line x1="14" y1="10" x2="44" y2="10" class="bsc-plate"/>
          <text x="29" y="29" text-anchor="middle" class="bsc-fbadge">+</text>
          <text x="29" y="55" text-anchor="middle" class="bsc-fbadge">−</text>
          <line x1="14" y1="60" x2="44" y2="60" class="bsc-plate"/>
          <text x="314" y="43" text-anchor="middle" class="bsc-fbadge">E</text>
        </g>
        <g class="bsc-glow-group">
          <line class="bsc-glow bsc-g0" x1="72" y1="35" x2="268" y2="35" opacity="0"/>
          <line class="bsc-glow bsc-g1" x1="72" y1="35" x2="268" y2="35" opacity="1"/>
          <line class="bsc-glow bsc-g2" x1="72" y1="35" x2="268" y2="35" opacity="0"/>
        </g>
        <g class="bsc-core-group">
          <line class="bsc-core bsc-l0" x1="72" y1="35" x2="268" y2="35" opacity="0"/>
          <line class="bsc-core bsc-l1" x1="72" y1="35" x2="268" y2="35" opacity="1"/>
          <line class="bsc-core bsc-l2" x1="72" y1="35" x2="268" y2="35" opacity="0"/>
        </g>
      </svg>
      <div class="bsc-demo-foot">
        <span class="bsc-effect-pill" data-active="false">No field · 1 line</span>
        <span class="bsc-note">Distinct from no-field fine structure</span>
      </div>
    </div>
  </section>

  <div class="bsc-summary" aria-live="polite">
    <span class="bsc-sum-dot" aria-hidden="true"></span>
    <span>Solves 1-electron H main lines · Limits lead to deeper models</span>
  </div>
</div>
`;

const CSS = SIM_LOOK_DOM_CSS + SIM_WORLD_CSS + `
.bsc-wrap { ${labCssTokens()} display: flex; flex-direction: column; gap: 4px; }
.bsc-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: stretch; gap: 6px; }
.bsc-col { display: flex; flex-direction: column; gap: 3px; padding: 5px 8px; transition: opacity 0.35s ease, border-color 0.35s ease; }
.bsc-head { display: flex; align-items: center; gap: 6px; }
.bsc-head .sim-title { margin: 0; font-size: var(--sim-text-md); line-height: 1.15; }
.bsc-mark { display: inline-grid; place-items: center; width: 20px; height: 20px; border-radius: var(--sim-radius-pill); font-size: var(--sim-text-sm); font-weight: 800; flex: 0 0 auto; }
.bsc-mark--good { background: var(--sim-good); color: var(--sim-ink-on-good, var(--sim-bg-deep)); }
.bsc-mark--bad { background: var(--sim-error); color: var(--sim-bg-deep); }

.bsc-list { display: flex; flex-direction: column; gap: 3px; }
.bsc-item { display: flex; align-items: center; gap: 7px; padding: 3px 6px; border-radius: var(--sim-radius-sm); border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent); background: var(--sim-bg-cell); transition: transform 0.32s ease, opacity 0.32s ease, border-color 0.32s ease, background 0.32s ease; }
.bsc-ico { width: 22px; height: 22px; flex: 0 0 auto; }
.bsc-ico--txt { width: 32px; height: 26px; }
.bsc-txt { display: flex; flex-direction: column; gap: 1px; min-width: 0; line-height: 1.12; }
.bsc-name { font-size: var(--sim-text-sm); font-weight: 800; color: var(--sim-label); }
.bsc-sub { font-size: var(--sim-text-sm); font-weight: 600; color: var(--sim-label-muted); }

/* Beat 0: left column illuminates sequentially; right & demo dimmed */
.sim-ui[data-step="0"] .bsc-col--good { border-color: var(--sim-good); }
.sim-ui[data-step="0"] .bsc-col--bad { opacity: 0.36; }
.sim-ui[data-step="0"] .bsc-demo { opacity: 0.38; }
.sim-ui[data-step="0"] .bsc-summary { display: none; }

/* Beat 1: right column & live field-split demo lit; left softly receded */
.sim-ui[data-step="1"] .bsc-col--good { opacity: 0.56; }
.sim-ui[data-step="1"] .bsc-col--bad { border-color: var(--sim-error); opacity: 1; }
.sim-ui[data-step="1"] .bsc-demo { border-color: var(--sim-accent); opacity: 1; }
.sim-ui[data-step="1"] .bsc-summary { display: none; }

/* Beat 2: both columns balanced + 1-line summary bar */
.sim-ui[data-step="2"] .bsc-col--good,
.sim-ui[data-step="2"] .bsc-col--bad,
.sim-ui[data-step="2"] .bsc-demo { opacity: 1; }
.sim-ui[data-step="2"] .bsc-col--good { border-color: var(--sim-good); }
.sim-ui[data-step="2"] .bsc-col--bad { border-color: var(--sim-error); }
.sim-ui[data-step="2"] .bsc-summary { display: flex; }

.bsc-item[data-lit="true"] { border-color: var(--sim-accent); background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-cell)); }

/* Live external-field demo */
.bsc-demo { display: flex; flex-direction: column; gap: 4px; padding: 6px 8px; transition: opacity 0.35s ease, border-color 0.35s ease; }
.bsc-demo-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; }
.bsc-demo-title { font-size: var(--sim-text-md); font-weight: 800; color: var(--sim-label); }
.bsc-chips { display: flex; flex-wrap: nowrap; gap: 6px; }
.bsc-chip {
  font: inherit;
  font-size: var(--sim-text-sm);
  font-weight: 700;
  min-height: 44px;
  padding: 5px 11px;
  border-radius: var(--sim-radius-pill);
  border: var(--sim-border);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  color: var(--sim-label);
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, color 0.16s ease;
}
.bsc-chip[aria-pressed="true"] {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}
.bsc-chip:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }

.bsc-stage { display: flex; flex-direction: column; gap: 3px; }
.bsc-svg { width: 100%; height: 54px; display: block; }
.bsc-well { fill: var(--sim-bg-deep); stroke: var(--sim-stroke); stroke-width: 2; }
.bsc-glow { stroke: var(--sim-warning); stroke-width: 10; stroke-linecap: round; opacity: 0.32; }
.bsc-core { stroke: var(--sim-warning); stroke-width: 4; stroke-linecap: round; }
.bsc-fbadge { font: 800 22px/1 var(--sim-font); fill: var(--sim-accent); }
.bsc-farrow { fill: none; stroke: var(--sim-accent); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.bsc-plate { stroke: var(--sim-series-6); stroke-width: 3; stroke-linecap: round; }

.bsc-demo-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; }
.bsc-effect-pill {
  font-size: var(--sim-text-sm);
  font-weight: 700;
  padding: 1px 9px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-cell);
  border: 2px solid var(--sim-stroke);
  color: var(--sim-label);
}
.bsc-effect-pill[data-active="true"] {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}
.bsc-note { font-size: var(--sim-text-sm); color: var(--sim-label-muted); }

/* Summary bar (beat 2) */
.bsc-summary {
  align-items: center;
  gap: 8px;
  padding: 4px 9px;
  border-radius: var(--sim-radius-md);
  border: 2px solid var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface));
  font-size: var(--sim-text-sm);
  font-weight: 700;
  line-height: 1.15;
  color: var(--sim-label);
}
.bsc-sum-dot { width: 9px; height: 9px; border-radius: var(--sim-radius-pill); background: var(--sim-accent); flex: 0 0 auto; }

/* Focus cues (active only during narration) */
[data-narr-on~="col-explains"] [data-narr="col-explains"],
[data-narr-on~="col-cannot"] [data-narr="col-cannot"],
[data-narr-on~="fine-structure-card"] [data-narr="fine-structure-card"],
[data-narr-on~="helium-card"] [data-narr="helium-card"],
[data-narr-on~="field-toggle"] [data-narr="field-toggle"],
[data-narr-on~="field-split-demo"] [data-narr="field-split-demo"] {
  outline: 3px solid var(--sim-annot, var(--sim-accent));
  outline-offset: 2px;
}

/* Portrait: compact 2-column + slim 1-row external-field bar (<= 280px tall so rendered width >= 320px at 390px) */
.sim-dom-root--portrait .bsc-wrap { gap: 4px; }
.sim-dom-root--portrait .bsc-cols { gap: 4px; }
.sim-dom-root--portrait .bsc-col { padding: 4px 5px; gap: 2px; }
.sim-dom-root--portrait .bsc-head { gap: 4px; }
.sim-dom-root--portrait .bsc-head .sim-title { font-size: 15px; white-space: nowrap; }
.sim-dom-root--portrait .bsc-mark { width: 18px; height: 18px; font-size: 14px; }
.sim-dom-root--portrait .bsc-list { gap: 2px; }
.sim-dom-root--portrait .bsc-item { padding: 2px 4px; gap: 4px; border-width: 1.5px; }
.sim-dom-root--portrait .bsc-ico { width: 16px; height: 16px; }
.sim-dom-root--portrait .bsc-name { font-size: 14.5px; line-height: 1.1; white-space: nowrap; }
.sim-dom-root--portrait .bsc-sub { display: none; }
.sim-dom-root--portrait .bsc-demo { padding: 4px 6px; gap: 3px; }
.sim-dom-root--portrait .bsc-demo-top { flex-wrap: nowrap; gap: 4px; }
.sim-dom-root--portrait .bsc-demo-title { font-size: 14.5px; white-space: nowrap; }
.sim-dom-root--portrait .bsc-chips { gap: 4px; }
.sim-dom-root--portrait .bsc-chip { font-size: 14.5px; min-height: 48px; padding: 4px 8px; }
.sim-dom-root--portrait .bsc-stage { flex-direction: row; align-items: center; gap: 5px; }
.sim-dom-root--portrait .bsc-svg { flex: 1 1 0; min-width: 0; height: 44px; }
.sim-dom-root--portrait .bsc-fbadge { font-size: 29px; }
.sim-dom-root--portrait .bsc-demo-foot { flex: 0 0 auto; }
.sim-dom-root--portrait .bsc-effect-pill { font-size: 14px; padding: 2px 7px; white-space: nowrap; }
.sim-dom-root--portrait .bsc-note { display: none; }
.sim-dom-root--portrait .bsc-summary { font-size: 14px; padding: 3px 7px; gap: 6px; }
`;

export class BohrScorecardScene extends withBeats(DomSimulation) {
  static WIDTH = 540;
  static HEIGHT = 430;
  static PORTRAIT_WIDTH = 360;
  static PORTRAIT_HEIGHT = 280;
  static FIT = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL = "Bohr's model scorecard: four successes on the left, three limits on the right (no-field fine structure, multi-electron atoms, and external-field splitting), plus a live Magnetic/Electric field splitting demo.";
  static CONTROLS = [];
  static SETTING = 'lab';

  async setup() {
    this._field = 'none';
    this._curY = [35, 35, 35];
    this._curOp = [0, 1, 0];
    this._animHandle = 0;
    this._revealHandle = 0;
    this._stage = null;
    this._effectPill = null;
    this._chips = [];
    this._cores = [];
    this._glows = [];
    this._bGroup = null;
    this._eGroup = null;
    this._goodItems = [];
    this._badItems = [];

    await super.setup();
    this.render({ css: CSS, html: HTML });
    applyToneInks(this.root);

    this._stage = this.root.querySelector('.bsc-stage');
    this._effectPill = this.root.querySelector('.bsc-effect-pill');
    this._chips = [...this.root.querySelectorAll('.bsc-chip')];
    this._cores = [0, 1, 2].map((i) => this.root.querySelector(`.bsc-l${i}`));
    this._glows = [0, 1, 2].map((i) => this.root.querySelector(`.bsc-g${i}`));
    this._bGroup = this.root.querySelector('.bsc-bfield');
    this._eGroup = this.root.querySelector('.bsc-efield');
    this._goodItems = [...this.root.querySelectorAll('.bsc-item--good')];
    this._badItems = [...this.root.querySelectorAll('.bsc-item--bad')];

    this._chips.forEach((chip) => {
      chip.addEventListener('click', () => this._pick(chip.dataset.field, true));
    });

    this.onStep(this.stepIndex ?? 0);
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  narrationFocus(focus) {
    narrOn(this, focus);
  }

  onStep(stepIdx) {
    this._cancelReveal();
    this._clearHighlights();

    if (stepIdx === 0) {
      this._pick('none', false);
      this._runSequentialSweep(this._goodItems);
    } else if (stepIdx === 1) {
      // Strictly beat-derived: reset to 1 line, then auto-play 0.6s 1->3 Magnetic (Zeeman) split
      this._applyFieldInstant('none');
      this._pick('magnetic', true);
      this._runSequentialSweep(this._badItems);
    } else {
      // Strictly beat-derived: never carries prior beat click history
      this._pick('magnetic', false);
    }
    this.refit?.();
  }

  _clearHighlights() {
    for (const el of [...this._goodItems, ...this._badItems]) {
      if (el?.dataset) el.dataset.lit = 'false';
      if (el?.style) {
        el.style.transform = '';
        el.style.opacity = '';
      }
    }
  }

  _cancelReveal() {
    if (this._revealHandle) {
      cancelAnimationFrame(this._revealHandle);
      this._revealHandle = 0;
    }
  }

  _runSequentialSweep(items) {
    if (!items.length || reducedMotion()) return;
    this.animateFor?.(REVEAL_MS + 120);
    let t0 = null;
    const count = items.length;
    const frame = (ts) => {
      if (t0 === null) t0 = ts;
      const elapsed = ts - t0;
      const frac = Math.min(1, elapsed / REVEAL_MS);
      for (let i = 0; i < count; i++) {
        const start = (i / count) * 0.55;
        const local = Math.max(0, Math.min(1, (frac - start) / 0.45));
        const eased = inOutCubic(local);
        const item = items[i];
        if (item?.style) {
          item.style.transform = `translateY(${((1 - eased) * 10).toFixed(1)}px)`;
          item.style.opacity = String((0.4 + 0.6 * eased).toFixed(3));
        }
        if (item?.dataset) {
          item.dataset.lit = local > 0.15 && local < 0.95 ? 'true' : 'false';
        }
      }
      if (frac < 1) {
        this._revealHandle = requestAnimationFrame(frame);
      } else {
        this._revealHandle = 0;
        this._clearHighlights();
      }
    };
    this._revealHandle = requestAnimationFrame(frame);
  }

  _cancelSplitAnim() {
    if (this._animHandle) {
      cancelAnimationFrame(this._animHandle);
      this._animHandle = 0;
    }
  }

  _writeLines(ys, ops, showB, showE) {
    for (let i = 0; i < 3; i++) {
      const yStr = ys[i].toFixed(1);
      const coreOp = ops[i].toFixed(3);
      const glowOp = (ops[i] * 0.34).toFixed(3);
      const core = this._cores[i];
      const glow = this._glows[i];
      if (core?.setAttribute) {
        core.setAttribute('y1', yStr);
        core.setAttribute('y2', yStr);
        core.setAttribute('opacity', coreOp);
      }
      if (glow?.setAttribute) {
        glow.setAttribute('y1', yStr);
        glow.setAttribute('y2', yStr);
        glow.setAttribute('opacity', glowOp);
      }
    }
    if (this._bGroup?.setAttribute) this._bGroup.setAttribute('opacity', showB ? '1' : '0');
    if (this._eGroup?.setAttribute) this._eGroup.setAttribute('opacity', showE ? '1' : '0');
  }

  _applyFieldInstant(field) {
    const target = FIELD_TARGETS[field] ?? FIELD_TARGETS.none;
    this._curY = [...target.y];
    this._curOp = [...target.op];
    this._writeLines(this._curY, this._curOp, target.showB, target.showE);
    if (this._stage?.dataset) this._stage.dataset.field = field;
    if (this._effectPill) {
      this._effectPill.textContent = target.tag;
      if (this._effectPill.dataset) this._effectPill.dataset.active = String(field !== 'none');
    }
    this._chips.forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.field === field));
    });
  }

  _pick(field, animate = true) {
    const next = FIELD_TARGETS[field] ? field : 'none';
    this._field = next;
    this._cancelSplitAnim();

    const target = FIELD_TARGETS[next];
    if (this._stage?.dataset) this._stage.dataset.field = next;
    if (this._effectPill) {
      this._effectPill.textContent = target.tag;
      if (this._effectPill.dataset) this._effectPill.dataset.active = String(next !== 'none');
    }
    this._chips.forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.field === next));
    });

    if (!animate || reducedMotion()) {
      this._applyFieldInstant(next);
      return;
    }

    const fromY = [...this._curY];
    const fromOp = [...this._curOp];
    this.animateFor?.(SPLIT_MS + 120);
    let t0 = null;
    const frame = (ts) => {
      if (t0 === null) t0 = ts;
      const frac = Math.min(1, (ts - t0) / SPLIT_MS);
      const eased = inOutCubic(frac);
      for (let i = 0; i < 3; i++) {
        this._curY[i] = fromY[i] + (target.y[i] - fromY[i]) * eased;
        this._curOp[i] = fromOp[i] + (target.op[i] - fromOp[i]) * eased;
      }
      this._writeLines(this._curY, this._curOp, target.showB, target.showE);
      if (frac < 1) {
        this._animHandle = requestAnimationFrame(frame);
      } else {
        this._animHandle = 0;
        this._applyFieldInstant(next);
      }
    };
    this._animHandle = requestAnimationFrame(frame);
  }

  testState() {
    return {
      step: this.stepIndex,
      field: this._field,
      lines: this._field === 'magnetic' || this._field === 'electric' ? 3 : 1,
      leftRows: EXPLAINS.length,
      rightRows: CANNOT.length,
    };
  }

  destroy() {
    this._cancelSplitAnim();
    this._cancelReveal();
    this._stage = null;
    this._effectPill = null;
    this._chips = [];
    this._cores = [];
    this._glows = [];
    this._bGroup = null;
    this._eGroup = null;
    this._goodItems = [];
    this._badItems = [];
    super.destroy();
  }
}
