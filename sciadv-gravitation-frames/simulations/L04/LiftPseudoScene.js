// LiftPseudoScene.js - Indoor lift shaft with a 50 kg SimFigure passenger on a floor scale
// (blk-l04-s05). Strictly proportional on-body force arrows at 0.18 px/N: weight (500 N down),
// dashed glowing pseudo force (-50 * a), and floor push (N = 500 + 50 * a).
// Supports WORLDS (steady, up_accel, up_brake, cable_cut), breakIt (zero-scale), and Focus cues.
// No g symbol, no "weightless", no "free fall", no outdoor grass/sky.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, H, mix, alpha, darken, luma, font, rr, pill, clamp, clamp01, lerp,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { drawLiftCar } from '../shared/FramesVehicles.js';
import { drawStandingPassenger } from '../shared/FramesActors.js';
import { drawArrow, arrowCol } from '../shared/FramesArrows.js';

const MASS_KG = 50;
const WEIGHT_N = 500;
const PX_PER_N = 0.18;          // 500 N = 90 px, 600 N = 108 px, 400 N = 72 px, 100 N = 18 px
const A_MIN = -4;
const A_MAX = 4;
const A_STEP = 0.5;
const A_DEF = 2;
const CUT_A = -10;              // downward acceleration when cable snaps (no g symbol)
const BEAT_DUR = 1.8;           // bounded motion duration on beat entry / cable cut (s)
const TWEEN_DUR = 0.4;          // smooth arrow & scale transition on slider move (s)
const SQ = '\u00b2';
const MINUS = '\u2212';

const SHAFT_X = 216;
const CAR_W = 218;
const CAR_H = 248;
const SHAFT_TOP = 64;
const SHAFT_BOT = 496;
const FLOOR_BASE_Y = 398;       // steady / normal settled floor Y
const FLOOR_CUT_Y = 442;        // dropped floor Y after cable snaps

const PANEL_X = 404;
const PANEL_W = 258;

const FOCUS_IDS = [
  'lift-car',
  'weight-arrow',
  'pseudo-arrow',
  'scale-readout',
  'cable',
  'floor-arrow',
];

const MAP = [
  [{ idx: 0, dwellMs: null }],  // beat 0: going up, speeding up (+2 m/s²)
  [{ idx: 1, dwellMs: null }],  // beat 1: cable cut (-10 m/s²)
  [{ idx: 2, dwellMs: null }],  // beat 2: going up, braking (-2 m/s²)
];

const easeOutCubic = (u) => 1 - (1 - clamp01(u)) ** 3;
const easeInOut = (u) => {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
};

function fmtAcc(a, cut) {
  if (cut) return `10 m/s${SQ} down`;
  if (Math.abs(a) < 1e-6) return `0.0 m/s${SQ}`;
  const s = a > 0 ? '+' : MINUS;
  return `${s}${Math.abs(a).toFixed(1)} m/s${SQ}`;
}

function statusText(a, cut) {
  if (cut) return 'Cable cut \u2014 falling';
  if (a > 0.05) return 'Going up, speeding up';
  if (a < -0.05) return 'Going up, braking';
  return 'Going up, steady';
}

