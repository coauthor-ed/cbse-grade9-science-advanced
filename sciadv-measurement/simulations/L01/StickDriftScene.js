// StickDriftScene - sciadv-measurement L01, blk-l01-s06: the room next door counts the same wall
// with its own stick 2 and gets 17 where we got 15.
// Rebuilt 2026-11-11 on the course cast (../shared/MeasureKit.js), same classroom and students
// as StickWallScene.js (100 px per metre).
// b0: two blackboards side by side ("your room 15", "next room 17"), under each a student
//     holding that room's stick 2.
// b1: the two sticks laid side by side on the floor, large, left ends on one line; the next
//     room's stick is 15/17 of ours, so the right ends do not meet; the gap is lit. Boards dim.
// b2: the same two sticks, dimmed a little, and above them a dashed outline of one agreed stick
//     with a "?" (tag "standard unit?"). Beat-driven only: no controls.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, lighten, darken, pill, font, rr } from 'simulations/base/kit/SimLook.js';
import { figureFor, drawFigure, solveFigure } from 'simulations/base/kit/SimFigure.js';
import { drawClassroom, drawBlackboard, drawStick, toneCol } from '../shared/MeasureKit.js';

const PX_M = 100;
const W0 = 40, FLOOR = 392, FEET = 398;
const OURS_N = 15, THEIRS_N = 17;
const RATIO = OURS_N / THEIRS_N;                       // their stick = 15/17 of ours (0.88)
const U2 = 40;                                         // our stick 2 at world scale (40 cm)
const BOARD_L = { x: 70, y: 26, w: 240, h: 140 };
const BOARD_R = { x: 370, y: 26, w: 240, h: 140 };
const PILLAR = { x: 331, w: 18 };                      // the wall between the two rooms
const HOLD = { ours: 190, theirs: 490 };               // b0 students, under their boards
const HOLD_Y = FEET - 104;
// b1 / b2 hero: the two sticks laid on the floor, left ends on x = LX
const LX = 120, HERO = 440, OURS_Y = 410, THEIRS_Y = 452, THICK = 30;
const GHOST_Y = 332, GHOST_LEN = 414;
const MAP3 = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const MOVE = [0.15, 0.85], GAP_AT = 0.95, GHOST_AT = 0.2;

