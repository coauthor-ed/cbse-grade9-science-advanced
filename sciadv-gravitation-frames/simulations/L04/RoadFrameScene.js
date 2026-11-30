// RoadFrameScene.js - Pavement (inertial) view of the accelerating bus: full-size Quill bus
// on outdoor road with SimFigure passenger, roof bob, exact closed Euclidean force triangle
// (W = 90 px on bob, 120 px in zoomed inset; T_y = W, T_x = W*(a/10), T = hypot(W, T_x)),
// true x = x0 + 0.5*a*t^2 acceleration, and Focus cues. No g symbol, no Class-10 tangent.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, luma, rr, clamp, clamp01, lerp, font,
  drawBackdrop, drawCard, outBack,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import {
  drawCityBus, bobEquilibriumAngle,
} from '../shared/FramesVehicles.js';
import { drawStandingPassenger, lurchAngle } from '../shared/FramesActors.js';
import {
  drawArrow, drawAngleArc, drawBadgePill, arrowCol,
} from '../shared/FramesArrows.js';

const D2R = Math.PI / 180;
const FALL_RATE = 10; // internal fall rate, never printed
const A_MIN = 1;
const A_MAX = 4;
const A_STEP = 0.5;
const A_DEF = 2;

const W_BOB = 90;       // exact weight arrow length on bob (px)
const W_TRI = 120;      // exact weight leg length in Beat 2 Force Triangle inset (px)

const INTRO_S = 0.65;   // Beat 0: grow W then T
const RUN_S = 2.6;      // Beat 1: true uniform-acceleration roll-past
const COMP_S = 0.5;     // Beat 1: right-angle components grow
const INSET_S = 0.6;    // Beat 2: zoomed Force Triangle inset pop
const MORPH_S = 0.4;    // Slider smooth morph
const FOCUS_PULSE_S = 0.6;

const ROAD_Y = 394;
const BUS_L = 368;
const X_BEAT0 = 248;
const X_START = 198;
const X_END = 472;
const X_BEAT2 = 204;
const PEND_LEN = 74;
const BOB_R = 12;
const HOOK_FRAC = 0.22;

const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

function fmtAcc(a) {
  return Number.isInteger(a) ? `${a}.0` : a.toFixed(1);
}

function drawRoadWithPosts(ctx, c, y) {
  const isDay = luma(c.bgDeep) > 0.5;
  const postCol = mix(c.waste, c.bgSurface, isDay ? 0.35 : 0.2);
  // Subtle roadside marker posts fixed to the pavement so acceleration reads vividly
  ctx.save();
  for (const px of [78, 224, 370, 516, 636]) {
    rr(ctx, px - 4, y - 54, 8, 54, 3);
    ctx.fillStyle = alpha(postCol, 0.55);
    ctx.fill();
    rr(ctx, px - 6, y - 48, 12, 7, 2);
    ctx.fillStyle = alpha(c.gold, 0.55);
    ctx.fill();
  }
  // Road slab
  const base = mix(c.bgDeep, c.label, isDay ? 0.28 : 0.18);
  rr(ctx, 12, y + 4, 656, 30, 8);
  ctx.fillStyle = darken(base, 0.42);
  ctx.fill();
  rr(ctx, 12, y, 656, 30, 8);
  ctx.fillStyle = base;
  ctx.fill();
  ctx.fillStyle = alpha(lighten(base, 0.42), 0.72);
  ctx.fillRect(18, y + 2, 644, 3);
  ctx.fillStyle = alpha(c.gold, 0.88);
  for (let x = 28; x < 646; x += 52) {
    rr(ctx, x, y + 13, 28, 4.5, 2);
    ctx.fill();
  }
  rr(ctx, 12, y, 656, 30, 8);
  ctx.strokeStyle = darken(base, 0.45);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

// Draws an exact-length horizontal/vertical dashed component arrow with crisp contrast halo.
function drawExactComponentArrow(ctx, c, x, y, dx, dy, col, grow = 1) {
  const g = clamp01(grow);
  if (g <= 0.02) return { tail: { x, y }, tip: { x, y }, len: 0 };
  const gx = dx * g, gy = dy * g;
  const len = Math.hypot(gx, gy);
  ctx.save();
  ctx.strokeStyle = alpha(c.bgSurface, 0.78);
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + gx, y + gy);
  ctx.stroke();
  ctx.restore();
  if (len >= 16) {
    return drawArrow(ctx, c, {
      x, y, dx: gx, dy: gy,
      col, dashed: true, glow: false, width: 9, dot: false,
    });
  }
  const ang = Math.atan2(gy, gx);
  const ux = Math.cos(ang), uy = Math.sin(ang);
  const nx = -uy, ny = ux;
  const tipX = x + gx, tipY = y + gy;
  const hl = Math.min(len * 0.62, 10);
  const bx = tipX - ux * hl, by = tipY - uy * hl;
  const rim = darken(col, 0.46);
  ctx.save();
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(bx + nx * 6.5, by + ny * 6.5);
  ctx.lineTo(bx - nx * 6.5, by - ny * 6.5);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  return { tail: { x, y }, tip: { x: tipX, y: tipY }, len };
}

