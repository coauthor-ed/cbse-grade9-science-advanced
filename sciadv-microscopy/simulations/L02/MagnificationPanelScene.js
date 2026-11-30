import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { SIM_LOOK_DOM_CSS, applyToneInks, burst } from 'simulations/base/kit/SimLookDom.js';
import { esc } from 'simulations/base/SimUi.js';

/**
 * MagnificationPanelScene - L02 s04 (blk-l02-s04) & q-l02-t01 setup.
 * Unified field-width rule: FN = 16 mm, fieldMm = 160 / M.
 *   Beat 0 (pair-10x10): 1:1 scaled 5 mm cell SVG + scale bar, interactive Check reveals
 *                        5 mm / 100 = 0.05 mm = 50 µm (0.4 s slide-in).
 *   Beat 1 (pair-10x10): 200× circular field (0.8 mm, 4 cells -> 0.2 mm = 200 µm) +
 *                        lens-pair chips smoothly zooming a 160 µm cell (0.5 s) while field
 *                        ruler updates 1.6 -> 0.4 -> 0.16 mm. Preserves Beat 0 worked row.
 *   Beat 2 (pair-10x40): side-by-side 400× (10×40) vs 1,000× (25×40, same fuzzy edges) vs
 *                        1,000× (10×100, sharper objective) with animated active highlight (0.4 s).
 */

const BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);

const WORLD_META = {
  'pair-10x10': { short: '10×10', mLabel: '100×', detailLabel: 'Low' },
  'pair-10x40': { short: '10×40', mLabel: '400×', detailLabel: 'Medium' },
  'pair-25x40': { short: '25×40', mLabel: '1,000×', detailLabel: 'Medium (same edges)' },
  'pair-10x100': { short: '10×100', mLabel: '1,000×', detailLabel: 'High (sharper)' },
};

const COMPARE_CARDS = [
  { id: 'pair-10x40', mText: '400×', pairText: '10×40 · 0.4&nbsp;mm', tag: '40× obj', kind: 'med' },
  { id: 'pair-25x40', mText: '1,000×', pairText: '25×40 · 0.16&nbsp;mm', tag: 'Same fuzzy edges', kind: 'empty' },
  { id: 'pair-10x100', mText: '1,000×', pairText: '10×100 · 0.16&nbsp;mm', tag: 'Sharper obj', kind: 'sharp' },
];

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (p) => 1 - (1 - p) ** 3;
const fmtMm = (v) => String(Number(v.toFixed(2)));

