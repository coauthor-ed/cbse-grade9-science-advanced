/**
 * PulleyRigProblemScene - q-l02-p01, ideal pulley block tension, rope pull distance & work conservation.
 * A frictionless pulley block with n supporting vertical strands lifts a crate of weight W (N)
 * vertically by height h (m), with rope breaking tension Tmax (N):
 *   s1  tension / worker effort force F = W / n (N), checked against Tmax.
 *       Traps: sameAsWeight (F = W), multiplyByStrands (F = W * n).
 *   s2  rope pull length d = n * h (m).
 *       Traps: pullEqualsHeight (d = h), divideHeightByStrands (d = h / n).
 *   s3  work done by worker E = F * d = W * h (J).
 *       Traps: weightTimesPull (W * d), effortTimesHeight (F * h).
 *
 * Tactile Quill 3-zone visual metaphor:
 *   - Hero board (left): overhead workshop pulley block-and-tackle rig with n taut vertical strands,
 *     hanging crate W, pull handle with spring dynamometer arrow F and lift/pull brackets (left),
 *     paired with a Force-vs-Pull-Distance (F vs d) work-area plot with red breaking-tension wall Tmax (right).
 *   - Working card (right): rimmed workshop notebook card with numbered 3D badges ("really" row outlined dashed).
 *   - Bottom strip: setup shows 3 summary workshop cards; active steps show a rimmed tension / pull / work meter bar.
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
const U_N = NB + 'N';
const U_M = NB + 'm';
const U_J = NB + 'J';
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = {
  s1: 'divideByStrands',
  s2: 'multiplyHeightByStrands',
  s3: 'effortTimesPull',
  end: 'effortTimesPull',
};

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class PulleyRigProblemScene extends SimScene {
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A workshop pulley diagram on dot grid paper. On the left, a multi-strand pulley block hangs from an overhead beam supporting a crate with a pull handle and effort arrow beside a force-versus-distance work area graph marked with the rope breaking limit. On the right, a working notebook card lists the chosen method step by step. When a method differs from the truth, red hatched regions and dashed ghost outlines marked really show the true force, pull length, or work beside it. A comparison bar at the bottom tracks rope tension against the safe rating, segmented rope pull distance, or total work. A what-if choice redraws the rig and work rectangle in the what-if colour with the original given world shown as dashed outlines.';

  static METHODS = {
    sameAsWeight: { step: 's1' },
    divideByStrands: { step: 's1' },
    multiplyByStrands: { step: 's1' },
    pullEqualsHeight: { step: 's2' },
    divideHeightByStrands: { step: 's2' },
    multiplyHeightByStrands: { step: 's2' },
    effortTimesPull: { step: 's3' },
    weightTimesPull: { step: 's3' },
    effortTimesHeight: { step: 's3' },
  };

  static PARAMS = { W: 240, n: 4, h: 3, Tmax: 100 };

  static UNITS = {
    F: 'N', d: 'm', E: 'J', loadWork: 'J',
    margin: 'N', overTension: 'N',
  };

  static LABELS = {
    loadWork: 'load lift work W x h',
    margin: 'tension headroom below Tmax',
    F: 'strand tension / effort force',
    d: 'rope pull length',
    E: 'work done by worker',
  };

  /**
   * Pure. No method: true pulley tension, pull length, work, and rope-safety check.
   * method: what that method claims.
   * from: { F, d } supports error-carried-forward (ECF) from earlier parts.
   */
  static outcome(params = {}) {
    const p = { ...PulleyRigProblemScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const num = (key) => {
      const v = Number(p[key]);
      if (!Number.isFinite(v)) throw new Error('pulley rig outcome: param ' + key + ' is not a number');
      return v;
    };
    const W = num('W'), n = num('n'), h = num('h'), Tmax = num('Tmax');
    if (!(W > 0) || !(n >= 2) || !(h > 0) || !(Tmax > 0)) {
      throw new Error('pulley rig outcome: require W > 0, n >= 2, h > 0, Tmax > 0');
    }
    if (method && !PulleyRigProblemScene.METHODS[method]) {
      throw new Error('pulley rig outcome: unknown method ' + method);
    }
    const fin = (key) => (
      from[key] !== null && from[key] !== '' && from[key] !== undefined && Number.isFinite(Number(from[key]))
        ? Number(from[key])
        : null
    );

    const t = {};
    t.F = W / n;
    const fF = fin('F');
    if (fF != null && fF > 0) t.F = fF;

    t.safe = t.F <= Tmax + 1e-9;
    t.margin = Math.max(0, Tmax - t.F);
    t.overTension = Math.max(0, t.F - Tmax);

    t.d = n * h;
    const fd = fin('d');
    if (fd != null && fd > 0) t.d = fd;

    t.E = t.F * t.d;
    t.loadWork = W * h;

    const c = { ...t };
    if (method === 'sameAsWeight') {
      c.F = W;
    } else if (method === 'multiplyByStrands') {
      c.F = W * n;
    } else if (method === 'pullEqualsHeight') {
      c.d = h;
    } else if (method === 'divideHeightByStrands') {
      c.d = h / n;
    } else if (method === 'weightTimesPull') {
      c.E = W * t.d;
    } else if (method === 'effortTimesHeight') {
      c.E = t.F * h;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._prView = buildView(null);
    this._prT = this._prView.dur;
    this._prKey = null;
    this._prSent = true;
    this._prLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._prView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._prT = play ? 0 : v.dur;
    this._prKey = stateKey(state || {});
    this._prSent = false;
    if (!play) this._prSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._prView && this._prT < this._prView.dur; }

  heroPoint() {
    const l = this._prLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 180, y: 220 };
  }

  update(d) {
    if (!this._prView || this._prT >= this._prView.dur) return;
    this._prT = Math.min(this._prView.dur, this._prT + d);
    if (this._prT >= this._prView.dur) this._prSettle();
  }

  _prSettle() {
    if (this._prSent || this._prKey == null) return;
    this._prSent = true;
    emitState(this, this._prKey);
  }

  _prLayout(v) {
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
    const v = this._prView;
    const u = v.dur > 0 ? Math.min(1, this._prT / v.dur) : 1;
    const Ly = this._prLayout(v);
    this._prLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._prBoard(ctx, c, v, Ly, u);
    this._prColumn(ctx, c, v, Ly, u);
    this._prStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: legend bar + block-and-tackle pulley rig (left) + F-d work area plot (right). */
  _prBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const animK = playing ? easeOut(clamp01((u - 0.12) / 0.48)) : 1;
    const ghostK = v.wrong ? (playing ? outBack(clamp01((u - 0.56) / 0.24)) : 1) : 1;
    const gh = v.ghost;

    const wChg = !!(gh && Math.abs(P.W - gh.P.W) > 1e-6);
    const nChg = !!(gh && Math.abs(P.n - gh.P.n) > 1e-6);
    const fChg = !!(gh && Math.abs(t.F - gh.t.F) > 1e-6);
    const eChg = !!(gh && Math.abs(t.E - gh.t.E) > 1e-6);

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend bar (no answer leaks during setup)
    const showF = solved >= 1 && !(v.method && v.mstep === 's1');
    const showE = solved >= 3 && !v.method;
    const ch = chipSize(ctx, c, 'Xy', size).h;

    const legItems = [
      { text: 'W = ' + fmt(P.W) + U_N, col: wChg ? c.s5ink : c.s1 },
      { text: 'n = ' + fmt(P.n), col: nChg ? c.s5ink : c.s2 },
    ];
    if (gh) {
      legItems.push({ text: 'given', col: c.labelMuted, outline: true });
    } else if (showE) {
      legItems.push({ text: 'E = ' + fmt(t.E) + U_J, col: !t.safe ? c.bad : (eChg ? c.s5ink : c.s3) });
    } else if (showF) {
      legItems.push({ text: t.safe ? 'F = ' + fmt(t.F) + U_N : 'F > Tmax!', col: !t.safe ? c.bad : (fChg ? c.s5ink : c.s3) });
    } else {
      legItems.push({ text: 'Tmax = ' + fmt(P.Tmax) + U_N, col: c.bad });
    }

    let hx = B.x + 12, hy = B.y + 10 + ch / 2;
    for (const it of legItems) {
      const w = chipSize(ctx, c, it.text, size).w;
      if (hx > B.x + 12 && hx + w > B.x + B.w - 12) { hx = B.x + 12; hy += ch + 6; }
      if (it.outline) outlineChip(ctx, c, it.text, hx, hy, size, it.col);
      else pill(ctx, c, it.text, hx, hy, { bg: it.col, size, align: 'left' });
      hx += w + 8;
    }

    // Recessed workshop mat below legend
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

    // Split mat into Pulley Rig (left) and F-d Work Area Graph (right)
    const gap = 8;
    const rigFrac = Ly.narrow && Ly.hasCol ? 0.49 : 0.50;
    const rigW = Math.floor((matW - 12 - gap) * rigFrac);
    const graphW = matW - 12 - gap - rigW;
    const rigR = { x: matX + 6, y: matY + 6, w: rigW, h: matH - 12 };
    const graphR = { x: rigR.x + rigW + gap, y: matY + 6, w: graphW, h: matH - 12 };

    const rigHero = this._drawPulleyRig(ctx, c, v, rigR, size, animK, ghostK);
    this._drawWorkGraph(ctx, c, v, graphR, size, animK, ghostK);

    Ly.heroX = rigHero.x;
    Ly.heroY = rigHero.y;
  }

  /** Left sub-panel: overhead beam, upper & lower pulley blocks, n taut strands, crate W, effort handle & dynamometer. */
  _drawPulleyRig(ctx, c, v, R, size, animK, ghostK) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const gh = v.ghost;
    const isSetup = !v.method && solved === 0;
    const isS1 = dr === 'divideByStrands' || dr === 'sameAsWeight' || dr === 'multiplyByStrands';
    const isS2 = dr === 'multiplyHeightByStrands' || dr === 'pullEqualsHeight' || dr === 'divideHeightByStrands';
    const isS3 = dr === 'effortTimesPull' || dr === 'weightTimesPull' || dr === 'effortTimesHeight';

    rr(ctx, R.x, R.y, R.w, R.h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    const lblSz = Math.max(14, size - 1);
    const activeCol = v.wrong ? c.bad : (!t.safe && !isSetup ? c.bad : (gh ? c.s5ink : (isS3 ? c.s3 : (isS2 ? c.s2 : c.s1))));
    const ropeCol = !t.safe && !isSetup ? c.bad : (gh ? c.s5ink : c.label);

    // Overhead steel beam
    const beamY = R.y + 8;
    const beamH = 10;
    ctx.save();
    rr(ctx, R.x + 8, beamY, R.w - 16, beamH, 4);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.72);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.stroke;
    ctx.stroke();
    ctx.restore();

    // Geometry coordinates inside rig panel
    const rigCx = R.x + Math.round(R.w * 0.42);
    const upperY = beamY + beamH + 22;
    const liftTravel = (isS2 || isS3) ? Math.round(R.h * 0.14 * animK) : 0;
    const baseLowerY = R.y + Math.round(R.h * 0.56);
    const lowerY = baseLowerY - liftTravel;
    const sheaveW = Math.min(54, Math.max(36, Math.round(R.w * 0.34)));
    const blockH = 22;
    const haulX = Math.min(R.x + R.w - 22, rigCx + sheaveW / 2 + Math.max(18, Math.round(R.w * 0.14)));

    // Supporting vertical rope strands (n strands evenly distributed across sheaveW)
    const nStrands = Math.max(2, Math.min(8, Math.round(P.n)));
    const strandSpan = sheaveW - 10;
    ctx.save();
    ctx.strokeStyle = ropeCol;
    ctx.lineWidth = 2.4;
    for (let i = 0; i < nStrands; i++) {
      const sx = rigCx - strandSpan / 2 + (strandSpan * i) / (nStrands - 1);
      ctx.beginPath();
      ctx.moveTo(sx, upperY);
      ctx.lineTo(sx, lowerY);
      ctx.stroke();

      // Upward tension arrowheads on each supporting strand during s1
      if (isS1) {
        const my = (upperY + lowerY) / 2;
        const arrCol = v.wrong ? c.bad : activeCol;
        ctx.save();
        ctx.fillStyle = arrCol;
        ctx.beginPath();
        ctx.moveTo(sx, my - 6);
        ctx.lineTo(sx - 3.5, my + 2);
        ctx.lineTo(sx + 3.5, my + 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Free haul rope running from right rim of upper pulley down to effort handle
    const handleBaseY = R.y + Math.round(R.h * 0.44);
    const handleY = handleBaseY + ((isS2 || isS3) ? Math.round(R.h * 0.24 * animK) : 0);
    ctx.beginPath();
    ctx.moveTo(rigCx + strandSpan / 2, upperY - 4);
    ctx.quadraticCurveTo(haulX, upperY - 10, haulX, upperY + 4);
    ctx.lineTo(haulX, handleY);
    ctx.stroke();
    ctx.restore();

    // Upper fixed pulley block
    drawPulleyBlock(ctx, c, rigCx, upperY, sheaveW, blockH, true, beamY + beamH);

    // Lower movable pulley block
    drawPulleyBlock(ctx, c, rigCx, lowerY, sheaveW, blockH, false, 0);

    // Ghost crate position at start of lift (during s2 / s3 or What-If)
    const crateW = Math.min(68, Math.max(46, Math.round(R.w * 0.40)));
    const crateH = 30;
    const crateY = lowerY + blockH / 2 + 10;
    const baseCrateY = baseLowerY + blockH / 2 + 10;
    if ((isS2 || isS3) && liftTravel > 4) {
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 1.6;
      rr(ctx, rigCx - crateW / 2, baseCrateY, crateW, crateH, 6);
      ctx.stroke();
      ctx.restore();
    }

    // Hook + Crate W with 3D cushion lip
    ctx.save();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(rigCx, lowerY + blockH / 2);
    ctx.lineTo(rigCx, crateY);
    ctx.stroke();

    const crateCol = gh && v.changed.W ? c.s5ink : c.s1;
    rr(ctx, rigCx - crateW / 2, crateY + 3, crateW, crateH, 6);
    ctx.fillStyle = darken(crateCol, 0.36);
    ctx.fill();
    rr(ctx, rigCx - crateW / 2, crateY, crateW, crateH, 6);
    ctx.fillStyle = crateCol;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(crateCol, 0.36);
    ctx.stroke();

    ctx.font = font(c, 800, Math.max(14, size - 1), true);
    ctx.fillStyle = inkOn(c, crateCol);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fmt(P.W) + U_N, rigCx, crateY + crateH / 2 + 1);
    ctx.restore();

    // Left vertical lift-height bracket (h)
    const hBrX = R.x + 12;
    drawBracket(ctx, c, hBrX, crateY, Math.min(R.y + R.h - 14, baseCrateY + crateH), c.labelMuted, false, 0.9);
    ctx.save();
    ctx.font = font(c, 800, lblSz);
    ctx.fillStyle = gh && v.changed.h ? c.s5ink : c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('h=' + fmt(P.h) + 'm', R.x + 8, Math.max(upperY + 18, crateY - 10));
    ctx.restore();

    // Worker pull handle / spring dynamometer ring at haulX, handleY
    ctx.save();
    ctx.beginPath();
    ctx.arc(haulX, handleY, 7, 0, Math.PI * 2);
    ctx.fillStyle = activeCol;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(activeCol, 0.35);
    ctx.stroke();

    // Downward pull arrow below handle
    const arrLen = isS1 ? (v.wrong ? 34 : 22) : 20;
    const arrEnd = Math.min(R.y + R.h - 16, handleY + 9 + arrLen);
    ctx.strokeStyle = activeCol;
    ctx.fillStyle = activeCol;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(haulX, handleY + 8);
    ctx.lineTo(haulX, arrEnd - 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(haulX, arrEnd);
    ctx.lineTo(haulX - 4.5, arrEnd - 7);
    ctx.lineTo(haulX + 4.5, arrEnd - 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Effort / pull label near handle
    ctx.save();
    ctx.font = font(c, 800, lblSz);
    ctx.fillStyle = activeCol;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const haulTag = isSetup ? 'F=?' : (isS1 ? (v.wrong ? fmt(cl.F) + 'N' : fmt(t.F) + 'N') : (isS2 ? 'd=' + fmt(v.wrong ? cl.d : t.d) + 'm' : fmt(t.F) + 'N'));
    ctx.fillText(haulTag, Math.min(R.x + R.w - 22, haulX), Math.min(R.y + R.h - lblSz - 3, arrEnd + 2));
    ctx.restore();

    // Over-rating warning badge if rope exceeds breaking tension Tmax
    if (!t.safe && !isSetup && !v.wrong) {
      drawBadge(ctx, c, 'cross', haulX, upperY + 12, 9, c.bad);
      ctx.save();
      ctx.font = font(c, 800, lblSz);
      ctx.fillStyle = c.bad;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('rope snaps!', R.x + R.w / 2, R.y + R.h - 4);
      ctx.restore();
    } else if (isS1 && v.wrong && ghostK > 0.05) {
      // Dashed ghost true effort tag beside wrong effort
      ctx.save();
      ctx.globalAlpha *= ghostK;
      ctx.font = font(c, 700, lblSz);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('true ' + fmt(t.F) + 'N', R.x + R.w / 2, R.y + R.h - 4);
      ctx.restore();
    }

    return { x: rigCx, y: lowerY };
  }

  /** Right sub-panel: Force-vs-Pull-Distance (F vs d) plot showing work area E = F * d and breaking-tension wall Tmax. */
  _drawWorkGraph(ctx, c, v, G, size, animK, ghostK) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const gh = v.ghost;
    const isSetup = !v.method && solved === 0;
    const isS1 = dr === 'divideByStrands' || dr === 'sameAsWeight' || dr === 'multiplyByStrands';
    const isS2 = dr === 'multiplyHeightByStrands' || dr === 'pullEqualsHeight' || dr === 'divideHeightByStrands';
    const isS3 = dr === 'effortTimesPull' || dr === 'weightTimesPull' || dr === 'effortTimesHeight';

    rr(ctx, G.x, G.y, G.w, G.h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    const lblSz = Math.max(14, size - 1);

    // Dynamic axis bounds covering F, Tmax, W (capped), d, h, and ghost world
    let rawMaxX = Math.max(t.d * 1.18, P.h * 2, 12);
    if (gh) rawMaxX = Math.max(rawMaxX, gh.t.d * 1.18);
    const xMaxPlot = niceCeil(rawMaxX);

    let rawMaxY = Math.max(P.Tmax * 1.35, t.F * 1.25, 140);
    if (gh) rawMaxY = Math.max(rawMaxY, gh.t.F * 1.25, gh.P.Tmax * 1.35);
    if (dr === 'sameAsWeight' || dr === 'weightTimesPull') rawMaxY = Math.max(rawMaxY, P.W * 1.12);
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
    const padR = 10;
    const titleY = G.y + Math.ceil(lblSz * 0.55) + 5;
    const padT = Math.ceil(lblSz * 1.45) + 16;
    const padB = lblSz + 18;
    const px0 = G.x + padL;
    const py0 = G.y + padT;
    const pw = Math.max(40, G.w - padL - padR);
    const ph = Math.max(40, G.h - padT - padB);

    const sx = (x) => px0 + clamp01(x / xMaxPlot) * pw;
    const sy = (y) => py0 + ph - clamp01(y / yMaxPlot) * ph;

    // Graph title
    ctx.save();
    ctx.font = font(c, 800, lblSz);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('F (N) vs d (m)', G.x + 8, titleY);
    ctx.restore();

    // Shaded + hatched breaking-tension danger zone (F > Tmax)
    const yTmax = sy(P.Tmax);
    if (yTmax > py0 + 2) {
      const dzH = yTmax - py0;
      ctx.save();
      ctx.fillStyle = alpha(c.bad, 0.12);
      ctx.fillRect(px0, py0, pw, dzH);
      hatch(ctx, alpha(c.bad, 0.34), px0, py0, pw, dzH, 8);
      ctx.restore();
    }

    // Light gridlines
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.18);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(px0, sy(yMaxPlot / 2)); ctx.lineTo(px0 + pw, sy(yMaxPlot / 2));
    ctx.moveTo(sx(xMaxPlot / 2), py0); ctx.lineTo(sx(xMaxPlot / 2), py0 + ph);
    ctx.stroke();
    ctx.restore();

    // Ghost given-world work rectangle in What-If
    if (gh && (isS3 || isS2 || isS1)) {
      const gx = sx(gh.t.d);
      const gy = sy(gh.t.F);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2;
      ctx.strokeRect(px0, gy, gx - px0, py0 + ph - gy);
      ctx.restore();
    }

    // Active shaded regions by step
    const y0P = sy(0);
    const yFP = sy(t.F);
    const xDP = sx(t.d);
    const xHP = sx(P.h);

    if (isS1) {
      const ax = sx(t.d * animK);
      const col = !t.safe ? c.bad : (gh ? c.s5ink : c.s1);
      // True effort horizontal line
      ctx.save();
      if (v.wrong) { ctx.setLineDash([5, 4]); ctx.globalAlpha *= ghostK; }
      ctx.strokeStyle = v.wrong ? c.label : col;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(px0, yFP);
      ctx.lineTo(ax, yFP);
      ctx.stroke();
      ctx.restore();

      if (v.wrong) {
        const yCl = sy(Math.min(yMaxPlot, cl.F));
        ctx.save();
        ctx.fillStyle = alpha(c.bad, 0.18);
        ctx.fillRect(px0, yCl, ax - px0, yFP - yCl);
        hatch(ctx, alpha(c.bad, 0.42), px0, yCl, ax - px0, yFP - yCl, 8);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(px0, yCl);
        ctx.lineTo(ax, yCl);
        ctx.stroke();
        ctx.restore();
      }
    } else if (isS2) {
      const curD = (v.wrong ? cl.d : t.d) * animK;
      const xCur = sx(curD);
      const col = v.wrong ? c.bad : (gh ? c.s5ink : c.s2);
      ctx.save();
      ctx.fillStyle = alpha(col, 0.28);
      ctx.fillRect(px0, yFP, xCur - px0, y0P - yFP);
      if (v.wrong) {
        hatch(ctx, alpha(c.bad, 0.42), px0, yFP, xCur - px0, y0P - yFP, 8);
      }
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.strokeRect(px0, yFP, xCur - px0, y0P - yFP);
      ctx.restore();

      if (v.wrong && ghostK > 0.05) {
        ctx.save();
        ctx.globalAlpha *= ghostK;
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = c.label;
        ctx.lineWidth = 2;
        ctx.strokeRect(px0, yFP, xDP - px0, y0P - yFP);
        ctx.restore();
      }
    } else if (isS3) {
      const xEnd = sx(t.d * animK);
      const col = !t.safe ? c.bad : (gh ? c.s5ink : c.s3);
      // True work rectangle F * d
      ctx.save();
      ctx.fillStyle = alpha(col, dr === 'effortTimesPull' ? 0.30 : 0.16);
      ctx.fillRect(px0, yFP, xEnd - px0, y0P - yFP);
      ctx.strokeStyle = dr === 'effortTimesPull' ? col : c.label;
      if (dr !== 'effortTimesPull') ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2.2;
      ctx.strokeRect(px0, yFP, xEnd - px0, y0P - yFP);
      ctx.restore();

      if (dr === 'weightTimesPull') {
        // Hatched overcounted region above F up to W
        const yW = sy(Math.min(yMaxPlot, P.W));
        ctx.save();
        ctx.fillStyle = alpha(c.bad, 0.18);
        ctx.fillRect(px0, yW, xEnd - px0, yFP - yW);
        hatch(ctx, alpha(c.bad, 0.44), px0, yW, xEnd - px0, yFP - yW, 8);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2.2;
        ctx.strokeRect(px0, yW, xEnd - px0, y0P - yW);
        ctx.restore();
      } else if (dr === 'effortTimesHeight') {
        // Hatched missing region from h to d
        const xH = sx(P.h * animK);
        ctx.save();
        ctx.fillStyle = alpha(c.bad, 0.26);
        ctx.fillRect(px0, yFP, xH - px0, y0P - yFP);
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 2.2;
        ctx.strokeRect(px0, yFP, xH - px0, y0P - yFP);
        if (ghostK > 0.05 && xEnd > xH + 2) {
          ctx.globalAlpha *= ghostK;
          hatch(ctx, alpha(c.bad, 0.42), xH, yFP, xEnd - xH, y0P - yFP, 8);
        }
        ctx.restore();
      }
    }

    // Red dashed horizontal breaking-tension wall at F = Tmax
    ctx.save();
    ctx.setLineDash([5, 3]);
    ctx.strokeStyle = c.bad;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px0, yTmax);
    ctx.lineTo(px0 + pw, yTmax);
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
    ctx.fillText(fmt(yMaxPlot), px0 - 4, py0 + 2);
    ctx.fillStyle = c.bad;
    ctx.fillText(fmt(P.Tmax), px0 - 4, yTmax);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('0', px0 - 4, py0 + ph);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(fmt(P.h), xHP, py0 + ph + 4);
    if (!isSetup && Math.abs(xDP - xHP) > 22) {
      ctx.fillStyle = gh ? c.s5ink : c.label;
      ctx.fillText(fmt(t.d), Math.min(px0 + pw - 6, xDP), py0 + ph + 4);
    }
    ctx.restore();

    // Compact solid-backed area tag inside work rectangle on right s3 / end
    if (isS3 && !v.wrong) {
      const tag = 'E=' + fmt(t.E) + 'J';
      ctx.save();
      ctx.font = font(c, 800, lblSz);
      const tw = ctx.measureText(tag).width;
      const pillW = tw + 10;
      const pillH = lblSz + 6;
      if (pillW <= pw - 4 && (y0P - yFP) > pillH + 2) {
        const cx = Math.max(px0 + pillW / 2 + 2, Math.min(px0 + pw - pillW / 2 - 2, (px0 + xDP) / 2));
        const cy = (yFP + y0P) / 2;
        rr(ctx, cx - pillW / 2, cy - pillH / 2, pillW, pillH, 6);
        ctx.fillStyle = alpha(c.bgSurface, 0.92);
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = alpha(!t.safe ? c.bad : (gh ? c.s5ink : c.s3), 0.75);
        ctx.stroke();
        ctx.fillStyle = c.label;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, cx, cy + 0.5);
      }
      ctx.restore();
    }
  }

  /** Working: rimmed workshop notebook card with numbered step badges ("really" row outlined dashed). */
  _prColumn(ctx, c, v, Ly, u) {
    let items = pillsFor(v);
    if (!items.length) return;
    const { x, y: cy0, w: cw, h: chh } = Ly.col;
    const size = Ly.px, lineH = size + 5, gap = 8;
    const tabH = size + 16;
    const accent = v.cmp && !v.cmp.method
      ? (v.truth.safe ? c.s5ink : c.bad)
      : (v.wrong || (!v.truth.safe && (v.mstep === 's1' || v.mstep === 's3' || v.shown === 'end')) ? c.bad : c.s3);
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

  /** Bottom zone: setup shows 3 rimmed workshop summary cards; active steps show a rimmed comparison meter. */
  _prStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    // Setup: 3 rimmed summary cards (no answer leaks)
    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Crate weight W', val: fmt(P.W) + U_N, col: c.s1, mystery: false },
        { title: 'Pulley rig', val: fmt(P.n) + ' strands, h=' + fmt(P.h) + U_M, col: c.s2, mystery: false },
        { title: 'Safe limit ' + fmt(P.Tmax) + U_N, val: 'F, d, E = ?', col: c.stroke, mystery: true },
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

    // Active step / solved / what-if: rimmed Tension / Pull-Distance / Work Meter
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

    // Breaking-tension goalpost pin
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

/** Draws a tactile metallic pulley block (fixed to beam or movable). */
function drawPulleyBlock(ctx, c, cx, cy, w, h, fixed, beamBotY) {
  ctx.save();
  if (fixed) {
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, beamBotY);
    ctx.lineTo(cx, cy - h / 2);
    ctx.stroke();
  }
  rr(ctx, cx - w / 2, cy - h / 2 + 2.5, w, h, 8);
  ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.55);
  ctx.fill();
  rr(ctx, cx - w / 2, cy - h / 2, w, h, 8);
  ctx.fillStyle = mix(c.bgSurface, c.s4 || c.s2, 0.28);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = c.stroke;
  ctx.stroke();
  // Axle pin
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fillStyle = c.stroke;
  ctx.fill();
  ctx.restore();
}

