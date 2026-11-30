/**
 * GravityProfileScene - L07 blk-l07-s04 "One Graph, Both Branches" (SvgScene).
 * Full g vs r profile from Earth's centre outward: linear climb inside Earth
 * (0..6400 km), peak g = 9.8 m/s² at the surface, and 1/r² fall outside
 * (6400..12800 km). Three animated beats (pure rAF elapsed time, <= 1.4 s,
 * settling cleanly at rest), WORLDS + worldValues() for breakIt, and Focus IDs
 * matching blk-l07-s04.md.
 */
import { SvgScene, chip, fill, stroke, panelSvg, tone, shade } from 'simulations/base/kit/SimSvg.js';
import { chartFrame } from 'simulations/base/kit/SimChart.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { clamp } from 'simulations/base/kit/SimLook.js';
import { esc } from 'simulations/base/SimUi.js';

const R_KM = 6400;
const G_SURF = 9.8;
const R_MAX = 12800;
const R_HALF = 3200;
const R_TWIN = 9051;
const XT = [0, 3200, 6400, 9600, 12800];
const YT = [0, 2.45, 4.9, 7.35, 9.8];
const BEAT_REST_R = [R_KM, R_HALF, R_TWIN];
const OUT_SAMPLES = 64;

const easeInOut = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);
const easeOut = (u) => 1 - Math.pow(1 - u, 3);

function gAt(r) {
  return r <= R_KM ? (G_SURF * r) / R_KM : G_SURF * (R_KM / r) ** 2;
}

function fmtG(g) {
  const n = Math.round(g * 100) / 100;
  return n === 0 ? '0' : String(n);
}

function regionLabel(r) {
  if (r < R_KM) return 'Inside Earth';
  if (r === R_KM) return 'At surface';
  return 'Outside Earth';
}

function regionTone(r) {
  if (r < R_KM) return 2;
  if (r === R_KM) return 'accent';
  return 1;
}

export class GravityProfileScene extends SvgScene {
  static WIDTH = 550;
  static HEIGHT = 370;
  static PORTRAIT_WIDTH = 348;
  static PORTRAIT_HEIGHT = 380;
  static SETTING = 'none';
  static CONTINUOUS = false;
  static CONTROLS = [];
  static BEAT_STEP_MAP = [
    [{ idx: 0, dwellMs: null }],
    [{ idx: 1, dwellMs: null }],
    [{ idx: 2, dwellMs: null }],
  ];
  static WORLDS = {
    inside_half: { label: { en: 'Inside (3200)' }, params: { rKm: 3200 } },
    surface_peak: { label: { en: 'Surface peak' }, params: { rKm: 6400 } },
    outside_twin: { label: { en: 'Outside twin' }, params: { rKm: 9051 } },
    centre_zero: { label: { en: 'Centre (0)' }, params: { rKm: 0 } },
  };
  static ARIA_LABEL =
    'Graph of gravitational acceleration g (m/s²) against distance r from Earth centre (0 to 12800 km): linear climb inside Earth to 9.8 m/s² at 6400 km, then 1/r² curve outside. Drag the probe point along the curve or use Left and Right arrow keys.';

  _r = R_KM;
  _moved = false;
  _found = false;
  _fromSurface = true;
  _showTwin = false;
  _curveProg = 1;
  _twinProg = 0;
  _peakScale = 1;
  _anim = null;
  _animHandle = 0;
  _keyHandler = null;

  async setup() {
    this._keyHandler = (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      if (this.setR(this._r + dir * 100, true)) {
        e.preventDefault();
        this.repaint();
      }
    };
    await super.setup();
    this.root?.addEventListener('keydown', this._keyHandler);
  }

  destroy() {
    this._stopAnim();
    if (this.root && this._keyHandler) {
      this.root.removeEventListener('keydown', this._keyHandler);
    }
    super.destroy();
  }

