/**
 * ThreeSeparatorsScene.js - blk-l02-s09 (3 beats, closing synthesis across L01 & L02).
 *
 * Three animated mini-apparatus panels side by side:
 *   1. Prism (upright apex UP, base DOWN; white ray from left fans rightward with
 *      RED at TOP least bent and VIOLET at BOTTOM most bent — matches SpectrumApparatus.js)
 *   2. Column (packed vertical tube; green leaf extract separates downward by surface grip
 *      into 3 resolved bands + emerging droplet)
 *   3. Charged plates (left -> right, + plate TOP, - plate BOTTOM; positive canal ions
 *      curve DOWNWARD toward the negative plate — matches DischargeTube.js)
 *
 * Shuffled property chips (0/3 aligned under their matching panels):
 *   Surface grip | Charge and mass | Wavelength bend
 *
 * Focus IDs (blk-l02-s09.md):
 *   panel-prism, panel-column, panel-plates, property-chips, shared-rule
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { esc } from 'simulations/base/SimUi.js';
import { SIM_LOOK_DOM_CSS, applyToneInks, burst } from 'simulations/base/kit/SimLookDom.js';
import { clamp01 } from 'simulations/base/kit/SimLook.js';
import { SIM_WORLD_CSS } from 'simulations/base/kit/SimWorld.js';
import { narrOn } from 'simulations/base/kit/SimNarration.js';
import { labCssTokens } from '../shared/LabBackdrop.js';

const SWEEP_MS = 800;
const RIBBON_MS = 620;
const SNAP_MS = 400;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // b0: synchronized 0.8s motion sweep across all 3 panels
  [{ idx: 1, dwellMs: null }], // b1: shuffled property chips active; tap chip + panel to match
  [{ idx: 2, dwellMs: null }], // b2: all 3 matched + 0.6s left-to-right glow sweep on shared rule
];

// Shuffled order: 0/3 chips sit under their own matching panel!
// Panels order:  prism (wavelength) | column (grip) | plates (charge)
// Chips order:   grip               | charge        | wavelength
const CHIPS = [
  { id: 'grip', label: 'Surface grip' },
  { id: 'charge', label: 'Charge and mass' },
  { id: 'wavelength', label: 'Wavelength bend' },
];

const PANELS = [
  {
    id: 'prism',
    narr: 'panel-prism',
    name: 'Glass prism',
    travels: 'White light colours',
    right: 'wavelength',
    hint: 'A prism bends each colour of light by a different angle.',
  },
  {
    id: 'column',
    narr: 'panel-column',
    name: 'Packed column',
    travels: 'Leaf pigments',
    right: 'grip',
    hint: 'The solid packing holds each pigment with a different grip.',
  },
  {
    id: 'plates',
    narr: 'panel-plates',
    name: 'Charged plates',
    travels: 'Positive gas ions',
    right: 'charge',
    hint: 'Charged plates pull ions according to their charge and mass.',
  },
];

const SHARED_RULE = 'Medium treats parts differently \u2192 separate & read';

const easeOutCubic = (u) => 1 - ((1 - u) ** 3);
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Panel 1 SVG: Upright glass prism (apex UP, base DOWN), horizontal white ray left at y=30,
// internal ray bends slightly downward (30->34), ALL 5 exiting rays bend DOWNWARD toward the base:
// RED least bent (y2=40, top) -> ORANGE (50) -> GREEN (60) -> BLUE (71) -> VIOLET most bent (y2=82, bottom)
const PRISM_SVG = `
<svg class="ts-svg" viewBox="0 0 160 96" role="img" aria-label="Upright glass prism bending white light downward toward its base, with red least bent at the top and violet most bent at the bottom">
  <rect x="2" y="2" width="156" height="92" rx="8" class="ts-well"/>
  <!-- White incoming horizontal ray from left (y=30 -> left prism face at x=67.2) -->
  <line id="ts-pr-in" x1="8" y1="30" x2="67.2" y2="30" class="ts-ray-white"/>
  <!-- Upright glass prism: apex UP (74,14), base DOWN (46,80)-(102,80) -->
  <polygon points="74,14 46,80 102,80" class="ts-prism-glass"/>
  <!-- Internal ray refracted downward toward base (30 -> 34) -->
  <line id="ts-pr-mid" x1="67.2" y1="30" x2="82.5" y2="34" class="ts-ray-white" opacity="0.72"/>
  <!-- Refracted fan rightward: ALL 5 bend DOWNWARD toward base (Red least -> Violet most) -->
  <line id="ts-pr-r0" x1="82" y1="33" x2="132" y2="40" class="ts-ray ts-r-red"/>
  <line id="ts-pr-r1" x1="82.5" y1="34" x2="132" y2="50" class="ts-ray ts-r-org"/>
  <line id="ts-pr-r2" x1="83" y1="35" x2="132" y2="60" class="ts-ray ts-r-grn"/>
  <line id="ts-pr-r3" x1="83.5" y1="36" x2="132" y2="71" class="ts-ray ts-r-blu"/>
  <line id="ts-pr-r4" x1="84" y1="37" x2="132" y2="82" class="ts-ray ts-r-vio"/>
  <text x="145" y="45" text-anchor="middle" class="ts-svg-lbl ts-lbl-red">R</text>
  <text x="145" y="87" text-anchor="middle" class="ts-svg-lbl ts-lbl-vio">V</text>
</svg>`;

// Panel 2 SVG: Packed vertical column separating green extract downward + drop
const COLUMN_SVG = `
<svg class="ts-svg" viewBox="0 0 160 96" role="img" aria-label="Packed vertical column separating leaf pigments downward into three bands">
  <rect x="2" y="2" width="156" height="92" rx="8" class="ts-well"/>
  <!-- Glass column body -->
  <rect x="44" y="8" width="38" height="68" rx="9" class="ts-col-glass"/>
  <rect x="48" y="13" width="30" height="58" rx="5" class="ts-col-bed"/>
  <!-- Three pigment bands moving downward at different speeds -->
  <rect id="ts-col-b0" x="50" y="21" width="26" height="8" rx="3" class="ts-band-olive"/>
  <rect id="ts-col-b1" x="50" y="38" width="26" height="8" rx="3" class="ts-band-green"/>
  <rect id="ts-col-b2" x="50" y="56" width="26" height="8" rx="3" class="ts-band-yellow"/>
  <!-- Spout and falling drop -->
  <line x1="63" y1="76" x2="63" y2="83" class="ts-col-spout"/>
  <circle id="ts-col-drop" cx="63" cy="87" r="3.8" class="ts-band-yellow"/>
  <!-- Downward flow arrow on right -->
  <path d="M96 20 V68 M91 62 L96 69 L101 62" class="ts-flow-arrow"/>
  <text x="130" y="52" text-anchor="middle" class="ts-svg-lbl">Flow</text>
</svg>`;

// Panel 3 SVG: Charged plates LEFT -> RIGHT (+ top, - bottom, positive ions curve DOWNWARD)
const PLATES_SVG = `
<svg class="ts-svg" viewBox="0 0 160 96" role="img" aria-label="Charged plates with positive plate on top and negative plate on bottom bending positive ions downward">
  <rect x="2" y="2" width="156" height="92" rx="8" class="ts-well"/>
  <!-- Top + plate and Bottom - plate -->
  <rect x="44" y="10" width="76" height="9" rx="4" class="ts-plate-pos"/>
  <rect x="44" y="77" width="76" height="9" rx="4" class="ts-plate-neg"/>
  <text x="136" y="22" text-anchor="middle" class="ts-svg-sign ts-sign-pos">+</text>
  <text x="136" y="88" text-anchor="middle" class="ts-svg-sign ts-sign-neg">\u2212</text>
  <!-- Positive ion beam entering from LEFT and curving DOWNWARD toward - plate -->
  <path id="ts-ion-path" d="M 10 46 L 46 46 Q 94 46 138 72" class="ts-ion-track"/>
  <circle id="ts-ion-0" cx="30" cy="46" r="4.5" class="ts-ion-dot"/>
  <circle id="ts-ion-1" cx="76" cy="50" r="4.5" class="ts-ion-dot"/>
  <circle id="ts-ion-2" cx="122" cy="64" r="4.5" class="ts-ion-dot"/>
  <text x="20" y="34" text-anchor="middle" class="ts-svg-lbl">+</text>
</svg>`;

const PANEL_SVGS = {
  prism: PRISM_SVG,
  column: COLUMN_SVG,
  plates: PLATES_SVG,
};

function buildHtml() {
  const panelsHtml = PANELS.map((panel) => `
    <button type="button" class="sim-card ts-panel" data-panel="${panel.id}" data-narr="${panel.narr}" data-matched="false" aria-label="${esc(panel.name)} panel">
      <div class="ts-panel-head">
        <span class="ts-pname">${esc(panel.name)}</span>
        <span class="ts-pbadge" data-badge="${panel.id}" aria-hidden="true">\u2713</span>
      </div>
      <div class="ts-panel-body">
        <div class="ts-pic">${PANEL_SVGS[panel.id]}</div>
        <div class="ts-meta">
          <span class="ts-travels">${esc(panel.travels)}</span>
          <span class="ts-slot" data-slot="${panel.id}" data-filled="false">Match property\u2026</span>
        </div>
      </div>
    </button>
  `).join('');

  const chipsHtml = CHIPS.map((chip) => `
    <button type="button" class="ts-chip" data-chip="${chip.id}" aria-pressed="false" data-used="false">${esc(chip.label)}</button>
  `).join('');

  return `
  <div class="ts-wrap">
    <div class="ts-grid">${panelsHtml}</div>

    <div class="ts-tray" data-narr="property-chips">
      <div class="ts-chips" role="group" aria-label="Shuffled separating property chips">
        ${chipsHtml}
      </div>
      <button type="button" class="ts-replay" id="ts-replay" aria-label="Replay separator motion">Replay</button>
    </div>

    <p class="ts-hint" id="ts-hint" aria-live="polite">Tap a chip, then tap its matching separator.</p>

    <div class="ts-ribbon" id="ts-ribbon" data-narr="shared-rule" data-lit="false" aria-live="polite">
      <span class="ts-ribbon-sweep" id="ts-ribbon-sweep" aria-hidden="true"></span>
      <span class="ts-ribbon-txt">${esc(SHARED_RULE)}</span>
    </div>
  </div>`;
}

const CSS = SIM_LOOK_DOM_CSS + SIM_WORLD_CSS + `
.ts-wrap { ${labCssTokens()} display: flex; flex-direction: column; gap: 7px; }

/* 3-panel row (landscape) */
.ts-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
  align-items: stretch;
}
.ts-panel {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 7px;
  text-align: left;
  font: inherit;
  color: var(--sim-label);
  background: var(--sim-bg-surface);
  cursor: pointer;
  transition: border-color 0.2s ease, transform 0.2s ease, background 0.2s ease, box-shadow 0.2s ease;
}
.ts-panel:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }
[data-chip-picked] .ts-panel[data-matched="false"] {
  border-color: var(--sim-accent);
  box-shadow: 0 0 0 2px color-mix(in oklab, var(--sim-accent) 28%, transparent);
}
[data-chip-picked] .ts-panel[data-matched="false"]:hover {
  background: color-mix(in oklab, var(--sim-accent) 8%, var(--sim-bg-surface));
}
.ts-panel[data-matched="true"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 9%, var(--sim-bg-surface));
}
.ts-panel.is-snapped { animation: tsSnap 0.4s ease; }
.ts-panel.is-shake { animation: tsShake 0.36s ease; }
@keyframes tsSnap {
  0% { transform: scale(1); }
  45% { transform: scale(1.03); }
  100% { transform: scale(1); }
}
@keyframes tsShake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-5px); }
  65% { transform: translateX(5px); }
}

