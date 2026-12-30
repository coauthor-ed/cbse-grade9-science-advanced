/**
 * FermenterYieldProblemScene - q-l06-p01, log-phase doubling, purification yield, and batch vs continuous harvest.
 * A biotech plant inoculates a sterile steel fermenter with N0 million cells that double every dt minutes
 * for T minutes (k = T/dt cycles). Each million cells holds y mg of raw insulin; downstream purification
 * recovers rec% (100 - rec% lost in filtration). Continuous culture holds the log band to deliver H full
 * purified harvests over the shift, compared against 1 batch harvest.
 *
 * 3-zone responsive layout (1280x720 light + 390x844 dark):
 *   Hero Stage (top-left desktop / top narrow)   Bioreactor growth columns (s1), purification filter vessel (s2),
 *                                                or 1-Batch vs H-Harvest Continuous tank comparison (s3/end).
 *   Working Card (right desktop / middle narrow) Rimmed logbook card with header tab, 3D numbered step badges,
 *                                                and dashed truth row on traps.
 *   Comparison Strip (bottom)                    3-stage pipeline summary (a: Log count, b: Batch yield, c: Extra)
 *                                                showing '?' for unsolved stages and orig vs what-if deltas.
 *
 * Colour map (one concept = one colour):
 *   --sim-series-1      starter inoculum / single batch harvest
 *   --sim-series-2      doubling cycles / raw unpurified mass
 *   --sim-series-3      log-phase growth / purified recovery / continuous extra gain
 *   --sim-series-5-ink  what-if changed parameters and method-comparison outlines
 *   --sim-bad           trap / mismatch hatched regions, brackets, and trap step badges
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, drawShadow, pill, chipSize, rr, font, alpha, inkOn, darken, lighten, mix,
  sparkle, outBack, clamp, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const TIMES = ' ' + String.fromCharCode(215) + ' ';
const MINUS = ' ' + String.fromCharCode(8722) + ' ';
const DIV = ' ' + String.fromCharCode(247) + ' ';
const PLUS = ' + ';
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = {
  s1: 'doubleEachCycle',
  s2: 'purifiedBatchYield',
  s3: 'continuousMinusBatch',
  end: 'continuousMinusBatch',
};
const RIGHT_SET = new Set(['doubleEachCycle', 'purifiedBatchYield', 'continuousMinusBatch']);
const S1_SET = new Set(['multiplyByCycles', 'doubleEachCycle', 'addStarterEachCycle']);
const S2_SET = new Set(['skipPurificationLoss', 'lossInsteadOfYield', 'purifiedBatchYield']);
const S3_SET = new Set(['continuousMinusBatch', 'totalContinuousAsExtra', 'zeroExtraFlatCount']);

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);

function fmtNum(x) {
  const n = Math.round(Number(x) * 1e4) / 1e4;
  if (!Number.isFinite(n)) return '0';
  const s = String(Object.is(n, -0) ? 0 : n);
  const [ip, dp] = s.split('.');
  const neg = ip.startsWith('-');
  const abs = neg ? ip.slice(1) : ip;
  const grp = abs.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + grp + (dp ? '.' + dp : '');
}

function fmtCompact(x) {
  const n = Number(x);
  if (!Number.isFinite(n)) return '0';
  if (Math.abs(n) >= 10000) return (Math.round(n / 100) / 10) + 'k';
  return fmtNum(n);
}

export class FermenterYieldProblemScene extends SimScene {
  static SETTING = 'lab';
  static VISUAL_PROFILE = 'rich';
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A bioreactor growth and harvest workspace with three zones: a hero bioreactor stage displaying log-phase culture columns, a purification recovery vessel, or a batch-versus-continuous harvest comparison; a rimmed logbook working card listing numbered calculation steps; and a bottom pipeline strip tracking each stage. When a chosen method differs from the true value, a clipped hatched error region appears beside a dashed true outline. Under what-if changes, the active values highlight in purple while the original world appears as dashed outlines.';

  static METHODS = {
    multiplyByCycles: { step: 's1' },
    doubleEachCycle: { step: 's1' },
    addStarterEachCycle: { step: 's1' },
    skipPurificationLoss: { step: 's2' },
    lossInsteadOfYield: { step: 's2' },
    purifiedBatchYield: { step: 's2' },
    continuousMinusBatch: { step: 's3' },
    totalContinuousAsExtra: { step: 's3' },
    zeroExtraFlatCount: { step: 's3' },
  };

  static PARAMS = { N0: 5, dt: 20, T: 80, y: 4, rec: 80, H: 3 };

  static UNITS = {
    cycles: 'cycles',
    factor: 'times',
    lossPct: '%',
    N: 'million cells',
    rawBatch: 'mg',
    purifLoss: 'mg',
    batchYield: 'mg',
    contTotal: 'mg',
    extraYield: 'mg',
  };

  static LABELS = {
    N: 'log-phase cell count',
    batchYield: 'purified batch yield',
    contTotal: 'continuous-run total',
    extraYield: 'extra continuous yield',
  };

  /**
   * Pure outcome calculator.
   * No method: true log-phase doubling, rec% purification yield, and H-harvest continuous extra yield.
   * method: what that method claims (untouched keys copy truth).
   * from: { N, batchYield } supports error carried forward across parts.
   */
  static outcome(params = {}) {
    const p = { ...FermenterYieldProblemScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const num = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('fermenter outcome: param ' + k + ' is not a number');
      return v;
    };
    const N0 = num('N0'), dt = num('dt'), T = num('T'), y = num('y'), rec = num('rec'), H = num('H');
    if (!(N0 > 0) || !(dt > 0) || !(T > 0) || !(y > 0) || !(rec > 0 && rec < 100) || !(H >= 2)) {
      throw new Error('fermenter outcome: invalid parameters');
    }
    const rawCycles = T / dt;
    if (Math.abs(rawCycles - Math.round(rawCycles)) > 1e-9 || rawCycles < 1) {
      throw new Error('fermenter outcome: T must be a positive integer multiple of dt');
    }
    if (method && !FermenterYieldProblemScene.METHODS[method]) {
      throw new Error('fermenter outcome: unknown method ' + method);
    }
    const fin = (k) => (
      from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k]))
        ? Number(from[k])
        : null
    );

    const t = {};
    t.cycles = Math.round(rawCycles);
    t.factor = Math.pow(2, t.cycles);
    t.lossPct = 100 - rec;
    t.N = N0 * t.factor;
    const fN = fin('N');
    if (fN != null) t.N = fN;

    t.rawBatch = t.N * y;
    t.purifLoss = (t.lossPct / 100) * t.rawBatch;
    t.batchYield = (rec / 100) * t.rawBatch;
    const fB = fin('batchYield');
    if (fB != null) t.batchYield = fB;

    t.contTotal = H * t.batchYield;
    t.extraYield = t.contTotal - t.batchYield;

    const c = { ...t };
    if (method === 'multiplyByCycles') {
      c.N = N0 * t.cycles;
    } else if (method === 'addStarterEachCycle') {
      c.N = N0 + t.cycles * N0;
    } else if (method === 'skipPurificationLoss') {
      c.batchYield = t.rawBatch;
    } else if (method === 'lossInsteadOfYield') {
      c.batchYield = t.purifLoss;
    } else if (method === 'totalContinuousAsExtra') {
      c.extraYield = t.contTotal;
    } else if (method === 'zeroExtraFlatCount') {
      c.extraYield = 0;
    }

    const out = {};
    for (const k of Object.keys(c)) out[k] = c[k] === null ? null : r9(c[k]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._fyView = buildView(null);
    this._fyT = this._fyView.dur;
    this._fyKey = null;
    this._fySent = true;
    this._fyHero = { x: 220, y: 200 };
  }

  applyState(state) {
    const v = buildView(state);
    this._fyView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._fyT = play ? 0 : v.dur;
    this._fyKey = stateKey(state || {});
    this._fySent = false;
    if (!play) this._fySettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._fyView && this._fyT < this._fyView.dur; }

  heroPoint() { return this._fyHero || { x: 220, y: 200 }; }

  update(d) {
    if (!this._fyView || this._fyT >= this._fyView.dur) return;
    this._fyT = Math.min(this._fyView.dur, this._fyT + d);
    if (this._fyT >= this._fyView.dur) this._fySettle();
  }

  _fySettle() {
    if (this._fySent || this._fyKey == null) return;
    this._fySent = true;
    emitState(this, this._fyKey);
  }

  _layout() {
    const shownW = this._canvas?.clientWidth || 680;
    const narrow = !!this.portrait || shownW < 460;
    const need = Math.ceil((14 * 680) / Math.max(200, shownW));
    if (narrow) {
      const px = Math.min(22, Math.max(19, need));
      return {
        narrow: true,
        px,
        smallPx: Math.max(17, px - 2),
        workPx: Math.min(21, Math.max(18, px - 1)),
        stage: { x: 10, y: 8, w: 660, h: 256 },
        card: { x: 10, y: 272, w: 660, h: 168 },
        strip: { x: 10, y: 448, w: 660, h: 64 },
      };
    }
    const px = Math.min(17, Math.max(15, need));
    return {
      narrow: false,
      px,
      smallPx: 14.5,
      workPx: 15,
      stage: { x: 12, y: 12, w: 404, h: 394 },
      card: { x: 426, y: 12, w: 242, h: 394 },
      strip: { x: 12, y: 416, w: 656, h: 92 },
    };
  }

  draw(ctx, c) {
    const v = this._fyView;
    const u = v.dur > 0 ? Math.min(1, this._fyT / v.dur) : 1;
    const Ly = this._layout();
    this._fyHero = { x: Ly.stage.x + Ly.stage.w * 0.5, y: Ly.stage.y + Ly.stage.h * 0.5 };

    drawBackdrop(ctx, c, 'dots');
    this._drawStage(ctx, c, v, Ly, u);
    this._drawWorkingCard(ctx, c, v, Ly, u);
    this._drawComparisonStrip(ctx, c, v, Ly);
  }

  // -- Zone 1: Hero Bioreactor Stage --------------------------------------------------------

  _drawStage(ctx, c, v, Ly, u) {
    const st = Ly.stage;
    drawSheetCard(ctx, c, st.x, st.y, st.w, st.h, 16, c.bgSurface);

    if (v.ghost) {
      ctx.save();
      rr(ctx, st.x + 1, st.y + 1, st.w - 2, st.h - 5, 16);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = alpha(c.s5ink, 0.6);
      ctx.stroke();
      ctx.restore();
    }

    const chipBottom = this._drawGivenChips(ctx, c, v, Ly);
    const bay = {
      x: st.x + 12,
      y: chipBottom + 6,
      w: st.w - 24,
      h: st.y + st.h - 14 - (chipBottom + 6),
    };

    // Tactile recessed steel bioreactor bay with jacket rim and subtle level guides.
    ctx.save();
    rr(ctx, bay.x, bay.y, bay.w, bay.h, 12);
    ctx.fillStyle = mix(c.bgSurface, c.s1, 0.1);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.stroke();
    // Top stainless steel vessel cap bar.
    ctx.beginPath();
    ctx.rect(bay.x + 1, bay.y + 1, bay.w - 2, 10);
    ctx.clip();
    rr(ctx, bay.x + 1, bay.y + 1, bay.w - 2, 22, 11);
    ctx.fillStyle = mix(c.raised, c.stroke, 0.22);
    ctx.fill();
    ctx.restore();

    const mode = stageModeOf(v);
    if (mode === 's2') {
      this._drawPurificationStage(ctx, c, v, Ly, bay, u);
    } else if (mode === 's3') {
      this._drawContinuousStage(ctx, c, v, Ly, bay, u);
    } else {
      this._drawDoublingStage(ctx, c, v, Ly, bay, u);
    }
  }

  _drawGivenChips(ctx, c, v, Ly) {
    const st = Ly.stage;
    const { P, changed } = v;
    const sz = Ly.narrow ? Ly.smallPx : 14.5;
    const x0 = st.x + 12;
    const maxR = st.x + st.w - 12;
    const items = [
      { t: 'Start ' + fmtNum(P.N0) + 'M', bg: changed.N0 ? c.s5ink : c.s1 },
      { t: 'x2 / ' + fmtNum(P.dt) + 'm', bg: changed.dt ? c.s5ink : c.s2 },
      { t: 'Run ' + fmtNum(P.T) + 'm', bg: changed.T ? c.s5ink : c.s3 },
      { t: fmtNum(P.y) + ' mg/M', bg: changed.y ? c.s5ink : c.s1 },
    ];
    let cx = x0;
    let cy = st.y + (Ly.narrow ? 24 : 23);
    let maxBot = cy + sz * 0.7;
    for (const it of items) {
      const w = chipSize(ctx, c, it.t, sz).w;
      if (cx > x0 && cx + w > maxR) {
        cx = x0;
        cy += sz + 14;
      }
      pill(ctx, c, it.t, cx, cy, { bg: it.bg, size: sz, align: 'left' });
      cx += w + 7;
      maxBot = Math.max(maxBot, cy + sz * 0.7);
    }

    if (v.ghost) {
      const tag = Ly.narrow ? 'orig' : 'orig (dashed)';
      const tw = chipSize(ctx, c, tag, sz).w;
      if (cx + tw <= maxR) {
        drawDashedPill(ctx, c, tag, maxR - tw / 2, cy, sz, c.label);
      } else {
        cy += sz + 14;
        drawDashedPill(ctx, c, tag, x0 + tw / 2, cy, sz, c.label);
        maxBot = Math.max(maxBot, cy + sz * 0.7);
      }
    }
    return maxBot + 2;
  }

  /** Stage A (setup & s1): Log-phase doubling bioreactor tubes across cycles 0..k. */
  _drawDoublingStage(ctx, c, v, Ly, bay, u) {
    const { P, truth: t, claim: cl, draw, ghost } = v;
    const k = t.cycles;
    const isSetup = draw == null;
    const isRight = draw === 'doubleEachCycle';
    const isTrap = draw === 'multiplyByCycles' || draw === 'addStarterEachCycle';
    const showSolved = !isSetup;
    const wif = !!ghost;

    const floorY = bay.y + bay.h - (Ly.narrow ? 32 : 30);
    const topLim = bay.y + (Ly.narrow ? 44 : 42);
    const availH = Math.max(44, floorY - topLim);

    // Axis baseline, lab gridlines, and grounded steel floor strip.
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.24);
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    for (const frac of [0.25, 0.5, 0.75, 1]) {
      const gy = floorY - availH * frac;
      ctx.beginPath();
      ctx.moveTo(bay.x + 10, gy);
      ctx.lineTo(bay.x + bay.w - 10, gy);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.fillStyle = mix(c.raised, c.stroke, 0.18);
    ctx.fillRect(bay.x + 2, floorY, bay.w - 4, bay.y + bay.h - floorY - 2);
    ctx.fillStyle = c.stroke;
    ctx.fillRect(bay.x + 8, floorY, bay.w - 16, 2.5);
    ctx.restore();

    const nCols = k + 1;
    const padX = Ly.narrow ? 24 : 18;
    const spanW = bay.w - padX * 2;
    const stepX = nCols > 1 ? spanW / nCols : spanW;
    const barW = clamp(stepX * 0.62, 26, Ly.narrow ? 62 : 48);

    // Scale strictly from max visible value (or starter-only on setup so answer is never leaked in bar height).
    const maxVal = isSetup
      ? Math.max(1, P.N0 * 2.2)
      : Math.max(1, t.N, cl.N, ghost ? ghost.t.N : 0, v.cmp?.t?.N || 0);
    const hOf = (val) => clamp((val / maxVal) * availH, 14, availH);

    const cols = [];
    for (let i = 0; i <= k; i++) {
      const cx = bay.x + padX + stepX * (i + 0.5);
      const trueVal = P.N0 * Math.pow(2, i);
      let claimVal = trueVal;
      if (draw === 'multiplyByCycles') claimVal = i === 0 ? P.N0 : P.N0 * i;
      else if (draw === 'addStarterEachCycle') claimVal = P.N0 + i * P.N0;
      cols.push({ i, cx, trueVal, claimVal });
    }

    const pCol = (i) => {
      if (!v.method || !(v.dur > 0)) return 1;
      const start = 0.05 + (0.62 * i) / Math.max(1, nCols);
      return clamp01((u - start) / 0.24);
    };
    const late = v.dur > 0 && v.method ? clamp01((u - 0.78) / 0.18) : 1;

    // 1. Draw dashed ghost outlines FIRST (under solid bars & text).
    if (ghost && showSolved) {
      const gK = ghost.t.cycles;
      for (let i = 0; i <= Math.min(k, gK); i++) {
        const cx = cols[i].cx;
        const gVal = ghost.P.N0 * Math.pow(2, i);
        const gh = hOf(gVal);
        drawDashedTube(ctx, c, cx - barW / 2, floorY - gh, barW, gh, alpha(c.label, 0.85));
      }
    }

    if (isTrap) {
      for (let i = 1; i <= k; i++) {
        const col = cols[i];
        const th = hOf(col.trueVal);
        drawDashedTube(ctx, c, col.cx - barW / 2, floorY - th, barW, th, c.label, late);
      }
    }

    if (v.cmp && v.cmp.method && S1_SET.has(v.cmp.method)) {
      const last = cols[k];
      const ch = hOf(v.cmp.t.N);
      drawDashedTube(ctx, c, last.cx - barW / 2 - 4, floorY - ch - 2, barW + 8, ch + 2, c.s5ink, 1);
    }

    // 2. Draw active bioreactor culture columns.
    for (let i = 0; i <= k; i++) {
      const col = cols[i];
      drawShadow(ctx, c, col.cx, floorY + 2, barW * 0.55, 4, isSetup && i > 0 ? 0.45 : 0.85);

      if (isSetup && i > 0) {
        // Setup-only uniform placeholder vessels (height fixed at 58% availH so final count is never leaked).
        const ph = availH * 0.58;
        drawSetupTube(ctx, c, col.cx - barW / 2, floorY - ph, barW, ph);
        ctx.save();
        ctx.font = font(c, 800, Ly.px);
        ctx.fillStyle = c.label;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', col.cx, floorY - ph / 2);
        ctx.restore();
        continue;
      }

      const p = i === 0 ? 1 : pCol(i);
      if (p <= 0) continue;
      const val = isTrap ? col.claimVal : col.trueVal;
      const h = hOf(val) * outBack(p);
      const tone = i === 0
        ? (wif && v.changed.N0 ? c.s5ink : c.s1)
        : isTrap
          ? c.bad
          : (wif ? c.s5ink : c.s3);
      drawCultureTube(ctx, c, col.cx - barW / 2, floorY - h, barW, h, tone, isTrap && i > 0);
      if (i === k) this._fyHero = { x: col.cx, y: floorY - h };
    }

    if (!wif && isRight && late >= 1) {
      const last = cols[k];
      const th = hOf(last.trueVal);
      sparkle(ctx, last.cx + barW / 2 + 6, floorY - th + 4, 8, c.s2);
      sparkle(ctx, last.cx - barW / 2 - 5, floorY - th + 14, 6, c.s3);
    }

    // 3. X-axis cycle labels (skip crowded ticks when minXGap < 44px).
    ctx.save();
    ctx.font = font(c, 800, Ly.smallPx);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    let lastTickX = -Infinity;
    for (let i = 0; i <= k; i++) {
      const col = cols[i];
      const isEdge = i === 0 || i === k;
      if (!isEdge && col.cx - lastTickX < 44) continue;
      const lbl = i === 0 ? '0m' : (i * P.dt) + 'm';
      ctx.fillText(lbl, clamp(col.cx, bay.x + 24, bay.x + bay.w - 24), floorY + 6);
      lastTickX = col.cx;
    }
    ctx.restore();

    // 4. Value pills & overlay labels LAST (highest z-order, solid surface-backed).
    const minX = bay.x + 6, maxX = bay.x + bay.w - 6;
    if (isSetup) {
      const h0 = hOf(P.N0);
      drawValueTag(ctx, c, fmtCompact(P.N0) + 'M', cols[0].cx, floorY - h0 - 5, Ly.smallPx, c.label, false, minX, maxX);
      return;
    }

    const labelIdx = stepX >= 72 ? cols.map((q) => q.i) : [0, k];
    for (const i of labelIdx) {
      const col = cols[i];
      const a = i === 0 ? 1 : late;
      if (a <= 0) continue;
      const val = isTrap ? col.claimVal : col.trueVal;
      const h = hOf(val);
      const colTxt = isTrap && i > 0 ? c.bad : (wif && i > 0 ? c.s5ink : c.label);
      if (isTrap && i === k) {
        const th = hOf(col.trueVal);
        drawValueTag(ctx, c, 'true ' + fmtCompact(col.trueVal) + 'M', col.cx, floorY - th - 5, Ly.smallPx, c.label, true, minX, maxX, a);
        drawValueTag(ctx, c, fmtCompact(col.claimVal) + 'M', col.cx, Math.max(floorY - h - 5, bay.y + 42), Ly.smallPx, c.bad, false, minX, maxX, a);
      } else {
        drawValueTag(ctx, c, fmtCompact(val) + 'M', col.cx, floorY - h - 5, Ly.smallPx, colTxt, false, minX, maxX, a);
      }
    }
  }

  /** Stage B (s2): Raw insulin vessel -> rec% purified batch flask (lossPct% filtration loss). */
  _drawPurificationStage(ctx, c, v, Ly, bay, u) {
    const { P, truth: t, claim: cl, draw, ghost } = v;
    const wif = !!ghost;
    const isSetup = draw == null || S1_SET.has(draw);
    const isRight = draw === 'purifiedBatchYield';
    const isSkip = draw === 'skipPurificationLoss';
    const isLoss = draw === 'lossInsteadOfYield';

    const floorY = bay.y + bay.h - (Ly.narrow ? 32 : 30);
    const topLim = bay.y + (Ly.narrow ? 42 : 40);
    const availH = Math.max(46, floorY - topLim);

    ctx.save();
    ctx.fillStyle = mix(c.raised, c.stroke, 0.18);
    ctx.fillRect(bay.x + 2, floorY, bay.w - 4, bay.y + bay.h - floorY - 2);
    ctx.fillStyle = c.stroke;
    ctx.fillRect(bay.x + 8, floorY, bay.w - 16, 2.5);
    ctx.restore();

    const maxMg = Math.max(1, t.rawBatch, ghost ? ghost.t.rawBatch : 0);
    const hOf = (val) => clamp((val / maxMg) * availH, 14, availH);

    const xLeft = bay.x + bay.w * 0.27;
    const xRight = bay.x + bay.w * 0.73;
    const tankW = Ly.narrow ? 92 : 76;

    const pFill = v.method && v.dur > 0 ? clamp01((u - 0.08) / 0.56) : 1;
    const late = v.method && v.dur > 0 ? clamp01((u - 0.72) / 0.22) : 1;

    // Left vessel: Raw insulin from log-phase cells (N * y).
    const hRaw = hOf(t.rawBatch);
    drawShadow(ctx, c, xLeft, floorY + 2, tankW * 0.55, 5, 0.85);
    if (ghost) {
      const ghRaw = hOf(ghost.t.rawBatch);
      drawDashedTube(ctx, c, xLeft - tankW / 2 - 4, floorY - ghRaw, tankW + 8, ghRaw, alpha(c.label, 0.82), 1);
    }
    drawCultureTube(ctx, c, xLeft - tankW / 2, floorY - hRaw, tankW, hRaw, wif ? c.s5ink : c.s2, false);

    // Filter arrow between raw vessel and purified flask.
    const arrY = floorY - availH * 0.5;
    drawFilterArrow(ctx, c, xLeft + tankW / 2 + 10, xRight - tankW / 2 - 10, arrY, P.rec + '%');

    // Right vessel: Purified batch yield.
    drawShadow(ctx, c, xRight, floorY + 2, tankW * 0.55, 5, isSetup ? 0.45 : 0.85);
    const hTrue = hOf(t.batchYield);

    // Dashed ghost outlines FIRST.
    if (ghost && !isSetup) {
      const ghBatch = hOf(ghost.t.batchYield);
      drawDashedTube(ctx, c, xRight - tankW / 2 - 4, floorY - ghBatch, tankW + 8, ghBatch, alpha(c.label, 0.82), 1);
    }
    if (v.cmp && v.cmp.method && S2_SET.has(v.cmp.method)) {
      const ch = hOf(v.cmp.t.batchYield);
      drawDashedTube(ctx, c, xRight - tankW / 2 - 5, floorY - ch - 2, tankW + 10, ch + 2, c.s5ink, 1);
    }

    if (isSetup) {
      const ph = availH * 0.65;
      drawSetupTube(ctx, c, xRight - tankW / 2, floorY - ph, tankW, ph);
      ctx.save();
      ctx.font = font(c, 800, Ly.px);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', xRight, floorY - ph / 2);
      ctx.restore();
    } else if (isRight) {
      drawDashedTube(ctx, c, xRight - tankW / 2, floorY - hRaw, tankW, hRaw, alpha(c.stroke, 0.45), 1);
      const hAnim = hTrue * outBack(pFill);
      drawCultureTube(ctx, c, xRight - tankW / 2, floorY - hAnim, tankW, hAnim, wif ? c.s5ink : c.s3, false);
      this._fyHero = { x: xRight, y: floorY - hTrue };
      if (!wif && late >= 1) {
        sparkle(ctx, xRight + tankW / 2 + 6, floorY - hTrue + 4, 8, c.s2);
        sparkle(ctx, xRight - tankW / 2 - 6, floorY - hTrue + 14, 6, c.s3);
      }
    } else if (isSkip) {
      const hAnim = hRaw * outBack(pFill);
      drawCultureTube(ctx, c, xRight - tankW / 2, floorY - Math.min(hAnim, hTrue), tankW, Math.min(hAnim, hTrue), c.s3, false);
      if (hAnim > hTrue) {
        drawHatchedBox(ctx, c, xRight - tankW / 2, floorY - hAnim, tankW, hAnim - hTrue, c.bad);
      }
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.moveTo(xRight - tankW / 2 - 5, floorY - hTrue);
      ctx.lineTo(xRight + tankW / 2 + 5, floorY - hTrue);
      ctx.stroke();
      ctx.restore();
      this._fyHero = { x: xRight, y: floorY - hRaw };
    } else if (isLoss) {
      drawDashedTube(ctx, c, xRight - tankW / 2, floorY - hTrue, tankW, hTrue, c.label, late);
      const hLoss = hOf(cl.batchYield) * outBack(pFill);
      drawCultureTube(ctx, c, xRight - tankW / 2, floorY - hLoss, tankW, hLoss, c.bad, true);
      this._fyHero = { x: xRight, y: floorY - hLoss };
    }

    // X-axis titles.
    ctx.save();
    ctx.font = font(c, 800, Ly.smallPx);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Raw (' + fmtCompact(t.N) + 'M' + TIMES + P.y + ')', xLeft, floorY + 6);
    ctx.fillText('Purified batch', xRight, floorY + 6);
    ctx.restore();

    // Value tags LAST (highest z-order).
    const minX = bay.x + 6, maxX = bay.x + bay.w - 6;
    drawValueTag(ctx, c, fmtCompact(t.rawBatch) + ' mg', xLeft, floorY - hRaw - 5, Ly.smallPx, wif ? c.s5ink : c.label, false, minX, maxX);
    if (!isSetup && late > 0) {
      if (isRight) {
        drawValueTag(ctx, c, fmtCompact(t.batchYield) + ' mg', xRight, floorY - hTrue - 5, Ly.smallPx, wif ? c.s5ink : c.label, false, minX, maxX, late);
      } else if (isSkip) {
        drawValueTag(ctx, c, fmtCompact(cl.batchYield) + ' mg', xRight, floorY - hRaw - 5, Ly.smallPx, c.bad, false, minX, maxX, late);
        drawValueTag(ctx, c, 'true ' + fmtCompact(t.batchYield), xRight, floorY - hTrue + 20, Ly.smallPx, c.label, true, minX, maxX, late);
      } else if (isLoss) {
        drawValueTag(ctx, c, 'true ' + fmtCompact(t.batchYield) + ' mg', xRight, floorY - hTrue - 5, Ly.smallPx, c.label, true, minX, maxX, late);
        drawValueTag(ctx, c, fmtCompact(cl.batchYield) + ' mg', xRight, floorY - hOf(cl.batchYield) - 5, Ly.smallPx, c.bad, false, minX, maxX, late);
      }
    }
  }

  /** Stage C (s3 / end): 1 Batch Harvest vs H-Harvest Continuous Run with scoped extra-yield bracket. */
  _drawContinuousStage(ctx, c, v, Ly, bay, u) {
    const { P, truth: t, claim: cl, draw, ghost } = v;
    const wif = !!ghost;
    const isSetup = draw == null || !S3_SET.has(draw);
    const isRight = draw === 'continuousMinusBatch';
    const isTotal = draw === 'totalContinuousAsExtra';
    const isZero = draw === 'zeroExtraFlatCount';

    const floorY = bay.y + bay.h - (Ly.narrow ? 32 : 30);
    const topLim = bay.y + (Ly.narrow ? 42 : 40);
    const availH = Math.max(48, floorY - topLim);

    ctx.save();
    ctx.fillStyle = mix(c.raised, c.stroke, 0.18);
    ctx.fillRect(bay.x + 2, floorY, bay.w - 4, bay.y + bay.h - floorY - 2);
    ctx.fillStyle = c.stroke;
    ctx.fillRect(bay.x + 8, floorY, bay.w - 16, 2.5);
    ctx.restore();

    const maxMg = Math.max(1, t.contTotal, ghost ? ghost.t.contTotal : 0);
    const hOf = (val) => clamp((val / maxMg) * availH, 14, availH);

    const xBatch = bay.x + bay.w * 0.22;
    const xCont = bay.x + bay.w * 0.58;
    const tankW = Ly.narrow ? 82 : 66;

    const pFill = v.method && v.dur > 0 ? clamp01((u - 0.06) / 0.5) : 1;
    const pBr = v.method && v.dur > 0 ? clamp01((u - 0.52) / 0.28) : 1;
    const late = v.method && v.dur > 0 ? clamp01((u - 0.76) / 0.2) : 1;

    const h1 = hOf(t.batchYield);
    const hH = hOf(t.contTotal);

    // Dashed ghost outlines FIRST.
    if (ghost) {
      const gh1 = hOf(ghost.t.batchYield);
      const ghH = hOf(ghost.t.contTotal);
      drawDashedTube(ctx, c, xBatch - tankW / 2 - 4, floorY - gh1, tankW + 8, gh1, alpha(c.label, 0.82), 1);
      if (!isSetup) {
        drawDashedTube(ctx, c, xCont - tankW / 2 - 4, floorY - ghH, tankW + 8, ghH, alpha(c.label, 0.82), 1);
      }
    }

    // Left tower: 1 Batch Harvest.
    drawShadow(ctx, c, xBatch, floorY + 2, tankW * 0.55, 5, 0.85);
    drawCultureTube(ctx, c, xBatch - tankW / 2, floorY - h1, tankW, h1, wif ? c.s5ink : c.s1, false);

    // Right tower: H-Harvest Continuous Run.
    drawShadow(ctx, c, xCont, floorY + 2, tankW * 0.55, 5, isSetup ? 0.45 : 0.85);

    if (isSetup) {
      const ph = availH * 0.72;
      drawSetupTube(ctx, c, xCont - tankW / 2, floorY - ph, tankW, ph);
      ctx.save();
      ctx.font = font(c, 800, Ly.px);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(P.H + 'x?', xCont, floorY - ph / 2);
      ctx.restore();
    } else if (isZero) {
      drawDashedTube(ctx, c, xCont - tankW / 2, floorY - hH, tankW, hH, c.label, 1);
      drawHatchedBox(ctx, c, xCont - tankW / 2, floorY - hH, tankW, hH - h1, c.bad);
      drawCultureTube(ctx, c, xCont - tankW / 2, floorY - h1 * outBack(pFill), tankW, h1 * outBack(pFill), c.bad, true);
      this._fyHero = { x: xCont, y: floorY - h1 };
    } else {
      const segH = hH / P.H;
      const curH = hH * outBack(pFill);
      const bH = Math.min(curH, segH);
      drawCultureTube(ctx, c, xCont - tankW / 2, floorY - bH, tankW, bH, wif ? c.s5ink : c.s1, false);
      if (curH > segH) {
        drawCultureTube(ctx, c, xCont - tankW / 2, floorY - curH, tankW, curH - segH, wif ? c.s5ink : c.s3, false);
        ctx.save();
        ctx.strokeStyle = alpha(darken(wif ? c.s5ink : c.s3, 0.4), 0.7);
        ctx.lineWidth = 2;
        for (let s = 2; s < P.H; s++) {
          if (curH > segH * s) {
            ctx.beginPath();
            ctx.moveTo(xCont - tankW / 2 + 3, floorY - segH * s);
            ctx.lineTo(xCont + tankW / 2 - 3, floorY - segH * s);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
      if (isTotal && pBr > 0) {
        drawHatchedBox(ctx, c, xCont - tankW / 2, floorY - h1, tankW, h1, c.bad);
      }
      this._fyHero = { x: xCont + tankW / 2 + 12, y: floorY - (h1 + hH) / 2 };
      if (!wif && isRight && late >= 1) {
        sparkle(ctx, xCont + tankW / 2 + 6, floorY - hH + 4, 8, c.s2);
      }
    }

    // Scoped dashed reference line from 1-Batch top to Continuous tank left edge.
    if (!isSetup) {
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.moveTo(xBatch + tankW / 2 + 4, floorY - h1);
      ctx.lineTo(xCont - tankW / 2 - 4, floorY - h1);
      ctx.stroke();
      ctx.restore();

      const rBrX = xCont + tankW / 2 + 8;
      const maxX = bay.x + bay.w - 6;
      const minX = bay.x + 6;
      const badgeCx = Math.min(maxX - 42, rBrX + (maxX - rBrX) * 0.56);

      if (isRight) {
        drawBracket(ctx, rBrX, floorY - h1, floorY - hH, 1, wif ? c.s5ink : c.s3, false, pBr);
        if (late > 0) {
          drawValueTag(ctx, c, '+' + fmtCompact(t.extraYield) + ' mg', badgeCx, floorY - (h1 + hH) / 2 + 12, Ly.smallPx, wif ? c.s5ink : c.s3, false, minX, maxX, late);
        }
      } else if (isTotal) {
        drawBracket(ctx, xCont - tankW / 2 - 8, floorY, floorY - hH, -1, c.bad, false, pBr);
        drawBracket(ctx, rBrX, floorY - h1, floorY - hH, 1, c.label, true, late);
        if (late > 0) {
          drawValueTag(ctx, c, 'true ' + fmtCompact(t.extraYield), badgeCx, floorY - (h1 + hH) / 2 + 12, Ly.smallPx, c.label, true, minX, maxX, late);
          drawValueTag(ctx, c, fmtCompact(cl.extraYield) + ' mg', xCont, floorY - hH - 5, Ly.smallPx, c.bad, false, minX, maxX, late);
        }
      } else if (isZero) {
        drawBracket(ctx, rBrX, floorY - h1, floorY - hH, 1, c.label, true, late);
        if (late > 0) {
          drawValueTag(ctx, c, 'true ' + fmtCompact(t.extraYield), badgeCx, floorY - (h1 + hH) / 2 + 12, Ly.smallPx, c.label, true, minX, maxX, late);
          drawValueTag(ctx, c, '0 mg extra', xCont, floorY - h1 - 5, Ly.smallPx, c.bad, false, minX, maxX, late);
        }
      }

      if (v.cmp && v.cmp.method && S3_SET.has(v.cmp.method)) {
        const cmpRefY = v.cmp.method === 'totalContinuousAsExtra' ? floorY : floorY - h1;
        const cmpTopY = v.cmp.method === 'zeroExtraFlatCount' ? floorY - h1 : floorY - hH;
        drawBracket(ctx, xCont - tankW / 2 - 12, cmpRefY, cmpTopY, -1, c.s5ink, true, 1);
      }
    }

    // X-axis titles.
    ctx.save();
    ctx.font = font(c, 800, Ly.smallPx);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('1 Batch', xBatch, floorY + 6);
    ctx.fillText('Continuous (' + P.H + 'x)', xCont, floorY + 6);
    ctx.restore();

    // Top value tags LAST.
    const minX = bay.x + 6, maxX = bay.x + bay.w - 6;
    drawValueTag(ctx, c, fmtCompact(t.batchYield) + ' mg', xBatch, floorY - h1 - 5, Ly.smallPx, wif ? c.s5ink : c.label, false, minX, maxX);
    if (isRight && late > 0) {
      drawValueTag(ctx, c, fmtCompact(t.contTotal) + ' mg', xCont, floorY - hH - 5, Ly.smallPx, wif ? c.s5ink : c.label, false, minX, maxX, late);
    }
  }

  // -- Zone 2: Rimmed Logbook Working Card --------------------------------------------------

  _drawWorkingCard(ctx, c, v, Ly, u) {
    const { x, y, w, h } = Ly.card;
    const accent = v.ghost ? c.s5ink : v.wrong ? c.bad : v.method ? c.s3 : c.s1;
    drawSheetCard(ctx, c, x, y, w, h, 16, c.bgSurface);

    const headH = Ly.narrow ? 28 : 30;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 2, y + 2, w - 4, headH);
    ctx.clip();
    rr(ctx, x + 2, y + 2, w - 4, headH + 12, 14);
    ctx.fillStyle = mix(c.bgSurface, accent, 0.2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = darken(accent, 0.14);
    ctx.fillRect(x + 12, y + headH, w - 24, 2.5);

    ctx.save();
    ctx.font = font(c, 800, Math.max(14.5, Ly.workPx - 0.5), true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const title = w < 220 ? 'working' : 'fermenter logbook';
    ctx.fillText(title, x + 14, y + headH / 2 + 1);
    ctx.restore();

    let rows = rowsOf(v);
    const size = Ly.workPx;
    const bub = Ly.narrow ? 12 : 11;
    const padX = 10 + bub * 2 + 8;
    const maxW = w - padX - 12;
    const bodyTop = y + headH + 6;
    const avail = y + h - 10 - bodyTop;

    ctx.save();
    ctx.font = font(c, 800, size);
    const lineH = size + 4;
    let rowPad = Ly.narrow ? 4 : 6;
    let gap = Ly.narrow ? 4 : 6;
    const measure = () => {
      for (const r of rows) {
        r.lines = wrap(ctx, r.t, maxW);
        r.h = r.lines.length * lineH + rowPad;
      }
    };
    measure();
    const total = (list) => list.reduce((s, r) => s + r.h + gap, 0) - gap;
    if (total(rows) > avail) {
      rowPad = 2;
      gap = 3;
      measure();
    }
    while (rows.length > 1 && total(rows) > avail) {
      const low = Math.min(...rows.map((r) => r.prio));
      let j = rows.length - 1;
      while (rows[j].prio !== low) j--;
      rows = rows.filter((_, i) => i !== j);
    }

    let yy = bodyTop + Math.max(0, (avail - total(rows)) / 2);
    const n = rows.length;
    const playing = v.dur > 0 && u < 1;
    let stepNum = 1;
    rows.forEach((r, i) => {
      const a = playing ? clamp01((u - (0.14 + (0.64 * i) / n)) / 0.16) : 1;
      const num = r.k === 'true' ? null : stepNum++;
      if (a > 0) {
        drawLogRow(ctx, c, r, num, x + 10, yy, w - 20, x + padX, size, lineH, rowPad, bub, !!v.ghost, a);
      }
      yy += r.h + gap;
    });
    ctx.restore();
  }

  // -- Zone 3: Bottom Comparison Strip ------------------------------------------------------

  _drawComparisonStrip(ctx, c, v, Ly) {
    const { x, y, w, h } = Ly.strip;
    drawSheetCard(ctx, c, x, y, w, h, 14, c.bgSurface);

    const { truth: t, solved, method, mstep, wrong, ghost } = v;
    const wif = !!ghost;
    const showA = solved >= 1 || (!!method && mstep === 's1' && !wrong);
    const showB = solved >= 2 || (!!method && mstep === 's2' && !wrong);
    const showC = solved >= 3 || (!!method && mstep === 's3' && !wrong);

    const cells = [
      {
        title: Ly.narrow ? '(a) Log count' : '(a) Log-phase count',
        val: showA ? fmtCompact(t.N) + 'M' : '?',
        orig: ghost && showA ? fmtCompact(ghost.t.N) + 'M' : null,
        col: showA ? (wif ? c.s5ink : c.s3) : c.s1,
        active: mstep === 's1' || (v.upTo === 's1' && !method),
      },
      {
        title: Ly.narrow ? '(b) Batch' : '(b) Purified batch',
        val: showB ? fmtCompact(t.batchYield) + ' mg' : '?',
        orig: ghost && showB ? fmtCompact(ghost.t.batchYield) + ' mg' : null,
        col: showB ? (wif ? c.s5ink : c.s2) : c.s1,
        active: mstep === 's2' || (v.upTo === 's2' && !method),
      },
      {
        title: Ly.narrow ? '(c) Extra' : '(c) Continuous extra',
        val: showC ? fmtCompact(t.extraYield) + ' mg' : '?',
        orig: ghost && showC ? fmtCompact(ghost.t.extraYield) + ' mg' : null,
        col: showC ? (wif ? c.s5ink : c.s3) : c.s1,
        active: mstep === 's3' || v.upTo === 'end' || (v.upTo === 's3' && !method),
      },
    ];

    const pad = 8;
    const gap = 8;
    const cw = (w - pad * 2 - gap * 2) / 3;
    const ch = h - pad * 2 - 3;

    cells.forEach((cell, i) => {
      const cx = x + pad + i * (cw + gap);
      const cy = y + pad;
      ctx.save();
      rr(ctx, cx, cy, cw, ch, 10);
      ctx.fillStyle = cell.active ? mix(c.bgSurface, cell.col, 0.16) : mix(c.bgSurface, c.raised, 0.45);
      ctx.fill();
      ctx.lineWidth = cell.active ? 2.5 : 2;
      ctx.strokeStyle = cell.active ? cell.col : alpha(c.stroke, 0.45);
      ctx.stroke();

      const tSz = Ly.narrow ? 15 : 14.5;
      const vSz = Ly.narrow ? 19 : 17;
      ctx.font = font(c, 800, tSz);
      ctx.fillStyle = alpha(c.label, 0.88);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(cell.title, cx + 10, cy + (Ly.narrow ? 5 : 8));

      ctx.font = font(c, 800, vSz, true);
      ctx.fillStyle = cell.val === '?' ? alpha(c.label, 0.55) : (wif ? c.s5ink : c.label);
      ctx.textBaseline = 'bottom';
      ctx.fillText(cell.val, cx + 10, cy + ch - (Ly.narrow ? 5 : 8));

      if (cell.orig && !Ly.narrow) {
        ctx.font = font(c, 700, 14, true);
        ctx.fillStyle = alpha(c.label, 0.78);
        ctx.textAlign = 'right';
        ctx.fillText('orig ' + cell.orig, cx + cw - 8, cy + ch - 9);
      }
      ctx.restore();
    });
  }
}

// -- Drawing helpers -------------------------------------------------------------------------

function stageModeOf(v) {
  if (v.draw) {
    if (S2_SET.has(v.draw)) return 's2';
    if (S3_SET.has(v.draw)) return 's3';
    return 's1';
  }
  if (v.upTo === 's2') return 's2';
  if (v.upTo === 's3' || v.upTo === 'end') return 's3';
  return 's1';
}

function drawSheetCard(ctx, c, x, y, w, h, r, fill) {
  ctx.save();
  rr(ctx, x, y + 4, w, h - 2, r);
  ctx.fillStyle = mix(fill, c.stroke, 0.5);
  ctx.fill();
  rr(ctx, x, y, w, h - 3, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = c.stroke;
  ctx.stroke();
  ctx.restore();
}

function drawSetupTube(ctx, c, x, y, w, h) {
  ctx.save();
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = mix(c.bgSurface, c.s1, 0.24);
  ctx.fill();
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = alpha(c.stroke, 0.85);
  ctx.stroke();
  ctx.setLineDash([]);
  // Subtle glass graduation ticks inside the empty culture tube.
  ctx.strokeStyle = alpha(c.stroke, 0.35);
  ctx.lineWidth = 2;
  for (const f of [0.28, 0.5, 0.72]) {
    const ty = y + h * f;
    ctx.beginPath();
    ctx.moveTo(x + 5, ty);
    ctx.lineTo(x + 12, ty);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCultureTube(ctx, c, x, y, w, h, col, isBad) {
  if (h < 2) return;
  const rim = darken(col, 0.36);
  ctx.save();
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  rr(ctx, x, y, w, h, 8);
  ctx.clip();
  ctx.fillStyle = darken(col, 0.16);
  ctx.fillRect(x + w * 0.65, y, w * 0.4, h);
  ctx.fillStyle = lighten(col, 0.42);
  rr(ctx, x + 5, y + 4, Math.min(6, w * 0.14), Math.max(4, h - 8), 3);
  ctx.fill();
  if (isBad) {
    hatch(ctx, rim, x, y, w, h, 8);
  }
  ctx.restore();
  rr(ctx, x, y, w, h, 8);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = rim;
  ctx.stroke();
  ctx.restore();
}

function drawHatchedBox(ctx, c, x, y, w, h, col) {
  if (h < 2) return;
  ctx.save();
  ctx.fillStyle = alpha(col, 0.25);
  ctx.fillRect(x, y, w, h);
  hatch(ctx, col, x, y, w, h, 8);
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(col, 0.25);
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

function drawDashedTube(ctx, c, x, y, w, h, col, a = 1) {
  if (h < 2 || a <= 0) return;
  ctx.save();
  ctx.globalAlpha *= a;
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = alpha(col, 0.08);
  ctx.fill();
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = col;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawFilterArrow(ctx, c, x0, x1, y, label) {
  if (x1 - x0 < 18) return;
  ctx.save();
  ctx.strokeStyle = c.stroke;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1 - 6, y);
  ctx.stroke();
  ctx.fillStyle = c.stroke;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x1 - 9, y - 5);
  ctx.lineTo(x1 - 9, y + 5);
  ctx.closePath();
  ctx.fill();
  ctx.font = font(c, 800, 14.5, true);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(label, (x0 + x1) / 2, y - 6);
  ctx.restore();
}

function drawBracket(ctx, x, y0, y1, dir, col, dashed, p) {
  if (p <= 0) return;
  const yt = y0 + (y1 - y0) * p;
  const tick = 7 * -dir;
  ctx.save();
  if (dashed) ctx.setLineDash([6, 4]);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = col;
  ctx.beginPath();
  ctx.moveTo(x + tick, y0);
  ctx.lineTo(x, y0);
  ctx.lineTo(x, yt);
  ctx.lineTo(x + tick, yt);
  ctx.stroke();
  ctx.restore();
}

function drawDashedPill(ctx, c, text, cx, cy, size, col) {
  ctx.save();
  ctx.font = font(c, 800, size, true);
  const tw = ctx.measureText(text).width;
  const h = size + 8;
  const w = tw + 14;
  rr(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fillStyle = alpha(c.bgSurface, 0.92);
  ctx.fill();
  ctx.setLineDash([5, 3]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = col;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = col;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 1);
  ctx.restore();
}

/** Backed value tag drawn LAST (highest z-order), clamped strictly inside [minX, maxX]. */
function drawValueTag(ctx, c, text, cx, yBot, size, col, dashed, minX, maxX, a = 1) {
  if (a <= 0) return 0;
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.font = font(c, 800, size, true);
  const tw = ctx.measureText(text).width;
  const h = size + 7;
  const w = tw + 14;
  const x0 = clamp(cx - w / 2, minX, Math.max(minX, maxX - w));
  const y0 = yBot - h;
  rr(ctx, x0, y0, w, h, h / 2);
  ctx.fillStyle = alpha(c.bgSurface, 0.92);
  ctx.fill();
  if (dashed) ctx.setLineDash([5, 4]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = dashed ? c.label : alpha(col, 0.55);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = col;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + w / 2, y0 + h / 2 + 1);
  ctx.restore();
  return h;
}

function drawLogRow(ctx, c, r, num, x, y, w, textX, size, lineH, rowPad, bub, wif, a) {
  const badgeCol = {
    s1: c.s1, s2: c.s2, s3: c.s3, bad: c.bad, cmp: c.s5ink, given: c.s1,
  }[r.k] || c.s1;
  ctx.save();
  ctx.globalAlpha *= a;

  if (r.k === 'true') {
    rr(ctx, x, y, w, r.h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.label;
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (r.hi || r.k === 'cmp') {
    const hc = wif ? c.s5ink : badgeCol;
    rr(ctx, x, y, w, r.h, 10);
    ctx.fillStyle = mix(c.bgSurface, hc, 0.16);
    ctx.fill();
  }

  const bx = x + 5 + bub;
  const by = y + rowPad / 2 + lineH / 2;
  if (r.k === 'true') {
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.label;
    ctx.beginPath();
    ctx.arc(bx, by, bub - 1, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    const bc = wif && r.k !== 'bad' ? c.s5ink : badgeCol;
    ctx.beginPath();
    ctx.arc(bx, by + 2, bub, 0, Math.PI * 2);
    ctx.fillStyle = darken(bc, 0.36);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, bub, 0, Math.PI * 2);
    ctx.fillStyle = bc;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(bc, 0.36);
    ctx.stroke();
    ctx.font = font(c, 800, Math.max(14, size - 1), true);
    ctx.fillStyle = inkOn(c, bc);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), bx, by + 1);
  }

  ctx.font = font(c, 800, size);
  ctx.fillStyle = wif ? c.s5ink : c.label;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  r.lines.forEach((l, k) => ctx.fillText(l, textX, by + k * lineH + 1));
  ctx.restore();
}

/** Strictly clipped diagonal hatch helper (always resets path before restore). */
function hatch(ctx, col, x, y, w, h, gap = 8) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let s = -h; s < w + h; s += gap) {
    ctx.moveTo(x + s, y + h);
    ctx.lineTo(x + s + h, y);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.restore();
}

function rowsOf(v) {
  const { P, truth: t, claim: cl, draw } = v;
  const out = [];
  const add = (text, k, prio = 2, hi = false) => out.push({ t: text, k, prio, hi });

  if (v.cmp && v.cmp.method) {
    const tc = v.cmp.t;
    const s = v.cmp.step;
    add(
      'what if: ' + (s === 's1'
        ? fmtCompact(tc.N) + 'M cells'
        : s === 's2'
          ? fmtCompact(tc.batchYield) + ' mg'
          : fmtCompact(tc.extraYield) + ' mg extra'),
      'cmp',
      4,
      true,
    );
  }

  switch (draw) {
    case 'doubleEachCycle':
      add('cycles = ' + P.T + DIV + P.dt + ' = ' + t.cycles, 's2', 3);
      add('factor = 2^' + t.cycles + ' = ' + fmtNum(t.factor), 's3', 3);
      add('count = ' + P.N0 + TIMES + fmtNum(t.factor) + ' = ' + fmtNum(t.N) + 'M', 's3', 3, true);
      break;
    case 'multiplyByCycles':
      add('cycles = ' + P.T + DIV + P.dt + ' = ' + t.cycles, 's2', 2);
      add('claimed = ' + P.N0 + TIMES + t.cycles + ' = ' + fmtNum(cl.N) + 'M', 'bad', 3);
      add('true: ' + P.N0 + TIMES + '2^' + t.cycles + ' = ' + fmtNum(t.N) + 'M', 'true', 3);
      break;
    case 'addStarterEachCycle':
      add('cycles = ' + P.T + DIV + P.dt + ' = ' + t.cycles, 's2', 2);
      add('claimed = ' + P.N0 + PLUS + t.cycles + TIMES + P.N0 + ' = ' + fmtNum(cl.N) + 'M', 'bad', 3);
      add('true: ' + P.N0 + TIMES + '2^' + t.cycles + ' = ' + fmtNum(t.N) + 'M', 'true', 3);
      break;
    case 'purifiedBatchYield':
      add('raw = ' + fmtNum(t.N) + TIMES + P.y + ' = ' + fmtNum(t.rawBatch) + ' mg', 's2', 3);
      add('recovery = ' + P.rec + '% of ' + fmtNum(t.rawBatch), 's3', 2);
      add('batch = ' + fmtNum(t.batchYield) + ' mg', 's3', 3, true);
      break;
    case 'skipPurificationLoss':
      add('raw = ' + fmtNum(t.N) + TIMES + P.y + ' = ' + fmtNum(t.rawBatch) + ' mg', 's2', 2);
      add('claimed = ' + fmtNum(cl.batchYield) + ' mg (100%)', 'bad', 3);
      add('true ' + P.rec + '%: ' + fmtNum(t.batchYield) + ' mg', 'true', 3);
      break;
    case 'lossInsteadOfYield':
      add('raw = ' + fmtNum(t.N) + TIMES + P.y + ' = ' + fmtNum(t.rawBatch) + ' mg', 's2', 2);
      add('claimed ' + t.lossPct + '% = ' + fmtNum(cl.batchYield) + ' mg', 'bad', 3);
      add('true ' + P.rec + '%: ' + fmtNum(t.batchYield) + ' mg', 'true', 3);
      break;
    case 'continuousMinusBatch':
      add('1 batch = ' + fmtNum(t.batchYield) + ' mg', 's1', 2);
      add(P.H + ' harvests = ' + fmtNum(t.contTotal) + ' mg', 's3', 3);
      add('extra = ' + fmtNum(t.contTotal) + MINUS + fmtNum(t.batchYield) + ' = ' + fmtNum(t.extraYield) + ' mg', 's3', 3, true);
      break;
    case 'totalContinuousAsExtra':
      add(P.H + ' harvests = ' + fmtNum(t.contTotal) + ' mg', 's3', 2);
      add('claimed extra = ' + fmtNum(cl.extraYield) + ' mg', 'bad', 3);
      add('true: ' + fmtNum(t.contTotal) + MINUS + fmtNum(t.batchYield) + ' = ' + fmtNum(t.extraYield) + ' mg', 'true', 3);
      break;
    case 'zeroExtraFlatCount':
      add('claimed extra = 0 mg', 'bad', 3);
      add(P.H + ' harvests = ' + fmtNum(t.contTotal) + ' mg', 's3', 2);
      add('true extra: ' + fmtNum(t.extraYield) + ' mg', 'true', 3);
      break;
    default:
      if (v.upTo === 's2') {
        add('log count = ' + fmtNum(t.N) + 'M cells', 's3', 3);
        add('raw = ' + P.y + ' mg/M; ' + P.rec + '% pure', 's2', 3);
      } else if (v.upTo === 's3') {
        add('1 batch = ' + fmtNum(t.batchYield) + ' mg', 's1', 3);
        add('continuous holds log (' + P.H + 'x)', 's3', 3);
      } else {
        add('start: ' + P.N0 + 'M cells', 'given', 3);
        add('doubles every ' + P.dt + 'm for ' + P.T + 'm', 's2', 3);
        add(P.y + ' mg/M raw; ' + P.rec + '% recovery', 's3', 2);
      }
      break;
  }
  return out;
}

function wrap(ctx, text, maxW) {
  const words = String(text).split(' ');
  const lines = [];
  let cur = '';
  for (const wd of words) {
    const tryL = cur ? cur + ' ' + wd : wd;
    if (cur && ctx.measureText(tryL).width > maxW) { lines.push(cur); cur = wd; } else cur = tryL;
  }
  if (cur) lines.push(cur);
  return lines;
}

function worldOf(params) {
  const P = { ...FermenterYieldProblemScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(FermenterYieldProblemScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) {
  try { return FermenterYieldProblemScene.outcome(p); } catch (e) { return null; }
}

const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }

  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && FermenterYieldProblemScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? FermenterYieldProblemScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: null, s3: null, end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  // Setup-only when run?.method == null (except 'end' summary).
  const draw = method || (upTo === 'end' ? RIGHT.end : null);
  const wrong = !!method && !RIGHT_SET.has(method);

  let cmp = null;
  let ghost = null;
  const changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && FermenterYieldProblemScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: FermenterYieldProblemScene.METHODS[cs.method].step };
  } else if (cs && isObj(cs.params)) {
    const Pc = worldOf({ ...P, ...cs.params });
    const tc = safe(Pc);
    if (tc) {
      ghost = { P, t: truth };
      for (const k of Object.keys(Pc)) if (Pc[k] !== P[k]) changed[k] = true;
      P = Pc;
      truth = tc;
      cmp = { method: null, P: Pc, t: tc, step: cstep };
    }
  }
  const claim = method ? safe({ ...P, method }) || truth : truth;
  const dur = method ? 2.2 : 0;
  return { P, truth, upTo, method, mstep, shown, solved, draw, claim, wrong, cmp, ghost, changed, dur };
}
