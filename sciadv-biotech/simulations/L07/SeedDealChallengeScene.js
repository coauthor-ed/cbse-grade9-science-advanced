// SeedDealChallengeScene.js - L07 mini-game@1 (blk-l07-game):
// Compact 2-row seed-deal negotiation dashboard (1140x292 desktop, 340x368 portrait, mascot: false).
// Balances three parties (Farmer affordability, Company R&D recovery, Community fair share) across
// four live controls (Seed price, Royalty, Community share, Seed saving toggle). Starts unbalanced;
// wide fair winning band works in both seed-saving states, with clear per-party near-miss reasons.
import { GameBoard, mountGame, onTap, finishGame } from 'simulations/base/kit/GameFrame.js';
import { esc } from 'simulations/base/SimUi.js';
import { fmtINR } from 'simulations/base/kit/SimText.js';
import { iconSvg } from 'simulations/base/kit/SimIcons.js';
import { burst, emitSolved } from 'simulations/base/kit/SimFind.js';

const FARMER_INCOME = 2000;
const FARMER_LIMIT = 1000;
const RECOVERY_TARGET = 500;
const COMMUNITY_TARGET = 100;

const INITIAL_TERMS = Object.freeze({
  price: 750,
  royalty: 350,
  share: 0,
  save: false,
});

const METERS = {
  farmer: { max: FARMER_INCOME, threshold: FARMER_LIMIT, lowIsPass: true },
  company: { max: 1400, threshold: RECOVERY_TARGET, lowIsPass: false },
  community: { max: 300, threshold: COMMUNITY_TARGET, lowIsPass: false },
};

const PARTIES = [
  {
    key: 'farmer',
    name: 'Farmer',
    icon: 'seed',
    tone: 2,
    target: `\u2264 ${fmtINR(FARMER_LIMIT)}`,
    okText: 'Affordable sowing',
    failText: 'Cost exceeds seasonal budget',
  },
  {
    key: 'company',
    name: 'Company',
    icon: 'test-tube',
    tone: 4,
    target: `\u2265 ${fmtINR(RECOVERY_TARGET)}`,
    okText: 'R&D costs recovered',
    failText: 'Too low to fund research',
  },
  {
    key: 'community',
    name: 'Community',
    icon: 'flower',
    tone: 6,
    target: `\u2265 ${fmtINR(COMMUNITY_TARGET)}`,
    okText: 'Fair native-plant share',
    failText: 'Community receives too little',
  },
];

const SLIDERS = [
  { key: 'price', label: 'Seed price', min: 200, max: 800, step: 50 },
  { key: 'royalty', label: 'Royalty', min: 0, max: 600, step: 50 },
  { key: 'share', label: 'Community share', min: 0, max: 300, step: 50 },
];

function partyCardHtml(party) {
  const meter = METERS[party.key];
  const thPct = (meter.threshold / meter.max) * 100;
  const zoneLeft = meter.lowIsPass ? 0 : thPct;
  const zoneWidth = meter.lowIsPass ? thPct : 100 - thPct;
  return `<article class="sd-party" data-sd-party="${party.key}">
    <div class="sd-phead">
      <span class="sd-pico" aria-hidden="true">${iconSvg(party.icon, party.tone)}</span>
      <h3 class="sd-pname">${esc(party.name)}</h3>
      <span class="sd-badge" data-sd-badge="${party.key}">Rejects</span>
    </div>
    <div class="sd-pread">
      <b class="sd-pval" data-sd-val="${party.key}"></b>
      <span class="sd-ptarget">Pass ${esc(party.target)}</span>
    </div>
    <div class="sd-track" role="img" aria-label="${esc(party.name)} meter, pass ${esc(party.target)}">
      <span class="sd-zone" style="left:${zoneLeft.toFixed(1)}%;width:${zoneWidth.toFixed(1)}%"></span>
      <span class="sd-thresh" style="left:${thPct.toFixed(1)}%"></span>
      <span class="sd-marker" data-sd-marker="${party.key}"></span>
    </div>
    <p class="sd-preason" data-sd-reason="${party.key}"></p>
  </article>`;
}