.ts-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.ts-pname { font-size: 16px; font-weight: 800; line-height: 1.15; color: var(--sim-label); }
.ts-pbadge {
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: var(--sim-radius-pill);
  font-size: 14px;
  font-weight: 800;
  background: var(--sim-good);
  color: var(--sim-ink-on-good, var(--sim-bg-deep));
  opacity: 0;
  transition: opacity 0.2s ease;
}
.ts-panel[data-matched="true"] .ts-pbadge { opacity: 1; }

.ts-panel-body { display: flex; flex-direction: column; gap: 5px; flex: 1 1 auto; }
.ts-pic { width: 100%; }
.ts-svg { width: 100%; height: 94px; display: block; }
.ts-meta { display: flex; flex-direction: column; gap: 4px; margin-top: auto; }
.ts-travels { font-size: 15px; font-weight: 600; color: var(--sim-label-muted); line-height: 1.15; }
.ts-slot {
  display: block;
  padding: 5px 7px;
  border-radius: var(--sim-radius-sm);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--sim-label-muted);
  background: var(--sim-bg-cell);
  border: 2px dashed color-mix(in oklab, var(--sim-stroke) 70%, transparent);
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}
.ts-slot[data-filled="true"] {
  border-style: solid;
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 16%, var(--sim-bg-surface));
  color: var(--sim-label);
}

