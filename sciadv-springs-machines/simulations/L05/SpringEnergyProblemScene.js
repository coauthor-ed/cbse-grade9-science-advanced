/**
 * SpringEnergyProblemScene - q-l05-p01, elastic potential energy & additional stretch work on a spring launcher.
 * A horizontal spring launcher of spring constant k (N/m) is first pulled to notch x1 (m) and then pulled
 * further to full-cock notch x2 (m) (0 < x1 < x2):
 *   s1  peak force at full stretch F2 = k * x2 (N).
 *       Traps: useDeltaXForce (k * (x2 - x1)), useAverageForce (0.5 * k * x2).
 *   s2  total elastic potential energy stored at x2: U2 = 0.5 * F2 * x2 = 0.5 * k * x2^2 (J).
 *       Traps: useFullRect (F2 * x2), forgetSquareX (0.5 * k * x2).
 *   s3  extra work to pull from x1 to x2: dU = U2 - 0.5 * k * x1^2 (J).
 *       Traps: useDeltaXSquare (0.5 * k * (x2 - x1)^2), usePeakRectDelta (F2 * (x2 - x1)).
 *
 * Tactile Quill 3-zone visual metaphor:
 *   - Hero board (left): horizontal bench spring launcher beside a metre ruler (top) paired with a
 *     force-extension F(x) triangle/trapezoid area plot (bottom), with hatched --sim-bad error regions.
 *   - Working card (right): rimmed lab notebook card with numbered 3D badges ("really" row outlined dashed).
 *   - Bottom strip: setup shows 3 summary lab cards; active steps show a rimmed force/energy comparison bar.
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
const SQ = String.fromCharCode(178);
const NB = String.fromCharCode(160);
const U_M = NB + 'm';
const U_N = NB + 'N';
const U_J = NB + 'J';
const U_K = NB + 'N/m';
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'useFullStretch', s2: 'useHalfFx', s3: 'subtractEnergies', end: 'subtractEnergies' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class SpringEnergyProblemScene extends SimScene {
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A physics lab bench diagram on dot grid paper. On the left, a horizontal spring launcher sits above a metre ruler showing the first notch and the full-cock notch, paired with a force-versus-extension graph where stored energy appears as shaded area under the straight line. On the right, a working notebook card lists the chosen method step by step. When a method differs from the truth, red hatched regions and dashed ghost outlines marked really show the true force or area beside it. A comparison bar at the bottom splits the stored energy between the first pull and the extra pull. A what-if choice redraws the launcher and graph in the what-if colour with the original given world shown as dashed outlines.';

  static METHODS = {
    useDeltaXForce: { step: 's1' },
    useAverageForce: { step: 's1' },
    useFullStretch: { step: 's1' },
    useHalfFx: { step: 's2' },
    useFullRect: { step: 's2' },
    forgetSquareX: { step: 's2' },
    useDeltaXSquare: { step: 's3' },
    subtractEnergies: { step: 's3' },
    usePeakRectDelta: { step: 's3' },
  };

  static PARAMS = { k: 200, x1: 0.2, x2: 0.6 };

  static UNITS = {
    dx: 'm', F1: 'N', F2: 'N', Favg: 'N',
    U1: 'J', U2: 'J', dU: 'J',
    missingRect: 'J', overTrap: 'J',
  };

  static LABELS = {
    F1: 'force at first notch',
    U1: 'energy at first notch',
    F2: 'peak force at full stretch',
    U2: 'total stored energy',
    dU: 'extra work from x1 to x2',
  };

  /**
   * Pure. No method: true spring forces and elastic energies. method: what that method claims.
   * from: { F2, U2 } supports error-carried-forward (ECF) from earlier parts.
   */
  static outcome(params = {}) {
    const p = { ...SpringEnergyProblemScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const n = (key) => {
      const v = Number(p[key]);
      if (!Number.isFinite(v)) throw new Error('spring energy outcome: param ' + key + ' is not a number');
      return v;
    };
    const k = n('k'), x1 = n('x1'), x2 = n('x2');
    if (!(k > 0) || !(x1 > 0) || !(x2 > x1)) {
      throw new Error('spring energy outcome: require k > 0 and 0 < x1 < x2');
    }
    if (method && !SpringEnergyProblemScene.METHODS[method]) {
      throw new Error('spring energy outcome: unknown method ' + method);
    }
    const fin = (key) => (from[key] !== null && from[key] !== '' && from[key] !== undefined && Number.isFinite(Number(from[key])) ? Number(from[key]) : null);

    const t = {};
    t.dx = x2 - x1;
    t.F1 = k * x1;
    t.F2 = k * x2;
    const fF2 = fin('F2');
    if (fF2 != null) t.F2 = fF2;

    t.Favg = 0.5 * (t.F1 + t.F2);
    t.U1 = 0.5 * k * x1 * x1;
    t.U2 = 0.5 * t.F2 * x2;
    const fU2 = fin('U2');
    if (fU2 != null) t.U2 = fU2;

    t.dU = t.U2 - t.U1;
    t.missingRect = t.F1 * t.dx;
    t.overTrap = t.F2 * t.dx - t.dU;

    const c = { ...t };
    if (method === 'useDeltaXForce') {
      c.F2 = k * t.dx;
    } else if (method === 'useAverageForce') {
      c.F2 = 0.5 * k * x2;
    } else if (method === 'useFullRect') {
      c.U2 = t.F2 * x2;
    } else if (method === 'forgetSquareX') {
      c.U2 = 0.5 * k * x2;
    } else if (method === 'useDeltaXSquare') {
      c.dU = 0.5 * k * t.dx * t.dx;
    } else if (method === 'usePeakRectDelta') {
      c.dU = t.F2 * t.dx;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._seView = buildView(null);
    this._seT = this._seView.dur;
    this._seKey = null;
    this._seSent = true;
    this._seLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._seView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._seT = play ? 0 : v.dur;
    this._seKey = stateKey(state || {});
    this._seSent = false;
    if (!play) this._seSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._seView && this._seT < this._seView.dur; }

  heroPoint() {
    const l = this._seLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 200, y: 240 };
  }

  update(d) {
    if (!this._seView || this._seT >= this._seView.dur) return;
    this._seT = Math.min(this._seView.dur, this._seT + d);
    if (this._seT >= this._seView.dur) this._seSettle();
  }

  _seSettle() {
    if (this._seSent || this._seKey == null) return;
    this._seSent = true;
    emitState(this, this._seKey);
  }

  _seLayout(v) {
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
    const v = this._seView;
    const u = v.dur > 0 ? Math.min(1, this._seT / v.dur) : 1;
    const Ly = this._seLayout(v);
    this._seLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._seBoard(ctx, c, v, Ly, u);
    this._seColumn(ctx, c, v, Ly, u);
    this._seStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: legend bar + horizontal spring launcher (top) + F(x) energy area graph (bottom). */
  _seBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const animK = playing ? easeOut(clamp01((u - 0.12) / 0.48)) : 1;
    const ghostK = v.wrong ? (playing ? outBack(clamp01((u - 0.56) / 0.24)) : 1) : 1;
    const gh = v.ghost;
    const kChg = !!(gh && Math.abs(P.k - gh.P.k) > 1e-6);
    const f2Chg = !!(gh && Math.abs(t.F2 - gh.t.F2) > 1e-6);
    const u2Chg = !!(gh && Math.abs(t.U2 - gh.t.U2) > 1e-6);

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend bar (no answer leaks during setup)
    const showF2 = solved >= 1 && !(v.method && v.mstep === 's1');
    const showU2 = solved >= 2 && !(v.method && v.mstep !== 's3');
    const ch = chipSize(ctx, c, 'Xy', size).h;

    const legItems = [
      { text: 'k = ' + fmt(P.k) + U_K, col: kChg ? c.s5ink : c.s1 },
      { text: showF2 ? 'F2 = ' + fmt(t.F2) + U_N : 'F2 = ?', col: (showF2 && f2Chg) ? c.s5ink : c.s2 },
    ];
    if (gh) {
      legItems.push({ text: 'given', col: c.labelMuted, outline: true });
    } else if (showU2) {
      legItems.push({ text: 'U2 = ' + fmt(t.U2) + U_J, col: u2Chg ? c.s5ink : c.s3 });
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

    // Split mat vertically: Launcher Rig (top) + F(x) Area Plot (bottom)
    const gap = 8;
    const rigH = Math.max(82, Math.min(104, Math.floor((matH - 12 - gap) * 0.34)));
    const graphH = matH - 12 - gap - rigH;
    const rigR = { x: matX + 6, y: matY + 6, w: matW - 12, h: rigH };
    const graphR = { x: matX + 6, y: rigR.y + rigH + gap, w: matW - 12, h: graphH };

    this._drawLauncherRig(ctx, c, v, rigR, size, animK, ghostK);
    const hero = this._drawEnergyGraph(ctx, c, v, graphR, size, animK, ghostK);

    Ly.heroX = hero.x;
    Ly.heroY = hero.y;
  }

  /** Top sub-panel: horizontal coiled spring launcher anchored on the left, metre ruler with x1 and x2 notches. */
  _drawLauncherRig(ctx, c, v, R, size, animK, ghostK) {
    const { P, truth: t, draw: dr, solved } = v;
    const gh = v.ghost;
    const isSetup = !v.method && solved === 0;
    const isS1 = dr === 'useFullStretch' || dr === 'useDeltaXForce' || dr === 'useAverageForce';
    const isS2 = dr === 'useHalfFx' || dr === 'useFullRect' || dr === 'forgetSquareX';
    const isS3 = dr === 'subtractEnergies' || dr === 'useDeltaXSquare' || dr === 'usePeakRectDelta';

    rr(ctx, R.x, R.y, R.w, R.h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    const lblSz = Math.max(13, size - 2);
    const maxX = Math.max(P.x2 * 1.18, gh ? gh.P.x2 * 1.18 : 0, 0.7);
    const wallX = R.x + 14;
    const restX = wallX + Math.round(R.w * 0.14);
    const trackEnd = R.x + R.w - 30;
    const trackW = Math.max(80, trackEnd - restX);
    const xOf = (xm) => restX + clamp01(xm / maxX) * trackW;

    const springY = R.y + Math.round(R.h * 0.42);
    const rulerY = R.y + R.h - 22;

    // Left rigid anchor wall
    ctx.save();
    rr(ctx, R.x + 6, R.y + 8, 10, R.h - 16, 4);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.7);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = c.stroke;
    ctx.stroke();
    ctx.restore();

    // Horizontal metre ruler
    ctx.save();
    rr(ctx, restX, rulerY, trackW, 11, 3);
    ctx.fillStyle = mix(c.bgSurface, c.s4 || c.s3, 0.24);
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = c.stroke;
    ctx.stroke();

    // Vertical notch lines at 0, x1, x2
    const px0 = xOf(0), px1 = xOf(P.x1), px2 = xOf(P.x2);
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(px0, R.y + 10); ctx.lineTo(px0, rulerY);
    ctx.moveTo(px1, R.y + 10); ctx.lineTo(px1, rulerY);
    ctx.moveTo(px2, R.y + 10); ctx.lineTo(px2, rulerY);
    ctx.stroke();
    ctx.restore();

    // Ghost full-cock position in What-If
    if (gh && Math.abs(gh.P.x2 - P.x2) > 1e-6) {
      const gx2 = xOf(gh.P.x2);
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(gx2, R.y + 10);
      ctx.lineTo(gx2, rulerY);
      ctx.stroke();
      ctx.restore();
    }

    // Active spring extension position
    const startX = isS3 ? P.x1 : (isSetup ? P.x2 : 0);
    const curX = startX + (P.x2 - startX) * animK;
    const puckX = xOf(curX);
    const activeCol = v.wrong ? c.bad : (gh ? c.s5ink : (isS3 ? c.s3 : (isS2 ? c.s2 : c.s1)));

    // Highlighted stretch interval bar along the ruler
    if (isS3 || dr === 'useDeltaXForce') {
      ctx.save();
      ctx.fillStyle = alpha(activeCol, 0.35);
      ctx.fillRect(px1, rulerY + 1, Math.max(2, px2 - px1), 9);
      ctx.restore();
    } else if (!isSetup) {
      ctx.save();
      ctx.fillStyle = alpha(activeCol, 0.25);
      ctx.fillRect(px0, rulerY + 1, Math.max(2, puckX - px0), 9);
      ctx.restore();
    }

    // Horizontal coiled spring from wallX to puckX
    drawHorizSpring(ctx, c, wallX + 2, puckX - 8, springY, 10, 9, activeCol);

    // Launcher puck / handle with 3D cushion lip
    const puckW = 16, puckH = 26;
    ctx.save();
    rr(ctx, puckX - puckW / 2, springY - puckH / 2 + 2.5, puckW, puckH, 5);
    ctx.fillStyle = darken(activeCol, 0.38);
    ctx.fill();
    rr(ctx, puckX - puckW / 2, springY - puckH / 2, puckW, puckH, 5);
    ctx.fillStyle = activeCol;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = darken(activeCol, 0.38);
    ctx.stroke();
    ctx.restore();

    // Pull arrow to the right of the puck on active s1
    if (isS1) {
      const arrowLen = Math.min(24, R.x + R.w - 8 - (puckX + puckW / 2));
      if (arrowLen > 8) {
        ctx.save();
        ctx.strokeStyle = activeCol;
        ctx.fillStyle = activeCol;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(puckX + puckW / 2 + 2, springY);
        ctx.lineTo(puckX + puckW / 2 + arrowLen - 5, springY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(puckX + puckW / 2 + arrowLen, springY);
        ctx.lineTo(puckX + puckW / 2 + arrowLen - 7, springY - 4.5);
        ctx.lineTo(puckX + puckW / 2 + arrowLen - 7, springY + 4.5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Crisp notch labels above ruler (avoiding overlap)
    ctx.save();
    ctx.font = font(c, 800, lblSz);
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('0', px0, R.y + 4);
    if (px1 - px0 > 24) {
      ctx.fillStyle = c.s1;
      ctx.fillText(fmt(P.x1), px1, R.y + 4);
    }
    if (px2 - px1 > 26) {
      ctx.fillStyle = gh ? c.s5ink : c.label;
      ctx.fillText(fmt(P.x2) + U_M, Math.min(px2, R.x + R.w - 28), R.y + 4);
    }
    ctx.restore();
  }

  /** Bottom sub-panel: Force-Extension F(x) plot showing triangle U2, trapezoid dU, and hatched error regions. */
  _drawEnergyGraph(ctx, c, v, G, size, animK, ghostK) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const gh = v.ghost;
    const isSetup = !v.method && solved === 0;
    const isS1 = dr === 'useFullStretch' || dr === 'useDeltaXForce' || dr === 'useAverageForce';
    const isS2 = dr === 'useHalfFx' || dr === 'useFullRect' || dr === 'forgetSquareX';
    const isS3 = dr === 'subtractEnergies' || dr === 'useDeltaXSquare' || dr === 'usePeakRectDelta';

    rr(ctx, G.x, G.y, G.w, G.h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    const lblSz = Math.max(13, size - 2);

    // Dynamic bounds covering x2, F2, ghost world
    let rawMaxX = Math.max(P.x2 * 1.18, 0.7);
    if (gh) rawMaxX = Math.max(rawMaxX, gh.P.x2 * 1.18);
    const xMaxPlot = niceCeilDec(rawMaxX);

    let rawMaxY = Math.max(t.F2 * 1.18, 80);
    if (gh) rawMaxY = Math.max(rawMaxY, gh.t.F2 * 1.18);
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
    const padR = 14;
    const titleY = G.y + Math.ceil(lblSz * 0.55) + 5;
    const padT = Math.ceil(lblSz * 1.45) + 16;
    const padB = lblSz + 14;
    const px0 = G.x + padL;
    const py0 = G.y + padT;
    const pw = Math.max(60, G.w - padL - padR);
    const ph = Math.max(50, G.h - padT - padB);

    const sx = (x) => px0 + clamp01(x / xMaxPlot) * pw;
    const sy = (y) => py0 + ph - clamp01(y / yMaxPlot) * ph;

    // Graph title
    ctx.save();
    ctx.font = font(c, 800, lblSz);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('F (N) vs x (m)', G.x + 10, titleY);
    ctx.restore();

    // Light gridlines
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.18);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(px0, sy(yMaxPlot / 2)); ctx.lineTo(px0 + pw, sy(yMaxPlot / 2));
    ctx.moveTo(sx(xMaxPlot / 2), py0); ctx.lineTo(sx(xMaxPlot / 2), py0 + ph);
    ctx.stroke();
    ctx.restore();

    const x0P = sx(0), y0P = sy(0);
    const x1P = sx(P.x1), y1P = sy(t.F1);
    const x2P = sx(P.x2), y2P = sy(t.F2);

    // --- Shaded area fills (animated) ---
    if (isS2) {
      const ax2 = sx(P.x2 * animK), ay2 = sy(t.F2 * animK);
      // True triangle U2
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0P, y0P);
      ctx.lineTo(ax2, y0P);
      ctx.lineTo(ax2, ay2);
      ctx.closePath();
      ctx.fillStyle = alpha(gh ? c.s5ink : c.s2, dr === 'forgetSquareX' ? 0.14 : 0.3);
      ctx.fill();
      ctx.restore();

      // Trap: full rectangle (upper-left excess triangle hatched in --sim-bad)
      if (dr === 'useFullRect') {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x0P, y0P);
        ctx.lineTo(x0P, ay2);
        ctx.lineTo(ax2, ay2);
        ctx.closePath();
        ctx.fillStyle = alpha(c.bad, 0.2);
        ctx.fill();
        ctx.clip();
        hatchPoly(ctx, alpha(c.bad, 0.45), x0P, ay2, ax2 - x0P, y0P - ay2, 9);
        ctx.restore();
        // Re-trace full rectangle outline cleanly
        ctx.save();
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2.2;
        ctx.strokeRect(x0P, ay2, ax2 - x0P, y0P - ay2);
        ctx.restore();
      } else if (dr === 'forgetSquareX') {
        // Show wrong linear height 0.5 * F2 across full width as hatched red band
        const yHalf = sy(0.5 * t.F2);
        ctx.save();
        ctx.fillStyle = alpha(c.bad, 0.18);
        ctx.fillRect(x0P, yHalf, ax2 - x0P, y0P - yHalf);
        hatch(ctx, alpha(c.bad, 0.42), x0P, yHalf, ax2 - x0P, y0P - yHalf, 9);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2;
        ctx.strokeRect(x0P, yHalf, ax2 - x0P, y0P - yHalf);
        ctx.restore();
      }
    } else if (isS3) {
      // Small already-stored triangle U1 (0 to x1)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0P, y0P);
      ctx.lineTo(x1P, y0P);
      ctx.lineTo(x1P, y1P);
      ctx.closePath();
      ctx.fillStyle = alpha(c.s1, 0.22);
      ctx.fill();
      ctx.restore();

      const ax2 = sx(P.x1 + t.dx * animK);
      const ay2 = sy(t.F1 + (t.F2 - t.F1) * animK);

      if (dr === 'subtractEnergies') {
        // Trapezoid dU between x1 and x2
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x1P, y0P);
        ctx.lineTo(ax2, y0P);
        ctx.lineTo(ax2, ay2);
        ctx.lineTo(x1P, y1P);
        ctx.closePath();
        ctx.fillStyle = alpha(gh ? c.s5ink : c.s3, 0.34);
        ctx.fill();
        ctx.strokeStyle = gh ? c.s5ink : c.s3;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();
      } else if (dr === 'useDeltaXSquare') {
        // Claimed small upper triangle above F1
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x1P, y1P);
        ctx.lineTo(ax2, y1P);
        ctx.lineTo(ax2, ay2);
        ctx.closePath();
        ctx.fillStyle = alpha(c.s3, 0.25);
        ctx.fill();
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();
        // Missing base rectangle F1 * dx hatched in --sim-bad
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          ctx.fillStyle = alpha(c.bad, 0.18);
          ctx.fillRect(x1P, y1P, ax2 - x1P, y0P - y1P);
          hatch(ctx, alpha(c.bad, 0.45), x1P, y1P, ax2 - x1P, y0P - y1P, 8);
          ctx.setLineDash([5, 3]);
          ctx.strokeStyle = c.label;
          ctx.lineWidth = 1.8;
          ctx.strokeRect(x1P, y1P, ax2 - x1P, y0P - y1P);
          ctx.restore();
        }
      } else if (dr === 'usePeakRectDelta') {
        // True trapezoid + hatched upper-left excess triangle above the line
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x1P, y0P);
        ctx.lineTo(ax2, y0P);
        ctx.lineTo(ax2, ay2);
        ctx.lineTo(x1P, y1P);
        ctx.closePath();
        ctx.fillStyle = alpha(c.s3, 0.24);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x1P, y1P);
        ctx.lineTo(x1P, ay2);
        ctx.lineTo(ax2, ay2);
        ctx.closePath();
        ctx.fillStyle = alpha(c.bad, 0.22);
        ctx.fill();
        ctx.clip();
        hatchPoly(ctx, alpha(c.bad, 0.48), x1P, ay2, ax2 - x1P, y1P - ay2, 8);
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2.2;
        ctx.strokeRect(x1P, ay2, ax2 - x1P, y0P - ay2);
        ctx.restore();
      }
    }

    // Ghost given-world line & trapezoid outline in What-If
    if (gh) {
      const gx1 = sx(gh.P.x1), gy1 = sy(gh.t.F1);
      const gx2 = sx(gh.P.x2), gy2 = sy(gh.t.F2);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0P, y0P);
      ctx.lineTo(gx2, gy2);
      ctx.lineTo(gx2, y0P);
      ctx.stroke();
      if (isS3) {
        ctx.beginPath();
        ctx.moveTo(gx1, y0P);
        ctx.lineTo(gx1, gy1);
        ctx.stroke();
      }
      ctx.restore();
    }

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
    ctx.fillText(fmt(P.x1), x1P, py0 + ph + 3);
    if (Math.abs(x2P - x1P) > 22) {
      ctx.fillStyle = gh ? c.s5ink : c.label;
      ctx.fillText(fmt(P.x2), x2P, py0 + ph + 3);
    }
    ctx.restore();

    // Dashed vertical guides at x1 and x2
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.7);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x1P, y1P); ctx.lineTo(x1P, y0P);
    ctx.moveTo(x2P, y2P); ctx.lineTo(x2P, y0P);
    ctx.stroke();
    ctx.restore();

    // Active Hooke's law line F = kx
    const lineCol = gh ? c.s5ink : c.s1;
    ctx.save();
    ctx.strokeStyle = lineCol;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0P, y0P);
    ctx.lineTo(x2P, y2P);
    ctx.stroke();
    ctx.restore();

    // Points & step-1 force indicators
    plotDot(ctx, c, x1P, y1P, 4.5, c.s1);
    if (isS1 && v.wrong) {
      const claimYP = sy(cl.F2);
      if (ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = c.label;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(px0, y2P); ctx.lineTo(x2P, y2P);
        ctx.stroke();
        plotDot(ctx, c, x2P, y2P, 5.5, c.bgSurface, c.label, true);
        ctx.restore();
      }
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px0, claimYP); ctx.lineTo(x2P, claimYP);
      ctx.stroke();
      ctx.restore();
      plotDot(ctx, c, x2P, claimYP, 6, c.bad);
    } else if (!isSetup) {
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = gh ? c.s5ink : c.s2;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px0, y2P); ctx.lineTo(x2P, y2P);
      ctx.stroke();
      ctx.restore();
      plotDot(ctx, c, x2P, y2P, 6, gh ? c.s5ink : c.s2);
    } else {
      plotDot(ctx, c, x2P, y2P, 5, c.s2);
    }

    // Compact area tag inside shaded region when room permits
    if ((isS2 && !v.wrong) || (isS3 && !v.wrong)) {
      const tx = isS3 ? (x1P + x2P) / 2 : x0P + (x2P - x0P) * 0.64;
      const ty = isS3 ? y0P - (y0P - y1P) * 0.55 - (y1P - y2P) * 0.2 : y0P - (y0P - y2P) * 0.28;
      const tag = isS3 ? 'dU = ' + fmt(t.dU) + U_J : 'U2 = ' + fmt(t.U2) + U_J;
      ctx.save();
      ctx.font = font(c, 800, lblSz);
      if (ctx.measureText(tag).width < (isS3 ? (x2P - x1P) + 28 : (x2P - x0P) * 0.72)) {
        ctx.fillStyle = c.label;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, tx, ty);
      }
      ctx.restore();
    }

    return { x: x2P, y: y2P };
  }

  /** Working: rimmed lab notebook card with numbered step badges ("really" row outlined dashed). */
  _seColumn(ctx, c, v, Ly, u) {
    let items = pillsFor(v);
    if (!items.length) return;
    const { x, y: cy0, w: cw, h: chh } = Ly.col;
    const size = Ly.px, lineH = size + 5, gap = 8;
    const tabH = size + 16;
    const accent = v.cmp && !v.cmp.method ? c.s5ink : (v.wrong ? c.bad : c.s3);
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

  /** Bottom zone: setup shows 3 rimmed lab summary cards; active steps show a rimmed force/energy meter. */
  _seStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    // Setup: 3 rimmed summary cards (no answer leaks)
    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Spring k', val: fmt(P.k) + U_K, col: c.s1, mystery: false },
        { title: 'Pull notches', val: fmt(P.x1) + ' to ' + fmt(P.x2) + U_M, col: c.s3, mystery: false },
        { title: 'Extra work', val: 'dU = ?', col: c.stroke, mystery: true },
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

    // Active step / solved / what-if: rimmed Force / Energy Comparison Meter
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

    // Overflow past truth cap on traps: hatched in --sim-bad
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

    // Reference pin on overflow traps
    if (M.capMark) {
      const xm = Math.min(bx + bw, Math.max(bx, bx + M.cap * sc));
      ctx.save();
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xm, by - 4);
      ctx.lineTo(xm, by + bh + (hasGhost ? 15 : 4));
      ctx.stroke();
      ctx.restore();
      if (sum * grow > M.cap + 1e-9 && grow > 0.7) {
        drawBadge(ctx, c, 'cross', xm, by + bh / 2, 10, c.bad);
      }
    }
  }
}