function sliderCellHtml(spec, val) {
  return `<div class="sd-ctrl">
    <div class="sd-chead">
      <label class="sd-clabel" for="sd-${spec.key}">${esc(spec.label)}</label>
      <output class="sd-cval" id="sd-${spec.key}-val" for="sd-${spec.key}">${esc(fmtINR(val))}</output>
    </div>
    <input class="sd-range" id="sd-${spec.key}" data-sd-input="${spec.key}" type="range" min="${spec.min}" max="${spec.max}" step="${spec.step}" value="${val}" aria-label="${esc(spec.label)} in rupees per season">
  </div>`;
}

const CSS = `
.sd { gap: 6px; padding: 6px 10px; }
.sd .gm-head { display: none; }

.sd-parties {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
}
.sd-party {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 5px 9px;
  border-radius: var(--sim-radius-md, 12px);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 52%, transparent);
  background: var(--sim-bg-surface);
  transition: border-color 0.2s ease, background 0.2s ease;
}
.sd-party[data-ok="true"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 10%, var(--sim-bg-surface));
}
.sd-party[data-ok="false"] {
  border-color: color-mix(in oklab, var(--sim-bad) 72%, var(--sim-stroke));
}
.sd-phead {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.sd-pico { flex: 0 0 auto; display: flex; align-items: center; }
.sd-pico svg { width: 20px; height: 20px; display: block; }
.sd-pname {
  margin: 0;
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 16px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}
.sd-badge {
  margin-left: auto;
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill, 999px);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  white-space: nowrap;
  background: var(--sim-bad);
  color: var(--sim-ink-on-bad, var(--sim-bg-deep));
}
.sd-party[data-ok="true"] .sd-badge {
  background: var(--sim-good);
  color: var(--sim-ink-on-good, var(--sim-bg-deep));
}
.sd-pread {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
}
.sd-pval {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 18px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
.sd-ptarget {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
  white-space: nowrap;
}
.sd-track {
  position: relative;
  height: 10px;
  border-radius: var(--sim-radius-pill, 999px);
  background: var(--sim-bg-cell);
  border: 1px solid color-mix(in oklab, var(--sim-stroke) 45%, transparent);
  overflow: hidden;
}
.sd-zone {
  position: absolute;
  top: 0;
  bottom: 0;
  background: color-mix(in oklab, var(--sim-good) 28%, var(--sim-bg-cell));
}
.sd-thresh {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--sim-label);
}
.sd-marker {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 6px;
  margin-left: -3px;
  border-radius: var(--sim-radius-pill, 999px);
  background: var(--sim-bad);
  transition: left 0.16s ease, background 0.16s ease;
}
.sd-party[data-ok="true"] .sd-marker {
  background: var(--sim-good);
}
.sd-preason {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--sim-label-muted);
  line-height: 1.18;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.sd-controls {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.sd-ctrl {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  padding: 4px 9px;
  border-radius: var(--sim-radius-md, 12px);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  min-width: 0;
}
.sd-chead {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}
.sd-clabel {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}
.sd-cval {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 15px;
  font-weight: 800;
  color: var(--sim-accent);
  font-variant-numeric: tabular-nums;
}
.sd-range {
  width: 100%;
  height: 22px;
  margin: 0;
  accent-color: var(--sim-accent);
  cursor: pointer;
}
.sd-save-ctrl {
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.sd-save-group {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
  flex: 1 1 auto;
  max-width: 290px;
}
.sd .sd-tog {
  min-height: 44px;
  padding: 4px 8px;
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  white-space: nowrap;
}
.sd .sd-tog[aria-pressed="true"] {
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  border-color: color-mix(in oklab, var(--sim-accent) 68%, var(--sim-label));
}

.sd-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 5px 9px;
  border-radius: var(--sim-radius-md, 12px);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  min-height: 50px;
}
.sd-bar[data-state="win"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 15%, var(--sim-bg-surface));
}
.sd-bar[data-state="miss"] {
  border-color: var(--sim-bad);
  background: color-mix(in oklab, var(--sim-bad) 12%, var(--sim-bg-surface));
}
.sd-status {
  margin: 0;
  flex: 1 1 auto;
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  line-height: 1.25;
}
.sd-acts {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 0 0 auto;
}
.sd .sd-acts .btn {
  min-height: 44px;
  padding: 6px 14px;
  font-size: 15px;
  font-weight: 800;
  white-space: nowrap;
}
.sd .sd-check {
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  border-color: color-mix(in oklab, var(--sim-accent) 68%, var(--sim-label));
}

@media (prefers-reduced-motion: reduce) {
  .sd-marker, .sd-party { transition: none; }
}

.sim-dom-root--portrait .sd { padding: 4px 5px; gap: 4px; }
.sim-dom-root--portrait .sd-parties { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; }
.sim-dom-root--portrait .sd-party { padding: 4px 5px; gap: 2px; }
.sim-dom-root--portrait .sd-phead { flex-wrap: wrap; gap: 2px 3px; }
.sim-dom-root--portrait .sd-pico { display: none; }
.sim-dom-root--portrait .sd-pname { font-size: 14px; line-height: 1.1; }
.sim-dom-root--portrait .sd-badge { margin-left: 0; padding: 1px 6px; font-size: 14px; line-height: 1.08; }
.sim-dom-root--portrait .sd-pread { flex-direction: column; align-items: flex-start; gap: 1px; }
.sim-dom-root--portrait .sd-pval { font-size: 15px; line-height: 1.08; }
.sim-dom-root--portrait .sd-ptarget { font-size: 14px; line-height: 1.08; }
.sim-dom-root--portrait .sd-track { height: 8px; }
.sim-dom-root--portrait .sd-preason { display: none; }

.sim-dom-root--portrait .sd-controls { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4px; }
.sim-dom-root--portrait .sd-ctrl { padding: 3px 6px; gap: 1px; }
.sim-dom-root--portrait .sd-ctrl:nth-child(3) { grid-column: 1 / -1; }
.sim-dom-root--portrait .sd-save-ctrl { grid-column: 1 / -1; padding: 3px 6px; gap: 5px; }
.sim-dom-root--portrait .sd-save-group { max-width: none; gap: 4px; }
.sim-dom-root--portrait .sd-clabel { font-size: 14px; }
.sim-dom-root--portrait .sd-cval { font-size: 14px; }
.sim-dom-root--portrait .sd-range { height: 20px; }
.sim-dom-root--portrait .sd .sd-tog { min-height: 44px; padding: 3px 5px; font-size: 14px; }

.sim-dom-root--portrait .sd-bar {
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  padding: 4px 6px;
  min-height: 0;
}
.sim-dom-root--portrait .sd-status { font-size: 14px; line-height: 1.15; }
.sim-dom-root--portrait .sd-acts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; }
.sim-dom-root--portrait .sd .sd-acts .btn { width: 100%; min-height: 44px; padding: 5px 8px; font-size: 14px; }
`;

