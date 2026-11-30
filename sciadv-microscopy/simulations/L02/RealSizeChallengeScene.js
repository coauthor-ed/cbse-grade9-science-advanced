import { GameBoard, mountGame, finishGame } from 'simulations/base/kit/GameFrame.js';
import { SIM_FIND_CSS, burst } from 'simulations/base/kit/SimFind.js';
import { esc } from 'simulations/base/SimUi.js';

/**
 * RealSizeChallengeScene - mini-game@1, L02 s05 (blk-l02-s05).
 * Unified rule: FN = 16 mm, fieldMm = 160 / M.
 * 3 rounds / 4 graded reports (within 5%, all in µm):
 *   Round 1 ("Image & division"): build 300×, read 3 mm image -> 10 µm (fails if M !== 300).
 *   Round 2 ("Two views, one size"): build 100× (1.6 mm, exact 8 contiguous cells -> 200 µm),
 *     then build 400× (0.4 mm, exact 2 contiguous cells -> 200 µm). Smooth 0.45 s field zoom.
 *   Round 3 ("Scale bar"): locked 5× × 60× = 300×, 3 steps × 0.05 mm = 0.15 mm -> 0.5 µm.
 */

let INST = 0;

const EYES = [5, 10, 15];
const OBJS = [10, 20, 30, 40, 60];
const FN_MM = 160; // fieldMm = 160 / M (100× -> 1.6 mm, 400× -> 0.4 mm)
const R1_IMAGE_MM = 3;
const R2_CELL_MM = 0.2; // 200 µm real: exact 8 cells at 100× (1.6 mm), exact 2 cells at 400× (0.4 mm)
const R3_STEPS = 3;
const R3_STEP_MM = 0.05;
const R3_PAIR = { eye: 5, obj: 60 };
const TOL = 0.05;

const KEYS = {
  r1: 10,   // (3 / 300) * 1000 = 10 µm
  r2a: 200, // (1.6 / 8) * 1000 = 200 µm
  r2b: 200, // (0.4 / 2) * 1000 = 200 µm
  r3: 0.5,  // (3 * 0.05 / 300) * 1000 = 0.5 µm
};

const SLOTS = ['r1', 'r2a', 'r2b', 'r3'];
const SLOT_LABELS = {
  r1: 'Round 1 · 300×',
  r2a: 'Round 2 · 100×',
  r2b: 'Round 2 · 400×',
  r3: 'Round 3 · 300×',
};

const ROUNDS = [
  { id: 'r1', tab: 'Round 1', title: 'Image & division', fact: 'Image: 3 mm · Build 300×, then divide.' },
  { id: 'r2', tab: 'Round 2', title: 'Two views, one size', fact: 'Build 100× & check, then 400× & check.' },
  { id: 'r3', tab: 'Round 3', title: 'Scale bar (300×)', fact: 'Locked 5× × 60× · 3 steps × 0.05 mm.' },
];

const MISS_HINT = {
  r1: 'Check Round 1: build 300× first, then divide 3 mm by 300 and convert mm to µm.',
  r2a: 'Check Round 2 at 100×: divide the 1.6 mm field width by the 8 cells across it.',
  r2b: 'Check Round 2 at 400×: divide the updated 0.4 mm field width by the 2 cells across it.',
  r3: 'Check Round 3: multiply 3 steps by 0.05 mm, divide by 300, and convert mm to µm.',
};

const fw = (m) => FN_MM / m;
const fmt = (x) => String(Number(x.toFixed(2)));
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (p) => 1 - (1 - p) ** 3;

