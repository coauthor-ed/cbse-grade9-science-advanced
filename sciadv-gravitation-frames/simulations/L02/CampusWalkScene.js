/**
 * CampusWalkScene - q-l02-p01, distance vs displacement and average velocity on a right-angle campus walk.
 * Given: east leg E (m), north leg N (m), total time T (s).
 *   s1  total distance walked (m): add both legs (E + N).
 *       Traps: subLegsDist subtracts |N - E|; pythagForDist uses sqrt(E^2 + N^2) (straight shortcut).
 *   s2  magnitude of displacement (m): Pythagorean theorem sqrt(E^2 + N^2).
 *       Traps: sumForDisp uses E + N (total path); diffForDisp subtracts |N - E|.
 *   s3  magnitude of average velocity (m/s): displacement / time.
 *       Traps: distDivTime uses distance / time (average speed); dispTimesTime multiplies disp * T.
 * 3-zone responsive Quill layout:
 *   left hero board: top-down campus grid map (walked L-path + straight displacement arrow) + stopwatch rate bar
 *   right working card: rimmed notebook card with 3D numbered step badges ("really" row outlined dashed)
 *   bottom comparison strip: setup summary tiles (no answer leaks) -> active verification meter with
 *       strictly clipped hatched --sim-bad overflow and dashed true/orig comparison track.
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
const MINUS = ' ' + String.fromCharCode(8722) + ' ';
const SQ = String.fromCharCode(178);
const SQRT = String.fromCharCode(8730);
const DEG = String.fromCharCode(176);
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'addLegsDist', s2: 'pythagDisp', s3: 'dispDivTime', end: 'dispDivTime' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e2) / 1e2;
  return String(Object.is(r, -0) ? 0 : r);
};
const fmtBig = (x) => {
  if (x == null) return '?';
  const n = Number(x);
  if (Math.abs(n) >= 1e6) return fmt(n / 1e6) + 'M';
  if (Math.abs(n) >= 1e4) return fmt(n / 1e3) + 'k';
  return fmt(n);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class CampusWalkScene extends SimScene {
  static CONTINUOUS = false;
  static SETTING = 'field';
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A top-down campus grid map on graph paper showing a right-angle walk from the starting gate east to a corner and then north to the finish flag, together with the straight displacement arrow joining start to finish. Below the map sits a stopwatch rate strip linking total time to the motion rate. On the right, a working card lists the chosen calculation step by step, with a dashed really row whenever a trap method disagrees with the true value. A meter bar at the bottom compares the claimed result against the true value, and a what-if choice redraws the route in the what-if colour with the original route shown as a dashed outline.';

  static METHODS = {
    subLegsDist: { step: 's1' },
    addLegsDist: { step: 's1' },
    pythagForDist: { step: 's1' },
    sumForDisp: { step: 's2' },
    diffForDisp: { step: 's2' },
    pythagDisp: { step: 's2' },
    dispDivTime: { step: 's3' },
    distDivTime: { step: 's3' },
    dispTimesTime: { step: 's3' },
  };

  static PARAMS = { E: 60, N: 80, T: 20 };

  static UNITS = {
    e2: 'm' + SQ,
    n2: 'm' + SQ,
    sumSq: 'm' + SQ,
    legDiff: 'm',
    dist: 'm',
    disp: 'm',
    avgSpeed: 'm/s',
    avgVel: 'm/s',
  };

  static LABELS = {
    e2: 'east leg squared',
    n2: 'north leg squared',
    sumSq: 'sum of squares',
    legDiff: 'difference of legs',
    dist: 'total distance',
    disp: 'displacement magnitude',
    avgSpeed: 'average speed',
    avgVel: 'average velocity magnitude',
  };

  /**
   * Pure. No method: true total distance, displacement magnitude, average speed, and average velocity magnitude.
   * method: what that method claims. from: { dist, disp } supports ECF in final answer form.
   */
  static outcome(params = {}) {
    const p = { ...CampusWalkScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const n = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('campus walk outcome: param ' + k + ' is not a number');
      return v;
    };
    const E = n('E');
    const N = n('N');
    const T = n('T');
    if (!(E > 0) || !(N > 0) || !(T > 0)) {
      throw new Error('campus walk outcome: legs and time must be positive');
    }
    if (method && !CampusWalkScene.METHODS[method]) {
      throw new Error('campus walk outcome: unknown method ' + method);
    }
    const fin = (k) => (
      from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k]))
        ? Number(from[k])
        : null
    );

    const t = {};
    t.e2 = E * E;
    t.n2 = N * N;
    t.sumSq = t.e2 + t.n2;
    t.legDiff = Math.abs(N - E);
    t.dist = E + N;

    const fd = fin('dist');
    if (fd != null && fd > 0) t.dist = fd;

    t.disp = Math.hypot(E, N);
    const fs = fin('disp');
    if (fs != null && fs > 0) t.disp = fs;

    t.avgSpeed = t.dist / T;
    t.avgVel = t.disp / T;

    const c = { ...t };
    if (method === 'subLegsDist') {
      c.dist = t.legDiff;
    } else if (method === 'pythagForDist') {
      c.dist = t.disp;
    } else if (method === 'sumForDisp') {
      c.disp = t.dist;
    } else if (method === 'diffForDisp') {
      c.disp = t.legDiff;
    } else if (method === 'distDivTime') {
      c.avgVel = t.dist / T;
    } else if (method === 'dispTimesTime') {
      c.avgVel = t.disp * T;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._cwView = buildView(null);
    this._cwT = this._cwView.dur;
    this._cwKey = null;
    this._cwSent = true;
    this._cwLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._cwView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._cwT = play ? 0 : v.dur;
    this._cwKey = stateKey(state || {});
    this._cwSent = false;
    if (!play) this._cwSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._cwView && this._cwT < this._cwView.dur; }

  heroPoint() {
    const l = this._cwLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 210, y: 200 };
  }

  update(d) {
    if (!this._cwView || this._cwT >= this._cwView.dur) return;
    this._cwT = Math.min(this._cwView.dur, this._cwT + d);
    if (this._cwT >= this._cwView.dur) this._cwSettle();
  }

  _cwSettle() {
    if (this._cwSent || this._cwKey == null) return;
    this._cwSent = true;
    emitState(this, this._cwKey);
  }

  _cwLayout(v) {
    const shownW = this._canvas?.clientWidth || 680;
    const narrow = !!this.portrait || shownW < 460;
    const need = Math.ceil((13.0 * 680) / Math.max(200, shownW));
    const hasCol = pillsFor(v).length > 0;
    if (narrow) {
      const px = Math.min(24, Math.max(22, need));
      return {
        narrow, px, hasCol,
        board: { x: 12, y: 12, w: hasCol ? 358 : 656, h: 386 },
        col: { x: 380, y: 12, w: 288, h: 386 },
        strip: { x: 12, y: 408, w: 656, h: 98 },
      };
    }
    const px = Math.min(19, Math.max(15, need));
    return {
      narrow, px, hasCol,
      board: { x: 16, y: 14, w: hasCol ? 406 : 648, h: 384 },
      col: { x: 432, y: 14, w: 232, h: 384 },
      strip: { x: 16, y: 410, w: 648, h: 96 },
    };
  }

  draw(ctx, c) {
    const v = this._cwView;
    const u = v.dur > 0 ? Math.min(1, this._cwT / v.dur) : 1;
    const Ly = this._cwLayout(v);
    this._cwLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._cwBoard(ctx, c, v, Ly, u);
    this._cwColumn(ctx, c, v, Ly, u);
    this._cwStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: top-down campus map (walked L-path + displacement arrow) + stopwatch rate strip. */
  _cwBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const popAt = (at) => (playing ? outBack(clamp01((u - at) / 0.25)) : 1);
    const chg = v.changed || {};
    const gh = v.ghost;
    const distChg = !!(gh && Math.abs(t.dist - gh.t.dist) > 1e-6);
    const dispChg = !!(gh && Math.abs(t.disp - gh.t.disp) > 1e-6);
    const velChg = !!(gh && Math.abs(t.avgVel - gh.t.avgVel) > 1e-6);

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend bar: ZERO answer leaks on setup.
    const showDistVal = solved >= 1 && !(v.method && v.mstep === 's1');
    const showDispVal = solved >= 2 && !(v.method && v.mstep !== 's3');
    const distLabel = showDistVal ? 'd = ' + fmt(t.dist) + ' m' : 'East + North';
    const dispLabel = showDispVal ? 's = ' + fmt(t.disp) + ' m' : '90' + DEG + ' turn';
    const ch = chipSize(ctx, c, 'Xy', size).h;

    const legItems = [
      { text: distLabel, col: (showDistVal && distChg) ? c.s5ink : c.s1 },
      { text: dispLabel, col: (showDispVal && dispChg) ? c.s5ink : c.s2 },
    ];
    if (gh) legItems.push({ text: Ly.narrow ? 'orig' : 'orig (dashed)', col: c.labelMuted, outline: true });

    let hx = B.x + 12, hy = B.y + 10 + ch / 2;
    const legRows = [];
    for (const it of legItems) {
      const w = chipSize(ctx, c, it.text, size).w;
      if (hx > B.x + 12 && hx + w > B.x + B.w - 12) { hx = B.x + 12; hy += ch + 6; }
      legRows.push({ ...it, x: hx, y: hy });
      hx += w + 8;
    }
    for (const it of legRows) {
      if (it.outline) outlineChip(ctx, c, it.text, it.x, it.y, size, it.col);
      else pill(ctx, c, it.text, it.x, it.y, { bg: it.col, size, align: 'left' });
    }

    // Recessed map mat underneath the legend
    const matX = B.x + 10, matW = B.w - 20;
    const matY = hy + ch / 2 + 8;
    const matH = B.y + B.h - 10 - matY;

    ctx.save();
    rr(ctx, matX, matY, matW, matH, 12);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.stroke();
    ctx.restore();

    const pad = 8;
    const gap = 8;
    const innerW = matW - pad * 2;
    const innerH = matH - pad * 2 - gap;
    const mapZoneH = Math.round(innerH * 0.72);
    const rateZoneH = innerH - mapZoneH;
    const gx0 = matX + pad;
    const gy0 = matY + pad;
    const rx0 = matX + pad;
    const ry0 = gy0 + mapZoneH + gap;

    const mHero = this._drawCampusMap(ctx, c, {
      x: gx0, y: gy0, w: innerW, h: mapZoneH,
      size, narrow: Ly.narrow,
      P, t, cl, dr, v, gh, chg,
      distChg, dispChg, velChg, popAt, u, playing,
    });

    const rHero = this._drawRateBar(ctx, c, {
      x: rx0, y: ry0, w: innerW, h: rateZoneH,
      size, narrow: Ly.narrow,
      P, t, cl, dr, v, gh, chg,
      velChg, popAt, u, playing,
    });

    if (v.mstep === 's3' || (!v.method && v.shown === 'end')) {
      Ly.heroX = rHero.x;
      Ly.heroY = rHero.y;
    } else {
      Ly.heroX = mHero.x;
      Ly.heroY = mHero.y;
    }
  }

  /** Upper hero zone: top-down campus grid with walked L-path, straight displacement arrow, and trap hatches. */
  _drawCampusMap(ctx, c, o) {
    const { x, y, w, h, size, narrow, P, t, cl, dr, v, gh, chg, distChg, dispChg, popAt, u, playing } = o;
    const isS1 = v.mstep === 's1' || (!v.method && v.solved === 1);
    const isS1Trap = dr === 'subLegsDist' || dr === 'pythagForDist';
    const isS2 = v.mstep === 's2' || (!v.method && v.solved === 2);
    const isS2Trap = dr === 'sumForDisp' || dr === 'diffForDisp';
    const isS3 = v.mstep === 's3' || (!v.method && v.solved >= 3);
    const isS3Trap = dr === 'distDivTime' || dr === 'dispTimesTime';
    const isAnyTrap = isS1Trap || isS2Trap || isS3Trap;

    // Recessed map card
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isAnyTrap ? c.bad : (isS2 || isS3 ? darken(c.s2, 0.1) : alpha(c.stroke, 0.75));
    ctx.stroke();

    // Dynamic grid bounds covering active + ghost worlds
    const maxE = Math.max(P.E, gh ? gh.P.E : 0, 60);
    const maxN = Math.max(P.N, gh ? gh.P.N : 0, 80);
    const step = maxE > 120 || maxN > 120 ? 50 : 20;
    const xMax = Math.ceil((maxE * 1.12) / step) * step;
    const yMax = Math.ceil((maxN * 1.15) / step) * step;

    // Measure left tick width so 390px mobile never clips
    const tickSize = Math.max(13, size - 2);
    ctx.save();
    ctx.font = font(c, 700, tickSize);
    const leftTickW = Math.ceil(ctx.measureText(String(yMax) + ' m').width);
    ctx.restore();

    const padL = leftTickW + 12;
    const padR = 16;
    const padT = Math.max(24, tickSize + 10);
    const padB = Math.max(24, tickSize + 8);
    const plotX = x + padL;
    const plotY = y + padT;
    const plotW = Math.max(80, w - padL - padR);
    const plotH = Math.max(54, h - padT - padB);

    // Uniform scale so right-angle geometry stays visually faithful
    const scale = Math.min(plotW / xMax, plotH / yMax);
    const gridW = scale * xMax;
    const gridH = scale * yMax;
    const ox = plotX + Math.floor((plotW - gridW) / 2);
    const oy = plotY + Math.floor((plotH - gridH) / 2) + gridH; // origin at bottom-left

    const px = (mx) => ox + mx * scale;
    const py = (my) => oy - my * scale;

    // Grid background and major lines
    ctx.save();
    ctx.fillStyle = c.raised;
    ctx.fillRect(ox, oy - gridH, gridW, gridH);
    ctx.strokeStyle = alpha(c.stroke, 0.25);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let gx = 0; gx <= xMax; gx += step) {
      const xx = px(gx);
      ctx.moveTo(xx, oy); ctx.lineTo(xx, oy - gridH);
    }
    for (let gy = 0; gy <= yMax; gy += step) {
      const yy = py(gy);
      ctx.moveTo(ox, yy); ctx.lineTo(ox + gridW, yy);
    }
    ctx.stroke();

    // Axes border
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, oy - gridH, gridW, gridH);
    ctx.restore();

    // Axis ticks (dynamically spaced so labels never collide, right-clamped inside map card)
    ctx.save();
    ctx.font = font(c, 700, tickSize);
    ctx.fillStyle = c.labelMuted;
    ctx.textBaseline = 'top';
    const endXLbl = xMax + ' m';
    const endXW = ctx.measureText(endXLbl).width;
    const endXCenter = Math.min(px(xMax), x + w - 6 - endXW / 2);
    const endXLeft = endXCenter - endXW / 2;
    const minXGap = Math.max(44, endXW + 10);

    // Draw 0 tick at origin
    ctx.textAlign = 'center';
    ctx.fillText('0', px(0), oy + 4);
    let lastXRight = px(0) + ctx.measureText('0').width / 2;

    // Draw intermediate x-ticks only when strictly clear of previous tick and end tick
    const xCount = Math.round(xMax / step);
    const xMult = Math.max(1, Math.ceil(minXGap / Math.max(1, step * scale)));
    for (let i = xMult; i < xCount; i += xMult) {
      const gx = i * step;
      const lbl = String(gx);
      const tw = ctx.measureText(lbl).width;
      const cx = px(gx);
      if (cx - tw / 2 >= lastXRight + 10 && cx + tw / 2 <= endXLeft - 10) {
        ctx.fillText(lbl, cx, oy + 4);
        lastXRight = cx + tw / 2;
      }
    }
    // Draw max x-tick strictly clamped inside right map border
    if (endXLeft >= lastXRight + 8) {
      ctx.fillText(endXLbl, endXCenter, oy + 4);
    }

    // Y-axis ticks (dynamically spaced vertically so labels never touch)
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const minYGap = tickSize + 8;
    const yCount = Math.round(yMax / step);
    const yMult = Math.max(1, Math.ceil(minYGap / Math.max(1, step * scale)));
    let lastY = Infinity;
    for (let j = 0; j <= yCount; j += yMult) {
      const gy = j * step;
      const cy = py(gy);
      if (lastY - cy >= minYGap || j === 0) {
        const lbl = gy === 0 ? '0' : (gy === yMax ? gy + ' m' : String(gy));
        ctx.fillText(lbl, ox - 5, cy);
        lastY = cy;
      }
    }
    if (yCount % yMult !== 0 && lastY - py(yMax) >= minYGap) {
      ctx.fillText(yMax + ' m', ox - 5, py(yMax));
    }
    ctx.restore();

    // Compass mini-badge in top-left of map area (pure ASCII N/E)
    const compX = ox + 16, compY = oy - gridH + 16;
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.8);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(compX, compY + 6); ctx.lineTo(compX, compY - 6);
    ctx.moveTo(compX - 3, compY - 3); ctx.lineTo(compX, compY - 6); ctx.lineTo(compX + 3, compY - 3);
    ctx.stroke();
    ctx.font = font(c, 800, 13);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', compX + 5, compY - 3);
    ctx.restore();

    const p0 = { x: px(0), y: py(0) };
    const pC = { x: px(P.E), y: py(0) };
    const pF = { x: px(P.E), y: py(P.N) };

    // What-If original ghost route (dashed) on the exact same grid
    if (gh && (chg.E || chg.N)) {
      const gC = { x: px(gh.P.E), y: py(0) };
      const gF = { x: px(gh.P.E), y: py(gh.P.N) };
      ctx.save();
      ctx.setLineDash([7, 4]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(gC.x, gC.y);
      ctx.lineTo(gF.x, gF.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(gF.x, gF.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Strictly clipped hatched --sim-bad error regions on traps
    const grow = playing ? easeOut(clamp01((u - 0.12) / 0.45)) : 1;
    if (dr === 'pythagForDist' || dr === 'sumForDisp' || dr === 'distDivTime') {
      // Shaded right-triangle gap between bent L-path and straight displacement
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(pC.x, pC.y);
      ctx.lineTo(pF.x, pF.y);
      ctx.closePath();
      ctx.fillStyle = alpha(c.bad, 0.16);
      ctx.fill();
      ctx.clip();
      hatch(ctx, alpha(c.bad, 0.55), ox, oy - gridH, gridW, gridH, 9);
      ctx.restore();
    } else if (dr === 'subLegsDist' || dr === 'diffForDisp') {
      // Hatched error block along the ignored east leg
      const bx = p0.x, by = p0.y - 16, bw = Math.max(12, pC.x - p0.x), bh = 16;
      ctx.save();
      rr(ctx, bx, by, bw, bh, 4);
      ctx.fillStyle = alpha(c.bad, 0.22);
      ctx.fill();
      hatch(ctx, alpha(c.bad, 0.65), bx, by, bw, bh, 7);
      rr(ctx, bx, by, bw, bh, 4);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.bad;
      ctx.stroke();
      ctx.restore();
    } else if (dr === 'dispTimesTime') {
      // Hatched overload region across the map for wildly multiplied displacement*time
      ctx.save();
      rr(ctx, ox + 2, oy - gridH + 2, gridW - 4, gridH - 4, 6);
      ctx.fillStyle = alpha(c.bad, 0.15);
      ctx.fill();
      hatch(ctx, alpha(c.bad, 0.45), ox + 2, oy - gridH + 2, gridW - 4, gridH - 4, 11);
      ctx.restore();
    }

    // Vector right-angle square marker at corner (E, 0) — pure vector strokes (zero Unicode perp!)
    const sq = Math.min(12, Math.max(7, Math.min(pC.x - p0.x, p0.y - pF.y) * 0.18));
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.85);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pC.x - sq, pC.y);
    ctx.lineTo(pC.x - sq, pC.y - sq);
    ctx.lineTo(pC.x, pC.y - sq);
    ctx.stroke();
    ctx.restore();

    // Walked L-path: (0,0) -> (E,0) -> (E,N)
    const pathCol = (dr === 'sumForDisp' || dr === 'distDivTime')
      ? c.bad
      : ((gh && (chg.E || chg.N)) ? c.s5ink : c.s1);
    const pathDashed = dr === 'pythagForDist' || dr === 'subLegsDist';
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (pathDashed) {
      // Show true L-path as dashed --sim-label outline when s1 trap undercounts it
      ctx.setLineDash([7, 4]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(pC.x, pC.y);
      ctx.lineTo(pF.x, pF.y);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // Cushioned tactile road path
      const totalLen = (pC.x - p0.x) + (pC.y - pF.y);
      const drawLen = isS1 ? totalLen * grow : totalLen;
      const leg1Len = pC.x - p0.x;
      const eEndX = p0.x + Math.min(leg1Len, drawLen);
      const nEndY = drawLen > leg1Len ? pC.y - (drawLen - leg1Len) : pC.y;

      ctx.lineWidth = 4;
      ctx.strokeStyle = darken(pathCol, 0.35);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y + 2);
      ctx.lineTo(eEndX, p0.y + 2);
      if (drawLen > leg1Len) ctx.lineTo(pC.x, nEndY + 2);
      ctx.stroke();

      ctx.lineWidth = 4;
      ctx.strokeStyle = pathCol;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(eEndX, p0.y);
      if (drawLen > leg1Len) ctx.lineTo(pC.x, nEndY);
      ctx.stroke();
    }
    ctx.restore();

    // Straight-line displacement arrow from Gate (0,0) to Finish (E,N)
    const showDispArrow = v.solved >= 2 || isS2 || isS3 || dr === 'pythagForDist';
    if (showDispArrow) {
      const dispCol = (dr === 'pythagForDist' || dr === 'dispTimesTime')
        ? c.bad
        : ((gh && dispChg) ? c.s5ink : c.s2);
      const dispDashed = isS2Trap || dr === 'distDivTime' || dr === 'dispTimesTime';
      const frac = (isS2 && !isS2Trap) ? grow : 1;
      const ax = p0.x + (pF.x - p0.x) * frac;
      const ay = p0.y + (pF.y - p0.y) * frac;
      drawArrow(ctx, p0.x, p0.y, ax, ay, dispDashed ? c.label : dispCol, dispDashed ? 3 : 4, dispDashed);
    } else {
      // Subtle dotted line on setup/s1 without revealing any length
      ctx.save();
      ctx.setLineDash([4, 5]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = alpha(c.labelMuted, 0.45);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(pF.x, pF.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Start (Gate) and Finish markers
    drawPin(ctx, c, p0.x, p0.y, c.s1, 'Start');
    drawPin(ctx, c, pF.x, pF.y, c.s2, 'Finish');

    // Leg dimension tags (strictly separated even when N = 45)
    const dimSz = Math.max(13, size - 2);
    const eTag = fmt(P.E) + ' m E';
    const nTag = fmt(P.N) + ' m N';
    const eMeas = measureTag(ctx, c, eTag, dimSz);
    const nMeas = measureTag(ctx, c, nTag, dimSz);

    // East leg pill: anchored just above the horizontal East leg
    const ePillCY = oy - eMeas.h / 2 - 4;
    const ePillTop = ePillCY - eMeas.h / 2;
    solidTag(ctx, c, eTag, (p0.x + pC.x) / 2, ePillCY, dimSz, {
      bg: alpha(c.bgSurface, 0.94),
      border: (gh && chg.E) ? c.s5ink : c.stroke,
      ink: (gh && chg.E) ? c.s5ink : c.label,
      center: true,
      minX: ox + 4,
      maxX: ox + gridW - 4,
    });

    // North leg pill: placed near upper half of North leg, guaranteed >= 8px strictly above ePillTop
    const nIdealCY = pF.y + Math.min((pC.y - pF.y) * 0.36, nMeas.h / 2 + 8);
    const nMaxCY = ePillTop - nMeas.h / 2 - 8;
    const nMinCY = oy - gridH + nMeas.h / 2 + 4;
    const nPillCY = Math.max(nMinCY, Math.min(nIdealCY, nMaxCY));
    // Prefer placing nTag to the right of pC.x if it fits inside map card; else flush right inside grid
    let nPillX0 = pC.x + 6;
    if (nPillX0 + nMeas.w > x + w - 6) nPillX0 = x + w - 6 - nMeas.w;
    if (nPillX0 < ox + 4) nPillX0 = ox + 4;
    const nPillLeft = nPillX0;
    const nPillTop = nPillCY - nMeas.h / 2;
    const nPillBot = nPillCY + nMeas.h / 2;
    solidTag(ctx, c, nTag, nPillX0, nPillCY, dimSz, {
      bg: alpha(c.bgSurface, 0.94),
      border: (gh && chg.N) ? c.s5ink : c.stroke,
      ink: (gh && chg.N) ? c.s5ink : c.label,
      center: false,
      minX: ox + 4,
      maxX: x + w - 6,
    });

    // Active result callout pill(s) — placed in upper-left open quadrant, strictly clear of y-axis, eTag, and nTag
    const tagSz = Math.max(13, size - 2);
    const realSz = Math.max(13, size - 2);
    const safeMinX = ox + 6;
    const safeMaxX = Math.max(safeMinX + 60, nPillLeft - 6);
    const safeMinY = oy - gridH + 6;
    const safeMaxY = ePillTop - 8;
    const openCX = (safeMinX + safeMaxX) / 2;
    const openCY = safeMinY + Math.min(34, (safeMaxY - safeMinY) * 0.4);

    // Helper: draw trap badge(s) in open upper-left quadrant; include "really" only if it fits without touching nTag or axes
    const drawTrapInMap = (claimTxt, realTxt) => {
      const m1 = measureTag(ctx, c, claimTxt, tagSz);
      const m2 = measureTag(ctx, c, realTxt, realSz);
      const availW = safeMaxX - safeMinX;
      const availH = safeMaxY - safeMinY;
      const canStack = !narrow && m1.w <= availW && m2.w <= availW && (m1.h + m2.h + 8 <= availH);
      if (canStack) {
        const totH = m1.h + 8 + m2.h;
        const topY = Math.max(safeMinY, Math.min(openCY - totH / 2, safeMaxY - totH));
        solidTag(ctx, c, claimTxt, openCX, topY + m1.h / 2, tagSz, {
          bg: c.bad, border: darken(c.bad, 0.35), ink: inkOn(c, c.bad), center: true, tilt: -0.04,
          minX: safeMinX, maxX: safeMaxX,
        });
        solidTag(ctx, c, realTxt, openCX, topY + m1.h + 8 + m2.h / 2, realSz, {
          bg: alpha(c.bgSurface, 0.96), border: c.label, ink: c.label, center: true, dashed: true,
          minX: safeMinX, maxX: safeMaxX,
        });
      } else {
        // Place single compact red claimed pill strictly clear of nTag and y-axis; "really" sits in working card + meter strip
        const cy = (nPillTop - safeMinY >= m1.h + 6)
          ? safeMinY + m1.h / 2 + 2
          : Math.max(safeMinY + m1.h / 2, Math.min(openCY, safeMaxY - m1.h / 2));
        const maxRight = (cy + m1.h / 2 > nPillTop - 4 && cy - m1.h / 2 < nPillBot + 4) ? safeMaxX : (x + w - 6);
        solidTag(ctx, c, claimTxt, Math.min(openCX, maxRight - m1.w / 2), cy, tagSz, {
          bg: c.bad, border: darken(c.bad, 0.35), ink: inkOn(c, c.bad), center: true, tilt: -0.03,
          minX: safeMinX, maxX: Math.max(safeMinX + m1.w, maxRight),
        });
      }
    };

    if (isS1Trap) {
      drawTrapInMap(fmt(cl.dist) + ' m', 'really ' + fmt(t.dist) + ' m');
    } else if (dr === 'addLegsDist' || (!v.method && v.solved === 1)) {
      const bg = distChg ? c.s5ink : c.s3;
      solidTag(ctx, c, 'd = ' + fmt(t.dist) + ' m', openCX, openCY, tagSz, {
        bg, border: darken(bg, 0.35), ink: inkOn(c, bg), center: true,
        minX: safeMinX, maxX: safeMaxX,
      });
    } else if (isS2Trap) {
      drawTrapInMap(fmt(cl.disp) + ' m', 'really ' + fmt(t.disp) + ' m');
    } else if (dr === 'pythagDisp' || (!v.method && v.solved === 2)) {
      const bg = dispChg ? c.s5ink : c.s3;
      solidTag(ctx, c, 's = ' + fmt(t.disp) + ' m', openCX, openCY, tagSz, {
        bg, border: darken(bg, 0.35), ink: inkOn(c, bg), center: true,
        minX: safeMinX, maxX: safeMaxX,
      });
    } else if (isS3Trap) {
      const claimTxt = dr === 'distDivTime' ? fmt(cl.avgVel) + ' m/s' : fmtBig(cl.avgVel);
      drawTrapInMap(claimTxt, 'really ' + fmt(t.avgVel) + ' m/s');
    } else if (isS3) {
      const bg = dispChg ? c.s5ink : c.s2;
      solidTag(ctx, c, 's = ' + fmt(t.disp) + ' m', openCX, openCY, tagSz, {
        bg, border: darken(bg, 0.35), ink: inkOn(c, bg), center: true,
        minX: safeMinX, maxX: safeMaxX,
      });
    } else if (!narrow) {
      // Setup: purely qualitative label (zero answer leaks)
      solidTag(ctx, c, 'campus paths', openCX, openCY, dimSz, {
        bg: alpha(c.bgSurface, 0.92), border: c.stroke, ink: c.labelMuted, center: true,
        minX: safeMinX, maxX: safeMaxX,
      });
    }

    return { x: (p0.x + pF.x) / 2, y: (p0.y + pF.y) / 2 };
  }

  /** Lower hero zone: tactile stopwatch time chip -> average velocity rate readout. */
  _drawRateBar(ctx, c, o) {
    const { x, y, w, h, size, P, t, cl, dr, v, gh, chg, velChg, popAt } = o;
    const isS3Trap = dr === 'distDivTime' || dr === 'dispTimesTime';
    const isS3Active = v.mstep === 's3' || (!v.method && v.shown === 'end');
    const showVel = v.solved >= 3 || isS3Active;
    const popS = popAt(0.24);
    const smallSz = Math.max(13, size - 2);

    rr(ctx, x, y + 3, w, h - 3, 10);
    ctx.fillStyle = mix(c.bgSurface, isS3Trap ? c.bad : c.stroke, 0.4);
    ctx.fill();
    rr(ctx, x, y, w, h - 2, 10);
    ctx.fillStyle = isS3Active ? mix(c.bgSurface, isS3Trap ? c.bad : c.s3, 0.08) : c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isS3Trap ? c.bad : (isS3Active ? darken(c.s3, 0.15) : alpha(c.stroke, 0.8));
    ctx.stroke();

    // Left: Stopwatch time box
    const boxW = Math.min(118, Math.floor(w * 0.34));
    const boxH = Math.min(h - 14, 46);
    const bx0 = x + 10;
    const by0 = y + Math.floor((h - boxH) / 2);
    const timeCol = (gh && chg.T) ? c.s5ink : c.s2;

    rr(ctx, bx0, by0 + 2.5, boxW, boxH, 8);
    ctx.fillStyle = darken(timeCol, 0.35);
    ctx.fill();
    rr(ctx, bx0, by0, boxW, boxH, 8);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(timeCol, 0.25);
    ctx.stroke();

    ctx.font = font(c, 800, smallSz, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('T = ' + fmt(P.T) + ' s', bx0 + boxW / 2, by0 + boxH * 0.36);
    ctx.font = font(c, 700, Math.max(13, smallSz - 1));
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('total time', bx0 + boxW / 2, by0 + boxH * 0.76);

    // Center arrow
    const arrowX1 = bx0 + boxW + 8;
    const arrowX2 = arrowX1 + Math.min(26, Math.max(14, w * 0.07));
    const midY = y + h / 2;
    ctx.save();
    ctx.strokeStyle = isS3Trap ? c.bad : c.labelMuted;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(arrowX1, midY);
    ctx.lineTo(arrowX2, midY);
    ctx.lineTo(arrowX2 - 6, midY - 5);
    ctx.moveTo(arrowX2, midY);
    ctx.lineTo(arrowX2 - 6, midY + 5);
    ctx.stroke();
    ctx.restore();

    // Right: velocity readout
    const rx0 = arrowX2 + 10;
    const rw = Math.max(80, x + w - 10 - rx0);

    if (!showVel) {
      solidTag(ctx, c, '? m/s (avg vel)', rx0 + rw / 2, midY, smallSz, {
        bg: c.bgSurface, border: c.stroke, ink: c.labelMuted, center: true, dashed: true,
        minX: rx0, maxX: rx0 + rw,
      });
      return { x: rx0 + rw / 2, y: midY };
    }

    if (isS3Trap) {
      const ovH = Math.max(36, h - 14);
      const ovY = y + Math.floor((h - ovH) / 2);
      ctx.save();
      rr(ctx, rx0, ovY, rw, ovH, 7);
      ctx.fillStyle = alpha(c.bad, 0.2);
      ctx.fill();
      hatch(ctx, alpha(c.bad, 0.6), rx0, ovY, rw, ovH, 8);
      rr(ctx, rx0, ovY, rw, ovH, 7);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.bad;
      ctx.stroke();
      ctx.restore();

      const claimTxt = fmtBig(cl.avgVel) + ' m/s';
      const realTxt = 'really ' + fmt(t.avgVel) + ' m/s';
      const cSz = Math.max(13, smallSz - 2);
      const rSz = Math.max(13, smallSz - 2);
      const m1 = measureTag(ctx, c, claimTxt, cSz);
      const m2 = measureTag(ctx, c, realTxt, rSz);
      if (m1.w + m2.w + 10 <= rw - 8) {
        const pairW = m1.w + 10 + m2.w;
        const startX = rx0 + (rw - pairW) / 2;
        solidTag(ctx, c, claimTxt, startX + m1.w / 2, midY, cSz, {
          bg: c.bad, border: darken(c.bad, 0.35), ink: inkOn(c, c.bad), center: true,
          minX: rx0 + 2, maxX: rx0 + rw - 2,
        });
        solidTag(ctx, c, realTxt, startX + m1.w + 10 + m2.w / 2, midY, rSz, {
          bg: alpha(c.bgSurface, 0.96), border: c.label, ink: c.label, center: true, dashed: true,
          minX: rx0 + 2, maxX: rx0 + rw - 2,
        });
      } else {
        // Narrow rate bar: show only the single dashed "really" pill cleanly centered (claimed value is on the map & meter)
        const fitSz = m2.w <= rw - 6 ? rSz : Math.max(13, rSz - 2);
        solidTag(ctx, c, realTxt, rx0 + rw / 2, midY, fitSz, {
          bg: alpha(c.bgSurface, 0.96), border: c.label, ink: c.label, center: true, dashed: true,
          minX: rx0 + 2, maxX: rx0 + rw - 2,
        });
      }
      return { x: rx0 + rw / 2, y: midY };
    }

    const ansBg = velChg ? c.s5ink : c.s3;
    ctx.save();
    if (isS3Active && popS !== 1) {
      ctx.translate(rx0 + rw / 2, midY);
      ctx.scale(popS, popS);
      ctx.translate(-(rx0 + rw / 2), -midY);
    }
    solidTag(ctx, c, 'v = ' + fmt(t.avgVel) + ' m/s', rx0 + rw / 2, midY, smallSz, {
      bg: ansBg, border: darken(ansBg, 0.35), ink: inkOn(c, ansBg), center: true,
      minX: rx0, maxX: rx0 + rw,
    });
    ctx.restore();
    return { x: rx0 + rw / 2, y: midY };
  }

  /** Working card (right column): rimmed notebook card with 3D numbered step badges. */
  _cwColumn(ctx, c, v, Ly, u) {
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

  /** Bottom comparison strip: setup summary tiles (no leaks) OR verification meter bar. */
  _cwStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    // Setup: 3 rimmed cards showing ONLY givens (ZERO answer leaks).
    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'East leg', val: fmt(P.E) + ' m', col: c.s1 },
        { title: 'North leg', val: fmt(P.N) + ' m', col: c.s1 },
        { title: 'Total time', val: fmt(P.T) + ' s', col: c.s2 },
      ];
      cards.forEach((cd, i) => {
        const cx0 = S.x + i * (tileW + gap);
        sheet(ctx, c, cx0, S.y, tileW, tileH, 14, mix(c.bgSurface, cd.col, 0.08));
        ctx.font = font(c, 700, Math.max(13, size - 2));
        ctx.fillStyle = c.label;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cd.title, cx0 + tileW / 2, S.y + tileH * 0.33);
        ctx.font = font(c, 800, size + 1, true);
        ctx.fillStyle = c.label;
        ctx.fillText(cd.val, cx0 + tileW / 2, S.y + tileH * 0.72);
      });
      return;
    }

    // Active step / solved / what-if: rimmed Verification Meter
    const M = meterOf(v, c);
    const playing = v.dur > 0 && u < 1;
    const grow = playing ? easeOut(clamp01((u - 0.38) / 0.4)) : 1;
    const ghostA = playing ? clamp01((u - 0.62) / 0.24) : 1;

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
    const hasGhost = M.ghostRatio != null;
    const by = S.y + (hasGhost ? 42 : 47);
    const bh = hasGhost ? 24 : 28;

    // Recessed track
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    // Active bar
    const fillW = Math.max(4, bw * clamp01(M.fillRatio) * grow);
    ctx.save();
    rr(ctx, bx, by + 2, fillW, bh, 7);
    ctx.fillStyle = darken(M.barCol, 0.35);
    ctx.fill();
    rr(ctx, bx, by, fillW, bh - 2, 7);
    ctx.fillStyle = M.barCol;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(M.barCol, 0.35);
    ctx.stroke();
    ctx.restore();

    // Strictly clipped hatched --sim-bad overflow past the true goalpost
    if (M.overflow && fillW > bw * M.capRatio + 2) {
      const xo = bx + bw * M.capRatio;
      const xe = bx + fillW;
      ctx.save();
      rr(ctx, xo, by, xe - xo, bh - 2, 6);
      ctx.clip();
      ctx.fillStyle = alpha(c.bad, 0.35);
      ctx.fillRect(xo, by, xe - xo, bh);
      hatch(ctx, darken(c.bad, 0.25), xo, by, xe - xo, bh, 8);
      ctx.restore();
    }

    // Dashed ghost track underneath for truth (on traps) or orig world (on what-if)
    if (hasGhost && ghostA > 0.02) {
      ctx.save();
      ctx.globalAlpha *= ghostA;
      const gw = Math.max(6, bw * clamp01(M.ghostRatio));
      dashRect(ctx, M.ghostMuted ? c.labelMuted : c.label, bx, by + bh + 4, gw, 10);
      ctx.restore();
    }

    // Target goalpost pin
    const xm = bx + bw * clamp01(M.capRatio);
    ctx.save();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(xm, by - 4);
    ctx.lineTo(xm, by + bh + (hasGhost ? 15 : 4));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(xm, by - 5, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.label;
    ctx.fill();
    ctx.restore();

    if (M.overflow && grow > 0.7) {
      drawBadge(ctx, c, 'cross', xm, by + bh / 2, 10, c.bad);
    }
  }
}

/** Draws a bold vector arrow (solid or dashed). */
function drawArrow(ctx, x1, y1, x2, y2, col, width, dashed) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 2) return;
  const ang = Math.atan2(dy, dx);
  const head = Math.min(13, Math.max(8, len * 0.16));
  ctx.save();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([7, 4]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - Math.cos(ang) * (head * 0.6), y2 - Math.sin(ang) * (head * 0.6));
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(ang - 0.42) * head, y2 - Math.sin(ang - 0.42) * head);
  ctx.lineTo(x2 - Math.cos(ang + 0.42) * head, y2 - Math.sin(ang + 0.42) * head);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Draws a tactile circular map pin. */
