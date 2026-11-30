// FrameSwitchScene.js - Interactive Road / Bus camera switch with unified actors
// (drawCityBus cutaway + clean right interior window bay + SimFigure standing passenger + roof bob),
// exact cancelling arrows (W = 114 px constant, T_x = F_pseudo = 11.4*|a| px, T = hypot(W, T_x)),
// real camera switch (road posts fixed vs streaming past windows), static WORLDS, SEEKABLE, Focus cues.
// Serves L04 s04 (3 beats), q01 (setupMode:'brake' + whatIf road_brake), d01 (road_brake 2 beats),
// d02 (bus_brake 2 beats), and q02 (Teach Quill accelerating setup + cardBeat 0, 1, 2).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, luma, rr, clamp, clamp01, lerp,
  drawBackdrop,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import {
  drawCityBus, bobAngle, bobEquilibriumAngle, frameTransform,
} from '../shared/FramesVehicles.js';
import { drawStandingPassenger, lurchAngle } from '../shared/FramesActors.js';
import {
  drawArrow, drawBadgePill, arrowCol,
} from '../shared/FramesArrows.js';

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const FALL_RATE = 10; // internal fall rate, never printed
const A_MIN = -4;
const A_MAX = 4;
const A_STEP = 0.5;
const A_DEF = 2;

const W_PX = 114;        // constant weight arrow length (px)
const TX_SCALE = 11.4;   // exact T_x = F_pseudo = W_PX * |a| / 10 -> T = hypot(W_PX, T_x)

const ROAD_RUN_S = 2.4;
const CAM_LOCK_S = 0.7;
const BUS_RUN_S = 1.6;
const BRAKE_BUS_RUN_S = 1.8;
const PSEUDO_GROW_S = 0.65;
const HIGHLIGHT_S = 0.55;
const MORPH_S = 0.4;
const FOCUS_PULSE_S = 0.6;

const STAGE_W = 680;
const STAGE_H = 450;
const ROAD_Y = 356;
const BUS_LEN = 446;
const BUS_CENTRE_X = 324;
const X_START_ACCEL = 236;
const X_END_ACCEL = 438;
const X_START_BRAKE = 236;
const X_END_BRAKE = 430;
const PEND_LEN = 66;
const BOB_R = 12;
const HOOK_FRAC = 0.27;
const POST_SPACING = 150;
const DASH_PERIOD = 52;

const S_SETUP = 99;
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
const paleOf = (c) => darken(luma(c.label) > luma(c.bgSurface) ? c.label : c.bgSurface, 0.06);
const steelOf = (c) => (isDay(c) ? lighten(mix(c.waste, c.glass, 0.3), 0.3) : lighten(mix(c.waste, c.glass, 0.3), 0.14));

function fmtSignedAcc(a) {
  const abs = Number.isInteger(a) ? `${Math.abs(a)}.0` : Math.abs(a).toFixed(1);
  if (a > 0.05) return `+${abs}`;
  if (a < -0.05) return `\u2212${abs}`;
  return '0.0';
}