  css() {
    return `
.svs { padding: 10px 12px; background: var(--sim-bg-surface); }
.sim-dom-root--portrait .svs { padding: 8px 8px; }
.gp-card {
  position: absolute;
  padding: 8px 10px;
  border-radius: var(--sim-radius-md);
  background: var(--sim-bg-surface);
  border: calc(2.5px * var(--look-rim, 1)) solid var(--sim-series-1);
  box-shadow: 0 calc(4px * var(--look-lip, 1)) 0 color-mix(in oklab, var(--sim-series-1) 45%, var(--sim-bg-deep));
  display: flex;
  flex-direction: column;
  gap: 6px;
  pointer-events: auto;
  box-sizing: border-box;
  color: var(--sim-label);
}
.gp-card__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 5px;
  white-space: nowrap;
}
.gp-card__k {
  font-size: 15px;
  font-weight: 800;
  color: var(--sim-label-muted);
}
.gp-card__v {
  font-family: var(--sim-font-display, var(--sim-font));
  font-size: 16px;
  font-weight: 800;
  color: var(--sim-label);
  font-variant-numeric: tabular-nums;
}
.gp-card__v--g {
  color: var(--sim-series-1-ink, var(--sim-series-1));
}
.gp-card__pill {
  display: flex;
  justify-content: center;
  padding-top: 2px;
}
.gp-card__pill .sv-chip--static {
  font-size: 14px;
  padding: 2px 8px;
  white-space: nowrap;
}
.gp-card--port {
  padding: 7px 10px;
  gap: 5px;
}
.gp-card--port .gp-card__pair {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}
.gp-card--port .gp-card__k { font-size: 15px; }
.gp-card--port .gp-card__v { font-size: 16px; }
.gp-card--port .gp-card__pill {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding-top: 0;
}
.gp-card--port .gp-card__pill .sv-chip--static { font-size: 15px; padding: 2px 8px; }
.gp-card__hint {
  font-size: 15px;
  font-weight: 700;
  color: var(--sim-label-muted);
  white-space: nowrap;
}
.gp-surf-chip {
  font-size: 15px;
  padding: 2px 8px;
}
.sim-dom-root--portrait .gp-surf-chip {
  font-size: 15px;
  padding: 2px 8px;
}
`;
  }

  stageHeight(st) {
    return st.portrait ? 360 : 350;
  }

  zones(st) {
    if (st.portrait) {
      return {
        chart: { x: 0, y: 0, w: st.W, h: 270 },
        card: { x: 0, y: 278, w: st.W },
      };
    }
    return {
      chart: { x: 0, y: 0, w: st.W - 156, h: st.H },
      card: { x: st.W - 148, y: 10, w: 148 },
    };
  }

  fig(st) {
    const rect = this.zones(st).chart;
    const port = st.portrait;
    const base = chartFrame({
      rect,
      rightPad: port ? 16 : 18,
      x: { min: 0, max: R_MAX, ticks: XT, label: 'r from centre (km)', fmt: (v) => String(v) },
      y: { min: 0, max: G_SURF, ticks: YT, label: 'g (m/s\u00b2)', fmt: (v) => String(v) },
    });
    // Adjust plot margins so SVG labels stay crisp and clear of edges.
    const left = port ? 58 : 64;
    const bottom = port ? 52 : 56;
    const top = port ? 18 : 22;
    const right = port ? 10 : 16;
    const plot = {
      x: rect.x + left,
      y: rect.y + top,
      w: Math.max(120, rect.w - left - right),
      h: Math.max(120, rect.h - top - bottom),
    };
    return {
      ...base,
      plot,
      px: (v) => plot.x + (v / R_MAX) * plot.w,
      py: (v) => plot.y + plot.h - (v / G_SURF) * plot.h,
      vx: (x) => ((x - plot.x) / plot.w) * R_MAX,
      vy: (y) => ((plot.y + plot.h - y) / plot.h) * G_SURF,
    };
  }

