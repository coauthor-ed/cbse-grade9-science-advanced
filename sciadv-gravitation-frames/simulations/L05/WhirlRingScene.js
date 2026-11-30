// WhirlRingScene.js - Top-down matte lab workbench showing Activity 3.2 (ring whirled
// on a 1 m thread, blk-l05-s01) and the 4-point tangent-release question (q01-cut-four-points).
// Physics: anticlockwise circular motion with true T proportional to v^2 pull scaling
// (pullPx = 4.2 * rev^2 when rev >= 2.0; below 2.0 rev/s thread goes slack, pull fades to 0,
// and ring dips inward to R * (1 - 0.48 * slack)). Zero g or mg; zero outdoor sky/grass.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, alpha, darken, luma, font, rr, clamp, clamp01, lerp,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  RING_R, BALANCE_REV, orbitPoint, threadUnit, drawPivot, drawRing, drawThread,
  drawFray, drawKeptPath, drawRightAngle, tangentFlyOff,
} from '../shared/FramesSpace.js';
import { drawArrow, drawBadgePill, placeArrowLabels, arrowCol } from '../shared/FramesArrows.js';

const W = 680;
const H = 440;
const TAU = Math.PI * 2;
const CX = 216;
const CY = 216;
const R = 122;
const SETUP_CX = 340;
const SETUP_CY = 222;
const SETUP_R = 114;
const DEFAULT_REV = 3.0;
const SETTLE_ANG = -0.18; // right-hand anticlockwise settle angle (clear of banner, card & arrows)
const FOCUS_PULSE_S = 0.6;

const S_SETUP = 99;
const MAP3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const MAP_SETUP = [[{ idx: S_SETUP, dwellMs: null }]];

const CUT_SPECS = {
  top:    { angle: -Math.PI / 2, label: 'Straight left',  pillPos: [340, 52] },
  right:  { angle: 0,            label: 'Straight up',    pillPos: [544, 222] },
  bottom: { angle: Math.PI / 2,  label: 'Straight right', pillPos: [340, 392] },
  left:   { angle: Math.PI,      label: 'Straight down',  pillPos: [136, 222] },
};

const FOCUS_IDS = [
  'ring',
  'pull-arrow',
  'vel-arrow',
  'finger-pivot',
  'thread',
  'kept-circle',
];

const easeOutCubic = (u) => 1 - (1 - clamp01(u)) ** 3;
const easeInOut = (u) => {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
};

function slackFor(rev) {
  return rev < BALANCE_REV ? clamp01(0.3 + 0.7 * (BALANCE_REV - rev)) : 0;
}

function radiusFor(rev) {
  return R * (1 - 0.48 * slackFor(rev));
}

function pullPxFor(rev) {
  return rev >= BALANCE_REV ? 4.2 * rev * rev : 0;
}

function velPxFor(rev) {
  return 24 + 10 * rev;
}

export class WhirlRingScene extends SimScene {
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
    3: MAP3,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static FOCUS_IDS = FOCUS_IDS;
  static ARIA_LABEL =
    'Top-down view of a lab workbench with a ring whirled anticlockwise on a thread around a finger pivot. The inward pull arrow grows with the square of whirl speed while the tangential velocity arrow stays at 90 degrees. Below 2.0 revolutions per second the thread goes slack and the ring drifts inward.';

  static CONTROLS = [
    { type: 'slider', id: 'speed', label: 'Whirl speed', min: 1.0, max: 5.0, step: 0.5, value: DEFAULT_REV, suffix: ' rev/s' },
    { type: 'button', id: 'whirl', label: 'Whirl' },
  ];

  static WORLDS = {
    whirl:      { label: { en: 'Whirl ring' },    params: { speed: 3.0, cutPoint: null } },
    cut_top:    { label: { en: 'Cut at top' },    params: { speed: 3.0, cutPoint: 'top' } },
    cut_right:  { label: { en: 'Cut at right' },  params: { speed: 3.0, cutPoint: 'right' } },
    cut_bottom: { label: { en: 'Cut at bottom' }, params: { speed: 3.0, cutPoint: 'bottom' } },
    cut_left:   { label: { en: 'Cut at left' },   params: { speed: 3.0, cutPoint: 'left' } },
  };