/* SVG tokens */
.ts-well { fill: var(--sim-bg-deep); stroke: color-mix(in oklab, var(--sim-stroke) 65%, transparent); stroke-width: 1.8; }
.ts-ray-white { stroke: var(--sim-label); stroke-width: 3.4; stroke-linecap: round; }
.ts-prism-glass {
  fill: color-mix(in oklab, var(--sim-glass) 26%, transparent);
  stroke: var(--sim-glass);
  stroke-width: 2.5;
  stroke-linejoin: round;
}
.ts-ray { stroke-width: 3; stroke-linecap: round; }
.ts-r-red { stroke: var(--sim-series-6); }
.ts-r-org { stroke: var(--sim-series-8); }
.ts-r-grn { stroke: var(--sim-series-3); }
.ts-r-blu { stroke: var(--sim-series-1); }
.ts-r-vio { stroke: var(--sim-series-5); }
.ts-lbl-red { fill: var(--sim-series-6); }
.ts-lbl-vio { fill: var(--sim-series-5); }

.ts-col-glass {
  fill: color-mix(in oklab, var(--sim-glass) 16%, var(--sim-bg-surface));
  stroke: var(--sim-glass);
  stroke-width: 2.4;
}
.ts-col-bed { fill: color-mix(in oklab, var(--sim-warning) 16%, var(--sim-bg-cell)); }
.ts-col-spout { stroke: var(--sim-glass); stroke-width: 3; stroke-linecap: round; }
.ts-band-olive { fill: color-mix(in oklab, var(--sim-series-3) 58%, var(--sim-stroke)); }
.ts-band-green { fill: var(--sim-series-3); }
.ts-band-yellow { fill: var(--sim-series-2); }
.ts-flow-arrow { fill: none; stroke: var(--sim-label-muted); stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }

