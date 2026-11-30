// BusLurchScene.js - Outdoor city bus cutaway with SimFigure standing passenger,
// roof-hung bob, and live protractor. Serves L04 s01 (3 beats) and s02 (locked setup,
// zero force arrows, no road strip, hidden controls).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, luma, inkOn, rr, clamp, clamp01, lerp, font,
  drawBackdrop, drawCard,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import {
  drawCityBus, bobAngle, bobEquilibriumAngle,
} from '../shared/FramesVehicles.js';
import { drawStandingPassenger, lurchAngle } from '../shared/FramesActors.js';
import { drawAngleArc, drawBadgePill } from '../shared/FramesArrows.js';

const D2R = Math.PI / 180;
const TAU = Math.PI * 2;
const ACC_MIN = 1;
const ACC_MAX = 4;
const ACC_DEF = 2;

const SETTLE0_S = 0.45; // Beat 0 subtle entry settle
const RUN_S = 3.6;      // Beat 1 bounded pull-away run
const WINDUP_S = 0.3;   // Replay ease back to upright before pull-away
const RETILT_S = 0.55;  // Smooth slider morph duration
const PULSE2_S = 0.55;  // Beat 2 protractor highlight pulse
const FOCUS_PULSE_S = 0.6;

const ROAD_Y = 436;
const BUS_X = 412;
const BUS_LEN = 496;
const SETUP_BUS_X = 412;
const SETUP_BUS_Y = 446;
const SETUP_BUS_LEN = 516;
const PEND_LEN = 102;
const BOB_R = 14;
const HOOK_FRAC = 0.25;
const DASH_PERIOD = 52;
const PX_PER_M = 46;

const S_SETUP = 99;
const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const MAP_SETUP = [[{ idx: S_SETUP, dwellMs: null }]];

function fmtAcc(a) {
  return Number.isInteger(a) ? `${a}.0` : a.toFixed(1);
}

