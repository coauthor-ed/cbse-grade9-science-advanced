// WashChallengeScene.js - L03 mini-game@1: match three bio-enzymes (protease, amylase, lipase)
// to three stained washes (egg white, starchy collar, greasy patch) and choose one safe shared
// water temperature (20-100 C, zero spoiler zone labels) so all three stains lift with fabric intact.
import { GameBoard, mountGame, onTap, finishGame } from 'simulations/base/kit/GameFrame.js';
import { loadColors, alpha, mix, lighten, darken, rr, font, clamp01, inOutSine, inkOn } from 'simulations/base/kit/SimLook.js';
import { burst, emitSolved } from 'simulations/base/kit/SimFind.js';
import { bioPalette, cushionBody, drawClothSwatch, drawCatalyticEnzyme } from '../shared/index.js';

const ROWS = [
  {
    id: 'egg',
    label: 'Egg white',
    shortLabel: 'Egg',
    stainKind: 'protein',
    match: 'protease',
    okTag: 'Protein cut',
    badTag: 'Protein not cut',
  },
  {
    id: 'starch',
    label: 'Starchy collar',
    shortLabel: 'Collar',
    stainKind: 'starch',
    match: 'amylase',
    okTag: 'Starch cut',
    badTag: 'Starch not cut',
  },
  {
    id: 'grease',
    label: 'Greasy patch',
    shortLabel: 'Grease',
    stainKind: 'fat',
    match: 'lipase',
    okTag: 'Fat split',
    badTag: 'Fat not split',
  },
];

const ENZYMES = [
  { id: 'protease', label: 'Protease' },
  { id: 'amylase', label: 'Amylase' },
  { id: 'lipase', label: 'Lipase' },
];
const ENZYME_IDS = ENZYMES.map((item) => item.id);
const ENZYME_LABELS = { protease: 'Protease', amylase: 'Amylase', lipase: 'Lipase' };

const MIN_TEMP = 20;
const MAX_TEMP = 100;
const TEMP_STEP = 5;
const DEFAULT_TEMP = 20; // Neutral cold tap default (outside 30-45 C win band; never pre-selected winner)
const WIN_TEMP_LO = 30;
const WIN_TEMP_HI = 45;
const EGG_SET_TEMP = 65;
const HOT_TEMP = 70;
const DAMAGE_TEMP = 90;
const WASH_DUR = 0.95;

// Canvas design dimensions (DPR 2 for crisp rendering)
const LAND_W = 996;
const LAND_H = 158;
const PORT_W = 640;
const PORT_H = 216;
const DPR = 2;

