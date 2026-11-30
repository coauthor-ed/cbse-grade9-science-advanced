// ForceLedgerScene.js - Clean DOM "Force check" board (blk-l04-s06).
// Three real forces (Weight, Floor push, String pull) with pushing/pulling object and
// reaction partner, beside Pseudo force whose source cell refuses every candidate with
// a 0.9 s animated fade (withClock) and vanishes smoothly when switched to "On the road".
// Observer toggle sits at TOP of the card so both toggle chips and the tappable Pseudo ?
// button fit cleanly above the phone fold (PORTRAIT_HEIGHT <= 420).
// Focus data-narr IDs: pseudo-row, source-cell, real-rows, partner-cell, observer-toggle.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withClock } from 'simulations/base/kit/SimClock.js';
import { SIM_LOOK_DOM_CSS } from 'simulations/base/kit/SimLookDom.js';
import { SIM_PANEL_CSS, chipsHtml, bindPanel } from 'simulations/base/kit/SimPanel.js';

const W = 640;
const H = 430;
const PORTRAIT_W = 350;
const PORTRAIT_H = 336;

const REFUSE_S = 0.9;
const GLOW_S = 0.4;
const SWITCH_S = 0.5;

const REAL_ROWS = [
  { name: 'Weight',      src: 'Earth',     partner: 'Bob pulls Earth up' },
  { name: 'Floor push',  src: 'Bus floor', partner: 'Feet press floor down' },
  { name: 'String pull', src: 'String',    partner: 'Bob pulls string back' },
];

const CANDIDATES = ['The seat', 'The air', 'Earth'];
const ZERO_TEXT = '0 N \u2014 not needed in a steady frame';
const TAG_TEXT = 'No object answers';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // Beat 0: inside the bus, tappable ? source cell
  [{ idx: 1, dwellMs: null }], // Beat 1: highlight 3 real rows, "No object answers"
  [{ idx: 2, dwellMs: null }], // Beat 2: smooth switch to "On the road", pseudo collapses to 0 N
];

