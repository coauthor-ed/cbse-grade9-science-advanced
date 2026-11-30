// WalkLegsScene.js - Clean parchment-grid distance vs displacement scene on SimScene canvas.
// Serves:
//   - blk-l02-s01 (role: 'setup', setupMode: 'predict'): bare unit grid, Gate dot, untagged 3E+4N walk
//     (1.2 s bounded trace with SimFigure Anu) + plain dashed straight line (NO numbers/arrowheads/knobs).
//   - blk-l02-s02 (explain, 3 beats, WORLDS: right_angle, straight, round_trip): animated walks, live
//     magnetic-snap draggable leg tips (0.5 m / 15 deg), exact 53 deg N of E bearing, Activity 2.3 out-and-back.
//   - q01-disp-vs-dist (role: 'setup', setupMode: 'q01_paths'): neutral Start & Finish dots on parchment grid;
//     switches cleanly to animated 3E+4N right_angle walk when whatIf calls setWorld('right_angle').
//   - blk-l02-d01-shortcut (detour, 2 beats, worlds: straight, right_angle): direct straight vs right-turn comparison.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, luma, inkOn, font, rr, clamp, clamp01, lerp,
  drawBackdrop,
} from 'simulations/base/kit/SimLook.js';
import { walkPhase } from 'simulations/base/kit/SimFigure.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur } from 'simulations/base/kit/SimAnim.js';
import { drawAnu } from '../shared/FramesActors.js';
import { drawArrow, drawBadgePill } from '../shared/FramesArrows.js';

const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const STAGE_W = 680;
const STAGE_H = 440;
const FOCUS_PULSE_S = 0.6;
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

const WORLD_LEGS = {
  right_angle: { l1: [3, 0], l2: [0, 4], durS: 1.8 },
  straight:    { l1: [3, 0], l2: [4, 0], durS: 1.6 },
  round_trip:  { l1: [5, 0], l2: [-5, 0], durS: 2.0 },
};

const r6 = (x) => Math.round(x * 1e6) / 1e6;
const fmtM = (v) => {
  const n = Math.round(v * 2) / 2;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
};
const fmt1 = (v) => {
  const n = Math.round(v * 10) / 10;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
};
const vecLen = (v) => Math.hypot(v[0], v[1]);

function formatBearing(dx, dy) {
  const len = Math.hypot(dx, dy);
  if (len < 0.05) return '';
  const deg = Math.atan2(dy, dx) / D2R; // math sense: +x east, +y north
  if (Math.abs(deg) <= 1.2) return 'east';
  if (Math.abs(deg - 90) <= 1.2) return 'north';
  if (Math.abs(Math.abs(deg) - 180) <= 1.2) return 'west';
  if (Math.abs(deg + 90) <= 1.2) return 'south';
  if (deg > 0 && deg < 90) return `${Math.round(deg)}\u00b0 N of E`;
  if (deg > 90) return `${Math.round(180 - deg)}\u00b0 N of W`;
  if (deg < -90) return `${Math.round(180 + deg)}\u00b0 S of W`;
  return `${Math.round(-deg)}\u00b0 S of E`;
}

function shortDir(dx, dy) {
  const len = Math.hypot(dx, dy);
  if (len < 0.05) return '';
  const deg = Math.atan2(dy, dx) / D2R;
  if (Math.abs(deg) <= 1.2) return 'E';
  if (Math.abs(deg - 90) <= 1.2) return 'N';
  if (Math.abs(Math.abs(deg) - 180) <= 1.2) return 'W';
  if (Math.abs(deg + 90) <= 1.2) return 'S';
  return formatBearing(dx, dy);
}

function drawCrispText(ctx, c, text, x, y, o = {}) {
  const sz = Math.max(26, o.size ?? 26);
  ctx.save();
  ctx.font = font(c, o.weight ?? 800, sz, o.display !== false);
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = o.baseline ?? 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = o.halo ?? 6;
  ctx.strokeStyle = alpha(c.bgSurface, 0.92);
  ctx.strokeText(text, x, y);
  ctx.fillStyle = o.col ?? c.label;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawCard(ctx, c, x, y, w, h, title, mainVal, subText, toneCol) {
  const light = luma(c.bgSurface) > 0.5;
  const fill = light ? mix(c.bgSurface, c.raised, 0.35) : mix(c.bgSurface, c.raised, 0.65);
  const rim = darken(toneCol, light ? 0.32 : 0.25);
  ctx.save();
  rr(ctx, x, y + 3, w, h, 14);
  ctx.fillStyle = alpha(darken(fill, 0.45), 0.35);
  ctx.fill();
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Top accent bar
  ctx.save();
  rr(ctx, x, y, w, h, 14);
  ctx.clip();
  ctx.fillStyle = toneCol;
  ctx.fillRect(x, y, w, 7);
  ctx.restore();

  const cx = x + w / 2;
  ctx.font = font(c, 700, 26, true);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, cx, y + 30);

  ctx.font = font(c, 800, 30, true);
  ctx.fillStyle = light ? darken(toneCol, 0.28) : lighten(toneCol, 0.28);
  ctx.fillText(mainVal, cx, y + 68);

  if (subText) {
    ctx.font = font(c, 700, 26, true);
    ctx.fillStyle = c.label;
    ctx.fillText(subText, cx, y + 104);
  }
  ctx.restore();
  return { x0: x, y0: y, w, h };
}

