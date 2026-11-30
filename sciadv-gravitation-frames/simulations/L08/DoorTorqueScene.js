// DoorTorqueScene.js - L08 left-hinge door torque apparatus (D07):
//   - s03 explain (BEAT_MAPS[5] = [S_B0, S_ASK1, S_B1, S_ASK2, S_B2]):
//       4 book p.25 cases (At pivot, Far edge, Halfway, Into hinge 180 deg), F = 20 N, L = 1.0 m.
//       Host slider Push angle (0..180 deg, step 15, default 90) + 4 canvas case chips + WORLDS.
//       S_B0:   quick 0.15 m twitch -> shifts to Far edge (1.0 m, 90 deg), swings wide (55 deg), 20.0 N m.
//       S_ASK1: pulsing ring at hinge (d = 0 m) + 20 N arrow on hinge + spoiler-free badge (bar blank '?').
//       S_B1:   bar label 'Torque', arrow sweeps 90 -> 30 deg, true theta = 30 deg arc + dashed F_perp = 10 N,
//               bar drops 20.0 -> 10.0 N m, door settles half-open (29 deg).
//       S_ASK2: door parked at Far edge, dashed 180 deg guide straight into left hinge + spoiler-free badge
//               (bar blank '?', zero 0 N m leak!).
//       S_B2:   arrow sweeps 30 -> 180 deg inward toward left hinge, theta = 180 deg arc, F_perp -> 0 N,
//               bar drains 10.0 -> 0.0 N m, door eases shut (4 deg), celebrate() once.
//   - q01 whatIf setup (setupMode: 'whatif_along' / role: 'setup' / beatCount 0 or MAX_SAFE_INTEGER):
//       Locked 100 N push straight into 1.0 m far edge toward left hinge (theta = 180 deg),
//       torque bar blank '? N m'. When q01's whatIf calls setWorld('zero_along'), unlocks,
//       animates 0.6 s shudder with F_perp = 0 N highlighted, and reveals '0.0 N m — No turning'.
// Theme tokens ONLY, CONTINUOUS = false, 680x440, >= 26 design px text everywhere.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, alpha, darken, luma, inkOn, font, rr,
  clamp, clamp01, lerp, inOutSine,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { drawTopDownDoor, computeTorque } from '../shared/FramesTorque.js';
import { drawArrow, drawAngleArc, drawBadgePill } from '../shared/FramesArrows.js';

const W = 680;
const H = 440;
const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const FOCUS_PULSE_S = 0.7;

const S_B0 = 0;
const S_ASK1 = 1;
const S_B1 = 2;
const S_ASK2 = 3;
const S_B2 = 4;
const S_WHATIF = 99;

const MAP_SETUP = [[{ idx: S_WHATIF, dwellMs: null }]];
const MAP3 = [
  [{ idx: S_B0, dwellMs: null }],
  [{ idx: S_B1, dwellMs: null }],
  [{ idx: S_B2, dwellMs: null }],
];
const MAP5 = [
  [{ idx: S_B0, dwellMs: null }],
  [{ idx: S_ASK1, dwellMs: null }],
  [{ idx: S_B1, dwellMs: null }],
  [{ idx: S_ASK2, dwellMs: null }],
  [{ idx: S_B2, dwellMs: null }],
];

// Book p.25 4-case order: (a) At hinge, (b) Far edge, (c) Halfway, (d) Into hinge (180 deg)
const CASES = [
  { id: 'at_pivot',   label: 'At hinge',   d: 0.0, angle: 90 },
  { id: 'far_edge',   label: 'Far edge',   d: 1.0, angle: 90 },
  { id: 'halfway',    label: 'Halfway',    d: 0.5, angle: 90 },
  { id: 'into_hinge', label: 'Into hinge', d: 1.0, angle: 180 },
];

const FORCE_S03 = 20;   // N
const FORCE_Q01 = 100;  // N
const MAX_TAU = 20.0;   // N m full bar on s03
const SHUT_DEG = 4;
const WIDE_DEG = 55;

const HINGE_X = 114;
const HINGE_Y = 316;
const DOOR_L = 210;     // 1.0 m = 210 design px
const DOOR_TH = 20;
const CARD = { x: 522, y: 14, w: 146, h: 350 };
const TRACK = { x: 560, y: 100, w: 70, h: 204 };
const FRAME = { x: 8, y: 6, w: W - 16, h: H - 12 };

