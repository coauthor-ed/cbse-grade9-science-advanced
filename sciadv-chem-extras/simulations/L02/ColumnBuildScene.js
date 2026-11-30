/**
 * ColumnBuildScene.js - L02 blk-l02-s04 (3 beats + WORLDS empty-tray / correct-build + breakIt g-unsafe-order).
 * Interactive DOM + SVG column builder on the shared indoor lab palette (labCssTokens).
 *
 * 5 bottom-up column slots on left (1: Bottom glass wool, 2: Silica/alumina, 3: Leaf mixture,
 * 4: Top glass wool, 5: Clean eluent) above a crisp outlined SVG stopcock & conical flask.
 * 5 tappable part cards in right tray + Run & Reset buttons.
 *
 * CRITICAL breakIt rule: Run ALWAYS stays tappable on unsafe orders!
 * When mixture is placed below packing and learner taps Run, animates a 0.6s unseparated green
 * drop washing straight into the flask + crisp badge "Mixture bypassed packing — no separation"
 * and reports worldValues() { unsafeRefused: 1, failureKind: 'mixture-below-packing' }.
 *
 * Focus IDs (blk-l02-s04.md):
 *   build-slots, parts-tray, run-btn, adsorbent-slot, top-wool-slot, mixture-slot, collect-flask
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { SIM_WORLD_CSS } from 'simulations/base/kit/SimWorld.js';
import { narrOn } from 'simulations/base/kit/SimNarration.js';
import { labCssTokens } from '../shared/LabBackdrop.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // b0: empty-tray build + break-it test
  [{ idx: 1, dwellMs: null }], // b1: highlights adsorbent slot + surface-dot micro-badge + pulses mixture & top wool
  [{ idx: 2, dwellMs: null }], // b2: correct-build + 0.9s downward split into Fraction 1 flask, replayable
];

const PARTS = [
  { id: 'plug',    label: 'Bottom wool', slotHint: '1' },
  { id: 'solid',   label: 'Silica gel',  slotHint: '2' },
  { id: 'mixture', label: 'Leaf mix',    slotHint: '3' },
  { id: 'plugtop', label: 'Top wool',    slotHint: '4' },
  { id: 'solvent', label: 'Eluent',      slotHint: '5' },
];
const CORRECT_ORDER = ['plug', 'solid', 'mixture', 'plugtop', 'solvent'];
const SLOT_NARR = ['', 'adsorbent-slot', 'mixture-slot', 'top-wool-slot', ''];

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const inOutSine = (u) => -(Math.cos(Math.PI * u) - 1) / 2;

function partIconSvg(id) {
  if (id === 'plug' || id === 'plugtop') {
    return `<svg class="cb-ico" viewBox="0 0 28 28" aria-hidden="true">
      <rect x="3" y="${id === 'plug' ? 7 : 10}" width="22" height="${id === 'plug' ? 14 : 8}" rx="4" fill="var(--sim-warning)" opacity="0.4" stroke="var(--sim-stroke)" stroke-width="2"/>
      <path d="M6 14 L22 14 M9 11 L19 17" stroke="var(--sim-label)" stroke-width="1.8" stroke-linecap="round"/>
    </svg>`;
  }
  if (id === 'solid') {
    return `<svg class="cb-ico" viewBox="0 0 28 28" aria-hidden="true">
      <rect x="3" y="4" width="22" height="20" rx="5" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="2"/>
      <circle cx="9" cy="10" r="2.2" fill="var(--sim-label-muted)"/>
      <circle cx="15" cy="9" r="2.2" fill="var(--sim-label-muted)"/>
      <circle cx="20" cy="12" r="2.2" fill="var(--sim-label-muted)"/>
      <circle cx="11" cy="16" r="2.2" fill="var(--sim-label-muted)"/>
      <circle cx="18" cy="18" r="2.2" fill="var(--sim-label-muted)"/>
    </svg>`;
  }
  if (id === 'mixture') {
    return `<svg class="cb-ico" viewBox="0 0 28 28" aria-hidden="true">
      <rect x="3" y="8" width="22" height="12" rx="5" fill="var(--sim-good)" stroke="var(--sim-stroke)" stroke-width="2"/>
    </svg>`;
  }
  return `<svg class="cb-ico" viewBox="0 0 28 28" aria-hidden="true">
    <rect x="3" y="6" width="22" height="16" rx="5" fill="var(--sim-series-1)" opacity="0.42" stroke="var(--sim-series-1)" stroke-width="2.2"/>
    <path d="M5 10 Q14 14 23 10" fill="none" stroke="var(--sim-series-1)" stroke-width="2.2"/>
  </svg>`;
}

function buildHtml() {
  const slotsHtml = [0, 1, 2, 3, 4].map((idx) => {
    const narr = SLOT_NARR[idx] ? ` data-narr="${SLOT_NARR[idx]}"` : '';
    const extraBadge = idx === 1
      ? `<span class="cb-adsorb-badge" aria-hidden="true">
          <svg viewBox="0 0 26 18" class="cb-adsorb-svg">
            <circle cx="13" cy="10" r="6" fill="var(--sim-bg-surface)" stroke="var(--sim-stroke)" stroke-width="1.8"/>
            <circle cx="6" cy="9" r="2.2" fill="var(--sim-good)"/>
            <circle cx="13" cy="3" r="2.2" fill="var(--sim-warning)"/>
            <circle cx="20" cy="9" r="2.2" fill="var(--sim-accent)"/>
          </svg>
        </span>`
      : '';
    return `<button type="button" class="cb-slot" data-slot="${idx}"${narr} aria-label="Slot ${idx + 1}: Empty" disabled>
      <span class="cb-slot-num">${idx + 1}</span>
      <span class="cb-slot-label">Empty</span>
      ${extraBadge}
    </button>`;
  }).join('');

  const trayHtml = PARTS.map((p) => `<button type="button" class="cb-card" data-part="${p.id}">
    ${partIconSvg(p.id)}
    <span class="cb-card-name">${p.label}</span>
  </button>`).join('');

  return `
<div class="cb-wrap">
  <div class="cb-grid">
    <div class="cb-col-side">
      <div class="cb-tube" data-narr="build-slots">
        <div class="cb-bore">
          ${slotsHtml}
        </div>
        <div class="cb-flow-rail" aria-hidden="true">
          <div class="cb-flow-band cb-flow-band--a"></div>
          <div class="cb-flow-band cb-flow-band--b"></div>
          <div class="cb-flow-band cb-flow-band--c"></div>
          <div class="cb-flow-bypass"></div>
        </div>
      </div>

      <div class="cb-lower" data-narr="collect-flask">
        <svg class="cb-flask-svg" viewBox="0 0 200 104" role="img" aria-label="Glass stopcock and collecting conical flask">
          <!-- Tapered glass stem -->
          <path d="M56 2 L82 2 L74 26 L64 26 Z" fill="var(--sim-glass)" fill-opacity="0.28" stroke="var(--sim-stroke)" stroke-width="2.5" stroke-linejoin="round"/>
          <!-- Stopcock barrel + rotatable handle -->
          <rect x="55" y="12" width="28" height="10" rx="4" fill="var(--sim-surface-raised)" stroke="var(--sim-stroke)" stroke-width="2"/>
          <g class="cb-tap" transform="translate(86, 17)">
            <rect class="cb-tap-arm" x="-11" y="-4" width="22" height="8" rx="4" fill="var(--sim-accent)" stroke="var(--sim-stroke)" stroke-width="1.8"/>
          </g>
          <!-- Animated falling droplet -->
          <circle class="cb-drop" cx="69" cy="30" r="5" fill="var(--sim-good)" opacity="0"/>
          <!-- Conical flask outer glass (crisp stroke in both light & dark themes) -->
          <defs>
            <clipPath id="cb-flask-clip">
              <path d="M58 46 L80 46 L102 94 Q104 99 98 99 L40 99 Q34 99 36 94 Z"/>
            </clipPath>
          </defs>
          <path d="M56 44 L82 44 L80 49 L104 94 Q106 101 99 101 L39 101 Q32 101 34 94 L58 49 Z"
                fill="var(--sim-bg-surface)" fill-opacity="0.88" stroke="var(--sim-stroke)" stroke-width="2.8" stroke-linejoin="round"/>
          <rect class="cb-flask-liq" x="30" y="100" width="78" height="0" clip-path="url(#cb-flask-clip)" fill="var(--sim-warning)" fill-opacity="0.82"/>
          <!-- Glass highlight streak -->
          <path d="M59 54 L46 88" stroke="var(--sim-glass)" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
        </svg>
        <span class="cb-frac-pill" data-show="false">Fraction 1</span>
      </div>
    </div>

    <div class="cb-tray-side">
      <div class="cb-tray-head">Parts tray (tap to pack)</div>
      <div class="cb-tray" data-narr="parts-tray">
        ${trayHtml}
      </div>
      <div class="cb-actions">
        <button type="button" class="cb-btn cb-btn--run" data-action="run" data-narr="run-btn">Run</button>
        <button type="button" class="cb-btn cb-btn--reset" data-action="reset">Reset</button>
      </div>
    </div>
  </div>

  <div class="cb-status" data-tone="neutral" aria-live="polite">Pack bottom-up, then tap Run.</div>
</div>`;
}

const CSS = SIM_LOOK_DOM_CSS + SIM_WORLD_CSS + `
.cb-wrap {
  ${labCssTokens()}
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 10px;
  color: var(--sim-label);
}
.cb-grid {
  display: grid;
  grid-template-columns: 224px minmax(0, 1fr);
  gap: 10px;
  align-items: start;
}
.cb-col-side {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}
.cb-tube {
  position: relative;
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 22px;
  gap: 5px;
  padding: 6px;
  border: 3px solid var(--sim-stroke);
  border-radius: 14px 14px 10px 10px;
  background: color-mix(in oklab, var(--sim-glass) 16%, var(--sim-bg-surface));
  overflow: hidden;
}
.cb-bore {
  display: flex;
  flex-direction: column-reverse;
  gap: 4px;
  position: relative;
  z-index: 2;
  min-width: 0;
}
.cb-slot {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 40px;
  padding: 4px 8px;
  border-radius: 9px;
  border: 2px dashed color-mix(in oklab, var(--sim-stroke) 72%, transparent);
  background: color-mix(in oklab, var(--sim-bg-cell) 70%, transparent);
  color: var(--sim-label-muted);
  font: inherit;
  font-size: 17px;
  font-weight: 700;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.2s ease;
}
.cb-slot:disabled {
  cursor: default;
  opacity: 1;
}
.cb-slot[data-selected="true"] {
  border-style: solid;
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
}
.cb-slot[data-filled="true"] {
  border-style: solid;
  border-color: var(--sim-stroke);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  color: var(--sim-label);
}
.cb-slot[data-part="solid"] {
  background: color-mix(in oklab, var(--sim-bg-surface) 92%, var(--sim-label) 8%);
}
.cb-slot[data-part="mixture"] {
  background: color-mix(in oklab, var(--sim-good) 26%, var(--sim-bg-surface));
  border-color: var(--sim-good);
}
.cb-slot[data-part="solvent"] {
  background: color-mix(in oklab, var(--sim-series-1) 24%, var(--sim-bg-surface));
  border-color: var(--sim-series-1);
}
.cb-slot[data-part="plug"],
.cb-slot[data-part="plugtop"] {
  background: color-mix(in oklab, var(--sim-warning) 20%, var(--sim-bg-surface));
}
.cb-slot-num {
  display: inline-grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: color-mix(in oklab, var(--sim-stroke) 22%, var(--sim-bg-surface));
  color: var(--sim-label);
  font-size: 17px;
  font-weight: 800;
  flex: 0 0 auto;
}
.cb-slot-label {
  flex: 1 1 auto;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.cb-adsorb-badge {
  display: none;
  align-items: center;
  gap: 3px;
  padding: 1px 6px;
  border-radius: 999px;
  border: 2px solid var(--sim-accent);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font-size: 17px;
  font-weight: 800;
  flex: 0 0 auto;
}
.cb-adsorb-svg { width: 22px; height: 16px; display: block; }
.sim-ui[data-step="1"] .cb-adsorb-badge { display: inline-flex; }
.sim-ui[data-step="1"] .cb-slot[data-slot="1"] {
  border-style: solid;
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
}
.cb-slot[data-pulse="true"] {
  border-style: solid;
  border-color: var(--sim-good);
  box-shadow: 0 0 0 2px color-mix(in oklab, var(--sim-good) 35%, transparent);
}

/* Dedicated slim glass bore flow track beside slot labels (never obscures text) */
.cb-flow-rail {
  position: relative;
  width: 22px;
  border-radius: 8px;
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
  background: color-mix(in oklab, var(--sim-bg-surface) 75%, var(--sim-glass));
  overflow: hidden;
}
.cb-flow-band,
.cb-flow-bypass {
  position: absolute;
  left: 2px;
  right: 2px;
  height: 15px;
  border-radius: 4px;
  opacity: 0;
}
.cb-flow-band--a { background: color-mix(in oklab, var(--sim-good) 65%, var(--sim-warning)); }
.cb-flow-band--b { background: var(--sim-good); }
.cb-flow-band--c { background: color-mix(in oklab, var(--sim-warning) 70%, var(--sim-good)); }
.cb-flow-bypass  { background: var(--sim-good); height: 22px; border: 2px solid var(--sim-error); }

