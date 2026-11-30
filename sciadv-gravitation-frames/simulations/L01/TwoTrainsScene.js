// TwoTrainsScene.js - Serves L01 s02 (locked train-window setup: neighbouring carriage fills
// glass edge-to-edge and glides smoothly with zero fixed landmarks, arrows, or numbers) AND
// L01 s03 (wide outdoor station platform with fixed pillar at 0 m, Other train parked at 3.0 m,
// Your train gliding 2.0 m -> 6.0 m at 1.6 m/s over 2.5 s, exact pixel-accurate gap brackets,
// and Reference point / Frame of reference highlight). Theme tokens ONLY.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, luma, rr, clamp, clamp01,
  drawBackdrop, outBack,
} from 'simulations/base/kit/SimLook.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import { drawTrainCarriage, drawStationPillar } from '../shared/FramesVehicles.js';
import { drawBadgePill } from '../shared/FramesArrows.js';

const STAGE_W = 680;
const STAGE_H = 445;

// Explain-mode geometry (strict geometric honesty: 0 m at x = 130, 44 px/m)
const X0 = 130;
const PX_PER_M = 44;
const OTHER_M = 3.0;           // Other train nose fixed at 3.0 m (x = 262)
const YOUR_START_M = 2.0;      // Your train nose starts at 2.0 m (x = 218)
const YOUR_END_M = 6.0;        // Your train nose finishes at 6.0 m (x = 394)
const YOUR_SPEED = 1.6;        // m/s -> 4.0 m in 2.5 s
const RUN_S = 2.5;
const SETUP_SLIDE_S = 3.0;     // Bounded smooth window glide in s02 setup
const ENTRY_B0_S = 0.55;       // Beat 0 bracket spring-in
const HIGHLIGHT_B2_S = 0.7;    // Beat 2 pillar -> platform highlight sweep
const FOCUS_PULSE_S = 0.6;

const UPPER_TRACK_Y = 186;
const PLAT_Y = 204;
const PLAT_H = 54;
const LOWER_TRACK_Y = 358;
const CAR_LEN = 264;
const CAR_H = 74;

const S_SETUP = 10;
const SETUP_MAP = [[{ idx: S_SETUP, dwellMs: null }]];
const EXPLAIN_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const isDay = (c) => luma(c.bgDeep) > 0.5;
const easeInOut = (u) => {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
};

function drawGapBracket(ctx, c, xStart, xEnd, y, dir, label, statusText, statusBg, reveal = 1) {
  const r = clamp01(reveal);
  if (r <= 0.02) return null;
  const x1 = xStart + (xEnd - xStart) * r;
  const foot = dir * 10;

  ctx.save();
  ctx.globalAlpha *= r;
  ctx.strokeStyle = c.accent;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(xStart, y + foot);
  ctx.lineTo(xStart, y);
  ctx.lineTo(x1, y);
  ctx.lineTo(x1, y + foot);
  ctx.stroke();
  ctx.restore();

  const midX = (xStart + x1) * 0.5;
  const labelY = y - dir * 24;
  const box = drawBadgePill(ctx, c, label, midX, labelY, {
    bg: c.raised, size: 26, alpha: r,
    frame: { x: 10, y: 8, w: STAGE_W - 20, h: STAGE_H - 16 },
  });

  if (statusText && r > 0.7) {
    const statusX = clamp(x1 + 92, (box ? box.x0 + box.w + 76 : midX + 110), STAGE_W - 88);
    drawBadgePill(ctx, c, statusText, statusX, labelY, {
      bg: statusBg ?? c.s1, size: 26, alpha: r,
      frame: { x: 10, y: 8, w: STAGE_W - 20, h: STAGE_H - 16 },
    });
  }

  return {
    x0: Math.min(xStart, x1) - 8,
    y0: Math.min(y, labelY - 20) - 4,
    w: Math.max(80, Math.abs(x1 - xStart) + 16),
    h: 58,
  };
}

