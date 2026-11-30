// EquityBoardScene.js - L07 blk-l07-s04 (3 beats):
// Compact split-pane DOM equity board (WIDTH=520, FIT=true) tracking four biotech
// bills (Lab R&D, Patent & Seed, Community Plant, Clinic Access with exact "top 1%"
// reach) plus a woven seed-saving toggle that smoothly animates paired Farmer cost
// and Company R&D return bars fairly for both sides.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { esc } from 'simulations/base/SimUi.js';
import { applyToneInks } from 'simulations/base/kit/SimLookDom.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // B0: spotlight top row (Lab R&D + Patent & Seed)
  [{ idx: 1, dwellMs: null }], // B1: spotlight woven seed-saving toggle + paired bars
  [{ idx: 2, dwellMs: null }], // B2: spotlight bottom row (Community Plant + Clinic Access)
];

const STATIONS = [
  {
    id: 'rd',
    narr: 'rd-station',
    row: 'top',
    title: 'Lab R&D',
    badge: 'High R&D cost',
    tone: 'series2',
    sub: 'Years of trials',
    note: 'Lab R&D: Years of research take heavy upfront funding.',
  },
  {
    id: 'patent',
    narr: 'patent-station',
    row: 'top',
    title: 'Patent & Seed',
    badgeOff: 'Saving barred',
    badgeOn: 'Saving allowed',
    subOff: 'Buy seed yearly',
    subOn: 'Keep harvest seed',
    noteOff: 'Patent: Recovers R&D cost, yet bars yearly seed saving.',
    noteOn: 'Seed saving: Cuts farm cost while lowering firm re-sales.',
  },
  {
    id: 'biopiracy',
    narr: 'biopiracy-station',
    row: 'bot',
    title: 'Community Plant',
    badge: 'Biopiracy',
    tone: 'warn',
    sub: 'No fair share paid',
    note: 'Biopiracy: Native plant commercialised with no fair share.',
  },
  {
    id: 'access',
    narr: 'access-station',
    row: 'bot',
    title: 'Clinic Access',
    badge: 'Reaches top 1%',
    tone: 'bad',
    sub: 'Priced past most',
    note: 'Health access: High prices limit new drugs to the top 1%.',
  },
];

const BEAT_NOTES = [
  'Patents recover R&D cost, yet draw a money line on access.',
  'Flip the switch: farm cost and R&D return move together.',
  'Biopiracy and top 1% access add two wider equity bills.',
];

