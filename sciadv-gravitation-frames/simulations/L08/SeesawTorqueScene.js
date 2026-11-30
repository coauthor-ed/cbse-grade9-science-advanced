// SeesawTorqueScene.js - L08 s05 (explain): balancing opposing torques on a seesaw.
// Indoor lab floor backdrop, FramesTorque slotted beam (fulcrum at 340, 286), SimFigure Meena
// (300 N @ 1.5 m left) & Arun (450 N @ 1.0 m right on Beats 0-1), live upward green pivot force
// F_pivot = 300 + 450*sin(theta) (750 N at 90 deg -> 525 N at 30 deg), and taut angled 450 N
// pull rope + true theta arc on Beat 2 (and whenever slider is moved).
// 5 host steps via BEAT_MAPS[5] = [S_B0, S_ASK1, S_B1, S_ASK2, S_B2] with spoiler-free Ask holds.
// Focus IDs: meena-fig, arun-fig, left-read, right-read, pivot-arrow, pivot-pill, fulcrum, rope-arrow, angle-arc.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, drawFloor, drawVignette,
  alpha, font, rr, clamp, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { drawFigure } from 'simulations/base/kit/SimFigure.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { drawTorqueBeam } from '../shared/FramesTorque.js';
import { actorLook } from '../shared/FramesActors.js';
import { drawArrow, drawAngleArc, drawBadgePill } from '../shared/FramesArrows.js';

const W = 680;
const H = 440;
const D2R = Math.PI / 180;
const TAU = Math.PI * 2;

const FX = 340;
const FY = 278;
const GROUND_Y = 336;
const HALF_LEN = 208;
const SLOTS = 3; // 0.5 m per slot -> slotStep = (208 - 22) / 3 = 62 px -> 124 px/m
const ROPE_ARROW_LEN = 76;

const S_B0 = 0;
const S_ASK1 = 1;
const S_B1 = 2;
const S_ASK2 = 3;
const S_B2 = 4;

const MAP5 = [
  [{ idx: S_B0, dwellMs: null }],
  [{ idx: S_ASK1, dwellMs: null }],
  [{ idx: S_B1, dwellMs: null }],
  [{ idx: S_ASK2, dwellMs: null }],
  [{ idx: S_B2, dwellMs: null }],
];

const MAP3 = [
  [{ idx: S_B0, dwellMs: null }],
  [{ idx: S_B1, dwellMs: null }],
  [{ idx: S_B2, dwellMs: null }],
];

const FOCUS_IDS = [
  'meena-fig',
  'arun-fig',
  'left-read',
  'right-read',
  'pivot-arrow',
  'pivot-pill',
  'fulcrum',
  'rope-arrow',
  'angle-arc',
];

const FOCUS_PULSE_S = 0.65;
const LEFT_TORQUE = 450; // 300 N * 1.5 m
const RIGHT_FORCE = 450; // 450 N * 1.0 m
const LEFT_FORCE = 300;
const FRAME = { x: 8, y: 4, w: W - 16, h: H - 8 };

const easeOutCubic = (u) => 1 - (1 - clamp01(u)) ** 3;
const easeOutBack = (u) => {
  const t = clamp01(u) - 1;
  return 1 + 2.1 * t * t * t + 1.1 * t * t;
};

// Tilt target in radians (negative = left / Meena side tips down).
// Exact: 0 deg at 90 deg, -14.0 deg at 30 deg / 150 deg, -18.0 deg at 0 deg / 180 deg.
function targetTiltRad(angleDeg) {
  const s = Math.sin(clamp(angleDeg, 0, 180) * D2R);
  const deficit = Math.max(0, 1 - s);
  if (deficit < 1e-4) return 0;
  return -(18 * D2R) * Math.pow(deficit, 0.363);
}

function rightTorqueAt(angleDeg) {
  return RIGHT_FORCE * 1.0 * Math.sin(clamp(angleDeg, 0, 180) * D2R);
}

function pivotForceAt(angleDeg) {
  return LEFT_FORCE + RIGHT_FORCE * Math.sin(clamp(angleDeg, 0, 180) * D2R);
}

