// TwoColumnsBoardScene.js - L01 s05 (blk-l01-s05, 3 beats):
// Compact 2-column paired-row comparison board (Traditional vs Modern biotechnology)
// with token-SVG mini-icons, 5 tappable slots (control row accepts "the process" or
// "the organism"), high-contrast active chips, woven Reset button, and 1:1 data-narr cues.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { esc } from 'simulations/base/SimUi.js';
import { SIM_PANEL_CSS } from 'simulations/base/kit/SimPanel.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // B0: chip-tray + blank-slots active
  [{ idx: 1, dwellMs: null }], // B1: control-row highlighted across both columns
  [{ idx: 2, dwellMs: null }], // B2: board-summary takeaway banner revealed
];

const RULE_TEXT = 'Gene transfer, not the building or machine, decides the column.';

const CHIPS = [
  'recombinant DNA',
  'insulin',
  'genetic',
  'the process',
  'the organism',
  'a machine',
];

const BLANKS = [
  { id: 'tech', accept: ['recombinant DNA'] },
  { id: 'insulin', accept: ['insulin'] },
  { id: 'genetic', accept: ['genetic'] },
  { id: 'ctrl-t', accept: ['the process', 'the organism'] },
  { id: 'ctrl-m', accept: ['the organism', 'the process'] },
];

// 5 paired rows stay side-by-side at both 1280 and 390 so height stays compact
const ROWS = [
  {
    key: 'method',
    left: { text: 'Natural microbes & selective breeding' },
    right: { blank: 'tech', before: 'Uses ', after: ' methods' },
  },
  {
    key: 'era',
    left: { text: 'Since ancient times' },
    right: { text: 'Recent decades' },
  },
  {
    key: 'example',
    left: { text: 'Curd and bread' },
    right: { blank: 'insulin', before: 'Making ', after: ' in bacteria' },
  },
  {
    key: 'change',
    left: { text: 'No gene transfer' },
    right: { blank: 'genetic', before: 'Uses ', after: ' change' },
  },
  {
    key: 'control',
    narr: 'control-row',
    left: { blank: 'ctrl-t', before: 'Limited control: ', after: '' },
    right: { blank: 'ctrl-m', before: 'Greater control: ', after: '' },
  },
];

// Crisp token-SVG mini-icons (zero #hex/rgb/rgba — uses currentColor & theme tokens)
const ICON_TRAD = `<svg class="tcb-ico" viewBox="0 0 28 28" aria-hidden="true">
  <path d="M4 15h20a10 10 0 0 1-20 0Z" fill="currentColor" opacity="0.24" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" />
  <path d="M14 15V7M14 9c-3-4-7-3-6 1 2 1 4 1 6-1ZM14 11c3-4 7-3 6 1-2 1-4 1-6-1Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;

const ICON_MOD = `<svg class="tcb-ico" viewBox="0 0 28 28" aria-hidden="true">
  <circle cx="14" cy="14" r="9.5" fill="none" stroke="currentColor" stroke-width="2.4" opacity="0.4" />
  <path d="M14 4.5a9.5 9.5 0 0 1 8.6 5.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" />
  <circle cx="14" cy="14" r="3.4" fill="currentColor" />
</svg>`;

function cellHtml(cell, colClass) {
  if (!cell.blank) {
    return `<div class="tcb-cell tcb-given ${colClass}">${esc(cell.text)}</div>`;
  }
  const aria = `${cell.before}blank${cell.after}`.trim();
  return `<button type="button" class="tcb-cell tcb-blank ${colClass}" data-blank="${cell.blank}" aria-label="${esc(aria)}">`
    + `<span>${esc(cell.before)}</span><em class="tcb-slot">___</em><span>${esc(cell.after)}</span></button>`;
}

function rowHtml(row) {
  const narrAttr = row.narr ? ` data-narr="${row.narr}"` : '';
  const rowCls = row.key === 'control' ? 'tcb-row tcb-row--ctrl' : 'tcb-row';
  return `<div class="${rowCls}"${narrAttr}>${cellHtml(row.left, 'tcb-colA')}${cellHtml(row.right, 'tcb-colB')}</div>`;
}

function buildHtml() {
  return `<section class="tcb-wrap" data-narr="board-summary">
  <header class="tcb-heads">
    <div class="tcb-head tcb-head--a">${ICON_TRAD}<span>Traditional biotechnology</span></div>
    <div class="tcb-head tcb-head--b">${ICON_MOD}<span>Modern biotechnology</span></div>
  </header>
  <div class="tcb-grid" data-narr="blank-slots">
    ${ROWS.map(rowHtml).join('')}
  </div>
  <div class="tcb-summary" data-tcb="summary">
    <strong>Rule:</strong> Steer natural organisms vs move chosen genes.
  </div>
