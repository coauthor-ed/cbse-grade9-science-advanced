// ResolutionLadderScene.js - L04 blk-l04-s01 (blind predict setup) & blk-l04-s02 (explain, 3 beats).
// Compact right-pane DomSimulation (FIT = true, WIDTH <= 430):
//   Setup (role: "setup"): ONLY 2 rungs (Eye 0.1 mm, Light 0.2 µm) + 100 nm virus smudge +
//     animated 1,000× -> 5,000× dial (0.6 s) enlarging the smudge without splitting. ZERO spoiler
//     title, ZERO "light stops" banner, ZERO Electron rung!
//   Verdict (blk-l04-s02): strict descending ladder Eye (0.1 mm) > Light (0.2 µm) > 100 nm virus >
//     Electron (0.2 nm). Beat 0 sweeps 1,000× -> 5,000× while resolution stays 0.2 µm; Beat 1
//     reveals Electron rung (0.5 s) and tapping it snaps the 100 nm virus SVG crisp; Beat 2
//     highlights the 0.2 µm barrier strictly on the Light rung, dimming others.
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { esc } from 'simulations/base/SimUi.js';
import { unitLadderData } from '../shared/OpticsKit.js';

const BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);

const MAG_MIN = 1000;
const MAG_MAX = 5000;
const MAG_STEP = 250;

const RUNGS = {
  eye: { id: 'eye', name: 'Eye', limit: unitLadderData.rungs[0].limit, metres: '1×10⁻⁴ m' },
  light: { id: 'light', name: 'Light', limit: unitLadderData.rungs[1].limit, metres: '2×10⁻⁷ m' },
  electron: { id: 'electron', name: 'Electron', limit: unitLadderData.rungs[3].limit, metres: '2×10⁻¹⁰ m' },
};

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (p) => 1 - (1 - p) ** 3;
const fmtMag = (v) => `${Math.round(v).toLocaleString('en-US')}×`;

// SVG CSS-var helpers (zero #hex / rgb / rgba)
const SV = (n) => 'var(--sim-series-' + n + ')';
const dk = (col, k) => 'hsl(from ' + col + ' h s calc(l * ' + (1 - k) + '))';
const lt = (col, k) => 'hsl(from ' + col + ' h s calc(l + (100 - l) * ' + k + '))';
const al = (col, a) => 'hsl(from ' + col + ' h s l / ' + a + ')';

/** Scale factor (0.56..1.0) for the virus view as magnification goes 1,000× -> 5,000×. */
function magScale(mag) {
  const frac = Math.max(0, Math.min(1, (mag - MAG_MIN) / (MAG_MAX - MAG_MIN)));
  return 0.54 + frac * 0.44;
}

/**
 * Token-pure SVG of the 100 nm virus inside a circular eyepiece field.
 * sharp = false: one soft blurred smudge (light/eye cannot resolve 100 nm).
 * sharp = true: crisp 12-spike icosahedral virus particle matching SpecimenKit.drawVirusParticle.
 */
