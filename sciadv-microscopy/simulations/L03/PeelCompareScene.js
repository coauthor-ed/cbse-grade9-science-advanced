/**
 * PeelCompareScene - L03 s05 (blk-l03-s05), Activities 9.4 & 9.5 leaf peel comparison.
 * Compact FIT=true DomSimulation using SpecimenKit.stomataPeelSvg.
 * - Side-by-side circular microscope fields:
 *     Peel A (Monocot, maize/lily): parallel rectangular epidermal cells + dumbbell-shaped guard cells in rows.
 *     Peel B (Dicot, balsam/petunia): wavy jigsaw epidermal cells + bean-shaped guard cells scattered randomly.
 * - Controls: Power toggle (Low 10× / High 40× with 0.55 s zoom tween), Surface toggle (Lower / Upper epidermis
 *   showing dense lower vs sparse upper on Dicot vs even rows on Monocot), Mount preview chip (Fresh / Permanent),
 *   and compact 5-row Activity 9.4 recording checklist synced to beats 0-2.
 */
import { DomSimulation } from 'simulations/base/DomSimulation.js';
import { SIM_LOOK_DOM_CSS, applyToneInks } from 'simulations/base/kit/SimLookDom.js';
import { esc } from 'simulations/base/SimUi.js';
import { stomataPeelSvg } from '../shared/SpecimenKit.js';

const BEAT_STEP_MAP = [0, 1, 2].map((idx) => [{ idx, dwellMs: null }]);

const ROWS = [
  { id: 1, title: 'Cell shape', note: 'Bricks vs wavy jigsaw' },
  { id: 2, title: 'Cell pattern', note: 'Parallel rows vs scattered' },
  { id: 3, title: 'Guard cells', note: 'Dumbbell vs bean shape' },
  { id: 4, title: 'Stomata spread', note: 'Both faces vs mostly lower' },
  { id: 5, title: 'Mount & note', note: 'Fresh live vs permanent' },
];

const ZOOM_LOW = 1.0;
const ZOOM_HIGH = 1.92;

const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const easeOutCubic = (p) => 1 - (1 - p) ** 3;

function spotlightSvg(type, surface, activeRow, isHigh) {
  // Coordinates match SpecimenKit.stomataPeelSvg viewBox 0..140
  const ring = (cx, cy, r, narrAttr = '') => (
    `<circle${narrAttr} cx="${cx}" cy="${cy}" r="${r}" fill="var(--sim-accent)" fill-opacity="0.12" stroke="var(--sim-accent)" stroke-width="2.6" vector-effect="non-scaling-stroke"/>`
  );

  // Guard-cell highlight centre (matches stoma in SpecimenKit.stomataPeelSvg)
  const gcX = type === 'monocot' ? 68 : (surface === 'upper' ? 78 : 68);
  const gcY = type === 'monocot' ? 75 : (surface === 'upper' ? 52 : 76);

  if (activeRow === 1) {
    return ring(type === 'monocot' ? 64 : 58, 45, 22);
  }
  if (activeRow === 2) {
    return ring(70, 70, 44);
  }
  if (activeRow === 3) {
    return ring(gcX, gcY, isHigh ? 16 : 14, type === 'monocot' ? ' data-narr="guard-cells"' : '');
  }
  if (activeRow === 4) {
    const pts = type === 'monocot'
      ? [[42, 45], [98, 45], [68, 75], [42, 103], [98, 103]]
      : (surface === 'upper' ? [[78, 52]] : [[44, 44], [94, 48], [68, 76], [46, 102], [96, 98]]);
    return pts.map(([px, py], i) => ring(px, py, 11, (type === 'monocot' && i === 2) ? ' data-narr="guard-cells"' : '')).join('');
  }
  // Row 5 or neutral: keep subtle guard-cells focus target anchor without clutter
  return `<circle${type === 'monocot' ? ' data-narr="guard-cells"' : ''} cx="${gcX}" cy="${gcY}" r="14" fill="none" stroke="var(--sim-accent)" stroke-width="1.8" stroke-dasharray="4 3" opacity="0.55" vector-effect="non-scaling-stroke"/>`;
}

