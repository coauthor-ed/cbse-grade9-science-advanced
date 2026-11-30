// StickWallScene-predict.js - measurement L01 s02: the predict setup (a still beside the prompt).
// Rebuilt 2026-11-11 on the course cast (../shared/MeasureKit.js), in the same classroom as
// StickWallScene.js: 15 copies of stick 2 lie along the foot of the wall (group 2's count),
// the blackboard reads "Group 2: 15" and "Group 1: ?", and a group-1 student holds stick 1
// against the first laid stick 2, left ends together. A close-up panel shows the same pair
// large: stick 1 covers half of stick 2. Nothing else: no stick-1 row, no answer, no arrow.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, lighten, darken, pill, font, rr } from 'simulations/base/kit/SimLook.js';
import { figureFor, drawFigure, solveFigure } from 'simulations/base/kit/SimFigure.js';
import {
  drawClassroom, drawBlackboard, drawStick, drawStickRow,
} from '../shared/MeasureKit.js';

// Same world as StickWallScene: 100 px per metre, wall x 40..640, stick 1 = 20 px, stick 2 = 40 px.
const PX_M = 100;
const W0 = 40, FLOOR = 392, FEET = 398, ROW_Y = 412, U1 = 20, U2 = 40, N2 = 15;
const BOARD = { x: 70, y: 146, w: 236, h: 128 };
const S1_Y = ROW_Y - 15;                              // stick 1 held just on top of stick 2 no. 1
const KNEEL_X = 104;                                  // the group-1 student, kneeling, facing left
// close-up panel: the same two sticks at 4.2 x
const ZOOM = 4.2;
const PANEL = { x: 330, y: 188, w: 320, h: 150 };
const ZX = 354, Z1_Y = 234, Z2_Y = 284;

const BOARD_LINES = ['Group 2: 15', 'Group 1: ?'];
const TAGS = ['stick 1', 'stick 2', 'half'];

export class StickWallScenePredict extends SimScene {
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static NOTE_STAGE = -1;
  static IRIS = false;
  static ARIA_LABEL = 'The classroom wall with 15 copies of stick 2 laid end to end along its foot. The blackboard reads Group 2: 15 and Group 1: question mark. A student of group 1 holds stick 1 against the first stick 2, left ends together: stick 1 covers half of stick 2.';

  busy() { return this.age < 0.9; }

  _student(ctx, c, i, o) {
    const spec = figureFor(this, { role: 'student', scale: PX_M, x: o.x, y: FEET, facing: o.facing ?? 0, pose: o.pose ?? 'stand', i, autoReach: false, ...(o.hands ? { hands: o.hands } : {}) });
    spec.look = { ...spec.look, top: lighten(c.glass, 0.86), bottom: darken(c.s1, 0.3), outfit: spec.look.outfit === 'kurti' ? 'kurti' : 'shirt', pattern: 'plain' };
    solveFigure(spec);
    return drawFigure(ctx, c, spec, spec.look);
  }

  draw(ctx, c) {
    drawClassroom(ctx, c, { x0: 0, x1: 680, floorY: FLOOR, wallTop: 18, bottom: 520, side: W0, window: { x: 452, y: 46, w: 140, h: 104 } });
    const bb = drawBlackboard(ctx, c, BOARD);
    bb.write(BOARD_LINES.map((t) => ({ text: t, size: 34 })));

    // the kneeling group-1 student, then group 2's laid row in front, then stick 1 on top
    this._student(ctx, c, 0, {
      x: KNEEL_X, facing: -1, pose: { name: 'push', lean: 70, crouch: 0.8 },
      hands: [{ x: W0 + U1 - 2, y: S1_Y - 4 }, { x: W0 + 6, y: S1_Y - 4 }],
    });
    drawStickRow(ctx, c, { x: W0, y: ROW_Y, unitLen: U2, count: N2, tone: 2, thick: 16, highlight: 0 });
    drawStick(ctx, c, { x: W0, y: S1_Y, len: U1, thick: 14, tone: 1, glow: true });

    // ring round the real pair, leader to the close-up
    const ring = { x: W0 - 8, y: S1_Y - 16, w: U2 + 16, h: ROW_Y - S1_Y + 32 };
    ctx.save();
    ctx.strokeStyle = alpha(c.annot, 0.9); ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
    ctx.beginPath(); rr(ctx, ring.x, ring.y, ring.w, ring.h, 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ring.x + ring.w, ring.y + 6); ctx.lineTo(PANEL.x, PANEL.y + PANEL.h - 18); ctx.stroke();
    ctx.restore();
    this._closeUp(ctx, c);
  }

  _closeUp(ctx, c) {
    const p = PANEL, k = Math.min(1, this.age / 0.5), e = 1 - Math.pow(1 - k, 3);
    ctx.save();
    ctx.globalAlpha = e;
    // panel: rim, cushion, highlight
    ctx.beginPath(); rr(ctx, p.x, p.y, p.w, p.h, 18);
    ctx.fillStyle = c.raised; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = alpha(c.annot, 0.9); ctx.stroke();
    ctx.beginPath(); rr(ctx, p.x + 6, p.y + 6, p.w - 12, 10, 5);
    ctx.fillStyle = alpha(lighten(c.raised, 0.4), 0.6); ctx.fill();
    const l1 = U1 * ZOOM, l2 = U2 * ZOOM;
    // left ends together: one bright end line
    ctx.strokeStyle = c.annot; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ZX, Z1_Y - 24); ctx.lineTo(ZX, Z2_Y + 22); ctx.stroke();
    drawStick(ctx, c, { x: ZX, y: Z2_Y, len: l2, thick: 28, tone: 2 });
    drawStick(ctx, c, { x: ZX, y: Z1_Y, len: l1, thick: 28, tone: 1, glow: true });
    // the half mark on stick 2, under stick 1's right end
    const hx = ZX + l1;
    ctx.setLineDash([6, 5]); ctx.lineWidth = 3; ctx.strokeStyle = alpha(c.label, 0.75);
    ctx.beginPath(); ctx.moveTo(hx, Z1_Y + 14); ctx.lineTo(hx, Z2_Y + 22); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = font(c, 700, 26); ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillStyle = c.label; ctx.fillText(TAGS[2], hx, Z2_Y + 22);
    ctx.restore();
    ctx.save(); ctx.globalAlpha = e;
    pill(ctx, c, TAGS[0], hx + 14, Z1_Y, { size: 26, bg: c.s1, align: 'left' });
    pill(ctx, c, TAGS[1], ZX + l2 + 12, Z2_Y, { size: 26, bg: c.s2, align: 'left' });
    ctx.restore();
  }

  testState() {
    const visible = [...BOARD_LINES, ...TAGS, this.constructor.ARIA_LABEL];
    return {
      stick1HalfOfStick2: U1 * 2 === U2,
      stick2FitsWall15: U2 * N2 === 600,
      board: BOARD_LINES.slice(),
      visibleHas30: visible.some((s) => String(s).includes('30')),
    };
  }
}