const CSS = SIM_LOOK_DOM_CSS + `
.mp {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px 8px;
  color: var(--sim-label);
  font-family: var(--sim-font);
  box-sizing: border-box;
}
.mp * { box-sizing: border-box; }
.mp-split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 6px;
  align-items: stretch;
}
.mp-col {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.mp-card {
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  padding: 7px 8px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.mp-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
}
.mp-title {
  margin: 0;
  font-size: 15px;
  font-weight: 800;
  line-height: 1.18;
  color: var(--sim-label);
}
.mp-badge {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  white-space: nowrap;
}
.mp-svg {
  display: block;
  width: 100%;
  height: auto;
}
.mp-svg--field {
  max-width: 122px;
  margin: 0 auto;
}
.mp-ruler {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.mp-ruler-track {
  height: 8px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  overflow: hidden;
}
.mp-ruler-bar {
  height: 100%;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-accent);
  transition: width 0.5s cubic-bezier(0.22, 1, 0.36, 1);
}
.mp-ruler-txt {
  margin: 0;
  text-align: center;
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
  line-height: 1.18;
}
.mp-entry-row {
  display: flex;
  align-items: center;
  gap: 5px;
}
.mp-label {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  margin: 0;
  line-height: 1.15;
}
.mp-input {
  flex: 1 1 0;
  min-width: 56px;
  min-height: 44px;
  padding: 4px 6px;
  border: var(--sim-border);
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-deep);
  color: var(--sim-label);
  font: 700 15px/1.1 var(--sim-font);
  font-variant-numeric: tabular-nums;
}
.mp-input:focus {
  outline: 3px solid var(--sim-accent);
  outline-offset: 1px;
}
.mp-btn {
  min-height: 44px;
  padding: 4px 10px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  font: 800 14px/1.1 var(--sim-font);
  cursor: pointer;
  white-space: nowrap;
}
.mp-btn:focus-visible,
.mp-chip:focus-visible,
.mp-ccard:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.mp-fb {
  margin: 0;
  padding: 4px 6px;
  border-radius: var(--sim-radius-sm);
  border-left: 3px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--sim-label-muted);
}
.mp-fb--ok {
  border-left-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.mp-fb--bad {
  border-left-color: var(--sim-error);
  background: color-mix(in oklab, var(--sim-error) 12%, var(--sim-bg-surface));
  color: var(--sim-label);
}
.mp-rows {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.mp-row {
  padding: 4px 6px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  font-size: 14px;
  line-height: 1.2;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
}
.mp-row--todo {
  border-style: dashed;
  color: var(--sim-label-muted);
}
.mp-row--done {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 12%, var(--sim-bg-surface));
}
.mp-row--fresh {
  animation: mp-slide 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
}
@keyframes mp-slide {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
.mp-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}
.mp-chip {
  min-height: 44px;
  padding: 4px 10px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  color: var(--sim-label);
  font: 700 14px/1.1 var(--sim-font);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}
.mp-chip[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1px var(--sim-accent);
}
.mp-compare {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.mp-compare--2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.mp-compare--1 {
  grid-template-columns: minmax(0, 240px);
  justify-content: center;
}
.mp-ccard {
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  padding: 6px 5px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  cursor: pointer;
  color: var(--sim-label);
  font: inherit;
  text-align: center;
  min-width: 0;
  transition: border-color 0.4s ease, box-shadow 0.4s ease, background-color 0.4s ease;
}
.mp-ccard--static {
  cursor: default;
}
.mp-ccard svg {
  max-width: 72px;
}
.mp-compare--1 .mp-ccard svg {
  max-width: 96px;
}
.mp-ccard__info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}
.mp-ccard--on {
  border-color: var(--sim-accent);
  box-shadow: 0 0 0 2px var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface));
}
.mp-ccard__m {
  font-size: 15px;
  font-weight: 800;
  line-height: 1.15;
}
.mp-ccard__sub {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
  line-height: 1.15;
}
.mp-ccard__tag {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  line-height: 1.18;
}
.mp-summary {
  padding: 5px 8px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  text-align: center;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.mp-meta {
  margin: 0;
  text-align: center;
  font-size: 14px;
  color: var(--sim-label-muted);
  line-height: 1.2;
}
@media (prefers-reduced-motion: reduce) {
  .mp-ruler-bar, .mp-ccard, .mp-chip { transition: none; }
  .mp-row--fresh { animation: none; }
}
.sim-dom-root--portrait .mp-split {
  grid-template-columns: minmax(0, 1fr);
}
.sim-dom-root--portrait .mp-svg--field {
  max-width: 118px;
}
.sim-dom-root--portrait .mp-compare {
  grid-template-columns: minmax(0, 1fr);
}
.sim-dom-root--portrait .mp-ccard {
  flex-direction: row;
  justify-content: space-between;
  text-align: left;
  padding: 6px 8px;
}
.sim-dom-root--portrait .mp-ccard svg {
  width: 60px;
  max-width: 60px;
  flex: 0 0 60px;
}
.sim-dom-root--portrait .mp-ccard__info {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  flex: 1 1 auto;
}
`;

// -- SVG helpers (tokens only, zero #hex/rgb/rgba) ----------------------------------------------------

function scaleCellSvg() {
  // 1:1 scale match: cell horizontal extent is x=36..184 (148 units); scale bar is x=36..184 (148 units).
  return `<svg class="mp-svg" viewBox="0 0 220 132" role="img" aria-label="Schematic cell 5 mm across matching a 5 mm scale bar at 100×">
    <rect x="8" y="8" width="204" height="82" rx="10" fill="var(--sim-bg-cell)" stroke="var(--sim-stroke)" stroke-width="2"/>
    <rect x="10" y="10" width="200" height="12" rx="6" fill="var(--sim-surface-raised, var(--sim-bg-surface))" opacity="0.5"/>
    <path d="M36 49 C36 27 64 20 110 20 C156 20 184 27 184 49 C184 71 156 78 110 78 C64 78 36 71 36 49 Z"
      fill="var(--sim-series-2)" fill-opacity="0.26" stroke="var(--sim-series-2)" stroke-width="3"/>
    <path d="M48 36 C68 25 148 25 170 36" fill="none" stroke="var(--sim-bg-surface)" stroke-width="3" stroke-linecap="round" opacity="0.55"/>
    <circle cx="104" cy="50" r="14" fill="var(--sim-series-4)" fill-opacity="0.48" stroke="var(--sim-series-4)" stroke-width="2.2"/>
    <circle cx="99" cy="46" r="4" fill="var(--sim-bg-surface)" opacity="0.5"/>
    <line x1="36" y1="74" x2="36" y2="100" stroke="var(--sim-label-muted)" stroke-width="1.5" stroke-dasharray="3 3"/>
    <line x1="184" y1="74" x2="184" y2="100" stroke="var(--sim-label-muted)" stroke-width="1.5" stroke-dasharray="3 3"/>
    <g data-narr="scale-bar">
      <line x1="36" y1="104" x2="184" y2="104" stroke="var(--sim-label)" stroke-width="3.5" stroke-linecap="round"/>
      <line x1="36" y1="98" x2="36" y2="110" stroke="var(--sim-label)" stroke-width="3" stroke-linecap="round"/>
      <line x1="184" y1="98" x2="184" y2="110" stroke="var(--sim-label)" stroke-width="3" stroke-linecap="round"/>
      <text x="110" y="126" text-anchor="middle" font-size="19" font-weight="800" fill="var(--sim-label)">5 mm</text>
    </g>
  </svg>`;
}

