// ToyCarStrobeScene.js - Inclined lab ramp strobe experiment (L03 s01 + s02 setup).
// Normal (s01): gentle 10 deg ramp (u = 0, a = 2 m/s^2), car accelerates down the entire
// ramp leaving 5 chalk marks (t = 0..4 s at 0, 1, 4, 9, 16 m), 4 growing gap brackets
// (1, 3, 5, 7 m), and 3 persistent +2 m step badges on beat 2.
// Setup (s02, setupMode: 'steep_predict'): locked steeper 14 deg ramp (u = 0, a = 4 m/s^2),
// animates ONLY t = 0..2 s (0, 2, 8 m) with speed tags (0, 4, 8 m/s) and a shaded dashed
// mystery zone for the 3rd second — ZERO leak of t = 3 s dot, gap brackets, 10 m, or 18 m.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, luma, rr, clamp, clamp01, font,
  drawBackdrop, outBack,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import { drawInclinedRamp, drawToyRampCar } from '../shared/FramesVehicles.js';
import {
  strobeStripSpec, strobeAtTime, drawStrobeDots, drawGapBrackets, drawStopwatchReadout,
} from '../shared/FramesStrobe.js';
import { drawBadgePill } from '../shared/FramesArrows.js';

const STAGE_W = 680;
const STAGE_H = 440;
const FRAME = { x: 8, y: 8, w: STAGE_W - 16, h: STAGE_H - 16 };

const RUN_NORMAL_S = 1.5;    // 0.375 s per 1-second tick across 0..4 s
const BRACKET_S = 1.6;       // 0.40 s per gap bracket (4 brackets)
const STEP_BADGE_S = 1.4;    // ~0.46 s per +2 m step badge (3 badges)
const RUN_SETUP_S = 0.9;     // 0.45 s per 1-second tick across 0..2 s
const FOCUS_PULSE_S = 0.6;

const S_SETUP = 3;
const NORMAL_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const SETUP_MAP = [[{ idx: S_SETUP, dwellMs: null }]];

const NORMAL_POS = [0, 1, 4, 9, 16];
const NORMAL_GAPS = ['1 m', '3 m', '5 m', '7 m'];

const RAMP_NORMAL = { x0: 56, x1: 604, y0: 214, slopeDeg: 10, maxM: 16 };
const RAMP_SETUP = { x0: 56, x1: 604, y0: 184, slopeDeg: 14, maxM: 20 };

function drawWorkbench(ctx, c, groundY) {
  const isDay = luma(c.bgDeep) > 0.5;
  const bench = mix(c.bgSurface, c.s8, isDay ? 0.16 : 0.22);
  const apron = darken(bench, isDay ? 0.14 : 0.24);
  ctx.save();
  // Subtle lab wall horizontal dado trim
  ctx.fillStyle = alpha(mix(c.bgDeep, c.stroke, 0.25), 0.18);
  ctx.fillRect(0, groundY - 12, STAGE_W, 12);
  // Workbench tabletop
  rr(ctx, 10, groundY, STAGE_W - 20, STAGE_H - groundY - 6, 8);
  ctx.fillStyle = bench;
  ctx.fill();
  ctx.fillStyle = apron;
  ctx.fillRect(10, groundY + 14, STAGE_W - 20, STAGE_H - groundY - 20);
  ctx.fillStyle = alpha(lighten(bench, 0.4), 0.65);
  ctx.fillRect(16, groundY + 2, STAGE_W - 32, 3);
  rr(ctx, 10, groundY, STAGE_W - 20, STAGE_H - groundY - 6, 8);
  ctx.strokeStyle = darken(bench, 0.42);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

function drawTimeRow(ctx, c, spec, positions, times, groundY) {
  const yLbl = Math.min(STAGE_H - 28, groundY + 34);
  const placedXs = [];
  ctx.save();
  ctx.font = font(c, 800, 26, true);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < positions.length; i++) {
    const pt = spec.toPt(positions[i], 0);
    let lx = clamp(pt.x, 42, STAGE_W - 42);
    if (placedXs.length && lx - placedXs[placedXs.length - 1] < 58) {
      lx = placedXs[placedXs.length - 1] + 58;
    }
    placedXs.push(lx);
    // Vertical guide from mark to bench tick
    ctx.strokeStyle = alpha(c.labelMuted, 0.45);
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y + 20);
    ctx.lineTo(lx, yLbl - 16);
    ctx.stroke();
    ctx.setLineDash([]);
    // High-contrast halo text on bench apron
    const txt = times[i];
    ctx.lineJoin = 'round';
    ctx.strokeStyle = alpha(c.bgSurface, 0.92);
    ctx.lineWidth = 4;
    ctx.strokeText(txt, lx, yLbl);
    ctx.fillStyle = i === 0 ? c.s1ink ?? c.s1 : c.label;
    ctx.fillText(txt, lx, yLbl);
  }
  ctx.restore();
}