const CSS = `
.gm.rsz {
  background: var(--sim-bg-deep);
  color: var(--sim-label);
  padding: 6px 10px;
  gap: 4px;
  border-radius: var(--sim-radius-lg);
}
.rsz-grid {
  flex: 1 1 auto;
  min-height: 0;
  display: grid;
  grid-template-columns: 282px minmax(0, 1fr);
  gap: 8px;
  align-items: start;
}
.rsz-left, .rsz-right {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.rsz-card {
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  padding: 5px 7px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.rsz-svg-wrap svg {
  display: block;
  width: 100%;
  max-height: 126px;
  height: auto;
}
.rsz-ruler {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.rsz-track {
  height: 9px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  overflow: hidden;
}
.rsz-track__bar {
  height: 100%;
  background: var(--sim-accent);
  border-radius: var(--sim-radius-pill);
  transition: width 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
.rsz-rlabel {
  margin: 0;
  text-align: center;
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
}
.rsz-reports {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
}
.rsz-slot {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  padding: 4px 6px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  font-size: 14px;
  line-height: 1.25;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
  min-width: 0;
  overflow: hidden;
}
.rsz-slot--ok {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}
.rsz-slot--bad {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
}
.rsz-slot__lbl {
  font-weight: 700;
  white-space: nowrap;
}
.rsz-slot__val {
  color: var(--sim-label-muted);
  font-weight: 700;
  white-space: nowrap;
}
.rsz-tabs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.gm.rsz .rsz-tab {
  min-height: 44px;
  padding: 4px 8px;
  font-size: 14px;
  font-weight: 800;
  text-align: center;
}
.gm.rsz .rsz-tab[aria-pressed="true"],
.gm.rsz .rsz-chip[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface));
  color: var(--sim-label);
  box-shadow: inset 0 0 0 1px var(--sim-accent);
}
.rsz-fact {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  font-size: 14px;
  line-height: 1.2;
}
.rsz-fact b { color: var(--sim-label); white-space: nowrap; }
.rsz-fact span { color: var(--sim-label-muted); font-weight: 600; }
.rsz-pair-row {
  display: flex;
  align-items: center;
  gap: 6px;
}
.rsz-pair-lbl {
  flex: 0 0 76px;
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
  margin: 0;
}
.rsz-chips {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 5px;
}
.gm.rsz .rsz-chip {
  min-height: 44px;
  min-width: 52px;
  padding: 4px 10px;
  font-size: 14px;
  font-weight: 800;
}
.gm.rsz .rsz-chip:disabled {
  opacity: 0.65;
  cursor: default;
  box-shadow: none;
}
.rsz-readout {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  font-size: 14px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.rsz-readout strong {
  font-size: 16px;
  color: var(--sim-accent);
}
.rsz-entry {
  display: flex;
  align-items: center;
  gap: 7px;
}
.rsz-entry label {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  white-space: nowrap;
}
.gm.rsz .rsz-input {
  flex: 1 1 0;
  min-width: 72px;
  width: auto;
  height: 44px;
  text-align: left;
  padding: 0 10px;
  font-size: 16px;
}
.gm.rsz .rsz-check {
  min-height: 44px;
  min-width: 92px;
  padding: 4px 14px;
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  border-color: var(--sim-accent);
  font-size: 15px;
  font-weight: 800;
}
.rsz-fb {
  min-height: 30px;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.18;
  color: var(--sim-label-muted);
  display: flex;
  align-items: center;
}
.rsz-fb--ok {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.rsz-fb--bad {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
  color: var(--sim-label);
}
@media (prefers-reduced-motion: reduce) {
  .rsz-track__bar { transition: none; }
}
.sim-dom-root--portrait .gm.rsz {
  padding: 5px;
  gap: 4px;
}
.sim-dom-root--portrait .rsz-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}
.sim-dom-root--portrait .rsz-svg-wrap svg {
  max-height: 140px;
}
.sim-dom-root--portrait .gm.rsz .rsz-tab,
.sim-dom-root--portrait .gm.rsz .rsz-chip,
.sim-dom-root--portrait .gm.rsz .rsz-check {
  min-height: 48px;
}
.sim-dom-root--portrait .gm.rsz .rsz-input {
  height: 48px;
  min-height: 48px;
}
.sim-dom-root--portrait .rsz-fact {
  flex-direction: column;
  gap: 2px;
}
.sim-dom-root--portrait .rsz-pair-lbl {
  flex: 0 0 68px;
}
.sim-dom-root--portrait .rsz-reports {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
`;