function fieldCountSvg(uid) {
  // 200× field (0.8 mm): exactly 4 contiguous cells across diameter x=36..164 (32 units each).
  const cx = 100;
  const cy = 74;
  const r = 64;
  let cells = '';
  for (let i = 0; i < 4; i++) {
    const x = 36 + i * 32;
    cells += `<rect x="${x}" y="${cy - 18}" width="32" height="36" rx="7" fill="var(--sim-series-2)" fill-opacity="0.28" stroke="var(--sim-series-2)" stroke-width="2.4"/>`
      + `<circle cx="${x + 15}" cy="${cy - 2}" r="5.5" fill="var(--sim-series-4)" fill-opacity="0.55" stroke="var(--sim-series-4)" stroke-width="1.5"/>`;
  }
  return `<svg class="mp-svg mp-svg--field" viewBox="0 0 200 152" role="img" aria-label="200× circular field of view, 0.8 mm across, showing 4 cells edge to edge">
    <defs><clipPath id="mpf${uid}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
    <circle cx="${cx}" cy="${cy}" r="${r + 2}" fill="var(--sim-bg-deep)"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--sim-series-1)" fill-opacity="0.14"/>
    <g clip-path="url(#mpf${uid})">${cells}</g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--sim-stroke)" stroke-width="3.5"/>
  </svg>`;
}

function fieldZoomSvg(uid, frac, detailLevel, totalM, fieldMm) {
  // Single 160 µm cell inside circular field (diameter 128). frac = 0.16 / fieldMm (0.1, 0.4, 1.0).
  const cx = 100;
  const cy = 74;
  const r = 64;
  const baseW = 126; // full diameter at frac=1
  const rx = baseW / 2;
  const ry = 42;
  const isSharp = detailLevel === 'high';
  const strokeW = isSharp ? 2.2 : (frac > 0.7 ? 5.2 : 3.2);
  const inner = isSharp
    ? `<circle cx="-8" cy="-4" r="14" fill="var(--sim-series-4)" fill-opacity="0.55" stroke="var(--sim-series-4)" stroke-width="2"/>
       <circle cx="-11" cy="-7" r="4" fill="var(--sim-label)" opacity="0.65"/>
       <circle cx="24" cy="10" r="6" fill="var(--sim-series-3)" fill-opacity="0.5" stroke="var(--sim-series-3)" stroke-width="1.5"/>
       <circle cx="14" cy="-16" r="4.5" fill="var(--sim-series-3)" fill-opacity="0.45"/>
       <path d="M-36 14 Q-12 24 22 18" fill="none" stroke="var(--sim-series-2)" stroke-width="1.8" opacity="0.7"/>`
    : `<circle cx="-8" cy="-4" r="14" fill="var(--sim-series-4)" fill-opacity="0.42" stroke="var(--sim-series-4)" stroke-width="${frac > 0.7 ? 3.5 : 2}"/>`;
  return `<svg class="mp-svg mp-svg--field" viewBox="0 0 200 152" role="img" aria-label="${totalM}× field of view, ${fmtMm(fieldMm)} mm across">
    <defs><clipPath id="mpz${uid}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
    <circle cx="${cx}" cy="${cy}" r="${r + 2}" fill="var(--sim-bg-deep)"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--sim-series-1)" fill-opacity="0.14"/>
    <g clip-path="url(#mpz${uid})">
      <g class="mp-zoom-cell" transform="translate(${cx} ${cy}) scale(${frac.toFixed(3)})">
        <ellipse cx="0" cy="0" rx="${rx}" ry="${ry}" fill="var(--sim-series-2)" fill-opacity="0.26" stroke="var(--sim-series-2)" stroke-width="${strokeW}"/>
        ${inner}
      </g>
    </g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--sim-stroke)" stroke-width="3.5"/>
  </svg>`;
}