.ts-plate-pos {
  fill: color-mix(in oklab, var(--sim-series-6) 28%, transparent);
  stroke: var(--sim-series-6);
  stroke-width: 2.4;
}
.ts-plate-neg {
  fill: color-mix(in oklab, var(--sim-series-1) 28%, transparent);
  stroke: var(--sim-series-1);
  stroke-width: 2.4;
}
.ts-svg-sign { font: 800 22px/1 var(--sim-font); }
.ts-sign-pos { fill: var(--sim-series-6); }
.ts-sign-neg { fill: var(--sim-series-1); }
.ts-ion-track { fill: none; stroke: color-mix(in oklab, var(--sim-accent) 48%, transparent); stroke-width: 2.8; stroke-linecap: round; stroke-dasharray: 5 4; }
.ts-ion-dot { fill: var(--sim-accent); stroke: var(--sim-bg-deep); stroke-width: 1.2; }
.ts-svg-lbl { font: 800 20px/1 var(--sim-font); fill: var(--sim-label); }

/* Shuffled chip tray + Replay */
.ts-tray {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 6px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
}
.ts-chips {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  flex: 1 1 auto;
}
.ts-chip {
  font: inherit;
  font-size: 15px;
  font-weight: 800;
  min-height: 44px;
  padding: 6px 8px;
  border-radius: var(--sim-radius-pill);
  border: var(--sim-border);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  color: var(--sim-label);
  cursor: pointer;
  transition: background 0.16s ease, border-color 0.16s ease, opacity 0.16s ease, color 0.16s ease;
}
.ts-chip:hover:not([data-used="true"]) {
  background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface));
}
.ts-chip[aria-pressed="true"] {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  box-shadow: 0 0 0 3px color-mix(in oklab, var(--sim-accent) 32%, transparent);
}
.ts-chip[data-used="true"] {
  opacity: 0.42;
  border-style: dashed;
  cursor: default;
}
.ts-chip:focus-visible, .ts-replay:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }

.ts-replay {
  font: inherit;
  font-size: 15px;
  font-weight: 700;
  min-height: 44px;
  padding: 6px 10px;
  border-radius: var(--sim-radius-pill);
  border: var(--sim-border);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  cursor: pointer;
  flex: 0 0 auto;
}
.ts-replay:hover { background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface)); }

/* Compact hint line */
.ts-hint {
  margin: 0;
  padding: 4px 10px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid color-mix(in oklab, var(--sim-stroke) 45%, transparent);
  background: var(--sim-bg-surface);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--sim-label-muted);
}
.ts-hint[data-tone="warn"] { color: var(--sim-error); border-color: var(--sim-error); }
.ts-hint[data-tone="good"] { color: var(--sim-label); border-color: var(--sim-good); }