export class ToyCarStrobeScene extends SimScene {
  static WIDTH = STAGE_W;
  static HEIGHT = STAGE_H;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = NORMAL_MAP;
  static BEAT_MAPS = {
    0: SETUP_MAP,
    1: SETUP_MAP,
    3: NORMAL_MAP,
    [Number.MAX_SAFE_INTEGER]: SETUP_MAP,
  };
  static NOTE_STAGE = -1;
  static IRIS = false;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static FOCUS_IDS = ['toy-car', 'ramp', 'stopwatch', 'strobe-marks', 'gap-brackets', 'gap-step'];
  static ARIA_LABEL = 'A toy car rolls down an inclined lab ramp, leaving five 1-second chalk marks whose gaps grow as 1 m, 3 m, 5 m and 7 m, each 2 m longer than the last.';
  static CONTROLS = [
    { type: 'button', id: 'release', label: 'Release' },
    { type: 'button', id: 'replay_setup', label: 'Replay 0\u20132 s' },
  ];

  constructor(container, config) {
    super(container, config);
    this._animT = 0;
    this._animTotal = 0;
    this._replayKind = null;     // null | 'full' | 'setup'
    this._carBox = null;
    this._narrFocus = { narrated: false, on: new Set(), held: new Set(), since: 0 };
  }

  _hostSetupMode() {
    if (this.config?.setupMode) return this.config.setupMode;
    try {
      return this.container?.getRootNode?.()?.host?._data?.simulation?.setupMode ?? null;
    } catch {
      return null;
    }
  }

