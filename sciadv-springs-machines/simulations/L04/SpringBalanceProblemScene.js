/**
 * SpringBalanceProblemScene - q-l04-p01, calibrating a lab spring balance with Hooke's law (F = kx).
 * A brass lab spring of natural length L0 (cm) stretches to L1 (cm) under calibration weight F1 (N),
 * with elastic limit extension xMax (cm). A parcel of weight F2 (N) is then hung on the same spring:
 *   s1  spring constant k = F1 / (L1 - L0) in N/cm.
 *       Traps: useTotalLength (F1 / L1), invertRatio ((L1 - L0) / F1).
 *   s2  parcel extension x2 = F2 / k (cm), checked against xMax (cm).
 *       Traps: multiplyByK (F2 * k), addForceDiff (x1 + (F2 - F1)).
 *   s3  total stretched length L2 = L0 + x2 (cm), valid only when withinLimit (x2 <= xMax).
 *       Traps: addToCalLength (L1 + x2), scaleTotalLength (L1 * F2 / F1).
 *
 * Tactile Quill 3-zone visual metaphor:
 *   - Main board (left): suspended coiled brass spring beside a vertical centimetre ruler (with L0 zero line,
 *     extension bracket, hanging brass weight, red elastic-limit stop) paired with a Hooke's-law F vs x linear plot.
 *   - Working card (right): rimmed lab notebook card with numbered 3D badges ("really" row outlined dashed).
 *   - Bottom strip: setup shows 3 summary lab cards; active steps show a rimmed extension / elastic-limit meter bar.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, lighten, mix, outBack, drawBadge, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const TIMES = ' ' + String.fromCharCode(215) + ' ';
const MINUS = ' ' + String.fromCharCode(8722) + ' ';
const DIV = ' ' + String.fromCharCode(247) + ' ';
const NB = String.fromCharCode(160);
const U_CM = NB + 'cm';
const U_N = NB + 'N';
const U_K = NB + 'N/cm';
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'useExtension', s2: 'divideByK', s3: 'addToNatural', end: 'addToNatural' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class SpringBalanceProblemScene extends SimScene {
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A physics lab bench diagram on dot grid paper. On the left, a coiled spring hangs from a top clamp beside a vertical centimetre ruler with markers for natural length, stretched length, and elastic limit, paired with a force-versus-extension graph. On the right, a working notebook card lists the chosen method step by step. When a method differs from the truth, red markers and dashed ghost outlines marked really show the true spring position and line beside it. A meter bar at the bottom compares the active extension against the elastic limit. A what-if choice redraws the rig and graph in the what-if colour with the original given world shown as dashed outlines.';

  static METHODS = {
    useTotalLength: { step: 's1' },
    useExtension: { step: 's1' },
    invertRatio: { step: 's1' },
    multiplyByK: { step: 's2' },
    divideByK: { step: 's2' },
    addForceDiff: { step: 's2' },
    addToNatural: { step: 's3' },
    addToCalLength: { step: 's3' },
    scaleTotalLength: { step: 's3' },
  };

  static PARAMS = { L0: 20, L1: 25, F1: 10, F2: 16, xMax: 10 };

  static UNITS = {
    x1: 'cm', k: 'N/cm', fMax: 'N', x2: 'cm',
    margin: 'cm', overExt: 'cm', overForce: 'N',
    dF: 'N', dxFromCal: 'cm', loadRatio: 'none', L2: 'cm',
  };

  static LABELS = {
    x1: 'calibration extension',
    fMax: 'elastic-limit load',
    k: 'spring constant',
    x2: 'parcel extension',
    L2: 'total stretched length',
  };

  /**
   * Pure. No method: true spring calibration and parcel results. method: what that method claims.
   * from: { k, x2 } supports error-carried-forward (ECF) from earlier parts.
   * Returns null (never 0) for x2 and L2 when linear extension exceeds the elastic limit xMax.
   */
  static outcome(params = {}) {
    const p = { ...SpringBalanceProblemScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const n = (key) => {
      const v = Number(p[key]);
      if (!Number.isFinite(v)) throw new Error('spring balance outcome: param ' + key + ' is not a number');
      return v;
    };
    const L0 = n('L0'), L1 = n('L1'), F1 = n('F1'), F2 = n('F2'), xMax = n('xMax');
    if (!(L0 > 0) || !(L1 > L0) || !(F1 > 0) || !(F2 > 0) || !(xMax > 0)) {
      throw new Error('spring balance outcome: invalid positive geometry or loads');
    }
    if (method && !SpringBalanceProblemScene.METHODS[method]) {
      throw new Error('spring balance outcome: unknown method ' + method);
    }
    const fin = (key) => (from[key] !== null && from[key] !== '' && from[key] !== undefined && Number.isFinite(Number(from[key])) ? Number(from[key]) : null);

    const t = {};
    t.x1 = L1 - L0;
    t.k = F1 / t.x1;

    const fk = fin('k');
    if (fk != null && fk > 1e-9) t.k = fk;

    t.fMax = t.k * xMax;
    t.x2 = F2 / t.k;
    t.withinLimit = t.x2 <= xMax + 1e-9;
    t.margin = xMax - t.x2;
    t.overExt = Math.max(0, t.x2 - xMax);
    t.overForce = Math.max(0, F2 - t.fMax);
    t.dF = F2 - F1;
    t.dxFromCal = t.dF / t.k;
    t.loadRatio = F2 / F1;

    const fx2 = fin('x2');
    if (fx2 != null) {
      t.x2 = fx2;
      t.withinLimit = fx2 > 0 && fx2 <= xMax + 1e-9;
      t.margin = xMax - fx2;
      t.overExt = Math.max(0, fx2 - xMax);
    }
    t.L2 = L0 + t.x2;

    const c = { ...t };
    if (method === 'useTotalLength') {
      c.k = F1 / L1;
    } else if (method === 'invertRatio') {
      c.k = t.x1 / F1;
    } else if (method === 'multiplyByK') {
      c.x2 = F2 * t.k;
    } else if (method === 'addForceDiff') {
      c.x2 = t.x1 + (F2 - F1);
    } else if (method === 'addToCalLength') {
      c.L2 = L1 + t.x2;
    } else if (method === 'scaleTotalLength') {
      c.L2 = L1 * (F2 / F1);
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._sbView = buildView(null);
    this._sbT = this._sbView.dur;
    this._sbKey = null;
    this._sbSent = true;
    this._sbLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._sbView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._sbT = play ? 0 : v.dur;
    this._sbKey = stateKey(state || {});
    this._sbSent = false;
    if (!play) this._sbSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._sbView && this._sbT < this._sbView.dur; }

  heroPoint() {
    const l = this._sbLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 200, y: 240 };
  }

  update(d) {
    if (!this._sbView || this._sbT >= this._sbView.dur) return;
    this._sbT = Math.min(this._sbView.dur, this._sbT + d);
    if (this._sbT >= this._sbView.dur) this._sbSettle();
  }

  _sbSettle() {
    if (this._sbSent || this._sbKey == null) return;
    this._sbSent = true;
    emitState(this, this._sbKey);
  }

  _sbLayout(v) {
    const shownW = this._canvas?.clientWidth || 680;
    const narrow = !!this.portrait || shownW < 460;
    const need = Math.ceil((13.2 * 680) / Math.max(200, shownW));
    const hasCol = pillsFor(v).length > 0;
    if (narrow) {
      const px = Math.min(24, Math.max(21, need));
      return {
        narrow, px, hasCol,
        board: { x: 10, y: 10, w: hasCol ? 366 : 660, h: 388 },
        col: { x: 384, y: 10, w: 286, h: 388 },
        strip: { x: 10, y: 406, w: 660, h: 102 },
      };
    }
    const px = Math.min(19, Math.max(15, need));
    return {
      narrow, px, hasCol,
      board: { x: 14, y: 12, w: hasCol ? 414 : 652, h: 386 },
      col: { x: 438, y: 12, w: 228, h: 386 },
      strip: { x: 14, y: 408, w: 652, h: 98 },
    };
  }

  draw(ctx, c) {
    const v = this._sbView;
    const u = v.dur > 0 ? Math.min(1, this._sbT / v.dur) : 1;
    const Ly = this._sbLayout(v);
    this._sbLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._sbBoard(ctx, c, v, Ly, u);
    this._sbColumn(ctx, c, v, Ly, u);
    this._sbStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: legend bar + suspended spring/ruler rig (left) + Hooke's law F vs x graph (right). */
  _sbBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const animK = playing ? easeOut(clamp01((u - 0.12) / 0.48)) : 1;
    const ghostK = v.wrong ? (playing ? outBack(clamp01((u - 0.56) / 0.24)) : 1) : 1;
    const gh = v.ghost;
    const kChg = !!(gh && Math.abs(t.k - gh.t.k) > 1e-6);
    const x2Chg = !!(gh && ((t.x2 ?? -1) !== (gh.t.x2 ?? -1)));
    const L2Chg = !!(gh && ((t.L2 ?? -1) !== (gh.t.L2 ?? -1)));

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend bar (no answer leaks during setup)
    const showK = solved >= 1 && !(v.method && v.mstep === 's1');
    const showX2 = solved >= 2 && !(v.method && v.mstep !== 's3');
    const kTag = showK ? 'k = ' + fmt(t.k) + U_K : 'k = ?';
    const x2Tag = showX2 ? (t.withinLimit ? 'x2 = ' + fmt(t.x2) + U_CM : 'x2: over') : 'xMax = ' + fmt(P.xMax) + U_CM;
    const ch = chipSize(ctx, c, 'Xy', size).h;

    const legItems = [
      { text: kTag, col: (showK && kChg) ? c.s5ink : c.s1 },
      { text: x2Tag, col: (showX2 && !t.withinLimit) ? c.bad : ((showX2 && x2Chg) ? c.s5ink : c.s2) },
    ];
    if (gh) legItems.push({ text: 'given', col: c.labelMuted, outline: true });
    else if (solved >= 3 && !v.method && t.withinLimit) {
      legItems.push({ text: 'L2 = ' + fmt(t.L2) + U_CM, col: L2Chg ? c.s5ink : c.s3 });
    }

    let hx = B.x + 12, hy = B.y + 10 + ch / 2;
    for (const it of legItems) {
      const w = chipSize(ctx, c, it.text, size).w;
      if (hx > B.x + 12 && hx + w > B.x + B.w - 12) { hx = B.x + 12; hy += ch + 6; }
      if (it.outline) outlineChip(ctx, c, it.text, hx, hy, size, it.col);
      else pill(ctx, c, it.text, hx, hy, { bg: it.col, size, align: 'left' });
      hx += w + 8;
    }

    // Recessed lab mat below legend
    const matX = B.x + 10, matW = B.w - 20;
    const matY = hy + ch / 2 + 8;
    const matH = B.y + B.h - 10 - matY;

    ctx.save();
    rr(ctx, matX, matY, matW, matH, 12);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = alpha(c.stroke, 0.16);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let gx = matX + 20; gx < matX + matW; gx += 20) { ctx.moveTo(gx, matY); ctx.lineTo(gx, matY + matH); }
    for (let gy = matY + 20; gy < matY + matH; gy += 20) { ctx.moveTo(matX, gy); ctx.lineTo(matX + matW, gy); }
    ctx.stroke();
    ctx.restore();
    ctx.save();
    rr(ctx, matX, matY, matW, matH, 12);
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.stroke();
    ctx.restore();

    // Split mat into Rig (left) and F-x Graph (right)
    const gap = 8;
    const rigFrac = Ly.narrow && Ly.hasCol ? 0.45 : 0.46;
    const rigW = Math.floor((matW - 12 - gap) * rigFrac);
    const graphW = matW - 12 - gap - rigW;
    const rigR = { x: matX + 6, y: matY + 6, w: rigW, h: matH - 12 };
    const graphR = { x: rigR.x + rigW + gap, y: matY + 6, w: graphW, h: matH - 12 };

    const rigHero = this._drawSpringRig(ctx, c, v, rigR, size, animK, ghostK);
    this._drawHookeGraph(ctx, c, v, graphR, size, animK, ghostK);

    Ly.heroX = rigHero.x;
    Ly.heroY = rigHero.y;
  }

  /** Draws the suspended coiled brass spring, vertical cm ruler, hanging mass, and length/extension brackets. */
  _drawSpringRig(ctx, c, v, R, size, animK, ghostK) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const gh = v.ghost;
    const isSetup = !v.method && solved === 0;
    const isS1 = dr === 'useExtension' || dr === 'useTotalLength' || dr === 'invertRatio';
    const isS2 = dr === 'divideByK' || dr === 'multiplyByK' || dr === 'addForceDiff';
    const isS3 = dr === 'addToNatural' || dr === 'addToCalLength' || dr === 'scaleTotalLength';

    // Card shell for rig
    rr(ctx, R.x, R.y, R.w, R.h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    // Determine active displayed total length and load
    const limLen = P.L0 + P.xMax;
    let activeLen = P.L1;
    let activeLoad = P.F1;
    let activeCol = c.s1;
    let ghostLen = null;
    let badgeText = null;

    if (isSetup) {
      activeLen = P.L1;
      activeLoad = P.F1;
      activeCol = c.s1;
    } else if (isS1) {
      activeLen = P.L1;
      activeLoad = P.F1;
      activeCol = v.wrong ? c.bad : (gh && v.changed.F1 ? c.s5ink : c.s1);
    } else if (isS2) {
      activeLoad = P.F2;
      if (v.wrong) {
        activeLen = P.L0 + Math.max(1, cl.x2);
        activeCol = c.bad;
        ghostLen = P.L0 + t.x2;
      } else {
        activeLen = P.L0 + t.x2;
        activeCol = !t.withinLimit ? c.bad : (gh ? c.s5ink : c.s2);
        if (gh) ghostLen = gh.P.L0 + gh.t.x2;
      }
    } else if (isS3) {
      activeLoad = P.F2;
      if (!t.withinLimit) {
        activeLen = P.L0 + t.x2;
        activeCol = c.bad;
        if (gh) ghostLen = gh.P.L0 + gh.t.x2;
      } else if (v.wrong) {
        activeLen = cl.L2;
        activeCol = c.bad;
        ghostLen = t.L2;
      } else {
        activeLen = t.L2;
        activeCol = gh ? c.s5ink : c.s3;
        if (gh) ghostLen = gh.P.L0 + gh.t.x2;
      }
    }

    // Dynamic vertical scale so spring + hanging weight always fit cleanly inside rig
    const maxLenNeeded = Math.max(
      limLen + 4,
      P.L1 + 4,
      Math.min(activeLen, P.L0 + P.xMax * 2.1) + 2,
      ghostLen ? Math.min(ghostLen, P.L0 + P.xMax * 2.1) + 2 : 0,
    );
    const clampY = R.y + 18;
    const weightH = 26;
    const botPad = 14 + weightH + 10;
    const usableH = Math.max(80, R.h - 18 - botPad);
    const pxPerCm = usableH / maxLenNeeded;
    const yOf = (cm) => clampY + Math.min(cm, maxLenNeeded) * pxPerCm;

    // Interpolate spring length during animation
    const startLen = isS1 ? P.L0 : (isS2 || isS3 ? P.L0 : P.L1);
    const curLen = startLen + (activeLen - startLen) * animK;
    const clippedActive = activeLen > maxLenNeeded;

    // Overhead rigid clamp bar
    const rulerW = Math.max(12, Math.min(16, Math.round(R.w * 0.1)));
    const rulerX = R.x + R.w - rulerW - 8;
    const springX = R.x + Math.round(R.w * 0.36);

    ctx.save();
    rr(ctx, R.x + 8, R.y + 7, R.w - 16, 11, 4);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.7);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.stroke;
    ctx.stroke();
    ctx.restore();

    // Vertical brass ruler on right of spring
    const rulerTop = clampY;
    const rulerBot = clampY + maxLenNeeded * pxPerCm;
    ctx.save();
    rr(ctx, rulerX, rulerTop, rulerW, rulerBot - rulerTop, 3);
    ctx.fillStyle = mix(c.bgSurface, c.s4 || c.s3, 0.24);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = c.stroke;
    ctx.stroke();

    // Ruler ticks every 5 cm
    const tickStep = maxLenNeeded > 45 ? 10 : 5;
    ctx.strokeStyle = alpha(c.label, 0.65);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let cm = 0; cm <= maxLenNeeded + 0.01; cm += tickStep) {
      const ty = yOf(cm);
      const longTick = cm % (tickStep * 2) === 0;
      ctx.moveTo(rulerX, ty);
      ctx.lineTo(rulerX + (longTick ? rulerW * 0.6 : rulerW * 0.36), ty);
    }
    ctx.stroke();
    ctx.restore();

    // Horizontal dashed reference line at natural length L0
    const yL0 = yOf(P.L0);
    const yLim = yOf(limLen);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(R.x + 8, yL0);
    ctx.lineTo(rulerX + rulerW, yL0);
    ctx.stroke();
    ctx.restore();

    // Red elastic-limit horizontal stop line at L0 + xMax
    ctx.save();
    ctx.setLineDash([5, 3]);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(R.x + 8, yLim);
    ctx.lineTo(rulerX + rulerW, yLim);
    ctx.stroke();
    ctx.restore();

    // Small crisp labels right-aligned beside the ruler (clear of spring, brackets, and hanging weight)
    const lblSize = Math.min(18, Math.max(14, size - 2));
    const yEnd = yOf(curLen);
    ctx.save();
    ctx.font = font(c, 800, lblSize);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('L0', rulerX - 4, yL0 - 3);
    ctx.fillStyle = c.bad;
    if (yEnd <= yLim + 2) {
      ctx.textBaseline = 'top';
      ctx.fillText('lim', rulerX - 4, yLim + 3);
    } else {
      ctx.textBaseline = 'bottom';
      ctx.fillText('lim', rulerX - 4, yLim - 3);
    }
    ctx.restore();

    // Ghost pointer line (for traps or What-If given world)
    if (ghostLen != null && ghostK > 0.05) {
      const yG = yOf(ghostLen);
      ctx.save();
      ctx.globalAlpha *= ghostK * 0.85;
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = gh ? c.labelMuted : c.label;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(springX - 18, yG);
      ctx.lineTo(rulerX, yG);
      ctx.stroke();
      ctx.restore();
    }

    // Coiled brass spring from clampY to yEnd
    drawCoiledSpring(ctx, c, springX, clampY, yEnd, 12, 9, activeCol);

    // Pointer triangle from spring bottom to ruler
    ctx.save();
    ctx.fillStyle = activeCol;
    ctx.strokeStyle = darken(activeCol, 0.35);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(springX + 4, yEnd);
    ctx.lineTo(rulerX - 2, yEnd);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(rulerX - 1, yEnd);
    ctx.lineTo(rulerX - 9, yEnd - 5);
    ctx.lineTo(rulerX - 9, yEnd + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Hanging brass weight block below spring end
    const wtW = Math.min(52, Math.max(38, Math.round(R.w * 0.31)));
    const wtY = yEnd + 6;
    ctx.save();
    // Hook
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(springX, yEnd);
    ctx.lineTo(springX, wtY);
    ctx.stroke();
    // Weight body with 3D cushion lip
    rr(ctx, springX - wtW / 2, wtY + 3, wtW, weightH, 6);
    ctx.fillStyle = darken(activeCol, 0.38);
    ctx.fill();
    rr(ctx, springX - wtW / 2, wtY, wtW, weightH, 6);
    ctx.fillStyle = activeCol;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(activeCol, 0.38);
    ctx.stroke();
    ctx.font = font(c, 800, lblSize, true);
    ctx.fillStyle = inkOn(c, activeCol);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fmt(activeLoad) + U_N, springX, wtY + weightH / 2 + 1);
    ctx.restore();

    // Highlight vertical measurement bracket on the left of the spring
    const brX = R.x + 12;
    if (isS1) {
      const topBr = dr === 'useTotalLength' ? clampY : yL0;
      const brCol = dr === 'useTotalLength' ? c.bad : (dr === 'invertRatio' ? c.bad : c.s1);
      drawBracket(ctx, c, brX, topBr, yEnd, brCol);
      if (dr === 'useTotalLength' && ghostK > 0.05) {
        drawBracket(ctx, c, brX + 8, yL0, yEnd, c.label, true, ghostK);
      }
    } else if (isS2 || isS3) {
      const topBr = dr === 'addToCalLength' ? yOf(P.L1) : (isS3 ? clampY : yL0);
      drawBracket(ctx, c, brX, topBr, yEnd, activeCol);
      if (v.wrong && ghostLen != null && ghostK > 0.05) {
        const gTop = isS3 ? clampY : yL0;
        drawBracket(ctx, c, brX + 8, gTop, yOf(ghostLen), c.label, true, ghostK);
      }
    }

    // Over-limit warning badge on spring if past elastic limit
    if ((isS2 || isS3) && !t.withinLimit && !v.wrong) {
      drawBadge(ctx, c, 'cross', rulerX - 10, yLim, 9, c.bad);
      badgeText = 'over limit';
    } else if (clippedActive && v.wrong) {
      drawBadge(ctx, c, 'cross', springX + wtW / 2, wtY, 9, c.bad);
    }

    // Compact bottom status caption inside rig if clipped or over limit
    if (badgeText) {
      ctx.save();
      ctx.font = font(c, 800, lblSize);
      ctx.fillStyle = c.bad;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(badgeText, R.x + R.w / 2, R.y + R.h - 4);
      ctx.restore();
    }

    return { x: springX, y: yEnd };
  }

  /** Draws the Hooke's law F vs x linear plot with dynamic axes, elastic-limit danger zone, and plotted points. */
  _drawHookeGraph(ctx, c, v, G, size, animK, ghostK) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const gh = v.ghost;
    const isSetup = !v.method && solved === 0;
    const isS1 = dr === 'useExtension' || dr === 'useTotalLength' || dr === 'invertRatio';
    const isS2 = dr === 'divideByK' || dr === 'multiplyByK' || dr === 'addForceDiff';
    const isS3 = dr === 'addToNatural' || dr === 'addToCalLength' || dr === 'scaleTotalLength';

    rr(ctx, G.x, G.y, G.w, G.h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    const lblSz = Math.min(18, Math.max(14, size - 2));

    // Dynamic bounds covering x1, xMax, x2, ghost x2, and (capped) trap claims
    let rawMaxX = Math.max(P.xMax * 1.25, t.x1 * 1.4, t.x2 * 1.15);
    if (gh) rawMaxX = Math.max(rawMaxX, gh.P.xMax * 1.2, gh.t.x2 * 1.15);
    if (isS2 && v.wrong && cl.x2 != null && cl.x2 <= P.xMax * 2.4) rawMaxX = Math.max(rawMaxX, cl.x2 * 1.12);
    const xMaxPlot = niceCeil(rawMaxX);

    let rawMaxY = Math.max(t.fMax * 1.18, P.F1 * 1.3, P.F2 * 1.18);
    if (gh) rawMaxY = Math.max(rawMaxY, gh.t.fMax * 1.15, gh.P.F2 * 1.15);
    const yMaxPlot = niceCeil(rawMaxY);

    // Measure y-axis tick labels dynamically so mobile never clips
    ctx.save();
    ctx.font = font(c, 700, lblSz);
    const maxTickW = Math.max(
      ctx.measureText(fmt(yMaxPlot)).width,
      ctx.measureText(fmt(yMaxPlot / 2)).width,
      ctx.measureText('0').width,
    );
    ctx.restore();

    const padL = Math.ceil(maxTickW) + 14;
    const padR = 12;
    const titleY = G.y + Math.ceil(lblSz * 0.55) + 5;
    const padT = Math.ceil(lblSz * 1.45) + 16;
    const padB = lblSz + 18;
    const px0 = G.x + padL;
    const py0 = G.y + padT;
    const pw = Math.max(40, G.w - padL - padR);
    const ph = Math.max(40, G.h - padT - padB);

    const sx = (x) => px0 + (clamp01(x / xMaxPlot)) * pw;
    const sy = (y) => py0 + ph - (clamp01(y / yMaxPlot)) * ph;

    // Graph title (well above top y-axis tick)
    ctx.save();
    ctx.font = font(c, 800, lblSz);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('F (N) vs x (cm)', G.x + 10, titleY);
    ctx.restore();

    // Shaded + hatched elastic-limit danger zone (x > xMax)
    const xLimPx = sx(P.xMax);
    if (xLimPx < px0 + pw - 2) {
      const dzW = px0 + pw - xLimPx;
      ctx.save();
      ctx.fillStyle = alpha(c.bad, 0.12);
      ctx.fillRect(xLimPx, py0, dzW, ph);
      hatch(ctx, alpha(c.bad, 0.35), xLimPx, py0, dzW, ph, 8);
      ctx.restore();
    }

    // Light gridlines (2x2)
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.2);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(px0, sy(yMaxPlot / 2)); ctx.lineTo(px0 + pw, sy(yMaxPlot / 2));
    ctx.moveTo(sx(xMaxPlot / 2), py0); ctx.lineTo(sx(xMaxPlot / 2), py0 + ph);
    ctx.stroke();
    ctx.restore();

    // Axes
    ctx.save();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px0, py0);
    ctx.lineTo(px0, py0 + ph);
    ctx.lineTo(px0 + pw, py0 + ph);
    ctx.stroke();
    ctx.restore();

    // Axis ticks & labels
    ctx.save();
    ctx.font = font(c, 700, lblSz);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(fmt(yMaxPlot), px0 - 5, py0 + 2);
    ctx.fillText(fmt(yMaxPlot / 2), px0 - 5, sy(yMaxPlot / 2));
    ctx.fillText('0', px0 - 5, py0 + ph);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const limLbl = fmt(P.xMax);
    const maxLbl = fmt(xMaxPlot);
    const wLim = ctx.measureText(limLbl).width;
    const wMax = ctx.measureText(maxLbl).width;
    ctx.fillText(limLbl, xLimPx, py0 + ph + 4);
    const maxTickRight = px0 + pw;
    if ((maxTickRight - wMax) - (xLimPx + wLim / 2) >= 10) {
      ctx.textAlign = 'right';
      ctx.fillText(maxLbl, maxTickRight, py0 + ph + 4);
    }
    ctx.restore();

    // Red dashed vertical elastic-limit wall at x = xMax
    ctx.save();
    ctx.setLineDash([5, 3]);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(xLimPx, py0);
    ctx.lineTo(xLimPx, py0 + ph);
    ctx.stroke();
    ctx.restore();

    // Ghost given-world line in What-If
    if (gh) {
      const gxEnd = Math.min(gh.P.xMax, xMaxPlot);
      const gyEnd = gh.t.k * gxEnd;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sx(0), sy(0));
      ctx.lineTo(sx(gxEnd), sy(gyEnd));
      ctx.stroke();
      ctx.restore();
    }

    // Active Hooke's law line (drawn up to xMax; dashed extension beyond xMax)
    const lineCol = (isS1 && v.wrong) ? c.label : (gh ? c.s5ink : c.s1);
    const drawTrueLine = !isSetup;
    if (drawTrueLine) {
      const xEnd = Math.min(P.xMax, xMaxPlot);
      const yEnd = t.k * xEnd;
      ctx.save();
      if (isS1 && v.wrong) {
        ctx.setLineDash([5, 4]);
        ctx.globalAlpha *= ghostK;
      }
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx(0), sy(0));
      ctx.lineTo(sx(xEnd * animK), sy(yEnd * animK));
      ctx.stroke();
      ctx.restore();

      // If s1 trap, draw claimed wrong-slope line in --sim-bad
      if (isS1 && v.wrong) {
        const cxEnd = Math.min(xMaxPlot, yMaxPlot / Math.max(0.05, cl.k));
        const cyEnd = cl.k * cxEnd;
        ctx.save();
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx(0), sy(0));
        ctx.lineTo(sx(cxEnd * animK), sy(cyEnd * animK));
        ctx.stroke();
        ctx.restore();
      }
    }

    // Calibration point (x1, F1)
    const x1Px = sx(t.x1), y1Px = sy(P.F1);
    plotDot(ctx, c, x1Px, y1Px, 5.5, gh && v.changed.F1 ? c.s5ink : c.s1);

    // Parcel point on s2 / s3 / end
    if (isS2 || isS3) {
      const trueXPx = sx(t.x2);
      const trueYPx = sy(P.F2);
      if (v.wrong && isS2) {
        // Dashed ghost true point + bad claimed point
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          plotDot(ctx, c, trueXPx, trueYPx, 5.5, c.bgSurface, c.label, true);
          ctx.restore();
        }
        const claimXClamped = Math.min(xMaxPlot, Math.max(0, cl.x2));
        plotDot(ctx, c, sx(claimXClamped), trueYPx, 6, c.bad);
      } else {
        // Dashed drop lines to axes
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = !t.withinLimit ? c.bad : (gh ? c.s5ink : c.s2);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px0, trueYPx);
        ctx.lineTo(trueXPx, trueYPx);
        ctx.lineTo(trueXPx, py0 + ph);
        ctx.stroke();
        ctx.restore();
        plotDot(ctx, c, trueXPx, trueYPx, 6, !t.withinLimit ? c.bad : (gh ? c.s5ink : c.s2));
      }
    }
  }

  /** Working: rimmed lab notebook card with numbered step badges ("really" row outlined dashed). */
  _sbColumn(ctx, c, v, Ly, u) {
    let items = pillsFor(v);
    if (!items.length) return;
    const { x, y: cy0, w: cw, h: chh } = Ly.col;
    const size = Ly.px, lineH = size + 5, gap = 8;
    const tabH = size + 16;
    const accent = v.cmp && !v.cmp.method ? c.s5ink : (v.wrong || (!v.truth.withinLimit && (v.mstep === 's2' || v.mstep === 's3' || v.shown === 'end')) ? c.bad : c.s3);
    sheet(ctx, c, x, cy0, cw, chh, 16, c.bgSurface);

    ctx.save();
    rr(ctx, x, cy0, cw, tabH, 16);
    ctx.clip();
    ctx.fillStyle = mix(c.bgSurface, accent, 0.22);
    ctx.fillRect(x, cy0, cw, tabH);
    ctx.fillStyle = accent;
    ctx.fillRect(x, cy0 + tabH - 4, cw, 4);
    ctx.restore();
    ctx.font = font(c, 800, size, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('working', x + 14, cy0 + tabH / 2);

    const bub = Math.round(size * 0.56);
    const textX = x + 12 + bub * 2 + 8;
    const textW = x + cw - 10 - textX;
    ctx.save();
    ctx.font = font(c, 700, size);
    for (const it of items) {
      it.lines = wrap(ctx, it.t, textW);
      it.h = (it.lines.length - 1) * lineH + size + 12;
    }
    ctx.restore();

    const y0 = cy0 + tabH + 10, lim = cy0 + chh - 10;
    const total = (list) => list.reduce((s, it) => s + it.h + gap, 0) - gap;
    while (items.length > 1 && total(items) > lim - y0) {
      const low = Math.min(...items.map((it) => it.prio));
      let idxDrop = -1;
      for (let j = items.length - 1; j >= 0; j--) if (items[j].prio === low) { idxDrop = j; break; }
      items = items.filter((_, j) => j !== idxDrop);
    }
    let y = y0, num = 0;
    const n = items.length, playing = v.dur > 0 && u < 1;
    items.forEach((it, i) => {
      const a = playing ? clamp01((u - (0.18 + (0.58 * i) / n)) / 0.14) : 1;
      if (it.k !== 'really') num += 1;
      if (a > 0) workLine(ctx, c, it, num, x + 8, y, cw - 16, textX, size, lineH, bub, a);
      y += it.h + gap;
    });
  }

  /** Bottom zone: setup shows 3 rimmed lab summary cards; active steps show a rimmed extension/limit meter. */
  _sbStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    // Setup: 3 rimmed summary cards (no answer leaks)
    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Natural L0', val: fmt(P.L0) + U_CM, col: c.s1, mystery: false },
        { title: 'Cal ' + fmt(P.F1) + U_N, val: 'L1 = ' + fmt(P.L1) + U_CM, col: c.s3, mystery: false },
        { title: 'Parcel ' + fmt(P.F2) + U_N, val: 'L2 = ?', col: c.stroke, mystery: true },
      ];
      cards.forEach((cd, i) => {
        const cx0 = S.x + i * (tileW + gap);
        if (cd.mystery) {
          ctx.save();
          rr(ctx, cx0, S.y + 2, tileW, tileH, 14);
          ctx.fillStyle = c.bgSurface;
          ctx.fill();
          ctx.setLineDash([7, 5]);
          ctx.lineWidth = 2;
          ctx.strokeStyle = c.stroke;
          ctx.stroke();
          ctx.restore();
        } else {
          sheet(ctx, c, cx0, S.y, tileW, tileH, 14, mix(c.bgSurface, cd.col, 0.14));
        }
        ctx.font = font(c, 700, size);
        ctx.fillStyle = c.labelMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cd.title, cx0 + tileW / 2, S.y + tileH * 0.33);
        ctx.font = font(c, 800, size + 1, true);
        ctx.fillStyle = cd.mystery ? c.labelMuted : c.label;
        ctx.fillText(cd.val, cx0 + tileW / 2, S.y + tileH * 0.72);
      });
      return;
    }

    // Active step / solved / what-if: rimmed Extension & Elastic Limit Meter
    const M = meterOf(v, c);
    const playing = v.dur > 0 && u < 1;
    const grow = playing ? easeOut(clamp01((u - 0.38) / 0.38)) : 1;
    const ghostA = playing ? clamp01((u - 0.62) / 0.22) : 1;

    sheet(ctx, c, S.x, S.y, S.w, S.h - 6, 14, c.bgSurface);

    const hy = S.y + 8 + size * 0.55;
    ctx.font = font(c, 800, size);
    ctx.textBaseline = 'middle';
    const rightCol = M.rightBad ? c.bad : (M.rightCmp ? c.s5ink : c.label);
    const rw = M.rightText ? ctx.measureText(M.rightText).width : 0;
    if (M.rightText) {
      ctx.fillStyle = rightCol;
      ctx.textAlign = 'right';
      ctx.fillText(M.rightText, S.x + S.w - 14, hy);
    }
    const maxLeftW = S.w - 28 - (rw ? rw + 14 : 0);
    let leftTxt = M.leftText;
    if (ctx.measureText(leftTxt).width > maxLeftW && M.leftShort) leftTxt = M.leftShort;
    ctx.fillStyle = M.leftBad ? c.bad : c.label;
    ctx.textAlign = 'left';
    ctx.fillText(leftTxt, S.x + 14, hy);

    const bx = S.x + 14, bw = S.w - 28;
    const hasGhost = !!(M.trueSegs && M.trueSegs.length);
    const by = S.y + (hasGhost ? 42 : 47);
    const bh = hasGhost ? 24 : 28;

    const sum = M.segs.reduce((s, q) => s + Math.max(0, q.val), 0);
    const tsum = hasGhost ? M.trueSegs.reduce((s, q) => s + Math.max(0, q.val), 0) : 0;
    const denom = Math.max(M.cap, sum, tsum, 1);
    const sc = bw / denom;

    // Recessed track
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    // Active bar segments
    let curX = bx;
    for (const q of M.segs) {
      const sw = Math.max(0, q.val) * sc * grow;
      if (sw < 1) continue;
      ctx.save();
      rr(ctx, curX, by + 2, sw, bh, 7);
      ctx.fillStyle = darken(q.col, 0.35);
      ctx.fill();
      rr(ctx, curX, by, sw, bh - 2, 7);
      ctx.fillStyle = q.col;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = darken(q.col, 0.35);
      ctx.stroke();
      ctx.restore();
      curX += sw;
    }

    // Overflow past cap: hatched in --sim-bad
    if (M.capMark && sum * grow > M.cap + 1e-9) {
      const xo = bx + M.cap * sc;
      const xe = bx + sum * grow * sc;
      if (xe - xo > 2) {
        ctx.save();
        rr(ctx, xo, by, xe - xo, bh - 2, 6);
        ctx.clip();
        ctx.fillStyle = alpha(c.bad, 0.38);
        ctx.fillRect(xo, by, xe - xo, bh);
        hatch(ctx, darken(c.bad, 0.25), xo, by, xe - xo, bh, 8);
        ctx.restore();
      }
    }

    // Dashed ghost track underneath
    if (hasGhost && ghostA > 0.02) {
      ctx.save();
      ctx.globalAlpha *= ghostA;
      let tx0 = bx;
      const gy = by + bh + 4, ghH = 10;
      for (const q of M.trueSegs) {
        const sw = Math.max(0, q.val) * sc;
        if (sw >= 2) dashRect(ctx, M.ghostMuted ? c.labelMuted : c.label, tx0, gy, sw, ghH);
        tx0 += sw;
      }
      ctx.restore();
    }

    // Elastic-limit goalpost pin
    if (M.capMark) {
      const xm = Math.min(bx + bw, Math.max(bx, bx + M.cap * sc));
      ctx.save();
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xm, by - 4);
      ctx.lineTo(xm, by + bh + (hasGhost ? 15 : 4));
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(xm, by - 5, 4, 0, Math.PI * 2);
      ctx.fillStyle = c.bad;
      ctx.fill();
      ctx.restore();
      if (sum * grow > M.cap + 1e-9 && grow > 0.7) {
        drawBadge(ctx, c, 'cross', xm, by + bh / 2, 10, c.bad);
      }
    }
  }
}

