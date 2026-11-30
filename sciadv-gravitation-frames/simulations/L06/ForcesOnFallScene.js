// ForcesOnFallScene.js - L06 s03 sciadv-gravitation-frames (verdict for s02 + proportional
// force arrows in air vs no air, 5-step BEAT_MAPS for 3 prose beats + 2 spoiler-free inline asks).
// Rebuilt on Canvas SimScene with lab bench backdrop, FramesLab twin tubes, FramesArrows proportional
// arrows (Earth's pull 100 px equal, Air resistance 60/12 px or 0, Net force 40/88 px or 100/100),
// WORLDS (in_air, in_vacuum), and Focus cues. Strict L06 fence: zero free-fall acceleration symbol.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, drawFloor, drawBench, drawVignette,
  alpha, darken, font, rr, clamp, clamp01, lerp,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  drawTwinDropTubes, drawFlatPaperSheet, drawCrumpledPaperBall, dropFallStep,
} from '../shared/FramesLab.js';
import { drawArrow, drawBadgePill, arrowCol } from '../shared/FramesArrows.js';

const W = 680;
const H = 440;
const TAU = Math.PI * 2;
const FALL_TIME = 0.75;       // vacuum simultaneous drop 0.75 s; air ball ~0.80 s, air sheet ~1.52 s
const AIR_DROP_DUR = 1.56;    // <= 1.6 s bounded drop
const VAC_DROP_DUR = 0.90;    // 0.75 s drop + 0.15 s badge ease
const SHRINK_DUR = 0.40;      // smooth arrow shrink before vacuum drop
const NO_AIR_TOTAL = SHRINK_DUR + FALL_TIME; // 1.15 s sequence (plus 0.12 s settle -> 1.27 s <= 1.6 s)
const ASK_HOLD_DUR = 0.45;
const ASK_HALO_DUR = 0.60;
const FOCUS_PULSE_S = 0.65;

// Exact proportional arrow lengths (schematic, equal masses, zero squashing)
const PULL_PX = 100;
const DRAG_SHEET_PX = 60;
const DRAG_BALL_PX = 12;
const NET_SHEET_AIR_PX = 40;
const NET_BALL_AIR_PX = 88;
const NET_VAC_PX = 100;

// Layout constants inside 680 x 440 (wide 218 px center corridor between arrow columns)
const TUBES_CX = 340;
const TUBES_GAP = 444;        // left tube cx = 118, right tube cx = 562
const TUBE_TOP = 104;         // nudged +16 px down so top Ask banners have >= 14 px clear gap
const TUBE_W = 96;            // inner width 84 px; left x: 70..166, right x: 514..610
const TUBE_H = 266;           // botY = 370 (rests on bench at 378)
const BENCH_Y = 378;
const FLOOR_Y = 398;
const TOP_PILL_FRAME = { x: 6, y: 0, w: W - 12, h: H };

const LEFT_FORCE_X = 194;     // Earth's pull (down) & Air resistance (up) for flat sheet
const LEFT_NET_X = 224;       // Net force (down) for flat sheet
const RIGHT_NET_X = 456;      // Net force (down) for crumpled ball
const RIGHT_FORCE_X = 486;    // Earth's pull (down) & Air resistance (up) for crumpled ball

// Stage IDs (5 distinct visual states for 3 beats + 2 inline asks)
const S_VERDICT_VAC = 0;      // b0: No air simultaneous drop (0.75 s), Same instant!, zero arrows
const S_ASK_PULL = 1;         // Ask 1 hold: mid-tube in Air, dotted ? brackets, zero arrows
const S_IN_AIR = 2;           // b1: Air drop (1.56 s) + proportional Pull / Air resistance / Net arrows
const S_ASK_VAC = 3;          // Ask 2 hold: mid-tube in Air, all 3 arrow types neutral (zero spoiler)
const S_NO_AIR = 4;           // b2: 0.40 s shrink Air resistance -> 0 & Net -> 100, then 0.75 s vacuum drop

