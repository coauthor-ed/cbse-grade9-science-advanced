/**
 * CompoundMicroscopeScaleScene - q-l02-p01, two-stage compound microscope magnification & real specimen size.
 * Given: objective lens power mObj (x), eyepiece lens power mEye (x), observed image diameter imgMm (mm).
 *   s1  total magnification M_total: mObj * mEye.
 *       Traps: addLenses uses mObj + mEye; useObjOnly uses mObj alone (ignoring eyepiece).
 *   s2  observed image diameter in micrometres (um): imgMm * 1000.
 *       Traps: mul100 uses imgMm * 100; div1000 uses imgMm / 1000.
 *   s3  actual (real) specimen diameter in micrometres (um): imgUm / mTotal.
 *       Traps: mulByMag uses imgUm * mTotal; forgotConvert uses imgMm / mTotal (unconverted mm labelled as um).
 * 3-zone responsive Quill layout:
 *   left hero board: vertical compound microscope optical bench (slide -> objective -> intermediate image -> eyepiece)
 *                    + circular eyepiece reticle with specimen cell & scale ruler
 *   right working card: rimmed notebook card with 3D numbered step badges ("really" row outlined dashed)
 *   bottom comparison strip: setup summary tiles (no answer leaks) -> active verification meter with
 *       strictly clipped hatched --sim-bad overflow and dashed true/orig comparison track.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, lighten, mix, drawBadge, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const TIMES = ' ' + String.fromCharCode(215) + ' ';
const TIMES_UNIT = String.fromCharCode(215);
const DIV = ' ' + String.fromCharCode(247) + ' ';
const PLUS = ' + ';
const MU = String.fromCharCode(181);
const UM = MU + 'm';
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'mulLenses', s2: 'mul1000', s3: 'divByMag', end: 'divByMag' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const n = Number(x);
  if (Math.abs(n) > 0 && Math.abs(n) < 0.1) {
    const r4 = Math.round(n * 1e4) / 1e4;
    return String(Object.is(r4, -0) ? 0 : r4);
  }
  const r = Math.round(n * 1e2) / 1e2;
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

export class CompoundMicroscopeScaleScene extends SimScene {
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'A compound light microscope optical bench on the left showing a specimen mounted on a glass slide beneath an objective lens that forms an inverted intermediate image inside the body tube, followed by an eyepiece lens at the top, paired with a circular eyepiece reticle view displaying the magnified specimen against a scale ruler. On the right, a working card lists each calculation step with a dashed really row whenever a trap method disagrees with the true value. A comparison strip at the bottom shows the setup givens or a verification meter bar, and a what-if choice redraws the active microscope setup in the what-if colour with the original setup shown as a dashed outline.';

  static METHODS = {
    addLenses: { step: 's1' },
    mulLenses: { step: 's1' },
    useObjOnly: { step: 's1' },
    mul100: { step: 's2' },
    div1000: { step: 's2' },
    mul1000: { step: 's2' },
    divByMag: { step: 's3' },
    mulByMag: { step: 's3' },
    forgotConvert: { step: 's3' },
  };

  static PARAMS = { mObj: 40, mEye: 10, imgMm: 24 };

  static UNITS = {
    umPerMm: UM + '/mm',
    badFactor: '',
    mTotal: TIMES_UNIT,
    imgUm: UM,
    realUm: UM,
  };

  static LABELS = {
    umPerMm: 'micrometres per millimetre',
    badFactor: 'hundred-fold factor',
    mTotal: 'total magnification',
    imgUm: 'image diameter',
    realUm: 'actual specimen size',
  };

  /**
   * Pure. No method: true total magnification, image diameter in um, and actual specimen size in um.
   * method: what that method claims. from: { mTotal, imgUm } supports ECF in final answer form.
   */
  static outcome(params = {}) {
    const p = { ...CompoundMicroscopeScaleScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const num = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('microscope outcome: param ' + k + ' is not a number');
      return v;
    };
    const mObj = num('mObj');
    const mEye = num('mEye');
    const imgMm = num('imgMm');
    if (!(mObj > 0) || !(mEye > 0) || !(imgMm > 0)) {
      throw new Error('microscope outcome: lens powers and image size must be positive');
    }
    if (method && !CompoundMicroscopeScaleScene.METHODS[method]) {
      throw new Error('microscope outcome: unknown method ' + method);
    }
    const fin = (k) => (
      from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k]))
        ? Number(from[k])
        : null
    );

    const tr = {};
    tr.umPerMm = 1000;
    tr.badFactor = 100;
    tr.mTotal = mObj * mEye;
    const fm = fin('mTotal');
    if (fm != null && fm > 0) tr.mTotal = fm;

    tr.imgUm = imgMm * 1000;
    const fi = fin('imgUm');
    if (fi != null && fi > 0) tr.imgUm = fi;

    tr.realUm = tr.imgUm / tr.mTotal;

    const cl = { ...tr };
    if (method === 'addLenses') {
      cl.mTotal = mObj + mEye;
    } else if (method === 'useObjOnly') {
      cl.mTotal = mObj;
    } else if (method === 'mul100') {
      cl.imgUm = imgMm * 100;
    } else if (method === 'div1000') {
      cl.imgUm = imgMm / 1000;
    } else if (method === 'mulByMag') {
      cl.realUm = tr.imgUm * tr.mTotal;
    } else if (method === 'forgotConvert') {
      cl.realUm = imgMm / tr.mTotal;
    }

    const out = {};
    for (const key of Object.keys(cl)) out[key] = r9(cl[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._cmView = buildView(null);
    this._cmT = this._cmView.dur;
    this._cmKey = null;
    this._cmSent = true;
    this._cmLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._cmView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._cmT = play ? 0 : v.dur;
    this._cmKey = stateKey(state || {});
    this._cmSent = false;
    if (!play) this._cmSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._cmView && this._cmT < this._cmView.dur; }

  heroPoint() {
    const l = this._cmLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 210, y: 200 };
  }

  update(d) {
    if (!this._cmView || this._cmT >= this._cmView.dur) return;
    this._cmT = Math.min(this._cmView.dur, this._cmT + d);
    if (this._cmT >= this._cmView.dur) this._cmSettle();
  }

  _cmSettle() {
    if (this._cmSent || this._cmKey == null) return;
    this._cmSent = true;
    emitState(this, this._cmKey);
  }

  _cmLayout(v) {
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
    const v = this._cmView;
    const u = v.dur > 0 ? Math.min(1, this._cmT / v.dur) : 1;
    const Ly = this._cmLayout(v);
    this._cmLay = Ly;
    drawBackdrop(ctx, c, 'grid');
    this._cmBoard(ctx, c, v, Ly, u);
    this._cmColumn(ctx, c, v, Ly, u);
    this._cmStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: vertical compound microscope optical bench (left) + circular eyepiece reticle (right). */
  _cmBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const chg = v.changed || {};
    const gh = v.ghost;
    const mChg = !!(gh && Math.abs(t.mTotal - gh.t.mTotal) > 1e-6);
    const iChg = !!(gh && Math.abs(t.imgUm - gh.t.imgUm) > 1e-6);
    const rChg = !!(gh && Math.abs(t.realUm - gh.t.realUm) > 1e-6);

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend bar: ZERO answer leaks on setup.
    const showM = solved >= 1 && !(v.method && v.mstep === 's1');
    const showI = solved >= 2 && !(v.method && v.mstep !== 's3');
    const lbl1 = showM ? 'M = ' + fmt(t.mTotal) + TIMES_UNIT : '2-stage optics';
    const lbl2 = showI ? 'img = ' + fmtBig(t.imgUm) + ' ' + UM : 'Eyepiece reticle';
    const ch = chipSize(ctx, c, 'Xy', size).h;

    const legItems = [
      { text: lbl1, col: (showM && mChg) ? c.s5ink : c.s1 },
      { text: lbl2, col: (showI && iChg) ? c.s5ink : c.s2 },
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
    const benchW = Math.round(innerW * 0.49);
    const reticleW = innerW - benchW;
    const bx0 = matX + pad;
    const by0 = matY + pad;
    const rx0 = bx0 + benchW + gap;
    const ry0 = by0;

    const bHero = this._drawOpticalBench(ctx, c, {
      x: bx0, y: by0, w: benchW, h: innerH,
      size, narrow: Ly.narrow,
      P, t, cl, dr, v, gh, chg, mChg, u, playing,
    });

    const rHero = this._drawReticleView(ctx, c, {
      x: rx0, y: ry0, w: reticleW, h: innerH,
      size, narrow: Ly.narrow,
      P, t, cl, dr, v, gh, chg, iChg, rChg, u, playing,
    });

    if (v.mstep === 's1') {
      Ly.heroX = bHero.x;
      Ly.heroY = bHero.y;
    } else {
      Ly.heroX = rHero.x;
      Ly.heroY = rHero.y;
    }
  }

  /** Left hero panel: vertical compound microscope optical bench (slide -> objective -> intermediate image -> eyepiece). */
  _drawOpticalBench(ctx, c, o) {
    const { x, y, w, h, size, P, t, cl, dr, v, gh, chg, mChg, u, playing } = o;
    const isSetup = !v.method && v.solved === 0;
    const isS1Trap = dr === 'addLenses' || dr === 'useObjOnly';
    const isS1Active = v.mstep === 's1' || (!v.method && v.solved === 1);
    const compact = w < 190;

    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isS1Trap ? c.bad : (isS1Active ? darken(c.s1, 0.15) : alpha(c.stroke, 0.75));
    ctx.stroke();

    const titleSz = Math.max(13, size - 3);
    const titleY = y + Math.max(13, titleSz * 0.75);
    ctx.font = font(c, 800, titleSz);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(compact ? 'Optical bench' : 'Microscope tube', x + w / 2, titleY);

    const padT = Math.max(26, titleY - y + titleSz * 0.7 + 6);
    const padB = 12;
    const innerX = x + 8;
    const innerY = y + padT;
    const innerW = w - 16;
    const innerH = Math.max(110, h - padT - padB);
    const cx = innerX + innerW * 0.5;

    // Vertical optical stations (top to bottom: eyepiece -> intermediate image -> objective -> slide)
    const yEye = innerY + innerH * 0.16;
    const yMid = innerY + innerH * 0.44;
    const yObj = innerY + innerH * 0.70;
    const ySlide = innerY + innerH * 0.89;

    const tubeW = Math.min(innerW - 14, Math.max(70, innerW * 0.68));
    const tubeX = cx - tubeW / 2;

    // Cutaway body tube housing
    ctx.save();
    rr(ctx, tubeX, yEye - 10, tubeW, yObj - yEye + 20, 10);
    ctx.fillStyle = mix(c.raised, c.s1, 0.06);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.75);
    ctx.stroke();
    ctx.restore();

    const grow = playing ? easeOut(clamp01((u - 0.1) / 0.5)) : 1;

    // Normalized ray half-widths for visual two-stage beam expansion
    const wSpec = 5;
    const magWidth = (m) => Math.min(tubeW * 0.43, Math.max(12, 8 + Math.log10(Math.max(10, m)) * 13));
    const wMid = Math.min(tubeW * 0.30, Math.max(12, 8 + Math.log10(Math.max(10, P.mObj)) * 10));
    const wTopTrue = magWidth(t.mTotal);

    // What-If original dashed ghost ray cone (drawn BEFORE active rays & labels)
    if (gh && !isSetup && mChg) {
      const gTop = magWidth(gh.t.mTotal);
      const gMid = Math.min(tubeW * 0.30, Math.max(12, 8 + Math.log10(Math.max(10, gh.P.mObj)) * 10));
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.moveTo(cx - wSpec, ySlide - 4);
      ctx.lineTo(cx - gMid, yMid);
      ctx.lineTo(cx - gTop, yEye - 8);
      ctx.moveTo(cx + wSpec, ySlide - 4);
      ctx.lineTo(cx + gMid, yMid);
      ctx.lineTo(cx + gTop, yEye - 8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Active optical beam cone
    const rayCol = isS1Trap ? c.bad : ((gh && mChg) ? c.s5ink : c.s1);
    if (isSetup) {
      // Qualitative faint ray lines only (ZERO answer leaks)
      ctx.save();
      ctx.fillStyle = alpha(c.s1, 0.12);
      ctx.beginPath();
      ctx.moveTo(cx - wSpec, ySlide - 4);
      ctx.lineTo(cx - wMid * 0.7, yObj);
      ctx.lineTo(cx - wMid * 0.85, yMid);
      ctx.lineTo(cx - tubeW * 0.32, yEye - 6);
      ctx.lineTo(cx + tubeW * 0.32, yEye - 6);
      ctx.lineTo(cx + wMid * 0.85, yMid);
      ctx.lineTo(cx + wMid * 0.7, yObj);
      ctx.lineTo(cx + wSpec, ySlide - 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (isS1Trap) {
      // Strictly clipped hatched --sim-bad error region between claimed narrow beam and dashed true beam
      const wTopClaim = dr === 'useObjOnly' ? wMid * 0.85 : magWidth(cl.mTotal);
      const yBeamTop = yEye - 8;

      // Left & right error wedges (strictly clipped to tube)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cx - wMid, yMid);
      ctx.lineTo(cx - wTopTrue, yBeamTop);
      ctx.lineTo(cx - wTopClaim, yBeamTop);
      ctx.closePath();
      ctx.moveTo(cx + wMid, yMid);
      ctx.lineTo(cx + wTopTrue, yBeamTop);
      ctx.lineTo(cx + wTopClaim, yBeamTop);
      ctx.closePath();
      ctx.fillStyle = alpha(c.bad, 0.22);
      ctx.fill();
      ctx.clip();
      hatch(ctx, alpha(c.bad, 0.65), tubeX, yBeamTop, tubeW, yMid - yBeamTop, 7);
      ctx.restore();

      // Claimed red inner beam
      ctx.save();
      ctx.fillStyle = alpha(c.bad, 0.14);
      ctx.beginPath();
      ctx.moveTo(cx - wSpec, ySlide - 4);
      ctx.lineTo(cx - wMid, yMid);
      ctx.lineTo(cx - wTopClaim, yBeamTop);
      ctx.lineTo(cx + wTopClaim, yBeamTop);
      ctx.lineTo(cx + wMid, yMid);
      ctx.lineTo(cx + wSpec, ySlide - 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Dashed true outer beam outline
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - wMid, yMid);
      ctx.lineTo(cx - wTopTrue, yBeamTop);
      ctx.moveTo(cx + wMid, yMid);
      ctx.lineTo(cx + wTopTrue, yBeamTop);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else {
      // Valid compounding 2-stage light beam
      const curTop = wMid + (wTopTrue - wMid) * grow;
      ctx.save();
      ctx.fillStyle = alpha(rayCol, 0.2);
      ctx.beginPath();
      ctx.moveTo(cx - wSpec, ySlide - 4);
      ctx.lineTo(cx - wMid, yMid);
      ctx.lineTo(cx - curTop, yEye - 8);
      ctx.lineTo(cx + curTop, yEye - 8);
      ctx.lineTo(cx + wMid, yMid);
      ctx.lineTo(cx + wSpec, ySlide - 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = rayCol;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Intermediate image plane dashed bar inside tube
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.7);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tubeX + 6, yMid);
    ctx.lineTo(tubeX + tubeW - 6, yMid);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Draw biconvex Eyepiece lens at top & Objective lens below
    const lensW = tubeW * 0.76;
    const eyeCol = dr === 'useObjOnly' ? c.bad : ((gh && chg.mEye) ? c.s5ink : c.s2);
    const objCol = (gh && chg.mObj) ? c.s5ink : c.s1;
    drawLens(ctx, c, cx, yEye, lensW, 13, eyeCol, dr === 'useObjOnly');
    drawLens(ctx, c, cx, yObj, lensW * 0.86, 13, objCol, false);

    // Glass slide & specimen at bottom
    const slideW = Math.min(innerW - 8, tubeW + 18);
    ctx.save();
    rr(ctx, cx - slideW / 2, ySlide - 3, slideW, 7, 3);
    ctx.fillStyle = mix(c.raised, c.s2, 0.22);
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = alpha(c.stroke, 0.85);
    ctx.stroke();
    // Specimen dot on slide
    ctx.beginPath();
    ctx.ellipse(cx, ySlide - 3, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = c.s3;
    ctx.fill();
    ctx.strokeStyle = darken(c.s3, 0.35);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Compact stage labels on lenses (clamped cleanly inside panel)
    const lblSz = Math.max(13, size - 3);
    solidTag(ctx, c, 'Eye ' + fmt(P.mEye) + TIMES_UNIT, cx, yEye, lblSz, {
      bg: alpha(c.bgSurface, 0.94), border: eyeCol, ink: c.label, center: true,
      minX: x + 4, maxX: x + w - 4,
    });
    solidTag(ctx, c, 'Obj ' + fmt(P.mObj) + TIMES_UNIT, cx, yObj, lblSz, {
      bg: alpha(c.bgSurface, 0.94), border: objCol, ink: c.label, center: true,
      minX: x + 4, maxX: x + w - 4,
    });

    // Slide caption
    ctx.font = font(c, 700, Math.max(13, size - 2));
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Slide specimen', cx, ySlide + 6);

    // Step 1 callout pill in the middle of the tube (drawn LAST)
    const tagSz = Math.max(13, size - 2);
    if (isS1Trap) {
      stackPairTags(ctx, c, fmt(cl.mTotal) + TIMES_UNIT, 'really ' + fmt(t.mTotal) + TIMES_UNIT, cx, yMid, tagSz, tagSz, {
        minX: x + 3, maxX: x + w - 3, minY: yEye + 14, maxY: yObj - 14,
      });
    } else if (!isSetup) {
      const bg = mChg ? c.s5ink : (isS1Active ? c.s3 : c.s1);
      solidTag(ctx, c, 'M = ' + fmt(t.mTotal) + TIMES_UNIT, cx, yMid, tagSz, {
        bg, border: darken(bg, 0.35), ink: inkOn(c, bg), center: true,
        minX: x + 3, maxX: x + w - 3,
      });
    }

    return { x: cx, y: yMid };
  }

  /** Right hero panel: circular eyepiece reticle showing magnified cell & scale conversion / real size. */
  _drawReticleView(ctx, c, o) {
    const { x, y, w, h, size, P, t, cl, dr, v, gh, chg, iChg, rChg, u, playing } = o;
    const isSetup = !v.method && v.solved === 0;
    const isS2 = v.mstep === 's2' || (!v.method && v.solved === 2);
    const isS2Trap = dr === 'mul100' || dr === 'div1000';
    const isS3 = v.mstep === 's3' || (!v.method && v.shown === 'end');
    const isS3Trap = dr === 'mulByMag' || dr === 'forgotConvert';
    const isReticleTrap = isS2Trap || isS3Trap;
    const compact = w < 185;

    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isReticleTrap ? c.bad : ((isS2 || isS3) ? darken(c.s2, 0.1) : alpha(c.stroke, 0.75));
    ctx.stroke();

    const titleSz = Math.max(13, size - 3);
    const titleY = y + Math.max(13, titleSz * 0.75);
    ctx.font = font(c, 800, titleSz);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(compact ? 'Reticle view' : 'Eyepiece reticle', x + w / 2, titleY);

    const padT = Math.max(26, titleY - y + titleSz * 0.7 + 6);
    const padB = 26;
    const availW = w - 16;
    const tagSz = Math.max(13, compact ? Math.min(15, size - 2) : size - 2);
    const tagH = tagSz + 9;
    const trapTopReserve = isReticleTrap ? tagH + 6 : 0;
    const trapBotReserve = isReticleTrap ? tagH + 6 : 0;
    const circTop = y + padT + trapTopReserve;
    const circBot = y + h - padB - trapBotReserve;
    const availH = Math.max(72, circBot - circTop);
    const cx = x + w / 2;
    const cy = circTop + availH * 0.5;
    const R = Math.max(32, Math.min(availW, availH) * 0.46);

    // Circular illuminated eyepiece field of view
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy + 2, R + 3, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.stroke, c.bgSurface, 0.35);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = mix(c.raised, c.s2, 0.08);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = alpha(c.stroke, 0.9);
    ctx.stroke();
    ctx.restore();

    const grow = playing ? easeOut(clamp01((u - 0.12) / 0.5)) : 1;
    const maxMm = Math.max(P.imgMm, gh ? gh.P.imgMm : 0, 36);
    const cellHalfW = Math.max(16, Math.min(R * 0.78, (P.imgMm / maxMm) * R * 0.80));
    const cellHalfH = cellHalfW * 0.62;

    // Clipped interior of the circular reticle
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 2, 0, Math.PI * 2);
    ctx.clip();

    // What-If original dashed ghost cell (drawn BEFORE active cell & labels)
    if (gh && !isSetup && (iChg || rChg)) {
      const gHalfW = Math.max(16, Math.min(R * 0.78, (gh.P.imgMm / maxMm) * R * 0.80));
      const gHalfH = gHalfW * 0.62;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.ellipse(cx, cy, gHalfW, gHalfH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Draw the stained cheek/epidermal cell inside the reticle
    const cellCol = isReticleTrap ? c.bad : ((gh && (iChg || rChg)) ? c.s5ink : c.s2);
    if (dr === 'mulByMag') {
      // Giant hatched --sim-bad overflow filling the reticle around the dashed true cell
      ctx.fillStyle = alpha(c.bad, 0.22);
      ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      hatch(ctx, alpha(c.bad, 0.6), cx - R, cy - R, R * 2, R * 2, 8);
      // Dashed true cell outline
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cellHalfW, cellHalfH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (dr === 'forgotConvert') {
      // Hatched --sim-bad missing-conversion band across the cell span with tiny claimed dot
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, cellHalfW, cellHalfH, 0, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.bad, 0.2);
      ctx.fill();
      ctx.clip();
      hatch(ctx, alpha(c.bad, 0.6), cx - cellHalfW, cy - cellHalfH, cellHalfW * 2, cellHalfH * 2, 7);
      ctx.restore();
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.label;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cellHalfW, cellHalfH, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      // Tiny claimed unconverted dot at centre
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = c.bad;
      ctx.fill();
    } else {
      // Tactile stained specimen cell
      const drawW = cellHalfW * (isSetup ? 1 : (0.7 + 0.3 * grow));
      const drawH = cellHalfH * (isSetup ? 1 : (0.7 + 0.3 * grow));
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(cx, cy, drawW, drawH, 0, 0, Math.PI * 2);
      ctx.fillStyle = alpha(cellCol, 0.24);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = darken(cellCol, 0.2);
      ctx.stroke();
      // Cell nucleus
      ctx.beginPath();
      ctx.ellipse(cx - drawW * 0.18, cy - drawH * 0.08, Math.max(4, drawW * 0.22), Math.max(3, drawH * 0.22), 0.2, 0, Math.PI * 2);
      ctx.fillStyle = alpha(cellCol, 0.55);
      ctx.fill();
      ctx.restore();
    }

    // Horizontal eyepiece reticle ruler & ticks
    const yRule = cy + Math.min(R * 0.52, cellHalfH + 12);
    ctx.save();
    ctx.strokeStyle = alpha(c.label, 0.72);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.85, yRule);
    ctx.lineTo(cx + R * 0.85, yRule);
    const nTicks = 8;
    for (let k = -nTicks / 2; k <= nTicks / 2; k++) {
      const tx = cx + (k / (nTicks / 2)) * (R * 0.80);
      const th = k % 2 === 0 ? 7 : 4;
      ctx.moveTo(tx, yRule - th);
      ctx.lineTo(tx, yRule + th);
    }
    ctx.stroke();
    ctx.restore();

    // S2 trap hatched --sim-bad scale bar comparing claimed vs dashed true span
    if (isS2Trap) {
      const barY = yRule - 14;
      const barH = 12;
      const trueW = cellHalfW * 2;
      const claimFrac = dr === 'mul100' ? 0.24 : 0.08;
      const claimW = Math.max(8, trueW * claimFrac);
      const bx = cx - cellHalfW;
      // Hatched missing gap from claimW to trueW
      ctx.save();
      ctx.fillStyle = alpha(c.bad, 0.22);
      ctx.fillRect(bx + claimW, barY, trueW - claimW, barH);
      hatch(ctx, alpha(c.bad, 0.65), bx + claimW, barY, trueW - claimW, barH, 6);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx, barY, claimW, barH);
      ctx.setLineDash([5, 3]);
      ctx.strokeStyle = c.label;
      ctx.strokeRect(bx, barY, trueW, barH);
      ctx.setLineDash([]);
      ctx.restore();
    }

    ctx.restore(); // end circular reticle clip

    // Bottom caption inside panel: given image diameter in mm
    const subSz = Math.max(13, size - 2);
    ctx.font = font(c, 800, subSz, true);
    ctx.fillStyle = (gh && chg.imgMm) ? c.s5ink : c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('image: ' + fmt(P.imgMm) + ' mm', cx, y + h - 5);

    // Callout pills drawn LAST, clamped strictly inside reticle panel
    // On S2/S3 traps, place claimed pill above and dashed 'really' pill below the reticle circle
    // so the hatched error interior stays completely unobstructed on both 390px and 1280px.
    const topTrapY = y + padT + tagH / 2 + 1;
    const botTrapY = y + h - padB - tagH / 2 - 1;
    if (isSetup) {
      solidTag(ctx, c, fmt(P.imgMm) + ' mm', cx, cy, tagSz, {
        bg: alpha(c.bgSurface, 0.94), border: c.s2, ink: c.label, center: true,
        minX: x + 4, maxX: x + w - 4,
      });
    } else if (isS2Trap) {
      solidTag(ctx, c, fmtBig(cl.imgUm) + ' ' + UM, cx, topTrapY, tagSz, {
        bg: c.bad, border: darken(c.bad, 0.35), ink: inkOn(c, c.bad), center: true, tilt: -0.02,
        minX: x + 3, maxX: x + w - 3,
      });
      solidTag(ctx, c, 'really ' + fmtBig(t.imgUm) + ' ' + UM, cx, botTrapY, tagSz, {
        bg: alpha(c.bgSurface, 0.96), border: c.label, ink: c.label, center: true, dashed: true,
        minX: x + 3, maxX: x + w - 3,
      });
    } else if (dr === 'mul1000' || (!v.method && v.solved === 2)) {
      const bg = iChg ? c.s5ink : c.s3;
      solidTag(ctx, c, fmtBig(t.imgUm) + ' ' + UM, cx, cy, tagSz, {
        bg, border: darken(bg, 0.35), ink: inkOn(c, bg), center: true,
        minX: x + 3, maxX: x + w - 3,
      });
    } else if (isS3Trap) {
      solidTag(ctx, c, fmtBig(cl.realUm) + ' ' + UM, cx, topTrapY, tagSz, {
        bg: c.bad, border: darken(c.bad, 0.35), ink: inkOn(c, c.bad), center: true, tilt: -0.02,
        minX: x + 3, maxX: x + w - 3,
      });
      solidTag(ctx, c, 'really ' + fmt(t.realUm) + ' ' + UM, cx, botTrapY, tagSz, {
        bg: alpha(c.bgSurface, 0.96), border: c.label, ink: c.label, center: true, dashed: true,
        minX: x + 3, maxX: x + w - 3,
      });
    } else if (isS3) {
      const bg = rChg ? c.s5ink : c.s3;
      solidTag(ctx, c, 'real = ' + fmt(t.realUm) + ' ' + UM, cx, cy, tagSz, {
        bg, border: darken(bg, 0.35), ink: inkOn(c, bg), center: true,
        minX: x + 3, maxX: x + w - 3,
      });
    }

    return { x: cx, y: cy };
  }

  /** Working card (right column): rimmed notebook card with 3D numbered step badges. */
  _cmColumn(ctx, c, v, Ly, u) {
    let items = pillsFor(v, Ly.narrow);
    if (!items.length) return;
    const { x, y: cy0, w: cw, h: chh } = Ly.col;
    const size = Ly.narrow ? Math.max(15, Ly.px - 2) : Ly.px;
    const lineH = size + 5, gap = 8;
    const tabH = Ly.px + 16;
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
    ctx.font = font(c, 800, Ly.px, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('working', x + 14, cy0 + tabH / 2);

    const bub = Math.round(size * 0.54);
    const textX = x + 12 + bub * 2 + 8;
    const textW = x + cw - 18 - textX;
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
  _cmStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    // Setup: 3 rimmed cards showing ONLY givens (ZERO answer leaks).
    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Objective lens', val: fmt(P.mObj) + TIMES_UNIT, col: c.s1 },
        { title: 'Eyepiece lens', val: fmt(P.mEye) + TIMES_UNIT, col: c.s2 },
        { title: 'Image diameter', val: fmt(P.imgMm) + ' mm', col: c.s3 },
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

/** Tactile biconvex glass lens with collar caps. */
function drawLens(ctx, c, cx, cy, w, h, col, dimmed) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy);
  ctx.quadraticCurveTo(cx, cy - h, cx + w / 2, cy);
  ctx.quadraticCurveTo(cx, cy + h, cx - w / 2, cy);
  ctx.closePath();
  ctx.fillStyle = dimmed ? alpha(c.bad, 0.22) : alpha(col, 0.28);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = dimmed ? c.bad : darken(col, 0.25);
  ctx.stroke();
  // End collar nubs
  ctx.fillStyle = alpha(c.stroke, 0.85);
  ctx.fillRect(cx - w / 2 - 4, cy - 4, 5, 8);
  ctx.fillRect(cx + w / 2 - 1, cy - 4, 5, 8);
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

  // Step 1: Total magnification
  if ((method && mstep === 's1') || (!method && solved === 1)) {
    if (!v.wrong) {
      return {
        capRatio: 0.72, fillRatio: 0.72, barCol: c.s1, overflow: false,
        leftText: fmt(P.mObj) + TIMES + fmt(P.mEye) + ' = ' + fmt(t.mTotal) + TIMES_UNIT,
        leftShort: 'Total = ' + fmt(t.mTotal) + TIMES_UNIT,
        rightText: 'total mag = ' + fmt(t.mTotal) + TIMES_UNIT,
      };
    }
    const capR = 0.74;
    const claimR = Math.max(0.10, capR * (cl.mTotal / t.mTotal));
    return {
      capRatio: capR, fillRatio: claimR, barCol: c.bad, overflow: false,
      ghostRatio: capR, ghostMuted: false,
      leftText: method === 'addLenses'
        ? 'Claimed ' + fmt(cl.mTotal) + TIMES_UNIT + ' (added powers)'
        : 'Claimed ' + fmt(cl.mTotal) + TIMES_UNIT + ' (objective only)',
      leftShort: 'Claimed ' + fmt(cl.mTotal) + TIMES_UNIT,
      leftBad: true,
      rightText: 'really ' + fmt(t.mTotal) + TIMES_UNIT,
      rightBad: true,
    };
  }

  // Step 2: Observed image diameter in um
  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!v.wrong) {
      return {
        capRatio: 0.72, fillRatio: 0.72, barCol: c.s2, overflow: false,
        leftText: fmt(P.imgMm) + TIMES + '1000 = ' + fmtBig(t.imgUm) + ' ' + UM,
        leftShort: 'Image = ' + fmtBig(t.imgUm) + ' ' + UM,
        rightText: 'image = ' + fmtBig(t.imgUm) + ' ' + UM,
      };
    }
    const capR = 0.74;
    const claimR = method === 'mul100' ? 0.16 : 0.06;
    return {
      capRatio: capR, fillRatio: claimR, barCol: c.bad, overflow: false,
      ghostRatio: capR, ghostMuted: false,
      leftText: method === 'mul100'
        ? 'Claimed ' + fmtBig(cl.imgUm) + ' ' + UM + ' (used 100)'
        : 'Claimed ' + fmt(cl.imgUm) + ' ' + UM + ' (divided)',
      leftShort: 'Claimed ' + fmtBig(cl.imgUm) + ' ' + UM,
      leftBad: true,
      rightText: 'really ' + fmtBig(t.imgUm) + ' ' + UM,
      rightBad: true,
    };
  }

  // Step 3 / end / what-if: Actual specimen size in um
  const rChg = !!(gh && Math.abs(t.realUm - gh.t.realUm) > 1e-6);
  if (!v.wrong) {
    const maxR = Math.max(t.realUm, gh ? gh.t.realUm : 0, 120);
    return {
      capRatio: Math.max(0.14, clamp01(t.realUm / maxR)),
      fillRatio: Math.max(0.14, clamp01(t.realUm / maxR)),
      barCol: rChg ? c.s5ink : c.s3,
      overflow: false,
      ghostRatio: gh ? Math.max(0.12, clamp01(gh.t.realUm / maxR)) : null,
      ghostMuted: true,
      leftText: fmtBig(t.imgUm) + DIV + fmt(t.mTotal) + ' = ' + fmt(t.realUm) + ' ' + UM,
      leftShort: 'real = ' + fmt(t.realUm) + ' ' + UM,
      rightText: gh ? 'orig ' + fmt(gh.t.realUm) + ' ' + UM : 'actual = ' + fmt(t.realUm) + ' ' + UM,
      rightCmp: rChg,
    };
  }

  if (method === 'mulByMag') {
    return {
      capRatio: 0.28, fillRatio: 0.96, barCol: c.bad, overflow: true,
      ghostRatio: 0.28, ghostMuted: false,
      leftText: 'Claimed ' + fmtBig(cl.realUm) + ' ' + UM + ' (multiplied)',
      leftShort: 'Claimed ' + fmtBig(cl.realUm) + ' ' + UM,
      leftBad: true,
      rightText: 'really ' + fmt(t.realUm) + ' ' + UM,
      rightBad: true,
    };
  }

  // forgotConvert
  return {
    capRatio: 0.72, fillRatio: 0.06, barCol: c.bad, overflow: false,
    ghostRatio: 0.72, ghostMuted: false,
    leftText: 'Claimed ' + fmt(cl.realUm) + ' ' + UM + ' (mm not ' + UM + ')',
    leftShort: 'Claimed ' + fmt(cl.realUm) + ' ' + UM,
    leftBad: true,
    rightText: 'really ' + fmt(t.realUm) + ' ' + UM,
    rightBad: true,
  };
}

function pillsFor(v, narrow = false) {
  const { P, truth: t, claim: cl, draw: dr, changed: chg } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });
  const tx = narrow ? TIMES_UNIT : TIMES;
  const dv = narrow ? String.fromCharCode(247) : DIV;
  const eq = narrow ? '=' : ' = ';

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    if (chg.mObj) add('what if: objective = ' + fmt(P.mObj) + TIMES_UNIT, 'cmp', 9);
    else if (chg.mEye) add('what if: eyepiece = ' + fmt(P.mEye) + TIMES_UNIT, 'cmp', 9);
    else add('what if: image = ' + fmt(P.imgMm) + ' mm', 'cmp', 9);
    add('M = ' + fmt(t.mTotal) + TIMES_UNIT + ', img = ' + fmtBig(t.imgUm) + ' ' + UM, 'cmp', 9);
  }

  switch (dr) {
    case 'mulLenses':
      add('eyepiece magnifies the objective image', 's1');
      add('M' + eq + fmt(P.mObj) + tx + fmt(P.mEye) + eq + fmt(t.mTotal) + TIMES_UNIT, 'lawn', 3);
      break;
    case 'addLenses':
      add(fmt(P.mObj) + PLUS + fmt(P.mEye) + ' = ' + fmt(cl.mTotal) + TIMES_UNIT, 'bad');
      add('two lenses in series compound, not add', 'bad');
      add('really ' + fmt(P.mObj) + tx + fmt(P.mEye) + eq + fmt(t.mTotal) + TIMES_UNIT, 'really', 2);
      break;
    case 'useObjOnly':
      add('used objective ' + fmt(cl.mTotal) + TIMES_UNIT + ' alone', 'bad');
      add('the ' + fmt(P.mEye) + TIMES_UNIT + ' eyepiece magnifies it again', 'bad');
      add('really ' + fmt(P.mObj) + tx + fmt(P.mEye) + eq + fmt(t.mTotal) + TIMES_UNIT, 'really', 2);
      break;
    case 'mul1000':
      add('1 mm = 1000 ' + UM, 's2');
      add(fmt(P.imgMm) + tx + '1000' + eq + fmtBig(t.imgUm) + ' ' + UM, 'lawn', 3);
      break;
    case 'mul100':
      add(fmt(P.imgMm) + tx + '100' + eq + fmtBig(cl.imgUm) + ' ' + UM, 'bad');
      add('1 mm has 1000 ' + UM + ', not 100', 'bad');
      add('really ' + fmt(P.imgMm) + tx + '1000' + eq + fmtBig(t.imgUm) + ' ' + UM, 'really', 2);
      break;
    case 'div1000':
      add(fmt(P.imgMm) + dv + '1000' + eq + fmt(cl.imgUm) + ' ' + UM, 'bad');
      add(UM + ' is smaller than mm, so multiply', 'bad');
      add('really ' + fmt(P.imgMm) + tx + '1000' + eq + fmtBig(t.imgUm) + ' ' + UM, 'really', 2);
      break;
    case 'divByMag':
      add('undo ' + fmt(t.mTotal) + TIMES_UNIT + ' magnification by dividing', 'muted');
      add(fmtBig(t.imgUm) + dv + fmt(t.mTotal) + eq + fmt(t.realUm) + ' ' + UM, 'lawn', 3);
      break;
    case 'mulByMag':
      add(fmtBig(t.imgUm) + tx + fmt(t.mTotal) + eq + fmtBig(cl.realUm) + ' ' + UM, 'bad');
      add('real cell must be smaller than its image', 'bad');
      add('really ' + fmtBig(t.imgUm) + dv + fmt(t.mTotal) + eq + fmt(t.realUm) + ' ' + UM, 'really', 2);
      break;
    case 'forgotConvert':
      add(fmt(P.imgMm) + dv + fmt(t.mTotal) + eq + fmt(cl.realUm) + ' mm', 'bad');
      add('that answer is in mm, not ' + UM, 'bad');
      add('really ' + fmtBig(t.imgUm) + dv + fmt(t.mTotal) + eq + fmt(t.realUm) + ' ' + UM, 'really', 2);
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
  const P = { ...CompoundMicroscopeScaleScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(CompoundMicroscopeScaleScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return CompoundMicroscopeScaleScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && CompoundMicroscopeScaleScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? CompoundMicroscopeScaleScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['mulLenses', 'mul1000', 'divByMag'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && CompoundMicroscopeScaleScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: CompoundMicroscopeScaleScene.METHODS[cs.method].step };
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
