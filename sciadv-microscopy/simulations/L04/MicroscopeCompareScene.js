// MicroscopeCompareScene.js - L04 blk-l04-s07 (right-pane compact 2-column paired table).
// Compares any 2 of Light / TEM / SEM with a Payments (5) / Optics (5) tab toggle so at most
// 5 compact rows show at once (WIDTH <= 430, desktop scale >= 0.98, min text 14 px).
// Preserves all book p.65-66 figures (5-10 um, 50-90 nm, Light 1,500x, SEM 1-10 nm) and
// explicitly notes general EM 0.2 nm (1,000x finer) vs best TEM 0.1 nm (2,000x finer).
// Beat switches NEVER wipe the learner's selected pair.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { esc } from 'simulations/base/SimUi.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // Beat 0: Payments (5) open, pair tabs + decisive rows
  [{ idx: 1, dwellMs: null }], // Beat 1: Optics (5) open + 0.4 s Resolution ratio pill highlight
  [{ idx: 2, dwellMs: null }], // Beat 2: Payments (5) open + 0.4 s live verdict bar highlight
];

const MACHINES = [
  { id: 0, short: 'Light', full: 'Light' },
  { id: 1, short: 'TEM', full: 'TEM' },
  { id: 2, short: 'SEM', full: 'SEM' },
];

const PAYMENT_ROWS = [
  { label: 'Living cells', cells: ['Yes', 'No', 'No'] },
  { label: 'Vacuum', cells: ['No', 'Yes', 'Yes'] },
  { label: 'Thickness', cells: ['5–10 µm / whole', '50–90 nm slice', 'Whole / surface'] },
  { label: 'Prep time', cells: ['Minutes', 'Hours–days', 'Hours'] },
  { label: 'Cost', cells: ['₹10k–50k', '₹50 lakh+', '₹20–50 lakh'] },
];

const OPTIC_ROWS = [
  { label: 'Beam', cells: ['Visible light', 'Electron beam', 'Scanned beam'] },
  { label: 'Lenses', cells: ['Glass', 'Electromagnets', 'Electromagnets'] },
  { label: 'Stain / coat', cells: ['Dyes', 'Metal salts', 'Gold–Pd coat'] },
  { label: 'Resolution', cells: ['0.2 µm', '0.1 nm (EM 0.2)', '1–10 nm'], isRes: true },
  { label: 'Magnification', cells: ['Up to 1,500×', 'Up to 50M×', 'Up to 2M×'] },
];

const VERDICTS = {
  '0-1': 'Light + TEM: EM 0.2 nm (1,000×) / TEM 0.1 nm (2,000×) finer — paid in life, vacuum, 50–90 nm prep & ₹50L+.',
  '1-2': 'TEM + SEM: 2D interior slice (50–90 nm) vs 3D coated surface; both dead in vacuum.',
  '0-2': 'Light + SEM: living & ₹10k–50k vs dead coated 3D surface in vacuum (₹20–50L).',
};

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (p) => 1 - (1 - p) ** 3;

