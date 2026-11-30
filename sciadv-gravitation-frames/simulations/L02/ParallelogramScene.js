// ParallelogramScene.js - Parallelogram vector addition & subtraction on SimScene canvas.
// Serves blk-l02-s05 (3 beats):
//   b0 (acute 45 deg, Reverse v OFF): animates u, v, faint parallel sides, arrowed sum & diff + arc.
//   b1: bounded 1.5 s sweep 45 -> 90 -> 135 -> 90 deg (settles at 90 deg rectangle 5.0 = 5.0).
//   b2 (Reverse v ON): animates 1.4 s copy of v rotating 180 deg into -v (0.6 s), sliding head-to-tail
//       onto tip of u (0.4 s), and dashed resultant O -> tip of -v growing (0.4 s) matching live diff.
// True obtuse-angle math dynamically computed for every angle 15..175 deg; arrowheads on EVERY vector;
// WORLDS (acute, right, obtuse) + worldValues({ angleDeg }) for breakIt; exact Focus data-narr IDs.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, darken, lighten, luma, contrast, font, rr, clamp, clamp01, lerp,
  drawBackdrop,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import {
  drawArrow, drawAngleArc, drawBadgePill, placeArrowLabels,
} from '../shared/FramesArrows.js';

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const STAGE_W = 680;
const STAGE_H = 440;
const FOCUS_PULSE_S = 0.6;

const U_LEN = 4;
const V_LEN = 3;
const ANG_MIN = 15;
const ANG_MAX = 175;
const ANG_STEP = 5;
const ANG_DEF = 45;

// Fixed world-to-screen mapping: O = (224, 240), 48 px/unit.
// Every vector (u, v, u+v, u-v, -v, rotating -v) stays comfortably inside [70..610] x [76..396].
const UNIT_PX = 48;
const ORIGIN_X = 224;
const ORIGIN_Y = 240;

const DUR_B0 = 1.0;
const DUR_B1 = 1.5;
const DUR_B2 = 1.4;
const DUR_MORPH = 0.35;

const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
// blk-l02-s05 has 3 prose beats + 2 inline asks (a1 after 1, a2 after 2) = 5 host steps:
// 0=b0 (45 deg), 1=b1 (90 deg sweep), 2=Ask a1 (stage 3: 45 deg + widen-arc prompt, Reverse v OFF),
// 3=b2 (stage 2: Reverse v ON, -v flip), 4=Ask a2 (stage 4: 60 deg, Reverse v ON).
const MAP5 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 3, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
  [{ idx: 4, dwellMs: null }],
];

function highContrastPill(c, baseCol) {
  const ink = luma(c.bgSurface) > luma(c.label) ? c.bgSurface : c.label;
  let fill = baseCol;
  if (contrast(ink, fill) >= 5.8) return { bg: fill, ink };
  for (let step = 1; step <= 8; step += 1) {
    const cand = darken(baseCol, step * 0.08);
    if (contrast(ink, cand) >= 5.8) return { bg: cand, ink };
    fill = cand;
  }
  return { bg: fill, ink };
}

const smooth = (u) => {
  const k = clamp01(u);
  return k * k * (3 - 2 * k);
};

function toScreen(wx, wy) {
  return { x: ORIGIN_X + wx * UNIT_PX, y: ORIGIN_Y - wy * UNIT_PX };
}

function fromScreen(px, py) {
  return { wx: (px - ORIGIN_X) / UNIT_PX, wy: (ORIGIN_Y - py) / UNIT_PX };
}

function sumLen(deg) {
  const r = deg * D2R;
  return Math.hypot(U_LEN + V_LEN * Math.cos(r), V_LEN * Math.sin(r));
}

function diffLen(deg) {
  const r = deg * D2R;
  return Math.hypot(U_LEN - V_LEN * Math.cos(r), V_LEN * Math.sin(r));
}

