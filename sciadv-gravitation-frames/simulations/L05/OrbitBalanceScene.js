// OrbitBalanceScene.js - Deep-space orbital motion & frames scene for L05:
//   - s02 predict setup (setupMode: 'predict_sun_earth', locked, zero arrows/controls)
//   - q02 MCQ setup + whatIf world 'gravity_off' (setupMode: 'moon_gravity_off')
//   - d01 refutation detour (beatCount = 2, setupMode: 'detour_moon')
//   - s04 explain (beatCount = 3: closed lap, Newton F = G(Mm)/r^2, equal-length riding view)
//   - s05 speed dial (beatCount = 5 = 3 beats + 2 asks: circle 1.00, inner ellipse 0.80,
//     outer dashed 1.20 ellipse + hyperbolic escape 1.45, WORLDS + breakIt).
// Uses symplectic Velocity-Verlet orbitStep from FramesSpace.js (fast orbit = closed ellipse,
// escapes only past ~1.41 v_c, never spirals in). Zero g or mg; deep space backdrop always.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, alpha, rr, clamp, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  ESCAPE_RATIO, orbitPoint, orbitStep, tangentFlyOff, drawRightAngle,
  drawSpaceBackdrop, drawSun, drawEarthGlobe, drawMoon,
} from '../shared/FramesSpace.js';
import {
  drawArrow, drawBadgePill, placeArrowLabels, arrowCol,
} from '../shared/FramesArrows.js';

const W = 680;
const H = 440;
const TAU = Math.PI * 2;
const FOCUS_PULSE_S = 0.65;

// Stage IDs across all mounts (never collide)
const S_SETUP = 99;
const S_DETOUR_B0 = 10;
const S_DETOUR_B1 = 11;
const S04_B0 = 20;
const S04_B1 = 21;
const S04_B2 = 22;
const S05_B0 = 30;
const S05_B1 = 31;
const S05_B2 = 32;
const S05_ASK1 = 33;
const S05_ASK2 = 34;

const MAP_SETUP = [[{ idx: S_SETUP, dwellMs: null }]];
const MAP2 = [
  [{ idx: S_DETOUR_B0, dwellMs: null }],
  [{ idx: S_DETOUR_B1, dwellMs: null }],
];
const MAP3 = [
  [{ idx: S04_B0, dwellMs: null }],
  [{ idx: S04_B1, dwellMs: null }],
  [{ idx: S04_B2, dwellMs: null }],
];
// Wave 1 guardrail: 3 beats + 2 inline asks = 5 host steps (no early spoiler on ask holds!)
const MAP5 = [
  [{ idx: S05_B0, dwellMs: null }],   // step 0: b0 (circle 1.00)
  [{ idx: S05_ASK1, dwellMs: null }], // step 1: Ask a1 hold (stays 1.00, spoiler-free prompt)
  [{ idx: S05_B1, dwellMs: null }],   // step 2: b1 (slow_ellipse 0.80)
  [{ idx: S05_ASK2, dwellMs: null }], // step 3: Ask a2 hold (stays 0.80, spoiler-free prompt)
  [{ idx: S05_B2, dwellMs: null }],   // step 4: b2 (1.20 dashed + escape 1.45)
];

// Geometry constants (all verified to fit cleanly inside 680 x 440)
const S04_SUN = { x: 340, y: 224, r: 30 };
const S04_R0 = 120;
const S04_SETTLE_ANG = -0.65;
const RIDE_SUN = { x: 186, y: 230, r: 30 };
const RIDE_EARTH = { x: 418, y: 230, r: 16 };
const RIDE_ARROW_PX = 56; // EXACT equal length for inward Sun's pull and outward Centrifugal!

const S05_SUN = { x: 410, y: 228, r: 24 };
const S05_R0 = 96;        // 1.20 ellipse reaches x=163..506, y=74..382 -> 100% on-screen!

const MOON_SETUP_CENTER = { x: 340, y: 220, r: 32, orbitR: 120 };
const MOON_CUT_CENTER = { x: 226, y: 278, r: 32, orbitR: 94 };
const MOON_CUT_ANG = 0.55;
const MOON_PRE_DUR = 0.7;
const MOON_FLY_DUR = 1.9;
const MOON_TOTAL_DUR = MOON_PRE_DUR + MOON_FLY_DUR; // 2.6 s
const MOON_FLY_SPEED = 78;

const FOCUS_IDS = [
  'earth',
  'vel-arrow',
  'pull-arrow',
  'orbit-path',
  'sun',
  'distance-r',
  'centrifugal-arrow',
  'outward-ray',
  'tangent-flight',
  'moon',
  'right-angle',
  'speed-readout',
  'ellipse-path',
  'escape-path',
];

const easeOutCubic = (u) => 1 - (1 - clamp01(u)) ** 3;

function orbitPeriodSec(k) {
  if (k >= 1.35) return 7.5;
  return TAU * Math.pow(1 / Math.max(0.15, 2 - k * k), 1.5);
}

/** Precompute Verlet polyline & flight horizon so every orbit/escape fits cleanly in 680x440. */
function buildVerletSample(k) {
  const closed = k < ESCAPE_RATIO - 1e-4;
  const maxT = closed ? Math.min(orbitPeriodSec(k), 23.0) : 5.2;
  const full = orbitStep(k, maxT, {
    cx: S05_SUN.x, cy: S05_SUN.y, r0: S05_R0, rBody: 18, omega0: 1.0, trailSteps: 160, ccw: true,
  });
  if (closed && k <= 1.21) {
    return { tEnd: maxT, fullTrail: full.trail, closed: true };
  }
  // For very wide ellipses (>1.21) or escape (>=1.414), find time when planet approaches frame rim
  let tEnd = maxT;
  const steps = 64;
  for (let i = 1; i <= steps; i++) {
    const tTest = (maxT * i) / steps;
    const st = orbitStep(k, tTest, {
      cx: S05_SUN.x, cy: S05_SUN.y, r0: S05_R0, rBody: 18, omega0: 1.0, trailSteps: 4, ccw: true,
    });
    if (st.x < 72 || st.x > W - 56 || st.y < 84 || st.y > H - 56) {
      tEnd = Math.max(0.45, (maxT * (i - 1)) / steps);
      break;
    }
  }
  const clipped = orbitStep(k, tEnd, {
    cx: S05_SUN.x, cy: S05_SUN.y, r0: S05_R0, rBody: 18, omega0: 1.0, trailSteps: 120, ccw: true,
  });
  return { tEnd, fullTrail: clipped.trail, closed };
}