/* Lower SVG stopcock + conical flask */
.cb-lower {
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: flex-start;
}
.cb-flask-svg {
  width: 184px;
  height: 96px;
  display: block;
}
.cb-frac-pill {
  position: absolute;
  right: 2px;
  bottom: 16px;
  padding: 3px 9px;
  border-radius: 999px;
  border: 2px solid var(--sim-good);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font-size: 17px;
  font-weight: 800;
  opacity: 0;
  transition: opacity 0.25s ease;
}
.cb-frac-pill[data-show="true"] { opacity: 1; }

/* Right side: tappable 5-card tray + Run / Reset */
.cb-tray-side {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  padding: 6px 8px;
  border-radius: 12px;
  border: 2px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
}
.cb-tray-head {
  font-size: 17px;
  font-weight: 800;
  color: var(--sim-label);
  background: var(--sim-bg-surface);
  line-height: 1.15;
}
.cb-tray {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.cb-card {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 44px;
  padding: 5px 10px;
  border-radius: 11px;
  border: 2.5px solid var(--sim-stroke);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  color: var(--sim-label);
  font: inherit;
  font-size: 17px;
  font-weight: 800;
  text-align: left;
  cursor: pointer;
  transition: opacity 0.2s ease, border-color 0.2s ease, transform 0.15s ease;
}
.cb-card:hover:not(:disabled) {
  border-color: var(--sim-accent);
}
.cb-card[data-placed="true"] {
  opacity: 0.52;
  border-style: dashed;
  cursor: default;
}
.cb-ico { width: 24px; height: 24px; flex: 0 0 auto; }
.cb-card-name { flex: 1 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.cb-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  margin-top: 2px;
}
.cb-btn {
  min-height: 44px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 2.5px solid var(--sim-stroke);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  color: var(--sim-label);
  font: inherit;
  font-size: 18px;
  font-weight: 800;
  cursor: pointer;
}
.cb-btn--run {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}
.cb-btn:focus-visible,
.cb-card:focus-visible,
.cb-slot:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}