function virusViewSvg(uid, { sharp = false, mag = 1000 }) {
  const s = magScale(mag);
  const bg = lt('var(--sim-waste)', 0.72);
  const rim = dk('var(--sim-waste)', 0.45);
  const bodyCol = SV(5);
  const smudgeCol = dk('var(--sim-waste)', 0.28);
  const clipId = `rl-clip-${uid}`;
  const gradId = `rl-blur-${uid}`;

  let inner = '';
  if (!sharp) {
    const rOuter = (38 * s).toFixed(1);
    const rCore = (21 * s).toFixed(1);
    inner = `<defs>
      <radialGradient id="${gradId}" cx="50%" cy="50%" r="50%">
        <stop offset="0%" style="stop-color:${smudgeCol};stop-opacity:0.72"/>
        <stop offset="48%" style="stop-color:${smudgeCol};stop-opacity:0.34"/>
        <stop offset="100%" style="stop-color:${smudgeCol};stop-opacity:0"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="${rOuter}" fill="url(#${gradId})" data-rl="smudge-outer"/>
    <ellipse cx="60" cy="60" rx="${rCore}" ry="${(18 * s).toFixed(1)}" style="fill:${al(smudgeCol, 0.28)}" data-rl="smudge-core"/>`;
  } else {
    const rBase = 24 * Math.min(0.92, s * 0.92);
    const spikes = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const x0 = (60 + Math.cos(a) * rBase * 0.72).toFixed(1);
      const y0 = (60 + Math.sin(a) * rBase * 0.72).toFixed(1);
      const x1 = (60 + Math.cos(a) * rBase * 1.22).toFixed(1);
      const y1 = (60 + Math.sin(a) * rBase * 1.22).toFixed(1);
      const kr = Math.max(2.6, rBase * 0.16).toFixed(1);
      spikes.push(
        `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" style="stroke:${dk(bodyCol, 0.28)};stroke-width:2.4;stroke-linecap:round"/>`
        + `<circle cx="${x1}" cy="${y1}" r="${kr}" style="fill:${lt(bodyCol, 0.18)};stroke:${dk(bodyCol, 0.42)};stroke-width:1.4"/>`
      );
    }
    const coreR = (rBase * 0.78).toFixed(1);
    const hexPts = [];
    for (let k = 0; k < 6; k++) {
      const a = (k * 60 - 30) * (Math.PI / 180);
      hexPts.push(`${(60 + Math.cos(a) * rBase * 0.45).toFixed(1)},${(60 + Math.sin(a) * rBase * 0.45).toFixed(1)}`);
    }
    inner = `<g class="rl-virus-crisp" data-rl="virus-sharp">`
      + spikes.join('')
      + `<circle cx="60" cy="60" r="${coreR}" style="fill:${bodyCol};stroke:${dk(bodyCol, 0.42)};stroke-width:2.2"/>`
      + `<polygon points="${hexPts.join(' ')}" style="fill:${al(lt(bodyCol, 0.35), 0.5)};stroke:${dk(bodyCol, 0.25)};stroke-width:1.4"/>`
      + `<circle cx="${(60 - rBase * 0.22).toFixed(1)}" cy="${(60 - rBase * 0.22).toFixed(1)}" r="${(rBase * 0.14).toFixed(1)}" style="fill:${al(lt(bodyCol, 0.65), 0.75)}"/>`
      + `</g>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" class="rl-svg" role="img" aria-label="${sharp ? 'Sharp 100 nm virus particle under electron microscope' : 'Blurred 100 nm virus smudge under light microscope'}">
    <defs><clipPath id="${clipId}"><circle cx="60" cy="60" r="52"/></clipPath></defs>
    <circle cx="60" cy="60" r="56" style="fill:${rim};stroke:${dk(rim, 0.35)};stroke-width:2.4"/>
    <circle cx="60" cy="60" r="52" style="fill:${bg}"/>
    <g clip-path="url(#${clipId})">${inner}</g>
    <circle cx="60" cy="60" r="52" style="fill:none;stroke:${dk(rim, 0.4)};stroke-width:2"/>
  </svg>`;
}

