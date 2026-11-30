// WalkRunTimingScene.js - Indoor tiled corridor with 0..10 m floor ruler, parallel moving
// walkway belt with sliding slats, stopwatch, Anu (SimFigure), and Floor / Belt report cards.
// Serves L01 s04 (3 beats + WORLDS + breakIt), q01 (setupMode:'cancel_setup' + whatIf:'belt_cancel'),
// and d01 (world:'belt_cancel', 2 beats). D17 exact speeds: walk=1.0, run=2.0, belt=+-1.0 m/s.
// Theme tokens ONLY. CONTINUOUS = false (every run bounded and settles cleanly at rest).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, luma, rr, clamp, clamp01, font,
  drawCard, drawShadow,
} from 'simulations/base/kit/SimLook.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import { drawAnu, walkerStep } from '../shared/FramesActors.js';
import { drawArrow, drawBadgePill } from '../shared/FramesArrows.js';
import { strobeStripSpec, drawStrobeStrip, drawStopwatchReadout } from '../shared/FramesStrobe.js';

const STAGE_W = 680;
const STAGE_H = 445;

// 0..10 m corridor ruler (5.0 m mark sits dead-centre at x = 340)
const TRACK_X0 = 46;
const TRACK_X1 = 634;
const TRACK_SPAN_M = 10;
const PX_PER_M = (TRACK_X1 - TRACK_X0) / TRACK_SPAN_M; // 58.8 px/m
const BELT_Y = 216;
const BELT_H = 26;
const FLOOR_Y = 366;
const FIG_H = 98;
const SLAT_SPACING = 34;

// D17 exact physics
const V_WALK = 1.0;
const V_RUN = 2.0;
const V_BELT_MAG = 1.0;
const MARK_M = 5.0;

// Bounded visual playback durations (s) - settle cleanly inside 3 s slide-shots while showing smooth stride
const WALK_VIS_S = 1.85;
const RUN_VIS_S = 1.45;
const PULSE_S = 0.6;
const FOCUS_PULSE_S = 0.6;

const S_SETUP = 10;
const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const MAP2 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
];
const MAP_SETUP = [[{ idx: S_SETUP, dwellMs: null }]];

const isDay = (c) => luma(c.bgDeep) > 0.5;
const fmt1 = (x) => {
  const r = Math.round(x * 10) / 10;
  return Math.abs(r) < 1e-6 ? '0' : r.toFixed(1);
};
const fmtDist = (x) => (Math.round(x * 10) / 10).toFixed(1);

function drawIndoorCorridor(ctx, c) {
  const day = isDay(c);
  // Warm indoor corridor wall (NO outdoor sky or grass!)
  const wall = day ? mix(c.bgSurface, c.s8, 0.08) : mix(c.bgDeep, c.bgSurface, 0.62);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, STAGE_W, FLOOR_Y);

  // Subtle architectural tile grid on corridor wall
  ctx.save();
  ctx.strokeStyle = alpha(c.label, day ? 0.05 : 0.04);
  ctx.lineWidth = 2;
  for (let x = 34; x < STAGE_W; x += 68) {
    ctx.beginPath();
    ctx.moveTo(x, 94);
    ctx.lineTo(x, FLOOR_Y);
    ctx.stroke();
  }
  for (let y = 132; y < FLOOR_Y; y += 54) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(STAGE_W, y);
    ctx.stroke();
  }
  // Subtle dado / baseboard molding along corridor wall
  ctx.fillStyle = alpha(darken(wall, 0.14), 0.65);
  ctx.fillRect(0, FLOOR_Y - 12, STAGE_W, 12);
  ctx.restore();

  // Warm tiled indoor corridor floor band below FLOOR_Y
  const floorTile = day ? mix(c.bgSurface, c.waste, 0.14) : mix(c.bgDeep, c.waste, 0.22);
  ctx.fillStyle = floorTile;
  ctx.fillRect(0, FLOOR_Y, STAGE_W, STAGE_H - FLOOR_Y);
  ctx.strokeStyle = alpha(c.label, 0.1);
  ctx.lineWidth = 2;
  for (let x = TRACK_X0; x <= TRACK_X1 + 1; x += PX_PER_M) {
    ctx.beginPath();
    ctx.moveTo(x, FLOOR_Y);
    ctx.lineTo(x, STAGE_H);
    ctx.stroke();
  }
}

