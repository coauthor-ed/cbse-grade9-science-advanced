/**
 * SeaUnderLoadScene - Quill-look SVG scene for L03 blk-l03-s04 (electrical conductivity, 3 beats).
 *
 * Renders 4x6 = 24 fixed '+' cations + 24 free delocalised electrons (consistent across L03).
 *
 * Focus IDs (data-narr): sea-random, battery, drift-flow, fixed-cations.
 *  - b0: 24 free electrons wander randomly with balanced velocity ticks (zero net current).
 *  - b1: Animates on land: battery (- left, + right) connects smoothly, drift-flow arrows appear,
 *        and steady - to + left-to-right drift starts immediately. Inline Disconnect / Connect toggle.
 *  - b2: Steady - to + drift continues while fixed-cations pulses softly confirming zero ion migration.
 */
import { SvgScene, fill, stroke, shade } from 'simulations/base/kit/SimSvg.js';
import { clamp01, mulberry32 } from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { na } from 'simulations/base/kit/SimNarration.js';
import { BOND_CSS, depthFieldSvg, cushionDiscSvg } from '../shared/BondingAtoms.js';
import { METAL_CSS, latticeLayout } from '../shared/MetalLattice.js';
import { QUILL_HOST_CSS, focusGroup, wireNarrationFocus } from '../shared/QuillHost.js';

const MAP3 = [
  { idx: 0, dwellMs: null },
  { idx: 1, dwellMs: null },
  { idx: 2, dwellMs: null },
];

const TAU = Math.PI * 2;
const f1 = (v) => (Number.isFinite(v) ? v : 0).toFixed(1);
const easeOut = (u) => 1 - Math.pow(1 - clamp01(u), 3);

function buildSeeds(count = 24, seed = 4219) {
  const rand = mulberry32(seed);
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push({
      u0: rand(),
      v0: rand(),
      spd: 0.78 + rand() * 0.72,
      ang: rand() * TAU,
      // Balanced velocity-tick angles for b0 random wander (alternating left/right/up/down)
      tickAng: (i % 8) * (TAU / 8) + 0.25,
    });
  }
  return out;
}

const SEA_SEEDS = buildSeeds(24, 4219);

export class SeaUnderLoadScene extends SvgScene {
  static CONTINUOUS = true; // continuous electron sea wander and steady electric drift
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = { 3: MAP3 };
  static CONTROLS = [];
  static WIDTH = 600;
  static HEIGHT = 424;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 296;
  static ARIA_LABEL = 'Four by six metal lattice of 24 fixed positive cations and 24 free delocalised electrons under an electrical field.';