export class SeedDealChallengeScene extends GameBoard {
  static WIDTH = 1140;
  static HEIGHT = 292;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 368;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Seed deal negotiation board: three live party meter cards (Farmer affordability, Company R&D recovery, Community fair share) above four controls (seed price, royalty, community share, seed saving toggle) and a Check deal button.';
  static OBJECTIVE = {
    prompt: {
      en: 'Adjust seed price, royalty, community share, and the seed-saving toggle so the Farmer, Company, and Community meters all pass at once.',
    },
  };

  constructor(container, config) {
    super(container, config);
    this._terms = { ...INITIAL_TERMS };
    this._celebrated = false;
    this._checkedState = 'idle'; // 'idle' | 'win' | 'miss'
    this._els = null;
  }

  async setup() {
    await super.setup();
    mountGame(this, {
      check: false,
      mascot: false,
      css: CSS,
      html: `<div class="gm sd">
        <div class="gm-head"><h2>One deal, three parties</h2></div>
        <div class="sd-parties" data-sd-parties>${PARTIES.map(partyCardHtml).join('')}</div>
        <div class="sd-controls">
          ${SLIDERS.map((spec) => sliderCellHtml(spec, this._terms[spec.key])).join('')}
          <div class="sd-ctrl sd-save-ctrl">
            <span class="sd-clabel">Seed saving</span>
            <div class="sd-save-group" role="group" aria-label="Seed saving rule">
              <button type="button" class="tap btn sd-tog" data-sd-save="off" aria-pressed="true">Buy yearly</button>
              <button type="button" class="tap btn sd-tog" data-sd-save="on" aria-pressed="false">Allow saving</button>
            </div>
          </div>
        </div>
        <div class="sd-bar" id="sd-bar" data-state="idle">
          <p class="sd-status" id="sd-status" aria-live="polite"></p>
          <div class="sd-acts">
            <button type="button" class="tap btn sd-check" id="sd-check">Check deal</button>
            <button type="button" class="tap btn" id="sd-reset">Reset</button>
          </div>
        </div>
      </div>`,
    });

    const q = (sel) => this.root?.querySelector(sel);
    this._els = {
      parties: q('[data-sd-parties]'),
      bar: q('#sd-bar'),
      status: q('#sd-status'),
      checkBtn: q('#sd-check'),
      resetBtn: q('#sd-reset'),
      inputs: {
        price: q('#sd-price'),
        royalty: q('#sd-royalty'),
        share: q('#sd-share'),
      },
      outputs: {
        price: q('#sd-price-val'),
        royalty: q('#sd-royalty-val'),
        share: q('#sd-share-val'),
      },
      saveOff: q('[data-sd-save="off"]'),
      saveOn: q('[data-sd-save="on"]'),
    };

    for (const spec of SLIDERS) {
      const inp = this._els.inputs[spec.key];
      inp?.addEventListener('input', () => {
        const val = Number(inp.value);
        if (!Number.isFinite(val)) return;
        this._terms[spec.key] = val;
        this._checkedState = 'idle';
        this._paint();
      });
    }

    if (this._els.saveOff) {
      onTap(this._els.saveOff, () => {
        if (!this._terms.save) return;
        this._terms.save = false;
        this._checkedState = 'idle';
        this._paint();
      });
    }
    if (this._els.saveOn) {
      onTap(this._els.saveOn, () => {
        if (this._terms.save) return;
        this._terms.save = true;
        this._checkedState = 'idle';
        this._paint();
      });
    }
    if (this._els.checkBtn) {
      onTap(this._els.checkBtn, () => this._onCheck());
    }
    if (this._els.resetBtn) {
      onTap(this._els.resetBtn, () => this._onReset());
    }

    this._paint();
  }