export class WalkLegsScene extends SimScene {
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
  static FOCUS_IDS = ['distance-card', 'disp-arrow', 'gate', 'leg-knobs'];
  static WORLDS = {
    right_angle: { label: { en: 'Right turn' },    params: { preset: 'right_angle' } },
    straight:    { label: { en: 'Straight walk' }, params: { preset: 'straight' } },
    round_trip:  { label: { en: 'Out and back' },  params: { preset: 'round_trip' } },
  };
  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay walk' },
  ];
  static ARIA_LABEL = 'Metre-grid walk comparing distance walked along two legs with the straight-line displacement arrow from the gate to the finish. Switch worlds or drag either leg tip to see distance and displacement update live.';

  constructor(container, config) {
    super(container, config);
    const cfgWorld = config?.world && WORLD_LEGS[config.world] ? config.world : null;
    this._worldId = cfgWorld ?? 'right_angle';
    this._worldChosen = false; // flipped true when setWorld() is triggered (e.g. q01 whatIf)
    const spec = WORLD_LEGS[this._worldId];
    this._l1 = spec.l1.slice();
    this._l2 = spec.l2.slice();
    this._animT = 0;
    this._animDur = 1.2;
    this._grab = null;
    this._frozenGrid = null;
    this._userDragged = false;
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

  get isQ01Setup() {
    return this._hostSetupMode() === 'q01_paths' && !this._worldChosen;
  }

  get isPredictSetup() {
    if (this.isQ01Setup) return false;
    if (this._worldChosen) return false;
    const sm = this._hostSetupMode();
    if (sm === 'predict') return true;
    const isSetupRole = this.config?.role === 'setup' || this.hostRole === 'setup';
    if (isSetupRole && sm !== 'q01_paths') return true;
    if (this.stage === S_SETUP || this.beatCount === 0 || this.beatCount >= Number.MAX_SAFE_INTEGER) {
      return true;
    }
    return false;
  }

  get isDetour() {
    if (this.isPredictSetup || this.isQ01Setup) return false;
    if (this.beatCount === 2) return true;
    return this.config?.world === 'straight' && this.beatCount !== 3;
  }

  get knobsLive() {
    if (this.isPredictSetup || this.isQ01Setup) return false;
    if (this.isDetour) return false;
    return this.stage >= 1;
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
    const id = rest?.preset && WORLD_LEGS[rest.preset] ? rest.preset : (WORLD_LEGS[worldId] ? worldId : 'right_angle');
    const spec = WORLD_LEGS[id];
    this._worldChosen = true;
    this._worldId = id;
    this._l1 = spec.l1.slice();
    this._l2 = spec.l2.slice();
    this._userDragged = false;
    this._grab = null;
    this._frozenGrid = null;
    this._animDur = dur(spec.durS);
    this._animT = this._animDur > 0 ? 0 : this._animDur;
    if (this._animDur > 0) this.animateFor?.(Math.round((this._animDur + 0.35) * 1000));
    this.requestUiUpdate?.();
  }

  enter(stage) {
    this._grab = null;
    this._frozenGrid = null;
    this._userDragged = false;

    if (this.isQ01Setup) {
      this._animDur = 0;
      this._animT = 0;
      return;
    }

    if (this.isPredictSetup) {
      this._worldId = 'right_angle';
      this._l1 = [3, 0];
      this._l2 = [0, 4];
      this._animDur = dur(1.2);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(1500);
      return;
    }

    if (this.isDetour) {
      const id = stage === 0 ? 'straight' : 'right_angle';
      const spec = WORLD_LEGS[id];
      this._worldId = id;
      this._l1 = spec.l1.slice();
      this._l2 = spec.l2.slice();
      this._animDur = dur(1.6);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(1950);
      return;
    }

    // s02 explain (beats 0, 1, 2)
    if (stage === 0) {
      const spec = WORLD_LEGS.right_angle;
      this._worldId = 'right_angle';
      this._l1 = spec.l1.slice();
      this._l2 = spec.l2.slice();
      this._animDur = dur(1.8);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(2150);
    } else if (stage === 1) {
      const spec = WORLD_LEGS.right_angle;
      this._worldId = 'right_angle';
      this._l1 = spec.l1.slice();
      this._l2 = spec.l2.slice();
      this._animDur = dur(0.55);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(850);
    } else {
      const spec = WORLD_LEGS.round_trip;
      this._worldId = 'round_trip';
      this._l1 = spec.l1.slice();
      this._l2 = spec.l2.slice();
      this._animDur = dur(2.0);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(2350);
    }
  }

  update(d) {
    if (this._animDur > 0 && this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + d);
    }
  }

  busy() {
    if (this._grab) return true;
    if (this._animDur > 0 && this._animT < this._animDur) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  _gridSpec() {
    if (this._grab && this._frozenGrid) return this._frozenGrid;
    const isSetup = this.isPredictSetup || this.isQ01Setup;
    const box = isSetup
      ? { x: 84, y: 26, w: 512, h: 386 }
      : { x: 52, y: 24, w: 398, h: 364 };

    const xs = [0, this._l1[0], this._l1[0] + this._l2[0]];
    const ys = [0, this._l1[1], this._l1[1] + this._l2[1]];
    let x0 = Math.min(-1, Math.floor(Math.min(...xs)) - 1);
    let x1 = Math.max(4, Math.ceil(Math.max(...xs)) + 1);
    let y0 = Math.min(-1, Math.floor(Math.min(...ys)) - 1);
    let y1 = Math.max(4, Math.ceil(Math.max(...ys)) + 1);

    if (this.isQ01Setup) {
      x0 = -1; x1 = 5; y0 = -1; y1 = 4;
    } else if (!this._userDragged && this._worldId === 'straight') {
      x0 = -1; x1 = 8; y0 = -2; y1 = 3;
    } else if (!this._userDragged && this._worldId === 'round_trip') {
      x0 = -1; x1 = 6; y0 = -2; y1 = 3;
    } else if (!this._userDragged && this._worldId === 'right_angle') {
      x0 = -1; x1 = 4; y0 = -1; y1 = 5;
    }

    const spanX = Math.max(4, x1 - x0);
    const spanY = Math.max(4, y1 - y0);
    const u = Math.min(72, box.w / spanX, box.h / spanY);
    const gw = spanX * u;
    const gh = spanY * u;
    const gx = box.x + (box.w - gw) / 2;
    const gy = box.y + (box.h - gh) / 2;
    return {
      u, gx, gy, gw, gh, x0, x1, y0, y1,
      pt: (m) => ({ x: gx + (m[0] - x0) * u, y: gy + (y1 - m[1]) * u }),
      toGrid: (p) => [(p.x - gx) / u + x0, y1 - (p.y - gy) / u],
    };
  }

  _snapVec(v) {
    const rawLen = Math.hypot(v[0], v[1]);
    let ang = Math.atan2(v[1], v[0]) / D2R;
    ang = Math.round(ang / 15) * 15 * D2R;
    const L = clamp(Math.round(rawLen * 2) / 2, 1, 8);
    return [L * Math.cos(ang), L * Math.sin(ang)];
  }

  pointerDown(p) {
    if (!this.knobsLive) return false;
    const g = this._gridSpec();
    const h1 = g.pt(this._l1);
    const h2 = g.pt([this._l1[0] + this._l2[0], this._l1[1] + this._l2[1]]);
    const d2 = Math.hypot(p.x - h2.x, p.y - h2.y);
    const d1 = Math.hypot(p.x - h1.x, p.y - h1.y);
    if (d2 <= 28) this._grab = 'l2';
    else if (d1 <= 28) this._grab = 'l1';
    else this._grab = null;
    if (this._grab) {
      this._frozenGrid = g;
      this._animT = this._animDur; // settle walk immediately when dragging
      this.animateFor?.(600);
      return true;
    }
    return false;
  }

  pointerMove(p) {
    if (!this._grab) return false;
    const g = this._gridSpec();
    const m = g.toGrid(p);
    if (this._grab === 'l1') {
      this._l1 = this._snapVec(m);
    } else {
      this._l2 = this._snapVec([m[0] - this._l1[0], m[1] - this._l1[1]]);
    }
    this._userDragged = true;
    this.animateFor?.(400);
    return false;
  }

  pointerUp() {
    if (!this._grab) return false;
    this._grab = null;
    this._frozenGrid = null;
    this.animateFor?.(350);
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      const spec = WORLD_LEGS[this._worldId] ?? WORLD_LEGS.right_angle;
      this._animDur = dur(spec.durS);
      this._animT = this._animDur > 0 ? 0 : this._animDur;
      if (this._animDur > 0) this.animateFor?.(Math.round((this._animDur + 0.35) * 1000));
      this.requestUiUpdate?.();
    }
  }

  isControlHidden(id) {
    if (this.isPredictSetup || this.isQ01Setup) return true;
    return super.isControlHidden(id);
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
    ctx.strokeStyle = alpha(c.accent, 0.32 + 0.28 * ind.k);
    ctx.lineWidth = 9;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  _drawGrid(ctx, c, g, numbered) {
    const light = luma(c.bgSurface) > 0.5;
    ctx.save();
    // Subtle parchment grid backing panel
    rr(ctx, g.gx - 4, g.gy - 4, g.gw + 8, g.gh + 8, 10);
    ctx.fillStyle = alpha(c.bgSurface, light ? 0.62 : 0.48);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, light ? 0.32 : 0.36);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Unit grid lines
    ctx.strokeStyle = alpha(c.annot, light ? 0.28 : 0.32);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let mx = g.x0; mx <= g.x1; mx++) {
      const px = g.pt([mx, 0]).x;
      ctx.moveTo(px, g.gy);
      ctx.lineTo(px, g.gy + g.gh);
    }
    for (let my = g.y0; my <= g.y1; my++) {
      const py = g.pt([0, my]).y;
      ctx.moveTo(g.gx, py);
      ctx.lineTo(g.gx + g.gw, py);
    }
    ctx.stroke();

    // Subtle origin axes
    const orig = g.pt([0, 0]);
    ctx.strokeStyle = alpha(c.stroke, light ? 0.42 : 0.46);
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (g.y0 <= 0 && g.y1 >= 0) {
      ctx.moveTo(g.gx, orig.y);
      ctx.lineTo(g.gx + g.gw, orig.y);
    }
    if (g.x0 <= 0 && g.x1 >= 0) {
      ctx.moveTo(orig.x, g.gy);
      ctx.lineTo(orig.x, g.gy + g.gh);
    }
    ctx.stroke();

    if (numbered) {
      const tickStep = g.u >= 52 ? 1 : 2;
      ctx.font = font(c, 700, 26, false);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let mx = Math.ceil(g.x0); mx <= g.x1; mx++) {
        if (mx < 0) continue;
        if (mx % tickStep !== 0) continue;
        const px = g.pt([mx, 0]).x;
        ctx.fillText(String(mx), px, g.gy + g.gh + 10);
      }
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let my = Math.ceil(g.y0); my <= g.y1; my++) {
        if (my < 0) continue;
        if (my % tickStep !== 0) continue;
        const py = g.pt([0, my]).y;
        ctx.fillText(String(my), g.gx - 12, py);
      }
    }
    ctx.restore();
  }

  _drawKnob(ctx, c, pt, col, wakeK = 1) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 17 + (1 - wakeK) * 6, 0, TAU);
    ctx.fillStyle = alpha(col, 0.22 * wakeK);
    ctx.fill();
    ctx.strokeStyle = alpha(col, 0.72 * wakeK);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 9.5, 0, TAU);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  }

  _drawQ01Neutral(ctx, c, g) {
    this._drawGrid(ctx, c, g, false);
    const sPt = g.pt([0, 0]);
    const fPt = g.pt([4, 3]);

    // Neutral Start & Finish dots on clean parchment grid (ZERO numbers/lengths/arrows)
    for (const [pt, label, ox, oy] of [
      [sPt, 'Start', 0, 32],
      [fPt, 'Finish', 0, -32],
    ]) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 10, 0, TAU);
      ctx.fillStyle = c.s1;
      ctx.fill();
      ctx.strokeStyle = darken(c.s1, 0.45);
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
      drawCrispText(ctx, c, label, pt.x + ox, pt.y + oy, { size: 26, col: c.label });
    }
    drawAnu(ctx, c, { x: sPt.x - 28, y: sPt.y + 4, height: 68, facing: 1, walking: false });
  }

  _drawPredictSetup(ctx, c, g) {
    this._drawGrid(ctx, c, g, false);
    const gate = g.pt([0, 0]);
    const h1 = g.pt([3, 0]);
    const h2 = g.pt([3, 4]);
    const prog = this._animDur > 0 ? clamp01(this._animT / this._animDur) : 1;
    // 0..0.42: leg 1 (3 E), 0.42..0.90: leg 2 (4 N), 0.90..1.0: settle
    const leg1U = clamp01(prog / 0.42);
    const leg2U = clamp01((prog - 0.42) / 0.48);

    // Solid untagged walk legs (NO arrowheads, NO numbers, NO length tags)
    const p1x = lerp(gate.x, h1.x, leg1U);
    const p1y = lerp(gate.y, h1.y, leg1U);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 7;
    ctx.strokeStyle = c.s7;
    ctx.beginPath();
    ctx.moveTo(gate.x, gate.y);
    ctx.lineTo(p1x, p1y);
    ctx.stroke();

    if (leg2U > 0.01) {
      const p2x = lerp(h1.x, h2.x, leg2U);
      const p2y = lerp(h1.y, h2.y, leg2U);
      ctx.strokeStyle = c.s3;
      ctx.beginPath();
      ctx.moveTo(h1.x, h1.y);
      ctx.lineTo(p2x, p2y);
      ctx.stroke();
    }

    // Plain dashed straight line from Gate to finish (NO arrowhead, NO number!)
    ctx.setLineDash([10, 8]);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(gate.x, gate.y);
    ctx.lineTo(h2.x, h2.y);
    ctx.stroke();
    ctx.restore();

    // Gate & Finish dots (only Gate is labelled — a name, not a reading)
    ctx.save();
    ctx.beginPath();
    ctx.arc(gate.x, gate.y, 8, 0, TAU);
    ctx.fillStyle = c.label;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(h2.x, h2.y, 8, 0, TAU);
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.restore();
    drawCrispText(ctx, c, 'Gate', gate.x - 6, gate.y + 30, { size: 26, col: c.label });

    // Mini SimFigure Anu tracing the 3E + 4N walk and stopping cleanly at finish
    let anuX, anuY, facing = 1, walking = prog < 0.92, distPx = 0;
    if (prog < 0.42) {
      anuX = p1x; anuY = p1y; facing = 1;
      distPx = Math.hypot(anuX - gate.x, anuY - gate.y);
    } else if (prog < 0.90) {
      anuX = lerp(h1.x, h2.x, leg2U);
      anuY = lerp(h1.y, h2.y, leg2U);
      facing = 1;
      distPx = Math.hypot(h1.x - gate.x, h1.y - gate.y) + Math.hypot(anuX - h1.x, anuY - h1.y);
    } else {
      anuX = h2.x + 26; anuY = h2.y + 6; facing = -1; walking = false;
    }
    const ph = walking ? walkPhase(distPx, 66, 'walk') : 0;
    drawAnu(ctx, c, { x: anuX, y: anuY, height: 66, facing, walking, phase: ph });
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'none' });
    const g = this._gridSpec();

    if (this.isQ01Setup) {
      this._drawQ01Neutral(ctx, c, g);
      return;
    }
    if (this.isPredictSetup) {
      this._drawPredictSetup(ctx, c, g);
      return;
    }

    this._drawGrid(ctx, c, g, true);

    const len1 = vecLen(this._l1);
    const len2 = vecLen(this._l2);
    const totDist = len1 + len2;
    const fVec = [this._l1[0] + this._l2[0], this._l1[1] + this._l2[1]];
    const dispLen = vecLen(fVec);

    const isRoundTrip = !this._userDragged && this._worldId === 'round_trip';
    const isStraight = !this._userDragged && this._worldId === 'straight';
    const isB1Wake = !this.isDetour && this.stage === 1 && !this._userDragged && this._worldId === 'right_angle';

    // Animation progress
    const rawU = this._animDur > 0 ? clamp01(this._animT / this._animDur) : 1;
    let leg1U = 1, leg2U = 1, dispGrow = 1, liveDist = totDist;
    let anuPos = null, anuFacing = 1, anuWalking = false, anuDistPx = 0;

    const gate = g.pt([0, 0]);
    const h1 = g.pt(this._l1);
    const h2 = g.pt(fVec);

    if (isB1Wake) {
      // Beat 1: legs already settled; knobs gently wake (0..1)
      leg1U = 1; leg2U = 1; dispGrow = 1; liveDist = totDist;
      anuPos = { x: h2.x + 24, y: h2.y + 6 };
      anuFacing = -1;
      anuWalking = false;
    } else if (isRoundTrip) {
      // Beat 2 / round_trip: 0..0.48 out (5E), 0.48..0.96 back (5W), live shrinking dashed arrow!
      const outY = gate.y - 10;
      const backY = gate.y + 10;
      if (rawU <= 0.48) {
        leg1U = clamp01(rawU / 0.48);
        leg2U = 0;
        liveDist = len1 * leg1U;
        anuPos = { x: lerp(gate.x, h1.x, leg1U), y: outY };
        anuFacing = 1;
        anuWalking = true;
        anuDistPx = Math.abs(anuPos.x - gate.x);
      } else {
        leg1U = 1;
        leg2U = clamp01((rawU - 0.48) / 0.48);
        liveDist = len1 + len2 * leg2U;
        anuPos = { x: leg2U < 0.99 ? lerp(h1.x, gate.x, leg2U) : gate.x - 20, y: leg2U < 0.99 ? backY : gate.y + 4 };
        anuFacing = leg2U < 0.99 ? -1 : 1;
        anuWalking = leg2U < 0.99;
        anuDistPx = Math.abs(h1.x - gate.x) + Math.abs(lerp(h1.x, gate.x, leg2U) - h1.x);
      }
      dispGrow = 1;
    } else {
      // Normal walk: 0..0.38 leg 1, 0.38..0.76 leg 2, 0.76..1.00 displacement arrow grows
      const split1 = totDist > 0.1 ? 0.76 * (len1 / totDist) : 0.38;
      leg1U = split1 > 0.01 ? clamp01(rawU / split1) : 1;
      leg2U = (0.76 - split1) > 0.01 ? clamp01((rawU - split1) / (0.76 - split1)) : 1;
      dispGrow = clamp01((rawU - 0.76) / 0.24);
      liveDist = len1 * leg1U + len2 * leg2U;
      if (rawU < split1) {
        anuPos = { x: lerp(gate.x, h1.x, leg1U), y: lerp(gate.y, h1.y, leg1U) };
        anuFacing = this._l1[0] < -0.1 ? -1 : 1;
        anuWalking = true;
        anuDistPx = Math.hypot(anuPos.x - gate.x, anuPos.y - gate.y);
      } else if (rawU < 0.76) {
        anuPos = { x: lerp(h1.x, h2.x, leg2U), y: lerp(h1.y, h2.y, leg2U) };
        anuFacing = this._l2[0] < -0.1 ? -1 : 1;
        anuWalking = true;
        anuDistPx = Math.hypot(h1.x - gate.x, h1.y - gate.y) + Math.hypot(anuPos.x - h1.x, anuPos.y - h1.y);
      } else {
        anuPos = { x: Math.min(g.gx + g.gw - 16, h2.x + 24), y: h2.y + 6 };
        anuFacing = -1;
        anuWalking = false;
      }
    }

    // Draw walk legs
    const avoid = [];
    if (isRoundTrip) {
      // Outbound 5 m east slightly above axis; return 5 m west slightly below axis
      const outY = gate.y - 10;
      const backY = gate.y + 10;
      drawArrow(ctx, c, {
        x: gate.x, y: outY, x2: h1.x, y2: outY,
        col: c.s7, width: 9, grow: leg1U, dot: false,
      });
      if (leg1U > 0.55) {
        drawCrispText(ctx, c, '5 m E', (gate.x + h1.x) / 2, outY - 26, { size: 26, col: darken(c.s7, 0.25) });
      }
      if (leg2U > 0.02) {
        drawArrow(ctx, c, {
          x: h1.x, y: backY, x2: gate.x, y2: backY,
          col: c.s3, width: 9, grow: leg2U, dot: false,
        });
        if (leg2U > 0.55) {
          drawCrispText(ctx, c, '5 m W', (gate.x + h1.x) / 2, backY + 30, { size: 26, col: darken(c.s3, 0.28) });
        }
      }
      // Live displacement arrow shrinking back to 0 m ring at Gate
      const curTipX = rawU <= 0.48 ? lerp(gate.x, h1.x, leg1U) : lerp(h1.x, gate.x, leg2U);
      const curDispPx = Math.abs(curTipX - gate.x);
      if (curDispPx > 14) {
        drawArrow(ctx, c, {
          x: gate.x, y: gate.y - 34, x2: curTipX, y2: gate.y - 34,
          kind: 'displacement', dashed: true, width: 9, dot: false,
        });
      } else if (rawU >= 0.90) {
        const ringAlpha = clamp01((rawU - 0.90) / 0.10);
        ctx.save();
        ctx.globalAlpha *= ringAlpha;
        ctx.beginPath();
        ctx.arc(gate.x, gate.y, 16, 0, TAU);
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
        drawBadgePill(ctx, c, '0 m', gate.x + 54, gate.y - 68, {
          bg: c.accent, size: 26, alpha: ringAlpha,
        });
      }
    } else {
      // Leg 1 & Leg 2 solid chunky arrows
      drawArrow(ctx, c, {
        x: gate.x, y: gate.y, x2: h1.x, y2: h1.y,
        col: c.s7, width: 9.5, grow: leg1U, dot: false,
      });
      if (leg2U > 0.01) {
        drawArrow(ctx, c, {
          x: h1.x, y: h1.y, x2: h2.x, y2: h2.y,
          col: c.s3, width: 9.5, grow: leg2U, dot: false,
        });
      }

      // Clean leg labels placed outside the walk
      const frame = { x: g.gx - 8, y: g.gy - 8, w: g.gw + 34, h: g.gh + 16 };
      if (leg1U > 0.6) {
        const l1Text = `${fmtM(len1)} m ${shortDir(this._l1[0], this._l1[1])}`;
        const mx = (gate.x + h1.x) / 2;
        const my = (gate.y + h1.y) / 2;
        const offY = Math.abs(this._l1[1]) < 0.2 ? 28 : 0;
        const offX = Math.abs(this._l1[1]) < 0.2 ? 0 : (this._l1[0] >= 0 ? 48 : -48);
        drawCrispText(ctx, c, l1Text, clamp(mx + offX, g.gx + 44, g.gx + g.gw - 38), clamp(my + offY, g.gy + 20, g.gy + g.gh - 18), {
          size: 26, col: luma(c.bgSurface) > 0.5 ? darken(c.s7, 0.28) : lighten(c.s7, 0.24),
        });
      }
      if (leg2U > 0.6) {
        const l2Text = `${fmtM(len2)} m ${shortDir(this._l2[0], this._l2[1])}`;
        const mx = (h1.x + h2.x) / 2;
        const my = (h1.y + h2.y) / 2;
        const isVert = Math.abs(this._l2[0]) < 0.2;
        const offX = isVert ? 48 : 0;
        const offY = isVert ? 0 : (isStraight ? 28 : -26);
        drawCrispText(ctx, c, l2Text, clamp(mx + offX, g.gx + 44, g.gx + g.gw - 10), clamp(my + offY, g.gy + 20, g.gy + g.gh - 18), {
          size: 26, col: luma(c.bgSurface) > 0.5 ? darken(c.s3, 0.28) : lighten(c.s3, 0.24),
        });
      }

      // Dashed displacement arrow
      if (dispGrow > 0.02) {
        if (dispLen < 0.05) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(gate.x, gate.y, 16, 0, TAU);
          ctx.strokeStyle = c.accent;
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.restore();
          drawBadgePill(ctx, c, '0 m', gate.x + 12, gate.y - 46, { bg: c.accent, size: 26, frame });
        } else if (isStraight) {
          // Offset slightly above the straight path so BOTH walk legs and displacement arrow show clearly
          const dyOff = -28;
          ctx.save();
          ctx.strokeStyle = alpha(c.accent, 0.45);
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(gate.x, gate.y); ctx.lineTo(gate.x, gate.y + dyOff);
          ctx.moveTo(h2.x, h2.y); ctx.lineTo(h2.x, h2.y + dyOff);
          ctx.stroke();
          ctx.restore();
          drawArrow(ctx, c, {
            x: gate.x, y: gate.y + dyOff, x2: h2.x, y2: h2.y + dyOff,
            kind: 'displacement', dashed: true, width: 10, grow: dispGrow, dot: false,
          });
          const pillAlpha = clamp01((dispGrow - 0.25) / 0.45);
          if (pillAlpha > 0.02) {
            drawBadgePill(ctx, c, `${fmt1(dispLen)} m east`, (gate.x + h2.x) / 2, gate.y + dyOff - 38, {
              bg: c.accent, size: 26, alpha: pillAlpha, frame,
            });
          }
        } else {
          drawArrow(ctx, c, {
            x: gate.x, y: gate.y, x2: h2.x, y2: h2.y,
            kind: 'displacement', dashed: true, width: 10, grow: dispGrow, dot: false,
          });
          const pillAlpha = clamp01((dispGrow - 0.25) / 0.45);
          if (pillAlpha > 0.02) {
            const dir = formatBearing(fVec[0], fVec[1]);
            const midX = (gate.x + h2.x) / 2;
            const midY = (gate.y + h2.y) / 2;
            // Place pill clearly on the opposite side of the diagonal from corner h1
            const vx = h2.x - gate.x, vy = h2.y - gate.y;
            const vlen = Math.hypot(vx, vy) || 1;
            let nx = -vy / vlen, ny = vx / vlen;
            if ((h1.x - midX) * nx + (h1.y - midY) * ny > 0) { nx = -nx; ny = -ny; }
            if (dir.includes('of')) {
              // Compact 2-line pill sits cleanly clear of the dashed diagonal shaft
              const bw = 138, bh = 68, brad = 14;
              const cx = clamp(midX + nx * 84, g.gx + bw / 2 + 6, g.gx + g.gw - bw / 2 - 6);
              const cy = clamp(midY + ny * 86, g.gy + bh / 2 + 6, g.gy + g.gh - bh / 2 - 6);
              const bx = cx - bw / 2, by = cy - bh / 2;
              const bg = c.accent;
              ctx.save();
              ctx.globalAlpha *= pillAlpha;
              rr(ctx, bx, by + 3.5, bw, bh, brad);
              ctx.fillStyle = darken(bg, 0.44);
              ctx.fill();
              rr(ctx, bx, by, bw, bh, brad);
              ctx.fillStyle = bg;
              ctx.fill();
              ctx.strokeStyle = darken(bg, 0.42);
              ctx.lineWidth = 2.5;
              ctx.stroke();
              ctx.font = font(c, 800, 26, true);
              ctx.fillStyle = inkOn(c, bg);
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(`${fmt1(dispLen)} m,`, cx, by + 22);
              ctx.fillText(dir, cx, by + 48);
              ctx.restore();
            } else {
              const px = midX + nx * 74;
              const py = midY + ny * 66;
              drawBadgePill(ctx, c, `${fmt1(dispLen)} m, ${dir}`, px, py, {
                bg: c.accent, size: 26, alpha: pillAlpha, frame, avoid,
              });
            }
          }
        }
      }
    }

    // Gate dot & crisp label
    ctx.save();
    ctx.beginPath();
    ctx.arc(gate.x, gate.y, 7.5, 0, TAU);
    ctx.fillStyle = c.label;
    ctx.fill();
    ctx.restore();
    drawCrispText(ctx, c, 'Gate', gate.x - 10, gate.y + (isRoundTrip ? 36 : 30), { size: 26, col: c.label });

    // SimFigure Anu walker
    if (anuPos) {
      const ph = anuWalking ? walkPhase(anuDistPx, 64, 'walk') : 0;
      drawAnu(ctx, c, { x: anuPos.x, y: anuPos.y, height: 64, facing: anuFacing, walking: anuWalking, phase: ph });
    }

    // Draggable knobs when awake (Beat 1 & Beat 2 on s02)
    if (this.knobsLive) {
      const wakeK = isB1Wake ? clamp01(rawU) : 1;
      this._drawKnob(ctx, c, h1, c.s7, wakeK);
      this._drawKnob(ctx, c, h2, c.s3, wakeK);
    }

    // Right-column summary cards (x: 472..668)
    const distDispStr = `${fmtM(liveDist)} m`;
    const sumSub = `${fmtM(len1)} + ${fmtM(len2)} m`;
    const distCard = drawCard(ctx, c, 472, 24, 196, 126, 'Distance', distDispStr, sumSub, c.s2);

    const liveDisp = isRoundTrip
      ? (rawU <= 0.48 ? len1 * leg1U : len1 * (1 - leg2U))
      : dispLen;
    const showDispDone = isRoundTrip ? rawU >= 0.92 : dispGrow >= 0.5;
    const dispValStr = showDispDone ? `${fmt1(dispLen)} m` : `${fmt1(liveDisp)} m`;
    const dispDirStr = dispLen < 0.05
      ? (showDispDone ? 'at gate' : 'east')
      : formatBearing(fVec[0], fVec[1]);
    drawCard(ctx, c, 472, 166, 196, 126, 'Displacement', dispValStr, dispDirStr, c.accent);

    // Compact scale badge below cards
    drawBadgePill(ctx, c, '1 sq = 1 m', 570, 342, { bg: c.raised, size: 26 });

    // Focus cue rings for all 4 registered FOCUS_IDS
    if (this._isFocused('distance-card') && distCard) {
      this._drawFocusRing(ctx, c, distCard.x0, distCard.y0, distCard.w, distCard.h, 14);
    }
    if (this._isFocused('gate')) {
      this._drawFocusRing(ctx, c, gate.x - 28, gate.y - 24, 56, 68, 14);
    }
    if (this._isFocused('disp-arrow')) {
      if (dispLen < 0.05) {
        this._drawFocusRing(ctx, c, gate.x - 26, gate.y - 26, 52, 52, 26);
      } else {
        const yOff = isStraight ? -28 : 0;
        const x0 = Math.min(gate.x, h2.x) - 16;
        const y0 = Math.min(gate.y + yOff, h2.y + yOff) - 18;
        const rw = Math.max(48, Math.abs(h2.x - gate.x) + 32);
        const rh = Math.max(44, Math.abs(h2.y - gate.y) + 36);
        this._drawFocusRing(ctx, c, x0, y0, rw, rh, 14);
      }
    }
    if (this._isFocused('leg-knobs')) {
      const x0 = Math.min(h1.x, h2.x) - 24;
      const y0 = Math.min(h1.y, h2.y) - 24;
      const rw = Math.max(48, Math.abs(h2.x - h1.x) + 48);
      const rh = Math.max(48, Math.abs(h2.y - h1.y) + 48);
      this._drawFocusRing(ctx, c, x0, y0, rw, rh, 16);
    }
  }

  testState() {
    const f = [this._l1[0] + this._l2[0], this._l1[1] + this._l2[1]];
    const d = Math.round((vecLen(this._l1) + vecLen(this._l2)) * 2) / 2;
    const dispLen = vecLen(f);
    const dir = formatBearing(f[0], f[1]);
    return {
      stage: this.stage,
      mode: this.isPredictSetup ? 'predict' : this.isQ01Setup ? 'q01_paths' : this.isDetour ? 'detour' : 'explain',
      world: this._worldId,
      l1: [r6(this._l1[0]), r6(this._l1[1])],
      l2: [r6(this._l2[0]), r6(this._l2[1])],
      d,
      disp: r6(dispLen),
      dispTag: dispLen > 0.05 ? `${fmt1(dispLen)} m, ${dir}` : '0 m',
    };
  }
}