</section>
<section class="tcb-tray-box" data-narr="chip-tray">
  <div class="tcb-tray-top">
    <span class="tcb-status" data-tcb="status">Tap a blank, then pick a chip (5 left)</span>
    <button type="button" class="tcb-reset" data-tcb="reset">Reset</button>
  </div>
  <div class="tcb-chips" role="group" aria-label="Word chips">
    ${CHIPS.map((ch) => `<button type="button" class="tcb-chip" data-chip="${esc(ch)}">${esc(ch)}</button>`).join('')}
  </div>
  <p class="tcb-rule" data-tcb="rule" aria-live="polite"></p>
</section>`;
}

const CSS = SIM_PANEL_CSS + `
.tcb-root {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px;
  color: var(--sim-label);
  font-family: var(--sim-font);
}
.tcb-wrap {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 5px 6px;
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
}
.tcb-heads {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 5px;
}
.tcb-head {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 4px 7px;
  border-radius: var(--sim-radius-sm);
  font-family: var(--sim-font-display, var(--sim-font));
  font-weight: 700;
  font-size: var(--sim-text-sm);
  line-height: 1.12;
}
.tcb-head--a {
  background: color-mix(in oklab, var(--sim-series-3) 18%, var(--sim-bg-surface));
  border: 2px solid var(--sim-series-3);
  color: var(--sim-label);
}
.tcb-head--b {
  background: color-mix(in oklab, var(--sim-accent) 18%, var(--sim-bg-surface));
  border: 2px solid var(--sim-accent);
  color: var(--sim-label);
}
.tcb-ico {
  width: 17px;
  height: 17px;
  flex: 0 0 17px;
}
.tcb-grid {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.tcb-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 5px;
  border-radius: var(--sim-radius-sm);
  padding: 0;
  transition: background-color 180ms ease, box-shadow 180ms ease;
}
.tcb-root[data-step="1"] .tcb-row--ctrl {
  background: color-mix(in oklab, var(--sim-accent) 14%, transparent);
  box-shadow: 0 0 0 2px var(--sim-accent);
}
.tcb-cell {
  min-height: 28px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 3px;
  padding: 3px 7px;
  border-radius: var(--sim-radius-sm);
  font-size: var(--sim-text-sm);
  line-height: 1.15;
  color: var(--sim-label);
  background: var(--sim-bg-deep);
  border: 1.5px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  text-align: left;
  font-family: inherit;
}
.tcb-colA { --tcb-tone: var(--sim-series-3); }
.tcb-colB { --tcb-tone: var(--sim-accent); }
.tcb-blank {
  min-height: 44px;
  border-style: dashed;
  border-width: 2px;
  border-color: var(--tcb-tone);
  background: color-mix(in oklab, var(--tcb-tone) 7%, var(--sim-bg-surface));
  cursor: pointer;
}
.tcb-blank:focus-visible {
  outline: 2.5px solid var(--sim-accent);
  outline-offset: 2px;
}
.tcb-slot {
  font-style: normal;
  font-weight: 700;
  color: var(--sim-label-muted);
  padding: 0 3px;
  border-bottom: 2px solid var(--tcb-tone);
}
.tcb-blank.is-focus {
  border-style: solid;
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface));
  box-shadow: 0 0 0 2px color-mix(in oklab, var(--sim-accent) 35%, transparent);
}
.tcb-blank.is-focus .tcb-slot {
  color: var(--sim-label);
}
.tcb-cell.is-filled {
  border-style: solid;
  border-width: 2px;
  border-color: var(--tcb-tone);
  background: color-mix(in oklab, var(--tcb-tone) 16%, var(--sim-bg-surface));
}
.tcb-cell.is-filled .tcb-slot {
  color: var(--sim-label);
  border-bottom: 0;
  padding: 1px 6px;
  border-radius: 6px;
  background: color-mix(in oklab, var(--tcb-tone) 24%, var(--sim-bg-surface));
}
.tcb-summary {
  display: none;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  background: color-mix(in oklab, var(--sim-series-3) 14%, var(--sim-bg-surface));
  border: 2px solid var(--sim-series-3);
  font-size: var(--sim-text-sm);
  line-height: 1.15;
  color: var(--sim-label);
}
.tcb-root[data-step="2"] .tcb-summary,
.tcb-root.is-done .tcb-summary {
  display: block;
}
.tcb-tray-box {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 5px 7px;
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
}
.tcb-tray-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.tcb-status {
  font-size: var(--sim-text-sm);
  font-weight: 700;
  color: var(--sim-label);
  line-height: 1.15;
}
.tcb-reset {
  min-height: 44px;
  min-width: 60px;
  padding: 4px 10px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid var(--sim-stroke);
  background: var(--sim-bg-deep);
  color: var(--sim-label);
  font-family: inherit;
  font-size: var(--sim-text-sm);
  font-weight: 700;
  cursor: pointer;
}
.tcb-reset:hover {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
}
.tcb-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.tcb-chip {
  min-height: 44px;
  padding: 4px 8px;
  border-radius: 999px;
  border: 2px solid var(--sim-accent);
  background: var(--sim-accent);
  color: var(--sim-bg-surface);
  font-family: inherit;
  font-size: var(--sim-text-sm);
  font-weight: 700;
  cursor: pointer;
  transition: background-color 140ms ease, border-color 140ms ease;
}
.tcb-chip:hover {
  background: color-mix(in oklab, var(--sim-accent) 82%, var(--sim-label));
}
.tcb-chip:focus-visible,
.tcb-reset:focus-visible {
  outline: 2.5px solid var(--sim-accent);
  outline-offset: 2px;
}
.tcb-chip.is-used {
  display: none;
}
.tcb-chip.is-refused {
  border-color: var(--sim-bad);
  background: var(--sim-bad);
  color: var(--sim-bg-surface);
  animation: tcb-shake 340ms ease-in-out 1;
}
.tcb-rule {
  margin: 0;
  min-height: 0;
  font-size: var(--sim-text-sm);
  font-weight: 600;
  color: var(--sim-bad);
}
.tcb-rule:not(:empty) {
  padding-top: 2px;
}
@keyframes tcb-shake {
  20%, 60% { margin-left: -3px; margin-right: 3px; }
  40%, 80% { margin-left: 3px; margin-right: -3px; }
}
.sim-dom-root--portrait .tcb-root {
  padding: 2px;
  gap: 3px;
}
.sim-dom-root--portrait .tcb-wrap,
.sim-dom-root--portrait .tcb-tray-box {
  padding: 4px;
  gap: 3px;
}
.sim-dom-root--portrait .tcb-grid {
  gap: 2px;
}
.sim-dom-root--portrait .tcb-heads,
.sim-dom-root--portrait .tcb-row {
  gap: 3px;
}
.sim-dom-root--portrait .tcb-head {
  padding: 3px 4px;
  font-size: var(--sim-text-sm);
  line-height: 1.08;
}
.sim-dom-root--portrait .tcb-ico {
  width: 14px;
  height: 14px;
  flex: 0 0 14px;
}
.sim-dom-root--portrait .tcb-cell {
  min-height: 24px;
  padding: 2px 5px;
  font-size: var(--sim-text-sm);
  line-height: 1.12;
}
.sim-dom-root--portrait .tcb-blank {
  min-height: 44px;
}
.sim-dom-root--portrait .tcb-chips {
  gap: 3px;
}
.sim-dom-root--portrait .tcb-chip {
  min-height: 44px;
  padding: 3px 8px;
}
.sim-dom-root--portrait .tcb-reset {
  min-height: 44px;
  padding: 3px 8px;
}
`;

export class TwoColumnsBoardScene extends withBeats(DomSimulation) {
  static WIDTH = 600;
  static HEIGHT = 438;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 550;
  static FIT = true;
  static SETTING = 'none';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 3: BEAT_STEP_MAP };
  static CONTROLS = [];
  static ARIA_LABEL = 'Two-column comparison board for traditional biotechnology versus modern biotechnology with five tappable blanks, six word chips including one decoy, and a Reset button.';

  async setup() {
    this._filled = {};
    this._refused = 0;
    this._focusedId = BLANKS[0].id;
    await super.setup();
    this.render({ css: CSS, html: buildHtml(), rootClass: 'spn-page tcb-root' });
    this._ruleEl = this.root.querySelector('[data-tcb="rule"]');
    this._statusEl = this.root.querySelector('[data-tcb="status"]');
    this.root.addEventListener('click', (ev) => this._onClick(ev));
    this.root.addEventListener('animationend', (ev) => {
      if (ev.target?.classList?.contains('is-refused')) {
        ev.target.classList.remove('is-refused');
      }
    });
    this._syncView();
  }

  onStep(step, beat, count) {
    if (count !== undefined && count !== 3) return;
    this.root.dataset.step = String(step);
    if (step === 1 && !this._filled['ctrl-t']) {
      this._focusedId = 'ctrl-t';
    } else if (!this._focusedId || this._filled[this._focusedId]) {
      this._focusedId = this._firstEmpty();
    }
    this._syncView();
  }

  _firstEmpty() {
    for (const item of BLANKS) {
      if (!this._filled[item.id]) return item.id;
    }
    return null;
  }

  _onClick(ev) {
    const resetBtn = ev.target?.closest?.('[data-tcb="reset"]');
    if (resetBtn) {
      this._resetBoard();
      return;
    }
    const blankBtn = ev.target?.closest?.('[data-blank]');
    if (blankBtn) {
      const id = blankBtn.getAttribute('data-blank');
      if (id && !this._filled[id]) {
        this._focusedId = id;
        this._syncView();
      }
      return;
    }
    const chipBtn = ev.target?.closest?.('[data-chip]');
    if (chipBtn) {
      const text = chipBtn.getAttribute('data-chip');
      if (text) this._pickChip(text, chipBtn);
    }
  }

  _pickChip(text, chipEl) {
    const targetId = (this._focusedId && !this._filled[this._focusedId])
      ? this._focusedId
      : this._firstEmpty();
    const blank = targetId ? BLANKS.find((b) => b.id === targetId) : null;
    if (!blank || !blank.accept.includes(text)) {
      this._refused += 1;
      if (this._ruleEl) this._ruleEl.textContent = RULE_TEXT;
      if (chipEl) {
        chipEl.classList.remove('is-refused');
        void chipEl.offsetWidth;
        chipEl.classList.add('is-refused');
      }
      return;
    }
    this._filled[targetId] = text;
    if (this._ruleEl) this._ruleEl.textContent = '';
    this._focusedId = this._firstEmpty();
    this._syncView();
  }

  _resetBoard() {
    this._filled = {};
    this._refused = 0;
    this._focusedId = BLANKS[0].id;
    if (this._ruleEl) this._ruleEl.textContent = '';
    this._syncView();
  }

  _syncView() {
    if (!this.root) return;
    const filledCount = Object.keys(this._filled).length;
    const remaining = BLANKS.length - filledCount;
    const done = remaining === 0;
    const setClass = (el, cls, on) => {
      if (on) el.classList.add(cls);
      else el.classList.remove(cls);
    };
    setClass(this.root, 'is-done', done);

    for (const item of BLANKS) {
      const btn = this.root.querySelector(`[data-blank="${item.id}"]`);
      if (!btn) continue;
      const slot = btn.querySelector('.tcb-slot');
      const val = this._filled[item.id];
      if (val) {
        btn.classList.add('is-filled');
        btn.classList.remove('is-focus');
        if (slot) slot.textContent = val;
      } else {
        btn.classList.remove('is-filled');
        setClass(btn, 'is-focus', this._focusedId === item.id);
        if (slot) slot.textContent = '___';
      }
    }

    const usedValues = new Set(Object.values(this._filled));
    this.root.querySelectorAll('[data-chip]').forEach((chip) => {
      const val = chip.getAttribute('data-chip');
      setClass(chip, 'is-used', usedValues.has(val));
    });

    if (this._statusEl) {
      this._statusEl.textContent = done
        ? 'All 5 blanks filled! Compare both columns.'
        : `Tap a blank, then pick a chip (${remaining} left)`;
    }
    this.refit?.();
  }

  testState() {
    const filledCount = Object.keys(this._filled).length;
    return {
      stepIndex: this.stepIndex,
      blanksFilled: filledCount,
      chipsLeft: CHIPS.length - filledCount,
      refused: this._refused,
      done: filledCount === BLANKS.length,
      focus: this._focusedId,
    };
  }

  destroy() {
    this._ruleEl = null;
    this._statusEl = null;
    this._filled = {};
    super.destroy();
  }
}
