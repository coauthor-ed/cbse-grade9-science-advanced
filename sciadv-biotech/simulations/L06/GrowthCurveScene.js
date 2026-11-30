// GrowthCurveScene.js - L06 s05 (blk-l06-s05) + detour blk-l06-d01 (world: "continuous").
// Rebuilt on Canvas SimScene with Q-63b biology fix:
//   - Batch mode: Lag (0-4 h) -> steep Log (4-10 h, Div >> Death) -> Stationary (10-16 h, Div = Death,
//     food drops & waste rises) -> Decline (16-24 h, Death > Div, Nutrient red, Waste red).
//   - Continuous mode (Q-63b): stays flat inside the LOG band because high Division (2.8/h) is
//     balanced by steady Harvest out (2.8/h), keeping Deaths LOW (0.1/h) and Nutrient/Waste green!
//     NEVER sets deaths = divisions in continuous mode!
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, rr, font, mix, alpha, lighten, darken, clamp01, lerp,
  drawBackdrop,
} from 'simulations/base/kit/SimLook.js';
import { isDay, cushionDisc, drawProcessArrow } from '../shared/index.js';

const H = 398;

const MAP_1 = [
  [{ idx: 2, dwellMs: null }], // Detour blk-l06-d01 (1 beat): continuous steady state vs stationary balance
];

const MAP_3 = [
  [{ idx: 0, dwellMs: null }], // B0: Lag + Log surge (Div >> Death)
  [{ idx: 1, dwellMs: null }], // B1: Stationary (Div = Death) -> Decline (Nutrient/Waste red)
  [{ idx: 2, dwellMs: null }], // B2: Continuous mode flat in Log band (Div = Harvest, low Deaths)
];

const BANDS = [
  { id: 'lag', label: 'Lag', from: 0, to: 4, tone: 's7' },
  { id: 'log', label: 'Log', from: 4, to: 10, tone: 'good' },
  { id: 'stationary', label: 'Stat.', from: 10, to: 16, tone: 's2' },
  { id: 'decline', label: 'Decline', from: 16, to: 24, tone: 'bad' },
];

// Qualitative log-number curve nodes (h, logN in 0..7)
const BATCH_CURVE = [[0, 1.0], [4, 1.3], [10, 5.1], [16, 5.3], [24, 3.0]];
const CONT_CEIL = 5.0; // held cleanly inside the Log band ceiling (Q-63b)
const CONT_CURVE = [[0, 1.0], [4, 1.3], [10, CONT_CEIL], [24, CONT_CEIL]];

// Smoothly ramped rate nodes so bars glide cleanly across phase transitions (0 motion pops)
const DIV_BATCH = [[0, 0.6], [3.2, 0.6], [5.0, 3.0], [9.2, 3.0], [10.8, 1.0], [15.2, 1.0], [17.0, 0.2], [24, 0.2]];
const DTH_BATCH = [[0, 0.1], [9.2, 0.1], [10.8, 1.0], [15.2, 1.0], [17.0, 2.2], [24, 2.2]];
const DIV_CONT = [[0, 0.6], [3.2, 0.6], [5.0, 3.0], [9.0, 3.0], [10.5, 2.8], [24, 2.8]];
const HARV_CONT = [[0, 0.0], [8.5, 0.0], [10.5, 2.8], [24, 2.8]];

// Nutrient % and Waste % nodes in batch & continuous mode
const NUT_BATCH = [[0, 100], [4, 88], [10, 42], [16, 14], [24, 4]];
const WST_BATCH = [[0, 2], [4, 7], [10, 26], [16, 62], [24, 90]];
const NUT_CONT = [[0, 100], [4, 88], [8.5, 76], [10.5, 82], [24, 82]];
const WST_CONT = [[0, 2], [4, 7], [8.5, 18], [10.5, 14], [24, 14]];

const PLOT = { x: 58, y: 20, w: 368, h: 254 };
const PANEL = { x: 438, y: 20, w: 228, h: 254 };