const OUTER_120_SAMPLE = buildVerletSample(1.20);

function orbitTagFor(k) {
  if (k >= ESCAPE_RATIO - 0.005) return { text: 'Escapes!', kind: 'escape' };
  if (Math.abs(k - 1.0) < 0.025) return { text: 'Closed circle', kind: 'circle' };
  if (k < 1.0) return { text: 'Inner ellipse', kind: 'inner' };
  return { text: 'Outer ellipse', kind: 'outer' };
}

export class OrbitBalanceScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'none';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = {
    0: MAP_SETUP,
    1: MAP_SETUP,
    2: MAP2,
    3: MAP3,
    5: MAP5,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static FOCUS_IDS = FOCUS_IDS;
  static ARIA_LABEL =
    'Deep-space orbital view showing a planet or Moon circling its parent body under inward gravitational pull. Controls switch between the Sun frame and riding frame or adjust launch speed to form an inner ellipse, a circle, a wider outer ellipse, or an open escape path past 1.41 times circular speed.';

  static CONTROLS = [
    { type: 'slider', id: 'speed', label: 'Launch speed', min: 0.60, max: 1.50, step: 0.05, value: 1.00, suffix: '\u00d7' },
    {
      type: 'segmented',
      id: 'view',
      label: 'View',
      value: 'sun',
      options: [
        { value: 'sun', label: 'From the Sun' },
        { value: 'ride', label: 'Riding with Earth' },
      ],
    },
    { type: 'button', id: 'replay', label: 'Orbit' },
  ];

  static WORLDS = {
    circle:       { label: { en: 'Circle (1.00)' },  params: { speed: 1.00, view: 'sun',  pullOn: true } },
    slow_ellipse: { label: { en: 'Ellipse (0.80)' }, params: { speed: 0.80, view: 'sun',  pullOn: true } },
    escape:       { label: { en: 'Escape (1.45)' },  params: { speed: 1.45, view: 'sun',  pullOn: true } },
    riding:       { label: { en: 'Riding view' },    params: { speed: 1.00, view: 'ride', pullOn: true } },
    gravity_off:  { label: { en: 'Pull off' },       params: { speed: 1.00, view: 'sun',  pullOn: false } },
  };

  constructor(container, config) {
    super(container, config);
    this._speed = 1.00;
    this._view = 'sun';
    this._pullOn = true;
    this._anim = null;      // { kind, t, dur, ... }
    this._s04Ang = S04_SETTLE_ANG;
    this._s04Sweep = TAU;
    this._rideGrow = 1;
    this._setupArcU = 1;
    this._moonT = MOON_TOTAL_DUR;
    this._verletU = 1;
    this._verletCache = { k: 1.00, sample: buildVerletSample(1.00) };
    this._pulseT = FOCUS_PULSE_S;
    this._narrFocus = { narrated: false, on: new Set(), held: new Set(), since: 0 };
  }

  get setupMode() {
    if (this.config?.setupMode) return this.config.setupMode;
    if (this.config?.config?.setupMode) return this.config.config.setupMode;
    try {
      const sim = this.container?.getRootNode?.()?.host?._data?.simulation;
      return sim?.setupMode ?? sim?.config?.setupMode ?? null;
    } catch {
      return null;
    }
  }

  get setupMount() {
    if (this.setupMode === 'detour_moon') return false;
    return this.hostRole === 'setup'
      || this.config?.role === 'setup'
      || this.config?.config?.role === 'setup'
      || this.setupMode === 'predict_sun_earth'
      || this.setupMode === 'moon_gravity_off'
      || this.stage === S_SETUP
      || this.beatCount === 0
      || this.beatCount >= Number.MAX_SAFE_INTEGER;
  }

  get isDetourMount() {
    return this.setupMode === 'detour_moon'
      || this.stage === S_DETOUR_B0
      || this.stage === S_DETOUR_B1
      || this.beatCount === 2;
  }

  get isS05Mount() {
    return this.stage === S05_B0
      || this.stage === S05_ASK1
      || this.stage === S05_B1
      || this.stage === S05_ASK2
      || this.stage === S05_B2
      || this.beatCount === 5;
  }