const CSS = SIM_LOOK_DOM_CSS + `
.mcp {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 5px 7px;
  color: var(--sim-label);
  font-family: var(--sim-font);
  box-sizing: border-box;
}
.mcp * { box-sizing: border-box; }
.mcp-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  flex-wrap: wrap;
}
.mcp-group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.mcp-btn {
  appearance: none;
  min-height: 44px;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  color: var(--sim-label);
  font: 700 14px/1.1 var(--sim-font);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
}
.mcp-btn:focus-visible,
.mcp-tab:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.mcp-btn[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 22%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1.5px var(--sim-accent);
}
.mcp-tabs {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.mcp-tab {
  appearance: none;
  min-height: 44px;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font: 800 14px/1.1 var(--sim-font);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
}
.mcp-tab[aria-selected="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 18%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1.5px var(--sim-accent);
}
.sim-dom-root--portrait .mcp-top {
  flex-direction: column;
  align-items: stretch;
}
.sim-dom-root--portrait .mcp-group,
.sim-dom-root--portrait .mcp-tabs {
  display: grid;
  width: 100%;
}
.sim-dom-root--portrait .mcp-group {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.sim-dom-root--portrait .mcp-tabs {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.mcp-card {
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface);
  overflow: hidden;
}
.mcp-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}
.mcp-table th,
.mcp-table td {
  padding: 4px 6px;
  font-size: 14px;
  line-height: 1.15;
  text-align: left;
  border-bottom: 1px solid color-mix(in oklab, var(--sim-stroke) 45%, transparent);
  color: var(--sim-label);
  word-wrap: break-word;
}
.mcp-table thead th {
  font-weight: 800;
  background: var(--sim-bg-cell);
  border-bottom: 1.5px solid var(--sim-stroke);
}
.mcp-table tbody tr:last-child th,
.mcp-table tbody tr:last-child td {
  border-bottom: none;
}
.mcp-table tbody th {
  width: 32%;
  font-weight: 700;
  color: var(--sim-label-muted);
}
.mcp-table tbody td {
  width: 34%;
  font-weight: 700;
}
.mcp-table tbody tr.mcp-diff th,
.mcp-table tbody tr.mcp-diff td {
  background: color-mix(in oklab, var(--sim-series-3) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.mcp-table tbody tr.mcp-res-lit th,
.mcp-table tbody tr.mcp-res-lit td {
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.mcp-ratio {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 4px 7px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--sim-label);
}
.mcp-verdict {
  margin: 0;
  padding: 5px 7px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--sim-label);
  transition: border-color 0.4s ease, background-color 0.4s ease, box-shadow 0.4s ease;
}
.mcp-verdict--lit {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
  box-shadow: 0 0 0 1.5px var(--sim-accent);
}
.mcp-sweep {
  height: 3px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-accent);
  width: 100%;
  transform-origin: left center;
}
@media (prefers-reduced-motion: reduce) {
  .mcp-btn, .mcp-tab, .mcp-verdict { transition: none; }
}
`;

export class MicroscopeCompareScene extends DomSimulation {
  static WIDTH = 420;
  static HEIGHT = 376;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 530;
  static FIT = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'Compact paired comparison table for Light microscope, TEM, and SEM across five Payment rows and five Optics rows, with a live trade-off verdict bar.';