  enter(idx) {
    this._stopAnim();
    this._moved = false;
    this._found = false;
    this._fromSurface = idx === 0;
    const restR = BEAT_REST_R[idx] ?? R_KM;

    if (reducedMotion() || typeof requestAnimationFrame !== 'function') {
      this._r = restR;
      this._showTwin = idx >= 2;
      this._curveProg = 1;
      this._twinProg = idx >= 2 ? 1 : 0;
      this._peakScale = 1;
      return;
    }

    if (idx === 0) {
      this._r = R_KM;
      this._showTwin = false;
      this._curveProg = 0;
      this._twinProg = 0;
      this._peakScale = 0.25;
      this._startAnim({ kind: 'trace', durMs: 1200, restR: R_KM });
    } else if (idx === 1) {
      this._r = 0;
      this._showTwin = false;
      this._curveProg = 1;
      this._twinProg = 0;
      this._peakScale = 1;
      this._startAnim({ kind: 'inside', durMs: 1200, restR: R_HALF });
    } else {
      this._r = R_KM;
      this._showTwin = true;
      this._curveProg = 1;
      this._twinProg = 0;
      this._peakScale = 1;
      this._startAnim({ kind: 'outside', durMs: 1400, restR: R_TWIN });
    }
  }

  _startAnim(cfg) {
    this._stopAnim();
    this._anim = { ...cfg, t0: null };
    const tick = (ts) => {
      this._animHandle = 0;
      const an = this._anim;
      if (!an || !this.sv) return;
      if (an.t0 === null) an.t0 = ts;
      const frac = clamp((ts - an.t0) / an.durMs, 0, 1);

      if (an.kind === 'trace') {
        this._curveProg = easeOut(clamp(frac / 0.85, 0, 1));
        this._peakScale = 0.25 + 0.75 * easeOut(clamp((frac - 0.74) / 0.26, 0, 1));
        this._r = R_KM;
      } else if (an.kind === 'inside') {
        if (frac < 0.55) {
          this._r = Math.round(R_KM * easeInOut(frac / 0.55));
        } else {
          const u = easeInOut((frac - 0.55) / 0.45);
          this._r = Math.round(R_KM + (R_HALF - R_KM) * u);
        }
      } else if (an.kind === 'outside') {
        const moveU = easeInOut(clamp(frac / 0.64, 0, 1));
        this._r = Math.round(R_KM + (R_TWIN - R_KM) * moveU);
        this._twinProg = easeOut(clamp((frac - 0.62) / 0.38, 0, 1));
      }

      this._patchLiveFrame();

      if (frac < 1) {
        this._animHandle = requestAnimationFrame(tick);
      } else {
        this._anim = null;
        this._r = an.restR;
        this._curveProg = 1;
        this._peakScale = 1;
        this._twinProg = an.kind === 'outside' ? 1 : 0;
        this.repaint();
        this.requestUiUpdate?.();
      }
    };
    this._animHandle = requestAnimationFrame(tick);
  }

