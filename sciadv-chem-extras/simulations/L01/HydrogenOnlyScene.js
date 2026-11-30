/**
 * HydrogenOnlyScene - dual-world scene for blk-l01-s11 (world: 'overview', 3 beats)
 * and detour blk-l01-d01 (world: 'helium-test', 1 beat).
 *
 * Worlds (static WORLDS):
 *   overview:     4 element cards (H filled with 5-series icon; He, Li, Na dimmed '?')
 *                 + glass jar with CLEAN alcohol at bottom, paper strip dipping its
 *                 bottom edge into clean alcohol while the green leaf extract spot sits
 *                 ABOVE the solvent surface. Smooth 0.9s capillary climb separates 3
 *                 green/yellow bands (olive-green lowest, bright green middle,
 *                 yellow-green highest). Beat 2 highlights the 3 bands beside an
 *                 empty collecting-bottle icon with '?'.
 *   helium-test:  Side-by-side comparison: 1-electron He+ (observed lines align with
 *                 Bohr Z=2 ticks) vs 2-electron neutral He (animated 0.7s e-e repulsion
 *                 arrows pushing electrons apart & shifting observed lines off Bohr ticks).
 *
 * Focus IDs (blk-l01-s11.md & blk-l01-d01.md):
 *   h-card, blank-cards, leaf-strip, pigment-bands, he-plus-panel, he-neutral-panel
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { esc } from 'simulations/base/SimUi.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { SIM_WORLD_CSS } from 'simulations/base/kit/SimWorld.js';
import { narrOn } from 'simulations/base/kit/SimNarration.js';
import { labCssTokens } from '../shared/LabBackdrop.js';

const MAP3 = [
  [{ idx: 0, dwellMs: null }], // b0: 4 element cards; jar + unrun strip ready
  [{ idx: 1, dwellMs: null }], // b1: 0.9s capillary climb -> 3 green/yellow bands
  [{ idx: 2, dwellMs: null }], // b2: 3 bands highlighted beside empty bottle '?'
];
const MAP1 = [
  [{ idx: 0, dwellMs: null }], // detour d01: 1 beat
];

const CLIMB_MS = 900;
const PULSE_MS = 450;
const HELIUM_MS = 700;

// Geometry of the paper strip in SVG coords (360 x 180)
// Alcohol surface at y = 148; extract spot sits ABOVE solvent at y = 132; strip top at y = 11.
const SOLVENT_BASE_Y = 148;
const SPOT_ORIGIN_Y = 132;
const FRONT_FINAL_Y = 24;
const BAND_FINAL_Y = {
  olive: 99,    // lowest: deep olive-green (slowest)
  bright: 71,   // middle: bright green
  pale: 43,     // highest: pale yellow-green (fastest)
};

const BLANK_ELEMENTS = [
  { sym: 'He', name: 'Helium', e: '2 e⁻' },
  { sym: 'Li', name: 'Lithium', e: '3 e⁻' },
  { sym: 'Na', name: 'Sodium', e: '11 e⁻' },
];

const inOutCubic = (u) => (u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2);
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function hydrogenCardHtml() {
  return `<article class="sim-card hos-card hos-h" data-narr="h-card">
    <div class="hos-ctop">
      <span class="hos-sym hos-sym--h">H</span>
      <div class="hos-cmeta">
        <span class="hos-cname">Hydrogen</span>
        <span class="hos-ce">1 e⁻ · Bohr fits</span>
      </div>
    </div>
    <svg class="hos-mini-lines" viewBox="0 0 110 24" role="img" aria-label="Hydrogen five-series line pattern">
      <rect x="1" y="2" width="108" height="20" rx="5" class="hos-mini-bg"/>
      <line x1="15" y1="6" x2="15" y2="18" stroke="var(--sim-series-6)" stroke-width="3" stroke-linecap="round"/>
      <line x1="38" y1="6" x2="38" y2="18" stroke="var(--sim-series-7)" stroke-width="3" stroke-linecap="round"/>
      <line x1="58" y1="6" x2="58" y2="18" stroke="var(--sim-series-1)" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="75" y1="6" x2="75" y2="18" stroke="var(--sim-series-5)" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="88" y1="6" x2="88" y2="18" stroke="var(--sim-series-4)" stroke-width="2.2" stroke-linecap="round"/>
    </svg>
    <span class="hos-cfoot">5 series · 1 rule</span>
  </article>`;
}

function blankCardHtml(el) {
  return `<article class="sim-card sim-card--dashed hos-card hos-blank">
    <span class="hos-sym">${esc(el.sym)}</span>
    <span class="hos-cname">${esc(el.name)}</span>
    <span class="hos-ce">${esc(el.e)}</span>
    <span class="hos-q" aria-hidden="true">?</span>
  </article>`;
}

const OVERVIEW_HTML = `
<div class="hos-view hos-overview">
  <div class="hos-cards-row">
    ${hydrogenCardHtml()}
    <div class="hos-blanks" data-narr="blank-cards">
      ${BLANK_ELEMENTS.map(blankCardHtml).join('')}
    </div>
  </div>

  <section class="sim-card hos-bench-card">
    <div class="hos-bar">
      <span class="hos-bar-title">Leaf extract on paper strip</span>
      <button type="button" class="hos-btn" id="hos-replay">Replay</button>
    </div>

    <div class="hos-bench-stage">
      <svg class="hos-jar-svg" viewBox="0 0 360 180" role="img" aria-label="Glass jar with clean alcohol at bottom and paper strip holding a green leaf extract spot above the liquid surface" data-narr="leaf-strip">
        <!-- Lab tabletop line -->
        <rect x="4" y="167" width="352" height="10" rx="4" class="hos-table"/>

        <!-- Glass jar -->
        <rect x="74" y="28" width="80" height="139" rx="13" class="hos-jar-glass"/>
        <rect x="91" y="14" width="46" height="14" rx="4" class="hos-stopper"/>
        <!-- Clean alcohol shallow layer at bottom (y=148..164) -->
        <path d="M78 148 L150 148 L150 157 Q150 164 143 164 L85 164 Q78 164 78 157 Z" class="hos-alcohol"/>
        <line x1="78" y1="148" x2="150" y2="148" class="hos-meniscus"/>
        <text x="2" y="143" class="hos-jar-lbl">clean</text>
        <text x="2" y="163" class="hos-jar-lbl">alcohol</text>
        <line x1="67" y1="156" x2="82" y2="156" class="hos-leader"/>

        <!-- Paper strip dipping bottom edge (y=158) into clean alcohol; top held at stopper (y=11) -->
        <rect x="101" y="11" width="26" height="147" rx="3" class="hos-paper"/>
        <!-- Rising wet solvent front -->
        <rect id="hos-wet" x="103" y="148" width="22" height="10" rx="2" class="hos-wet-fill"/>
        <line id="hos-front-line" x1="102" y1="148" x2="126" y2="148" class="hos-front-line" opacity="0"/>

        <!-- Pencil origin line ABOVE solvent surface (y=132) -->
        <line x1="101" y1="132" x2="127" y2="132" class="hos-origin-line"/>
        <!-- Initial extract spot (fades slightly as bands separate upward) -->
        <ellipse id="hos-spot" cx="114" cy="132" rx="6.5" ry="4" class="hos-spot"/>
        <text x="163" y="137" class="hos-jar-lbl">extract spot</text>
        <line x1="129" y1="132" x2="159" y2="132" class="hos-leader"/>

        <!-- 3 separated pigment bands (hidden at origin until climb starts) -->
        <g id="hos-bands" data-narr="pigment-bands" opacity="0">
          <rect id="hos-band-pale" x="104" y="128" width="20" height="8" rx="3" class="hos-band-pale"/>
          <rect id="hos-band-bright" x="104" y="128" width="20" height="8" rx="3" class="hos-band-bright"/>
          <rect id="hos-band-olive" x="104" y="128" width="20" height="8" rx="3" class="hos-band-olive"/>
        </g>

        <!-- Band labels (18.5px SVG -> >= 12.6px even at 0.72x phone scale) -->
        <g id="hos-band-labels" opacity="0">
          <line x1="129" y1="43" x2="159" y2="43" class="hos-leader"/>
          <text x="163" y="48" class="hos-jar-lbl hos-jar-lbl--strong">yellow-green</text>

          <line x1="129" y1="71" x2="159" y2="71" class="hos-leader"/>
          <text x="163" y="76" class="hos-jar-lbl hos-jar-lbl--strong">bright green</text>

          <line x1="129" y1="99" x2="159" y2="99" class="hos-leader"/>
          <text x="163" y="104" class="hos-jar-lbl hos-jar-lbl--strong">olive-green</text>
        </g>

        <!-- Beat 2: empty collecting bottle with '?' beside the 3 bands -->
        <g id="hos-bottle" opacity="0">
          <path d="M317 48 L333 48 L333 64 L348 82 L348 134 Q348 143 339 143 L311 143 Q302 143 302 134 L302 82 L317 64 Z" class="hos-bottle-glass"/>
          <rect x="314" y="40" width="22" height="8" rx="3" class="hos-stopper"/>
          <text x="325" y="116" text-anchor="middle" class="hos-bottle-q">?</text>
          <text x="324" y="162" text-anchor="middle" class="hos-jar-lbl">collect?</text>
        </g>
      </svg>
    </div>
  </section>
</div>
`;

const HELIUM_HTML = `
<div class="hos-view hos-helium" hidden>
  <div class="sim-card hos-he-bar">
    <span class="hos-bar-title">Testing Bohr's formula on helium (Z = 2)</span>
    <button type="button" class="hos-btn" id="hos-he-replay">Replay</button>
  </div>
  <div class="sim-grid-2 hos-he-grid">
    <section class="sim-card hos-he-card hos-he-card--good" data-narr="he-plus-panel">
      <div class="hos-he-head">
        <h2 class="sim-title">He⁺ (1 e⁻)</h2>
        <span class="hos-badge hos-badge--good">Matches ✓</span>
      </div>
      <svg class="hos-he-svg" viewBox="0 0 260 198" role="img" aria-label="Helium ion He+ with one electron and observed lines matching Bohr ticks">
        <circle cx="130" cy="68" r="38" class="hos-orbit"/>
        <circle cx="130" cy="68" r="14" class="hos-nuc"/>
        <text x="130" y="74" text-anchor="middle" class="hos-nuc-txt">2+</text>
        <circle cx="168" cy="68" r="8" class="hos-elec"/>
        <text x="168" y="73" text-anchor="middle" class="hos-elec-txt">−</text>

        <text x="6" y="140" class="hos-svg-lbl">Bohr Z=2</text>
        <rect x="86" y="124" width="166" height="24" rx="5" class="hos-spec-well"/>
        <line x1="110" y1="127" x2="110" y2="145" class="hos-tick"/>
        <line x1="150" y1="127" x2="150" y2="145" class="hos-tick"/>
        <line x1="194" y1="127" x2="194" y2="145" class="hos-tick"/>
        <line x1="226" y1="127" x2="226" y2="145" class="hos-tick"/>

        <text x="6" y="174" class="hos-svg-lbl">Observed</text>
        <rect x="86" y="158" width="166" height="24" rx="5" class="hos-spec-well"/>
        <line x1="110" y1="161" x2="110" y2="179" class="hos-obs-good"/>
        <line x1="150" y1="161" x2="150" y2="179" class="hos-obs-good"/>
        <line x1="194" y1="161" x2="194" y2="179" class="hos-obs-good"/>
        <line x1="226" y1="161" x2="226" y2="179" class="hos-obs-good"/>
      </svg>
    </section>

    <section class="sim-card hos-he-card hos-he-card--bad" data-narr="he-neutral-panel">
      <div class="hos-he-head">
        <h2 class="sim-title">Neutral He (2 e⁻)</h2>
        <span class="hos-badge hos-badge--bad">Misses ✕</span>
      </div>
      <svg class="hos-he-svg" viewBox="0 0 260 198" role="img" aria-label="Neutral helium with two electrons repelling each other and observed lines shifted off Bohr ticks">
        <circle cx="130" cy="68" r="38" class="hos-orbit"/>
        <circle cx="130" cy="68" r="14" class="hos-nuc"/>
        <text x="130" y="74" text-anchor="middle" class="hos-nuc-txt">2+</text>

        <!-- Two electrons pushed apart by repulsion -->
        <g id="hos-he-e1" transform="translate(0,0)">
          <circle cx="99" cy="60" r="8" class="hos-elec"/>
          <text x="99" y="65" text-anchor="middle" class="hos-elec-txt">−</text>
        </g>
        <g id="hos-he-e2" transform="translate(0,0)">
          <circle cx="161" cy="60" r="8" class="hos-elec"/>
          <text x="161" y="65" text-anchor="middle" class="hos-elec-txt">−</text>
        </g>
        <!-- Animated repulsion arrows between the two electrons -->
        <g id="hos-repel" opacity="0">
          <path d="M122 42 L104 42 M109 38 L103 42 L109 46" class="hos-repel-arrow"/>
          <path d="M138 42 L156 42 M151 38 L157 42 L151 46" class="hos-repel-arrow"/>
          <text x="130" y="20" text-anchor="middle" class="hos-repel-lbl">e⁻ ↔ e⁻ push</text>
        </g>

        <text x="6" y="140" class="hos-svg-lbl">Bohr Z=2</text>
        <rect x="86" y="124" width="166" height="24" rx="5" class="hos-spec-well"/>
        <line x1="110" y1="127" x2="110" y2="145" class="hos-tick"/>
        <line x1="150" y1="127" x2="150" y2="145" class="hos-tick"/>
        <line x1="194" y1="127" x2="194" y2="145" class="hos-tick"/>
        <line x1="226" y1="127" x2="226" y2="145" class="hos-tick"/>

        <text x="6" y="174" class="hos-svg-lbl">Observed</text>
        <rect x="86" y="158" width="166" height="24" rx="5" class="hos-spec-well"/>
        <line id="hos-he-l0" x1="110" y1="161" x2="110" y2="179" class="hos-obs-bad"/>
        <line id="hos-he-l1" x1="150" y1="161" x2="150" y2="179" class="hos-obs-bad"/>
        <line id="hos-he-l2" x1="194" y1="161" x2="194" y2="179" class="hos-obs-bad"/>
        <line id="hos-he-l3" x1="226" y1="161" x2="226" y2="179" class="hos-obs-bad"/>
      </svg>
    </section>
  </div>
</div>
`;

const HTML = `<div class="hos-root" data-world="overview">${OVERVIEW_HTML}${HELIUM_HTML}</div>`;

const CSS = SIM_LOOK_DOM_CSS + SIM_WORLD_CSS + `
.hos-root { ${labCssTokens()} display: flex; flex-direction: column; gap: 6px; }
.hos-view { display: flex; flex-direction: column; gap: 6px; }
.hos-view[hidden] { display: none; }

.hos-cards-row {
  display: grid;
  grid-template-columns: minmax(0, 1.7fr) minmax(0, 2fr);
  gap: 6px;
  align-items: stretch;
}
.hos-blanks {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}
.hos-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  padding: 5px 6px;
  text-align: center;
  transition: opacity 0.3s ease, border-color 0.3s ease;
}
.hos-h { border-color: var(--sim-good); }
.hos-ctop { display: flex; align-items: center; gap: 6px; }
.hos-cmeta { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; line-height: 1.15; }
.hos-sym {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: var(--sim-radius-sm);
  font-size: 18px;
  font-weight: 800;
  background: var(--sim-bg-cell);
  border: 2px solid var(--sim-stroke);
  color: var(--sim-label);
}
.hos-sym--h {
  background: var(--sim-good);
  border-color: var(--sim-good);
  color: var(--sim-ink-on-good, var(--sim-bg-deep));
}
.hos-cname { font-size: 17px; font-weight: 800; color: var(--sim-label); }
.hos-ce { font-size: 17px; color: var(--sim-label-muted); }
.hos-cfoot { font-size: 15px; font-weight: 700; color: var(--sim-label-muted); }
.hos-mini-lines { width: 110px; height: 22px; display: block; }
.hos-mini-bg { fill: var(--sim-bg-deep); stroke: var(--sim-stroke); stroke-width: 1.5; }
.hos-blank { opacity: 0.65; }
.hos-q { font-size: var(--sim-text-lg); font-weight: 800; color: var(--sim-label-muted); line-height: 1; }

/* Beat emphasis in overview world */
.sim-ui[data-step="0"] .hos-bench-card { opacity: 0.72; }
.sim-ui[data-step="1"] .hos-cards-row,
.sim-ui[data-step="2"] .hos-cards-row { opacity: 0.68; }
.sim-ui[data-step="1"] .hos-bench-card,
.sim-ui[data-step="2"] .hos-bench-card { border-color: var(--sim-accent); opacity: 1; }

