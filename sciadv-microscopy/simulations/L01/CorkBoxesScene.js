import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { corkHoneycombSvg, parameciumSvg } from '../shared/SpecimenKit.js';

/**
 * CorkBoxesScene - L01 blk-l01-s02 (blind predict setup) & blk-l01-s03 (verdict explain).
 * Uses SpecimenKit.corkHoneycombSvg (Fig 9.1 A hexagonal oak-bark cork) and parameciumSvg.
 * - Blind setup (role: "setup"): HIDES #cbx-chip, HIDES feature-size slider, HIDES pond panel.
 *   Shows ONLY the hexagonal oak-bark cork honeycomb with a 25 µm scale bar and 100 µm eye limit.
 *   Never prints "wall", "cell", "empty", or the 4× answer.
 * - Verdict (blk-l01-s03, 3 beats):
 *   Beat 0: reveals 25 µm feature-size box & #cbx-chip ("Needed power: about 4×") with 0.4 s slide-in.
 *   Beat 1: animates feature slider 25 -> 1 µm (0.5 s), shrinking outline & ticking chip 4× -> 100×.
 *   Beat 2: reveals Leeuwenhoek's pond-drop panel (SpecimenKit protists + bacteria rods drifting)
 *           and syncs the lens-power slider thumb cleanly to 300×.
 */

const EYE_LIMIT_UM = 100;
const VIEW_UM = 200;
const OUTLINE_MIN_PX = 4;

const MAP_1 = [[{ idx: 0, dwellMs: null }]];
const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const SWIMMERS = [
  { size: 1, x: 54, y: 42, kind: 'bac', drift: 'a', dur: 7, delay: 0 },
  { size: 1.5, x: 96, y: 54, kind: 'bac', drift: 'b', dur: 9, delay: -2 },
  { size: 2, x: 46, y: 92, kind: 'bac', drift: 'c', dur: 8, delay: -4 },
  { size: 3, x: 108, y: 96, kind: 'bac', drift: 'a', dur: 10, delay: -5 },
  { size: 10, x: 76, y: 66, kind: 'pro', drift: 'b', dur: 11, delay: -1 },
  { size: 16, x: 64, y: 102, kind: 'pro', drift: 'c', dur: 12, delay: -3 },
];

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (p) => 1 - (1 - p) ** 3;
const neededPower = (sizeUm) => Math.max(1, Math.round(EYE_LIMIT_UM / Math.max(1, sizeUm)));
const chipLabel = (sizeUm) => `Needed power: about ${neededPower(sizeUm)}×`;

function tierFor(sizeUm, power) {
  const ratio = (sizeUm * power) / EYE_LIMIT_UM;
  return ratio < 1 ? 'haze' : ratio < 3 ? 'dot' : 'shape';
}

function pondCounts(power) {
  const counts = { shape: 0, dot: 0, haze: 0 };
  for (const sw of SWIMMERS) counts[tierFor(sw.size, power)]++;
  return counts;
}

function corkStageHtml({ size, blind, compact }) {
  const sz = compact ? 102 : 140;
  const boxPx = Math.max(OUTLINE_MIN_PX, (size / VIEW_UM) * 120);
  const bx = 60 - boxPx / 2;
  const by = 60 - boxPx / 2;
  // Clean 25 µm scale bar on setup; dynamic dashed feature-size outline on verdict
  const overlay = blind
    ? `<svg class="cbx-over" viewBox="0 0 120 120" aria-hidden="true">
        <rect x="14" y="88" width="92" height="24" rx="7" style="fill:var(--sim-bg-surface);opacity:0.92"/>
        <line x1="26" y1="100" x2="44" y2="100" style="stroke:var(--sim-label);stroke-width:2.6;stroke-linecap:round"/>
        <line x1="26" y1="95" x2="26" y2="105" style="stroke:var(--sim-label);stroke-width:2"/>
        <line x1="44" y1="95" x2="44" y2="105" style="stroke:var(--sim-label);stroke-width:2"/>
        <text x="50" y="105" style="font-size:15px;font-weight:800;fill:var(--sim-label)">25 µm</text>
      </svg>`
    : `<svg class="cbx-over" viewBox="0 0 120 120" aria-hidden="true">
        <rect class="cbx-box" x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${boxPx.toFixed(1)}" height="${boxPx.toFixed(1)}" rx="3"
          style="fill:color-mix(in oklab, var(--sim-accent) 18%, transparent);stroke:var(--sim-accent);stroke-width:2.8;stroke-dasharray:5 3"/>
      </svg>`;
  return `<div class="cbx-stage${compact ? ' cbx-stage--sm' : ''}" style="width:${sz}px;height:${sz}px" data-narr="cork-field">
    ${corkHoneycombSvg({ size: sz })}
    ${overlay}
  </div>`;
}

