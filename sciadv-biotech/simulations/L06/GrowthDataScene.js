// GrowthDataScene.js - L06 blk-l06-s06 (3 beats): real 8-point fermenter growth dataset.
// B0: animates plotting all 8 counts on a Linear y-axis (0-140).
// B1: 4 tappable phase chips (Lag 0-2h, Log 2-8h, Stationary 8-12h, Decline 12-14h)
//     snap onto shaded intervals + highlights the 6-8 h steep jump (60 -> 120).
// B2: smoothly morphs y-axis Linear -> Log (10, 30, 100, 150) so 2-8 h forms a straight rising line.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, inkOn, rr, font,
  clamp01, lerp, inOutSine, outBack,
} from 'simulations/base/kit/SimLook.js';
import { bioPalette, cushionBody, cushionDisc, focusGlow } from '../shared/index.js';

const W = 680;
const H = 480;

const MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

// Exact 8 counts (every 2 hours)
const DATA = [
  [0, 10], [2, 12], [4, 25], [6, 60],
  [8, 120], [10, 125], [12, 123], [14, 90],
];

const PHASES = [
  { id: 'lag',        label: 'Lag 0\u20132h',        short: 'Lag',        from: 0,  to: 2,  toneKey: 's4' },
  { id: 'log',        label: 'Log 2\u20138h',        short: 'Log',        from: 2,  to: 8,  toneKey: 's3' },
  { id: 'stationary', label: 'Stationary 8\u201312h', short: 'Stationary', from: 8,  to: 12, toneKey: 's2' },
  { id: 'decline',    label: 'Decline 12\u201314h',  short: 'Decline',    from: 12, to: 14, toneKey: 's6' },
];

// Plot geometry (680 x 480 design space, all text >= 24 design px for >= 12 px at 390)
const PLOT = { x: 112, y: 74, w: 542, h: 282 };
const X_MIN = 0;
const X_MAX = 14;
const LIN_MAX = 165;
const LIN_TICKS = [0, 40, 80, 120];
const LOG_MIN = Math.log10(8);
const LOG_MAX = Math.log10(260);
const LOG_TICKS = [10, 30, 100, 150];

// Inline toggle buttons at top-right
const TOG_H = 44;
const TOG_Y = 14;
const TOG_LIN = { x: 432, y: TOG_Y, w: 116, h: TOG_H };
const TOG_LOG = { x: 554, y: TOG_Y, w: 100, h: TOG_H };

// Inline phase chip row at bottom (proportional widths so every label fits cleanly at 24px)
const CHIP_Y = 414;
const CHIP_H = 52;
const CHIP_RECTS = [
  { id: 'lag',        x: 14,  y: CHIP_Y, w: 132, h: CHIP_H },
  { id: 'log',        x: 154, y: CHIP_Y, w: 132, h: CHIP_H },
  { id: 'stationary', x: 294, y: CHIP_Y, w: 204, h: CHIP_H },
  { id: 'decline',    x: 506, y: CHIP_Y, w: 160, h: CHIP_H },
];

const pxOf = (hr) => PLOT.x + ((hr - X_MIN) / (X_MAX - X_MIN)) * PLOT.w;
const pyLin = (val) => PLOT.y + PLOT.h - (val / LIN_MAX) * PLOT.h;
const pyLog = (val) => PLOT.y + PLOT.h - ((Math.log10(Math.max(val, 8)) - LOG_MIN) / (LOG_MAX - LOG_MIN)) * PLOT.h;
const pyBlend = (val, morph) => lerp(pyLin(val), pyLog(val), morph);

function hitRect(p, r, pad = 6) {
  return p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;
}

