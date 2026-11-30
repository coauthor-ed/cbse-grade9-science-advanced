/**
 * SeaHeatScene - Quill-look SVG scene for L03 blk-l03-s05 (thermal conductivity, 3 beats).
 *
 * Renders 4x6 = 24 fixed '+' cations + 24 free delocalised electrons (consistent across L03).
 *
 * Focus IDs (data-narr): cool-lattice, flame, fast-electrons, vibrating-cations.
 *  - b0: Cool uniform lattice, burner unlit at left.
 *  - b1: Animates on land: flame ignites at left; left-side fast-electrons speed up with warm trails
 *        while left-side vibrating-cations oscillate faster in place. Inline Cool rod / Heat left end toggle.
 *  - b2: Animates on land: warm glow and fast electrons sweep left-to-right across all 6 columns
 *        as ion vibration propagates right; compact badge "2 carriers: fast e⁻ + vibrating ions".
 */
import { SvgScene, fill, stroke, shade } from 'simulations/base/kit/SimSvg.js';
import { clamp01, mulberry32 } from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { na } from 'simulations/base/kit/SimNarration.js';
import { BOND_CSS, depthFieldSvg, cushionDiscSvg } from '../shared/BondingAtoms.js';
import { METAL_CSS, latticeLayout, flameHeatSvg } from '../shared/MetalLattice.js';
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
    });
  }
  return out;
}

const SEA_SEEDS = buildSeeds(24, 4219);

export class SeaHeatScene extends SvgScene {
  static CONTINUOUS = true; // continuous thermal electron motion and ion vibration
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = { 3: MAP3 };
  static CONTROLS = [];
  static WIDTH = 600;
  static HEIGHT = 424;
  static PORTRAIT_WIDTH = 380;
  static PORTRAIT_HEIGHT = 296;
  static ARIA_LABEL = 'Four by six metal lattice of 24 fixed positive cations and 24 free delocalised electrons conducting heat from a flame at the left end.';