const CSS = `
.wc { gap: 4px; padding: 4px 10px; }
.wc .gm-head { display: none; }
.wc .wc-stage { position: relative; width: 100%; flex: 1 1 auto; min-height: 124px;
  border-radius: var(--sim-radius-md, 12px); overflow: hidden;
  border: 2.5px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  background: var(--sim-bg-surface); }
.wc .wc-stage canvas { display: block; width: 100%; height: 100%; pointer-events: none; }

.wc .wc-slots { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.wc .wc-slot { display: flex; align-items: center; justify-content: space-between; gap: 6px;
  min-height: 44px; padding: 4px 10px; font-size: 14px; font-weight: 700; text-align: left; }
.wc .wc-slot-bay { color: color-mix(in oklab, var(--sim-label) 78%, var(--sim-label-muted)); font-size: 14px; font-weight: 700; white-space: nowrap; }
.wc .wc-slot-val { color: var(--sim-label); font-size: 15px; font-weight: 800; white-space: nowrap; }
.wc .wc-slot[data-filled="1"] { border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface)); }
.wc .wc-slot[data-state="ok"] { border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface)); }
.wc .wc-slot[data-state="bad"] { border-color: var(--sim-error, var(--sim-bad));
  background: color-mix(in oklab, var(--sim-error, var(--sim-bad)) 14%, var(--sim-bg-surface)); }
.wc .wc-slot[data-state="warn"] { border-color: var(--sim-warning, var(--sim-accent));
  background: color-mix(in oklab, var(--sim-warning, var(--sim-accent)) 16%, var(--sim-bg-surface)); }

.wc .wc-dock { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 8px; align-items: center; }
.wc .wc-chips { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; }
.wc .wc-chip { min-height: 44px; padding: 0 12px; font-size: 15px; font-weight: 800; white-space: nowrap; }
.wc .wc-chip[aria-pressed="true"] {
  background: var(--sim-accent) !important;
  color: var(--sim-ink-on-accent, var(--sim-bg-deep)) !important;
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)) !important;
}
.wc .wc-chip[data-unfolded="1"] { opacity: 0.6; border-style: dashed; }

.wc .wc-dial { display: flex; flex-direction: column; gap: 1px; padding: 4px 10px;
  border-radius: var(--sim-radius-md, 12px); border: var(--sim-border);
  background: var(--sim-bg-surface); min-width: 0; }
.wc .wc-dhead { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.wc .wc-dlabel { font-size: 14px; font-weight: 800; color: var(--sim-label); white-space: nowrap; }
.wc .wc-dval { font-family: var(--sim-font-display, var(--sim-font)); font-size: 17px; font-weight: 800;
  color: var(--sim-accent); font-variant-numeric: tabular-nums; white-space: nowrap; }
.wc .wc-range { width: 100%; height: 22px; margin: 0; accent-color: var(--sim-accent); cursor: pointer; }
.wc .wc-ticks { display: flex; justify-content: space-between; font-size: 14px; font-weight: 700;
  color: var(--sim-label-muted); line-height: 1.05; font-variant-numeric: tabular-nums; }

.wc .wc-acts { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; }
.wc .wc-acts .btn { min-height: 44px; padding: 0 14px; font-size: 15px; font-weight: 800; white-space: nowrap; }
.wc .wc-start {
  background: var(--sim-accent) !important;
  color: var(--sim-ink-on-accent, var(--sim-bg-deep)) !important;
  border-color: color-mix(in oklab, var(--sim-accent) 65%, var(--sim-label)) !important;
}

.wc .wc-foot { display: flex; justify-content: space-between; align-items: center; gap: 8px; min-height: 32px;
  padding: 4px 10px; border-radius: var(--sim-radius-md, 12px); border: var(--sim-border);
  background: var(--sim-bg-surface); }
.wc .wc-status { font-size: 14px; font-weight: 700; color: var(--sim-label); margin: 0; line-height: 1.25; }
.wc .wc-fabric { font-size: 14px; font-weight: 800; padding: 2px 10px; border-radius: 999px;
  white-space: nowrap; border: 2px solid var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface)); color: var(--sim-label); }
.wc .wc-fabric[data-damaged="1"] { border-color: var(--sim-error, var(--sim-bad));
  background: color-mix(in oklab, var(--sim-error, var(--sim-bad)) 18%, var(--sim-bg-surface)); }
.wc .wc-foot[data-state="win"] { border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface)); }
.wc .wc-foot[data-state="miss"] { border-color: var(--sim-error, var(--sim-bad));
  background: color-mix(in oklab, var(--sim-error, var(--sim-bad)) 14%, var(--sim-bg-surface)); }

.sim-dom-root--portrait .wc { padding: 5px; gap: 5px; }
.sim-dom-root--portrait .wc .wc-stage { flex: 0 0 auto; aspect-ratio: 640 / 216; min-height: 108px; }
.sim-dom-root--portrait .wc .wc-slots { gap: 5px; }
.sim-dom-root--portrait .wc .wc-slot { flex-direction: column; align-items: center; justify-content: center;
  gap: 1px; min-height: 44px; padding: 2px 4px; text-align: center; }
.sim-dom-root--portrait .wc .wc-slot-bay { font-size: 14px; }
.sim-dom-root--portrait .wc .wc-slot-val { font-size: 14px; }
.sim-dom-root--portrait .wc .wc-dock { grid-template-columns: minmax(0, 1fr); gap: 5px; }
.sim-dom-root--portrait .wc .wc-chips { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 5px; }
.sim-dom-root--portrait .wc .wc-chip { padding: 0 4px; font-size: 14px; min-height: 44px; }
.sim-dom-root--portrait .wc .wc-dial { padding: 3px 8px; }
.sim-dom-root--portrait .wc .wc-acts { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 5px; }
.sim-dom-root--portrait .wc .wc-acts .btn { min-height: 44px; padding: 0 8px; font-size: 15px; }
.sim-dom-root--portrait .wc .wc-foot { flex-wrap: wrap; gap: 4px; padding: 4px 8px; }
.sim-dom-root--portrait .wc .wc-status { font-size: 14px; }
.sim-dom-root--portrait .wc .wc-fabric { font-size: 14px; }
`;