export class RoadFrameScene extends SimScene {
  static BEAT_STEP_MAP = MAP3;
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static FOCUS_IDS = [
    'bob', 'weight-arrow', 'pull-arrow',
    'forward-part', 'upward-part', 'force-triangle', 'tilt-angle',
  ];
  static ARIA_LABEL = 'From the pavement, an accelerating bus carries a hanging bob pulled only by downward weight and the tilted string pull, which form a closed right force triangle.';
  static CONTROLS = [
    { type: 'slider', id: 'acc', label: 'Bus acceleration', min: A_MIN, max: A_MAX, step: A_STEP, value: A_DEF, suffix: ' m/s\u00b2' },
    { type: 'button', id: 'run', label: 'Run' },
  ];

  constructor(container, config) {
    super(container, config);
    this._acc = A_DEF;
    this._dispAcc = A_DEF;
    this._accMorph = null;     // { t, dur, from, to }
    this._animT = 0;           // stage-local deterministic animation clock
    this._replayRun = null;    // optional user-triggered replay run on Beat 0 or Beat 2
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
    this._accMorph = null;
    this._dispAcc = this._acc;
    this._replayRun = null;
    if (stage === 0) {
      this._animT = dur(INTRO_S) > 0 ? 0 : INTRO_S;
      if (dur(INTRO_S) > 0) this.animateFor?.(900);
    } else if (stage === 1) {
      this._animT = dur(RUN_S) > 0 ? 0 : RUN_S;
      if (dur(RUN_S) > 0) this.animateFor?.(2800);
    } else {
      this._animT = dur(INSET_S) > 0 ? 0 : INSET_S;
      if (dur(INSET_S) > 0) this.animateFor?.(900);
    }
  }

  _startRun() {
    if (dur(RUN_S) <= 0) return;
    if (this.stage === 1) {
      this._animT = 0;
      this.animateFor?.(2800);
    } else {
      this._replayRun = { t: 0 };
      this.animateFor?.(2800);
    }
  }

  update(d) {
    if (this._accMorph) {
      this._accMorph.t += d;
      const u = clamp01(this._accMorph.t / Math.max(0.01, this._accMorph.dur));
      const s = u * u * (3 - 2 * u);
      this._dispAcc = lerp(this._accMorph.from, this._accMorph.to, s);
      if (u >= 1) {
        this._dispAcc = this._accMorph.to;
        this._accMorph = null;
      }
    }

    if (this._replayRun) {
      this._replayRun.t += d;
      if (this._replayRun.t >= RUN_S) this._replayRun = null;
      return;
    }

    const limit = this.stage === 0 ? INTRO_S : this.stage === 1 ? RUN_S : INSET_S;
    if (this._animT < limit) {
      this._animT = Math.min(limit, this._animT + d);
    }
  }

  busy() {
    if (this._accMorph || this._replayRun) return true;
    const limit = this.stage === 0 ? INTRO_S : this.stage === 1 ? RUN_S : INSET_S;
    if (this._animT < limit) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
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
    ctx.strokeStyle = alpha(c.accent, 0.34 + 0.3 * ind.k);
    ctx.lineWidth = 10;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  _busKinematics() {
    if (this._replayRun) {
      const u = clamp01(this._replayRun.t / RUN_S);
      // True uniform acceleration x(t) = x0 + 0.5 * a_vis * t^2 (never decelerates!)
      const x = X_START + (X_END - X_START) * u * u;
      return { x, rollM: (x - X_START) / 28 };
    }
    if (this.stage === 0) {
      return { x: X_BEAT0, rollM: 0 };
    }
    if (this.stage === 1) {
      const u = clamp01(this._animT / RUN_S);
      const x = X_START + (X_END - X_START) * u * u;
      return { x, rollM: (x - X_START) / 28 };
    }
    return { x: X_BEAT2, rollM: 0 };
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'sky' });
    drawRoadWithPosts(ctx, c, ROAD_Y);

