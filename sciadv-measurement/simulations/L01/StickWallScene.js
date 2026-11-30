// StickWallScene.js - measurement L01 s01: one classroom wall, three sticks, group 2 counts 15.
// Rebuilt 2026-11-11 on the course cast (../shared/MeasureKit.js): a classroom wall with a
// blackboard, students holding sticks 1, 2, 3 to one scale (wall = 30 x stick 1), and stick 2
// laid end to end along the foot of the wall (6 at rest on beat 1, Lay adds one, 15 fits).
// LEGACY SHARED HELPER: StickWallScene-predict.js and StickWallScene-trade.js still import
// WALL, FLOOR_Y, STICKS, stickLen, stickCol, stickCount, drawWall, drawStick and drawBoardBox
// from this file; those exports are kept unchanged below until those scenes move to MeasureKit.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, darken, lighten, pill, popAt, font, rr, drawCard, outBack,
} from 'simulations/base/kit/SimLook.js';
import { figureFor, drawFigure, solveFigure } from 'simulations/base/kit/SimFigure.js';
import {
  drawClassroom, drawBlackboard, drawStick as mkStick, drawStickRow, toneCol,
} from '../shared/MeasureKit.js';

export const WALL = { x: 40, y: 258, w: 560, h: 44 }; // the wall band: identical in all three scenes
export const FLOOR_Y = 306;
export const DOOR = { x: 608, y: 212, w: 60 };        // scale reference at the wall's right end (owner only)

export const STICKS = [
  { id: 'short', label: 'short stick', units: 1, col: 's1' },
  { id: 'mid', label: 'middle stick', units: 2, col: 's2' },
  { id: 'long', label: 'long stick', units: 3, col: 's3' },
];

export function stickLen(kind) {                      // px length at the shared scale
  const s = STICKS.find((k) => k.id === kind);
  return (WALL.w / 30) * s.units;                     // 30 short-lengths span the wall
}
export function stickCol(c, kind) {
  return c[STICKS.find((k) => k.id === kind).col];
}
export function stickCount(kind) {                    // lengths needed to cover the wall
  return 30 / STICKS.find((k) => k.id === kind).units; // 30 / 15 / 10
}

// One stick at the shared scale: flat fill, top highlight, darker rim. (x, y) = left end on the centre line.
export function drawStick(ctx, c, x, y, kind, o = {}) {
  const w = o.w ?? stickLen(kind), h = o.h ?? 14, r = 5;
  const col = o.col ?? stickCol(c, kind);
  ctx.beginPath(); rr(ctx, x, y - h / 2, w, h, r);
  ctx.fillStyle = col; ctx.fill();
  ctx.beginPath(); rr(ctx, x + 2, y - h / 2 + 2, Math.max(2, w - 4), 3, 1.5);
  ctx.fillStyle = lighten(col, 0.16); ctx.fill();
  ctx.beginPath(); rr(ctx, x, y - h / 2, w, h, r);
  ctx.strokeStyle = darken(col, 0.3); ctx.lineWidth = 2; ctx.stroke();
}

// The wall band and its laid sticks. o.fill = px laid, o.kind = laid stick kind,
// o.pops = [{ i, born }] lay pops, o.age = scene age, o.at = { x, y } moves the band (trade scene).
export function drawWall(ctx, c, o = {}) {
  const wx = o.at ? o.at.x : WALL.x, wy = o.at ? o.at.y : WALL.y;
  const ww = WALL.w, wh = WALL.h;
  ctx.beginPath(); rr(ctx, wx, wy, ww, wh, 8);
  ctx.fillStyle = c.raised; ctx.fill();
  ctx.strokeStyle = alpha(c.stroke, 0.8); ctx.lineWidth = 2; ctx.stroke();
  const kind = o.kind ?? 'short';
  const seg = stickLen(kind), col = stickCol(c, kind);
  const n = Math.min(Math.floor((o.fill ?? 0) / seg), Math.round(ww / seg));
  for (let i = 0; i < n; i++) {
    const rec = o.pops ? o.pops.find((q) => q.i === i) : null;
    const sc = rec ? (popAt(o.age ?? 0, rec.born)?.scale ?? 1) : 1;
    const h = (wh - 8) * sc, x = wx + 2 + i * seg;
    ctx.beginPath(); rr(ctx, x, wy + (wh - h) / 2, seg - 3, h, 4);
    ctx.fillStyle = col; ctx.fill();
    ctx.strokeStyle = alpha(darken(col, 0.3), 0.7); ctx.lineWidth = 2; ctx.stroke();
  }
}