const MAP3 = [
  [{ idx: S_VERDICT_VAC, dwellMs: null }],
  [{ idx: S_IN_AIR, dwellMs: null }],
  [{ idx: S_NO_AIR, dwellMs: null }],
];
const MAP5 = [
  [{ idx: S_VERDICT_VAC, dwellMs: null }],
  [{ idx: S_ASK_PULL, dwellMs: null }],
  [{ idx: S_IN_AIR, dwellMs: null }],
  [{ idx: S_ASK_VAC, dwellMs: null }],
  [{ idx: S_NO_AIR, dwellMs: null }],
];

const FOCUS_IDS = [
  'vac-tubes',
  'same-instant',
  'pull-arrows',
  'sheet-drag',
  'sheet-face',
  'net-arrows',
];

const easeOutCubic = (u) => 1 - (1 - clamp01(u)) ** 3;
const smoothstep = (u) => {
  const t = clamp01(u);
  return t * t * (3 - 2 * t);
};

export class ForcesOnFallScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'lab';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = {
    3: MAP3,
    5: MAP5,
  };
  static FOCUS_IDS = FOCUS_IDS;
  static ARIA_LABEL =
    'Two glass drop tubes on a lab bench comparing a flat paper sheet and a crumpled paper ball of equal mass. Proportional arrows show equal downward Earth pull, larger upward air resistance on the flat sheet in air, and equal net downward force when air is removed.';

  static CONTROLS = [
    { type: 'button', id: 'drop', label: 'Drop' },
  ];

  static WORLDS = {
    in_air:    { label: { en: 'In air' }, params: { medium: 'air' } },
    in_vacuum: { label: { en: 'No air' }, params: { medium: 'vacuum' } },
  };

  constructor(container, config) {
    super(container, config);
    this._medium = 'vacuum';     // 'air' | 'vacuum'
    this._showArrows = false;
    this._pressure = 0;          // 0 = vacuum, 1 = air (smoothly animated)
    this._dragFrac = 0;          // 0 = no air drag, 1 = full air drag (60 / 12 px)
    this._arrowGrow = 0;         // 0..1 overall arrow grow
    this._dropT = 0;             // drop elapsed seconds
    this._holdMid = false;       // true on S_ASK_PULL and S_ASK_VAC
    this._holdU = 1;             // 0..1 gentle hold entry / halo pulse
    this._anim = null;           // { kind, t, dur, ... }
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

  // Prevent mount-time world init from overriding step 0's `No air` arrowless verdict drop,
  // while still honoring every learner world-lever switch cleanly.
  setWorld(id, opts = {}) {
    const isInit = opts?.source === 'init' || opts?.source === 'config'
      || (opts?.source == null && this.stage === S_VERDICT_VAC && this.age < 0.15);
    if (isInit && this.stage === S_VERDICT_VAC) {
      this._medium = 'vacuum';
      this._showArrows = false;
      this._pressure = 0;
      this._dragFrac = 0;
      this._arrowGrow = 0;
      this._holdMid = false;
      this.worldChanged?.('in_vacuum', ForcesOnFallScene.WORLDS.in_vacuum.params, opts?.source ?? null);
      return true;
    }
    return super.setWorld(id, opts);
  }

  enter(stage) {
    this._anim = null;
    const still = reducedMotion();

    if (stage === S_VERDICT_VAC) {
      this._medium = 'vacuum';
      this._showArrows = false;
      this._pressure = 0;
      this._dragFrac = 0;
      this._arrowGrow = 0;
      this._holdMid = false;
      this._holdU = 1;
      this._startSimpleDrop('vacuum', still, false);
      this.worldChanged?.('in_vacuum', ForcesOnFallScene.WORLDS.in_vacuum.params, 'beat');
      return;
    }

    if (stage === S_ASK_PULL) {
      this._medium = 'air';
      this._showArrows = false;
      this._pressure = 1;
      this._dragFrac = 1;
      this._arrowGrow = 0;
      this._holdMid = true;
      this._dropT = 0;
      if (still) {
        this._holdU = 1;
      } else {
        const d = dur(ASK_HOLD_DUR);
        this._holdU = 0;
        this._anim = { kind: 'ask_hold', t: 0, dur: d, stage };
        this.animateFor?.(Math.round((d + 0.25) * 1000));
      }
      this.worldChanged?.('in_air', ForcesOnFallScene.WORLDS.in_air.params, 'beat');
      this.requestUiUpdate?.();
      return;
    }

    if (stage === S_IN_AIR) {
      this._medium = 'air';
      this._showArrows = true;
      this._pressure = 1;
      this._dragFrac = 1;
      this._holdMid = false;
      this._holdU = 1;
      this._startSimpleDrop('air', still, true);
      this.worldChanged?.('in_air', ForcesOnFallScene.WORLDS.in_air.params, 'beat');
      return;
    }

    if (stage === S_ASK_VAC) {
      this._medium = 'air';
      this._showArrows = true;
      this._pressure = 1;
      this._dragFrac = 1;
      this._arrowGrow = 1;
      this._holdMid = true;
      this._dropT = 0;
      if (still) {
        this._holdU = 1;
      } else {
        const d = dur(ASK_HALO_DUR);
        this._holdU = 0;
        this._anim = { kind: 'ask_halo', t: 0, dur: d, stage };
        this.animateFor?.(Math.round((d + 0.25) * 1000));
      }
      this.worldChanged?.('in_air', ForcesOnFallScene.WORLDS.in_air.params, 'beat');
      this.requestUiUpdate?.();
      return;
    }

    // S_NO_AIR: 0.40 s shrink air-resistance arrows to 0 & grow net to 100 px, then 0.75 s drop
    this._medium = 'vacuum';
    this._showArrows = true;
    this._holdMid = false;
    this._holdU = 1;
    this._startVacuumTransition(still);
    this.worldChanged?.('in_vacuum', ForcesOnFallScene.WORLDS.in_vacuum.params, 'beat');
  }

  _startSimpleDrop(medium, still = reducedMotion(), showArrows = this._showArrows) {
    this._medium = medium;
    this._showArrows = showArrows;
    this._holdMid = false;
    const isVac = medium === 'vacuum';
    this._pressure = isVac ? 0 : 1;
    this._dragFrac = isVac ? 0 : 1;
    const targetDur = isVac ? VAC_DROP_DUR : AIR_DROP_DUR;
    if (still) {
      this._anim = null;
      this._dropT = targetDur;
      this._arrowGrow = showArrows ? 1 : 0;
      this.requestUiUpdate?.();
      return;
    }
    const d = dur(targetDur);
    this._dropT = 0;
    this._arrowGrow = showArrows ? 0 : 0;
    this._anim = { kind: 'drop', t: 0, dur: d, targetDur, showArrows, stage: this.stage };
    this.animateFor?.(Math.round((d + 0.30) * 1000));
    this.requestUiUpdate?.();
  }

  _startVacuumTransition(still = reducedMotion()) {
    this._medium = 'vacuum';
    this._showArrows = true;
    this._holdMid = false;
    const total = NO_AIR_TOTAL + 0.14; // 1.29 s <= 1.6 s (0.40 shrink + 0.75 drop + 0.14 badge ease)
    if (still) {
      this._anim = null;
      this._pressure = 0;
      this._dragFrac = 0;
      this._arrowGrow = 1;
      this._dropT = VAC_DROP_DUR;
      this.requestUiUpdate?.();
      return;
    }
    const d = dur(total);
    this._pressure = 1;
    this._dragFrac = 1;
    this._arrowGrow = 1;
    this._dropT = 0;
    this._anim = { kind: 'vac_seq', t: 0, dur: d, total, stage: this.stage };
    this.animateFor?.(Math.round((d + 0.30) * 1000));
    this.requestUiUpdate?.();
  }

  applyWorldParams(rest, worldId) {
    if (!rest && !worldId) return;
    const nextMed = (worldId === 'in_vacuum' || rest?.medium === 'vacuum') ? 'vacuum' : 'air';
    // On Beat 0 (S_VERDICT_VAC), initial or vacuum world sync never forces arrows on
    if (nextMed === 'vacuum' && this.stage === S_VERDICT_VAC && !this._showArrows) {
      this._medium = 'vacuum';
      this._holdMid = false;
      if (!this._anim && this._dropT >= VAC_DROP_DUR) return;
      if (this._anim?.kind === 'drop' && !this._anim.showArrows) return;
      this._startSimpleDrop('vacuum', reducedMotion(), false);
      return;
    }
    this._medium = nextMed;
    this._holdMid = false;
    const showArrows = this.stage !== S_VERDICT_VAC || this._showArrows || nextMed === 'air';
    if (nextMed === 'vacuum') {
      if (showArrows) this._startVacuumTransition(reducedMotion());
      else this._startSimpleDrop('vacuum', reducedMotion(), false);
    } else {
      this._startSimpleDrop('air', reducedMotion(), true);
    }
  }

  worldValues() {
    return {
      ...super.worldValues(),
      medium: this._medium,
    };
  }

  isControlDisabled(id) {
    if (id === 'drop' && (this._anim?.kind === 'drop' || this._anim?.kind === 'vac_seq')) {
      return true;
    }
    return super.isControlDisabled(id);
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'drop') {
      if (this._holdMid) {
        // Replaying from an ask hold shows the active drop cleanly
        this._holdMid = false;
      }
      if (this._medium === 'vacuum' && this._showArrows) {
        this._startVacuumTransition(reducedMotion());
      } else {
        this._startSimpleDrop(this._medium, reducedMotion(), this._showArrows);
      }
    }
  }

  update(d) {
    const an = this._anim;
    if (!an) return;
    an.t = Math.min(an.dur, an.t + d);
    const u = clamp01(an.t / Math.max(0.01, an.dur));

    if (an.kind === 'ask_hold' || an.kind === 'ask_halo') {
      this._holdU = easeOutCubic(u);
    } else if (an.kind === 'drop') {
      this._dropT = u * an.targetDur;
      if (an.showArrows) {
        this._arrowGrow = easeOutCubic(clamp01(this._dropT / 0.35));
      }
    } else if (an.kind === 'vac_seq') {
      const elapsed = u * an.total;
      const shrinkU = smoothstep(elapsed / SHRINK_DUR);
      this._pressure = 1 - shrinkU;
      this._dragFrac = 1 - shrinkU;
      this._arrowGrow = 1;
      this._dropT = Math.max(0, elapsed - SHRINK_DUR);
    }

    if (an.t >= an.dur) {
      if (an.kind === 'ask_hold' || an.kind === 'ask_halo') {
        this._holdU = 1;
      } else if (an.kind === 'drop') {
        this._dropT = an.targetDur;
        this._arrowGrow = an.showArrows ? 1 : 0;
      } else if (an.kind === 'vac_seq') {
        this._pressure = 0;
        this._dragFrac = 0;
        this._arrowGrow = 1;
        this._dropT = VAC_DROP_DUR;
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

  testState() {
    const isAir = this._medium === 'air';
    const show = this._showArrows;
    const dragSheet = show ? Math.round(DRAG_SHEET_PX * this._dragFrac) : 0;
    const dragBall = show ? Math.round(DRAG_BALL_PX * this._dragFrac) : 0;
    const netSheet = show ? PULL_PX - dragSheet : 0;
    const netBall = show ? PULL_PX - dragBall : 0;
    return {
      stage: this.stage,
      medium: this._medium,
      airView: isAir,
      arrowsShown: show,
      pullLen: PULL_PX,
      upSheet: dragSheet,
      upBall: dragBall,
      netSheet,
      netBall,
      pullEqual: true,
      netsEqual: show && netSheet === netBall,
      netBallLonger: show && netBall > netSheet,
    };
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

  // Crisp proportional short upward arrow (exact 1..20 px length without head inversion)
  _drawShortUpArrow(ctx, c, x, y, len, col, a = 1) {
    if (len < 1.5 || a <= 0.02) return;
    const rim = darken(col, 0.46);
    const hl = Math.min(len * 0.68, 9);
    const hw = Math.min(len * 0.72, 9);
    const w = Math.min(len * 0.45, 7);
    const tipY = y - len;
    const baseY = tipY + hl;

    ctx.save();
    ctx.globalAlpha *= a;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x - w / 2, baseY);
    ctx.lineTo(x - hw, baseY);
    ctx.lineTo(x, tipY);
    ctx.lineTo(x + hw, baseY);
    ctx.lineTo(x + w / 2, baseY);
    ctx.lineTo(x + w / 2, y);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Origin pin
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, TAU);
    ctx.fillStyle = darken(col, 0.25);
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  _drawDragArrow(ctx, c, x, y, len, grow) {
    const actual = len * clamp01(grow);
    if (actual < 1.5) return;
    const col = arrowCol(c, 'drag');
    if (actual < 22) {
      this._drawShortUpArrow(ctx, c, x, y, actual, col, clamp01(actual / 4));
      return;
    }
    drawArrow(ctx, c, {
      x, y,
      angle: -Math.PI / 2,
      length: actual,
      kind: 'drag',
      width: 11,
      dot: true,
    });
  }

  _drawDottedBracket(ctx, c, x, yTop, yBot, side) {
    const col = c.gold;
    const tick = side * 9;
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = alpha(col, 0.9);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - tick, yTop);
    ctx.lineTo(x, yTop);
    ctx.lineTo(x, yBot);
    ctx.lineTo(x - tick, yBot);
    ctx.stroke();
    ctx.restore();
    drawBadgePill(ctx, c, '?', x + side * 26, (yTop + yBot) / 2, {
      bg: c.gold, size: 26,
    });
  }

  _drawLeader(ctx, c, x1, y1, x2, y2, col, a = 1) {
    if (a <= 0.02) return;
    ctx.save();
    ctx.globalAlpha *= a * 0.72;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx, c) {
    const isVacVisual = this._medium === 'vacuum';
    const tubeLabel = isVacVisual ? 'No air' : 'In air';

    // 1. Context-true lab bench backdrop
    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawFloor(ctx, c, FLOOR_Y);
    drawBench(ctx, c, 24, W - 24, BENCH_Y);

    // 2. Twin glass drop tubes (left = flat sheet, right = crumpled ball)
    const tubes = drawTwinDropTubes(ctx, c, {
      cx: TUBES_CX,
      gap: TUBES_GAP,
      topY: TUBE_TOP,
      w: TUBE_W,
      h: TUBE_H,
      left: {
        vacuum: isVacVisual,
        pressure: this._pressure,
        valveSide: -1,
        showValve: true,
        label: tubeLabel,
        labelSize: 26,
        seed: 13,
      },
      right: {
        vacuum: isVacVisual,
        pressure: this._pressure,
        valveSide: 1,
        showValve: true,
        label: tubeLabel,
        labelSize: 26,
        seed: 31,
      },
    });

    const leftCx = TUBES_CX - TUBES_GAP / 2;   // 118
    const rightCx = TUBES_CX + TUBES_GAP / 2;  // 562
    const li = tubes.left.interior;
    const ri = tubes.right.interior;

    // 3. Object positions (strictly from stage & time)
    const isAirDrop = this._medium === 'air';
    let sheetSt, ballSt;
    if (this._holdMid) {
      const yMid = 0.44 - (1 - this._holdU) * 0.06;
      sheetSt = { yNorm: yMid, flutter: 0, swayX: 0, landed: false };
      ballSt = { yNorm: yMid, flutter: 0, swayX: 0, landed: false };
    } else if (this._anim?.kind === 'vac_seq' && this._dropT <= 0) {
      sheetSt = { yNorm: 0, flutter: 0, swayX: 0, landed: false };
      ballSt = { yNorm: 0, flutter: 0, swayX: 0, landed: false };
    } else {
      sheetSt = dropFallStep(this._dropT, { vacuum: !isAirDrop, kind: 'sheet', fallTime: FALL_TIME });
      ballSt = dropFallStep(this._dropT, { vacuum: !isAirDrop, kind: 'ball', fallTime: FALL_TIME });
    }

    const maxSway = li.w * 0.5 - 27;
    const sheetX = leftCx + clamp(sheetSt.swayX, -maxSway, maxSway);
    const sheetY = li.yAt(sheetSt.yNorm);
    const ballX = rightCx;
    const ballY = ri.yAt(ballSt.yNorm);

    // Highlight flat sheet's wide bottom cross-sectional face when focused
    if (this._isFocused('sheet-face')) {
      ctx.save();
      ctx.strokeStyle = c.s8;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sheetX - 24, sheetY + 11);
      ctx.lineTo(sheetX + 24, sheetY + 11);
      ctx.stroke();
      ctx.restore();
    }

    drawFlatPaperSheet(ctx, c, { x: sheetX, y: sheetY, w: 46, h: 12, flutter: sheetSt.flutter });
    drawCrumpledPaperBall(ctx, c, { x: ballX, y: ballY, r: 12 });

    // 4. Landing ticks inside tubes (not shown during mid-tube ask holds)
    const ballLandT = isAirDrop ? FALL_TIME * 1.07 : FALL_TIME;
    const sheetLandT = isAirDrop ? 1.519 : FALL_TIME;
    const ballTickA = (!this._holdMid && ballSt.landed) ? clamp01((this._dropT - ballLandT + 0.04) / 0.14) : 0;
    const sheetTickA = (!this._holdMid && sheetSt.landed) ? clamp01((this._dropT - sheetLandT + 0.04) / 0.14) : 0;

    if (ballTickA > 0.02) {
      ctx.save();
      ctx.globalAlpha = ballTickA;
      ctx.strokeStyle = c.s3;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(rightCx - 22, ri.floorY + 12);
      ctx.lineTo(rightCx + 22, ri.floorY + 12);
      ctx.stroke();
      ctx.restore();
      if (isAirDrop) {
        drawBadgePill(ctx, c, '1st', rightCx, ri.floorY - 50, {
          bg: c.s3, size: 26, alpha: ballTickA,
        });
      }
    }
    if (sheetTickA > 0.02) {
      ctx.save();
      ctx.globalAlpha = sheetTickA;
      ctx.strokeStyle = isAirDrop ? c.s8 : c.s3;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(leftCx - 22, li.floorY + 12);
      ctx.lineTo(leftCx + 22, li.floorY + 12);
      ctx.stroke();
      ctx.restore();
      if (isAirDrop) {
        drawBadgePill(ctx, c, '2nd', leftCx, li.floorY - 50, {
          bg: c.s8, size: 26, alpha: sheetTickA,
        });
      }
    }

    // 5. Stage-specific overlays & proportional arrows
    let sameInstantBox = null;
    let pullPillBox = null;
    let dragPillBox = null;
    let netPillBox = null;

    if (this.stage === S_VERDICT_VAC && !this._showArrows) {
      // Beat 0: vacuum verdict drop, zero arrows, Same instant! pill
      const bothA = Math.min(ballTickA, sheetTickA);
      if (bothA > 0.02) {
        sameInstantBox = drawBadgePill(ctx, c, 'Same instant!', W / 2, 232, {
          bg: c.s3, size: 26, alpha: bothA,
        });
      }
      drawBadgePill(ctx, c, 'Same mass (5 grams)', W / 2, 24, {
        bg: c.gold, size: 26, frame: TOP_PILL_FRAME, pad: 2,
      });
    } else if (this.stage === S_ASK_PULL && this._holdMid) {
      // Ask 1 spoiler-free hold: concise top gold prompt + dotted ? brackets under both objects, ZERO arrows!
      drawBadgePill(ctx, c, "Compare Earth's pull", W / 2, 24, {
        bg: c.gold, size: 26, frame: TOP_PILL_FRAME, pad: 2,
      });
      const brY = 224;
      this._drawDottedBracket(ctx, c, LEFT_FORCE_X + 6, brY, brY + 96, 1);
      this._drawDottedBracket(ctx, c, RIGHT_FORCE_X - 6, brY, brY + 96, -1);
    } else if (this._showArrows) {
      // Anchor y smoothly tracks object fall while keeping 100 px down & 60 px up cleanly above bench
      const leftAnchorY = lerp(184, 250, sheetSt.yNorm);
      const rightAnchorY = lerp(184, 250, ballSt.yNorm);
      const grow = this._arrowGrow;
      const dragSheetLen = DRAG_SHEET_PX * this._dragFrac;
      const dragBallLen = DRAG_BALL_PX * this._dragFrac;
      const netSheetLen = lerp(NET_VAC_PX, NET_SHEET_AIR_PX, this._dragFrac);
      const netBallLen = lerp(NET_VAC_PX, NET_BALL_AIR_PX, this._dragFrac);

      // Subtle dashed connectors from tube walls to arrow origins
      this._drawLeader(ctx, c, leftCx + TUBE_W / 2 + 2, leftAnchorY, LEFT_FORCE_X - 6, leftAnchorY, c.labelMuted, grow);
      this._drawLeader(ctx, c, rightCx - TUBE_W / 2 - 2, rightAnchorY, RIGHT_FORCE_X + 6, rightAnchorY, c.labelMuted, grow);

      // Earth's pull: ALWAYS 100 px downward on BOTH (gold)
      drawArrow(ctx, c, {
        x: LEFT_FORCE_X, y: leftAnchorY,
        angle: Math.PI / 2, length: PULL_PX, grow, kind: 'gravity', width: 12, dot: true,
      });
      drawArrow(ctx, c, {
        x: RIGHT_FORCE_X, y: rightAnchorY,
        angle: Math.PI / 2, length: PULL_PX, grow, kind: 'gravity', width: 12, dot: true,
      });

      // Air resistance: 60 px (sheet) / 12 px (ball) upward in air, smoothly 0 px in vacuum
      this._drawDragArrow(ctx, c, LEFT_FORCE_X, leftAnchorY, dragSheetLen, grow);
      this._drawDragArrow(ctx, c, RIGHT_FORCE_X, rightAnchorY, dragBallLen, grow);

      // Net force: 40 px (sheet) / 88 px (ball) downward in air, 100 px equal in vacuum
      drawArrow(ctx, c, {
        x: LEFT_NET_X, y: leftAnchorY,
        angle: Math.PI / 2, length: netSheetLen, grow, kind: 'resultant', width: 11, dot: true,
      });
      drawArrow(ctx, c, {
        x: RIGHT_NET_X, y: rightAnchorY,
        angle: Math.PI / 2, length: netBallLen, grow, kind: 'resultant', width: 11, dot: true,
      });

      // Center corridor labels (zero overlap with arrows, tubes, or each other)
      const dragAlpha = clamp01(this._dragFrac) * grow;
      if (dragAlpha > 0.05) {
        dragPillBox = drawBadgePill(ctx, c, 'Air resistance', W / 2, 158, {
          bg: arrowCol(c, 'drag'), size: 26, alpha: dragAlpha,
        });
        if (dragPillBox) {
          this._drawLeader(ctx, c, dragPillBox.x0 - 4, dragPillBox.cy, LEFT_FORCE_X + 10, leftAnchorY - dragSheetLen * 0.55, arrowCol(c, 'drag'), dragAlpha);
          this._drawLeader(ctx, c, dragPillBox.x0 + dragPillBox.w + 4, dragPillBox.cy, RIGHT_FORCE_X - 10, rightAnchorY - Math.max(8, dragBallLen * 0.6), arrowCol(c, 'drag'), dragAlpha);
        }
      }

      netPillBox = drawBadgePill(ctx, c, 'Net force', W / 2, 234, {
        bg: arrowCol(c, 'resultant'), size: 26, alpha: grow,
      });
      if (netPillBox) {
        this._drawLeader(ctx, c, netPillBox.x0 - 4, netPillBox.cy, LEFT_NET_X + 10, leftAnchorY + netSheetLen * 0.45, arrowCol(c, 'resultant'), grow);
        this._drawLeader(ctx, c, netPillBox.x0 + netPillBox.w + 4, netPillBox.cy, RIGHT_NET_X - 10, rightAnchorY + netBallLen * 0.45, arrowCol(c, 'resultant'), grow);
      }

      pullPillBox = drawBadgePill(ctx, c, "Earth's pull", W / 2, 310, {
        bg: arrowCol(c, 'gravity'), size: 26, alpha: grow,
      });
      if (pullPillBox) {
        this._drawLeader(ctx, c, pullPillBox.x0 - 4, pullPillBox.cy, LEFT_FORCE_X + 10, leftAnchorY + PULL_PX * 0.72, arrowCol(c, 'gravity'), grow);
        this._drawLeader(ctx, c, pullPillBox.x0 + pullPillBox.w + 4, pullPillBox.cy, RIGHT_FORCE_X - 10, rightAnchorY + PULL_PX * 0.72, arrowCol(c, 'gravity'), grow);
      }

      // Ask 2 spoiler-free hold: ALL 3 arrow types shown equally (NO individual arrow singled out!)
      if (this.stage === S_ASK_VAC && this._holdMid) {
        drawBadgePill(ctx, c, 'No air: which arrows vanish?', W / 2, 24, {
          bg: c.accent, size: 26, frame: TOP_PILL_FRAME, pad: 2,
        });
      } else if (!isAirDrop && ballTickA > 0.02 && sheetTickA > 0.02) {
        // No air landed verdict pill cleanly at top
        sameInstantBox = drawBadgePill(ctx, c, 'Same instant!', W / 2, 24, {
          bg: c.s3, size: 26, alpha: Math.min(ballTickA, sheetTickA), frame: TOP_PILL_FRAME, pad: 2,
        });
      } else {
        drawBadgePill(ctx, c, 'Same mass (5 grams)', W / 2, 24, {
          bg: c.gold, size: 26, frame: TOP_PILL_FRAME, pad: 2,
        });
      }

      // Focus rings for arrow cues
      if (this._isFocused('pull-arrows')) {
        this._drawFocusRing(ctx, c, LEFT_FORCE_X - 16, leftAnchorY - 6, 32, PULL_PX + 14, 12);
        this._drawFocusRing(ctx, c, RIGHT_FORCE_X - 16, rightAnchorY - 6, 32, PULL_PX + 14, 12);
        if (pullPillBox) this._drawFocusRing(ctx, c, pullPillBox.x0, pullPillBox.y0, pullPillBox.w, pullPillBox.h, 14);
      }
      if (this._isFocused('sheet-drag') && dragSheetLen > 4) {
        this._drawFocusRing(ctx, c, LEFT_FORCE_X - 16, leftAnchorY - dragSheetLen - 6, 32, dragSheetLen + 14, 12);
        if (dragPillBox) this._drawFocusRing(ctx, c, dragPillBox.x0, dragPillBox.y0, dragPillBox.w, dragPillBox.h, 14);
      }
      if (this._isFocused('net-arrows')) {
        this._drawFocusRing(ctx, c, LEFT_NET_X - 15, leftAnchorY - 6, 30, netSheetLen + 14, 12);
        this._drawFocusRing(ctx, c, RIGHT_NET_X - 15, rightAnchorY - 6, 30, netBallLen + 14, 12);
        if (netPillBox) this._drawFocusRing(ctx, c, netPillBox.x0, netPillBox.y0, netPillBox.w, netPillBox.h, 14);
      }
    }

    // 6. Focus rings for tubes, same-instant, and sheet-face
    if (this._isFocused('vac-tubes')) {
      this._drawFocusRing(ctx, c, tubes.left.box.x0 + 8, TUBE_TOP - 4, TUBE_W + 24, TUBE_H + 10, 14);
      this._drawFocusRing(ctx, c, tubes.right.box.x0 + 8, TUBE_TOP - 4, TUBE_W + 24, TUBE_H + 10, 14);
    }
    if (this._isFocused('same-instant') && sameInstantBox) {
      this._drawFocusRing(ctx, c, sameInstantBox.x0, sameInstantBox.y0, sameInstantBox.w, sameInstantBox.h, 14);
    }
    if (this._isFocused('sheet-face')) {
      this._drawFocusRing(ctx, c, sheetX - 30, sheetY - 14, 60, 34, 12);
    }

    // 7. Bottom muted note (>= 26 design px) shown ONLY on beats with arrows (b2, b3, b4)
    if (this._showArrows) {
      this._drawFooterNote(ctx, c);
    }

    drawVignette(ctx, c, 0.7);
  }

  _drawFooterNote(ctx, c) {
    const note = 'Arrow lengths show relative size (equal masses).';
    ctx.save();
    rr(ctx, 18, 400, W - 36, 36, 10);
    ctx.fillStyle = alpha(c.bgSurface, 0.90);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.35);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(note, W / 2, 419);
    ctx.restore();
  }
}