function stationIconSvg(id) {
  if (id === 'rd') {
    return `<svg class="eq-ico" viewBox="0 0 36 32" width="28" height="24" aria-hidden="true">`
      + `<path d="M13 5h10M15 5v7l-6 11a3 3 0 0 0 2.6 4.5h12.8A3 3 0 0 0 27 23l-6-11V5" fill="var(--sim-bg-cell)" stroke="var(--sim-stroke)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />`
      + `<path d="M11 20h14l2 3.5a2 2 0 0 1-1.7 3H10.7a2 2 0 0 1-1.7-3z" fill="var(--sim-series-2)" />`
      + `<circle cx="16" cy="23" r="1.6" fill="var(--sim-bg-surface)" />`
      + `<circle cx="20.5" cy="21.5" r="1.2" fill="var(--sim-bg-surface)" />`
      + `</svg>`;
  }
  if (id === 'patent') {
    return `<svg class="eq-ico" viewBox="0 0 36 32" width="28" height="24" aria-hidden="true">`
      + `<ellipse cx="14" cy="18" rx="7" ry="9" fill="var(--sim-good)" stroke="var(--sim-stroke)" stroke-width="2" />`
      + `<path d="M14 11v14" stroke="var(--sim-bg-surface)" stroke-width="1.6" stroke-linecap="round" />`
      + `<rect class="eq-ico-lock-off" x="20" y="13" width="12" height="11" rx="2.5" fill="var(--sim-warning)" stroke="var(--sim-stroke)" stroke-width="1.8" />`
      + `<path class="eq-ico-lock-off" d="M23 13v-3a3 3 0 0 1 6 0v3" fill="none" stroke="var(--sim-stroke)" stroke-width="1.8" stroke-linecap="round" />`
      + `<circle class="eq-ico-lock-on" cx="26" cy="18" r="6" fill="var(--sim-good)" stroke="var(--sim-stroke)" stroke-width="1.8" />`
      + `<path class="eq-ico-lock-on" d="M23.5 18l1.8 1.8 3.4-3.6" fill="none" stroke="var(--sim-ink-on-good, var(--sim-bg-deep))" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`
      + `</svg>`;
  }
  if (id === 'biopiracy') {
    return `<svg class="eq-ico" viewBox="0 0 36 32" width="28" height="24" aria-hidden="true">`
      + `<path d="M12 27V14" stroke="var(--sim-good)" stroke-width="2.4" stroke-linecap="round" />`
      + `<path d="M12 20c-6-1-7-6-7-9 5 1 7 4 7 9zM12 17c5-1 7-5 7-8-4 1-7 4-7 8z" fill="var(--sim-good)" stroke="var(--sim-stroke)" stroke-width="1.6" stroke-linejoin="round" />`
      + `<rect x="23" y="9" width="8" height="15" rx="2.5" fill="var(--sim-warning)" stroke="var(--sim-stroke)" stroke-width="1.8" />`
      + `<path d="M20 15h4m-2-2 2 2-2 2" fill="none" stroke="var(--sim-stroke)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />`
      + `</svg>`;
  }
  return `<svg class="eq-ico" viewBox="0 0 36 32" width="28" height="24" aria-hidden="true">`
    + `<rect x="7" y="10" width="11" height="16" rx="2.5" fill="var(--sim-series-5)" stroke="var(--sim-stroke)" stroke-width="1.8" />`
    + `<rect x="9" y="6" width="7" height="4" rx="1.5" fill="var(--sim-bg-cell)" stroke="var(--sim-stroke)" stroke-width="1.6" />`
    + `<path d="M12.5 15v6M9.5 18h6" stroke="var(--sim-ink-on-5, var(--sim-bg-deep))" stroke-width="2" stroke-linecap="round" />`
    + `<rect x="21" y="12" width="11" height="14" rx="2" fill="var(--sim-bg-cell)" stroke="var(--sim-stroke)" stroke-width="1.6" />`
    + `<rect x="22.5" y="13.5" width="8" height="3" rx="1" fill="var(--sim-bad)" />`
    + `</svg>`;
}