const FOCUS_IDS = [
  'hinge-pin',
  'case-chips',
  'torque-bar',
  'pivot-tag',
  'angle-arc',
  'f-perp',
];

const r2 = (v) => Math.round(v * 100) / 100;
const caseIndexOf = (id) => Math.max(0, CASES.findIndex((k) => k.id === id));

export class DoorTorqueScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'none';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP5;
  static BEAT_MAPS = {
    0: MAP_SETUP,
    1: MAP_SETUP,
    3: MAP3,
    5: MAP5,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static FOCUS_IDS = FOCUS_IDS;
  static ARIA_LABEL =
    'Top-down left-hinge classroom door with four push cases, a push-angle slider from 0 to 180 degrees, a true theta angle arc, perpendicular force component, and a live torque bar in newton-metres.';

  static CONTROLS = [
    { type: 'slider', id: 'angle', label: 'Push angle (\u00b0)', min: 0, max: 180, step: 15, value: 90, suffix: '\u00b0' },
  ];

  static WORLDS = {
    max_90:     { label: { en: 'Max at 90\u00b0' },   params: { caseId: 'far_edge', angle: 90 } },
    half_30:    { label: { en: 'Half at 30\u00b0' },  params: { caseId: 'far_edge', angle: 30 } },
    zero_along: { label: { en: 'Zero at 180\u00b0' }, params: { caseId: 'into_hinge', angle: 180 } },
  };

  constructor(container, config) {
    super(container, config);
    this._caseIdx = 1;       // Far edge
    this._d = 1.0;           // m (animated smoothly on Beat 0)
    this._angle = 90;        // deg (0..180)
    this._openDeg = WIDE_DEG;
    this._shudderDeg = 0;
    this._anim = null;
    this._pulseT = FOCUS_PULSE_S;
    this._chipBoxes = [];
    this._whatIfRevealed = false;
    this._celebratedZero = false;
    this._userTouched = false;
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

  get isWhatIf() {
    return this.setupMode === 'whatif_along'
      || this.hostRole === 'setup'
      || this.config?.role === 'setup'
      || this.config?.config?.role === 'setup'
      || this.stage === S_WHATIF
      || this.beatCount === 0
      || this.beatCount >= Number.MAX_SAFE_INTEGER;
  }

  _torque(forceN = FORCE_S03) {
    return Math.max(0, computeTorque(forceN, this._d, this._angle));
  }

  _targetOpenDeg(tau) {
    const frac = clamp01(tau / MAX_TAU);
    return SHUT_DEG + (WIDE_DEG - SHUT_DEG) * frac;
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
    this._shudderDeg = 0;
    this._pulseT = FOCUS_PULSE_S;
    this._userTouched = false;
    const still = reducedMotion();

    if (this.isWhatIf) {
      this._caseIdx = 3;
      this._d = 1.0;
      this._angle = 180;
      this._openDeg = SHUT_DEG;
      this._whatIfRevealed = false;
      return;
    }

    if (stage === S_B0) {
      this._caseIdx = 1;
      this._angle = 90;
      if (still) {
        this._d = 1.0;
        this._openDeg = WIDE_DEG;
      } else {
        // Brief 0.15 m near-hinge twitch -> shift to Far edge (1.0 m, 90 deg) -> swing wide (55 deg)
        this._d = 0.15;
        this._openDeg = SHUT_DEG;
        const d = dur(1.2);
        this._anim = { kind: 'b0_intro', t: 0, dur: d };
        this.animateFor?.(Math.round((d + 0.35) * 1000));
      }
      this.requestUiUpdate?.();
      return;
    }

    if (stage === S_ASK1) {
      // Spoiler-free Ask 1 hold: pulsing ring at hinge (d = 0 m) + 20 N arrow on hinge, bar blank '?'
      this._caseIdx = 0;
      this._d = 0.0;
      this._angle = 90;
      this._openDeg = SHUT_DEG;
      this._pulseT = still ? FOCUS_PULSE_S : 0;
      if (!still) this.animateFor?.(900);
      this.requestUiUpdate?.();
      return;
    }

    if (stage === S_B1) {
      // Bar label 'Torque', sweep 90 -> 30 deg at Far edge (1.0 m), 20.0 -> 10.0 N m, door settles 29 deg
      this._caseIdx = 1;
      this._d = 1.0;
      if (still) {
        this._angle = 30;
        this._openDeg = this._targetOpenDeg(10.0);
      } else {
        this._angle = 90;
        this._openDeg = WIDE_DEG;
        const d = dur(1.2);
        this._anim = {
          kind: 'sweep', t: 0, dur: d,
          d0: 1.0, d1: 1.0, a0: 90, a1: 30, o0: WIDE_DEG, o1: this._targetOpenDeg(10.0),
        };
        this.animateFor?.(Math.round((d + 0.35) * 1000));
      }
      this.requestUiUpdate?.();
      return;
    }

    if (stage === S_ASK2) {
      // Spoiler-free Ask 2 hold: 180 deg inward push setup at Far edge with dashed guide into hinge, bar blank '?'
      this._caseIdx = 3;
      this._d = 1.0;
      this._angle = 180;
      this._openDeg = SHUT_DEG + 4;
      this._pulseT = still ? FOCUS_PULSE_S : 0;
      if (!still) this.animateFor?.(900);
      this.requestUiUpdate?.();
      return;
    }

    // S_B2: sweep 30 -> 180 deg inward toward left hinge, bar drains 10.0 -> 0.0 N m, door shuts (4 deg)
    this._caseIdx = 3;
    this._d = 1.0;
    this._celebratedZero = false;
    if (still) {
      this._angle = 180;
      this._openDeg = SHUT_DEG;
    } else {
      this._angle = 30;
      const startOpen = this._targetOpenDeg(10.0);
      this._openDeg = startOpen;
      const d = dur(1.2);
      this._anim = {
        kind: 'b2_zero', t: 0, dur: d,
        d0: 1.0, d1: 1.0, a0: 30, a1: 180, o0: startOpen, o1: SHUT_DEG,
      };
      this.animateFor?.(Math.round((d + 0.35) * 1000));
    }
    this.requestUiUpdate?.();
  }

  _animateTo(targetD, targetAngle, runSec = 0.75) {
    const d1 = clamp(targetD, 0, 1);
    const a1 = clamp(Math.round(targetAngle / 15) * 15, 0, 180);
    const o1 = this._targetOpenDeg(computeTorque(FORCE_S03, d1, a1));
    if (reducedMotion()) {
      this._anim = null;
      this._d = d1;
      this._angle = a1;
      this._openDeg = o1;
      this._shudderDeg = 0;
      return;
    }
    const d = dur(runSec);
    this._anim = {
      kind: 'sweep', t: 0, dur: d,
      d0: this._d, d1, a0: this._angle, a1, o0: this._openDeg, o1,
    };
    this.animateFor?.(Math.round((d + 0.3) * 1000));
  }

  applyWorldParams(rest, worldId) {
    if (!rest && !worldId) return;
    // q01 whatIf reveal when option c calls setWorld('zero_along')
    if (this.isWhatIf) {
      if (worldId === 'zero_along' || rest?.caseId === 'into_hinge') {
        this._whatIfRevealed = true;
        this._caseIdx = 3;
        this._d = 1.0;
        this._angle = 180;
        this._openDeg = SHUT_DEG;
        if (reducedMotion()) {
          this._anim = null;
          this._shudderDeg = 0;
        } else {
          const d = dur(0.6);
          this._anim = { kind: 'whatif_shudder', t: 0, dur: d };
          this.animateFor?.(Math.round((d + 0.3) * 1000));
        }
        this.requestUiUpdate?.();
      }
      return;
    }

    const wDef = worldId && DoorTorqueScene.WORLDS[worldId]?.params;
    const cid = rest?.caseId ?? wDef?.caseId;
    if (cid) this._caseIdx = caseIndexOf(cid);
    const targetD = CASES[this._caseIdx].d;
    const targetAng = Number.isFinite(Number(wDef?.angle)) ? Number(wDef.angle) : this._angle;
    this._animateTo(targetD, targetAng, 0.75);
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      ...super.worldValues(),
      caseId: CASES[this._caseIdx].id,
      d: r2(this._d),
      angle: Math.round(this._angle),
      torque: r2(this._torque(this.isWhatIf ? FORCE_Q01 : FORCE_S03)),
    };
  }

  isControlHidden() {
    return this.isWhatIf;
  }

  getControlValue(id) {
    if (id === 'angle') return Math.round(this._angle / 15) * 15;
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (this.isWhatIf || !this._guard(id)) return;
    if (id === 'angle') {
      const next = clamp(Math.round(Number(v) / 15) * 15, 0, 180);
      if (!Number.isFinite(next)) return;
      this._userTouched = true;
      // Sync chip selection when hitting 180 deg at far edge
      if (this._caseIdx === 1 && next === 180) this._caseIdx = 3;
      else if (this._caseIdx === 3 && next !== 180) this._caseIdx = 1;
      this._anim = null;
      this._angle = next;
      const tau = this._torque(FORCE_S03);
      this._openDeg = this._targetOpenDeg(tau);
      this.animateFor?.(450);
      this.requestUiUpdate?.();
    }
  }

  pointerDown(p) {
    if (this.isWhatIf) return;
    for (let i = 0; i < this._chipBoxes.length; i++) {
      const b = this._chipBoxes[i];
      if (!b) continue;
      if (p.x >= b.x0 - 4 && p.x <= b.x0 + b.w + 4 && p.y >= b.y0 - 4 && p.y <= b.y0 + b.h + 4) {
        this._caseIdx = i;
        this._userTouched = true;
        this._animateTo(CASES[i].d, CASES[i].angle, 0.7);
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  update(dt) {
    if (this._anim) {
      const an = this._anim;
      an.t = Math.min(an.dur, an.t + dt);
      const u = clamp01(an.t / Math.max(0.01, an.dur));
      if (an.kind === 'b0_intro') {
        if (u < 0.30) {
          // Brief 0.15 m near-hinge twitch
          const tu = u / 0.30;
          this._d = 0.15;
          this._openDeg = SHUT_DEG + 4.5 * Math.sin(tu * Math.PI);
        } else {
          const su = inOutSine((u - 0.30) / 0.70);
          this._d = lerp(0.15, 1.0, clamp01(su * 1.35));
          this._openDeg = lerp(SHUT_DEG, WIDE_DEG, su);
        }
      } else if (an.kind === 'sweep' || an.kind === 'b2_zero') {
        const e = inOutSine(u);
        this._d = lerp(an.d0, an.d1, e);
        this._angle = lerp(an.a0, an.a1, e);
        this._openDeg = lerp(an.o0, an.o1, e);
      } else if (an.kind === 'whatif_shudder') {
        this._shudderDeg = u >= 1 ? 0 : 1.4 * Math.sin(u * TAU * 2.5) * (1 - u);
      }

      if (an.t >= an.dur) {
        if (an.kind === 'b0_intro') {
          this._d = 1.0;
          this._openDeg = WIDE_DEG;
        } else if (an.kind === 'sweep' || an.kind === 'b2_zero') {
          this._d = an.d1;
          this._angle = an.a1;
          this._openDeg = an.o1;
          if (an.kind === 'b2_zero' && !this._celebratedZero) {
            this._celebratedZero = true;
            this.celebrate(CARD.x + CARD.w / 2, TRACK.y + TRACK.h - 16, 16);
          }
        } else if (an.kind === 'whatif_shudder') {
          this._shudderDeg = 0;
        }
        this._anim = null;
        this.requestUiUpdate?.();
      }
    } else if (this._pulseT < FOCUS_PULSE_S) {
      this._pulseT = Math.min(FOCUS_PULSE_S, this._pulseT + dt);
      if (this._pulseT >= FOCUS_PULSE_S) this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this._anim) return true;
    if (this._pulseT < FOCUS_PULSE_S) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  _drawFloorPlan(ctx, c) {
    const day = luma(c.bgDeep) > 0.5;
    const roomBg = mix(c.bgSurface, c.gold, day ? 0.09 : 0.05);
    ctx.fillStyle = roomBg;
    ctx.fillRect(0, 0, W, HINGE_Y);
    const corrBg = mix(c.bgDeep, c.bgSurface, 0.45);
    ctx.fillStyle = corrBg;
    ctx.fillRect(0, HINGE_Y, W, H - HINGE_Y);

    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, day ? 0.13 : 0.16);
    ctx.lineWidth = 2;
    for (let x = 44; x < W; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HINGE_Y); ctx.stroke();
    }
    for (let y = 52; y < HINGE_Y; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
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

  _drawCaseChips(ctx, c) {
    this._chipBoxes = [];
    const chipH = 38;
    const y0 = 12;
    let curX = 10;
    const gap = 6;

    ctx.save();
    ctx.font = font(c, 700, 26, false);
    for (let i = 0; i < CASES.length; i++) {
      const k = CASES[i];
      const active = i === this._caseIdx;
      const tw = ctx.measureText(k.label).width;
      const w = Math.ceil(tw + 14);
      const bg = active ? c.accent : c.raised;
      const rim = active ? darken(c.accent, 0.42) : darken(c.raised, 0.35);

      rr(ctx, curX, y0 + 3, w, chipH, 10);
      ctx.fillStyle = darken(bg, 0.44);
      ctx.fill();
      rr(ctx, curX, y0, w, chipH, 10);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = inkOn(c, bg);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(k.label, curX + w / 2, y0 + chipH / 2 + 1);

      this._chipBoxes.push({ x0: curX, y0, w, h: chipH });
      curX += w + gap;
    }
    ctx.restore();
  }

  _drawBarCard(ctx, c, { blank, tau, labelTop }) {
    const { x, y, w, h } = CARD;
    const cx = x + w / 2;

    ctx.save();
    rr(ctx, x, y + 4, w, h, 14);
    ctx.fillStyle = alpha(darken(c.raised, 0.4), 0.45);
    ctx.fill();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = blank ? c.accent : c.stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Header title + unit (>= 26 design px)
    const ink = inkOn(c, c.raised);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = ink;
    ctx.fillText(labelTop, cx, y + 28);
    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('(N m)', cx, y + 60);

    // Bar track
    rr(ctx, TRACK.x, TRACK.y, TRACK.w, TRACK.h, 10);
    ctx.fillStyle = c.track;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();

    if (blank) {
      // Spoiler-free dashed '?' inside track (ZERO 0 N m leak!)
      ctx.setLineDash([6, 5]);
      rr(ctx, TRACK.x + 10, TRACK.y + 68, TRACK.w - 20, 68, 10);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = font(c, 800, 34, true);
      ctx.fillStyle = ink;
      ctx.fillText('?', cx, TRACK.y + 103);
      ctx.font = font(c, 800, 26, true);
      ctx.fillText('? N m', cx, y + h - 24);
    } else {
      const frac = clamp01(tau / MAX_TAU);
      const fillH = Math.round((TRACK.h - 10) * frac);
      if (fillH > 2) {
        const barCol = frac > 0.7 ? c.good : (frac > 0.25 ? c.accent : c.warning);
        rr(ctx, TRACK.x + 5, TRACK.y + TRACK.h - 5 - fillH, TRACK.w - 10, fillH, 7);
        ctx.fillStyle = barCol;
        ctx.fill();
      }
      // Halfway dashed tick (10 N m)
      const halfY = TRACK.y + TRACK.h / 2;
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = alpha(c.label, 0.5);
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(TRACK.x + 6, halfY); ctx.lineTo(TRACK.x + TRACK.w - 6, halfY); ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = font(c, 800, 26, true);
      ctx.fillStyle = tau < 0.05 ? c.warning : ink;
      ctx.fillText(`${tau.toFixed(1)} N m`, cx, y + h - 24);
    }
    ctx.restore();
  }

  _drawBottomBar(ctx, c, text, bg = null) {
    const barW = 656;
    const barH = 40;
    const x0 = (W - barW) / 2;
    const y0 = 392;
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
    this._drawFloorPlan(ctx, c);

    const whatIf = this.isWhatIf;
    const ask1 = !whatIf && this.stage === S_ASK1;
    const ask2 = !whatIf && this.stage === S_ASK2;
    const blankBar = ask1 || ask2 || (whatIf && !this._whatIfRevealed);
    const forceN = whatIf ? FORCE_Q01 : FORCE_S03;
    const tau = this._torque(forceN);
    const pulseK = this._pulseT < FOCUS_PULSE_S ? indicate(this._pulseT / FOCUS_PULSE_S, 0.14).k : 0;

    // 1. Top interactive case chips on s03 (hidden on locked q01 whatIf)
    if (!whatIf) {
      this._drawCaseChips(ctx, c);
      if (this._isFocused('case-chips') && this._chipBoxes.length) {
        const first = this._chipBoxes[0];
        const last = this._chipBoxes[this._chipBoxes.length - 1];
        this._drawFocusRing(ctx, c, first.x0 - 3, first.y0 - 3, (last.x0 + last.w - first.x0) + 6, first.h + 6, 12);
      }
    }

    // 2. Left-hinge top-down classroom door
    const ang = -(this._openDeg + this._shudderDeg) * D2R;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const door = drawTopDownDoor(ctx, c, {
      hingeX: HINGE_X, hingeY: HINGE_Y, width: DOOR_L, thick: DOOR_TH,
      openAngle: ang, showSwingArc: true, showWall: true,
    });

    // Pivot / Hinge label below left hinge
    const pivLabel = (!whatIf && this.stage < S_B1) ? 'Hinge' : 'Pivot';
    const pivBox = drawBadgePill(ctx, c, pivLabel, HINGE_X - 18, HINGE_Y + 42, {
      bg: c.raised, size: 26, frame: FRAME,
    });

    // Distance tag along door when d > 0
    let dBox = null;
    if (this._d > 0.05) {
      const midD = door.pushAt(this._d * 0.5);
      dBox = drawBadgePill(ctx, c, `d = ${this._d.toFixed(1)} m`, midD.x + 8, midD.y + 34, {
        bg: c.raised, size: 26, frame: FRAME,
      });
    }

    // 3. Push point, force arrow, true theta arc, and dashed F_perp component
    const pt = door.pushAt(this._d);
    const fRad = ang - this._angle * D2R;
    const fLen = whatIf ? 86 : 74;
    const avoidList = [
      { x0: CARD.x - 10, y0: CARD.y - 10, w: CARD.w + 20, h: CARD.h + 20 },
      { x0: 0, y0: 0, w: 518, h: whatIf ? 14 : 68 },
      { x0: 0, y0: 382, w: W, h: 58 },
    ];
    if (pivBox) avoidList.push(pivBox);
    if (dBox) avoidList.push(dBox);

    // Subtle lever-arm extension past push spot so theta angle reads unmistakably
    if (this._d > 0.05) {
      ctx.save();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = alpha(c.labelMuted, 0.72);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x + ca * 52, pt.y + sa * 52);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Ask 1 pulsing focus ring right on the hinge pin
    if (ask1) {
      ctx.save();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(HINGE_X, HINGE_Y, 20 + pulseK * 8, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Ask 2 dashed 180 deg guide line straight along the door into the left hinge
    if (ask2) {
      const gx0 = pt.x;
      const gy0 = pt.y - 18;
      const gx1 = HINGE_X + 24;
      const gy1 = HINGE_Y - 18;
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(gx0, gy0);
      ctx.lineTo(gx1, gy1);
      ctx.stroke();
      ctx.setLineDash([]);
      // Left-pointing chevron head into hinge
      ctx.beginPath();
      ctx.moveTo(gx1 + 14, gy1 - 9);
      ctx.lineTo(gx1, gy1);
      ctx.lineTo(gx1 + 14, gy1 + 9);
      ctx.stroke();
      ctx.restore();
    }

    const safeFrame = { x: 8, y: whatIf ? 14 : 68, w: CARD.x - 18, h: (whatIf ? 368 : 314) };

    // True theta angle arc geometry FIRST (drawn under arrows; pill badges drawn ON TOP after arrows!)
    const showArc = this._d > 0.05 && !ask1;
    let arcMid = ang - (this._angle * 0.5) * D2R;
    let arcLabel = `${Math.round(this._angle)}\u00b0`;
    if (showArc) {
      if (this._angle >= 1 && this._angle <= 179) {
        const arc = drawAngleArc(ctx, c, {
          cx: pt.x, cy: pt.y, r: 32,
          startAngle: ang, endAngle: fRad,
          col: c.s7,
        });
        arcMid = arc.midAngle;
      } else if (this._angle >= 179) {
        const arc = drawAngleArc(ctx, c, {
          cx: pt.x, cy: pt.y, r: 28,
          startAngle: ang, endAngle: ang - Math.PI, shortest: false,
          col: c.s7,
        });
        arcMid = arc.midAngle;
        arcLabel = '180\u00b0';
      } else {
        arcMid = ang - 0.5;
        arcLabel = '0\u00b0';
      }
    }

    // Dashed perpendicular component F sin theta (shown on S_B1, S_B2, and q01 whatIf reveal; never on ask2)
    const sinTh = Math.max(0, Math.sin(this._angle * D2R));
    const fPerpN = forceN * sinTh;
    const showFPerp = (!whatIf && this.stage >= S_B1 && !ask2 && this._d > 0.05)
      || (whatIf && this._whatIfRevealed);
    let fPerpTip = { x: pt.x, y: pt.y - 42 };
    let drewFPerpArrow = false;
    if (showFPerp) {
      const perpRad = ang - Math.PI / 2;
      const perpLen = fLen * sinTh;
      if (perpLen >= 10) {
        const fp = drawArrow(ctx, c, {
          x: pt.x, y: pt.y, angle: perpRad, length: perpLen,
          col: c.s3, dashed: true, glow: false, width: 10, dot: false,
          label: '',
        });
        fPerpTip = fp.tip;
        drewFPerpArrow = true;
        avoidList.push({
          x0: Math.min(pt.x, fp.tip.x) - 10,
          y0: Math.min(pt.y, fp.tip.y) - 10,
          w: Math.abs(fp.tip.x - pt.x) + 20,
          h: Math.abs(fp.tip.y - pt.y) + 20,
        });
      }
    }

    // Main applied force arrow (offset cleanly above door face at 180 deg)
    const arrOrigin = this._angle >= 175
      ? { x: pt.x, y: pt.y - 18 }
      : pt;
    const fArr = drawArrow(ctx, c, {
      x: arrOrigin.x, y: arrOrigin.y, angle: fRad, length: fLen,
      kind: 'force', width: 14,
      label: '',
    });

    // Reserve force arrow body + handle/arc zone so NO pill ever overlaps arrowhead, shaft, handle, or arc!
    avoidList.push({
      x0: Math.min(arrOrigin.x, fArr.tip.x) - 12,
      y0: Math.min(arrOrigin.y, fArr.tip.y) - 12,
      w: Math.abs(fArr.tip.x - arrOrigin.x) + 24,
      h: Math.abs(fArr.tip.y - arrOrigin.y) + 24,
    });
    if (this._d > 0.05) {
      avoidList.push({ x0: pt.x - 36, y0: pt.y - 36, w: 72, h: 72 });
    }

    // Place Force pill, Angle pill, and F sin theta pill with >= 15 px breathing room from top chips & geometry
    if (this._angle >= 175) {
      // 180 deg inward push (S_ASK2, S_B2, q01): pills cleanly offset above arrow & right of arc/handle
      const fBox = drawBadgePill(ctx, c, `${forceN} N`, fArr.tip.x - 6, arrOrigin.y - 54, {
        bg: c.gold, size: 26, avoid: avoidList, frame: safeFrame,
      });
      if (fBox) avoidList.push(fBox);

      if (showArc) {
        const aBox = drawBadgePill(ctx, c, arcLabel, pt.x + 88, pt.y - 48, {
          bg: c.s7, size: 26, avoid: avoidList, frame: safeFrame,
        });
        if (aBox) avoidList.push(aBox);
      }

      if (showFPerp) {
        const fpBox = drawBadgePill(ctx, c, 'F sin \u03b8 = 0 N', 274, whatIf ? 136 : 148, {
          bg: c.warning, size: 26, avoid: avoidList, frame: safeFrame,
        });
        if (fpBox) avoidList.push(fpBox);
      }
    } else if (this._angle <= 45 && this._d > 0.05) {
      // Narrow angle (e.g. 30 deg on S_B1): 30 deg pill cleanly below-right of dashed door extension
      if (showFPerp) {
        const fpText = drewFPerpArrow ? `F sin \u03b8 = ${Math.round(fPerpN)} N` : 'F sin \u03b8 = 0 N';
        const fpBg = drewFPerpArrow ? c.s3 : c.warning;
        const fpBox = drawBadgePill(ctx, c, fpText, Math.min(fPerpTip.x - 48, 186), Math.max(106, fPerpTip.y - 54), {
          bg: fpBg, size: 26, avoid: avoidList, frame: safeFrame,
        });
        if (fpBox) avoidList.push(fpBox);
      }

      const fBox = drawBadgePill(ctx, c, `${forceN} N`, fArr.tip.x + 56, Math.max(98, fArr.tip.y - 22), {
        bg: c.gold, size: 26, avoid: avoidList, frame: safeFrame,
      });
      if (fBox) avoidList.push(fBox);

      if (showArc) {
        const aBox = drawBadgePill(ctx, c, arcLabel, pt.x + 96, pt.y + 8, {
          bg: c.s7, size: 26, avoid: avoidList, frame: safeFrame,
        });
        if (aBox) avoidList.push(aBox);
      }
    } else {
      // Wide / perpendicular angles (e.g. 90 deg on S_B0, S_ASK1, Halfway, or user slider)
      const fAnchorX = this._d <= 0.05 ? fArr.tip.x : Math.max(66, fArr.tip.x - 54);
      const fAnchorY = this._d <= 0.05 ? fArr.tip.y - 34 : Math.max(96, fArr.tip.y + 10);
      const fBox = drawBadgePill(ctx, c, `${forceN} N`, fAnchorX, fAnchorY, {
        bg: c.gold, size: 26, avoid: avoidList, frame: safeFrame,
      });
      if (fBox) avoidList.push(fBox);

      if (showArc) {
        const ax = pt.x + 80;
        const ay = Math.max(96, pt.y - 20);
        const aBox = drawBadgePill(ctx, c, arcLabel, ax, ay, {
          bg: c.s7, size: 26, avoid: avoidList, frame: safeFrame,
        });
        if (aBox) avoidList.push(aBox);
      }

      if (showFPerp) {
        const fpText = drewFPerpArrow ? `F sin \u03b8 = ${Math.round(fPerpN)} N` : 'F sin \u03b8 = 0 N';
        const fpBg = drewFPerpArrow ? c.s3 : c.warning;
        const fpBox = drawBadgePill(ctx, c, fpText, Math.max(120, fPerpTip.x - 14), Math.max(152, fPerpTip.y + 38), {
          bg: fpBg, size: 26, avoid: avoidList, frame: safeFrame,
        });
        if (fpBox) avoidList.push(fpBox);
      }
    }

    // Subtle active-control halo at arrow tip once user drives the slider
    if (this._userTouched && !whatIf) {
      ctx.save();
      ctx.beginPath(); ctx.arc(fArr.tip.x, fArr.tip.y, 11, 0, TAU);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Right-side Torque bar card
    const barTitle = (!whatIf && this.stage < S_B1) ? 'Turning' : 'Torque';
    this._drawBarCard(ctx, c, { blank: blankBar, tau, labelTop: barTitle });

    // 5. Focus cues for s03
    if (!whatIf) {
      if (this._isFocused('hinge-pin')) this._drawFocusRing(ctx, c, HINGE_X - 24, HINGE_Y - 24, 48, 48, 22);
      if (this._isFocused('pivot-tag') && pivBox) {
        this._drawFocusRing(ctx, c, pivBox.x0 - 4, pivBox.y0 - 4, pivBox.w + 8, pivBox.h + 8, 12);
      }
      if (this._isFocused('torque-bar')) {
        this._drawFocusRing(ctx, c, CARD.x - 4, CARD.y - 4, CARD.w + 8, CARD.h + 8, 16);
      }
      if (this._isFocused('angle-arc')) {
        this._drawFocusRing(ctx, c, pt.x - 44, pt.y - 44, 88, 88, 24);
      }
      if (this._isFocused('f-perp')) {
        this._drawFocusRing(ctx, c, Math.min(pt.x, fPerpTip.x) - 24, Math.min(pt.y, fPerpTip.y) - 24, 96, 86, 16);
      }
    }

    // 6. Bottom banner (spoiler-free Ask prompt, q01 WhatIf status, or compact live caption)
    if (whatIf) {
      if (this._whatIfRevealed) {
        this._drawBottomBar(ctx, c, '0.0 N m \u2014 No turning (F sin \u03b8 = 0 N)', c.warning);
      } else {
        this._drawBottomBar(ctx, c, '100 N straight into hinge (\u03b8 = 180\u00b0) \u2014 torque = ?');
      }
    } else if (ask1) {
      this._drawBottomBar(ctx, c, 'Check: push on hinge = ?', c.accent);
    } else if (ask2) {
      this._drawBottomBar(ctx, c, 'Check: push straight into hinge (180\u00b0)?', c.accent);
    } else {
      const cap = `F = ${FORCE_S03} N \u00b7 d = ${this._d.toFixed(1)} m \u00b7 \u03b8 = ${Math.round(this._angle)}\u00b0`;
      this._drawBottomBar(ctx, c, cap);
    }
  }

  testState() {
    const whatIf = this.isWhatIf;
    const forceN = whatIf ? FORCE_Q01 : FORCE_S03;
    const blank = (!whatIf && (this.stage === S_ASK1 || this.stage === S_ASK2))
      || (whatIf && !this._whatIfRevealed);
    return {
      stage: this.stage,
      whatIf,
      whatIfRevealed: this._whatIfRevealed,
      caseId: CASES[this._caseIdx].id,
      d: r2(this._d),
      angle: Math.round(this._angle),
      torque: blank ? '?' : r2(this._torque(forceN)),
      openDeg: Math.round(this._openDeg * 10) / 10,
      focusIds: FOCUS_IDS,
    };
  }
}