export class GrowthDataScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Eight fermenter microbe counts plotted every two hours from 0 to 14 hours. Beat 0 plots all eight counts on a linear axis. Beat 1 snaps four tappable phase chips (Lag, Log, Stationary, Decline) onto shaded intervals and highlights the steep 6 to 8 hour jump from 60 to 120. Beat 2 smoothly morphs the y-axis from Linear to Log so the 2 to 8 hour doubling stretch becomes a straight rising line.';
  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._axisMode = 'linear';   // 'linear' | 'log'
    this._morphFrom = 0;
    this._morphTo = 0;
    this._morphVal = 0;
    this._morphT = 1;
    this._morphDur = 1.0;

    this._plotProg = 1;          // 0..1 curve reveal progress on B0
    this._phaseProg = 0;         // 0..1 phase snap animation on B1
    this._focusPhase = null;     // null = all 4 shown; or phase id when tapped solo
    this._tapPulseId = null;
    this._tapPulseT = 1;
    this._animT = 0;
    this._animDur = 2.0;
  }

  enter(stage) {
    this._focusPhase = null;
    this._tapPulseId = null;
    this._tapPulseT = 1;
    this._animT = 0;

    if (stage === 0) {
      this._axisMode = 'linear';
      this._morphFrom = 0;
      this._morphTo = 0;
      this._morphVal = 0;
      this._morphT = 1;
      this._plotProg = 0;
      this._phaseProg = 0;
      this._animDur = 2.0;
    } else if (stage === 1) {
      this._axisMode = 'linear';
      this._morphFrom = 0;
      this._morphTo = 0;
      this._morphVal = 0;
      this._morphT = 1;
      this._plotProg = 1;
      this._phaseProg = 0;
      this._animDur = 2.1;
    } else {
      // Beat 2: smoothly morph Linear (0) -> Log (1)
      this._axisMode = 'log';
      this._morphFrom = 0;
      this._morphTo = 1;
      this._morphVal = 0;
      this._morphT = 0;
      this._morphDur = 2.0;
      this._plotProg = 1;
      this._phaseProg = 1;
      this._animDur = 2.2;
    }
    this.animateFor(Math.round((this._animDur + 0.35) * 1000));
    this.requestUiUpdate?.();
  }

  _setAxis(mode, dur = 1.15) {
    const target = mode === 'log' ? 1 : 0;
    this._axisMode = mode === 'log' ? 'log' : 'linear';
    this._morphFrom = this._morphVal;
    this._morphTo = target;
    this._morphT = 0;
    this._morphDur = dur;
    this.animateFor(Math.round((dur + 0.25) * 1000));
    this.requestUiUpdate?.();
  }

  _replayBeat() {
    this.enter(this.stage);
  }

  update(dt) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + dt);
      if (this.stage === 0) {
        this._plotProg = clamp01(this._animT / this._animDur);
      } else if (this.stage === 1) {
        this._phaseProg = clamp01(this._animT / this._animDur);
      }
    }
    if (this._morphT < 1) {
      this._morphT = Math.min(1, this._morphT + dt / Math.max(0.05, this._morphDur));
      this._morphVal = lerp(this._morphFrom, this._morphTo, inOutSine(this._morphT));
    } else {
      this._morphVal = this._morphTo;
    }
    if (this._tapPulseT < 1) {
      this._tapPulseT = Math.min(1, this._tapPulseT + dt / 0.55);
    }
  }

  busy() {
    return this._animT < this._animDur || this._morphT < 1 || this._tapPulseT < 1;
  }

  getControlValue(id) {
    if (id === 'axis') return this._axisMode;
    return super.getControlValue(id);
  }

  onControlChange(id, value) {
    if (id === 'axis') {
      this._setAxis(value === 'log' ? 'log' : 'linear', 1.1);
    } else if (id === 'replay') {
      this._replayBeat();
    }
  }

  pointerDown(p) {
    if (hitRect(p, TOG_LIN, 4)) {
      if (this._axisMode !== 'linear') this._setAxis('linear', 1.0);
      return;
    }
    if (hitRect(p, TOG_LOG, 4)) {
      if (this._axisMode !== 'log') this._setAxis('log', 1.0);
      return;
    }
    // Tappable 4 phase chips
    for (const cr of CHIP_RECTS) {
      if (hitRect(p, cr, 4)) {
        this._focusPhase = this._focusPhase === cr.id ? null : cr.id;
        this._tapPulseId = cr.id;
        this._tapPulseT = 0;
        if (this.stage === 0) this._phaseProg = 1;
        this.animateFor(700);
        return;
      }
    }
    // Tapping a phase stretch inside the plot also selects/toggles it
    if (p.x >= PLOT.x && p.x <= PLOT.x + PLOT.w && p.y >= PLOT.y && p.y <= PLOT.y + PLOT.h) {
      const hr = X_MIN + ((p.x - PLOT.x) / PLOT.w) * (X_MAX - X_MIN);
      const hit = PHASES.find((ph) => hr >= ph.from && hr <= ph.to);
      if (hit) {
        this._focusPhase = this._focusPhase === hit.id ? null : hit.id;
        this._tapPulseId = hit.id;
        this._tapPulseT = 0;
        if (this.stage === 0) this._phaseProg = 1;
        this.animateFor(700);
      }
    }
  }

  narrParts() {
    const x6 = pxOf(6);
    const x8 = pxOf(8);
    const y60 = pyBlend(60, this._morphVal);
    const y120 = pyBlend(120, this._morphVal);
    const x2 = pxOf(2);
    const y12 = pyLog(12);
    const y120Log = pyLog(120);
    return {
      'data-curve': [PLOT.x + 6, PLOT.y + 12, PLOT.w - 14, PLOT.h - 20],
      'y-axis': [10, PLOT.y - 10, PLOT.x - 2, PLOT.h + 20],
      'phase-chips': [8, CHIP_Y - 6, W - 16, CHIP_H + 12],
      'steep-span': [x6 - 26, Math.min(y120, y60) - 22, (x8 - x6) + 126, Math.abs(y60 - y120) + 42],
      'axis-toggle': [TOG_LIN.x - 8, TOG_Y - 6, (TOG_LOG.x + TOG_LOG.w) - TOG_LIN.x + 16, TOG_H + 12],
      'log-line': [x2 - 18, y120Log - 18, (x8 - x2) + 36, (y12 - y120Log) + 36],
    };
  }

  testState() {
    return {
      stage: this.stage,
      axisMode: this._axisMode,
      morphVal: Math.round(this._morphVal * 100) / 100,
      points: DATA.length,
      focusPhase: this._focusPhase,
      plotProg: Math.round(this._plotProg * 100) / 100,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    const m = this._morphVal;

    // Quiet depth backdrop (deterministic, t: 0 -> zero resume leak)
    ctx.fillStyle = pal.day ? lighten(c.bgSurface, 0.25) : c.bgDeep;
    ctx.fillRect(0, 0, W, H);

    // Clean stage frame behind plot (no glossy top/bottom band across plot)
    rr(ctx, PLOT.x - 6, PLOT.y - 6, PLOT.w + 12, PLOT.h + 12, 14);
    ctx.fillStyle = pal.day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.35);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Top bar: concise mode badge left + inline Linear/Log toggle right
    this._drawTopBar(ctx, c, pal, m);

    // Shaded phase intervals (B1, B2, or if learner tapped a chip on B0)
    const showPhases = this.stage >= 1 || this._focusPhase !== null;
    if (showPhases) {
      this._drawPhaseBands(ctx, c, pal);
    }

    // Horizontal grid lines + y-axis ticks smoothly cross-fading Linear <-> Log
    this._drawAxes(ctx, c, pal, m);

    // Data curve + 8 data points
    this._drawCurveAndPoints(ctx, c, pal, m);

    // B1 steep jump callout (6-8 h: 60 -> 120)
    if (this.stage === 1 && m < 0.35) {
      const k = clamp01((this._phaseProg - 0.62) / 0.35);
      if (k > 0.01) this._drawSteepCallout(ctx, c, pal, m, k);
    }

    // B2 log-line highlight (straight rising 2-8 h stretch in log mode)
    if (m > 0.55) {
      const k = clamp01((m - 0.55) / 0.45);
      this._drawLogLineHighlight(ctx, c, pal, m, k);
    }

    // Bottom row: 4 tappable phase chips
    this._drawPhaseChips(ctx, c, pal);
  }

  _drawTopBar(ctx, c, pal, m) {
    // Left heading pill
    const headStr = m > 0.5 ? 'Log scale (2\u20138 h straight)' : 'Count vs time (0\u201314 h)';
    const badgeCol = m > 0.5 ? mix(c.s3, c.bgSurface, 0.72) : mix(c.s1, c.bgSurface, 0.78);
    cushionBody(ctx, 14, TOG_Y, 396, TOG_H, 12, badgeCol, { lw: 2.2, shade: 0.1 });
    ctx.font = font(c, 700, 25, true);
    ctx.fillStyle = inkOn(c, badgeCol);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(headStr, 28, TOG_Y + TOG_H / 2 + 1);

    // Inline toggle pills: Linear | Log (single toggle, high-contrast inkOn on darkened active fill)
    const drawTog = (rect, label, active, activeCol) => {
      const fillCol = active ? (pal.day ? darken(activeCol, 0.26) : activeCol) : (pal.day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.25));
      const lipCol = active ? darken(fillCol, 0.35) : darken(c.stroke, 0.2);
      // Solid lip
      ctx.fillStyle = lipCol;
      rr(ctx, rect.x, rect.y + 4, rect.w, rect.h, 12);
      ctx.fill();
      cushionBody(ctx, rect.x, rect.y, rect.w, rect.h, 12, fillCol, { lw: 2.2, shade: active ? 0.12 : 0.06, hi: !active });
      ctx.font = font(c, 800, 24, true);
      ctx.fillStyle = active ? inkOn(c, fillCol) : c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
    };
    drawTog(TOG_LIN, 'Linear', this._axisMode === 'linear', c.s1);
    drawTog(TOG_LOG, 'Log', this._axisMode === 'log', c.s3);
  }

  _drawPhaseBands(ctx, c, pal) {
    const pProg = this.stage === 1 ? this._phaseProg : 1;
    PHASES.forEach((ph, idx) => {
      const enterK = this.stage === 1 ? clamp01((pProg - idx * 0.16) / 0.22) : 1;
      if (enterK <= 0.01) return;
      const isFocused = this._focusPhase === null || this._focusPhase === ph.id;
      const col = c[ph.toneKey];
      const x0 = pxOf(ph.from);
      const x1 = pxOf(ph.to);
      const bandW = x1 - x0;
      const bandH = PLOT.h * outBack(enterK, 0.6);
      const topY = PLOT.y + PLOT.h - Math.min(PLOT.h, bandH);

      ctx.save();
      ctx.beginPath();
      ctx.rect(PLOT.x, PLOT.y, PLOT.w, PLOT.h);
      ctx.clip();

      const fillAlpha = isFocused ? (this._focusPhase === ph.id ? 0.26 : 0.15) : 0.04;
      ctx.fillStyle = alpha(col, fillAlpha);
      ctx.fillRect(x0, topY, bandW, PLOT.y + PLOT.h - topY);

      if (idx > 0) {
        ctx.strokeStyle = alpha(c.stroke, isFocused ? 0.45 : 0.18);
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(x0, PLOT.y);
        ctx.lineTo(x0, PLOT.y + PLOT.h);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Concise top band name inside wide bands when focused (high above 10-12 h data points)
      if (isFocused && enterK > 0.7 && (ph.id === 'log' || ph.id === 'stationary')) {
        ctx.font = font(c, 800, 24, true);
        ctx.fillStyle = pal.day ? darken(col, 0.38) : lighten(col, 0.32);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(ph.short, (x0 + x1) / 2, PLOT.y + 6);
      }
      ctx.restore();
    });
  }

  _drawAxes(ctx, c, pal, m) {
    ctx.save();
    // Grid + Linear Y ticks (fade out cleanly before Log ticks appear -> zero mid-motion overlap)
    if (m < 0.42) {
      const aLin = clamp01(1 - m / 0.40);
      ctx.globalAlpha = aLin;
      ctx.font = font(c, 700, 24);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (const v of LIN_TICKS) {
        const yy = pyLin(v);
        ctx.strokeStyle = alpha(c.stroke, 0.2);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(PLOT.x, yy);
        ctx.lineTo(PLOT.x + PLOT.w, yy);
        ctx.stroke();
        ctx.fillStyle = c.label;
        ctx.fillText(String(v), PLOT.x - 14, yy);
      }
    }
    // Grid + Log Y ticks (fade in cleanly after Linear ticks clear)
    if (m > 0.58) {
      ctx.globalAlpha = clamp01((m - 0.60) / 0.40);
      ctx.font = font(c, 700, 24);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (const v of LOG_TICKS) {
        const yy = pyLog(v);
        ctx.strokeStyle = alpha(c.s3, 0.25);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(PLOT.x, yy);
        ctx.lineTo(PLOT.x + PLOT.w, yy);
        ctx.stroke();
        ctx.fillStyle = pal.day ? darken(c.s3, 0.38) : lighten(c.s3, 0.3);
        ctx.fillText(String(v), PLOT.x - 14, yy);
      }
    }
    ctx.restore();

    // Axis spines
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(PLOT.x, PLOT.y);
    ctx.lineTo(PLOT.x, PLOT.y + PLOT.h);
    ctx.lineTo(PLOT.x + PLOT.w, PLOT.y + PLOT.h);
    ctx.stroke();

    // Rotated Y-axis label
    ctx.save();
    ctx.translate(30, PLOT.y + PLOT.h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = font(c, 800, 25, true);
    ctx.fillStyle = m > 0.5 ? (pal.day ? darken(c.s3, 0.35) : lighten(c.s3, 0.3)) : c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(m > 0.5 ? 'Log count' : 'Microbes', 0, 0);
    ctx.restore();

    // X-axis ticks (0..14 h)
    ctx.font = font(c, 700, 24);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let hr = 0; hr <= 14; hr += 2) {
      const xx = pxOf(hr);
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(xx, PLOT.y + PLOT.h);
      ctx.lineTo(xx, PLOT.y + PLOT.h + 7);
      ctx.stroke();
      ctx.fillText(hr === 14 ? '14 h' : String(hr), hr === 14 ? xx - 6 : xx, PLOT.y + PLOT.h + 11);
    }
  }

  _drawCurveAndPoints(ctx, c, pal, m) {
    const pts = DATA.map(([hr, val]) => ({ hr, val, x: pxOf(hr), y: pyBlend(val, m) }));
    const totalSegs = pts.length - 1;
    const drawU = this._plotProg * totalSegs;
    const curveCol = m > 0.5 ? c.s3 : c.s1;

    // Curve polyline (progressive on B0)
    if (drawU > 0.001) {
      ctx.save();
      ctx.strokeStyle = curveCol;
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      const fullSegs = Math.floor(drawU);
      const frac = drawU - fullSegs;
      for (let i = 1; i <= Math.min(fullSegs, totalSegs); i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      if (fullSegs < totalSegs && frac > 0) {
        const a = pts[fullSegs];
        const b = pts[fullSegs + 1];
        ctx.lineTo(lerp(a.x, b.x, frac), lerp(a.y, b.y, frac));
      }
      ctx.stroke();
      ctx.restore();
    }

    // Data points with cushion pop
    pts.forEach((pt, idx) => {
      const ptAppear = this.stage === 0
        ? clamp01((drawU - (idx - 0.35)) / 0.55)
        : 1;
      if (ptAppear <= 0.01) return;
      const r = 8.5 * outBack(ptAppear, 0.9);
      const inFocus = !this._focusPhase || PHASES.some((ph) => ph.id === this._focusPhase && pt.hr >= ph.from && pt.hr <= ph.to);
      ctx.save();
      ctx.globalAlpha = inFocus ? 1 : 0.32;
      cushionDisc(ctx, pt.x, pt.y, Math.max(2, r), curveCol, { lw: 2.6, rimCol: pal.day ? darken(curveCol, 0.45) : lighten(curveCol, 0.35) });
      ctx.restore();
    });
  }

  _drawSteepCallout(ctx, c, pal, m, k) {
    const x6 = pxOf(6);
    const y60 = pyBlend(60, m);
    const x8 = pxOf(8);
    const y120 = pyBlend(120, m);

    ctx.save();
    ctx.globalAlpha = k;
    // Highlighted 6-8 h segment glow
    focusGlow(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(x6, y60);
      ctx.lineTo(x8, y120);
    }, c.accent, 11);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x6, y60);
    ctx.lineTo(x8, y120);
    ctx.stroke();

    // Compact badge to the left of the steep jump (clear of points & top band label)
    const bx = x6 - 178;
    const by = y120 + 18;
    const bw = 166;
    const bh = 42;
    const badgeBg = pal.day ? darken(c.accent, 0.22) : c.accent;
    cushionBody(ctx, bx, by, bw, bh, 12, badgeBg, { lw: 2.2, shade: 0.12, hi: false });
    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = inkOn(c, badgeBg);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('60 \u2192 120 (2 h)', bx + bw / 2, by + bh / 2 + 1);
    ctx.restore();
  }

  _drawLogLineHighlight(ctx, c, pal, m, k) {
    const x2 = pxOf(2);
    const y2 = pyBlend(12, m);
    const x8 = pxOf(8);
    const y8 = pyBlend(120, m);

    ctx.save();
    ctx.globalAlpha = k;
    focusGlow(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x8, y8);
    }, c.s3, 12);

    ctx.strokeStyle = pal.day ? darken(c.s3, 0.25) : lighten(c.s3, 0.28);
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x8, y8);
    ctx.stroke();
    ctx.setLineDash([]);

    // Badge clear of the straight line (lower-right inside log band)
    const bx = pxOf(4.2);
    const by = pyLog(14) - 20;
    const bw = 204;
    const bh = 42;
    const badgeBg = pal.day ? darken(c.s3, 0.26) : c.s3;
    cushionBody(ctx, bx, by, bw, bh, 12, badgeBg, { lw: 2.2, shade: 0.12, hi: false });
    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = inkOn(c, badgeBg);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Straight log climb', bx + bw / 2, by + bh / 2 + 1);
    ctx.restore();
  }

  _drawPhaseChips(ctx, c, pal) {
    const pProg = this.stage === 1 ? this._phaseProg : 1;
    CHIP_RECTS.forEach((cr, idx) => {
      const ph = PHASES[idx];
      const col = c[ph.toneKey];
      const snapped = this.stage >= 1 ? (pProg >= idx * 0.16 + 0.14) : (this._focusPhase === ph.id);
      const selected = this._focusPhase === ph.id;
      const dimmed = this._focusPhase !== null && !selected;
      const pulse = this._tapPulseId === ph.id && this._tapPulseT < 1
        ? 1 + 0.06 * Math.sin(this._tapPulseT * Math.PI)
        : 1;

      ctx.save();
      if (dimmed) ctx.globalAlpha = 0.45;
      if (pulse !== 1) {
        const cx = cr.x + cr.w / 2;
        const cy = cr.y + cr.h / 2;
        ctx.translate(cx, cy);
        ctx.scale(pulse, pulse);
        ctx.translate(-cx, -cy);
      }

      const active = snapped || selected;
      const bg = active
        ? (pal.day ? darken(col, 0.28) : col)
        : (pal.day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.25));
      const lipCol = active ? darken(bg, 0.36) : darken(c.stroke, 0.2);

      // Solid button lip
      ctx.fillStyle = lipCol;
      rr(ctx, cr.x, cr.y + 4, cr.w, cr.h, 14);
      ctx.fill();

      cushionBody(ctx, cr.x, cr.y, cr.w, cr.h, 14, bg, {
        lw: selected ? 3.2 : 2.2,
        rimCol: selected ? c.label : darken(bg, 0.35),
        shade: active ? 0.12 : 0.06,
        hi: !active,
      });

      ctx.font = font(c, 800, 24, true);
      ctx.fillStyle = active ? inkOn(c, bg) : c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ph.label, cr.x + cr.w / 2, cr.y + cr.h / 2 + 1);
      ctx.restore();
    });
  }
}
