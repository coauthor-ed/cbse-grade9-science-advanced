/**
 * DyeBenchScene - blk-l02-s06 (3 beats ONLY).
 * Single clean 3-job tab bar (Split dyes / Clean extract / Test purity) over a single-stopcock
 * column with sequential flask swap (zero T-pipe, zero duplicate controls), unified dye speed order
 * (yellow-green fastest -> blue medium -> red slowest), plus a crisp Adsorption vs Partition
 * side-by-side mechanism view on beat 2.
 *
 * Focus IDs (blk-l02-s06.md):
 *   job-tabs, dye-column, flask-swap, purity-readout, adsorption-panel, partition-panel
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { withBeats } from 'simulations/base/DomBeats.js';
import { esc } from 'simulations/base/SimUi.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { SIM_WORLD_CSS } from 'simulations/base/kit/SimWorld.js';
import { clamp01 } from 'simulations/base/kit/SimLook.js';
import { narrOn } from 'simulations/base/kit/SimNarration.js';
import { labCssTokens } from '../shared/LabBackdrop.js';

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // b0: Job 1 - Split dyes (1.0s downward + sequential flask swap)
  [{ idx: 1, dwellMs: null }], // b1: Job 3 - Test purity (Sample B splits into 2 bands, 0.7s)
  [{ idx: 2, dwellMs: null }], // b2: Adsorption vs Partition side-by-side comparison (0.55s)
];

const JOBS = Object.freeze([
  Object.freeze({ key: 'split', label: 'Split dyes' }),
  Object.freeze({ key: 'clean', label: 'Clean extract' }),
  Object.freeze({ key: 'purity', label: 'Test purity' }),
]);

const DYE_YG = 'color-mix(in oklab, var(--sim-series-3) 60%, var(--sim-gold))';
const DYE_BLUE = 'var(--sim-series-1)';
const DYE_RED = 'var(--sim-series-6)';
const DYE_CLEAN = 'var(--sim-series-3)';
const DYE_MURK = 'color-mix(in oklab, var(--sim-label-muted) 62%, var(--sim-bg-deep))';

const inOutCubic = (u) => (u < 0.5 ? 4 * u * u * u : 1 - ((-2 * u + 2) ** 3) / 2);
const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Deterministic silica packing dots inside column barrel (x: 96..132, y: 44..134)
const PACK_DOTS = [
  [102, 52], [118, 56], [128, 64], [106, 70], [122, 78], [100, 86],
  [116, 92], [128, 100], [104, 108], [120, 114], [102, 124], [124, 130],
].map(([dx, dy]) => `<circle cx="${dx}" cy="${dy}" r="2" class="db-grain"/>`).join('');

const COLUMN_SVG = `
<svg class="db-svg" viewBox="0 0 264 226" role="img" aria-label="Upright chromatography column with a single stopcock and collecting flask below">
  <rect x="4" y="4" width="256" height="218" rx="14" class="db-wall"/>
  <rect x="4" y="192" width="256" height="30" rx="6" class="db-bench"/>

  <!-- Retort stand (left) -->
  <rect x="18" y="188" width="60" height="7" rx="3" class="db-steel"/>
  <rect x="28" y="14" width="7" height="176" rx="3" class="db-steel"/>
  <rect x="32" y="50" width="54" height="6" rx="2" class="db-steel"/>

  <!-- Column outer glass & single stopcock tip -->
  <path d="M82 14 Q88 18 88 24 V142 L108 158 V174 H120 V158 L140 142 V24 Q140 18 146 14 Z" class="db-glass"/>

  <!-- White silica packing + wool plugs -->
  <rect x="92" y="44" width="44" height="92" rx="5" class="db-pack"/>
  ${PACK_DOTS}
  <rect x="92" y="37" width="44" height="7" rx="3" class="db-wool"/>
  <rect x="92" y="136" width="44" height="8" rx="3" class="db-wool"/>

  <!-- Moving eluent reservoir above top wool -->
  <rect class="db-eluent" x="92" y="19" width="44" height="18" rx="3" fill="color-mix(in oklab, var(--sim-water, var(--sim-series-1)) 46%, transparent)"/>

  <!-- Bands inside packing (positions & drain opacity animated by rAF) -->
  <rect class="db-b0" x="93" y="48" width="42" height="11" rx="4" fill="${DYE_YG}"/>
  <rect class="db-b1" x="93" y="48" width="42" height="11" rx="4" fill="${DYE_BLUE}"/>
  <rect class="db-b2" x="93" y="48" width="42" height="11" rx="4" fill="${DYE_RED}"/>
  <g class="db-impurities" opacity="0">
    <ellipse cx="106" cy="56" rx="10" ry="4" fill="${DYE_MURK}" opacity="0.65"/>
    <ellipse cx="122" cy="66" rx="9" ry="4" fill="${DYE_MURK}" opacity="0.55"/>
    <ellipse cx="110" cy="76" rx="8" ry="3.5" fill="${DYE_MURK}" opacity="0.45"/>
  </g>

  <!-- Single stopcock valve (NO T-pipe!) -->
  <rect x="98" y="158" width="32" height="10" rx="4" class="db-valve"/>
  <rect x="132" y="153" width="7" height="20" rx="3" class="db-tap-on"/>

  <!-- Single falling droplet under the single stopcock -->
  <circle class="db-drop" cx="114" cy="180" r="4" fill="${DYE_YG}" opacity="0"/>

  <!-- Single active collecting conical flask under the stopcock (slides cleanly on swap) -->
  <g class="db-active-flask" transform="translate(0 0)">
    <path d="M106 178 H122 V186 L136 208 Q138 214 132 214 H96 Q90 214 92 208 L106 186 Z" class="db-glass"/>
    <path class="db-flask-liq" d="M97 206 H131 L134 212 H94 Z" fill="${DYE_YG}" opacity="0"/>
  </g>

  <!-- Right-side compact band legend inside column card (>= 19px SVG text -> >= 13px on 390px) -->
  <g class="db-col-legend">
    <rect x="152" y="50" width="12" height="12" rx="3" fill="${DYE_RED}"/>
    <text x="169" y="63" class="db-svg-lbl">Red</text>
    <rect x="152" y="78" width="12" height="12" rx="3" fill="${DYE_BLUE}"/>
    <text x="169" y="91" class="db-svg-lbl">Blue</text>
    <rect x="152" y="106" width="12" height="12" rx="3" fill="${DYE_YG}"/>
    <text x="169" y="119" class="db-svg-lbl">Y-green</text>
  </g>
</svg>`;

const ADSORP_SVG = `
<svg class="db-mech-svg" viewBox="0 0 216 122" role="img" aria-label="Adsorption: dye particles cling to the outer surface of solid silica grains while solvent flows past">
  <rect x="4" y="4" width="208" height="114" rx="12" class="db-wall"/>
  <circle cx="64" cy="58" r="24" class="db-mech-grain"/>
  <circle cx="132" cy="70" r="20" class="db-mech-grain"/>
  <circle class="db-ad-dot" data-ai="0" cx="64" cy="30" r="5" fill="${DYE_RED}"/>
  <circle class="db-ad-dot" data-ai="1" cx="89" cy="48" r="5" fill="${DYE_BLUE}"/>
  <circle class="db-ad-dot" data-ai="2" cx="40" cy="64" r="5" fill="${DYE_RED}"/>
  <circle class="db-ad-dot" data-ai="3" cx="132" cy="46" r="5" fill="${DYE_YG}"/>
  <circle class="db-ad-dot" data-ai="4" cx="154" cy="68" r="5" fill="${DYE_BLUE}"/>
  <path d="M186 24 V92 M179 84 L186 94 L193 84" class="db-flow"/>
  <text x="186" y="110" text-anchor="middle" class="db-svg-lbl">Flow</text>
</svg>`;

const PART_SVG = `
<svg class="db-mech-svg" viewBox="0 0 216 122" role="img" aria-label="Partition: particles divide between a stationary liquid film and a flowing mobile liquid">
  <rect x="4" y="4" width="208" height="114" rx="12" class="db-wall"/>
  <rect x="14" y="14" width="66" height="94" rx="8" class="db-stat-film"/>
  <rect x="86" y="14" width="84" height="94" rx="8" class="db-mob-liq"/>
  <line x1="83" y1="16" x2="83" y2="106" class="db-split-line"/>
  <circle class="db-pt-dot" data-pi="0" cx="46" cy="40" r="5.5" fill="${DYE_RED}"/>
  <circle class="db-pt-dot" data-pi="1" cx="56" cy="78" r="5.5" fill="${DYE_RED}"/>
  <circle class="db-pt-dot" data-pi="2" cx="118" cy="48" r="5.5" fill="${DYE_BLUE}"/>
  <circle class="db-pt-dot" data-pi="3" cx="144" cy="82" r="5.5" fill="${DYE_YG}"/>
  <path d="M190 24 V92 M183 84 L190 94 L197 84" class="db-flow"/>
  <text x="47" y="102" text-anchor="middle" class="db-svg-lbl">Still</text>
  <text x="128" y="102" text-anchor="middle" class="db-svg-lbl">Moving</text>
</svg>`;

const HTML = `
<div class="db-wrap">
  <div class="db-top">
    <div class="db-tabs" role="tablist" aria-label="Three column chromatography jobs" data-narr="job-tabs">
      ${JOBS.map((job, idx) => `
        <button type="button" class="db-tab" role="tab"
          data-job="${job.key}"
          aria-selected="${idx === 0 ? 'true' : 'false'}">${esc(job.label)}</button>`).join('')}
    </div>
    <button type="button" class="db-replay" id="db-replay" aria-label="Replay animation">Replay</button>
  </div>

  <!-- Job view (beats 0 & 1, or any job tab clicked) -->
  <section class="sim-card db-stage" id="db-job-stage">
    <div class="db-col-box" data-narr="dye-column">
      ${COLUMN_SVG}
    </div>

    <div class="db-info-col">
      <!-- Job 1: Split dyes sequential 3-flask tray -->
      <div class="db-panel" id="db-panel-split">
        <div class="db-panel-head">Sequential flask swap</div>
        <div class="db-flasks" data-narr="flask-swap">
          <div class="db-fcard" data-fi="0">
            <span class="db-fswatch" style="background:${DYE_YG}"></span>
            <span class="db-fname">1 · Yellow-green</span>
          </div>
          <div class="db-fcard" data-fi="1">
            <span class="db-fswatch" style="background:${DYE_BLUE}"></span>
            <span class="db-fname">2 · Blue</span>
          </div>
          <div class="db-fcard" data-fi="2">
            <span class="db-fswatch" style="background:${DYE_RED}"></span>
            <span class="db-fname">3 · Red</span>
          </div>
        </div>
        <div class="db-subnote">Weakest grip leaves first.</div>
      </div>

      <!-- Job 2: Clean extract -->
      <div class="db-panel" id="db-panel-clean" hidden>
        <div class="db-panel-head">Crude plant extract</div>
        <div class="db-clean-card">
          <div class="db-clean-row">
            <span class="db-fswatch" style="background:${DYE_MURK}"></span>
            <span>Impurities stay high</span>
          </div>
          <div class="db-clean-row db-clean-row--good">
            <span class="db-fswatch" style="background:${DYE_CLEAN}"></span>
            <span>Clean pigment drains out</span>
          </div>
        </div>
      </div>

      <!-- Job 3: Test purity -->
      <div class="db-panel" id="db-panel-purity" hidden>
        <div class="db-panel-head">Pick a bottled sample</div>
        <div class="db-sample-row" role="group" aria-label="Purity test sample">
          <button type="button" class="db-sbtn" data-sample="A" aria-pressed="false">Sample A</button>
          <button type="button" class="db-sbtn" data-sample="B" aria-pressed="true">Sample B</button>
        </div>
        <div class="db-readout" id="db-purity-readout" data-narr="purity-readout" data-kind="mix">
          2 bands · Proves mixture
        </div>
      </div>
    </div>
  </section>

  <!-- Beat 2: Adsorption vs Partition side-by-side comparison -->
  <section class="db-mech-grid" id="db-mech-stage" hidden>
    <div class="sim-card db-mech-card" data-narr="adsorption-panel">
      <div class="db-mech-title">Adsorption</div>
      ${ADSORP_SVG}
      <div class="db-mech-cap">Solid surface grips parts</div>
    </div>
    <div class="sim-card db-mech-card" data-narr="partition-panel">
      <div class="db-mech-title">Partition</div>
      ${PART_SVG}
      <div class="db-mech-cap">Parts divide between 2 liquids</div>
    </div>
  </section>
</div>
`;

const CSS = SIM_LOOK_DOM_CSS + SIM_WORLD_CSS + `
.db-wrap {
  ${labCssTokens()}
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.db-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.db-tabs {
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
  border-radius: var(--sim-radius-pill);
}
.db-tab,
.db-replay,
.db-sbtn {
  font: inherit;
  font-size: 17px;
  font-weight: 800;
  min-height: 44px;
  padding: 6px 8px;
  border-radius: var(--sim-radius-pill);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  box-shadow: 0 3px 0 var(--sim-stroke);
  cursor: pointer;
  line-height: 1.1;
}
.db-replay {
  flex: 0 0 auto;
  padding: 6px 12px;
  background: var(--sim-surface-raised, var(--sim-bg-surface));
}
.db-tab[aria-selected="true"],
.db-sbtn[aria-pressed="true"] {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}
.db-tab:focus-visible,
.db-replay:focus-visible,
.db-sbtn:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}

.db-stage {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
  gap: 10px;
  align-items: center;
  padding: 9px 10px;
}
.db-stage[hidden],
.db-panel[hidden],
.db-mech-grid[hidden] {
  display: none;
}

.db-col-box {
  min-width: 0;
  border-radius: var(--sim-radius-md);
}
.db-svg,
.db-mech-svg {
  width: 100%;
  height: auto;
  display: block;
}
.db-wall {
  fill: var(--sim-bg-cell);
  stroke: var(--sim-stroke);
  stroke-width: 2;
}
.db-bench {
  fill: color-mix(in oklab, var(--sim-stroke) 22%, var(--sim-bg-surface));
}
.db-steel {
  fill: color-mix(in oklab, var(--sim-label-muted) 68%, var(--sim-bg-surface));
}
.db-glass {
  fill: color-mix(in oklab, var(--sim-glass) 16%, transparent);
  stroke: var(--sim-stroke);
  stroke-width: 2.5;
  stroke-linejoin: round;
}
.db-pack {
  fill: color-mix(in oklab, var(--sim-bg-surface) 88%, var(--sim-gold));
  stroke: color-mix(in oklab, var(--sim-stroke) 45%, transparent);
  stroke-width: 1.5;
}
.db-grain {
  fill: color-mix(in oklab, var(--sim-stroke) 45%, transparent);
}
.db-wool {
  fill: color-mix(in oklab, var(--sim-gold) 45%, var(--sim-bg-surface));
  stroke: color-mix(in oklab, var(--sim-stroke) 55%, transparent);
  stroke-width: 1.4;
}
.db-valve {
  fill: var(--sim-label-muted);
  stroke: var(--sim-stroke);
  stroke-width: 1.8;
}
.db-tap-on {
  fill: var(--sim-good);
  stroke: var(--sim-stroke);
  stroke-width: 1.6;
}
.db-svg-lbl {
  font: 700 19px/1 var(--sim-font);
  fill: var(--sim-label);
}

.db-info-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.db-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.db-panel-head {
  font-size: 18px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.18;
}
.db-flasks {
  display: flex;
  flex-direction: column;
  gap: 6px;
  border-radius: var(--sim-radius-md);
}
.db-fcard {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 7px 10px;
  border-radius: var(--sim-radius-md);
  border: 2px solid color-mix(in oklab, var(--sim-stroke) 65%, transparent);
  background: var(--sim-bg-cell);
  font-size: 17px;
  font-weight: 800;
  color: var(--sim-label);
  opacity: 0.42;
  transition: opacity 0.2s ease, border-color 0.2s ease;
}
.db-fcard[data-filled="true"] {
  opacity: 1;
  border-color: var(--sim-accent);
  background: var(--sim-bg-surface);
}
.db-fswatch {
  width: 16px;
  height: 16px;
  border-radius: var(--sim-radius-pill);
  border: 2px solid var(--sim-stroke);
  flex: 0 0 auto;
}
.db-subnote {
  font-size: 17px;
  font-weight: 700;
  color: var(--sim-label-muted);
  line-height: 1.2;
}

.db-clean-card {
  display: flex;
  flex-direction: column;
  gap: 7px;
}
.db-clean-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: var(--sim-radius-md);
  border: 2px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  font-size: 17px;
  font-weight: 700;
  color: var(--sim-label);
}
.db-clean-row--good {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}

.db-sample-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
.db-readout {
  padding: 9px 10px;
  border-radius: var(--sim-radius-md);
  border: 2px solid var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface));
  font-size: 17px;
  font-weight: 800;
  color: var(--sim-label);
  line-height: 1.2;
}
.db-readout[data-kind="pure"] {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 14%, var(--sim-bg-surface));
}

/* Beat 2: Adsorption vs Partition side-by-side panels */
.db-mech-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.db-mech-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 9px 10px;
  align-items: stretch;
}
.db-mech-title {
  font-size: 18px;
  font-weight: 800;
  color: var(--sim-label);
  text-align: center;
}
.db-mech-cap {
  font-size: 17px;
  font-weight: 700;
  color: var(--sim-label-muted);
  text-align: center;
  line-height: 1.2;
}
.db-mech-grain {
  fill: color-mix(in oklab, var(--sim-bg-surface) 84%, var(--sim-gold));
  stroke: var(--sim-stroke);
  stroke-width: 2.4;
}
.db-stat-film {
  fill: color-mix(in oklab, var(--sim-gold) 32%, var(--sim-bg-surface));
  stroke: var(--sim-stroke);
  stroke-width: 2;
}
.db-mob-liq {
  fill: color-mix(in oklab, var(--sim-series-1) 24%, var(--sim-bg-surface));
  stroke: var(--sim-stroke);
  stroke-width: 2;
}
.db-split-line {
  stroke: var(--sim-stroke);
  stroke-width: 2;
  stroke-dasharray: 5 4;
}
.db-flow {
  fill: none;
  stroke: var(--sim-series-1);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* Focus cues (active only during narration) */
[data-narr-on~="job-tabs"] [data-narr="job-tabs"],
[data-narr-on~="dye-column"] [data-narr="dye-column"],
[data-narr-on~="flask-swap"] [data-narr="flask-swap"],
[data-narr-on~="purity-readout"] [data-narr="purity-readout"],
[data-narr-on~="adsorption-panel"] [data-narr="adsorption-panel"],
[data-narr-on~="partition-panel"] [data-narr="partition-panel"] {
  outline: 3px solid var(--sim-annot, var(--sim-accent));
  outline-offset: 2px;
}

/* Portrait layout (360px frame for 390px phone; inline compact Replay, SVG text >= 13px) */
.sim-dom-root--portrait .db-wrap { gap: 5px; }
.sim-dom-root--portrait .db-top { flex-wrap: nowrap; gap: 4px; }
.sim-dom-root--portrait .db-tabs { gap: 3px; }
.sim-dom-root--portrait .db-tab { font-size: 14px; padding: 4px 3px; }
.sim-dom-root--portrait .db-replay { width: auto; flex: 0 0 auto; font-size: 14px; padding: 4px 8px; }
.sim-dom-root--portrait .db-stage {
  grid-template-columns: minmax(0, 1fr);
  gap: 5px;
  padding: 6px 7px;
}
.sim-dom-root--portrait .db-svg { max-height: 174px; }
.sim-dom-root--portrait .db-panel { gap: 4px; }
.sim-dom-root--portrait .db-flasks { gap: 4px; }
.sim-dom-root--portrait .db-fcard { padding: 4px 8px; }
.sim-dom-root--portrait .db-subnote { display: none; }
.sim-dom-root--portrait .db-mech-grid {
  grid-template-columns: minmax(0, 1fr);
  gap: 6px;
}
.sim-dom-root--portrait .db-mech-card { padding: 6px 8px; gap: 4px; }
.sim-dom-root--portrait .db-mech-svg { max-height: 106px; }
`;

export class DyeBenchScene extends withBeats(DomSimulation) {
  static WIDTH = 540;
  static HEIGHT = 435;
  static PORTRAIT_WIDTH = 360;
  static PORTRAIT_HEIGHT = 486;
  static FIT = true;
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'Three jobs of one packed chromatography column: split dyes in yellow-green, blue, red order with sequential flask swap, clean a plant extract, test sample purity, and compare adsorption with partition.';

  async setup() {
    this._mode = 'split'; // 'split' | 'clean' | 'purity' | 'mech'
    this._sample = 'B';   // 'A' (1 band) | 'B' (2 bands)
    this._animHandle = 0;

    await super.setup();
    this.render({ css: CSS, html: HTML });
    applyToneInks(this.root);

    this._tabs = [...this.root.querySelectorAll('.db-tab')];
    this._replayBtn = this.root.querySelector('#db-replay');
    this._jobStage = this.root.querySelector('#db-job-stage');
    this._mechStage = this.root.querySelector('#db-mech-stage');
    this._panelSplit = this.root.querySelector('#db-panel-split');
    this._panelClean = this.root.querySelector('#db-panel-clean');
    this._panelPurity = this.root.querySelector('#db-panel-purity');
    this._sampleBtns = [...this.root.querySelectorAll('.db-sbtn')];
    this._purityReadout = this.root.querySelector('#db-purity-readout');
    this._flaskCards = [...this.root.querySelectorAll('.db-fcard')];

    this._eluent = this.root.querySelector('.db-eluent');
    this._b0 = this.root.querySelector('.db-b0');
    this._b1 = this.root.querySelector('.db-b1');
    this._b2 = this.root.querySelector('.db-b2');
    this._impurities = this.root.querySelector('.db-impurities');
    this._drop = this.root.querySelector('.db-drop');
    this._activeFlask = this.root.querySelector('.db-active-flask');
    this._flaskLiq = this.root.querySelector('.db-flask-liq');
    this._colLegend = this.root.querySelector('.db-col-legend');
    this._adDots = [...this.root.querySelectorAll('.db-ad-dot')];
    this._ptDots = [...this.root.querySelectorAll('.db-pt-dot')];

    this._tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        this._openMode(btn.dataset.job, true);
      });
    });

    this._replayBtn?.addEventListener('click', () => {
      this._playCurrent(true);
    });

    this._sampleBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this._sample = btn.dataset.sample === 'A' ? 'A' : 'B';
        this._openMode('purity', true);
      });
    });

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
    const idx = Math.max(0, Math.min(2, stepIdx | 0));
    if (idx === 0) {
      this._openMode('split', true);
    } else if (idx === 1) {
      this._sample = 'B';
      this._openMode('purity', true);
    } else {
      this._openMode('mech', true);
    }
    this.refit?.();
  }

  _openMode(mode, animate) {
    this._mode = mode;
    const isMech = mode === 'mech';

    this._tabs.forEach((btn) => {
      btn.setAttribute('aria-selected', String(!isMech && btn.dataset.job === mode));
    });

    if (this._jobStage) this._jobStage.hidden = isMech;
    if (this._mechStage) this._mechStage.hidden = !isMech;

    if (!isMech) {
      if (this._panelSplit) this._panelSplit.hidden = mode !== 'split';
      if (this._panelClean) this._panelClean.hidden = mode !== 'clean';
      if (this._panelPurity) this._panelPurity.hidden = mode !== 'purity';
      if (this._colLegend?.setAttribute) {
        this._colLegend.setAttribute('opacity', mode === 'split' ? '1' : '0');
      }
      this._syncPurityUi();
    }

    this._playCurrent(animate);
    this.refit?.();
  }

  _syncPurityUi() {
    const isPure = this._sample === 'A';
    this._sampleBtns.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.sample === this._sample));
    });
    if (this._purityReadout) {
      this._purityReadout.textContent = isPure ? '1 band · Suggests pure' : '2 bands · Proves mixture';
      if (this._purityReadout.dataset) this._purityReadout.dataset.kind = isPure ? 'pure' : 'mix';
    }
  }

  _cancelAnim() {
    if (this._animHandle) {
      cancelAnimationFrame(this._animHandle);
      this._animHandle = 0;
    }
  }

  _setBand(el, y, fill, opacity) {
    if (!el?.setAttribute) return;
    el.setAttribute('y', y.toFixed(1));
    el.setAttribute('fill', fill);
    el.setAttribute('opacity', opacity.toFixed(3));
  }

  _applyFrame(frac) {
    const eased = inOutCubic(frac);

    if (this._mode === 'mech') {
      // Slide mechanism cards slightly in and move adsorption/partition dots into place
      if (this._mechStage?.style) {
        this._mechStage.style.transform = `translateY(${((1 - eased) * 10).toFixed(1)}px)`;
      }
      const adTargets = [
        [64, 30, 64, 14], [89, 48, 108, 36], [40, 64, 20, 68],
        [132, 46, 132, 26], [154, 68, 174, 64],
      ];
      this._adDots.forEach((dot, i) => {
        const pair = adTargets[i];
        if (!pair || !dot?.setAttribute) return;
        const cx = pair[2] + (pair[0] - pair[2]) * eased;
        const cy = pair[3] + (pair[1] - pair[3]) * eased;
        dot.setAttribute('cx', cx.toFixed(1));
        dot.setAttribute('cy', cy.toFixed(1));
      });
      const ptTargets = [
        [46, 40, 82, 32], [56, 78, 84, 62],
        [118, 48, 88, 38], [144, 82, 92, 60],
      ];
      this._ptDots.forEach((dot, i) => {
        const pair = ptTargets[i];
        if (!pair || !dot?.setAttribute) return;
        const cx = pair[2] + (pair[0] - pair[2]) * eased;
        const cy = pair[3] + (pair[1] - pair[3]) * eased;
        dot.setAttribute('cx', cx.toFixed(1));
        dot.setAttribute('cy', cy.toFixed(1));
      });
      return;
    }

    // Eluent drains smoothly from top reservoir
    if (this._eluent?.setAttribute) {
      const eh = 18 - eased * 11;
      this._eluent.setAttribute('y', (37 - eh).toFixed(1));
      this._eluent.setAttribute('height', Math.max(4, eh).toFixed(1));
    }
    if (this._impurities?.setAttribute) {
      this._impurities.setAttribute('opacity', this._mode === 'clean' ? (eased * 0.95).toFixed(3) : '0');
    }

    if (this._mode === 'split') {
      // Sequential elution matching weakest-grip-first:
      // Stage 0 (0..0.34): Yellow-green washes down & drains out into Flask 1 (fades out as it exits).
      // Stage 1 (0.34..0.67): Blue washes down & drains out into Flask 2 (fades out as it exits).
      // Stage 2 (0.67..1.00): Red washes down & drains out into Flask 3 -> clean column at rest!
      const pYG = clamp01(frac / 0.34);
      const pB = clamp01(frac / 0.67);
      const pR = clamp01(frac);

      const yYG = 48 + inOutCubic(pYG) * 78;
      const opYG = frac < 0.24 ? 1 : clamp01(1 - (frac - 0.24) / 0.10);

      const yB = 48 + inOutCubic(pB) * 78;
      const opB = frac < 0.56 ? 1 : clamp01(1 - (frac - 0.56) / 0.11);

      const yR = 48 + inOutCubic(pR) * 78;
      const opR = frac < 0.86 ? 1 : clamp01(1 - (frac - 0.86) / 0.12);

      this._setBand(this._b0, yYG, DYE_YG, opYG);
      this._setBand(this._b1, yB, DYE_BLUE, opB);
      this._setBand(this._b2, yR, DYE_RED, opR);

      // Sequential single-flask swap under the single stopcock (0..0.34 YG, 0.34..0.67 Blue, 0.67..1 Red)
      let stageIdx = 0;
      let local = 0;
      if (frac < 0.34) { stageIdx = 0; local = frac / 0.34; }
      else if (frac < 0.67) { stageIdx = 1; local = (frac - 0.34) / 0.33; }
      else { stageIdx = 2; local = (frac - 0.67) / 0.33; }

      const activeCol = stageIdx === 0 ? DYE_YG : stageIdx === 1 ? DYE_BLUE : DYE_RED;
      // Slide new flask cleanly in from right during first 22% of stages 1 & 2
      const swapX = stageIdx > 0 && local < 0.22 ? (1 - local / 0.22) * 34 : 0;
      if (this._activeFlask?.setAttribute) {
        this._activeFlask.setAttribute('transform', `translate(${swapX.toFixed(1)} 0)`);
      }
      if (this._flaskLiq?.setAttribute) {
        this._flaskLiq.setAttribute('fill', activeCol);
        this._flaskLiq.setAttribute('opacity', clamp01((local - 0.15) / 0.6).toFixed(3));
      }
      if (this._drop?.setAttribute) {
        const dropVis = frac < 0.96 && local > 0.12 && local < 0.85;
        this._drop.setAttribute('fill', activeCol);
        this._drop.setAttribute('cy', (177 + ((local * 2.2) % 1) * 18).toFixed(1));
        this._drop.setAttribute('opacity', dropVis ? '1' : '0');
      }
      this._flaskCards.forEach((card, i) => {
        if (card?.dataset) {
          const filled = i < stageIdx || (i === stageIdx && local >= 0.45) || frac >= 0.99;
          card.dataset.filled = String(filled);
        }
      });
    } else if (this._mode === 'clean') {
      // Crude extract: impurities stay high, single clean bright-green band washes out to flask
      const opClean = frac < 0.80 ? 1 : clamp01(1 - (frac - 0.80) / 0.20);
      this._setBand(this._b0, 48 + eased * 78, DYE_CLEAN, opClean);
      this._setBand(this._b1, 48, DYE_MURK, 0);
      this._setBand(this._b2, 48, DYE_MURK, 0);
      if (this._activeFlask?.setAttribute) this._activeFlask.setAttribute('transform', 'translate(0 0)');
      if (this._flaskLiq?.setAttribute) {
        this._flaskLiq.setAttribute('fill', DYE_CLEAN);
        this._flaskLiq.setAttribute('opacity', clamp01((frac - 0.35) / 0.55).toFixed(3));
      }
      if (this._drop?.setAttribute) {
        const dropVis = frac > 0.25 && frac < 0.94;
        this._drop.setAttribute('fill', DYE_CLEAN);
        this._drop.setAttribute('cy', (177 + ((frac * 3) % 1) * 18).toFixed(1));
        this._drop.setAttribute('opacity', dropVis ? '1' : '0');
      }
    } else {
      // Test purity: Sample A (1 band) vs Sample B (splits downward into 2 bands)
      if (this._sample === 'A') {
        this._setBand(this._b0, 48 + eased * 48, DYE_BLUE, 1);
        this._setBand(this._b1, 48, DYE_RED, 0);
        this._setBand(this._b2, 48, DYE_YG, 0);
      } else {
        this._setBand(this._b0, 48 + eased * 66, DYE_YG, 1);
        this._setBand(this._b1, 48 + eased * 28, DYE_RED, 1);
        this._setBand(this._b2, 48, DYE_BLUE, 0);
      }
      if (this._activeFlask?.setAttribute) this._activeFlask.setAttribute('transform', 'translate(0 0)');
      if (this._flaskLiq?.setAttribute) this._flaskLiq.setAttribute('opacity', '0');
      if (this._drop?.setAttribute) this._drop.setAttribute('opacity', '0');
    }
  }

  _playCurrent(animate) {
    this._cancelAnim();
    const dur = this._mode === 'split' ? 1000 : this._mode === 'mech' ? 550 : 700;
    if (!animate || reducedMotion()) {
      this._applyFrame(1);
      return;
    }
    this.animateFor?.(dur + 120);
    let t0 = null;
    const stepFrame = (ts) => {
      if (t0 === null) t0 = ts;
      const frac = Math.min(1, (ts - t0) / dur);
      this._applyFrame(frac);
      if (frac < 1) {
        this._animHandle = requestAnimationFrame(stepFrame);
      } else {
        this._animHandle = 0;
        this._applyFrame(1);
      }
    };
    this._animHandle = requestAnimationFrame(stepFrame);
  }

  testState() {
    return {
      step: this.stepIndex ?? 0,
      tabs: JOBS.length,
      mode: this._mode,
      sample: this._sample,
      order: 'yellow-green, blue, red',
      purityBands: this._sample === 'A' ? 1 : 2,
    };
  }

  destroy() {
    this._cancelAnim();
    this._tabs = [];
    this._sampleBtns = [];
    this._flaskCards = [];
    this._adDots = [];
    this._ptDots = [];
    this._replayBtn = null;
    this._jobStage = null;
    this._mechStage = null;
    this._panelSplit = null;
    this._panelClean = null;
    this._panelPurity = null;
    this._purityReadout = null;
    this._eluent = null;
    this._b0 = null;
    this._b1 = null;
    this._b2 = null;
    this._impurities = null;
    this._drop = null;
    this._activeFlask = null;
    this._flaskLiq = null;
    this._colLegend = null;
    super.destroy();
  }
}
