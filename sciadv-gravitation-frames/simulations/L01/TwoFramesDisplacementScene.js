// TwoFramesDisplacementScene.js - Schoolyard position from two reference points (blk-l01-s08).
// Reframed per D04: Deva at the school gate (0 m) and Meera at the classroom door (20 m)
// measure Anu's position along a 20 m yard path. Moving the zero mark changes the position
// reading while Anu's walk stays the same 20 m path. Zero mention of "displacement".
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, luma, inkOn, rr, clamp, clamp01, lerp, font,
  drawBackdrop,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import { walkPhase } from 'simulations/base/kit/SimFigure.js';
import { drawAnu, drawRavi } from '../shared/FramesActors.js';
import { drawArrow, drawBadgePill, arrowCol } from '../shared/FramesArrows.js';

const TRACK_M = 20;
const TRACK_X0 = 104;
const TRACK_X1 = 576;
const PX_PER_M = (TRACK_X1 - TRACK_X0) / TRACK_M; // 23.6 px/m
const YARD_Y = 398;

const WALK_FULL_S = 3.2;     // Walk button: 0 -> 20 m in 3.2 s
const BEAT0_S = 2.2;         // Beat 0: 0 -> 12 m
const BEAT1_S = 1.4;         // Beat 1: 10 -> 14 m
const BEAT2_S = 1.6;         // Beat 2: 14 -> 20 m
const SLIDE_EASE_S = 0.24;
const FOCUS_PULSE_S = 0.6;

const ANU_H = 122;
const FRIEND_H = 108;

const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

function posX(m) {
  return TRACK_X0 + clamp(m, 0, TRACK_M) * PX_PER_M;
}

function cushionRect(ctx, x, y, w, h, r, col, lw = 2.5) {
  rr(ctx, x, y + 3, w, h, r);
  ctx.fillStyle = darken(col, 0.42);
  ctx.fill();
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  rr(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.fillStyle = darken(col, 0.16);
  ctx.fillRect(x, y + h * 0.65, w, h);
  ctx.fillStyle = alpha(lighten(col, 0.42), 0.6);
  ctx.fillRect(x + 4, y + 3, Math.max(0, w - 8), Math.max(3, h * 0.12));
  ctx.restore();
  rr(ctx, x, y, w, h, r);
  ctx.strokeStyle = darken(col, 0.44);
  ctx.lineWidth = lw;
  ctx.stroke();
}

function drawSchoolyardBackdrop(ctx, c) {
  const isDay = luma(c.bgDeep) > 0.5;
  const wallCol = mix(c.bgSurface, c.s8, isDay ? 0.18 : 0.22);
  const roofCol = mix(c.s6, c.bgDeep, isDay ? 0.25 : 0.45);
  const lawnCol = mix(c.s3, c.bgDeep, isDay ? 0.32 : 0.58);
  const yardCol = mix(c.s8, c.bgSurface, isDay ? 0.42 : 0.68);

  ctx.save();
  // Quiet low-contrast school building facade across the mid-background so stage feels full
  rr(ctx, 134, 232, 424, YARD_Y - 232, 8);
  ctx.fillStyle = alpha(wallCol, 0.72);
  ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.32);
  ctx.lineWidth = 2;
  ctx.stroke();
  // Soft roofline trim
  rr(ctx, 126, 222, 440, 14, 5);
  ctx.fillStyle = alpha(roofCol, 0.45);
  ctx.fill();
  // Subtle classroom windows in the distant wall
  for (let wx = 172; wx <= 480; wx += 74) {
    rr(ctx, wx, 260, 44, 52, 6);
    ctx.fillStyle = alpha(c.glass, isDay ? 0.26 : 0.18);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.28);
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Soft green lawn border & paved schoolyard ground
  ctx.fillStyle = alpha(lawnCol, 0.45);
  ctx.fillRect(0, YARD_Y - 8, 680, 14);
  ctx.fillStyle = yardCol;
  ctx.fillRect(0, YARD_Y, 680, 520 - YARD_Y);
  ctx.fillStyle = darken(yardCol, 0.15);
  ctx.fillRect(0, YARD_Y + 46, 680, 520 - (YARD_Y + 46));
  ctx.restore();
}