function drawPin(ctx, c, px, py, col, label) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(px, py + 1.5, 6.5, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px, py, 6, 0, Math.PI * 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = c.bgSurface;
  ctx.stroke();
  ctx.restore();
}

/** Stacks a red claimed pill above a dashed true pill with guaranteed non-overlapping clearance. */
function stackPairTags(ctx, c, claimTxt, realTxt, cx, cy, claimSz, realSz, bounds) {
  const m1 = measureTag(ctx, c, claimTxt, claimSz);
  const m2 = measureTag(ctx, c, realTxt, realSz);
  const gapY = 7;
  const totH = m1.h + gapY + m2.h;
  let topY = cy - totH / 2;
  if (bounds.minY != null && topY < bounds.minY) topY = bounds.minY;
  if (bounds.maxY != null && topY + totH > bounds.maxY) topY = bounds.maxY - totH;

  solidTag(ctx, c, claimTxt, cx, topY + m1.h / 2, claimSz, {
    bg: c.bad, border: darken(c.bad, 0.35), ink: inkOn(c, c.bad), center: true, tilt: -0.04,
    minX: bounds.minX, maxX: bounds.maxX,
  });
  solidTag(ctx, c, realTxt, cx, topY + m1.h + gapY + m2.h / 2, realSz, {
    bg: alpha(c.bgSurface, 0.96), border: c.label, ink: c.label, center: true, dashed: true,
    minX: bounds.minX, maxX: bounds.maxX,
  });
}

