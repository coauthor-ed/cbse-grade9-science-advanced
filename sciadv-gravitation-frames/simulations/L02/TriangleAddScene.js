// TriangleAddScene.js - Clean parchment-grid graphical vector addition (Activity 2.4) on SimScene canvas.
// 4 units east + 3 units north = 5 units at 36.9 deg north of east via headToTailSlide.
// Dynamic origin: resultant ALWAYS draws from actual firstTail to firstTail + (4, 3).
// Serves blk-l02-s03 (3 beats): b0 apart -> b1 animated headToTailSlide -> b2 animated order swap.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, darken, lighten, luma, font, rr, clamp, clamp01, lerp,
  drawBackdrop,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import {
  drawArrow, drawAngleArc, drawBadgePill, headToTailSlide,
} from '../shared/FramesArrows.js';

const TAU = Math.PI * 2;
const STAGE_W = 680;
const STAGE_H = 440;
const FOCUS_PULSE_S = 0.6;
const SNAP_U = 0.65;

const WIN = { x0: -1, x1: 6, y0: -1, y1: 5 }; // 7 x 6 grid
const APART_E = [0, 0];
const APART_N = [4, 1.5];

const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

function drawCrispText(ctx, c, text, x, y, o = {}) {
  const sz = Math.max(26, o.size ?? 26);
  ctx.save();
  ctx.font = font(c, o.weight ?? 800, sz, o.display !== false);
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = o.baseline ?? 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = o.halo ?? 6;
  ctx.strokeStyle = alpha(c.bgSurface, 0.92);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = o.col ?? c.label;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export class TriangleAddScene extends SimScene {
  static WIDTH = STAGE_W;
  static HEIGHT = STAGE_H;
  static SETTING = 'none';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static BEAT_STEP_MAP = MAP3;
  static FOCUS_IDS = ['east-arrow', 'north-arrow', 'resultant-arrow', 'right-angle'];
  static CONTROLS = [
    { type: 'button', id: 'join',     label: 'Join head-to-tail' },
    { type: 'button', id: 'order-ne', label: 'Try 3 N then 4 E' },
    { type: 'button', id: 'order-en', label: 'Try 4 E then 3 N' },
    { type: 'button', id: 'reset',    label: 'Reset' },
  ];
  static ARIA_LABEL = 'Graphical vector addition on a unit grid: slide a 3-unit north arrow head-to-tail onto a 4-unit east arrow, or swap their order, to see the identical 5-unit resultant at 36.9 degrees north of east.';

  constructor(container, config) {
    super(container, config);
    this._eTail = APART_E.slice();
    this._nTail = APART_N.slice();
    this._joined = false;
    this._order = 1; // 1: E then N; 2: N then E
    this._animKind = 'fade'; // 'fade' | 'join1' | 'swap2' | 'swap1' | 'none'
    this._animT = 0;
    this._animDur = 0.4;
    this._fromE = APART_E.slice();
    this._fromN = APART_N.slice();
    this._grab = null;
    this._manualCelebrated = false;
    this._narrFocus = { narrated: false, on: new Set(), held: new Set(), since: 0 };
  }

  narrationFocus(f) {
    this._narrFocus = {
      narrated: !!f?.narrated,
      on: new Set(f?.on || []),
      held: new Set(f?.held || []),
      since: this.clock,
    };
    this.animateFor?.(700);
  }

  enter(stage) {
    this._grab = null;
    if (stage === 0) {
      this._eTail = APART_E.slice();
      this._nTail = APART_N.slice();
      this._joined = false;
      this._order = 1;
      this._animKind = 'fade';
      this._animDur = dur(0.45);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(750);
    } else if (stage === 1) {
      this._eTail = [0, 0];
      this._nTail = [4, 0];
      this._fromE = APART_E.slice();
      this._fromN = APART_N.slice();
      this._joined = true;
      this._order = 1;
      this._animKind = 'join1';
      this._animDur = dur(1.4);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(1750);
    } else {
      this._nTail = [0, 0];
      this._eTail = [0, 3];
      this._fromE = [0, 0];
      this._fromN = [4, 0];
      this._joined = true;
      this._order = 2;
      this._animKind = 'swap2';
      this._animDur = dur(1.5);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(1850);
    }
  }

  update(d) {
    if (this._animDur > 0 && this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + d);
    }
  }

  busy() {
    if (this._grab) return true;
    if (this._animDur > 0 && this._animT < this._animDur) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  _gridSpec() {
    const spanX = WIN.x1 - WIN.x0; // 7
    const spanY = WIN.y1 - WIN.y0; // 6
    const u = 60;
    const gw = spanX * u; // 420
    const gh = spanY * u; // 360
    const gx = Math.round((STAGE_W - gw) / 2); // 130
    const gy = 24;
    return {
      u, gx, gy, gw, gh,
      pt: (m) => ({ x: gx + (m[0] - WIN.x0) * u, y: gy + (WIN.y1 - m[1]) * u }),
      toGrid: (p) => [(p.x - gx) / u + WIN.x0, WIN.y1 - (p.y - gy) / u],
    };
  }

  _startJoin(order) {
    this._grab = null;
    if (order === 1) {
      const base = this._joined && this._order === 1 ? this._eTail.slice() : [0, 0];
      this._fromE = this._eTail.slice();
      this._fromN = this._joined ? [base[0] + 4, base[1] + 1.5] : this._nTail.slice();
      this._eTail = base;
      this._nTail = [base[0] + 4, base[1]];
      this._joined = true;
      this._order = 1;
      this._animKind = 'join1';
      this._animDur = dur(1.4);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(1750);
    } else {
      const base = this._joined && this._order === 2 ? this._nTail.slice() : [0, 0];
      this._fromE = this._eTail.slice();
      this._fromN = this._nTail.slice();
      this._nTail = base;
      this._eTail = [base[0], base[1] + 3];
      this._joined = true;
      this._order = 2;
      this._animKind = 'swap2';
      this._animDur = dur(1.5);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(1850);
    }
  }

  isControlHidden(id) {
    const isNE = this._joined && this._order === 2;
    if (id === 'order-ne') return isNE;
    if (id === 'order-en') return !isNE;
    return super.isControlHidden(id);
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'join' || id === 'order-en') {
      this._startJoin(1);
    } else if (id === 'order-ne') {
      this._startJoin(2);
    } else if (id === 'reset') {
      this._grab = null;
      this._eTail = APART_E.slice();
      this._nTail = APART_N.slice();
      this._joined = false;
      this._order = 1;
      this._animKind = 'none';
      this._animDur = 0;
      this._animT = 0;
      this.animateFor?.(350);
    }
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    const g = this._gridSpec();
    const ep = g.pt(this._eTail);
    const np = g.pt(this._nTail);
    const de = Math.hypot(p.x - ep.x, p.y - ep.y);
    const dn = Math.hypot(p.x - np.x, p.y - np.y);
    if (dn <= 28 && dn <= de) this._grab = 'n';
    else if (de <= 28) this._grab = 'e';
    else this._grab = null;

    if (this._grab) {
      this._animKind = 'none';
      this._animT = this._animDur;
      this.animateFor?.(500);
      return true;
    }
    return false;
  }

  pointerMove(p) {
    if (!this._grab) return false;
    const g = this._gridSpec();
    const m = g.toGrid(p);
    const prevJoined = this._joined;

    if (this._grab === 'n') {
      const eHead = [this._eTail[0] + 4, this._eTail[1]];
      if (Math.hypot(m[0] - eHead[0], m[1] - eHead[1]) <= SNAP_U) {
        this._nTail = eHead.slice();
        this._joined = true;
        this._order = 1;
      } else {
        this._nTail = [clamp(m[0], WIN.x0, WIN.x1), clamp(m[1], WIN.y0, WIN.y1 - 3)];
        this._joined = false;
      }
    } else {
      const nHead = [this._nTail[0], this._nTail[1] + 3];
      if (Math.hypot(m[0] - nHead[0], m[1] - nHead[1]) <= SNAP_U) {
        this._eTail = nHead.slice();
        this._joined = true;
        this._order = 2;
      } else {
        this._eTail = [clamp(m[0], WIN.x0, WIN.x1 - 4), clamp(m[1], WIN.y0, WIN.y1)];
        this._joined = false;
      }
    }

    if (this._joined && !prevJoined && !this._manualCelebrated) {
      this._manualCelebrated = true;
      const origin = this._order === 1 ? this._eTail : this._nTail;
      const mid = g.pt([origin[0] + 2, origin[1] + 1.5]);
      this.celebrate(mid.x, mid.y, 18);
    }
    if (this._joined !== prevJoined) this.requestUiUpdate?.();
    this.animateFor?.(350);
    return false;
  }

  pointerUp() {
    if (!this._grab) return false;
    this._grab = null;
    this.animateFor?.(300);
    return false;
  }

  _isFocused(id) {
    return this._narrFocus.narrated && this._narrFocus.on.has(id);
  }

  _drawFocusRing(ctx, c, x, y, w, h, r = 14) {
    const u = clamp01((this.clock - this._narrFocus.since) / FOCUS_PULSE_S);
    const ind = indicate(u, 0.08);
    const pad = 4 + ind.k * 4;
    ctx.save();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = alpha(c.accent, 0.32 + 0.28 * ind.k);
    ctx.lineWidth = 9;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  _drawGrid(ctx, c, g) {
    const light = luma(c.bgSurface) > 0.5;
    ctx.save();
    rr(ctx, g.gx - 4, g.gy - 4, g.gw + 8, g.gh + 8, 10);
    ctx.fillStyle = alpha(c.bgSurface, light ? 0.62 : 0.48);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, light ? 0.32 : 0.36);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = alpha(c.annot, light ? 0.28 : 0.32);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let mx = WIN.x0; mx <= WIN.x1; mx++) {
      const px = g.pt([mx, 0]).x;
      ctx.moveTo(px, g.gy); ctx.lineTo(px, g.gy + g.gh);
    }
    for (let my = WIN.y0; my <= WIN.y1; my++) {
      const py = g.pt([0, my]).y;
      ctx.moveTo(g.gx, py); ctx.lineTo(g.gx + g.gw, py);
    }
    ctx.stroke();

    // Subtle origin axes
    const orig = g.pt([0, 0]);
    ctx.strokeStyle = alpha(c.stroke, light ? 0.44 : 0.48);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(g.gx, orig.y); ctx.lineTo(g.gx + g.gw, orig.y);
    ctx.moveTo(orig.x, g.gy); ctx.lineTo(orig.x, g.gy + g.gh);
    ctx.stroke();

    // Crisp 26 px axis tick numbers
    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let mx = 0; mx <= WIN.x1; mx++) {
      ctx.fillText(String(mx), g.pt([mx, 0]).x, g.gy + g.gh + 10);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let my = 0; my <= WIN.y1; my++) {
      ctx.fillText(String(my), g.gx - 12, g.pt([0, my]).y);
    }
    ctx.restore();
  }

  _drawDragRing(ctx, c, pt, col, a = 1) {
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 16, 0, TAU);
    ctx.fillStyle = alpha(col, 0.20);
    ctx.fill();
    ctx.strokeStyle = alpha(col, 0.72);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 8.5, 0, TAU);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  // Computes current animated arrow positions (pure deterministic function of _animT)
  _currentPose(g) {
    const rawU = this._animDur > 0 ? clamp01(this._animT / this._animDur) : 1;
    const u = g.u;

    if (this._animKind === 'fade') {
      const fadeA = 0.25 + 0.75 * (rawU * rawU * (3 - 2 * rawU));
      const ep = g.pt(this._eTail);
      const np = g.pt(this._nTail);
      return {
        alpha: fadeA,
        ePt: ep,
        nPt: np,
        joined: false,
        order: 1,
        resGrow: 0,
        rightAlpha: 0,
        firstTailPt: ep,
        cornerPt: null,
      };
    }

    if (this._animKind === 'join1') {
      const ePt = g.pt(this._eTail);
      const nStart = g.pt(this._fromN);
      const slide = headToTailSlide(
        { x: ePt.x, y: ePt.y, dx: 4 * u, dy: 0 },
        { x: nStart.x, y: nStart.y, dx: 0, dy: -3 * u },
        rawU,
      );
      const rightAlpha = clamp01((rawU - 0.56) / 0.16);
      return {
        alpha: 1,
        ePt: { x: slide.v1.x, y: slide.v1.y },
        nPt: { x: slide.v2.x, y: slide.v2.y },
        joined: rawU >= 0.58,
        order: 1,
        resGrow: slide.resultant.grow,
        rightAlpha,
        firstTailPt: { x: slide.v1.x, y: slide.v1.y },
        cornerPt: { x: slide.v1.x + 4 * u, y: slide.v1.y },
      };
    }

    if (this._animKind === 'swap2') {
      const nTarget = g.pt(this._nTail); // (0, 0)
      const nFrom = g.pt(this._fromN);
      const eLift = g.pt([this._nTail[0] + 0.7, this._nTail[1] + 1.2]);
      const eFrom = g.pt(this._fromE);

      if (rawU < 0.22) {
        const p1 = clamp01(rawU / 0.22);
        const s1 = p1 * p1 * (3 - 2 * p1);
        return {
          alpha: 1,
          ePt: { x: lerp(eFrom.x, eLift.x, s1), y: lerp(eFrom.y, eLift.y, s1) },
          nPt: { x: lerp(nFrom.x, nTarget.x, s1), y: lerp(nFrom.y, nTarget.y, s1) },
          joined: false,
          order: 2,
          resGrow: 0,
          rightAlpha: 0,
          firstTailPt: nTarget,
          cornerPt: null,
        };
      }
      const p2 = clamp01((rawU - 0.22) / 0.78);
      const slide = headToTailSlide(
        { x: nTarget.x, y: nTarget.y, dx: 0, dy: -3 * u },
        { x: eLift.x, y: eLift.y, dx: 4 * u, dy: 0 },
        p2,
      );
      const rightAlpha = clamp01((p2 - 0.56) / 0.16);
      return {
        alpha: 1,
        nPt: { x: slide.v1.x, y: slide.v1.y },
        ePt: { x: slide.v2.x, y: slide.v2.y },
        joined: p2 >= 0.58,
        order: 2,
        resGrow: slide.resultant.grow,
        rightAlpha,
        firstTailPt: { x: slide.v1.x, y: slide.v1.y },
        cornerPt: { x: slide.v1.x, y: slide.v1.y - 3 * u },
      };
    }

    // Manual / settled state: dynamic origin ALWAYS derives from actual firstTail!
    const ep = g.pt(this._eTail);
    const np = g.pt(this._nTail);
    const firstTailPt = this._order === 1 ? ep : np;
    const cornerPt = this._joined
      ? (this._order === 1 ? { x: ep.x + 4 * u, y: ep.y } : { x: np.x, y: np.y - 3 * u })
      : null;
    return {
      alpha: 1,
      ePt: ep,
      nPt: np,
      joined: this._joined,
      order: this._order,
      resGrow: this._joined ? 1 : 0,
      rightAlpha: this._joined ? 1 : 0,
      firstTailPt,
      cornerPt,
    };
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'none' });
    const g = this._gridSpec();
    this._drawGrid(ctx, c, g);

    const pose = this._currentPose(g);
    const u = g.u;
    const eDx = 4 * u, eDy = 0;
    const nDx = 0, nDy = -3 * u;
    const light = luma(c.bgSurface) > 0.5;
    const eCol = c.s7;
    const nCol = c.s3;
    const rCol = c.s2;

    // Right-angle square at the joined corner (order 1: bottom-right; order 2: top-left)
    if (pose.rightAlpha > 0.02 && pose.cornerPt) {
      const startA = pose.order === 1 ? Math.PI : 0;
      const endA = pose.order === 1 ? -Math.PI / 2 : Math.PI / 2;
      drawAngleArc(ctx, c, {
        cx: pose.cornerPt.x,
        cy: pose.cornerPt.y,
        r: 36,
        startAngle: startA,
        endAngle: endA,
        rightAngle: true,
        col: c.s1,
        alpha: pose.rightAlpha,
      });
    }

    // East arrow (4 units east)
    drawArrow(ctx, c, {
      x: pose.ePt.x, y: pose.ePt.y, dx: eDx, dy: eDy,
      col: eCol, width: 11, dot: false, alpha: pose.alpha,
    });

    // North arrow (3 units north)
    drawArrow(ctx, c, {
      x: pose.nPt.x, y: pose.nPt.y, dx: nDx, dy: nDy,
      col: nCol, width: 11, dot: false, alpha: pose.alpha,
    });

    // Dynamic-origin amber dashed resultant from firstTail -> firstTail + (4, 3)
    const resTip = { x: pose.firstTailPt.x + eDx, y: pose.firstTailPt.y + nDy };
    let resPillBox = null;
    const avoid = [];

    if (pose.resGrow > 0.02) {
      drawArrow(ctx, c, {
        x: pose.firstTailPt.x,
        y: pose.firstTailPt.y,
        x2: resTip.x,
        y2: resTip.y,
        kind: 'resultant',
        col: rCol,
        dashed: true,
        width: 11,
        grow: pose.resGrow,
        dot: true,
      });
    }

    // Drag rings on both arrow tails
    this._drawDragRing(ctx, c, pose.ePt, eCol, pose.alpha);
    this._drawDragRing(ctx, c, pose.nPt, nCol, pose.alpha);

    // Clean outside labels (>= 26 design px, zero overlap!)
    const eMidX = pose.ePt.x + eDx / 2;
    const eLabelY = pose.order === 2 && pose.joined
      ? clamp(pose.ePt.y - 30, 34, STAGE_H - 34)
      : clamp(pose.ePt.y + 30, 34, STAGE_H - 46);
    drawCrispText(ctx, c, '4 units E', clamp(eMidX, 90, STAGE_W - 90), eLabelY, {
      size: 26,
      col: light ? darken(eCol, 0.28) : lighten(eCol, 0.24),
    });
    avoid.push({ x0: eMidX - 66, y0: eLabelY - 18, w: 132, h: 36 });

    const nMidY = pose.nPt.y + nDy / 2;
    const nOnLeft = pose.order === 2 && pose.joined;
    const nLabelX = nOnLeft
      ? clamp(pose.nPt.x + 66, 72, STAGE_W - 76)
      : clamp(pose.nPt.x + 70, 72, STAGE_W - 76);
    const nLabelY = clamp(nOnLeft ? nMidY - 28 : nMidY, 38, STAGE_H - 58);
    drawCrispText(ctx, c, '3 units N', nLabelX, nLabelY, {
      size: 26,
      col: light ? darken(nCol, 0.28) : lighten(nCol, 0.24),
    });
    avoid.push({ x0: nLabelX - 66, y0: nLabelY - 18, w: 132, h: 36 });

    // Resultant pill placed cleanly on the open side of the hypotenuse
    if (pose.resGrow > 0.25) {
      const pAlpha = clamp01((pose.resGrow - 0.25) / 0.45);
      const rMidX = (pose.firstTailPt.x + resTip.x) / 2;
      const rMidY = (pose.firstTailPt.y + resTip.y) / 2;
      // Order 1: open space is upper-left; Order 2: open space is lower-right
      const px = pose.order === 1 ? rMidX - 76 : rMidX + 82;
      const py = pose.order === 1 ? rMidY - 64 : rMidY + 62;
      resPillBox = drawBadgePill(ctx, c, '5 units, 36.9\u00b0 N of E', px, py, {
        bg: rCol,
        size: 26,
        alpha: pAlpha,
        avoid,
        frame: { x: 14, y: 12, w: STAGE_W - 28, h: STAGE_H - 56 },
      });
    }

    // Focus cue rings for all 4 registered FOCUS_IDS
    if (this._isFocused('east-arrow')) {
      this._drawFocusRing(ctx, c, pose.ePt.x - 16, pose.ePt.y - 22, eDx + 32, 44, 14);
    }
    if (this._isFocused('north-arrow')) {
      this._drawFocusRing(ctx, c, pose.nPt.x - 22, pose.nPt.y + nDy - 16, 44, -nDy + 32, 14);
    }
    if (this._isFocused('resultant-arrow') && pose.resGrow > 0.05) {
      const x0 = Math.min(pose.firstTailPt.x, resTip.x) - 16;
      const y0 = Math.min(pose.firstTailPt.y, resTip.y) - 16;
      const rw = Math.abs(resTip.x - pose.firstTailPt.x) + 32;
      const rh = Math.abs(resTip.y - pose.firstTailPt.y) + 32;
      this._drawFocusRing(ctx, c, x0, y0, rw, rh, 14);
      if (resPillBox) {
        this._drawFocusRing(ctx, c, resPillBox.x0, resPillBox.y0, resPillBox.w, resPillBox.h, 14);
      }
    }
    if (this._isFocused('right-angle') && pose.cornerPt) {
      this._drawFocusRing(ctx, c, pose.cornerPt.x - 32, pose.cornerPt.y - 32, 64, 64, 12);
    }
  }

  testState() {
    const origin = this._order === 1 ? this._eTail : this._nTail;
    return {
      stage: this.stage,
      joined: this._joined,
      order: this._order,
      eTail: this._eTail.slice(),
      nTail: this._nTail.slice(),
      firstTail: origin.slice(),
      farHead: [origin[0] + 4, origin[1] + 3],
      tag: this._joined ? '5 units, 36.9\u00b0 N of E' : '',
    };
  }
}
