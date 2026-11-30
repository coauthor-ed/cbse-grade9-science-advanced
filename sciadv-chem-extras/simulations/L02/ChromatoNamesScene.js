/**
 * ChromatoNamesScene - blk-l02-s05 (3 beats).
 * Compact Quill Greek/Latin root decoder for chromatography, adsorption
 * (contrasted with absorption), and eluent, with chemistry SVGs (zero animal icons).
 *
 * Focus IDs (blk-l02-s05.md):
 *   word-chromatography, color-swatch, word-adsorption,
 *   surface-vs-sponge, word-eluent, wash-swatch
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { esc } from 'simulations/base/SimUi.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { SIM_WORLD_CSS } from 'simulations/base/kit/SimWorld.js';
import { narrOn } from 'simulations/base/kit/SimNarration.js';
import { labCssTokens } from '../shared/LabBackdrop.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // b0: chromatography (chroma + graphein + color-swatch)
  [{ idx: 1, dwellMs: null }], // b1: adsorption (ad + sorbere + surface-vs-sponge)
  [{ idx: 2, dwellMs: null }], // b2: eluent (e- + luere + wash-swatch; all 3 tabs live)
];

const ANIM_MS = 600;
const inOutCubic = (u) => (u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2);
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const WORDS = Object.freeze([
  Object.freeze({
    id: 'chromatography',
    label: 'Chromatography',
    shortTab: 'Chroma-',
    narrWord: 'word-chromatography',
    narrArt: 'color-swatch',
    leftRoot: 'chroma',
    leftGloss: 'colour',
    rightRoot: 'graphein',
    rightGloss: 'to write',
    meaningId: 'chromatography',
    meaningText: 'Writing a mixture in colour bands',
    confirm: 'chroma + graphein → writing in colour bands.',
    hint: 'Hint: chroma = colour, graphein = to write.',
  }),
  Object.freeze({
    id: 'adsorption',
    label: 'Adsorption',
    shortTab: 'Adsorp-',
    narrWord: 'word-adsorption',
    narrArt: 'surface-vs-sponge',
    leftRoot: 'ad',
    leftGloss: 'onto',
    rightRoot: 'sorbere',
    rightGloss: 'suck in',
    meaningId: 'adsorption',
    meaningText: 'Sticking onto a solid surface',
    confirm: 'ad + sorbere → clinging to a solid surface.',
    hint: 'Hint: ad- = onto surface, not inside a sponge.',
  }),
  Object.freeze({
    id: 'eluent',
    label: 'Eluent',
    shortTab: 'Eluent',
    narrWord: 'word-eluent',
    narrArt: 'wash-swatch',
    leftRoot: 'e-',
    leftGloss: 'out',
    rightRoot: 'luere',
    rightGloss: 'to wash',
    meaningId: 'eluent',
    meaningText: 'Moving liquid that washes bands out',
    confirm: 'e- + luere → solvent washing bands out.',
    hint: 'Hint: eluere = wash out (moving solvent).',
  }),
]);

// Fixed display order for meaning options (never trivially identical to tab index 0,1,2)
const MEANING_OPTIONS = Object.freeze([
  Object.freeze({ id: 'adsorption', text: 'Sticking onto a solid surface' }),
  Object.freeze({ id: 'eluent', text: 'Moving liquid that washes bands out' }),
  Object.freeze({ id: 'chromatography', text: 'Writing a mixture in colour bands' }),
]);

// Outer-rim coordinates for adsorption dots around grain (cx=50, cy=52, r=24)
const SURFACE_DOTS = [
  { x: 50, y: 24, sx: 50, sy: 10, tone: 'var(--sim-series-6)' },
  { x: 74, y: 39, sx: 88, sy: 30, tone: 'var(--sim-series-1)' },
  { x: 74, y: 65, sx: 88, sy: 74, tone: 'var(--sim-series-3)' },
  { x: 50, y: 80, sx: 50, sy: 92, tone: 'var(--sim-series-6)' },
  { x: 26, y: 65, sx: 12, sy: 74, tone: 'var(--sim-series-1)' },
  { x: 26, y: 39, sx: 12, sy: 30, tone: 'var(--sim-series-3)' },
];

const SVG_COLOR_SWATCH = `
<svg class="cn-art-svg" viewBox="0 0 214 112" role="img" aria-label="Colour swatch showing a mixture written into yellow-green, blue, and red bands">
  <rect x="4" y="4" width="206" height="104" rx="12" class="cn-well"/>
  <rect x="18" y="14" width="44" height="84" rx="9" class="cn-tube"/>
  <rect class="cn-cb-r" x="23" y="26" width="34" height="14" rx="5" fill="var(--sim-series-6)"/>
  <rect class="cn-cb-b" x="23" y="49" width="34" height="14" rx="5" fill="var(--sim-series-1)"/>
  <rect class="cn-cb-yg" x="23" y="72" width="34" height="14" rx="5" fill="color-mix(in oklab, var(--sim-series-3) 60%, var(--sim-gold))"/>
  <path d="M70 33 L88 33" class="cn-leader"/>
  <path d="M70 56 L88 56" class="cn-leader"/>
  <path d="M70 79 L88 79" class="cn-leader"/>
  <text x="94" y="38" class="cn-svg-txt">Red</text>
  <text x="94" y="61" class="cn-svg-txt">Blue</text>
  <text x="94" y="84" class="cn-svg-txt">Yellow-green</text>
</svg>`;

const SVG_SURFACE_SPONGE = `
<svg class="cn-art-svg" viewBox="0 0 210 112" role="img" aria-label="Comparison of adsorption on a grain surface versus absorption inside a sponge">
  <rect x="3" y="4" width="98" height="104" rx="11" class="cn-well cn-well--good"/>
  <circle cx="52" cy="50" r="22" class="cn-grain"/>
  ${SURFACE_DOTS.map((pt, idx) => `<circle class="cn-sdot" data-di="${idx}" cx="${pt.x + 2}" cy="${pt.y - 2}" r="4.8" fill="${pt.tone}"/>`).join('')}
  <text x="52" y="99" text-anchor="middle" class="cn-svg-tag cn-svg-tag--good">Surface ✓</text>

  <rect x="109" y="4" width="98" height="104" rx="11" class="cn-well cn-well--muted"/>
  <rect x="128" y="22" width="60" height="52" rx="10" class="cn-sponge"/>
  <rect class="cn-sponge-fill" x="131" y="25" width="54" height="46" rx="8" fill="color-mix(in oklab, var(--sim-series-1) 55%, var(--sim-bg-surface))"/>
  <circle cx="143" cy="38" r="4" class="cn-pore"/>
  <circle cx="163" cy="34" r="3.5" class="cn-pore"/>
  <circle cx="152" cy="54" r="4.2" class="cn-pore"/>
  <circle cx="173" cy="52" r="3.8" class="cn-pore"/>
  <circle cx="141" cy="62" r="3.2" class="cn-pore"/>
  <path d="M123 19 L193 77" class="cn-cross"/>
  <text x="158" y="99" text-anchor="middle" class="cn-svg-tag cn-svg-tag--bad">Inside ✕</text>
</svg>`;

const SVG_WASH_SWATCH = `
<svg class="cn-art-svg" viewBox="0 0 206 112" role="img" aria-label="Eluent droplet washing a coloured pigment band downward through a column">
  <rect x="4" y="4" width="198" height="104" rx="12" class="cn-well"/>
  <path d="M36 14 H76 V74 L61 90 V98 H51 V90 L36 74 Z" class="cn-tube"/>
  <rect class="cn-wash-band" x="41" y="52" width="30" height="13" rx="5" fill="color-mix(in oklab, var(--sim-series-3) 60%, var(--sim-gold))"/>
  <g class="cn-drop-group" transform="translate(0 0)">
    <path d="M56 18 C62 27 63 34 56 36 C49 34 50 27 56 18 Z" fill="var(--sim-series-1)"/>
  </g>
  <path d="M94 28 V76 M87 69 L94 78 L101 69" class="cn-flow-arrow"/>
  <text x="112" y="48" class="cn-svg-txt">Washes</text>
  <text x="112" y="70" class="cn-svg-txt">out ↓</text>
</svg>`;

const HTML = `
<div class="cn-wrap">
  <div class="cn-tabs" role="tablist" aria-label="Three chemistry words">
    ${WORDS.map((word, idx) => `
      <button type="button" class="cn-tab" role="tab"
        data-word-idx="${idx}"
        data-narr="${word.narrWord}"
        aria-selected="${idx === 0 ? 'true' : 'false'}">
        <span class="cn-tab-txt">${esc(word.label)}</span>
        <span class="cn-tab-mark" data-mark="${idx}" aria-hidden="true"></span>
      </button>`).join('')}
  </div>

  <section class="sim-card cn-hero">
    <div class="cn-roots-col">
      <div class="cn-word-title" id="cn-word-title">chromatography</div>
      <div class="cn-tiles">
        <div class="cn-tile cn-tile--left" id="cn-tile-left">
          <span class="cn-root-part" id="cn-left-part">chroma</span>
          <span class="cn-root-gloss" id="cn-left-gloss">colour</span>
        </div>
        <span class="cn-plus" aria-hidden="true">+</span>
        <div class="cn-tile cn-tile--right" id="cn-tile-right">
          <span class="cn-root-part" id="cn-right-part">graphein</span>
          <span class="cn-root-gloss" id="cn-right-gloss">to write</span>
        </div>
      </div>
    </div>

    <div class="cn-art-col">
      <div class="cn-art-panel" data-art="0" data-narr="color-swatch">${SVG_COLOR_SWATCH}</div>
      <div class="cn-art-panel" data-art="1" data-narr="surface-vs-sponge" hidden>${SVG_SURFACE_SPONGE}</div>
      <div class="cn-art-panel" data-art="2" data-narr="wash-swatch" hidden>${SVG_WASH_SWATCH}</div>
    </div>
  </section>

  <section class="sim-card cn-pick-box">
    <div class="cn-pick-head">
      <span class="cn-pick-prompt">Tap the meaning that matches:</span>
      <span class="cn-progress" id="cn-progress">0 / 3 decoded</span>
    </div>
    <div class="cn-options" role="group" aria-label="Meaning choices">
      ${MEANING_OPTIONS.map((opt) => `
        <button type="button" class="cn-opt" data-meaning="${opt.id}" aria-pressed="false">
          ${esc(opt.text)}
        </button>`).join('')}
    </div>
    <div class="cn-status" id="cn-status" aria-live="polite" data-tone="neutral">
      Tap the matching meaning above.
    </div>
  </section>
</div>
`;

const CSS = SIM_LOOK_DOM_CSS + SIM_WORLD_CSS + `
.cn-wrap {
  ${labCssTokens()}
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.cn-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}
.cn-tab {
  font: inherit;
  font-size: 17px;
  font-weight: 800;
  min-height: 44px;
  padding: 5px 6px;
  border-radius: var(--sim-radius-pill);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  box-shadow: 0 3px 0 var(--sim-stroke);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  line-height: 1.1;
}
.cn-tab[aria-selected="true"] {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}
.cn-tab[data-done="true"] {
  border-color: var(--sim-good);
}
.cn-tab-mark {
  font-size: 17px;
  font-weight: 800;
}
.cn-tab:focus-visible,
.cn-opt:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}

.cn-hero {
  display: grid;
  grid-template-columns: minmax(0, 1.18fr) minmax(0, 1fr);
  gap: 8px;
  align-items: center;
  padding: 6px 9px;
}
.cn-roots-col {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.cn-word-title {
  font-size: 20px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.12;
}
.cn-tiles {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 4px;
  overflow: hidden;
  padding: 2px 0;
}
.cn-tile {
  min-width: 0;
  padding: 5px 4px;
  border-radius: var(--sim-radius-md);
  border: 2px solid var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-cell));
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  text-align: center;
}
.cn-tile--right {
  border-color: var(--sim-series-3);
  background: color-mix(in oklab, var(--sim-series-3) 12%, var(--sim-bg-cell));
}
.cn-root-part {
  font-size: 17px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.2;
}
.cn-root-gloss {
  font-size: 17px;
  font-weight: 700;
  color: var(--sim-label-muted);
  line-height: 1.2;
}
.cn-plus {
  font-size: 18px;
  font-weight: 800;
  color: var(--sim-label-muted);
}

.cn-art-col {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
}
.cn-art-panel {
  width: 100%;
  border-radius: var(--sim-radius-md);
}
.cn-art-panel[hidden] {
  display: none;
}
.cn-art-svg {
  width: 100%;
  max-height: 96px;
  height: auto;
  display: block;
}
.cn-well {
  fill: var(--sim-bg-cell);
  stroke: var(--sim-stroke);
  stroke-width: 2;
}
.cn-well--good {
  stroke: var(--sim-good);
}
.cn-well--muted {
  stroke: var(--sim-label-muted);
}
.cn-tube {
  fill: color-mix(in oklab, var(--sim-glass) 16%, var(--sim-bg-surface));
  stroke: var(--sim-stroke);
  stroke-width: 2.4;
}
.cn-leader {
  stroke: var(--sim-label-muted);
  stroke-width: 2;
  stroke-linecap: round;
}
.cn-svg-txt {
  font: 700 17px/1 var(--sim-font);
  fill: var(--sim-label);
}
.cn-svg-tag {
  font: 800 17px/1 var(--sim-font);
  fill: var(--sim-label);
}
.cn-svg-tag--good {
  fill: var(--sim-good);
}
.cn-svg-tag--bad {
  fill: var(--sim-error);
}
.cn-grain {
  fill: color-mix(in oklab, var(--sim-bg-surface) 84%, var(--sim-gold));
  stroke: var(--sim-stroke);
  stroke-width: 2.4;
}
.cn-sponge {
  fill: color-mix(in oklab, var(--sim-gold) 32%, var(--sim-bg-surface));
  stroke: var(--sim-stroke);
  stroke-width: 2.2;
}
.cn-pore {
  fill: color-mix(in oklab, var(--sim-stroke) 35%, transparent);
}
.cn-cross {
  stroke: var(--sim-error);
  stroke-width: 3;
  stroke-linecap: round;
  opacity: 0.72;
}
.cn-flow-arrow {
  fill: none;
  stroke: var(--sim-series-1);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.cn-pick-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 9px;
}
.cn-pick-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.cn-pick-prompt {
  font-size: 17px;
  font-weight: 800;
  color: var(--sim-label);
}
.cn-progress {
  font-size: 17px;
  font-weight: 800;
  color: var(--sim-label-muted);
}
.cn-options {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cn-opt {
  font: inherit;
  font-size: 17px;
  font-weight: 700;
  min-height: 44px;
  padding: 4px 10px;
  text-align: left;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  color: var(--sim-label);
  box-shadow: 0 2px 0 var(--sim-stroke);
  cursor: pointer;
  line-height: 1.15;
}
.cn-opt[data-state="good"] {
  background: var(--sim-good);
  border-color: var(--sim-good);
  color: var(--sim-ink-on-good, var(--sim-bg-deep));
}
.cn-opt[data-state="bad"] {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 14%, var(--sim-bg-surface));
}
.cn-status {
  font-size: 17px;
  font-weight: 700;
  line-height: 1.15;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-cell);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 60%, transparent);
  color: var(--sim-label);
}
.cn-status[data-tone="good"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.cn-status[data-tone="bad"] {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 14%, var(--sim-bg-surface));
}

/* Focus cues (active only during narration) */
[data-narr-on~="word-chromatography"] [data-narr="word-chromatography"],
[data-narr-on~="color-swatch"] [data-narr="color-swatch"],
[data-narr-on~="word-adsorption"] [data-narr="word-adsorption"],
[data-narr-on~="surface-vs-sponge"] [data-narr="surface-vs-sponge"],
[data-narr-on~="word-eluent"] [data-narr="word-eluent"],
[data-narr-on~="wash-swatch"] [data-narr="wash-swatch"] {
  outline: 3px solid var(--sim-annot, var(--sim-accent));
  outline-offset: 2px;
}