function compareThumbSvg(kind, uid) {
  const cx = 56;
  const cy = 54;
  const r = 46;
  const scale = kind === 'med' ? 0.44 : 0.94;
  const strokeW = kind === 'empty' ? 6.5 : (kind === 'sharp' ? 2.4 : 3.5);
  const edgeHalo = kind === 'empty'
    ? `<ellipse cx="0" cy="0" rx="44" ry="30" fill="none" stroke="var(--sim-series-2)" stroke-width="10" opacity="0.26"/>`
    : '';
  const detail = kind === 'sharp'
    ? `<circle cx="-6" cy="-3" r="10" fill="var(--sim-series-4)" fill-opacity="0.58" stroke="var(--sim-series-4)" stroke-width="2"/>
       <circle cx="-8" cy="-5" r="3" fill="var(--sim-label)" opacity="0.7"/>
       <circle cx="17" cy="8" r="4.5" fill="var(--sim-series-3)" fill-opacity="0.55" stroke="var(--sim-series-3)" stroke-width="1.4"/>
       <circle cx="12" cy="-12" r="3.5" fill="var(--sim-series-3)" fill-opacity="0.5"/>
       <path d="M-24 10 Q-6 18 16 12" fill="none" stroke="var(--sim-series-2)" stroke-width="1.6" opacity="0.75"/>`
    : `<circle cx="-6" cy="-3" r="10" fill="var(--sim-series-4)" fill-opacity="0.38" stroke="var(--sim-series-4)" stroke-width="${kind === 'empty' ? 4.2 : 2.2}"/>`;
  return `<svg class="mp-svg" viewBox="0 0 112 108" aria-hidden="true">
    <defs><clipPath id="mpc${uid}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
    <circle cx="${cx}" cy="${cy}" r="${r + 1.5}" fill="var(--sim-bg-deep)"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--sim-series-1)" fill-opacity="0.14"/>
    <g clip-path="url(#mpc${uid})">
      <g transform="translate(${cx} ${cy}) scale(${scale})">
        ${edgeHalo}
        <ellipse cx="0" cy="0" rx="44" ry="30" fill="var(--sim-series-2)" fill-opacity="0.25" stroke="var(--sim-series-2)" stroke-width="${strokeW}"/>
        ${detail}
      </g>
    </g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--sim-stroke)" stroke-width="3"/>
  </svg>`;
}

function gradeEntry(raw, target, kind) {
  const v = Number(String(raw ?? '').trim());
  if (!Number.isFinite(v) || v <= 0) {
    return { ok: false, hint: kind === 1 ? 'Type millimetres, then press Check.' : 'Type one cell width in mm, then press Check.' };
  }
  if (Math.abs(v - target) / target <= 0.05) {
    return { ok: true, hint: kind === 1 ? 'Checked: 5 ÷ 100 = 0.05 mm = 50 µm.' : 'Checked: 0.8 ÷ 4 = 0.2 mm = 200 µm.' };
  }
  if (kind === 1 && Math.abs(v - 50) / 50 <= 0.05) {
    return { ok: false, hint: '50 is in µm — type millimetres (5 ÷ 100).' };
  }
  if (kind === 2 && Math.abs(v - 200) / 200 <= 0.05) {
    return { ok: false, hint: '200 is in µm — type millimetres (0.8 ÷ 4).' };
  }
  return {
    ok: false,
    hint: kind === 1
      ? (v > target ? 'Too large — divide 5 mm by 100×.' : 'Too small — divide 5 mm by 100× once.')
      : (v > target ? 'Too large — divide the 0.8 mm field by 4 cells.' : 'Too small — divide 0.8 mm by 4 cells.'),
  };
}

export class MagnificationPanelScene extends DomSimulation {
  static WIDTH = 420;
  static HEIGHT = 330;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 500;
  static FIT = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'Magnification panel: calculate real size from a 5 mm image at 100×, count 4 cells across a 0.8 mm field, switch lens pairs to watch field width shrink as 160 divided by M, and compare 400× with 1,000×.';

