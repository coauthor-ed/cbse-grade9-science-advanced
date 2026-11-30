// TwoStrobeFramesScene.js - L03 s10 closing bridge: one accelerating bus journey strobed from
// two frames. Top panel (From the road): bus accelerates forward while the frictionless trolley
// stays over one road spot, leaving 5 dots (t = 0..4 s) at a single spot on the road strobe
// strip below the wheels. Bottom panel (From inside the bus): the same trolley slides backward
// leaving 5 widening marks (0, -1, -4, -9, -16 m; gaps 1:3:5:7) with nothing pushing it.
// Distinct beats: b0 t=0 pulse, b1 road panel runs (bus veiled), b2 bus panel unveils & runs.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, rr, pill, font, clamp, clamp01, outBack,
  drawBackdrop, drawCard,
} from 'simulations/base/kit/SimLook.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { drawCityBus, drawLabTrolley } from '../shared/FramesVehicles.js';
import { strobeStripSpec, drawStrobeStrip, drawStrobeDots } from '../shared/FramesStrobe.js';

const P1 = { x: 14, y: 10, w: 652, h: 204 }; // Top: From the road
const P2 = { x: 14, y: 224, w: 652, h: 206 }; // Bottom: From inside the bus

// Top panel geometry (road frame)
const ROAD_Y = 156;
const STRIP1_Y = 190;
const BUS_LEN = 236;
const BUS_X0 = 294;
const BUS_TRAVEL_PX = 112; // bus rolls right from 294 -> 406 over t = 0..4 s
const TROLLEY_ROAD_X = 352; // trolley stays strictly over one road spot

// Bottom panel geometry (bus frame, s = -t^2 for t = 0..4 s -> 0, -1, -4, -9, -16 m)
const WALL_X = 32;
const WALL_W = 20;
const FLOOR_Y = 352;
const BUS_SPEC = strobeStripSpec({ from: -16, to: 0, x0: 126, x1: 586, y0: 368 });

const B0_PULSE_S = 0.6;
const RUN_S = 1.4;          // 0.35 s per 1-second strobe tick (t = 0..4 s)
const FOCUS_PULSE_S = 0.6;
const SIM_MAX_T = 4;

const BEAT_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

function haloText(ctx, c, text, x, y, o = {}) {
  const size = Math.max(26, o.size ?? 26);
  ctx.save();
  ctx.font = font(c, o.weight ?? 800, size, true);
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.globalAlpha *= clamp01(o.alpha ?? 1);
  ctx.strokeStyle = alpha(c.bgSurface, 0.94);
  ctx.lineWidth = Math.max(5, size * 0.26);
  ctx.strokeText(String(text), x, y);
  ctx.fillStyle = o.col ?? c.label;
  ctx.fillText(String(text), x, y);
  ctx.restore();
}