export class LiftPseudoScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'none';
  static IRIS = false;
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL =
    'An indoor lift car inside guide rails with a 50 kg passenger standing on a floor scale. Strictly proportional arrows on the passenger show weight, pseudo force, and floor push as the lift accelerates upward, brakes, or falls when the cable is cut.';

  static CONTROLS = [
    { type: 'slider', id: 'acc', label: 'Lift acceleration', min: A_MIN, max: A_MAX, step: A_STEP, value: A_DEF, suffix: ` m/s${SQ}` },
    { type: 'button', id: 'cut_cable', label: 'Cut cable' },
    { type: 'button', id: 'reset', label: 'Reset' },
  ];

  static WORLDS = {
    steady:    { label: { en: 'Going up, steady' },      params: { a: 0, cut: false } },
    up_accel:  { label: { en: 'Going up, speeding up' }, params: { a: 2, cut: false } },
    up_brake:  { label: { en: 'Going up, braking' },     params: { a: -2, cut: false } },
    cable_cut: { label: { en: 'Cable cut' },             params: { a: -10, cut: true } },
  };

  constructor(container, config) {
    super(container, config);
    this._a = A_DEF;
    this._cableCut = false;
    this._mode = 'rise';         // 'steady' | 'rise' | 'brake' | 'cut'
    this._anim = null;           // { kind: 'beat' | 'tween', t, dur, fromA, toA, fromCut, toCut, fromY, toY }
    this._dispA = A_DEF;         // smoothed effective acceleration for arrows & scale
    this._floorY = FLOOR_BASE_Y;
    this._cutGap = 0;
    this._shaftScroll = 0;
    this._narr = null;
  }

  enter(stage) {
    const still = reducedMotion();
    if (stage === 0) {
      this._a = 2;
      this._cableCut = false;
      this._startBeatAnim('rise', 0, 2, false, false, still);
    } else if (stage === 1) {
      this._a = 2;
      this._cableCut = true;
      this._startBeatAnim('cut', 2, CUT_A, false, true, still);
    } else {
      this._a = -2;
      this._cableCut = false;
      this._startBeatAnim('brake', 0, -2, false, false, still);
    }
  }

  _startBeatAnim(mode, fromA, toA, fromCut, toCut, instant = false) {
    this._mode = mode;
    const targetY = toCut ? FLOOR_CUT_Y : FLOOR_BASE_Y;
    const startY = mode === 'cut' ? FLOOR_BASE_Y - 18 : mode === 'rise' ? FLOOR_BASE_Y + 18 : FLOOR_BASE_Y + 12;
    if (instant) {
      this._anim = null;
      this._dispA = toA;
      this._floorY = targetY;
      this._cutGap = toCut ? 34 : 0;
      this._shaftScroll = this._restScrollFor(mode);
      return;
    }
    this._anim = {
      kind: 'beat',
      mode,
      t: 0,
      dur: BEAT_DUR,
      fromA,
      toA,
      fromCut,
      toCut,
      fromY: startY,
      toY: targetY,
    };
    this._dispA = fromA;
    this._floorY = startY;
    this._cutGap = fromCut ? 34 : 0;
    this._shaftScroll = 0;
    this.animateFor?.(2000);
  }

  _restScrollFor(mode) {
    if (mode === 'rise') return 112;
    if (mode === 'brake') return 84;
    if (mode === 'cut') return -126;
    return 0;
  }

  _startTween(toA, toCut) {
    const still = reducedMotion();
    const targetY = toCut ? FLOOR_CUT_Y : FLOOR_BASE_Y;
    this._mode = toCut ? 'cut' : toA > 0.05 ? 'rise' : toA < -0.05 ? 'brake' : 'steady';
    if (still) {
      this._anim = null;
      this._dispA = toA;
      this._floorY = targetY;
      this._cutGap = toCut ? 34 : 0;
      this._shaftScroll = this._restScrollFor(this._mode);
      return;
    }
    if (toCut && !this._cableCut) {
      this._startBeatAnim('cut', this._dispA, CUT_A, false, true, false);
      return;
    }
    this._anim = {
      kind: 'tween',
      mode: this._mode,
      t: 0,
      dur: TWEEN_DUR,
      fromA: this._dispA,
      toA,
      fromCut: this._cutGap > 1,
      toCut,
      fromY: this._floorY,
      toY: targetY,
      fromScroll: this._shaftScroll,
      toScroll: this._restScrollFor(this._mode),
    };
    this.animateFor?.(650);
  }

  applyWorldParams(rest) {
    if (!rest) return;
    const nextCut = Boolean(rest.cut);
    const nextA = Number.isFinite(rest.a) ? clamp(rest.a, A_MIN, A_MAX) : this._a;
    if (nextCut) {
      this._cableCut = true;
      this._startBeatAnim('cut', this._dispA, CUT_A, false, true, reducedMotion());
    } else {
      this._cableCut = false;
      this._a = nextA;
      const mode = nextA > 0.05 ? 'rise' : nextA < -0.05 ? 'brake' : 'steady';
      this._startBeatAnim(mode, 0, nextA, false, false, reducedMotion());
    }
    this.requestUiUpdate?.();
  }

  worldValues() {
    return { acc: this._cableCut ? CUT_A : this._a };
  }

  getControlValue(id) {
    if (id === 'acc') return this._a;
    return super.getControlValue(id);
  }

  isControlDisabled(id) {
    if (id === 'acc') return this._cableCut;
    if (id === 'cut_cable') return this._cableCut;
    return super.isControlDisabled(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'acc') {
      const next = Number(v);
      if (Number.isFinite(next)) {
        this._cableCut = false;
        this._a = clamp(next, A_MIN, A_MAX);
        this._startTween(this._a, false);
      }
    } else if (id === 'cut_cable') {
      if (!this._cableCut) {
        this._startBeatAnim('cut', this._dispA, CUT_A, false, true, reducedMotion());
        this._cableCut = true;
      }
    } else if (id === 'reset') {
      const targetA = this.stage === 2 ? -2 : this.stage === 0 ? 2 : 0;
      this._cableCut = false;
      this._a = targetA;
      this._startTween(targetA, false);
    }
    this.requestUiUpdate?.();
  }

  narrationFocus(f) {
    if (f?.narrated) {
      this._narr = { on: new Set(f.on || []), held: new Set(f.held || []) };
    } else {
      this._narr = null;
    }
    this.animateFor?.(300);
  }

  _focusRole(id) {
    if (!this._narr) return 'none';
    if (this._narr.on.has(id)) return 'on';
    if (this._narr.held.has(id)) return 'held';
    return 'dim';
  }

  update(d) {
    if (!this._anim) return;
    const an = this._anim;
    an.t = Math.min(an.dur, an.t + d);
    const u = clamp01(an.t / an.dur);

    if (an.kind === 'beat') {
      if (an.mode === 'rise') {
        // Accelerating upward: floor markers scroll downward quadratically
        const k = easeOutCubic(u);
        this._shaftScroll = 112 * u * u;
        this._floorY = lerp(an.fromY, an.toY, easeInOut(u));
        this._dispA = lerp(an.fromA, an.toA, k);
        this._cutGap = 0;
      } else if (an.mode === 'cut') {
        // Cable snaps cleanly at u = 0.08, then accelerates downward
        const dropU = clamp01((u - 0.08) / 0.92);
        const snapK = easeOutCubic(clamp01(u / 0.32));
        this._cutGap = lerp(0, 34, snapK);
        this._shaftScroll = -126 * dropU * dropU;
        this._floorY = lerp(an.fromY, an.toY, dropU * dropU);
        this._dispA = lerp(an.fromA, an.toA, easeOutCubic(clamp01(u / 0.55)));
      } else if (an.mode === 'brake') {
        // Moving upward while slowing down: starts faster, decelerates cleanly to rest
        const decelU = 2 * u - u * u;
        this._shaftScroll = 84 * decelU;
        this._floorY = lerp(an.fromY, an.toY, easeInOut(u));
        this._dispA = lerp(an.fromA, an.toA, easeOutCubic(u));
        this._cutGap = 0;
      } else {
        this._shaftScroll = 0;
        this._floorY = an.toY;
        this._dispA = an.toA;
        this._cutGap = 0;
      }
    } else {
      const k = easeOutCubic(u);
      this._dispA = lerp(an.fromA, an.toA, k);
      this._floorY = lerp(an.fromY, an.toY, k);
      this._cutGap = lerp(an.fromCut ? 34 : 0, an.toCut ? 34 : 0, k);
      this._shaftScroll = lerp(an.fromScroll, an.toScroll, k);
    }

    if (an.t >= an.dur) {
      this._dispA = an.toA;
      this._floorY = an.toY;
      this._cutGap = an.toCut ? 34 : 0;
      this._shaftScroll = this._restScrollFor(an.mode);
      this._anim = null;
    }
  }

  busy() {
    return !!this._anim;
  }

  draw(ctx, c) {
    this._drawIndoorShaftBackdrop(ctx, c);

    const effA = this._dispA;
    const isCut = this._cableCut || this._cutGap > 2;
    const pseudoSigned = -MASS_KG * effA;            // + = upward, - = downward
    const pseudoMag = Math.abs(pseudoSigned);
    const floorN = Math.max(0, WEIGHT_N + MASS_KG * effA);

    // 1. Lift car + rails + hoist cable + floor scale
    const car = drawLiftCar(ctx, c, {
      cx: SHAFT_X,
      floorY: this._floorY,
      w: CAR_W,
      h: CAR_H,
      shaftTop: SHAFT_TOP,
      shaftBot: SHAFT_BOT,
      tone: 1,
      cableCut: isCut,
      cutGap: this._cutGap,
      scaleN: Math.round(floorN),
      showScale: true,
      showScaleText: false,
      showShaft: true,
    });

    // Focus outline on lift-car or cable when Focus cue is active
    this._drawFocusHalo(ctx, c, 'lift-car', car.box.x0 - 4, car.box.y0 - 4, car.box.w + 8, car.box.h + 8, 14);
    this._drawFocusHalo(ctx, c, 'cable', SHAFT_X - 24, SHAFT_TOP + 6, 48, Math.max(32, car.roofY - SHAFT_TOP - 12), 10);

    // 2. Standing SimFigure passenger (50 kg) on scale top
    const standY = car.standPoint.y;
    const floatLift = isCut ? clamp((this._cutGap / 34) * 5, 0, 5) : 0;
    const mood = isCut ? 'oops' : effA > 1.5 ? 'effort' : 'smile';
    drawStandingPassenger(ctx, c, {
      x: SHAFT_X,
      y: standY - floatLift,
      height: 132,
      facing: 1,
      lurchAngle: 0,
      mood,
      noShadow: isCut,
    });

    // 3. Strictly proportional on-body arrows at 0.18 px/N
    const torsoY = standY - floatLift - 92;
    const wLen = WEIGHT_N * PX_PER_N;               // 90 px -> tip stops cleanly above scale digits
    const pLen = pseudoMag * PX_PER_N;              // 0..90 px
    const nLen = floorN * PX_PER_N;                 // 0..126 px

    // Floor push (emerald normal arrow, left of feet going straight up)
    if (nLen >= 1) {
      const fx = SHAFT_X - 60;
      const fy = standY - 2;
      const fAlpha = this._arrowAlpha('floor-arrow');
      drawArrow(ctx, c, {
        x: fx,
        y: fy,
        angle: -Math.PI / 2,
        length: nLen,
        kind: 'normal',
        width: 11,
        alpha: fAlpha,
      });
      this._drawFocusHalo(ctx, c, 'floor-arrow', fx - 20, fy - nLen - 8, 40, nLen + 16, 12);
    }

    // Weight (gold gravity arrow, torso going straight down)
    {
      const wx = SHAFT_X - 24;
      const wy = torsoY;
      const wAlpha = this._arrowAlpha('weight-arrow');
      drawArrow(ctx, c, {
        x: wx,
        y: wy,
        angle: Math.PI / 2,
        length: wLen,
        kind: 'gravity',
        width: 11,
        alpha: wAlpha,
      });
      this._drawFocusHalo(ctx, c, 'weight-arrow', wx - 20, wy - 8, 40, wLen + 16, 12);
    }

    // Pseudo force (dashed glowing arrow, right of torso; hidden at a = 0)
    if (pLen >= 1) {
      const px = SHAFT_X + 46;
      const py = torsoY;
      const pUp = pseudoSigned > 0;
      const pAlpha = this._arrowAlpha('pseudo-arrow');
      drawArrow(ctx, c, {
        x: px,
        y: py,
        angle: pUp ? -Math.PI / 2 : Math.PI / 2,
        length: pLen,
        kind: 'pseudo',
        width: 11,
        alpha: pAlpha,
      });
      const yTop = pUp ? py - pLen - 8 : py - 8;
      this._drawFocusHalo(ctx, c, 'pseudo-arrow', px - 22, yTop, 44, pLen + 16, 12);
    }

    // 4. Top status banner (unambiguous upward motion vs cable cut)
    this._drawHeader(ctx, c, isCut);

    // 5. Right readout panel (scale reading + 3 force values + acceleration)
    this._drawReadoutPanel(ctx, c, effA, isCut, pseudoSigned, floorN);
  }

  _arrowAlpha(id) {
    const role = this._focusRole(id);
    if (role === 'dim') return 0.38;
    return 1;
  }

  _drawFocusHalo(ctx, c, id, x, y, w, h, r) {
    if (this._focusRole(id) !== 'on') return;
    ctx.save();
    rr(ctx, x, y, w, h, r);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }

  _drawIndoorShaftBackdrop(ctx, c) {
    const day = luma(c.bgDeep) > 0.5;
    // Warm indoor corridor wall (never outdoor sky+grass)
    const wall = day ? mix(c.bgSurface, c.bgDeep, 0.35) : mix(c.bgDeep, c.bgSurface, 0.32);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, H);

    // Subtle tiled wall courses
    const grout = alpha(c.stroke, day ? 0.22 : 0.28);
    ctx.strokeStyle = grout;
    ctx.lineWidth = 2;
    for (let y = 52; y < H; y += 44) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    for (let x = 36; x < W; x += 68) {
      ctx.beginPath();
      ctx.moveTo(x, 52);
      ctx.lineTo(x, H);
      ctx.stroke();
    }

    // Ceiling lintel & shaft pit floor pad
    const slab = mix(c.stroke, c.bgSurface, day ? 0.48 : 0.25);
    ctx.fillStyle = slab;
    ctx.fillRect(0, 0, W, 56);
    ctx.fillStyle = darken(slab, 0.25);
    ctx.fillRect(0, 54, W, 4);
    ctx.fillStyle = slab;
    ctx.fillRect(0, SHAFT_BOT, W, H - SHAFT_BOT);
    ctx.fillStyle = darken(slab, 0.28);
    ctx.fillRect(0, SHAFT_BOT, W, 3);

    // Scrolling floor-level markers inside shaft wall (show real lift travel)
    ctx.save();
    rr(ctx, SHAFT_X - CAR_W / 2 - 22, SHAFT_TOP + 2, CAR_W + 44, SHAFT_BOT - SHAFT_TOP - 4, 8);
    ctx.clip();
    const bandPitch = 92;
    const mod = ((this._shaftScroll % bandPitch) + bandPitch) % bandPitch;
    const bandCol = alpha(c.stroke, day ? 0.22 : 0.32);
    for (let k = -1; k <= 6; k++) {
      const y = SHAFT_TOP + k * bandPitch + mod;
      ctx.fillStyle = bandCol;
      ctx.fillRect(SHAFT_X - CAR_W / 2 - 18, y, CAR_W + 36, 4);
      // Small side bracket marks on left/right shaft walls
      ctx.fillStyle = alpha(c.labelMuted, 0.45);
      rr(ctx, SHAFT_X - CAR_W / 2 - 12, y - 5, 10, 14, 3);
      ctx.fill();
      rr(ctx, SHAFT_X + CAR_W / 2 + 2, y - 5, 10, 14, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawHeader(ctx, c, isCut) {
    const status = statusText(this._a, isCut);
    const bg = isCut ? c.bad : this._a > 0.05 ? c.s1 : this._a < -0.05 ? c.s2 : c.raised;
    pill(ctx, c, status, 18, 28, { align: 'left', bg, size: 24, display: true });
    pill(ctx, c, '50 kg passenger', W - 18, 28, { align: 'right', bg: c.raised, size: 22 });
  }

  _drawReadoutPanel(ctx, c, effA, isCut, pseudoSigned, floorN) {
    const x = PANEL_X;
    const w = PANEL_W;

    // Card 1: Digital Scale Reading
    const sy = 76;
    const sh = 122;
    this._panelCard(ctx, c, x, sy, w, sh, isCut ? c.bad : c.s3);
    ctx.save();
    ctx.font = font(c, 700, 22);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Scale reading', x + w / 2, sy + 14);
    ctx.font = font(c, 800, 46, true);
    ctx.fillStyle = isCut ? c.bad : c.label;
    ctx.fillText(`${Math.round(floorN)} N`, x + w / 2, sy + 44);
    ctx.restore();
    this._drawFocusHalo(ctx, c, 'scale-readout', x - 4, sy - 4, w + 8, sh + 8, 16);

    // Card 2: Lift acceleration readout
    const ay = 212;
    const ah = 74;
    this._panelCard(ctx, c, x, ay, w, ah, c.stroke);
    ctx.save();
    ctx.font = font(c, 700, 20);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Lift acceleration', x + w / 2, ay + 10);
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = isCut ? c.bad : c.label;
    ctx.fillText(fmtAcc(effA, isCut), x + w / 2, ay + 36);
    ctx.restore();

    // Card 3: Three force magnitudes (matching on-body arrow colours)
    const fy = 300;
    const fh = 192;
    this._panelCard(ctx, c, x, fy, w, fh, c.stroke);
    const pMag = Math.round(Math.abs(pseudoSigned));
    const pDir = pMag === 0 ? '' : pseudoSigned > 0 ? ' \u2191' : ' \u2193';
    const fVal = Math.round(floorN);
    const fDir = fVal > 0 ? ' \u2191' : '';
    const rows = [
      { label: 'Weight', val: `${WEIGHT_N} N \u2193`, col: arrowCol(c, 'gravity'), dashed: false },
      { label: 'Pseudo', val: `${pMag} N${pDir}`, col: arrowCol(c, 'pseudo'), dashed: true },
      { label: 'Floor',  val: `${fVal} N${fDir}`, col: arrowCol(c, 'normal'), dashed: false },
    ];
    rows.forEach((row, idx) => {
      const ry = fy + 38 + idx * 56;
      // Colour swatch matching arrow style
      ctx.save();
      if (row.dashed) {
        ctx.strokeStyle = row.col;
        ctx.lineWidth = 6;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(x + 16, ry);
        ctx.lineTo(x + 42, ry);
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        rr(ctx, x + 16, ry - 6, 26, 12, 6);
        ctx.fillStyle = row.col;
        ctx.fill();
        ctx.strokeStyle = darken(row.col, 0.42);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.font = font(c, 800, 23);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.label, x + 52, ry);

      ctx.font = font(c, 800, 24, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'right';
      ctx.fillText(row.val, x + w - 16, ry);
      ctx.restore();
    });
  }

  _panelCard(ctx, c, x, y, w, h, rimCol) {
    ctx.save();
    rr(ctx, x, y + 4, w, h, 14);
    ctx.fillStyle = darken(c.bgSurface, 0.25);
    ctx.fill();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  testState() {
    const a = this._cableCut ? CUT_A : this._a;
    const pseudo = MASS_KG * Math.abs(a);
    return {
      stage: this.stage,
      cut: this._cableCut,
      a,
      acc: a,
      weightN: WEIGHT_N,
      pseudoN: pseudo,
      pseudoDir: a > 0 ? 'down' : a < 0 ? 'up' : 'none',
      scaleN: this._cableCut ? 0 : WEIGHT_N + MASS_KG * a,
      status: statusText(this._a, this._cableCut),
      focusIds: FOCUS_IDS,
    };
  }
}
