/**
 * GapRuleScene.js - blk-l02-s08 (3 beats, WORLDS: litre-wide / litre-close)
 * and detour blk-l02-d01 (1 beat, world: litre-close).
 *
 * Volume comparison (5 mL lab column vs 1,000 mL / 1 L round flask of one clear
 * miscible liquid layer), animated stylized distillation schematic (Simple
 * distillation vs Fractional distillation through a packed fractionating tube),
 * compact 25 °C rule strip, and an in-scene boiling-point gap slider (5–60 °C).
 *
 * Focus IDs (blk-l02-s08.md & blk-l02-d01.md):
 *   scale-compare, litre-flask, gap-meter, distill-schematic,
 *   rule-strip, fractionating-tube
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { clamp01 } from 'simulations/base/kit/SimLook.js';
import { SIM_WORLD_CSS } from 'simulations/base/kit/SimWorld.js';
import { narrOn } from 'simulations/base/kit/SimNarration.js';
import { labCssTokens } from '../shared/LabBackdrop.js';

const THRESHOLD = 25;   // >= 25 °C -> Simple distillation, < 25 °C -> Fractional distillation
const GAP_WIDE = 40;    // litre-wide world
const GAP_CLOSE = 8;    // litre-close world
const GAP_MIN = 5;
const GAP_MAX = 60;

const PULSE_MS = 550;   // b0 volume-scale comparison animation
const DISTILL_MS = 820; // b1 / b2 / slider / replay distillation animation

const MAP3 = [
  [{ idx: 0, dwellMs: null }], // b0: 5 mL column vs 1 L flask scale comparison
  [{ idx: 1, dwellMs: null }], // b1: litre-wide (40 °C) -> Simple distillation animated
  [{ idx: 2, dwellMs: null }], // b2: litre-close (8 °C) -> Fractional distillation animated
];
const MAP1 = [
  [{ idx: 2, dwellMs: null }], // d01 detour (1 beat, world: litre-close)
];

const easeOutCubic = (u) => 1 - ((1 - u) ** 3);
const easeInOut = (u) => (u < 0.5 ? 2 * u * u : 1 - ((-2 * u + 2) ** 2) / 2);
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const SMALL_COL_SVG = `
<svg class="gr-col-svg" viewBox="0 0 84 72" role="img" aria-label="Small 5 mL packed lab column">
  <path d="M26 4 H58 L50 16 H34 Z" class="gr-glass"/>
  <rect x="34" y="15" width="16" height="32" rx="6" class="gr-glass"/>
  <rect x="37" y="21" width="10" height="20" rx="3" class="gr-packing"/>
  <circle cx="40" cy="26" r="1.7" class="gr-bead"/>
  <circle cx="44" cy="31" r="1.7" class="gr-bead"/>
  <circle cx="40" cy="36" r="1.7" class="gr-bead"/>
  <path d="M42 47 V53 M35 51 H51" class="gr-rim" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="42" cy="61" r="8" class="gr-glass"/>
  <path d="M34.5 62 A8 8 0 0 0 49.5 62 Z" class="gr-liq-a"/>
</svg>`;

const LITRE_FLASK_SVG = `
<svg class="gr-flask-svg" viewBox="0 0 116 78" role="img" aria-label="One litre round flask holding one clear miscible liquid layer">
  <rect x="48" y="4" width="20" height="5" rx="2.5" class="gr-glass"/>
  <rect x="51" y="8" width="14" height="17" rx="2" class="gr-glass"/>
  <circle cx="58" cy="48" r="26" class="gr-glass"/>
  <path id="gr-litre-wave" d="M33.2 52 A26 26 0 0 0 82.8 52 Z" class="gr-liq-mix"/>
  <line id="gr-litre-meniscus" x1="33.4" y1="52" x2="82.6" y2="52" class="gr-meniscus"/>
  <path d="M41 37 A18 18 0 0 1 48 29" class="gr-glint"/>
</svg>`;

const DISTILL_SVG = `
<svg class="gr-dist-svg" viewBox="0 0 296 144" role="img" aria-label="Distillation schematic with boiling flask, fractionating tube, condenser, and receiver flask">
  <!-- Heat burner under boiling flask -->
  <ellipse cx="60" cy="122" rx="20" ry="3.8" class="gr-burner"/>
  <path id="gr-flame" d="M53 120 Q60 109 67 120 Z" class="gr-flame"/>

  <!-- Boiling flask (left) -->
  <rect x="51" y="62" width="18" height="18" rx="3" class="gr-glass"/>
  <circle cx="60" cy="96" r="22" class="gr-glass"/>
  <path d="M39.2 101 A22 22 0 0 0 80.8 101 Z" class="gr-liq-mix"/>
  <line x1="39.4" y1="101" x2="80.6" y2="101" class="gr-meniscus"/>
  <text x="60" y="140" text-anchor="middle" class="gr-svg-lbl">1 L mix</text>

  <!-- Simple vapour arm (active when gap >= 25) -->
  <g id="gr-simple-arm">
    <path d="M60 66 V40 Q60 32 70 32 H106 L128 42" class="gr-tube-bg"/>
    <path d="M60 66 V40 Q60 32 70 32 H106 L128 42" class="gr-tube-edge"/>
  </g>

  <!-- Packed fractionating tube (always present for Focus cue; active when gap < 25) -->
  <g id="gr-frac-tube" data-narr="fractionating-tube">
    <rect x="46" y="10" width="28" height="56" rx="10" class="gr-frac-shell"/>
    <rect x="51" y="16" width="18" height="44" rx="5" class="gr-packing"/>
    <circle cx="56" cy="23" r="2.8" class="gr-bead"/>
    <circle cx="64" cy="28" r="2.8" class="gr-bead"/>
    <circle cx="56" cy="35" r="2.8" class="gr-bead"/>
    <circle cx="64" cy="42" r="2.8" class="gr-bead"/>
    <circle cx="57" cy="49" r="2.8" class="gr-bead"/>
    <circle cx="64" cy="55" r="2.8" class="gr-bead"/>
    <path d="M74 21 H102 L128 42" class="gr-tube-bg"/>
    <path d="M74 21 H102 L128 42" class="gr-tube-edge"/>
  </g>

  <!-- Downward-sloped water-jacket condenser -->
  <g id="gr-condenser">
    <path d="M126 41 L218 76" class="gr-tube-bg"/>
    <path d="M126 41 L218 76" class="gr-tube-edge"/>
    <path d="M136 34 L209 62 L202 79 L129 51 Z" class="gr-jacket"/>
    <text x="200" y="34" text-anchor="middle" class="gr-svg-lbl">Condenser</text>
  </g>

  <!-- Receiver flask (right) -->
  <g id="gr-receiver">
    <rect x="226" y="76" width="16" height="14" rx="2.5" class="gr-glass"/>
    <circle cx="234" cy="108" r="20" class="gr-glass"/>
    <path id="gr-recv-liq" d="M216.2 115 A20 20 0 0 0 251.8 115 Z" class="gr-liq-pure"/>
    <text x="234" y="140" text-anchor="middle" class="gr-svg-lbl">Collected</text>
  </g>

  <!-- Animated vapour bubbles & condensed droplets (lower-boiling vapour -> receiver) -->
  <g id="gr-vap-low">
    <circle class="gr-dot-low" id="gr-vl0" cx="60" cy="86" r="4.2" opacity="0"/>
    <circle class="gr-dot-low" id="gr-vl1" cx="60" cy="60" r="4.2" opacity="0"/>
    <circle class="gr-dot-low" id="gr-vl2" cx="104" cy="32" r="4.2" opacity="0"/>
    <circle class="gr-dot-low" id="gr-vl3" cx="172" cy="58" r="4.2" opacity="0"/>
    <circle class="gr-dot-low" id="gr-vl4" cx="234" cy="90" r="4" opacity="0"/>
  </g>

  <!-- Animated higher-boiling droplets condensing & falling BACK down packed tube -->
  <g id="gr-vap-ret" opacity="0">
    <circle class="gr-dot-ret" id="gr-vr0" cx="56" cy="34" r="3.8" opacity="0"/>
    <circle class="gr-dot-ret" id="gr-vr1" cx="65" cy="46" r="3.8" opacity="0"/>
    <path id="gr-ret-arrow" d="M37 24 V50 M32 45 L37 51 L42 45" class="gr-ret-arrow"/>
    <text x="80" y="14" text-anchor="start" class="gr-svg-sub">Re-boil</text>
  </g>
</svg>`;

const HTML = `
<div class="gr-wrap" data-world="litre-wide" data-method="simple">
  <!-- Top: Volume comparison (5 mL lab column vs 1,000 mL / 1 L flask) -->
  <section class="sim-card gr-scale" data-narr="scale-compare">
    <div class="gr-vessel gr-vessel--col" id="gr-col-box">
      ${SMALL_COL_SVG}
      <div class="gr-vmeta">
        <span class="gr-vtitle">Lab column</span>
        <span class="gr-vcap" id="gr-col-cap">5 mL / run</span>
      </div>
    </div>

    <div class="gr-vs" aria-hidden="true">
      <span class="gr-vs-badge" id="gr-vs-badge">200×</span>
      <div class="gr-vs-bar"><span class="gr-vs-fill" id="gr-vs-fill"></span></div>
    </div>

    <div class="gr-vessel gr-vessel--flask" data-narr="litre-flask">
      ${LITRE_FLASK_SVG}
      <div class="gr-vmeta">
        <span class="gr-vtitle">1 L batch</span>
        <span class="gr-vcap">1,000 mL · miscible</span>
      </div>
    </div>
  </section>

  <!-- Middle: Live distillation schematic + 25 °C rule strip -->
  <div class="gr-mid">
    <section class="sim-card gr-dist" data-narr="distill-schematic">
      <div class="gr-dist-head">
        <span class="gr-method-pill" id="gr-method-pill">Simple distillation</span>
        <button type="button" class="gr-replay" id="gr-replay" aria-label="Replay distillation animation">Replay</button>
      </div>
      ${DISTILL_SVG}
    </section>

    <section class="sim-card gr-rule" data-narr="rule-strip">
      <div class="gr-rule-head">25 °C rule</div>
      <div class="gr-rule-row" id="gr-row-simple" data-lit="true">
        <span class="gr-rule-cond">≥ 25 °C</span>
        <span class="gr-rule-name">Simple distillation</span>
        <span class="gr-rule-sub">One boil-off</span>
      </div>
      <div class="gr-rule-row" id="gr-row-frac" data-lit="false">
        <span class="gr-rule-cond">&lt; 25 °C</span>
        <span class="gr-rule-name">Fractional distillation</span>
        <span class="gr-rule-sub">Packed tube cycles</span>
      </div>
    </section>
  </div>

  <!-- Bottom: Boiling-point gap meter (5–60 °C slider synced with world lever) -->
  <section class="sim-card gr-meter" data-narr="gap-meter">
    <div class="gr-meter-head">
      <label class="gr-meter-lbl" for="gr-gap-slider">Boiling-point gap</label>
      <output class="gr-meter-val" id="gr-gap-val" for="gr-gap-slider">40 °C</output>
    </div>
    <div class="gr-track">
      <input type="range" id="gr-gap-slider" min="${GAP_MIN}" max="${GAP_MAX}" step="1" value="${GAP_WIDE}" aria-label="Boiling-point gap in degrees Celsius">
      <span class="gr-tick" aria-hidden="true">25 °C</span>
    </div>
  </section>
</div>
`;

const CSS = SIM_LOOK_DOM_CSS + SIM_WORLD_CSS + `
.gr-wrap { ${labCssTokens()} display: flex; flex-direction: column; gap: 3px; }

/* Top volume comparison */
.gr-scale {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1.12fr);
  align-items: center;
  gap: 5px;
  padding: 3px 6px;
  transition: opacity 0.25s ease, border-color 0.25s ease;
}
.gr-vessel {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 3px 5px;
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-cell);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 60%, transparent);
  transition: opacity 0.25s ease, border-color 0.25s ease;
}
.gr-vessel--col.is-dimmed {
  opacity: 0.62;
  border-style: dashed;
}
.gr-vessel--flask {
  border-color: color-mix(in oklab, var(--sim-accent) 60%, var(--sim-stroke));
}
.gr-col-svg { width: 34px; height: 32px; flex: 0 0 auto; display: block; }
.gr-flask-svg { width: 42px; height: 34px; flex: 0 0 auto; display: block; }
.gr-vmeta { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.gr-vtitle { font-size: 14px; font-weight: 800; line-height: 1.15; color: var(--sim-label); }
.gr-vcap { font-size: 14px; font-weight: 700; line-height: 1.15; color: var(--sim-label-muted); }
.gr-vcap.is-warn {
  color: var(--sim-label);
  background: color-mix(in oklab, var(--sim-error) 18%, var(--sim-bg-surface));
  padding: 1px 5px;
  border-radius: var(--sim-radius-pill);
  align-self: flex-start;
}

.gr-vs { display: flex; flex-direction: column; align-items: center; gap: 2px; width: 46px; }
.gr-vs-badge {
  font-size: 14px;
  font-weight: 800;
  padding: 1px 5px;
  border-radius: var(--sim-radius-pill);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  border: 2px solid var(--sim-accent);
  color: var(--sim-label);
}
.gr-vs-bar {
  width: 100%;
  height: 5px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-bg-cell);
  border: 1.5px solid var(--sim-stroke);
  overflow: hidden;
}
.gr-vs-fill {
  display: block;
  height: 100%;
  width: 100%;
  background: var(--sim-accent);
  transform-origin: left center;
}