const CSS = SIM_LOOK_DOM_CSS + SIM_PANEL_CSS + `
.fc-wrap {
  display: flex;
  flex-direction: column;
  gap: var(--sim-space-2);
  padding: var(--sim-space-2);
  background: var(--sim-bg-surface);
  border-radius: var(--sim-radius-md);
}
.fc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sim-space-2);
  flex-wrap: wrap;
}
.fc-title {
  margin: 0;
  font-family: var(--sim-font-display);
  font-size: var(--sim-text-lg);
  font-weight: 800;
  color: var(--sim-label);
}
.fc-observe {
  display: flex;
  flex-wrap: nowrap;
  gap: var(--sim-space-2);
  align-items: center;
  justify-content: flex-end;
}
.fc-observe .spn-act {
  min-height: 44px;
  font-size: var(--sim-text-sm);
  white-space: nowrap;
}
.fc-board {
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: var(--sim-space-2) var(--sim-space-3);
}
.fc-cols {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.02fr) minmax(0, 1.18fr);
  gap: var(--sim-space-2);
  padding-bottom: var(--sim-space-1);
}
.fc-col-h {
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-label-muted);
  line-height: 1.15;
}
.fc-real-group {
  display: flex;
  flex-direction: column;
  border-radius: var(--sim-radius-sm);
  transition: box-shadow 260ms ease, background 260ms ease;
}
.fc-real-group--lit {
  background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface));
  box-shadow: 0 0 0 2px var(--sim-good);
  padding: 0 var(--sim-space-1);
  margin: 0 calc(var(--sim-space-1) * -1);
}
.fc-row {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.02fr) minmax(0, 1.18fr);
  gap: var(--sim-space-2);
  align-items: center;
  padding: 7px 0;
  border-top: var(--sim-border);
  transition: opacity 280ms ease;
}
.fc-row--pseudo {
  border-top-style: dashed;
}
.fc-row--erased {
  opacity: 0.78;
}
.fc-cell {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}
.fc-name {
  font-weight: 800;
  font-size: var(--sim-text-md);
  color: var(--sim-label);
  line-height: 1.18;
}
.fc-val {
  font-size: var(--sim-text-sm);
  font-weight: 600;
  color: var(--sim-label);
  line-height: 1.2;
}
.fc-try {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-1);
  width: 100%;
  min-height: 44px;
  padding: 4px 8px;
  border: 2px dashed var(--sim-accent);
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font-family: var(--sim-font);
  font-size: var(--sim-text-sm);
  font-weight: 800;
  cursor: pointer;
  transition: border-color 180ms ease, background 180ms ease;
}
.fc-try:disabled {
  cursor: default;
  opacity: 0.5;
}
.fc-try--refused {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-warning) 18%, color-mix(in oklab, var(--sim-error) 18%, var(--sim-bg-surface)));
}
.fc-q {
  font-family: var(--sim-font-display);
  font-weight: 800;
  font-size: var(--sim-text-lg);
  color: var(--sim-accent);
}
.fc-try-text {
  font-size: var(--sim-text-sm);
  font-weight: 800;
  color: var(--sim-error);
}
.fc-miss {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 4px 8px;
  border: 2px dashed var(--sim-stroke);
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-cell);
}
.fc-zero {
  grid-column: 1 / -1;
  border: 2px dashed var(--sim-stroke);
  border-radius: var(--sim-radius-sm);
  padding: var(--sim-space-2);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font-size: var(--sim-text-sm);
  font-weight: 700;
  text-align: center;
}
.fc-tagrow {
  display: flex;
  justify-content: flex-end;
  padding-top: 4px;
}

/* Compact portrait layout (<= 310 px tall, zero overflow, >= 14 px text, >= 44 px targets) */
.sim-dom-root--portrait .fc-wrap {
  padding: 5px;
  gap: 5px;
}
.sim-dom-root--portrait .fc-head {
  justify-content: center;
}
.sim-dom-root--portrait .fc-title {
  display: none;
}
.sim-dom-root--portrait .fc-observe {
  width: 100%;
  display: block;
}
.sim-dom-root--portrait .fc-observe .spn-btns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  width: 100%;
}
.sim-dom-root--portrait .fc-observe .spn-act {
  width: 100%;
  justify-content: center;
  padding: 6px 6px;
  font-size: var(--sim-text-md);
}
.sim-dom-root--portrait .fc-board {
  padding: 5px 7px;
}
.sim-dom-root--portrait .fc-cols,
.sim-dom-root--portrait .fc-row {
  grid-template-columns: minmax(0, 0.88fr) minmax(0, 0.82fr) minmax(0, 1.3fr);
  gap: 5px;
}
.sim-dom-root--portrait .fc-row {
  padding: 4px 0;
}
.sim-dom-root--portrait .fc-name {
  font-size: var(--sim-text-sm);
}
.sim-dom-root--portrait .fc-val {
  font-size: var(--sim-text-sm);
  line-height: 1.15;
}
.sim-dom-root--portrait .fc-zero {
  padding: 6px 8px;
  font-size: var(--sim-text-sm);
}
.sim-dom-root--portrait .fc-tagrow {
  justify-content: flex-start;
  padding-top: 3px;
}
`;

export class ForceLedgerScene extends withClock(DomSimulation) {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_WIDTH = PORTRAIT_W;
  static PORTRAIT_HEIGHT = PORTRAIT_H;
  static FIT = true;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL =
    'A four-row Force check table: Weight, Floor push, and String pull each have a pushing or pulling object and a reaction partner, while Pseudo force has neither and disappears when switched to On the road.';
  static CONTROLS = [];
  static SETTING = 'none';

  async setup() {
    this._tries = 0;
    this._tagShown = false;
    this._observer = 'bus';
    this._animKind = null;    // 'refuse' | 'glow' | 'switch' | null
    this._els = {};
    this._rowEls = [];
    await super.setup();
    this.render({ css: CSS });
    this._build();
    bindPanel(this.root, { action: (name, value) => this._onAction(name, value) });
    this.onStep(this.stepIndex ?? 0);
  }