  _compute() {
    const terms = this._terms;
    // Allowing seed saving halves yearly seed restocking cost (farmers renew certified stock every 2nd season).
    const seedCost = terms.save ? Math.round(terms.price * 0.5) : terms.price;
    const farmerCost = seedCost + terms.royalty;
    const revenue = farmerCost;
    const recovery = Math.max(0, revenue - terms.share);
    const payment = terms.share;
    const farmerOk = farmerCost <= FARMER_LIMIT;
    const companyOk = recovery >= RECOVERY_TARGET;
    const communityOk = payment >= COMMUNITY_TARGET;
    const passing = [farmerOk, companyOk, communityOk].filter(Boolean).length;
    return {
      farmerCost,
      recovery,
      payment,
      farmerOk,
      companyOk,
      communityOk,
      passing,
      allOk: passing === 3,
    };
  }

  _missReason(res) {
    const parts = [];
    if (!res.farmerOk) {
      parts.push(`Farmer rejects (${fmtINR(res.farmerCost)} > ${fmtINR(FARMER_LIMIT)} — lower price/royalty or allow saving)`);
    }
    if (!res.companyOk) {
      parts.push(`Company rejects (R&D ${fmtINR(res.recovery)} < ${fmtINR(RECOVERY_TARGET)} — raise price/royalty or trim share)`);
    }
    if (!res.communityOk) {
      parts.push(`Community rejects (share ${fmtINR(res.payment)} < ${fmtINR(COMMUNITY_TARGET)} — raise community share)`);
    }
    return parts.join('; ');
  }

