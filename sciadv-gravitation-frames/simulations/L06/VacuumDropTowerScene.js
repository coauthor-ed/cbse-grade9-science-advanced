/**
 * VacuumDropTowerScene - q-l06-p01, free fall in an evacuated vacuum drop tower.
 * Given: heavy iron ball mass M (kg), light sphere mass m (kg), gravitational acceleration g (m/s^2),
 *        fall time t (s), tower release height H (m).
 *   s1  final speed of heavy ball after t s (m/s): g * t (mass-independent in vacuum).
 *       Traps: massScalesSpeed uses (M / m) * g * t; constSpeedG takes g as constant speed.
 *   s2  distance fallen from rest in t s (m): 0.5 * vFinal * t (triangle area on v-t graph).
 *       Traps: fullVt uses vFinal * t (full rectangle); halfVNoT takes 0.5 * vFinal without multiplying by t.
 *   s3  height of the light sphere above the floor after t s (m): H - distFall (same drop as heavy ball).
 *       Traps: lightFallsLess divides distFall by (M / m) before subtracting; reportDistFall reports distFall itself.
 * 3-zone responsive Quill layout:
 *   left hero board: evacuated vacuum drop tower (strobe snapshots of heavy & light spheres) + v-t graph triangle area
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
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'mulGt', s2: 'halfVt', s3: 'subFromHeight', end: 'subFromHeight' };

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

export class VacuumDropTowerScene extends SimScene {
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'An evacuated glass vacuum drop tower on a lab bench showing a heavy iron ball and a light hollow sphere released together from the top bar with equal-time strobe snapshots beside a height ruler, paired with a speed-versus-time graph whose shaded triangle represents distance fallen. On the right, a working card lists the chosen calculation step by step, with a dashed really row whenever a trap method disagrees with the true value. A meter bar at the bottom compares the claimed result against the true value, and a what-if choice redraws the active drop in the what-if colour with the original drop shown as a dashed outline.';

  static METHODS = {
    massScalesSpeed: { step: 's1' },
    mulGt: { step: 's1' },
    constSpeedG: { step: 's1' },
    fullVt: { step: 's2' },
    halfVNoT: { step: 's2' },
    halfVt: { step: 's2' },
    subFromHeight: { step: 's3' },
    lightFallsLess: { step: 's3' },
    reportDistFall: { step: 's3' },
  };

  static PARAMS = { M: 4, m: 1, g: 10, t: 3, H: 100 };

  static UNITS = {
    massRatio: '',
    vFinal: 'm/s',
    vAvg: 'm/s',
    distFall: 'm',
    hRem: 'm',
  };

  static LABELS = {
    massRatio: 'mass ratio',
    vFinal: 'final speed',
    vAvg: 'average speed',
    distFall: 'distance fallen',
    hRem: 'height above floor',
  };

  /**
   * Pure. No method: true final speed, average speed, distance fallen, and height remaining above floor.
   * method: what that method claims. from: { vFinal, distFall } supports ECF in final answer form.
   */
  static outcome(params = {}) {
    const p = { ...VacuumDropTowerScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const num = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('vacuum drop outcome: param ' + k + ' is not a number');
      return v;
    };
    const M = num('M');
    const m = num('m');
    const g = num('g');
    const tSec = num('t');
    const H = num('H');
    if (!(M > 0) || !(m > 0) || !(g > 0) || !(tSec > 0) || !(H > 0)) {
      throw new Error('vacuum drop outcome: masses, gravity, time, and height must be positive');
    }
    if (method && !VacuumDropTowerScene.METHODS[method]) {
      throw new Error('vacuum drop outcome: unknown method ' + method);
    }
    const fin = (k) => (
      from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k]))
        ? Number(from[k])
        : null
    );

    const tr = {};
    tr.massRatio = M / m;
    tr.vFinal = g * tSec;
    const fv = fin('vFinal');
    if (fv != null && fv > 0) tr.vFinal = fv;

    tr.vAvg = tr.vFinal / 2;
    tr.distFall = tr.vAvg * tSec;
    const fd = fin('distFall');
    if (fd != null && fd > 0) tr.distFall = fd;

    tr.hRem = H - tr.distFall;

    const cl = { ...tr };
    if (method === 'massScalesSpeed') {
      cl.vFinal = tr.massRatio * g * tSec;
    } else if (method === 'constSpeedG') {
      cl.vFinal = g;
    } else if (method === 'fullVt') {
      cl.distFall = tr.vFinal * tSec;
    } else if (method === 'halfVNoT') {
      cl.distFall = tr.vAvg;
    } else if (method === 'lightFallsLess') {
      cl.hRem = H - (tr.distFall / tr.massRatio);
    } else if (method === 'reportDistFall') {
      cl.hRem = tr.distFall;
    }

    const out = {};
    for (const key of Object.keys(cl)) out[key] = r9(cl[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._vtView = buildView(null);
    this._vtT = this._vtView.dur;
    this._vtKey = null;
    this._vtSent = true;
    this._vtLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._vtView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._vtT = play ? 0 : v.dur;
    this._vtKey = stateKey(state || {});
    this._vtSent = false;
    if (!play) this._vtSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._vtView && this._vtT < this._vtView.dur; }

  heroPoint() {
    const l = this._vtLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 210, y: 200 };
  }

  update(d) {
    if (!this._vtView || this._vtT >= this._vtView.dur) return;
    this._vtT = Math.min(this._vtView.dur, this._vtT + d);
    if (this._vtT >= this._vtView.dur) this._vtSettle();
  }

  _vtSettle() {
    if (this._vtSent || this._vtKey == null) return;
    this._vtSent = true;
    emitState(this, this._vtKey);
  }

  _vtLayout(v) {
    const shownW = this._canvas?.clientWidth || 680;
    const narrow = !!this.portrait || shownW < 460;
    const need = Math.ceil((13.0 * 680) / Math.max(200, shownW));
    const hasCol = pillsFor(v).length > 0;
    if (narrow) {
      const px = Math.min(23, Math.max(20, need));
      return {
        narrow, px, hasCol,
        board: { x: 12, y: 12, w: hasCol ? 360 : 656, h: 386 },
        col: { x: 382, y: 12, w: 286, h: 386 },
        strip: { x: 12, y: 408, w: 656, h: 98 },
      };
    }
    const px = Math.min(18, Math.max(15, need));
    return {
      narrow, px, hasCol,
      board: { x: 16, y: 14, w: hasCol ? 408 : 648, h: 384 },
      col: { x: 434, y: 14, w: 230, h: 384 },
      strip: { x: 16, y: 410, w: 648, h: 96 },
    };
  }

  draw(ctx, c) {
    const v = this._vtView;
    const u = v.dur > 0 ? Math.min(1, this._vtT / v.dur) : 1;
    const Ly = this._vtLayout(v);
    this._vtLay = Ly;
    drawBackdrop(ctx, c, 'grid');
    this._vtBoard(ctx, c, v, Ly, u);
    this._vtColumn(ctx, c, v, Ly, u);
    this._vtStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: evacuated vacuum drop tower (left) + v-t graph triangle area (right). */
  _vtBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const popAt = (at) => (playing ? outBack(clamp01((u - at) / 0.25)) : 1);
    const chg = v.changed || {};
    const gh = v.ghost;
    const vChg = !!(gh && Math.abs(t.vFinal - gh.t.vFinal) > 1e-6);
    const dChg = !!(gh && Math.abs(t.distFall - gh.t.distFall) > 1e-6);
    const hChg = !!(gh && Math.abs(t.hRem - gh.t.hRem) > 1e-6);

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend bar: ZERO answer leaks on setup.
    const showV = solved >= 1 && !(v.method && v.mstep === 's1');
    const showD = solved >= 2 && !(v.method && v.mstep !== 's3');
    const lbl1 = showV ? 'v = ' + fmt(t.vFinal) + ' m/s' : 'Vacuum tube';
    const lbl2 = showD ? 'd = ' + fmt(t.distFall) + ' m' : '0% air drag';
    const ch = chipSize(ctx, c, 'Xy', size).h;

    const legItems = [
      { text: lbl1, col: (showV && vChg) ? c.s5ink : c.s1 },
      { text: lbl2, col: (showD && dChg) ? c.s5ink : c.s2 },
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

    // Recessed lab mat underneath the legend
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

    const pad = 7;
    const gap = 8;
    const innerW = matW - pad * 2 - gap;
    const innerH = matH - pad * 2;
    const towerW = Math.round(innerW * 0.52);
    const graphW = innerW - towerW;
    const tx0 = matX + pad;
    const ty0 = matY + pad;
    const gx0 = tx0 + towerW + gap;
    const gy0 = ty0;

    const tHero = this._drawDropTower(ctx, c, {
      x: tx0, y: ty0, w: towerW, h: innerH,
      size, narrow: Ly.narrow,
      P, t, cl, dr, v, gh, chg,
      vChg, dChg, hChg, popAt, u, playing,
    });

    const gHero = this._drawVTGraph(ctx, c, {
      x: gx0, y: gy0, w: graphW, h: innerH,
      size, narrow: Ly.narrow,
      P, t, cl, dr, v, gh, chg,
      vChg, dChg, hChg, popAt, u, playing,
    });

    if (v.mstep === 's1' || v.mstep === 's2') {
      Ly.heroX = gHero.x;
      Ly.heroY = gHero.y;
    } else {
      Ly.heroX = tHero.x;
      Ly.heroY = tHero.y;
    }
  }

  /** Left hero panel: evacuated vacuum drop tower with side-by-side heavy iron ball & light sphere. */
  _drawDropTower(ctx, c, o) {
    const { x, y, w, h, size, P, t, cl, dr, v, gh, chg, dChg, hChg, u, playing } = o;
    const isS1Trap = dr === 'massScalesSpeed' || dr === 'constSpeedG';
    const isS2Trap = dr === 'fullVt' || dr === 'halfVNoT';
    const isS3Trap = dr === 'lightFallsLess' || dr === 'reportDistFall';
    const isS3Active = v.mstep === 's3' || (!v.method && v.shown === 'end');
    const isTowerTrap = isS3Trap || isS2Trap || dr === 'massScalesSpeed';
    const compact = w < 195;

    // Outer recessed card
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isTowerTrap ? c.bad : (isS3Active ? darken(c.s3, 0.15) : alpha(c.stroke, 0.75));
    ctx.stroke();

    const titleSz = Math.max(13, size - 3);
    const titleY = y + Math.max(13, titleSz * 0.75);
    ctx.font = font(c, 800, titleSz);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(compact ? 'Drop tower' : 'Vacuum drop tower', x + w / 2, titleY);

    // Measure left height ruler ticks dynamically
    const tickSz = Math.max(13, size - 2);
    const maxH = Math.max(P.H, gh ? gh.P.H : 0, 100);
    ctx.save();
    ctx.font = font(c, 700, tickSz);
    const tickW = Math.ceil(ctx.measureText(fmt(maxH) + 'm').width);
    ctx.restore();

    const padL = tickW + 10;
    const padR = 10;
    const padT = Math.max(26, titleY - y + titleSz * 0.7 + 6);
    const padB = 26;
    const tubeX = x + padL;
    const tubeY = y + padT;
    const tubeW = Math.max(66, w - padL - padR);
    const tubeH = Math.max(88, h - padT - padB);

    const yOfH = (heightAboveFloor) => tubeY + tubeH * (1 - clamp01(heightAboveFloor / maxH));
    const yTop = yOfH(P.H);
    const yFloor = tubeY + tubeH;

    // Glass vacuum chamber backdrop
    ctx.save();
    rr(ctx, tubeX, tubeY, tubeW, tubeH, 8);
    ctx.fillStyle = mix(c.raised, c.s2, 0.05);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.8);
    ctx.stroke();
    // Subtle vertical glass sheen
    ctx.fillStyle = alpha(c.bgSurface, 0.38);
    ctx.fillRect(tubeX + 4, tubeY + 4, 6, tubeH - 8);
    // Floor slab
    ctx.fillStyle = mix(c.stroke, c.bgSurface, 0.35);
    ctx.fillRect(tubeX + 1, yFloor - 5, tubeW - 2, 5);
    ctx.restore();

    // Ruler ticks on left of chamber
    ctx.save();
    ctx.font = font(c, 700, tickSz);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const hStep = maxH >= 100 ? 50 : 25;
    for (let hh = 0; hh <= maxH; hh += hStep) {
      const yy = yOfH(hh);
      ctx.strokeStyle = alpha(c.stroke, 0.55);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tubeX - 4, yy);
      ctx.lineTo(tubeX + 2, yy);
      ctx.stroke();
      ctx.fillText(hh === maxH ? hh + 'm' : String(hh), tubeX - 6, yy);
    }
    ctx.restore();

    const heavyX = tubeX + tubeW * 0.27;
    const lightX = tubeX + tubeW * 0.73;
    const heavyR = Math.min(12, Math.max(8, 6.5 + Math.sqrt(P.M) * 1.9));
    const lightR = Math.min(8, Math.max(6, 5.5 + Math.sqrt(P.m) * 1.3));
    const maxHeavyY = yFloor - 5 - heavyR - 1;
    const maxLightY = yFloor - 5 - lightR - 1;

    const grow = playing ? easeOut(clamp01((u - 0.1) / 0.55)) : 1;
    const isSetup = !v.method && v.solved === 0;
    const showFall = !isSetup;

    // What-If original dashed ghost outlines (drawn BEFORE active balls & labels)
    if (gh && showFall) {
      const gY = yOfH(gh.t.hRem);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.moveTo(tubeX + 4, gY);
      ctx.lineTo(tubeX + tubeW - 4, gY);
      ctx.stroke();
      const gHeavyR = Math.min(13, Math.max(8, 7 + Math.sqrt(gh.P.M) * 2.1));
      ctx.beginPath();
      ctx.arc(heavyX, gY, gHeavyR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(lightX, gY, lightR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Release bar at top
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.7);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tubeX + 4, yTop);
    ctx.lineTo(tubeX + tubeW - 4, yTop);
    ctx.stroke();
    ctx.restore();

    if (isSetup) {
      // Setup: both spheres poised at the top release bar (ZERO answer leaks!)
      drawSphere(ctx, c, heavyX, yTop + heavyR + 2, heavyR, c.s1, true);
      drawSphere(ctx, c, lightX, yTop + lightR + 2, lightR, c.s2, false);
      // Mass labels below bottom of tube with guaranteed horizontal gap
      drawLaneLabels(ctx, c, fmt(P.M) + 'kg', fmt(P.m) + 'kg', heavyX, lightX, yFloor + 7, tubeX, tubeW, compact ? 13 : Math.min(15, Math.max(13, size - 2)), c.label);
      // Qualitative drop arrows
      drawSmallDownArrow(ctx, heavyX, yTop + heavyR * 2 + 10, yTop + heavyR * 2 + 30, alpha(c.s1, 0.7));
      drawSmallDownArrow(ctx, lightX, yTop + lightR * 2 + 10, yTop + lightR * 2 + 30, alpha(c.s2, 0.7));
      return { x: tubeX + tubeW / 2, y: tubeY + tubeH * 0.4 };
    }

    // Active / solved / trap positions
    const trueY = yOfH(P.H - t.distFall * grow);
    let heavyY = trueY;
    let lightY = trueY;

    if (dr === 'massScalesSpeed') {
      // Heavy ball claimed way below light ball (clamped above floor slab)
      const claimDrop = Math.min(P.H, t.distFall * P.M / P.m);
      heavyY = Math.min(maxHeavyY, yOfH(P.H - claimDrop * grow));
      lightY = Math.min(maxLightY, trueY);
      // Hatched --sim-bad error zone between true and claimed heavy position
      const hy1 = Math.min(trueY, heavyY), hy2 = Math.min(yFloor - 5, Math.max(trueY, heavyY));
      if (hy2 - hy1 > 4) {
        ctx.save();
        ctx.fillStyle = alpha(c.bad, 0.2);
        ctx.fillRect(tubeX + 3, hy1, tubeW * 0.5 - 3, hy2 - hy1);
        hatch(ctx, alpha(c.bad, 0.6), tubeX + 3, hy1, tubeW * 0.5 - 3, hy2 - hy1, 8);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2;
        ctx.strokeRect(tubeX + 3, hy1, tubeW * 0.5 - 3, hy2 - hy1);
        ctx.restore();
      }
      // Dashed true outline for heavy ball
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.arc(heavyX, trueY, heavyR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (dr === 'fullVt') {
      // Overshoot drop claimed (v*t)
      const claimH = Math.max(0, P.H - cl.distFall * grow);
      const claimY = yOfH(claimH);
      heavyY = claimY;
      lightY = claimY;
      const hy1 = Math.min(trueY, claimY), hy2 = Math.max(trueY, claimY);
      if (hy2 - hy1 > 4) {
        ctx.save();
        ctx.fillStyle = alpha(c.bad, 0.2);
        ctx.fillRect(tubeX + 3, hy1, tubeW - 6, hy2 - hy1);
        hatch(ctx, alpha(c.bad, 0.6), tubeX + 3, hy1, tubeW - 6, hy2 - hy1, 8);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2;
        ctx.strokeRect(tubeX + 3, hy1, tubeW - 6, hy2 - hy1);
        ctx.restore();
      }
      // Dashed true drop level
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.moveTo(tubeX + 4, trueY);
      ctx.lineTo(tubeX + tubeW - 4, trueY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (dr === 'halfVNoT') {
      // Short fall claimed (0.5*v only)
      const claimY = yOfH(P.H - cl.distFall * grow);
      heavyY = claimY;
      lightY = claimY;
      const hy1 = Math.min(trueY, claimY), hy2 = Math.max(trueY, claimY);
      if (hy2 - hy1 > 4) {
        ctx.save();
        ctx.fillStyle = alpha(c.bad, 0.2);
        ctx.fillRect(tubeX + 3, hy1, tubeW - 6, hy2 - hy1);
        hatch(ctx, alpha(c.bad, 0.6), tubeX + 3, hy1, tubeW - 6, hy2 - hy1, 8);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2;
        ctx.strokeRect(tubeX + 3, hy1, tubeW - 6, hy2 - hy1);
        ctx.restore();
      }
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.moveTo(tubeX + 4, trueY);
      ctx.lineTo(tubeX + tubeW - 4, trueY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (dr === 'lightFallsLess') {
      // Light sphere stranded high up while heavy ball falls to trueY
      heavyY = trueY;
      lightY = yOfH(P.H - (t.distFall / t.massRatio) * grow);
      const hy1 = Math.min(lightY, trueY), hy2 = Math.max(lightY, trueY);
      if (hy2 - hy1 > 4) {
        ctx.save();
        ctx.fillStyle = alpha(c.bad, 0.22);
        ctx.fillRect(tubeX + tubeW * 0.5, hy1, tubeW * 0.5 - 3, hy2 - hy1);
        hatch(ctx, alpha(c.bad, 0.62), tubeX + tubeW * 0.5, hy1, tubeW * 0.5 - 3, hy2 - hy1, 8);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2;
        ctx.strokeRect(tubeX + tubeW * 0.5, hy1, tubeW * 0.5 - 3, hy2 - hy1);
        ctx.restore();
      }
      // Dashed true light sphere beside heavy ball
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.arc(lightX, trueY, lightR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (dr === 'reportDistFall') {
      // Highlight the top drop zone as erroneously reported for floor height
      const hy1 = yTop, hy2 = trueY;
      if (hy2 - hy1 > 4) {
        ctx.save();
        ctx.fillStyle = alpha(c.bad, 0.2);
        ctx.fillRect(tubeX + 3, hy1, tubeW - 6, hy2 - hy1);
        hatch(ctx, alpha(c.bad, 0.58), tubeX + 3, hy1, tubeW - 6, hy2 - hy1, 8);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2;
        ctx.strokeRect(tubeX + 3, hy1, tubeW - 6, hy2 - hy1);
        ctx.restore();
      }
      // Dashed true height-above-floor region at bottom
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.label;
      ctx.strokeRect(tubeX + 5, trueY + 2, tubeW - 10, Math.max(4, yFloor - trueY - 7));
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Strobe snapshots at integer seconds (t = 1, 2, ..., floor(t)) showing equal quadratic fall
    const stepsN = Math.min(5, Math.floor(P.t));
    for (let k = 1; k < stepsN; k++) {
      const sk = 0.5 * P.g * k * k;
      if (sk < t.distFall * grow) {
        const sy = yOfH(P.H - sk);
        ctx.save();
        ctx.globalAlpha = 0.26;
        drawSphere(ctx, c, heavyX, sy, heavyR * 0.85, (gh && (chg.M || dChg)) ? c.s5ink : c.s1, true);
        drawSphere(ctx, c, lightX, sy, lightR * 0.85, (gh && dChg) ? c.s5ink : c.s2, false);
        ctx.restore();
      }
    }

    // Active horizontal sync line when both balls fall together cleanly
    if (!isS3Trap && dr !== 'massScalesSpeed') {
      ctx.save();
      ctx.strokeStyle = alpha((gh && (dChg || hChg)) ? c.s5ink : c.s3, 0.75);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(tubeX + 4, trueY);
      ctx.lineTo(tubeX + tubeW - 4, trueY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Draw final active spheres (strictly clamped above the floor slab)
    heavyY = Math.min(heavyY, maxHeavyY);
    lightY = Math.min(lightY, maxLightY);
    const heavyCol = (dr === 'massScalesSpeed' || isS2Trap) ? c.bad : ((gh && (chg.M || dChg || hChg)) ? c.s5ink : c.s1);
    const lightCol = (dr === 'lightFallsLess' || isS2Trap || dr === 'reportDistFall') ? c.bad : ((gh && (dChg || hChg)) ? c.s5ink : c.s2);
    drawSphere(ctx, c, heavyX, heavyY, heavyR, heavyCol, true);
    drawSphere(ctx, c, lightX, lightY, lightR, lightCol, false);

    // Mass labels cleanly under the chamber floor with guaranteed horizontal gap
    drawLaneLabels(
      ctx, c,
      fmt(P.M) + 'kg', fmt(P.m) + 'kg',
      heavyX, lightX, yFloor + 7,
      tubeX, tubeW,
      compact ? 13 : Math.min(15, Math.max(13, size - 2)),
      (gh && chg.M) ? c.s5ink : c.label
    );

    // Height-above-floor callout pill on s3 / end (drawn LAST, clamped inside tube)
    const tagSz = compact ? 13 : Math.min(15, Math.max(13, size - 2));
    if (isS3Trap) {
      stackPairTags(ctx, c, fmt(cl.hRem) + ' m', 'really ' + fmt(t.hRem) + ' m', tubeX + tubeW / 2, (trueY + yFloor) / 2, tagSz, tagSz, {
        minX: tubeX + 2, maxX: tubeX + tubeW - 2, minY: tubeY + 6, maxY: yFloor - 10,
      });
    } else if (isS3Active) {
      const bg = hChg ? c.s5ink : c.s3;
      const callY = Math.min(yFloor - 18, Math.max(tubeY + 18, (trueY + yFloor) / 2));
      solidTag(ctx, c, 'h = ' + fmt(t.hRem) + ' m', tubeX + tubeW / 2, callY, tagSz, {
        bg, border: darken(bg, 0.35), ink: inkOn(c, bg), center: true,
        minX: tubeX + 2, maxX: tubeX + tubeW - 2,
      });
    }

    return { x: tubeX + tubeW / 2, y: trueY };
  }

  /** Right hero panel: velocity-time (v-t) graph with triangle area for distance fallen. */
  _drawVTGraph(ctx, c, o) {
    const { x, y, w, h, size, P, t, cl, dr, v, gh, vChg, dChg, u, playing } = o;
    const isSetup = !v.method && v.solved === 0;
    const isS1 = v.mstep === 's1' || (!v.method && v.solved === 1);
    const isS1Trap = dr === 'massScalesSpeed' || dr === 'constSpeedG';
    const isS2 = v.mstep === 's2' || (!v.method && v.solved === 2);
    const isS2Trap = dr === 'fullVt' || dr === 'halfVNoT';
    const isGraphTrap = isS1Trap || isS2Trap;
    const compact = w < 185;

    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isGraphTrap ? c.bad : ((isS1 || isS2) ? darken(c.s2, 0.1) : alpha(c.stroke, 0.75));
    ctx.stroke();

    const titleSz = Math.max(13, size - 3);
    const titleY = y + Math.max(13, titleSz * 0.75);
    ctx.font = font(c, 800, titleSz);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(compact ? 'Speed vs time' : 'Speed-time graph', x + w / 2, titleY);

    // Dynamic bounds covering active + ghost + s1 claim (capped gracefully if massScalesSpeed is huge)
    const maxT = Math.max(P.t, gh ? gh.P.t : 0, 4);
    const rawVMax = Math.max(
      t.vFinal,
      gh ? gh.t.vFinal : 0,
      dr === 'massScalesSpeed' ? Math.min(cl.vFinal, t.vFinal * 2.2) : 0,
      40
    );
    const vStep = rawVMax > 80 ? 40 : (rawVMax > 40 ? 20 : 10);
    const vMax = Math.ceil((rawVMax * 1.12) / vStep) * vStep;
    const tMax = Math.ceil(maxT);

    const tickSz = Math.max(13, size - 2);
    ctx.save();
    ctx.font = font(c, 700, tickSz);
    const yTickW = Math.ceil(ctx.measureText(String(vMax)).width);
    ctx.restore();

    const padL = yTickW + 12;
    const padR = 12;
    const padT = Math.max(28, titleY - y + titleSz * 0.7 + 8);
    const padB = 26;
    const plotX = x + padL;
    const plotY = y + padT;
    const plotW = Math.max(60, w - padL - padR);
    const plotH = Math.max(80, h - padT - padB);

    const px = (ts) => plotX + (ts / tMax) * plotW;
    const py = (vs) => plotY + plotH - (vs / vMax) * plotH;

    // Plot background & grid
    ctx.save();
    ctx.fillStyle = c.raised;
    ctx.fillRect(plotX, plotY, plotW, plotH);
    ctx.strokeStyle = alpha(c.stroke, 0.25);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let ts = 0; ts <= tMax; ts += 1) {
      const xx = px(ts);
      ctx.moveTo(xx, plotY); ctx.lineTo(xx, plotY + plotH);
    }
    for (let vs = 0; vs <= vMax; vs += vStep) {
      const yy = py(vs);
      ctx.moveTo(plotX, yy); ctx.lineTo(plotX + plotW, yy);
    }
    ctx.stroke();
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.strokeRect(plotX, plotY, plotW, plotH);
    ctx.restore();

    // Axis ticks
    ctx.save();
    ctx.font = font(c, 700, tickSz);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let ts = 0; ts <= tMax; ts += 1) {
      const lbl = ts === tMax ? ts + 's' : String(ts);
      ctx.fillText(lbl, px(ts), plotY + plotH + 4);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const ySkip = vMax / vStep > 4 ? 2 : 1;
    for (let j = 0; j <= vMax / vStep; j += ySkip) {
      const vs = j * vStep;
      ctx.fillText(String(vs), plotX - 5, py(vs));
    }
    ctx.restore();

    if (isSetup) {
      // Purely qualitative setup hint (ZERO answer leaks)
      solidTag(ctx, c, 'from rest', plotX + plotW / 2, plotY + plotH * 0.45, Math.max(13, size - 2), {
        bg: alpha(c.bgSurface, 0.92), border: c.stroke, ink: c.labelMuted, center: true,
        minX: plotX + 4, maxX: plotX + plotW - 4,
      });
      return { x: plotX + plotW / 2, y: plotY + plotH / 2 };
    }

    const grow = playing ? easeOut(clamp01((u - 0.12) / 0.5)) : 1;
    const x0 = px(0), y0 = py(0);
    const xT = px(P.t), yV = py(t.vFinal);

    // What-If original dashed ghost triangle (drawn BEFORE active lines & text)
    if (gh && (vChg || dChg)) {
      const gxT = px(gh.P.t), gyV = py(gh.t.vFinal);
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(gxT, gyV);
      ctx.lineTo(gxT, y0);
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Distance-fallen triangle shading (shown on s2, s3, end)
    const showArea = v.solved >= 2 || isS2 || v.mstep === 's3';
    if (showArea) {
      const triCol = (gh && dChg) ? c.s5ink : c.s2;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + (xT - x0) * grow, y0 + (yV - y0) * grow);
      ctx.lineTo(x0 + (xT - x0) * grow, y0);
      ctx.closePath();
      ctx.fillStyle = alpha(triCol, 0.24);
      ctx.fill();
      ctx.restore();
    }

    // Strictly clipped hatched --sim-bad error regions on s1 & s2 traps
    if (dr === 'massScalesSpeed') {
      const yClaim = py(Math.min(vMax, cl.vFinal));
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(xT, yClaim);
      ctx.lineTo(xT, yV);
      ctx.closePath();
      ctx.fillStyle = alpha(c.bad, 0.2);
      ctx.fill();
      ctx.clip();
      hatch(ctx, alpha(c.bad, 0.6), plotX, plotY, plotW, plotH, 8);
      ctx.restore();
      // Claimed red steep line
      ctx.save();
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(xT, yClaim);
      ctx.stroke();
      ctx.restore();
    } else if (dr === 'constSpeedG') {
      const yG = py(P.g);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0, yG);
      ctx.lineTo(xT, yG);
      ctx.lineTo(xT, yV);
      ctx.lineTo(x0, y0);
      ctx.closePath();
      ctx.fillStyle = alpha(c.bad, 0.18);
      ctx.fill();
      ctx.clip();
      hatch(ctx, alpha(c.bad, 0.58), plotX, plotY, plotW, plotH, 8);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x0, yG);
      ctx.lineTo(xT, yG);
      ctx.stroke();
      ctx.restore();
    } else if (dr === 'fullVt') {
      // Upper triangle completing the full v * t rectangle is the hatched --sim-bad excess!
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0, yV);
      ctx.lineTo(xT, yV);
      ctx.closePath();
      ctx.fillStyle = alpha(c.bad, 0.22);
      ctx.fill();
      ctx.clip();
      hatch(ctx, alpha(c.bad, 0.62), plotX, plotY, plotW, plotH, 8);
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 2;
      ctx.strokeRect(x0, yV, xT - x0, y0 - yV);
      ctx.restore();
    } else if (dr === 'halfVNoT') {
      // Only a 1-second slice of average speed vs full t-second triangle
      const x1 = px(Math.min(1, P.t));
      const yAvg = py(t.vAvg);
      ctx.save();
      ctx.fillStyle = alpha(c.bad, 0.24);
      ctx.fillRect(x0, yAvg, x1 - x0, y0 - yAvg);
      hatch(ctx, alpha(c.bad, 0.65), x0, yAvg, x1 - x0, y0 - yAvg, 7);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 2;
      ctx.strokeRect(x0, yAvg, x1 - x0, y0 - yAvg);
      ctx.restore();
    }

    // True v = g*t line (dashed on s1 traps, solid active otherwise)
    ctx.save();
    ctx.lineCap = 'round';
    if (isS1Trap) {
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(xT, yV);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      const lineCol = (gh && vChg) ? c.s5ink : c.s1;
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + (xT - x0) * grow, y0 + (yV - y0) * grow);
      ctx.stroke();
      // Endpoint dot
      if (grow > 0.85) {
        ctx.beginPath();
        ctx.arc(xT, yV, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = lineCol;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = c.bgSurface;
        ctx.stroke();
      }
    }
    ctx.restore();

    // Callout pills drawn LAST, clamped strictly inside plot box with clear left margin from y-axis ticks
    const tagSz = compact ? 13 : Math.min(15, Math.max(13, size - 2));
    const midX = plotX + plotW * 0.54;
    const midY = plotY + plotH * 0.48;
    const pillMinX = plotX + 4;
    const pillMaxX = x + w - 4;

    if (isS1Trap) {
      stackPairTags(ctx, c, fmt(cl.vFinal) + ' m/s', 'really ' + fmt(t.vFinal) + ' m/s', midX, midY, tagSz, tagSz, {
        minX: pillMinX, maxX: pillMaxX, minY: plotY + 4, maxY: plotY + plotH - 4,
      });
    } else if (dr === 'mulGt' || (!v.method && v.solved === 1)) {
      const bg = vChg ? c.s5ink : c.s3;
      solidTag(ctx, c, 'v = ' + fmt(t.vFinal) + ' m/s', midX, midY, tagSz, {
        bg, border: darken(bg, 0.35), ink: inkOn(c, bg), center: true,
        minX: pillMinX, maxX: pillMaxX,
      });
    } else if (isS2Trap) {
      stackPairTags(ctx, c, fmt(cl.distFall) + ' m', 'really ' + fmt(t.distFall) + ' m', midX, midY, tagSz, tagSz, {
        minX: pillMinX, maxX: pillMaxX, minY: plotY + 4, maxY: plotY + plotH - 4,
      });
    } else if (dr === 'halfVt' || (!v.method && v.solved >= 2)) {
      const bg = dChg ? c.s5ink : (v.mstep === 's3' ? c.s2 : c.s3);
      solidTag(ctx, c, 'd = ' + fmt(t.distFall) + ' m', midX, plotY + plotH * 0.68, tagSz, {
        bg, border: darken(bg, 0.35), ink: inkOn(c, bg), center: true,
        minX: pillMinX, maxX: pillMaxX,
      });
    }

    return { x: (x0 + xT) / 2, y: (y0 + yV) / 2 };
  }

  /** Working card (right column): rimmed notebook card with 3D numbered step badges. */
  _vtColumn(ctx, c, v, Ly, u) {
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
  _vtStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    // Setup: 3 rimmed cards showing ONLY givens (ZERO answer leaks).
    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Balls (vacuum)', val: fmt(P.M) + ' kg & ' + fmt(P.m) + ' kg', col: c.s1 },
        { title: 'Gravity & time', val: fmt(P.g) + ' m/s' + SQ + ', ' + fmt(P.t) + ' s', col: c.s2 },
        { title: 'Tower height', val: fmt(P.H) + ' m', col: c.s3 },
      ];
      cards.forEach((cd, i) => {
        const cx0 = S.x + i * (tileW + gap);
        sheet(ctx, c, cx0, S.y, tileW, tileH, 14, mix(c.bgSurface, cd.col, 0.08));
        ctx.font = font(c, 700, Math.max(13, size - 2));
        ctx.fillStyle = c.label;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cd.title, cx0 + tileW / 2, S.y + tileH * 0.33);
        ctx.font = font(c, 800, size, true);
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

/** Draws the heavy/light lane mass labels below the vacuum chamber with guaranteed >= 8px gap. */
function drawLaneLabels(ctx, c, heavyTxt, lightTxt, heavyX, lightX, yTop, tubeX, tubeW, sz, heavyCol) {
  ctx.save();
  ctx.font = font(c, 800, sz, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const w1 = ctx.measureText(heavyTxt).width;
  const w2 = ctx.measureText(lightTxt).width;
  const minGap = 8;
  let cx1 = heavyX;
  let cx2 = lightX;
  const overlap = (cx1 + w1 / 2 + minGap) - (cx2 - w2 / 2);
  if (overlap > 0) {
    cx1 -= overlap / 2;
    cx2 += overlap / 2;
  }
  ctx.fillStyle = heavyCol;
  ctx.fillText(heavyTxt, cx1, yTop);
  ctx.fillStyle = c.label;
  ctx.fillText(lightTxt, cx2, yTop);
  ctx.restore();
}

/** Tactile shaded sphere (solid iron ball vs hollow-rimmed light sphere). */
function drawSphere(ctx, c, cx, cy, r, col, solid) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy + 1.5, r, 0, Math.PI * 2);
  ctx.fillStyle = darken(col, 0.35);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = solid ? col : mix(c.bgSurface, col, 0.28);
  ctx.fill();
  ctx.lineWidth = solid ? 2 : 3;
  ctx.strokeStyle = darken(col, 0.3);
  ctx.stroke();

  // Specular dot
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.3, Math.max(1.5, r * 0.22), 0, Math.PI * 2);
  ctx.fillStyle = alpha(lighten(col, 0.7), 0.75);
  ctx.fill();
  ctx.restore();
}

/** Small qualitative downward vector arrow for setup. */
function drawSmallDownArrow(ctx, x, y1, y2, col) {
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y1);
  ctx.lineTo(x, y2);
  ctx.moveTo(x - 4, y2 - 5);
  ctx.lineTo(x, y2);
  ctx.lineTo(x + 4, y2 - 5);
  ctx.stroke();
  ctx.restore();
}

/** Stacks a red claimed pill above a dashed true pill with guaranteed non-overlapping clearance. */
function stackPairTags(ctx, c, claimTxt, realTxt, cx, cy, claimSz, realSz, bounds) {
  const m1 = measureTag(ctx, c, claimTxt, claimSz);
  const m2 = measureTag(ctx, c, realTxt, realSz);
  const gapY = 6;
  const totH = m1.h + gapY + m2.h;
  let topY = cy - totH / 2;
  if (bounds.minY != null && topY < bounds.minY) topY = bounds.minY;
  if (bounds.maxY != null && topY + totH > bounds.maxY) topY = bounds.maxY - totH;

  solidTag(ctx, c, claimTxt, cx, topY + m1.h / 2, claimSz, {
    bg: c.bad, border: darken(c.bad, 0.35), ink: inkOn(c, c.bad), center: true, tilt: -0.03,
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
  return { w: Math.ceil(tw + 14), h: size + 9 };
}

/** Solid-backed pill tag with clamping so it never clips outside its container. */
function solidTag(ctx, c, text, cx, cy, size, opt = {}) {
  ctx.save();
  ctx.font = font(c, 800, size, true);
  const tw = ctx.measureText(text).width;
  const h = size + 9;
  const w = Math.ceil(tw + 14);
  let x0 = opt.center ? cx - w / 2 : cx;
  if (opt.maxX != null && x0 + w > opt.maxX) x0 = opt.maxX - w;
  if (opt.minX != null && x0 < opt.minX) x0 = opt.minX;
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
  const { P, truth: t, claim: cl, method, mstep, solved, ghost: gh, changed: chg } = v;

  // Step 1: Final speed (m/s)
  if ((method && mstep === 's1') || (!method && solved === 1)) {
    if (!v.wrong) {
      return {
        capRatio: 0.72, fillRatio: 0.72, barCol: c.s1, overflow: false,
        leftText: fmt(P.g) + TIMES + fmt(P.t) + ' = ' + fmt(t.vFinal) + ' m/s',
        leftShort: 'Speed = ' + fmt(t.vFinal) + ' m/s',
        rightText: 'final speed = ' + fmt(t.vFinal) + ' m/s',
      };
    }
    if (method === 'massScalesSpeed') {
      return {
        capRatio: 0.32, fillRatio: 0.96, barCol: c.bad, overflow: true,
        ghostRatio: 0.32, ghostMuted: false,
        leftText: 'Claimed ' + fmtBig(cl.vFinal) + ' m/s (mass-scaled)',
        leftShort: 'Claimed ' + fmtBig(cl.vFinal) + ' m/s',
        leftBad: true,
        rightText: 'really ' + fmt(t.vFinal) + ' m/s',
        rightBad: true,
      };
    }
    // constSpeedG
    const capR = 0.74;
    const claimR = Math.max(0.1, capR * (cl.vFinal / t.vFinal));
    return {
      capRatio: capR, fillRatio: claimR, barCol: c.bad, overflow: false,
      ghostRatio: capR, ghostMuted: false,
      leftText: 'Claimed ' + fmt(cl.vFinal) + ' m/s (no speedup)',
      leftShort: 'Claimed ' + fmt(cl.vFinal) + ' m/s',
      leftBad: true,
      rightText: 'really ' + fmt(t.vFinal) + ' m/s',
      rightBad: true,
    };
  }

  // Step 2: Distance fallen (m)
  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!v.wrong) {
      return {
        capRatio: 0.72, fillRatio: 0.72, barCol: c.s2, overflow: false,
        leftText: '0.5' + TIMES + fmt(t.vFinal) + TIMES + fmt(P.t) + ' = ' + fmt(t.distFall) + ' m',
        leftShort: 'Fallen = ' + fmt(t.distFall) + ' m',
        rightText: 'distance = ' + fmt(t.distFall) + ' m',
      };
    }
    if (method === 'fullVt') {
      return {
        capRatio: 0.48, fillRatio: 0.96, barCol: c.bad, overflow: true,
        ghostRatio: 0.48, ghostMuted: false,
        leftText: 'Claimed ' + fmt(cl.distFall) + ' m (full v' + TIMES + 't)',
        leftShort: 'Claimed ' + fmt(cl.distFall) + ' m',
        leftBad: true,
        rightText: 'really ' + fmt(t.distFall) + ' m',
        rightBad: true,
      };
    }
    // halfVNoT
    const capR = 0.74;
    const claimR = Math.max(0.1, capR * (cl.distFall / t.distFall));
    return {
      capRatio: capR, fillRatio: claimR, barCol: c.bad, overflow: false,
      ghostRatio: capR, ghostMuted: false,
      leftText: 'Claimed ' + fmt(cl.distFall) + ' m (missing' + TIMES + 't)',
      leftShort: 'Claimed ' + fmt(cl.distFall) + ' m',
      leftBad: true,
      rightText: 'really ' + fmt(t.distFall) + ' m',
      rightBad: true,
    };
  }

  // Step 3 / end / what-if: Height of light sphere above floor (m)
  const hChg = !!(gh && Math.abs(t.hRem - gh.t.hRem) > 1e-6);
  if (!v.wrong) {
    const maxH = Math.max(P.H, gh ? gh.P.H : 0, 1);
    const sameByMass = !!(gh && chg.M && !hChg);
    return {
      capRatio: clamp01(t.hRem / maxH),
      fillRatio: clamp01(t.hRem / maxH),
      barCol: (hChg || sameByMass) ? c.s5ink : c.s3,
      overflow: false,
      ghostRatio: gh ? clamp01(gh.t.hRem / maxH) : null,
      ghostMuted: true,
      leftText: fmt(P.H) + MINUS + fmt(t.distFall) + ' = ' + fmt(t.hRem) + ' m above floor',
      leftShort: 'h = ' + fmt(t.hRem) + ' m',
      rightText: gh ? (sameByMass ? 'unchanged: ' + fmt(t.hRem) + ' m' : 'orig ' + fmt(gh.t.hRem) + ' m') : 'height = ' + fmt(t.hRem) + ' m',
      rightCmp: hChg || sameByMass,
    };
  }

  if (method === 'lightFallsLess') {
    const capR = Math.min(0.6, clamp01(t.hRem / P.H));
    const claimR = Math.min(0.95, clamp01(cl.hRem / P.H));
    return {
      capRatio: capR, fillRatio: claimR, barCol: c.bad, overflow: claimR > capR,
      ghostRatio: capR, ghostMuted: false,
      leftText: 'Claimed ' + fmt(cl.hRem) + ' m (lagged light ball)',
      leftShort: 'Claimed ' + fmt(cl.hRem) + ' m',
      leftBad: true,
      rightText: 'really ' + fmt(t.hRem) + ' m',
      rightBad: true,
    };
  }

  // reportDistFall
  const capR = clamp01(t.hRem / P.H);
  const claimR = clamp01(cl.hRem / P.H);
  return {
    capRatio: capR, fillRatio: claimR, barCol: c.bad, overflow: claimR > capR,
    ghostRatio: capR, ghostMuted: false,
    leftText: 'Claimed ' + fmt(cl.hRem) + ' m (distance fallen)',
    leftShort: 'Claimed ' + fmt(cl.hRem) + ' m',
    leftBad: true,
    rightText: 'really ' + fmt(t.hRem) + ' m',
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr, changed: chg } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    if (chg.M) {
      add('what if: heavy ball = ' + fmt(P.M) + ' kg (mass cancels!)', 'cmp', 9);
    } else {
      add('what if: g = ' + fmt(P.g) + ' m/s' + SQ + ', t = ' + fmt(P.t) + ' s', 'cmp', 9);
    }
    add('v = ' + fmt(t.vFinal) + ' m/s, d = ' + fmt(t.distFall) + ' m', 'cmp', 9);
  }

  switch (dr) {
    case 'mulGt':
      add('vacuum: all masses accelerate at ' + fmt(P.g) + ' m/s' + SQ, 's1');
      add('v = ' + fmt(P.g) + TIMES + fmt(P.t) + ' = ' + fmt(t.vFinal) + ' m/s', 'lawn', 3);
      break;
    case 'massScalesSpeed':
      add('(' + fmt(P.M) + DIV + fmt(P.m) + ')' + TIMES + fmt(P.g) + TIMES + fmt(P.t) + ' = ' + fmtBig(cl.vFinal) + ' m/s', 'bad');
      add('heavier ball does not accelerate faster in vacuum', 'bad');
      add('really ' + fmt(P.g) + TIMES + fmt(P.t) + ' = ' + fmt(t.vFinal) + ' m/s', 'really', 2);
      break;
    case 'constSpeedG':
      add('v = ' + fmt(cl.vFinal) + ' m/s (treated g as fixed speed)', 'bad');
      add('speed grows by ' + fmt(P.g) + ' m/s every second', 'bad');
      add('really ' + fmt(P.g) + TIMES + fmt(P.t) + ' = ' + fmt(t.vFinal) + ' m/s', 'really', 2);
      break;
    case 'halfVt':
      add('avg speed = 0.5' + TIMES + fmt(t.vFinal) + ' = ' + fmt(t.vAvg) + ' m/s', 's2');
      add('d = ' + fmt(t.vAvg) + TIMES + fmt(P.t) + ' = ' + fmt(t.distFall) + ' m', 'lawn', 3);
      break;
    case 'fullVt':
      add(fmt(t.vFinal) + TIMES + fmt(P.t) + ' = ' + fmt(cl.distFall) + ' m', 'bad');
      add('ball started at 0 m/s, not ' + fmt(t.vFinal) + ' m/s', 'bad');
      add('really 0.5' + TIMES + fmt(t.vFinal) + TIMES + fmt(P.t) + ' = ' + fmt(t.distFall) + ' m', 'really', 2);
      break;
    case 'halfVNoT':
      add('0.5' + TIMES + fmt(t.vFinal) + ' = ' + fmt(cl.distFall) + ' m', 'bad');
      add('that is avg speed per second; multiply by ' + fmt(P.t) + ' s', 'bad');
      add('really ' + fmt(t.vAvg) + TIMES + fmt(P.t) + ' = ' + fmt(t.distFall) + ' m', 'really', 2);
      break;
    case 'subFromHeight':
      add('vacuum: light sphere also falls ' + fmt(t.distFall) + ' m', 'muted');
      add('h = ' + fmt(P.H) + MINUS + fmt(t.distFall) + ' = ' + fmt(t.hRem) + ' m', 'lawn', 3);
      break;
    case 'lightFallsLess':
      add(fmt(P.H) + MINUS + '(' + fmt(t.distFall) + DIV + fmt(t.massRatio) + ') = ' + fmt(cl.hRem) + ' m', 'bad');
      add('with zero air, both balls fall the same distance', 'bad');
      add('really ' + fmt(P.H) + MINUS + fmt(t.distFall) + ' = ' + fmt(t.hRem) + ' m', 'really', 2);
      break;
    case 'reportDistFall':
      add('claimed h = ' + fmt(cl.hRem) + ' m', 'bad');
      add(fmt(t.distFall) + ' m is distance fallen from the top', 'bad');
      add('really ' + fmt(P.H) + MINUS + fmt(t.distFall) + ' = ' + fmt(t.hRem) + ' m above floor', 'really', 2);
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
  const P = { ...VacuumDropTowerScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(VacuumDropTowerScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return VacuumDropTowerScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && VacuumDropTowerScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? VacuumDropTowerScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['mulGt', 'halfVt', 'subFromHeight'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && VacuumDropTowerScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: VacuumDropTowerScene.METHODS[cs.method].step };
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