const TXT = {
  ourRoom: 'your room', nextRoom: 'next room',
  tagOurs: 'your stick 2', tagTheirs: "next room's stick 2", ghost: 'standard unit?',
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => 1 - Math.pow(1 - clamp01(v), 3);
const lerp = (a, b, k) => a + (b - a) * k;

export class StickDriftScene extends SimScene {
  static BEAT_STEP_MAP = MAP3;
  static NOTE_STAGE = -1;
  static IRIS = false;
  static ARIA_LABEL = 'Two classrooms side by side. Your board reads 15, the next room\'s board reads 17, for the same wall. Laid side by side with left ends together, the next room\'s stick 2 is a little shorter than yours: their right ends do not meet. Above them, a dashed outline of one agreed stick, a standard unit, with a question mark.';

  _st() { return this.stage === Number.MAX_SAFE_INTEGER ? 0 : Math.max(0, Math.min(2, this.stage | 0)); }
  _runLen() { return [0.9, GAP_AT + 0.5, GHOST_AT + 0.6][this._st()]; }
  enter() { this.animateFor(this._runLen() * 1000 + 300); }
  busy() { return this.age < this._runLen(); }

  _student(ctx, c, i, o) {
    const spec = figureFor(this, { role: 'student', scale: PX_M, x: o.x, y: FEET, facing: o.facing ?? 0, pose: o.pose ?? 'stand', i, autoReach: false, ...(o.hands ? { hands: o.hands } : {}) });
    spec.look = { ...spec.look, top: lighten(c.glass, 0.86), bottom: darken(o.bottomTone ?? c.s1, 0.3), outfit: spec.look.outfit === 'kurti' ? 'kurti' : 'shirt', pattern: 'plain' };
    solveFigure(spec);
    return drawFigure(ctx, c, spec, spec.look);
  }

  _board(ctx, c, box, name, n, a, numA = 1) {
    ctx.save(); ctx.globalAlpha *= a;
    const bb = drawBlackboard(ctx, c, box);
    bb.write([{ text: name, size: 30 }, { text: String(n), size: 64, alpha: numA }], { size: 46 });
    ctx.restore();
  }

  _pillar(ctx, c) {
    const { x, w } = PILLAR;
    ctx.beginPath(); rr(ctx, x, 18, w, FLOOR - 18, 4);
    ctx.fillStyle = darken(c.raised, 0.08); ctx.fill();
    ctx.fillStyle = alpha(lighten(c.raised, 0.3), 0.7); ctx.fillRect(x + 3, 22, 4, FLOOR - 26);
    ctx.lineWidth = 2; ctx.strokeStyle = alpha(c.stroke, 0.7); ctx.stroke();
  }

  // the two hero sticks at progress k (0 = held overhead in b0, 1 = laid on the floor)
  _sticks(ctx, c, k, a) {
    const lenO = lerp(U2, HERO, k), lenT = lerp(U2 * RATIO, HERO * RATIO, k);
    const th = lerp(14, THICK, k);
    ctx.save(); ctx.globalAlpha *= a;
    drawStick(ctx, c, { x: lerp(HOLD.ours - U2 / 2, LX, k), y: lerp(HOLD_Y - 3, OURS_Y, k), len: lenO, thick: th, tone: 2, shade: 1 });
    drawStick(ctx, c, { x: lerp(HOLD.theirs - U2 * RATIO / 2, LX, k), y: lerp(HOLD_Y - 3, THEIRS_Y, k), len: lenT, thick: th, tone: 2, shade: -1 });
    ctx.restore();
  }

  draw(ctx, c) {
    const st = this._st(), t = this.age;
    drawClassroom(ctx, c, { x0: 0, x1: 680, floorY: FLOOR, wallTop: 18, bottom: 520, side: W0 });
    this._pillar(ctx, c);
    const boardA = st === 0 ? 1 : st === 1 ? 0.3 : 0.7;
    this._board(ctx, c, BOARD_L, TXT.ourRoom, OURS_N, boardA, st === 0 ? ease(t / 0.5) : 1);
    this._board(ctx, c, BOARD_R, TXT.nextRoom, THEIRS_N, boardA, st === 0 ? ease((t - 0.3) / 0.5) : 1);
    if (st === 0) this._drawB0(ctx, c, t);
    else this._drawLaid(ctx, c, st, t);
  }

  _drawB0(ctx, c, t) {
    for (const [key, i, tone] of [['ours', 0, c.s1], ['theirs', 3, c.s3]]) {
      const hx = HOLD[key], len = key === 'ours' ? U2 : U2 * RATIO, grip = Math.max(5, len / 2 - 3);
      this._student(ctx, c, i, { x: hx, hands: [{ x: hx + grip, y: HOLD_Y }, { x: hx - grip, y: HOLD_Y }], bottomTone: tone });
    }
    this._sticks(ctx, c, 0, 1);
    const p = ease((t - 0.2) / 0.4);
    ctx.save(); ctx.globalAlpha *= p;
    pill(ctx, c, TXT.tagOurs, HOLD.ours, FEET - 190, { size: 26, bg: toneCol(c, 2), align: 'center' });
    pill(ctx, c, TXT.tagTheirs, HOLD.theirs, FEET - 190, { size: 26, bg: toneCol(c, 2), align: 'center' });
    ctx.restore();
  }

  _drawLaid(ctx, c, st, t) {
    const k = st === 1 ? ease((t - MOVE[0]) / (MOVE[1] - MOVE[0])) : 1;
    const heroA = st === 2 ? 0.55 : 1;
    // b1: the student who laid them kneels behind, hands on the left ends (b2: gone, the
    // question is about agreement, not about this pair)
    if (st === 1) {
      ctx.save(); ctx.globalAlpha *= ease(t / 0.4);
      this._student(ctx, c, 0, {
        x: 168, facing: -1, pose: { name: 'push', lean: 70, crouch: 0.8 },
        hands: [{ x: LX + 22, y: OURS_Y - 8 }, { x: LX + 8, y: OURS_Y - 6 }],
      });
      ctx.restore();
    }
    this._sticks(ctx, c, k, heroA);
    const endO = LX + HERO, endT = LX + HERO * RATIO;
    // left ends on one line
    ctx.save(); ctx.globalAlpha *= k * heroA;
    ctx.strokeStyle = alpha(c.label, 0.7); ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(LX, OURS_Y - 26); ctx.lineTo(LX, THEIRS_Y + 24); ctx.stroke();
    ctx.restore();
    // the gap: lit band where the next room's stick stops short
    const g = st === 1 ? ease((t - GAP_AT) / 0.4) : 1;
    if (g > 0) {
      ctx.save(); ctx.globalAlpha *= g * (st === 2 ? 0.6 : 1);
      ctx.beginPath(); rr(ctx, endT, THEIRS_Y - THICK / 2 - 3, endO - endT, THICK + 6, 8);
      ctx.fillStyle = alpha(c.annot, 0.28); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = c.annot; ctx.setLineDash([7, 5]); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(endO, OURS_Y + THICK / 2); ctx.lineTo(endO, THEIRS_Y + THICK / 2 + 3); ctx.stroke();
      ctx.restore();
    }
    // tags: above ours, below theirs, at the left
    ctx.save(); ctx.globalAlpha *= k * heroA;
    pill(ctx, c, TXT.tagOurs, LX + HERO, OURS_Y - THICK / 2 - 24, { size: 26, bg: toneCol(c, 2), align: 'right' });
    pill(ctx, c, TXT.tagTheirs, LX + 60, THEIRS_Y + THICK / 2 + 24, { size: 26, bg: toneCol(c, 2), align: 'left' });
    ctx.restore();
    if (st === 2) this._ghost(ctx, c, t);
  }

  _ghost(ctx, c, t) {
    const a = ease((t - GHOST_AT) / 0.5), x = (LX + LX + HERO) / 2 - GHOST_LEN / 2;
    ctx.save(); ctx.globalAlpha *= a;
    ctx.beginPath(); rr(ctx, x, GHOST_Y - THICK / 2, GHOST_LEN, THICK, THICK / 2);
    ctx.fillStyle = alpha(c.annot, 0.12); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = c.annot; ctx.setLineDash([12, 8]); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = font(c, 700, 48, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = alpha(c.bgSurface, 0.92);
    ctx.strokeText('?', x + GHOST_LEN / 2, GHOST_Y + 2);
    ctx.fillStyle = c.annot; ctx.fillText('?', x + GHOST_LEN / 2, GHOST_Y + 2);
    pill(ctx, c, TXT.ghost, x + GHOST_LEN / 2, GHOST_Y - THICK / 2 - 30, { size: 26, bg: c.annot, align: 'center' });
    ctx.restore();
  }

  testState() {
    const st = this._st();
    return {
      stage: st,
      boards: [OURS_N, THEIRS_N],
      ratio: RATIO,
      sameWall: Math.abs(U2 * OURS_N - U2 * RATIO * THEIRS_N) < 1e-9,
      heroShare: HERO / 680,
      ghost: st === 2,
      settled: !this.busy(),
    };
  }
}