/** Draws a tactile coiled helical spring horizontally from xLeft to xRight centered at cy. */
function drawHorizSpring(ctx, c, xLeft, xRight, cy, halfH, turns, col) {
  const w = Math.max(24, xRight - xLeft);
  const neck = Math.min(10, w * 0.1);
  const bodyL = xLeft + neck;
  const bodyW = w - neck * 2;
  const step = bodyW / turns;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.strokeStyle = darken(col, 0.42);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(xLeft, cy);
  ctx.lineTo(bodyL, cy);
  for (let i = 0; i < turns; i++) {
    const x1 = bodyL + (i + 0.25) * step;
    const x2 = bodyL + (i + 0.75) * step;
    ctx.lineTo(x1, cy - halfH);
    ctx.lineTo(x2, cy + halfH);
  }
  ctx.lineTo(xRight - neck, cy);
  ctx.lineTo(xRight, cy);
  ctx.stroke();

  ctx.strokeStyle = lighten(col, 0.22);
  ctx.lineWidth = 2.8;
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
  if (val <= 50) return Math.ceil(val / 10) * 10;
  if (val <= 200) return Math.ceil(val / 25) * 25;
  return Math.ceil(val / 50) * 50;
}

function niceCeilDec(val) {
  return Math.ceil(val * 5) / 5;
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

  // Step 1: peak force F2 split into F1 + (F2 - F1)
  if ((method && mstep === 's1') || (!method && solved === 1)) {
    const cap = Math.max(t.F2, gh ? gh.t.F2 : 0);
    const truePair = [seg(t.F1, c.stroke), seg(t.F2 - t.F1, gh ? c.s5ink : c.s1)];
    if (!v.wrong) {
      return {
        cap, capMark: false, segs: truePair,
        trueSegs: gh ? [seg(gh.t.F1, c.labelMuted), seg(gh.t.F2 - gh.t.F1, c.labelMuted)] : null,
        ghostMuted: true,
        leftText: 'F1 (' + fmt(t.F1) + U_N + ') + extra (' + fmt(t.F2 - t.F1) + U_N + ') = ' + fmt(t.F2) + U_N,
        leftShort: 'F2 = ' + fmt(t.F2) + U_N,
        rightText: 'at x2 = ' + fmt(P.x2) + U_M,
        rightCmp: !!gh,
      };
    }
    return {
      cap: t.F2, capMark: false,
      segs: [seg(Math.max(0, cl.F2), c.bad)],
      trueSegs: [seg(t.F2, c.s1)],
      leftText: 'claimed F2 = ' + fmt(cl.F2) + U_N,
      leftShort: fmt(cl.F2) + U_N,
      leftBad: true,
      rightText: 'really ' + fmt(t.F2) + U_N,
    };
  }

  // Step 2: total stored energy U2
  if ((method && mstep === 's2') || (!method && solved === 2)) {
    const cap = Math.max(t.U2, gh ? gh.t.U2 : 0);
    if (!v.wrong) {
      return {
        cap, capMark: false,
        segs: [seg(t.U2, gh ? c.s5ink : c.s2)],
        trueSegs: gh ? [seg(gh.t.U2, c.labelMuted)] : null,
        ghostMuted: true,
        leftText: 'stored energy U2 = 0.5' + TIMES + fmt(t.F2) + TIMES + fmt(P.x2) + ' = ' + fmt(t.U2) + U_J,
        leftShort: 'U2 = ' + fmt(t.U2) + U_J,
        rightText: 'triangle area',
        rightCmp: !!gh,
      };
    }
    const over = Math.round((cl.U2 - t.U2) * 1e4) / 1e4;
    return {
      cap: t.U2, capMark: over > 0,
      segs: [seg(Math.max(0, cl.U2), c.bad)],
      trueSegs: [seg(t.U2, c.s2)],
      leftText: 'claimed U2 = ' + fmt(cl.U2) + U_J,
      leftShort: fmt(cl.U2) + U_J,
      leftBad: true,
      rightText: over > 0 ? '+' + fmt(over) + U_J + ' too high' : 'really ' + fmt(t.U2) + U_J,
      rightBad: over > 0,
    };
  }

  // Step 3 / end / what-if: total energy U2 split into U1 (already stored) + dU (extra work)
  const cap = Math.max(t.U2, gh ? gh.t.U2 : 0);
  const trueSplit = [seg(t.U1, c.s1), seg(t.dU, gh ? c.s5ink : c.s3)];
  const givenGhost = gh ? [seg(gh.t.U1, c.labelMuted), seg(gh.t.dU, c.labelMuted)] : null;

  if (!v.wrong) {
    return {
      cap, capMark: false,
      segs: trueSplit,
      trueSegs: givenGhost,
      ghostMuted: true,
      leftText: 'U1 (' + fmt(t.U1) + U_J + ') + dU (' + fmt(t.dU) + U_J + ') = ' + fmt(t.U2) + U_J,
      leftShort: fmt(t.U1) + ' + ' + fmt(t.dU) + ' = ' + fmt(t.U2) + U_J,
      rightText: 'extra = ' + fmt(t.dU) + U_J,
      rightCmp: !!gh,
    };
  }
  const diff = Math.round((cl.dU - t.dU) * 1e4) / 1e4;
  return {
    cap: t.dU, capMark: diff > 0,
    segs: [seg(Math.max(0, cl.dU), c.bad)],
    trueSegs: [seg(t.dU, c.s3)],
    leftText: 'claimed dU = ' + fmt(cl.dU) + U_J,
    leftShort: 'dU = ' + fmt(cl.dU) + U_J,
    leftBad: true,
    rightText: diff > 0 ? '+' + fmt(diff) + U_J + ' too high' : 'really ' + fmt(t.dU) + U_J,
    rightBad: diff > 0,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: U2 = ' + fmt(t.U2) + U_J, 'cmp', 9);
    add('what if: dU = ' + fmt(t.dU) + U_J, 'cmp', 9);
  }

  switch (dr) {
    case 'useFullStretch':
      add('F2 = ' + fmt(P.k) + TIMES + fmt(P.x2), 'muted');
      add('F2 = ' + fmt(t.F2) + U_N, 'lawn', 3);
      break;
    case 'useDeltaXForce':
      add('dx = ' + fmt(P.x2) + MINUS + fmt(P.x1) + ' = ' + fmt(t.dx) + U_M, 'muted');
      add('k' + TIMES + 'dx = ' + fmt(cl.F2) + U_N, 'bad');
      add('really k' + TIMES + 'x2 = ' + fmt(t.F2) + U_N, 'really', 2);
      break;
    case 'useAverageForce':
      add('0.5' + TIMES + fmt(P.k) + TIMES + fmt(P.x2) + ' = ' + fmt(cl.F2) + U_N, 'bad');
      add('really F2 = k' + TIMES + 'x2 = ' + fmt(t.F2) + U_N, 'really', 2);
      break;
    case 'useHalfFx':
      add('U2 = 0.5' + TIMES + fmt(t.F2) + TIMES + fmt(P.x2), 's2');
      add('U2 = ' + fmt(t.U2) + U_J, 'lawn', 3);
      break;
    case 'useFullRect':
      add('F2' + TIMES + 'x2 = ' + fmt(t.F2) + TIMES + fmt(P.x2) + ' = ' + fmt(cl.U2) + U_J, 'bad');
      add('really 0.5' + TIMES + 'F2' + TIMES + 'x2 = ' + fmt(t.U2) + U_J, 'really', 2);
      break;
    case 'forgetSquareX':
      add('0.5' + TIMES + fmt(P.k) + TIMES + fmt(P.x2) + ' = ' + fmt(cl.U2) + U_J, 'bad');
      add('really 0.5' + TIMES + 'k' + TIMES + 'x2' + SQ + ' = ' + fmt(t.U2) + U_J, 'really', 2);
      break;
    case 'subtractEnergies':
      add('U1 = 0.5' + TIMES + fmt(P.k) + TIMES + fmt(P.x1) + SQ + ' = ' + fmt(t.U1) + U_J, 's1');
      add('dU = ' + fmt(t.U2) + MINUS + fmt(t.U1) + ' = ' + fmt(t.dU) + U_J, 'lawn', 3);
      break;
    case 'useDeltaXSquare':
      add('dx = ' + fmt(P.x2) + MINUS + fmt(P.x1) + ' = ' + fmt(t.dx) + U_M, 'muted');
      add('0.5' + TIMES + 'k' + TIMES + 'dx' + SQ + ' = ' + fmt(cl.dU) + U_J, 'bad');
      add('really U2' + MINUS + 'U1 = ' + fmt(t.dU) + U_J, 'really', 2);
      break;
    case 'usePeakRectDelta':
      add('dx = ' + fmt(P.x2) + MINUS + fmt(P.x1) + ' = ' + fmt(t.dx) + U_M, 'muted');
      add('F2' + TIMES + 'dx = ' + fmt(t.F2) + TIMES + fmt(t.dx) + ' = ' + fmt(cl.dU) + U_J, 'bad');
      add('really U2' + MINUS + 'U1 = ' + fmt(t.dU) + U_J, 'really', 2);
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

/** Path-safe hatch inside an already-clipped polygon (trailing beginPath prevents bleed). */
function hatchPoly(ctx, col, x, y, w, h, gap = 8) {
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let s = -h; s < w; s += gap) {
    ctx.moveTo(x + s, y + h);
    ctx.lineTo(x + s + h, y);
  }
  ctx.stroke();
  ctx.beginPath();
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
  const P = { ...SpringEnergyProblemScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(SpringEnergyProblemScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return SpringEnergyProblemScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && SpringEnergyProblemScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? SpringEnergyProblemScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['useFullStretch', 'useHalfFx', 'subtractEnergies'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && SpringEnergyProblemScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: SpringEnergyProblemScene.METHODS[cs.method].step };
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
