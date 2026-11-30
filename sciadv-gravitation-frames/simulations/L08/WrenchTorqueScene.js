// WrenchTorqueScene.js - L08 s04 worked example (Book Fig 3.3 spanner + crowbar):
//   Indoor workshop bench (680x440, zero sky/grass) with two side-by-side panels:
//   - Left panel (~404 px): top-down hex nut + FramesTorque.drawNutAndSpanner (F = 20 N,
//     rust grip 3.0 N m). CRITICAL: spanner jaw + handle + hex nut rotate TOGETHER as one
//     rigid unit (-35 deg over 1.1 s, settling cleanly at rest). True theta angle arc between
//     handle axis and push arrow + dashed F_perp, exact 2-decimal torque readout card
//     (2.50 / 4.33 / 5.00 / 8.00 N m), and 'Stuck' / 'Nut turns' pill.
//   - Right panel (~234 px): side-view FramesTorque.drawCrowbarLever — short tip wedged UNDER
//     the heavy rock, resting on chunky triangular Pivot near rock, long effort handle sloping
//     up-right; dimmed preview (0.35) on Beats 0-1; lights to full colour on Beat 2 with red
//     Effort arrow pushing long end down, tilting crowbar over pivot and lifting rock ~28 px!
//   - Beats [0, 1, 2]:
//       Beat 0 (world 'short_angled', 0.25 m, 30 deg -> 2.50 N m): 0.8 s stuck shudder (+/-1 deg).
//       Beat 1 (0.25 m, sweeps 30 -> 60 -> 90 deg over 1.3 s): 2.50 -> 4.33 -> 5.00 N m,
//               pill flips 'Nut turns', spanner + hex nut rotate together 35 deg and rest!
//       Beat 2 (0.40 m, 90 deg -> 8.00 N m): left spanner extends & turns with nut; right
//               crowbar lights & lifts rock ~28 px upward, settling lifted!
// Theme tokens ONLY, CONTINUOUS = false, 680x440, >= 26 design px text everywhere.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, alpha, darken, luma, inkOn, font, rr,
  clamp, clamp01, lerp, inOutSine,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  drawNutAndSpanner, drawCrowbarLever, computeTorque,
} from '../shared/FramesTorque.js';
import { drawArrow, drawAngleArc, drawBadgePill } from '../shared/FramesArrows.js';

const W = 680;
const H = 440;
const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const FOCUS_PULSE_S = 0.7;

const S_B0 = 0;
const S_B1 = 1;
const S_B2 = 2;

const MAP3 = [
  [{ idx: S_B0, dwellMs: null }],
  [{ idx: S_B1, dwellMs: null }],
  [{ idx: S_B2, dwellMs: null }],
];

const FORCE_N = 20;     // N constant push
const GRIP_TAU = 3.0;   // N m rust grip threshold (turns strictly above 3.0 N m)
const TURN_RAD = -22 * D2R; // rigid spanner + nut anticlockwise turn (-22 deg)

const PANEL_L = { x: 12, y: 12, w: 406, h: 374 };
const PANEL_R = { x: 430, y: 12, w: 238, h: 374 };
const READOUT = { x: 222, y: 24, w: 184, h: 86 };
const NUT_X = 76;
const NUT_Y = 286;
const NUT_R = 23;
const FRAME = { x: 8, y: 6, w: W - 16, h: H - 12 };

// Crowbar rest & lifted tilt angles (in mirrored FramesTorque.drawCrowbarLever coords)
const CROW_REST = 0.38;
const CROW_LIFT = -0.38;

const FOCUS_IDS = [
  'nut-assembly',
  'angle-arc',
  'torque-card',
  'spanner-arm',
  'crowbar-panel',
  'crowbar-pivot',
  'crowbar-rock',
];

const r2 = (v) => Math.round(v * 100) / 100;