  _build() {
    const wrap = document.createElement('div');
    wrap.className = 'fc-wrap';
    this.root.appendChild(wrap);

    // Top bar: title + observer toggle chips right at top so both stay above the phone fold
    const head = document.createElement('div');
    head.className = 'fc-head';
    const title = document.createElement('h2');
    title.className = 'fc-title';
    title.textContent = 'Force check';
    head.appendChild(title);

    const obs = document.createElement('div');
    obs.className = 'fc-observe';
    obs.setAttribute('data-narr', 'observer-toggle');
    obs.innerHTML = chipsHtml([
      { label: 'Inside the bus', action: 'observer', value: 'bus', pressed: true },
      { label: 'On the road', action: 'observer', value: 'road', pressed: false },
    ]);
    head.appendChild(obs);
    wrap.appendChild(head);
    this._els.chips = Array.from(obs.querySelectorAll('button'));

    const board = document.createElement('div');
    board.className = 'fc-board sim-card';
    board.setAttribute('aria-label', 'Force check');
    wrap.appendChild(board);

    const cols = document.createElement('div');
    cols.className = 'fc-cols';
    for (const h of ['Force', 'Source', 'Reaction partner']) {
      const d = document.createElement('div');
      d.className = 'fc-col-h';
      d.textContent = h;
      cols.appendChild(d);
    }
    board.appendChild(cols);

    const realGroup = document.createElement('div');
    realGroup.className = 'fc-real-group';
    realGroup.setAttribute('data-narr', 'real-rows');
    for (const r of REAL_ROWS) this._buildRealRow(realGroup, r);
    board.appendChild(realGroup);
    this._els.realGroup = realGroup;

    this._buildPseudoRow(board);

    const tagrow = document.createElement('div');
    tagrow.className = 'fc-tagrow';
    tagrow.hidden = true;
    const tag = document.createElement('span');
    tag.className = 'sim-tag sim-tag--accent';
    tag.textContent = TAG_TEXT;
    tagrow.appendChild(tag);
    board.appendChild(tagrow);
    this._els.tagrow = tagrow;
  }

  _cellEl(extraCls = '') {
    const d = document.createElement('div');
    d.className = extraCls ? `fc-cell ${extraCls}` : 'fc-cell';
    return d;
  }

  _buildRealRow(parent, rowData) {
    const row = document.createElement('div');
    row.className = 'fc-row';

    const fc = this._cellEl('fc-cell--force');
    const nm = document.createElement('div');
    nm.className = 'fc-name';
    nm.textContent = rowData.name;
    fc.appendChild(nm);

    const sc = this._cellEl();
    const sv = document.createElement('div');
    sv.className = 'fc-val';
    sv.textContent = rowData.src;
    sc.appendChild(sv);

    const pc = this._cellEl();
    const pv = document.createElement('div');
    pv.className = 'fc-val';
    pv.textContent = rowData.partner;
    pc.appendChild(pv);

    row.append(fc, sc, pc);
    parent.appendChild(row);
    this._rowEls.push(row);
  }

  _buildPseudoRow(board) {
    const row = document.createElement('div');
    row.className = 'fc-row fc-row--pseudo';
    row.setAttribute('data-narr', 'pseudo-row');

    const fc = this._cellEl('fc-cell--force');
    const nm = document.createElement('div');
    nm.className = 'fc-name';
    nm.textContent = 'Pseudo force';
    fc.appendChild(nm);

    const sc = this._cellEl();
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fc-try';
    btn.setAttribute('data-narr', 'source-cell');
    btn.setAttribute('aria-label', 'Test a pushing or pulling object for the pseudo force');
    const q = document.createElement('span');
    q.className = 'fc-q';
    q.textContent = '?';
    const tx = document.createElement('span');
    tx.className = 'fc-try-text';
    btn.append(q, tx);
    btn.addEventListener('click', () => this._trySource());
    sc.appendChild(btn);

    const pc = this._cellEl();
    const miss = document.createElement('div');
    miss.className = 'fc-miss';
    miss.setAttribute('data-narr', 'partner-cell');
    const mq = document.createElement('span');
    mq.className = 'fc-q';
    mq.textContent = '?';
    miss.appendChild(mq);
    pc.appendChild(miss);

    const zero = document.createElement('div');
    zero.className = 'fc-zero';
    zero.hidden = true;
    zero.textContent = ZERO_TEXT;

    row.append(fc, sc, pc, zero);
    board.appendChild(row);
    this._rowEls.push(row);

    this._els.pseudoRow = row;
    this._els.pseudoCells = [fc, sc, pc];
    this._els.tryBtn = btn;
    this._els.tryText = tx;
    this._els.tryQ = q;
    this._els.zero = zero;
  }

  _trySource() {
    if (this._observer !== 'bus' || this._animKind === 'refuse') return;
    this._cancelAnim();
    this._tries += 1;
    this._animKind = 'refuse';
    const { tryBtn, tryText, tryQ } = this._els;
    if (tryText) {
      tryText.textContent = CANDIDATES[(this._tries - 1) % CANDIDATES.length];
      tryText.style.opacity = '1';
    }
    if (tryQ) tryQ.hidden = true;
    if (tryBtn) tryBtn.classList.add('fc-try--refused');
    this.play(REFUSE_S);
  }