const CSS = SIM_LOOK_DOM_CSS + `
.rl {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 6px 8px;
  color: var(--sim-label);
  font-family: var(--sim-font);
  box-sizing: border-box;
}
.rl * { box-sizing: border-box; }
.rl-split {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  gap: 6px;
  align-items: stretch;
}
.rl-card {
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-md);
  padding: 6px 7px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.rl-ladder {
  position: relative;
  justify-content: space-between;
}
.rl-rung {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  width: 100%;
  min-height: 44px;
  padding: 5px 8px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-bg-cell);
  color: var(--sim-label);
  font: 700 14px/1.15 var(--sim-font);
  cursor: pointer;
  text-align: left;
  transition: opacity 0.35s ease, border-color 0.25s ease, background-color 0.25s ease, box-shadow 0.25s ease;
}
.rl-rung:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.rl-rung--static {
  cursor: default;
}
.rl-rung[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 18%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1px var(--sim-accent);
}
.rl-rung--dim {
  opacity: 0.42;
}
.rl-rung--wall {
  border-color: var(--sim-warning);
  background: color-mix(in oklab, var(--sim-warning) 20%, var(--sim-bg-surface));
  box-shadow: inset 4px 0 0 var(--sim-warning);
  animation: rl-wall-in 0.5s ease-out both;
}
.rl-rung--reveal {
  animation: rl-em-in 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
}
.rl-rung__main {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.rl-rung__name {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.24;
  color: var(--sim-label);
}
.rl-rung__sub {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.24;
  color: var(--sim-label-muted);
  white-space: nowrap;
}
.rl-rung__val {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
  white-space: nowrap;
  flex: 0 0 auto;
  font-variant-numeric: tabular-nums;
}
.rl-virus-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 5px 8px;
  border-radius: var(--sim-radius-sm);
  border: 1.5px dashed var(--sim-series-5);
  background: color-mix(in oklab, var(--sim-series-5) 12%, var(--sim-bg-surface));
  font: 700 14px/1.15 var(--sim-font);
  color: var(--sim-label);
  transition: opacity 0.35s ease;
}
.rl-virus-row--dim {
  opacity: 0.48;
}
.rl-virus-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--sim-series-5);
  flex: 0 0 auto;
}
.rl-virus-lbl {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.rl-wall-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  border-radius: var(--sim-radius-pill);
  background: var(--sim-warning);
  color: var(--sim-bg-deep);
  font: 800 14px/1.1 var(--sim-font);
  white-space: nowrap;
}
.rl-right {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}
.rl-view {
  align-items: center;
  text-align: center;
}
.rl-svg {
  display: block;
  width: 104px;
  height: 104px;
  margin: 0 auto;
}
.rl-virus-crisp {
  animation: rl-snap 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
  transform-origin: 60px 60px;
}
.rl-status {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 8px;
  border-radius: var(--sim-radius-pill);
  border: 1.5px solid var(--sim-stroke);
  background: var(--sim-bg-cell);
  font: 700 14px/1.15 var(--sim-font);
  color: var(--sim-label);
  white-space: nowrap;
}
.rl-status--sharp {
  border-color: var(--sim-good);
  background: color-mix(in oklab, var(--sim-good) 18%, var(--sim-bg-surface));
}
.rl-readouts {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 5px;
}
.rl-stat {
  background: var(--sim-bg-surface);
  border: var(--sim-border);
  border-radius: var(--sim-radius-sm);
  padding: 5px 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.rl-stat--hi {
  border-color: var(--sim-accent);
}
.rl-stat__k {
  font-size: 14px;
  font-weight: 700;
  color: var(--sim-label-muted);
  line-height: 1.1;
}
.rl-stat__v {
  font-size: 15px;
  font-weight: 800;
  color: var(--sim-label);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  line-height: 1.15;
}
.rl-dial {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 6px 8px;
}
.rl-dial__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.rl-dial__lbl {
  font-size: 14px;
  font-weight: 800;
  color: var(--sim-label);
}
.rl-dial__val {
  font-size: 15px;
  font-weight: 800;
  color: var(--sim-accent);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.rl-dial__input {
  width: 100%;
  min-height: 44px;
  margin: 0;
  accent-color: var(--sim-accent);
  cursor: pointer;
}
@keyframes rl-em-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes rl-snap {
  from { opacity: 0.25; transform: scale(0.84); }
  to { opacity: 1; transform: scale(1); }
}
@keyframes rl-wall-in {
  from { box-shadow: inset 0 0 0 var(--sim-warning); }
  to { box-shadow: inset 4px 0 0 var(--sim-warning); }
}
@media (prefers-reduced-motion: reduce) {
  .rl-rung--reveal, .rl-virus-crisp, .rl-rung--wall { animation: none; }
}
.sim-dom-root--portrait .rl-split {
  grid-template-columns: minmax(0, 1fr);
}
.sim-dom-root--portrait .rl-right {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  align-items: stretch;
}
.sim-dom-root--portrait .rl-right--setup {
  grid-template-columns: minmax(0, 1fr);
}
.sim-dom-root--portrait .rl-readouts {
  grid-template-columns: minmax(0, 1fr);
}
.sim-dom-root--portrait .rl-svg {
  width: 86px;
  height: 86px;
}
`;