export class WrenchTorqueScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'none';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = {
    3: MAP3,
  };
  static FOCUS_IDS = FOCUS_IDS;
  static ARIA_LABEL =
    'Indoor workshop bench with a spanner on a rusted axle nut on the left and a crowbar lifting a heavy rock over a pivot on the right. Adjust push angle and spanner reach to exceed the 3.0 newton-metre rust grip.';

  static CONTROLS = [
    { type: 'slider', id: 'angle', label: 'Angle (\u00b0)', min: 0, max: 180, step: 15, value: 30, suffix: '\u00b0' },
    { type: 'slider', id: 'reach', label: 'Spanner reach (m)', min: 0.15, max: 0.45, step: 0.05, value: 0.25, suffix: ' m' },
  ];

  static WORLDS = {
    short_angled: { label: { en: 'Short at 30\u00b0' }, params: { reach: 0.25, angle: 30 } },
    long_perp:    { label: { en: 'Long at 90\u00b0' },  params: { reach: 0.40, angle: 90 } },
    zero_along:   { label: { en: 'Along handle' },    params: { reach: 0.25, angle: 0 } },
  };

  constructor(container, config) {
    super(container, config);
    this._angle = 30;          // deg
    this._reach = 0.25;        // m
    this._spannerRad = 0;      // rigid angle of BOTH spanner AND hex nut (rad)
    this._shudderRad = 0;      // +/-1 deg stuck effort shudder
    this._crowAlpha = 0.35;    // dimmed preview on Beats 0-1, 1.0 on Beat 2
    this._crowTilt = CROW_REST; // tilts CROW_REST -> CROW_LIFT on Beat 2, lifting rock ~28 px
    this._anim = null;
    this._narrFocus = { narrated: false, on: new Set(), held: new Set(), since: 0 };
  }

  _torque() {
    return Math.max(0, computeTorque(FORCE_N, this._reach, this._angle));
  }

  _turns() {
    return this._torque() > GRIP_TAU + 1e-6;
  }

  _spannerLenPx(reach = this._reach) {
    return clamp(72 + reach * 450, 138, 276);
  }

  narrationFocus(f) {
    this._narrFocus = {
      narrated: !!f?.narrated,
      on: new Set(f?.on || []),
      held: new Set(f?.held || []),
      since: this.clock,
    };
    this.animateFor?.(800);
  }

  _isFocused(id) {
    return this._narrFocus.narrated && this._narrFocus.on.has(id);
  }

  enter(stage) {
    this._anim = null;
    this._shudderRad = 0;
    const still = reducedMotion();

    if (stage === S_B0) {
      // Beat 0: world 'short_angled' (0.25 m, 30 deg -> 2.50 N m), brief stuck shudder (+/-1 deg)
      this._reach = 0.25;
      this._angle = 30;
      this._spannerRad = 0;
      this._crowAlpha = 0.35;
      this._crowTilt = CROW_REST;
      if (!still) {
        const d = dur(0.8);
        this._anim = { kind: 'shudder', t: 0, dur: d };
        this.animateFor?.(Math.round((d + 0.3) * 1000));
      }
      this.requestUiUpdate?.();
      return;
    }

    if (stage === S_B1) {
      // Beat 1: 0.25 m, sweeps 30 -> 60 -> 90 deg over 1.3 s; 2.50 -> 4.33 -> 5.00 N m;
      // spanner + nut rotate together -35 deg and rest!
      this._reach = 0.25;
      this._crowAlpha = 0.35;
      this._crowTilt = CROW_REST;
      if (still) {
        this._angle = 90;
        this._spannerRad = TURN_RAD;
      } else {
        this._angle = 30;
        this._spannerRad = 0;
        const d = dur(1.3);
        this._anim = { kind: 'b1_sweep_turn', t: 0, dur: d };
        this.animateFor?.(Math.round((d + 0.35) * 1000));
      }
      this.requestUiUpdate?.();
      return;
    }

    // Beat 2: 0.40 m, 90 deg (8.00 N m) + right crowbar lights & lifts rock ~28 px upward
    this._angle = 90;
    if (still) {
      this._reach = 0.40;
      this._spannerRad = TURN_RAD;
      this._crowAlpha = 1.0;
      this._crowTilt = CROW_LIFT;
    } else {
      this._reach = 0.25;
      this._spannerRad = 0;
      this._crowAlpha = 0.35;
      this._crowTilt = CROW_REST;
      const d = dur(1.2);
      this._anim = { kind: 'b2_long_crowbar', t: 0, dur: d };
      this.animateFor?.(Math.round((d + 0.35) * 1000));
    }
    this.requestUiUpdate?.();
  }

  _triggerSpannerResponse() {
    const still = reducedMotion();
    if (this._turns()) {
      if (still) {
        this._spannerRad = TURN_RAD;
        this._shudderRad = 0;
        this._anim = null;
      } else {
        const d = dur(1.1);
        this._anim = { kind: 'rigid_turn', t: 0, dur: d, fromRad: 0, toRad: TURN_RAD };
        this.animateFor?.(Math.round((d + 0.3) * 1000));
      }
    } else {
      if (still) {
        this._spannerRad = 0;
        this._shudderRad = 0;
        this._anim = null;
      } else {
        const d = dur(0.7);
        this._spannerRad = 0;
        this._anim = { kind: 'shudder', t: 0, dur: d };
        this.animateFor?.(Math.round((d + 0.3) * 1000));
      }
    }
  }

  applyWorldParams(rest, worldId) {
    const preset = worldId && WrenchTorqueScene.WORLDS[worldId]?.params;
    const src = rest && Object.keys(rest).length ? rest : preset;
    if (!src) return;
    if (Number.isFinite(Number(src.reach))) this._reach = clamp(Math.round(Number(src.reach) * 20) / 20, 0.15, 0.45);
    if (Number.isFinite(Number(src.angle))) this._angle = clamp(Math.round(Number(src.angle) / 15) * 15, 0, 180);
    this._triggerSpannerResponse();
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      ...super.worldValues(),
      reach: r2(this._reach),
      angle: Math.round(this._angle),
      torque: r2(this._torque()),
    };
  }

  getControlValue(id) {
    if (id === 'angle') return Math.round(this._angle / 15) * 15;
    if (id === 'reach') return r2(this._reach);
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    const num = Number(v);
    if (!Number.isFinite(num)) return;
    if (id === 'angle') this._angle = clamp(Math.round(num / 15) * 15, 0, 180);
    else if (id === 'reach') this._reach = clamp(Math.round(num * 20) / 20, 0.15, 0.45);
    else return;
    this._triggerSpannerResponse();
    this.requestUiUpdate?.();
  }

  update(dt) {
    if (!this._anim) return;
    const an = this._anim;
    an.t = Math.min(an.dur, an.t + dt);
    const u = clamp01(an.t / Math.max(0.01, an.dur));

    if (an.kind === 'shudder') {
      this._shudderRad = u >= 1 ? 0 : (1.2 * D2R) * Math.sin(u * TAU * 2) * (1 - u);
    } else if (an.kind === 'rigid_turn') {
      this._spannerRad = lerp(an.fromRad, an.toRad, inOutSine(u));
      this._shudderRad = 0;
    } else if (an.kind === 'b1_sweep_turn') {
      // Sweep angle 30 -> 60 -> 90 smoothly; once past ~38 deg (tau > 3.0 N m), spanner + nut turn together -35 deg
      const angU = inOutSine(clamp01(u / 0.72));
      this._angle = lerp(30, 90, angU);
      const turnU = inOutSine(clamp01((u - 0.22) / 0.78));
      this._spannerRad = lerp(0, TURN_RAD, turnU);
      this._shudderRad = 0;
    } else if (an.kind === 'b2_long_crowbar') {
      const e = inOutSine(u);
      this._reach = lerp(0.25, 0.40, clamp01(e * 1.25));
      this._spannerRad = lerp(0, TURN_RAD, e);
      this._crowAlpha = lerp(0.35, 1.0, clamp01(u / 0.4));
      this._crowTilt = lerp(CROW_REST, CROW_LIFT, inOutSine(clamp01((u - 0.12) / 0.88)));
      this._shudderRad = 0;
    }

    if (an.t >= an.dur) {
      if (an.kind === 'shudder') this._shudderRad = 0;
      else if (an.kind === 'rigid_turn') this._spannerRad = an.toRad;
      else if (an.kind === 'b1_sweep_turn') {
        this._angle = 90;
        this._spannerRad = TURN_RAD;
      } else if (an.kind === 'b2_long_crowbar') {
        this._reach = 0.40;
        this._spannerRad = TURN_RAD;
        this._crowAlpha = 1.0;
        this._crowTilt = CROW_LIFT;
      }
      this._anim = null;
      this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this._anim) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  _drawBenchBackdrop(ctx, c) {
    const day = luma(c.bgDeep) > 0.5;
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.35);
    ctx.fillRect(0, 0, W, H);
    // Subtle workshop cutting-mat grid lines
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, day ? 0.12 : 0.16);
    ctx.lineWidth = 2;
    for (let x = 28; x < W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 28; y < H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.restore();
  }

  _drawPanelFrame(ctx, c, box, accentCol) {
    ctx.save();
    rr(ctx, box.x, box.y + 4, box.w, box.h, 14);
    ctx.fillStyle = alpha(darken(c.bgSurface, 0.4), 0.4);
    ctx.fill();
    rr(ctx, box.x, box.y, box.w, box.h, 14);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(accentCol, 0.65);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  _drawFocusRing(ctx, c, x, y, w, h, r = 14) {
    const u = clamp01((this.clock - this._narrFocus.since) / FOCUS_PULSE_S);
    const ind = indicate(u, 0.08);
    const pad = 4 + ind.k * 4;
    ctx.save();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = alpha(c.accent, 0.36 + 0.3 * ind.k);
    ctx.lineWidth = 4;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  _drawTorqueCard(ctx, c, tau, turns) {
    const { x, y, w, h } = READOUT;
    ctx.save();
    rr(ctx, x, y + 3, w, h, 12);
    ctx.fillStyle = alpha(darken(c.raised, 0.42), 0.45);
    ctx.fill();
    rr(ctx, x, y, w, h, 12);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = turns ? c.good : c.warning;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('Torque', x + w / 2, y + 25);

    ctx.font = font(c, 800, 28, true);
    ctx.fillStyle = turns ? c.good : c.warning;
    ctx.fillText(`${tau.toFixed(2)} N m`, x + w / 2, y + 60);
    ctx.restore();
  }

  _drawSpannerPanel(ctx, c) {
    const tau = this._torque();
    const turns = this._turns();
    this._drawPanelFrame(ctx, c, PANEL_L, c.s2);

    // Top-left panel title & top-right 2-decimal torque readout card
    drawBadgePill(ctx, c, 'Spanner', PANEL_L.x + 76, PANEL_L.y + 32, { bg: c.raised, size: 26, frame: FRAME });
    this._drawTorqueCard(ctx, c, tau, turns);

    // Rigid spanner + hex nut rotating TOGETHER as one unit!
    const lenPx = this._spannerLenPx();
    const spAng = this._spannerRad + this._shudderRad;
    const sp = drawNutAndSpanner(ctx, c, {
      cx: NUT_X, cy: NUT_Y, len: lenPx, nutR: NUT_R, angle: spAng,
    });

    // Subtle rotational arc near nut when turning so rigid rotation reads unmistakably
    if (Math.abs(this._spannerRad) > 0.05) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = alpha(c.good, 0.72);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(NUT_X, NUT_Y, NUT_R + 24, this._spannerRad, 0);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Push point on handle, dashed handle-axis extension, true theta arc, dashed F_perp, and 20 N arrow
    const pt = sp.gripAt(0.84);
    const ca = Math.cos(spAng), sa = Math.sin(spAng);
    const pushRad = spAng - this._angle * D2R;
    const fLen = 62;

    // Dashed outward handle axis so true theta angle is crystal clear
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.7);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + ca * 44, pt.y + sa * 44);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const leftFrame = { x: PANEL_L.x + 8, y: PANEL_L.y + 8, w: PANEL_L.w - 16, h: PANEL_L.h - 16 };
    const avoidL = [
      { x0: READOUT.x - 10, y0: READOUT.y - 10, w: READOUT.w + 20, h: READOUT.h + 20 },
      { x0: PANEL_L.x + 6, y0: PANEL_L.y + 6, w: 152, h: 58 },
      { x0: PANEL_L.x + 8, y0: PANEL_L.y + PANEL_L.h - 58, w: PANEL_L.w - 16, h: 52 },
    ];

    // True theta angle arc geometry FIRST (badge pills drawn ON TOP after arrows so shaft never covers digits!)
    let arcMid = spAng - (this._angle * 0.5) * D2R;
    let arcLabel = `${Math.round(this._angle)}\u00b0`;
    if (this._angle >= 1 && this._angle <= 179) {
      const arc = drawAngleArc(ctx, c, {
        cx: pt.x, cy: pt.y, r: 28,
        startAngle: spAng, endAngle: pushRad,
        col: c.s7,
      });
      arcMid = arc.midAngle;
    } else if (this._angle >= 179) {
      const arc = drawAngleArc(ctx, c, {
        cx: pt.x, cy: pt.y, r: 26,
        startAngle: spAng, endAngle: spAng - Math.PI, shortest: false,
        col: c.s7,
      });
      arcMid = arc.midAngle;
      arcLabel = '180\u00b0';
    } else {
      arcMid = spAng - 0.5;
      arcLabel = '0\u00b0';
    }

    // Dashed perpendicular component F_perp when angled (0 < theta < 180 and not ~90)
    const sinTh = Math.max(0, Math.sin(this._angle * D2R));
    if (sinTh > 0.08 && sinTh < 0.98) {
      const perpRad = spAng - Math.PI / 2;
      drawArrow(ctx, c, {
        x: pt.x, y: pt.y, angle: perpRad, length: fLen * sinTh,
        col: c.s3, dashed: true, glow: false, width: 9, dot: false,
      });
    }

    // Main 20 N push force arrow (drawn label-free so we place 20 N & angle pills cleanly clear!)
    const fArr = drawArrow(ctx, c, {
      x: pt.x, y: pt.y, angle: pushRad, length: fLen,
      kind: 'force', width: 13,
      label: '',
    });

    // Reserve arrow body & right-angle/arc zone around pt so pills NEVER touch shaft, head, or arc!
    avoidL.push(
      {
        x0: Math.min(pt.x, fArr.tip.x) - 10,
        y0: Math.min(pt.y, fArr.tip.y) - 10,
        w: Math.abs(fArr.tip.x - pt.x) + 20,
        h: Math.abs(fArr.tip.y - pt.y) + 20,
      },
      { x0: pt.x - 30, y0: pt.y - 30, w: 60, h: 60 },
    );

    // 20 N force pill cleanly left of arrow tip (well below Spanner & Torque cards on both B1 and B2!)
    const fPillX = this._angle <= 45
      ? fArr.tip.x - 20
      : (this._angle >= 135 ? fArr.tip.x - 26 : fArr.tip.x - 66);
    const fPillY = this._angle <= 45
      ? fArr.tip.y - 38
      : Math.max(READOUT.y + READOUT.h + 36, fArr.tip.y + 4);
    const fBox = drawBadgePill(ctx, c, '20 N', fPillX, fPillY, {
      bg: c.gold, size: 26, avoid: avoidL, frame: leftFrame,
    });
    if (fBox) avoidL.push(fBox);

    // Angle badge pill cleanly below-right of grip (completely clear of arrow, right-angle mark, and handle!)
    const pillX = this._angle <= 45
      ? pt.x + 86
      : (this._angle >= 135 ? pt.x + 68 : pt.x + 50);
    const pillY = this._angle <= 45
      ? pt.y + 8
      : (this._angle >= 135 ? pt.y - 44 : pt.y + 44);
    const aBox = drawBadgePill(ctx, c, arcLabel, pillX, pillY, {
      bg: c.s7, size: 26, avoid: avoidL, frame: leftFrame,
    });
    if (aBox) avoidL.push(aBox);

    // Bottom status pills inside left panel: 'Stuck' / 'Nut turns' + live reach
    drawBadgePill(ctx, c, turns ? 'Nut turns' : 'Stuck', PANEL_L.x + 104, PANEL_L.y + PANEL_L.h - 30, {
      bg: turns ? c.good : c.warning, size: 26, frame: leftFrame,
    });
    drawBadgePill(ctx, c, `d = ${this._reach.toFixed(2)} m`, PANEL_L.x + 308, PANEL_L.y + PANEL_L.h - 30, {
      bg: c.raised, size: 26, frame: leftFrame,
    });

    // Focus rings on left panel
    if (this._isFocused('nut-assembly')) {
      this._drawFocusRing(ctx, c, NUT_X - 42, NUT_Y - 42, 84, 84, 24);
    }
    if (this._isFocused('angle-arc')) {
      this._drawFocusRing(ctx, c, pt.x - 42, pt.y - 42, 84, 84, 24);
    }
    if (this._isFocused('torque-card')) {
      this._drawFocusRing(ctx, c, READOUT.x - 4, READOUT.y - 4, READOUT.w + 8, READOUT.h + 8, 14);
    }
    if (this._isFocused('spanner-arm')) {
      const minX = Math.min(NUT_X, pt.x) - 18;
      const minY = Math.min(NUT_Y, pt.y) - 28;
      const maxX = Math.max(NUT_X, pt.x) + 28;
      const maxY = Math.max(NUT_Y, pt.y) + 28;
      this._drawFocusRing(ctx, c, minX, minY, maxX - minX, maxY - minY, 16);
    }
  }

  _drawCrowbarPanel(ctx, c) {
    const lit = this._crowAlpha > 0.6;
    this._drawPanelFrame(ctx, c, PANEL_R, c.s8);

    const pCx = PANEL_R.x + PANEL_R.w / 2; // 549
    const groundY = 304;
    const rightFrame = { x: PANEL_R.x + 6, y: PANEL_R.y + 6, w: PANEL_R.w - 12, h: PANEL_R.h - 12 };

    // Panel title pill
    drawBadgePill(ctx, c, 'Crowbar', pCx, PANEL_R.y + 32, { bg: c.raised, size: 26, frame: rightFrame });

    ctx.save();
    ctx.globalAlpha *= clamp01(this._crowAlpha);

    // Bench/ground band under rock & triangular pivot
    ctx.fillStyle = alpha(c.track, 0.85);
    rr(ctx, PANEL_R.x + 10, groundY, PANEL_R.w - 20, 14, 5);
    ctx.fill();

    // Mirror FramesTorque.drawCrowbarLever horizontally so:
    //   - heavy rock sits cleanly INSIDE the left side of the right panel (short tip wedged UNDER the rock)
    //   - triangular pivot sits near the rock
    //   - long effort handle slopes UP-RIGHT!
    const sc = 0.80;
    const leverOriginX = pCx + 10;
    const localPivotX = 12;
    const localGroundY = 0;
    const fulH = 44;
    const shortArm = 58;
    const longArm = 104;

    ctx.save();
    ctx.translate(leverOriginX, groundY);
    ctx.scale(-sc, sc);
    const lever = drawCrowbarLever(ctx, c, {
      pivotX: localPivotX,
      groundY: localGroundY,
      shortArm,
      longArm,
      fulcrumH: fulH,
      tiltAngle: this._crowTilt,
    });
    ctx.restore();

    // Map local lever points back to canvas design coordinates
    const toWorld = (pt) => ({ x: leverOriginX - pt.x * sc, y: groundY + pt.y * sc });
    const pivW = toWorld(lever.pivot);
    const effW = toWorld(lever.effortPoint);
    const rockW = {
      x: leverOriginX - (localPivotX + shortArm + 22) * sc,
      y: groundY + (-32 - lever.rockLift * 0.65) * sc,
    };

    // Red downward Effort arrow on long right end + crisp labels on Beat 2 (full colour)
    if (lit) {
      drawArrow(ctx, c, {
        x: effW.x, y: effW.y - 68, x2: effW.x, y2: effW.y - 8,
        col: c.bad, width: 13, dot: false,
      });

      const avoidR = [
        { x0: PANEL_R.x + 6, y0: PANEL_R.y + 6, w: PANEL_R.w - 12, h: 52 },
      ];
      const bEff = drawBadgePill(ctx, c, 'Effort', effW.x - 16, Math.max(96, effW.y - 96), {
        bg: c.bad, size: 26, avoid: avoidR, frame: rightFrame,
      });
      if (bEff) avoidR.push(bEff);

      const bRock = drawBadgePill(ctx, c, 'Rock', rockW.x + 12, rockW.y - 54, {
        bg: c.raised, size: 26, avoid: avoidR, frame: rightFrame,
      });
      if (bRock) avoidR.push(bRock);

      drawBadgePill(ctx, c, 'Pivot', pivW.x + 10, groundY + 46, {
        bg: c.s8, size: 26, avoid: avoidR, frame: rightFrame,
      });
    } else {
      // Dimmed Beats 0-1 preview caption
      drawBadgePill(ctx, c, 'Pivot', pivW.x + 10, groundY + 46, {
        bg: c.raised, size: 26, frame: rightFrame,
      });
    }

    ctx.restore();

    // Focus rings on right panel
    if (this._isFocused('crowbar-panel')) {
      this._drawFocusRing(ctx, c, PANEL_R.x - 3, PANEL_R.y - 3, PANEL_R.w + 6, PANEL_R.h + 6, 16);
    }
    if (this._isFocused('crowbar-pivot')) {
      this._drawFocusRing(ctx, c, pivW.x - 30, pivW.y - 12, 60, 62, 14);
    }
    if (this._isFocused('crowbar-rock')) {
      this._drawFocusRing(ctx, c, rockW.x - 42, rockW.y - 38, 84, 76, 18);
    }
  }

  _drawBottomBar(ctx, c) {
    const barW = 656;
    const barH = 38;
    const x0 = (W - barW) / 2;
    const y0 = 394;
    ctx.save();
    rr(ctx, x0, y0, barW, barH, 10);
    ctx.fillStyle = alpha(c.raised, 0.92);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = inkOn(c, c.raised);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Rust grip: 3.0 N m \u00b7 Constant push: 20 N', W / 2, y0 + barH / 2 + 1);
    ctx.restore();
  }

  draw(ctx, c) {
    this._drawBenchBackdrop(ctx, c);
    this._drawSpannerPanel(ctx, c);
    this._drawCrowbarPanel(ctx, c);
    this._drawBottomBar(ctx, c);
  }

  testState() {
    const tau = r2(this._torque());
    return {
      stage: this.stage,
      angle: Math.round(this._angle),
      reach: r2(this._reach),
      torque: tau,
      turns: this._turns(),
      spannerDeg: Math.round((this._spannerRad / D2R) * 10) / 10,
      crowbarLit: this._crowAlpha > 0.6,
      crowbarLifted: this._crowTilt < 0,
      focusIds: FOCUS_IDS,
    };
  }
}