// The board box: rows [{ label, value, born, col }]; a value with `born` pops in. o.title, o.accent rim.
export function drawBoardBox(ctx, c, x, y, w, h, rows, o = {}) {
  drawCard(ctx, c, x, y, w, h, 1, o.accent ? { accent: o.accent } : {});
  pill(ctx, c, o.title ?? 'the board', x + w / 2, y + 18, { align: 'center', size: 14 });
  const top = y + 30, rh = (h - 40) / rows.length;
  rows.forEach((r, i) => {
    const ry = top + rh * i + rh / 2;
    ctx.font = font(c, 400, 14);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = alpha(c.label, 0.85);
    ctx.fillText(r.label, x + 14, ry);
    if (r.value) {
      const p = r.born != null ? popAt(o.age ?? 0, r.born) : null;
      const vsc = p ? 0.6 + 0.4 * (p.scale ?? 1) : 1;
      ctx.font = font(c, 700, Math.round(20 * vsc), true);
      ctx.textAlign = 'right';
      ctx.fillStyle = r.col ?? c.label;
      ctx.fillText(r.value, x + w - 14, ry);
    }
    if (i < rows.length - 1) {
      ctx.beginPath();
      ctx.moveTo(x + 12, top + rh * (i + 1)); ctx.lineTo(x + w - 12, top + rh * (i + 1));
      ctx.strokeStyle = alpha(c.stroke, 0.3); ctx.lineWidth = 2; ctx.stroke();
    }
  });
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}

// --- the scene (MeasureKit classroom) -----------------------------------------------
// World scale 100 px per metre: the wall runs x 40..640 (6 m), stick 1 = 20 px (20 cm),
// stick 2 = 40 px, stick 3 = 60 px, so the wall = 30 / 15 / 10 lengths. Students 1.58 m.
const PX_M = 100;
const W0 = 40, W1 = 640, FLOOR = 392, FEET = 398, ROW_Y = 412, U2 = 40, N_ALL = 15;
const LAY_S = 0.42;
const REST_N = [0, 6, 15];
const UNIT = { 1: 20, 2: 40, 3: 60 };
const BOARD = { x: 70, y: 146, w: 236, h: 128 };   // board bottom 1.2 m up: a student can write on it
// b0 line-up: [partner x, holder x] per group; sticks held up overhead
const GROUPS = { 1: [332, 372], 2: [442, 482], 3: [552, 596] };
// b1 / b2: groups 1 and 3 step back to the right, out of group 2's way
const BACK = { 1: 540, 3: 604 };   // dimmed: the stick holder only
const MAP3 = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

export class StickWallScene extends SimScene {
  static BEAT_STEP_MAP = MAP3;
  static NOTE_STAGE = -1;
  static IRIS = false;
  static CONTROLS_IN_SIGHT = true;
  static CONTROLS = [
    { type: 'button', id: 'lay', label: 'Lay' },
    { type: 'button', id: 'reset', label: 'Reset' },
  ];
  static ARIA_LABEL = 'A classroom wall and three groups of students with sticks: stick 2 is twice stick 1, stick 3 is three times stick 1. Group 2 lays stick 2 along the foot of the wall, end to end, and counts: it fits 15 times. Group 2 writes 15 on the blackboard.';

  constructor(container, config) {
    super(container, config);
    this._n = 0;          // stick-2 lengths laid (landed)
    this._fly = null;     // { born } the stick sliding in
    this._found = false;  // celebrated the 15 already (this beat)
  }

  enter(stage) {
    const s = Math.max(0, Math.min(2, stage | 0));
    this._n = stage === Number.MAX_SAFE_INTEGER ? 0 : REST_N[s];
    this._fly = null;
    this._found = s !== 1;
  }

