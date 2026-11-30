// DropRaceScene.js - L06 sciadv-gravitation-frames (s01 air-drop hook & s02 locked predict setup).
// Rebuilt on SimScene with lab bench backdrop, FramesLab twin glass drop tubes, equal-mass flat
// paper sheet & crumpled paper ball, deterministic dropFallStep motion, Focus cues, and WORLDS.
// Strict L06 fence: zero free-fall acceleration symbol, zero weight formula, zero numeric gravity.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, drawFloor, drawBench, drawVignette,
  alpha, darken, rr, clamp, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  drawTwinDropTubes, drawFlatPaperSheet, drawCrumpledPaperBall,
  drawEqualMassBadge, dropFallStep,
} from '../shared/FramesLab.js';
import { drawBadgePill } from '../shared/FramesArrows.js';

const W = 680;
const H = 440;
const TAU = Math.PI * 2;
const FALL_TIME = 0.75;       // vacuum simultaneous fall; air ball ~0.80 s, air sheet ~1.52 s
const AIR_DROP_DUR = 1.56;    // <= 1.6 s bounded drop (sheet lands at 1.52 s + smooth badge ease)
const VAC_DROP_DUR = 0.90;    // 0.75 s drop + 0.15 s smooth badge ease
const LATCH_SETTLE_DUR = 0.45;
const TRAIL_PULSE_DUR = 0.60;
const FOCUS_PULSE_S = 0.65;

// Tube geometry (lab bench inside 680 x 440)
const TUBES_CX = 340;
const TUBES_GAP = 236;        // left cx = 222, right cx = 458
const TUBE_TOP = 100;         // nudged +6 px down for crisp daylight below top pill
const TUBE_W = 140;
const TUBE_H = 284;           // botY = 384 (rests cleanly on bench at 392)
const BENCH_Y = 392;
const FLOOR_Y = 414;
const TOP_PILL_FRAME = { x: 6, y: -2, w: W - 12, h: H };

// Stage IDs
const S_B0 = 0;               // poised at top, latches settle cleanly (0.45 s)
const S_B1 = 1;               // auto-drop in air (1.56 s), rests permanently on floor
const S_B2 = 2;               // landed state + dotted wavy flutter trail + pulsing air dots (0.60 s)
const S_SETUP = 99;           // s02 locked predict setup (No air, poised, Release hidden/disabled)

const MAP3 = [
  [{ idx: S_B0, dwellMs: null }],
  [{ idx: S_B1, dwellMs: null }],
  [{ idx: S_B2, dwellMs: null }],
];
const MAP_SETUP = [[{ idx: S_SETUP, dwellMs: null }]];

const FOCUS_IDS = [
  'mass-badge',
  'air-tubes',
  'flat-sheet',
  'paper-ball',
  'landing-ticks',
  'air-dots',
  'flutter-trail',
];

const easeOutCubic = (u) => 1 - (1 - clamp01(u)) ** 3;

export class DropRaceScene extends SimScene {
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
    0: MAP_SETUP,
    1: MAP_SETUP,
    3: MAP3,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static FOCUS_IDS = FOCUS_IDS;
  static ARIA_LABEL =
    'Two tall glass drop tubes on a lab bench holding a flat paper sheet and a crumpled paper ball of equal mass (5 grams). Release drops both pieces together; in air the ball lands first while the flat sheet flutters down second.';

  static CONTROLS = [
    { type: 'button', id: 'release', label: 'Release' },
  ];

  static WORLDS = {
    air_both:      { label: { en: 'Air in both' },   params: { leftValve: 'air', rightValve: 'air' } },
    vacuum_both:   { label: { en: 'No air' },        params: { leftValve: 'vacuum', rightValve: 'vacuum' } },
    air_vs_vacuum: { label: { en: 'Air vs no air' }, params: { leftValve: 'air', rightValve: 'vacuum' } },
  };

  constructor(container, config) {
    super(container, config);
    this._leftValve = 'air';
    this._rightValve = 'air';
    this._dropT = 0;          // elapsed time of current or settled drop
    this._hasDropped = false; // true while falling or resting on floor after drop
    this._latchU = 1;         // 0 -> 1 latch settle on beat 0
    this._trailU = 0;         // 0 -> 1 flutter trail & air-dot pulse on beat 2
    this._anim = null;        // { kind, t, dur, stage }
    this._runs = 0;
    this._narrFocus = { narrated: false, on: new Set(), held: new Set(), since: 0 };
  }