  _stopAnim() {
    if (this._animHandle && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this._animHandle);
    }
    this._animHandle = 0;
    this._anim = null;
  }

  busy() {
    return this._animHandle !== 0;
  }

  applyWorldParams(rest, id) {
    if (!rest || typeof rest.rKm !== 'number') return;
    this._stopAnim();
    this._r = clamp(Math.round(rest.rKm), 0, R_MAX);
    this._curveProg = 1;
    this._peakScale = 1;
    const g = gAt(this._r);
    this._showTwin = id === 'outside_twin' || (g > 0 && g < G_SURF);
    this._twinProg = this._showTwin ? 1 : 0;
    this._fromSurface = id === 'surface_peak';
    this._found = false;
    this._moved = false;
    this.repaint();
    this.requestUiUpdate?.();
  }

  worldValues() {
    return { ...super.worldValues(), rKm: Math.round(this._r) };
  }

  twinAt(r = this._r) {
    if (!this._showTwin) return null;
    const g = gAt(r);
    if (r === R_KM || g <= 0 || g >= G_SURF) return null;
    const rTwin = r < R_KM ? R_KM * Math.sqrt(G_SURF / g) : (g * R_KM) / G_SURF;
    if (rTwin > R_MAX + 1) return null;
    return { branch: r < R_KM ? 'outside' : 'inside', r: Math.round(rTwin) };
  }

  setR(v, userDrag = false) {
    const r = clamp(Math.round(v), 0, R_MAX);
    if (userDrag) {
      this._stopAnim();
      this._curveProg = 1;
      this._peakScale = 1;
    }
    if (r === this._r && !userDrag) return false;
    this._r = r;
    if (userDrag) {
      this._moved = true;
      const g = gAt(r);
      if ((this.stepIndex ?? 0) >= 2 || this._fromSurface || this.currentWorld() === 'outside_twin') {
        if (g > 0 && g < G_SURF) {
          this._showTwin = true;
          this._twinProg = 1;
        }
      }
      if (!this._found && this._fromSurface && r >= 8900 && r <= 9200) {
        this._found = true;
        if (this.sv) {
          const f = this.fig(this.sv);
          this.celebrate(f.px(r), f.py(g));
        } else {
          this.celebrate();
        }
      }
      this.requestUiUpdate?.();
    }
    return true;
  }

  pointerDown(p) {
    const f = this.fig(this.sv);
    const inPlot =
      p.x >= f.plot.x - 14 &&
      p.x <= f.plot.x + f.plot.w + 14 &&
      p.y >= f.plot.y - 14 &&
      p.y <= f.plot.y + f.plot.h + 14;
    const gx = f.px(this._r);
    const gy = f.py(gAt(this._r));
    if (!inPlot && Math.hypot(p.x - gx, p.y - gy) >= 36) return false;
    this.setR(f.vx(p.x), true);
    this.repaint();
    return true;
  }

  pointerMove(p) {
    return this.setR(this.fig(this.sv).vx(p.x), true);
  }

  _patchLiveFrame() {
    if (!this.sv) return;
    const st = this.sv;
    const f = this.fig(st);
    const svg = st.wrap.querySelector('.sv-main');
    if (!svg) return;

    const inPath = svg.querySelector('#gp-in-path');
    const outPath = svg.querySelector('#gp-out-path');
    const inSh = svg.querySelector('#gp-in-sh');
    const outSh = svg.querySelector('#gp-out-sh');
    if (inPath && outPath) {
      const pIn = clamp(this._curveProg * 2, 0, 1);
      const pOut = clamp((this._curveProg - 0.5) * 2, 0, 1);
      const offIn = (1000 * (1 - pIn)).toFixed(1);
      const offOut = (1000 * (1 - pOut)).toFixed(1);
      inPath.setAttribute('stroke-dashoffset', offIn);
      outPath.setAttribute('stroke-dashoffset', offOut);
      if (inSh) inSh.setAttribute('stroke-dashoffset', offIn);
      if (outSh) outSh.setAttribute('stroke-dashoffset', offOut);
    }

    const peakG = svg.querySelector('#gp-peak');
    if (peakG) {
      const px = f.px(R_KM);
      const py = f.py(G_SURF);
      peakG.setAttribute(
        'transform',
        `translate(${px.toFixed(1)} ${py.toFixed(1)}) scale(${this._peakScale.toFixed(3)}) translate(${(-px).toFixed(1)} ${(-py).toFixed(1)})`
      );
    }

    const g = gAt(this._r);
    const gx = f.px(this._r);
    const gy = f.py(g);
    const gripG = svg.querySelector('#gp-grip');
    if (gripG) {
      gripG.setAttribute('transform', `translate(${gx.toFixed(1)} ${gy.toFixed(1)})`);
      gripG.setAttribute('aria-valuenow', String(this._r));
    }

    const twinLine = svg.querySelector('#gp-twin-seg');
    const twinDot = svg.querySelector('#gp-twin-dot');
    const tw = this.twinAt(this._r);
    if (twinLine && twinDot) {
      if (tw && this._twinProg > 0.01) {
        const tx = f.px(tw.r);
        const curX = gx + (tx - gx) * this._twinProg;
        twinLine.setAttribute('x1', gx.toFixed(1));
        twinLine.setAttribute('y1', gy.toFixed(1));
        twinLine.setAttribute('x2', curX.toFixed(1));
        twinLine.setAttribute('y2', gy.toFixed(1));
        twinLine.style.opacity = '0.85';
        twinDot.setAttribute('cx', tx.toFixed(1));
        twinDot.setAttribute('cy', gy.toFixed(1));
        twinDot.style.opacity = clamp((this._twinProg - 0.65) / 0.35, 0, 1).toFixed(2);
      } else {
        twinLine.style.opacity = '0';
        twinDot.style.opacity = '0';
      }
    }

    const rEl = st.wrap.querySelector('#gp-read-r');
    const gEl = st.wrap.querySelector('#gp-read-g');
    const regEl = st.wrap.querySelector('#gp-read-reg');
    if (rEl) rEl.textContent = `${this._r} km`;
    if (gEl) gEl.textContent = `${fmtG(g)} m/s\u00b2`;
    if (regEl) regEl.textContent = regionLabel(this._r);
  }

  _axesMarkup(f, port) {
    const p = f.plot;
    const r = f.rect;
    const tickFs = port ? 15 : 15;
    const titleFs = port ? 15.5 : 16;
    let svg = panelSvg(r, 14);

    for (const v of YT) {
      const y = f.py(v);
      svg += `<rect x="${p.x}" y="${(y - 1).toFixed(1)}" width="${p.w.toFixed(1)}" height="2" ${fill('var(--sim-stroke)', 'opacity:0.32')}/>`;
      svg += `<text x="${(p.x - 6).toFixed(1)}" y="${(y + tickFs * 0.35).toFixed(1)}" text-anchor="end" style="fill:var(--sim-label);font-size:${tickFs}px;font-weight:700">${esc(String(v))}</text>`;
    }

    for (const v of XT) {
      const x = f.px(v);
      svg += `<rect x="${(x - 1).toFixed(1)}" y="${p.y}" width="2" height="${p.h.toFixed(1)}" ${fill('var(--sim-stroke)', 'opacity:0.24')}/>`;
      const anchor = v === 0 ? 'start' : v === R_MAX ? 'end' : 'middle';
      const tx = v === 0 ? x : v === R_MAX ? Math.min(x + 4, r.x + r.w - 4) : v === 9600 && port ? x - 4 : x;
      svg += `<text x="${tx.toFixed(1)}" y="${(p.y + p.h + tickFs + 6).toFixed(1)}" text-anchor="${anchor}" style="fill:var(--sim-label);font-size:${tickFs}px;font-weight:700">${esc(String(v))}</text>`;
    }

    // Crisp baseline and y-axis spine
    svg += `<rect x="${p.x - 2}" y="${(p.y + p.h - 2).toFixed(1)}" width="${(p.w + 4).toFixed(1)}" height="4" rx="2" ${fill('var(--sim-label)')}/>`;
    svg += `<rect x="${p.x - 2}" y="${p.y}" width="3.5" height="${p.h.toFixed(1)}" rx="1.75" ${fill('var(--sim-label)', 'opacity:0.75')}/>`;

    // Axis titles (D06: g (m/s²) with superscript ²)
    svg += `<text x="${(p.x + p.w / 2).toFixed(1)}" y="${(r.y + r.h - (port ? 6 : 8)).toFixed(1)}" text-anchor="middle" style="fill:var(--sim-label);font-size:${titleFs}px;font-weight:800">r from centre (km)</text>`;
    svg += `<text transform="translate(${(r.x + (port ? 15 : 18)).toFixed(1)} ${(p.y + p.h / 2).toFixed(1)}) rotate(-90)" text-anchor="middle" style="fill:var(--sim-label);font-size:${titleFs}px;font-weight:800">g (m/s\u00b2)</text>`;
    return svg;
  }

  paint(st) {
    const port = st.portrait;
    const f = this.fig(st);
    const A = this.zones(st);
    const g = gAt(this._r);
    const stepIdx = this.stepIndex ?? 0;

    let svg = this._axesMarkup(f, port);

    // Shaded inside-Earth band (0..6400 km)
    const surfX = f.px(R_KM);
    const surfY = f.py(G_SURF);
    const bandOp = stepIdx === 1 ? '0.22' : '0.13';
    svg += `<rect data-narr="inside-band" x="${f.plot.x.toFixed(1)}" y="${f.plot.y.toFixed(1)}" width="${(surfX - f.plot.x).toFixed(1)}" height="${f.plot.h.toFixed(1)}" ${fill(tone(2), `opacity:${bandOp}`)}/>`;

    // Vertical surface reference line at r = 6400 km
    svg += `<line x1="${surfX.toFixed(1)}" y1="${f.plot.y.toFixed(1)}" x2="${surfX.toFixed(1)}" y2="${(f.plot.y + f.plot.h).toFixed(1)}" style="fill:none;stroke:var(--sim-label-muted);stroke-width:2;stroke-dasharray:5 5;opacity:0.65"/>`;

    // Curve paths (inside linear climb + outside 1/r² decay)
    const inD = `M${f.px(0).toFixed(1)} ${f.py(0).toFixed(1)}L${surfX.toFixed(1)} ${surfY.toFixed(1)}`;
    let outD = '';
    for (let i = 0; i <= OUT_SAMPLES; i++) {
      const rv = R_KM + (i / OUT_SAMPLES) * (R_MAX - R_KM);
      outD += `${i === 0 ? 'M' : 'L'}${f.px(rv).toFixed(1)} ${f.py(gAt(rv)).toFixed(1)}`;
    }
    const pIn = clamp(this._curveProg * 2, 0, 1);
    const pOut = clamp((this._curveProg - 0.5) * 2, 0, 1);
    const offIn = (1000 * (1 - pIn)).toFixed(1);
    const offOut = (1000 * (1 - pOut)).toFixed(1);
    const wIn = stepIdx === 1 ? 6 : 5;
    const wOut = stepIdx === 2 ? 6 : 5;

    svg += `<g data-narr="curve">`
      + `<path id="gp-in-sh" d="${inD}" transform="translate(0 2.5)" pathLength="1000" stroke-dasharray="1000" stroke-dashoffset="${offIn}" ${stroke(shade(tone(2), 60), wIn, 'opacity:0.45')}/>`
      + `<path id="gp-in-path" d="${inD}" pathLength="1000" stroke-dasharray="1000" stroke-dashoffset="${offIn}" ${stroke(tone(2), wIn)}/>`
      + `<path id="gp-out-sh" d="${outD}" transform="translate(0 2.5)" pathLength="1000" stroke-dasharray="1000" stroke-dashoffset="${offOut}" ${stroke(shade(tone(1), 60), wOut, 'opacity:0.45')}/>`
      + `<path id="gp-out-path" data-narr="outside-curve" d="${outD}" pathLength="1000" stroke-dasharray="1000" stroke-dashoffset="${offOut}" ${stroke(tone(1), wOut)}/>`
      + `</g>`;

    // Surface peak marker (always tagged for Focus cue surface-peak)
    svg += `<g id="gp-peak" data-narr="surface-peak" transform="translate(${surfX.toFixed(1)} ${surfY.toFixed(1)}) scale(${this._peakScale.toFixed(3)}) translate(${(-surfX).toFixed(1)} ${(-surfY).toFixed(1)})">`
      + `<circle cx="${surfX.toFixed(1)}" cy="${surfY.toFixed(1)}" r="10" ${fill('var(--sim-accent)', 'opacity:0.22')}/>`
      + `<circle cx="${surfX.toFixed(1)}" cy="${surfY.toFixed(1)}" r="5.5" ${fill('var(--sim-accent)', 'stroke:var(--sim-bg-surface);stroke-width:2.5')}/>`
      + `</g>`;

    // Horizontal twin line + hollow twin dot (Beat 2 / outside_twin / active twin)
    const gx = f.px(this._r);
    const gy = f.py(g);
    const tw = this.twinAt(this._r);
    const showTwinNow = !!(tw && this._twinProg > 0.01);
    const tx = tw ? f.px(tw.r) : surfX;
    const curX = showTwinNow ? gx + (tx - gx) * this._twinProg : gx;
    const dotOp = showTwinNow ? clamp((this._twinProg - 0.65) / 0.35, 0, 1).toFixed(2) : '0';

    svg += `<g data-narr="twin-line">`
      + `<line id="gp-twin-seg" x1="${gx.toFixed(1)}" y1="${gy.toFixed(1)}" x2="${curX.toFixed(1)}" y2="${gy.toFixed(1)}" style="fill:none;stroke:var(--sim-accent);stroke-width:3;stroke-dasharray:7 6;opacity:${showTwinNow ? '0.85' : '0'}"/>`
      + `<circle id="gp-twin-dot" cx="${tx.toFixed(1)}" cy="${gy.toFixed(1)}" r="7.5" ${fill('var(--sim-bg-surface)', `stroke:var(--sim-accent);stroke-width:3.5;opacity:${dotOp}`)}/>`
      + `</g>`;

    // Draggable grip marker
    const gripTone = this._r < R_KM ? tone(2) : this._r === R_KM ? 'var(--sim-accent)' : tone(1);
    const halo = !this._moved && !this._anim;
    svg += `<g id="gp-grip" class="sv-drag" data-region="grip" role="slider" tabindex="0" transform="translate(${gx.toFixed(1)} ${gy.toFixed(1)})" aria-label="Probe at r = ${this._r} km, g = ${fmtG(g)} m/s²" aria-valuemin="0" aria-valuemax="${R_MAX}" aria-valuenow="${this._r}">`
      + (halo ? `<circle cx="0" cy="0" r="18" class="sv-breathe" ${fill(gripTone, 'opacity:0.22')}/>` : '')
      + `<circle cx="0" cy="0" r="11" ${fill('var(--sim-bg-surface)', `stroke:${gripTone};stroke-width:4`)}/>`
      + `<circle cx="0" cy="0" r="4.5" ${fill(gripTone)}/>`
      + `</g>`;

    // Crisp "Surface" chip clear of the peak dot (placed right of peak line, slightly lower)
    const chipX = surfX + (port ? 44 : 46);
    const chipY = f.plot.y + (port ? 18 : 20);
    let over = chip('Surface', chipX, chipY, { tone: 'plain', cls: 'gp-surf-chip' });

    // Clean readout card (no "r =" wrap; D06 m/s²)
    const regPill = chip(regionLabel(this._r), 0, 0, { tone: regionTone(this._r), static: true });
    if (port) {
      over += `<div class="gp-card gp-card--port" data-narr="read-card" style="left:${A.card.x}px;top:${A.card.y}px;width:${A.card.w}px">`
        + `<div class="gp-card__pair">`
        + `<div class="gp-card__row"><span class="gp-card__k">r:</span><span id="gp-read-r" class="gp-card__v">${esc(`${this._r} km`)}</span></div>`
        + `<div class="gp-card__row"><span class="gp-card__k">g:</span><span id="gp-read-g" class="gp-card__v gp-card__v--g">${esc(`${fmtG(g)} m/s\u00b2`)}</span></div>`
        + `</div>`
        + `<div class="gp-card__pill"><span id="gp-read-reg">${regPill}</span><span class="gp-card__hint">Drag along curve</span></div>`
        + `</div>`;
    } else {
      over += `<div class="gp-card" data-narr="read-card" style="left:${A.card.x}px;top:${A.card.y}px;width:${A.card.w}px">`
        + `<div class="gp-card__row"><span class="gp-card__k">r</span><span id="gp-read-r" class="gp-card__v">${esc(`${this._r} km`)}</span></div>`
        + `<div class="gp-card__row"><span class="gp-card__k">g</span><span id="gp-read-g" class="gp-card__v gp-card__v--g">${esc(`${fmtG(g)} m/s\u00b2`)}</span></div>`
        + `<div class="gp-card__pill"><span id="gp-read-reg">${regPill}</span></div>`
        + `</div>`;
    }

    return { svg, over };
  }

  testState() {
    const f = this.fig(this.sv);
    const g = gAt(this._r);
    const tw = this.twinAt(this._r);
    return {
      step: this.stepIndex,
      r: this._r,
      rKm: this._r,
      g: Math.round(g * 100) / 100,
      region: regionLabel(this._r),
      line: this._showTwin,
      twin: tw ? tw.branch : '',
      twinR: tw ? tw.r : null,
      world: this.currentWorld(),
      grip: { x: f.px(this._r), y: f.py(g) },
    };
  }
}