function drawSchoolGate(ctx, c) {
  const gx = TRACK_X0;
  const isDay = luma(c.bgDeep) > 0.5;
  const brick = mix(c.s6, c.s8, 0.45);
  const iron = darken(mix(c.waste, c.label, isDay ? 0.4 : 0.18), 0.22);

  ctx.save();
  // Iron gate bars behind pillars
  for (let bx = gx - 26; bx <= gx + 22; bx += 12) {
    rr(ctx, bx - 2.5, YARD_Y - 128, 5, 128, 2);
    ctx.fillStyle = iron;
    ctx.fill();
  }
  rr(ctx, gx - 30, YARD_Y - 110, 58, 7, 3);
  ctx.fillStyle = iron;
  ctx.fill();
  rr(ctx, gx - 30, YARD_Y - 38, 58, 7, 3);
  ctx.fill();

  // Chunky stone gate pillars + tall cap beam for >= 26 design px label
  cushionRect(ctx, gx - 42, YARD_Y - 140, 20, 140, 5, brick, 2.5);
  cushionRect(ctx, gx + 18, YARD_Y - 140, 20, 140, 5, brick, 2.5);
  cushionRect(ctx, gx - 52, YARD_Y - 174, 104, 34, 7, c.gold, 2.5);

  ctx.font = font(c, 800, 26, true);
  ctx.fillStyle = inkOn(c, c.gold);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GATE', gx, YARD_Y - 157);
  ctx.restore();

  return { x0: gx - 52, y0: YARD_Y - 174, w: 104, h: 176 };
}

function drawClassroomDoor(ctx, c) {
  const dx = TRACK_X1;
  const wood = mix(c.s8, c.s2, 0.42);
  const frame = mix(c.waste, c.bgSurface, 0.3);

  ctx.save();
  // Awning / roof lintel sized for >= 26 design px label
  cushionRect(ctx, dx - 48, YARD_Y - 174, 102, 34, 7, c.s7, 2.5);
  // Door casing + wooden door leaf
  cushionRect(ctx, dx - 32, YARD_Y - 140, 72, 140, 6, frame, 2.5);
  cushionRect(ctx, dx - 22, YARD_Y - 130, 52, 130, 4, wood, 2.5);
  // Door inset panels + handle
  rr(ctx, dx - 14, YARD_Y - 118, 36, 44, 4);
  ctx.strokeStyle = darken(wood, 0.35);
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, dx - 14, YARD_Y - 62, 36, 50, 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(dx - 13, YARD_Y - 64, 4.5, 0, Math.PI * 2);
  ctx.fillStyle = c.gold;
  ctx.fill();
  ctx.strokeStyle = darken(c.gold, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.font = font(c, 800, 26, true);
  ctx.fillStyle = inkOn(c, c.s7);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('DOOR', dx + 3, YARD_Y - 157);
  ctx.restore();

  return { x0: dx - 48, y0: YARD_Y - 174, w: 102, h: 176 };
}

function drawYardRuler(ctx, c, highlightPath) {
  const isDay = luma(c.bgDeep) > 0.5;
  const stripCol = highlightPath
    ? mix(c.gold, c.bgSurface, isDay ? 0.35 : 0.45)
    : mix(c.bgSurface, c.waste, isDay ? 0.25 : 0.38);

  ctx.save();
  // Paved 20 m track strip
  rr(ctx, TRACK_X0 - 6, YARD_Y - 2, TRACK_X1 - TRACK_X0 + 12, 22, 6);
  ctx.fillStyle = stripCol;
  ctx.fill();
  ctx.strokeStyle = highlightPath ? c.accent : darken(stripCol, 0.42);
  ctx.lineWidth = highlightPath ? 4 : 2.5;
  ctx.stroke();

  // Metre ticks every 2 m, bold numbers every 5 m (>= 26 design px)
  for (let m = 0; m <= TRACK_M; m += 2) {
    const x = posX(m);
    const major = m % 5 === 0;
    ctx.strokeStyle = major ? c.label : alpha(c.labelMuted, 0.65);
    ctx.lineWidth = major ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(x, YARD_Y + 18);
    ctx.lineTo(x, YARD_Y + (major ? 34 : 27));
    ctx.stroke();
  }
  ctx.font = font(c, 800, 26, true);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let m = 0; m <= TRACK_M; m += 5) {
    ctx.fillText(`${m} m`, posX(m), YARD_Y + 38);
  }
  ctx.restore();

  return { x0: TRACK_X0 - 8, y0: YARD_Y - 4, w: TRACK_X1 - TRACK_X0 + 16, h: 74 };
}