  async setup() {
    this._connected = false;
    this._pulseCations = false;
    this._driftLevel = 0;
    this._seaPhase = 0.2;
    this._seaFrame = 0;
    this._lastNow = 0;
    this._trans = null; // { kind, dur, elapsed, fromDrift, toDrift }
    this._transBusy = false;
    this._narrCss = wireNarrationFocus(this, [
      'sea-random', 'battery', 'drift-flow', 'fixed-cations',
    ]);

    await super.setup();

    this._bar = document.createElement('div');
    this._bar.className = 'sul-bar';
    this.root.appendChild(this._bar);
    this._onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-act]') : null;
      if (!btn || btn.disabled) return;
      if (btn.dataset.act === 'toggle-field') this._toggleField();
    };
    this.root?.addEventListener('click', this._onClick);

    this._syncButton();
    this._renderLiveFrame();
    this._startSeaLoop();
  }

  destroy() {
    this._stopSeaLoop();
    this.root?.removeEventListener('click', this._onClick);
    super.destroy();
  }

  busy() {
    return !!this._transBusy;
  }

  stageHeight(st) {
    return st.portrait ? 210 : 332;
  }

  enter(idx) {
    const s = Math.max(0, Math.min(2, idx | 0));
    if (s === 0) {
      this._connected = false;
      this._pulseCations = false;
      this._driftLevel = 0;
      this._startTrans({ kind: 'idle', dur: 0.4, fromDrift: 0, toDrift: 0 });
    } else if (s === 1) {
      this._connected = true;
      this._pulseCations = false;
      this._driftLevel = 1;
      this._startTrans({ kind: 'connect', dur: 0.85, fromDrift: 0, toDrift: 1 });
    } else {
      this._connected = true;
      this._pulseCations = true;
      this._driftLevel = 1;
      this._startTrans({ kind: 'cations', dur: 0.85, fromDrift: 1, toDrift: 1 });
    }
    this._syncButton();
  }

  _startTrans(spec) {
    if (reducedMotion() || spec.dur <= 0) {
      this._trans = null;
      this._transBusy = false;
      return;
    }
    this._trans = { ...spec, elapsed: 0 };
    this._transBusy = true;
  }

  _toggleField() {
    const next = !this._connected;
    this._connected = next;
    this._driftLevel = next ? 1 : 0;
    this._startTrans({
      kind: next ? 'connect' : 'disconnect',
      dur: 0.72,
      fromDrift: next ? 0 : 1,
      toDrift: next ? 1 : 0,
    });
    this._syncButton();
    this.repaint();
  }

  _syncButton() {
    if (!this._bar) return;
    const isP = !!this.sv?.portrait;
    this._bar.classList.toggle('sul-bar--p', isP);
    const lbl = this._connected ? 'Disconnect battery' : 'Connect battery';
    const cls = this._connected ? 'sul-btn' : 'sul-btn sul-btn--primary';
    this._bar.innerHTML = `<button type="button" class="${cls}" data-act="toggle-field">${lbl}</button>`;
  }

  _startSeaLoop() {
    if (reducedMotion() || typeof requestAnimationFrame !== 'function') return;
    if (this._seaFrame) return;
    this._lastNow = 0;
    const tick = (now) => {
      this._seaFrame = 0;
      if (!this.root || !this.sv) return;
      if (!this._lastNow) this._lastNow = now;
      const dt = Math.min(0.05, Math.max(0.004, (now - this._lastNow) / 1000));
      this._lastNow = now;
      this._seaPhase += dt;

      if (this._trans) {
        this._trans.elapsed += dt;
        if (this._trans.elapsed >= this._trans.dur) {
          this._trans = null;
          this._transBusy = false;
          this.requestUiUpdate?.();
        }
      }

      this._renderLiveFrame();
      this._seaFrame = requestAnimationFrame(tick);
    };
    this._seaFrame = requestAnimationFrame(tick);
  }

  _stopSeaLoop() {
    if (this._seaFrame) cancelAnimationFrame(this._seaFrame);
    this._seaFrame = 0;
  }

  _curDrift() {
    const tr = this._trans;
    if (tr && tr.fromDrift != null && tr.toDrift != null) {
      const u = easeOut(tr.elapsed / Math.max(0.01, tr.dur));
      return tr.fromDrift + (tr.toDrift - tr.fromDrift) * u;
    }
    return this._driftLevel;
  }

  geo(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const header = { x: P ? 8 : 14, y: P ? 4 : 6, w: W - (P ? 16 : 28), h: P ? 28 : 36 };
    const cationR = P ? 9.5 : 15;
    const slabX = P ? 40 : 74;
    const slabW = W - slabX * 2;
    const slabY = P ? 63 : 96;
    const slabH = P ? 100 : 172;
    const layout = latticeLayout(slabX, slabY, slabW, slabH, {
      rows: 4, cols: 6, padX: P ? 18 : 26, padY: P ? 14 : 20, cationR,
    });
    return { P, W, H, header, layout, cationR };
  }

  _headerSvg(g) {
    const h = g.header;
    const midY = h.y + h.h / 2;
    const fs = 16;
    let label = '';
    let accent = 'var(--sim-stroke)';
    let bg = 'var(--sim-bg-surface)';

    if (!this._connected) {
      label = g.P ? 'Random wander · 0 current' : 'No battery · random electron wander (0 net current)';
    } else if (this.stepIndex >= 2) {
      label = g.P ? 'Current flows · + ions fixed' : 'Electric current flows · positive ions stay fixed';
      accent = 'var(--sim-electron)';
      bg = 'color-mix(in oklab, var(--sim-electron) 14%, var(--sim-bg-surface))';
    } else {
      label = g.P ? 'Battery on · e\u207b drift (-\u2192+)' : 'Battery connected · steady electron drift (- to +)';
      accent = 'var(--sim-accent)';
      bg = 'color-mix(in oklab, var(--sim-accent) 14%, var(--sim-bg-surface))';
    }

    return `<rect x="${f1(h.x)}" y="${f1(h.y + 3)}" width="${f1(h.w)}" height="${f1(h.h)}" rx="12" ${fill(shade(accent, 58), 'opacity:0.45')}/>`
      + `<rect x="${f1(h.x)}" y="${f1(h.y)}" width="${f1(h.w)}" height="${f1(h.h)}" rx="12" ${fill(bg, `stroke:${accent};stroke-width:2.2`)}/>`
      + `<text x="${f1(h.x + h.w / 2)}" y="${f1(midY + 1)}" text-anchor="middle" dominant-baseline="central" `
      + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${fs}px;fill:var(--sim-label)">${label}</text>`;
  }

  _slabShellSvg(box) {
    const slabFill = 'color-mix(in oklab, var(--sim-bg-surface) 80%, var(--sim-electron))';
    const slabRim = 'color-mix(in oklab, var(--sim-stroke) 85%, var(--sim-label))';
    const slabLip = shade('var(--sim-stroke)', 56);
    return `<rect x="${f1(box.x)}" y="${f1(box.y + 4.5)}" width="${f1(box.w)}" height="${f1(box.h)}" rx="14" ${fill(slabLip, 'opacity:0.6')}/>`
      + `<rect x="${f1(box.x)}" y="${f1(box.y)}" width="${f1(box.w)}" height="${f1(box.h)}" rx="14" ${fill(slabFill, `stroke:${slabRim};stroke-width:2.4`)}/>`;
  }

  _batterySvg(g, connectProg) {
    const box = g.layout.box;
    const cy = box.y + box.h / 2;
    const pad = g.P ? 19 : 28;
    const leftX = box.x - pad;
    const rightX = box.x + box.w + pad;
    const topY = box.y - (g.P ? 14.5 : 24);
    const midX = box.x + box.w / 2;
    const on = connectProg > 0.15;
    const wireCol = on ? 'var(--sim-accent)' : 'var(--sim-stroke)';
    const dash = on ? '' : 'stroke-dasharray:6 5;opacity:0.65';
    const gap = (1 - clamp01(connectProg)) * 14;
    const bHalfH = g.P ? 10 : 14;
    const capHalfH = g.P ? 5 : 7;
    const termR = g.P ? 11 : 14;
    const termFs = g.P ? 16 : 19;
    const parts = [];

    // Left & right leads closing smoothly onto terminals
    parts.push(
      `<path d="M${f1(box.x - gap)} ${f1(cy)} L${f1(leftX)} ${f1(cy)} L${f1(leftX)} ${f1(topY)} L${f1(midX - 28)} ${f1(topY)}" ${stroke(wireCol, 3.2, dash)}/>`
      + `<path d="M${f1(midX + 28)} ${f1(topY)} L${f1(rightX)} ${f1(topY)} L${f1(rightX)} ${f1(cy)} L${f1(box.x + box.w + gap)} ${f1(cy)}" ${stroke(wireCol, 3.2, dash)}/>`
    );

    // Battery body
    parts.push(
      `<rect x="${f1(midX - 28)}" y="${f1(topY - bHalfH)}" width="56" height="${f1(bHalfH * 2)}" rx="7" ${fill('var(--sim-bg-surface)', `stroke:${wireCol};stroke-width:2.4`)}/>`
      + `<rect x="${f1(midX + 28)}" y="${f1(topY - capHalfH)}" width="6" height="${f1(capHalfH * 2)}" rx="2" ${fill(on ? 'var(--sim-series-6)' : 'var(--sim-stroke)')}/>`
      + `<text x="${f1(midX - 13)}" y="${f1(topY + 1)}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${termFs}px;fill:var(--sim-electron)">-</text>`
      + `<text x="${f1(midX + 13)}" y="${f1(topY + 1)}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${termFs}px;fill:var(--sim-series-6)">+</text>`
    );

    // (-) left and (+) right terminal discs
    const op = on ? 1 : 0.55;
    parts.push(
      `<g style="opacity:${op}">`
      + cushionDiscSvg(leftX, cy, termR, 'var(--sim-electron)', { lift: 2, rimW: 2 })
      + `<text x="${f1(leftX)}" y="${f1(cy + 0.5)}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${termFs}px;fill:var(--sim-bg-surface)">-</text>`
      + cushionDiscSvg(rightX, cy, termR, 'var(--sim-series-6)', { lift: 2, rimW: 2 })
      + `<text x="${f1(rightX)}" y="${f1(cy + 0.5)}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${termFs}px;fill:var(--sim-bg-surface)">+</text>`
      + `</g>`
    );

    return focusGroup('battery', parts.join(''));
  }

  _driftFlowSvg(g, driftProg, phase) {
    if (driftProg <= 0.05) return `<g${na('drift-flow')}></g>`;
    const box = g.layout.box;
    const midX = box.x + box.w / 2;
    const arrowY = box.y + box.h + (g.P ? 11 : 18);
    const x0 = box.x + 18;
    const x1 = box.x + box.w - 18;
    const span = x1 - x0;
    const op = clamp01(driftProg).toFixed(2);
    const fs = 16;
    const lbl = this.stepIndex >= 2
      ? (g.P ? 'Current (e\u207b drift)' : 'Electric current: electron drift (- to +)')
      : (g.P ? 'Drift: - to +' : 'Steady electron drift (- to +)');

    // Animated streaming chevrons along the drift line
    const chevs = [];
    const nChev = 4;
    for (let i = 0; i < nChev; i++) {
      const frac = ((i / nChev) + phase * 0.35) % 1;
      const cx = x0 + frac * span;
      chevs.push(`<path d="M${f1(cx - 6)} ${f1(arrowY - 5)} L${f1(cx + 2)} ${f1(arrowY)} L${f1(cx - 6)} ${f1(arrowY + 5)}" ${stroke('var(--sim-electron)', 2.8)}/>`);
    }

    const inner = `<g style="opacity:${op}">`
      + `<line x1="${f1(x0)}" y1="${f1(arrowY)}" x2="${f1(x1)}" y2="${f1(arrowY)}" ${stroke('var(--sim-electron)', 3.2)}/>`
      + `<path d="M${f1(x1 - 10)} ${f1(arrowY - 6)} L${f1(x1 + 2)} ${f1(arrowY)} L${f1(x1 - 10)} ${f1(arrowY + 6)}" ${stroke('var(--sim-electron)', 3.2)}/>`
      + chevs.join('')
      + `<text x="${f1(midX)}" y="${f1(arrowY + (g.P ? 18 : 20))}" text-anchor="middle" style="font-family:var(--sim-font);font-weight:800;font-size:${fs}px;fill:var(--sim-label)">${lbl}</text>`
      + `</g>`;
    return focusGroup('drift-flow', inner);
  }

  paint(st) {
    this._syncButton();
    const g = this.geo(st);
    const parts = [];
    parts.push(depthFieldSvg(g.W, g.H, { pad: 5, rx: 16 }));
    parts.push(this._headerSvg(g));
    parts.push(this._slabShellSvg(g.layout.box));

    // Fixed 4x6 = 24 '+' cations (zero migration)
    const cationParts = [];
    const signSize = g.P ? 16 : Math.max(15, Math.round(g.cationR * 1.15));
    for (const cat of g.layout.cations) {
      if (this._pulseCations && this._connected) {
        cationParts.push(
          `<circle cx="${f1(cat.x)}" cy="${f1(cat.y)}" r="${f1(g.cationR + (g.P ? 3.0 : 4.5))}" `
          + `class="ba-pulse" ${stroke('var(--sim-good)', 2.2, 'stroke-dasharray:4 4;opacity:0.85')}/>`
        );
      }
      cationParts.push(cushionDiscSvg(cat.x, cat.y, g.cationR, 'var(--sim-series-8)', { lift: 2, rimW: 2 }));
      cationParts.push(
        `<text x="${f1(cat.x)}" y="${f1(cat.y + 0.5)}" text-anchor="middle" dominant-baseline="central" `
        + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${signSize}px;fill:var(--sim-bg-surface)">+</text>`
      );
    }
    parts.push(focusGroup('fixed-cations', cationParts.join('')));

    // Empty anchors for focus-lint and live-layer coordination
    parts.push(`<g${na('sea-random')}></g>`);
    parts.push(`<g${na('battery')}></g>`);
    parts.push(`<g${na('drift-flow')}></g>`);

    return { svg: parts.join(''), over: '', head: '' };
  }

  animate() {
    this._renderLiveFrame();
  }

  _renderLiveFrame() {
    if (!this.sv) return;
    const st = this.sv;
    const g = this.geo(st);
    const lv = this.live;
    if (!lv) return;

    const phase = this._seaPhase;
    lv.begin(phase);
    try {
      this._drawFieldLive(lv, g, phase);
    } finally {
      lv.end();
    }
  }

  _drawFieldLive(lv, g, phase) {
    const drift = this._curDrift();
    const box = g.layout.box;
    const pad = 10;
    const innerW = Math.max(24, box.w - pad * 2);
    const innerH = Math.max(24, box.h - pad * 2);
    const dotR = g.P ? 4.2 : 5.2;

    // Live battery leads & terminals (animate connecting smoothly)
    const batGrp = lv.shape('field-battery', 'g', { html: this._batterySvg(g, drift) });
    lv.attrs(batGrp, { opacity: '1' });

    // Live drift-flow arrows & streaming chevrons
    const driftGrp = lv.shape('field-drift', 'g', { html: this._driftFlowSvg(g, drift, phase) });
    lv.attrs(driftGrp, { opacity: '1' });

    // Live 24 free electrons (sea-random)
    const seaGrp = lv.shape('field-sea', 'g');
    lv.attrs(seaGrp, { 'data-narr': 'sea-random' });

    const vecParts = [];
    for (let i = 0; i < SEA_SEEDS.length; i++) {
      const s = SEA_SEEDS[i];
      const tEff = phase * s.spd;
      const wanderX = Math.cos(s.ang + tEff * 1.9) * 14;
      const wanderY = Math.sin(s.ang * 1.3 + tEff * 2.1) * 11;
      const rawX = s.u0 * innerW + wanderX + drift * phase * 62;
      const wx = ((rawX % innerW) + innerW) % innerW;
      const rawY = s.v0 * innerH + wanderY;
      const wy = ((rawY % innerH) + innerH) % innerH;
      const ex = box.x + pad + wx;
      const ey = box.y + pad + wy;

      const dot = lv.shape(`fe-${i}`, 'circle', { parent: seaGrp });
      lv.attrs(dot, { cx: f1(ex), cy: f1(ey), r: f1(dotR) });
      lv.css(dot, {
        fill: 'var(--sim-electron)',
        stroke: shade('var(--sim-electron)', 48),
        'stroke-width': '1.6',
      });

      // On unconnected beat (drift < 0.25), show balanced random velocity arrows on 8 electrons
      if (drift < 0.25 && i < 8) {
        const ang = s.tickAng + Math.sin(phase * 1.6 + i) * 0.35;
        const x1 = ex + Math.cos(ang) * (dotR + 2);
        const y1 = ey + Math.sin(ang) * (dotR + 2);
        const x2 = ex + Math.cos(ang) * (dotR + 13);
        const y2 = ey + Math.sin(ang) * (dotR + 13);
        const ax1 = x2 - Math.cos(ang - 0.55) * 5;
        const ay1 = y2 - Math.sin(ang - 0.55) * 5;
        const ax2 = x2 - Math.cos(ang + 0.55) * 5;
        const ay2 = y2 - Math.sin(ang + 0.55) * 5;
        vecParts.push(
          `<path d="M${f1(x1)} ${f1(y1)} L${f1(x2)} ${f1(y2)} M${f1(ax1)} ${f1(ay1)} L${f1(x2)} ${f1(y2)} L${f1(ax2)} ${f1(ay2)}" `
          + `${stroke('var(--sim-annot)', 2.1, 'opacity:0.82')}/>`
        );
      } else if (drift >= 0.25 && i % 3 === 0) {
        // Subtle rightward drift tail when connected
        const tx = ex - 10 * drift;
        vecParts.push(`<line x1="${f1(tx)}" y1="${f1(ey)}" x2="${f1(ex - dotR)}" y2="${f1(ey)}" ${stroke('var(--sim-electron)', 2.2, `opacity:${(0.55 * drift).toFixed(2)}`)}/>`);
      }
    }
    const vecGrp = lv.shape('field-vecs', 'g', { html: vecParts.join('') });
    lv.attrs(vecGrp, { opacity: '1' });
  }

  testState() {
    return {
      step: this.stepIndex,
      cations: 24,
      electrons: 24,
      connected: this._connected,
      drift: Number(this._curDrift().toFixed(2)),
      ionShift: 0,
      seaPhase: Number(this._seaPhase.toFixed(3)),
      transitioning: this._transBusy,
    };
  }

  css() {
    return BOND_CSS + METAL_CSS + QUILL_HOST_CSS + (this._narrCss || '') + `
.sul-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-2, 8px);
  padding: 4px var(--sim-space-1, 4px) 2px;
}
.sul-btn {
  min-height: 44px;
  min-width: 150px;
  padding: 0 18px;
  border-radius: 999px;
  border: 2.5px solid var(--sim-stroke);
  background: var(--sim-bg-surface);
  color: var(--sim-label);
  font: 800 15px/1 var(--sim-font);
  box-shadow: 0 3px 0 var(--sim-stroke);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.sul-btn--primary {
  border-color: var(--sim-accent);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-surface));
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
}
.sul-btn:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.sul-bar--p .sul-btn {
  font-size: 16px;
}
`;
  }
}