/** Rimmed sheet / card: solid cushion lip below, flat body, darker rim, top-left highlight. */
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

/** Dashed outline chip for 'orig (dashed)' legend tags. */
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

/** Measures a solidTag pill's width and height at the given font size. */
function measureTag(ctx, c, text, size) {
  ctx.save();
  ctx.font = font(c, 800, size, true);
  const tw = ctx.measureText(text).width;
  ctx.restore();
  return { w: Math.ceil(tw + 16), h: size + 10 };
}

/** Solid-backed pill tag with clamping so it never clips outside its container. */
function solidTag(ctx, c, text, cx, cy, size, opt = {}) {
  ctx.save();
  ctx.font = font(c, 800, size, true);
  const tw = ctx.measureText(text).width;
  const h = size + 10;
  const w = Math.ceil(tw + 16);
  let x0 = opt.center ? cx - w / 2 : cx;
  if (opt.minX != null && x0 < opt.minX) x0 = opt.minX;
  if (opt.maxX != null && x0 + w > opt.maxX) x0 = opt.maxX - w;
  const midX = x0 + w / 2;

  ctx.translate(midX, cy);
  if (opt.tilt) ctx.rotate(opt.tilt);
  rr(ctx, -w / 2, -h / 2, w, h, h / 2);
  ctx.fillStyle = opt.bg || alpha(c.bgSurface, 0.94);
  ctx.fill();
  if (opt.dashed) ctx.setLineDash([6, 4]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = opt.border || c.stroke;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = opt.ink || c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

/** One numbered line inside the working notebook card ("really" row outlined dashed). */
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

/** Bottom meter bar specification across steps 1, 2, 3, and what-if. */
function meterOf(v, c) {
  const { P, truth: t, claim: cl, method, mstep, solved, ghost: gh } = v;

  // Step 1: Total distance (m)
  if ((method && mstep === 's1') || (!method && solved === 1)) {
    if (!v.wrong) {
      return {
        capRatio: 0.74, fillRatio: 0.74, barCol: c.s1, overflow: false,
        leftText: fmt(P.E) + ' m + ' + fmt(P.N) + ' m = ' + fmt(t.dist) + ' m',
        leftShort: 'Distance = ' + fmt(t.dist) + ' m',
        rightText: 'distance = ' + fmt(t.dist) + ' m',
      };
    }
    const capR = 0.74;
    const claimR = Math.max(0.08, capR * (cl.dist / t.dist));
    return {
      capRatio: capR, fillRatio: claimR, barCol: c.bad, overflow: false,
      ghostRatio: capR, ghostMuted: false,
      leftText: 'Claimed ' + fmt(cl.dist) + ' m (too short)',
      leftShort: 'Claimed ' + fmt(cl.dist) + ' m',
      leftBad: true,
      rightText: 'really ' + fmt(t.dist) + ' m',
      rightBad: true,
    };
  }

  // Step 2: Displacement magnitude (m)
  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!v.wrong) {
      return {
        capRatio: 0.72, fillRatio: 0.72, barCol: c.s2, overflow: false,
        leftText: SQRT + '(' + fmt(P.E) + SQ + ' + ' + fmt(P.N) + SQ + ') = ' + fmt(t.disp) + ' m',
        leftShort: 'Displacement = ' + fmt(t.disp) + ' m',
        rightText: 'displacement = ' + fmt(t.disp) + ' m',
      };
    }
    if (method === 'sumForDisp') {
      const capR = 0.56;
      const claimR = Math.min(0.96, capR * (cl.disp / t.disp));
      return {
        capRatio: capR, fillRatio: claimR, barCol: c.bad, overflow: true,
        ghostRatio: capR, ghostMuted: false,
        leftText: 'Claimed ' + fmt(cl.disp) + ' m (bent path)',
        leftShort: 'Claimed ' + fmt(cl.disp) + ' m',
        leftBad: true,
        rightText: 'really ' + fmt(t.disp) + ' m',
        rightBad: true,
      };
    }
    // diffForDisp
    const capR = 0.74;
    const claimR = Math.max(0.08, capR * (cl.disp / t.disp));
    return {
      capRatio: capR, fillRatio: claimR, barCol: c.bad, overflow: false,
      ghostRatio: capR, ghostMuted: false,
      leftText: 'Claimed ' + fmt(cl.disp) + ' m (subtracted)',
      leftShort: 'Claimed ' + fmt(cl.disp) + ' m',
      leftBad: true,
      rightText: 'really ' + fmt(t.disp) + ' m',
      rightBad: true,
    };
  }

  // Step 3 / end / what-if: Average velocity magnitude (m/s)
  const velChg = !!(gh && Math.abs(t.avgVel - gh.t.avgVel) > 1e-6);
  if (!v.wrong) {
    const maxV = Math.max(t.avgVel, gh ? gh.t.avgVel : 0, 1) * 1.15;
    return {
      capRatio: t.avgVel / maxV,
      fillRatio: t.avgVel / maxV,
      barCol: velChg ? c.s5ink : c.s3,
      overflow: false,
      ghostRatio: gh ? gh.t.avgVel / maxV : null,
      ghostMuted: true,
      leftText: fmt(t.disp) + ' m' + DIV + fmt(P.T) + ' s = ' + fmt(t.avgVel) + ' m/s',
      leftShort: fmt(t.avgVel) + ' m/s',
      rightText: gh ? 'orig ' + fmt(gh.t.avgVel) + ' m/s' : 'avg vel = ' + fmt(t.avgVel) + ' m/s',
      rightCmp: velChg,
    };
  }

  if (method === 'distDivTime') {
    const capR = 0.54;
    const claimR = Math.min(0.95, capR * (cl.avgVel / t.avgVel));
    return {
      capRatio: capR, fillRatio: claimR, barCol: c.bad, overflow: true,
      ghostRatio: capR, ghostMuted: false,
      leftText: fmt(t.dist) + DIV + fmt(P.T) + ' = ' + fmt(cl.avgVel) + ' m/s (speed)',
      leftShort: fmt(cl.avgVel) + ' m/s (speed)',
      leftBad: true,
      rightText: 'really ' + fmt(t.avgVel) + ' m/s',
      rightBad: true,
    };
  }

  // dispTimesTime
  return {
    capRatio: 0.34, fillRatio: 0.96, barCol: c.bad, overflow: true,
    ghostRatio: 0.34, ghostMuted: false,
    leftText: fmt(t.disp) + TIMES + fmt(P.T) + ' = ' + fmtBig(cl.avgVel),
    leftShort: 'Claimed ' + fmtBig(cl.avgVel),
    leftBad: true,
    rightText: 'really ' + fmt(t.avgVel) + ' m/s',
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: d = ' + fmt(t.dist) + ' m, s = ' + fmt(t.disp) + ' m', 'cmp', 9);
    add('what if: T = ' + fmt(P.T) + ' s', 'cmp', 9);
  }

  switch (dr) {
    case 'addLegsDist':
      add('East leg = ' + fmt(P.E) + ' m, North = ' + fmt(P.N) + ' m', 's1');
      add('d = ' + fmt(P.E) + ' + ' + fmt(P.N) + ' = ' + fmt(t.dist) + ' m', 'lawn', 3);
      break;
    case 'subLegsDist':
      add('|' + fmt(P.N) + MINUS + fmt(P.E) + '| = ' + fmt(cl.dist) + ' m', 'bad');
      add('turning does not erase walked ground', 'bad');
      add('really ' + fmt(P.E) + ' + ' + fmt(P.N) + ' = ' + fmt(t.dist) + ' m', 'really', 2);
      break;
    case 'pythagForDist':
      add(SQRT + '(' + fmt(P.E) + SQ + ' + ' + fmt(P.N) + SQ + ') = ' + fmt(cl.dist) + ' m', 'bad');
      add('that is the straight shortcut, not path', 'bad');
      add('really path d = ' + fmt(P.E) + ' + ' + fmt(P.N) + ' = ' + fmt(t.dist) + ' m', 'really', 2);
      break;
    case 'pythagDisp':
      add(fmt(P.E) + SQ + ' + ' + fmt(P.N) + SQ + ' = ' + fmt(t.sumSq), 's2');
      add('s = ' + SQRT + fmt(t.sumSq) + ' = ' + fmt(t.disp) + ' m', 'lawn', 3);
      break;
    case 'sumForDisp':
      add(fmt(P.E) + ' + ' + fmt(P.N) + ' = ' + fmt(cl.disp) + ' m', 'bad');
      add('that is the bent path, not straight shift', 'bad');
      add('really ' + SQRT + '(' + fmt(P.E) + SQ + '+' + fmt(P.N) + SQ + ') = ' + fmt(t.disp) + ' m', 'really', 2);
      break;
    case 'diffForDisp':
      add('|' + fmt(P.N) + MINUS + fmt(P.E) + '| = ' + fmt(cl.disp) + ' m', 'bad');
      add('legs meet at 90' + DEG + ', not opposite', 'bad');
      add('really ' + SQRT + fmt(t.sumSq) + ' = ' + fmt(t.disp) + ' m', 'really', 2);
      break;
    case 'dispDivTime':
      add('displacement = ' + fmt(t.disp) + ' m, time = ' + fmt(P.T) + ' s', 'muted');
      add('v = ' + fmt(t.disp) + DIV + fmt(P.T) + ' = ' + fmt(t.avgVel) + ' m/s', 'lawn', 3);
      break;
    case 'distDivTime':
      add(fmt(t.dist) + DIV + fmt(P.T) + ' = ' + fmt(cl.avgVel) + ' m/s', 'bad');
      add('distance' + DIV + 'time is average speed', 'bad');
      add('really ' + fmt(t.disp) + DIV + fmt(P.T) + ' = ' + fmt(t.avgVel) + ' m/s', 'really', 2);
      break;
    case 'dispTimesTime':
      add(fmt(t.disp) + TIMES + fmt(P.T) + ' = ' + fmtBig(cl.avgVel) + ' m' + TIMES + 's', 'bad');
      add('multiplied instead of dividing by time', 'bad');
      add('really ' + fmt(t.disp) + DIV + fmt(P.T) + ' = ' + fmt(t.avgVel) + ' m/s', 'really', 2);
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

/** Strictly clipped diagonal hatch (clears path before restore so caller strokes never leak). */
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
  const P = { ...CampusWalkScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(CampusWalkScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return CampusWalkScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && CampusWalkScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? CampusWalkScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['addLegsDist', 'pythagDisp', 'dispDivTime'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && CampusWalkScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: CampusWalkScene.METHODS[cs.method].step };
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
  const dur = method ? 1.4 : 0;
  return { P, truth, upTo, method, mstep, shown, solved, draw, claim, wrong, cmp, ghost, changed, dur };
}