function buildHtml() {
  const slotsHtml = ROWS.map((row) => `
    <button type="button" class="tap btn wc-slot" data-wc-slot="${row.id}" data-filled="0" data-state="idle"
      aria-label="Choose enzyme for ${row.label}">
      <span class="wc-slot-bay">${row.shortLabel}:</span>
      <span class="wc-slot-val" data-wc-slot-val="${row.id}">Pick enzyme</span>
    </button>`).join('');

  const chipsHtml = ENZYMES.map((enz) => `
    <button type="button" class="tap btn wc-chip" data-wc-chip="${enz.id}" aria-pressed="false" data-unfolded="0">
      ${enz.label}
    </button>`).join('');

  return `<div class="gm wc">
    <div class="gm-head"><h2>Wash Challenge</h2></div>
    <div class="wc-stage"><canvas data-wc="cv" aria-hidden="true"></canvas></div>
    <div class="wc-slots">${slotsHtml}</div>
    <div class="wc-dock">
      <div class="wc-chips" role="group" aria-label="Enzyme choices">${chipsHtml}</div>
      <div class="wc-dial">
        <div class="wc-dhead">
          <label class="wc-dlabel" for="wc-temp-input">Water temperature</label>
          <output class="wc-dval" data-wc="tempval">${DEFAULT_TEMP} \u00b0C</output>
        </div>
        <input class="wc-range" id="wc-temp-input" data-wc="range" type="range"
          min="${MIN_TEMP}" max="${MAX_TEMP}" step="${TEMP_STEP}" value="${DEFAULT_TEMP}"
          aria-label="Shared water temperature in degrees Celsius">
        <div class="wc-ticks"><span>20 \u00b0C</span><span>60 \u00b0C</span><span>100 \u00b0C</span></div>
      </div>
      <div class="wc-acts">
        <button type="button" class="tap btn wc-start" data-wc="start">Start washes</button>
        <button type="button" class="tap btn" data-wc="reset">Reset</button>
      </div>
    </div>
    <div class="wc-foot" data-wc="foot" data-state="idle">
      <p class="wc-status" data-wc="status" aria-live="polite">Assign Protease, Amylase, and Lipase to the three washes, set water temperature, and press Start.</p>
      <span class="wc-fabric" data-wc="fabric" data-damaged="0">Fabric intact</span>
    </div>
  </div>`;
}