export class SeesawTorqueScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'lab';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP5;
  static BEAT_MAPS = {
    3: MAP3,
    5: MAP5,
  };
  static FOCUS_IDS = FOCUS_IDS;
  static ARIA_LABEL =
    'A seesaw beam on a central lab pivot. Meena (300 N) sits at 1.5 m on the left; Arun (450 N) sits at 1.0 m on the right on early beats, then steps off so an angled 450 N rope pulls with a live angle arc and live upward pivot force.';
  static CONTROLS = [
    { type: 'slider', id: 'angle', label: 'Rope angle', min: 0, max: 180, step: 15, value: 90, suffix: '\u00b0' },
  ];

  constructor(container, config) {
    super(container, config);
    this._angle = 90;
    this._tilt = 0;
    this._tiltFrom = 0;
    this._tiltTo = 0;
    this._dispRight = LEFT_TORQUE;
    this._dispPivot = LEFT_FORCE + RIGHT_FORCE;
    this._rightFrom = LEFT_TORQUE;
    this._pivotFrom = LEFT_FORCE + RIGHT_FORCE;
    this._userRope = false;
    this._hasTipped = false;
    this._celebrated = false;
    this._anim = null; // { kind, t, dur }
    this._narrFocus = { narrated: false, on: new Set(), held: new Set(), since: 0 };
  }

  narrationFocus(f) {
    this._narrFocus = {
      narrated: !!f?.narrated,
      on: new Set(f?.on || []),
      held: new Set(f?.held || []),
      since: this.clock,
    };
    this.animateFor?.(750);
  }

  _isFocused(id) {
    return this._narrFocus.narrated && this._narrFocus.on.has(id);
  }

  _inRopeMode() {
    return this.stage >= S_ASK2 || this._userRope;
  }

  getControlValue(id) {
    if (id === 'angle') return this._angle;
    return super.getControlValue(id);
  }

  enter(stage) {
    this._anim = null;
    this._userRope = false;
    const still = reducedMotion();

    if (stage === S_B0) {
      this._angle = 90;
      this._dispRight = LEFT_TORQUE;
      this._dispPivot = pivotForceAt(90);
      this._tiltTo = 0;
      if (still) {
        this._tilt = 0;
      } else {
        this._tiltFrom = 4 * D2R;
        this._tilt = 4 * D2R;
        this._anim = { kind: 'settle', t: 0, dur: 1.0 };
        this.animateFor(1200);
      }
    } else if (stage === S_ASK1) {
      this._angle = 90;
      this._tilt = 0;
      this._tiltTo = 0;
      this._dispRight = LEFT_TORQUE;
      this._dispPivot = pivotForceAt(90);
      if (!still) {
        this._anim = { kind: 'ask1', t: 0, dur: 0.75 };
        this.animateFor(950);
      }
    } else if (stage === S_B1) {
      this._angle = 90;
      this._tilt = 0;
      this._tiltTo = 0;
      this._dispRight = LEFT_TORQUE;
      this._dispPivot = pivotForceAt(90);
      if (!still) {
        this._anim = { kind: 'pill', t: 0, dur: 0.6 };
        this.animateFor(850);
      }
    } else if (stage === S_ASK2) {
      this._angle = 30;
      this._tilt = 0;
      this._tiltTo = 0;
      this._dispRight = rightTorqueAt(30);
      this._dispPivot = pivotForceAt(30);
      if (!still) {
        this._anim = { kind: 'ask2', t: 0, dur: 0.65 };
        this.animateFor(850);
      }
    } else {
      // S_B2: lock releases, right torque sweeps 450 -> 225, pivot 750 -> 525, plank tips to -14 deg
      this._angle = 30;
      const tipGoal = targetTiltRad(30);
      this._tiltTo = tipGoal;
      this._hasTipped = true;
      if (still) {
        this._tilt = tipGoal;
        this._dispRight = rightTorqueAt(30);
        this._dispPivot = pivotForceAt(30);
      } else {
        this._tiltFrom = 0;
        this._tilt = 0;
        this._rightFrom = LEFT_TORQUE;
        this._pivotFrom = pivotForceAt(90);
        this._dispRight = LEFT_TORQUE;
        this._dispPivot = pivotForceAt(90);
        this._anim = { kind: 'release', t: 0, dur: 1.2 };
        this.animateFor(1450);
      }
    }
    this.requestUiUpdate?.();
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id !== 'angle') return;
    const nextAngle = clamp(Number(v), 0, 180);
    this._angle = nextAngle;
    this._userRope = true;

    const goalTilt = targetTiltRad(nextAngle);
    const goalRight = rightTorqueAt(nextAngle);
    const goalPivot = pivotForceAt(nextAngle);
    if (Math.abs(goalTilt) > 0.02) this._hasTipped = true;

    if (reducedMotion()) {
      this._tilt = goalTilt;
      this._tiltTo = goalTilt;
      this._dispRight = goalRight;
      this._dispPivot = goalPivot;
      this._anim = null;
      this._maybeCelebrate();
    } else {
      this._tiltFrom = this._tilt;
      this._tiltTo = goalTilt;
      this._rightFrom = this._dispRight;
      this._pivotFrom = this._dispPivot;
      this._anim = { kind: 'drag', t: 0, dur: 0.55 };
      this.animateFor(800);
    }
    this.requestUiUpdate?.();
  }

  _maybeCelebrate() {
    if (
      !this._celebrated
      && this._hasTipped
      && Math.abs(this._angle - 90) < 0.5
      && Math.abs(this._tilt) < 0.006
    ) {
      this._celebrated = true;
      this.celebrate(FX, 232, 22);
      this.animateFor(1100);
    }
  }

  update(dt) {
    if (!this._anim) return;
    this._anim.t += dt;
    const u = clamp01(this._anim.t / this._anim.dur);

    if (this._anim.kind === 'settle') {
      // Damped wobble from +4 deg to 0 deg
      const env = Math.exp(-4.2 * u) * Math.cos(u * Math.PI * 2.5);
      this._tilt = u >= 1 ? 0 : this._tiltFrom * env;
    } else if (this._anim.kind === 'release') {
      // Spring-ease plank tip from 0 to -14 deg while readouts sweep smoothly
      const spring = u >= 1 ? 1 : 1 - Math.exp(-5.0 * u) * Math.cos(3.8 * u);
      const e = easeOutCubic(u);
      this._tilt = this._tiltFrom + (this._tiltTo - this._tiltFrom) * spring;
      this._dispRight = this._rightFrom + (rightTorqueAt(this._angle) - this._rightFrom) * e;
      this._dispPivot = this._pivotFrom + (pivotForceAt(this._angle) - this._pivotFrom) * e;
    } else if (this._anim.kind === 'drag') {
      const e = easeOutCubic(u);
      this._tilt = this._tiltFrom + (this._tiltTo - this._tiltFrom) * e;
      this._dispRight = this._rightFrom + (rightTorqueAt(this._angle) - this._rightFrom) * e;
      this._dispPivot = this._pivotFrom + (pivotForceAt(this._angle) - this._pivotFrom) * e;
    }

    if (u >= 1) {
      this._tilt = this._tiltTo;
      if (this._anim.kind === 'release' || this._anim.kind === 'drag') {
        this._dispRight = rightTorqueAt(this._angle);
        this._dispPivot = pivotForceAt(this._angle);
      }
      const finishedKind = this._anim.kind;
      this._anim = null;
      if (finishedKind === 'drag') this._maybeCelebrate();
    }
  }

  busy() {
    if (this._anim) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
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

  _drawHoldLock(ctx, c, pt, progress) {
    ctx.save();
    ctx.globalAlpha *= clamp01(progress);
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    rr(ctx, pt.x - 16, pt.y - 24, 32, 48, 8);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  draw(ctx, c) {
    // 1. Clean indoor lab floor backdrop (zero outdoor sky/grass)
    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawFloor(ctx, c, GROUND_Y);

    const tilt = this._tilt;
    const ropeMode = this._inRopeMode();
    const isAsk1 = this.stage === S_ASK1 && !this._userRope;
    const isAsk2 = this.stage === S_ASK2 && !this._userRope;

    // 2. Central slotted seesaw beam via FramesTorque
    const rig = drawTorqueBeam(ctx, c, {
      cx: FX,
      pivotY: FY,
      groundY: GROUND_Y,
      halfLen: HALF_LEN,
      slots: SLOTS,
      angle: tilt,
      weights: [],
    });

    const leftPt = rig.slotAt(-3);  // 1.5 m left
    const rightPt = rig.slotAt(2);  // 1.0 m right
    const leftMid = rig.slotAt(-1.4);
    const rightMid = rig.slotAt(1.0);

    // Subtle distance tags along the plank (1.5 m left, 1.0 m right)
    const avoid = [];
    // Reserve spoiler-free Ask banner box first so arrows/pills never touch it
    if (isAsk1) {
      const b1 = drawBadgePill(ctx, c, 'Check: pivot torque = ?', FX, 26, {
        bg: c.accent, size: 26, frame: FRAME,
      });
      if (b1) avoid.push({ x0: b1.x0 - 8, y0: b1.y0 - 4, w: b1.w + 16, h: b1.h + 18 });
    } else if (isAsk2) {
      const b2 = drawBadgePill(ctx, c, 'Check: right torque at 30\u00b0 = ?', FX, 26, {
        bg: c.accent, size: 26, frame: FRAME,
      });
      if (b2) avoid.push({ x0: b2.x0 - 8, y0: b2.y0 - 4, w: b2.w + 16, h: b2.h + 18 });
    }

    // Reserve bottom torque chip band so angled force pills never touch Right/Left readouts
    avoid.push({ x0: 8, y0: 382, w: W - 16, h: 58 });

    const distYLeft = leftMid.y + 26;
    const distYRight = rightMid.y - 28;
    ctx.save();
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const drawDistTag = (txt, x, y) => {
      const tw = ctx.measureText(txt).width + 16;
      rr(ctx, x - tw / 2, y - 16, tw, 32, 9);
      ctx.fillStyle = alpha(c.bgSurface, 0.92);
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.65);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = c.label;
      ctx.fillText(txt, x, y + 1);
      avoid.push({ x0: x - tw / 2, y0: y - 16, w: tw, h: 32 });
    };
    drawDistTag('1.5 m', leftMid.x, distYLeft);
    drawDistTag('1.0 m', rightMid.x, distYRight);
    ctx.restore();

    // 3. SimFigure Meena (300 N, seated at 1.5 m left, facing pivot)
    const meenaSeat = { x: leftPt.x, y: leftPt.y - 10 };
    const meenaLook = actorLook(c, 'sita', { mood: tilt < -0.1 ? 'happy' : 'smile', t: 0 });
    drawFigure(ctx, c, {
      x: meenaSeat.x,
      y: meenaSeat.y + 44,
      height: 120,
      build: 'teen',
      facing: 1,
      pose: 'sit',
      seat: meenaSeat,
      ground: () => meenaSeat.y + 44,
    }, meenaLook, { noShadow: true });

    const meenaBox = drawBadgePill(ctx, c, 'Meena \u00b7 300 N', meenaSeat.x - 14, meenaSeat.y - 108, {
      bg: c.s1, size: 26, frame: FRAME, avoid,
    });
    if (meenaBox) avoid.push(meenaBox);

    // 4. Right side: Arun seated (Beats 0-1) OR angled 450 N pull rope + true theta arc
    let arunBox = null;
    let ropeArrowRes = null;
    let arcRes = null;

    if (!ropeMode) {
      const arunSeat = { x: rightPt.x, y: rightPt.y - 10 };
      const arunLook = actorLook(c, 'ravi', { mood: 'smile', t: 0 });
      drawFigure(ctx, c, {
        x: arunSeat.x,
        y: arunSeat.y + 46,
        height: 126,
        build: 'teen',
        facing: -1,
        pose: 'sit',
        seat: arunSeat,
        ground: () => arunSeat.y + 46,
      }, arunLook, { noShadow: true });

      arunBox = drawBadgePill(ctx, c, 'Arun \u00b7 450 N', arunSeat.x + 28, arunSeat.y - 110, {
        bg: c.s2, size: 26, frame: FRAME, avoid,
      });
      if (arunBox) avoid.push(arunBox);
    } else {
      const attachU = this._anim?.kind === 'ask2' ? easeOutCubic(this._anim.t / this._anim.dur) : 1;
      const armAng = tilt; // outward right plank arm vector: (+cos(tilt), +sin(tilt))
      const pullAng = tilt + this._angle * D2R; // exact theta measured from outward arm

      // Subtle dashed outward plank reference ray so theta is unmistakably between arm & rope
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = alpha(c.labelMuted, 0.72);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(rightPt.x, rightPt.y);
      ctx.lineTo(rightPt.x + Math.cos(armAng) * 84, rightPt.y + Math.sin(armAng) * 84);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      if (isAsk2) {
        this._drawHoldLock(ctx, c, rig.slotAt(3.12), attachU);
      }

      // True theta angle sector + arc between right plank arm and rope pull vector (pill placed cleanly clear)
      if (this._angle > 1 && this._angle < 179) {
        arcRes = drawAngleArc(ctx, c, {
          cx: rightPt.x,
          cy: rightPt.y,
          r: 44,
          startAngle: armAng,
          endAngle: pullAng,
          shortest: false,
          col: c.accent,
          label: '',
          alpha: attachU,
        });
      }

      // Taut angled pull rope + chunky 450 N force arrow (ZERO sideways hanging block!)
      ropeArrowRes = drawArrow(ctx, c, {
        x: rightPt.x,
        y: rightPt.y,
        angle: pullAng,
        length: ROPE_ARROW_LEN,
        kind: 'force',
        col: c.bad,
        grow: attachU,
        width: 13,
        label: '',
      });

      // Reserve arrow body bounding box so theta & force pills never collide with shaft or tip
      const arrBox = {
        x0: Math.min(rightPt.x, ropeArrowRes.tip.x) - 10,
        y0: Math.min(rightPt.y, ropeArrowRes.tip.y) - 10,
        w: Math.abs(ropeArrowRes.tip.x - rightPt.x) + 20,
        h: Math.abs(ropeArrowRes.tip.y - rightPt.y) + 20,
      };
      avoid.push(arrBox);

      // Cleanly placed theta degree pill (above-right of arc, never colliding with arrow or lock)
      const thetaX = this._angle <= 90 ? rightPt.x + 88 : rightPt.x - 56;
      const thetaY = this._angle <= 60 ? rightPt.y - 42 : rightPt.y + 16;
      const thetaBox = drawBadgePill(ctx, c, `${Math.round(this._angle)}\u00b0`, thetaX, thetaY, {
        bg: c.accent, size: 26, frame: FRAME, avoid, alpha: attachU,
      });
      if (thetaBox) {
        avoid.push(thetaBox);
        arcRes = { ...(arcRes || {}), labelBox: thetaBox };
      }

      // Cleanly placed 450 N pull force pill beside rope arrow shaft (>= 24 px above Right readout!)
      const fX = clamp(ropeArrowRes.tip.x + (this._angle <= 90 ? 64 : -64), 76, W - 64);
      const fY = clamp(ropeArrowRes.tip.y + 4, 96, 336);
      const fBox = drawBadgePill(ctx, c, '450 N', fX, fY, {
        bg: c.bad, size: 26, frame: FRAME, avoid, alpha: attachU,
      });
      if (fBox) {
        avoid.push(fBox);
        ropeArrowRes.labelBox = fBox;
      }
    }

    // 5. Upward green pivot force arrow (S_ASK1, S_B1, S_B2, or slider drag)
    const showPivotArrow = this.stage >= S_ASK1 && !isAsk2;
    let pivotArrowRes = null;
    if (showPivotArrow) {
      const growU = this._anim?.kind === 'ask1' ? easeOutCubic(this._anim.t / this._anim.dur) : 1;
      const fPiv = Math.round(this._dispPivot);
      const arrowLen = clamp(fPiv * 0.14, 46, 106);
      pivotArrowRes = drawArrow(ctx, c, {
        x: FX,
        y: FY - 12,
        angle: -Math.PI / 2,
        length: arrowLen,
        kind: 'normal',
        grow: growU,
        width: 14,
        label: '',
      });
      // Center 'Pivot up: ... N' cleanly above the green arrow shaft (>= 18 px clear of Meena, Arun & Ask banner!)
      const pivLabelY = !ropeMode ? 94 : Math.min(126, pivotArrowRes.tip.y - 34);
      const pivLblBox = drawBadgePill(ctx, c, `Pivot up: ${fPiv} N`, FX, pivLabelY, {
        bg: c.s3, size: 26, frame: FRAME, avoid, alpha: growU,
      });
      if (pivLblBox) {
        avoid.push(pivLblBox);
        pivotArrowRes.labelBox = pivLblBox;
      }

      // Pulsing ring around pivot tip on Ask 1 hold
      if (isAsk1) {
        const pulse = this._anim?.kind === 'ask1' ? Math.sin(clamp01(this._anim.t / this._anim.dur) * Math.PI * 2) : 0;
        const rPulse = 18 + Math.abs(pulse) * 6;
        ctx.save();
        ctx.beginPath();
        ctx.arc(FX, FY, rPulse, 0, TAU);
        ctx.strokeStyle = alpha(c.s3, 0.75);
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6. Pivot torque pill below fulcrum (S_B1, S_B2, or slider drag past S_B1; NEVER on S_ASK1!)
    const showPivotPill = (this.stage === S_B1 || this.stage === S_B2) || (this._userRope && this.stage >= S_B1);
    let pivotPillBox = null;
    if (showPivotPill && !isAsk2) {
      const popU = this._anim?.kind === 'pill' ? clamp01(this._anim.t / this._anim.dur) : 1;
      const sc = this._anim?.kind === 'pill' ? Math.min(1.04, easeOutBack(popU)) : 1;
      const fPiv = Math.round(this._dispPivot);
      ctx.save();
      ctx.translate(FX, 360);
      ctx.scale(sc, sc);
      ctx.translate(-FX, -360);
      pivotPillBox = drawBadgePill(
        ctx,
        c,
        `Pivot: ${fPiv} N up \u00b7 d = 0 m \u2192 0 N m`,
        FX,
        360,
        { bg: c.s3, size: 26, frame: FRAME, alpha: popU },
      );
      ctx.restore();
      if (pivotPillBox) avoid.push(pivotPillBox);
    }

    // 7. Bottom torque reading chips (clean non-overlapping row)
    const leftReadBox = drawBadgePill(ctx, c, 'Left: 450.0 N m', 174, 415, {
      bg: c.s1, size: 26, frame: FRAME,
    });
    const rightText = isAsk2
      ? 'Right: ? N m'
      : `Right: ${this._dispRight.toFixed(1)} N m`;
    const rightReadBox = drawBadgePill(ctx, c, rightText, 506, 415, {
      bg: isAsk2 ? c.accent : (ropeMode ? c.bad : c.s2),
      size: 26,
      frame: FRAME,
    });

    // 9. Narration focus rings (all 9 IDs matching blk-l08-s05.md)
    if (this._isFocused('meena-fig')) {
      this._drawFocusRing(ctx, c, meenaSeat.x - 42, meenaSeat.y - 84, 86, 114, 16);
    }
    if (this._isFocused('arun-fig') && !ropeMode) {
      this._drawFocusRing(ctx, c, rightPt.x - 46, rightPt.y - 98, 92, 122, 16);
    }
    if (this._isFocused('left-read') && leftReadBox) {
      this._drawFocusRing(ctx, c, leftReadBox.x0, leftReadBox.y0, leftReadBox.w, leftReadBox.h, 14);
    }
    if (this._isFocused('right-read') && rightReadBox) {
      this._drawFocusRing(ctx, c, rightReadBox.x0, rightReadBox.y0, rightReadBox.w, rightReadBox.h, 14);
    }
    if (this._isFocused('pivot-arrow') && pivotArrowRes) {
      const topY = Math.min(pivotArrowRes.tail.y, pivotArrowRes.tip.y) - 10;
      const botY = Math.max(pivotArrowRes.tail.y, pivotArrowRes.tip.y) + 6;
      this._drawFocusRing(ctx, c, FX - 26, topY, 52, botY - topY, 14);
    }
    if (this._isFocused('pivot-pill') && pivotPillBox) {
      this._drawFocusRing(ctx, c, pivotPillBox.x0, pivotPillBox.y0, pivotPillBox.w, pivotPillBox.h, 14);
    }
    if (this._isFocused('fulcrum')) {
      this._drawFocusRing(ctx, c, FX - 54, FY - 14, 108, GROUND_Y - FY + 20, 14);
    }
    if (this._isFocused('rope-arrow') && ropeArrowRes) {
      const minX = Math.min(ropeArrowRes.tail.x, ropeArrowRes.tip.x) - 16;
      const maxX = Math.max(ropeArrowRes.tail.x, ropeArrowRes.tip.x) + 16;
      const minY = Math.min(ropeArrowRes.tail.y, ropeArrowRes.tip.y) - 16;
      const maxY = Math.max(ropeArrowRes.tail.y, ropeArrowRes.tip.y) + 16;
      this._drawFocusRing(ctx, c, minX, minY, maxX - minX, maxY - minY, 14);
    }
    if (this._isFocused('angle-arc') && ropeMode) {
      this._drawFocusRing(ctx, c, rightPt.x - 42, rightPt.y - 42, 84, 84, 24);
    }

    drawVignette(ctx, c, 0.55);
  }

  testState() {
    return {
      stage: this.stage,
      angle: this._angle,
      ropeMode: this._inRopeMode(),
      left: LEFT_TORQUE,
      right: Number(rightTorqueAt(this._angle).toFixed(1)),
      pivotN: Number(pivotForceAt(this._angle).toFixed(1)),
      tiltDeg: Number((this._tilt / D2R).toFixed(1)),
      level: Math.abs(this._tiltTo) < 0.005,
      spoilerFreeAsk1: this.stage === S_ASK1 && !this._userRope,
      spoilerFreeAsk2: this.stage === S_ASK2 && !this._userRope,
    };
  }
}