export class ResolutionLadderScene extends DomSimulation {
  static WIDTH = 420;
  static HEIGHT = 356;
  static PORTRAIT_WIDTH = 340;
  static PORTRAIT_HEIGHT = 490;
  static FIT = true;
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'Resolution ladder comparing eye 0.1 mm, light microscope 0.2 µm, a 100 nm virus, and electron microscope 0.2 nm beside a virus view and magnification dial from 1,000× to 5,000×.';

  _isSetupHost() {
    return this.hostRole === 'setup' || this.config?.hostRole === 'setup' || this.config?.role === 'setup';
  }

  async setup() {
    this._stageIdx = 0;
    this._magVal = MAG_MAX;
    this._magShown = MAG_MIN;
    this._rungId = 'light';
    this._dialRaf = 0;
    this._emJustRevealed = false;
    this._uid = 0;

    await super.setup();
    this.render({
      css: CSS,
      html: '<div class="rl" data-rl="root"></div>',
    });
    applyToneInks(this.root);

    this.root.addEventListener('click', (e) => {
      const btn = e.target?.closest?.('[data-rungbtn]');
      if (!btn || btn.disabled) return;
      const id = btn.dataset.rungbtn;
      if (!RUNGS[id]) return;
      if (this._isSetupHost() && id === 'electron') return;
      this._rungId = id;
      this._emJustRevealed = false;
      this._paint();
      this.refit?.();
    });

    this.root.addEventListener('input', (e) => {
      const inp = e.target;
      if (inp?.dataset?.rl !== 'dial') return;
      this._cancelSweep();
      const v = Math.max(MAG_MIN, Math.min(MAG_MAX, Math.round(Number(inp.value) / MAG_STEP) * MAG_STEP));
      this._magVal = v;
      this._magShown = v;
      this._updateMagDom();
    });

    if (this._isSetupHost()) {
      this._enterSetup();
    } else {
      this.onStep(this.stepIndex ?? 0);
    }
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  _enterSetup() {
    this._cancelSweep();
    this._stageIdx = 0;
    this._rungId = 'light';
    this._magVal = MAG_MAX;
    this._magShown = MAG_MIN;
    this._emJustRevealed = false;
    this._paint();
    this.refit?.();
    this._sweepMag(MAG_MIN, MAG_MAX, 600);
  }

  onStep(curStep) {
    if (this._isSetupHost()) {
      this._enterSetup();
      return;
    }
    this._cancelSweep();
    const s = Number.isFinite(curStep) ? Math.max(0, Math.min(2, curStep)) : 0;
    this._stageIdx = s;
    this._emJustRevealed = s === 1;
    if (s === 0) {
      this._rungId = 'light';
      this._magVal = MAG_MAX;
      this._magShown = MAG_MIN;
      this._paint();
      this.refit?.();
      this._sweepMag(MAG_MIN, MAG_MAX, 600);
    } else if (s === 1) {
      this._rungId = 'light';
      this._magVal = MAG_MAX;
      this._magShown = MAG_MAX;
      this._paint();
      this.refit?.();
    } else {
      this._rungId = 'light';
      this._magVal = MAG_MAX;
      this._magShown = MAG_MAX;
      this._paint();
      this.refit?.();
    }
  }

  _cancelSweep() {
    if (this._dialRaf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._dialRaf);
      this._dialRaf = 0;
    }
  }