.hos-bench-card { display: flex; flex-direction: column; gap: 4px; padding: 6px 8px; }
.hos-bar, .hos-he-bar { display: flex; flex-direction: row; align-items: center; justify-content: space-between; gap: 8px; }
.hos-he-bar { padding: 7px 10px; }
.hos-bar-title { font-size: 17px; font-weight: 800; color: var(--sim-label); }
.hos-btn {
  font: inherit;
  font-size: 17px;
  font-weight: 700;
  min-height: 44px;
  padding: 5px 14px;
  border-radius: var(--sim-radius-pill);
  border: var(--sim-border);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
  cursor: pointer;
}
.hos-btn:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }

.hos-bench-stage { display: flex; justify-content: center; }
.hos-jar-svg { width: 100%; max-width: 436px; height: auto; display: block; }
.hos-table { fill: color-mix(in oklab, var(--sim-stroke) 32%, var(--sim-bg-cell)); }
.hos-jar-glass { fill: color-mix(in oklab, var(--sim-glass, var(--sim-series-1)) 10%, var(--sim-bg-surface)); stroke: var(--sim-stroke); stroke-width: 2.6; }
.hos-stopper { fill: color-mix(in oklab, var(--sim-stroke) 36%, var(--sim-bg-cell)); stroke: var(--sim-stroke); stroke-width: 2; }
.hos-alcohol { fill: color-mix(in oklab, var(--sim-glass, var(--sim-series-1)) 28%, var(--sim-bg-surface)); }
.hos-meniscus { stroke: var(--sim-accent); stroke-width: 2.2; }
.hos-paper { fill: var(--sim-bg-surface); stroke: var(--sim-stroke); stroke-width: 2; }
.hos-wet-fill { fill: color-mix(in oklab, var(--sim-glass, var(--sim-series-1)) 22%, var(--sim-bg-surface)); }
.hos-front-line { stroke: var(--sim-accent); stroke-width: 2; stroke-dasharray: 4 3; }
.hos-origin-line { stroke: var(--sim-label-muted); stroke-width: 1.5; stroke-dasharray: 3 3; }
.hos-spot { fill: color-mix(in oklab, var(--sim-good) 52%, var(--sim-stroke)); }
.hos-band-olive { fill: color-mix(in oklab, var(--sim-good) 48%, var(--sim-stroke)); }
.hos-band-bright { fill: var(--sim-good); }
.hos-band-pale { fill: color-mix(in oklab, var(--sim-warning) 68%, var(--sim-good)); }
.hos-leader { stroke: var(--sim-label-muted); stroke-width: 1.6; }
/* 18.5px SVG units on 360-wide viewBox -> >= 12.6px even at 0.72x phone scale */
.hos-jar-lbl { font: 700 18.5px/1 var(--sim-font); fill: var(--sim-label-muted); }
.hos-jar-lbl--strong { font-weight: 800; fill: var(--sim-label); }
.hos-bottle-glass { fill: color-mix(in oklab, var(--sim-glass, var(--sim-series-1)) 12%, var(--sim-bg-surface)); stroke: var(--sim-accent); stroke-width: 2.4; stroke-dasharray: 5 3; }
.hos-bottle-q { font: 800 30px/1 var(--sim-font); fill: var(--sim-accent); }