function drawRoadStrip(ctx, c, y, dashPhase) {
  const base = mix(c.bgDeep, c.label, luma(c.bgDeep) > 0.5 ? 0.28 : 0.18);
  const x0 = 14, w = 652, h = 34;
  ctx.save();
  rr(ctx, x0, y + 4, w, h, 8);
  ctx.fillStyle = darken(base, 0.42);
  ctx.fill();
  rr(ctx, x0, y, w, h, 8);
  ctx.fillStyle = base;
  ctx.fill();
  ctx.fillStyle = alpha(lighten(base, 0.42), 0.72);
  ctx.fillRect(x0 + 6, y + 2, w - 12, 3);

  ctx.save();
  rr(ctx, x0 + 4, y + 4, w - 8, h - 8, 5);
  ctx.clip();
  ctx.fillStyle = alpha(c.gold, 0.9);
  const off = ((dashPhase % DASH_PERIOD) + DASH_PERIOD) % DASH_PERIOD;
  for (let x = x0 - off; x < x0 + w + DASH_PERIOD; x += DASH_PERIOD) {
    rr(ctx, x, y + h * 0.5 - 2.5, 28, 5, 2.5);
    ctx.fill();
  }
  ctx.restore();

  rr(ctx, x0, y, w, h, 8);
  ctx.strokeStyle = darken(base, 0.45);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

export class BusLurchScene extends SimScene {
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = {
    0: MAP_SETUP,
    1: MAP_SETUP,
    3: MAP3,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static FOCUS_IDS = ['passenger', 'bob', 'tilt-angle', 'protractor'];
  static ARIA_LABEL = 'A city bus pulls away along a road; inside the cutaway cabin, a standing passenger leans back and a roof-hung bob swings and settles at a steady backward tilt measured by a protractor.';
  static CONTROLS = [
    { type: 'slider', id: 'acc', label: 'Bus acceleration', min: ACC_MIN, max: ACC_MAX, step: 0.5, value: ACC_DEF, suffix: ' m/s\u00b2' },
    { type: 'button', id: 'run', label: 'Pull away' },
  ];

  constructor(container, config) {
    super(container, config);
    this._acc = ACC_DEF;
    this._dispAcc = ACC_DEF;
    this._accMorph = null;     // { t, dur, from, to }
    this._phase = 'parked';    // 'parked' | 'windup' | 'run' | 'settled'
    this._animT = 0;           // bounded animation timer (s)
    this._windFrom = 0;        // bob rad before replay wind-up
    this._windLeanFrom = 0;    // passenger lean rad before replay wind-up
    this._entryPulseT = 0;     // Beat 0 settle or Beat 2 protractor pulse
    this._narrFocus = { narrated: false, on: new Set(), held: new Set(), since: 0 };
  }

  get setupMount() {
    return this.config?.role === 'setup'
      || this.stage === S_SETUP
      || this.beatCount === 0
      || this.beatCount >= Number.MAX_SAFE_INTEGER;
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
    if (this.setupMount) {
      this._acc = ACC_DEF;
      this._dispAcc = ACC_DEF;
      this._phase = 'settled';
      this._animT = RUN_S;
      this._entryPulseT = PULSE2_S;
      return;
    }
    if (stage === 0) {
      this._phase = 'parked';
      this._animT = 0;
      this._entryPulseT = dur(SETTLE0_S) > 0 ? 0 : SETTLE0_S;
      if (dur(SETTLE0_S) > 0) this.animateFor?.(650);
    } else if (stage === 1) {
      this._phase = dur(RUN_S) > 0 ? 'run' : 'settled';
      this._animT = dur(RUN_S) > 0 ? 0 : RUN_S;
      this._entryPulseT = 0;
      if (dur(RUN_S) > 0) this.animateFor?.(3800);
    } else {
      this._phase = 'settled';
      this._animT = RUN_S;
      this._entryPulseT = dur(PULSE2_S) > 0 ? 0 : PULSE2_S;
      if (dur(PULSE2_S) > 0) this.animateFor?.(750);
    }
  }

  _startPullAway() {
    if (this.setupMount) return;
    if (this._phase === 'run' || this._phase === 'windup') return;
    const { bobRad, leanRad } = this._currentPose();
    const runDur = dur(RUN_S);
    if (runDur <= 0) {
      this._phase = 'settled';
      this._animT = RUN_S;
      return;
    }
    if (Math.abs(bobRad) > 0.015) {
      this._windFrom = bobRad;
      this._windLeanFrom = leanRad;
      this._phase = 'windup';
      this._animT = 0;
      this.animateFor?.(Math.round((WINDUP_S + RUN_S + 0.3) * 1000));
    } else {
      this._phase = 'run';
      this._animT = 0;
      this.animateFor?.(3800);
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

    if (this.setupMount) return;

    if (this._phase === 'windup') {
      this._animT += d;
      if (this._animT >= WINDUP_S) {
        this._phase = 'run';
        this._animT = 0;
        this.animateFor?.(3800);
      }
    } else if (this._phase === 'run') {
      this._animT += d;
      if (this._animT >= RUN_S) {
        this._animT = RUN_S;
        this._phase = 'settled';
      }
    } else if (this.stage === 0 && this._entryPulseT < SETTLE0_S) {
      this._entryPulseT = Math.min(SETTLE0_S, this._entryPulseT + d);
    } else if (this.stage === 2 && this._entryPulseT < PULSE2_S) {
      this._entryPulseT = Math.min(PULSE2_S, this._entryPulseT + d);
    }
  }

  busy() {
    if (this.setupMount) return false;
    if (this._phase === 'windup' || this._phase === 'run') return true;
    if (this._accMorph) return true;
    if (this.stage === 0 && this._entryPulseT < SETTLE0_S) return true;
    if (this.stage === 2 && this._entryPulseT < PULSE2_S) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  _currentPose() {
    const a = this._dispAcc;
    if (this.setupMount) {
      const eq = bobEquilibriumAngle(ACC_DEF);
      return {
        bobRad: eq,
        leanRad: lurchAngle(ACC_DEF, 4.0, { maxTilt: 0.24 }),
        dashPhase: 0,
        rollM: 0,
      };
    }
    if (this._phase === 'parked') {
      const u = clamp01(this._entryPulseT / SETTLE0_S);
      const sway = (1 - u) * Math.cos(u * Math.PI * 1.5) * 0.04;
      return { bobRad: sway, leanRad: 0, dashPhase: 0, rollM: 0 };
    }
    if (this._phase === 'windup') {
      const u = clamp01(this._animT / WINDUP_S);
      const s = u * u * (3 - 2 * u);
      return {
        bobRad: lerp(this._windFrom, 0, s),
        leanRad: lerp(this._windLeanFrom, 0, s),
        dashPhase: 0,
        rollM: 0,
      };
    }
    const t = clamp(this._animT, 0, RUN_S);
    const bobRad = this._phase === 'settled'
      ? bobEquilibriumAngle(a)
      : bobAngle(a, t, { zeta: 0.32, omega: 4.2, settleT: RUN_S });
    const leanRad = this._phase === 'settled'
      ? lurchAngle(a, 4.0, { maxTilt: 0.24 })
      : lurchAngle(a, t, { maxTilt: 0.24, zeta: 0.42, omega: 5.0, settleT: 3.0 });
    // Bounded kinematic distance covered during the 3.6 s run (pure function of t, deterministic rest)
    const distM = 0.5 * a * t * t * 0.65;
    return {
      bobRad,
      leanRad,
      dashPhase: distM * PX_PER_M,
      rollM: distM,
    };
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
    ctx.strokeStyle = alpha(c.accent, 0.32 + 0.3 * ind.k);
    ctx.lineWidth = 10;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx, c) {
    const setup = this.setupMount;
    drawBackdrop(ctx, c, 'plain', { setting: 'sky' });
    const { bobRad, leanRad, dashPhase, rollM } = this._currentPose();
    const deg = Math.round(Math.abs(bobRad) / D2R);

    if (!setup) {
      drawRoadStrip(ctx, c, ROAD_Y, dashPhase);
    }

    const bx = setup ? SETUP_BUS_X : BUS_X;
    const by = setup ? SETUP_BUS_Y : ROAD_Y;
    const bLen = setup ? SETUP_BUS_LEN : BUS_LEN;

    const bus = drawCityBus(ctx, c, {
      x: bx,
      y: by,
      length: bLen,
      inside: true,
      tone: 6,
      seatTone: 1,
      lean: leanRad,
      roll: rollM,
      pendulum: {
        angle: bobRad,
        len: PEND_LEN,
        bobR: BOB_R,
        hookFrac: HOOK_FRAC,
        showVertical: true,
      },
    });

    // SimFigure standing passenger gripping bus strap (zero gap, leans cleanly)
    const passSk = drawStandingPassenger(ctx, c, {
      bus,
      lurchAngle: leanRad,
    });

    // Live angle wedge at roof hook when tilted (Beat 2 adds crisp degree pill clear of bob)
    const hook = bus.anchors.hook;
    const bob = bus.anchors.bob;
    if (hook && Math.abs(bobRad) > 0.025) {
      drawAngleArc(ctx, c, {
        cx: hook.x,
        cy: hook.y,
        r: 44,
        startAngle: Math.PI / 2,
        endAngle: Math.PI / 2 + bobRad,
        col: c.accent,
        label: null,
      });
      if (!setup && this.stage === 2) {
        drawBadgePill(ctx, c, `${deg}\u00b0`, hook.x - 10, bus.y0 - 16, {
          bg: c.accent, size: 26,
        });
      }
    }

    // Protractor card on left (never overlaps bus or passenger; all text >= 26 design px)
    const pulseK = (!setup && this.stage === 2 && this._entryPulseT < PULSE2_S)
      ? indicate(this._entryPulseT / PULSE2_S, 0.14).k
      : 0;
    const proHighlight = !setup && this.stage === 2;
    const proBox = this._drawProtractor(ctx, c, bobRad, deg, pulseK, proHighlight);

    // Top badges (>= 26 design px, zero overlap)
    if (setup) {
      drawBadgePill(ctx, c, 'Inside the bus', 132, 42, { bg: c.raised, size: 26 });
      drawBadgePill(ctx, c, `a = ${fmtAcc(ACC_DEF)} m/s\u00b2`, 544, 42, { bg: c.s1, size: 26 });
    } else {
      const status = this._phase === 'run' || this._phase === 'windup'
        ? 'Pulling away'
        : this.stage === 2 && this._phase === 'settled'
          ? 'Still, yet tilted'
          : this._phase === 'settled'
            ? 'Speeding up evenly'
            : 'Parked at stop';
      drawBadgePill(ctx, c, status, 148, 42, {
        bg: this.stage === 2 ? c.accent : this._phase === 'settled' ? c.s3 : c.raised,
        size: 26,
      });
      this._drawAccGauge(ctx, c, this._dispAcc);
    }

    // Focus cue highlights when Focus reading is active
    if (this._isFocused('passenger') && bus.anchors.standing) {
      const sx = bus.anchors.standing.x, sy = bus.anchors.standing.y;
      const fh = bus.anchors.figureHeight || 96;
      this._drawFocusRing(ctx, c, sx - 42, sy - fh - 16, 84, fh + 22, 16);
    }
    if (this._isFocused('bob') && bob) {
      this._drawFocusRing(ctx, c, bob.x - 28, bob.y - 28, 56, 56, 28);
    }
    if (this._isFocused('tilt-angle') && hook) {
      this._drawFocusRing(ctx, c, hook.x - 56, hook.y - 8, 72, 76, 14);
    }
    if (this._isFocused('protractor')) {
      this._drawFocusRing(ctx, c, proBox.x, proBox.y, proBox.w, proBox.h, 14);
    }
    void passSk;
  }

  _drawAccGauge(ctx, c, a) {
    const x = 426, y = 16, w = 238, h = 64;
    ctx.save();
    drawCard(ctx, c, x, y, w, h);
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`a = ${fmtAcc(a)} m/s\u00b2`, x + w / 2, y + 23);
    const barX = x + 16, barY = y + 42, barW = w - 32, barH = 12;
    rr(ctx, barX, barY, barW, barH, 6);
    ctx.fillStyle = mix(c.bgDeep, c.label, 0.16);
    ctx.fill();
    const frac = clamp01(a / ACC_MAX);
    rr(ctx, barX, barY, Math.max(14, barW * frac), barH, 6);
    ctx.fillStyle = c.s1;
    ctx.fill();
    rr(ctx, barX, barY, barW, barH, 6);
    ctx.strokeStyle = darken(c.s1, 0.4);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  _drawProtractor(ctx, c, bobRad, deg, pulseK, highlight = false) {
    const x = 16, y = 136, w = 138, h = 232;
    ctx.save();
    if (highlight || pulseK > 0.01) {
      rr(ctx, x - 4, y - 4, w + 8, h + 8, 18);
      ctx.strokeStyle = alpha(c.accent, highlight ? (0.45 + 0.35 * pulseK) : 0.55 * pulseK);
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    drawCard(ctx, c, x, y, w, h);

    // Header (>= 26 design px)
    ctx.fillStyle = c.label;
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Tilt', x + w / 2, y + 26);

    // Protractor fan (pivot top-right inside card so backward tilt fans left-down cleanly)
    const px = x + w - 26;
    const py = y + 58;
    const rOuter = 94;
    const rInner = 74;

    // Subtle fan background sector 0..30 deg
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.arc(px, py, rOuter, Math.PI / 2, Math.PI / 2 + 30 * D2R);
    ctx.closePath();
    ctx.fillStyle = alpha(c.s1, 0.14);
    ctx.fill();

    // Live tinted wedge from 0 to bobRad
    if (Math.abs(bobRad) > 0.01) {
      const clamped = clamp(bobRad, 0, 32 * D2R);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.arc(px, py, rOuter - 2, Math.PI / 2, Math.PI / 2 + clamped);
      ctx.closePath();
      ctx.fillStyle = alpha(c.accent, 0.34);
      ctx.fill();
    }

    // Outer arc rim
    ctx.beginPath();
    ctx.arc(px, py, rOuter, Math.PI / 2, Math.PI / 2 + 30 * D2R);
    ctx.strokeStyle = alpha(c.label, 0.55);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Vertical 0-line
    ctx.strokeStyle = alpha(c.label, 0.65);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + rOuter);
    ctx.stroke();

    // Ticks every 5 deg (bold at 15 and 30)
    for (let a = 5; a <= 30; a += 5) {
      const sx = -Math.sin(a * D2R);
      const cy = Math.cos(a * D2R);
      const r0 = a % 15 === 0 ? rInner - 6 : rInner + 4;
      ctx.strokeStyle = alpha(c.label, a % 15 === 0 ? 0.72 : 0.45);
      ctx.lineWidth = a % 15 === 0 ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(px + sx * r0, py + cy * r0);
      ctx.lineTo(px + sx * rOuter, py + cy * rOuter);
      ctx.stroke();
    }

    // Live needle
    const nRad = clamp(bobRad, -10 * D2R, 34 * D2R);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - Math.sin(nRad) * (rOuter - 4), py + Math.cos(nRad) * (rOuter - 4));
    ctx.stroke();
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.arc(px, py, 5.5, 0, TAU);
    ctx.fill();

    // Big Fredoka readout pill at bottom of card (32 design px!)
    const pillBg = highlight ? c.accent : pulseK > 0.05 ? mix(c.bgSurface, c.accent, 0.35 * pulseK) : c.raised;
    rr(ctx, x + 16, y + h - 54, w - 32, 42, 10);
    ctx.fillStyle = pillBg;
    ctx.fill();
    ctx.strokeStyle = (highlight || pulseK > 0.05) ? darken(c.accent, 0.35) : darken(pillBg, 0.3);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = inkOn(c, pillBg);
    ctx.font = font(c, 800, 32, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${deg}\u00b0`, x + w / 2, y + h - 32);

    ctx.restore();
    return { x, y, w, h };
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'acc') {
      const next = clamp(Number(v), ACC_MIN, ACC_MAX);
      this._acc = next;
      const morphDur = dur(RETILT_S);
      if (morphDur > 0 && (this._phase === 'settled' || this._phase === 'parked')) {
        this._accMorph = { t: 0, dur: morphDur, from: this._dispAcc, to: next };
        this.animateFor?.(750);
      } else {
        this._dispAcc = next;
      }
    } else if (id === 'run') {
      this._startPullAway();
    }
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (this.setupMount) return true;
    return super.isControlHidden(id);
  }

  isControlDisabled(id) {
    if (this._phase === 'run' || this._phase === 'windup') return true;
    return super.isControlDisabled(id);
  }

  getControlValue(id) {
    return id === 'acc' ? this._acc : super.getControlValue(id);
  }

  testState() {
    const { bobRad } = this._currentPose();
    return {
      stage: this.stage,
      acc: this._acc,
      tilt: Math.round(bobRad / D2R),
      settled: this._phase === 'settled',
      setup: this.setupMount,
      arrowCount: 0,
    };
  }
}