function evaluateWash(assign, temp) {
  const results = {};
  const hot = temp >= HOT_TEMP;
  const eggSets = temp >= EGG_SET_TEMP;
  const tooWarm = temp > WIN_TEMP_HI && temp < HOT_TEMP;
  const tooCool = temp < WIN_TEMP_LO;
  const damaged = temp >= DAMAGE_TEMP;
  const unfolded = [];

  for (const row of ROWS) {
    const chosen = assign[row.id];
    const matched = chosen === row.match;
    let lifted = false;
    let state = 'bad';
    let tag = row.badTag;
    let targetBreak = 0;
    let targetWork = 0;
    let targetUnfold = 0;

    if (hot) {
      targetUnfold = 1;
      if (chosen && !unfolded.includes(chosen)) unfolded.push(chosen);
      if (row.id === 'egg') {
        tag = 'Set by heat';
      } else if (row.id === 'grease') {
        tag = 'Loosened only';
        state = 'warn';
        targetBreak = 0.36;
      } else {
        tag = 'Enzyme unfolded';
      }
    } else if (tooWarm) {
      targetUnfold = eggSets ? 0.65 : 0.45;
      if (chosen && !unfolded.includes(chosen)) unfolded.push(chosen);
      if (row.id === 'egg' && eggSets) {
        tag = 'Set by heat';
      } else if (row.id === 'grease') {
        tag = 'Loosened only';
        state = 'warn';
        targetBreak = 0.32;
      } else if (matched) {
        tag = 'Enzymes weakening';
        state = 'warn';
        targetBreak = 0.28;
      } else {
        tag = row.badTag;
      }
    } else if (tooCool) {
      if (matched) {
        tag = 'Too cool (slow)';
        state = 'warn';
        targetBreak = 0.34;
        targetWork = 0.38;
      } else {
        tag = row.badTag;
      }
    } else if (matched) {
      lifted = true;
      state = 'ok';
      tag = row.okTag;
      targetBreak = 1;
      targetWork = 1;
    } else {
      tag = row.badTag;
    }

    results[row.id] = {
      lifted,
      state,
      tag,
      targetBreak,
      targetWork,
      targetUnfold,
      eggSet: eggSets && row.id === 'egg',
    };
  }

  if (temp >= DAMAGE_TEMP) {
    for (const id of ENZYME_IDS) {
      if (!unfolded.includes(id)) unfolded.push(id);
    }
  }

  const allLifted = ROWS.every((row) => results[row.id].lifted);
  const ok = allLifted && !damaged;
  const fabric = damaged ? 'damaged by heat' : 'undamaged';

  let summary = '';
  if (ok) {
    summary = `All three stains lifted at ${temp} \u00b0C with fabric intact!`;
  } else if (damaged) {
    summary = `At ${temp} \u00b0C enzymes unfolded, egg set, and heat damaged the fabric. Lower the temperature.`;
  } else if (hot) {
    summary = `At ${temp} \u00b0C heat unfolded the enzymes and set the egg stain. Try gentler warm water.`;
  } else if (tooWarm && eggSets) {
    summary = `At ${temp} \u00b0C enzymes begin to unfold and egg sets. Try a cooler warm wash.`;
  } else if (tooWarm) {
    summary = `At ${temp} \u00b0C water is too warm and enzymes weaken as they begin to unfold. Try a gentler warm wash.`;
  } else if (tooCool) {
    const anyWrong = ROWS.some((row) => assign[row.id] !== row.match);
    summary = anyWrong
      ? `At ${temp} \u00b0C water is too cool and some enzymes do not match their stain.`
      : `Right enzymes, but ${temp} \u00b0C is too cool — stains only faded partially. Warm it slightly.`;
  } else {
    const badNames = ROWS.filter((row) => !results[row.id].lifted).map((row) => row.label.toLowerCase());
    summary = `Wrong enzyme on ${badNames.join(' and ')} — check which bond each enzyme cuts.`;
  }

  return { results, unfolded, ok, fabric, damaged, summary };
}

export class WashChallengeScene extends GameBoard {
  static WIDTH = 1020;
  static HEIGHT = 340;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 452;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'lab';
  static OBJECTIVE = {
    prompt: {
      en: 'Clean all three stains (egg white, starchy collar, greasy patch) with fabric intact by matching each enzyme and choosing a safe warm water temperature (20\u2013100 \u00b0C).',
    },
  };
  static ARIA_LABEL = 'Three-wash enzyme challenge: assign Protease, Amylase, and Lipase to egg white, starchy collar, and greasy patch, set one shared water temperature from 20 to 100 degrees Celsius, and press Start washes.';

  constructor(container, config) {
    super(container, config);
    this._resetState();
    this._frameId = 0;
    this._prevTs = 0;
    this._colors = null;
    this._celebrated = false;
  }