const CSS = `
.eq-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: var(--sim-label);
  font-family: var(--sim-font);
}
.eq-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.eq-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 3px;
  min-height: 44px;
  width: 100%;
  padding: 6px 9px;
  border-radius: var(--sim-radius-md);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: var(--sim-bg-surface);
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-stroke) 22%, transparent);
  color: var(--sim-label);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: opacity 0.25s ease, border-color 0.25s ease, background 0.25s ease, box-shadow 0.25s ease;
}
.eq-card:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.eq-card--lit {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 10%, var(--sim-bg-surface));
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 32%, transparent);
}
.eq-card--dim {
  opacity: 0.56;
}
.eq-card[aria-pressed="true"] {
  opacity: 1;
  border-color: var(--sim-accent);
  box-shadow: 0 0 0 2px color-mix(in oklab, var(--sim-accent) 35%, transparent), 0 3px 0 color-mix(in oklab, var(--sim-accent) 35%, transparent);
}
.eq-head {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
}
.eq-ico {
  flex: 0 0 auto;
  display: block;
}
.eq-title {
  margin: 0;
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 15px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}
.eq-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill, 999px);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.18;
}
.eq-badge--series2 {
  background: var(--sim-series-2);
  color: var(--sim-ink-on-2, var(--sim-bg-deep));
}
.eq-badge--warn {
  background: var(--sim-warning);
  color: var(--sim-ink-on-warning, var(--sim-bg-deep));
}
.eq-badge--bad {
  background: var(--sim-bad);
  color: var(--sim-ink-on-bad, var(--sim-bg-deep));
}
.eq-badge--good {
  background: var(--sim-good);
  color: var(--sim-ink-on-good, var(--sim-bg-deep));
}
.eq-sub {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label-muted);
  line-height: 1.18;
}
.eq-access-strip {
  width: 100%;
  height: 7px;
  border-radius: var(--sim-radius-pill, 999px);
  background: var(--sim-bg-cell);
  border: 1px solid color-mix(in oklab, var(--sim-stroke) 40%, transparent);
  overflow: hidden;
  margin-top: 1px;
}
.eq-access-sliver {
  display: block;
  width: 8%;
  height: 100%;
  background: var(--sim-bad);
}

.eq-ico-lock-on { display: none; }
.sim-ui[data-saving="on"] .eq-ico-lock-off { display: none; }
.sim-ui[data-saving="on"] .eq-ico-lock-on { display: inline; }
.eq-pat-on { display: none; }
.sim-ui[data-saving="on"] .eq-pat-off { display: none; }
.sim-ui[data-saving="on"] .eq-pat-on { display: inline-block; }

.eq-panel {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 7px 9px;
  border-radius: var(--sim-radius-md);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: var(--sim-bg-surface);
  transition: opacity 0.25s ease, border-color 0.25s ease, background 0.25s ease;
}
.eq-panel--lit {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 9%, var(--sim-bg-surface));
}
.eq-panel--dim {
  opacity: 0.68;
}

.eq-toggle {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 6px;
}
.eq-opt {
  min-height: 44px;
  padding: 5px 8px;
  border-radius: var(--sim-radius-sm);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font: inherit;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  cursor: pointer;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}
.eq-opt:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.eq-opt[aria-pressed="true"] {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}

.eq-bars {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.eq-bar-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.eq-bar-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  font-size: 14px;
  line-height: 1.15;
}
.eq-bar-name {
  font-weight: 800;
  color: var(--sim-label);
}
.eq-bar-val {
  font-weight: 700;
  color: var(--sim-label-muted);
}
.eq-track {
  width: 100%;
  height: 12px;
  border-radius: var(--sim-radius-pill, 999px);
  background: var(--sim-bg-cell);
  border: 1.5px solid color-mix(in oklab, var(--sim-stroke) 40%, transparent);
  overflow: hidden;
}
.eq-fill {
  display: block;
  height: 100%;
  border-radius: var(--sim-radius-pill, 999px);
  transition: width 0.45s cubic-bezier(0.22, 1, 0.36, 1), background 0.3s ease;
}
.eq-fill--farmer {
  width: 84%;
  background: var(--sim-warning);
}
.eq-fill--company {
  width: 86%;
  background: var(--sim-series-2);
}
.sim-ui[data-saving="on"] .eq-fill--farmer {
  width: 34%;
  background: var(--sim-good);
}
.sim-ui[data-saving="on"] .eq-fill--company {
  width: 52%;
  background: var(--sim-series-2);
}

.eq-note {
  margin: 0;
  padding: 5px 9px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid color-mix(in oklab, var(--sim-stroke) 40%, transparent);
  background: color-mix(in oklab, var(--sim-bg-cell) 55%, var(--sim-bg-surface));
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 600;
  line-height: 1.24;
}

.sim-dom-root--portrait .eq-wrap { gap: 4px; }
.sim-dom-root--portrait .eq-grid { gap: 4px; }
.sim-dom-root--portrait .eq-card { padding: 3px 6px; gap: 2px; min-height: 50px; }
.sim-dom-root--portrait .eq-head { gap: 4px; }
.sim-dom-root--portrait .eq-ico { width: 18px; height: 16px; }
.sim-dom-root--portrait .eq-title { font-size: 14px; line-height: 1.08; white-space: nowrap; }
.sim-dom-root--portrait .eq-badge { padding: 1px 6px; font-size: 14px; line-height: 1.08; white-space: nowrap; }
.sim-dom-root--portrait .eq-sub { display: none; }
.sim-dom-root--portrait .eq-access-strip { height: 4px; margin-top: 0; }
.sim-dom-root--portrait .eq-panel { padding: 4px 6px; gap: 4px; }
.sim-dom-root--portrait .eq-toggle { gap: 4px; }
.sim-dom-root--portrait .eq-opt { min-height: 50px; padding: 2px 5px; font-size: 14px; }
.sim-dom-root--portrait .eq-bars { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; }
.sim-dom-root--portrait .eq-bar-row { gap: 2px; }
.sim-dom-root--portrait .eq-bar-head { flex-direction: column; align-items: flex-start; gap: 0; font-size: 14px; line-height: 1.08; }
.sim-dom-root--portrait .eq-bar-val { font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
.sim-dom-root--portrait .eq-track { height: 7px; }
.sim-dom-root--portrait .eq-note { padding: 3px 6px; font-size: 14px; line-height: 1.12; }
`;