  _paint() {
    if (!this.root || !this._els) return;
    const res = this._compute();
    const values = { farmer: res.farmerCost, company: res.recovery, community: res.payment };
    const oks = { farmer: res.farmerOk, company: res.companyOk, community: res.communityOk };

    for (const spec of SLIDERS) {
      const inp = this._els.inputs[spec.key];
      const out = this._els.outputs[spec.key];
      if (inp && Number(inp.value) !== this._terms[spec.key]) inp.value = String(this._terms[spec.key]);
      if (out) out.textContent = fmtINR(this._terms[spec.key]);
    }
    this._els.saveOff?.setAttribute('aria-pressed', this._terms.save ? 'false' : 'true');
    this._els.saveOn?.setAttribute('aria-pressed', this._terms.save ? 'true' : 'false');

    for (const party of PARTIES) {
      const ok = oks[party.key];
      const val = values[party.key];
      const pct = Math.max(2, Math.min(98, (val / METERS[party.key].max) * 100));
      const card = this.root.querySelector(`[data-sd-party="${party.key}"]`);
      const badge = this.root.querySelector(`[data-sd-badge="${party.key}"]`);
      const valEl = this.root.querySelector(`[data-sd-val="${party.key}"]`);
      const marker = this.root.querySelector(`[data-sd-marker="${party.key}"]`);
      const reason = this.root.querySelector(`[data-sd-reason="${party.key}"]`);

      if (card) card.dataset.ok = ok ? 'true' : 'false';
      if (badge) badge.textContent = ok ? 'Accepts' : 'Rejects';
      if (valEl) valEl.textContent = fmtINR(val);
      if (marker) marker.style.left = `${pct.toFixed(1)}%`;
      if (reason) reason.textContent = ok ? party.okText : party.failText;
    }

    if (this._els.bar && this._els.status) {
      this._els.bar.dataset.state = this._checkedState;
      if (this._checkedState === 'win' && res.allOk) {
        this._els.status.textContent = 'Fair deal struck! Farmer, Company, and Community all accept.';
        this._els.status.setAttribute('data-sim-found', '');
      } else if (this._checkedState === 'miss' && !res.allOk) {
        this._els.status.textContent = this._missReason(res);
      } else if (res.allOk) {
        this._els.status.textContent = 'All 3 parties accept these terms — press Check deal to confirm.';
      } else {
        this._els.status.textContent = `${res.passing} of 3 accept. Adjust the 4 terms until all 3 pass, then press Check deal.`;
      }
    }
  }

  celebrate() {
    if (this._celebrated) return;
    this._celebrated = true;
    try {
      if (this._els?.parties) burst(this._els.parties, 26);
      emitSolved?.('seed-deal');
    } catch { /* ignore in headless */ }
  }

  _onCheck() {
    const res = this._compute();
    if (res.allOk) {
      this._checkedState = 'win';
      this._paint();
      this.celebrate();
      finishGame(this);
    } else {
      this._checkedState = 'miss';
      this._paint();
    }
    this.requestUiUpdate?.();
  }

  _onReset() {
    this._terms = { ...INITIAL_TERMS };
    this._checkedState = 'idle';
    this._paint();
    this.requestUiUpdate?.();
  }

  checkObjective() {
    const res = this._compute();
    return res.allOk
      ? { ok: true }
      : { ok: false, value: res.passing, target: 3, hint: this._missReason(res) };
  }

  testState() {
    const res = this._compute();
    return {
      price: this._terms.price,
      royalty: this._terms.royalty,
      share: this._terms.share,
      save: this._terms.save,
      farmerCost: res.farmerCost,
      recovery: res.recovery,
      payment: res.payment,
      farmerOk: res.farmerOk,
      companyOk: res.companyOk,
      communityOk: res.communityOk,
      passing: res.passing,
      allOk: res.allOk,
      checkedState: this._checkedState,
      celebrated: this._celebrated,
    };
  }

  destroy() {
    this._els = null;
    super.destroy();
  }
}