/* Shared rule ribbon */
.ts-ribbon {
  position: relative;
  overflow: hidden;
  padding: 9px 12px;
  border-radius: var(--sim-radius-md);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
  background: var(--sim-bg-cell);
  text-align: center;
  opacity: 0.5;
  transition: opacity 0.25s ease, border-color 0.25s ease, background 0.25s ease;
}
.ts-ribbon[data-lit="true"] {
  opacity: 1;
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  box-shadow: 0 0 0 2px color-mix(in oklab, var(--sim-accent) 30%, transparent);
}
.ts-ribbon-sweep {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(90deg, transparent, color-mix(in oklab, var(--sim-accent) 42%, transparent), transparent);
  transform: translateX(-110%);
  opacity: 0;
}
.ts-ribbon-txt {
  position: relative;
  font-size: 16px;
  font-weight: 800;
  line-height: 1.2;
  color: var(--sim-label);
}

/* Beat emphasis */
.sim-ui[data-step="0"] .ts-tray { opacity: 0.72; }
.sim-ui[data-step="1"] .ts-tray { border-color: var(--sim-accent); }
.sim-ui[data-step="2"] .ts-tray { opacity: 0.85; }

/* Focus cues (active only during narration) */
[data-narr-on~="panel-prism"] [data-narr="panel-prism"],
[data-narr-on~="panel-column"] [data-narr="panel-column"],
[data-narr-on~="panel-plates"] [data-narr="panel-plates"],
[data-narr-on~="property-chips"] [data-narr="property-chips"],
[data-narr-on~="shared-rule"] [data-narr="shared-rule"] {
  outline: 3px solid var(--sim-annot, var(--sim-accent));
  outline-offset: 2px;
}

/* Portrait (360px design -> horizontal compact cards, >= 17px text, <= 500px tall) */
.sim-dom-root--portrait .ts-wrap { gap: 4px; }
.sim-dom-root--portrait .ts-grid { grid-template-columns: minmax(0, 1fr); gap: 4px; }
.sim-dom-root--portrait .ts-panel { padding: 4px 6px; gap: 2px; }
.sim-dom-root--portrait .ts-panel-head { display: none; }
.sim-dom-root--portrait .ts-panel-body { flex-direction: row; align-items: center; gap: 7px; }
.sim-dom-root--portrait .ts-pic { width: 116px; flex: 0 0 auto; }
.sim-dom-root--portrait .ts-svg { height: 68px; }
.sim-dom-root--portrait .ts-meta { flex: 1 1 auto; margin-top: 0; gap: 3px; }
.sim-dom-root--portrait .ts-travels { font-size: 17px; font-weight: 800; color: var(--sim-label); }
.sim-dom-root--portrait .ts-slot { font-size: 17px; padding: 4px 7px; }
.sim-dom-root--portrait .ts-tray { flex-direction: column; align-items: stretch; gap: 5px; padding: 5px; }
.sim-dom-root--portrait .ts-chips { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 5px; }
.sim-dom-root--portrait .ts-chip { font-size: 17px; padding: 5px 8px; }
.sim-dom-root--portrait .ts-chip[data-chip="wavelength"] { grid-column: 1 / -1; }
.sim-dom-root--portrait .ts-replay { display: none; }
.sim-dom-root--portrait .ts-hint { display: none; }
.sim-dom-root--portrait .ts-ribbon { padding: 7px 9px; }
.sim-dom-root--portrait .ts-ribbon-txt { font-size: 17px; }