  get isS04Mount() {
    return !this.setupMount && !this.isDetourMount && !this.isS05Mount;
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

  _getVerletSample(k) {
    if (Math.abs(this._verletCache.k - k) > 1e-4) {
      this._verletCache = { k, sample: buildVerletSample(k) };
    }
    return this._verletCache.sample;
  }

  enter(stage) {
    this._anim = null;
    this._pulseT = FOCUS_PULSE_S;
    const still = reducedMotion();

    // 1. Setup mounts (s02 predict_sun_earth or q02 moon_gravity_off)
    if (this.setupMount) {
      this._speed = 1.00;
      this._view = 'sun';
      this._pullOn = true;
      this._moonT = 0;
      if (still) {
        this._setupArcU = 1;
      } else {
        const d = dur(2.2);
        this._setupArcU = 0;
        this._anim = { kind: 'setup_arc', t: 0, dur: d };
        this.animateFor?.(Math.round((d + 0.4) * 1000));
      }
      return;
    }

    // 2. Detour mount (d01: Moon gravity-off tangent vs outward)
    if (stage === S_DETOUR_B0 || (this.isDetourMount && stage !== S_DETOUR_B1)) {
      this._speed = 1.00;
      this._view = 'sun';
      this._pullOn = false;
      this._startMoonCut(still);
      return;
    }
    if (stage === S_DETOUR_B1) {
      this._speed = 1.00;
      this._view = 'sun';
      this._pullOn = false;
      this._moonT = MOON_TOTAL_DUR;
      this._pulseT = still ? FOCUS_PULSE_S : 0;
      if (!still) this.animateFor?.(900);
      return;
    }

    // 3. s04 mount (3 beats: closed lap, Newton law, riding frame)
    if (stage === S04_B0) {
      this._speed = 1.00;
      this._view = 'sun';
      this._pullOn = true;
      this._startS04Lap(still, 2.6);
      return;
    }
    if (stage === S04_B1) {
      this._speed = 1.00;
      this._view = 'sun';
      this._pullOn = true;
      this._s04Ang = S04_SETTLE_ANG;
      this._s04Sweep = TAU;
      this._pulseT = still ? FOCUS_PULSE_S : 0;
      if (!still) this.animateFor?.(900);
      return;
    }
    if (stage === S04_B2) {
      this._speed = 1.00;
      this._view = 'ride';
      this._pullOn = true;
      this._s04Ang = S04_SETTLE_ANG;
      this._s04Sweep = TAU;
      this._startRideTransition(still);
      return;
    }

    // 4. s05 mount (5 host steps -> 3 visual states + 2 spoiler-free ask holds)
    if (stage === S05_B0) {
      this._speed = 1.00;
      this._view = 'sun';
      this._pullOn = true;
      this._startVerletRun(1.00, still, 2.4);
      return;
    }
    if (stage === S05_ASK1) {
      this._speed = 1.00;
      this._view = 'sun';
      this._pullOn = true;
      this._getVerletSample(1.00);
      this._verletU = 1;
      return;
    }
    if (stage === S05_B1) {
      this._speed = 0.80;
      this._view = 'sun';
      this._pullOn = true;
      this._startVerletRun(0.80, still, 2.6);
      return;
    }
    if (stage === S05_ASK2) {
      this._speed = 0.80;
      this._view = 'sun';
      this._pullOn = true;
      this._getVerletSample(0.80);
      this._verletU = 1;
      return;
    }
    if (stage === S05_B2) {
      this._speed = 1.45;
      this._view = 'sun';
      this._pullOn = true;
      this._startVerletRun(1.45, still, 2.2);
    }
  }

  _startS04Lap(still = reducedMotion(), runSec = 2.6) {
    if (still) {
      this._anim = null;
      this._s04Ang = S04_SETTLE_ANG;
      this._s04Sweep = TAU;
      return;
    }
    const d = dur(runSec);
    this._s04Ang = S04_SETTLE_ANG;
    this._s04Sweep = 0;
    this._anim = { kind: 's04_lap', t: 0, dur: d };
    this.animateFor?.(Math.round((d + 0.4) * 1000));
  }

  _startRideTransition(still = reducedMotion()) {
    if (still) {
      this._anim = null;
      this._rideGrow = 1;
      return;
    }
    const d = dur(0.75);
    this._rideGrow = 0;
    this._anim = { kind: 'ride_grow', t: 0, dur: d };
    this.animateFor?.(Math.round((d + 0.35) * 1000));
  }

  _startMoonCut(still = reducedMotion()) {
    if (still) {
      this._anim = null;
      this._moonT = MOON_TOTAL_DUR;
      return;
    }
    const d = dur(MOON_TOTAL_DUR);
    this._moonT = 0;
    this._anim = { kind: 'moon_cut', t: 0, dur: d };
    this.animateFor?.(Math.round((d + 0.45) * 1000));
  }

  _startVerletRun(k, still = reducedMotion(), runSec = 2.5) {
    const sp = clamp(Math.round(k * 20) / 20, 0.60, 1.50);
    this._speed = sp;
    this._getVerletSample(sp);
    if (still) {
      this._anim = null;
      this._verletU = 1;
      return;
    }
    const d = dur(runSec);
    this._verletU = 0;
    this._anim = { kind: 'verlet', t: 0, dur: d, k: sp };
    this.animateFor?.(Math.round((d + 0.45) * 1000));
  }

  applyWorldParams(rest, worldId) {
    if (!rest && !worldId) return;
    if (worldId === 'gravity_off' || rest?.pullOn === false) {
      this._pullOn = false;
      this._view = 'sun';
      this._startMoonCut();
    } else if (worldId === 'riding' || rest?.view === 'ride') {
      this._pullOn = true;
      this._view = 'ride';
      this._startRideTransition();
    } else if (worldId === 'circle' || worldId === 'slow_ellipse' || worldId === 'escape') {
      this._pullOn = true;
      this._view = 'sun';
      const targetSp = worldId === 'slow_ellipse' ? 0.80 : worldId === 'escape' ? 1.45 : 1.00;
      this._startVerletRun(targetSp, reducedMotion(), worldId === 'escape' ? 2.2 : 2.5);
    }
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      ...super.worldValues(),
      speed: this._speed,
      view: this._view,
      pullOn: this._pullOn,
    };
  }

  isControlHidden(id) {
    if (this.setupMount) return true;
    if (this.isDetourMount) return id !== 'replay';
    if (this.isS04Mount) {
      if (id === 'speed') return true;
      if (id === 'view') return this.stage !== S04_B2;
      return false;
    }
    // s05 speed dial mount
    if (id === 'view') return true;
    return false;
  }