function drawFloorCone(ctx, c, cx, baseY) {
  const coneCol = c.s8;
  ctx.save();
  // Base plate
  rr(ctx, cx - 15, baseY - 6, 30, 8, 3);
  ctx.fillStyle = darken(coneCol, 0.25);
  ctx.fill();
  ctx.strokeStyle = darken(coneCol, 0.5);
  ctx.lineWidth = 2;
  ctx.stroke();
  // Traffic/gym cone body
  ctx.beginPath();
  ctx.moveTo(cx - 11, baseY - 5);
  ctx.lineTo(cx - 3.5, baseY - 32);
  ctx.lineTo(cx + 3.5, baseY - 32);
  ctx.lineTo(cx + 11, baseY - 5);
  ctx.closePath();
  ctx.fillStyle = coneCol;
  ctx.fill();
  ctx.strokeStyle = darken(coneCol, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  // Reflective white/pale band
  ctx.beginPath();
  ctx.moveTo(cx - 7.5, baseY - 15);
  ctx.lineTo(cx - 5.5, baseY - 22);
  ctx.lineTo(cx + 5.5, baseY - 22);
  ctx.lineTo(cx + 7.5, baseY - 15);
  ctx.closePath();
  ctx.fillStyle = lighten(c.bgSurface, 0.3);
  ctx.fill();
  ctx.restore();
  return { x0: cx - 18, y0: baseY - 36, w: 36, h: 42 };
}

export class WalkRunTimingScene extends SimScene {
  static WIDTH = STAGE_W;
  static HEIGHT = STAGE_H;
  static SETTING = 'none';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = {
    0: MAP_SETUP,
    1: MAP_SETUP,
    2: MAP2,
    3: MAP3,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static FOCUS_IDS = ['floor-track', 'stopwatch', 'floor-report', 'belt-lane', 'belt-report', 'floor-cone'];
  static CONTROLS = [
    {
      type: 'segmented', id: 'surface', label: 'Surface',
      options: [{ value: 'floor', label: 'Floor' }, { value: 'belt', label: 'Belt' }],
      value: 'floor',
    },
    {
      type: 'segmented', id: 'pace', label: 'Pace',
      options: [{ value: 'walk', label: 'Walk' }, { value: 'run', label: 'Run' }],
      value: 'walk',
    },
    { type: 'button', id: 'go', label: 'Time it' },
  ];
  static WORLDS = {
    floor_walk:  { label: { en: 'Floor walk' },    params: { surface: 'floor', pace: 'walk', beltDir: 1 } },
    belt_walk:   { label: { en: 'Belt walk' },     params: { surface: 'belt',  pace: 'walk', beltDir: 1 } },
    belt_run:    { label: { en: 'Belt run' },      params: { surface: 'belt',  pace: 'run',  beltDir: 1 } },
    belt_cancel: { label: { en: 'Opposite belt' }, params: { surface: 'belt',  pace: 'walk', beltDir: -1 } },
  };
  static ARIA_LABEL = 'An indoor corridor with a 0 to 10 m floor ruler, a 5 m cone, a parallel moving walkway belt, Anu walking or running, a stopwatch, and Floor and Belt speed report cards.';

  constructor(container, config) {
    super(container, config);
    const cfgWorld = config?.world && WalkRunTimingScene.WORLDS[config.world] ? config.world : null;
    this._pinnedWorld = cfgWorld; // 'belt_cancel' on d01
    this._activeWorld = cfgWorld;

    const initParams = cfgWorld ? WalkRunTimingScene.WORLDS[cfgWorld].params : null;
    this._surface = initParams?.surface ?? 'floor';
    this._pace = initParams?.pace ?? 'walk';
    this._beltDir = initParams?.beltDir ?? 1;

    this._animT = 0;           // visual elapsed time (s)
    this._runToken = null;     // { kind, totalVis }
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

  get isCancelSetup() {
    const mode = this._hostSetupMode();
    return mode === 'cancel_setup' && !this._activeWorld && !this._pinnedWorld;
  }

  get isDetourCancel() {
    return this._pinnedWorld === 'belt_cancel'
      || (this._hostSetupMode() === 'cancel_setup' && this._activeWorld === 'belt_cancel');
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

  _visDur() {
    return this._pace === 'run' ? RUN_VIS_S : WALK_VIS_S;
  }

  _physDur() {
    return this._pace === 'run' ? (MARK_M / V_RUN) : (MARK_M / V_WALK);
  }

  _launchRun(kind = 'run') {
    const totalVis = kind === 'pulse' ? PULSE_S : this._visDur();
    const d = dur(totalVis);
    if (d <= 0) {
      this._animT = totalVis;
      this._runToken = null;
      this.mode = '';
      return;
    }
    this._animT = 0;
    this._runToken = { kind, totalVis };
    this.mode = kind === 'run' ? 'go' : '';
    this.animateFor?.(Math.round((totalVis + 0.3) * 1000));
    this.requestUiUpdate?.();
  }

  enter(stage) {
    if (this.isCancelSetup) {
      this._surface = 'belt';
      this._pace = 'walk';
      this._beltDir = -1;
      this._animT = 0;
      this._runToken = null;
      this.mode = '';
      return;
    }

    if (this.isDetourCancel) {
      this._surface = 'belt';
      this._pace = 'walk';
      this._beltDir = -1;
      if (stage === 0 || stage === S_SETUP) {
        this._launchRun('run');
      } else {
        this._launchRun('pulse');
      }
      return;
    }

    // Main s04 3 beats — sync surface, pace, and host world lever cleanly
    this._beltDir = 1;
    let worldId = 'floor_walk';
    if (stage === 0) {
      this._surface = 'floor';
      this._pace = 'walk';
      worldId = 'floor_walk';
    } else if (stage === 1) {
      this._surface = 'belt';
      this._pace = 'walk';
      worldId = 'belt_walk';
    } else {
      this._surface = 'belt';
      this._pace = 'run';
      worldId = 'belt_run';
    }
    this._activeWorld = worldId;
    if (this.currentWorld?.() !== worldId) {
      this.worldChanged?.(worldId, WalkRunTimingScene.WORLDS[worldId].params, 'beat');
    }
    this._launchRun('run');
  }

  applyWorldParams(rest, worldId) {
    this._activeWorld = worldId;
    if (rest?.surface) this._surface = rest.surface;
    if (rest?.pace) this._pace = rest.pace;
    if (typeof rest?.beltDir === 'number') this._beltDir = rest.beltDir;
    this._launchRun('run');
    this.requestUiUpdate?.();
  }

  worldValues() {
    return { surface: this._surface, pace: this._pace };
  }

  getControlValue(id) {
    if (id === 'surface') return this._surface;
    if (id === 'pace') return this._pace;
    return super.getControlValue(id);
  }

  isControlHidden(id) {
    if (this.isCancelSetup) return true;
    if (this.isDetourCancel) return id !== 'go';
    return super.isControlHidden(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'surface' && (v === 'floor' || v === 'belt')) {
      this._surface = v;
      if (!this.isDetourCancel) this._beltDir = 1;
      this._launchRun('run');
    } else if (id === 'pace' && (v === 'walk' || v === 'run')) {
      this._pace = v;
      if (!this.isDetourCancel) this._beltDir = 1;
      this._launchRun('run');
    } else if (id === 'go') {
      this._launchRun('run');
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const run = this._runToken;
    if (!run) return;
    this._animT = Math.min(run.totalVis, this._animT + d);
    if (this._animT >= run.totalVis) {
      this._animT = run.totalVis;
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

  // Exact D17 physics state at current playback fraction
  _physics() {
    const vLeg = this._pace === 'run' ? V_RUN : V_WALK;
    const vBelt = this._beltDir * V_BELT_MAG;
    const tTotal = MARK_M / vLeg; // 5.0 s walk, 2.5 s run

    let frac = 1;
    let moving = false;
    if (this.isCancelSetup) {
      frac = 0;
      moving = false;
    } else if (this._runToken?.kind === 'run') {
      frac = clamp01(this._animT / Math.max(0.01, this._runToken.totalVis));
      moving = frac < 1;
    } else {
      frac = 1;
      moving = false;
    }

    const tPhys = frac * tTotal;
    const onBelt = this._surface === 'belt';
    const isCancel = onBelt && this._beltDir < 0;

    // Floor-frame velocity of Anu
    const vFloor = onBelt ? (vLeg + vBelt) : vLeg;
    // Belt-frame velocity of Anu
    const vRelBelt = onBelt ? vLeg : (vLeg - vBelt);

    const startM = isCancel ? MARK_M : 0;
    const anuFloorM = clamp(startM + vFloor * tPhys, 0, TRACK_SPAN_M);
    const trackedSlatM = clamp(startM + vBelt * tPhys, 0, TRACK_SPAN_M);
    const beltScrollPx = vBelt * tPhys * PX_PER_M;

    const floorDist = Math.abs(vFloor) * tPhys;
    const beltDist = Math.abs(vRelBelt) * tPhys;
    const floorSpeed = Math.abs(vFloor);
    const beltSpeed = Math.abs(vRelBelt);

    const wStep = walkerStep(moving ? vLeg : 0, 0, tPhys, FIG_H, PX_PER_M);

    return {
      vLeg, vBelt, tTotal, tPhys, frac, moving, onBelt, isCancel,
      anuFloorM, trackedSlatM, beltScrollPx,
      floorDist, beltDist, floorSpeed, beltSpeed,
      walkPhase: wStep.phase,
    };
  }

  _drawReportCard(ctx, c, x, y, w, h, title, distM, speedMs, accent, pulseAlpha = 0) {
    drawCard(ctx, c, x, y, w, h, 1, { accent });
    if (pulseAlpha > 0.01) {
      ctx.save();
      rr(ctx, x - 2, y - 2, w + 4, h + 4, 14);
      ctx.strokeStyle = alpha(accent, 0.7 * pulseAlpha);
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(title, x + w * 0.5, y + 24);

    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = c.label;
    ctx.fillText(`${fmtDist(distM)} m | ${fmt1(speedMs)} m/s`, x + w * 0.5, y + 58);
    ctx.restore();
    return { x0: x, y0: y, w, h };
  }

  _drawBeltLane(ctx, c, st) {
    const x0 = TRACK_X0 - 8;
    const w = (TRACK_X1 - TRACK_X0) + 16;
    const y0 = BELT_Y;
    const h = BELT_H;
    const metal = mix(c.waste, c.glass, 0.25);
    const beltCol = darken(mix(c.bgDeep, c.waste, 0.35), isDay(c) ? 0.12 : 0.2);

    ctx.save();
    // Outer metal housing with lip
    rr(ctx, x0, y0 + 3, w, h, 10);
    ctx.fillStyle = darken(metal, 0.44);
    ctx.fill();
    rr(ctx, x0, y0, w, h, 10);
    ctx.fillStyle = metal;
    ctx.fill();
    ctx.strokeStyle = darken(metal, 0.45);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Inner moving conveyor surface with sliding slats
    const ix = x0 + 6, iy = y0 + 5, iw = w - 12, ih = h - 10;
    rr(ctx, ix, iy, iw, ih, 6);
    ctx.fillStyle = beltCol;
    ctx.fill();

    ctx.save();
    rr(ctx, ix, iy, iw, ih, 6);
    ctx.clip();
    const off = ((st.beltScrollPx % SLAT_SPACING) + SLAT_SPACING) % SLAT_SPACING;
    ctx.strokeStyle = alpha(lighten(beltCol, 0.45), 0.45);
    ctx.lineWidth = 3;
    for (let sx = ix - SLAT_SPACING + off; sx < ix + iw + SLAT_SPACING; sx += SLAT_SPACING) {
      ctx.beginPath();
      ctx.moveTo(sx, iy + 1);
      ctx.lineTo(sx, iy + ih - 1);
      ctx.stroke();
    }

    // Highlighted tracked belt slat (rides right beside Anu on floor_walk; slides 5 m back on belt_cancel!)
    if (!this.isCancelSetup) {
      const slatX = TRACK_X0 + st.trackedSlatM * PX_PER_M;
      rr(ctx, slatX - 7, iy + 1, 14, ih - 2, 4);
      ctx.fillStyle = c.gold;
      ctx.fill();
      ctx.strokeStyle = darken(c.gold, 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();

    // Direction tag below right end of belt (suppressed in cancel_setup where dedicated arrow + pill appear;
    // softened on floor_walk so it does not compete with the floor focus)
    if (!this.isCancelSetup) {
      const dirTag = this._beltDir < 0 ? 'Belt: 1 m/s left' : 'Belt: 1 m/s right';
      drawBadgePill(ctx, c, dirTag, 536, y0 + h + 24, {
        bg: st.onBelt ? c.s4 : c.raised,
        alpha: st.onBelt ? 1 : 0.55,
        size: 26,
        frame: { x: 10, y: 100, w: STAGE_W - 20, h: STAGE_H - 110 },
      });
    }

    ctx.restore();
    return { x0, y0: y0 - 6, w, h: h + 12 };
  }

  draw(ctx, c) {
    drawIndoorCorridor(ctx, c);
    const st = this._physics();

    // Floor ruler (0..10 m) via shared FramesStrobe.drawStrobeStrip
    const floorSpec = strobeStripSpec({
      from: 0, to: TRACK_SPAN_M, x0: TRACK_X0, x1: TRACK_X1, y0: FLOOR_Y,
    });
    drawStrobeStrip(ctx, c, floorSpec, { kind: 'track', every: 2, unit: 'm', size: 26 });

    // Moving walkway belt lane
    const beltBox = this._drawBeltLane(ctx, c, st);

    // 5 m floor cone at x = 340 (data-narr="floor-cone")
    const coneX = floorSpec.toPx(MARK_M);
    const coneBox = drawFloorCone(ctx, c, coneX, FLOOR_Y + 2);

    // Vertical alignment guide on belt_cancel (shows Anu stays locked beside the 5 m floor cone!)
    if (st.isCancel || this.isCancelSetup) {
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = alpha(c.s8, 0.72);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(coneX, BELT_Y + BELT_H + 4);
      ctx.lineTo(coneX, FLOOR_Y - 34);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Vertical alignment guide on floor_walk when belt slat rides beside Anu
    if (!this.isCancelSetup && !st.onBelt && this._pace === 'walk' && this._beltDir > 0) {
      const ax = floorSpec.toPx(st.anuFloorM);
      ctx.save();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = alpha(c.gold, 0.7);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(ax, BELT_Y + BELT_H + 2);
      ctx.lineTo(ax, FLOOR_Y - FIG_H - 4);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Anu (FramesActors.drawAnu) on active lane
    const anuX = floorSpec.toPx(st.anuFloorM);
    const anuY = st.onBelt ? (BELT_Y + 4) : FLOOR_Y;
    const poseKind = this._pace === 'run' ? 'run' : 'walk';
    const anuPose = st.moving
      ? { name: poseKind, phase: st.walkPhase }
      : 'stand';
    drawShadow(ctx, c, anuX, anuY + 2, 22, 5, 0.65);
    drawAnu(ctx, c, {
      x: anuX,
      y: anuY,
      height: FIG_H,
      facing: 1,
      pose: anuPose,
      mood: st.moving ? (this._pace === 'run' ? 'effort' : 'happy') : 'smile',
      noShadow: true,
    });

    // q01 setupMode: "cancel_setup" -> show opposite 1 m/s arrows only, ZERO floor speed readout!
    if (this.isCancelSetup) {
      drawArrow(ctx, c, {
        x: coneX - 24, y: BELT_Y - FIG_H - 18,
        dx: 92, dy: 0,
        kind: 'velocity', width: 12,
        label: 'Walk: 1 m/s', labelSize: 26, labelSide: -1,
        frame: { x: 10, y: 12, w: STAGE_W - 20, h: 120 },
      });
      drawArrow(ctx, c, {
        x: coneX + 46, y: BELT_Y + BELT_H + 24,
        dx: -102, dy: 0,
        col: c.s4, width: 12,
      });
      drawBadgePill(ctx, c, 'Belt: 1 m/s back', 524, BELT_Y + BELT_H + 24, {
        bg: c.s4, size: 26,
        frame: { x: 10, y: BELT_Y + BELT_H + 2, w: STAGE_W - 20, h: 90 },
      });
      drawBadgePill(ctx, c, '5 m mark', coneX, FLOOR_Y - 52, {
        bg: c.raised, size: 26,
      });
      return;
    }

    // Top band: Floor report | Stopwatch | Belt report
    const pulseA = this._runToken?.kind === 'pulse'
      ? Math.sin(clamp01(this._animT / PULSE_S) * Math.PI)
      : 0;
    const floorCardBox = this._drawReportCard(
      ctx, c, 14, 10, 232, 80,
      'Floor report', st.floorDist, st.floorSpeed, c.s3, pulseA,
    );
    const watchBox = drawStopwatchReadout(ctx, c, {
      x: 340, y: 52, w: 146, h: 56,
      seconds: st.tPhys,
      text: `${st.tPhys.toFixed(1)} s`,
      size: 28,
    });
    const beltCardBox = this._drawReportCard(
      ctx, c, 434, 10, 232, 80,
      'Belt report', st.beltDist, st.beltSpeed, c.s4, pulseA,
    );

    // Focus cue rings for all 6 registered data-narr IDs
    if (this._isFocused('floor-track')) {
      this._drawFocusRing(ctx, c, TRACK_X0 - 10, FLOOR_Y - 12, TRACK_X1 - TRACK_X0 + 20, 62, 12);
    }
    if (this._isFocused('stopwatch') && watchBox) {
      this._drawFocusRing(ctx, c, watchBox.x0, watchBox.y0, watchBox.w, watchBox.h, 14);
    }
    if (this._isFocused('floor-report') && floorCardBox) {
      this._drawFocusRing(ctx, c, floorCardBox.x0, floorCardBox.y0, floorCardBox.w, floorCardBox.h, 14);
    }
    if (this._isFocused('belt-lane') && beltBox) {
      this._drawFocusRing(ctx, c, beltBox.x0, beltBox.y0, beltBox.w, beltBox.h, 12);
    }
    if (this._isFocused('belt-report') && beltCardBox) {
      this._drawFocusRing(ctx, c, beltCardBox.x0, beltCardBox.y0, beltCardBox.w, beltCardBox.h, 14);
    }
    if (this._isFocused('floor-cone') && coneBox) {
      this._drawFocusRing(ctx, c, coneBox.x0 - 4, coneBox.y0 - 4, coneBox.w + 8, coneBox.h + 8, 12);
    }
  }

  testState() {
    const st = this._physics();
    return {
      stage: this.stage,
      surface: this._surface,
      pace: this._pace,
      beltDir: this._beltDir,
      setup: this.isCancelSetup,
      world: this.currentWorld?.() ?? this._activeWorld,
      running: !!this._runToken,
      t: Number(st.tPhys.toFixed(1)),
      floor: { d: Number(st.floorDist.toFixed(1)), v: Number(st.floorSpeed.toFixed(1)) },
      belt: { d: Number(st.beltDist.toFixed(1)), v: Number(st.beltSpeed.toFixed(1)) },
    };
  }
}