  constructor(container, config) {
    super(container, config);
    this._rev = DEFAULT_REV;
    this._dispRev = DEFAULT_REV;
    this._ang = SETTLE_ANG;
    this._rad = R;
    this._slack = 0;
    this._threadDim = 0;       // 0..1 soft fade on beat 2 ("No thread in space?")
    this._anim = null;         // bounded animation descriptor
    this._cutPoint = null;     // null | 'top' | 'right' | 'bottom' | 'left'
    this._cutT = 0;            // 0..CUT_TOTAL when cut world active
    this._foundSlow = false;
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
    return this.hostRole === 'setup'
      || this.config?.role === 'setup'
      || this.config?.config?.role === 'setup'
      || this.setupMode === 'cut_four_points'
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

  _isFocused(id) {
    return this._narrFocus.narrated && this._narrFocus.on.has(id);
  }

  enter(stage) {
    this._anim = null;
    this._cutPoint = null;
    this._cutT = 0;
    this._threadDim = 0;
    this._foundSlow = false;
    const still = reducedMotion();

    if (this.setupMount) {
      this._rev = DEFAULT_REV;
      this._dispRev = DEFAULT_REV;
      this._ang = -Math.PI / 2;
      this._rad = SETUP_R;
      this._slack = 0;
      return;
    }

    if (stage === 0) {
      this._rev = DEFAULT_REV;
      this._dispRev = DEFAULT_REV;
      this._slack = 0;
      this._rad = R;
      this._ang = SETTLE_ANG;
      if (!still) {
        const d = dur(2.4);
        this._anim = { kind: 'whirl', t: 0, dur: d, turns: 1.25, rev: DEFAULT_REV };
        this.animateFor?.(Math.round((d + 0.4) * 1000));
      }
    } else if (stage === 1) {
      this._rev = 1.5;
      if (still) {
        this._dispRev = 1.5;
        this._slack = slackFor(1.5);
        this._rad = radiusFor(1.5);
        this._ang = SETTLE_ANG;
      } else {
        const d = dur(2.2);
        this._dispRev = DEFAULT_REV;
        this._slack = 0;
        this._rad = R;
        this._ang = SETTLE_ANG + 0.85 * TAU;
        this._anim = { kind: 'slowdown', t: 0, dur: d, fromRev: DEFAULT_REV, toRev: 1.5 };
        this.animateFor?.(Math.round((d + 0.4) * 1000));
      }
    } else {
      this._rev = DEFAULT_REV;
      this._dispRev = DEFAULT_REV;
      this._slack = 0;
      this._rad = R;
      this._ang = SETTLE_ANG;
      if (still) {
        this._threadDim = 1;
      } else {
        const d = dur(1.8);
        this._threadDim = 0;
        this._anim = { kind: 'dim_thread', t: 0, dur: d };
        this.animateFor?.(Math.round((d + 0.4) * 1000));
      }
    }
  }

  _startWhirlRun(rev) {
    const r = clamp(rev, 1.0, 5.0);
    const still = reducedMotion();
    const targetSlack = slackFor(r);
    const targetRad = radiusFor(r);
    if (still) {
      this._anim = null;
      this._dispRev = r;
      this._slack = targetSlack;
      this._rad = targetRad;
      this._ang = SETTLE_ANG;
      return;
    }
    if (r < BALANCE_REV) {
      const d = dur(0.85);
      this._anim = {
        kind: 'morph', t: 0, dur: d,
        fromRev: this._dispRev, toRev: r,
        fromSlack: this._slack, toSlack: targetSlack,
        fromRad: this._rad, toRad: targetRad,
      };
      this.animateFor?.(Math.round((d + 0.35) * 1000));
    } else {
      const d = dur(1.9);
      this._anim = {
        kind: 'whirl_morph', t: 0, dur: d,
        fromRev: this._dispRev, toRev: r,
        fromSlack: this._slack, toSlack: 0,
        fromRad: this._rad, toRad: R,
        turns: 0.75 + 0.12 * r,
      };
      this.animateFor?.(Math.round((d + 0.35) * 1000));
    }
  }

  _startCutWorld(cutPoint) {
    if (!cutPoint || !CUT_SPECS[cutPoint]) {
      this._cutPoint = null;
      this._cutT = 0;
      this._anim = null;
      return;
    }
    this._cutPoint = cutPoint;
    this._rev = DEFAULT_REV;
    this._dispRev = DEFAULT_REV;
    this._slack = 0;
    const totalDur = 1.95;
    if (reducedMotion()) {
      this._cutT = totalDur;
      this._anim = null;
      return;
    }
    this._cutT = 0;
    this._anim = { kind: 'cut', t: 0, dur: dur(totalDur), cutPoint };
    this.animateFor?.(2400);
  }

  applyWorldParams(rest) {
    if (!rest) return;
    if (Object.prototype.hasOwnProperty.call(rest, 'cutPoint')) {
      if (rest.cutPoint) {
        this._startCutWorld(rest.cutPoint);
      } else {
        this._cutPoint = null;
        this._cutT = 0;
        if (!this.setupMount) this._startWhirlRun(this._rev);
      }
    }
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      ...super.worldValues(),
      speed: this._rev,
      cutPoint: this._cutPoint,
    };
  }