/** Draws a tactile coiled helical spring vertically from yTop to yBot centered at cx. */
function drawCoiledSpring(ctx, c, cx, yTop, yBot, halfW, turns, col) {
  const h = Math.max(24, yBot - yTop);
  const neck = Math.min(10, h * 0.1);
  const bodyTop = yTop + neck;
  const bodyH = h - neck * 2;
  const step = bodyH / turns;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Dark outer casing stroke
  ctx.strokeStyle = darken(col, 0.42);
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(cx, yTop);
  ctx.lineTo(cx, bodyTop);
  for (let i = 0; i < turns; i++) {
    const y1 = bodyTop + (i + 0.25) * step;
    const y2 = bodyTop + (i + 0.75) * step;
    ctx.lineTo(cx + halfW, y1);
    ctx.lineTo(cx - halfW, y2);
  }
  ctx.lineTo(cx, yBot - neck);
  ctx.lineTo(cx, yBot);
  ctx.stroke();

  // Inner metallic coil fill
  ctx.strokeStyle = lighten(col, 0.22);
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

/** Draws a vertical measurement bracket from y1 to y2 at x. */
function drawBracket(ctx, c, x, y1, y2, col, dashed = false, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.2;
  if (dashed) ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(x + 5, y1);
  ctx.lineTo(x, y1);
  ctx.lineTo(x, y2);
  ctx.lineTo(x + 5, y2);
  ctx.stroke();
  ctx.restore();
}

function plotDot(ctx, c, x, y, r, fill, strokeCol = null, dashed = false) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = strokeCol || darken(fill, 0.35);
  if (dashed) ctx.setLineDash([3, 2]);
  ctx.stroke();
  ctx.restore();
}