  get setupMode() {
    const sm = this.config?.setupMode
      || this.config?.config?.setupMode
      || this.host?._data?.simulation?.setupMode
      || this.container?.getRootNode?.()?.host?._data?.simulation?.setupMode;
    return sm || null;
  }

  get isSetupMount() {
    return this.setupMode === 'vacuum_predict'
      || this.hostRole === 'setup'
      || this.config?.role === 'setup'
      || this.config?.config?.role === 'setup'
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
    this.animateFor?.(750);
  }

  _isFocused(id) {
    return this._narrFocus.narrated && this._narrFocus.on.has(id);
  }

  _leftVacuum() {
    return this.isSetupMount ? true : this._leftValve === 'vacuum';
  }

  _rightVacuum() {
    return this.isSetupMount ? true : this._rightValve === 'vacuum';
  }

  _dropDuration() {
    return (this._leftVacuum() && this._rightVacuum()) ? VAC_DROP_DUR : AIR_DROP_DUR;
  }

  enter(stage) {
    this._anim = null;
    const still = reducedMotion();

    // Locked s02 predict setup: both tubes No air, poised at top, zero answer leak
    if (this.isSetupMount || stage === S_SETUP) {
      this._leftValve = 'vacuum';
      this._rightValve = 'vacuum';
      this._hasDropped = false;
      this._dropT = 0;
      this._latchU = 1;
      this._trailU = 0;
      this.requestUiUpdate?.();
      return;
    }

    // s01 air-only hook: always deterministic air_both per beat (no history bleed)
    this._leftValve = 'air';
    this._rightValve = 'air';

    if (stage === S_B0) {
      this._hasDropped = false;
      this._dropT = 0;
      this._trailU = 0;
      if (still) {
        this._latchU = 1;
      } else {
        const d = dur(LATCH_SETTLE_DUR);
        this._latchU = 0;
        this._anim = { kind: 'latch', t: 0, dur: d, stage };
        this.animateFor?.(Math.round((d + 0.25) * 1000));
      }
      this.requestUiUpdate?.();
      return;
    }

    if (stage === S_B1) {
      this._latchU = 1;
      this._trailU = 0;
      this._startDrop(still);
      return;
    }

    // S_B2: settled landed state + dotted wavy flutter trail + pulsing air dots (0.60 s)
    this._latchU = 1;
    this._hasDropped = true;
    this._dropT = this._dropDuration();
    if (still) {
      this._trailU = 1;
    } else {
      const d = dur(TRAIL_PULSE_DUR);
      this._trailU = 0;
      this._anim = { kind: 'trail', t: 0, dur: d, stage };
      this.animateFor?.(Math.round((d + 0.25) * 1000));
    }
    this.requestUiUpdate?.();
  }

  _startDrop(still = reducedMotion()) {
    const targetDur = this._dropDuration();
    this._hasDropped = true;
    this._latchU = 1;
    if (still) {
      this._anim = null;
      this._dropT = targetDur;
      this.requestUiUpdate?.();
      return;
    }
    const d = dur(targetDur);
    this._dropT = 0;
    this._anim = { kind: 'drop', t: 0, dur: d, targetDur, stage: this.stage };
    this.animateFor?.(Math.round((d + 0.30) * 1000));
    this.requestUiUpdate?.();
  }

  applyWorldParams(rest, worldId) {
    if (this.isSetupMount) {
      this._leftValve = 'vacuum';
      this._rightValve = 'vacuum';
      this._hasDropped = false;
      this._dropT = 0;
      this._anim = null;
      this.requestUiUpdate?.();
      return;
    }
    if (!rest && !worldId) return;
    const nextL = rest?.leftValve === 'vacuum' || worldId === 'vacuum_both' ? 'vacuum' : 'air';
    const nextR = rest?.rightValve === 'vacuum' || worldId === 'vacuum_both' || worldId === 'air_vs_vacuum' ? 'vacuum' : 'air';
    const changed = nextL !== this._leftValve || nextR !== this._rightValve;
    this._leftValve = nextL;
    this._rightValve = nextR;
    if (changed && this.stage !== S_B0) {
      this._startDrop(reducedMotion());
    } else {
      this.requestUiUpdate?.();
    }
  }

  worldValues() {
    return {
      ...super.worldValues(),
      leftValve: this._leftVacuum() ? 'vacuum' : 'air',
      rightValve: this._rightVacuum() ? 'vacuum' : 'air',
    };
  }

  isControlHidden(id) {
    if (this.isSetupMount) return true;
    return super.isControlHidden(id);
  }