function drawWorldRoad(ctx, c, y, camWorldPx) {
  const postCol = mix(c.waste, c.bgSurface, isDay(c) ? 0.34 : 0.22);

  // Roadside marker posts positioned in world coordinates via frameTransform
  ctx.save();
  const baseIdx = Math.floor((camWorldPx - 420) / POST_SPACING);
  for (let i = baseIdx; i <= baseIdx + 8; i++) {
    const sx = frameTransform(i * POST_SPACING, camWorldPx, BUS_CENTRE_X, 1);
    if (sx < -30 || sx > 710) continue;
    rr(ctx, sx - 5, y - 92, 10, 92, 3);
    ctx.fillStyle = alpha(postCol, 0.55);
    ctx.fill();
    rr(ctx, sx - 12, y - 88, 24, 14, 4);
    ctx.fillStyle = alpha(c.gold, 0.62);
    ctx.fill();
  }

  // Asphalt road slab
  const base = mix(c.bgDeep, c.label, isDay(c) ? 0.28 : 0.18);
  rr(ctx, 12, y + 4, 656, 30, 8);
  ctx.fillStyle = darken(base, 0.42);
  ctx.fill();
  rr(ctx, 12, y, 656, 30, 8);
  ctx.fillStyle = base;
  ctx.fill();
  ctx.fillStyle = alpha(lighten(base, 0.42), 0.72);
  ctx.fillRect(18, y + 2, 644, 3);

  ctx.save();
  rr(ctx, 16, y + 4, 648, 22, 5);
  ctx.clip();
  ctx.fillStyle = alpha(c.gold, 0.9);
  const off = ((camWorldPx % DASH_PERIOD) + DASH_PERIOD) % DASH_PERIOD;
  for (let x = 16 - off; x < 680 + DASH_PERIOD; x += DASH_PERIOD) {
    rr(ctx, x, y + 13, 28, 4.5, 2.5);
    ctx.fill();
  }
  ctx.restore();

  rr(ctx, 12, y, 656, 30, 8);
  ctx.strokeStyle = darken(base, 0.45);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

// Draws a clean, uncrowded pale interior window bay over the right cabin seats so the bob
// and force arrows sit against a calm backdrop with zero seat clutter, then draws the roof pendulum.
function drawCleanPendulumBay(ctx, c, bus, busX, roadY, L, o) {
  const f = bus.f ?? 1;
  const col = c.s6;
  const wall = mix(paleOf(c), col, 0.08);
  const glass = mix(c.glass, paleOf(c), isDay(c) ? 0.55 : 0.22);
  const metal = mix(paleOf(c), c.label, 0.35);
  const steel = steelOf(c);

  const yt = -0.4 * L;
  const iy0 = roadY + yt + 0.025 * L;
  const floorY = roadY - 0.12 * L;
  const bayX0 = busX + 0.095 * L;
  const bayX1 = busX + 0.458 * L;
  const bayW = bayX1 - bayX0;
  const bayH = floorY - iy0;

  ctx.save();
  // Clean open interior cabin wall over right bay (replaces overlapping blue seats behind arrows)
  rr(ctx, bayX0, iy0 + 2, bayW, bayH - 3, 6);
  ctx.fillStyle = wall;
  ctx.fill();
  ctx.save();
  rr(ctx, bayX0, iy0 + 2, bayW, bayH - 3, 6);
  ctx.clip();
  // Soft lower wall band & subtle panoramic rear window panes (low contrast so arrows dominate)
  const winY = roadY + yt + 0.055 * L;
  const winH = 0.095 * L;
  ctx.fillStyle = darken(wall, 0.08);
  ctx.fillRect(bayX0, winY + winH + 0.025 * L, bayW, bayH);
  const panes = 2;
  const gap = 8;
  const pw = (bayW - 18 - gap) / panes;
  for (let i = 0; i < panes; i++) {
    const px = bayX0 + 9 + i * (pw + gap);
    rr(ctx, px, winY, pw, winH, 5);
    ctx.fillStyle = alpha(glass, isDay(c) ? 0.48 : 0.35);
    ctx.fill();
    ctx.strokeStyle = alpha(darken(wall, 0.3), 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  // Floor strip & ceiling rail continuity
  ctx.fillStyle = darken(wall, 0.3);
  ctx.fillRect(bayX0, floorY - 0.012 * L, bayW, 0.012 * L);
  const barY = iy0 + 0.018 * L;
  ctx.strokeStyle = darken(metal, 0.2);
  ctx.lineWidth = Math.max(3, 0.01 * L);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(bayX0 - 4, barY);
  ctx.lineTo(bayX1 - 6, barY);
  ctx.stroke();
  ctx.restore();

  // Subtle bay divider post between standing space and pendulum bay
  ctx.strokeStyle = alpha(darken(wall, 0.35), 0.45);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bayX0, iy0 + 4);
  ctx.lineTo(bayX0, floorY - 3);
  ctx.stroke();

  // Ceiling hook bracket + hanging pendulum bob
  const hookX = busX + f * (o.hookFrac ?? HOOK_FRAC) * L;
  const hookY = iy0 + 0.022 * L;
  rr(ctx, hookX - 9, hookY - 4, 18, 8, 3);
  ctx.fillStyle = steel;
  ctx.fill();
  ctx.strokeStyle = darken(steel, 0.42);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hookX, hookY + 5, 4.5, 0, TAU);
  ctx.fillStyle = darken(steel, 0.2);
  ctx.fill();
  ctx.strokeStyle = darken(steel, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();

  const pLen = o.len ?? PEND_LEN;
  const bobR = o.bobR ?? BOB_R;
  const ang = o.angle ?? 0;
  const bx = hookX - f * Math.sin(ang) * pLen;
  const by = hookY + 5 + Math.cos(ang) * pLen;

  if (o.showVertical) {
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.65);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hookX, hookY + 5);
    ctx.lineTo(hookX, hookY + 5 + pLen + bobR);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.strokeStyle = darken(c.label, 0.2);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hookX, hookY + 5);
  ctx.lineTo(bx, by);
  ctx.stroke();

  const bCol = c.gold;
  ctx.beginPath();
  ctx.arc(bx, by, bobR, 0, TAU);
  ctx.fillStyle = bCol;
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  ctx.arc(bx, by, bobR, 0, TAU);
  ctx.clip();
  ctx.beginPath();
  ctx.arc(bx, by, bobR, 0, TAU);
  ctx.arc(bx - bobR * 0.24, by - bobR * 0.24, bobR * 0.96, 0, TAU, true);
  ctx.fillStyle = darken(bCol, 0.22);
  ctx.fill('evenodd');
  ctx.restore();
  ctx.beginPath();
  ctx.arc(bx - bobR * 0.28, by - bobR * 0.3, bobR * 0.22, 0, TAU);
  ctx.fillStyle = alpha(lighten(bCol, 0.55), 0.85);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(bx, by, bobR, 0, TAU);
  ctx.strokeStyle = darken(bCol, 0.45);
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.restore();
  return {
    hook: { x: hookX, y: hookY + 5 },
    bob: { x: bx, y: by, r: bobR },
  };
}