export class TwoFramesDisplacementScene extends SimScene {
  static BEAT_STEP_MAP = MAP3;
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static FOCUS_IDS = [
    'anu', 'gate', 'door', 'deva-arrow', 'meera-arrow', 'yard-path',
  ];
  static ARIA_LABEL =
    'Schoolyard track of 20 metres from the school gate to the classroom door. Anu walks east while Deva at the gate and Meera at the door measure her position with opposing position arrows.';
  static CONTROLS = [
    { type: 'slider', id: 'spot', label: "Anu's spot", min: 0, max: TRACK_M, step: 1, value: 12, suffix: ' m' },
    { type: 'button', id: 'walk', label: 'Walk' },
  ];

  constructor(container, config) {
    super(container, config);
    this._posM = 12;
    this._beatRun = null;      // { from, to, t, dur }
    this._walkRun = null;      // { t, dur }
    this._slideEase = null;    // { from, to, t, dur }
    this._facing = 1;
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

  _beatSpec(stage) {
    if (stage === 0) return { from: 0, to: 12, dur: BEAT0_S };
    if (stage === 1) return { from: 10, to: 14, dur: BEAT1_S };
    return { from: 14, to: 20, dur: BEAT2_S };
  }

  enter(stage) {
    this._walkRun = null;
    this._slideEase = null;
    this._facing = 1;
    const spec = this._beatSpec(stage);
    if (dur(spec.dur) > 0) {
      this._posM = spec.from;
      this._beatRun = { from: spec.from, to: spec.to, t: 0, dur: spec.dur };
      this.animateFor?.(Math.ceil((spec.dur + 0.25) * 1000));
    } else {
      this._posM = spec.to;
      this._beatRun = null;
    }
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'spot') {
      if (this._beatRun) return this._beatRun.to;
      if (this._slideEase) return this._slideEase.to;
      return Math.round(clamp(this._posM, 0, TRACK_M));
    }
    return super.getControlValue(id);
  }

  onControlChange(id, value) {
    if (id === 'spot') {
      const target = clamp(Math.round(Number(value) || 0), 0, TRACK_M);
      this._beatRun = null;
      this._walkRun = null;
      this._facing = target < this._posM - 0.05 ? -1 : 1;
      if (dur(SLIDE_EASE_S) > 0 && Math.abs(target - this._posM) > 0.05) {
        this._slideEase = { from: this._posM, to: target, t: 0, dur: SLIDE_EASE_S };
        this.animateFor?.(400);
      } else {
        this._slideEase = null;
        this._posM = target;
      }
      this.requestUiUpdate?.();
      return;
    }
    if (id === 'walk') {
      this._beatRun = null;
      this._slideEase = null;
      this._facing = 1;
      if (dur(WALK_FULL_S) > 0) {
        this._posM = 0;
        this._walkRun = { t: 0, dur: WALK_FULL_S };
        this.animateFor?.(Math.ceil((WALK_FULL_S + 0.25) * 1000));
      } else {
        this._posM = TRACK_M;
        this._walkRun = null;
      }
      this.requestUiUpdate?.();
    }
  }