export class TwoStrobeFramesScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 440;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static IRIS = false;
  static BEAT_STEP_MAP = BEAT_MAP;
  static FOCUS_IDS = ['road-panel', 'bus-panel', 'road-pile', 'bus-marks', 'no-push-badge'];
  static ARIA_LABEL =
    'Two frames of one accelerating bus journey: from the road the trolley stays over one road spot with five marks at one spot; from inside the bus the same trolley slides backward leaving five widening marks with nothing pushing it.';
  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._run = null; // { mode: 'pulse' | 'road' | 'bus' | 'both', t, durS }
    this._narrFocus = { narrated: false, on: new Set(), held: new Set(), since: 0 };
    this._roadPileBox = null;
    this._busMarksBox = null;
    this._noPushBox = null;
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
    this._run = null;
    if (stage === 0) {
      if (dur(B0_PULSE_S) > 0) {
        this._run = { mode: 'pulse', t: 0, durS: B0_PULSE_S };
        this.animateFor?.(Math.ceil((B0_PULSE_S + 0.25) * 1000));
      }
      return;
    }
    if (stage === 1) {
      if (dur(RUN_S) > 0) {
        this._run = { mode: 'road', t: 0, durS: RUN_S };
        this.animateFor?.(Math.ceil((RUN_S + 0.3) * 1000));
      }
      return;
    }
    if (dur(RUN_S) > 0) {
      this._run = { mode: 'bus', t: 0, durS: RUN_S };
      this.animateFor?.(Math.ceil((RUN_S + 0.3) * 1000));
    }
  }

  _startReplay() {
    if (this._run) return;
    const mode = this.stage === 1 ? 'road' : 'both';
    const d = dur(RUN_S);
    if (d <= 0) return;
    this._run = { mode, t: 0, durS: RUN_S };
    this.animateFor?.(Math.ceil((RUN_S + 0.3) * 1000));
    this.requestUiUpdate?.();
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') this._startReplay();
  }

  isControlDisabled(id) {
    return id === 'replay' && !!this._run;
  }

  pointerDown(p) {
    if (this._run) return; // never overwrite a running animateFor
    const inRect = (r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    if (inRect(P1) || inRect(P2)) this._startReplay();
  }

  update(d) {
    const r = this._run;
    if (!r) return;
    r.t += d;
    if (r.t >= r.durS) {
      this._run = null;
      this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this._run) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  /** Elapsed simulation time (0..4 s) for the top Road panel. */
  _roadSimT() {
    if (this._run) {
      if (this._run.mode === 'road' || this._run.mode === 'both') {
        return clamp01(this._run.t / this._run.durS) * SIM_MAX_T;
      }
      if (this._run.mode === 'bus') return SIM_MAX_T;
      return 0;
    }
    return this.stage >= 1 ? SIM_MAX_T : 0;
  }

  /** Elapsed simulation time (0..4 s) for the bottom Bus panel. */
  _busSimT() {
    if (this._run) {
      if (this._run.mode === 'bus' || this._run.mode === 'both') {
        return clamp01(this._run.t / this._run.durS) * SIM_MAX_T;
      }
      return 0;
    }
    return this.stage >= 2 ? SIM_MAX_T : 0;
  }

  /** Pulse amplitude (0..1) for the t = 0 start dots on beat 0. */
  _startPulse() {
    if (this._run && this._run.mode === 'pulse') {
      return Math.sin(clamp01(this._run.t / this._run.durS) * Math.PI);
    }
    return 0;
  }

  _isFocused(id) {
    return this._narrFocus.narrated && this._narrFocus.on.has(id);
  }

  _drawFocusOutline(ctx, c, x, y, w, h, radius = 12) {
    const u = clamp01((this.clock - this._narrFocus.since) / FOCUS_PULSE_S);
    const ind = indicate(u, 0.08);
    const pad = 4 + ind.k * 3;
    ctx.save();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, radius + 3);
    ctx.strokeStyle = alpha(c.accent, 0.35 + 0.3 * ind.k);
    ctx.lineWidth = 4;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, radius + 3);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx, c) {
    // Quiet outdoor sky backdrop (ZERO spotlight circle!)
    drawBackdrop(ctx, c, 'sky', { k: 0.5 });

    const roadActive = this.stage === 1 || (this._run && this._run.mode === 'both');
    const busActive = this.stage === 2 || (this._run && this._run.mode === 'both');
    const busVeiled = this.stage === 1 && !(this._run && this._run.mode === 'both');

    this._drawRoadPanel(ctx, c, roadActive);
    this._drawBusPanel(ctx, c, busActive, busVeiled);

    // Focus cue outlines for all 5 data-narr targets
    if (this._isFocused('road-panel')) this._drawFocusOutline(ctx, c, P1.x, P1.y, P1.w, P1.h, 12);
    if (this._isFocused('bus-panel')) this._drawFocusOutline(ctx, c, P2.x, P2.y, P2.w, P2.h, 12);
    if (this._isFocused('road-pile') && this._roadPileBox) {
      const b = this._roadPileBox;
      this._drawFocusOutline(ctx, c, b.x, b.y, b.w, b.h, 10);
    }
    if (this._isFocused('bus-marks') && this._busMarksBox) {
      const b = this._busMarksBox;
      this._drawFocusOutline(ctx, c, b.x, b.y, b.w, b.h, 10);
    }
    if (this._isFocused('no-push-badge') && this._noPushBox) {
      const b = this._noPushBox;
      this._drawFocusOutline(ctx, c, b.x0, b.y0, b.w, b.h, 10);
    }
  }

  _drawPanelFrame(ctx, c, rect, active) {
    drawCard(ctx, c, rect.x, rect.y, rect.w, rect.h, 1);
    if (active) {
      ctx.save();
      rr(ctx, rect.x + 1.5, rect.y + 1.5, rect.w - 3, rect.h - 3, 10);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawRoadPanel(ctx, c, active) {
    this._drawPanelFrame(ctx, c, P1, active);

    const simT = this._roadSimT();
    const frac = simT / SIM_MAX_T;
    const count = Math.floor(simT + 1e-6) + 1; // 1..5 dots (t = 0..4 s)
    const busX = BUS_X0 + BUS_TRAVEL_PX * frac * frac;
    const pulse = this._startPulse();

    ctx.save();
    rr(ctx, P1.x + 2, P1.y + 2, P1.w - 4, P1.h - 4, 9);
    ctx.clip();

    // Subtle outdoor asphalt strip under bus wheels
    const roadBase = mix(c.bgDeep, c.label, 0.22);
    ctx.fillStyle = roadBase;
    ctx.fillRect(P1.x, ROAD_Y - 12, P1.w, 24);
    ctx.fillStyle = alpha(c.gold, 0.85);
    for (let x = P1.x + 18; x < P1.x + P1.w - 24; x += 48) {
      rr(ctx, x, ROAD_Y - 2, 24, 4, 2);
      ctx.fill();
    }

    // Shared cast City Bus (cutaway) rolling smoothly right
    const bus = drawCityBus(ctx, c, {
      x: busX,
      y: ROAD_Y,
      length: BUS_LEN,
      tone: 6,
      inside: true,
      roll: busX - BUS_X0,
    });

    // Clean uncluttered cutaway cabin interior behind the trolley (no distracting seats/straps)
    const bayX = busX - BUS_LEN * 0.455;
    const bayW = BUS_LEN * 0.91;
    const floorY = bus.anchors.floor ?? (ROAD_Y - 30);
    const bayH = BUS_LEN * 0.255;
    const bayTop = floorY - bayH;
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.05);
    rr(ctx, bayX, bayTop, bayW, bayH, 6);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Shared cast Lab Trolley holding its fixed road spot (zero wheel roll)
    drawLabTrolley(ctx, c, {
      x: TROLLEY_ROAD_X,
      y: floorY,
      w: 58,
      h: 11,
      tone: 8,
      ballR: 6.5,
      ballTone: 6,
      roll: 0,
      walls: false,
    });

    // Dedicated clean road strobe strip strictly BELOW the bus wheels (never on bus skirt!)
    rr(ctx, P1.x + 14, STRIP1_Y - 17, P1.w - 28, 34, 8);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.06);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Vertical alignment drop line from trolley straight down to the single road spot
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(TROLLEY_ROAD_X, floorY + 2);
    ctx.lineTo(TROLLEY_ROAD_X, STRIP1_Y - 12);
    ctx.stroke();
    ctx.restore();
    // Small downward alignment tick arrow
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    ctx.moveTo(TROLLEY_ROAD_X, STRIP1_Y - 10);
    ctx.lineTo(TROLLEY_ROAD_X - 5, STRIP1_Y - 17);
    ctx.lineTo(TROLLEY_ROAD_X + 5, STRIP1_Y - 17);
    ctx.closePath();
    ctx.fill();

    // All 1..5 concentric strobe marks landing on ONE single road spot
    const spotCol = count > 1 ? c.annot : c.s1;
    if (pulse > 0.02) {
      ctx.beginPath();
      ctx.arc(TROLLEY_ROAD_X, STRIP1_Y, 10 + pulse * 10, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.accent, 0.35 * pulse);
      ctx.fill();
    }
    for (let k = count - 1; k >= 0; k--) {
      const r = 7 + k * 2.2;
      ctx.beginPath();
      ctx.arc(TROLLEY_ROAD_X, STRIP1_Y, r, 0, Math.PI * 2);
      ctx.fillStyle = k === 0 ? c.s1 : alpha(spotCol, 0.25 + 0.16 * (count - k));
      ctx.fill();
      ctx.strokeStyle = darken(spotCol, 0.35);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(TROLLEY_ROAD_X, STRIP1_Y, 6, 0, Math.PI * 2);
    ctx.fillStyle = spotCol;
    ctx.fill();

    this._roadPileBox = { x: TROLLEY_ROAD_X - 24, y: STRIP1_Y - 18, w: 48, h: 36 };

    // Clean badge right of the pile on the dedicated strobe strip
    const spotTxt = count >= 5
      ? '5 marks at one spot'
      : count === 1
        ? 't = 0 s dot'
        : `${count} marks at one spot`;
    haloText(ctx, c, spotTxt, TROLLEY_ROAD_X + 26, STRIP1_Y + 1, {
      size: 26,
      align: 'left',
      col: count >= 5 ? c.annot : c.label,
    });

    ctx.restore();

    // Panel header pill + single crisp stopwatch clock readout (both >= 26 design px!)
    pill(ctx, c, 'From the road', P1.x + 12, P1.y + 24, { bg: c.s4, size: 26, align: 'left' });
    pill(ctx, c, `t = ${Math.floor(simT + 1e-6)} s`, P1.x + P1.w - 12, P1.y + 24, {
      bg: active ? c.s3 : c.raised,
      size: 26,
      align: 'right',
    });
  }

  _drawBusPanel(ctx, c, active, veiled) {
    this._drawPanelFrame(ctx, c, P2, active);

    const simT = this._busSimT();
    const lastIdx = Math.floor(simT + 1e-6); // 0..4
    const trolleyPosM = -(simT * simT);      // 0 -> -16 m (a_rel = -2 m/s²)
    const trolleyX = BUS_SPEC.toPx(trolleyPosM);
    const pulse = this._startPulse();

    ctx.save();
    rr(ctx, P2.x + 2, P2.y + 2, P2.w - 4, P2.h - 4, 9);
    ctx.clip();

    // Quiet enlarged bus interior back wall
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.04);
    ctx.fillRect(WALL_X + WALL_W, P2.y + 48, P2.x + P2.w - (WALL_X + WALL_W) - 12, FLOOR_Y - (P2.y + 48));

    // Chunky rear bulkhead wall on the left
    const wallCol = mix(c.bgSurface, c.label, 0.34);
    rr(ctx, WALL_X, P2.y + 58, WALL_W, FLOOR_Y - (P2.y + 58) + 22, 5);
    ctx.fillStyle = wallCol;
    ctx.fill();
    ctx.strokeStyle = darken(wallCol, 0.4);
    ctx.lineWidth = 3;
    ctx.stroke();

    // Smooth bus-floor deck bar + shared cast bus-floor strobe strip clipped cleanly between walls
    rr(ctx, WALL_X + WALL_W - 2, FLOOR_Y, P2.x + P2.w - (WALL_X + WALL_W) - 10, 18, 5);
    ctx.fillStyle = mix(c.bgSurface, c.label, 0.24);
    ctx.fill();
    ctx.strokeStyle = darken(mix(c.bgSurface, c.label, 0.24), 0.38);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.rect(WALL_X + WALL_W + 6, FLOOR_Y, P2.x + P2.w - (WALL_X + WALL_W) - 24, 30);
    ctx.clip();
    drawStrobeStrip(ctx, c, BUS_SPEC, { kind: 'line', ticks: false });
    ctx.restore();

    // Shared cast Lab Trolley sliding backward (still wheels, zero friction)
    drawLabTrolley(ctx, c, {
      x: trolleyX,
      y: FLOOR_Y,
      w: 88,
      h: 15,
      tone: 8,
      ballR: 8,
      ballTone: 6,
      roll: 0,
      walls: false,
    });

    // Build ALL active strobe dots (explicitly includes t = 0, 1, 2, 3, 4 s -> 0, -1, -4, -9, -16 m)
    const dots = [];
    for (let i = 0; i <= lastIdx; i++) {
      const pos = -(i * i);
      const age = simT - i;
      const pop = (i === 0 || simT >= SIM_MAX_T - 1e-4) ? 1 : outBack(clamp01(age / 0.24));
      dots.push({ i, tMark: i, pos, pop });
    }

    if (pulse > 0.02 && !veiled) {
      const p0 = BUS_SPEC.toPt(0, 0);
      ctx.beginPath();
      ctx.arc(p0.x, p0.y, 10 + pulse * 10, 0, Math.PI * 2);
      ctx.fillStyle = alpha(c.accent, 0.35 * pulse);
      ctx.fill();
    }

    // Draw dots via shared cast FramesStrobe.drawStrobeDots (sorted left-to-right, custom crisp 26px labels below)
    const sortedDots = [...dots].sort((a, b) => a.pos - b.pos);
    drawStrobeDots(ctx, c, BUS_SPEC, sortedDots, {
      tone: 'annot',
      r: 8,
      lift: 0,
      labels: false,
    });

    // Crisp non-overlapping 26 px time labels under the dots (nudging 0 s & 1 s cleanly apart)
    const labelOffsetX = { 0: 16, 1: -14, 2: 0, 3: 0, 4: 0 };
    for (const d of dots) {
      const lx = clamp(BUS_SPEC.toPx(d.pos) + (labelOffsetX[d.i] ?? 0), P2.x + 36, P2.x + P2.w - 34);
      haloText(ctx, c, `${d.i} s`, lx, 405, {
        size: 26,
        col: d.i === 0 ? c.s1 : c.label,
      });
    }

    this._busMarksBox = {
      x: BUS_SPEC.toPx(-16) - 24,
      y: 356,
      w: BUS_SPEC.toPx(0) - BUS_SPEC.toPx(-16) + 56,
      h: 64,
    };

    // "Nothing pushing" badge cleanly inside panel on beat 2 (fades in smoothly as trolley slides)
    this._noPushBox = null;
    if (!veiled && simT >= 0.4) {
      const badgeAlpha = clamp01((simT - 0.4) / 0.6);
      this._noPushBox = pill(ctx, c, 'Nothing pushing', 402, P2.y + 78, {
        bg: c.s2,
        size: 26,
        alpha: badgeAlpha,
      });
    }

    // Soft veil over inactive bottom panel during beat 1 (fixes b1 vs b2 DUP-BEAT)
    if (veiled) {
      ctx.fillStyle = alpha(c.bgSurface, 0.72);
      ctx.fillRect(P2.x, P2.y, P2.w, P2.h);
      pill(ctx, c, 'Next: inside the bus', P2.x + P2.w / 2, P2.y + P2.h / 2 + 8, {
        bg: c.raised,
        size: 26,
      });
    }

    ctx.restore();

    // Panel header pill + single crisp clock readout (both >= 26 design px!)
    pill(ctx, c, 'From inside the bus', P2.x + 12, P2.y + 24, {
      bg: veiled ? c.raised : c.s4,
      size: 26,
      align: 'left',
      alpha: veiled ? 0.65 : 1,
    });
    pill(ctx, c, `t = ${lastIdx} s`, P2.x + P2.w - 12, P2.y + 24, {
      bg: active ? c.s3 : c.raised,
      size: 26,
      align: 'right',
      alpha: veiled ? 0.65 : 1,
    });
  }

  testState() {
    const roadCount = Math.floor(this._roadSimT() + 1e-6) + 1;
    const busCount = Math.floor(this._busSimT() + 1e-6) + 1;
    const xs = [0, 1, 2, 3, 4].slice(0, busCount).map((k) => BUS_SPEC.toPx(-(k * k)));
    const gaps = xs.slice(1).map((x, i) => xs[i] - x);
    const backGaps = gaps.length >= 2 && gaps.every((g, i) => i === 0 || g > gaps[i - 1]);
    return {
      stage: this.stage,
      roadMarks: roadCount,
      busMarks: busCount,
      pile: roadCount >= 2,
      backGaps,
      veiled: this.stage === 1 && !(this._run && this._run.mode === 'both'),
    };
  }
}