function niceCeil(val) {
  if (val <= 10) return Math.ceil(val / 2) * 2;
  if (val <= 30) return Math.ceil(val / 5) * 5;
  return Math.ceil(val / 10) * 10;
}

function sheet(ctx, c, x, y, w, h, r, fill) {
  ctx.save();
  rr(ctx, x, y + 4, w, h, r);
  ctx.fillStyle = mix(fill, c.stroke, 0.55);
  ctx.fill();
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = mix(fill, c.stroke, 0.85);
  ctx.stroke();
  ctx.strokeStyle = alpha(lighten(fill, 0.6), 0.75);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x + r + 2, y + r + 2, Math.max(2, r - 4), Math.PI * 1.05, Math.PI * 1.5);
  ctx.lineTo(x + Math.min(w * 0.3, 110), y + 6);
  ctx.stroke();
  ctx.restore();
}

function outlineChip(ctx, c, text, x, y, size, col) {
  const { w, h } = chipSize(ctx, c, text, size);
  ctx.save();
  rr(ctx, x, y - h / 2, w, h, h / 2);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.setLineDash([7, 4]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = col;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = font(c, 800, size);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 1);
  ctx.restore();
}

function workLine(ctx, c, it, num, x, y, w, textX, size, lineH, bub, a) {
  const kc = { s1: c.s1, s2: c.s2, lawn: c.s3, bad: c.bad, muted: c.stroke, cmp: c.s5ink }[it.k] || c.stroke;
  ctx.save();
  ctx.globalAlpha *= a;
  if (it.k === 'lawn' || it.k === 'cmp') {
    rr(ctx, x, y, w, it.h, 10);
    ctx.fillStyle = mix(c.bgSurface, kc, 0.2);
    ctx.fill();
  } else if (it.k === 'really') {
    rr(ctx, x, y, w, it.h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.setLineDash([7, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.label;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const bx = x + 4 + bub, by = y + 6 + size / 2;
  if (it.k === 'really') {
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.label;
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(4, bub - 2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.beginPath();
    ctx.arc(bx, by + 2.5, bub, 0, Math.PI * 2);
    ctx.fillStyle = darken(kc, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, bub, 0, Math.PI * 2);
    ctx.fillStyle = kc;
    ctx.fill();
    ctx.font = font(c, 800, size, true);
    ctx.fillStyle = inkOn(c, kc);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), bx, by + 1);
  }
  ctx.font = font(c, 700, size);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  it.lines.forEach((l, i) => ctx.fillText(l, textX, by + i * lineH + 1));
  ctx.restore();
}

function meterOf(v, c) {
  const { P, truth: t, claim: cl, method, mstep, solved, ghost: gh } = v;
  const seg = (val, col) => ({ val, col });

  // Step 1: calibration length split into L0 + x1 (against L0 + xMax)
  if ((method && mstep === 's1') || (!method && solved === 1)) {
    const cap = P.L0 + P.xMax;
    const truePair = [seg(P.L0, c.stroke), seg(t.x1, c.s1)];
    if (!v.wrong) {
      return {
        cap, capMark: true, segs: truePair, trueSegs: null,
        leftText: 'L0 (' + fmt(P.L0) + U_CM + ') + x1 (' + fmt(t.x1) + U_CM + ') = ' + fmt(P.L1) + U_CM,
        leftShort: fmt(P.L0) + ' + ' + fmt(t.x1) + ' = ' + fmt(P.L1) + U_CM,
        rightText: 'k = ' + fmt(t.k) + U_K,
      };
    }
    return {
      cap, capMark: true,
      segs: method === 'useTotalLength' ? [seg(P.L1, c.bad)] : [seg(P.L0, c.stroke), seg(t.x1, c.bad)],
      trueSegs: truePair,
      leftText: method === 'useTotalLength'
        ? 'used full L1 = ' + fmt(P.L1) + U_CM + ', k = ' + fmt(cl.k) + U_K
        : 'flipped x1/F1 = ' + fmt(cl.k) + NB + 'cm/N',
      leftShort: 'claimed ' + fmt(cl.k),
      leftBad: true,
      rightText: 'really k = ' + fmt(t.k) + U_K,
    };
  }

  // Step 2: parcel extension x2 against elastic limit xMax
  if ((method && mstep === 's2') || (!method && solved === 2)) {
    const cap = P.xMax;
    if (!v.wrong && !t.withinLimit) {
      return {
        cap, capMark: true,
        segs: [seg(t.x2, c.bad)],
        trueSegs: null,
        leftText: 'x2 = ' + fmt(t.x2) + U_CM + ' (exceeds ' + fmt(P.xMax) + U_CM + ')',
        leftShort: 'x2 = ' + fmt(t.x2) + U_CM,
        leftBad: true,
        rightText: '+' + fmt(t.overExt) + U_CM + ' over limit',
        rightBad: true,
      };
    }
    if (!v.wrong) {
      return {
        cap, capMark: true,
        segs: [seg(t.x2, gh ? c.s5ink : c.s2)],
        trueSegs: gh ? [seg(gh.t.x2, c.labelMuted)] : null,
        ghostMuted: true,
        leftText: 'extension x2 = ' + fmt(t.x2) + U_CM + ' (headroom ' + fmt(t.margin) + U_CM + ')',
        leftShort: 'x2 = ' + fmt(t.x2) + U_CM,
        rightText: 'limit ' + fmt(P.xMax) + U_CM,
        rightCmp: !!gh,
      };
    }
    const over = Math.round((cl.x2 - P.xMax) * 1e4) / 1e4;
    return {
      cap, capMark: true,
      segs: [seg(Math.max(0, cl.x2), c.bad)],
      trueSegs: [seg(t.x2, c.s2)],
      leftText: 'claimed x2 = ' + fmt(cl.x2) + U_CM,
      leftShort: fmt(cl.x2) + U_CM,
      leftBad: true,
      rightText: over > 0 ? '+' + fmt(over) + U_CM + ' over!' : 'really ' + fmt(t.x2) + U_CM,
      rightBad: over > 0,
    };
  }

  // Step 3 / end / what-if: total length L2 = L0 + x2 against L0 + xMax
  const cap = P.L0 + P.xMax;
  if (!t.withinLimit) {
    return {
      cap, capMark: true,
      segs: [seg(P.L0, c.stroke), seg(t.x2, c.bad)],
      trueSegs: gh ? [seg(gh.P.L0, c.labelMuted), seg(gh.t.x2, c.labelMuted)] : null,
      ghostMuted: true,
      leftText: 'linear x = ' + fmt(t.x2) + U_CM + ' > xMax (' + fmt(P.xMax) + U_CM + ')',
      leftShort: 'past elastic limit',
      leftBad: true,
      rightText: 'Hooke fails',
      rightBad: true,
    };
  }
  const trueSplit = [seg(P.L0, c.stroke), seg(t.x2, gh ? c.s5ink : c.s3)];
  const givenGhost = (gh && gh.t.withinLimit)
    ? [seg(gh.P.L0, c.labelMuted), seg(gh.t.x2, c.labelMuted)]
    : null;

  if (!v.wrong) {
    return {
      cap, capMark: true,
      segs: trueSplit,
      trueSegs: givenGhost,
      ghostMuted: true,
      leftText: 'L0 (' + fmt(P.L0) + U_CM + ') + x2 (' + fmt(t.x2) + U_CM + ') = ' + fmt(t.L2) + U_CM,
      leftShort: fmt(P.L0) + ' + ' + fmt(t.x2) + ' = ' + fmt(t.L2) + U_CM,
      rightText: 'max ' + fmt(cap) + U_CM,
      rightCmp: !!gh,
    };
  }
  const badOver = Math.round((cl.L2 - cap) * 1e4) / 1e4;
  return {
    cap, capMark: true,
    segs: [seg(Math.max(0, cl.L2), c.bad)],
    trueSegs: trueSplit,
    leftText: 'claimed L2 = ' + fmt(cl.L2) + U_CM,
    leftShort: 'L2 = ' + fmt(cl.L2) + U_CM,
    leftBad: true,
    rightText: badOver > 0 ? '+' + fmt(badOver) + U_CM + ' over!' : 'really ' + fmt(t.L2) + U_CM,
    rightBad: badOver > 0,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: k = ' + fmt(t.k) + U_K, 'cmp', 9);
    add('what if: ' + (t.withinLimit ? 'x2 = ' + fmt(t.x2) + U_CM : 'past limit'), 'cmp', 9);
  }

  switch (dr) {
    case 'useExtension':
      add('x1 = ' + fmt(P.L1) + MINUS + fmt(P.L0) + ' = ' + fmt(t.x1) + U_CM, 'muted');
      add('k = ' + fmt(P.F1) + DIV + fmt(t.x1) + ' = ' + fmt(t.k) + U_K, 'lawn', 3);
      break;
    case 'useTotalLength':
      add('used L1 = ' + fmt(P.L1) + U_CM, 'bad');
      add('k = ' + fmt(P.F1) + DIV + fmt(P.L1) + ' = ' + fmt(cl.k) + U_K, 'bad');
      add('really x1 = ' + fmt(t.x1) + U_CM + ', k = ' + fmt(t.k) + U_K, 'really', 2);
      break;
    case 'invertRatio':
      add('x1 = ' + fmt(P.L1) + MINUS + fmt(P.L0) + ' = ' + fmt(t.x1) + U_CM, 'muted');
      add('x1' + DIV + 'F1 = ' + fmt(t.x1) + DIV + fmt(P.F1) + ' = ' + fmt(cl.k) + NB + 'cm/N', 'bad');
      add('really F1' + DIV + 'x1 = ' + fmt(t.k) + U_K, 'really', 2);
      break;
    case 'divideByK':
      add('x2 = ' + fmt(P.F2) + DIV + fmt(t.k) + ' = ' + fmt(t.x2) + U_CM, t.withinLimit ? 's2' : 'bad');
      if (t.withinLimit) {
        add(fmt(t.x2) + ' <= ' + fmt(P.xMax) + U_CM + ' (ok)', 'lawn', 3);
      } else {
        add(fmt(t.x2) + ' > ' + fmt(P.xMax) + U_CM + ' (+' + fmt(t.overExt) + U_CM + ')', 'bad', 3);
        add('past elastic limit!', 'bad', 3);
      }
      break;
    case 'multiplyByK':
      add('x2 = ' + fmt(P.F2) + TIMES + fmt(t.k) + ' = ' + fmt(cl.x2) + U_CM, 'bad');
      add('really F2' + DIV + 'k = ' + fmt(t.x2) + U_CM, 'really', 2);
      break;
    case 'addForceDiff':
      add('dF = ' + fmt(P.F2) + MINUS + fmt(P.F1) + ' = ' + fmt(t.dF) + U_N, 'muted');
      add('x2 = ' + fmt(t.x1) + ' + ' + fmt(t.dF) + ' = ' + fmt(cl.x2) + U_CM, 'bad');
      add('really F2' + DIV + 'k = ' + fmt(t.x2) + U_CM, 'really', 2);
      break;
    case 'addToNatural':
      if (!t.withinLimit) {
        add('x = ' + fmt(t.x2) + U_CM + ' > ' + fmt(P.xMax) + U_CM, 'bad', 3);
        add('Hooke fails past limit', 'bad', 3);
      } else {
        add('L0 = ' + fmt(P.L0) + U_CM + ', x2 = ' + fmt(t.x2) + U_CM, 's2');
        add('L2 = ' + fmt(P.L0) + ' + ' + fmt(t.x2) + ' = ' + fmt(t.L2) + U_CM, 'lawn', 3);
      }
      break;
    case 'addToCalLength':
      if (!t.withinLimit) {
        add('past elastic limit from (b)', 'bad', 3);
      } else {
        add('L1 = ' + fmt(P.L1) + U_CM + ', x2 = ' + fmt(t.x2) + U_CM, 'muted');
        add('L2 = ' + fmt(P.L1) + ' + ' + fmt(t.x2) + ' = ' + fmt(cl.L2) + U_CM, 'bad');
        add('really L0 + x2 = ' + fmt(t.L2) + U_CM, 'really', 2);
      }
      break;
    case 'scaleTotalLength':
      if (!t.withinLimit) {
        add('past elastic limit from (b)', 'bad', 3);
      } else {
        add('ratio = ' + fmt(P.F2) + DIV + fmt(P.F1) + ' = ' + fmt(t.loadRatio), 'muted');
        add('L2 = ' + fmt(P.L1) + TIMES + fmt(t.loadRatio) + ' = ' + fmt(cl.L2) + U_CM, 'bad');
        add('really L0 + x2 = ' + fmt(t.L2) + U_CM, 'really', 2);
      }
      break;
    default:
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

/** Path-safe diagonal hatch helper (DECISIONS.md Rule 4: clip + trailing beginPath before restore). */
function hatch(ctx, col, x, y, w, h, gap = 8) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let s = -h; s < w; s += gap) {
    ctx.moveTo(x + s, y + h);
    ctx.lineTo(x + s + h, y);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.restore();
}

function dashRect(ctx, col, x, y, w, h) {
  ctx.save();
  ctx.setLineDash([7, 5]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = col;
  rr(ctx, x, y, w, h, 4);
  ctx.stroke();
  ctx.restore();
}

function worldOf(params) {
  const P = { ...SpringBalanceProblemScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(SpringBalanceProblemScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return SpringBalanceProblemScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && SpringBalanceProblemScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? SpringBalanceProblemScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['useExtension', 'divideByK', 'addToNatural'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && SpringBalanceProblemScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: SpringBalanceProblemScene.METHODS[cs.method].step };
  } else if (cs && isObj(cs.params)) {
    const Pc = worldOf({ ...P, ...cs.params });
    const tc = safe(Pc);
    if (tc) {
      ghost = { P, t: truth };
      for (const k of Object.keys(Pc)) if (Pc[k] !== P[k]) changed[k] = true;
      P = Pc; truth = tc;
      cmp = { method: null, P: Pc, t: tc, step: cstep };
    }
  }
  const claim = method ? safe({ ...P, method }) || truth : truth;
  const dur = method ? 1.5 : 0;
  return { P, truth, upTo, method, mstep, shown, solved, draw, claim, wrong, cmp, ghost, changed, dur };
}