function stationCardHtml(st) {
  const isPatent = st.id === 'patent';
  const bodyHtml = isPatent
    ? `<span class="eq-badge eq-badge--warn eq-pat-off">${esc(st.badgeOff)}</span>`
      + `<span class="eq-badge eq-badge--good eq-pat-on">${esc(st.badgeOn)}</span>`
      + `<p class="eq-sub eq-pat-off">${esc(st.subOff)}</p>`
      + `<p class="eq-sub eq-pat-on">${esc(st.subOn)}</p>`
    : `<span class="eq-badge eq-badge--${st.tone}">${esc(st.badge)}</span>`
      + `<p class="eq-sub">${esc(st.sub)}</p>`
      + (st.id === 'access' ? `<div class="eq-access-strip" aria-hidden="true"><span class="eq-access-sliver"></span></div>` : '');

  return `<button type="button" class="eq-card" data-st="${st.id}" data-row="${st.row}" data-narr="${st.narr}" aria-pressed="false">`
    + `<div class="eq-head">${stationIconSvg(st.id)}<span class="eq-title">${esc(st.title)}</span></div>`
    + bodyHtml
    + `</button>`;
}

export class EquityBoardScene extends withBeats(DomSimulation) {
  static FIT = true;
  static WIDTH = 520;
  static HEIGHT = 396;
  static PORTRAIT_WIDTH = 392;
  static PORTRAIT_HEIGHT = 304;
  static CONTINUOUS = false;
  static SETTING = 'none';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 3: BEAT_STEP_MAP };
  static CONTROLS = [];
  static ARIA_LABEL = 'Four biotechnology equity stations (Lab R&D, Patent and Seed, Community Plant, Clinic Access showing top 1% reach) with a seed-saving toggle moving Farmer cost and Company R&D return bars together.';

  constructor(container, config) {
    super(container, config);
    this._stepIdx = 0;
    this._saving = 'off';
    this._selectedStation = '';
    this._els = null;
    this._onClick = null;
  }

  async setup() {
    await super.setup();
    this.render({
      css: CSS,
      html: `<div class="eq-wrap">
        <div class="eq-grid" role="group" aria-label="Four equity stations">
          ${STATIONS.map(stationCardHtml).join('')}
        </div>
        <div class="eq-panel" id="eq-panel">
          <div class="eq-toggle" data-narr="seed-toggle" role="group" aria-label="Seed saving rule">
            <button type="button" class="eq-opt" data-save="off" aria-pressed="true">No seed saving</button>
            <button type="button" class="eq-opt" data-save="on" aria-pressed="false">Allow seed saving</button>
          </div>
          <div class="eq-bars" data-narr="balance-bars" aria-label="Farmer cost and Company R&D return">
            <div class="eq-bar-row">
              <div class="eq-bar-head">
                <span class="eq-bar-name">Farmer cost</span>
                <span class="eq-bar-val" id="eq-farmer-val">High (buy yearly)</span>
              </div>
              <div class="eq-track"><span class="eq-fill eq-fill--farmer"></span></div>
            </div>
            <div class="eq-bar-row">
              <div class="eq-bar-head">
                <span class="eq-bar-name">Company R&amp;D</span>
                <span class="eq-bar-val" id="eq-company-val">Full return</span>
              </div>
              <div class="eq-track"><span class="eq-fill eq-fill--company"></span></div>
            </div>
          </div>
        </div>
        <p class="eq-note" id="eq-note" aria-live="polite"></p>
      </div>`,
    });

    applyToneInks(this.root);

    this._els = {
      cards: Array.from(this.root.querySelectorAll('.eq-card')),
      opts: Array.from(this.root.querySelectorAll('.eq-opt')),
      panel: this.root.querySelector('#eq-panel'),
      farmerVal: this.root.querySelector('#eq-farmer-val'),
      companyVal: this.root.querySelector('#eq-company-val'),
      note: this.root.querySelector('#eq-note'),
    };

    this._onClick = (ev) => {
      const optBtn = ev.target?.closest?.('.eq-opt');
      if (optBtn) {
        const nextVal = optBtn.dataset.save === 'on' ? 'on' : 'off';
        if (this._saving !== nextVal) {
          this._saving = nextVal;
          this.animateFor(550);
          this._paint();
        }
        return;
      }
      const cardBtn = ev.target?.closest?.('.eq-card');
      if (cardBtn) {
        const stId = cardBtn.dataset.st || '';
        this._selectedStation = this._selectedStation === stId ? '' : stId;
        this._paint();
      }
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
    this._selectedStation = '';
    this._saving = 'off';
    this._paint();
  }

  _paint() {
    if (!this.root) return;
    const s = this._stepIdx;
    const savingOn = this._saving === 'on';
    this.root.dataset.saving = this._saving;
    this.root.dataset.selected = this._selectedStation;

    if (!this._els) return;

    for (const card of this._els.cards) {
      const row = card.dataset.row;
      const isSelected = card.dataset.st === this._selectedStation;
      const isLit = (s === 0 && row === 'top') || (s === 2 && row === 'bot');
      const isDim = !isSelected && ((s === 0 && row === 'bot') || (s === 1) || (s === 2 && row === 'top'));
      card.classList.toggle('eq-card--lit', isLit);
      card.classList.toggle('eq-card--dim', isDim);
      card.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    }

    if (this._els.panel) {
      this._els.panel.classList.toggle('eq-panel--lit', s === 1);
      this._els.panel.classList.toggle('eq-panel--dim', s !== 1 && !this._selectedStation);
    }

    for (const opt of this._els.opts) {
      const pressed = opt.dataset.save === this._saving;
      opt.setAttribute('aria-pressed', pressed ? 'true' : 'false');
    }

    if (this._els.farmerVal) {
      this._els.farmerVal.textContent = savingOn ? 'Lower (save seed)' : 'High (buy yearly)';
    }
    if (this._els.companyVal) {
      this._els.companyVal.textContent = savingOn ? 'Lower return' : 'Full return';
    }

    if (this._els.note) {
      const picked = STATIONS.find((st) => st.id === this._selectedStation);
      if (picked) {
        this._els.note.textContent = picked.id === 'patent'
          ? (savingOn ? picked.noteOn : picked.noteOff)
          : picked.note;
      } else {
        this._els.note.textContent = BEAT_NOTES[s] || BEAT_NOTES[0];
      }
    }
  }

  testState() {
    return {
      step: this._stepIdx,
      saving: this._saving,
      selected: this._selectedStation,
      farmerBar: this._saving === 'on' ? 34 : 84,
      companyBar: this._saving === 'on' ? 52 : 86,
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
