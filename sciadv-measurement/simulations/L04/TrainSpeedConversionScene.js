/**
 * TrainSpeedConversionScene - q-l04-p01, compound unit conversion (km/h -> m/s), distance & signal clearance.
 * An express train travels at steady speed vKmh (km/h) for t (s) toward a crossing signal post L (m) ahead:
 *   s1  convert speed to SI: v = vKmh * 1000 / 3600 (m/s).
 *       Traps: invertFactor (vKmh * 3600 / 1000), divBy60Only (vKmh * 1000 / 60).
 *   s2  distance covered in t seconds: d = v * t (m).
 *       Traps: mixKmhAndSec (vKmh * t), divSpeedByTime (v / t).
 *   s3  clearance margin before signal post: margin = L - d (m), checked for safe (d <= L) vs overshoot (d > L).
 *       Traps: addDistAndLimit (L + d), subtractKmhFromLimit (L - vKmh).
 *
 * Tactile Quill 3-zone visual metaphor:
 *   - Hero board (left): overhead railway track with metre ruler, express train, and signal post at L m (top),
 *     paired with a semicircular speedometer conversion dial (km/h -> m/s) (bottom-left) and a
 *     distance-vs-signal bar chart (bottom-right).
 *   - Working card (right): rimmed notebook card with numbered 3D badges ("really" row outlined dashed).
 *   - Bottom strip: setup shows 3 rimmed summary cards; active steps show a rimmed speed or clearance meter bar.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, lighten, mix, outBack, drawBadge, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const TIMES = ' ' + String.fromCharCode(215) + ' ';
const DIV = ' ' + String.fromCharCode(247) + ' ';
const NB = String.fromCharCode(160);
const U_KMH = NB + 'km/h';
const U_MS = NB + 'm/s';
const U_M = NB + 'm';
const U_S = NB + 's';
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = {
  s1: 'convertToMs',
  s2: 'speedTimesTime',
  s3: 'subtractDistFromLimit',
  end: 'subtractDistFromLimit',
};

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};
const fmtSigned = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  if (Object.is(r, -0) || r === 0) return '0';
  return (r > 0 ? '+' : '') + String(r);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class TrainSpeedConversionScene extends SimScene {
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A railway unit-conversion diagram on dot grid paper. At the top left, a straight train track with a metre ruler shows an express train travelling toward a crossing signal post. Below the track, a semicircular speedometer dial pairs kilometres per hour with metres per second beside a bar comparison of distance covered against the signal post distance. On the right, a working notebook card lists the chosen method step by step. When a method differs from the truth, red hatched regions and dashed ghost outlines marked really show the true speed, distance, or clearance beside it. A comparison meter at the bottom tracks converted speed or signal clearance. A what-if choice redraws the train, gauge, and bars in the what-if colour with the original given world shown as dashed outlines.';

  static METHODS = {
    invertFactor: { step: 's1' },
    convertToMs: { step: 's1' },
    divBy60Only: { step: 's1' },
    mixKmhAndSec: { step: 's2' },
    divSpeedByTime: { step: 's2' },
    speedTimesTime: { step: 's2' },
    subtractDistFromLimit: { step: 's3' },
    addDistAndLimit: { step: 's3' },
    subtractKmhFromLimit: { step: 's3' },
  };

  static PARAMS = { vKmh: 72, t: 10, L: 250, mPerKm: 1000, sPerHr: 3600, sPerMin: 60 };

  static UNITS = {
    v: 'm/s',
    d: 'm',
    margin: 'm',
    mPerHour: 'm/h',
    overDist: 'm',
  };

  static LABELS = {
    mPerHour: 'distance in 1 hour',
    overDist: 'overshoot past signal',
    v: 'SI speed in m/s',
    d: 'distance covered in t s',
    margin: 'clearance margin L - d',
  };

  /**
   * Pure. No method: true SI speed, distance covered, clearance margin, and safety flag.
   * method: what that method claims.
   * from: { v, d } supports error-carried-forward (ECF) from earlier parts.
   */
  static outcome(params = {}) {
    const p = { ...TrainSpeedConversionScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const num = (key) => {
      const val = Number(p[key]);
      if (!Number.isFinite(val)) throw new Error('train conversion outcome: param ' + key + ' is not a number');
      return val;
    };
    const vKmh = num('vKmh');
    const tSec = num('t');
    const L = num('L');
    const mPerKm = num('mPerKm');
    const sPerHr = num('sPerHr');
    const sPerMin = num('sPerMin');
    if (!(vKmh > 0) || !(tSec > 0) || !(L > 0) || !(mPerKm > 0) || !(sPerHr > 0) || !(sPerMin > 0)) {
      throw new Error('train conversion outcome: require positive params');
    }
    if (method && !TrainSpeedConversionScene.METHODS[method]) {
      throw new Error('train conversion outcome: unknown method ' + method);
    }
    const fin = (key) => (
      from[key] !== null && from[key] !== '' && from[key] !== undefined && Number.isFinite(Number(from[key]))
        ? Number(from[key])
        : null
    );

    const tr = {};
    tr.mPerHour = vKmh * mPerKm;
    tr.v = (vKmh * mPerKm) / sPerHr;
    const fv = fin('v');
    if (fv != null && fv > 0) tr.v = fv;

    tr.d = tr.v * tSec;
    const fd = fin('d');
    if (fd != null && fd > 0) tr.d = fd;

    tr.margin = L - tr.d;
    tr.safe = tr.d <= L + 1e-9;
    tr.overDist = Math.max(0, tr.d - L);

    const cl = { ...tr };
    if (method === 'invertFactor') {
      cl.v = (vKmh * sPerHr) / mPerKm;
    } else if (method === 'divBy60Only') {
      cl.v = (vKmh * mPerKm) / sPerMin;
    } else if (method === 'mixKmhAndSec') {
      cl.d = vKmh * tSec;
    } else if (method === 'divSpeedByTime') {
      cl.d = tr.v / tSec;
    } else if (method === 'addDistAndLimit') {
      cl.margin = L + tr.d;
    } else if (method === 'subtractKmhFromLimit') {
      cl.margin = L - vKmh;
    }

    const out = {};
    for (const key of Object.keys(cl)) out[key] = r9(cl[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._tsView = buildView(null);
    this._tsT = this._tsView.dur;
    this._tsKey = null;
    this._tsSent = true;
    this._tsLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._tsView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._tsT = play ? 0 : v.dur;
    this._tsKey = stateKey(state || {});
    this._tsSent = false;
    if (!play) this._tsSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._tsView && this._tsT < this._tsView.dur; }

  heroPoint() {
    const l = this._tsLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 200, y: 150 };
  }

  update(d) {
    if (!this._tsView || this._tsT >= this._tsView.dur) return;
    this._tsT = Math.min(this._tsView.dur, this._tsT + d);
    if (this._tsT >= this._tsView.dur) this._tsSettle();
  }

  _tsSettle() {
    if (this._tsSent || this._tsKey == null) return;
    this._tsSent = true;
    emitState(this, this._tsKey);
  }

  _tsLayout(v) {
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
    const v = this._tsView;
    const u = v.dur > 0 ? Math.min(1, this._tsT / v.dur) : 1;
    const Ly = this._tsLayout(v);
    this._tsLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._tsBoard(ctx, c, v, Ly, u);
    this._tsColumn(ctx, c, v, Ly, u);
    this._tsStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: legend bar + top railway track & signal post + bottom speedometer dial & bar chart. */
  _tsBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const animK = playing ? easeOut(clamp01((u - 0.12) / 0.48)) : 1;
    const ghostK = v.wrong ? (playing ? outBack(clamp01((u - 0.56) / 0.24)) : 1) : 1;
    const gh = v.ghost;

    const vChg = !!(gh && Math.abs(P.vKmh - gh.P.vKmh) > 1e-6);
    const tChg = !!(gh && Math.abs(P.t - gh.P.t) > 1e-6);
    const lChg = !!(gh && Math.abs(P.L - gh.P.L) > 1e-6);

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend pills (no answer leaks during setup)
    const showV = solved >= 1 && !(v.method && v.mstep === 's1');
    const showM = solved >= 3 && !v.method;
    const ch = chipSize(ctx, c, 'Xy', size).h;

    const legItems = [
      { text: fmt(P.vKmh) + U_KMH, col: vChg ? c.s5ink : c.s1 },
      { text: 't = ' + fmt(P.t) + U_S, col: tChg ? c.s5ink : c.s2 },
    ];
    if (gh) {
      legItems.push({ text: Ly.narrow ? 'orig' : 'orig (dashed)', col: c.labelMuted, outline: true });
    } else if (showM) {
      legItems.push({
        text: t.safe ? 'm = ' + fmtSigned(t.margin) + U_M : 'past +' + fmt(t.overDist) + U_M,
        col: t.safe ? c.s3 : c.bad,
      });
    } else if (showV) {
      legItems.push({ text: 'v = ' + fmt(t.v) + U_MS, col: c.s3 });
    } else {
      legItems.push({ text: 'L = ' + fmt(P.L) + U_M, col: lChg ? c.s5ink : c.stroke });
    }

    let hx = B.x + 12, hy = B.y + 10 + ch / 2;
    for (const it of legItems) {
      const w = chipSize(ctx, c, it.text, size).w;
      if (hx > B.x + 12 && hx + w > B.x + B.w - 12) { hx = B.x + 12; hy += ch + 6; }
      if (it.outline) outlineChip(ctx, c, it.text, hx, hy, size, it.col);
      else pill(ctx, c, it.text, hx, hy, { bg: it.col, size, align: 'left' });
      hx += w + 8;
    }

    // Recessed grid mat below legend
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

    // Split mat vertically: Top Track & Signal Post (~48%), Bottom Speedometer + Comparison Chart (~48%)
    const gap = 8;
    const topH = Math.floor((matH - 12 - gap) * 0.48);
    const botH = matH - 12 - gap - topH;
    const trackR = { x: matX + 6, y: matY + 6, w: matW - 12, h: topH };
    const botY = trackR.y + topH + gap;
    const dialW = Math.floor((matW - 12 - gap) * 0.46);
    const chartW = matW - 12 - gap - dialW;
    const dialR = { x: matX + 6, y: botY, w: dialW, h: botH };
    const chartR = { x: dialR.x + dialW + gap, y: botY, w: chartW, h: botH };

    const hero = this._drawTrackPanel(ctx, c, v, trackR, size, animK, ghostK);
    this._drawSpeedometer(ctx, c, v, dialR, size, animK, ghostK);
    this._drawCompareChart(ctx, c, v, chartR, size, animK, ghostK);

    Ly.heroX = hero.x;
    Ly.heroY = hero.y;
  }

  /** Top sub-panel: straight railway track, metre ruler, express train, and signal post at L m. */
  _drawTrackPanel(ctx, c, v, R, size, animK, ghostK) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const gh = v.ghost;
    const isSetup = !v.method && solved === 0;
    const isS1 = dr === 'convertToMs' || dr === 'invertFactor' || dr === 'divBy60Only';
    const isS2 = dr === 'speedTimesTime' || dr === 'mixKmhAndSec' || dr === 'divSpeedByTime';
    const isS3 = dr === 'subtractDistFromLimit' || dr === 'addDistAndLimit' || dr === 'subtractKmhFromLimit';

    rr(ctx, R.x, R.y, R.w, R.h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    const lblSz = Math.max(13, size - 2);
    const titleY = R.y + Math.ceil(lblSz * 0.55) + 5;
    const padT = Math.ceil(lblSz * 1.45) + 12;
    const padB = lblSz + 14;
    const padL = 16;
    const padR = 20;

    // Panel title
    ctx.save();
    ctx.font = font(c, 800, lblSz);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Railway track & signal (m)', R.x + 10, titleY);
    ctx.restore();

    // Dynamic track scale
    let rawMax = Math.max(P.L * 1.25, t.d * 1.16, 300);
    if (gh) rawMax = Math.max(rawMax, gh.P.L * 1.25, gh.t.d * 1.16);
    if (isS2 && dr === 'mixKmhAndSec') rawMax = Math.max(rawMax, Math.min(cl.d * 1.08, 800));
    const maxTrack = niceCeil(rawMax);

    const tx0 = R.x + padL;
    const tw = Math.max(80, R.w - padL - padR);
    const railY = R.y + R.h - padB - 10;
    const sx = (m) => tx0 + clamp01(m / maxTrack) * tw;

    // Ballast & sleepers
    ctx.save();
    rr(ctx, tx0 - 4, railY - 3, tw + 8, 9, 4);
    ctx.fillStyle = alpha(c.stroke, 0.14);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.lineWidth = 2;
    for (let sxPos = tx0 + 4; sxPos < tx0 + tw; sxPos += 14) {
      ctx.beginPath();
      ctx.moveTo(sxPos, railY - 4);
      ctx.lineTo(sxPos, railY + 6);
      ctx.stroke();
    }
    // Twin steel rails
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(tx0 - 4, railY - 1);
    ctx.lineTo(tx0 + tw + 4, railY - 1);
    ctx.moveTo(tx0 - 4, railY + 3);
    ctx.lineTo(tx0 + tw + 4, railY + 3);
    ctx.stroke();
    ctx.restore();

    // Ghost signal post in What-If when L changed
    const xL = sx(P.L);
    if (gh && Math.abs(gh.P.L - P.L) > 1e-6) {
      const gxL = sx(gh.P.L);
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gxL, R.y + padT + 2);
      ctx.lineTo(gxL, railY - 4);
      ctx.stroke();
      ctx.restore();
    }

    // Active travel ribbon & clearance shading
    const showTravel = !isSetup && !isS1;
    const trainCol = v.wrong
      ? c.bad
      : (showTravel && !t.safe ? c.bad : (gh ? c.s5ink : (isS3 ? c.s3 : (isS2 ? c.s2 : c.s1))));

    const activeD = isSetup ? 0 : (isS1 ? Math.min(P.L * 0.28, 60) * animK : (isS2 && v.wrong ? cl.d * animK : t.d * animK));
    const xTrain = sx(Math.min(activeD, maxTrack));
    const xTrueD = sx(Math.min(t.d, maxTrack));

    // Distance ribbon behind train
    if (showTravel && xTrain > tx0 + 2) {
      const ribY = railY - 10;
      const ribH = 8;
      ctx.save();
      if (isS2 && v.wrong) {
        ctx.fillStyle = alpha(c.bad, 0.25);
        ctx.fillRect(tx0, ribY, xTrain - tx0, ribH);
        hatch(ctx, alpha(c.bad, 0.55), tx0, ribY, xTrain - tx0, ribH, 7);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 1.8;
        ctx.strokeRect(tx0, ribY, xTrain - tx0, ribH);
      } else {
        ctx.fillStyle = alpha(trainCol, 0.35);
        ctx.fillRect(tx0, ribY, xTrain - tx0, ribH);
        ctx.strokeStyle = trainCol;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(tx0, ribY, xTrain - tx0, ribH);
      }
      ctx.restore();
    }

    // Overshoot hatched zone past L when d > L (s2 right / s3 / end / what-if)
    if (showTravel && !v.wrong && !t.safe && xTrain > xL + 2) {
      ctx.save();
      const oy = R.y + padT + 8;
      const oh = railY - oy - 4;
      ctx.fillStyle = alpha(c.bad, 0.16);
      ctx.fillRect(xL, oy, xTrain - xL, oh);
      hatch(ctx, alpha(c.bad, 0.42), xL, oy, xTrain - xL, oh, 8);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(xL, oy, xTrain - xL, oh);
      ctx.restore();
    }

    // Safe clearance gap highlight between d and L on s3 right / end
    if (isS3 && !v.wrong && t.safe && xL > xTrueD + 4) {
      ctx.save();
      const gy = railY - 18;
      ctx.strokeStyle = gh ? c.s5ink : c.s3;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(xTrueD, gy);
      ctx.lineTo(xL, gy);
      ctx.moveTo(xTrueD, gy - 4);
      ctx.lineTo(xTrueD, gy + 4);
      ctx.moveTo(xL, gy - 4);
      ctx.lineTo(xL, gy + 4);
      ctx.stroke();
      ctx.restore();
    }

    // Dashed ghost train in What-If or on s2 wrong trap
    if (gh && showTravel) {
      const gxT = sx(Math.min(gh.t.d, maxTrack));
      drawTrain(ctx, c, gxT, railY - 4, 38, 17, c.labelMuted, true, 0.85);
    } else if (isS2 && v.wrong && ghostK > 0.05) {
      drawTrain(ctx, c, xTrueD, railY - 4, 38, 17, c.label, true, ghostK);
    }

    // Active express train
    const trainFrontX = Math.max(tx0 + 38, xTrain);
    drawTrain(ctx, c, trainFrontX, railY - 4, 42, 18, trainCol, false, 1);

    // Setup dashed arrow showing unknown distance toward signal post
    if (isSetup && xL > trainFrontX + 26) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2;
      const ay = railY - 13;
      ctx.beginPath();
      ctx.moveTo(trainFrontX + 6, ay);
      ctx.lineTo(xL - 8, ay);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = font(c, 700, lblSz);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('d = ?', (trainFrontX + xL) / 2, ay - 3);
      ctx.restore();
    }

    // Signal post at x = L
    const sigLampCol = isSetup || isS1 ? c.s4 || c.s2 : (t.safe ? c.s3 : c.bad);
    const sigTopY = R.y + padT + 14;
    drawSignalPost(ctx, c, xL, sigTopY, railY - 2, sigLampCol);

    // Solid-backed L and d tags above the track (never on the bottom ruler axis)
    const tagSz = Math.max(13, lblSz - 1);
    const tagH = tagSz + 6;
    const drawTrackTag = (text, cxRaw, cy, borderCol, textCol) => {
      ctx.save();
      ctx.font = font(c, 800, tagSz);
      const twTag = Math.ceil(ctx.measureText(text).width) + 10;
      const cx = Math.min(R.x + R.w - twTag / 2 - 6, Math.max(R.x + twTag / 2 + 6, cxRaw));
      rr(ctx, cx - twTag / 2, cy - tagH / 2, twTag, tagH, 5);
      ctx.fillStyle = alpha(c.bgSurface, 0.94);
      ctx.fill();
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = borderCol;
      ctx.stroke();
      ctx.fillStyle = textCol;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx, cy + 0.5);
      ctx.restore();
      return { cx, w: twTag };
    };

    // Solid-backed L and d tags strictly ABOVE the track & train (never dipping onto rails or ruler ticks)
    const maxTagCy = Math.max(R.y + padT + 2, railY - 26 - tagH / 2);
    const lTagY = Math.min(R.y + padT + 4, maxTagCy);
    const lTagCol = gh && v.changed.L ? c.s5ink : c.bad;
    const lBox = drawTrackTag('L=' + fmt(P.L) + 'm', xL, lTagY, lTagCol, lTagCol);

    if (showTravel) {
      const dVal = (isS2 && v.wrong) ? cl.d : t.d;
      const dLabel = 'd=' + fmt(dVal) + 'm';
      const dTagCol = (isS2 && v.wrong) || !t.safe ? c.bad : (gh ? c.s5ink : c.label);
      ctx.save();
      ctx.font = font(c, 800, tagSz);
      const dEstW = Math.ceil(ctx.measureText(dLabel).width) + 10;
      ctx.restore();
      let dTagY = (lTagY + tagH + 3 <= maxTagCy) ? (lTagY + tagH + 3) : lTagY;
      let dCx = (isS2 && v.wrong) ? xTrain : xTrueD;
      // When sharing the single upper row on mobile, keep d tag horizontally clear of L tag
      if (Math.abs(dTagY - lTagY) < tagH + 2 && Math.abs(dCx - lBox.cx) < (dEstW + lBox.w) / 2 + 6) {
        const leftSpot = lBox.cx - (lBox.w + dEstW) / 2 - 6;
        const rightSpot = lBox.cx + (lBox.w + dEstW) / 2 + 6;
        if (dVal <= P.L && leftSpot - dEstW / 2 >= R.x + 6) dCx = leftSpot;
        else if (rightSpot + dEstW / 2 <= R.x + R.w - 6) dCx = rightSpot;
        else dCx = leftSpot;
      }
      drawTrackTag(dLabel, dCx, dTagY, dTagCol, dTagCol);
    }

    // Clean numeric metre ruler ticks along bottom (only 0, mid, max - zero collisions)
    ctx.save();
    ctx.font = font(c, 700, lblSz);
    ctx.textBaseline = 'top';
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.fillText('0', tx0, railY + 8);

    const midLbl = fmt(maxTrack / 2);
    const maxLbl = fmt(maxTrack) + 'm';
    const midX = tx0 + tw / 2;
    const w0 = ctx.measureText('0').width;
    const wMid = ctx.measureText(midLbl).width;
    const wMax = ctx.measureText(maxLbl).width;
    if (midX - wMid / 2 > tx0 + w0 + 12 && midX + wMid / 2 < tx0 + tw - wMax - 12) {
      ctx.textAlign = 'center';
      ctx.fillText(midLbl, midX, railY + 8);
    }

    ctx.textAlign = 'right';
    ctx.fillText(maxLbl, tx0 + tw, railY + 8);
    ctx.restore();

    return { x: trainFrontX - 18, y: railY - 14 };
  }

  /** Bottom-left sub-panel: tactile semicircular speedometer conversion dial (km/h -> m/s). */
  _drawSpeedometer(ctx, c, v, R, size, animK, ghostK) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const gh = v.ghost;
    const isSetup = !v.method && solved === 0;
    const isS1 = dr === 'convertToMs' || dr === 'invertFactor' || dr === 'divBy60Only';

    rr(ctx, R.x, R.y, R.w, R.h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    const lblSz = Math.max(13, size - 2);
    const titleY = R.y + Math.ceil(lblSz * 0.55) + 5;

    ctx.save();
    ctx.font = font(c, 800, lblSz);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Speed gauge', R.x + 8, titleY);
    ctx.restore();

    // Semicircular dial geometry
    const cx = R.x + R.w / 2;
    const padT = Math.ceil(lblSz * 1.45) + 12;
    const footerH = lblSz + 12;
    const availH = Math.max(36, R.h - padT - footerH);
    const rad = Math.max(24, Math.min(R.w * 0.40, availH * 0.88));
    const cy = R.y + padT + rad + 4;

    const maxMs = Math.max(40, niceCeil(Math.max(t.v * 1.3, gh ? gh.t.v * 1.3 : 40)));
    const angOf = (ms) => Math.PI + clamp01(ms / maxMs) * Math.PI;

    // Dial track arc
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, rad, Math.PI, Math.PI * 2);
    ctx.strokeStyle = alpha(c.stroke, 0.22);
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Active filled arc up to current speed
    const activeCol = (isS1 && v.wrong) ? c.bad : (gh ? c.s5ink : c.s1);
    const targetMs = isSetup ? t.v : (isS1 && v.wrong ? Math.min(maxMs, cl.v) : t.v);
    const drawMs = targetMs * (isSetup ? 1 : animK);
    ctx.beginPath();
    ctx.arc(cx, cy, rad, Math.PI, angOf(drawMs));
    ctx.strokeStyle = activeCol;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Tick marks (0, 50%, 100%)
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.6;
    for (let i = 0; i <= 4; i++) {
      const a = Math.PI + (Math.PI * i) / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (rad - 8), cy + Math.sin(a) * (rad - 8));
      ctx.lineTo(cx + Math.cos(a) * (rad + 4), cy + Math.sin(a) * (rad + 4));
      ctx.stroke();
    }

    // Ghost needle (What-If given world or s1 wrong trap true speed)
    if (gh && !isS1) {
      const ga = angOf(gh.t.v);
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ga) * (rad - 6), cy + Math.sin(ga) * (rad - 6));
      ctx.stroke();
      ctx.restore();
    } else if (isS1 && v.wrong && ghostK > 0.05) {
      const ga = angOf(t.v);
      ctx.save();
      ctx.globalAlpha *= ghostK;
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ga) * (rad - 6), cy + Math.sin(ga) * (rad - 6));
      ctx.stroke();
      ctx.restore();
    }

    // Active needle
    const na = angOf(drawMs);
    ctx.strokeStyle = activeCol;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(na) * (rad - 4), cy + Math.sin(na) * (rad - 4));
    ctx.stroke();

    // Hub dot
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = c.label;
    ctx.fill();
    ctx.restore();

    // Bottom readout pill text (km/h -> m/s)
    ctx.save();
    ctx.font = font(c, 800, lblSz);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    const readout = isSetup
      ? fmt(P.vKmh) + ' km/h \u2192 ? m/s'
      : (isS1 && v.wrong
        ? fmt(cl.v) + ' m/s (off!)'
        : fmt(P.vKmh) + ' \u2192 ' + fmt(t.v) + ' m/s');
    ctx.fillStyle = (isS1 && v.wrong) ? c.bad : (gh ? c.s5ink : c.label);
    ctx.fillText(readout, cx, R.y + R.h - 5);
    ctx.restore();
  }

  /** Bottom-right sub-panel: horizontal bar comparison of distance d vs signal post L (and clearance margin). */
  _drawCompareChart(ctx, c, v, G, size, animK, ghostK) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const gh = v.ghost;
    const isSetup = !v.method && solved === 0;
    const isS1 = dr === 'convertToMs' || dr === 'invertFactor' || dr === 'divBy60Only';
    const isS2 = dr === 'speedTimesTime' || dr === 'mixKmhAndSec' || dr === 'divSpeedByTime';
    const isS3 = dr === 'subtractDistFromLimit' || dr === 'addDistAndLimit' || dr === 'subtractKmhFromLimit';

    rr(ctx, G.x, G.y, G.w, G.h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    const lblSz = Math.max(13, size - 2);
    const titleY = G.y + Math.ceil(lblSz * 0.55) + 5;
    const padT = Math.ceil(lblSz * 1.45) + 14;
    const padB = lblSz + 12;

    // Title (use compact form on narrow mobile cards so it never overflows card border)
    ctx.save();
    ctx.font = font(c, 800, lblSz);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let chartTitle = isS1 ? 'SI conversion (m/s)' : 'Distance vs Signal (m)';
    if (G.w < 200 || ctx.measureText(chartTitle).width > G.w - 16) {
      chartTitle = isS1 ? 'SI (m/s)' : 'Dist vs L (m)';
      if (ctx.measureText(chartTitle).width > G.w - 16) {
        chartTitle = isS1 ? 'SI (m/s)' : 'd vs L (m)';
      }
    }
    ctx.fillText(chartTitle, G.x + 8, titleY);
    ctx.restore();

    // Dynamic scale
    let maxVal;
    if (isS1) {
      maxVal = Math.max(t.v * 1.35, 35);
      if (v.wrong) maxVal = Math.max(maxVal, Math.min(cl.v * 1.12, 320));
    } else {
      maxVal = Math.max(P.L * 1.2, t.d * 1.18, 300);
      if (gh) maxVal = Math.max(maxVal, gh.P.L * 1.2, gh.t.d * 1.18);
      if (isS2 && dr === 'mixKmhAndSec') maxVal = Math.max(maxVal, Math.min(cl.d * 1.1, 800));
      if (isS3 && dr === 'addDistAndLimit') maxVal = Math.max(maxVal, cl.margin * 1.1);
    }
    maxVal = niceCeil(maxVal);

    ctx.save();
    ctx.font = font(c, 800, lblSz);
    const neededRowLblW = (isS1 && v.wrong)
      ? Math.ceil(ctx.measureText('claim').width) + 12
      : ((isS1 && gh) ? Math.ceil(ctx.measureText('orig').width) + 12 : 34);
    ctx.restore();
    const padL = Math.max(34, neededRowLblW);
    const padR = 12;
    const px0 = G.x + padL;
    const py0 = G.y + padT;
    const pw = Math.max(40, G.w - padL - padR);
    const ph = Math.max(36, G.h - padT - padB);
    const sx = (val) => px0 + clamp01(val / maxVal) * pw;

    // Light vertical gridline at half
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.18);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx(maxVal / 2), py0);
    ctx.lineTo(sx(maxVal / 2), py0 + ph);
    ctx.stroke();
    ctx.restore();

    const barH = Math.min(20, Math.max(12, Math.floor((ph - 12) / 2)));
    const yRow1 = py0 + 4;
    const yRow2 = py0 + ph - barH - 4;

    if (isS1) {
      // Row 1: True v (m/s)
      const wTrue = sx(t.v * animK) - px0;
      drawHBar(ctx, c, px0, yRow1, wTrue, barH, gh ? c.s5ink : c.s3, false);
      drawRowLabel(ctx, c, 'v', px0 - 6, yRow1 + barH / 2, lblSz, c.label);

      if (v.wrong) {
        const wCl = sx(Math.min(cl.v, maxVal) * animK) - px0;
        drawHBar(ctx, c, px0, yRow2, wCl, barH, c.bad, true);
        drawRowLabel(ctx, c, 'claim', px0 - 6, yRow2 + barH / 2, lblSz, c.bad);
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          dashRect(ctx, c.label, px0, yRow2, sx(t.v) - px0, barH);
          ctx.restore();
        }
      } else {
        // Show km/h raw number scaled for comparison reference or ghost
        if (gh) {
          dashRect(ctx, c.labelMuted, px0, yRow2, sx(gh.t.v) - px0, barH);
          drawRowLabel(ctx, c, 'orig', px0 - 6, yRow2 + barH / 2, lblSz, c.labelMuted);
        }
      }
    } else {
      // Row 1: Signal post L
      const wL = sx(P.L) - px0;
      drawHBar(ctx, c, px0, yRow1, wL, barH, gh && v.changed.L ? c.s5ink : c.s1, false);
      drawRowLabel(ctx, c, 'L', px0 - 6, yRow1 + barH / 2, lblSz, c.label);

      // Row 2: Travel distance d (or claimed d / claimed margin on traps)
      if (isSetup) {
        ctx.save();
        dashRect(ctx, c.labelMuted, px0, yRow2, Math.max(24, wL * 0.55), barH);
        ctx.font = font(c, 700, lblSz);
        ctx.fillStyle = c.labelMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText('d = ?', px0 + 6, yRow2 + barH / 2 + 0.5);
        ctx.restore();
        drawRowLabel(ctx, c, 'd', px0 - 6, yRow2 + barH / 2, lblSz, c.labelMuted);
      } else if (isS2 && v.wrong) {
        const wCl = sx(Math.min(cl.d, maxVal) * animK) - px0;
        drawHBar(ctx, c, px0, yRow2, wCl, barH, c.bad, true);
        drawRowLabel(ctx, c, 'd', px0 - 6, yRow2 + barH / 2, lblSz, c.bad);
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          dashRect(ctx, c.label, px0, yRow2, sx(t.d) - px0, barH);
          ctx.restore();
        }
      } else if (isS3 && v.wrong) {
        const wCl = sx(Math.min(Math.max(0, cl.margin), maxVal) * animK) - px0;
        drawHBar(ctx, c, px0, yRow2, wCl, barH, c.bad, true);
        drawRowLabel(ctx, c, 'm', px0 - 6, yRow2 + barH / 2, lblSz, c.bad);
        if (ghostK > 0.05) {
          ctx.save();
          ctx.globalAlpha *= ghostK;
          dashRect(ctx, c.label, px0, yRow2, sx(Math.max(0, t.margin)) - px0, barH);
          ctx.restore();
        }
      } else {
        const wD = sx(t.d * animK) - px0;
        const dCol = !t.safe ? c.bad : (gh ? c.s5ink : c.s2);
        drawHBar(ctx, c, px0, yRow2, wD, barH, dCol, !t.safe);
        drawRowLabel(ctx, c, 'd', px0 - 6, yRow2 + barH / 2, lblSz, !t.safe ? c.bad : c.label);
        if (gh) {
          dashRect(ctx, c.labelMuted, px0, yRow2, sx(gh.t.d) - px0, barH);
        }
      }

      // Dashed vertical limit line at x = L
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(sx(P.L), py0);
      ctx.lineTo(sx(P.L), py0 + ph);
      ctx.stroke();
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

    // Bottom axis ticks (skip mid tick when plot is narrow or labels would crowd)
    ctx.save();
    ctx.font = font(c, 700, lblSz);
    ctx.fillStyle = c.labelMuted;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText('0', px0, py0 + ph + 3);
    const midStr = fmt(maxVal / 2);
    const maxStr = fmt(maxVal);
    const midX = sx(maxVal / 2);
    const w0 = ctx.measureText('0').width;
    const wMid = ctx.measureText(midStr).width;
    const wMax = ctx.measureText(maxStr).width;
    if (pw >= 150 && (midX - wMid / 2 > px0 + w0 + 10) && (midX + wMid / 2 < px0 + pw - wMax - 10)) {
      ctx.textAlign = 'center';
      ctx.fillText(midStr, midX, py0 + ph + 3);
    }
    ctx.textAlign = 'right';
    ctx.fillText(maxStr, px0 + pw, py0 + ph + 3);
    ctx.restore();
  }

  /** Working: rimmed notebook card with numbered step badges ("really" row outlined dashed). */
  _tsColumn(ctx, c, v, Ly, u) {
    let items = pillsFor(v);
    if (!items.length) return;
    const { x, y: cy0, w: cw, h: chh } = Ly.col;
    const size = Ly.px, lineH = size + 5, gap = 8;
    const tabH = size + 16;
    const accent = v.cmp && !v.cmp.method
      ? (v.truth.safe ? c.s5ink : c.bad)
      : (v.wrong || (!v.truth.safe && (v.mstep === 's3' || v.shown === 'end')) ? c.bad : c.s3);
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

  /** Bottom zone: setup shows 3 rimmed summary cards; active steps show a rimmed speed or clearance meter. */
  _tsStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    // Setup: 3 rimmed summary cards (no answer leaks)
    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Train speed', val: fmt(P.vKmh) + U_KMH, col: c.s1, mystery: false },
        { title: 'Time & signal', val: fmt(P.t) + U_S + ', L=' + fmt(P.L) + U_M, col: c.s2, mystery: false },
        { title: 'SI conversion', val: 'v, d, m = ?', col: c.stroke, mystery: true },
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

    // Active step / solved / what-if: rimmed Speed or Track Clearance Meter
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

    // Overflow past signal post L: hatched in --sim-bad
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

    // Signal-post goalpost pin at L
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

/** Draws a tactile Quill express train with nose cone, windows, and wheels, front nose at frontX. */
function drawTrain(ctx, c, frontX, wheelY, w, h, col, dashed, a) {
  const x0 = frontX - w;
  const y0 = wheelY - h - 2;
  ctx.save();
  ctx.globalAlpha *= a;
  if (dashed) {
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    rr(ctx, x0, y0, w, h, 5);
    ctx.stroke();
    ctx.restore();
    return;
  }
  // 3D shadow lip
  rr(ctx, x0, y0 + 2.5, w, h, 5);
  ctx.fillStyle = darken(col, 0.36);
  ctx.fill();
  // Main carriage body
  rr(ctx, x0, y0, w, h, 5);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = darken(col, 0.36);
  ctx.stroke();
  // Cabin windows
  ctx.fillStyle = alpha(c.bgSurface, 0.88);
  const winW = Math.max(5, Math.floor((w - 16) / 3));
  for (let i = 0; i < 3; i++) {
    rr(ctx, x0 + 5 + i * (winW + 3), y0 + 4, winW, 6, 2);
    ctx.fill();
  }
  // Wheels
  ctx.fillStyle = c.stroke;
  ctx.beginPath();
  ctx.arc(x0 + 10, wheelY, 3.2, 0, Math.PI * 2);
  ctx.arc(frontX - 10, wheelY, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draws a railway crossing signal post at x from topY to botY with a coloured signal lamp. */
function drawSignalPost(ctx, c, x, topY, botY, lampCol) {
  ctx.save();
  ctx.strokeStyle = c.stroke;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, topY + 12);
  ctx.lineTo(x, botY);
  ctx.stroke();
  // Signal housing
  rr(ctx, x - 6, topY, 12, 16, 4);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.72);
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = c.stroke;
  ctx.stroke();
  // Glowing signal lamp
  ctx.beginPath();
  ctx.arc(x, topY + 8, 4, 0, Math.PI * 2);
  ctx.fillStyle = lampCol;
  ctx.fill();
  ctx.restore();
}

function drawHBar(ctx, c, x, y, w, h, col, hatched) {
  const bw = Math.max(2, w);
  ctx.save();
  rr(ctx, x, y + 2, bw, h, 5);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  rr(ctx, x, y, bw, h, 5);
  ctx.fillStyle = hatched ? alpha(col, 0.25) : col;
  ctx.fill();
  if (hatched) {
    hatch(ctx, alpha(col, 0.55), x, y, bw, h, 7);
  }
  rr(ctx, x, y, bw, h, 5);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = darken(col, 0.35);
  ctx.stroke();
  ctx.restore();
}

function drawRowLabel(ctx, c, text, x, y, sz, col) {
  ctx.save();
  ctx.font = font(c, 800, sz);
  ctx.fillStyle = col;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function niceCeil(val) {
  if (val <= 20) return Math.ceil(val / 5) * 5;
  if (val <= 60) return Math.ceil(val / 10) * 10;
  if (val <= 200) return Math.ceil(val / 25) * 25;
  return Math.ceil(val / 50) * 50;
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

  // Step 1: SI speed v (m/s)
  if ((method && mstep === 's1') || (!method && solved === 1)) {
    if (!v.wrong) {
      return {
        cap: Math.max(t.v, gh ? gh.t.v : t.v, 35),
        capMark: false,
        segs: [seg(t.v, gh ? c.s5ink : c.s1)],
        trueSegs: gh ? [seg(gh.t.v, c.labelMuted)] : null,
        ghostMuted: true,
        leftText: 'SI speed v = ' + fmt(P.vKmh) + TIMES + '1000' + DIV + '3600 = ' + fmt(t.v) + U_MS,
        leftShort: 'v = ' + fmt(t.v) + U_MS,
        rightText: fmt(P.vKmh) + U_KMH,
        rightCmp: !!gh,
      };
    }
    return {
      cap: Math.max(t.v * 2, Math.min(cl.v, 300)),
      capMark: false,
      segs: [seg(Math.min(cl.v, 300), c.bad)],
      trueSegs: [seg(t.v, c.s1)],
      leftText: 'claimed v = ' + fmt(cl.v) + U_MS,
      leftShort: 'v = ' + fmt(cl.v) + U_MS,
      leftBad: true,
      rightText: 'really ' + fmt(t.v) + U_MS,
      rightBad: true,
    };
  }

  // Step 2: Distance covered d vs signal post L
  if ((method && mstep === 's2') || (!method && solved === 2)) {
    const cap = P.L;
    if (!v.wrong) {
      return {
        cap, capMark: true,
        segs: [seg(t.d, !t.safe ? c.bad : (gh ? c.s5ink : c.s2))],
        trueSegs: gh ? [seg(gh.t.d, c.labelMuted)] : null,
        ghostMuted: true,
        leftText: 'distance d = ' + fmt(t.v) + U_MS + TIMES + fmt(P.t) + U_S + ' = ' + fmt(t.d) + U_M,
        leftShort: 'd = ' + fmt(t.d) + U_M,
        leftBad: !t.safe,
        rightText: 'signal L = ' + fmt(P.L) + U_M,
        rightBad: !t.safe,
        rightCmp: !!gh && t.safe,
      };
    }
    return {
      cap, capMark: true,
      segs: [seg(Math.min(cl.d, P.L * 2.4), c.bad)],
      trueSegs: [seg(t.d, c.s2)],
      leftText: 'claimed d = ' + fmt(cl.d) + U_M,
      leftShort: 'd = ' + fmt(cl.d) + U_M,
      leftBad: true,
      rightText: 'really ' + fmt(t.d) + U_M,
      rightBad: true,
    };
  }

  // Step 3 / end / what-if: Distance d against signal post L with clearance margin
  const cap = P.L;
  if (!v.wrong) {
    const col = !t.safe ? c.bad : (gh ? c.s5ink : c.s3);
    return {
      cap, capMark: true,
      segs: [seg(t.d, col)],
      trueSegs: gh ? [seg(gh.t.d, c.labelMuted)] : null,
      ghostMuted: true,
      leftText: t.safe
        ? 'clearance m = ' + fmt(P.L) + ' - ' + fmt(t.d) + ' = ' + fmtSigned(t.margin) + U_M + ' (safe)'
        : 'overshoot: d = ' + fmt(t.d) + U_M + ' > L = ' + fmt(P.L) + U_M,
      leftShort: t.safe ? 'm = ' + fmtSigned(t.margin) + U_M : 'past +' + fmt(t.overDist) + U_M,
      leftBad: !t.safe,
      rightText: t.safe ? 'signal L = ' + fmt(P.L) + U_M : '+' + fmt(t.overDist) + U_M + ' past!',
      rightBad: !t.safe,
      rightCmp: !!gh && t.safe,
    };
  }
  return {
    cap: Math.max(P.L, Math.abs(cl.margin)),
    capMark: false,
    segs: [seg(Math.max(1, Math.abs(cl.margin)), c.bad)],
    trueSegs: [seg(Math.max(1, Math.abs(t.margin)), c.s3)],
    leftText: 'claimed m = ' + fmt(cl.margin) + U_M,
    leftShort: 'm = ' + fmt(cl.margin) + U_M,
    leftBad: true,
    rightText: 'really ' + fmt(t.margin) + U_M,
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: v = ' + fmt(t.v) + U_MS + ', d = ' + fmt(t.d) + U_M, 'cmp', 9);
    add('what if: m = ' + fmtSigned(t.margin) + U_M + (t.safe ? ' (safe)' : ' (past!)'), t.safe ? 'cmp' : 'bad', 9);
  }

  switch (dr) {
    case 'convertToMs':
      add(fmt(P.vKmh) + TIMES + '1000 = ' + fmt(t.mPerHour) + ' m/h', 's1');
      add('v = ' + fmt(t.mPerHour) + DIV + '3600 = ' + fmt(t.v) + U_MS, 'lawn', 3);
      break;
    case 'invertFactor':
      add(fmt(P.vKmh) + TIMES + '3.6 = ' + fmt(cl.v) + U_MS, 'bad');
      add('really ' + fmt(P.vKmh) + DIV + '3.6 = ' + fmt(t.v) + U_MS, 'really', 2);
      break;
    case 'divBy60Only':
      add(fmt(t.mPerHour) + DIV + '60 = ' + fmt(cl.v) + ' m/min', 'bad');
      add('really ' + fmt(t.mPerHour) + DIV + '3600 = ' + fmt(t.v) + U_MS, 'really', 2);
      break;
    case 'speedTimesTime':
      add('matched SI: ' + fmt(t.v) + U_MS + ', ' + fmt(P.t) + U_S, 'muted');
      add('d = ' + fmt(t.v) + TIMES + fmt(P.t) + ' = ' + fmt(t.d) + U_M, 'lawn', 3);
      break;
    case 'mixKmhAndSec':
      add('mixed: ' + fmt(P.vKmh) + TIMES + fmt(P.t) + ' = ' + fmt(cl.d) + U_M, 'bad');
      add('really ' + fmt(t.v) + TIMES + fmt(P.t) + ' = ' + fmt(t.d) + U_M, 'really', 2);
      break;
    case 'divSpeedByTime':
      add('v' + DIV + 't = ' + fmt(t.v) + DIV + fmt(P.t) + ' = ' + fmt(cl.d), 'bad');
      add('really v' + TIMES + 't = ' + fmt(t.d) + U_M, 'really', 2);
      break;
    case 'subtractDistFromLimit':
      add('m = ' + fmt(P.L) + ' - ' + fmt(t.d) + ' = ' + fmtSigned(t.margin) + U_M, t.safe ? 'lawn' : 'bad', 3);
      if (t.safe) {
        add('d <= L: safe before post', 'muted', 2);
      } else {
        add('d > L: passes post by ' + fmt(t.overDist) + U_M, 'bad', 3);
      }
      break;
    case 'addDistAndLimit':
      add('L + d = ' + fmt(P.L) + ' + ' + fmt(t.d) + ' = ' + fmt(cl.margin) + U_M, 'bad');
      add('really L - d = ' + fmt(t.margin) + U_M, 'really', 2);
      break;
    case 'subtractKmhFromLimit':
      add('L - v (km/h) = ' + fmt(P.L) + ' - ' + fmt(P.vKmh) + ' = ' + fmt(cl.margin), 'bad');
      add('really L - d = ' + fmt(t.margin) + U_M, 'really', 2);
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
  const P = { ...TrainSpeedConversionScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(TrainSpeedConversionScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return TrainSpeedConversionScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && TrainSpeedConversionScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? TrainSpeedConversionScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['convertToMs', 'speedTimesTime', 'subtractDistFromLimit'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && TrainSpeedConversionScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: TrainSpeedConversionScene.METHODS[cs.method].step };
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