  _resetState() {
    this._assign = { egg: null, starch: null, grease: null };
    this._picked = null;
    this._dial = DEFAULT_TEMP;
    this._washState = 'idle'; // 'idle' | 'running' | 'done'
    this._animT = 0;
    this._results = null;
    this._unfolded = [];
    this._fabric = 'undamaged';
    this._damaged = false;
    this._verdict = null;
    this._statusText = 'Assign Protease, Amylase, and Lipase to the three washes, set water temperature, and press Start.';
  }

  async setup() {
    await super.setup();
    mountGame(this, {
      check: false,
      mascot: false,
      css: CSS,
      onResize: () => this._paintCanvas(),
      html: buildHtml(),
    });

    const q = (sel) => this.root?.querySelector(sel);
    this._cv = q('[data-wc="cv"]');
    this._rangeEl = q('[data-wc="range"]');
    this._tempValEl = q('[data-wc="tempval"]');
    this._startBtn = q('[data-wc="start"]');
    this._resetBtn = q('[data-wc="reset"]');
    this._footEl = q('[data-wc="foot"]');
    this._statusEl = q('[data-wc="status"]');
    this._fabricEl = q('[data-wc="fabric"]');

    for (const enz of ENZYMES) {
      const btn = q(`[data-wc-chip="${enz.id}"]`);
      if (btn) onTap(btn, () => this._pickChip(enz.id));
    }
    for (const row of ROWS) {
      const btn = q(`[data-wc-slot="${row.id}"]`);
      if (btn) onTap(btn, () => this._tapSlot(row.id));
    }
    if (this._startBtn) onTap(this._startBtn, () => this._onStart());
    if (this._resetBtn) onTap(this._resetBtn, () => this._onReset());

    const onRange = () => {
      const raw = Number(this._rangeEl?.value);
      if (!Number.isFinite(raw)) return;
      this._setDial(raw);
    };
    this._rangeEl?.addEventListener('input', onRange);
    this._rangeEl?.addEventListener('change', onRange);

    this._colors = loadColors(this.container || this.root);
    this._syncUi();
    this._paintCanvas();
  }

  refreshTheme() {
    super.refreshTheme();
    this._colors = loadColors(this.container || this.root);
    this._paintCanvas();
  }

  destroy() {
    this._stopLoop();
    super.destroy();
  }

  _clearRunOutput() {
    this._stopLoop();
    this._washState = 'idle';
    this._animT = 0;
    this._results = null;
    this._unfolded = [];
    this._fabric = 'undamaged';
    this._damaged = false;
    this._verdict = null;
  }

  _pickChip(enzymeId) {
    this._picked = this._picked === enzymeId ? null : enzymeId;
    if (this._picked) {
      this._statusText = `${ENZYME_LABELS[this._picked]} selected \u2014 tap a wash slot above to assign it.`;
    } else {
      this._statusText = 'Tap an enzyme chip and a wash slot, or tap any slot to cycle enzymes.';
    }
    this._syncUi();
  }

  _tapSlot(rowId) {
    if (!(rowId in this._assign)) return;
    if (this._picked) {
      this._assign[rowId] = this._picked;
    } else {
      const cur = this._assign[rowId];
      const idx = cur ? ENZYME_IDS.indexOf(cur) : -1;
      this._assign[rowId] = ENZYME_IDS[(idx + 1) % ENZYME_IDS.length];
    }
    this._clearRunOutput();
    const ready = ROWS.every((row) => Boolean(this._assign[row.id]));
    this._statusText = ready
      ? `All three washes assigned (${this._dial} \u00b0C). Press Start washes.`
      : 'Assign an enzyme to every wash, choose water temperature, and press Start.';
    this._syncUi();
    this._paintCanvas();
  }

  _setDial(val) {
    const snapped = Math.max(MIN_TEMP, Math.min(MAX_TEMP, Math.round(val / TEMP_STEP) * TEMP_STEP));
    if (snapped === this._dial && this._washState === 'idle') return;
    this._dial = snapped;
    if (this._washState !== 'idle') {
      this._clearRunOutput();
      this._statusText = `Water temperature set to ${this._dial} \u00b0C. Press Start washes to test.`;
    }
    this._syncUi();
    this._paintCanvas();
  }