function peelCircleHtml(type, label, narrId, surface, zoomScale, activeRow, mountMode, ringPulse) {
  const rawSvg = stomataPeelSvg({ type, surface, size: 140 });
  // Keep clipPath ID unique per peel type+surface
  const isHigh = zoomScale > 1.35;
  const originX = type === 'dicot' && surface === 'upper' ? 78 : 68;
  const originY = type === 'dicot' && surface === 'upper' ? 52 : 75;
  const xform = `translate(${originX}px, ${originY}px) scale(${zoomScale.toFixed(3)}) translate(${-originX}px, ${-originY}px)`;
  const spots = spotlightSvg(type, surface, activeRow, isHigh);
  const count = type === 'monocot' ? 5 : (surface === 'upper' ? 1 : 5);
  const subLine = type === 'monocot'
    ? `Dumbbell · ${count} in rows`
    : (surface === 'upper' ? `Bean · ${count} sparse` : `Bean · ${count} scattered`);
  const stainOverlay = mountMode === 'permanent'
    ? '<div class="pc-stain-tint" aria-hidden="true"></div>'
    : '';

  return `<div class="pc-peel" data-narr="${narrId}" data-peel="${type}">
    <div class="pc-scope${ringPulse ? ' is-pulse' : ''}">
      <div class="pc-zoom-layer" data-zoom="${type}" style="transform:${xform};transform-origin:0 0;">
        ${rawSvg}
        <svg class="pc-ov" viewBox="0 0 140 140" aria-hidden="true">${spots}</svg>
      </div>
      ${stainOverlay}
    </div>
    <div class="pc-peel-meta">
      <span class="pc-peel-name">${esc(label)}</span>
      <span class="pc-peel-sub">${esc(subLine)}</span>
    </div>
  </div>`;
}

const CSS = SIM_LOOK_DOM_CSS + `
.pc {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 5px 8px;
  color: var(--sim-label);
  font-family: var(--sim-font);
  box-sizing: border-box;
}
.pc * { box-sizing: border-box; }
.pc-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  flex-wrap: wrap;
}
.pc-grp {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.pc-pill {
  min-height: 44px;
  padding: 4px 10px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-surface-raised, var(--sim-bg-surface));
  color: var(--sim-label);
  font: 700 14px/1.1 var(--sim-font);
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
}
.pc-pill[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 20%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1px var(--sim-accent);
}
.pc-pill:focus-visible,
.pc-row:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.pc-main {
  display: grid;
  grid-template-columns: minmax(0, 1.38fr) minmax(0, 1fr);
  gap: 8px;
  align-items: stretch;
}
.pc-stage {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 4px;
  padding: 6px 8px;
  border-radius: var(--sim-radius-md);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  min-width: 0;
}
.pc-scopes {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
  align-items: start;
}
.pc-peel {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.pc-scope {
  position: relative;
  width: 140px;
  height: 140px;
  border-radius: 50%;
  overflow: hidden;
  border: 2.5px solid var(--sim-stroke);
  background: var(--sim-bg-deep);
  transition: border-color 0.3s ease, box-shadow 0.3s ease;
}
.pc-scope.is-pulse {
  border-color: var(--sim-accent);
  box-shadow: 0 0 0 3px color-mix(in oklab, var(--sim-accent) 36%, transparent);
}
.pc-zoom-layer {
  position: relative;
  width: 140px;
  height: 140px;
  will-change: transform;
}
.pc-zoom-layer > svg {
  display: block;
  width: 140px;
  height: 140px;
}
.pc-ov {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.pc-stain-tint {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: color-mix(in oklab, var(--sim-series-5) 22%, transparent);
  pointer-events: none;
}
.pc-peel-meta {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 1px;
}
.pc-peel-name {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--sim-label);
}
.pc-peel-sub {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.15;
  color: var(--sim-label-muted);
}
.pc-status {
  margin: 0;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  background: var(--sim-bg-cell);
  border: 1px solid var(--sim-stroke);
  font-size: 14px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--sim-label);
  text-align: center;
}
.pc-rows {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.pc-row {
  display: flex;
  align-items: center;
  gap: 7px;
  min-height: 44px;
  padding: 4px 8px;
  border-radius: var(--sim-radius-sm);
  border: var(--sim-border);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease;
}
.pc-row[aria-pressed="true"] {
  border-color: var(--sim-accent);
  background: color-mix(in oklab, var(--sim-accent) 16%, var(--sim-bg-surface));
  box-shadow: inset 0 0 0 1px var(--sim-accent);
}
.pc-num {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--sim-bg-cell);
  border: 1.5px solid var(--sim-stroke);
  color: var(--sim-label);
  font-size: 14px;
  font-weight: 800;
  display: grid;
  place-items: center;
  flex: none;
}
.pc-row[aria-pressed="true"] .pc-num {
  background: var(--sim-accent);
  border-color: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-deep));
}
.pc-row-txt {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}
.pc-row-title {
  font-size: 14px;
  font-weight: 800;
  line-height: 1.15;
  color: var(--sim-label);
}
.pc-row-note {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.15;
  color: var(--sim-label-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
@media (prefers-reduced-motion: reduce) {
  .pc-pill, .pc-row, .pc-scope { transition: none; }
}
.sim-dom-root--portrait .pc {
  gap: 4px;
  padding: 4px 6px;
}
.sim-dom-root--portrait .pc-bar {
  gap: 4px;
}
.sim-dom-root--portrait .pc-main {
  grid-template-columns: minmax(0, 1fr);
  gap: 5px;
}
.sim-dom-root--portrait .pc-stage {
  padding: 5px 6px;
  gap: 4px;
}
.sim-dom-root--portrait .pc-scope {
  width: 122px;
  height: 122px;
}
.sim-dom-root--portrait .pc-zoom-layer,
.sim-dom-root--portrait .pc-zoom-layer > svg {
  width: 122px;
  height: 122px;
}
.sim-dom-root--portrait .pc-rows {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 4px;
}
.sim-dom-root--portrait .pc-row:last-child {
  grid-column: 1 / -1;
}
.sim-dom-root--portrait .pc-row-note {
  display: none;
}
`;