function drawExactHorizArrow(ctx, c, x, y, dx, kind, grow = 1, colOverride = null) {
  const g = clamp01(grow);
  if (g <= 0.02 || Math.abs(dx) < 0.5) return { tail: { x, y }, tip: { x, y }, len: 0 };
  const gx = dx * g;
  const len = Math.abs(gx);
  const col = colOverride ?? arrowCol(c, kind);
  // Crisp surface backing halo so horizontal arrows read clearly against the interior bay
  ctx.save();
  ctx.strokeStyle = alpha(c.bgSurface, 0.88);
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + gx, y);
  ctx.stroke();
  ctx.restore();
  if (len >= 16) {
    return drawArrow(ctx, c, {
      x, y, dx: gx, dy: 0,
      kind, col, width: 11, dot: false,
    });
  }
  const s = gx >= 0 ? 1 : -1;
  const tipX = x + gx;
  const hl = Math.min(len * 0.62, 10);
  const bx = tipX - s * hl;
  const rim = darken(col, 0.46);
  ctx.save();
  if (kind === 'pseudo') {
    ctx.strokeStyle = alpha(col, 0.35);
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tipX, y); ctx.stroke();
  }
  ctx.strokeStyle = col;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, y); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(tipX, y);
  ctx.lineTo(bx, y - 6.5);
  ctx.lineTo(bx, y + 6.5);
  ctx.closePath();
  ctx.fillStyle = col;
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  return { tail: { x, y }, tip: { x: tipX, y }, len };
}