  isControlHidden() {
    return this.setupMount;
  }

  getControlValue(id) {
    if (id === 'speed') return this._rev;
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'speed') {
      const next = clamp(Number(v), 1.0, 5.0);
      if (Number.isFinite(next)) {
        this._rev = next;
        this._cutPoint = null;
        this._startWhirlRun(next);
        if (next < BALANCE_REV && !this._foundSlow) {
          this._foundSlow = true;
          const p = orbitPoint(CX, CY, this._rad, this._ang);
          this.celebrate(p.x, p.y, 16);
        }
      }
    } else if (id === 'whirl') {
      this._cutPoint = null;
      this._startWhirlRun(this._rev);
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    const an = this._anim;
    if (!an) return;
    an.t = Math.min(an.dur, an.t + d);
    const u = clamp01(an.t / Math.max(0.01, an.dur));

    if (an.kind === 'whirl') {
      // Anticlockwise = decreasing angle, settling cleanly at SETTLE_ANG
      this._ang = SETTLE_ANG + (1 - easeOutCubic(u)) * an.turns * TAU;
      this._dispRev = an.rev;
      this._slack = 0;
      this._rad = R;
    } else if (an.kind === 'slowdown') {
      const k = easeInOut(u);
      this._dispRev = lerp(an.fromRev, an.toRev, k);
      // Smoothly ramp slack across the threshold so no single frame pops > 4%
      const slackU = easeInOut(clamp01((u - 0.42) / 0.50));
      this._slack = lerp(0, slackFor(an.toRev), slackU);
      this._rad = R * (1 - 0.48 * this._slack);
      // Anticlockwise turn slows and parks at SETTLE_ANG as thread goes slack
      const spinU = clamp01(u / 0.65);
      this._ang = SETTLE_ANG + (1 - easeOutCubic(spinU)) * 0.85 * TAU;
    } else if (an.kind === 'dim_thread') {
      const spinU = clamp01(u / 0.68);
      this._ang = SETTLE_ANG + (1 - easeOutCubic(spinU)) * 0.85 * TAU;
      this._dispRev = DEFAULT_REV;
      this._slack = 0;
      this._rad = R;
      this._threadDim = easeInOut(clamp01((u - 0.45) / 0.55));
    } else if (an.kind === 'morph') {
      const k = easeOutCubic(u);
      this._dispRev = lerp(an.fromRev, an.toRev, k);
      this._slack = lerp(an.fromSlack, an.toSlack, k);
      this._rad = lerp(an.fromRad, an.toRad, k);
    } else if (an.kind === 'whirl_morph') {
      const k = easeOutCubic(u);
      this._dispRev = lerp(an.fromRev, an.toRev, clamp01(u * 2.2));
      this._slack = lerp(an.fromSlack, an.toSlack, clamp01(u * 2.4));
      this._rad = lerp(an.fromRad, an.toRad, clamp01(u * 2.4));
      this._ang = SETTLE_ANG + (1 - k) * an.turns * TAU;
    } else if (an.kind === 'cut') {
      this._cutT = u * 1.95;
    }

    if (an.t >= an.dur) {
      if (an.kind === 'whirl' || an.kind === 'whirl_morph') {
        this._ang = SETTLE_ANG;
        this._dispRev = this._rev;
        this._slack = slackFor(this._rev);
        this._rad = radiusFor(this._rev);
      } else if (an.kind === 'slowdown') {
        this._ang = SETTLE_ANG;
        this._dispRev = an.toRev;
        this._slack = slackFor(an.toRev);
        this._rad = radiusFor(an.toRev);
      } else if (an.kind === 'dim_thread') {
        this._ang = SETTLE_ANG;
        this._dispRev = DEFAULT_REV;
        this._slack = 0;
        this._rad = R;
        this._threadDim = 1;
      } else if (an.kind === 'morph') {
        this._dispRev = an.toRev;
        this._slack = an.toSlack;
        this._rad = an.toRad;
      } else if (an.kind === 'cut') {
        this._cutT = 1.95;
      }
      this._anim = null;
    }
  }