export class PeelCompareScene extends DomSimulation {
  static WIDTH = 660;
  static HEIGHT = 352;
  static PORTRAIT_WIDTH = 360;
  static PORTRAIT_HEIGHT = 532;
  static FIT = true;
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static CONTROLS = [];
  static ARIA_LABEL = 'Side-by-side circular microscope views comparing a monocot leaf peel with dumbbell guard cells in rows against a dicot leaf peel with bean guard cells scattered.';

  async setup() {
    await super.setup();
    this._activeStep = 0;
    this._power = 'low';
    this._surface = 'lower';
    this._mount = 'fresh';
    this._row = 1;
    this._zoomScale = ZOOM_LOW;
    this._ringPulse = false;
    this._zoomFrame = 0;
    this._pulseTimer = 0;

    this.render({ css: CSS, html: '<div class="pc" data-pc="root"></div>' });
    applyToneInks(this.root);

    this.root.addEventListener('click', (ev) => {
      const btn = ev.target?.closest?.('[data-act]');
      if (!btn || btn.disabled) return;
      this._onAction(btn.dataset.act, btn.dataset.val);
    });

    this.onStep(this.stepIndex ?? 0);
  }

  refreshTheme() {
    super.refreshTheme?.();
    if (this.root) applyToneInks(this.root);
  }

  onStep(curStep) {
    this._cancelAnims();
    this._activeStep = curStep;
    if (this.root?.dataset) this.root.dataset.step = String(curStep);

    if (curStep === 0) {
      this._power = 'low';
      this._surface = 'lower';
      this._mount = 'fresh';
      this._row = 1;
      this._zoomScale = ZOOM_LOW;
      this._flashPulse();
    } else if (curStep === 1) {
      this._power = 'high';
      this._surface = 'lower';
      this._mount = 'fresh';
      this._row = 3;
      this._animateZoom(ZOOM_LOW, ZOOM_HIGH);
    } else {
      this._power = 'high';
      this._surface = 'upper';
      this._mount = 'fresh';
      this._row = 4;
      this._zoomScale = ZOOM_HIGH;
      this._flashPulse();
    }
  }

  _onAction(act, val) {
    if (act === 'power') {
      const next = val === 'high' ? 'high' : 'low';
      if (next === this._power) return;
      const fromScale = this._zoomScale;
      const toScale = next === 'high' ? ZOOM_HIGH : ZOOM_LOW;
      this._power = next;
      this._animateZoom(fromScale, toScale);
      return;
    }
    if (act === 'surface') {
      const next = val === 'upper' ? 'upper' : 'lower';
      if (next === this._surface) return;
      this._surface = next;
      this._flashPulse();
      return;
    }
    if (act === 'mount') {
      this._mount = this._mount === 'fresh' ? 'permanent' : 'fresh';
      if (this._mount === 'permanent') this._row = 5;
      this._flashPulse();
      return;
    }
    if (act === 'row') {
      const nextRow = Number(val);
      if (!Number.isFinite(nextRow)) return;
      this._row = nextRow;
      this._flashPulse();
    }
  }