function pondStageHtml(power, compact) {
  const sz = compact ? 102 : 128;
  const showProtist = tierFor(16, power) === 'shape';
  const parts = SWIMMERS.map((sw) => {
    const tr = tierFor(sw.size, power);
    const tone = sw.kind === 'bac' ? 'var(--sim-series-2)' : 'var(--sim-series-5)';
    const cls = `cbx-swim cbx-d${sw.drift}`;
    const style = `animation-duration:${sw.dur}s;animation-delay:${sw.delay}s`;
    let body = '';
    if (tr === 'haze') {
      body = `<circle r="10" style="fill:${tone};opacity:0.18"/>`;
    } else if (tr === 'dot') {
      body = `<circle r="3.4" style="fill:${tone}"/>`;
    } else if (sw.kind === 'bac') {
      const len = Math.max(6, sw.size * 3.4);
      body = `<rect x="${(-len / 2).toFixed(1)}" y="-2.2" width="${len.toFixed(1)}" height="4.4" rx="2.2" style="fill:${tone}"/>`;
    } else {
      const rx = Math.max(9, sw.size * 0.95);
      const ry = Math.max(4.5, rx * 0.45);
      body = `<ellipse rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" style="fill:${tone};opacity:0.78;stroke:var(--sim-label);stroke-width:1.2"/>
        <circle cx="${(-rx * 0.25).toFixed(1)}" cy="0" r="${(ry * 0.35).toFixed(1)}" style="fill:var(--sim-bg-surface);opacity:0.85"/>`;
    }
    return `<g transform="translate(${sw.x} ${sw.y})"><g class="${cls}" style="${style}">${body}</g></g>`;
  }).join('');

  const heroProtist = showProtist
    ? `<div class="cbx-proto-hero cbx-swim cbx-da" aria-hidden="true">${parameciumSvg({ view: 'sketch', size: Math.round(sz * 0.54) })}</div>`
    : '';

  return `<div class="cbx-stage cbx-stage--pond${compact ? ' cbx-stage--sm' : ''}" style="width:${sz}px;height:${sz}px">
    <svg viewBox="0 0 150 150" width="${sz}" height="${sz}" role="img" aria-label="Pond water drop at ${power}× magnification">
      <circle cx="75" cy="75" r="70" style="fill:color-mix(in oklab, var(--sim-series-1) 14%, var(--sim-bg-cell));stroke:var(--sim-stroke);stroke-width:3"/>
      <ellipse cx="52" cy="38" rx="20" ry="9" transform="rotate(-18 52 38)" style="fill:var(--sim-bg-surface);opacity:0.48"/>
      <rect x="34" y="58" width="12" height="7" rx="3" transform="rotate(14 40 61)" style="fill:var(--sim-label-muted);opacity:0.32"/>
      <rect x="104" y="64" width="11" height="6" rx="3" transform="rotate(-22 109 67)" style="fill:var(--sim-label-muted);opacity:0.32"/>
      ${parts}
    </svg>
    ${heroProtist}
  </div>`;
}