export class RealSizeChallengeScene extends GameBoard {
  static WIDTH = 770;
  static HEIGHT = 330;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 592;
  static CONTINUOUS = false;
  static ARIA_LABEL = 'Challenge: report the real size of each specimen in µm across three rounds using magnification, field counts, and a scale bar.';
  static OBJECTIVE = {
    prompt: {
      en: "Report the specimen's real size in µm within 5 per cent across all three rounds: dividing an image size, counting cells across two field widths, and reading a scale bar.",
    },
  };
  static SCORING = { tolerance: TOL };

  async setup() {
    this._id = 'rsz' + (++INST);
    this._st = this._freshState();
    this._celebrated = false;
    this._zoomFrame = 0;
    this._zoomScale = 1;
    await super.setup();

    mountGame(this, {
      check: false,
      mascot: false,
      css: SIM_FIND_CSS + CSS,
      html: '<div class="gm rsz"><div class="rsz-grid" data-rsz="grid"></div></div>',
    });

    this.root.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-act]');
      if (!btn || btn.disabled) return;
      this._onAction(btn.dataset.act, btn.dataset.val);
    });
    this.root.addEventListener('input', (e) => {
      if (e.target?.dataset?.field === 'rsize') this._st.entry = e.target.value;
    });
    this.root.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target?.dataset?.field === 'rsize') this._doCheck();
    });

    this._paint();
  }

  _freshState() {
    const slot = () => ({ graded: false, ok: null, val: null, hint: '' });
    return {
      round: 'r1',
      eye: 10, // Round 1 opens ready (100×, live ruler, zero empty board)
      obj: 10,
      entry: '',
      fb: { ok: null, text: 'Build 300× with the lens chips, type the real size in µm, and press Check.' },
      slots: { r1: slot(), r2a: slot(), r2b: slot(), r3: slot() },
    };
  }

  _pair() {
    return this._st.round === 'r3' ? R3_PAIR : { eye: this._st.eye, obj: this._st.obj };
  }

  _total() {
    const p = this._pair();
    return p.eye && p.obj ? p.eye * p.obj : 100;
  }

  _curSlot() {
    if (this._st.round !== 'r2') return this._st.round;
    const m = this._total();
    return m === 100 ? 'r2a' : m === 400 ? 'r2b' : null;
  }

  _onAction(act, val) {
    if (act === 'round') {
      if (this._st.round === val) return;
      this._cancelZoom();
      this._st.round = val;
      this._st.entry = ''; // clear numeric input on round switch
      const k = this._curSlot();
      const s = k ? this._st.slots[k] : null;
      if (s && s.graded) {
        this._st.fb = { ok: s.ok, text: s.hint };
      } else if (val === 'r1') {
        this._st.fb = { ok: null, text: 'Build 300× with the lens chips, type the real size in µm, and press Check.' };
      } else if (val === 'r2') {
        this._st.fb = { ok: null, text: 'Build 100× (count 8 cells) and check, then switch to 400× (count 2 cells) and check.' };
      } else {
        this._st.fb = { ok: null, text: 'Read the 3-step scale bar (0.05 mm each), divide by 300×, and report in µm.' };
      }
      this._paint();
      return;
    }

    if (act === 'eye' || act === 'obj') {
      if (this._st.round === 'r3') return;
      const oldM = this._total();
      this._st[act] = Number(val);
      const newM = this._total();
      if (this._st.round === 'r2' && oldM !== newM) {
        // Clear numeric input box whenever switching powers in Round 2 (e.g. 100× <-> 400×).
        this._st.entry = '';
        const k = this._curSlot();
        const s = k ? this._st.slots[k] : null;
        this._st.fb = s && s.graded
          ? { ok: s.ok, text: s.hint }
          : { ok: null, text: newM === 100 || newM === 400 ? `Now at ${newM}× (${fmt(fw(newM))} mm field). Count the cells across and press Check.` : `Total is ${newM}× — switch to 100× or 400× for Round 2.` };
        this._paint();
        this._animateFieldZoom(oldM, newM);
        return;
      }
      this._paint();
      return;
    }

    if (act === 'check') this._doCheck();
  }

  _doCheck() {
    const inp = this.root?.querySelector?.('[data-field="rsize"]');
    if (inp) this._st.entry = inp.value;
    const m = this._total();
    const v = parseFloat(this._st.entry);
    if (!Number.isFinite(v) || v <= 0) {
      this._st.fb = { ok: false, text: 'Type a positive real size in µm, then press Check.' };
      this._paint();
      return;
    }

    if (this._st.round === 'r1') {
      this._grade('r1', v, m !== 300, m);
    } else if (this._st.round === 'r2') {
      const k = m === 100 ? 'r2a' : m === 400 ? 'r2b' : null;
      if (!k) {
        this._st.fb = { ok: false, text: `Total is ${m}×. Round 2 grades 100× and 400× — pick a pair that makes 100× or 400×.` };
        this._paint();
        return;
      }
      this._grade(k, v, false, m);
    } else {
      this._grade('r3', v, false, m);
    }

    const allGraded = SLOTS.every((k) => this._st.slots[k].graded);
    const allRight = SLOTS.every((k) => this._st.slots[k].ok);

    this._paint();

    if (allRight) {
      if (!this._celebrated) {
        this._celebrated = true;
        const rep = this.root?.querySelector?.('[data-rsz="reports"]');
        if (rep) burst(this.root, 20, rep);
      }
      finishGame(this);
    } else if (allGraded) {
      this.requestCheck?.();
    }
  }

  _grade(k, v, badTotal = false, curM = 300) {
    const key = KEYS[k];
    // CRITICAL: Round 1 fails whenever total magnification !== 300!
    const ok = !badTotal && Math.abs(v - key) / key <= TOL;
    const s = this._st.slots[k];
    s.graded = true;
    s.ok = ok;
    s.val = v;
    s.hint = ok
      ? `Recorded ${fmt(v)} µm for ${SLOT_LABELS[k]}.`
      : this._hint(k, v, badTotal, curM);
    this._st.fb = { ok, text: s.hint };
  }

  _hint(k, v, badTotal, curM) {
    if (k === 'r1') {
      if (badTotal) {
        return `Your lenses make ${curM}×, not 300×. Pick a pair whose product is 300×, then divide 3 mm by 300.`;
      }
      return 'Total is 300×. Divide 3 mm by 300 and convert mm to µm (× 1,000).';
    }
    if (k === 'r2a') {
      return 'Count the 8 cells edge to edge across the 1.6 mm field, divide 1.6 by 8, and convert to µm.';
    }
    if (k === 'r2b') {
      const usedOld = Math.abs(v - 800) / 800 <= 0.08 || Math.abs(v - 1600) / 1600 <= 0.08;
      return usedOld
        ? 'The field shrank to 0.4 mm at 400×. Divide 0.4 mm by the 2 cells across the circle, then convert to µm.'
        : 'Divide the current 0.4 mm field width by the 2 cells spanning the circle, then convert to µm.';
    }
    return 'Read the bar: 3 steps × 0.05 mm = 0.15 mm image; divide by 300× and convert to µm.';
  }

  _cancelZoom() {
    if (this._zoomFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._zoomFrame);
      this._zoomFrame = 0;
    }
  }

  _animateFieldZoom(oldM, newM) {
    this._cancelZoom();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function' || !oldM || !newM) return;
    const startScale = Math.max(0.35, Math.min(2.6, oldM / newM));
    const dur = 450;
    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._zoomFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const p = Math.min(1, (ts - t0) / dur);
      const s = startScale + (1 - startScale) * easeOutCubic(p);
      this._zoomScale = s;
      const grp = this.root.querySelector?.('[data-rsz="zoom-group"]');
      if (grp) grp.setAttribute('transform', `translate(120 92) scale(${s.toFixed(3)}) translate(-120 -92)`);
      if (p < 1) {
        this._zoomFrame = requestAnimationFrame(tick);
      } else {
        this._zoomFrame = 0;
        this._zoomScale = 1;
      }
    };
    this._zoomFrame = requestAnimationFrame(tick);
  }

  checkObjective() {
    if (!SLOTS.every((k) => this._st.slots[k].graded)) return null;
    const miss = SLOTS.find((k) => !this._st.slots[k].ok);
    if (miss) return { ok: false, hint: MISS_HINT[miss] };
    return { ok: true };
  }

  resetChallenge() {
    super.resetChallenge();
    this._cancelZoom();
    this._st = this._freshState();
    this._celebrated = false;
    this._paint();
  }

  testState() {
    const slots = {};
    for (const k of SLOTS) {
      const s = this._st.slots[k];
      slots[k] = { graded: s.graded, ok: s.ok };
    }
    return {
      round: this._st.round,
      total: this._total(),
      fieldMm: Number(fw(this._total()).toFixed(2)),
      entry: this._st.entry,
      slots,
      allGraded: SLOTS.every((k) => this._st.slots[k].graded),
      allRight: SLOTS.every((k) => this._st.slots[k].ok),
    };
  }

  _paint() {
    const grid = this.root?.querySelector?.('[data-rsz="grid"]');
    if (!grid) return;
    const st = this._st;
    const pair = this._pair();
    const m = this._total();
    const curRound = ROUNDS.find((r) => r.id === st.round) || ROUNDS[0];
    const svg = st.round === 'r1' ? this._svgR1() : st.round === 'r2' ? this._svgR2(m) : this._svgR3();
    const locked = st.round === 'r3';

    const tabsHtml = ROUNDS.map((r) => `<button type="button" class="tap btn rsz-tab" data-act="round" data-val="${r.id}" aria-pressed="${st.round === r.id ? 'true' : 'false'}">${r.tab}</button>`).join('');
    const eyeChips = EYES.map((v) => `<button type="button" class="tap btn rsz-chip" data-act="eye" data-val="${v}" aria-pressed="${pair.eye === v ? 'true' : 'false'}"${locked ? ' disabled' : ''}>${v}×</button>`).join('');
    const objChips = OBJS.map((v) => `<button type="button" class="tap btn rsz-chip" data-act="obj" data-val="${v}" aria-pressed="${pair.obj === v ? 'true' : 'false'}"${locked ? ' disabled' : ''}>${v}×</button>`).join('');

    const fbCls = st.fb.ok === true ? ' rsz-fb--ok' : st.fb.ok === false ? ' rsz-fb--bad' : '';

    grid.innerHTML = `<div class="rsz-left">
        <div class="rsz-card">
          <div class="rsz-svg-wrap">${svg}</div>
          ${this._rulerHtml(m)}
        </div>
        ${this._reportsHtml()}
      </div>
      <div class="rsz-right">
        <div class="rsz-tabs" role="tablist" aria-label="Rounds">${tabsHtml}</div>
        <div class="rsz-fact"><b>${esc(curRound.title)}</b><span>${esc(curRound.fact)}</span></div>
        <div class="rsz-pair-row">
          <p class="rsz-pair-lbl">Eyepiece</p>
          <div class="rsz-chips">${eyeChips}</div>
        </div>
        <div class="rsz-pair-row">
          <p class="rsz-pair-lbl">Objective</p>
          <div class="rsz-chips">${objChips}</div>
        </div>
        <div class="rsz-readout">
          <span>Total: ${pair.eye}× × ${pair.obj}× = <strong>${m}×</strong></span>
          <span>${st.round === 'r3' ? 'Scale bar mode' : `Field: ${fmt(fw(m))} mm`}</span>
        </div>
        <div class="rsz-entry">
          <label for="rsz-in">Real size (µm)</label>
          <input id="rsz-in" class="num rsz-input" type="number" step="any" inputmode="decimal"
            data-field="rsize" value="${esc(st.entry)}" aria-label="Real size in micrometres" />
          <button type="button" class="tap btn rsz-check" data-act="check">Check</button>
        </div>
        <div class="rsz-fb${fbCls}" aria-live="polite">${esc(st.fb.text)}</div>
      </div>`;
  }

  _rulerHtml(m) {
    if (this._st.round === 'r3') {
      return '<p class="rsz-rlabel">Field ruler off · use the scale bar above</p>';
    }
    const pct = Math.max(8, Math.min(100, (fw(m) / 1.6) * 100));
    return `<div class="rsz-ruler">
      <div class="rsz-track"><div class="rsz-track__bar" style="width:${pct.toFixed(1)}%"></div></div>
      <p class="rsz-rlabel">Field width: ${fmt(fw(m))} mm (160 ÷ ${m})</p>
    </div>`;
  }

  _reportsHtml() {
    return '<div class="rsz-reports" data-rsz="reports">' + SLOTS.map((k) => {
      const s = this._st.slots[k];
      const cls = s.graded ? (s.ok ? ' rsz-slot--ok' : ' rsz-slot--bad') : '';
      const mark = s.graded ? (s.ok ? '✓ ' : '✗ ') : '';
      const val = s.graded ? `${fmt(s.val)} µm` : '—';
      return `<div class="rsz-slot${cls}"><span class="rsz-slot__lbl">${mark}${SLOT_LABELS[k]}</span><span class="rsz-slot__val">${val}</span></div>`;
    }).join('') + '</div>';
  }

  _svgR1() {
    // Circle rim ends at x = 62 + 56 = 118; label pill starts at x = 122 (clear of circle rim).
    // Compact viewBox height (140) keeps "Image: 3 mm" >= 14 px on-screen at 390x844.
    const cx = 62;
    const cy = 72;
    const r = 56;
    return `<svg viewBox="0 0 244 140" role="img" aria-label="Round 1 microscope view: one cell whose image measures 3 mm">
      <circle cx="${cx}" cy="${cy}" r="${r + 2}" fill="var(--sim-bg-deep)"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--sim-series-1)" fill-opacity="0.14" stroke="var(--sim-stroke)" stroke-width="3"/>
      <circle cx="${cx}" cy="${cy}" r="13" fill="none" stroke="var(--sim-accent)" stroke-width="2" stroke-dasharray="4 3"/>
      <circle cx="${cx}" cy="${cy}" r="5" fill="var(--sim-series-2)" stroke="var(--sim-stroke)" stroke-width="1.5"/>
      <line x1="${cx + 10}" y1="${cy - 8}" x2="122" y2="30" stroke="var(--sim-accent)" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="122" y="13" width="118" height="34" rx="8" fill="var(--sim-bg-cell)" stroke="var(--sim-accent)" stroke-width="2"/>
      <text x="181" y="36" text-anchor="middle" font-size="16" font-weight="800" fill="var(--sim-label)">Image: 3 mm</text>
    </svg>`;
  }

  _svgR2(m) {
    // Exact contiguous cells across diameter D = 156 (r = 78, cx = 120, cy = 92):
    // 100× -> 1.6 mm / 0.2 mm = EXACTLY 8 contiguous cells edge-to-edge.
    // 400× -> 0.4 mm / 0.2 mm = EXACTLY 2 contiguous cells edge-to-edge.
    const cx = 120;
    const cy = 92;
    const R = 78;
    const D = 2 * R;
    const nExact = fw(m) / R2_CELL_MM; // 8 at 100×, 2 at 400×
    const cw = D / nExact;
    const ch = Math.min(54, Math.max(22, cw * 1.15));
    const rx = Math.max(3, Math.min(12, cw * 0.2));

    let bgRows = '';
    const countInt = Math.round(nExact);
    const isExactInt = Math.abs(nExact - countInt) < 1e-6;
    const startX = isExactInt ? cx - R : cx - (Math.ceil(nExact) / 2) * cw;
    const totalCols = isExactInt ? countInt : Math.ceil(nExact) + 2;
    const colStart = isExactInt ? 0 : -1;

    // Subtle tissue rows above and below the main counting row
    for (const rowOff of [-ch, ch]) {
      for (let i = colStart; i < totalCols; i++) {
        const x = startX + i * cw;
        bgRows += `<rect x="${x.toFixed(1)}" y="${(cy - ch / 2 + rowOff).toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="${rx.toFixed(1)}"
          fill="var(--sim-series-2)" fill-opacity="0.12" stroke="var(--sim-series-2)" stroke-opacity="0.35" stroke-width="1.3"/>`;
      }
    }

    // Highlighted equatorial counting row spanning edge-to-edge across the diameter
    let mainRow = '';
    for (let i = colStart; i < totalCols; i++) {
      const x = startX + i * cw;
      const nucR = Math.max(2.4, Math.min(8, cw * 0.16));
      mainRow += `<rect x="${x.toFixed(1)}" y="${(cy - ch / 2).toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" rx="${rx.toFixed(1)}"
        fill="var(--sim-series-2)" fill-opacity="0.34" stroke="var(--sim-series-2)" stroke-width="2"/>`
        + `<circle cx="${(x + cw * 0.5).toFixed(1)}" cy="${cy}" r="${nucR.toFixed(1)}" fill="var(--sim-series-4)" fill-opacity="0.65"/>`;
    }

    return `<svg viewBox="0 0 240 184" role="img" aria-label="Round 2 microscope field at ${m}× showing ${isExactInt ? countInt : fmt(nExact)} cells across the diameter">
      <defs><clipPath id="${this._id}-c2"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath></defs>
      <circle cx="${cx}" cy="${cy}" r="${R + 2}" fill="var(--sim-bg-deep)"/>
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="var(--sim-series-1)" fill-opacity="0.14"/>
      <g clip-path="url(#${this._id}-c2)">
        <g data-rsz="zoom-group">
          ${bgRows}
          ${mainRow}
        </g>
        <line x1="${cx - R}" y1="${cy + ch / 2 + 8}" x2="${cx + R}" y2="${cy + ch / 2 + 8}" stroke="var(--sim-accent)" stroke-width="2" stroke-dasharray="4 3" opacity="0.8"/>
      </g>
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--sim-stroke)" stroke-width="3"/>
    </svg>`;
  }

  _svgR3() {
    const cx = 120;
    const cy = 82;
    const R = 74;
    const x0 = 66;
    const stepW = 36;
    const w = R3_STEPS * stepW; // 108
    const yBar = 102;
    let ticks = '';
    for (let i = 0; i <= R3_STEPS; i++) {
      const tx = x0 + i * stepW;
      ticks += `<line x1="${tx}" y1="${yBar - 7}" x2="${tx}" y2="${yBar + 7}" stroke="var(--sim-label)" stroke-width="2.4" stroke-linecap="round"/>`;
    }
    return `<svg viewBox="0 0 240 164" role="img" aria-label="Round 3 microscope view: rod cell spanning 3 scale bar steps of 0.05 mm each">
      <circle cx="${cx}" cy="${cy}" r="${R + 2}" fill="var(--sim-bg-deep)"/>
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="var(--sim-series-1)" fill-opacity="0.14" stroke="var(--sim-stroke)" stroke-width="3"/>
      <rect x="${x0}" y="68" width="${w}" height="18" rx="9" fill="var(--sim-series-5)" fill-opacity="0.72" stroke="var(--sim-stroke)" stroke-width="2"/>
      <line x1="${x0}" y1="${yBar}" x2="${x0 + w}" y2="${yBar}" stroke="var(--sim-label)" stroke-width="2.6" stroke-linecap="round"/>
      ${ticks}
      <text x="${cx}" y="130" text-anchor="middle" font-size="17" font-weight="800" fill="var(--sim-label)">3 × 0.05 mm</text>
    </svg>`;
  }

  destroy() {
    this._cancelZoom();
    super.destroy();
  }
}