    const a = this._dispAcc;
    const theta = bobEquilibriumAngle(a, FALL_RATE);
    const deg = Math.round(theta / D2R);
    const leanRad = lurchAngle(a, 4.0, { maxTilt: 0.24 });
    const { x: busX, rollM } = this._busKinematics();

    const bus = drawCityBus(ctx, c, {
      x: busX,
      y: ROAD_Y,
      length: BUS_L,
      inside: true,
      tone: 6,
      seatTone: 1,
      lean: leanRad,
      roll: rollM,
      pendulum: {
        angle: theta,
        len: PEND_LEN,
        bobR: BOB_R,
        hookFrac: HOOK_FRAC,
        showVertical: true,
      },
    });
    drawStandingPassenger(ctx, c, { bus, lurchAngle: leanRad });

    const bob = bus.anchors.bob;
    const hook = bus.anchors.hook;

    // Exact closed Euclidean force vectors on bob: W = 90 px, T_y = 90 px, T_x = 9*a px
    const txBob = W_BOB * (a / FALL_RATE);
    const tyBob = -W_BOB;

    const wGrow = this.stage === 0 ? clamp01(this._animT / 0.35) : 1;
    const tGrow = this.stage === 0 ? clamp01((this._animT - 0.28) / 0.37) : 1;
    const compGrow = this.stage === 1 ? clamp01(this._animT / COMP_S) : 0;

    // Beat 1: dashed components drawn behind solid T so T stays crisp on top
    let upArr = null, fwdArr = null;
    if (this.stage === 1 && compGrow > 0.02) {
      upArr = drawExactComponentArrow(ctx, c, bob.x, bob.y, 0, tyBob, c.s3, compGrow);
      fwdArr = drawExactComponentArrow(ctx, c, bob.x, bob.y, txBob, 0, c.s2, compGrow);
    }

    // Two real force arrows on bob: Weight (W) downward and String pull (T) along tilted string
    const wArr = drawArrow(ctx, c, {
      x: bob.x, y: bob.y, dx: 0, dy: W_BOB,
      kind: 'gravity', grow: wGrow, width: 11, dot: true,
    });
    const tArr = drawArrow(ctx, c, {
      x: bob.x, y: bob.y, dx: txBob, dy: tyBob,
      kind: 'tension', grow: tGrow, width: 11, dot: false,
    });

    // Tilt arc at roof hook on Beat 2 (and subtle on Beat 0/1)
    if (hook && this.stage === 2) {
      drawAngleArc(ctx, c, {
        cx: hook.x, cy: hook.y, r: 34,
        startAngle: Math.PI / 2, endAngle: Math.PI / 2 + theta,
        col: c.accent, label: null,
      });
    }

    // Top status & acceleration pills (>= 26 design px, clean top margin)
    const stagePill = this.stage === 0
      ? 'Road view: 2 real forces'
      : this.stage === 1
        ? 'Road view: speeding up'
        : 'Road view: closed triangle';
    drawBadgePill(ctx, c, stagePill, 186, 36, { bg: c.raised, size: 26 });
    drawBadgePill(ctx, c, `a = ${fmtAcc(a)} m/s\u00b2`, 564, 36, { bg: c.s1, size: 26 });