  _onReset() {
    this._stopLoop();
    this._resetState();
    this._syncUi();
    this._paintCanvas();
  }

  _onStart() {
    const missing = ROWS.filter((row) => !this._assign[row.id]).map((row) => row.shortLabel);
    if (missing.length > 0) {
      this._statusText = `Pick an enzyme for ${missing.join(', ')} before pressing Start.`;
      this._syncUi();
      return;
    }

    this._stopLoop();
    const outcome = evaluateWash(this._assign, this._dial);
    this._results = outcome.results;
    this._unfolded = outcome.unfolded;
    this._fabric = outcome.fabric;
    this._damaged = outcome.damaged;
    this._outcomeSummary = outcome.summary;
    this._outcomeOk = outcome.ok;
    this._washState = 'running';
    this._animT = 0;
    this._prevTs = 0;
    this._statusText = `Washing all three loads at ${this._dial} \u00b0C\u2026`;
    this._syncUi();
    this._startLoop();
  }

  _startLoop() {
    this._stopLoop();
    if (typeof requestAnimationFrame !== 'function') {
      this._animT = 1;
      this._completeWash();
      return;
    }
    const tick = (ts) => {
      this._frameId = 0;
      if (this._washState !== 'running' || !this.root) return;
      const dt = this._prevTs ? Math.min(0.05, Math.max(0, (ts - this._prevTs) / 1000)) : 0.016;
      this._prevTs = ts;
      this._animT = clamp01(this._animT + dt / WASH_DUR);
      this._paintCanvas();
      if (this._animT >= 1) {
        this._completeWash();
        return;
      }
      this._frameId = requestAnimationFrame(tick);
    };
    this._frameId = requestAnimationFrame(tick);
  }