/* Helium-test world */
.hos-he-grid { gap: 8px; align-items: stretch; }
.hos-he-card { display: flex; flex-direction: column; gap: 5px; padding: 7px 9px; }
.hos-he-card--good { border-color: var(--sim-good); }
.hos-he-card--bad { border-color: var(--sim-error); }
.hos-he-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px; }
.hos-he-head .sim-title { margin: 0; font-size: var(--sim-text-md); }
.hos-badge {
  font-size: var(--sim-text-sm);
  font-weight: 800;
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill);
}
.hos-badge--good { background: var(--sim-good); color: var(--sim-bg-deep); }
.hos-badge--bad { background: var(--sim-error); color: var(--sim-bg-deep); }

.hos-he-svg { width: 100%; height: auto; display: block; }
.hos-orbit { fill: none; stroke: var(--sim-stroke); stroke-width: 2.4; stroke-dasharray: 5 4; }
.hos-nuc { fill: var(--sim-series-6); stroke: var(--sim-stroke); stroke-width: 2; }
.hos-nuc-txt { font: 800 16px/1 var(--sim-font); fill: var(--sim-bg-deep); }
.hos-elec { fill: var(--sim-accent); stroke: var(--sim-bg-deep); stroke-width: 2; }
.hos-elec-txt { font: 800 16px/1 var(--sim-font); fill: var(--sim-bg-deep); }
.hos-repel-arrow { fill: none; stroke: var(--sim-error); stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
.hos-repel-lbl { font: 800 16px/1 var(--sim-font); fill: var(--sim-error); }
.hos-svg-lbl { font: 700 16px/1 var(--sim-font); fill: var(--sim-label-muted); }
.hos-spec-well { fill: var(--sim-bg-deep); stroke: var(--sim-stroke); stroke-width: 1.8; }
.hos-tick { stroke: var(--sim-label-muted); stroke-width: 2.4; stroke-dasharray: 3 2; stroke-linecap: round; }
.hos-obs-good { stroke: var(--sim-good); stroke-width: 3.4; stroke-linecap: round; }
.hos-obs-bad { stroke: var(--sim-error); stroke-width: 3.4; stroke-linecap: round; }

/* Focus cues (active only during narration) */
[data-narr-on~="h-card"] [data-narr="h-card"],
[data-narr-on~="blank-cards"] [data-narr="blank-cards"],
[data-narr-on~="leaf-strip"] [data-narr="leaf-strip"],
[data-narr-on~="pigment-bands"] [data-narr="pigment-bands"],
[data-narr-on~="he-plus-panel"] [data-narr="he-plus-panel"],
[data-narr-on~="he-neutral-panel"] [data-narr="he-neutral-panel"] {
  outline: 3px solid var(--sim-annot, var(--sim-accent));
  outline-offset: 2px;
}

/* Portrait (390px phone): compact single 4-card strip + 150px jar + Replay (<= 285px tall so width >= 320px) */
.sim-dom-root--portrait .hos-root,
.sim-dom-root--portrait .hos-view { gap: 4px; }
.sim-dom-root--portrait .hos-cards-row { grid-template-columns: minmax(0, 1.38fr) minmax(0, 1.62fr); gap: 4px; }
.sim-dom-root--portrait .hos-h { flex-direction: column; justify-content: center; padding: 3px 5px; gap: 2px; }
.sim-dom-root--portrait .hos-ctop { gap: 4px; }
.sim-dom-root--portrait .hos-sym { width: 22px; height: 22px; font-size: 14.5px; }
.sim-dom-root--portrait .hos-cname { font-size: 14.5px; }
.sim-dom-root--portrait .hos-ce { font-size: 14px; }
.sim-dom-root--portrait .hos-cfoot { display: none; }
.sim-dom-root--portrait .hos-mini-lines { width: 92px; height: 15px; }
.sim-dom-root--portrait .hos-blanks { gap: 3px; }
.sim-dom-root--portrait .hos-blank { padding: 3px 2px; gap: 1px; }
.sim-dom-root--portrait .hos-blank .hos-cname { display: none; }
.sim-dom-root--portrait .hos-q { font-size: 15px; }
.sim-dom-root--portrait .hos-bench-card { padding: 4px 6px; gap: 3px; }
.sim-dom-root--portrait .hos-bar-title { font-size: 15px; }
.sim-dom-root--portrait .hos-btn { min-height: 46px; font-size: 15px; padding: 4px 12px; }
.sim-dom-root--portrait .hos-jar-svg { max-height: 150px; width: auto; max-width: 100%; }
.sim-dom-root--portrait .hos-he-grid { grid-template-columns: minmax(0, 1fr); }
`;

export class HydrogenOnlyScene extends withBeats(DomSimulation) {
  static WIDTH = 540;
  static HEIGHT = 432;
  static PORTRAIT_WIDTH = 360;
  static PORTRAIT_HEIGHT = 278;
  static FIT = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = { 3: MAP3, 1: MAP1 };
  static WORLDS = {
    overview: { label: { en: 'H vs other elements + leaf strip' }, params: { focus: 'all' } },
    'helium-test': { label: { en: 'He⁺ vs neutral He' }, params: { focus: 'helium' } },
  };
  static ARIA_LABEL = 'Hydrogen compared with helium, lithium, and sodium, plus a paper strip dipping into clean alcohol to separate a green leaf extract spot into three green/yellow bands, or a side-by-side comparison of He+ and neutral He.';
  static CONTROLS = [];
  static SETTING = 'lab';

  async setup() {
    this._activeWorld = this.config?.world === 'helium-test' ? 'helium-test' : 'overview';
    this._climbDone = false;
    this._animHandle = 0;

    await super.setup();
    this.render({ css: CSS, html: HTML });
    applyToneInks(this.root);

    this._elRoot = this.root.querySelector('.hos-root');
    this._elOverview = this.root.querySelector('.hos-overview');
    this._elHelium = this.root.querySelector('.hos-helium');
    this._elWet = this.root.querySelector('#hos-wet');
    this._elFront = this.root.querySelector('#hos-front-line');
    this._elSpot = this.root.querySelector('#hos-spot');
    this._elBands = this.root.querySelector('#hos-bands');
    this._elBandPale = this.root.querySelector('#hos-band-pale');
    this._elBandBright = this.root.querySelector('#hos-band-bright');
    this._elBandOlive = this.root.querySelector('#hos-band-olive');
    this._elBandLabels = this.root.querySelector('#hos-band-labels');
    this._elBottle = this.root.querySelector('#hos-bottle');
    this._btnReplay = this.root.querySelector('#hos-replay');
    this._btnHeReplay = this.root.querySelector('#hos-he-replay');
    this._elHeE1 = this.root.querySelector('#hos-he-e1');
    this._elHeE2 = this.root.querySelector('#hos-he-e2');
    this._elRepel = this.root.querySelector('#hos-repel');
    this._heLines = [0, 1, 2, 3].map((i) => this.root.querySelector(`#hos-he-l${i}`));

    this._btnReplay?.addEventListener('click', () => this._runClimb(true));
    this._btnHeReplay?.addEventListener('click', () => this._runHeliumShift(true));

    this._applyWorldVisual(this._activeWorld, false);
    this.onStep(this.stepIndex ?? 0);
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  narrationFocus(focus) {
    narrOn(this, focus);
  }

  applyWorldParams(rest, worldId) {
    const next = worldId === 'helium-test' || rest?.focus === 'helium' ? 'helium-test' : 'overview';
    this._activeWorld = next;
    this._applyWorldVisual(next, true);
  }

  worldValues() {
    return {
      ...super.worldValues(),
      focus: this._activeWorld === 'helium-test' ? 'helium' : 'all',
      world: this._activeWorld,
    };
  }

  _applyWorldVisual(worldId, animate) {
    this._cancelAnim();
    const isHe = worldId === 'helium-test';
    if (this._elRoot?.dataset) this._elRoot.dataset.world = worldId;
    if (this._elOverview) this._elOverview.hidden = isHe;
    if (this._elHelium) this._elHelium.hidden = !isHe;
    if (isHe) {
      this._runHeliumShift(animate);
    } else {
      this.onStep(this.stepIndex ?? 0);
    }
    this.refit?.();
  }

  onStep(stepIdx) {
    if (this._activeWorld === 'helium-test') {
      this._runHeliumShift(true);
      return;
    }
    this._cancelAnim();
    if (stepIdx === 0) {
      this._setClimbProgress(0);
      this._setBottleState(0, 1);
    } else if (stepIdx === 1) {
      this._setBottleState(0, 1);
      this._runClimb(true);
    } else {
      this._setClimbProgress(1);
      this._runBottlePulse();
    }
    this.refit?.();
  }

  _cancelAnim() {
    if (this._animHandle) {
      cancelAnimationFrame(this._animHandle);
      this._animHandle = 0;
    }
  }

  _setClimbProgress(prog) {
    const u = Math.max(0, Math.min(1, prog));
    const frontY = SOLVENT_BASE_Y - (SOLVENT_BASE_Y - FRONT_FINAL_Y) * u;
    const wetH = Math.max(10, 158 - frontY);

    if (this._elWet?.setAttribute) {
      this._elWet.setAttribute('y', frontY.toFixed(1));
      this._elWet.setAttribute('height', wetH.toFixed(1));
    }
    if (this._elFront?.setAttribute) {
      this._elFront.setAttribute('y1', frontY.toFixed(1));
      this._elFront.setAttribute('y2', frontY.toFixed(1));
      this._elFront.setAttribute('opacity', u > 0.02 ? '0.85' : '0');
    }

    // Separation begins once the solvent front crosses the extract spot (u > 0.14)
    const sep = Math.max(0, Math.min(1, (u - 0.14) / 0.86));
    const sepEased = inOutCubic(sep);

    if (this._elSpot?.setAttribute) {
      this._elSpot.setAttribute('opacity', (1 - 0.72 * sepEased).toFixed(3));
    }
    if (this._elBands?.setAttribute) {
      this._elBands.setAttribute('opacity', sep > 0.02 ? Math.min(1, sep * 2.5).toFixed(3) : '0');
    }

    const yOlive = SPOT_ORIGIN_Y - (SPOT_ORIGIN_Y - BAND_FINAL_Y.olive) * sepEased;
    const yBright = SPOT_ORIGIN_Y - (SPOT_ORIGIN_Y - BAND_FINAL_Y.bright) * sepEased;
    const yPale = SPOT_ORIGIN_Y - (SPOT_ORIGIN_Y - BAND_FINAL_Y.pale) * sepEased;

    this._elBandOlive?.setAttribute?.('y', (yOlive - 4).toFixed(1));
    this._elBandBright?.setAttribute?.('y', (yBright - 4).toFixed(1));
    this._elBandPale?.setAttribute?.('y', (yPale - 4).toFixed(1));

    if (this._elBandLabels?.setAttribute) {
      this._elBandLabels.setAttribute('opacity', Math.max(0, (sepEased - 0.45) / 0.55).toFixed(3));
    }
    this._climbDone = u >= 0.99;
  }

  _runClimb(animate) {
    this._cancelAnim();
    if (!animate || reducedMotion()) {
      this._setClimbProgress(1);
      return;
    }
    this._setClimbProgress(0);
    this.animateFor?.(CLIMB_MS + 140);
    let t0 = null;
    const frame = (ts) => {
      if (t0 === null) t0 = ts;
      const frac = Math.min(1, (ts - t0) / CLIMB_MS);
      this._setClimbProgress(inOutCubic(frac));
      if (frac < 1) {
        this._animHandle = requestAnimationFrame(frame);
      } else {
        this._animHandle = 0;
      }
    };
    this._animHandle = requestAnimationFrame(frame);
  }

  _setBottleState(opacity, scale) {
    if (!this._elBottle?.setAttribute) return;
    this._elBottle.setAttribute('opacity', opacity.toFixed(3));
    this._elBottle.setAttribute('transform', `translate(325,102) scale(${scale.toFixed(3)}) translate(-325,-102)`);
  }

  _runBottlePulse() {
    this._cancelAnim();
    if (reducedMotion()) {
      this._setBottleState(1, 1);
      return;
    }
    this.animateFor?.(PULSE_MS + 120);
    let t0 = null;
    const frame = (ts) => {
      if (t0 === null) t0 = ts;
      const frac = Math.min(1, (ts - t0) / PULSE_MS);
      const bump = 1 + 0.08 * Math.sin(frac * Math.PI);
      this._setBottleState(Math.min(1, frac * 1.6), bump);
      if (frac < 1) {
        this._animHandle = requestAnimationFrame(frame);
      } else {
        this._animHandle = 0;
        this._setBottleState(1, 1);
      }
    };
    this._animHandle = requestAnimationFrame(frame);
  }

  _setHeliumShift(prog) {
    const eased = inOutCubic(Math.max(0, Math.min(1, prog)));
    const pushPx = 11 * eased;
    this._elHeE1?.setAttribute?.('transform', `translate(${(-pushPx).toFixed(1)}, ${(3 * eased).toFixed(1)})`);
    this._elHeE2?.setAttribute?.('transform', `translate(${pushPx.toFixed(1)}, ${(3 * eased).toFixed(1)})`);
    this._elRepel?.setAttribute?.('opacity', Math.min(1, eased * 1.4).toFixed(3));

    const baseXs = [110, 150, 194, 226];
    const deltas = [-10, +13, -12, +9];
    this._heLines.forEach((lineEl, i) => {
      if (!lineEl?.setAttribute) return;
      const xVal = (baseXs[i] + deltas[i] * eased).toFixed(1);
      lineEl.setAttribute('x1', xVal);
      lineEl.setAttribute('x2', xVal);
    });
  }

  _runHeliumShift(animate) {
    this._cancelAnim();
    if (!animate || reducedMotion()) {
      this._setHeliumShift(1);
      return;
    }
    this._setHeliumShift(0);
    this.animateFor?.(HELIUM_MS + 120);
    let t0 = null;
    const frame = (ts) => {
      if (t0 === null) t0 = ts;
      const frac = Math.min(1, (ts - t0) / HELIUM_MS);
      this._setHeliumShift(frac);
      if (frac < 1) {
        this._animHandle = requestAnimationFrame(frame);
      } else {
        this._animHandle = 0;
      }
    };
    this._animHandle = requestAnimationFrame(frame);
  }

  testState() {
    return {
      world: this._activeWorld,
      step: this.stepIndex ?? 0,
      cards: BLANK_ELEMENTS.length + 1,
      filled: 1,
      bands: this._activeWorld === 'overview' && this._climbDone ? 3 : 0,
    };
  }

  destroy() {
    this._cancelAnim();
    this._elRoot = null;
    this._elOverview = null;
    this._elHelium = null;
    this._elWet = null;
    this._elFront = null;
    this._elSpot = null;
    this._elBands = null;
    this._elBandPale = null;
    this._elBandBright = null;
    this._elBandOlive = null;
    this._elBandLabels = null;
    this._elBottle = null;
    this._btnReplay = null;
    this._btnHeReplay = null;
    this._elHeE1 = null;
    this._elHeE2 = null;
    this._elRepel = null;
    this._heLines = [];
    super.destroy();
  }
}