/* Status banner */
.cb-status {
  padding: 6px 10px;
  border-radius: 10px;
  border: 2px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font-size: 17px;
  font-weight: 800;
  line-height: 1.2;
}
.cb-status[data-tone="good"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
}
.cb-status[data-tone="error"] {
  border-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 16%, var(--sim-bg-surface));
}

/* Focus cues (active only during narration) */
[data-narr-on~="build-slots"] [data-narr="build-slots"],
[data-narr-on~="parts-tray"] [data-narr="parts-tray"],
[data-narr-on~="run-btn"] [data-narr="run-btn"],
[data-narr-on~="adsorbent-slot"] [data-narr="adsorbent-slot"],
[data-narr-on~="top-wool-slot"] [data-narr="top-wool-slot"],
[data-narr-on~="mixture-slot"] [data-narr="mixture-slot"],
[data-narr-on~="collect-flask"] [data-narr="collect-flask"] {
  outline: 3px solid var(--sim-annot, var(--sim-accent));
  outline-offset: 2px;
}

/* Portrait layout: compact 2-column with zero truncation & >= 14px text throughout */
.sim-dom-root--portrait .cb-wrap { padding: 5px; gap: 5px; }
.sim-dom-root--portrait .cb-grid { grid-template-columns: 176px minmax(0, 1fr); gap: 5px; }
.sim-dom-root--portrait .cb-tube { grid-template-columns: minmax(0, 1fr) 12px; gap: 3px; padding: 4px; }
.sim-dom-root--portrait .cb-flow-rail { width: 12px; }
.sim-dom-root--portrait .cb-slot { padding: 3px 4px; gap: 4px; font-size: 14px; min-height: 46px; }
.sim-dom-root--portrait .cb-slot-num { width: 18px; height: 18px; font-size: 14px; }
.sim-dom-root--portrait .cb-slot-label { white-space: normal; overflow: visible; text-overflow: clip; line-height: 1.08; }
.sim-dom-root--portrait .cb-adsorb-badge { padding: 1px 3px; border-width: 1.5px; }
.sim-dom-root--portrait .cb-adsorb-svg { width: 16px; height: 12px; }
.sim-dom-root--portrait .cb-adsorb-badge span { display: none; }
.sim-dom-root--portrait .cb-tray-side { padding: 5px 5px; gap: 5px; }
.sim-dom-root--portrait .cb-card { padding: 4px 5px; gap: 5px; font-size: 15px; min-height: 46px; }
.sim-dom-root--portrait .cb-card-name { white-space: normal; overflow: visible; text-overflow: clip; line-height: 1.1; }
.sim-dom-root--portrait .cb-ico { width: 18px; height: 18px; }
.sim-dom-root--portrait .cb-tray-head { font-size: 15px; }
.sim-dom-root--portrait .cb-btn { font-size: 15.5px; min-height: 46px; padding: 5px 6px; }
.sim-dom-root--portrait .cb-status { font-size: 15px; padding: 5px 8px; }
.sim-dom-root--portrait .cb-flask-svg { width: 144px; height: 76px; }
.sim-dom-root--portrait .cb-frac-pill { font-size: 14.5px; padding: 2px 6px; }
`;

export class ColumnBuildScene extends withBeats(DomSimulation) {
  static WIDTH = 520;
  static HEIGHT = 430;
  static PORTRAIT_WIDTH = 360;
  static PORTRAIT_HEIGHT = 472;
  static FIT = true;
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL = 'Interactive column chromatography builder: five bottom-up column slots beside a five-part tray, with Run and Reset buttons. Packing in the right order splits the mixture into Fraction 1; placing the mixture below the packing demonstrates why separation fails.';
  static CONTROLS = [];
  static WORLDS = {
    'empty-tray':    { label: { en: 'Empty column' },  params: { preset: 'empty' } },
    'correct-build': { label: { en: 'Correct build' }, params: { preset: 'correct' } },
  };

  async setup() {
    this._slots = [null, null, null, null, null]; // bottom (0) -> top (4)
    this._selectedSlot = -1;
    this._unsafeRefused = 0;
    this._failureKind = 'none';
    this._runOutcome = 'idle'; // 'idle' | 'ok' | 'refused'
    this._animHandle = 0;
    this._pulseHandle = 0;
    this._worldApplied = false;

    await super.setup();
    this.render({ css: CSS, html: buildHtml() });
    applyToneInks(this.root);

    this._slotEls = [...this.root.querySelectorAll('.cb-slot')];
    this._cardEls = [...this.root.querySelectorAll('.cb-card')];
    this._runBtn = this.root.querySelector('.cb-btn--run');
    this._resetBtn = this.root.querySelector('.cb-btn--reset');
    this._statusEl = this.root.querySelector('.cb-status');
    this._fracPill = this.root.querySelector('.cb-frac-pill');
    this._tapArm = this.root.querySelector('.cb-tap-arm');
    this._dropEl = this.root.querySelector('.cb-drop');
    this._flaskLiq = this.root.querySelector('.cb-flask-liq');
    this._bandA = this.root.querySelector('.cb-flow-band--a');
    this._bandB = this.root.querySelector('.cb-flow-band--b');
    this._bandC = this.root.querySelector('.cb-flow-band--c');
    this._bypassEl = this.root.querySelector('.cb-flow-bypass');

    this._slotEls.forEach((btn) => {
      btn.addEventListener('click', () => this._onSlotTap(Number(btn.dataset.slot)));
    });
    this._cardEls.forEach((btn) => {
      btn.addEventListener('click', () => this._onCardTap(btn.dataset.part));
    });
    this._runBtn?.addEventListener('click', () => this._onRunTap());
    this._resetBtn?.addEventListener('click', () => this._resetBuild(true));

    this.onStep(this.stepIndex ?? 0);
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  narrationFocus(focus) {
    narrOn(this, focus);
  }

  _placedCount() {
    return this._slots.filter(Boolean).length;
  }

  _isValidOrder() {
    return CORRECT_ORDER.every((id, i) => this._slots[i] === id);
  }

  worldValues() {
    return {
      ...super.worldValues(),
      partsPlaced: this._placedCount(),
      validOrder: this._isValidOrder() ? 1 : 0,
      unsafeRefused: this._unsafeRefused ? 1 : 0,
      failureKind: this._failureKind,
    };
  }

  applyWorldParams(params) {
    if (!params) return;
    this._worldApplied = true;
    if (params.preset === 'correct') {
      this._applyPreset('correct', false);
    } else if (params.preset === 'empty') {
      this._applyPreset('empty', false);
    }
  }

  setWorld(id, opts = {}) {
    return super.setWorld(id, opts);
  }

  onStep(stepIdx) {
    this._cancelAnim();
    this._cancelPulse();
    if (stepIdx === 0) {
      if (!this._worldApplied) {
        this._applyPreset('empty', true);
      } else {
        this._paint();
      }
      this._runSlotPulse([0, 1, 2, 3, 4], 550);
    } else if (stepIdx === 1) {
      this._worldApplied = false;
      this._clearRunVisuals();
      this._setStatus('Silica/alumina grips on its surface. Load mixture above.', 'neutral');
      this._paint();
      this._runSlotPulse([2, 3], 650);
    } else {
      this._worldApplied = false;
      this._applyPreset('correct', true);
      this._playGoodRun();
    }
    this.refit?.();
  }

  _applyPreset(preset, notify) {
    this._cancelAnim();
    this._clearRunVisuals();
    this._selectedSlot = -1;
    this._unsafeRefused = 0;
    this._failureKind = 'none';
    this._runOutcome = 'idle';
    if (preset === 'correct') {
      this._slots = [...CORRECT_ORDER];
      this._setStatus('Order packed bottom-up. Tap Run to separate.', 'good');
      if (notify) this.worldChanged?.('correct-build', { preset: 'correct' }, 'beat');
    } else {
      this._slots = [null, null, null, null, null];
      this._setStatus('Pack bottom-up, then tap Run.', 'neutral');
      if (notify) this.worldChanged?.('empty-tray', { preset: 'empty' }, 'beat');
    }
    this._paint();
  }

  _resetBuild(emit) {
    this._applyPreset('empty', false);
    if (emit) this.worldChanged?.('empty-tray', this.worldValues(), 'user');
  }

  _onSlotTap(idx) {
    if (!this._slots[idx]) return;
    this._cancelAnim();
    this._clearRunVisuals();
    // Return placed part back to tray
    this._slots[idx] = null;
    this._selectedSlot = -1;
    this._unsafeRefused = 0;
    this._failureKind = 'none';
    this._runOutcome = 'idle';
    this._setStatus(`Placed ${this._placedCount()} of 5. Tap Run anytime to test.`, 'neutral');
    this._paint();
  }

  _onCardTap(partId) {
    if (this._slots.includes(partId)) return;
    const target = this._slots.indexOf(null);
    if (target < 0) return;
    this._cancelAnim();
    this._clearRunVisuals();
    this._slots[target] = partId;
    this._selectedSlot = -1;
    this._unsafeRefused = 0;
    this._failureKind = 'none';
    this._runOutcome = 'idle';
    const n = this._placedCount();
    this._setStatus(n === 5 ? 'All 5 packed — tap Run.' : `Placed ${n} of 5. Tap Run anytime to test.`, 'neutral');
    this._paint();
  }

  _classifyFailure() {
    if (this._isValidOrder()) return 'none';
    const iMix = this._slots.indexOf('mixture');
    const iSolid = this._slots.indexOf('solid');
    const iSolv = this._slots.indexOf('solvent');
    if (iMix >= 0 && iSolid >= 0 && iMix < iSolid) return 'mixture-below-packing';
    if (this._slots[0] !== 'plug') return 'missing-plug';
    if (iSolv >= 0 && iMix >= 0 && iSolv < iMix) return 'solvent-below-mixture';
    return 'other-order';
  }

  _onRunTap() {
    this._cancelAnim();
    if (this._placedCount() === 0) {
      this._unsafeRefused = 1;
      this._failureKind = 'other-order';
      this._runOutcome = 'refused';
      this._setStatus('Column is empty — pack parts first.', 'error');
      this._paint();
      this.worldChanged?.(this.currentWorld() ?? 'empty-tray', this.worldValues(), 'user');
      return;
    }

    const kind = this._classifyFailure();
    if (kind === 'none') {
      this._unsafeRefused = 0;
      this._failureKind = 'none';
      this._runOutcome = 'ok';
      this._playGoodRun();
      this._paint();
      this.worldChanged?.('correct-build', this.worldValues(), 'user');
      return;
    }

    // Unsafe order: Run stays tappable, refuses separation & shows concrete failure!
    this._unsafeRefused = 1;
    this._failureKind = kind;
    this._runOutcome = 'refused';

    if (kind === 'mixture-below-packing') {
      this._setStatus('Mixture bypassed packing — no separation', 'error');
      this._playUnsafeBypass();
    } else if (kind === 'missing-plug') {
      this._setStatus('Missing bottom glass wool — packing leaks', 'error');
      this._playUnsafeBypass();
    } else if (kind === 'solvent-below-mixture') {
      this._setStatus('Eluent below mixture — cannot wash down', 'error');
      this._playUnsafeBypass();
    } else {
      this._setStatus('Unsafe order — pack bottom-up cleanly', 'error');
      this._playUnsafeBypass();
    }
    this._paint();
    this.worldChanged?.(this.currentWorld() ?? 'empty-tray', this.worldValues(), 'user');
  }

  _setStatus(text, tone = 'neutral') {
    if (!this._statusEl) return;
    this._statusEl.textContent = text;
    this._statusEl.dataset.tone = tone;
  }

  _clearRunVisuals() {
    if (this._tapArm) this._tapArm.setAttribute('transform', 'rotate(0)');
    if (this._dropEl) {
      this._dropEl.setAttribute('opacity', '0');
      this._dropEl.setAttribute('cy', '30');
    }
    if (this._flaskLiq) {
      this._flaskLiq.setAttribute('y', '100');
      this._flaskLiq.setAttribute('height', '0');
    }
    if (this._fracPill) this._fracPill.dataset.show = 'false';
    for (const el of [this._bandA, this._bandB, this._bandC, this._bypassEl]) {
      if (el?.style) {
        el.style.opacity = '0';
        el.style.top = '0%';
      }
    }
  }

  _playGoodRun() {
    this._clearRunVisuals();
    this._setStatus('Separating downward — Fraction 1 collected.', 'good');
    const durMs = 900;

    const applyFrame = (p) => {
      const e = inOutSine(p);
      if (this._tapArm) this._tapArm.setAttribute('transform', `rotate(${(90 * Math.min(1, p * 3)).toFixed(1)})`);
      if (this._bandA?.style) {
        this._bandA.style.opacity = String(Math.min(1, p * 3).toFixed(2));
        this._bandA.style.top = `${(36 + e * 14).toFixed(1)}%`;
      }
      if (this._bandB?.style) {
        this._bandB.style.opacity = String(Math.min(1, p * 3).toFixed(2));
        this._bandB.style.top = `${(38 + e * 30).toFixed(1)}%`;
      }
      if (this._bandC?.style) {
        this._bandC.style.opacity = String(Math.min(1, p * 3).toFixed(2));
        this._bandC.style.top = `${(40 + e * 46).toFixed(1)}%`;
      }
      if (this._dropEl) {
        const dp = (p * 2.5) % 1;
        this._dropEl.setAttribute('fill', 'var(--sim-warning)');
        this._dropEl.setAttribute('cy', (30 + dp * 44).toFixed(1));
        this._dropEl.setAttribute('opacity', p > 0.2 && p < 0.96 ? '1' : '0');
      }
      if (this._flaskLiq) {
        const fillH = Math.max(0, (p - 0.25) / 0.75) * 32;
        this._flaskLiq.setAttribute('fill', 'var(--sim-warning)');
        this._flaskLiq.setAttribute('y', (100 - fillH).toFixed(1));
        this._flaskLiq.setAttribute('height', fillH.toFixed(1));
      }
      if (this._fracPill) {
        this._fracPill.textContent = 'Fraction 1';
        this._fracPill.dataset.show = p >= 0.72 ? 'true' : 'false';
      }
    };

    if (reducedMotion()) {
      applyFrame(1);
      return;
    }
    this.animateFor?.(durMs + 140);
    let t0 = null;
    const stepFrame = (ts) => {
      if (t0 === null) t0 = ts;
      const p = Math.min(1, (ts - t0) / durMs);
      applyFrame(p);
      if (p < 1) this._animHandle = requestAnimationFrame(stepFrame);
      else this._animHandle = 0;
    };
    this._animHandle = requestAnimationFrame(stepFrame);
  }

  _playUnsafeBypass() {
    this._clearRunVisuals();
    const durMs = 600;

    const applyFrame = (p) => {
      const e = inOutSine(p);
      if (this._tapArm) this._tapArm.setAttribute('transform', `rotate(${(90 * Math.min(1, p * 3)).toFixed(1)})`);
      if (this._bypassEl?.style) {
        this._bypassEl.style.opacity = String(p < 0.95 ? 0.92 : 0.45);
        this._bypassEl.style.top = `${(62 + e * 26).toFixed(1)}%`;
      }
      if (this._dropEl) {
        const dp = (p * 2.2) % 1;
        this._dropEl.setAttribute('fill', 'var(--sim-good)');
        this._dropEl.setAttribute('cy', (30 + dp * 46).toFixed(1));
        this._dropEl.setAttribute('opacity', p < 0.95 ? '1' : '0');
      }
      if (this._flaskLiq) {
        const fillH = e * 30;
        this._flaskLiq.setAttribute('fill', 'var(--sim-good)');
        this._flaskLiq.setAttribute('y', (100 - fillH).toFixed(1));
        this._flaskLiq.setAttribute('height', fillH.toFixed(1));
      }
      if (this._fracPill) {
        this._fracPill.textContent = 'Unseparated';
        this._fracPill.dataset.show = p >= 0.55 ? 'true' : 'false';
      }
    };

    if (reducedMotion()) {
      applyFrame(1);
      return;
    }
    this.animateFor?.(durMs + 140);
    let t0 = null;
    const stepFrame = (ts) => {
      if (t0 === null) t0 = ts;
      const p = Math.min(1, (ts - t0) / durMs);
      applyFrame(p);
      if (p < 1) this._animHandle = requestAnimationFrame(stepFrame);
      else this._animHandle = 0;
    };
    this._animHandle = requestAnimationFrame(stepFrame);
  }

  _runSlotPulse(indices, durMs) {
    if (reducedMotion() || !this._slotEls?.length) return;
    this.animateFor?.(durMs + 120);
    let t0 = null;
    const frame = (ts) => {
      if (t0 === null) t0 = ts;
      const p = Math.min(1, (ts - t0) / durMs);
      for (let i = 0; i < this._slotEls.length; i++) {
        const active = indices.includes(i) && p > 0.1 && p < 0.92;
        this._slotEls[i].dataset.pulse = active ? 'true' : 'false';
      }
      if (p < 1) {
        this._pulseHandle = requestAnimationFrame(frame);
      } else {
        this._pulseHandle = 0;
        for (const el of this._slotEls) el.dataset.pulse = 'false';
      }
    };
    this._pulseHandle = requestAnimationFrame(frame);
  }

  _cancelAnim() {
    if (this._animHandle) {
      cancelAnimationFrame(this._animHandle);
      this._animHandle = 0;
    }
  }

  _cancelPulse() {
    if (this._pulseHandle) {
      cancelAnimationFrame(this._pulseHandle);
      this._pulseHandle = 0;
    }
    if (this._slotEls) {
      for (const el of this._slotEls) el.dataset.pulse = 'false';
    }
  }

  _paint() {
    if (!this._slotEls) return;
    const labelById = Object.fromEntries(PARTS.map((p) => [p.id, p.label]));
    this._slotEls.forEach((btn, idx) => {
      const pid = this._slots[idx];
      const emptyText = (idx === 1 && this.stepIndex === 1) ? 'Adsorbent' : 'Empty';
      btn.dataset.filled = pid ? 'true' : 'false';
      btn.dataset.part = pid || '';
      btn.dataset.selected = 'false';
      btn.disabled = !pid;
      btn.setAttribute('aria-label', pid ? `Slot ${idx + 1}: ${labelById[pid]}, tap to remove` : `Slot ${idx + 1}: ${emptyText}`);
      const lbl = btn.querySelector('.cb-slot-label');
      if (lbl) {
        lbl.textContent = pid ? labelById[pid] : emptyText;
      }
    });
    this._cardEls.forEach((btn) => {
      const pid = btn.dataset.part;
      const placed = this._slots.includes(pid);
      btn.dataset.placed = placed ? 'true' : 'false';
      btn.disabled = placed;
      const nameEl = btn.querySelector('.cb-card-name');
      if (nameEl && labelById[pid]) {
        nameEl.textContent = placed ? `✓ ${labelById[pid]}` : labelById[pid];
      }
    });
    if (this._resetBtn) {
      this._resetBtn.disabled = this._placedCount() === 0 && this._runOutcome === 'idle';
    }
  }

  testState() {
    return {
      step: this.stepIndex,
      partsPlaced: this._placedCount(),
      validOrder: this._isValidOrder(),
      unsafeRefused: this._unsafeRefused,
      failureKind: this._failureKind,
      outcome: this._runOutcome,
    };
  }

  destroy() {
    this._cancelAnim();
    this._cancelPulse();
    super.destroy();
  }
}