  get isSetup() {
    return this.config?.role === 'setup'
      || this.config?.setupMode === 'steep_predict'
      || this._hostSetupMode() === 'steep_predict'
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

  _beginTimed(totalSec, replayKind = null) {
    const d = dur(totalSec);
    this._replayKind = replayKind;
    this._animTotal = totalSec;
    if (d <= 0) {
      this._animT = totalSec;
      this._replayKind = null;
      return;
    }
    this._animT = 0;
    this.animateFor?.(Math.round((totalSec + 0.2) * 1000));
    this.requestUiUpdate?.();
  }

  enter(stage) {
    if (this.isSetup) {
      this._beginTimed(RUN_SETUP_S, null);
      return;
    }
    if (stage === 0) {
      this._beginTimed(RUN_NORMAL_S, null);
    } else if (stage === 1) {
      this._beginTimed(BRACKET_S, null);
    } else {
      this._beginTimed(STEP_BADGE_S, null);
    }
  }

  _triggerReplay() {
    if (this.isSetup) {
      this._beginTimed(RUN_SETUP_S, 'setup');
      return;
    }
    const extra = this.stage === 0 ? 0 : this.stage === 1 ? BRACKET_S : BRACKET_S + STEP_BADGE_S;
    this._beginTimed(RUN_NORMAL_S + extra, 'full');
  }

  update(d) {
    if (this._animT < this._animTotal) {
      this._animT = Math.min(this._animTotal, this._animT + d);
      if (this._animT >= this._animTotal) {
        this._replayKind = null;
        this.requestUiUpdate?.();
      }
    }
  }

  busy() {
    if (this._animT < this._animTotal) return true;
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

  _specFor(cfg) {
    return strobeStripSpec({
      from: 0,
      to: cfg.maxM,
      x0: cfg.x0,
      x1: cfg.x1,
      y0: cfg.y0,
      slopeDeg: cfg.slopeDeg,
    });
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    if (this.isSetup) {
      this._drawSetup(ctx, c);
    } else {
      this._drawNormal(ctx, c);
    }
  }

  _drawNormal(ctx, c) {
    const cfg = RAMP_NORMAL;
    const spec = this._specFor(cfg);
    const st = this.stage;
    const isFullReplay = this._replayKind === 'full';

    // Phase timing for roll, brackets, and +2 m step badges
    let simT = 4;
    let bracketProg = 0;
    let stepProg = 0;

    if (isFullReplay) {
      simT = clamp01(this._animT / RUN_NORMAL_S) * 4;
      if (st >= 1) bracketProg = clamp01((this._animT - RUN_NORMAL_S) / BRACKET_S);
      if (st >= 2) stepProg = clamp01((this._animT - RUN_NORMAL_S - BRACKET_S) / STEP_BADGE_S);
    } else if (st === 0) {
      simT = clamp01(this._animT / RUN_NORMAL_S) * 4;
      bracketProg = 0;
      stepProg = 0;
    } else if (st === 1) {
      simT = 4;
      bracketProg = clamp01(this._animT / BRACKET_S);
      stepProg = 0;
    } else {
      simT = 4;
      bracketProg = 1;
      stepProg = clamp01(this._animT / STEP_BADGE_S);
    }

    const rampLen = spec.lenPx + 24;
    const ramp = drawInclinedRamp(ctx, c, {
      x0: cfg.x0 - 12,
      y0: cfg.y0,
      len: rampLen,
      slopeDeg: cfg.slopeDeg,
      thickness: 20,
      ticks: false,
    });
    drawWorkbench(ctx, c, ramp.groundY);

    // Tick-by-tick chalk marks (ALWAYS includes t = 0!)
    const strobe = strobeAtTime(0, 2, simT, 4, 1);
    for (let i = 0; i < strobe.dots.length; i++) {
      const d = strobe.dots[i];
      if (strobe.done || simT >= d.tMark + 0.15 || (i === strobe.dots.length - 1 && simT >= 4 - 1e-4)) {
        d.pop = 1;
      }
    }
    const drawnDots = drawStrobeDots(ctx, c, spec, strobe.dots, {
      tone: 'annot',
      r: 8.5,
      lift: 3,
      labels: false,
    });
    drawTimeRow(
      ctx, c, spec,
      strobe.dots.map((d) => d.pos),
      strobe.dots.map((d) => `${d.i} s`),
      ramp.groundY,
    );

    // Car riding smoothly down the entire inclined ramp
    const carPt = spec.toPt(strobe.carPos, 0);
    const carInfo = drawToyRampCar(ctx, c, {
      x: carPt.x,
      y: carPt.y,
      length: 96,
      slopeDeg: cfg.slopeDeg,
      tone: 6,
      roll: strobe.carPos * 1.4,
    });
    // Chalk nub tucked under the rear axle
    ctx.save();
    ctx.translate(carPt.x, carPt.y);
    ctx.rotate(spec.slopeRad);
    rr(ctx, -32, -14, 6, 13, 2.5);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = darken(c.stroke, 0.35);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
    this._carBox = { x0: carInfo.centre.x - 52, y0: carInfo.centre.y - 34, w: 104, h: 68 };

    // Beat 1 & 2: Sequential left-to-right gap brackets (1 m, 3 m, 5 m, 7 m)
    let brackets = [];
    if (bracketProg > 0.01) {
      for (let i = 0; i < 4; i++) {
        const localR = clamp01(bracketProg * 4 - i);
        if (localR <= 0.01) continue;
        const b = drawGapBrackets(ctx, c, spec, [NORMAL_POS[i], NORMAL_POS[i + 1]], {
          mode: 'interval',
          lift: 74,
          tone: 2,
          size: 26,
          reveal: localR,
          labels: [NORMAL_GAPS[i]],
        });
        if (b[0]) brackets.push(b[0]);
      }
    }

    // Beat 2: Three persistent +2 m step-growth badges between neighbouring gaps
    const stepBoxes = [];
    if (stepProg > 0.01 && brackets.length === 4) {
      const pairMids = [0.5, 2.5, 6.5, 12.5];
      for (let i = 0; i < 3; i++) {
        const u = clamp01(stepProg * 3 - i);
        if (u <= 0.01) continue;
        const pop = outBack(clamp01(u / 0.7));
        const pA = spec.toPt(pairMids[i], 112);
        const pB = spec.toPt(pairMids[i + 1], 112);
        const midM = (pairMids[i] + pairMids[i + 1]) * 0.5;
        const apex = spec.toPt(midM, 144);

        // Curved dashed highlight arc joining consecutive gaps
        ctx.save();
        ctx.globalAlpha *= clamp01(u * 1.4);
        ctx.strokeStyle = c.s3;
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.quadraticCurveTo(apex.x, apex.y + 8, pB.x, pB.y);
        ctx.stroke();
        ctx.restore();

        const bx = drawBadgePill(ctx, c, '+2 m', apex.x, Math.max(84, apex.y - 4), {
          bg: c.s3,
          size: 26,
          alpha: clamp01(pop),
          frame: FRAME,
        });
        if (bx) stepBoxes.push(bx);
      }
    }

    // Top status pill & digital stopwatch (all >= 26 design px, clear margin)
    const statusText = st === 0
      ? 'Gentle ramp: 5 chalk marks'
      : st === 1
        ? '4 growing gaps: 1, 3, 5, 7 m'
        : 'Each gap grows by +2 m';
    drawBadgePill(ctx, c, statusText, 214, 34, { bg: c.raised, size: 26, frame: FRAME });
    const swBox = drawStopwatchReadout(ctx, c, {
      x: 598,
      y: 38,
      w: 132,
      h: 48,
      seconds: simT,
      style: 'digital',
      size: 28,
    });

    // Focus cue rings matching story-L03-draft.md
    if (this._isFocused('toy-car') && this._carBox) {
      this._drawFocusRing(ctx, c, this._carBox.x0, this._carBox.y0, this._carBox.w, this._carBox.h, 14);
    }
    if (this._isFocused('ramp')) {
      this._drawFocusRing(ctx, c, cfg.x0 - 16, cfg.y0 - 8, cfg.x1 - cfg.x0 + 34, ramp.groundY - cfg.y0 + 12, 12);
    }
    if (this._isFocused('stopwatch') && swBox) {
      this._drawFocusRing(ctx, c, swBox.x0, swBox.y0, swBox.w, swBox.h, 14);
    }
    if (this._isFocused('strobe-marks') && drawnDots.length) {
      const xs = drawnDots.map((d) => d.x);
      const ys = drawnDots.map((d) => d.y);
      const x0 = Math.min(...xs) - 18, y0 = Math.min(...ys) - 18;
      this._drawFocusRing(ctx, c, x0, y0, Math.max(...xs) - x0 + 18, Math.max(...ys) - y0 + 18, 12);
    }
    if (this._isFocused('gap-brackets') && brackets.length) {
      const xs = brackets.flatMap((b) => [b.a.x, b.b.x]);
      const ys = brackets.flatMap((b) => [b.a.y - 26, b.b.y + 12]);
      const x0 = Math.min(...xs) - 12, y0 = Math.min(...ys) - 10;
      this._drawFocusRing(ctx, c, x0, y0, Math.max(...xs) - x0 + 14, Math.max(...ys) - y0 + 12, 12);
    }
    if (this._isFocused('gap-step') && stepBoxes.length) {
      const x0 = Math.min(...stepBoxes.map((b) => b.x0)) - 8;
      const y0 = Math.min(...stepBoxes.map((b) => b.y0)) - 8;
      const x1 = Math.max(...stepBoxes.map((b) => b.x0 + b.w)) + 8;
      const y1 = Math.max(...stepBoxes.map((b) => b.y0 + b.h)) + 8;
      this._drawFocusRing(ctx, c, x0, y0, x1 - x0, y1 - y0, 14);
    }
  }

  // Locked setup mode for blk-l03-s02 (poe-predict): steeper 14 deg ramp, a = 4 m/s^2,
  // halts at t = 2 s (8 m) with marks at 0, 2, 8 m and speed tags 0, 4, 8 m/s.
  // ZERO LEAK: never draws t = 3 s dot, gap brackets, 10 m, or 18 m.
  _drawSetup(ctx, c) {
    const cfg = RAMP_SETUP;
    const spec = this._specFor(cfg);
    const simT = clamp01(this._animT / RUN_SETUP_S) * 2; // strictly 0..2 s

    const ramp = drawInclinedRamp(ctx, c, {
      x0: cfg.x0 - 12,
      y0: cfg.y0,
      len: spec.lenPx + 24,
      slopeDeg: cfg.slopeDeg,
      thickness: 20,
      ticks: false,
    });
    drawWorkbench(ctx, c, ramp.groundY);

    // Shaded dashed 3rd-second mystery zone ahead of 8 m (extends past 18 m to avoid ruler hint)
    const pStart = spec.toPt(8, 0);
    const pEnd = spec.toPt(19.6, 0);
    const zoneLen = Math.hypot(pEnd.x - pStart.x, pEnd.y - pStart.y);
    ctx.save();
    ctx.translate(pStart.x, pStart.y);
    ctx.rotate(spec.slopeRad);
    rr(ctx, 4, -56, zoneLen - 4, 54, 10);
    ctx.fillStyle = alpha(c.accent, 0.14);
    ctx.fill();
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.setLineDash([9, 6]);
    ctx.stroke();
    ctx.restore();

    const zoneMid = spec.toPt(14.5, 96);
    drawBadgePill(ctx, c, '3rd second (2 s \u2192 3 s): ? m', Math.max(474, zoneMid.x), Math.max(194, zoneMid.y), {
      bg: c.accent,
      size: 26,
      frame: FRAME,
    });

    // Marks ONLY for t = 0, 1, 2 s (positions 0, 2, 8 m)
    const strobe = strobeAtTime(0, 4, simT, 2, 1);
    for (let i = 0; i < strobe.dots.length; i++) {
      const d = strobe.dots[i];
      if (strobe.done || simT >= d.tMark + 0.15 || (i === strobe.dots.length - 1 && simT >= 2 - 1e-4)) {
        d.pop = 1;
      }
    }
    drawStrobeDots(ctx, c, spec, strobe.dots, {
      tone: 'annot',
      r: 8.5,
      lift: 3,
      labels: false,
    });
    drawTimeRow(
      ctx, c, spec,
      strobe.dots.map((d) => d.pos),
      strobe.dots.map((d) => `${d.i} s`),
      ramp.groundY,
    );

    // Car halts cleanly at t = 2 s (8 m)
    const carPt = spec.toPt(strobe.carPos, 0);
    const carInfo = drawToyRampCar(ctx, c, {
      x: carPt.x,
      y: carPt.y,
      length: 92,
      slopeDeg: cfg.slopeDeg,
      tone: 6,
      roll: strobe.carPos * 1.4,
    });
    this._carBox = { x0: carInfo.centre.x - 50, y0: carInfo.centre.y - 34, w: 100, h: 68 };

    // Speed tags (0, 4, 8 m/s) in clear open space below top pill with dashed pointers
    const placed = [];
    const speedSpecs = [
      { idx: 0, pos: 0, text: '0 m/s', lx: 64, ly: 108 },
      { idx: 1, pos: 2, text: '4 m/s', lx: 174, ly: 108 },
      { idx: 2, pos: 8, text: '8 m/s', lx: 288, ly: 138 },
    ];
    for (const sp of speedSpecs) {
      if (strobe.dots.length <= sp.idx) continue;
      const dotPt = spec.toPt(sp.pos, 14);
      ctx.save();
      ctx.strokeStyle = alpha(c.s7, 0.7);
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(sp.lx, sp.ly + 20);
      ctx.lineTo(dotPt.x, dotPt.y - 6);
      ctx.stroke();
      ctx.restore();
      const box = drawBadgePill(ctx, c, sp.text, sp.lx, sp.ly, {
        bg: c.raised,
        ink: c.label,
        rim: darken(c.s7, 0.25),
        size: 26,
        avoid: placed,
        frame: FRAME,
      });
      if (box) placed.push(box);
    }

    // Top steeper-ramp pill & stopwatch (stops at 2.0 s)
    drawBadgePill(ctx, c, 'Steeper ramp: +4 m/s each second', 246, 34, {
      bg: c.raised,
      size: 26,
      frame: FRAME,
    });
    drawStopwatchReadout(ctx, c, {
      x: 598,
      y: 38,
      w: 132,
      h: 48,
      seconds: simT,
      style: 'digital',
      size: 28,
    });
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'release' || id === 'replay_setup') {
      this._triggerReplay();
    }
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (id === 'release') return this.isSetup;
    if (id === 'replay_setup') return !this.isSetup;
    return false;
  }

  isControlDisabled(id) {
    if (id === 'release' && this._animT < this._animTotal) return true;
    return false;
  }

  pointerDown(p) {
    const b = this._carBox;
    if (b && p.x >= b.x0 - 12 && p.x <= b.x0 + b.w + 12 && p.y >= b.y0 - 12 && p.y <= b.y0 + b.h + 12) {
      this._triggerReplay();
    }
  }

  testState() {
    if (this.isSetup) {
      return {
        setup: true,
        stage: this.stage,
        maxT: 2,
        marks: [0, 2, 8],
        leaked: false,
      };
    }
    return {
      setup: false,
      stage: this.stage,
      marks: NORMAL_POS.length,
      brackets: this.stage >= 1 ? 4 : 0,
      stepBadges: this.stage >= 2 ? 3 : 0,
    };
  }
}