function drawBracket(ctx, c, x, y1, y2, col, dashed = false, a = 1) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  if (dashed) ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(x + 5, y1);
  ctx.lineTo(x, y1);
  ctx.lineTo(x, y2);
  ctx.lineTo(x + 5, y2);
  ctx.stroke();
  ctx.restore();
}

function niceCeil(val) {
  if (val <= 10) return Math.ceil(val / 2) * 2;
  if (val <= 30) return Math.ceil(val / 5) * 5;
  if (val <= 100) return Math.ceil(val / 20) * 20;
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

  // Step 1: strand tension F against breaking tension Tmax
  if ((method && mstep === 's1') || (!method && solved === 1)) {
    const cap = P.Tmax;
    if (!v.wrong && !t.safe) {
      return {
        cap, capMark: true,
        segs: [seg(t.F, c.bad)],
        trueSegs: gh ? [seg(gh.t.F, c.labelMuted)] : null,
        ghostMuted: true,
        leftText: 'tension F = ' + fmt(t.F) + U_N + ' > Tmax (' + fmt(P.Tmax) + U_N + ')',
        leftShort: 'F = ' + fmt(t.F) + U_N + ' (snaps!)',
        leftBad: true,
        rightText: '+' + fmt(t.overTension) + U_N + ' over!',
        rightBad: true,
      };
    }
    if (!v.wrong) {
      return {
        cap, capMark: true,
        segs: [seg(t.F, gh ? c.s5ink : c.s1)],
        trueSegs: gh ? [seg(gh.t.F, c.labelMuted)] : null,
        ghostMuted: true,
        leftText: 'strand tension F = ' + fmt(t.F) + U_N + ' (headroom ' + fmt(t.margin) + U_N + ')',
        leftShort: 'F = ' + fmt(t.F) + U_N,
        rightText: 'limit ' + fmt(P.Tmax) + U_N,
        rightCmp: !!gh,
      };
    }
    const over = Math.round((cl.F - P.Tmax) * 1e4) / 1e4;
    return {
      cap, capMark: true,
      segs: [seg(Math.min(cl.F, P.Tmax * 2.4), c.bad)],
      trueSegs: [seg(t.F, c.s1)],
      leftText: 'claimed F = ' + fmt(cl.F) + U_N,
      leftShort: 'F = ' + fmt(cl.F) + U_N,
      leftBad: true,
      rightText: over > 0 ? 'really ' + fmt(t.F) + U_N : 'really ' + fmt(t.F) + U_N,
      rightBad: over > 0,
    };
  }

  // Step 2: rope pull length d = n * h segmented into n equal h-blocks
  if ((method && mstep === 's2') || (!method && solved === 2)) {
    const nSegs = Math.max(2, Math.round(P.n));
    const col = gh ? c.s5ink : c.s2;
    const trueBlocks = Array.from({ length: nSegs }, () => seg(P.h, col));
    if (!v.wrong) {
      return {
        cap: Math.max(t.d, gh ? gh.t.d : t.d),
        capMark: false,
        segs: trueBlocks,
        trueSegs: gh ? [seg(gh.t.d, c.labelMuted)] : null,
        ghostMuted: true,
        leftText: 'rope pull d = ' + fmt(P.n) + TIMES + fmt(P.h) + U_M + ' = ' + fmt(t.d) + U_M,
        leftShort: 'd = ' + fmt(t.d) + U_M,
        rightText: 'lift h = ' + fmt(P.h) + U_M,
        rightCmp: !!gh,
      };
    }
    return {
      cap: Math.max(t.d, cl.d),
      capMark: false,
      segs: [seg(Math.max(0.1, cl.d), c.bad)],
      trueSegs: trueBlocks,
      leftText: 'claimed pull d = ' + fmt(cl.d) + U_M,
      leftShort: 'd = ' + fmt(cl.d) + U_M,
      leftBad: true,
      rightText: 'really ' + fmt(t.d) + U_M,
      rightBad: true,
    };
  }

  // Step 3 / end / what-if: work E = F * d compared against W * h (with safety status)
  if (!v.wrong) {
    const col = !t.safe ? c.bad : (gh ? c.s5ink : c.s3);
    return {
      cap: Math.max(t.E, gh ? gh.t.E : t.E),
      capMark: false,
      segs: [seg(t.E, col)],
      trueSegs: gh ? [seg(gh.t.E, c.labelMuted)] : null,
      ghostMuted: true,
      leftText: 'work E = ' + fmt(t.F) + U_N + TIMES + fmt(t.d) + U_M + ' = ' + fmt(t.E) + U_J,
      leftShort: 'E = ' + fmt(t.E) + U_J,
      leftBad: !t.safe,
      rightText: !t.safe ? 'rope snaps (F > Tmax)' : 'W x h = ' + fmt(t.loadWork) + U_J,
      rightBad: !t.safe,
      rightCmp: !!gh && t.safe,
    };
  }
  return {
    cap: Math.max(t.E, cl.E),
    capMark: false,
    segs: [seg(Math.max(1, cl.E), c.bad)],
    trueSegs: [seg(t.E, c.s3)],
    leftText: 'claimed work E = ' + fmt(cl.E) + U_J,
    leftShort: 'E = ' + fmt(cl.E) + U_J,
    leftBad: true,
    rightText: 'really ' + fmt(t.E) + U_J,
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: F = ' + fmt(t.F) + U_N + (t.safe ? ' (safe)' : ' (snaps!)'), t.safe ? 'cmp' : 'bad', 9);
    add('what if: d = ' + fmt(t.d) + U_M + ', E = ' + fmt(t.E) + U_J, 'cmp', 9);
  }

  switch (dr) {
    case 'divideByStrands':
      add('F = ' + fmt(P.W) + DIV + fmt(P.n) + ' = ' + fmt(t.F) + U_N, t.safe ? 's1' : 'bad');
      if (t.safe) {
        add(fmt(t.F) + ' <= ' + fmt(P.Tmax) + U_N + ' (safe)', 'lawn', 3);
      } else {
        add(fmt(t.F) + ' > ' + fmt(P.Tmax) + U_N + ' (+' + fmt(t.overTension) + U_N + ')', 'bad', 3);
        add('rope snaps!', 'bad', 3);
      }
      break;
    case 'sameAsWeight':
      add('used F = W = ' + fmt(cl.F) + U_N, 'bad');
      add('really W' + DIV + 'n = ' + fmt(t.F) + U_N, 'really', 2);
      break;
    case 'multiplyByStrands':
      add('F = ' + fmt(P.W) + TIMES + fmt(P.n) + ' = ' + fmt(cl.F) + U_N, 'bad');
      add('really W' + DIV + 'n = ' + fmt(t.F) + U_N, 'really', 2);
      break;
    case 'multiplyHeightByStrands':
      add(fmt(P.n) + ' strands shorten by ' + fmt(P.h) + U_M, 'muted');
      add('d = ' + fmt(P.n) + TIMES + fmt(P.h) + ' = ' + fmt(t.d) + U_M, 'lawn', 3);
      break;
    case 'pullEqualsHeight':
      add('used d = h = ' + fmt(cl.d) + U_M, 'bad');
      add('really n' + TIMES + 'h = ' + fmt(t.d) + U_M, 'really', 2);
      break;
    case 'divideHeightByStrands':
      add('d = ' + fmt(P.h) + DIV + fmt(P.n) + ' = ' + fmt(cl.d) + U_M, 'bad');
      add('really n' + TIMES + 'h = ' + fmt(t.d) + U_M, 'really', 2);
      break;
    case 'effortTimesPull':
      add('E = ' + fmt(t.F) + TIMES + fmt(t.d) + ' = ' + fmt(t.E) + U_J, t.safe ? 'lawn' : 'bad', 3);
      if (t.safe) {
        add('matches W' + TIMES + 'h = ' + fmt(t.loadWork) + U_J, 'muted', 2);
      } else {
        add('F > Tmax: rope snaps!', 'bad', 3);
      }
      break;
    case 'weightTimesPull':
      add('W' + TIMES + 'd = ' + fmt(P.W) + TIMES + fmt(t.d) + ' = ' + fmt(cl.E) + U_J, 'bad');
      add('really F' + TIMES + 'd = ' + fmt(t.E) + U_J, 'really', 2);
      break;
    case 'effortTimesHeight':
      add('F' + TIMES + 'h = ' + fmt(t.F) + TIMES + fmt(P.h) + ' = ' + fmt(cl.E) + U_J, 'bad');
      add('really F' + TIMES + 'd = ' + fmt(t.E) + U_J, 'really', 2);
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
  const P = { ...PulleyRigProblemScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(PulleyRigProblemScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return PulleyRigProblemScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && PulleyRigProblemScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? PulleyRigProblemScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['divideByStrands', 'multiplyHeightByStrands', 'effortTimesPull'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && PulleyRigProblemScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: PulleyRigProblemScene.METHODS[cs.method].step };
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