export class TwoTrainsScene extends SimScene {
  static WIDTH = STAGE_W;
  static HEIGHT = STAGE_H;
  static BEAT_STEP_MAP = EXPLAIN_MAP;
  static BEAT_MAPS = {
    0: SETUP_MAP,
    1: SETUP_MAP,
    3: EXPLAIN_MAP,
    [Number.MAX_SAFE_INTEGER]: SETUP_MAP,
  };
  static NOTE_STAGE = -1;
  static IRIS = false;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static FOCUS_IDS = ['pillar', 'other-train', 'your-train', 'your-gap', 'other-gap', 'platform-frame'];
  static CONTROLS = [
    { type: 'button', id: 'run', label: 'Run' },
    { type: 'button', id: 'watch', label: 'Watch again' },
  ];
  static ARIA_LABEL = 'Compare a train-window view with a wide station platform view. With a fixed station pillar at 0 m, the other train stays at 3.0 m while your train glides from 2.0 m to 6.0 m.';

  constructor(container, config) {
    super(container, config);
    this._animT = 0;
    this._runToken = null;     // { kind, total }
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
      || this.config?.setupMode === 'window_slide'
      || this._hostSetupMode() === 'window_slide'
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

  _startAnim(kind, total) {
    const d = dur(total);
    if (d <= 0) {
      this._animT = total;
      this._runToken = null;
      this.mode = '';
      return;
    }
    this._animT = 0;
    this._runToken = { kind, total };
    this.mode = kind === 'setup_slide' ? 'watch' : kind === 'glide' ? 'run' : '';
    this.animateFor?.(Math.round((total + 0.3) * 1000));
    this.requestUiUpdate?.();
  }

  enter(stage) {
    if (this.isSetup) {
      this._startAnim('setup_slide', SETUP_SLIDE_S);
      return;
    }
    if (stage === 0) {
      this._startAnim('b0_in', ENTRY_B0_S);
    } else if (stage === 1) {
      this._startAnim('glide', RUN_S);
    } else {
      this._startAnim('b2_hi', HIGHLIGHT_B2_S);
    }
  }

  update(d) {
    const run = this._runToken;
    if (!run) return;
    this._animT = Math.min(run.total, this._animT + d);
    if (this._animT >= run.total) {
      this._animT = run.total;
      this._runToken = null;
      this.mode = '';
      this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this._runToken) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  isControlHidden(id) {
    if (this.isSetup) return id !== 'watch';
    return id !== 'run';
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'watch' && this.isSetup) {
      this._startAnim('setup_slide', SETUP_SLIDE_S);
    } else if (id === 'run' && !this.isSetup) {
      this._startAnim('glide', RUN_S);
    }
    this.requestUiUpdate?.();
  }

  _isFocused(id) {
    return this._narrFocus.narrated && this._narrFocus.on.has(id);
  }

  _drawFocusRing(ctx, c, x, y, w, h, r = 14) {
    const pulse = 0.65 + 0.35 * Math.sin(Math.min(1, (this.clock - this._narrFocus.since) / FOCUS_PULSE_S) * Math.PI);
    ctx.save();
    rr(ctx, x - 5, y - 5, w + 10, h + 10, r);
    ctx.strokeStyle = alpha(c.accent, 0.38 * pulse);
    ctx.lineWidth = 4;
    ctx.stroke();
    rr(ctx, x - 2, y - 2, w + 4, h + 4, r);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  get _yourPosM() {
    if (this.isSetup) return YOUR_START_M;
    if (this._runToken?.kind === 'glide') {
      return YOUR_START_M + Math.min(YOUR_END_M - YOUR_START_M, this._animT * YOUR_SPEED);
    }
    if (this.stage === 0) return YOUR_START_M;
    return YOUR_END_M;
  }

  // ---- Locked Setup View (s02): Interior window frame looking out at neighbouring carriage ONLY ----
  _drawSetupWindow(ctx, c) {
    const day = isDay(c);
    // Warm interior cabin wall of your own carriage
    const cabinWall = mix(c.bgSurface, c.s8, day ? 0.16 : 0.22);
    const trimCol = mix(c.waste, c.bgDeep, day ? 0.26 : 0.42);
    ctx.fillStyle = cabinWall;
    ctx.fillRect(0, 0, STAGE_W, STAGE_H);

    // Subtle interior wall panelling lines
    ctx.fillStyle = darken(cabinWall, 0.08);
    ctx.fillRect(0, 0, STAGE_W, 34);
    ctx.fillRect(0, STAGE_H - 42, STAGE_W, 42);

    const winX = 48, winY = 42, winW = STAGE_W - 96, winH = STAGE_H - 92, winR = 26;

    // Clipped strictly to the glass pane: neighbouring carriage fills 100% edge-to-edge!
    // ZERO pillar, ZERO platform, ZERO sky, ZERO ground, ZERO track, ZERO arrows/numbers.
    ctx.save();
    rr(ctx, winX, winY, winW, winH, winR);
    ctx.clip();

    // Base fill matches neighbouring carriage body so no edge gap ever leaks sky/ground
    ctx.fillStyle = c.s4;
    ctx.fillRect(winX, winY, winW, winH);

    const slideU = easeInOut(this._animT / SETUP_SLIDE_S);
    const slidePx = -240 * slideU;
    // Two seamless coupled close-up carriages filling the entire window height
    const coachLen = 780;
    const coachH = 420;
    const coachBaseY = winY + winH + 92;
    drawTrainCarriage(ctx, c, {
      x: 360 + slidePx,
      y: coachBaseY,
      length: coachLen,
      height: coachH,
      tone: 4,
      stripeTone: 7,
      windows: 5,
      rail: false,
    });
    drawTrainCarriage(ctx, c, {
      x: 360 + coachLen + 6 + slidePx,
      y: coachBaseY,
      length: coachLen,
      height: coachH,
      tone: 4,
      stripeTone: 7,
      windows: 5,
      rail: false,
    });

    // Subtle glass reflection diagonal sheen
    ctx.fillStyle = alpha(lighten(c.glass, 0.55), day ? 0.14 : 0.1);
    ctx.beginPath();
    ctx.moveTo(winX + 54, winY);
    ctx.lineTo(winX + 128, winY);
    ctx.lineTo(winX + 26, winY + winH);
    ctx.lineTo(winX - 48, winY + winH);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Chunky rubber window gasket & rounded metal bezel (filled evenodd ring so lineWidth stays in kit scale)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(winX - 13, winY - 13, winW + 26, winH + 26, winR + 8);
    ctx.roundRect(winX, winY, winW, winH, winR);
    ctx.fillStyle = darken(trimCol, 0.35);
    ctx.fill('evenodd');
    ctx.restore();
    rr(ctx, winX - 13, winY - 13, winW + 26, winH + 26, winR + 8);
    ctx.strokeStyle = darken(trimCol, 0.5);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    rr(ctx, winX, winY, winW, winH, winR);
    ctx.strokeStyle = lighten(trimCol, 0.2);
    ctx.lineWidth = 3;
    ctx.stroke();

    // Rounded interior window sill & armrest ledge
    rr(ctx, 24, winY + winH + 12, STAGE_W - 48, 22, 9);
    ctx.fillStyle = darken(cabinWall, 0.22);
    ctx.fill();
    ctx.strokeStyle = darken(cabinWall, 0.45);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // ---- Wide Outdoor Station View (s03): Pillar at 0 m, Other 3.0 m, Your 2.0 -> 6.0 m ----
  _drawExplainStation(ctx, c) {
    const day = isDay(c);
    drawBackdrop(ctx, c, 'dots');

    // Quiet outdoor station sky + soft distant canopy edge
    const sky = day ? mix(c.glass, c.bgSurface, 0.72) : mix(c.bgDeep, c.bgSurface, 0.45);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, STAGE_W, PLAT_Y + PLAT_H);
    // Lower gravel/ballast ground behind lower track
    const ballast = mix(c.bgDeep, c.waste, day ? 0.16 : 0.24);
    ctx.fillStyle = ballast;
    ctx.fillRect(0, PLAT_Y + PLAT_H, STAGE_W, STAGE_H - (PLAT_Y + PLAT_H));

    // Upper steel track bed
    ctx.fillStyle = alpha(darken(c.waste, 0.3), 0.35);
    ctx.fillRect(10, UPPER_TRACK_Y - 6, STAGE_W - 20, 14);
    // Lower steel track bed
    ctx.fillRect(10, LOWER_TRACK_Y - 6, STAGE_W - 20, 14);

    // Concrete station platform slab between the two tracks (data-narr="platform-frame")
    const platCol = mix(c.waste, c.bgSurface, day ? 0.36 : 0.24);
    ctx.save();
    rr(ctx, 14, PLAT_Y + 4, STAGE_W - 28, PLAT_H, 10);
    ctx.fillStyle = darken(platCol, 0.4);
    ctx.fill();
    rr(ctx, 14, PLAT_Y, STAGE_W - 28, PLAT_H, 10);
    ctx.fillStyle = platCol;
    ctx.fill();
    // Yellow safety stripes along both platform edges
    ctx.fillStyle = alpha(c.gold, 0.85);
    ctx.fillRect(20, PLAT_Y + 4, STAGE_W - 40, 5);
    ctx.fillRect(20, PLAT_Y + PLAT_H - 9, STAGE_W - 40, 5);
    rr(ctx, 14, PLAT_Y, STAGE_W - 28, PLAT_H, 10);
    ctx.strokeStyle = darken(platCol, 0.44);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    // Beat 2 platform frame-of-reference highlight sweep
    const hiU = this.stage === 2
      ? (this._runToken?.kind === 'b2_hi' ? clamp01(this._animT / HIGHLIGHT_B2_S) : 1)
      : 0;
    if (hiU > 0.35) {
      const platA = clamp01((hiU - 0.35) / 0.65);
      ctx.save();
      ctx.globalAlpha = platA;
      rr(ctx, 10, PLAT_Y - 4, STAGE_W - 20, PLAT_H + 8, 12);
      ctx.strokeStyle = c.s3;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
      drawBadgePill(ctx, c, 'Frame of reference', 456, PLAT_Y + PLAT_H * 0.5, {
        bg: c.s3, size: 26, alpha: platA,
        frame: { x: 10, y: 10, w: STAGE_W - 20, h: STAGE_H - 20 },
      });
    }

    // Vertical dashed 0 m reference line from pillar through both tracks
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = alpha(c.accent, 0.65);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(X0, 76);
    ctx.lineTo(X0, 412);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Other train (upper track, nose parked at 3.0 m -> x = 262; zero overlap with pillar at x = 130!)
    const otherNoseX = X0 + OTHER_M * PX_PER_M;
    const otherCar = drawTrainCarriage(ctx, c, {
      x: otherNoseX + CAR_LEN * 0.5,
      y: UPPER_TRACK_Y,
      length: CAR_LEN,
      height: CAR_H,
      tone: 4,
      stripeTone: 7,
      windows: 4,
      label: 'Other train',
      rail: true,
    });

    // Chunky station pillar bolted on the platform at 0 m (x = 130) — strictly clear of both trains!
    const pillar = drawStationPillar(ctx, c, {
      x: X0,
      y: PLAT_Y + PLAT_H - 10,
      h: 112,
      w: 24,
      sign: '0 m',
    });

    // Beat 0 subtle pulse / Beat 2 Reference point ring on pillar
    if (this.stage === 2 && hiU > 0.05) {
      const pilA = clamp01(hiU / 0.45);
      ctx.save();
      ctx.globalAlpha = pilA;
      rr(ctx, pillar.box.x0 - 5, pillar.box.y0 - 5, pillar.box.w + 10, pillar.box.h + 10, 12);
      ctx.strokeStyle = c.gold;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
      drawBadgePill(ctx, c, 'Reference point', 152, PLAT_Y + PLAT_H * 0.5, {
        bg: c.gold, size: 26, alpha: pilA,
        frame: { x: 10, y: 10, w: STAGE_W - 20, h: STAGE_H - 20 },
      });
    }

    // Your train (lower track, nose slides smoothly 2.0 m -> 6.0 m)
    const yourM = this._yourPosM;
    const yourNoseX = X0 + yourM * PX_PER_M;
    const yourRollM = yourM - YOUR_START_M;
    const yourCar = drawTrainCarriage(ctx, c, {
      x: yourNoseX + CAR_LEN * 0.5,
      y: LOWER_TRACK_Y,
      length: CAR_LEN,
      height: CAR_H,
      tone: 6,
      stripeTone: 2,
      windows: 4,
      roll: yourRollM,
      label: 'Your train',
      rail: true,
    });

    // Exact pixel-accurate gap brackets (spring in on b0, live on b1-b2)
    const b0Reveal = this.stage === 0 && this._runToken?.kind === 'b0_in'
      ? outBack(clamp01(this._animT / ENTRY_B0_S))
      : 1;
    const showStatus = this.stage >= 1 || this._runToken?.kind === 'glide';

    const otherGapBox = drawGapBracket(
      ctx, c, X0, otherNoseX, 66, 1,
      `${OTHER_M.toFixed(1)} m`,
      showStatus ? 'Unchanged' : null,
      c.s3,
      b0Reveal,
    );

    const yourGapBox = drawGapBracket(
      ctx, c, X0, yourNoseX, 384, -1,
      `${yourM.toFixed(1)} m`,
      showStatus ? 'Opening' : null,
      c.s2,
      b0Reveal,
    );

    // Focus cue rings for all 6 registered data-narr IDs
    if (this._isFocused('pillar') && pillar.box) {
      this._drawFocusRing(ctx, c, pillar.box.x0, pillar.box.y0, pillar.box.w, pillar.box.h, 12);
    }
    if (this._isFocused('other-train') && otherCar.box) {
      this._drawFocusRing(ctx, c, otherCar.box.x0, otherCar.box.y0, otherCar.box.w, otherCar.box.h, 14);
    }
    if (this._isFocused('your-train') && yourCar.box) {
      this._drawFocusRing(ctx, c, yourCar.box.x0, yourCar.box.y0, yourCar.box.w, yourCar.box.h, 14);
    }
    if (this._isFocused('other-gap') && otherGapBox) {
      this._drawFocusRing(ctx, c, otherGapBox.x0, otherGapBox.y0, otherGapBox.w, otherGapBox.h, 12);
    }
    if (this._isFocused('your-gap') && yourGapBox) {
      this._drawFocusRing(ctx, c, yourGapBox.x0, yourGapBox.y0, yourGapBox.w, yourGapBox.h, 12);
    }
    if (this._isFocused('platform-frame')) {
      this._drawFocusRing(ctx, c, 14, PLAT_Y, STAGE_W - 28, PLAT_H, 12);
    }
  }

  draw(ctx, c) {
    if (this.isSetup) {
      this._drawSetupWindow(ctx, c);
      return;
    }
    this._drawExplainStation(ctx, c);
  }

  testState() {
    const yourM = Number(this._yourPosM.toFixed(2));
    return {
      stage: this.stage,
      setup: this.isSetup,
      otherGapM: OTHER_M,
      yourGapM: yourM,
      running: !!this._runToken,
    };
  }
}