const CSS = SIM_LOOK_DOM_CSS + `
.cbx {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 10px;
  color: var(--sim-label);
  font-family: var(--sim-font);
  box-sizing: border-box;
}
.cbx * { box-sizing: border-box; }
.cbx-single {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  padding: 10px 14px;
}
.cbx-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  align-items: stretch;
}
.cbx-card {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 5px;
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  padding: 7px 9px;
  min-width: 0;
}
.cbx-body-row {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  width: 100%;
  min-width: 0;
}
.cbx-card-body {
  width: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.cbx-card--in {
  animation: cbx-slide 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.cbx-side {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.cbx-stage {
  position: relative;
  flex: 0 0 auto;
  border-radius: 50%;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}
.cbx-stage > svg {
  display: block;
  width: 100%;
  height: 100%;
}
.cbx-over {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.cbx-proto-hero {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  opacity: 0.92;
}
.cbx-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: 6px;
}
.cbx-title {
  margin: 0;
  font-size: 15px;
  font-weight: 800;
  line-height: 1.2;
  color: var(--sim-label);
}
.cbx-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
  white-space: nowrap;
}
.cbx-note {
  margin: 0;
  padding: 7px 10px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.28;
  color: var(--sim-label);
}
.cbx-ctrl {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.cbx-ctrl-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px;
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label);
}
.cbx-val {
  font-variant-numeric: tabular-nums;
  color: var(--sim-accent);
  font-weight: 800;
}
.cbx-range {
  width: 100%;
  min-height: 44px;
  margin: 0;
  accent-color: var(--sim-accent);
  cursor: pointer;
}
.cbx-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 6px 10px;
  border: 2px solid var(--sim-accent);
  border-radius: var(--sim-radius-pill);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  color: var(--sim-label);
  font-size: 15px;
  font-weight: 800;
  line-height: 1.2;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.cbx-chip--in {
  animation: cbx-pop 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.cbx-meta {
  margin: 0;
  text-align: center;
  font-size: 14px;
  color: var(--sim-label-muted);
  line-height: 1.2;
}
@keyframes cbx-pop {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes cbx-slide {
  from { opacity: 0; transform: translateX(18px); }
  to { opacity: 1; transform: translateX(0); }
}
.cbx-swim {
  animation-name: cbx-drift-a;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-direction: alternate;
}
.cbx-db { animation-name: cbx-drift-b; }
.cbx-dc { animation-name: cbx-drift-c; }
@keyframes cbx-drift-a { from { transform: translate(0, 0); } to { transform: translate(6px, -5px); } }
@keyframes cbx-drift-b { from { transform: translate(0, 0); } to { transform: translate(-7px, 4px); } }
@keyframes cbx-drift-c { from { transform: translate(0, 0); } to { transform: translate(4px, 6px); } }
@media (prefers-reduced-motion: reduce) {
  .cbx-swim, .cbx-chip--in, .cbx-card--in { animation: none; }
}
.sim-dom-root--portrait .cbx-single {
  flex-direction: column;
  gap: 10px;
  padding: 10px;
}
.sim-dom-root--portrait .cbx-grid {
  grid-template-columns: minmax(0, 1fr);
}
.sim-dom-root--portrait .cbx-body-row {
  flex-direction: row;
  align-items: center;
  gap: 10px;
}
.sim-dom-root--portrait .cbx-stage--sm {
  width: 84px !important;
  height: 84px !important;
}
.sim-dom-root--portrait .cbx-card-body {
  flex: 1 1 0;
  width: auto;
  min-width: 0;
}
`;

export class CorkBoxesScene extends DomSimulation {
  static WIDTH = 500;
  static HEIGHT = 336;
  static PORTRAIT_WIDTH = 344;
  static PORTRAIT_HEIGHT = 440;
  static FIT = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = { 1: MAP_1, 3: MAP_3, [Number.MAX_SAFE_INTEGER]: MAP_1 };
  static CONTROLS = [];
  static ARIA_LABEL = 'Oak-bark cork honeycomb view and pond-water drop: adjust feature size to see needed magnification, or lens power to reveal swimming microbes in pond water.';

  _isSetupHost() {
    return this.hostRole === 'setup' || this.config?.hostRole === 'setup' || this.config?.role === 'setup';
  }