export class FrameSwitchScene extends SimScene {
  static WIDTH = STAGE_W;
  static HEIGHT = STAGE_H;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = {
    0: MAP_SETUP,
    1: MAP_SETUP,
    2: MAP2,
    3: MAP3,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static SEEKABLE = true;
  static IRIS = false;
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static FOCUS_IDS = [
    'camera-badge', 'real-arrows', 'net-arrow', 'bob',
    'unbalanced-tag', 'pseudo-arrow', 'passenger',
  ];
  static WORLDS = {
    road_accel: { label: { en: 'Road: accel' }, params: { view: 'road', a: 2.0 } },
    bus_accel:  { label: { en: 'Bus: accel' },  params: { view: 'bus',  a: 2.0 } },
    road_brake: { label: { en: 'Road: brake' }, params: { view: 'road', a: -3.0 } },
    bus_brake:  { label: { en: 'Bus: brake' },  params: { view: 'bus',  a: -3.0 } },
  };
  static ARIA_LABEL = 'Switch between the road camera and the inside-the-bus camera as a bus accelerates or brakes, comparing the two real forces with the pseudo force that appears only inside the accelerating bus frame.';
  static CONTROLS = [
    { type: 'slider', id: 'a', label: 'Bus acceleration', min: A_MIN, max: A_MAX, step: A_STEP, value: A_DEF, suffix: ' m/s\u00b2' },
    { type: 'button', id: 'run', label: 'Play' },
  ];

  constructor(container, config) {
    super(container, config);
    const cfgWorld = config?.world && FrameSwitchScene.WORLDS[config.world] ? config.world : null;
    this._pinnedWorld = cfgWorld; // e.g. 'road_brake' on d01, 'bus_brake' on d02
    this._activeWorld = cfgWorld; // also set by setWorld() from lever or q01 whatIf
    this._seekDriven = false;     // set true when q02 cardBeat seeks beats 0/1/2
    this._hasFiniteBeats = false;

    const initW = cfgWorld ? FrameSwitchScene.WORLDS[cfgWorld].params : null;
    const isBrakeSetup = this._hostSetupMode() === 'brake';
    this._view = initW ? initW.view : 'road';
    this._a = initW ? initW.a : (isBrakeSetup ? -3.0 : A_DEF);
    this._dispA = this._a;
    this._aMorph = null;
    this._animT = 0;
    this._showPseudoOverride = null; // null = follow stage, true/false when user picks world lever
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

  get setupNoArrows() {
    return this._hostSetupMode() === 'brake'
      && !this._pinnedWorld
      && !this._activeWorld
      && !this._seekDriven;
  }

  get isQ02Setup() {
    const isSetup = this.hostRole === 'setup' || this.config?.role === 'setup';
    return isSetup
      && this._hostSetupMode() !== 'brake'
      && !this._pinnedWorld
      && !this._activeWorld
      && !this._seekDriven;
  }

  get modeKind() {
    if (this.setupNoArrows) return 'q01_setup';
    const isDetourOrSetup = this.hostRole === 'setup'
      || this.config?.role === 'setup'
      || this.stage === S_SETUP
      || this.beatCount === 0
      || this.beatCount === 2
      || this.beatCount >= Number.MAX_SAFE_INTEGER;
    if (this._pinnedWorld === 'road_brake' || (isDetourOrSetup && this._activeWorld === 'road_brake')) {
      return 'd01_road_brake';
    }
    if (this._pinnedWorld === 'bus_brake' || (isDetourOrSetup && this._activeWorld === 'bus_brake')) {
      return 'd02_bus_brake';
    }
    return 's04_main';
  }

  // Supports q02 cardBeat seeking (0, 1, 2) even on role:'setup' mounts
  seek(beat, ms = 0) {
    const b = clamp(Math.trunc(Number.isFinite(beat) ? beat : 0), 0, 2);
    this._seekDriven = true;
    this._pinnedWorld = null;
    this._activeWorld = null;
    this._showPseudoOverride = null;
    super.onBeatChange(b, 3);
    if (b === this.stage) this.enter(b);
    if (Number.isFinite(ms) && ms > 0) {
      this._animT = Math.min(this._stageDuration(), ms / 1000);
    }
    this.animateFor?.(900);
    this.requestUiUpdate?.();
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

  applyWorldParams(rest, worldId) {
    const spec = FrameSwitchScene.WORLDS[worldId]?.params;
    this._activeWorld = worldId;
    if (rest?.view) this._view = rest.view;
    else if (spec?.view) this._view = spec.view;

    const targetA = rest?.a ?? spec?.a;
    if (typeof targetA === 'number' && Number.isFinite(targetA)) {
      this._a = clamp(targetA, A_MIN, A_MAX);
      this._dispA = this._a;
      this._aMorph = null;
    }

    // In s04 lever mode: bus worlds show pseudo arrow when on Beat 2 (or braking world), road worlds never do
    if (this.modeKind === 's04_main') {
      if (this._view === 'road') this._showPseudoOverride = false;
      else if (worldId === 'bus_brake' || this.stage === 2) this._showPseudoOverride = true;
      else this._showPseudoOverride = (this.stage === 2);
    }

    const total = this._stageDuration();
    this._animT = dur(total) > 0 ? 0 : total;
    if (dur(total) > 0) this.animateFor?.(Math.round((total + 0.3) * 1000));
    this.requestUiUpdate?.();
  }

  _stageDuration() {
    const mode = this.modeKind;
    if (mode === 'q01_setup' || this.isQ02Setup) return 0;
    const isFirst = this.stage === 0 || this.stage === S_SETUP;
    if (mode === 'd01_road_brake') return isFirst ? ROAD_RUN_S : HIGHLIGHT_S;
    if (mode === 'd02_bus_brake') return isFirst ? (CAM_LOCK_S + BRAKE_BUS_RUN_S) : PSEUDO_GROW_S;
    // s04_main (or world-lever override)
    if (this._view === 'road') return ROAD_RUN_S;
    if (this.stage === 1) return CAM_LOCK_S + BUS_RUN_S;
    if (this.stage === 2) return PSEUDO_GROW_S;
    return CAM_LOCK_S + BUS_RUN_S;
  }

  enter(stage) {
    this._aMorph = null;
    this._showPseudoOverride = null;
    const mode = this.modeKind;

    if (mode === 'q01_setup') {
      this._view = 'road';
      this._a = -3.0;
      this._dispA = -3.0;
      this._animT = 0;
      return;
    }

    if (mode === 'd01_road_brake') {
      this._view = 'road';
      this._a = -3.0;
      this._dispA = -3.0;
      const total = this._stageDuration();
      this._animT = dur(total) > 0 ? 0 : total;
      if (dur(total) > 0) this.animateFor?.(Math.round((total + 0.3) * 1000));
      return;
    }

    if (mode === 'd02_bus_brake') {
      this._view = 'bus';
      this._a = -3.0;
      this._dispA = -3.0;
      const total = this._stageDuration();
      this._animT = dur(total) > 0 ? 0 : total;
      if (dur(total) > 0) this.animateFor?.(Math.round((total + 0.3) * 1000));
      return;
    }

    // s04_main beats 0, 1, 2 (and q02 accelerating setup where stage === S_SETUP)
    if (stage === 0 || stage === S_SETUP) {
      this._view = 'road';
      this._a = A_DEF;
    } else if (stage === 1) {
      this._view = 'bus';
      this._a = A_DEF;
    } else {
      this._view = 'bus';
      this._a = A_DEF;
    }
    this._dispA = this._a;
    const total = this._stageDuration();
    this._animT = dur(total) > 0 ? 0 : total;
    if (dur(total) > 0) this.animateFor?.(Math.round((total + 0.3) * 1000));
  }

  _playMotion() {
    if (this.setupNoArrows || this.isQ02Setup) return;
    const total = this._stageDuration();
    if (dur(total) <= 0) return;
    this._animT = 0;
    this.animateFor?.(Math.round((total + 0.3) * 1000));
  }

  update(d) {
    if (this._aMorph) {
      this._aMorph.t += d;
      const u = clamp01(this._aMorph.t / Math.max(0.01, this._aMorph.dur));
      const s = u * u * (3 - 2 * u);
      this._dispA = lerp(this._aMorph.from, this._aMorph.to, s);
      if (u >= 1) {
        this._dispA = this._aMorph.to;
        this._aMorph = null;
      }
    }
    const total = this._stageDuration();
    if (total > 0 && this._animT < total) {
      this._animT = Math.min(total, this._animT + d);
    }
  }

  busy() {
    if (this._aMorph) return true;
    const total = this._stageDuration();
    if (total > 0 && this._animT < total) return true;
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

  // Computes exact deterministic bus screen position, world camera offset, bob angle, and passenger lean
  _frameState() {
    const mode = this.modeKind;
    const a = this._dispA;
    const eqBob = bobEquilibriumAngle(a, FALL_RATE);
    const eqLean = lurchAngle(a, 4.0, { maxTilt: 0.25 });

    if (mode === 'q01_setup') {
      return {
        busX: BUS_CENTRE_X,
        camWorldPx: 0,
        rollM: 0,
        bobRad: eqBob,
        leanRad: eqLean,
        ghostX: null,
        pseudoGrow: 0,
        showRealArrows: false,
        showNetArrow: false,
        showUnbalanced: false,
        showBalanced: false,
        showEmptyHighlight: false,
      };
    }

    if (mode === 'd01_road_brake') {
      if (this.stage === 0 || this.stage === S_SETUP) {
        const u = clamp01(this._animT / ROAD_RUN_S);
        // Smooth braking deceleration: x(u) = x0 + dx * (2u - u^2), velocity drops linearly to 0
        const brakeFrac = 2 * u - u * u;
        const busX = lerp(X_START_BRAKE, X_END_BRAKE, brakeFrac);
        const ghostShift = Math.min(76, (X_END_BRAKE - X_START_BRAKE) * (u * u) * 0.45);
        return {
          busX,
          camWorldPx: 0,
          rollM: (busX - X_START_BRAKE) / 28,
          bobRad: bobAngle(a, this._animT, { zeta: 0.36, omega: 4.5, settleT: ROAD_RUN_S }),
          leanRad: lurchAngle(a, this._animT, { maxTilt: 0.25, zeta: 0.44, omega: 5.0, settleT: 2.2 }),
          ghostX: busX + ghostShift,
          pseudoGrow: 0,
          showRealArrows: false,
          showNetArrow: false,
          showUnbalanced: false,
          showBalanced: false,
          showEmptyHighlight: false,
        };
      }
      return {
        busX: X_END_BRAKE,
        camWorldPx: 0,
        rollM: (X_END_BRAKE - X_START_BRAKE) / 28,
        bobRad: eqBob,
        leanRad: eqLean,
        ghostX: null,
        pseudoGrow: 0,
        showRealArrows: false,
        showNetArrow: false,
        showUnbalanced: false,
        showBalanced: false,
        showEmptyHighlight: true,
      };
    }

    if (mode === 'd02_bus_brake') {
      if (this.stage === 0 || this.stage === S_SETUP) {
        const lockU = clamp01(this._animT / CAM_LOCK_S);
        const lockS = lockU * lockU * (3 - 2 * lockU);
        const runT = Math.max(0, this._animT - CAM_LOCK_S);
        const runU = clamp01(runT / BRAKE_BUS_RUN_S);
        const camWorldPx = 290 * (2 * runU - runU * runU);
        return {
          busX: lerp(398, BUS_CENTRE_X, lockS),
          camWorldPx,
          rollM: camWorldPx / 28,
          bobRad: bobAngle(a, runT, { zeta: 0.36, omega: 4.5, settleT: BRAKE_BUS_RUN_S }),
          leanRad: lurchAngle(a, runT, { maxTilt: 0.25, zeta: 0.44, omega: 5.0, settleT: 1.7 }),
          ghostX: null,
          pseudoGrow: 0,
          showRealArrows: true,
          showNetArrow: false,
          showUnbalanced: false,
          showBalanced: false,
          showEmptyHighlight: false,
        };
      }
      const pGrow = dur(PSEUDO_GROW_S) > 0 ? clamp01(this._animT / PSEUDO_GROW_S) : 1;
      return {
        busX: BUS_CENTRE_X,
        camWorldPx: 290,
        rollM: 290 / 28,
        bobRad: eqBob,
        leanRad: eqLean,
        ghostX: null,
        pseudoGrow: pGrow,
        showRealArrows: true,
        showNetArrow: false,
        showUnbalanced: false,
        showBalanced: false,
        showEmptyHighlight: false,
      };
    }

    // s04_main (Road view vs Bus view, accel or braking; also q02 accelerating setup)
    if (this.isQ02Setup) {
      return {
        busX: BUS_CENTRE_X,
        camWorldPx: 0,
        rollM: 0,
        bobRad: eqBob,
        leanRad: eqLean,
        ghostX: null,
        pseudoGrow: 0,
        showRealArrows: true,
        showNetArrow: true,
        showUnbalanced: false,
        showBalanced: false,
        showEmptyHighlight: false,
      };
    }

    const isRoad = this._view === 'road';
    const isBrake = a < -0.05;
    if (isRoad) {
      const u = clamp01(this._animT / ROAD_RUN_S);
      const frac = isBrake ? (2 * u - u * u) : (u * u);
      const x0 = isBrake ? X_START_BRAKE : X_START_ACCEL;
      const x1 = isBrake ? X_END_BRAKE : X_END_ACCEL;
      const busX = lerp(x0, x1, frac);
      return {
        busX,
        camWorldPx: 0,
        rollM: (busX - x0) / 28,
        bobRad: eqBob,
        leanRad: eqLean,
        ghostX: null,
        pseudoGrow: 0,
        showRealArrows: true,
        showNetArrow: Math.abs(a) > 0.05,
        showUnbalanced: false,
        showBalanced: false,
        showEmptyHighlight: false,
      };
    }

    // Bus view in s04_main
    const wantsPseudo = this._showPseudoOverride !== null
      ? this._showPseudoOverride
      : (this.stage === 2);

    if (!wantsPseudo) {
      const lockU = clamp01(this._animT / CAM_LOCK_S);
      const lockS = lockU * lockU * (3 - 2 * lockU);
      const runT = Math.max(0, this._animT - CAM_LOCK_S);
      const runU = clamp01(runT / BUS_RUN_S);
      const frac = isBrake ? (2 * runU - runU * runU) : (runU * runU);
      const camWorldPx = 280 * frac;
      return {
        busX: lerp(398, BUS_CENTRE_X, lockS),
        camWorldPx,
        rollM: camWorldPx / 28,
        bobRad: eqBob,
        leanRad: eqLean,
        ghostX: null,
        pseudoGrow: 0,
        showRealArrows: true,
        showNetArrow: false,
        showUnbalanced: Math.abs(a) > 0.05 && lockU > 0.45,
        showBalanced: false,
        showEmptyHighlight: false,
      };
    }

    const pGrow = dur(PSEUDO_GROW_S) > 0 ? clamp01(this._animT / PSEUDO_GROW_S) : 1;
    return {
      busX: BUS_CENTRE_X,
      camWorldPx: 280,
      rollM: 280 / 28,
      bobRad: eqBob,
      leanRad: eqLean,
      ghostX: null,
      pseudoGrow: Math.abs(a) > 0.05 ? pGrow : 0,
      showRealArrows: true,
      showNetArrow: false,
      showUnbalanced: false,
      showBalanced: pGrow > 0.75 || Math.abs(a) <= 0.05,
      showEmptyHighlight: false,
    };
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'sky' });
    const mode = this.modeKind;
    const a = this._dispA;
    const st = this._frameState();

    drawWorldRoad(ctx, c, ROAD_Y, st.camWorldPx);

    const bus = drawCityBus(ctx, c, {
      x: st.busX,
      y: ROAD_Y,
      length: BUS_LEN,
      inside: true,
      tone: 6,
      seatTone: 1,
      lean: st.leanRad,
      roll: st.rollM,
      pendulum: null,
    });

    // Clear right interior bay behind the bob & arrows (zero seats overlapping arrows)
    const pend = drawCleanPendulumBay(ctx, c, bus, st.busX, ROAD_Y, BUS_LEN, {
      angle: st.bobRad,
      len: PEND_LEN,
      bobR: BOB_R,
      hookFrac: HOOK_FRAC,
      showVertical: true,
    });
    bus.anchors.hook = pend.hook;
    bus.anchors.bob = pend.bob;

    // Ghost inertia silhouette in d01 beat 0 (shows upper body gliding at old steady speed)
    if (st.ghostX != null && Math.abs(st.ghostX - st.busX) > 4) {
      ctx.save();
      ctx.globalAlpha *= 0.34;
      const gX = st.ghostX;
      const floorY = bus.anchors.standing.y;
      drawStandingPassenger(ctx, c, {
        x: gX, y: floorY, height: bus.anchors.figureHeight,
        facing: 1, lurchAngle: 0, noShadow: true,
      });
      ctx.restore();
      drawBadgePill(ctx, c, 'Old steady speed', clamp(st.ghostX + 12, 148, 548), 118, {
        bg: c.s7, size: 26, alpha: 0.92,
      });
    }

    // Unified SimFigure standing passenger inside the bus cutaway
    drawStandingPassenger(ctx, c, { bus, lurchAngle: st.leanRad });

    // Empty-space highlight behind passenger on d01 beat 1 ("Nothing behind")
    if (st.showEmptyHighlight && bus.anchors.standing) {
      const k = dur(HIGHLIGHT_S) > 0 ? clamp01(this._animT / HIGHLIGHT_S) : 1;
      const sx = bus.anchors.standing.x - 58;
      const sy = bus.anchors.standing.y - 68;
      ctx.save();
      ctx.globalAlpha *= k;
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = c.s7;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(sx, sy, 28, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      drawBadgePill(ctx, c, 'Nothing pushes here', 228, 118, { bg: c.s7, size: 26, alpha: k });
    }

    const bob = bus.anchors.bob;
    // Exact cancelling arrows: W = 114 px, T_x = 11.4*a (signed: +right for accel, -left for brake)
    // T = (tx, -W_PX) -> hypot(114, 11.4*a) px. F_pseudo = (-tx, 0) cancels T_x identically to 0.
    const tx = TX_SCALE * a;
    let wArr = null, tArr = null, netArr = null, pseudoArr = null;

    if (st.showRealArrows && bob) {
      wArr = drawArrow(ctx, c, {
        x: bob.x, y: bob.y, dx: 0, dy: W_PX,
        kind: 'gravity', width: 10, dot: true,
      });
      tArr = drawArrow(ctx, c, {
        x: bob.x, y: bob.y, dx: tx, dy: -W_PX,
        kind: 'tension', width: 10, dot: false,
      });
    }

    if (st.showNetArrow && bob && Math.abs(tx) > 0.5) {
      netArr = drawExactHorizArrow(ctx, c, bob.x, bob.y, tx, 'resultant', 1, c.s2);
    }

    if (st.pseudoGrow > 0.02 && bob && Math.abs(tx) > 0.5) {
      // Pseudo force points strictly OPPOSITE to frame acceleration (-tx)
      pseudoArr = drawExactHorizArrow(ctx, c, bob.x, bob.y, -tx, 'pseudo', st.pseudoGrow);
    }

    // Top camera badge & acceleration badge (>= 26 design px)
    const camText = mode === 'q01_setup'
      ? 'Braking bus'
      : this._view === 'road'
        ? 'Road view'
        : 'Bus view';
    const camBg = mode === 'q01_setup'
      ? c.raised
      : this._view === 'road'
        ? c.s7
        : c.s4;
    const camBadge = drawBadgePill(ctx, c, camText, 108, 30, { bg: camBg, size: 26 });

    const accText = `a = ${fmtSignedAcc(a)} m/s\u00b2`;
    drawBadgePill(ctx, c, accText, 558, 30, { bg: c.s1, size: 26 });

    // Bottom / contextual status & arrow badges (<= 4 labels at rest, >= 26 design px, zero roof-slashing leaders)
    const avoid = [camBadge];
    let statusBadge = null;

    if (mode === 'd01_road_brake') {
      if (this.stage === 1) {
        statusBadge = drawBadgePill(ctx, c, 'Road view: 0 forward force', 340, 420, {
          bg: c.s3, size: 26, avoid,
        });
      } else {
        statusBadge = drawBadgePill(ctx, c, 'Bus slows under passenger', 340, 420, {
          bg: c.raised, size: 26, avoid,
        });
      }
    } else if (mode === 'd02_bus_brake') {
      if (this.stage === 1 && st.pseudoGrow > 0.25) {
        statusBadge = drawBadgePill(ctx, c, 'Bus frame only', 340, 420, {
          bg: arrowCol(c, 'pseudo'), size: 26, alpha: clamp01(st.pseudoGrow), avoid,
        });
        // Place Pseudo force pill cleanly right beside the rightward arrow (zero roof leader)
        drawBadgePill(ctx, c, 'Pseudo force', clamp(bob.x + Math.abs(tx) + 92, 496, 586), bob.y, {
          bg: arrowCol(c, 'pseudo'), size: 26, alpha: clamp01(st.pseudoGrow), avoid,
        });
      } else {
        statusBadge = drawBadgePill(ctx, c, 'Passenger pitches forward', 340, 420, {
          bg: c.raised, size: 26, avoid,
        });
      }
    } else if (mode === 's04_main') {
      if (this._view === 'road') {
        if (Math.abs(a) > 0.05) {
          drawBadgePill(ctx, c, 'W & T (real)', clamp(bob.x - 102, 118, 560), 116, {
            bg: arrowCol(c, 'gravity'), size: 26, avoid,
          });
          statusBadge = drawBadgePill(ctx, c, 'Net = m \u00d7 a', 340, 420, {
            bg: c.s2, size: 26, avoid,
          });
        }
      } else if (st.showUnbalanced) {
        const dirWord = a >= 0 ? 'forward' : 'backward';
        statusBadge = drawBadgePill(ctx, c, `Unbalanced: ${dirWord}`, 340, 420, {
          bg: c.warning, size: 26, avoid,
        });
      } else if (st.pseudoGrow > 0.2 || st.showBalanced) {
        statusBadge = drawBadgePill(ctx, c, 'Balanced: 0', 340, 420, {
          bg: c.s3, size: 26, avoid,
        });
        if (st.pseudoGrow > 0.25 && Math.abs(a) > 0.05) {
          // Place Pseudo force pill cleanly right beside the pseudo arrow (zero roof-slashing leader)
          const pX = a > 0
            ? clamp(bob.x - Math.abs(tx) - 86, 286, bob.x - 98)
            : clamp(bob.x + Math.abs(tx) + 92, 496, 586);
          const pY = a > 0 ? 324 : bob.y;
          drawBadgePill(ctx, c, 'Pseudo force', pX, pY, {
            bg: arrowCol(c, 'pseudo'), size: 26, alpha: clamp01(st.pseudoGrow), avoid,
          });
        }
      }
    }

    // Focus cue highlights
    if (this._isFocused('camera-badge') && camBadge) {
      this._drawFocusRing(ctx, c, camBadge.x0, camBadge.y0, camBadge.w, camBadge.h, 14);
    }
    if (this._isFocused('bob') && bob) {
      this._drawFocusRing(ctx, c, bob.x - 26, bob.y - 26, 52, 52, 26);
    }
    if (this._isFocused('passenger') && bus.anchors.standing) {
      const sx = bus.anchors.standing.x, sy = bus.anchors.standing.y;
      const fh = bus.anchors.figureHeight || 76;
      this._drawFocusRing(ctx, c, sx - 38, sy - fh - 14, 76, fh + 20, 14);
    }
    if (this._isFocused('real-arrows') && bob && wArr && tArr) {
      this._drawFocusRing(ctx, c, bob.x - 36, bob.y - W_PX - 12, Math.abs(tx) + 72, W_PX * 2 + 24, 14);
    }
    if (this._isFocused('net-arrow') && netArr && bob) {
      const x0 = Math.min(bob.x, netArr.tip.x) - 12;
      this._drawFocusRing(ctx, c, x0, bob.y - 22, Math.max(38, Math.abs(tx) + 24), 44, 12);
    }
    if (this._isFocused('pseudo-arrow') && pseudoArr && bob) {
      const x0 = Math.min(bob.x, pseudoArr.tip.x) - 12;
      this._drawFocusRing(ctx, c, x0, bob.y - 22, Math.max(38, Math.abs(tx) + 24), 44, 12);
    }
    if (this._isFocused('unbalanced-tag') && statusBadge) {
      this._drawFocusRing(ctx, c, statusBadge.x0, statusBadge.y0, statusBadge.w, statusBadge.h, 14);
    }
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'a') {
      const next = clamp(Number(v), A_MIN, A_MAX);
      this._a = next;
      const mDur = dur(MORPH_S);
      if (mDur > 0) {
        this._aMorph = { t: 0, dur: mDur, from: this._dispA, to: next };
        this.animateFor?.(600);
      } else {
        this._dispA = next;
      }
    } else if (id === 'run') {
      this._playMotion();
    }
    this.requestUiUpdate?.();
  }

  isControlHidden(id) {
    if (this.setupNoArrows || this.isQ02Setup) return true;
    return super.isControlHidden(id);
  }

  isControlDisabled(id) {
    if (id === 'run' && this._animT < this._stageDuration() && this._stageDuration() > 0) return true;
    return super.isControlDisabled(id);
  }

  getControlValue(id) {
    return id === 'a' ? this._a : super.getControlValue(id);
  }

  testState() {
    const a = this._a;
    const st = this._frameState();
    const tx = TX_SCALE * Math.abs(a);
    return {
      stage: this.stage,
      mode: this.modeKind,
      view: this._view,
      a,
      tiltDeg: Math.round(bobEquilibriumAngle(a, FALL_RATE) / D2R),
      wPx: W_PX,
      txPx: Math.round(tx),
      tPx: Number(Math.hypot(W_PX, tx).toFixed(1)),
      pseudoPx: st.pseudoGrow > 0 ? Math.round(tx) : 0,
      world: this.currentWorld(),
    };
  }
}