@media (prefers-reduced-motion: reduce) {
  .ts-panel, .ts-slot, .ts-chip, .ts-ribbon { transition: none; animation: none; }
}
`;

// Target endpoints for the 5 prism rays (ALL bending downward toward base: Red least -> Violet most)
const PRISM_RAYS = [
  { x1: 82, y1: 33, x2: 132, y2: 40 },
  { x1: 82.5, y1: 34, x2: 132, y2: 50 },
  { x1: 83, y1: 35, x2: 132, y2: 60 },
  { x1: 83.5, y1: 36, x2: 132, y2: 71 },
  { x1: 84, y1: 37, x2: 132, y2: 82 },
];

// Column bands: start at top (y=15) and separate downward to final y positions
const COL_FINAL_Y = [21, 38, 56];

// Quadratic Bezier point along the downward-curving ion beam: M10,46 L46,46 Q94,46 138,72
function ionPoint(u) {
  const t = clamp01(u);
  if (t <= 0.3) {
    const f = t / 0.3;
    return [10 + 36 * f, 46];
  }
  const s = (t - 0.3) / 0.7;
  const inv = 1 - s;
  const x = inv * inv * 46 + 2 * inv * s * 94 + s * s * 138;
  const y = inv * inv * 46 + 2 * inv * s * 46 + s * s * 72;
  return [x, y];
}

export class ThreeSeparatorsScene extends withBeats(DomSimulation) {
  static WIDTH = 540;
  static HEIGHT = 430;
  static PORTRAIT_WIDTH = 360;
  static PORTRAIT_HEIGHT = 492;
  static FIT = true;
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'Three separators side by side: upright glass prism fanning red at top to violet at bottom, packed column separating leaf pigments downward, and charged plates bending positive ions downward toward the negative plate, with shuffled property chips below.';

  async setup() {
    this._picked = null;
    this._matched = { prism: null, column: null, plates: null };
    this._lit = false;
    this._celebrated = false;
    this._sweepHandle = 0;
    this._ribbonHandle = 0;
    this._sweepProg = 1;

    await super.setup();
    this.render({ css: CSS, html: buildHtml() });
    applyToneInks(this.root);

    this._elPanels = Object.fromEntries(
      PANELS.map((p) => [p.id, this.root.querySelector(`[data-panel="${p.id}"]`)]),
    );
    this._elSlots = Object.fromEntries(
      PANELS.map((p) => [p.id, this.root.querySelector(`[data-slot="${p.id}"]`)]),
    );
    this._elChips = Object.fromEntries(
      CHIPS.map((item) => [item.id, this.root.querySelector(`[data-chip="${item.id}"]`)]),
    );
    this._elHint = this.root.querySelector('#ts-hint');
    this._elRibbon = this.root.querySelector('#ts-ribbon');
    this._elRibbonSweep = this.root.querySelector('#ts-ribbon-sweep');
    this._elReplay = this.root.querySelector('#ts-replay');

    // Animated SVG nodes
    this._prIn = this.root.querySelector('#ts-pr-in');
    this._prMid = this.root.querySelector('#ts-pr-mid');
    this._prRays = [0, 1, 2, 3, 4].map((i) => this.root.querySelector(`#ts-pr-r${i}`));
    this._colBands = [0, 1, 2].map((i) => this.root.querySelector(`#ts-col-b${i}`));
    this._colDrop = this.root.querySelector('#ts-col-drop');
    this._ionDots = [0, 1, 2].map((i) => this.root.querySelector(`#ts-ion-${i}`));

    this._onClick = (e) => {
      const target = e?.target;
      if (!target?.closest) return;
      if (target.closest('#ts-replay')) {
        this._playSweep(['prism', 'column', 'plates']);
        return;
      }
      const chipBtn = target.closest('[data-chip]');
      if (chipBtn) {
        this._pickChip(chipBtn.dataset.chip);
        return;
      }
      const panelBtn = target.closest('[data-panel]');
      if (panelBtn) {
        this._tapPanel(panelBtn.dataset.panel);
      }
    };

    this.root.addEventListener('click', this._onClick);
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
    this._cancelAnims();
    this._picked = null;

    if (stepIdx === 0) {
      this._matched = { prism: null, column: null, plates: null };
      this._lit = false;
      this._setHint('Watch all three separators spread their parts at different rates.', 'neutral');
      this._syncDom();
      this._playSweep(['prism', 'column', 'plates']);
    } else if (stepIdx === 1) {
      this._matched = { prism: null, column: null, plates: null };
      this._lit = false;
      this._celebrated = false;
      this._setHint('Tap a shuffled property chip below, then tap its panel.', 'neutral');
      this._syncDom();
      this._renderSweepPose(['prism', 'column', 'plates'], 1);
    } else {
      // Strictly beat-derived: b2 shows all 3 matched and illuminates shared rule with 0.6s sweep
      this._matched = { prism: 'wavelength', column: 'grip', plates: 'charge' };
      this._lit = true;
      this._setHint('All three separators share one rule.', 'good');
      this._syncDom();
      this._playSweep(['prism', 'column', 'plates']);
      this._playRibbonGlow();
    }
    this.refit?.();
  }

  _setHint(text, tone = 'neutral') {
    if (!this._elHint) return;
    this._elHint.textContent = text;
    if (this._elHint.dataset) this._elHint.dataset.tone = tone;
  }

  _pickChip(chipId) {
    const alreadyUsed = Object.values(this._matched).includes(chipId);
    if (alreadyUsed) return;
    this._picked = this._picked === chipId ? null : chipId;
    if (this._picked) {
      const label = CHIPS.find((item) => item.id === chipId)?.label ?? chipId;
      this._setHint(`Selected "${label}" — now tap its separator panel.`, 'neutral');
    } else {
      this._setHint('Tap a shuffled property chip below, then tap its panel.', 'neutral');
    }
    this._syncDom();
  }

  _tapPanel(panelId) {
    const panel = PANELS.find((p) => p.id === panelId);
    if (!panel) return;
    if (this._matched[panelId]) {
      this._playSweep([panelId]);
      return;
    }
    if (!this._picked) {
      this._setHint('Tap a property chip below first, then tap a panel.', 'neutral');
      this._playSweep([panelId]);
      return;
    }

    const panelEl = this._elPanels[panelId];
    if (this._picked === panel.right) {
      this._matched[panelId] = this._picked;
      this._picked = null;
      this._triggerClass(panelEl, 'is-snapped', SNAP_MS);
      this._playSweep([panelId]);

      const allDone = PANELS.every((p) => this._matched[p.id] === p.right);
      if (allDone) {
        this._lit = true;
        this._setHint('All three matched — the shared rule is now lit.', 'good');
        this._syncDom();
        this._playRibbonGlow();
        if (!this._celebrated && this._elRibbon) {
          this._celebrated = true;
          burst(this.root, 20, this._elRibbon);
        }
      } else {
        const label = CHIPS.find((item) => item.id === panel.right)?.label ?? '';
        this._setHint(`Matched: ${panel.name} uses ${label.toLowerCase()}.`, 'good');
        this._syncDom();
      }
    } else {
      this._triggerClass(panelEl, 'is-shake', 380);
      this._setHint(panel.hint, 'warn');
    }
  }

  _triggerClass(el, cls, ms) {
    if (!el?.classList) return;
    el.classList.remove(cls);
    // Force clean restart on repeated taps
    void el.offsetWidth;
    el.classList.add(cls);
    this.animateFor?.(ms + 80);
  }

  _syncDom() {
    if (!this.root) return;
    if (this._picked) this.root.setAttribute('data-chip-picked', this._picked);
    else this.root.removeAttribute('data-chip-picked');

    for (const chip of CHIPS) {
      const btn = this._elChips[chip.id];
      if (!btn) continue;
      const used = Object.values(this._matched).includes(chip.id);
      btn.setAttribute('aria-pressed', this._picked === chip.id ? 'true' : 'false');
      if (btn.dataset) btn.dataset.used = String(used);
    }

    for (const panel of PANELS) {
      const pEl = this._elPanels[panel.id];
      const sEl = this._elSlots[panel.id];
      const chipId = this._matched[panel.id];
      const chipObj = chipId ? CHIPS.find((item) => item.id === chipId) : null;
      if (pEl?.dataset) pEl.dataset.matched = String(!!chipObj);
      if (sEl) {
        sEl.textContent = chipObj ? chipObj.label : 'Match property\u2026';
        if (sEl.dataset) sEl.dataset.filled = String(!!chipObj);
      }
    }

    if (this._elRibbon?.dataset) {
      this._elRibbon.dataset.lit = String(this._lit);
    }
  }

  _cancelAnims() {
    if (this._sweepHandle) {
      cancelAnimationFrame(this._sweepHandle);
      this._sweepHandle = 0;
    }
    if (this._ribbonHandle) {
      cancelAnimationFrame(this._ribbonHandle);
      this._ribbonHandle = 0;
    }
  }

  _renderSweepPose(which, u) {
    const prog = clamp01(u);
    this._sweepProg = prog;
    const eased = easeOutCubic(prog);

    if (which.includes('prism')) {
      const inFrac = clamp01(prog / 0.35);
      const fanFrac = easeOutCubic(clamp01((prog - 0.25) / 0.75));
      if (this._prIn?.setAttribute) {
        this._prIn.setAttribute('x2', (8 + 59.2 * inFrac).toFixed(1));
      }
      if (this._prMid?.setAttribute) {
        this._prMid.setAttribute('opacity', (0.72 * clamp01((prog - 0.2) / 0.25)).toFixed(3));
      }
      for (let i = 0; i < this._prRays.length; i++) {
        const ray = this._prRays[i];
        const cfg = PRISM_RAYS[i];
        if (!ray?.setAttribute) continue;
        const x2 = cfg.x1 + (cfg.x2 - cfg.x1) * fanFrac;
        const y2 = cfg.y1 + (cfg.y2 - cfg.y1) * fanFrac;
        ray.setAttribute('x2', x2.toFixed(1));
        ray.setAttribute('y2', y2.toFixed(1));
        ray.setAttribute('opacity', fanFrac > 0.02 ? '1' : '0');
      }
    }

    if (which.includes('column')) {
      const startY = 14;
      for (let i = 0; i < this._colBands.length; i++) {
        const band = this._colBands[i];
        if (!band?.setAttribute) continue;
        const y = startY + (COL_FINAL_Y[i] - startY) * eased;
        band.setAttribute('y', y.toFixed(1));
      }
      if (this._colDrop?.setAttribute) {
        const dropFrac = clamp01((prog - 0.55) / 0.45);
        const cy = 78 + 10 * easeOutCubic(dropFrac);
        this._colDrop.setAttribute('cy', cy.toFixed(1));
        this._colDrop.setAttribute('opacity', dropFrac > 0.05 ? '1' : '0');
      }
    }

    if (which.includes('plates')) {
      const stops = [0.22, 0.58, 0.92];
      for (let i = 0; i < this._ionDots.length; i++) {
        const dot = this._ionDots[i];
        if (!dot?.setAttribute) continue;
        const pos = clamp01(eased * stops[i]);
        const [ix, iy] = ionPoint(pos);
        dot.setAttribute('cx', ix.toFixed(1));
        dot.setAttribute('cy', iy.toFixed(1));
        dot.setAttribute('opacity', prog > 0.04 ? '1' : '0');
      }
    }
  }

  _playSweep(which) {
    if (this._sweepHandle) {
      cancelAnimationFrame(this._sweepHandle);
      this._sweepHandle = 0;
    }
    if (reducedMotion()) {
      this._renderSweepPose(which, 1);
      return;
    }
    this._renderSweepPose(which, 0.02);
    this.animateFor?.(SWEEP_MS + 120);
    let t0 = null;
    const frame = (ts) => {
      if (t0 === null) t0 = ts;
      const u = clamp01((ts - t0) / SWEEP_MS);
      this._renderSweepPose(which, u);
      if (u < 1) {
        this._sweepHandle = requestAnimationFrame(frame);
      } else {
        this._sweepHandle = 0;
        this._renderSweepPose(which, 1);
      }
    };
    this._sweepHandle = requestAnimationFrame(frame);
  }

  _playRibbonGlow() {
    if (this._ribbonHandle) {
      cancelAnimationFrame(this._ribbonHandle);
      this._ribbonHandle = 0;
    }
    if (!this._elRibbonSweep?.style || reducedMotion()) {
      if (this._elRibbonSweep?.style) this._elRibbonSweep.style.opacity = '0';
      return;
    }
    this.animateFor?.(RIBBON_MS + 100);
    let t0 = null;
    const frame = (ts) => {
      if (t0 === null) t0 = ts;
      const u = clamp01((ts - t0) / RIBBON_MS);
      const xPct = -110 + 220 * easeOutCubic(u);
      this._elRibbonSweep.style.transform = `translateX(${xPct.toFixed(1)}%)`;
      this._elRibbonSweep.style.opacity = u < 0.95 ? '0.9' : '0';
      if (u < 1) {
        this._ribbonHandle = requestAnimationFrame(frame);
      } else {
        this._ribbonHandle = 0;
        this._elRibbonSweep.style.opacity = '0';
      }
    };
    this._ribbonHandle = requestAnimationFrame(frame);
  }

  testState() {
    return {
      step: this.stepIndex,
      picked: this._picked,
      matched: { ...this._matched },
      lit: this._lit,
      chipOrder: CHIPS.map((item) => item.id),
      sweepProg: Number(this._sweepProg.toFixed(2)),
    };
  }

  destroy() {
    this._cancelAnims();
    this.root?.removeEventListener('click', this._onClick);
    this._elPanels = {};
    this._elSlots = {};
    this._elChips = {};
    this._elHint = null;
    this._elRibbon = null;
    this._elRibbonSweep = null;
    this._elReplay = null;
    this._prIn = null;
    this._prMid = null;
    this._prRays = [];
    this._colBands = [];
    this._colDrop = null;
    this._ionDots = [];
    super.destroy();
  }
}