  async setup() {
    this._heated = false;
    this._heatScope = 'none'; // 'none' | 'left' | 'full'
    this._heatFront = 0;
    this._seaPhase = 0.2;
    this._seaFrame = 0;
    this._lastNow = 0;
    this._trans = null; // { kind, dur, elapsed, fromFront, toFront }
    this._transBusy = false;
    this._narrCss = wireNarrationFocus(this, [
      'cool-lattice', 'flame', 'fast-electrons', 'vibrating-cations',
    ]);

    await super.setup();

    this._bar = document.createElement('div');
    this._bar.className = 'shs-bar';
    this.root.appendChild(this._bar);
    this._onClick = (e) => {
      const btn = e.target instanceof Element ? e.target.closest('[data-act]') : null;
      if (!btn || btn.disabled) return;
      if (btn.dataset.act === 'toggle-heat') this._toggleHeat();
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
      this._heated = false;
      this._heatScope = 'none';
      this._heatFront = 0;
      this._startTrans({ kind: 'cool', dur: 0.4, fromFront: 0, toFront: 0 });
    } else if (s === 1) {
      this._heated = true;
      this._heatScope = 'left';
      this._heatFront = 0.46;
      this._startTrans({ kind: 'ignite', dur: 0.85, fromFront: 0.05, toFront: 0.46 });
    } else {
      this._heated = true;
      this._heatScope = 'full';
      this._heatFront = 1.0;
      this._startTrans({ kind: 'spread', dur: 0.95, fromFront: 0.40, toFront: 1.0 });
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

  _toggleHeat() {
    const next = !this._heated;
    this._heated = next;
    if (next) {
      const targetFull = this.stepIndex >= 2;
      this._heatScope = targetFull ? 'full' : 'left';
      this._heatFront = targetFull ? 1.0 : 0.46;
      this._startTrans({
        kind: targetFull ? 'spread' : 'ignite',
        dur: 0.85,
        fromFront: 0.05,
        toFront: this._heatFront,
      });
    } else {
      const prev = this._heatFront;
      this._heatScope = 'none';
      this._heatFront = 0;
      this._startTrans({ kind: 'cool', dur: 0.65, fromFront: prev, toFront: 0 });
    }
    this._syncButton();
    this.repaint();
  }

  _syncButton() {
    if (!this._bar) return;
    const isP = !!this.sv?.portrait;
    this._bar.classList.toggle('shs-bar--p', isP);
    const lbl = this._heated ? 'Cool rod' : 'Heat left end';
    const cls = this._heated ? 'shs-btn' : 'shs-btn shs-btn--primary';
    this._bar.innerHTML = `<button type="button" class="${cls}" data-act="toggle-heat">${lbl}</button>`;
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

  _curHeatFront() {
    const tr = this._trans;
    if (tr && tr.fromFront != null && tr.toFront != null) {
      const u = easeOut(tr.elapsed / Math.max(0.01, tr.dur));
      return tr.fromFront + (tr.toFront - tr.fromFront) * u;
    }
    return this._heatFront;
  }

  geo(st) {
    const P = st.portrait;
    const W = st.W;
    const H = st.H;
    const header = { x: P ? 8 : 14, y: P ? 4 : 6, w: W - (P ? 16 : 28), h: P ? 28 : 38 };
    const cationR = P ? 10.5 : 15;
    const slabX = P ? 22 : 44;
    const slabW = W - slabX * 2;
    const slabY = P ? 41 : 56;
    const slabH = P ? 114 : 174;
    const layout = latticeLayout(slabX, slabY, slabW, slabH, {
      rows: 4, cols: 6, padX: P ? 18 : 28, padY: P ? 15 : 20, cationR,
    });
    const burner = {
      x: layout.box.x + (P ? 42 : 64),
      y: layout.box.y + layout.box.h + (P ? 31 : 48),
    };
    return { P, W, H, header, layout, cationR, burner };
  }

  _headerSvg(g) {
    const h = g.header;
    const midY = h.y + h.h / 2;
    const fs = g.P ? 16 : 18;
    let label = '';
    let accent = 'var(--sim-stroke)';
    let bg = 'var(--sim-bg-surface)';

    if (!this._heated) {
      label = g.P ? 'Room temp · cool lattice' : 'Room temperature · cool uniform metal lattice';
    } else if (this._heatScope === 'left') {
      label = g.P ? 'Left heated · faster e\u207b + ions' : 'Left end heated · fast e\u207b & vibrating ions';
      accent = 'var(--sim-flame)';
      bg = 'color-mix(in oklab, var(--sim-flame) 14%, var(--sim-bg-surface))';
    } else {
      label = g.P ? 'Heat spreads left to right' : 'Heat spreads across all 6 columns';
      accent = 'var(--sim-flame)';
      bg = 'color-mix(in oklab, var(--sim-flame) 16%, var(--sim-bg-surface))';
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

  _burnerBaseSvg(g) {
    const b = g.burner;
    const fs = g.P ? 16 : 18;
    const badgeX = b.x + (g.P ? 28 : 42);
    const badgeY = b.y + 4;
    let extra = '';
    if (this._heated && this._heatScope === 'full') {
      const pillW = g.P ? 228 : 376;
      const pillX = g.layout.box.x + g.layout.box.w - pillW;
      const pillY = g.layout.box.y + g.layout.box.h + (g.P ? 12 : 50);
      const pillH = g.P ? 28 : 34;
      const txt = g.P ? '2 carriers: e\u207b + ions' : '2 carriers: fast e\u207b + vibrating ions';
      extra = `<rect x="${f1(pillX)}" y="${f1(pillY + 2.5)}" width="${f1(pillW)}" height="${f1(pillH)}" rx="15" ${fill(shade('var(--sim-flame)', 55), 'opacity:0.45')}/>`
        + `<rect x="${f1(pillX)}" y="${f1(pillY)}" width="${f1(pillW)}" height="${f1(pillH)}" rx="15" ${fill('color-mix(in oklab, var(--sim-flame) 16%, var(--sim-bg-surface))', 'stroke:var(--sim-flame);stroke-width:2')}/>`
        + `<text x="${f1(pillX + pillW / 2)}" y="${f1(pillY + pillH / 2 + 1)}" text-anchor="middle" dominant-baseline="central" style="font-family:var(--sim-font);font-weight:800;font-size:${fs}px;fill:var(--sim-label)">${txt}</text>`;
    } else if (!this._heated) {
      extra = `<text x="${f1(badgeX)}" y="${f1(badgeY)}" dominant-baseline="central" style="font-family:var(--sim-font);font-weight:700;font-size:${fs}px;fill:var(--sim-label-muted)">Burner off</text>`;
    }
    // Unlit burner stand (flame itself renders on live layer when heated)
    const stand = `<rect x="${f1(b.x - 16)}" y="${f1(b.y)}" width="32" height="11" rx="4" ${fill('var(--sim-wire)', `stroke:${shade('var(--sim-wire)', 52)};stroke-width:2`)}/>`
      + `<rect x="${f1(b.x - 8)}" y="${f1(b.y - 6)}" width="16" height="7" rx="3" ${fill('color-mix(in oklab, var(--sim-wire) 70%, var(--sim-bg-surface))', `stroke:${shade('var(--sim-wire)', 52)};stroke-width:1.6`)}/>`;
    return (this._heated ? '' : focusGroup('flame', stand)) + extra;
  }

  paint(st) {
    this._syncButton();
    const g = this.geo(st);
    const parts = [];
    parts.push(depthFieldSvg(g.W, g.H, { pad: 5, rx: 16 }));
    parts.push(this._headerSvg(g));

    // cool-lattice wraps the slab; vibrating-cations, fast-electrons & flame animate live
    parts.push(focusGroup('cool-lattice', this._slabShellSvg(g.layout.box)));
    parts.push(this._burnerBaseSvg(g));
    parts.push(`<g${na('vibrating-cations')}></g>`);
    parts.push(`<g${na('fast-electrons')}></g>`);
    if (this._heated) parts.push(`<g${na('flame')}></g>`);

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
      this._drawHeatLive(lv, g, phase);
    } finally {
      lv.end();
    }
  }

  _drawHeatLive(lv, g, phase) {
    const front = this._curHeatFront();
    const box = g.layout.box;
    const pad = 10;
    const innerW = Math.max(24, box.w - pad * 2);
    const innerH = Math.max(24, box.h - pad * 2);
    const dotR = g.P ? 4.4 : 5.2;
    const signSize = g.P ? 16 : Math.max(18, Math.round(g.cationR * 1.15));

    // 1. Thermal glow wash sweeping left-to-right across the slab
    if (front > 0.03) {
      const warmW = Math.max(24, (box.w - 4) * clamp01(front));
      const hotW = Math.max(18, (box.w - 4) * clamp01(front * 0.62));
      const wash = `<rect x="${f1(box.x + 2)}" y="${f1(box.y + 2)}" width="${f1(warmW)}" height="${f1(box.h - 4)}" rx="11" ${fill('color-mix(in oklab, var(--sim-gold) 18%, transparent)')}/>`
        + `<rect x="${f1(box.x + 2)}" y="${f1(box.y + 2)}" width="${f1(hotW)}" height="${f1(box.h - 4)}" rx="11" ${fill('color-mix(in oklab, var(--sim-flame) 22%, transparent)')}/>`;
      lv.shape('heat-wash', 'g', { html: wash });
    }

    // 2. Live 24 cations oscillating in place (home positions strictly fixed; zero migration)
    const ionParts = [];
    for (const cat of g.layout.cations) {
      const colFrac = cat.col / 5; // 0 (left) .. 1 (right)
      const localHeat = front > 0.02 ? clamp01((front - colFrac * 0.72) / 0.34) : 0;
      const amp = localHeat * (g.P ? 2.8 : 4.2);
      const seedAng = (cat.r * 7 + cat.col * 13) * 1.1;
      const ox = amp > 0.05 ? Math.sin(phase * 15 + seedAng) * amp : 0;
      const oy = amp > 0.05 ? Math.cos(phase * 17 + seedAng * 1.3) * amp * 0.78 : 0;
      const cx = cat.x + ox;
      const cy = cat.y + oy;

      if (localHeat > 0.2) {
        ionParts.push(
          `<circle cx="${f1(cat.x)}" cy="${f1(cat.y)}" r="${f1(g.cationR + 4.2)}" `
          + `${stroke('var(--sim-flame)', 2.1, `stroke-dasharray:4 4;opacity:${(0.35 + localHeat * 0.55).toFixed(2)}`)}/>`
        );
      }
      ionParts.push(cushionDiscSvg(cx, cy, g.cationR, 'var(--sim-series-8)', { lift: 2, rimW: 2 }));
      ionParts.push(
        `<text x="${f1(cx)}" y="${f1(cy + 0.5)}" text-anchor="middle" dominant-baseline="central" `
        + `style="font-family:var(--sim-font-display,var(--sim-font));font-weight:800;font-size:${signSize}px;fill:var(--sim-bg-surface)">+</text>`
      );
    }
    const ionGrp = lv.shape('heat-ions', 'g', { html: ionParts.join('') });
    lv.attrs(ionGrp, { 'data-narr': 'vibrating-cations' });

    // 3. Live 24 free electrons (fast gold + speed trails inside heated zone, cool cyan outside)
    const seaGrp = lv.shape('heat-sea', 'g');
    lv.attrs(seaGrp, { 'data-narr': 'fast-electrons' });
    const trailParts = [];

    for (let i = 0; i < SEA_SEEDS.length; i++) {
      const s = SEA_SEEDS[i];
      const inHot = front > 0.04 && (s.u0 <= front + 0.08);
      const boost = inHot ? (1 + front * 1.85) : 1;
      const tEff = phase * s.spd * boost;
      const wanderX = Math.cos(s.ang + tEff * 2.1) * (inHot ? 22 : 12);
      const wanderY = Math.sin(s.ang * 1.3 + tEff * 2.3) * (inHot ? 16 : 10);
      const thermalPush = inHot && this._heatScope === 'full' ? phase * 26 : 0;
      const rawX = s.u0 * innerW + wanderX + thermalPush;
      const wx = ((rawX % innerW) + innerW) % innerW;
      const rawY = s.v0 * innerH + wanderY;
      const wy = ((rawY % innerH) + innerH) % innerH;
      const ex = box.x + pad + wx;
      const ey = box.y + pad + wy;
      const isHotHere = front > 0.05 && (wx / innerW <= front + 0.06);

      const dot = lv.shape(`he-${i}`, 'circle', { parent: seaGrp });
      lv.attrs(dot, { cx: f1(ex), cy: f1(ey), r: f1(isHotHere ? dotR + 0.6 : dotR) });
      const col = isHotHere ? 'var(--sim-gold)' : 'var(--sim-electron)';
      lv.css(dot, {
        fill: col,
        stroke: shade(col, 48),
        'stroke-width': '1.6',
      });

      if (isHotHere) {
        const vx = -Math.sin(s.ang + tEff * 2.1);
        const vy = Math.cos(s.ang * 1.3 + tEff * 2.3);
        const vLen = Math.max(0.2, Math.hypot(vx, vy));
        const tx = ex - (vx / vLen) * 11;
        const ty = ey - (vy / vLen) * 11;
        trailParts.push(`<line x1="${f1(tx)}" y1="${f1(ty)}" x2="${f1(ex)}" y2="${f1(ey)}" ${stroke('var(--sim-flame)', 2.2, 'opacity:0.68')}/>`);
      }
    }
    lv.shape('heat-trails', 'g', { html: trailParts.join('') });

    // 4. Live swaying burner flame when heated
    if (front > 0.04) {
      const flm = flameHeatSvg(g.burner.x, g.burner.y, {
        intensity: clamp01(front * 2.2),
        phase,
        scale: g.P ? 0.65 : 0.94,
        narr: 'flame',
      });
      lv.shape('heat-flame', 'g', { html: flm });
    }
  }

  testState() {
    return {
      step: this.stepIndex,
      cations: 24,
      electrons: 24,
      heated: this._heated,
      heatScope: this._heatScope,
      heatFront: Number(this._curHeatFront().toFixed(2)),
      ionShift: 0,
      seaPhase: Number(this._seaPhase.toFixed(3)),
      transitioning: this._transBusy,
    };
  }

  css() {
    return BOND_CSS + METAL_CSS + QUILL_HOST_CSS + (this._narrCss || '') + `
.shs-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--sim-space-2, 8px);
  padding: 4px var(--sim-space-1, 4px) 2px;
}
.shs-btn {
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
.shs-btn--primary {
  border-color: var(--sim-accent);
  background: var(--sim-accent);
  color: var(--sim-ink-on-accent, var(--sim-bg-surface));
  box-shadow: 0 3px 0 color-mix(in oklab, var(--sim-accent) 55%, black);
}
.shs-btn:focus-visible {
  outline: 3px solid var(--sim-accent);
  outline-offset: 2px;
}
.shs-bar--p .shs-btn {
  font-size: 16px;
}
`;
  }
}