  _cancelAnims() {
    if (this._zoomFrame && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._zoomFrame);
      this._zoomFrame = 0;
    }
    if (this._pulseTimer) {
      clearTimeout(this._pulseTimer);
      this._pulseTimer = 0;
    }
    this._ringPulse = false;
  }

  _flashPulse() {
    this._cancelAnims();
    this._ringPulse = !reducedMotion();
    this._paint();
    this.refit?.();
    if (this._ringPulse) {
      this._pulseTimer = setTimeout(() => {
        this._ringPulse = false;
        this._paint();
      }, 420);
    }
  }

  _animateZoom(fromScale, toScale) {
    this._cancelAnims();
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._zoomScale = toScale;
      this._paint();
      this.refit?.();
      return;
    }
    const dur = 550;
    let startTs = null;
    this._zoomScale = fromScale;
    this._paint();
    this.refit?.();

    const applyTransform = (scale) => {
      const layers = this.root?.querySelectorAll?.('[data-zoom]');
      if (!layers) return;
      layers.forEach((node) => {
        const type = node.dataset.zoom;
        const ox = type === 'dicot' && this._surface === 'upper' ? 78 : 68;
        const oy = type === 'dicot' && this._surface === 'upper' ? 52 : 75;
        node.style.transform = `translate(${ox}px, ${oy}px) scale(${scale.toFixed(3)}) translate(${-ox}px, ${-oy}px)`;
      });
    };

    const tick = (ts) => {
      if (!this.root) { this._zoomFrame = 0; return; }
      if (startTs === null) startTs = ts;
      const prog = Math.min(1, (ts - startTs) / dur);
      const cur = fromScale + (toScale - fromScale) * easeOutCubic(prog);
      this._zoomScale = cur;
      applyTransform(cur);
      if (prog < 1) {
        this._zoomFrame = requestAnimationFrame(tick);
      } else {
        this._zoomFrame = 0;
        this._zoomScale = toScale;
        this._paint();
      }
    };
    this._zoomFrame = requestAnimationFrame(tick);
  }

  _paint() {
    const host = this.root?.querySelector?.('[data-pc="root"]');
    if (!host) return;

    const powerTxt = this._power === 'high' ? 'High 40×' : 'Low 10×';
    const surfTxt = this._surface === 'upper' ? 'Upper face' : 'Lower face';
    const mountTxt = this._mount === 'fresh' ? 'Fresh (alive)' : 'Permanent (stained)';

    const rowsHtml = ROWS.map((item) => {
      const on = this._row === item.id;
      return `<button type="button" class="pc-row" data-act="row" data-val="${item.id}" aria-pressed="${on ? 'true' : 'false'}">
        <span class="pc-num">${item.id}</span>
        <span class="pc-row-txt">
          <span class="pc-row-title">${esc(item.title)}</span>
          <span class="pc-row-note">${esc(item.note)}</span>
        </span>
      </button>`;
    }).join('');

    host.innerHTML = `<div class="pc-bar">
        <div class="pc-grp" role="group" aria-label="Microscope power" data-narr="power-btn">
          <button type="button" class="pc-pill" data-act="power" data-val="low" aria-pressed="${this._power === 'low' ? 'true' : 'false'}">Low 10×</button>
          <button type="button" class="pc-pill" data-act="power" data-val="high" aria-pressed="${this._power === 'high' ? 'true' : 'false'}">High 40×</button>
        </div>
        <div class="pc-grp" role="group" aria-label="Leaf surface" data-narr="surface-btn">
          <button type="button" class="pc-pill" data-act="surface" data-val="lower" aria-pressed="${this._surface === 'lower' ? 'true' : 'false'}">Lower</button>
          <button type="button" class="pc-pill" data-act="surface" data-val="upper" aria-pressed="${this._surface === 'upper' ? 'true' : 'false'}">Upper</button>
        </div>
        <button type="button" class="pc-pill" data-act="mount" aria-pressed="${this._mount === 'permanent' ? 'true' : 'false'}">${this._mount === 'fresh' ? 'Mount: Fresh' : 'Mount: Permanent'}</button>
      </div>
      <div class="pc-main">
        <section class="pc-stage" aria-label="Side-by-side monocot and dicot circular views">
          <div class="pc-scopes">
            ${peelCircleHtml('monocot', 'Peel A · Monocot', 'peel-a', this._surface, this._zoomScale, this._row, this._mount, this._ringPulse)}
            ${peelCircleHtml('dicot', 'Peel B · Dicot', 'peel-b', this._surface, this._zoomScale, this._row, this._mount, this._ringPulse)}
          </div>
          <p class="pc-status">${esc(powerTxt)} · ${esc(surfTxt)} · ${esc(mountTxt)}</p>
        </section>
        <div class="pc-rows" role="group" aria-label="Five comparison rows" data-narr="grid-rows">${rowsHtml}</div>
      </div>`;
  }

  testState() {
    return {
      stepIndex: this._activeStep,
      power: this._power,
      surface: this._surface,
      mount: this._mount,
      row: this._row,
      zoomScale: Number(this._zoomScale.toFixed(2)),
      stomataMonocot: 5,
      stomataDicot: this._surface === 'upper' ? 1 : 5,
    };
  }

  destroy() {
    this._cancelAnims();
    super.destroy();
  }
}