    // Non-overlapping arrow labels per beat (<= 4 labels, >= 26 design px)
    const placed = [];
    if (this.stage === 0) {
      if (wGrow > 0.35) {
        const bW = drawBadgePill(ctx, c, 'Weight (W)', bob.x + 106, bob.y + 56, {
          bg: arrowCol(c, 'gravity'), size: 26, alpha: clamp01((wGrow - 0.35) / 0.4), avoid: placed,
        });
        if (bW) placed.push(bW);
      }
      if (tGrow > 0.35) {
        const bT = drawBadgePill(ctx, c, 'String pull (T)', bob.x + 124, bob.y - 68, {
          bg: arrowCol(c, 'tension'), size: 26, alpha: clamp01((tGrow - 0.35) / 0.4), avoid: placed,
        });
        if (bT) placed.push(bT);
      }
    } else if (this.stage === 1) {
      const aComp = clamp01((compGrow - 0.25) / 0.5);
      // Place Up = W cleanly in clear sky above the bus roof (never over passenger/roof!)
      const bUp = drawBadgePill(ctx, c, 'Up = W', clamp(bob.x - 42, 112, 570), 182, {
        bg: c.s3, size: 26, alpha: aComp, avoid: placed,
      });
      if (bUp) placed.push(bUp);
      if (aComp > 0.2 && upArr && bUp) {
        ctx.save();
        ctx.globalAlpha *= aComp * 0.85;
        ctx.strokeStyle = c.s3;
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(bUp.cx + 12, bUp.y0 + bUp.h);
        ctx.lineTo(bob.x, bob.y - W_BOB + 8);
        ctx.stroke();
        ctx.restore();
      }
      const bFwd = drawBadgePill(ctx, c, 'Forward = m \u00d7 a', clamp(bob.x - 16, 150, 520), 474, {
        bg: c.s2, size: 26, alpha: aComp, avoid: placed,
      });
      if (bFwd) placed.push(bFwd);
      if (aComp > 0.2 && fwdArr && bFwd) {
        ctx.save();
        ctx.globalAlpha *= aComp * 0.85;
        ctx.strokeStyle = c.s2;
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(bFwd.cx, bFwd.y0);
        ctx.lineTo(bob.x + txBob * 0.65, bob.y + 10);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Beat 2: Zoomed crisp Force Triangle inset beside the bus
    let triCard = null;
    let triAngleBox = null;
    if (this.stage === 2 && !this._replayRun) {
      const kPop = dur(INSET_S) > 0 ? outBack(clamp01(this._animT / INSET_S)) : 1;
      const alphaPop = dur(INSET_S) > 0 ? clamp01(this._animT / (INSET_S * 0.5)) : 1;
      const res = this._drawForceTriangleInset(ctx, c, a, theta, deg, kPop, alphaPop);
      triCard = res.card;
      triAngleBox = res.angleBox;
    }

    // Focus cue highlights
    if (this._isFocused('bob') && bob) {
      this._drawFocusRing(ctx, c, bob.x - 26, bob.y - 26, 52, 52, 26);
    }
    if (this._isFocused('weight-arrow') && wArr) {
      this._drawFocusRing(ctx, c, bob.x - 24, bob.y - 6, 48, W_BOB + 18, 12);
    }
    if (this._isFocused('pull-arrow') && tArr) {
      const x0 = Math.min(bob.x, tArr.tip.x) - 18;
      const y0 = Math.min(bob.y, tArr.tip.y) - 16;
      this._drawFocusRing(ctx, c, x0, y0, Math.abs(txBob) + 36, W_BOB + 32, 12);
    }
    if (this._isFocused('upward-part') && upArr) {
      this._drawFocusRing(ctx, c, bob.x - 22, bob.y - W_BOB - 10, 44, W_BOB + 20, 12);
    }
    if (this._isFocused('forward-part')) {
      if (this.stage === 2 && triCard) {
        this._drawFocusRing(ctx, c, triCard.txX0 - 12, triCard.txY - 24, triCard.txLen + 24, 48, 12);
      } else if (fwdArr) {
        this._drawFocusRing(ctx, c, bob.x - 8, bob.y - 22, Math.max(36, txBob + 22), 44, 12);
      }
    }
    if (this._isFocused('force-triangle') && triCard) {
      this._drawFocusRing(ctx, c, triCard.x, triCard.y, triCard.w, triCard.h, 16);
    }
    if (this._isFocused('tilt-angle')) {
      if (triAngleBox) {
        this._drawFocusRing(ctx, c, triAngleBox.x, triAngleBox.y, triAngleBox.w, triAngleBox.h, 14);
      } else if (hook) {
        this._drawFocusRing(ctx, c, hook.x - 42, hook.y - 6, 60, 60, 14);
      }
    }
  }

  _drawForceTriangleInset(ctx, c, a, theta, deg, kPop, alphaPop) {
    const x = 406, y = 76, w = 258, h = 396;
    const cx = x + w / 2, cy = y + h / 2;
    const txLen = W_TRI * (a / FALL_RATE); // exact 12*a px (24 px at a=2, 48 px at a=4)

    ctx.save();
    ctx.globalAlpha *= alphaPop;
    ctx.translate(cx, cy);
    ctx.scale(0.85 + 0.15 * kPop, 0.85 + 0.15 * kPop);
    ctx.translate(-cx, -cy);

    drawCard(ctx, c, x, y, w, h);

    // Card header (>= 26 design px)
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Force triangle', cx, y + 28);

    // Closed right triangle vertices:
    // Bottom vertex B (origin of T and T_y), Top-left right-angle vertex R, Top-right tip P
    const bx = x + 114;
    const by = y + 266;
    const rx = bx;
    const ry = by - W_TRI;         // 120 px straight up!
    const px = rx + txLen;         // 12*a px straight right!
    const py = ry;

    // Subtle triangle interior fill
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(rx, ry);
    ctx.lineTo(px, py);
    ctx.closePath();
    ctx.fillStyle = alpha(c.gold, 0.12);
    ctx.fill();

    // Right-angle square at R (between down/up leg and horizontal forward leg)
    drawAngleArc(ctx, c, {
      cx: rx, cy: ry, r: 28,
      startAngle: 0, endAngle: Math.PI / 2,
      rightAngle: true, col: c.s3, label: null,
    });

    // Live tilt angle arc at B between vertical (-PI/2) and hypotenuse T
    const hypAng = Math.atan2(py - by, px - bx);
    drawAngleArc(ctx, c, {
      cx: bx, cy: by, r: 54,
      startAngle: -Math.PI / 2, endAngle: hypAng,
      col: c.accent, label: null,
    });

    // 1. Upward leg = W (emerald dashed, exact 120 px)
    drawArrow(ctx, c, {
      x: bx, y: by, x2: rx, y2: ry,
      col: c.s3, dashed: true, glow: false, width: 8, dot: false,
    });
    // 2. Forward leg = m x a (amber dashed, exact 12*a px)
    drawExactComponentArrow(ctx, c, rx, ry, txLen, 0, c.s2, 1);
    // 3. Closed hypotenuse = String pull T (solid gold, exact hypot(120, 12*a) px)
    drawArrow(ctx, c, {
      x: bx, y: by, x2: px, y2: py,
      kind: 'tension', width: 10, dot: true,
    });

    // Crisp side labels (>= 26 design px, zero overlap!)
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = c.s3ink ?? c.s3;
    ctx.fillText('Up = W', rx - 14, (by + ry) / 2);

    ctx.textAlign = 'center';
    ctx.fillStyle = c.s2ink ?? c.s2;
    ctx.fillText('m \u00d7 a', rx + Math.max(26, txLen * 0.5), ry - 22);

    ctx.textAlign = 'left';
    ctx.fillStyle = c.label;
    ctx.fillText('T', (bx + px) / 2 + 16, (by + py) / 2 + 12);

    // Bottom readout strip inside card: live tilt + T grows visibly
    const tRatioVal = Math.hypot(W_TRI, txLen) / W_TRI;
    const tRatio = (a > 0 && tRatioVal < 1.01) ? tRatioVal.toFixed(3) : tRatioVal.toFixed(2);
    const pillY = y + h - 78;
    drawBadgePill(ctx, c, `Tilt: ${deg}\u00b0`, cx, pillY, { bg: c.accent, size: 26 });
    drawBadgePill(ctx, c, `T = ${tRatio} W`, cx, pillY + 46, { bg: c.gold, size: 26 });

    ctx.restore();
    return {
      card: { x, y, w, h, txX0: rx, txY: ry, txLen },
      angleBox: { x: bx - 30, y: by - 70, w: 80, h: 74 },
    };
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'acc') {
      const next = clamp(Number(v), A_MIN, A_MAX);
      this._acc = next;
      const mDur = dur(MORPH_S);
      if (mDur > 0) {
        this._accMorph = { t: 0, dur: mDur, from: this._dispAcc, to: next };
        this.animateFor?.(600);
      } else {
        this._dispAcc = next;
      }
    } else if (id === 'run') {
      this._startRun();
    }
    this.requestUiUpdate?.();
  }

  isControlDisabled(id) {
    if (id === 'run' && (this._replayRun || (this.stage === 1 && this._animT < RUN_S))) return true;
    return super.isControlDisabled(id);
  }

  getControlValue(id) {
    return id === 'acc' ? this._acc : super.getControlValue(id);
  }

  testState() {
    const a = this._acc;
    const { x } = this._busKinematics();
    return {
      stage: this.stage,
      acc: a,
      tiltDeg: Math.round(bobEquilibriumAngle(a, FALL_RATE) / D2R),
      wPx: W_BOB,
      txPx: Math.round(W_BOB * (a / FALL_RATE)),
      tPx: Number(Math.hypot(W_BOB, W_BOB * (a / FALL_RATE)).toFixed(1)),
      triangleShown: this.stage === 2,
      busX: Math.round(x),
      arrowCount: 2,
    };
  }
}