/* Portrait layout (360px frame for 390px phone) */
.sim-dom-root--portrait .cn-wrap { gap: 4px; }
.sim-dom-root--portrait .cn-tabs { gap: 4px; }
.sim-dom-root--portrait .cn-tab { font-size: 17px; padding: 5px 4px; }
.sim-dom-root--portrait .cn-hero {
  grid-template-columns: minmax(0, 1fr);
  gap: 5px;
  padding: 6px 8px;
}
.sim-dom-root--portrait .cn-word-title { font-size: 18px; }
.sim-dom-root--portrait .cn-art-svg { max-height: 82px; }
.sim-dom-root--portrait .cn-pick-box { padding: 6px 8px; gap: 4px; }
.sim-dom-root--portrait .cn-pick-head { display: none; }
.sim-dom-root--portrait .cn-status { font-size: 17px; padding: 4px 6px; }
`;

export class ChromatoNamesScene extends withBeats(DomSimulation) {
  static WIDTH = 540;
  static HEIGHT = 430;
  static PORTRAIT_WIDTH = 360;
  static PORTRAIT_HEIGHT = 498;
  static FIT = true;
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'Interactive Greek and Latin root decoder for chromatography, adsorption contrasted with absorption, and eluent, with chemistry visuals and meaning cards.';

  async setup() {
    this._wordIdx = 0;
    this._decoded = new Set();
    this._wrongPicked = null;
    this._animHandle = 0;

    await super.setup();
    this.render({ css: CSS, html: HTML });
    applyToneInks(this.root);

    this._tabs = [...this.root.querySelectorAll('.cn-tab')];
    this._artPanels = [...this.root.querySelectorAll('.cn-art-panel')];
    this._optBtns = [...this.root.querySelectorAll('.cn-opt')];
    this._titleEl = this.root.querySelector('#cn-word-title');
    this._leftTile = this.root.querySelector('#cn-tile-left');
    this._rightTile = this.root.querySelector('#cn-tile-right');
    this._leftPart = this.root.querySelector('#cn-left-part');
    this._leftGloss = this.root.querySelector('#cn-left-gloss');
    this._rightPart = this.root.querySelector('#cn-right-part');
    this._rightGloss = this.root.querySelector('#cn-right-gloss');
    this._statusEl = this.root.querySelector('#cn-status');
    this._progressEl = this.root.querySelector('#cn-progress');

    this._bandR = this.root.querySelector('.cn-cb-r');
    this._bandB = this.root.querySelector('.cn-cb-b');
    this._bandYG = this.root.querySelector('.cn-cb-yg');
    this._surfaceDots = [...this.root.querySelectorAll('.cn-sdot')];
    this._spongeFill = this.root.querySelector('.cn-sponge-fill');
    this._dropGroup = this.root.querySelector('.cn-drop-group');
    this._washBand = this.root.querySelector('.cn-wash-band');

    this._tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.wordIdx);
        if (Number.isFinite(idx)) this._selectWord(idx, true);
      });
    });

    this._optBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this._pickMeaning(btn.dataset.meaning);
      });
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
    const idx = Math.max(0, Math.min(WORDS.length - 1, stepIdx | 0));
    this._wrongPicked = null;
    this._selectWord(idx, true);
    this.refit?.();
  }

  _selectWord(idx, animate) {
    this._wordIdx = idx;
    this._wrongPicked = null;
    const word = WORDS[idx];

    this._tabs.forEach((btn, i) => {
      const active = i === idx;
      const done = this._decoded.has(WORDS[i].id);
      btn.setAttribute('aria-selected', String(active));
      if (btn.dataset) btn.dataset.done = String(done);
      const txtEl = btn.querySelector('.cn-tab-txt');
      if (txtEl) {
        const portrait = this.root?.classList?.contains('sim-dom-root--portrait');
        txtEl.textContent = portrait ? WORDS[i].shortTab : WORDS[i].label;
      }
      const mark = btn.querySelector('[data-mark]');
      if (mark) mark.textContent = done ? '✓' : '';
    });

    this._artPanels.forEach((panel, i) => {
      panel.hidden = i !== idx;
    });

    if (this._titleEl) this._titleEl.textContent = word.label.toLowerCase();
    if (this._leftPart) this._leftPart.textContent = word.leftRoot;
    if (this._leftGloss) this._leftGloss.textContent = word.leftGloss;
    if (this._rightPart) this._rightPart.textContent = word.rightRoot;
    if (this._rightGloss) this._rightGloss.textContent = word.rightGloss;

    this._syncOptions();

    if (this._decoded.has(word.id)) {
      this._setStatus(word.confirm, 'good');
    } else {
      this._setStatus('Tap the matching meaning above.', 'neutral');
    }

    this._playWordMotion(idx, animate);
  }

  _pickMeaning(meaningId) {
    const word = WORDS[this._wordIdx];
    if (meaningId === word.meaningId) {
      this._decoded.add(word.id);
      this._wrongPicked = null;
      this._setStatus(word.confirm, 'good');
      this._playWordMotion(this._wordIdx, true);
    } else {
      this._wrongPicked = meaningId;
      this._setStatus(word.hint, 'bad');
    }
    this._syncTabsDone();
    this._syncOptions();
  }

  _syncTabsDone() {
    this._tabs.forEach((btn, i) => {
      const done = this._decoded.has(WORDS[i].id);
      if (btn.dataset) btn.dataset.done = String(done);
      const mark = btn.querySelector('[data-mark]');
      if (mark) mark.textContent = done ? '✓' : '';
    });
    if (this._progressEl) {
      this._progressEl.textContent = `${this._decoded.size} / ${WORDS.length} decoded`;
    }
  }

  _syncOptions() {
    const word = WORDS[this._wordIdx];
    const solved = this._decoded.has(word.id);
    this._optBtns.forEach((btn) => {
      const mid = btn.dataset.meaning;
      let state = 'open';
      if (solved && mid === word.meaningId) state = 'good';
      else if (this._wrongPicked === mid) state = 'bad';
      if (btn.dataset) btn.dataset.state = state;
      btn.setAttribute('aria-pressed', String(state === 'good'));
    });
    if (this._progressEl) {
      this._progressEl.textContent = `${this._decoded.size} / ${WORDS.length} decoded`;
    }
  }

  _setStatus(text, tone) {
    if (!this._statusEl) return;
    this._statusEl.textContent = text;
    if (this._statusEl.dataset) this._statusEl.dataset.tone = tone;
  }

  _cancelAnim() {
    if (this._animHandle) {
      cancelAnimationFrame(this._animHandle);
      this._animHandle = 0;
    }
  }

  _applyFrame(idx, frac) {
    const eased = inOutCubic(frac);
    const shift = (1 - eased) * 14;
    if (this._leftTile?.style) this._leftTile.style.transform = `translateX(${(-shift).toFixed(1)}px)`;
    if (this._rightTile?.style) this._rightTile.style.transform = `translateX(${shift.toFixed(1)}px)`;

    if (idx === 0) {
      // Three colour bands spread cleanly downward in unified speed order
      const rY = 20 + eased * 6;
      const bY = 20 + eased * 29;
      const ygY = 20 + eased * 52;
      if (this._bandR?.setAttribute) this._bandR.setAttribute('y', rY.toFixed(1));
      if (this._bandB?.setAttribute) this._bandB.setAttribute('y', bY.toFixed(1));
      if (this._bandYG?.setAttribute) this._bandYG.setAttribute('y', ygY.toFixed(1));
    } else if (idx === 1) {
      // Surface dots pop onto outer rim while sponge liquid fills inside
      this._surfaceDots.forEach((dot, i) => {
        const pt = SURFACE_DOTS[i];
        if (!pt || !dot?.setAttribute) return;
        const local = Math.max(0, Math.min(1, (frac - i * 0.06) / 0.64));
        const le = inOutCubic(local);
        const cx = pt.sx + (pt.x + 2 - pt.sx) * le;
        const cy = pt.sy + (pt.y - 2 - pt.sy) * le;
        dot.setAttribute('cx', cx.toFixed(1));
        dot.setAttribute('cy', cy.toFixed(1));
        dot.setAttribute('opacity', (0.2 + 0.8 * le).toFixed(3));
      });
      if (this._spongeFill?.setAttribute) {
        const fillH = Math.max(4, 46 * eased);
        this._spongeFill.setAttribute('y', (71 - fillH).toFixed(1));
        this._spongeFill.setAttribute('height', fillH.toFixed(1));
      }
    } else {
      // Eluent droplet falls and washes band downward
      if (this._dropGroup?.setAttribute) {
        const dy = eased * 24;
        this._dropGroup.setAttribute('transform', `translate(0 ${dy.toFixed(1)})`);
      }
      if (this._washBand?.setAttribute) {
        const wy = 34 + eased * 32;
        this._washBand.setAttribute('y', wy.toFixed(1));
      }
    }
  }

  _playWordMotion(idx, animate) {
    this._cancelAnim();
    if (!animate || reducedMotion()) {
      this._applyFrame(idx, 1);
      return;
    }
    this.animateFor?.(ANIM_MS + 120);
    let t0 = null;
    const stepFrame = (ts) => {
      if (t0 === null) t0 = ts;
      const frac = Math.min(1, (ts - t0) / ANIM_MS);
      this._applyFrame(idx, frac);
      if (frac < 1) {
        this._animHandle = requestAnimationFrame(stepFrame);
      } else {
        this._animHandle = 0;
        this._applyFrame(idx, 1);
      }
    };
    this._animHandle = requestAnimationFrame(stepFrame);
  }

  testState() {
    const word = WORDS[this._wordIdx];
    return {
      step: this.stepIndex ?? 0,
      pos: this._wordIdx,
      term: word.id,
      order: WORDS.map((item) => item.id).join(','),
      decodedCount: this._decoded.size,
      solved: this._decoded.has(word.id),
    };
  }

  destroy() {
    this._cancelAnim();
    this._tabs = [];
    this._artPanels = [];
    this._optBtns = [];
    this._surfaceDots = [];
    this._titleEl = null;
    this._leftTile = null;
    this._rightTile = null;
    this._leftPart = null;
    this._leftGloss = null;
    this._rightPart = null;
    this._rightGloss = null;
    this._statusEl = null;
    this._progressEl = null;
    this._bandR = null;
    this._bandB = null;
    this._bandYG = null;
    this._spongeFill = null;
    this._dropGroup = null;
    this._washBand = null;
    super.destroy();
  }
}