  _sweepMag(from, to, durMs) {
    this._cancelSweep();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._magShown = to;
      this._magVal = to;
      this._updateMagDom();
      return;
    }
    let t0 = null;
    const tick = (ts) => {
      if (!this.root) { this._dialRaf = 0; return; }
      if (t0 === null) t0 = ts;
      const p = Math.min(1, (ts - t0) / durMs);
      const cur = from + (to - from) * easeOutCubic(p);
      this._magShown = Math.round(cur / 50) * 50;
      this._updateMagDom();
      if (p < 1) {
        this._dialRaf = requestAnimationFrame(tick);
      } else {
        this._dialRaf = 0;
        this._magShown = to;
        this._magVal = to;
        this._updateMagDom();
      }
    };
    this._dialRaf = requestAnimationFrame(tick);
  }

  _updateMagDom() {
    if (!this.root) return;
    const m = this._magShown;
    const txt = fmtMag(m);
    const dialVal = this.root.querySelector('[data-rl="dial-val"]');
    if (dialVal) dialVal.textContent = txt;
    const magCard = this.root.querySelector('[data-rl="mag-val"]');
    if (magCard) magCard.textContent = txt;
    const inp = this.root.querySelector('[data-rl="dial"]');
    if (inp) {
      inp.value = String(m);
      this._paintRanges(inp);
    }
    const sharp = !this._isSetupHost() && this._rungId === 'electron';
    if (!sharp) {
      const s = magScale(m);
      const outer = this.root.querySelector('[data-rl="smudge-outer"]');
      if (outer) outer.setAttribute('r', (38 * s).toFixed(1));
      const core = this.root.querySelector('[data-rl="smudge-core"]');
      if (core) {
        core.setAttribute('rx', (21 * s).toFixed(1));
        core.setAttribute('ry', (18 * s).toFixed(1));
      }
    }
  }

  _paint() {
    const host = this.root?.querySelector?.('[data-rl="root"]');
    if (!host) return;
    const isSetup = this._isSetupHost();
    const s = this._stageIdx;
    const showElectron = !isSetup && s >= 1;
    const showWall = !isSetup && s === 2;
    const sharp = !isSetup && this._rungId === 'electron';
    const rung = RUNGS[this._rungId] || RUNGS.light;
    const magTxt = fmtMag(this._magShown);

    const eyeDim = showWall ? ' rl-rung--dim' : '';
    const emDim = showWall ? ' rl-rung--dim' : '';
    const emReveal = this._emJustRevealed ? ' rl-rung--reveal' : '';
    const lightWallCls = showWall ? ' rl-rung--wall' : '';
    const virusDim = showWall ? ' rl-virus-row--dim' : '';

    const eyeRow = isSetup
      ? `<div class="rl-rung rl-rung--static" data-narr="eye-rung">
          <span class="rl-rung__main"><span class="rl-rung__name">Eye</span></span>
          <span class="rl-rung__val">${esc(RUNGS.eye.limit)}</span>
        </div>`
      : `<button type="button" class="rl-rung${eyeDim}" data-rungbtn="eye" data-narr="eye-rung" aria-pressed="${this._rungId === 'eye' ? 'true' : 'false'}">
          <span class="rl-rung__main">
            <span class="rl-rung__name">Eye</span>
            ${s >= 1 ? `<span class="rl-rung__sub">${esc(RUNGS.eye.metres)}</span>` : ''}
          </span>
          <span class="rl-rung__val">${esc(RUNGS.eye.limit)}</span>
        </button>`;

    const lightRow = isSetup
      ? `<div class="rl-rung rl-rung--static" data-narr="light-rung" aria-pressed="true">
          <span class="rl-rung__main"><span class="rl-rung__name">Light</span></span>
          <span class="rl-rung__val">${esc(RUNGS.light.limit)}</span>
        </div>`
      : `<button type="button" class="rl-rung${lightWallCls}" data-rungbtn="light" data-narr="light-rung" aria-pressed="${this._rungId === 'light' ? 'true' : 'false'}">
          <span class="rl-rung__main">
            <span class="rl-rung__name">Light</span>
            ${showWall ? '<span class="rl-wall-tag" data-narr="light-wall">0.2 µm barrier</span>' : (s >= 1 ? `<span class="rl-rung__sub">${esc(RUNGS.light.metres)}</span>` : '')}
          </span>
          <span class="rl-rung__val">${esc(RUNGS.light.limit)}</span>
        </button>`;

    const virusRow = `<div class="rl-virus-row${virusDim}" data-narr="virus-rung">
        <span class="rl-virus-lbl"><span class="rl-virus-dot" aria-hidden="true"></span><span>Virus</span></span>
        <span class="rl-rung__val">100 nm</span>
      </div>`;

    const emRow = showElectron
      ? `<button type="button" class="rl-rung${emDim}${emReveal}" data-rungbtn="electron" data-narr="em-rung" aria-pressed="${this._rungId === 'electron' ? 'true' : 'false'}">
          <span class="rl-rung__main">
            <span class="rl-rung__name">Electron</span>
            <span class="rl-rung__sub">${esc(RUNGS.electron.metres)}</span>
          </span>
          <span class="rl-rung__val">${esc(RUNGS.electron.limit)}</span>
        </button>`
      : '';

    const statusTxt = sharp ? 'Resolved · 100 nm' : 'One smudge';
    const readoutRow = isSetup
      ? ''
      : `<div class="rl-readouts">
          <div class="rl-stat${s === 0 ? ' rl-stat--hi' : ''}">
            <span class="rl-stat__k">Mag</span>
            <span class="rl-stat__v" data-rl="mag-val">${esc(magTxt)}</span>
          </div>
          <div class="rl-stat${s === 0 ? ' rl-stat--hi' : ''}" data-narr="res-readout">
            <span class="rl-stat__k">Limit</span>
            <span class="rl-stat__v" data-rl="res-val">${esc(rung.limit)}</span>
          </div>
        </div>`;

    host.innerHTML = `<div class="rl-split">
        <section class="rl-card rl-ladder" data-narr="ladder-setup" aria-label="${isSetup ? 'Two-rung resolution ladder' : 'Four-row resolution ladder'}">
          ${eyeRow}
          ${lightRow}
          ${virusRow}
          ${emRow}
        </section>
        <div class="rl-right${isSetup ? ' rl-right--setup' : ''}">
          <section class="rl-card rl-view" data-narr="virus-view" aria-label="100 nm virus eyepiece view">
            ${virusViewSvg(++this._uid, { sharp, mag: this._magShown })}
            <span class="rl-status${sharp ? ' rl-status--sharp' : ''}">${esc(statusTxt)}</span>
          </section>
          ${readoutRow}
        </div>
      </div>
      <div class="rl-card rl-dial" data-narr="mag-dial">
        <div class="rl-dial__top">
          <label class="rl-dial__lbl" for="rl-mag-range">Magnification</label>
          <span class="rl-dial__val" data-rl="dial-val">${esc(magTxt)}</span>
        </div>
        <input id="rl-mag-range" class="rl-dial__input" data-rl="dial" type="range"
          min="${MAG_MIN}" max="${MAG_MAX}" step="${MAG_STEP}" value="${this._magShown}" />
      </div>`;

    this._paintRanges();
  }

  testState() {
    const isSetup = this._isSetupHost();
    const rung = RUNGS[this._rungId] || RUNGS.light;
    return {
      step: this._stageIdx,
      setup: isSetup,
      mag: this._magShown,
      rung: this._rungId,
      res: rung.limit,
      electronVisible: !isSetup && this._stageIdx >= 1,
      sharp: !isSetup && this._rungId === 'electron',
      wallOnLight: !isSetup && this._stageIdx === 2,
    };
  }

  destroy() {
    this._cancelSweep();
    super.destroy();
  }
}