/* Middle: schematic + rule strip */
.gr-mid {
  display: grid;
  grid-template-columns: minmax(0, 1.62fr) minmax(0, 1fr);
  gap: 5px;
  align-items: stretch;
  transition: opacity 0.25s ease;
}
.sim-ui[data-step="0"] .gr-scale { border-color: var(--sim-accent); }
.sim-ui[data-step="0"] .gr-mid { opacity: 0.62; }
.sim-ui[data-step="0"] .gr-meter { opacity: 0.72; }

.gr-dist {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 4px 6px;
}
.gr-dist-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
}
.gr-method-pill {
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill);
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}
.gr-replay {
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  min-height: 44px;
  min-width: 64px;
  padding: 3px 9px;
  border-radius: var(--sim-radius-pill);
  border: var(--sim-border);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  color: var(--sim-label);
  cursor: pointer;
}
.gr-replay:hover { background: color-mix(in oklab, var(--sim-accent) 12%, var(--sim-bg-surface)); }
.gr-replay:focus-visible { outline: 3px solid var(--sim-accent); outline-offset: 2px; }

.gr-dist-svg { width: 100%; height: 114px; display: block; }

/* SVG styling using theme tokens only */
.gr-glass {
  fill: color-mix(in oklab, var(--sim-glass) 15%, var(--sim-bg-surface));
  stroke: color-mix(in oklab, var(--sim-glass) 60%, var(--sim-stroke));
  stroke-width: 2.5;
  stroke-linejoin: round;
}
.gr-rim { stroke: var(--sim-stroke); fill: none; }
.gr-packing {
  fill: color-mix(in oklab, var(--sim-warning) 20%, var(--sim-bg-cell));
  stroke: color-mix(in oklab, var(--sim-stroke) 65%, transparent);
  stroke-width: 1.6;
}
.gr-bead { fill: color-mix(in oklab, var(--sim-stroke) 55%, var(--sim-bg-surface)); }
.gr-liq-a { fill: color-mix(in oklab, var(--sim-series-3) 48%, var(--sim-bg-surface)); }
.gr-liq-mix { fill: color-mix(in oklab, var(--sim-water) 36%, var(--sim-bg-surface)); }
.gr-liq-pure { fill: color-mix(in oklab, var(--sim-accent) 44%, var(--sim-bg-surface)); }
.gr-meniscus { stroke: color-mix(in oklab, var(--sim-water) 78%, var(--sim-stroke)); stroke-width: 2; }
.gr-glint { fill: none; stroke: color-mix(in oklab, var(--sim-glass) 52%, transparent); stroke-width: 3; stroke-linecap: round; }
.gr-burner { fill: color-mix(in oklab, var(--sim-stroke) 32%, var(--sim-bg-cell)); }
.gr-flame { fill: var(--sim-warning); opacity: 0.85; }
.gr-tube-bg {
  fill: none;
  stroke: color-mix(in oklab, var(--sim-glass) 22%, var(--sim-bg-surface));
  stroke-width: 10;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.gr-tube-edge {
  fill: none;
  stroke: color-mix(in oklab, var(--sim-glass) 65%, var(--sim-stroke));
  stroke-width: 2.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.gr-jacket {
  fill: color-mix(in oklab, var(--sim-water) 24%, transparent);
  stroke: var(--sim-water);
  stroke-width: 2.2;
  stroke-linejoin: round;
}
.gr-frac-shell {
  fill: color-mix(in oklab, var(--sim-glass) 18%, var(--sim-bg-surface));
  stroke: var(--sim-accent);
  stroke-width: 2.6;
}
.gr-dot-low { fill: var(--sim-accent); stroke: var(--sim-bg-surface); stroke-width: 1.2; }
.gr-dot-ret { fill: var(--sim-series-6); stroke: var(--sim-bg-surface); stroke-width: 1.2; }
.gr-ret-arrow { fill: none; stroke: var(--sim-series-6); stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
.gr-svg-lbl { font: 700 17px/1 var(--sim-font); fill: var(--sim-label); }
.gr-svg-sub { font: 700 17px/1 var(--sim-font); fill: var(--sim-series-6); }

/* Method toggle inside SVG */
.gr-wrap[data-method="simple"] #gr-frac-tube { opacity: 0.16; }
.gr-wrap[data-method="simple"] #gr-simple-arm { opacity: 1; }
.gr-wrap[data-method="fractional"] #gr-frac-tube { opacity: 1; }
.gr-wrap[data-method="fractional"] #gr-simple-arm { opacity: 0.12; }

/* Rule strip (2 rows) */
.gr-rule {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 3px;
  padding: 4px 6px;
}
.gr-rule-head {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.15;
}
.gr-rule-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 4px 6px;
  border-radius: var(--sim-radius-md);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
  background: var(--sim-bg-cell);
  opacity: 0.48;
  transition: opacity 0.2s ease, border-color 0.2s ease, background 0.2s ease;
}
.gr-rule-row[data-lit="true"] {
  opacity: 1;
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
  box-shadow: 0 0 0 2px color-mix(in oklab, var(--sim-accent) 30%, transparent);
}
.gr-rule-cond { font-size: 14px; font-weight: 800; color: var(--sim-accent); line-height: 1.24; }
.gr-rule-name { font-size: 14px; font-weight: 800; color: var(--sim-label); line-height: 1.24; }
.gr-rule-sub { font-size: 14px; font-weight: 600; color: var(--sim-label-muted); line-height: 1.24; }

/* Bottom gap meter */
.gr-meter {
  display: flex;
  flex-direction: column;
  gap: 1px;
  padding: 4px 8px 4px;
}
.gr-meter-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.gr-meter-lbl { font-size: 14px; font-weight: 800; color: var(--sim-label); }
.gr-meter-val {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 18px;
  font-weight: 800;
  color: var(--sim-accent);
  min-width: 5ch;
  text-align: right;
}
.gr-track { position: relative; padding-bottom: 17px; }
.gr-track input {
  display: block;
  width: 100%;
  min-height: 26px;
  margin: 0;
  accent-color: var(--sim-accent);
  cursor: pointer;
}
.gr-tick {
  position: absolute;
  left: calc(36.36% + 2.2px);
  bottom: 0;
  transform: translateX(-50%);
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  white-space: nowrap;
}
.gr-tick::before {
  content: '';
  position: absolute;
  left: 50%;
  bottom: 15px;
  width: 2.5px;
  height: 7px;
  background: var(--sim-accent);
  transform: translateX(-50%);
}

/* Focus cues (active only during narration) */
[data-narr-on~="scale-compare"] [data-narr="scale-compare"],
[data-narr-on~="litre-flask"] [data-narr="litre-flask"],
[data-narr-on~="gap-meter"] [data-narr="gap-meter"],
[data-narr-on~="distill-schematic"] [data-narr="distill-schematic"],
[data-narr-on~="rule-strip"] [data-narr="rule-strip"] {
  outline: 3px solid var(--sim-annot, var(--sim-accent));
  outline-offset: 2px;
}
[data-narr-on~="fractionating-tube"] [data-narr="fractionating-tube"] .gr-frac-shell {
  stroke: var(--sim-annot, var(--sim-accent));
  stroke-width: 4;
}

/* Portrait (360px design -> ~0.96 scale on 390px phone; keep >= 15px text & <= 460px tall) */
.sim-dom-root--portrait .gr-wrap { gap: 4px; }
.sim-dom-root--portrait .gr-scale {
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 4px;
  padding: 4px 5px;
}
.sim-dom-root--portrait .gr-vs { display: none; }
.sim-dom-root--portrait .gr-vessel { padding: 3px 4px; gap: 4px; }
.sim-dom-root--portrait .gr-col-svg { width: 32px; height: 34px; }
.sim-dom-root--portrait .gr-flask-svg { width: 40px; height: 36px; }
.sim-dom-root--portrait .gr-vmeta { gap: 2px; }
.sim-dom-root--portrait .gr-vtitle { font-size: 15.5px; }
.sim-dom-root--portrait .gr-vcap { font-size: 15px; }
.sim-dom-root--portrait .gr-mid { grid-template-columns: minmax(0, 1fr); gap: 4px; }
.sim-dom-root--portrait .gr-dist { padding: 4px 5px; gap: 2px; }
.sim-dom-root--portrait .gr-method-pill { font-size: 15.5px; }
.sim-dom-root--portrait .gr-replay { font-size: 15.5px; }
.sim-dom-root--portrait .gr-dist-svg { height: 118px; }
.sim-dom-root--portrait .gr-rule {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
  padding: 4px 5px;
}
.sim-dom-root--portrait .gr-rule-head { display: none; }
.sim-dom-root--portrait .gr-rule-row { padding: 4px 6px; }
.sim-dom-root--portrait .gr-rule-cond { font-size: 15.5px; }
.sim-dom-root--portrait .gr-rule-name { font-size: 15.5px; }
.sim-dom-root--portrait .gr-rule-sub { display: none; }
.sim-dom-root--portrait .gr-meter { padding: 4px 7px 4px; gap: 1px; }
.sim-dom-root--portrait .gr-meter-lbl { font-size: 15.5px; }
.sim-dom-root--portrait .gr-meter-val { font-size: 18px; }
.sim-dom-root--portrait .gr-tick { font-size: 15px; }

@media (prefers-reduced-motion: reduce) {
  .gr-scale, .gr-vessel, .gr-mid, .gr-rule-row { transition: none; }
}
`;

// Piecewise linear paths for animated vapour particles (in SVG 296x144 coords)
const SIMPLE_PATH = [
  [60, 96],
  [60, 38],
  [106, 32],
  [128, 42],
  [216, 76],
  [234, 88],
  [234, 108],
];

const FRAC_LOW_PATH = [
  [60, 96],
  [60, 56],
  [57, 38],
  [60, 21],
  [102, 21],
  [128, 42],
  [216, 76],
  [234, 88],
  [234, 108],
];

const FRAC_RET_PATH_A = [
  [56, 56],
  [56, 28],
  [56, 54],
  [57, 86],
];

const FRAC_RET_PATH_B = [
  [64, 58],
  [64, 36],
  [64, 58],
  [63, 88],
];

function samplePolyline(pts, u) {
  const clamped = clamp01(u);
  const segs = pts.length - 1;
  const scaled = clamped * segs;
  const idx = Math.min(segs - 1, Math.floor(scaled));
  const local = scaled - idx;
  const p0 = pts[idx];
  const p1 = pts[idx + 1];
  return [
    p0[0] + (p1[0] - p0[0]) * local,
    p0[1] + (p1[1] - p0[1]) * local,
  ];
}

export class GapRuleScene extends withBeats(DomSimulation) {
  static WIDTH = 510;
  static HEIGHT = 345;
  static PORTRAIT_WIDTH = 360;
  static PORTRAIT_HEIGHT = 456;
  static FIT = true;
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = { 3: MAP3, 1: MAP1 };
  static WORLDS = {
    'litre-wide': {
      label: { en: '1 L · 40 °C gap' },
      params: { gap: GAP_WIDE },
    },
    'litre-close': {
      label: { en: '1 L · 8 °C gap' },
      params: { gap: GAP_CLOSE },
    },
  };
  static CONTROLS = [];
  static ARIA_LABEL = 'Volume comparison of a 5 mL lab column and a 1 litre flask of miscible liquids, a boiling-point gap slider with a 25 degree threshold, and an animated distillation diagram switching between Simple distillation and Fractional distillation.';

  async setup() {
    this._detourClose = this.config?.world === 'litre-close';
    this._gap = this._detourClose ? GAP_CLOSE : GAP_WIDE;
    this._method = this._gap >= THRESHOLD ? 'simple' : 'fractional';
    this._activeWorld = this._method === 'simple' ? 'litre-wide' : 'litre-close';
    this._animHandle = 0;
    this._animProg = 1;

    await super.setup();
    this.render({ css: CSS, html: HTML });
    applyToneInks(this.root);

    this._elWrap = this.root.querySelector('.gr-wrap');
    this._elColBox = this.root.querySelector('#gr-col-box');
    this._elColCap = this.root.querySelector('#gr-col-cap');
    this._elVsBadge = this.root.querySelector('#gr-vs-badge');
    this._elVsFill = this.root.querySelector('#gr-vs-fill');
    this._elMethodPill = this.root.querySelector('#gr-method-pill');
    this._elRowSimple = this.root.querySelector('#gr-row-simple');
    this._elRowFrac = this.root.querySelector('#gr-row-frac');
    this._elSlider = this.root.querySelector('#gr-gap-slider');
    this._elGapVal = this.root.querySelector('#gr-gap-val');
    this._elReplay = this.root.querySelector('#gr-replay');
    this._elFlame = this.root.querySelector('#gr-flame');
    this._elRecvLiq = this.root.querySelector('#gr-recv-liq');
    this._elVapRetGroup = this.root.querySelector('#gr-vap-ret');
    this._elLowDots = [0, 1, 2, 3, 4].map((i) => this.root.querySelector(`#gr-vl${i}`));
    this._elRetDots = [0, 1].map((i) => this.root.querySelector(`#gr-vr${i}`));

    this._onSliderInput = (e) => {
      const next = Number(e.target?.value);
      if (!Number.isFinite(next)) return;
      const prevMethod = this._method;
      this._applyGap(next, false, true);
      if (this._method !== prevMethod) {
        this.worldChanged?.(this._activeWorld, { gap: this._gap }, 'control');
      }
      this._playDistillAnim();
    };

    this._onReplayClick = () => {
      if (this.stepIndex === 0 && !this._detourClose) {
        this._playScalePulse();
      } else {
        this._playDistillAnim();
      }
    };

    this._elSlider?.addEventListener('input', this._onSliderInput);
    this._elSlider?.addEventListener('change', this._onSliderInput);
    this._elReplay?.addEventListener('click', this._onReplayClick);

    const initStep = this._detourClose ? 2 : (this.stepIndex ?? 0);
    this.onStep(initStep);
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  narrationFocus(focus) {
    narrOn(this, focus);
  }

  applyWorldParams(rest, worldId) {
    const fallback = worldId === 'litre-close' ? GAP_CLOSE : GAP_WIDE;
    const targetGap = Number.isFinite(Number(rest?.gap)) ? Number(rest.gap) : fallback;
    this._detourClose = targetGap < THRESHOLD;
    this._applyGap(targetGap, true, false);
    // When switching worlds explicitly, show the distillation region at full focus
    if (this.root?.dataset && this.stepIndex === 0) {
      this.root.dataset.step = targetGap < THRESHOLD ? '2' : '1';
    }
    this._playDistillAnim();
    this.refit?.();
  }

  worldValues() {
    return {
      ...super.worldValues(),
      gap: this._gap,
      method: this._method,
      world: this._activeWorld,
    };
  }

  onStep(stepIdx) {
    this._cancelAnim();
    const effective = this._detourClose && stepIdx === 0 ? 2 : stepIdx;

    if (effective === 0) {
      this._applyGap(GAP_WIDE, true, false);
      this._renderDistillPose(1);
      this._playScalePulse();
    } else if (effective === 1) {
      this._applyGap(GAP_WIDE, true, false);
      this.worldChanged?.('litre-wide', { gap: GAP_WIDE }, 'beat');
      this._playDistillAnim();
    } else {
      this._applyGap(GAP_CLOSE, true, false);
      this.worldChanged?.('litre-close', { gap: GAP_CLOSE }, 'beat');
      this._playDistillAnim();
    }
    this.refit?.();
  }

  _applyGap(val, syncInput, fromLearner) {
    const clamped = Math.max(GAP_MIN, Math.min(GAP_MAX, Math.round(val)));
    this._gap = clamped;
    this._method = clamped >= THRESHOLD ? 'simple' : 'fractional';
    this._activeWorld = this._method === 'simple' ? 'litre-wide' : 'litre-close';

    if (this._elWrap?.dataset) {
      this._elWrap.dataset.method = this._method;
      this._elWrap.dataset.world = this._activeWorld;
    }
    if (syncInput && !fromLearner && this._elSlider) {
      this._elSlider.value = String(clamped);
    }
    if (this._elSlider?.style) {
      const pct = ((clamped - GAP_MIN) / (GAP_MAX - GAP_MIN)) * 100;
      this._elSlider.style.setProperty('--sim-range-p', `${pct.toFixed(1)}%`);
    }
    if (this._elGapVal) {
      this._elGapVal.textContent = `${clamped} °C`;
    }
    if (this._elMethodPill) {
      this._elMethodPill.textContent = this._method === 'simple'
        ? 'Simple distillation'
        : 'Fractional distillation';
    }
    if (this._elRowSimple?.dataset) {
      this._elRowSimple.dataset.lit = String(this._method === 'simple');
    }
    if (this._elRowFrac?.dataset) {
      this._elRowFrac.dataset.lit = String(this._method === 'fractional');
    }

    const showColDim = this._method === 'fractional';
    this._elColBox?.classList.toggle('is-dimmed', showColDim);
    if (this._elColCap) {
      this._elColCap.textContent = showColDim ? 'Too small for 1 L' : '5 mL / run';
      this._elColCap.classList.toggle('is-warn', showColDim);
    }
    if (this._elVapRetGroup?.setAttribute) {
      this._elVapRetGroup.setAttribute('opacity', this._method === 'fractional' ? '1' : '0');
    }
  }

  _cancelAnim() {
    if (this._animHandle) {
      cancelAnimationFrame(this._animHandle);
      this._animHandle = 0;
    }
  }

  _setScalePose(u) {
    const eased = easeOutCubic(clamp01(u));
    if (this._elVsFill?.style) {
      this._elVsFill.style.transform = `scaleX(${(0.08 + 0.92 * eased).toFixed(3)})`;
    }
    if (this._elVsBadge?.style) {
      const bump = 1 + 0.14 * Math.sin(Math.PI * eased);
      this._elVsBadge.style.transform = `scale(${bump.toFixed(3)})`;
    }
  }

  _playScalePulse() {
    this._cancelAnim();
    if (reducedMotion()) {
      this._setScalePose(1);
      return;
    }
    this._setScalePose(0);
    this.animateFor?.(PULSE_MS + 120);
    let t0 = null;
    const frame = (ts) => {
      if (t0 === null) t0 = ts;
      const u = clamp01((ts - t0) / PULSE_MS);
      this._setScalePose(u);
      if (u < 1) {
        this._animHandle = requestAnimationFrame(frame);
      } else {
        this._animHandle = 0;
        this._setScalePose(1);
      }
    };
    this._animHandle = requestAnimationFrame(frame);
  }

  _renderDistillPose(u) {
    const prog = clamp01(u);
    this._animProg = prog;
    const isFrac = this._method === 'fractional';
    const path = isFrac ? FRAC_LOW_PATH : SIMPLE_PATH;

    // Five lower-boiling vapour bubbles spaced along the path from flask -> condenser -> receiver
    for (let i = 0; i < this._elLowDots.length; i++) {
      const dot = this._elLowDots[i];
      if (!dot?.setAttribute) continue;
      // Staggered progression that settles cleanly showing the full trail at rest (prog = 1)
      const basePos = i / (this._elLowDots.length - 1);
      const local = clamp01(prog * (0.28 + 0.72 * basePos) + (1 - prog) * 0.04 * i);
      const [px, py] = samplePolyline(path, local);
      dot.setAttribute('cx', px.toFixed(1));
      dot.setAttribute('cy', py.toFixed(1));
      const vis = prog < 0.05 ? 0 : Math.min(1, prog * 2.2);
      dot.setAttribute('opacity', vis.toFixed(3));
    }

    // In fractional mode, higher-boiling droplets condense on beads and fall BACK into boiling flask
    if (isFrac) {
      const retPaths = [FRAC_RET_PATH_A, FRAC_RET_PATH_B];
      for (let j = 0; j < this._elRetDots.length; j++) {
        const dot = this._elRetDots[j];
        if (!dot?.setAttribute) continue;
        const local = easeInOut(clamp01(prog * 0.92 + j * 0.08));
        const [rx, ry] = samplePolyline(retPaths[j], local);
        dot.setAttribute('cx', rx.toFixed(1));
        dot.setAttribute('cy', ry.toFixed(1));
        dot.setAttribute('opacity', prog > 0.08 ? '0.95' : '0');
      }
    } else {
      for (const dot of this._elRetDots) {
        dot?.setAttribute?.('opacity', '0');
      }
    }

    // Subtle burner flicker during run, calm steady flame at rest
    if (this._elFlame?.setAttribute) {
      const flameOp = (0.72 + 0.22 * Math.sin(prog * Math.PI * 3)).toFixed(3);
      this._elFlame.setAttribute('opacity', prog >= 1 ? '0.88' : flameOp);
    }

    // Receiver flask liquid rises gently as condensed drops land (cx=234, cy=108, r=20)
    if (this._elRecvLiq?.setAttribute) {
      const level = 122 - 9 * easeOutCubic(prog);
      const dy = level - 108;
      const half = Math.sqrt(Math.max(12, 20 * 20 - dy * dy));
      const x1 = (234 - half).toFixed(1);
      const x2 = (234 + half).toFixed(1);
      this._elRecvLiq.setAttribute('d', `M${x1} ${level.toFixed(1)} A20 20 0 0 0 ${x2} ${level.toFixed(1)} Z`);
    }
  }

  _playDistillAnim() {
    this._cancelAnim();
    if (reducedMotion()) {
      this._renderDistillPose(1);
      return;
    }
    this._renderDistillPose(0.02);
    this.animateFor?.(DISTILL_MS + 140);
    let t0 = null;
    const frame = (ts) => {
      if (t0 === null) t0 = ts;
      const u = clamp01((ts - t0) / DISTILL_MS);
      this._renderDistillPose(u);
      if (u < 1) {
        this._animHandle = requestAnimationFrame(frame);
      } else {
        this._animHandle = 0;
        this._renderDistillPose(1);
      }
    };
    this._animHandle = requestAnimationFrame(frame);
  }

  testState() {
    return {
      step: this.stepIndex,
      gap: this._gap,
      lit: this._method,
      world: this._activeWorld,
      tickAt: THRESHOLD,
      animProg: Number(this._animProg.toFixed(2)),
    };
  }

  destroy() {
    this._cancelAnim();
    this._elSlider?.removeEventListener('input', this._onSliderInput);
    this._elSlider?.removeEventListener('change', this._onSliderInput);
    this._elReplay?.removeEventListener('click', this._onReplayClick);
    this._elWrap = null;
    this._elColBox = null;
    this._elColCap = null;
    this._elVsBadge = null;
    this._elVsFill = null;
    this._elMethodPill = null;
    this._elRowSimple = null;
    this._elRowFrac = null;
    this._elSlider = null;
    this._elGapVal = null;
    this._elReplay = null;
    this._elFlame = null;
    this._elRecvLiq = null;
    this._elVapRetGroup = null;
    this._elLowDots = [];
    this._elRetDots = [];
    super.destroy();
  }
}