  animate(_stage, t) {
    if (this._animKind === 'refuse') {
      const k = Math.min(1, Math.max(0, t / REFUSE_S));
      if (this._els.tryText) this._els.tryText.style.opacity = String(1 - k);
      if (k >= 1) this._endRefusal();
    } else if (this._animKind === 'glow') {
      const k = Math.min(1, Math.max(0, t / GLOW_S));
      if (this._els.realGroup) {
        this._els.realGroup.style.opacity = String(0.75 + 0.25 * k);
      }
      if (k >= 1) {
        this._animKind = null;
        if (this._els.realGroup) this._els.realGroup.style.opacity = '';
      }
    } else if (this._animKind === 'switch') {
      const k = Math.min(1, Math.max(0, t / SWITCH_S));
      if (this._els.pseudoRow) {
        const target = this._observer === 'road' ? 0.78 : 1;
        this._els.pseudoRow.style.opacity = String(0.35 + (target - 0.35) * k);
      }
      if (k >= 1) {
        this._animKind = null;
        if (this._els.pseudoRow) this._els.pseudoRow.style.opacity = '';
      }
    }
  }

  _endRefusal() {
    this._animKind = null;
    const { tryBtn, tryText, tryQ } = this._els;
    if (tryText) {
      tryText.textContent = '';
      tryText.style.opacity = '';
    }
    if (tryQ) tryQ.hidden = false;
    if (tryBtn) tryBtn.classList.remove('fc-try--refused');
    if (this._tries >= CANDIDATES.length && !this._tagShown) this._tagShown = true;
    this._sync();
  }

  _cancelAnim() {
    if (!this._animKind) return;
    const kind = this._animKind;
    this.skip();
    if (this._animKind === 'refuse') this._endRefusal();
    else if (kind) {
      this._animKind = null;
      if (this._els.realGroup) this._els.realGroup.style.opacity = '';
      if (this._els.pseudoRow) this._els.pseudoRow.style.opacity = '';
    }
  }

  _onAction(name, value) {
    if (name !== 'observer' || value === this._observer) return;
    this._cancelAnim();
    this._observer = value;
    this._sync();
    this._animKind = 'switch';
    this.play(SWITCH_S);
  }

  _sync() {
    const erased = this._observer === 'road';
    const { zero, pseudoCells, tagrow, chips, tryBtn, pseudoRow, realGroup } = this._els;
    if (zero) zero.hidden = !erased;
    if (pseudoCells) for (const el of pseudoCells) el.hidden = erased;
    if (tryBtn) tryBtn.disabled = erased;
    if (pseudoRow) pseudoRow.classList.toggle('fc-row--erased', erased);
    if (tagrow) tagrow.hidden = !this._tagShown || erased;
    if (realGroup) realGroup.classList.toggle('fc-real-group--lit', this.stepIndex === 1 && !erased);
    if (chips) {
      chips.forEach((b, i) => b.setAttribute('aria-pressed', String((i === 0) === (this._observer === 'bus'))));
    }
    this.refit();
  }

  onStep(step) {
    this._cancelAnim();
    if (step === 0) {
      this._tries = 0;
      this._tagShown = false;
      this._observer = 'bus';
      this._sync();
    } else if (step === 1) {
      this._tries = CANDIDATES.length;
      this._tagShown = true;
      this._observer = 'bus';
      this._sync();
      this._animKind = 'glow';
      this.play(GLOW_S);
    } else {
      this._tries = CANDIDATES.length;
      this._tagShown = true;
      this._observer = 'road';
      this._sync();
      this._animKind = 'switch';
      this.play(SWITCH_S);
    }
  }

  testState() {
    return {
      stepIndex: this.stepIndex ?? 0,
      tries: this._tries,
      tagShown: this._tagShown,
      tagVisible: !!(this._els.tagrow && !this._els.tagrow.hidden),
      observer: this._observer,
      erased: !!(this._els.zero && !this._els.zero.hidden),
      rows: this._rowEls.length,
      tryText: this._els.tryText ? this._els.tryText.textContent : '',
    };
  }

  destroy() {
    this._cancelAnim();
    this._els = {};
    this._rowEls = [];
    super.destroy();
  }
}