  async setup() {
    await super.setup();
    this._pair = [0, 1];
    this._tab = 'payments'; // 'payments' | 'optics'
    this._animFrame = 0;

    this.render({
      css: CSS,
      html: '<div class="mcp" data-mcp="root"></div>',
    });
    applyToneInks(this.root);

    this.root.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-act]');
      if (!btn) return;
      const act = btn.dataset.act;
      const val = btn.dataset.val;
      if (act === 'pick') {
        const n = Number(val);
        if (!Number.isInteger(n) || n < 0 || n > 2 || this._pair.includes(n)) return;
        this._pair = [this._pair[1], n];
        this._paint();
        this._runSweep(400);
      } else if (act === 'tab' && (val === 'payments' || val === 'optics')) {
        if (this._tab === val) return;
        this._tab = val;
        this._paint();
        this._runSweep(400);
      }
    });

    this.onStep(this.stepIndex ?? 0);
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  onStep(stepIdx) {
    // NEVER wipe this._pair on beat switch! Switch tab to match the beat's story.
    this._tab = stepIdx === 1 ? 'optics' : 'payments';
    this._paint();
    this._runSweep(400);
  }

  _sortedPair() {
    const [a, b] = this._pair;
    return a < b ? [a, b] : [b, a];
  }

  _litPaymentCount() {
    const [lo, hi] = this._sortedPair();
    return PAYMENT_ROWS.filter((r) => r.cells[lo] !== r.cells[hi]).length;
  }

  _paint() {
    const host = this.root?.querySelector?.('[data-mcp="root"]');
    if (!host) return;
    const [lo, hi] = this._sortedPair();
    const key = `${lo}-${hi}`;
    const isPay = this._tab === 'payments';
    const rows = isPay ? PAYMENT_ROWS : OPTIC_ROWS;
    const curStep = this.stepIndex ?? 0;

    const pairBtns = MACHINES.map((m) => {
      const pressed = this._pair.includes(m.id);
      return `<button type="button" class="mcp-btn" data-act="pick" data-val="${m.id}" aria-pressed="${pressed ? 'true' : 'false'}">${esc(m.short)}</button>`;
    }).join('');

    const rowsHtml = rows.map((r) => {
      const cA = r.cells[lo];
      const cB = r.cells[hi];
      const diff = isPay && cA !== cB;
      const resLit = !isPay && r.isRes && curStep === 1;
      const cls = resLit ? ' class="mcp-res-lit"' : (diff ? ' class="mcp-diff"' : '');
      return `<tr${cls}><th>${esc(r.label)}</th><td>${esc(cA)}</td><td>${esc(cB)}</td></tr>`;
    }).join('');

    const payTabNarr = isPay ? '' : ' data-narr="decisive-rows"';
    const optTabNarr = !isPay ? '' : ' data-narr="optical-rows"';
    const cardNarr = isPay ? ' data-narr="decisive-rows"' : ' data-narr="optical-rows"';

    const ratioHtml = !isPay
      ? `<div class="mcp-ratio" data-mcp="ratio">EM 0.2 nm (1,000×) · TEM 0.1 nm (2,000×)</div>`
      : '';

    const verdictCls = curStep === 2 ? 'mcp-verdict mcp-verdict--lit' : 'mcp-verdict';

    host.innerHTML = `<div class="mcp-top">
        <div class="mcp-group" data-narr="pair-tabs" role="group" aria-label="Pick two microscopes">${pairBtns}</div>
        <div class="mcp-tabs" role="tablist" aria-label="Row category">
          <button type="button" role="tab" class="mcp-tab" data-act="tab" data-val="payments" aria-selected="${isPay ? 'true' : 'false'}"${payTabNarr}>Payments (5)</button>
          <button type="button" role="tab" class="mcp-tab" data-act="tab" data-val="optics" aria-selected="${!isPay ? 'true' : 'false'}"${optTabNarr}>Optics (5)</button>
        </div>
      </div>
      <div class="mcp-card"${cardNarr}>
        <table class="mcp-table" aria-label="${esc(MACHINES[lo].full)} versus ${esc(MACHINES[hi].full)}">
          <thead><tr><th>Feature</th><th>${esc(MACHINES[lo].short)}</th><th>${esc(MACHINES[hi].short)}</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
      ${ratioHtml}
      <div class="mcp-sweep" data-mcp="sweep" aria-hidden="true"></div>
      <p class="${verdictCls}" data-narr="verdict-bar" aria-live="polite">${esc(VERDICTS[key])}</p>`;

    this.refit?.();
  }

  _cancelSweep() {
    if (this._animFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = 0;
    }
  }

  _runSweep(durMs) {
    this._cancelSweep();
    if (!this.root || reducedMotion() || typeof requestAnimationFrame !== 'function') return;
    const bar = this.root.querySelector('[data-mcp="sweep"]');
    if (!bar) return;

    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const p = Math.min(1, (ts - t0) / durMs);
      const u = easeOutCubic(p);
      bar.style.transform = `scaleX(${(0.08 + 0.92 * u).toFixed(3)})`;
      bar.style.opacity = (0.35 + 0.65 * Math.sin(p * Math.PI * 0.5)).toFixed(2);
      if (p < 1) {
        this._animFrame = requestAnimationFrame(tick);
      } else {
        bar.style.transform = 'scaleX(1)';
        bar.style.opacity = '1';
        this._animFrame = 0;
      }
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  testState() {
    const [lo, hi] = this._sortedPair();
    return {
      step: this.stepIndex,
      pair: `${lo}-${hi}`,
      tab: this._tab,
      litPayments: this._litPaymentCount(),
    };
  }

  destroy() {
    this._cancelSweep();
    super.destroy();
  }
}