  async setup() {
    await super.setup();
    this._size = 25;
    this._power = 300;
    this._animFrame = 0;
    this._chipFresh = false;
    this._pondFresh = false;

    this.render({ css: CSS, html: '<div class="cbx" data-cbx="root"></div>' });
    applyToneInks(this.root);

    this.root.addEventListener('input', (e) => {
      const inp = e.target;
      if (!inp || !inp.dataset) return;
      if (inp.dataset.cbxInput === 'size') {
        this._cancelAnim();
        this._size = Math.max(1, Math.min(100, Number(inp.value) || 25));
        this._syncCorkLive();
      } else if (inp.dataset.cbxInput === 'power') {
        this._power = Math.max(4, Math.min(300, Number(inp.value) || 4));
        this._syncPondLive();
      }
    });

    if (this._isSetupHost()) {
      this._paint();
      this.refit?.();
    } else {
      this.onStep(this.stepIndex ?? 0);
    }
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  _cancelAnim() {
    if (this._animFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animFrame);
      this._animFrame = 0;
    }
  }

  _animateSize(fromVal, toVal, durMs = 500) {
    this._cancelAnim();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._size = toVal;
      this._syncCorkLive();
      return;
    }
    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._animFrame = 0; return; }
      if (t0 === null) t0 = ts;
      const p = Math.min(1, (ts - t0) / durMs);
      this._size = Math.max(1, Math.round(fromVal + (toVal - fromVal) * easeOutCubic(p)));
      this._syncCorkLive();
      if (p < 1) {
        this._animFrame = requestAnimationFrame(tick);
      } else {
        this._animFrame = 0;
        this._size = toVal;
        this._syncCorkLive();
      }
    };
    this._animFrame = requestAnimationFrame(tick);
  }

  onStep(curStep) {
    this._cancelAnim();
    if (this._isSetupHost()) {
      this._paint();
      this.refit?.();
      return;
    }
    this._chipFresh = curStep <= 0;
    this._pondFresh = curStep >= 2;
    if (curStep <= 0) {
      this._size = 25;
      this._paint();
    } else if (curStep === 1) {
      this._size = 25;
      this._paint();
      this._animateSize(25, 1, 500);
    } else {
      this._size = 25;
      this._power = 300;
      this._paint();
    }
    this.refit?.();
  }

  _syncCorkLive() {
    const inp = this.root?.querySelector?.('[data-cbx-input="size"]');
    if (inp) inp.value = String(this._size);
    const valEl = this.root?.querySelector?.('[data-cbx="size-val"]');
    if (valEl) valEl.textContent = `${this._size} µm`;
    const chipEl = this.root?.querySelector?.('#cbx-chip');
    if (chipEl) chipEl.textContent = chipLabel(this._size);
    const box = this.root?.querySelector?.('.cbx-box');
    if (box) {
      const px = Math.max(OUTLINE_MIN_PX, (this._size / VIEW_UM) * 120);
      const pos = (60 - px / 2).toFixed(1);
      box.setAttribute('x', pos);
      box.setAttribute('y', pos);
      box.setAttribute('width', px.toFixed(1));
      box.setAttribute('height', px.toFixed(1));
    }
  }

  _syncPondLive() {
    const inp = this.root?.querySelector?.('[data-cbx-input="power"]');
    if (inp) inp.value = String(this._power);
    const valEl = this.root?.querySelector?.('[data-cbx="power-val"]');
    if (valEl) valEl.textContent = `${this._power}×`;
    const slot = this.root?.querySelector?.('[data-cbx="pond-slot"]');
    if (slot) slot.innerHTML = pondStageHtml(this._power, true);
  }

  _paint() {
    const host = this.root?.querySelector?.('[data-cbx="root"]');
    if (!host) return;
    if (this._isSetupHost()) {
      // BLIND SETUP (blk-l01-s02): ZERO #cbx-chip, ZERO slider, ZERO pond panel, ZERO "wall"/"cell"/"empty"
      host.innerHTML = `<section class="cbx-single" aria-label="Oak-bark cork view under a single lens">
        ${corkStageHtml({ size: 25, blind: true, compact: false })}
        <div class="cbx-side">
          <h3 class="cbx-title">Oak-bark cork slice</h3>
          <p class="cbx-note">Each six-sided box measures <strong>25 µm</strong> across.</p>
          <p class="cbx-note">Unaided eye limit at 25 cm: <strong>100 µm</strong> (0.1 mm).</p>
        </div>
      </section>
      <p class="cbx-meta">Single-lens view · schematic</p>`;
      return;
    }

    const curStep = this.stepIndex ?? 0;
    if (this.root?.dataset) this.root.dataset.step = String(curStep);

    if (curStep <= 1) {
      const chipCls = this._chipFresh ? 'cbx-chip cbx-chip--in' : 'cbx-chip';
      host.innerHTML = `<section class="cbx-single" aria-label="Oak-bark cork slice and feature size control">
        ${corkStageHtml({ size: this._size, blind: false, compact: false })}
        <div class="cbx-side">
          <div class="cbx-head">
            <h3 class="cbx-title">Oak-bark cork</h3>
            <span class="cbx-tag">Eye limit: 100 µm</span>
          </div>
          <label class="cbx-ctrl" data-narr="feature-slider">
            <span class="cbx-ctrl-row">
              <span>Feature size</span>
              <span class="cbx-val" data-cbx="size-val">${this._size} µm</span>
            </span>
            <input class="cbx-range" type="range" min="1" max="100" step="1" value="${this._size}"
              data-cbx-input="size" aria-label="Feature size in micrometres" />
          </label>
          <div class="${chipCls}" id="cbx-chip" data-narr="power-chip">${chipLabel(this._size)}</div>
        </div>
      </section>
      <p class="cbx-meta">100 µm ÷ feature size = least power · schematic</p>`;
      return;
    }

    // Beat 2: side-by-side Hooke 1665 cork + Leeuwenhoek 1670s pond drop with power slider synced to 300×
    const pondCls = this._pondFresh ? 'cbx-card cbx-card--in' : 'cbx-card';
    host.innerHTML = `<div class="cbx-grid">
      <article class="cbx-card" aria-label="Hooke 1665 oak-bark cork honeycomb">
        <div class="cbx-head">
          <span class="cbx-tag cbx-cork-tag">Hooke, 1665</span>
        </div>
        <div class="cbx-body-row">
          ${corkStageHtml({ size: this._size, blind: false, compact: true })}
          <div class="cbx-card-body">
            <label class="cbx-ctrl" data-narr="feature-slider">
              <span class="cbx-ctrl-row">
                <span>Feature size</span>
                <span class="cbx-val" data-cbx="size-val">${this._size} µm</span>
              </span>
              <input class="cbx-range" type="range" min="1" max="100" step="1" value="${this._size}"
                data-cbx-input="size" aria-label="Feature size in micrometres" />
            </label>
            <div class="cbx-chip" id="cbx-chip" data-narr="power-chip">${chipLabel(this._size)}</div>
          </div>
        </div>
      </article>
      <article class="${pondCls}" data-narr="pond-drop" aria-label="Leeuwenhoek 1670s pond-water drop">
        <div class="cbx-head">
          <span class="cbx-tag cbx-pond-tag">Leeuwenhoek, 1670s</span>
        </div>
        <div class="cbx-body-row">
          <div data-cbx="pond-slot">${pondStageHtml(this._power, true)}</div>
          <div class="cbx-card-body">
            <label class="cbx-ctrl">
              <span class="cbx-ctrl-row">
                <span>Lens power</span>
                <span class="cbx-val" data-cbx="power-val">${this._power}×</span>
              </span>
              <input class="cbx-range" type="range" min="4" max="300" step="2" value="${this._power}"
                data-cbx-input="power" aria-label="Lens power in times" />
            </label>
            <p class="cbx-meta">Pond protists &amp; bacteria</p>
          </div>
        </div>
      </article>
    </div>`;
  }

  testState() {
    const blind = this._isSetupHost();
    const chipEl = this.root?.querySelector?.('#cbx-chip');
    const powerInp = this.root?.querySelector?.('[data-cbx-input="power"]');
    return {
      stage: this.stepIndex ?? 0,
      blindSetup: blind,
      size: this._size,
      power: powerInp ? Number(powerInp.value) : this._power,
      chip: chipEl ? chipEl.textContent : '',
      pond: pondCounts(this._power),
      pondVisible: !blind && (this.stepIndex ?? 0) >= 2,
    };
  }

  destroy() {
    this._cancelAnim();
    super.destroy();
  }
}