function interp(nodes, h) {
  if (h <= nodes[0][0]) return nodes[0][1];
  for (let i = 1; i < nodes.length; i++) {
    if (h <= nodes[i][0]) {
      const [x0, y0] = nodes[i - 1];
      const [x1, y1] = nodes[i];
      return lerp(y0, y1, (h - x0) / (x1 - x0));
    }
  }
  return nodes[nodes.length - 1][1];
}

function bandForHour(h) {
  for (let i = 0; i < BANDS.length; i++) {
    if (h < BANDS[i].to) return BANDS[i];
  }
  return BANDS[BANDS.length - 1];
}

export class GrowthCurveScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_MAPS = { 1: MAP_1, 3: MAP_3 };
  static BEAT_STEP_MAP = MAP_3;
  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay' },
  ];
  static WORLDS = {
    batch: { label: { en: 'Batch culture' }, params: { mode: 'batch' } },
    continuous: { label: { en: 'Continuous culture' }, params: { mode: 'continuous' } },
  };
  static ARIA_LABEL = 'Microbial growth curve comparing batch culture (lag, log, stationary, and decline phases) with continuous culture holding steady inside the log band where high cell division is balanced by steady harvest out and deaths remain low.';

  async setup() {
    this._mode = 'batch';
    this._worldPinned = null;
    this._hour = 9.5;
    this._animFrom = 0;
    this._animTo = 9.5;
    this._animElapsed = 0;
    this._animDur = 2.0;
    await super.setup();
  }

  _stageClamped() {
    if (this.stage === Number.MAX_SAFE_INTEGER) return 0;
    return Math.max(0, Math.min(2, this.stage | 0));
  }

  _startSweep(fromH, toH, durSec) {
    this._animFrom = fromH;
    this._animTo = toH;
    this._animDur = durSec;
    this._animElapsed = 0;
    this._hour = fromH;
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this._animElapsed = durSec;
      this._hour = toH;
    } else {
      this.animateFor(durSec * 1000 + 350);
    }
  }

  _syncHostWorld(nextWorld) {
    if (this.currentWorld?.() !== nextWorld) {
      this.worldChanged?.(nextWorld, { mode: nextWorld });
    }
  }

  enter() {
    const st = this._stageClamped();
    // Respect world: "continuous" (e.g. detour blk-l06-d01 mounted at beat 0)
    if (this._worldPinned === 'continuous' && st === 0 && this.beatCount <= 1) {
      this._mode = 'continuous';
      this._syncHostWorld('continuous');
      this._startSweep(4, 24, 2.2);
      return;
    }
    if (st === 0) {
      this._mode = 'batch';
      this._syncHostWorld('batch');
      this._startSweep(0, 9.6, 2.2);
    } else if (st === 1) {
      this._mode = 'batch';
      this._syncHostWorld('batch');
      this._startSweep(9.6, 24, 2.3);
    } else {
      this._mode = 'continuous';
      this._syncHostWorld('continuous');
      this._startSweep(4, 24, 2.3);
    }
  }

  onControlChange(id) {
    if (id === 'replay') {
      const targetH = this._mode === 'batch' && this._stageClamped() === 0 && !this._worldPinned ? 9.6 : 24;
      this._startSweep(0, targetH, 2.2);
    }
  }

  applyWorldParams(params, worldId) {
    const nextMode = params?.mode === 'continuous' ? 'continuous' : 'batch';
    this._mode = nextMode;
    this._worldPinned = worldId || nextMode;
    if (nextMode === 'continuous') {
      this._startSweep(0, 24, 2.2);
    } else {
      this._startSweep(0, 24, 2.4);
    }
  }

  worldValues() {
    const metrics = this._metrics();
    return {
      ...super.worldValues(),
      mode: this._mode,
      division: metrics.div,
      harvest: metrics.harv,
      deaths: metrics.dth,
    };
  }

  update(dt) {
    if (this._animElapsed < this._animDur) {
      this._animElapsed = Math.min(this._animDur, this._animElapsed + dt);
      const u = clamp01(this._animElapsed / Math.max(0.01, this._animDur));
      const eased = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      this._hour = lerp(this._animFrom, this._animTo, eased);
    }
  }

  busy() {
    return this._animElapsed < this._animDur;
  }

  _px(h) {
    return PLOT.x + (h / 24) * PLOT.w;
  }

  _py(logN) {
    return PLOT.y + PLOT.h - (logN / 7) * PLOT.h;
  }

  _yAt(h) {
    return interp(this._mode === 'continuous' ? CONT_CURVE : BATCH_CURVE, h);
  }

  _metrics() {
    const h = this._hour;
    if (this._mode === 'continuous') {
      // Q-63b: Continuous culture holds steady state in Log band via high Division = Harvest out,
      // keeping Deaths VERY LOW (0.1/h) and Nutrient/Waste healthy green!
      return {
        div: Number(interp(DIV_CONT, h).toFixed(1)),
        harv: Number(interp(HARV_CONT, h).toFixed(1)),
        dth: 0.1,
        nut: Math.round(interp(NUT_CONT, h)),
        wst: Math.round(interp(WST_CONT, h)),
        steady: h >= 10,
      };
    }
    return {
      div: Number(interp(DIV_BATCH, h).toFixed(1)),
      harv: 0.0,
      dth: Number(interp(DTH_BATCH, h).toFixed(1)),
      nut: Math.round(interp(NUT_BATCH, h)),
      wst: Math.round(interp(WST_BATCH, h)),
      steady: false,
    };
  }

  narrParts() {
    return {
      'lag-phase': [this._px(0) - 4, PLOT.y, this._px(4) - this._px(0) + 8, PLOT.h],
      'log-phase': [this._px(4) - 4, PLOT.y, this._px(10) - this._px(4) + 8, PLOT.h],
      'stationary-phase': [this._px(10) - 4, PLOT.y, this._px(16) - this._px(10) + 8, PLOT.h],
      'decline-phase': [this._px(16) - 4, PLOT.y, this._px(24) - this._px(16) + 8, PLOT.h],
      'continuous-line': [this._px(9.5), this._py(CONT_CEIL) - 24, this._px(24) - this._px(9.5) + 8, 52],
      'rate-bars': [PANEL.x - 4, PANEL.y - 4, PANEL.w + 8, PANEL.h + 8],
      'flow-rates': [PANEL.x - 4, PANEL.y - 4, PANEL.w + 8, PANEL.h + 8],
    };
  }

  draw(ctx, c) {
    const day = isDay(c);
    const metrics = this._metrics();
    const isCont = this._mode === 'continuous';
    const isDetour = this._worldPinned === 'continuous' && this.beatCount <= 1;

    drawBackdrop(ctx, c, 'dots', { t: this._animElapsed });

    this._drawPlot(ctx, c, day, isCont);
    this._drawRatePanel(ctx, c, day, metrics, isCont, isDetour);
    this._drawBottomStatus(ctx, c, day, metrics, isCont, isDetour);
  }

  _drawPlot(ctx, c, day, isCont) {
    const { x, y, w, h } = PLOT;

    // Plot surface card
    rr(ctx, x - 44, y - 8, w + 54, h + 64, 16);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Four phase bands (smoothly weighted so band tint never pops abruptly)
    for (let i = 0; i < BANDS.length; i++) {
      const band = BANDS[i];
      const bx0 = this._px(band.from);
      const bx1 = this._px(band.to);
      const tone = c[band.tone] ?? c.s1;
      const dist = this._hour < band.from ? (band.from - this._hour) : (this._hour > band.to ? (this._hour - band.to) : 0);
      const wLit = isCont ? 0 : clamp01(1 - dist / 2.2);
      const baseA = day ? 0.08 : 0.12;
      const extraA = day ? 0.11 : 0.14;
      ctx.fillStyle = alpha(tone, baseA + wLit * extraA);
      ctx.fillRect(bx0, y, bx1 - bx0, h);

      if (i > 0) {
        ctx.save();
        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = alpha(c.labelMuted, 0.65);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx0, y);
        ctx.lineTo(bx0, y + h);
        ctx.stroke();
        ctx.restore();
      }
    }

    // In continuous mode, shade the green Log steady-state band cleanly below phase titles
    if (isCont) {
      const bandTop = this._py(5.6);
      const bandBot = this._py(4.2);
      ctx.fillStyle = alpha(c.good, day ? 0.2 : 0.26);
      ctx.fillRect(this._px(4), bandTop, this._px(24) - this._px(4), bandBot - bandTop);
    }

    // Phase names along top of plot (>= 24px design -> >= 12px on 390px phone)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 24);
    const activeBand = bandForHour(Math.min(this._hour, 23.99));
    for (const band of BANDS) {
      const midX = (this._px(band.from) + this._px(band.to)) / 2;
      ctx.fillStyle = (!isCont && activeBand.id === band.id) ? c.label : c.labelMuted;
      ctx.fillText(band.label, midX, y + 18);
    }

    // Axes lines
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.stroke();

    // Axis titles (rotated y-axis + clean x-axis, 24px design)
    ctx.save();
    ctx.translate(x - 24, y + h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.font = font(c, 800, 24);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Log count', 0, 0);
    ctx.restore();

    ctx.font = font(c, 800, 24);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Time (hours)', x + w / 2, y + h + 38);

    // Subtle ghost of batch crash when in continuous mode so contrast is unmistakable
    if (isCont) {
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.strokeStyle = alpha(c.bad, 0.55);
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let hr = 10; hr <= 24; hr += 0.5) {
        const px = this._px(hr);
        const py = this._py(interp(BATCH_CURVE, hr));
        if (hr === 10) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Animated growth curve up to this._hour
    const curH = Math.max(0.2, this._hour);
    const curveCol = isCont ? (day ? darken(c.good, 0.16) : c.good) : (day ? darken(c.s1, 0.12) : c.s1);

    // Area tint under drawn curve
    ctx.beginPath();
    ctx.moveTo(this._px(0), y + h);
    for (let hr = 0; hr < curH; hr += 0.4) {
      ctx.lineTo(this._px(hr), this._py(this._yAt(hr)));
    }
    ctx.lineTo(this._px(curH), this._py(this._yAt(curH)));
    ctx.lineTo(this._px(curH), y + h);
    ctx.closePath();
    ctx.fillStyle = alpha(curveCol, 0.14);
    ctx.fill();

    // Main stroke
    ctx.beginPath();
    for (let hr = 0; hr < curH; hr += 0.4) {
      const px = this._px(hr);
      const py = this._py(this._yAt(hr));
      if (hr === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    const headX = this._px(curH);
    const headY = this._py(this._yAt(curH));
    ctx.lineTo(headX, headY);
    ctx.strokeStyle = curveCol;
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Animated continuous flow arrows + clear "Held in Log" callout well below phase headers
    if (isCont && curH >= 9) {
      const flowProg = clamp01((curH - 9) / 6);
      drawProcessArrow(ctx, this._px(10.8), this._py(CONT_CEIL) + 32, 58, {
        angle: 0,
        progress: flowProg,
        color: c.good,
        width: 10,
      }, c);
      drawProcessArrow(ctx, this._px(18.2), this._py(CONT_CEIL) + 32, 58, {
        angle: 0,
        progress: flowProg,
        color: c.s1,
        width: 10,
      }, c);
      ctx.font = font(c, 800, 24);
      ctx.fillStyle = day ? darken(c.good, 0.34) : lighten(c.good, 0.18);
      ctx.textAlign = 'center';
      ctx.fillText('Held in Log', this._px(16.2), this._py(1.7));
    }

    // Moving bead at leading tip
    cushionDisc(ctx, headX, headY, 8.5, curveCol, { lw: 2.2 });
    ctx.textAlign = 'left';
  }

  _drawRatePanel(ctx, c, day, m, isCont, isDetour) {
    const { x, y, w, h } = PANEL;
    rr(ctx, x, y - 8, w, h + 64, 16);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Panel title
    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(isCont ? 'Flow rates (/h)' : 'Cell rates (/h)', x + 14, y + 14);

    // Rate bars (Division, Harvest out in continuous, Deaths)
    const bars = isCont
      ? [
          { label: 'Division', val: m.div, max: 3.2, col: c.good },
          { label: 'Harvest', val: m.harv, max: 3.2, col: c.s1 },
          { label: 'Deaths', val: m.dth, max: 3.2, col: c.bad },
        ]
      : [
          { label: 'Division', val: m.div, max: 3.2, col: c.good },
          { label: 'Deaths', val: m.dth, max: 3.2, col: c.bad },
        ];

    let rowY = y + 48;
    const barW = w - 28;
    for (const item of bars) {
      ctx.font = font(c, 800, 24);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.fillText(item.label, x + 14, rowY);
      ctx.textAlign = 'right';
      ctx.fillText(item.val.toFixed(1), x + w - 14, rowY);

      const trackY = rowY + 15;
      rr(ctx, x + 14, trackY, barW, 14, 7);
      ctx.fillStyle = day ? mix(c.bgDeep, c.stroke, 0.22) : mix(c.bgDeep, c.stroke, 0.38);
      ctx.fill();
      const fillW = Math.max(8, (item.val / item.max) * barW);
      rr(ctx, x + 14, trackY, fillW, 14, 7);
      ctx.fillStyle = item.col;
      ctx.fill();
      rowY += isCont ? 52 : 62;
    }

    // Nutrient & Waste horizontal mini-meters at bottom of panel
    const envY = isCont ? y + 208 : y + 186;
    const nutGood = m.nut >= 50;
    const wstGood = m.wst <= 30;
    const envRows = [
      { label: 'Food', pct: m.nut, col: nutGood ? c.good : c.bad },
      { label: 'Waste', pct: m.wst, col: wstGood ? c.good : c.bad },
    ];
    envRows.forEach((row, idx) => {
      const ry = envY + idx * 46;
      ctx.font = font(c, 800, 24);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.fillText(row.label, x + 14, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = day ? darken(row.col, 0.28) : lighten(row.col, 0.16);
      ctx.fillText(`${row.pct}%`, x + w - 14, ry);

      rr(ctx, x + 14, ry + 14, barW, 12, 6);
      ctx.fillStyle = day ? mix(c.bgDeep, c.stroke, 0.22) : mix(c.bgDeep, c.stroke, 0.38);
      ctx.fill();
      rr(ctx, x + 14, ry + 14, Math.max(6, (row.pct / 100) * barW), 12, 6);
      ctx.fillStyle = row.col;
      ctx.fill();
    });

    void isDetour;
    ctx.textAlign = 'left';
  }

  _drawBottomStatus(ctx, c, day, m, isCont, isDetour) {
    // One concise balance status line (host Switch the world bar controls batch/continuous without duplication)
    const stripY = 342;
    rr(ctx, 14, stripY, W - 28, 44, 12);
    const statusTone = isCont ? c.good : (m.dth > m.div ? c.bad : (m.dth === m.div ? c.s2 : c.s1));
    ctx.fillStyle = day ? mix(c.bgSurface, statusTone, 0.14) : mix(c.bgSurface, statusTone, 0.24);
    ctx.fill();
    ctx.strokeStyle = day ? darken(statusTone, 0.22) : statusTone;
    ctx.lineWidth = 2;
    ctx.stroke();

    let summary = 'Log: Division > Deaths';
    if (isDetour || isCont) {
      summary = 'Continuous: Div = Harvest  |  Stat.: Div = Death';
    } else if (m.dth > m.div) {
      summary = 'Decline: Deaths > Division (waste high)';
    } else if (Math.abs(m.dth - m.div) < 0.05) {
      summary = 'Stationary: Division = Deaths';
    } else if (this._hour < 4) {
      summary = 'Lag: cells adapt & build enzymes';
    }
    ctx.font = font(c, 800, 24);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(summary, W / 2, stripY + 23);
    ctx.textAlign = 'left';
  }

  testState() {
    const m = this._metrics();
    return {
      stage: this._stageClamped(),
      mode: this._mode,
      hour: Math.round(this._hour),
      div: m.div,
      harvest: m.harv,
      deaths: m.dth,
      nut: m.nut,
      wst: m.wst,
      inLogBand: this._mode === 'continuous' && this._hour >= 10 && this._yAt(this._hour) <= CONT_CEIL + 0.01,
    };
  }
}