  static WORLDS = {
    'pair-10x10': { label: { en: '10× × 10× (100×)' }, params: { eyepiece: 10, objective: 10 } },
    'pair-10x40': { label: { en: '10× × 40× (400×)' }, params: { eyepiece: 10, objective: 40 } },
    'pair-25x40': { label: { en: '25× × 40× (1,000×)' }, params: { eyepiece: 25, objective: 40 } },
    'pair-10x100': { label: { en: '10× × 100× (1,000×)' }, params: { eyepiece: 10, objective: 100 } },
  };

  static outcome({ eyepiece, objective }) {
    const totalM = eyepiece * objective;
    const fieldMm = +(160 / totalM).toFixed(2);
    const detailLevel = objective >= 100 ? 'high' : objective >= 40 ? 'medium' : 'low';
    return { totalM: totalM, fieldMm: fieldMm, detailLevel: detailLevel };
  }

  _isSetupHost() {
    return this.hostRole === 'setup' || this.config?.hostRole === 'setup' || this.config?.role === 'setup';
  }

  async setup() {
    await super.setup();
    this._eyepiece = 10;
    this._objective = 10;
    this._worldId = 'pair-10x10';
    this._b1Mode = 'count'; // 'count' (200×, 4 cells) | 'zoom' (lens-pair world)
    this._s1 = null; // preserved across beats!
    this._s2 = null; // preserved across beats!
    this._freshRow = 0; // 1 or 2 for slide-in reveal on Check
    this._typed1 = '';
    this._typed2 = '';
    this._uid = 0;
    this._zoomFrac = 0.1;
    this._zoomFrame = 0;
    this._probeRevealed = false;

    this.render({ css: CSS, html: '<div class="mp" data-mp="root"></div>' });
    applyToneInks(this.root);

    this.root.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-act]');
      if (!btn || btn.disabled) return;
      this._onAction(btn.dataset.act, btn.dataset.val);
    });
    this.root.addEventListener('input', (e) => {
      const inp = e.target;
      if (inp?.dataset?.field === 'real1') this._typed1 = inp.value;
      else if (inp?.dataset?.field === 'real2') this._typed2 = inp.value;
    });
    this.root.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const fld = e.target?.dataset?.field;
      if (fld === 'real1') this._onAction('check1', '');
      else if (fld === 'real2') this._onAction('check2', '');
    });

    if (this._isSetupHost()) {
      this.stepIndex = 2;
      if (this.root?.dataset) this.root.dataset.step = '2';
      const wId = this.config?.world && MagnificationPanelScene.WORLDS[this.config.world] ? this.config.world : 'pair-10x40';
      this._applyPair(wId, false);
    } else {
      this.onStep(this.stepIndex ?? 0);
    }
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  setWorld(id, opts = {}) {
    if (this._isSetupHost() && id && id !== 'pair-10x40') {
      this._probeRevealed = true;
    }
    return super.setWorld(id, opts);
  }

  applyWorldParams({ eyepiece, objective }, id) {
    const prevFrac = this._zoomFrac;
    const prevMode = this._b1Mode;
    this._eyepiece = Number(eyepiece) || 10;
    this._objective = Number(objective) || 10;
    if (id && MagnificationPanelScene.WORLDS[id]) {
      this._worldId = id;
      if (this._isSetupHost() && id !== 'pair-10x40') this._probeRevealed = true;
    }
    const out = MagnificationPanelScene.outcome({ eyepiece: this._eyepiece, objective: this._objective });
    const targetFrac = Math.min(1, 0.16 / out.fieldMm);
    const curStep = this.stepIndex ?? 0;

    if (curStep === 1) {
      this._b1Mode = 'zoom';
      this._paint();
      if (prevMode === 'zoom' && Math.abs(targetFrac - prevFrac) > 0.005) {
        this._animateZoom(prevFrac, targetFrac);
      } else {
        this._zoomFrac = targetFrac;
        this._animateZoom(Math.max(0.08, targetFrac * 0.65), targetFrac);
      }
    } else {
      this._zoomFrac = targetFrac;
      this._paint();
    }
    this.refit?.();
  }

  onStep(curStep) {
    this._cancelZoom();
    this._freshRow = 0;
    // NEVER wipe this._s1 or this._s2 so checked worked rows stay preserved across beats.
    if (curStep === 0) {
      this._applyPair('pair-10x10', true);
    } else if (curStep === 1) {
      this._b1Mode = 'count';
      this._applyPair('pair-10x10', true);
    } else {
      const targetWorld = (this._isSetupHost() && this.config?.world && MagnificationPanelScene.WORLDS[this.config.world])
        ? this.config.world
        : 'pair-10x40';
      this._applyPair(targetWorld, true);
    }
  }

  _applyPair(id, emitBeat) {
    const w = MagnificationPanelScene.WORLDS[id];
    if (!w) return;
    this._worldId = id;
    this._eyepiece = w.params.eyepiece;
    this._objective = w.params.objective;
    const out = MagnificationPanelScene.outcome(w.params);
    this._zoomFrac = Math.min(1, 0.16 / out.fieldMm);
    if (emitBeat) this.worldChanged(id, w.params, 'beat');
    this._paint();
    this.refit?.();
  }

  _onAction(act, val) {
    if (act === 'check1') {
      const inp = this.root?.querySelector?.('[data-field="real1"]');
      const raw = inp ? inp.value : this._typed1;
      const res = gradeEntry(raw, 0.05, 1);
      this._s1 = res;
      this._freshRow = res.ok ? 1 : 0;
      if (res.ok) this._typed1 = '0.05';
      this._paint();
      this.refit?.();
      if (res.ok) {
        const target = this.root?.querySelector?.('[data-mp="row1"]');
        if (target) burst(this.root, 18, target);
      }
      return;
    }
    if (act === 'check2') {
      const inp = this.root?.querySelector?.('[data-field="real2"]');
      const raw = inp ? inp.value : this._typed2;
      const res = gradeEntry(raw, 0.2, 2);
      this._s2 = res;
      this._freshRow = res.ok ? 2 : 0;
      if (res.ok) this._typed2 = '0.2';
      this._paint();
      this.refit?.();
      if (res.ok) {
        const target = this.root?.querySelector?.('[data-mp="row2"]');
        if (target) burst(this.root, 18, target);
      }
      return;
    }
    if (act === 'count-mode') {
      this._cancelZoom();
      this._b1Mode = 'count';
      this._paint();
      this.refit?.();
      return;
    }
    if (act === 'world' && MagnificationPanelScene.WORLDS[val]) {
      this.setWorld(val, { source: 'user' });
    }
  }

  _cancelZoom() {
    if (this._zoomFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._zoomFrame);
      this._zoomFrame = 0;
    }
  }

  _animateZoom(fromFrac, toFrac) {
    this._cancelZoom();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._zoomFrac = toFrac;
      const grp = this.root?.querySelector?.('.mp-zoom-cell');
      if (grp) grp.setAttribute('transform', `translate(100 74) scale(${toFrac.toFixed(3)})`);
      return;
    }
    const dur = 500;
    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._zoomFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const p = Math.min(1, (ts - t0) / dur);
      const cur = fromFrac + (toFrac - fromFrac) * easeOutCubic(p);
      this._zoomFrac = cur;
      const grp = this.root.querySelector?.('.mp-zoom-cell');
      if (grp) grp.setAttribute('transform', `translate(100 74) scale(${cur.toFixed(3)})`);
      if (p < 1) {
        this._zoomFrame = requestAnimationFrame(tick);
      } else {
        this._zoomFrame = 0;
        this._zoomFrac = toFrac;
      }
    };
    this._zoomFrame = requestAnimationFrame(tick);
  }

  _paint() {
    const host = this.root?.querySelector?.('[data-mp="root"]');
    if (!host) return;
    const curStep = this.stepIndex ?? 0;
    if (this.root?.dataset) this.root.dataset.step = String(curStep);
    if (curStep === 0) host.innerHTML = this._beat0Html();
    else if (curStep === 1) host.innerHTML = this._beat1Html();
    else host.innerHTML = this._beat2Html();
  }

  _beat0Html() {
    const ok = !!this._s1?.ok;
    const fbCls = this._s1 ? (ok ? ' mp-fb--ok' : ' mp-fb--bad') : '';
    const fbText = this._s1 ? this._s1.hint : 'Divide 5 mm by 100×, then Check.';
    const rowCls = ok ? `mp-row mp-row--done${this._freshRow === 1 ? ' mp-row--fresh' : ''}` : 'mp-row mp-row--todo';
    const rowText = ok
      ? '5 mm ÷ 100 = <b>0.05 mm</b> = <b>50 µm</b>'
      : '5 mm ÷ 100 = <b>?</b> (check to reveal)';
    return `<div class="mp-split">
      <section class="mp-card" aria-label="100× cell image with 5 mm scale bar">
        <div class="mp-head">
          <h3 class="mp-title">Cell image</h3>
          <span class="mp-badge">100×</span>
        </div>
        ${scaleCellSvg()}
      </section>
      <section class="mp-card" aria-label="Real size calculation">
        <h3 class="mp-title">Work backwards</h3>
        <label class="mp-label" for="mp-in-1">Real width (mm)</label>
        <div class="mp-entry-row">
          <input id="mp-in-1" class="mp-input" type="number" step="any" inputmode="decimal"
            data-field="real1" value="${esc(ok ? '0.05' : this._typed1)}" aria-label="Real width in millimetres" />
          <button type="button" class="mp-btn" data-act="check1">Check</button>
        </div>
        <p class="mp-fb${fbCls}">${esc(fbText)}</p>
        <div class="mp-rows">
          <div class="${rowCls}" data-mp="row1">${rowText}</div>
        </div>
      </section>
    </div>
    <p class="mp-meta">Schematic · 10× × 10× = 100× · 1 mm = 1,000 µm</p>`;
  }

  _beat1Html() {
    const out = MagnificationPanelScene.outcome({ eyepiece: this._eyepiece, objective: this._objective });
    const isCount = this._b1Mode === 'count';
    const fieldMm = isCount ? 0.8 : out.fieldMm;
    const totalM = isCount ? 200 : out.totalM;
    const barPct = Math.max(8, Math.min(100, (fieldMm / 1.6) * 100));
    const svg = isCount
      ? fieldCountSvg(++this._uid)
      : fieldZoomSvg(++this._uid, this._zoomFrac, out.detailLevel, out.totalM, out.fieldMm);

    const ok1 = !!this._s1?.ok;
    const ok2 = !!this._s2?.ok;
    const fbCls = this._s2 ? (ok2 ? ' mp-fb--ok' : ' mp-fb--bad') : '';
    const fbText = this._s2 ? this._s2.hint : '4 cells span 0.8 mm — enter 1 cell (mm).';

    const row1Html = ok1
      ? '<div class="mp-row mp-row--done">1) 5 ÷ 100 = <b>0.05 mm</b> (50 µm)</div>'
      : '<div class="mp-row mp-row--todo">1) 5 ÷ 100 = ? (from view 1)</div>';
    const row2Cls = ok2 ? `mp-row mp-row--done${this._freshRow === 2 ? ' mp-row--fresh' : ''}` : 'mp-row mp-row--todo';
    const row2Html = ok2
      ? `<div class="${row2Cls}" data-mp="row2">2) 0.8 ÷ 4 = <b>0.2 mm</b> (200 µm)</div>`
      : `<div class="${row2Cls}" data-mp="row2">2) 0.8 ÷ 4 = <b>?</b></div>`;

    const pairBadge = isCount
      ? 'Count mode: 200× (0.8 mm)'
      : `World: ${this._eyepiece}× × ${this._objective}× = ${out.totalM.toLocaleString('en-IN')}×`;

    return `<div class="mp-bar" data-narr="lens-chips">
      <button type="button" class="mp-chip" data-act="count-mode" aria-pressed="${isCount ? 'true' : 'false'}">200× (4 cells)</button>
      <span class="mp-badge">${pairBadge}</span>
    </div>
    <div class="mp-split">
      <section class="mp-card" aria-label="Circular field of view and width ruler">
        <div class="mp-head">
          <h3 class="mp-title">${isCount ? 'Field count' : '160 µm cell'}</h3>
          <span class="mp-badge">${totalM.toLocaleString('en-IN')}×</span>
        </div>
        ${svg}
        <div class="mp-ruler" data-narr="field-ruler">
          <div class="mp-ruler-track"><div class="mp-ruler-bar" style="width:${barPct.toFixed(1)}%"></div></div>
          <p class="mp-ruler-txt">Field: ${fmtMm(fieldMm)} mm${isCount ? ' · 4 cells' : ` (160 ÷ ${totalM})`}</p>
        </div>
      </section>
      <section class="mp-card" aria-label="Field count entry and worked rows">
        <label class="mp-label" for="mp-in-2">One cell (mm)</label>
        <div class="mp-entry-row">
          <input id="mp-in-2" class="mp-input" type="number" step="any" inputmode="decimal"
            data-field="real2" value="${esc(ok2 ? '0.2' : this._typed2)}" aria-label="One cell width in millimetres" />
          <button type="button" class="mp-btn" data-act="check2">Check</button>
        </div>
        <p class="mp-fb${fbCls}">${esc(fbText)}</p>
        <div class="mp-rows">${row1Html}${row2Html}</div>
      </section>
    </div>`;
  }

  _beat2Html() {
    const out = MagnificationPanelScene.outcome({ eyepiece: this._eyepiece, objective: this._objective });
    const meta = WORLD_META[this._worldId] || WORLD_META['pair-10x40'];

    // Question setup host (q-l02-t01): show ONLY baseline 400× before probe switch so neither
    // Tier-1 (0.16 mm / no new detail) nor Tier-2 takeaway is leaked!
    if (this._isSetupHost() && !this._probeRevealed) {
      const base = COMPARE_CARDS[0];
      return `<div class="mp-compare mp-compare--1" data-narr="compare-pair">
        <div class="mp-ccard mp-ccard--on mp-ccard--static">
          ${compareThumbSvg(base.kind, ++this._uid)}
          <div class="mp-ccard__info">
            <span class="mp-ccard__m">${base.mText}</span>
            <span class="mp-ccard__sub">10× × 40× · 0.4 mm</span>
            <span class="mp-ccard__tag">Starting view (40× objective)</span>
          </div>
        </div>
      </div>
      <div class="mp-summary" data-narr="lens-chips">Current setup: 10× eyepiece × 40× objective = 400× · Field 0.4 mm</div>`;
    }

    // Question setup AFTER probe switches to pair-25x40: show visual comparison without spoiler caption
    if (this._isSetupHost()) {
      const probeCards = [
        { id: 'pair-10x40', mText: '400×', pairText: '10×40 · 0.4 mm', tag: '40× objective', kind: 'med' },
        { id: 'pair-25x40', mText: '1,000×', pairText: '25×40 · 0.16 mm', tag: 'Same 40× objective', kind: 'empty' },
      ];
      const cards = probeCards.map((c) => {
        const on = this._worldId === c.id;
        return `<button type="button" class="mp-ccard${on ? ' mp-ccard--on' : ''}" data-act="world" data-val="${c.id}" aria-pressed="${on ? 'true' : 'false'}">
          ${compareThumbSvg(c.kind, ++this._uid)}
          <div class="mp-ccard__info">
            <span class="mp-ccard__m">${c.mText}</span>
            <span class="mp-ccard__sub">${c.pairText}</span>
            <span class="mp-ccard__tag">${c.tag}</span>
          </div>
        </button>`;
      }).join('');
      return `<div class="mp-compare mp-compare--2" data-narr="compare-pair">${cards}</div>
        <div class="mp-summary" data-narr="lens-chips">Active: ${this._eyepiece}× × ${this._objective}× = ${out.totalM.toLocaleString('en-IN')}× · Field ${fmtMm(out.fieldMm)} mm</div>`;
    }

    const cards = COMPARE_CARDS.map((c) => {
      const on = this._worldId === c.id;
      return `<button type="button" class="mp-ccard${on ? ' mp-ccard--on' : ''}" data-act="world" data-val="${c.id}" aria-pressed="${on ? 'true' : 'false'}">
        ${compareThumbSvg(c.kind, ++this._uid)}
        <div class="mp-ccard__info">
          <span class="mp-ccard__m">${c.mText}</span>
          <span class="mp-ccard__sub">${c.pairText}</span>
          <span class="mp-ccard__tag">${c.tag}</span>
        </div>
      </button>`;
    }).join('');

    return `<div class="mp-compare" data-narr="compare-pair">${cards}</div>
      <div class="mp-summary" data-narr="lens-chips">Active: ${this._eyepiece}× × ${this._objective}× = ${out.totalM.toLocaleString('en-IN')}× · Field ${fmtMm(out.fieldMm)} mm · ${meta.detailLabel}</div>
      <p class="mp-meta">Stronger eyepiece stretches; stronger objective adds detail.</p>`;
  }

  testState() {
    const out = MagnificationPanelScene.outcome({ eyepiece: this._eyepiece, objective: this._objective });
    return {
      step: this.stepIndex ?? 0,
      world: this._worldId,
      eyepiece: this._eyepiece,
      objective: this._objective,
      totalM: out.totalM,
      fieldMm: out.fieldMm,
      detailLevel: out.detailLevel,
      check1: !!this._s1?.ok,
      check2: !!this._s2?.ok,
      b1Mode: this._b1Mode,
      zoomFrac: Number(this._zoomFrac.toFixed(3)),
    };
  }

  destroy() {
    this._cancelZoom();
    super.destroy();
  }
}