  busy() {
    if (this._anim) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  // ---- Backdrop: Top-down matte lab workbench (ZERO sky/grass) ---------------------------

  _drawWorkbench(ctx, c) {
    const day = luma(c.bgDeep) > 0.5;
    const matBase = day ? mix(c.bgSurface, c.bgDeep, 0.24) : mix(c.bgDeep, c.bgSurface, 0.42);
    const matEdge = darken(matBase, day ? 0.14 : 0.25);

    // Subtle workbench table border + matte cutting-mat inset
    ctx.fillStyle = matEdge;
    ctx.fillRect(0, 0, W, H);
    rr(ctx, 8, 8, W - 16, H - 16, 14);
    ctx.fillStyle = matBase;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, day ? 0.32 : 0.44);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Faint centimetre cutting-mat grid lines + border ticks
    ctx.save();
    rr(ctx, 10, 10, W - 20, H - 20, 12);
    ctx.clip();
    const gridCol = alpha(c.stroke, day ? 0.13 : 0.18);
    ctx.strokeStyle = gridCol;
    ctx.lineWidth = 2;
    for (let x = 40; x < W - 12; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.lineTo(x, H - 12);
      ctx.stroke();
    }
    for (let y = 40; y < H - 12; y += 40) {
      ctx.beginPath();
      ctx.moveTo(12, y);
      ctx.lineTo(W - 12, y);
      ctx.stroke();
    }
    // Fine cm tick marks along top and left mat rims
    ctx.strokeStyle = alpha(c.labelMuted, day ? 0.24 : 0.28);
    ctx.lineWidth = 2;
    for (let x = 20; x < W - 16; x += 20) {
      const tall = x % 40 === 0 ? 7 : 4;
      ctx.beginPath();
      ctx.moveTo(x, 10);
      ctx.lineTo(x, 10 + tall);
      ctx.stroke();
    }
    for (let y = 20; y < H - 16; y += 20) {
      const tall = y % 40 === 0 ? 7 : 4;
      ctx.beginPath();
      ctx.moveTo(10, y);
      ctx.lineTo(10 + tall, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawFocusRing(ctx, c, x, y, w, h, r = 14) {
    const u = clamp01((this.clock - this._narrFocus.since) / FOCUS_PULSE_S);
    const ind = indicate(u, 0.08);
    const pad = 4 + ind.k * 4;
    ctx.save();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = alpha(c.accent, 0.32 + 0.3 * ind.k);
    ctx.lineWidth = 4;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  // ---- Setup Mode (`q01-cut-four-points`: 4 compass points + world reveal) --------------

  _drawFourPointsMode(ctx, c) {
    const cx = SETUP_CX;
    const cy = SETUP_CY;
    const r = SETUP_R;
    const activeCut = this._cutPoint ? CUT_SPECS[this._cutPoint] : null;

    // Circular track
    drawKeptPath(ctx, c, cx, cy, r, { alpha: 0.72, width: 3, dash: [9, 7] });

    // Anticlockwise direction arrow arc inside the circle (top-left quadrant)
    ctx.save();
    const arcR = r - 24;
    const aStart = -Math.PI * 0.62;
    const aEnd = -Math.PI * 0.96; // CCW (decreasing angle)
    ctx.strokeStyle = alpha(c.s7, 0.85);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, arcR, aStart, aEnd, true);
    ctx.stroke();
    // Arrowhead at aEnd pointing CCW (tx = sin(aEnd), ty = -cos(aEnd))
    const ex = cx + Math.cos(aEnd) * arcR;
    const ey = cy + Math.sin(aEnd) * arcR;
    const tx = Math.sin(aEnd);
    const ty = -Math.cos(aEnd);
    const nx = -ty;
    const ny = tx;
    ctx.fillStyle = c.s7;
    ctx.beginPath();
    ctx.moveTo(ex + tx * 8, ey + ty * 8);
    ctx.lineTo(ex - tx * 8 + nx * 7, ey - ty * 8 + ny * 7);
    ctx.lineTo(ex - tx * 8 - nx * 7, ey - ty * 8 - ny * 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Finger pivot at centre
    drawPivot(ctx, c, cx, cy, 'finger');

    // Four compass markers: Top, Right, Bottom, Left
    const markers = [
      { key: 'top',    label: 'Top',    ang: -Math.PI / 2, lx: cx,       ly: cy - r - 38 },
      { key: 'right',  label: 'Right',  ang: 0,            lx: cx + r + 64, ly: cy },
      { key: 'bottom', label: 'Bottom', ang: Math.PI / 2,  lx: cx,       ly: cy + r + 38 },
      { key: 'left',   label: 'Left',   ang: Math.PI,      lx: cx - r - 60, ly: cy },
    ];
    for (const m of markers) {
      const pt = orbitPoint(cx, cy, r, m.ang);
      const isActive = this._cutPoint === m.key;
      ctx.save();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isActive ? 10 : 8, 0, TAU);
      ctx.fillStyle = isActive ? c.accent : c.gold;
      ctx.fill();
      ctx.strokeStyle = darken(isActive ? c.accent : c.gold, 0.45);
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      if (!activeCut || isActive) {
        drawBadgePill(ctx, c, m.label, m.lx, m.ly, {
          bg: isActive ? c.accent : c.raised,
          size: 26,
          frame: { x: 8, y: 8, w: W - 16, h: H - 16 },
        });
      }
    }

    if (!activeCut) {
      // Pre-reveal setup: ZERO tangent arrows, ZERO cut paths, ZERO controls!
      drawBadgePill(ctx, c, 'Anticlockwise', 124, 38, { bg: c.s7, size: 26 });
      return;
    }

    // Active cut reveal world (`cut_top` | `cut_right` | `cut_bottom` | `cut_left`)
    const cutTime = 0.65;
    const t = this._cutT;
    const preCut = t < cutTime;
    const cutAng = activeCut.angle;
    const cutPos = orbitPoint(cx, cy, r, cutAng);

    if (preCut) {
      const u = clamp01(t / cutTime);
      const ang = cutAng + (1 - u) * 0.85; // anticlockwise approach
      const ring = orbitPoint(cx, cy, r, ang);
      const tu = threadUnit(ring, { x: cx, y: cy });
      const rim = { x: ring.x + tu.x * (RING_R + 1), y: ring.y + tu.y * (RING_R + 1) };
      drawThread(ctx, c, cx, cy, rim.x, rim.y, { slack: 0, t: 0 });
      drawRing(ctx, c, ring.x, ring.y, 14);
      // Inward pull + tangent velocity arrows during brief pre-cut approach
      const vx = Math.sin(ang);
      const vy = -Math.cos(ang);
      drawArrow(ctx, c, {
        x: ring.x + tu.x * 16, y: ring.y + tu.y * 16,
        angle: Math.atan2(tu.y, tu.x), length: 38, kind: 'tension', width: 10, dot: false,
      });
      drawArrow(ctx, c, {
        x: ring.x + vx * 16, y: ring.y + vy * 16,
        angle: Math.atan2(vy, vx), length: 56, kind: 'velocity', width: 10, dot: false,
      });
    } else {
      const dtCut = t - cutTime;
      const flySpeed = 88;
      const fly = tangentFlyOff(cx, cy, r, cutAng, flySpeed, dtCut, true);

      // Severed thread with frayed end
      const tu = threadUnit(cutPos, { x: cx, y: cy });
      const rim = { x: cutPos.x + tu.x * (RING_R + 1), y: cutPos.y + tu.y * (RING_R + 1) };
      const end = drawThread(ctx, c, cx, cy, rim.x, rim.y, { cutAt: 0.6, t: 0 });
      drawFray(ctx, c, end.x, end.y, end.ang, 10, 0);

      // Solid straight tangent flight trace
      ctx.save();
      ctx.strokeStyle = arrowCol(c, 'velocity');
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cutPos.x, cutPos.y);
      ctx.lineTo(fly.x, fly.y);
      ctx.stroke();
      ctx.restore();

      // Ring + full-length unfaded velocity arrow (56 px, alpha = 1.0!)
      drawRing(ctx, c, fly.x, fly.y, 14);
      drawArrow(ctx, c, {
        x: fly.x + fly.tx * 16,
        y: fly.y + fly.ty * 16,
        angle: fly.angle,
        length: 56,
        kind: 'velocity',
        width: 11,
        dot: false,
        alpha: 1,
      });
    }

    // Crisp direction outcome pill in top-left corner (clear of Top marker at x=340)
    drawBadgePill(ctx, c, activeCut.label, 128, 38, {
      bg: preCut ? c.raised : arrowCol(c, 'velocity'),
      size: 26,
    });
  }

  // ---- Main `s01` Draw -------------------------------------------------------------------

  draw(ctx, c) {
    this._drawWorkbench(ctx, c);

    if (this.setupMount) {
      this._drawFourPointsMode(ctx, c);
      return;
    }

    const rev = this._dispRev;
    const slack = this._slack;
    const rad = this._rad;
    const ang = this._ang;
    const dimA = 1 - 0.68 * this._threadDim;
    const ring = orbitPoint(CX, CY, rad, ang);
    const tu = threadUnit(ring, { x: CX, y: CY });
    const vx = Math.sin(ang);     // CCW tangent unit vector (screen y down)
    const vy = -Math.cos(ang);

    // 1. Kept dashed circular path (R = 136 px)
    const keptFocused = this._isFocused('kept-circle');
    drawKeptPath(ctx, c, CX, CY, R, {
      alpha: keptFocused ? 0.95 : 0.58,
      width: keptFocused ? 4 : 2.5,
      dash: [8, 7],
    });
    if (keptFocused) {
      this._drawFocusRing(ctx, c, CX - R - 6, CY - R - 6, R * 2 + 12, R * 2 + 12, R + 6);
    }

    // 2. Thread (taut or wavy slack; softly dimmed on beat 2)
    const rim = { x: ring.x + tu.x * (RING_R + 1), y: ring.y + tu.y * (RING_R + 1) };
    ctx.save();
    ctx.globalAlpha *= dimA;
    // Use bounded animation timer for ripple so settled frames are 100% deterministic
    const rippleT = this._anim ? this._anim.t : 0;
    drawThread(ctx, c, CX, CY, rim.x, rim.y, { slack, t: rippleT, width: 3 });
    drawPivot(ctx, c, CX, CY, 'finger');
    ctx.restore();

    if (this._isFocused('thread')) {
      const mx = (CX + ring.x) / 2;
      const my = (CY + ring.y) / 2;
      this._drawFocusRing(ctx, c, mx - 36, my - 36, 72, 72, 16);
    }
    if (this._isFocused('finger-pivot')) {
      this._drawFocusRing(ctx, c, CX - 26, CY - 26, 52, 52, 26);
    }

    // 3. Ring
    drawRing(ctx, c, ring.x, ring.y, 14);
    if (this._isFocused('ring')) {
      this._drawFocusRing(ctx, c, ring.x - 24, ring.y - 24, 48, 48, 24);
    }

    // 4. Arrows: true T proportional to v^2 pull scaling & linear velocity scaling
    const pullLen = pullPxFor(rev);
    const pullA = rev >= BALANCE_REV
      ? clamp01(1 - slack * 1.4)
      : clamp01((rev - 1.65) / 0.35) * clamp01(1 - slack * 1.4);
    const velLen = velPxFor(rev);
    const velA = clamp01(0.35 + 0.65 * clamp01((rev - 0.8) / 1.4));

    const avoid = [
      { x0: 422, y0: 44, w: 248, h: 318 },       // right readout column
      { x0: 8, y0: 366, w: W - 16, h: 70 },      // bottom PM model note
      { x0: 8, y0: 8, w: 356, h: 50 },           // top status pill
      { x0: CX - 28, y0: CY - 28, w: 56, h: 56 },
      { x0: CX - 64, y0: CY + 16, w: 128, h: 52 }, // Finger / No-thread pill zone
      { x0: ring.x - 24, y0: ring.y - 24, w: 48, h: 48 },
    ];

    const labelItems = [];

    if (pullA > 0.02 && pullLen >= 10) {
      const px0 = ring.x + tu.x * 16;
      const py0 = ring.y + tu.y * 16;
      const pa = drawArrow(ctx, c, {
        x: px0, y: py0,
        angle: Math.atan2(tu.y, tu.x),
        length: Math.min(pullLen, Math.max(12, rad - 26)),
        kind: 'tension',
        width: 11,
        dot: false,
        alpha: pullA * dimA,
      });
      const pmx = (px0 + pa.tip.x) / 2;
      const pmy = (py0 + pa.tip.y) / 2;
      // Protect arrow shaft + head from label overlap
      avoid.push({
        x0: Math.min(px0, pa.tip.x) - 14,
        y0: Math.min(py0, pa.tip.y) - 14,
        w: Math.abs(pa.tip.x - px0) + 28,
        h: Math.abs(pa.tip.y - py0) + 28,
      });
      labelItems.push({
        text: 'Pull',
        bg: arrowCol(c, 'tension'),
        size: 26,
        anchors: [
          [pmx - 28, pmy - 46],
          [pmx + vx * 48, pmy + vy * 48],
          [pmx - vx * 48, pmy - vy * 48],
          [pa.tip.x - 36, pa.tip.y - 44],
        ],
      });
      if (this._isFocused('pull-arrow')) {
        this._drawFocusRing(
          ctx, c,
          Math.min(px0, pa.tip.x) - 12, Math.min(py0, pa.tip.y) - 12,
          Math.abs(pa.tip.x - px0) + 24, Math.abs(pa.tip.y - py0) + 24, 14,
        );
      }
    }

    if (velA > 0.02) {
      const vx0 = ring.x + vx * 16;
      const vy0 = ring.y + vy * 16;
      const va = drawArrow(ctx, c, {
        x: vx0, y: vy0,
        angle: Math.atan2(vy, vx),
        length: velLen,
        kind: 'velocity',
        width: 11,
        dot: false,
        alpha: velA,
      });
      const vmx = (vx0 + va.tip.x) / 2;
      const vmy = (vy0 + va.tip.y) / 2;
      avoid.push({
        x0: Math.min(vx0, va.tip.x) - 14,
        y0: Math.min(vy0, va.tip.y) - 14,
        w: Math.abs(va.tip.x - vx0) + 28,
        h: Math.abs(va.tip.y - vy0) + 28,
      });
      labelItems.push({
        text: 'Velocity',
        bg: arrowCol(c, 'velocity'),
        size: 26,
        anchors: [
          [va.tip.x + 8, va.tip.y - 38],
          [va.tip.x + vx * 36 - tu.x * 26, va.tip.y + vy * 36 - tu.y * 26],
          [vmx - tu.x * 68, vmy - tu.y * 68],
          [va.tip.x - tu.x * 58, va.tip.y - tu.y * 58],
        ],
      });
      if (this._isFocused('vel-arrow')) {
        this._drawFocusRing(
          ctx, c,
          Math.min(vx0, va.tip.x) - 12, Math.min(vy0, va.tip.y) - 12,
          Math.abs(va.tip.x - vx0) + 24, Math.abs(va.tip.y - vy0) + 24, 14,
        );
      }
    }

    if (pullA > 0.2 && velA > 0.2) {
      drawRightAngle(ctx, c, ring.x, ring.y, tu, { x: vx, y: vy }, mix(c.gold, c.s7, 0.5), 13);
    }

    // Place arrow pills cleanly with zero shaft/ring/pivot overlap
    if (labelItems.length) {
      const placed = placeArrowLabels(ctx, c, labelItems, {
        frame: { x: 14, y: 58, w: 404, h: 306 },
        gap: 12,
        pad: 8,
        avoid,
      });
      for (const box of placed) {
        drawBadgePill(ctx, c, box.text, box.cx, box.cy, { bg: box.bg, size: 26 });
      }
    }

    // Pivot label or Beat 2 callout ("No thread in space?")
    if (this.stage === 2 && this._threadDim > 0.35) {
      drawBadgePill(ctx, c, 'No thread in space?', CX, CY + 54, {
        bg: c.accent,
        size: 26,
        alpha: clamp01((this._threadDim - 0.25) / 0.75),
      });
    } else {
      drawBadgePill(ctx, c, 'Finger', CX, CY + 36, {
        bg: c.raised,
        size: 26,
        alpha: dimA,
      });
    }

    // 5. Top status pill (>= 26 px) — stable across beat 1 slowdown to avoid mid-motion colour pop
    const isSlack = this._rev < BALANCE_REV || slack > 0.25;
    const topLabel = isSlack
      ? 'Thread slack — dips in'
      : this.stage === 2
        ? 'Steady circle'
        : 'Taut — round circle';
    drawBadgePill(ctx, c, topLabel, 170, 32, {
      bg: isSlack ? c.bad : c.s3,
      size: 26,
    });

    // 6. Right readout card (>= 26 px)
    this._drawReadoutCard(ctx, c, rev, isSlack, pullLen);

    // 7. PM model note at bottom (>= 26 design px, 2 clean lines)
    this._drawModelNote(ctx, c);
  }

  _drawReadoutCard(ctx, c, rev, isSlack, pullLen) {
    const x = 428;
    const y = 60;
    const w = 236;
    const h = 286;
    ctx.save();
    rr(ctx, x, y + 4, w, h, 14);
    ctx.fillStyle = darken(c.bgSurface, 0.25);
    ctx.fill();
    rr(ctx, x, y, w, h, 14);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = isSlack ? c.bad : c.stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Speed
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = font(c, 700, 26);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('Speed', x + w / 2, y + 14);

    ctx.font = font(c, 800, 34, true);
    ctx.fillStyle = c.label;
    ctx.fillText(`${rev.toFixed(1)} rev/s`, x + w / 2, y + 48);

    // Thread state
    ctx.font = font(c, 700, 26);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('Thread', x + w / 2, y + 106);

    const stateBg = isSlack ? c.bad : c.s3;
    drawBadgePill(ctx, c, isSlack ? 'Slack' : 'Taut', x + w / 2, y + 158, {
      bg: stateBg,
      size: 26,
    });

    // Pull bar (scales strictly as v^2)
    ctx.font = font(c, 700, 26);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('Pull', x + w / 2, y + 196);

    const bx = x + 20;
    const by = y + 236;
    const bw = w - 40;
    const bh = 22;
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = mix(c.bgDeep, c.label, 0.14);
    ctx.fill();
    const frac = clamp01(pullLen / 105);
    if (frac > 0.02) {
      rr(ctx, bx, by, Math.max(14, bw * frac), bh, 8);
      ctx.fillStyle = arrowCol(c, 'tension');
      ctx.fill();
    }
    rr(ctx, bx, by, bw, bh, 8);
    ctx.strokeStyle = darken(c.gold, 0.4);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  _drawModelNote(ctx, c) {
    const x = 14;
    const y = 370;
    const w = W - 28;
    const h = 62;
    ctx.save();
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = alpha(c.raised, 0.94);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = font(c, 700, 26);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Model note: drawn slow to read; below 2.0', W / 2, y + 19, w - 18);
    ctx.fillText('rev/s the ring dips and thread goes slack.', W / 2, y + 45, w - 18);
    ctx.restore();
  }

  testState() {
    const ring = orbitPoint(CX, CY, this._rad, this._ang);
    const tu = threadUnit(ring, { x: CX, y: CY });
    const vx = Math.sin(this._ang);
    const vy = -Math.cos(this._ang);
    return {
      stage: this.stage,
      setup: this.setupMount,
      rev: +this._rev.toFixed(1),
      slack: +this._slack.toFixed(2),
      taut: this._slack < 0.05,
      radius: +this._rad.toFixed(1),
      pullPx: +pullPxFor(this._dispRev).toFixed(1),
      velPx: +velPxFor(this._dispRev).toFixed(1),
      perp: Math.abs(tu.x * vx + tu.y * vy) < 1e-6,
      cutPoint: this._cutPoint,
      found: this._foundSlow,
      focusIds: FOCUS_IDS,
    };
  }
}