function drawCrispText(ctx, c, text, x, y, o = {}) {
  const sz = Math.max(26, o.size ?? 26);
  ctx.save();
  ctx.font = font(c, o.weight ?? 800, sz, o.display !== false);
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = o.baseline ?? 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = o.halo ?? 6;
  ctx.strokeStyle = alpha(c.bgSurface, 0.94);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = o.col ?? c.label;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export class ParallelogramScene extends SimScene {
  static WIDTH = STAGE_W;
  static HEIGHT = STAGE_H;
  static SETTING = 'none';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = {
    3: MAP3,
    5: MAP5,
  };
  static FOCUS_IDS = [
    'origin-o', 'sum-diag', 'diff-diag', 'angle-arc', 'neg-v-arrow', 'diff-resultant',
  ];
  static WORLDS = {
    acute:  { label: { en: 'Acute (45\u00b0)' },  params: { angleDeg: 45 } },
    right:  { label: { en: 'Right (90\u00b0)' },  params: { angleDeg: 90 } },
    obtuse: { label: { en: 'Obtuse (135\u00b0)' }, params: { angleDeg: 135 } },
  };
  static CONTROLS = [
    { type: 'slider', id: 'angleDeg', label: 'Angle', min: ANG_MIN, max: ANG_MAX, step: ANG_STEP, value: ANG_DEF, suffix: '\u00b0' },
    { type: 'toggle', id: 'reverseV', label: 'Reverse v', value: false },
  ];
  static ARIA_LABEL = 'Parallelogram method for two vectors from corner O: u is 4 units east and v is 3 units at an adjustable angle from 15 to 175 degrees. Arrowed diagonals show their sum u + v and difference u - v, updating live past 90 degrees where sum becomes shorter than difference. Reversing v adds -v head-to-tail onto u to form the matching dashed resultant.';

  constructor(container, config) {
    super(container, config);
    const cfgWorld = config?.world && ParallelogramScene.WORLDS[config.world] ? config.world : null;
    const initAng = cfgWorld ? ParallelogramScene.WORLDS[cfgWorld].params.angleDeg : ANG_DEF;
    this._angleDeg = initAng;
    this._dispDeg = initAng;
    this._reverseV = false;
    this._animKind = 'b0_build'; // 'b0_build' | 'b1_sweep' | 'b2_rev' | 'morph' | 'none'
    this._animT = 0;
    this._animDur = dur(DUR_B0);
    this._morphFrom = initAng;
    this._dragging = false;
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
    this._dragging = false;
    if (stage === 0) {
      this._angleDeg = ANG_DEF;
      this._dispDeg = ANG_DEF;
      this._reverseV = false;
      this._animKind = 'b0_build';
      this._animDur = dur(DUR_B0);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(Math.round((DUR_B0 + 0.35) * 1000));
    } else if (stage === 1) {
      this._angleDeg = 90;
      this._dispDeg = this._animDur > 0 ? 45 : 90;
      this._reverseV = false;
      this._animKind = 'b1_sweep';
      this._animDur = dur(DUR_B1);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) {
        this._dispDeg = 45;
        this.animateFor?.(Math.round((DUR_B1 + 0.35) * 1000));
      } else {
        this._dispDeg = 90;
      }
    } else if (stage === 3) {
      // Ask a1 ("Start at 45 deg and widen the angle past 90 deg"): 45 deg with Reverse v OFF + widen-arc cue
      this._angleDeg = ANG_DEF;
      this._dispDeg = ANG_DEF;
      this._reverseV = false;
      this._animKind = 'none';
      this._animDur = 0;
      this._animT = 0;
      this.animateFor?.(350);
    } else if (stage === 4) {
      // Ask a2: keeps Reverse v ON at 60 deg showing head-to-tail u + (-v)
      this._angleDeg = 60;
      this._dispDeg = 60;
      this._reverseV = true;
      this._animKind = 'b2_rev';
      this._animDur = dur(DUR_B2);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(Math.round((DUR_B2 + 0.35) * 1000));
    } else {
      this._angleDeg = ANG_DEF;
      this._dispDeg = ANG_DEF;
      this._reverseV = true;
      this._animKind = 'b2_rev';
      this._animDur = dur(DUR_B2);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(Math.round((DUR_B2 + 0.35) * 1000));
    }
  }

  _startMorph(targetDeg) {
    const next = clamp(Math.round(targetDeg / ANG_STEP) * ANG_STEP, ANG_MIN, ANG_MAX);
    const from = this._liveDeg();
    this._angleDeg = next;
    const mDur = dur(DUR_MORPH);
    if (mDur > 0 && Math.abs(next - from) > 0.5) {
      this._morphFrom = from;
      this._animKind = 'morph';
      this._animDur = mDur;
      this._animT = 0;
      this.animateFor?.(Math.round((DUR_MORPH + 0.3) * 1000));
    } else {
      this._dispDeg = next;
      this._animKind = 'none';
      this._animDur = 0;
      this._animT = 0;
      this.animateFor?.(300);
    }
  }

  _startReverseRun() {
    this._dispDeg = this._angleDeg;
    this._animKind = 'b2_rev';
    this._animDur = dur(DUR_B2);
    this._animT = this._animDur > 0 ? 0 : this._animDur;
    if (this._animDur > 0) this.animateFor?.(Math.round((DUR_B2 + 0.35) * 1000));
    else this.animateFor?.(300);
  }

  update(d) {
    if (this._animDur > 0 && this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + d);
      if (this._animT >= this._animDur) {
        this._dispDeg = this._angleDeg;
      }
    }
  }

  busy() {
    if (this._dragging) return true;
    if (this._animDur > 0 && this._animT < this._animDur) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  _liveDeg() {
    if (this._animKind === 'b1_sweep' && this._animDur > 0 && this._animT < this._animDur) {
      const u = clamp01(this._animT / this._animDur);
      // 0..0.30: 45 -> 90; 0.30..0.70: 90 -> 135; 0.70..1.00: 135 -> 90
      if (u < 0.30) return lerp(45, 90, smooth(u / 0.30));
      if (u < 0.70) return lerp(90, 135, smooth((u - 0.30) / 0.40));
      return lerp(135, 90, smooth((u - 0.70) / 0.30));
    }
    if (this._animKind === 'morph' && this._animDur > 0 && this._animT < this._animDur) {
      const u = clamp01(this._animT / this._animDur);
      return lerp(this._morphFrom, this._angleDeg, smooth(u));
    }
    return this._angleDeg;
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
    ctx.strokeStyle = alpha(c.accent, 0.34 + 0.28 * ind.k);
    ctx.lineWidth = 9;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  _drawFocusSegment(ctx, c, p0, p1) {
    const u = clamp01((this.clock - this._narrFocus.since) / FOCUS_PULSE_S);
    const ind = indicate(u, 0.10);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = alpha(c.accent, 0.36 + 0.30 * ind.k);
    ctx.lineWidth = 22 + ind.k * 6;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
    ctx.restore();
  }

  _drawGrid(ctx, c) {
    const light = luma(c.bgSurface) > 0.5;
    const gx = 20, gy = 58, gw = STAGE_W - 40, gh = STAGE_H - 72;
    ctx.save();
    rr(ctx, gx, gy, gw, gh, 12);
    ctx.fillStyle = alpha(c.bgSurface, light ? 0.66 : 0.50);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, light ? 0.30 : 0.36);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    rr(ctx, gx, gy, gw, gh, 12);
    ctx.clip();

    // Unit grid centred on O
    ctx.strokeStyle = alpha(c.annot, light ? 0.22 : 0.26);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let ix = -4; ix <= 9; ix++) {
      const px = ORIGIN_X + ix * UNIT_PX;
      if (px < gx || px > gx + gw) continue;
      ctx.moveTo(px, gy);
      ctx.lineTo(px, gy + gh);
    }
    for (let iy = -4; iy <= 4; iy++) {
      const py = ORIGIN_Y - iy * UNIT_PX;
      if (py < gy || py > gy + gh) continue;
      ctx.moveTo(gx, py);
      ctx.lineTo(gx + gw, py);
    }
    ctx.stroke();

    // Subtle axes through O
    ctx.strokeStyle = alpha(c.stroke, light ? 0.42 : 0.46);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, ORIGIN_Y);
    ctx.lineTo(gx + gw, ORIGIN_Y);
    ctx.moveTo(ORIGIN_X, gy);
    ctx.lineTo(ORIGIN_X, gy + gh);
    ctx.stroke();

    // Faint radius-3 guide arc in upper half showing where v's tip travels
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = alpha(c.s2, light ? 0.24 : 0.28);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(ORIGIN_X, ORIGIN_Y, V_LEN * UNIT_PX, -ANG_MAX * D2R, -ANG_MIN * D2R, false);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
    ctx.restore();
  }

  _drawDragHandle(ctx, c, pt, col, a = 1) {
    if (a <= 0.02) return;
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 17, 0, TAU);
    ctx.fillStyle = alpha(col, this._dragging ? 0.28 : 0.16);
    ctx.fill();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = alpha(col, 0.85);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'none' });
    this._drawGrid(ctx, c);

    const deg = this._liveDeg();
    const rad = deg * D2R;
    const vx = V_LEN * Math.cos(rad);
    const vy = V_LEN * Math.sin(rad);

    const O = toScreen(0, 0);
    const U = toScreen(U_LEN, 0);
    const V = toScreen(vx, vy);
    const F = toScreen(U_LEN + vx, vy);
    const G = toScreen(U_LEN - vx, -vy);

    const sVal = sumLen(deg);
    const dVal = diffLen(deg);

    // Beat-driven growth factors
    let uvGrow = 1;
    let sidesAlpha = 1;
    let diagGrow = 1;
    if (this._animKind === 'b0_build' && this._animDur > 0 && this._animT < this._animDur) {
      const p = clamp01(this._animT / this._animDur);
      uvGrow = smooth(p / 0.36);
      sidesAlpha = smooth((p - 0.28) / 0.32);
      diagGrow = smooth((p - 0.52) / 0.48);
    }

    // Reverse-v animation phases (1.4 s total: 0..0.6 rotate 180 deg, 0.6..1.0 slide to U, 1.0..1.4 grow O->G)
    let showNegV = false;
    let negTail = U;
    let negTip = G;
    let resGrow = 0;
    let revSettled = false;
    if (this._reverseV) {
      showNegV = true;
      if (this._animKind === 'b2_rev' && this._animDur > 0 && this._animT < this._animDur) {
        const t = this._animT;
        if (t < 0.6) {
          const rotK = smooth(t / 0.6);
          const rotAng = rad + Math.PI * rotK;
          negTail = O;
          negTip = toScreen(V_LEN * Math.cos(rotAng), V_LEN * Math.sin(rotAng));
          resGrow = 0;
        } else if (t < 1.0) {
          const slideK = smooth((t - 0.6) / 0.4);
          const tx = lerp(0, U_LEN, slideK);
          negTail = toScreen(tx, 0);
          negTip = toScreen(tx - vx, -vy);
          resGrow = 0;
        } else {
          negTail = U;
          negTip = G;
          resGrow = smooth((t - 1.0) / 0.4);
        }
      } else {
        negTail = U;
        negTip = G;
        resGrow = 1;
        revSettled = true;
      }
    }

    const colU = c.accent;
    const colV = c.s2;
    const colSum = c.s3;
    const colDiff = c.s4;
    const light = luma(c.bgSurface) > 0.5;

    // 1. Subtle parallelogram interior tint + faint dashed parallel copies
    if (sidesAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha *= sidesAlpha;
      ctx.beginPath();
      ctx.moveTo(O.x, O.y);
      ctx.lineTo(U.x, U.y);
      ctx.lineTo(F.x, F.y);
      ctx.lineTo(V.x, V.y);
      ctx.closePath();
      ctx.fillStyle = alpha(c.s1, light ? 0.09 : 0.13);
      ctx.fill();

      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = alpha(colU, 0.55);
      ctx.beginPath();
      ctx.moveTo(V.x, V.y);
      ctx.lineTo(F.x, F.y);
      ctx.stroke();

      ctx.strokeStyle = alpha(colV, 0.55);
      ctx.beginPath();
      ctx.moveTo(U.x, U.y);
      ctx.lineTo(F.x, F.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // 2. Angle arc between u (0 rad) and v (-rad screen sense)
    if (sidesAlpha > 0.05) {
      drawAngleArc(ctx, c, {
        cx: O.x, cy: O.y,
        r: 40,
        startAngle: 0,
        endAngle: -rad,
        shortest: true,
        rightAngle: Math.abs(deg - 90) < 1.5,
        col: colV,
        alpha: sidesAlpha,
      });
    }

    // 3. Focus halos under arrows so arrowheads stay razor sharp
    if (this._isFocused('sum-diag') && diagGrow > 0.1) {
      this._drawFocusSegment(ctx, c, O, F);
    }
    if (this._isFocused('diff-diag') && diagGrow > 0.1) {
      this._drawFocusSegment(ctx, c, V, U);
    }
    if (this._isFocused('neg-v-arrow') && showNegV) {
      this._drawFocusSegment(ctx, c, negTail, negTip);
    }
    if (this._isFocused('diff-resultant') && resGrow > 0.1) {
      this._drawFocusSegment(ctx, c, O, G);
    }

    // 4. Arrowed diagonals: sum (O -> F) and difference (V -> U) — BOTH WITH ARROWHEADS!
    if (diagGrow > 0.02) {
      drawArrow(ctx, c, {
        x: O.x, y: O.y, x2: F.x, y2: F.y,
        col: colSum, width: 10, grow: diagGrow, dot: false,
      });
      drawArrow(ctx, c, {
        x: V.x, y: V.y, x2: U.x, y2: U.y,
        col: colDiff, width: 10, grow: diagGrow, dot: false,
      });
    }

    // 5. Reversed -v (WITH ARROWHEAD!) and dashed u + (-v) (O -> G, WITH ARROWHEAD!)
    if (showNegV) {
      drawArrow(ctx, c, {
        x: negTail.x, y: negTail.y, x2: negTip.x, y2: negTip.y,
        col: colV, width: 9.5, dot: false, alpha: 0.88,
      });
    }
    if (resGrow > 0.02) {
      drawArrow(ctx, c, {
        x: O.x, y: O.y, x2: G.x, y2: G.y,
        col: colDiff, width: 9.5, dashed: true, glow: false, grow: resGrow, dot: false,
      });
    }

    // 6. Primary vectors u (O -> U) and v (O -> V) — BOTH WITH ARROWHEADS!
    drawArrow(ctx, c, {
      x: O.x, y: O.y, x2: U.x, y2: U.y,
      col: colU, width: 10.5, grow: uvGrow, dot: false,
    });
    drawArrow(ctx, c, {
      x: O.x, y: O.y, x2: V.x, y2: V.y,
      col: colV, width: 10.5, grow: uvGrow, dot: false,
    });

    // Draggable handle collar around V tip (drawn cleanly so v's arrowhead stays clear)
    this._drawDragHandle(ctx, c, V, this.stage === 3 ? c.accent : colV, uvGrow);

    // On Ask a1 (stage 3), draw a crisp curved widen-arc guide arrow along v's circle past 90 deg (non-spoiling prompt)
    if (this.stage === 3 && !this._dragging && !this._reverseV && Math.abs(deg - ANG_DEF) < 2) {
      const rArc = V_LEN * UNIT_PX;
      const aStart = -(ANG_DEF + 10) * D2R;
      const aEnd = -118 * D2R;
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(ORIGIN_X, ORIGIN_Y, rArc, aStart, aEnd, true);
      ctx.stroke();
      ctx.setLineDash([]);
      // Arrowhead at end of CCW arc (tangent direction at aEnd is (-sin(aEnd), cos(aEnd)) negated for CCW)
      const ex = ORIGIN_X + rArc * Math.cos(aEnd);
      const ey = ORIGIN_Y + rArc * Math.sin(aEnd);
      const tx = Math.sin(aEnd);
      const ty = -Math.cos(aEnd);
      const hl = 11, hw = 6;
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - tx * hl + ty * hw, ey - ty * hl - tx * hw);
      ctx.lineTo(ex - tx * hl - ty * hw, ey - ty * hl + tx * hw);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Corner O anchor pin
    ctx.save();
    ctx.beginPath();
    ctx.arc(O.x, O.y, 7.5, 0, TAU);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // 7. Top readout strip (3 non-overlapping >= 26 px pills, always dynamically computed!)
    const sumStyle = highContrastPill(c, colSum);
    const diffStyle = highContrastPill(c, colDiff);
    const angStyle = Math.abs(deg - 90) < 1.5 ? highContrastPill(c, c.accent) : { bg: c.raised, ink: undefined };
    const sumPill = drawBadgePill(ctx, c, `Sum: ${sVal.toFixed(1)}`, 118, 28, {
      bg: sumStyle.bg, ink: sumStyle.ink, size: 26,
    });
    const angPill = drawBadgePill(ctx, c, `${Math.round(deg)}\u00b0`, 340, 28, {
      bg: angStyle.bg, ink: angStyle.ink, size: 26,
    });
    const diffPill = drawBadgePill(ctx, c, `Diff: ${dVal.toFixed(1)}`, 562, 28, {
      bg: diffStyle.bg, ink: diffStyle.ink, size: 26,
    });

    // 8. Collision-free vector & corner labels via placeArrowLabels (>= 26 px, zero overlap!)
    const avoid = [sumPill, angPill, diffPill].filter(Boolean);
    // Avoid corner O pin, U tip, V tip, F tip, and v shaft midpoint
    const vMidX = (O.x + V.x) / 2;
    const vMidY = (O.y + V.y) / 2;
    for (const pt of [O, U, V, F]) {
      avoid.push({ x0: pt.x - 16, y0: pt.y - 16, w: 32, h: 32 });
    }
    avoid.push({ x0: vMidX - 16, y0: vMidY - 22, w: 32, h: 44 });
    if (showNegV) {
      avoid.push({ x0: negTip.x - 16, y0: negTip.y - 16, w: 32, h: 32 });
    }

    const labelItems = [];
    // Corner O label
    const oAnchors = deg > 135
      ? [[O.x - 18, O.y + 28], [O.x + 12, O.y + 30], [O.x - 28, O.y - 26]]
      : [[O.x - 24, O.y + 24], [O.x - 28, O.y - 22], [O.x, O.y + 30]];
    labelItems.push({ text: 'O', anchors: oAnchors, size: 26, bg: null, col: c.label });

    // Vector u label (WCAG-safe ink on parchment/dark surface)
    const uInk = light ? darken(colU, 0.30) : lighten(colU, 0.24);
    const vInk = light ? darken(colV, 0.44) : lighten(colV, 0.18);
    const uMidX = (O.x + U.x) / 2;
    const uAnchors = this._reverseV
      ? [[uMidX + 12, O.y - 26], [uMidX - 18, O.y - 26], [uMidX + 26, O.y + 26]]
      : [[uMidX, O.y + 28], [uMidX + 24, O.y + 28], [uMidX, O.y - 26]];
    labelItems.push({ text: 'u', anchors: uAnchors, size: 26, bg: null, col: uInk });

    // Vector v label (pushed cleanly outward from parallelogram interior and clear of vertical shaft at 90 deg)
    const vOutX = -Math.sin(rad); // outward normal (left of O->V)
    const vOutY = -Math.cos(rad);
    labelItems.push({
      text: 'v',
      anchors: [
        [vMidX + vOutX * 52 - 14, vMidY + vOutY * 32],
        [vMidX - 66, vMidY],
        [V.x - 56, V.y + 10],
        [vMidX - vOutX * 42, vMidY - vOutY * 42],
      ],
      size: 26, bg: null, col: vInk,
    });

    // Reverse-v labels when settled / grown
    if (showNegV && revSettled) {
      const nvMidX = (U.x + G.x) / 2;
      const nvMidY = (U.y + G.y) / 2;
      labelItems.push({
        text: '-v',
        anchors: [
          [nvMidX + 34, nvMidY + 14],
          [G.x + 34, G.y + 8],
          [nvMidX - 34, nvMidY + 18],
        ],
        size: 26, bg: null, col: vInk,
      });
    }
    if (resGrow > 0.75) {
      const gMidX = (O.x + G.x) / 2;
      const gMidY = (O.y + G.y) / 2;
      labelItems.push({
        text: 'u + (-v)',
        anchors: [
          [gMidX - 66, gMidY + 26],
          [G.x - 58, G.y + 30],
          [gMidX + 64, gMidY + 34],
          [O.x - 54, O.y + 72],
        ],
        size: 26, bg: diffStyle.bg, ink: diffStyle.ink, col: null,
      });
    }

    const placed = placeArrowLabels(ctx, c, labelItems, {
      frame: { x: 24, y: 62, w: STAGE_W - 48, h: STAGE_H - 78 },
      gap: 10,
      pad: 8,
      avoid,
    });

    for (let i = 0; i < placed.length; i++) {
      const b = placed[i];
      const item = labelItems[i];
      if (item.bg) {
        drawBadgePill(ctx, c, item.text, b.cx, b.cy, { bg: item.bg, ink: item.ink, size: 26 });
      } else {
        drawCrispText(ctx, c, item.text, b.cx, b.cy, { size: 26, col: item.col });
      }
    }

    // 9. Focus cue rings for corner O, angle arc, and top pills
    if (this._isFocused('origin-o')) {
      this._drawFocusRing(ctx, c, O.x - 24, O.y - 24, 48, 48, 24);
    }
    if (this._isFocused('angle-arc')) {
      this._drawFocusRing(ctx, c, O.x - 46, O.y - 46, 92, 62, 16);
      if (angPill) this._drawFocusRing(ctx, c, angPill.x0, angPill.y0, angPill.w, angPill.h, 14);
    }
    if (this._isFocused('sum-diag') && sumPill) {
      this._drawFocusRing(ctx, c, sumPill.x0, sumPill.y0, sumPill.w, sumPill.h, 14);
    }
    if (this._isFocused('diff-diag') && diffPill) {
      this._drawFocusRing(ctx, c, diffPill.x0, diffPill.y0, diffPill.w, diffPill.h, 14);
    }
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'angleDeg') {
      const next = clamp(Number(v), ANG_MIN, ANG_MAX);
      if (Number.isFinite(next)) this._startMorph(next);
    } else if (id === 'reverseV') {
      const next = !!v;
      this._reverseV = next;
      if (next) this._startReverseRun();
      else {
        this._animKind = 'none';
        this._animDur = 0;
        this._animT = 0;
        this.animateFor?.(300);
      }
    }
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'angleDeg') return Math.round(this._angleDeg);
    if (id === 'reverseV') return !!this._reverseV;
    return super.getControlValue(id);
  }

  worldValues() {
    return {
      ...super.worldValues(),
      angleDeg: Math.round(this._angleDeg),
      reverseV: !!this._reverseV,
    };
  }

  pointerDown(p) {
    const rad = this._liveDeg() * D2R;
    const V = toScreen(V_LEN * Math.cos(rad), V_LEN * Math.sin(rad));
    if (Math.hypot(p.x - V.x, p.y - V.y) > 34) return false;
    this._dragging = true;
    this._angleDeg = clamp(Math.round(this._liveDeg() / ANG_STEP) * ANG_STEP, ANG_MIN, ANG_MAX);
    this._dispDeg = this._angleDeg;
    this._animKind = 'none';
    this._animDur = 0;
    this._animT = 0;
    this.animateFor?.(450);
    return true;
  }

  pointerMove(p) {
    if (!this._dragging) return false;
    const { wx, wy } = fromScreen(p.x, p.y);
    const rawDeg = Math.atan2(Math.max(0.05, wy), wx) / D2R;
    const snapped = clamp(Math.round(rawDeg / ANG_STEP) * ANG_STEP, ANG_MIN, ANG_MAX);
    if (snapped !== this._angleDeg) {
      this._angleDeg = snapped;
      this._dispDeg = snapped;
      this.animateFor?.(450);
      return true;
    }
    this.animateFor?.(300);
    return false;
  }

  pointerUp() {
    if (!this._dragging) return false;
    this._dragging = false;
    this.animateFor?.(300);
    this.requestUiUpdate?.();
    return false;
  }

  testState() {
    const deg = Math.round(this._angleDeg);
    return {
      stage: this.stage,
      angleDeg: deg,
      reverseV: !!this._reverseV,
      sum: Number(sumLen(deg).toFixed(1)),
      diff: Number(diffLen(deg).toFixed(1)),
      sumShorterThanDiff: sumLen(deg) < diffLen(deg),
      world: this.currentWorld(),
    };
  }
}