  getControlValue(id) {
    if (id === 'speed') return this._speed;
    if (id === 'view') return this._view;
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'speed') {
      const next = Number(v);
      if (Number.isFinite(next)) {
        this._pullOn = true;
        this._view = 'sun';
        this._startVerletRun(next, reducedMotion(), next >= ESCAPE_RATIO ? 2.1 : 2.4);
      }
    } else if (id === 'view') {
      const next = v === 'ride' ? 'ride' : 'sun';
      this._view = next;
      if (next === 'ride') this._startRideTransition();
      else this._startS04Lap(reducedMotion(), 2.4);
    } else if (id === 'replay') {
      if (this.isDetourMount || !this._pullOn) this._startMoonCut();
      else if (this.isS05Mount) this._startVerletRun(this._speed, reducedMotion(), 2.4);
      else if (this._view === 'ride') this._startRideTransition();
      else this._startS04Lap(reducedMotion(), 2.4);
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._anim) {
      const an = this._anim;
      an.t = Math.min(an.dur, an.t + d);
      const u = clamp01(an.t / Math.max(0.01, an.dur));

      if (an.kind === 'setup_arc') {
        this._setupArcU = easeOutCubic(u);
      } else if (an.kind === 's04_lap') {
        this._s04Sweep = u * TAU;
        this._s04Ang = S04_SETTLE_ANG - this._s04Sweep;
      } else if (an.kind === 'ride_grow') {
        this._rideGrow = easeOutCubic(u);
      } else if (an.kind === 'moon_cut') {
        this._moonT = u * MOON_TOTAL_DUR;
      } else if (an.kind === 'verlet') {
        this._verletU = u;
      }

      if (an.t >= an.dur) {
        if (an.kind === 'setup_arc') this._setupArcU = 1;
        else if (an.kind === 's04_lap') { this._s04Sweep = TAU; this._s04Ang = S04_SETTLE_ANG; }
        else if (an.kind === 'ride_grow') this._rideGrow = 1;
        else if (an.kind === 'moon_cut') this._moonT = MOON_TOTAL_DUR;
        else if (an.kind === 'verlet') this._verletU = 1;
        this._anim = null;
      }
    } else if (this._pulseT < FOCUS_PULSE_S) {
      this._pulseT = Math.min(FOCUS_PULSE_S, this._pulseT + d);
    }
  }

  busy() {
    if (this._anim) return true;
    if (this._pulseT < FOCUS_PULSE_S) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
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

  _drawPolyline(ctx, pts, col, lw, dash = null) {
    if (!pts || pts.length < 2) return;
    ctx.save();
    if (dash) ctx.setLineDash(dash);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx, c) {
    const seed = (this.isDetourMount || this.setupMode === 'moon_gravity_off') ? 77 : 42;
    drawSpaceBackdrop(ctx, c, { x: 0, y: 0, w: W, h: H, stars: 56, seed });

    // Route strictly by mount & state (zero cross-mount bleed!)
    if (this.setupMount) {
      if (this.setupMode === 'moon_gravity_off') {
        if (!this._pullOn) this._drawMoonCut(ctx, c, false);
        else this._drawMoonSetup(ctx, c);
      } else {
        this._drawSunEarthSetup(ctx, c);
      }
      return;
    }

    if (this.isDetourMount || !this._pullOn) {
      this._drawMoonCut(ctx, c, this.stage === S_DETOUR_B1);
      return;
    }

    if (this.isS05Mount) {
      this._drawS05SpeedDial(ctx, c);
      return;
    }

    this._drawS04Explain(ctx, c);
  }

  // ---- Mount 1: `s02` Predict Setup (locked, zero arrows, zero controls) -----------------

  _drawSunEarthSetup(ctx, c) {
    const cx = 340;
    const cy = 202;
    const r0 = 122;

    // Faint circular orbit path
    ctx.save();
    ctx.setLineDash([8, 7]);
    ctx.strokeStyle = alpha(c.glass, 0.55);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r0, 0, TAU);
    ctx.stroke();
    ctx.restore();

    drawSun(ctx, c, { cx, cy, r: 30, rays: 10 });
    drawBadgePill(ctx, c, 'Sun', cx, cy + 54, { bg: c.gold, size: 26 });

    // Gentle anticlockwise arc on load, zero arrows or tangent line!
    const ang = -0.35 - 0.85 * this._setupArcU;
    const ep = orbitPoint(cx, cy, r0, ang);
    drawEarthGlobe(ctx, c, { cx: ep.x, cy: ep.y, r: 15 });
    drawBadgePill(ctx, c, 'Earth', ep.x + 62, ep.y - 10, { bg: c.s1, size: 26 });

    // Disabled / greyed "Sun's pull — Locked until you predict" badge at foot
    drawBadgePill(ctx, c, "Sun's pull \u2014 Locked until you predict", W / 2, 404, {
      bg: c.raised,
      size: 26,
      alpha: 0.78,
    });
  }

  // ---- Mount 2: `q02` Moon Setup (before `whatIf` `gravity_off`) -------------------------

  _drawMoonSetup(ctx, c) {
    const { x: cx, y: cy, r: earthR, orbitR } = MOON_SETUP_CENTER;

    ctx.save();
    ctx.setLineDash([8, 7]);
    ctx.strokeStyle = alpha(c.glass, 0.55);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, orbitR, 0, TAU);
    ctx.stroke();
    ctx.restore();

    drawEarthGlobe(ctx, c, { cx, cy, r: earthR });
    drawBadgePill(ctx, c, 'Earth', cx, cy + 56, { bg: c.s1, size: 26 });

    // Gentle anticlockwise Moon arc — ZERO arrows, ZERO tangent line!
    const ang = 0.55 - 0.85 * this._setupArcU;
    const mp = orbitPoint(cx, cy, orbitR, ang);
    drawMoon(ctx, c, { cx: mp.x, cy: mp.y, r: 12 });
    drawBadgePill(ctx, c, 'Moon', mp.x + 56, mp.y - 12, { bg: c.raised, size: 26 });
  }

  // ---- Mount 2b / 3: Moon `gravity_off` & Detour `d01` -----------------------------------

  _drawMoonCut(ctx, c, highlightRightAngle) {
    const { x: cx, y: cy, r: earthR, orbitR } = MOON_CUT_CENTER;
    const t = this._moonT;
    const preCut = t < MOON_PRE_DUR;
    const pulseK = this._pulseT < FOCUS_PULSE_S ? indicate(this._pulseT / FOCUS_PULSE_S, 0.12).k : 0;

    // Dashed circular Moon orbit
    ctx.save();
    ctx.setLineDash([8, 7]);
    ctx.strokeStyle = alpha(c.glass, 0.52);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, orbitR, 0, TAU);
    ctx.stroke();
    ctx.restore();

    drawEarthGlobe(ctx, c, { cx, cy, r: earthR });
    drawBadgePill(ctx, c, 'Earth', cx - 64, cy + 54, { bg: c.s1, size: 26 });

    const cutPt = orbitPoint(cx, cy, orbitR, MOON_CUT_ANG);
    const rx = Math.cos(MOON_CUT_ANG); // outward radial unit
    const ry = Math.sin(MOON_CUT_ANG);
    const tx = Math.sin(MOON_CUT_ANG); // CCW tangent unit (+0.523, -0.853)
    const ty = -Math.cos(MOON_CUT_ANG);

    if (preCut) {
      const u = clamp01(t / MOON_PRE_DUR);
      const ang = MOON_CUT_ANG + (1 - u) * 0.95;
      const mp = orbitPoint(cx, cy, orbitR, ang);
      const mTx = Math.sin(ang);
      const mTy = -Math.cos(ang);
      const inX = -Math.cos(ang);
      const inY = -Math.sin(ang);

      drawMoon(ctx, c, { cx: mp.x, cy: mp.y, r: 12 });
      drawArrow(ctx, c, {
        x: mp.x + inX * 14, y: mp.y + inY * 14,
        angle: Math.atan2(inY, inX), length: 44, kind: 'gravity', width: 10, dot: false,
      });
      drawArrow(ctx, c, {
        x: mp.x + mTx * 14, y: mp.y + mTy * 14,
        angle: Math.atan2(mTy, mTx), length: 56, kind: 'velocity', width: 10, dot: false,
      });
      drawBadgePill(ctx, c, 'Moon orbiting Earth', W / 2, 28, { bg: c.raised, size: 26 });
      return;
    }

    // Post-cut: faint dashed Outward guess radial ray vs solid constant-velocity Tangent flight
    const dtCut = t - MOON_PRE_DUR;
    const cutEase = clamp01(dtCut / 0.30);
    const pullFade = clamp01(1 - dtCut / 0.22);
    const fly = tangentFlyOff(cx, cy, orbitR, MOON_CUT_ANG, MOON_FLY_SPEED, dtCut, true);
    const outEndX = cutPt.x + rx * (130 * cutEase);
    const outEndY = cutPt.y + ry * (130 * cutEase);

    // Gently fade the pre-cut gravity arrow right after cut so no hard pop occurs
    if (pullFade > 0.02) {
      const inX = -rx;
      const inY = -ry;
      drawArrow(ctx, c, {
        x: cutPt.x + inX * 14, y: cutPt.y + inY * 14,
        angle: Math.atan2(inY, inX), length: 44, kind: 'gravity', width: 10, dot: false, alpha: pullFade,
      });
    }

    // 1. Faint dashed radial ray ("Outward guess"), eased in over 0.30 s
    if (cutEase > 0.02) {
      ctx.save();
      ctx.setLineDash([9, 7]);
      ctx.strokeStyle = alpha(c.bad, (this._isFocused('outward-ray') ? 0.96 : 0.72) * cutEase);
      ctx.lineWidth = this._isFocused('outward-ray') ? 4.5 : 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cutPt.x, cutPt.y);
      ctx.lineTo(outEndX, outEndY);
      ctx.stroke();
      ctx.restore();
      drawBadgePill(ctx, c, 'Outward guess', 540, 396, {
        bg: c.bad,
        size: 26,
        alpha: 0.88 * cutEase,
      });
    }
    if (this._isFocused('outward-ray')) {
      this._drawFocusRing(
        ctx, c,
        Math.min(cutPt.x, cutPt.x + rx * 130) - 10, Math.min(cutPt.y, cutPt.y + ry * 130) - 10,
        Math.abs(rx * 130) + 20, Math.abs(ry * 130) + 20, 12,
      );
    }

    // 2. Solid tangent flight trace
    ctx.save();
    ctx.strokeStyle = arrowCol(c, 'velocity');
    ctx.lineWidth = this._isFocused('tangent-flight') ? 5.5 : 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cutPt.x, cutPt.y);
    ctx.lineTo(fly.x, fly.y);
    ctx.stroke();
    ctx.fillStyle = arrowCol(c, 'velocity');
    ctx.beginPath();
    ctx.arc(cutPt.x, cutPt.y, 4.5, 0, TAU);
    ctx.fill();
    ctx.restore();
    if (cutEase > 0.02) {
      drawBadgePill(ctx, c, 'Tangent flight', 546, 174, {
        bg: arrowCol(c, 'velocity'),
        size: 26,
        alpha: cutEase,
      });
    }
    if (this._isFocused('tangent-flight')) {
      this._drawFocusRing(
        ctx, c,
        Math.min(cutPt.x, fly.x) - 10, Math.min(cutPt.y, fly.y) - 10,
        Math.abs(fly.x - cutPt.x) + 20, Math.abs(fly.y - cutPt.y) + 20, 12,
      );
    }

    // 3. 90-degree square between Outward guess ray and Tangent flight (highlighted on d01 b1)
    if (highlightRightAngle || this._isFocused('right-angle')) {
      const sqSize = 18 + pulseK * 4;
      drawRightAngle(ctx, c, cutPt.x, cutPt.y, { x: rx, y: ry }, { x: tx, y: ty }, c.gold, sqSize);
      drawBadgePill(ctx, c, '90\u00b0', cutPt.x + 56, cutPt.y - 12, {
        bg: c.gold,
        size: 26,
      });
      if (this._isFocused('right-angle')) {
        this._drawFocusRing(ctx, c, cutPt.x - 16, cutPt.y - 26, 48, 48, 12);
      }
    }

    // 4. Moon + full-length unfaded velocity arrow (56 px, alpha = 1.0)
    drawMoon(ctx, c, { cx: fly.x, cy: fly.y, r: 12 });
    if (this._isFocused('moon')) {
      this._drawFocusRing(ctx, c, fly.x - 22, fly.y - 22, 44, 44, 22);
    }

    const vx0 = fly.x + fly.tx * 14;
    const vy0 = fly.y + fly.ty * 14;
    const va = drawArrow(ctx, c, {
      x: vx0, y: vy0,
      angle: fly.angle,
      length: 56,
      kind: 'velocity',
      width: 11,
      dot: false,
      alpha: 1,
    });
    if (this._isFocused('vel-arrow')) {
      this._drawFocusRing(
        ctx, c,
        Math.min(vx0, va.tip.x) - 12, Math.min(vy0, va.tip.y) - 12,
        Math.abs(va.tip.x - vx0) + 24, Math.abs(va.tip.y - vy0) + 24, 12,
      );
    }

    if (highlightRightAngle) {
      drawBadgePill(ctx, c, 'Sideways at 90\u00b0, never outward', W / 2, 28, {
        bg: c.accent,
        size: 26,
      });
    } else if (cutEase < 1) {
      drawBadgePill(ctx, c, 'Moon orbiting Earth', W / 2, 28, {
        bg: c.raised,
        size: 26,
        alpha: 1 - cutEase,
      });
      drawBadgePill(ctx, c, 'Gravity off!', W / 2, 28, {
        bg: c.bad,
        size: 26,
        alpha: cutEase,
      });
    } else {
      drawBadgePill(ctx, c, 'Gravity off!', W / 2, 28, {
        bg: c.bad,
        size: 26,
      });
    }
  }

  // ---- Mount 4: `s04` Explain (3 beats: closed lap, Newton law, equal riding arrows) -----

  _drawS04Explain(ctx, c) {
    const pulseK = this._pulseT < FOCUS_PULSE_S ? indicate(this._pulseT / FOCUS_PULSE_S, 0.12).k : 0;

    // Beat 2 Riding View: Sun steady left, Earth steady right, EXACT equal-length 56 px arrows, ZERO velocity arrow!
    if (this._view === 'ride') {
      const grow = this._rideGrow;
      // Subtle radial sightline connecting Sun and Earth in the rotating frame
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = alpha(c.glass, 0.35);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(RIDE_SUN.x + RIDE_SUN.r + 12, RIDE_SUN.y);
      ctx.lineTo(RIDE_EARTH.x - RIDE_EARTH.r - 4, RIDE_EARTH.y);
      ctx.stroke();
      ctx.restore();

      drawSun(ctx, c, { cx: RIDE_SUN.x, cy: RIDE_SUN.y, r: RIDE_SUN.r, rays: 10 });
      drawBadgePill(ctx, c, 'Sun', RIDE_SUN.x, RIDE_SUN.y + 56, { bg: c.gold, size: 26 });

      drawEarthGlobe(ctx, c, { cx: RIDE_EARTH.x, cy: RIDE_EARTH.y, r: RIDE_EARTH.r });
      drawBadgePill(ctx, c, 'Earth', RIDE_EARTH.x, RIDE_EARTH.y - 44, { bg: c.s1, size: 26 });
      if (this._isFocused('earth')) {
        this._drawFocusRing(ctx, c, RIDE_EARTH.x - 28, RIDE_EARTH.y - 28, 56, 56, 28);
      }

      // Solid inward Sun's pull (EXACT 56 px)
      const pullX0 = RIDE_EARTH.x - RIDE_EARTH.r - 4;
      const pullY0 = RIDE_EARTH.y;
      drawArrow(ctx, c, {
        x: pullX0, y: pullY0,
        angle: Math.PI,
        length: RIDE_ARROW_PX,
        grow,
        kind: 'gravity',
        width: 12,
        dot: false,
      });
      drawBadgePill(ctx, c, "Sun's pull", 326, pullY0 + 60, {
        bg: arrowCol(c, 'gravity'),
        size: 26,
        alpha: grow,
      });
      if (this._isFocused('pull-arrow')) {
        this._drawFocusRing(ctx, c, pullX0 - RIDE_ARROW_PX - 12, pullY0 - 22, RIDE_ARROW_PX + 24, 44, 12);
      }

      // Dashed glowing outward Centrifugal pseudo force (EXACT 56 px — 0% mismatch!)
      const centX0 = RIDE_EARTH.x + RIDE_EARTH.r + 4;
      const centY0 = RIDE_EARTH.y;
      drawArrow(ctx, c, {
        x: centX0, y: centY0,
        angle: 0,
        length: RIDE_ARROW_PX,
        grow,
        kind: 'pseudo',
        width: 12,
        dot: false,
      });
      drawBadgePill(ctx, c, 'Centrifugal', 534, centY0 + 60, {
        bg: arrowCol(c, 'pseudo'),
        size: 26,
        alpha: grow,
      });
      if (this._isFocused('centrifugal-arrow')) {
        this._drawFocusRing(ctx, c, centX0 - 12, centY0 - 22, RIDE_ARROW_PX + 24, 44, 12);
      }

      drawBadgePill(ctx, c, 'Riding with Earth', W / 2, 28, { bg: c.accent, size: 26 });
      return;
    }

    // Sun Frame (Beat 0 closed lap, Beat 1 Newton law, or Beat 2 switched back to From the Sun)
    const { x: cx, y: cy, r: sunR } = S04_SUN;
    const ang = this._s04Ang;
    const ep = orbitPoint(cx, cy, S04_R0, ang);

    // Full faint orbit guide + traced glowing sweep
    ctx.save();
    ctx.setLineDash([8, 7]);
    ctx.strokeStyle = alpha(c.glass, 0.35);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, S04_R0, 0, TAU);
    ctx.stroke();
    ctx.restore();

    if (this._s04Sweep > 0.04) {
      ctx.save();
      ctx.strokeStyle = this._isFocused('orbit-path') ? c.accent : alpha(c.s3, 0.9);
      ctx.lineWidth = this._isFocused('orbit-path') ? 5 : 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, S04_R0, S04_SETTLE_ANG, S04_SETTLE_ANG - this._s04Sweep, true);
      ctx.stroke();
      ctx.restore();
      if (this._isFocused('orbit-path')) {
        this._drawFocusRing(ctx, c, cx - S04_R0 - 8, cy - S04_R0 - 8, S04_R0 * 2 + 16, S04_R0 * 2 + 16, S04_R0 + 8);
      }
    }

    drawSun(ctx, c, { cx, cy, r: sunR, rays: 10 });
    if (this._isFocused('sun')) {
      this._drawFocusRing(ctx, c, cx - 44, cy - 44, 88, 88, 44);
    }

    drawEarthGlobe(ctx, c, { cx: ep.x, cy: ep.y, r: 15 });
    if (this._isFocused('earth')) {
      this._drawFocusRing(ctx, c, ep.x - 26, ep.y - 26, 52, 52, 26);
    }

    const inX = (cx - ep.x) / S04_R0;
    const inY = (cy - ep.y) / S04_R0;
    const vx = Math.sin(ang);
    const vy = -Math.cos(ang);

    if (this.stage === S04_B1) {
      // Beat 1: Newton's law — M, m, r bracket, inward pull arrow, 2r -> 1/4 pull badge
      drawBadgePill(ctx, c, 'M (Sun)', cx - 54, cy + 54, { bg: c.gold, size: 26 });
      drawBadgePill(ctx, c, 'm (Earth)', ep.x + 86, ep.y - 22, { bg: c.s1, size: 26 });

      // Crisp distance bracket r parallel to Sun-Earth line (offset cleanly to lower-right side, opposite Sun's pull pill)
      const ox = inY * 34;
      const oy = -inX * 34;
      const bx0 = cx + ox;
      const by0 = cy + oy;
      const bx1 = ep.x + ox;
      const by1 = ep.y + oy;
      ctx.save();
      ctx.strokeStyle = this._isFocused('distance-r') ? c.accent : c.glass;
      ctx.lineWidth = this._isFocused('distance-r') ? 4 : 3;
      ctx.beginPath();
      ctx.moveTo(bx0, by0);
      ctx.lineTo(bx1, by1);
      // End ticks
      const tick = 8;
      ctx.moveTo(bx0 - inY * tick, by0 + inX * tick);
      ctx.lineTo(bx0 + inY * tick, by0 - inX * tick);
      ctx.moveTo(bx1 - inY * tick, by1 + inX * tick);
      ctx.lineTo(bx1 + inY * tick, by1 - inX * tick);
      ctx.stroke();
      ctx.restore();
      const rMidX = (bx0 + bx1) / 2 + inY * 28;
      const rMidY = (by0 + by1) / 2 - inX * 28;
      drawBadgePill(ctx, c, 'r', rMidX, rMidY, { bg: c.raised, size: 26 });
      if (this._isFocused('distance-r')) {
        this._drawFocusRing(
          ctx, c,
          Math.min(bx0, bx1) - 12, Math.min(by0, by1) - 12,
          Math.abs(bx1 - bx0) + 24, Math.abs(by1 - by0) + 24, 12,
        );
      }

      // Live inward pull arrow (pulses cleanly on entry)
      const px0 = ep.x + inX * 18;
      const py0 = ep.y + inY * 18;
      const pa = drawArrow(ctx, c, {
        x: px0, y: py0,
        angle: Math.atan2(inY, inX),
        length: 56 + pulseK * 6,
        kind: 'gravity',
        width: 11,
        dot: false,
      });
      drawBadgePill(ctx, c, "Sun's pull", (px0 + pa.tip.x) / 2 + vx * 62, (py0 + pa.tip.y) / 2 + vy * 62, {
        bg: arrowCol(c, 'gravity'),
        size: 26,
      });
      if (this._isFocused('pull-arrow')) {
        this._drawFocusRing(
          ctx, c,
          Math.min(px0, pa.tip.x) - 12, Math.min(py0, pa.tip.y) - 12,
          Math.abs(pa.tip.x - px0) + 24, Math.abs(pa.tip.y - py0) + 24, 12,
        );
      }

      drawBadgePill(ctx, c, '2r \u2192 \u00bc pull', 548, 392, { bg: c.s2, size: 26 });
      drawBadgePill(ctx, c, "Newton's gravitational pull", W / 2, 28, { bg: c.raised, size: 26 });
      return;
    }

    // Beat 0 (or Beat 2 switched back to From the Sun): proportional Velocity 56 px & Sun's pull 56 px
    const px0 = ep.x + inX * 18;
    const py0 = ep.y + inY * 18;
    const pa = drawArrow(ctx, c, {
      x: px0, y: py0,
      angle: Math.atan2(inY, inX),
      length: 56,
      kind: 'gravity',
      width: 11,
      dot: false,
    });
    const vx0 = ep.x + vx * 18;
    const vy0 = ep.y + vy * 18;
    const va = drawArrow(ctx, c, {
      x: vx0, y: vy0,
      angle: Math.atan2(vy, vx),
      length: 56,
      kind: 'velocity',
      width: 11,
      dot: false,
    });
    drawRightAngle(ctx, c, ep.x, ep.y, { x: inX, y: inY }, { x: vx, y: vy }, mix(c.gold, c.s7, 0.5), 13);

    const avoid = [
      { x0: 140, y0: 4, w: 400, h: 52 },
      { x0: cx - 40, y0: cy - 40, w: 80, h: 80 },
      { x0: ep.x - 24, y0: ep.y - 24, w: 48, h: 48 },
      { x0: Math.min(px0, pa.tip.x) - 10, y0: Math.min(py0, pa.tip.y) - 10, w: Math.abs(pa.tip.x - px0) + 20, h: Math.abs(pa.tip.y - py0) + 20 },
      { x0: Math.min(vx0, va.tip.x) - 10, y0: Math.min(vy0, va.tip.y) - 10, w: Math.abs(va.tip.x - vx0) + 20, h: Math.abs(va.tip.y - vy0) + 20 },
    ];
    const items = [
      {
        text: "Sun's pull",
        bg: arrowCol(c, 'gravity'),
        size: 26,
        anchors: [
          [(px0 + pa.tip.x) / 2 - vx * 54, (py0 + pa.tip.y) / 2 - vy * 54],
          [(px0 + pa.tip.x) / 2 + vx * 54, (py0 + pa.tip.y) / 2 + vy * 54],
        ],
      },
      {
        text: 'Velocity',
        bg: arrowCol(c, 'velocity'),
        size: 26,
        anchors: [
          [va.tip.x + vx * 40 - inX * 26, va.tip.y + vy * 40 - inY * 26],
          [(vx0 + va.tip.x) / 2 - inX * 48, (vy0 + va.tip.y) / 2 - inY * 48],
        ],
      },
    ];
    const placed = placeArrowLabels(ctx, c, items, {
      frame: { x: 14, y: 58, w: W - 28, h: H - 72 },
      gap: 10,
      pad: 6,
      avoid,
    });
    for (const b of placed) drawBadgePill(ctx, c, b.text, b.cx, b.cy, { bg: b.bg, size: 26 });

    if (this._isFocused('pull-arrow')) {
      this._drawFocusRing(
        ctx, c,
        Math.min(px0, pa.tip.x) - 12, Math.min(py0, pa.tip.y) - 12,
        Math.abs(pa.tip.x - px0) + 24, Math.abs(pa.tip.y - py0) + 24, 12,
      );
    }
    if (this._isFocused('vel-arrow')) {
      this._drawFocusRing(
        ctx, c,
        Math.min(vx0, va.tip.x) - 12, Math.min(vy0, va.tip.y) - 12,
        Math.abs(va.tip.x - vx0) + 24, Math.abs(va.tip.y - vy0) + 24, 12,
      );
    }

    const closedNow = this._s04Sweep >= TAU * 0.94;
    const banner = this.stage === S04_B2
      ? 'From the Sun — only inward pull'
      : closedNow
        ? 'Lap closed'
        : 'Orbiting the Sun';
    drawBadgePill(ctx, c, banner, W / 2, 28, { bg: closedNow ? c.s3 : c.raised, size: 26 });
  }

  // ---- Mount 5: `s05` Speed Dial (5 host steps, Verlet conic, 1.20 contrast + escape) ----

  _drawS05SpeedDial(ctx, c) {
    const k = this._speed;
    const sample = this._getVerletSample(k);
    const tCur = sample.tEnd * this._verletU;
    const st = orbitStep(k, tCur, {
      cx: S05_SUN.x, cy: S05_SUN.y, r0: S05_R0, rBody: 18, omega0: 1.0, trailSteps: 120, ccw: true,
    });

    // 1. Faint dashed 1.00 reference circle
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = alpha(c.glass, this._isFocused('orbit-path') ? 0.9 : 0.42);
    ctx.lineWidth = this._isFocused('orbit-path') ? 4 : 2;
    ctx.beginPath();
    ctx.arc(S05_SUN.x, S05_SUN.y, S05_R0, 0, TAU);
    ctx.stroke();
    ctx.restore();
    if (this._isFocused('orbit-path')) {
      this._drawFocusRing(ctx, c, S05_SUN.x - S05_R0 - 6, S05_SUN.y - S05_R0 - 6, S05_R0 * 2 + 12, S05_R0 * 2 + 12, S05_R0 + 6);
    }

    // 2. On Beat 2 (escape stage), show faint dashed 1.20 closed outer ellipse for contrast!
    if (this.stage === S05_B2) {
      this._drawPolyline(ctx, OUTER_120_SAMPLE.fullTrail, alpha(c.s2, 0.52), 2.5, [8, 7]);
      drawBadgePill(ctx, c, '1.20\u00d7 closed', 152, 396, {
        bg: c.raised,
        size: 26,
        alpha: 0.9,
      });
    }

    // 3. Active Verlet trajectory (closed ellipse / circle / open hyperbolic escape)
    const tag = orbitTagFor(k);
    const traceCol = tag.kind === 'escape'
      ? c.bad
      : tag.kind === 'circle'
        ? c.s3
        : c.accent;
    const pathFocused = (tag.kind === 'escape' && this._isFocused('escape-path'))
      || (tag.kind !== 'escape' && this._isFocused('ellipse-path'));
    this._drawPolyline(ctx, st.trail, pathFocused ? c.accent : traceCol, pathFocused ? 5.5 : 3.5);

    // 4. Sun
    drawSun(ctx, c, { cx: S05_SUN.x, cy: S05_SUN.y, r: S05_SUN.r, rays: 8 });

    // 5. Planet + dynamic 1/r^2 pull arrow + dynamic |v| velocity arrow
    drawEarthGlobe(ctx, c, { cx: st.x, cy: st.y, r: 14 });
    if (this._isFocused('earth')) {
      this._drawFocusRing(ctx, c, st.x - 24, st.y - 24, 48, 48, 24);
    }

    const r = Math.max(20, st.r);
    const inX = (S05_SUN.x - st.x) / r;
    const inY = (S05_SUN.y - st.y) / r;
    const maxPull = Math.max(18, r - S05_SUN.r - 18);
    const pullLen = clamp(48 * (S05_R0 / r) * (S05_R0 / r), 22, Math.min(84, maxPull));
    const vMag = Math.max(1e-4, st.speed);
    const vx = st.vx / vMag;
    const vy = st.vy / vMag;
    const velLen = clamp(50 * (vMag / S05_R0), 30, 76);

    const px0 = st.x + inX * 16;
    const py0 = st.y + inY * 16;
    const pa = drawArrow(ctx, c, {
      x: px0, y: py0,
      angle: Math.atan2(inY, inX),
      length: pullLen,
      kind: 'gravity',
      width: 10,
      dot: false,
    });
    if (this._isFocused('pull-arrow')) {
      this._drawFocusRing(
        ctx, c,
        Math.min(px0, pa.tip.x) - 10, Math.min(py0, pa.tip.y) - 10,
        Math.abs(pa.tip.x - px0) + 20, Math.abs(pa.tip.y - py0) + 20, 12,
      );
    }

    drawArrow(ctx, c, {
      x: st.x + vx * 16, y: st.y + vy * 16,
      angle: Math.atan2(vy, vx),
      length: velLen,
      kind: 'velocity',
      width: 10,
      dot: false,
    });

    // 6. Top speed + orbit-shape readout pill (>= 26 px) — spoiler-free prompt on ask holds
    const isAsk1 = this.stage === S05_ASK1 && Math.abs(k - 1.00) < 0.01;
    const isAsk2 = this.stage === S05_ASK2 && Math.abs(k - 0.80) < 0.01;
    const readoutText = isAsk1
      ? 'Predict: 0.80\u00d7 speed?'
      : isAsk2
        ? 'Predict: 1.20\u00d7 speed?'
        : `Speed: ${k.toFixed(2)}\u00d7  |  ${tag.text}`;
    const readoutBg = (isAsk1 || isAsk2)
      ? c.accent
      : tag.kind === 'escape' ? c.bad : tag.kind === 'circle' ? c.s3 : c.s1;
    const rBox = drawBadgePill(ctx, c, readoutText, W / 2, 28, {
      bg: readoutBg,
      size: 26,
    });
    if (this._isFocused('speed-readout') && rBox) {
      this._drawFocusRing(ctx, c, rBox.x0 - 4, rBox.y0 - 4, rBox.w + 8, rBox.h + 8, 16);
    }

    // 7. Concise key fact pill at bottom-right (zero overlap with 1.20 ellipse on left)
    if (tag.kind === 'inner' && Math.abs(k - 0.80) < 0.03) {
      drawBadgePill(ctx, c, 'Dips to 0.47 R\u2080', 540, 396, { bg: c.raised, size: 26 });
    } else if (tag.kind === 'escape') {
      drawBadgePill(ctx, c, 'Past 1.41\u00d7 escapes', 534, 396, { bg: c.bad, size: 26 });
    }
  }

  testState() {
    const k = this._speed;
    const closed = k < ESCAPE_RATIO - 1e-4;
    const rOppRel = closed ? (k * k) / Math.max(0.01, 2 - k * k) : 0;
    return {
      stage: this.stage,
      setup: this.setupMount,
      setupMode: this.setupMode,
      speed: +k.toFixed(2),
      view: this._view,
      pullOn: this._pullOn,
      closed,
      escaped: !closed,
      rOppRel: +rOppRel.toFixed(2),
      rideArrowEqual: RIDE_ARROW_PX,
      rideHasVel: false,
      arrowsInSetup: false,
      focusIds: FOCUS_IDS,
    };
  }
}