  isControlHidden() { return this.stage !== 1; }
  isControlDisabled(id) {
    if (id === 'lay') return this._n >= N_ALL;
    if (id === 'reset') return this._n === 0 && !this._fly;
    return false;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'lay') {
      if (this._fly) this._land();
      if (this._n >= N_ALL) return;
      this._fly = { born: this.age };
      this.animateFor(LAY_S * 1000 + 600);
    } else if (id === 'reset') {
      this._n = 0; this._fly = null; this._found = false;
      this.animateFor(300);
    }
  }

  _land() {
    this._fly = null;
    this._n = Math.min(N_ALL, this._n + 1);
    if (this._n === N_ALL && !this._found) {
      this._found = true;
      this.celebrate(W1 - U2 / 2, ROW_Y - 10, 16);
    }
  }

  update() {
    if (this._fly && this.age - this._fly.born >= LAY_S) this._land();
  }

  busy() { return !!this._fly; }

  // --- people ---
  _student(ctx, c, i, o) {
    const spec = figureFor(this, { role: 'student', scale: PX_M, x: o.x, y: FEET, facing: o.facing ?? 0, pose: o.pose ?? 'stand', i, autoReach: false, ...(o.hands ? { hands: o.hands } : {}) });
    spec.look = { ...spec.look, top: lighten(c.glass, 0.86), bottom: o.bottom ?? darken(c.s1, 0.3), outfit: spec.look.outfit === 'kurti' ? 'kurti' : 'shirt', pattern: 'plain', ...(o.look || {}) };
    const sk = solveFigure(spec);
    return drawFigure(ctx, c, spec, spec.look, o.between ? { between: () => o.between(sk) } : {});
  }

  // A pair: one relaxed, one holding the group's stick up in both hands (stick sits on the hands).
  _holdUp(ctx, c, g, i, dim, tagged) {
    const hx = dim ? BACK[g] : GROUPS[g][1], len = UNIT[g], sy = FEET - 104;
    ctx.save();
    if (dim) ctx.globalAlpha = 0.26;
    else this._student(ctx, c, i * 2, { x: GROUPS[g][0], pose: 'relax' });
    // hands at the stick's ends; the stick is drawn over the hands so its whole length shows
    const grip = Math.max(5, len / 2 - 3);
    this._student(ctx, c, i * 2 + 1, {
      x: hx, pose: 'stand', hands: [{ x: hx + grip, y: sy }, { x: hx - grip, y: sy }],
    });
    mkStick(ctx, c, { x: hx - len / 2, y: sy - 3, len, thick: 14, tone: g, glow: !dim && this.stage === 0 });
    ctx.restore();
    if (tagged) pill(ctx, c, 'stick ' + g, hx - 18, FEET - 196, { size: 26, bg: toneCol(c, g), align: 'center' });
  }

  // --- drawing ---
  draw(ctx, c) {
    const st = this.stage === Number.MAX_SAFE_INTEGER ? 0 : this.stage;
    drawClassroom(ctx, c, { x0: 0, x1: 680, floorY: FLOOR, wallTop: 18, bottom: 520, side: W0, window: { x: 452, y: 46, w: 140, h: 104 } });
    const bb = drawBlackboard(ctx, c, BOARD);
    if (st === 2) bb.write([{ text: 'Group 2: 15', size: 44 }]);

    if (st === 0) {
      for (const g of [1, 2, 3]) this._holdUp(ctx, c, g, g - 1, false, true);
      this._wallSpan(ctx, c);
      return;
    }
    // b1 / b2: groups 1 and 3 dim, group 2 at work
    this._holdUp(ctx, c, 1, 0, true, false);
    this._holdUp(ctx, c, 3, 2, true, false);
    const n = this._n;
    if (st === 1) {
      this._student(ctx, c, 2, { x: 448, pose: 'relax' });
      const end = W0 + n * U2;
      const kx = Math.min(W1 - 18, end + 38);
      const flyU = this._fly ? Math.min(1, (this.age - this._fly.born) / LAY_S) : 1;
      this._student(ctx, c, 3, {
        x: kx, facing: -1, pose: { name: 'push', lean: 70, crouch: 0.8 },
        hands: [{ x: kx - 38, y: ROW_Y - 8 }, { x: kx - 32, y: ROW_Y - 6 }],
      });
      drawStickRow(ctx, c, { x: W0, y: ROW_Y, unitLen: U2, count: n, tone: 2, thick: 16 });
      if (n < N_ALL) {
        if (this._fly) {
          const e = outBack(flyU);
          mkStick(ctx, c, { x: end + 26 * (1 - e), y: ROW_Y - 10 * (1 - flyU), len: U2, thick: 16, tone: 2, shade: n % 2 ? -1 : 1, glow: true });
        } else {
          mkStick(ctx, c, { x: end, y: ROW_Y, len: U2, thick: 16, tone: 2, ghost: true });
        }
      }
      this._count(ctx, c, n, end, n === N_ALL);
    } else {
      this._student(ctx, c, 2, { x: 400, pose: 'relax' });
      this._student(ctx, c, 3, { x: 326, facing: -1, pose: 'point', hands: [{ x: BOARD.x + BOARD.w - 14, y: BOARD.y + BOARD.h / 2 + 10 }, null] });
      drawStickRow(ctx, c, { x: W0, y: ROW_Y, unitLen: U2, count: N_ALL, tone: 2, thick: 16 });
      this._count(ctx, c, N_ALL, W1, true);
    }
    this._wallSpan(ctx, c, st !== 0);
  }

  // The wall's two ends: short end posts at the corners, so "the whole wall" has edges.
  _wallSpan(ctx, c) {
    ctx.strokeStyle = alpha(c.label, 0.5); ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const x of [W0, W1]) { ctx.beginPath(); ctx.moveTo(x, FLOOR - 26); ctx.lineTo(x, ROW_Y + 16); ctx.stroke(); }
  }

  _count(ctx, c, n, end, lit) {
    const x = Math.max(70, Math.min(612, end - U2 / 2)), y = 470;
    ctx.save();
    ctx.font = font(c, 700, 64, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = alpha(c.bgSurface, 0.9);
    ctx.strokeText(String(n), x, y);
    ctx.fillStyle = lit ? c.s2ink : c.label;
    if (lit) { ctx.shadowColor = alpha(c.s2, 0.8); ctx.shadowBlur = 18; }
    ctx.fillText(String(n), x, y);
    ctx.restore();
    const lab = 'lengths of stick 2', left = x > 400;
    pill(ctx, c, lab, left ? x - 44 : x + 44, y + 2, { size: 26, bg: toneCol(c, 2), align: left ? 'right' : 'left' });
  }

  testState() { return { stage: this.stage, n: this._n, flying: !!this._fly }; }
}