  isControlDisabled(id) {
    if (this.isSetupMount) return true;
    if (this._anim?.kind === 'drop') return true;
    return super.isControlDisabled(id);
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'release' && !this.isSetupMount && this._anim?.kind !== 'drop') {
      this._runs += 1;
      this._startDrop(reducedMotion());
    }
  }

  update(d) {
    const an = this._anim;
    if (!an) return;
    an.t = Math.min(an.dur, an.t + d);
    const u = clamp01(an.t / Math.max(0.01, an.dur));

    if (an.kind === 'latch') {
      this._latchU = easeOutCubic(u);
    } else if (an.kind === 'drop') {
      this._dropT = u * an.targetDur;
    } else if (an.kind === 'trail') {
      this._trailU = easeOutCubic(u);
    }

    if (an.t >= an.dur) {
      if (an.kind === 'latch') this._latchU = 1;
      else if (an.kind === 'drop') this._dropT = an.targetDur;
      else if (an.kind === 'trail') this._trailU = 1;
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
    const lVac = this._leftVacuum();
    const rVac = this._rightVacuum();
    const t = this._hasDropped ? this._dropT : 0;
    const sheet = this._hasDropped
      ? dropFallStep(t, { vacuum: lVac, kind: 'sheet', fallTime: FALL_TIME })
      : { yNorm: 0, landed: false, flutter: 0, swayX: 0 };
    const ball = this._hasDropped
      ? dropFallStep(t, { vacuum: rVac, kind: 'ball', fallTime: FALL_TIME })
      : { yNorm: 0, landed: false, flutter: 0, swayX: 0 };
    return {
      stage: this.stage,
      mount: this.isSetupMount ? 'setup' : 'hook',
      setupMode: this.setupMode,
      leftValve: lVac ? 'vacuum' : 'air',
      rightValve: rVac ? 'vacuum' : 'air',
      falling: this._anim?.kind === 'drop',
      sheetY: Number(sheet.yNorm.toFixed(3)),
      ballY: Number(ball.yNorm.toFixed(3)),
      sheetLanded: sheet.landed,
      ballLanded: ball.landed,
      runs: this._runs,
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

  _drawAirDotHighlight(ctx, c, interior, strength) {
    if (strength <= 0.02) return;
    const pts = [
      [0.24, 0.22], [0.72, 0.18], [0.46, 0.36], [0.22, 0.52],
      [0.76, 0.48], [0.54, 0.66], [0.28, 0.78], [0.70, 0.80],
    ];
    const pulse = this._anim?.kind === 'trail'
      ? Math.sin(this._trailU * Math.PI)
      : (this._isFocused('air-dots') ? indicate(clamp01((this.clock - this._narrFocus.since) / FOCUS_PULSE_S), 0.1).k : 0);
    ctx.save();
    for (const [fx, fy] of pts) {
      const px = interior.x0 + fx * interior.w;
      const py = interior.y0 + fy * interior.h;
      ctx.beginPath();
      ctx.arc(px, py, 6.5 + pulse * 3, 0, TAU);
      ctx.fillStyle = alpha(c.s8, (0.16 + 0.16 * pulse) * strength);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, 3.0 + pulse * 0.8, 0, TAU);
      ctx.fillStyle = alpha(c.s8, (0.72 + 0.22 * pulse) * strength);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawFlutterTrail(ctx, c, cx, interior, strength) {
    if (strength <= 0.02) return;
    const maxSway = interior.w * 0.5 - 30;
    const samples = 28;
    const focusBoost = this._isFocused('flutter-trail') ? 1 : 0;
    ctx.save();
    ctx.setLineDash([6, 7]);
    ctx.lineCap = 'round';
    ctx.strokeStyle = alpha(c.s8, (0.68 + 0.26 * focusBoost) * strength);
    ctx.lineWidth = focusBoost ? 4 : 3;
    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const tau = (i / samples) * 1.52;
      const st = dropFallStep(tau, { vacuum: false, kind: 'sheet', fallTime: FALL_TIME });
      const px = cx + clamp(st.swayX, -maxSway, maxSway);
      const py = interior.yAt(st.yNorm);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  _drawLatchArms(ctx, c, cx, topY, openFrac, settleU) {
    const y = topY + 28 + (1 - settleU) * -5;
    const spread = 18 + openFrac * 18 + (1 - settleU) * 10;
    const armCol = darken(c.waste, 0.28);
    ctx.save();
    ctx.strokeStyle = armCol;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - spread - 12, y - 6);
    ctx.lineTo(cx - spread, y + 4);
    ctx.moveTo(cx + spread + 12, y - 6);
    ctx.lineTo(cx + spread, y + 4);
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx, c) {
    const isSetup = this.isSetupMount;
    const lVac = this._leftVacuum();
    const rVac = this._rightVacuum();

    // 1. Context-true lab bench backdrop (zero outdoor sky/grass)
    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawFloor(ctx, c, FLOOR_Y);
    drawBench(ctx, c, 28, W - 28, BENCH_Y);

    // 2. Twin glass drop tubes
    const tubes = drawTwinDropTubes(ctx, c, {
      cx: TUBES_CX,
      gap: TUBES_GAP,
      topY: TUBE_TOP,
      w: TUBE_W,
      h: TUBE_H,
      left: {
        vacuum: lVac,
        pressure: lVac ? 0 : 1,
        valveSide: -1,
        showValve: true,
        label: lVac ? 'No air' : 'Air',
        labelSize: 26,
        seed: 11,
      },
      right: {
        vacuum: rVac,
        pressure: rVac ? 0 : 1,
        valveSide: 1,
        showValve: true,
        label: rVac ? 'No air' : 'Air',
        labelSize: 26,
        seed: 29,
      },
    });

    const leftCx = TUBES_CX - TUBES_GAP / 2;
    const rightCx = TUBES_CX + TUBES_GAP / 2;
    const li = tubes.left.interior;
    const ri = tubes.right.interior;

    // 3. Beat 2 highlighted air dots & dotted wavy flutter trail (never shown in setup)
    const showTrail = !isSetup && this.stage === S_B2 && !lVac && this._hasDropped && this._anim?.kind !== 'drop';
    const trailStrength = showTrail ? this._trailU : 0;
    const airHighlight = !isSetup && (!lVac || !rVac)
      ? Math.max(trailStrength, this._isFocused('air-dots') ? 1 : 0)
      : 0;
    if (airHighlight > 0.02) {
      if (!lVac) this._drawAirDotHighlight(ctx, c, li, airHighlight);
      if (!rVac) this._drawAirDotHighlight(ctx, c, ri, airHighlight);
    }
    if (trailStrength > 0.02) {
      this._drawFlutterTrail(ctx, c, leftCx, li, trailStrength);
    }

    // 4. Release latch prongs (settle smoothly on beat 0; open during drop)
    const latchOpen = this._hasDropped ? clamp01(this._dropT / 0.14) : 0;
    this._drawLatchArms(ctx, c, leftCx, TUBE_TOP, latchOpen, this._latchU);
    this._drawLatchArms(ctx, c, rightCx, TUBE_TOP, latchOpen, this._latchU);

    // 5. Paper sheet (left) and crumpled paper ball (right)
    const t = this._hasDropped ? this._dropT : 0;
    const sheetSt = this._hasDropped
      ? dropFallStep(t, { vacuum: lVac, kind: 'sheet', fallTime: FALL_TIME })
      : { yNorm: 0, flutter: 0, swayX: 0, landed: false };
    const ballSt = this._hasDropped
      ? dropFallStep(t, { vacuum: rVac, kind: 'ball', fallTime: FALL_TIME })
      : { yNorm: 0, flutter: 0, swayX: 0, landed: false };

    const settleDy = (!this._hasDropped && !isSetup) ? (1 - this._latchU) * -6 : 0;
    const maxSway = li.w * 0.5 - 30;
    const sheetX = leftCx + clamp(sheetSt.swayX, -maxSway, maxSway);
    const sheetY = li.yAt(sheetSt.yNorm) + settleDy;
    const ballX = rightCx;
    const ballY = ri.yAt(ballSt.yNorm) + settleDy;

    drawFlatPaperSheet(ctx, c, { x: sheetX, y: sheetY, w: 50, h: 13, flutter: sheetSt.flutter });
    drawCrumpledPaperBall(ctx, c, { x: ballX, y: ballY, r: 13 });

    // 6. Landing ticks & 1st / 2nd badges (NEVER in setup!)
    if (!isSetup && this._hasDropped) {
      const bothVac = lVac && rVac;
      const ballLandT = rVac ? FALL_TIME : FALL_TIME * 1.07;
      const sheetLandT = lVac ? FALL_TIME : 1.519;
      const ballTickA = ballSt.landed ? clamp01((t - ballLandT + 0.04) / 0.14) : 0;
      const sheetTickA = sheetSt.landed ? clamp01((t - sheetLandT + 0.04) / 0.14) : 0;

      if (ballTickA > 0.02) {
        ctx.save();
        ctx.globalAlpha = ballTickA;
        ctx.strokeStyle = c.s3;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rightCx - 26, ri.floorY + 12);
        ctx.lineTo(rightCx + 26, ri.floorY + 12);
        ctx.stroke();
        ctx.restore();
        if (!bothVac) {
          drawBadgePill(ctx, c, '1st', rightCx, ri.floorY - 54, {
            bg: c.s3, size: 26, alpha: ballTickA,
          });
        }
      }

      if (sheetTickA > 0.02) {
        ctx.save();
        ctx.globalAlpha = sheetTickA;
        ctx.strokeStyle = bothVac ? c.s3 : c.s8;
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(leftCx - 26, li.floorY + 12);
        ctx.lineTo(leftCx + 26, li.floorY + 12);
        ctx.stroke();
        ctx.restore();
        if (!bothVac) {
          drawBadgePill(ctx, c, '2nd', leftCx, li.floorY - 54, {
            bg: c.s8, size: 26, alpha: sheetTickA,
          });
        }
      }

      // Bottom verdict pill (eases in smoothly after landing; zero teleport!)
      if (bothVac && ballTickA > 0.02 && sheetTickA > 0.02) {
        drawBadgePill(ctx, c, 'Same instant!', W / 2, 417, {
          bg: c.s3, size: 26, alpha: Math.min(ballTickA, sheetTickA),
        });
      } else if (!bothVac && sheetTickA > 0.02) {
        drawBadgePill(ctx, c, 'Ball landed first', W / 2, 417, {
          bg: c.accent, size: 26, alpha: sheetTickA,
        });
      }
    }

    // 7. Crisp >= 26 px side labels for objects (clear of tubes and gauges)
    drawBadgePill(ctx, c, 'Sheet', 66, 174, { bg: c.raised, size: 26 });
    drawBadgePill(ctx, c, 'Ball', W - 66, 174, { bg: c.raised, size: 26 });

    // 8. Top & equal-mass badges (strict L06 fence: always write "5 grams", never abbreviated)
    let massBox;
    if (isSetup) {
      drawBadgePill(ctx, c, 'Predict before dropping', W / 2, 21, {
        bg: c.raised, size: 26, frame: TOP_PILL_FRAME, pad: 2,
      });
      massBox = drawEqualMassBadge(ctx, c, W / 2, 417, {
        text: 'Same mass (5 grams)', bg: c.gold, size: 26,
      });
    } else {
      massBox = drawEqualMassBadge(ctx, c, W / 2, 21, {
        text: 'Same mass (5 grams)', bg: c.gold, size: 26, frame: TOP_PILL_FRAME,
      });
    }

    // 9. Narration focus rings (all 7 IDs matching blk-l06-s01.md)
    if (this._isFocused('mass-badge') && massBox) {
      this._drawFocusRing(ctx, c, massBox.x0, massBox.y0, massBox.w, massBox.h, 14);
    }
    if (this._isFocused('air-tubes')) {
      this._drawFocusRing(ctx, c, tubes.left.box.x0 + 8, TUBE_TOP - 4, TUBE_W + 24, TUBE_H + 10, 14);
      this._drawFocusRing(ctx, c, tubes.right.box.x0 + 8, TUBE_TOP - 4, TUBE_W + 24, TUBE_H + 10, 14);
    }
    if (this._isFocused('flat-sheet')) {
      this._drawFocusRing(ctx, c, sheetX - 34, sheetY - 22, 68, 44, 14);
    }
    if (this._isFocused('paper-ball')) {
      this._drawFocusRing(ctx, c, ballX - 24, ballY - 24, 48, 48, 22);
    }
    if (this._isFocused('landing-ticks') && !isSetup) {
      this._drawFocusRing(ctx, c, leftCx - 42, li.floorY - 76, 84, 96, 14);
      this._drawFocusRing(ctx, c, rightCx - 42, ri.floorY - 76, 84, 96, 14);
    }
    if (this._isFocused('air-dots') && !isSetup) {
      this._drawFocusRing(ctx, c, li.x0 + 2, li.y0 + 2, li.w - 4, li.h - 4, 10);
      this._drawFocusRing(ctx, c, ri.x0 + 2, ri.y0 + 2, ri.w - 4, ri.h - 4, 10);
    }
    if (this._isFocused('flutter-trail') && !isSetup) {
      this._drawFocusRing(ctx, c, leftCx - 38, li.topDropY - 8, 76, li.floorY - li.topDropY + 16, 12);
    }

    drawVignette(ctx, c, 0.7);
  }
}
