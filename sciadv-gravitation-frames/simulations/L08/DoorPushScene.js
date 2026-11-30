// DoorPushScene.js - L08 top-down left-hinge classroom door (D07):
//   - Mode A (setupMode: 'hook_open', s01, 2 beats):
//       Open classroom-door puzzle before s02 prediction (D03 de-spoiled):
//       NO dragging, NO controls, NO numbers, NO torque/pivot terms, door stays parked.
//       Beat 0: student steps forward 36 px + dashed swing arc sweeps out while door stays parked (6 deg).
//       Beat 1: neutral highlight ring glides hinge -> handle and settles as 2 equal neutral rings,
//               while a neutral preview arrow tilts 90 -> 35 -> 90 deg with door parked.
//   - Mode B (setupMode: 'predict_spots' / role: 'setup' / beatCount 0 or MAX_SAFE_INTEGER, s02, locked):
//       Parked door (8 deg), two identically styled neutral rings ('Near hinge', 'Near handle')
//       and two exact equal-length perpendicular arrows (zero accent bias, zero readout/swing/drag).
//   - Mode C (setupMode: 'breakit_lab', s03b, 2 beats + WORLDS + breakIt):
//       Heavy lab door needing >= 10.0 N m to open. Live sliders (force, d, angle) + canvas drag
//       on push spot & arrow tip. True theta angle arc + compact readout card. Below 10 N m door
//       shudders and stays shut (4 deg); >= 10 N m swings smoothly open (and closes back if tau drops).
//       Green badge 'Opened with <= 15 N!' + celebrate() once when force <= 15 && torque >= 10.
// Theme tokens ONLY, CONTINUOUS = false, 680x440, >= 26 design px text everywhere.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, alpha, darken, luma, inkOn, font, rr,
  clamp, clamp01, lerp, inOutSine,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { drawTopDownDoor, computeTorque } from '../shared/FramesTorque.js';
import { drawDoorPusher } from '../shared/FramesActors.js';
import { drawArrow, drawAngleArc, drawBadgePill } from '../shared/FramesArrows.js';

const W = 680;
const H = 440;
const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const FOCUS_PULSE_S = 0.7;

const S_B0 = 0;
const S_B1 = 1;
const S_SETUP = 99;

const MAP_SETUP = [[{ idx: S_SETUP, dwellMs: null }]];
const MAP2 = [
  [{ idx: S_B0, dwellMs: null }],
  [{ idx: S_B1, dwellMs: null }],
];

// Top-down left-hinge classroom doorway geometry inside 680x440
const HINGE_X = 136;
const HINGE_Y = 294;
const DOOR_L = 240;     // 1.00 m = 240 design px
const DOOR_TH = 20;
const LATCH_TAU = 10.0; // N m threshold to swing the heavy lab door open
const SHUT_DEG = 4;
const FRAME = { x: 8, y: 6, w: W - 16, h: H - 12 };
const CARD = { x: 444, y: 14, w: 222, h: 214 };

const FOCUS_IDS = [
  'hinge',
  'handle',
  'swing-arc',
  'door-bar',
  'spot-rings',
  'push-preview',
  'push-arrow',
  'angle-arc',
  'readout-card',
];

const r2 = (v) => Math.round(v * 100) / 100;