  _stopLoop() {
    if (this._frameId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._frameId);
    }
    this._frameId = 0;
  }

  celebrate() {
    if (this._celebrated) return;
    this._celebrated = true;
    try {
      if (this._footEl) burst(this._footEl, 26);
      emitSolved?.('wash-challenge');
    } catch { /* ignore in headless */ }
  }

  _completeWash() {
    this._stopLoop();
    this._washState = 'done';
    this._animT = 1;
    const failedRows = ROWS.filter((row) => !this._results?.[row.id]?.lifted).map((row) => row.label);
    const ok = Boolean(this._outcomeOk);
    this._verdict = ok
      ? { ok: true, rows: [], fabric: this._fabric }
      : { ok: false, rows: failedRows, fabric: this._fabric, hint: this._outcomeSummary };
    this._statusText = this._outcomeSummary;
    this._syncUi();
    this._paintCanvas();
    if (ok) {
      if (this._statusEl) this._statusEl.setAttribute('data-sim-found', '');
      this.celebrate();
      finishGame(this);
    }
    this.requestUiUpdate?.();
  }

  checkObjective() {
    if (this._washState !== 'done' || !this._results || !this._verdict) return null;
    if (ROWS.some((row) => !this._assign[row.id])) return null;
    return this._verdict;
  }

  testState() {
    return {
      washState: this._washState,
      ran: this._washState === 'done',
      dial: this._dial,
      assign: { ...this._assign },
      lifted: ROWS.filter((row) => this._washState === 'done' && this._results?.[row.id]?.lifted).length,
      unfolded: this._unfolded.length,
      fabric: this._fabric,
      ok: this._verdict ? this._verdict.ok === true : null,
      celebrated: this._celebrated,
    };
  }

  _syncUi() {
    const q = (sel) => this.root?.querySelector(sel);
    const done = this._washState === 'done';

    for (const row of ROWS) {
      const slot = q(`[data-wc-slot="${row.id}"]`);
      const valEl = q(`[data-wc-slot-val="${row.id}"]`);
      const chosen = this._assign[row.id];
      if (valEl) valEl.textContent = chosen ? ENZYME_LABELS[chosen] : 'Pick enzyme';
      if (slot) {
        slot.dataset.filled = chosen ? '1' : '0';
        slot.dataset.state = done && this._results ? this._results[row.id].state : 'idle';
      }
    }

    for (const enz of ENZYMES) {
      const chip = q(`[data-wc-chip="${enz.id}"]`);
      if (!chip) continue;
      const pressed = this._picked === enz.id;
      chip.setAttribute('aria-pressed', pressed ? 'true' : 'false');
      chip.dataset.unfolded = done && this._unfolded.includes(enz.id) ? '1' : '0';
    }

    if (this._tempValEl) this._tempValEl.textContent = `${this._dial} \u00b0C`;
    if (this._rangeEl && Number(this._rangeEl.value) !== this._dial) {
      this._rangeEl.value = String(this._dial);
    }
    if (this._startBtn) {
      this._startBtn.disabled = this._washState === 'running';
    }
    if (this._statusEl) {
      this._statusEl.textContent = this._statusText;
    }
    if (this._fabricEl) {
      this._fabricEl.textContent = done && this._damaged ? 'Fabric damaged' : 'Fabric intact';
      this._fabricEl.dataset.damaged = done && this._damaged ? '1' : '0';
    }
    if (this._footEl) {
      this._footEl.dataset.state = done ? (this._outcomeOk ? 'win' : 'miss') : 'idle';
    }
  }

  _paintCanvas() {
    const cv = this._cv;
    if (!cv) return;
    const c = this._colors || loadColors(this.container || this.root);
    this._colors = c;
    const pal = bioPalette(c);
    const portrait = Boolean(this.root?.classList.contains('sim-dom-root--portrait'));
    const W = portrait ? PORT_W : LAND_W;
    const H = portrait ? PORT_H : LAND_H;
    if (cv.width !== W * DPR || cv.height !== H * DPR) {
      cv.width = W * DPR;
      cv.height = H * DPR;
    }
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(DPR, DPR);
    ctx.fillStyle = pal.day ? lighten(c.bgSurface, 0.24) : c.bgDeep;
    ctx.fillRect(0, 0, W, H);

    const padX = portrait ? 8 : 12;
    const padY = portrait ? 8 : 8;
    const gap = portrait ? 8 : 12;
    const bayW = (W - padX * 2 - gap * 2) / 3;
    const bayH = H - padY * 2;
    const ease = inOutSine(this._animT);
    const active = this._washState === 'running' || this._washState === 'done';

    ROWS.forEach((row, idx) => {
      const bx = padX + idx * (bayW + gap);
      const by = padY;
      const res = active && this._results ? this._results[row.id] : null;
      const chosen = this._assign[row.id];

      // Bay card frame
      let borderCol = alpha(c.stroke, 0.55);
      let bgTint = pal.day ? c.bgSurface : c.raised;
      if (this._washState === 'done' && res) {
        if (res.state === 'ok') {
          borderCol = c.good;
          bgTint = mix(c.good, bgTint, pal.day ? 0.9 : 0.84);
        } else if (res.state === 'warn') {
          borderCol = c.warning || c.gold;
          bgTint = mix(c.warning || c.gold, bgTint, pal.day ? 0.9 : 0.84);
        } else {
          borderCol = c.bad;
          bgTint = mix(c.bad, bgTint, pal.day ? 0.9 : 0.84);
        }
      }

      rr(ctx, bx, by, bayW, bayH, 12);
      ctx.fillStyle = bgTint;
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Bay title at top
      const titleSize = portrait ? 24 : 18;
      ctx.font = font(c, 800, titleSize, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(portrait ? row.shortLabel : row.label, bx + bayW / 2, by + (portrait ? 20 : 16));

      // Cloth swatch + optional enzyme side-by-side (landscape) or stacked-offset (portrait)
      const breakT = res ? res.targetBreak * ease : 0;
      const workT = res ? res.targetWork * ease : 0;
      const unfoldT = res ? res.targetUnfold * ease : 0;

      const swatchW = portrait ? 88 : 100;
      const swatchH = portrait ? 66 : 64;
      const swatchX = portrait ? bx + bayW * 0.31 : bx + bayW * 0.35;
      const swatchY = portrait ? by + bayH * 0.48 : by + bayH * 0.47;

      drawClothSwatch(ctx, swatchX, swatchY, swatchW, {
        height: swatchH,
        stainKind: row.stainKind,
        breakT,
      }, c);

      // Heat-set egg crust indicator or boiling fabric scorch rim
      if (res && res.eggSet && ease > 0.35) {
        ctx.save();
        ctx.globalAlpha = clamp01((ease - 0.35) / 0.65);
        ctx.beginPath();
        ctx.ellipse(swatchX, swatchY, swatchW * 0.24, swatchH * 0.22, 0, 0, Math.PI * 2);
        ctx.strokeStyle = darken(c.bad, 0.2);
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 3]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
      if (this._washState !== 'idle' && this._damaged && ease > 0.4) {
        ctx.save();
        ctx.globalAlpha = clamp01((ease - 0.4) / 0.6) * 0.55;
        rr(ctx, swatchX - swatchW / 2, swatchY - swatchH / 2, swatchW, swatchH, 12);
        ctx.fillStyle = c.bad;
        ctx.fill();
        ctx.restore();
      }

      // Live catalytic enzyme beside swatch once assigned
      const enzX = portrait ? bx + bayW * 0.78 : bx + bayW * 0.75;
      const enzY = portrait ? by + bayH * 0.48 : by + bayH * 0.47;
      const enzSize = portrait ? 56 : 60;
      if (chosen) {
        drawCatalyticEnzyme(ctx, enzX, enzY, enzSize, {
          kind: chosen,
          workT,
          unfoldT,
          showSubstrate: Boolean(res && res.targetWork > 0.2 && unfoldT < 0.2),
          glow: this._washState === 'running' && unfoldT < 0.3,
        }, c);
      } else {
        // Empty dashed enzyme socket
        ctx.save();
        ctx.beginPath();
        ctx.arc(enzX, enzY, enzSize * 0.34, 0, Math.PI * 2);
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = alpha(c.labelMuted, 0.6);
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = font(c, 700, portrait ? 24 : 20, true);
        ctx.fillStyle = c.labelMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', enzX, enzY + 1);
        ctx.restore();
      }

      // Bottom status badge inside bay (clean & readable >= 24px portrait / 16px desktop)
      const tagY = by + bayH - (portrait ? 26 : 20);
      let badgeText = chosen ? ENZYME_LABELS[chosen] : 'No enzyme';
      let badgeBg = pal.day ? lighten(c.track, 0.35) : c.bgDeep;
      let badgeInk = c.label;
      if (this._washState === 'done' && res) {
        badgeText = res.tag;
        if (res.state === 'ok') {
          badgeBg = c.good;
          badgeInk = inkOn(c, badgeBg);
        } else if (res.state === 'warn') {
          badgeBg = c.warning || c.gold;
          badgeInk = inkOn(c, badgeBg);
        } else {
          badgeBg = c.bad;
          badgeInk = inkOn(c, badgeBg);
        }
      } else if (this._washState === 'running') {
        badgeText = `${this._dial} \u00b0C wash\u2026`;
        badgeBg = c.accent;
        badgeInk = inkOn(c, badgeBg);
      }

      const tagFont = portrait ? 22 : 16;
      ctx.font = font(c, 800, tagFont, true);
      const pillW = Math.min(bayW - 14, Math.max(portrait ? 124 : 116, ctx.measureText(badgeText).width + 22));
      const pillH = portrait ? 32 : 26;
      cushionBody(ctx, bx + (bayW - pillW) / 2, tagY - pillH / 2, pillW, pillH, pillH / 2, badgeBg, {
        lw: 1.8,
        hi: false,
        shade: 0.1,
      });
      ctx.fillStyle = badgeInk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, bx + bayW / 2, tagY + 1);
    });

    ctx.restore();
  }
}