  update(d) {
    if (this._walkRun) {
      this._walkRun.t += d;
      const u = clamp01(this._walkRun.t / this._walkRun.dur);
      this._posM = u * TRACK_M;
      if (u >= 1) {
        this._posM = TRACK_M;
        this._walkRun = null;
        this.requestUiUpdate?.();
      }
      return;
    }
    if (this._beatRun) {
      this._beatRun.t += d;
      const u = clamp01(this._beatRun.t / this._beatRun.dur);
      const s = u * u * (3 - 2 * u);
      this._posM = lerp(this._beatRun.from, this._beatRun.to, s);
      if (u >= 1) {
        this._posM = this._beatRun.to;
        this._beatRun = null;
        this.requestUiUpdate?.();
      }
      return;
    }
    if (this._slideEase) {
      this._slideEase.t += d;
      const u = clamp01(this._slideEase.t / this._slideEase.dur);
      const s = u * u * (3 - 2 * u);
      this._posM = lerp(this._slideEase.from, this._slideEase.to, s);
      if (u >= 1) {
        this._posM = this._slideEase.to;
        this._slideEase = null;
        this.requestUiUpdate?.();
      }
    }
  }

  busy() {
    if (this._walkRun || this._beatRun || this._slideEase) return true;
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
    ctx.lineWidth = 4;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'sky' });
    drawSchoolyardBackdrop(ctx, c);

    const xM = clamp(this._posM, 0, TRACK_M);
    const roundedM = Math.round(xM);
    const meeraM = TRACK_M - roundedM;
    const anuX = posX(xM);
    const moving = !!(this._walkRun || this._beatRun || this._slideEase);
    const stride = moving ? walkPhase(xM * PX_PER_M, ANU_H, 'walk') : 0;

    // School gate (0 m), classroom door (20 m), and 20 m yard ruler
    const gateBox = drawSchoolGate(ctx, c);
    const doorBox = drawClassroomDoor(ctx, c);
    const pathLit = this.stage === 2 && !this._walkRun;
    const pathBox = drawYardRuler(ctx, c, pathLit);

    // Deva standing at gate (left) and Meera standing at door (right)
    drawRavi(ctx, c, {
      x: 42,
      y: YARD_Y,
      height: FRIEND_H,
      facing: 1,
      clipboard: true,
    });
    drawRavi(ctx, c, {
      x: 638,
      y: YARD_Y,
      height: FRIEND_H,
      facing: -1,
      clipboard: true,
      look: { hairStyle: 'braid', outfit: 'kurti', top: 'coral', bottom: 'navy', skin: 1, seed: 47 },
    });

    // Vertical dashed guide from Anu up to both position arrows
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.55);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(anuX, 134);
    ctx.lineTo(anuX, YARD_Y - ANU_H - 8);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Hero walker: SimFigure Anu striding east across the schoolyard
    drawAnu(ctx, c, {
      x: anuX,
      y: YARD_Y,
      height: ANU_H,
      facing: this._facing,
      walking: moving,
      phase: stride,
    });

    // Two opposing position arrows cleanly above Anu (Deva: gate -> Anu; Meera: door -> Anu).
    // Suppress zero-length arrow & stray dot when Anu stands right at an endpoint (0 m or 20 m).
    const devaY = 142;
    const meeraY = 186;
    const arrowsGlow = this.stage === 1;

    const devaArr = Math.abs(anuX - TRACK_X0) >= 4
      ? drawArrow(ctx, c, {
        x: TRACK_X0,
        y: devaY,
        x2: anuX,
        y2: devaY,
        kind: 'displacement',
        width: arrowsGlow ? 14 : 12,
        glow: arrowsGlow,
        dot: true,
      })
      : { tail: { x: TRACK_X0, y: devaY }, tip: { x: TRACK_X0, y: devaY } };
    const meeraArr = Math.abs(anuX - TRACK_X1) >= 4
      ? drawArrow(ctx, c, {
        x: TRACK_X1,
        y: meeraY,
        x2: anuX,
        y2: meeraY,
        kind: 'velocity',
        width: arrowsGlow ? 14 : 12,
        glow: arrowsGlow,
        dot: true,
      })
      : { tail: { x: TRACK_X1, y: meeraY }, tip: { x: TRACK_X1, y: meeraY } };

    // Non-overlapping top badge pills (>= 26 design px, clear side-by-side placement)
    const devaTxt = roundedM === 0 ? 'Deva: 0 m' : `Deva: ${roundedM} m east`;
    const meeraTxt = meeraM === 0 ? 'Meera: 0 m' : `Meera: ${meeraM} m west`;
    const devaPill = drawBadgePill(ctx, c, devaTxt, 184, 46, {
      bg: arrowCol(c, 'displacement'),
      size: 26,
    });
    const meeraPill = drawBadgePill(ctx, c, meeraTxt, 496, 46, {
      bg: arrowCol(c, 'velocity'),
      size: 26,
    });

    // Beat 2 highlight pill: full 20 m schoolyard walk
    if (pathLit) {
      drawBadgePill(ctx, c, 'Walked path: 20 m', 340, 486, {
        bg: c.gold,
        size: 26,
      });
    } else {
      // Crisp direction indicator at bottom centre
      drawBadgePill(ctx, c, 'East \u2192', 340, 486, {
        bg: c.raised,
        size: 26,
      });
    }

    // Focus cue rings for all 6 registered Focus IDs
    if (this._isFocused('anu')) {
      this._drawFocusRing(ctx, c, anuX - 34, YARD_Y - ANU_H - 6, 68, ANU_H + 10, 14);
    }
    if (this._isFocused('gate')) {
      this._drawFocusRing(ctx, c, gateBox.x0, gateBox.y0, gateBox.w, gateBox.h, 12);
    }
    if (this._isFocused('door')) {
      this._drawFocusRing(ctx, c, doorBox.x0, doorBox.y0, doorBox.w, doorBox.h, 12);
    }
    if (this._isFocused('deva-arrow')) {
      const ax0 = Math.min(devaArr.tail.x, devaArr.tip.x) - 8;
      const aw = Math.max(24, Math.abs(devaArr.tip.x - devaArr.tail.x) + 16);
      this._drawFocusRing(ctx, c, ax0, devaY - 18, aw, 36, 12);
      if (devaPill) this._drawFocusRing(ctx, c, devaPill.x0, devaPill.y0, devaPill.w, devaPill.h, 14);
    }
    if (this._isFocused('meera-arrow')) {
      const ax0 = Math.min(meeraArr.tail.x, meeraArr.tip.x) - 8;
      const aw = Math.max(24, Math.abs(meeraArr.tip.x - meeraArr.tail.x) + 16);
      this._drawFocusRing(ctx, c, ax0, meeraY - 18, aw, 36, 12);
      if (meeraPill) this._drawFocusRing(ctx, c, meeraPill.x0, meeraPill.y0, meeraPill.w, meeraPill.h, 14);
    }
    if (this._isFocused('yard-path')) {
      this._drawFocusRing(ctx, c, pathBox.x0, pathBox.y0, pathBox.w, pathBox.h, 12);
    }
  }

  testState() {
    const x = Math.round(clamp(this._posM, 0, TRACK_M));
    return {
      stage: this.stage,
      posM: Number(this._posM.toFixed(2)),
      devaEastM: x,
      meeraWestM: TRACK_M - x,
      sumM: x + (TRACK_M - x),
    };
  }
}