export class DoorPushScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'none';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP2;
  static BEAT_MAPS = {
    0: MAP_SETUP,
    1: MAP_SETUP,
    2: MAP2,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static FOCUS_IDS = FOCUS_IDS;
  static ARIA_LABEL =
    'Top-down classroom door with a left hinge. In the break-it lab, adjust push force, distance from the hinge, and push angle to exceed 10 newton-metres of torque using 15 newtons or less.';

  static CONTROLS = [
    { type: 'slider', id: 'force', label: 'Push force (N)', min: 5, max: 50, step: 1, value: 40, suffix: ' N' },
    { type: 'slider', id: 'd', label: 'Distance (m)', min: 0.10, max: 1.00, step: 0.05, value: 0.15, suffix: ' m' },
    { type: 'slider', id: 'angle', label: 'Angle (\u00b0)', min: 0, max: 180, step: 15, value: 90, suffix: '\u00b0' },
  ];

  static WORLDS = {
    near_hinge:  { label: { en: 'Near hinge' },  params: { d: 0.15, angle: 90, force: 40 } },
    angled_edge: { label: { en: 'Angled edge' }, params: { d: 0.90, angle: 30, force: 20 } },
    sweet_spot:  { label: { en: 'Sweet spot' },  params: { d: 1.00, angle: 90, force: 12 } },
  };

  constructor(container, config) {
    super(container, config);
    // Lab state (Mode C)
    this._force = 40;
    this._d = 0.15;
    this._angle = 90;
    this._openDeg = SHUT_DEG;
    this._shudderDeg = 0;
    this._drag = null; // 'spot' | 'tip' | null
    this._celebratedGoal = false;

    // Hook animation state (Mode A)
    this._pusherWalkU = 1;  // 0 -> 1 stepping forward 36 px
    this._arcSweepU = 1;    // 0 -> 1 dashed arc sweeping out
    this._ringGlideU = 1;   // 0 -> 1 neutral ring gliding hinge -> handle
    this._previewDeg = 90;  // 90 -> 35 -> 90 preview tilt on beat 1

    this._anim = null;
    this._pulseT = FOCUS_PULSE_S;
    this._narrFocus = { narrated: false, on: new Set(), held: new Set(), since: 0 };
  }

  get setupMode() {
    const sm = this.config?.setupMode || this.config?.config?.setupMode || this.host?._data?.simulation?.setupMode;
    if (sm) return sm;
    try {
      const sim = this.container?.getRootNode?.()?.host?._data?.simulation;
      return sim?.setupMode ?? sim?.config?.setupMode ?? null;
    } catch {
      return null;
    }
  }

  get mode() {
    const sm = this.setupMode;
    if (sm === 'hook_open' || sm === 'predict_spots' || sm === 'breakit_lab') return sm;
    if (
      this.hostRole === 'setup'
      || this.config?.role === 'setup'
      || this.config?.config?.role === 'setup'
      || this.stage === S_SETUP
      || this.beatCount === 0
      || this.beatCount >= Number.MAX_SAFE_INTEGER
    ) {
      return 'predict_spots';
    }
    return 'breakit_lab';
  }

  get isLocked() {
    return this.mode !== 'breakit_lab';
  }

  _torque() {
    return Math.max(0, computeTorque(this._force, this._d, this._angle));
  }

  _targetOpenDeg(tau) {
    if (tau < LATCH_TAU - 1e-6) return SHUT_DEG;
    return clamp(24 + (tau - LATCH_TAU) * 1.3, 24, 56);
  }

  _goalMet() {
    return this._force <= 15 && this._torque() >= LATCH_TAU - 1e-6;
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
    this._drag = null;
    this._shudderDeg = 0;
    this._pulseT = FOCUS_PULSE_S;
    const still = reducedMotion();
    const m = this.mode;

    if (m === 'predict_spots') {
      this._openDeg = 8;
      return;
    }

    if (m === 'hook_open') {
      this._openDeg = 6;
      if (stage === S_B0) {
        this._ringGlideU = 0;
        this._previewDeg = 90;
        if (still) {
          this._pusherWalkU = 1;
          this._arcSweepU = 1;
        } else {
          this._pusherWalkU = 0;
          this._arcSweepU = 0;
          const d = dur(0.9);
          this._anim = { kind: 'hook_b0', t: 0, dur: d };
          this.animateFor?.(Math.round((d + 0.3) * 1000));
        }
      } else {
        this._pusherWalkU = 1;
        this._arcSweepU = 1;
        if (still) {
          this._ringGlideU = 1;
          this._previewDeg = 90;
        } else {
          this._ringGlideU = 0;
          this._previewDeg = 90;
          const d = dur(1.2);
          this._anim = { kind: 'hook_b1', t: 0, dur: d };
          this.animateFor?.(Math.round((d + 0.3) * 1000));
        }
      }
      return;
    }

    // Mode C: breakit_lab (s03b)
    this._force = 40;
    this._d = 0.15;
    this._angle = 90;
    this._openDeg = SHUT_DEG;
    this._celebratedGoal = false;
    if (stage === S_B0) {
      if (!still) {
        const d = dur(0.8);
        this._anim = { kind: 'shudder', t: 0, dur: d, fromDeg: SHUT_DEG, toDeg: SHUT_DEG };
        this.animateFor?.(Math.round((d + 0.3) * 1000));
      }
    } else {
      this._pulseT = still ? FOCUS_PULSE_S : 0;
      if (!still) this.animateFor?.(900);
    }
    this.requestUiUpdate?.();
  }

  _triggerDoorResponse() {
    const tau = this._torque();
    const targetDeg = this._targetOpenDeg(tau);
    const still = reducedMotion();

    if (tau < LATCH_TAU - 1e-6) {
      this._celebratedGoal = false;
      if (still) {
        this._openDeg = SHUT_DEG;
        this._shudderDeg = 0;
        this._anim = null;
      } else {
        const closing = this._openDeg > SHUT_DEG + 1;
        const d = dur(closing ? 0.65 : 0.8);
        this._anim = { kind: 'shudder', t: 0, dur: d, fromDeg: this._openDeg, toDeg: SHUT_DEG };
        this.animateFor?.(Math.round((d + 0.3) * 1000));
      }
      return;
    }

    if (still) {
      this._openDeg = targetDeg;
      this._shudderDeg = 0;
      this._anim = null;
    } else {
      const d = dur(0.9);
      this._anim = { kind: 'swing', t: 0, dur: d, fromDeg: this._openDeg, toDeg: targetDeg };
      this.animateFor?.(Math.round((d + 0.3) * 1000));
    }

    if (this._goalMet() && !this._celebratedGoal) {
      this._celebratedGoal = true;
      const rad = -targetDeg * D2R;
      const hx = HINGE_X + Math.cos(rad) * DOOR_L * 0.88;
      const hy = HINGE_Y + Math.sin(rad) * DOOR_L * 0.88;
      this.celebrate(hx, hy, 20);
    } else if (!this._goalMet()) {
      this._celebratedGoal = false;
    }
  }

  applyWorldParams(rest, worldId) {
    if (this.isLocked) return;
    const preset = worldId && DoorPushScene.WORLDS[worldId]?.params;
    const src = rest && Object.keys(rest).length ? rest : preset;
    if (!src) return;
    if (Number.isFinite(Number(src.force))) this._force = clamp(Math.round(Number(src.force)), 5, 50);
    if (Number.isFinite(Number(src.d))) this._d = clamp(Math.round(Number(src.d) * 20) / 20, 0.10, 1.00);
    if (Number.isFinite(Number(src.angle))) this._angle = clamp(Math.round(Number(src.angle) / 15) * 15, 0, 180);
    this._triggerDoorResponse();
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      ...super.worldValues(),
      d: r2(this._d),
      angle: Math.round(this._angle),
      force: Math.round(this._force),
      torque: r2(this._torque()),
    };
  }

  isControlHidden() {
    return this.isLocked;
  }

  getControlValue(id) {
    if (id === 'force') return Math.round(this._force);
    if (id === 'd') return r2(this._d);
    if (id === 'angle') return Math.round(this._angle);
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (this.isLocked || !this._guard(id)) return;
    const num = Number(v);
    if (!Number.isFinite(num)) return;
    if (id === 'force') this._force = clamp(Math.round(num), 5, 50);
    else if (id === 'd') this._d = clamp(Math.round(num * 20) / 20, 0.10, 1.00);
    else if (id === 'angle') this._angle = clamp(Math.round(num / 15) * 15, 0, 180);
    else return;
    this._triggerDoorResponse();
    this.requestUiUpdate?.();
  }

  _labGeom() {
    const ang = -(this._openDeg + this._shudderDeg) * D2R;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const spot = { x: HINGE_X + ca * DOOR_L * this._d, y: HINGE_Y + sa * DOOR_L * this._d };
    const fRad = ang - this._angle * D2R;
    const fLen = clamp(42 + this._force * 1.45, 48, 114);
    const tip = { x: spot.x + Math.cos(fRad) * fLen, y: spot.y + Math.sin(fRad) * fLen };
    return { ang, ca, sa, spot, fRad, fLen, tip };
  }

  pointerDown(p) {
    if (this.isLocked) return;
    const g = this._labGeom();
    if (Math.hypot(p.x - g.tip.x, p.y - g.tip.y) <= 28) {
      this._drag = 'tip';
      this._updateAngleFromPt(p, g.spot, g.ang);
    } else if (Math.hypot(p.x - g.spot.x, p.y - g.spot.y) <= 28 || this._nearDoor(p, g.ca, g.sa)) {
      this._drag = 'spot';
      this._updateDFromPt(p, g.ca, g.sa);
    } else {
      return;
    }
    this._triggerDoorResponse();
    this.requestUiUpdate?.();
  }

  pointerMove(p) {
    if (!this._drag || this.isLocked) return false;
    const g = this._labGeom();
    if (this._drag === 'tip') this._updateAngleFromPt(p, g.spot, g.ang);
    else this._updateDFromPt(p, g.ca, g.sa);
    this._triggerDoorResponse();
    this.requestUiUpdate?.();
    return true;
  }

  pointerUp() {
    if (!this._drag) return;
    this._drag = null;
    this._triggerDoorResponse();
    this.requestUiUpdate?.();
  }

  _nearDoor(p, ca, sa) {
    const wx = p.x - HINGE_X;
    const wy = p.y - HINGE_Y;
    const proj = (wx * ca + wy * sa) / DOOR_L;
    if (proj < 0.04 || proj > 1.04) return false;
    const perp = Math.abs(-wx * sa + wy * ca);
    return perp <= 28;
  }

  _updateDFromPt(p, ca, sa) {
    const proj = ((p.x - HINGE_X) * ca + (p.y - HINGE_Y) * sa) / DOOR_L;
    this._d = clamp(Math.round(proj * 20) / 20, 0.10, 1.00);
  }

  _updateAngleFromPt(p, spot, doorAng) {
    const raw = doorAng - Math.atan2(p.y - spot.y, p.x - spot.x);
    let deg = raw / D2R;
    while (deg < -90) deg += 360;
    while (deg > 270) deg -= 360;
    this._angle = clamp(Math.round(deg / 15) * 15, 0, 180);
  }

  update(dt) {
    if (this._anim) {
      const an = this._anim;
      an.t = Math.min(an.dur, an.t + dt);
      const u = clamp01(an.t / Math.max(0.01, an.dur));
      const e = inOutSine(u);
      if (an.kind === 'hook_b0') {
        this._pusherWalkU = e;
        this._arcSweepU = inOutSine(clamp01((u - 0.15) / 0.85));
      } else if (an.kind === 'hook_b1') {
        this._ringGlideU = inOutSine(clamp01(u / 0.58));
        // Smooth 90 -> 35 -> 90 preview tilt during second half of animation
        const tu = clamp01((u - 0.28) / 0.72);
        this._previewDeg = 90 - 55 * Math.sin(tu * Math.PI);
      } else if (an.kind === 'swing') {
        this._openDeg = lerp(an.fromDeg, an.toDeg, e);
        this._shudderDeg = 0;
      } else if (an.kind === 'shudder') {
        this._openDeg = lerp(an.fromDeg, an.toDeg, clamp01(u / 0.55));
        this._shudderDeg = u >= 1 ? 0 : 1.5 * Math.sin(u * TAU * 2) * (1 - u);
      }
      if (an.t >= an.dur) {
        if (an.kind === 'hook_b0') { this._pusherWalkU = 1; this._arcSweepU = 1; }
        else if (an.kind === 'hook_b1') { this._ringGlideU = 1; this._previewDeg = 90; }
        else if (an.kind === 'swing') { this._openDeg = an.toDeg; this._shudderDeg = 0; }
        else if (an.kind === 'shudder') { this._openDeg = an.toDeg; this._shudderDeg = 0; }
        this._anim = null;
        this.requestUiUpdate?.();
      }
    } else if (this._pulseT < FOCUS_PULSE_S) {
      this._pulseT = Math.min(FOCUS_PULSE_S, this._pulseT + dt);
      if (this._pulseT >= FOCUS_PULSE_S) this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this._anim || this._drag) return true;
    if (this._pulseT < FOCUS_PULSE_S) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  _drawFloorPlan(ctx, c) {
    const day = luma(c.bgDeep) > 0.5;
    // Classroom interior (above wall line HINGE_Y)
    const roomBg = mix(c.bgSurface, c.gold, day ? 0.09 : 0.05);
    ctx.fillStyle = roomBg;
    ctx.fillRect(0, 0, W, HINGE_Y);
    // Corridor floor (below wall line)
    const corrBg = mix(c.bgDeep, c.bgSurface, 0.45);
    ctx.fillStyle = corrBg;
    ctx.fillRect(0, HINGE_Y, W, H - HINGE_Y);

    // Subtle architectural floor tiles in classroom + corridor plank seams
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, day ? 0.13 : 0.16);
    ctx.lineWidth = 2;
    for (let x = 44; x < W; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HINGE_Y); ctx.stroke();
    }
    for (let y = 44; y < HINGE_Y; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    ctx.strokeStyle = alpha(c.stroke, day ? 0.11 : 0.14);
    for (let y = HINGE_Y + 34; y < H; y += 34) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // Doorway threshold strip across opening
    ctx.fillStyle = alpha(darken(roomBg, 0.12), 0.7);
    ctx.fillRect(HINGE_X, HINGE_Y - 6, DOOR_L + 8, 12);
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

  _drawNeutralSpot(ctx, c, x, y, r = 13) {
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = alpha(c.s7, 0.24);
    ctx.fill();
    ctx.strokeStyle = c.s7;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, TAU);
    ctx.fillStyle = c.s7;
    ctx.fill();
    ctx.restore();
  }

  _drawReadoutCard(ctx, c, tau) {
    const { x, y, w, h } = CARD;
    const met = this._goalMet();
    const open = tau >= LATCH_TAU - 1e-6;
    const rim = met ? c.good : (open ? c.s3 : c.stroke);

    ctx.save();
    // Card shadow lip + body
    rr(ctx, x, y + 4, w, h, 14);
    ctx.fillStyle = alpha(darken(c.raised, 0.4), 0.45);
    ctx.fill();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = met ? 3 : 2.5;
    ctx.stroke();

    const ink = inkOn(c, c.raised);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = ink;
    ctx.fillText(`Push: ${Math.round(this._force)} N`, x + 16, y + 32);
    ctx.fillText(`d: ${this._d.toFixed(2)} m`, x + 16, y + 68);
    ctx.fillText(`\u03b8: ${Math.round(this._angle)}\u00b0`, x + 16, y + 104);

    // Divider
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 14, y + 128); ctx.lineTo(x + w - 14, y + 128); ctx.stroke();

    // Torque value + >= 10 N m target
    ctx.font = font(c, 800, 28, true);
    ctx.fillStyle = open ? c.good : c.warning;
    ctx.fillText(`${tau.toFixed(1)} N m`, x + 16, y + 156);

    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('Need \u2265 10 N m', x + 16, y + 190);
    ctx.restore();
  }

  _drawBottomBar(ctx, c, text, bg = null) {
    const barW = 640;
    const barH = 38;
    const x0 = (W - barW) / 2;
    const y0 = 394;
    const fill = bg ?? alpha(c.raised, 0.94);
    ctx.save();
    rr(ctx, x0, y0, barW, barH, 11);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = bg ? darken(bg, 0.42) : alpha(c.stroke, 0.55);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = bg ? inkOn(c, bg) : inkOn(c, c.raised);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, y0 + barH / 2 + 1);
    ctx.restore();
  }

  draw(ctx, c) {
    const m = this.mode;
    this._drawFloorPlan(ctx, c);

    // 1. Mode A: hook_open (s01 — zero dragging, zero numbers, zero torque/pivot terms, parked door)
    if (m === 'hook_open') {
      const ang = -6 * D2R;
      const door = drawTopDownDoor(ctx, c, {
        hingeX: HINGE_X, hingeY: HINGE_Y, width: DOOR_L, thick: DOOR_TH,
        openAngle: ang, showSwingArc: false, showWall: true,
      });

      // Sweeping dashed swing arc into room (Beat 0 animates 0 -> 1; Beat 1 full)
      if (this._arcSweepU > 0.02) {
        const endArc = -Math.PI * 0.42 * this._arcSweepU;
        ctx.save();
        ctx.setLineDash([8, 6]);
        ctx.strokeStyle = alpha(c.s7, 0.72);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(HINGE_X, HINGE_Y, DOOR_L, endArc, 0);
        ctx.stroke();
        ctx.setLineDash([]);
        // Small circular path arrowhead at sweep tip
        const ax = HINGE_X + Math.cos(endArc) * DOOR_L;
        const ay = HINGE_Y + Math.sin(endArc) * DOOR_L;
        ctx.beginPath(); ctx.arc(ax, ay, 5, 0, TAU);
        ctx.fillStyle = c.s7; ctx.fill();
        ctx.restore();
      }

      // Student standing outside door stepping forward 36 px (neutral midpoint so zero hinge-vs-handle spoiler)
      const midPt = door.pushAt(0.55);
      const stepOffset = (1 - this._pusherWalkU) * 36;
      drawDoorPusher(ctx, c, {
        topDown: true,
        pushPoint: { x: midPt.x, y: midPt.y + 12 + stepOffset },
        pushAngle: -Math.PI / 2,
      });

      // Beat 1: neutral ring glides hinge -> handle and settles as 2 equal neutral rings + preview arrow tilt
      const pHinge = door.pushAt(0.16);
      const pHandle = door.pushAt(0.92);
      if (this.stage === S_B1) {
        if (this._ringGlideU < 0.99) {
          const tNow = lerp(0.16, 0.92, this._ringGlideU);
          const gp = door.pushAt(tNow);
          this._drawNeutralSpot(ctx, c, gp.x, gp.y, 15);
        } else {
          this._drawNeutralSpot(ctx, c, pHinge.x, pHinge.y, 13);
          this._drawNeutralSpot(ctx, c, pHandle.x, pHandle.y, 13);
        }
        // Neutral preview arrow tilting 90 -> 35 -> 90 deg at midpoint (door stays parked!)
        const fRad = ang - this._previewDeg * D2R;
        drawArrow(ctx, c, {
          x: midPt.x, y: midPt.y, angle: fRad, length: 78,
          col: c.s7, width: 12, dot: true,
        });
      }

      // Plain part labels ONLY (no numbers, no torque/pivot terms!)
      drawBadgePill(ctx, c, 'Hinge', HINGE_X - 24, HINGE_Y - 48, { bg: c.raised, size: 26, frame: FRAME });
      drawBadgePill(ctx, c, 'Handle', door.handle.x + 76, door.handle.y - 30, { bg: c.raised, size: 26, frame: FRAME });
      drawBadgePill(ctx, c, 'Room', 580, 54, { bg: c.raised, size: 26, frame: FRAME });

      // Focus cues for s01
      if (this._isFocused('hinge')) this._drawFocusRing(ctx, c, HINGE_X - 24, HINGE_Y - 24, 48, 48, 22);
      if (this._isFocused('handle')) this._drawFocusRing(ctx, c, door.handle.x - 26, door.handle.y - 26, 52, 52, 18);
      if (this._isFocused('swing-arc')) this._drawFocusRing(ctx, c, HINGE_X + 40, HINGE_Y - DOOR_L - 8, DOOR_L - 28, DOOR_L, 20);
      if (this._isFocused('door-bar')) this._drawFocusRing(ctx, c, HINGE_X - 8, HINGE_Y - 46, DOOR_L + 20, 66, 16);
      if (this._isFocused('spot-rings')) {
        this._drawFocusRing(ctx, c, pHinge.x - 22, pHinge.y - 22, 44, 44, 22);
        this._drawFocusRing(ctx, c, pHandle.x - 22, pHandle.y - 22, 44, 44, 22);
      }
      if (this._isFocused('push-preview')) {
        this._drawFocusRing(ctx, c, midPt.x - 36, midPt.y - 94, 96, 108, 16);
      }

      this._drawBottomBar(ctx, c, this.stage === S_B0 ? 'Top view of a hinged classroom door' : 'Where you push and which way you aim');
      return;
    }

    // 2. Mode B: predict_spots (s02, locked — two IDENTICAL neutral rings + two EXACT EQUAL arrows!)
    if (m === 'predict_spots') {
      const ang = -8 * D2R;
      const door = drawTopDownDoor(ctx, c, {
        hingeX: HINGE_X, hingeY: HINGE_Y, width: DOOR_L, thick: DOOR_TH,
        openAngle: ang, showSwingArc: true, showWall: true,
      });
      const pNear = door.pushAt(0.16);
      const pFar = door.pushAt(0.92);
      const perpRad = ang - Math.PI / 2;

      // Two identically styled neutral rings
      this._drawNeutralSpot(ctx, c, pNear.x, pNear.y, 13);
      this._drawNeutralSpot(ctx, c, pFar.x, pFar.y, 13);

      // Two EXACT equal-length perpendicular force arrows (same colour, width, length — ZERO accent bias!)
      const a1 = drawArrow(ctx, c, { x: pNear.x, y: pNear.y, angle: perpRad, length: 78, kind: 'force', width: 13 });
      const a2 = drawArrow(ctx, c, { x: pFar.x, y: pFar.y, angle: perpRad, length: 78, kind: 'force', width: 13 });

      drawBadgePill(ctx, c, 'Near hinge', a1.tip.x - 16, a1.tip.y - 34, { bg: c.raised, size: 26, frame: FRAME });
      drawBadgePill(ctx, c, 'Near handle', a2.tip.x + 28, a2.tip.y - 34, { bg: c.raised, size: 26, frame: FRAME });
      drawBadgePill(ctx, c, 'Hinge', HINGE_X - 24, HINGE_Y + 46, { bg: c.raised, size: 26, frame: FRAME });
      drawBadgePill(ctx, c, 'Equal pushes', 554, 54, { bg: c.raised, size: 26, frame: FRAME });

      this._drawBottomBar(ctx, c, 'Same push strength at both spots — predict first');
      return;
    }

    // 3. Mode C: breakit_lab (s03b — interactive lab + WORLDS + breakIt)
    const g = this._labGeom();
    const tau = this._torque();
    const met = this._goalMet();
    const pulseK = this._pulseT < FOCUS_PULSE_S ? indicate(this._pulseT / FOCUS_PULSE_S, 0.14).k : 0;

    const door = drawTopDownDoor(ctx, c, {
      hingeX: HINGE_X, hingeY: HINGE_Y, width: DOOR_L, thick: DOOR_TH,
      openAngle: g.ang, showSwingArc: true, showWall: true,
    });

    // Subtle dashed lever-arm extension from push spot outward so true theta angle is crystal clear
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.7);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(g.spot.x, g.spot.y);
    ctx.lineTo(g.spot.x + g.ca * 54, g.spot.y + g.sa * 54);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // True theta angle arc between outward door axis (g.ang) and force direction (g.fRad)
    const avoidList = [{ x0: CARD.x - 8, y0: CARD.y - 8, w: CARD.w + 16, h: CARD.h + 16 }];
    let arcBox = null;
    if (this._angle >= 1 && this._angle <= 179) {
      const arcRes = drawAngleArc(ctx, c, {
        cx: g.spot.x, cy: g.spot.y, r: 34,
        startAngle: g.ang, endAngle: g.fRad,
        col: c.s7, label: `${Math.round(this._angle)}\u00b0`, labelSize: 26,
        avoid: avoidList, frame: FRAME,
      });
      if (arcRes?.labelBox) { arcBox = arcRes.labelBox; avoidList.push(arcBox); }
    } else if (this._angle >= 179) {
      // Explicit 180 deg semicircle arc (shortest: false so it sweeps the full half-turn)
      const arcRes = drawAngleArc(ctx, c, {
        cx: g.spot.x, cy: g.spot.y, r: 30,
        startAngle: g.ang, endAngle: g.ang - Math.PI, shortest: false,
        col: c.s7, label: '180\u00b0', labelSize: 26,
        avoid: avoidList, frame: FRAME,
      });
      if (arcRes?.labelBox) { arcBox = arcRes.labelBox; avoidList.push(arcBox); }
    } else {
      const lb = drawBadgePill(ctx, c, '0\u00b0', g.spot.x + g.ca * 42, g.spot.y + g.sa * 42 - 28, {
        bg: c.s7, size: 26, avoid: avoidList, frame: FRAME,
      });
      if (lb) { arcBox = lb; avoidList.push(lb); }
    }

    // Applied push force arrow (chunky rimmed)
    const fArr = drawArrow(ctx, c, {
      x: g.spot.x, y: g.spot.y, angle: g.fRad, length: g.fLen,
      kind: 'force', width: 14,
      label: `${Math.round(this._force)} N`, labelAt: 'tip', labelSize: 26,
      avoid: avoidList, frame: FRAME,
    });
    if (fArr?.labelBox) avoidList.push(fArr.labelBox);

    // Interactive drag handles on push spot & arrow tip (Beat 1 shows explicit outer drag affordance rings)
    const ringR = 11 + (this.stage === S_B1 ? pulseK * 5 : 0);
    ctx.save();
    ctx.beginPath(); ctx.arc(g.spot.x, g.spot.y, ringR, 0, TAU);
    ctx.strokeStyle = this.stage === S_B1 ? c.accent : darken(c.gold, 0.35);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath(); ctx.arc(g.tip.x, g.tip.y, 8 + (this.stage === S_B1 ? pulseK * 3 : 0), 0, TAU);
    ctx.strokeStyle = alpha(c.accent, 0.85);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (this.stage === S_B1) {
      // Dashed interactive drag-handle rings + subtle far-edge handle marker for challenge beat
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = alpha(c.accent, 0.78);
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(g.spot.x, g.spot.y, ringR + 7, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(g.tip.x, g.tip.y, 14, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();

    // Hinge label below wall (clear of everything)
    drawBadgePill(ctx, c, 'Hinge', HINGE_X - 20, HINGE_Y + 46, { bg: c.raised, size: 26, frame: FRAME });

    // Compact readout card (top-right)
    this._drawReadoutCard(ctx, c, tau);

    // Goal-achieved green badge or stage status bar
    if (met) {
      drawBadgePill(ctx, c, 'Opened with \u2264 15 N!', 555, 254, {
        bg: c.good, size: 26, frame: FRAME,
      });
    } else if (tau >= LATCH_TAU - 1e-6) {
      drawBadgePill(ctx, c, 'Open (lower push)', 555, 254, {
        bg: c.s3, size: 26, frame: FRAME,
      });
    } else {
      drawBadgePill(ctx, c, 'Shut (< 10 N m)', 555, 254, {
        bg: c.warning, size: 26, frame: FRAME,
      });
    }

    // Focus cues for s03b
    if (this._isFocused('hinge')) this._drawFocusRing(ctx, c, HINGE_X - 24, HINGE_Y - 24, 48, 48, 22);
    if (this._isFocused('door-bar')) this._drawFocusRing(ctx, c, HINGE_X - 8, HINGE_Y - 120, DOOR_L + 24, 140, 16);
    if (this._isFocused('push-arrow')) {
      const minX = Math.min(g.spot.x, g.tip.x) - 18;
      const minY = Math.min(g.spot.y, g.tip.y) - 18;
      this._drawFocusRing(ctx, c, minX, minY, Math.abs(g.tip.x - g.spot.x) + 36, Math.abs(g.tip.y - g.spot.y) + 36, 16);
    }
    if (this._isFocused('angle-arc')) this._drawFocusRing(ctx, c, g.spot.x - 42, g.spot.y - 42, 84, 84, 24);
    if (this._isFocused('readout-card')) this._drawFocusRing(ctx, c, CARD.x - 4, CARD.y - 4, CARD.w + 8, CARD.h + 8, 16);

    const barTxt = met
      ? 'Opened with \u2264 15 N! Far edge at 90\u00b0 maximizes torque.'
      : this.stage === S_B1
        ? 'Goal: open (\u2265 10 N m) using 15 N or less'
        : 'Heavy lab door needs \u2265 10 N m to swing open';
    this._drawBottomBar(ctx, c, barTxt, met ? c.good : null);
  }

  testState() {
    const m = this.mode;
    const tau = m === 'breakit_lab' ? r2(this._torque()) : null;
    return {
      stage: this.stage,
      mode: m,
      setupMode: this.setupMode,
      locked: this.isLocked,
      force: m === 'breakit_lab' ? Math.round(this._force) : null,
      d: m === 'breakit_lab' ? r2(this._d) : null,
      angle: m === 'breakit_lab' ? Math.round(this._angle) : null,
      torque: tau,
      openDeg: Math.round(this._openDeg * 10) / 10,
      goalMet: m === 'breakit_lab' ? this._goalMet() : false,
      focusIds: FOCUS_IDS,
    };
  }
}
