// ThreeReturnsScene - three things you have seen: a ball thrown up, a stretched band, a sliding book.
// Beat 0: the three stations replay one after another and rest.
// Beat 1: ball and band lit: gravity DOWN at three points of the flight, the band pulled back to its old shape.
// Beat 2: book lit: friction against the slide at three points of the trail; the book stays stopped.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, lighten, rr, pill, drawBackdrop, drawFloor, drawBench, drawShadow, clamp01, ellipse } from 'simulations/base/kit/SimLook.js';
import { figureFor, drawFigure } from 'simulations/base/kit/SimFigure.js';
import { drawBall } from 'simulations/base/kit/SimApparatus.js';
import { drawForce, woodCol, steelCol } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const FLOOR = 468, DUR = 1.5, DIM = 0.3, FIG_H = 230;
const ST_X = [0, 226, 453, 680];
// Ball station
const HAND = { x: 146, y: 290 }, BALL_R = 18, BALL_REST = HAND.y - BALL_R - 1, TOP_Y = 84;
// Band station: one peg on a post; the band hangs from it in a loop.
const MX = 346, PEG_Y = 196, PEG_R0 = 13, LOOP = 54, EMAX = 62, POST_TOP = 172, PX = 298;
// Book station
const TABLE_Y = 364, BOOK_W = 72, BOOK_H = 28, BOOK_X0 = 496, BOOK_D = 98;
const ease = (t) => 1 - (1 - t) * (1 - t);

export class ThreeReturnsScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A school yard with three stations. A student throws a ball straight up and it comes back down to the hand. A student stretches a rubber band on two pegs and lets go; it goes back to its old shape. A student pushes a book across a table; it slides, slows and stops. Tap a station to replay it.';

  constructor(container, config) {
    super(container, config);
    this._st = [null, null, null];
  }

  enter(stage) {
    this._st = [null, null, null];
    if (stage === 0) this._st = [0.3, 1.9, 3.5];
    else if (stage === 1) this._st = [0.3, 0.3, null];
    else this._st = [null, null, 0.3];
  }

  _u(i) {
    const s = this._st[i];
    if (s == null || this.age < s) return 1;
    return clamp01((this.age - s) / DUR);
  }
  busy() { return this._st.some((s) => s != null && this.age < s + DUR + 0.05); }

  pointerDown(p) {
    const i = p.x < ST_X[1] ? 0 : p.x < ST_X[2] ? 1 : 2;
    if (p.y < 20) return;
    this._st[i] = this.age;
  }

  // Model state from the replay clocks.
  _ballY() {
    const u = this._u(0);
    // Beat 0 settles at the top of the path; later beats show the whole flight back to the hand.
    if (this.stage === 0) return BALL_REST - (BALL_REST - TOP_Y) * ease(u);
    return BALL_REST - (BALL_REST - TOP_Y) * 4 * u * (1 - u);
  }
  _band() {
    const u = this._u(1);
    if (u < 0.35) return { e: EMAX * ease(u / 0.35), hold: true };
    if (u < 0.5) return { e: EMAX, hold: true };
    if (u < 0.8) return { e: EMAX * (1 - ease((u - 0.5) / 0.3)), hold: false };
    return { e: 0, hold: false };
  }
  _bookX() { return BOOK_X0 + BOOK_D * ease(this._u(2)); }

  testState() {
    return { stage: this.stage, ballY: Math.round(this._ballY()), handY: Math.round(BALL_REST), bandPull: Math.round(this._band().e), bookX: Math.round(this._bookX()), stopX: BOOK_X0 + BOOK_D };
  }

  draw(ctx, c) {
    const s = this.stage, t = this.clock;
    drawBackdrop(ctx, c, 'plain', { setting: 'sky', t });
    drawFloor(ctx, c, FLOOR);
    const lit = [s !== 2, s !== 2, s !== 1];
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.globalAlpha = lit[i] ? 1 : DIM;
      [this._drawBallStation, this._drawBandStation, this._drawBookStation][i].call(this, ctx, c, s);
      ctx.restore();
    }
  }

  _drawBallStation(ctx, c, s) {
    const x = HAND.x, by = this._ballY();
    const spec = figureFor(this, { role: 'student', x: 66, y: FLOOR, height: FIG_H, facing: 1, pose: 'stand', autoReach: false, hands: [{ x: HAND.x - 4, y: HAND.y + 4 }, null], i: 1 });
    drawFigure(ctx, c, spec, spec.look);
    // The flight trace: dashed, up to a top tick and back to the hand.
    const traceCol = mix(c.label, c.bgSurface, 0.35);
    ctx.save();
    ctx.setLineDash([8, 9]); ctx.lineWidth = 3; ctx.strokeStyle = traceCol; ctx.lineCap = 'round';
    if (s === 1) {
      ctx.beginPath(); ctx.moveTo(x - 4, BALL_REST - 6); ctx.quadraticCurveTo(x - 34, 210, x - 22, TOP_Y + 30); ctx.quadraticCurveTo(x, TOP_Y - 26, x + 22, TOP_Y + 30); ctx.quadraticCurveTo(x + 34, 210, x + 4, BALL_REST - 6); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(x, BALL_REST); ctx.lineTo(x, TOP_Y); ctx.stroke();
    }
    ctx.setLineDash([]);
    rr(ctx, x - 22, TOP_Y - BALL_R - 9, 44, 6, 3); ctx.fillStyle = traceCol; ctx.fill();
    ctx.restore();
    if (s === 1) {
      // Three points of the flight, each with one DOWN arrow: rising, top, falling.
      const pts = [{ x: x - 30, y: 226 }, { x, y: TOP_Y }, { x: x + 30, y: 170 }];
      for (const p of pts) {
        ctx.save(); ctx.globalAlpha *= 0.55; drawBall(ctx, c, { x: p.x, y: p.y, r: BALL_R, tone: 4 }); ctx.restore();
      }
      for (const p of pts) drawForce(ctx, c, { x: p.x, y: p.y, dx: 0, dy: 50, tone: 'load', width: 12 });
      pill(ctx, c, 'comes back', 120, 28, { bg: c.s3, size: 26 });
    }
    drawBall(ctx, c, { x, y: by, r: BALL_R, tone: 4 });
  }

  // The loop: over the top of the peg, two strands down to a round bottom at LOOP + e below it.
  _bandPath(ctx, e) {
    const by = PEG_Y + LOOP + e, br = 7;
    ctx.beginPath();
    ctx.arc(MX, PEG_Y, PEG_R0 + 3, Math.PI, 0);
    ctx.lineTo(MX + br, by);
    ctx.arc(MX, by, br, 0, Math.PI);
    ctx.closePath();
  }

  _drawBandStation(ctx, c, s) {
    const wood = woodCol(c), steel = steelCol(c), rub = mix(c.s6, c.s8, 0.45);
    // A wooden post (shade side, light edge, rim) on a foot, with an arm out to a round steel peg:
    // the band hangs in open air beside the post.
    drawShadow(ctx, c, PX, FLOOR, 44);
    const plank = (x, y, w, h, vertical) => {
      rr(ctx, x, y, w, h, 7); ctx.fillStyle = wood; ctx.fill();
      ctx.save(); rr(ctx, x, y, w, h, 7); ctx.clip();
      if (vertical) { ctx.fillStyle = darken(wood, 0.18); ctx.fillRect(x + w - 10, y, 10, h); ctx.fillStyle = alpha(lighten(wood, 0.35), 0.85); ctx.fillRect(x + 4, y + 6, 4, h - 12); }
      else { ctx.fillStyle = darken(wood, 0.18); ctx.fillRect(x, y + h - 8, w, 8); ctx.fillStyle = alpha(lighten(wood, 0.35), 0.85); ctx.fillRect(x + 6, y + 4, w - 12, 4); }
      ctx.restore();
      rr(ctx, x, y, w, h, 7); ctx.strokeStyle = darken(wood, 0.38); ctx.lineWidth = 2.5; ctx.stroke();
    };
    plank(PX - 13, POST_TOP, 26, FLOOR - POST_TOP, true);
    plank(PX - 13, PEG_Y - 16, MX - PX + 32, 26, false);
    rr(ctx, PX - 40, FLOOR - 16, 80, 16, 6); ctx.fillStyle = darken(wood, 0.12); ctx.fill();
    ctx.fillStyle = darken(wood, 0.28); ctx.fillRect(PX - 36, FLOOR - 6, 72, 4);
    rr(ctx, PX - 40, FLOOR - 16, 80, 16, 6); ctx.strokeStyle = darken(wood, 0.38); ctx.lineWidth = 2.5; ctx.stroke();
    const b = this._band();
    // The old shape: dashed outline.
    ctx.save(); this._bandPath(ctx, 0); ctx.setLineDash([7, 7]); ctx.strokeStyle = mix(c.label, c.bgSurface, 0.3); ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
    if (s === 1) {
      ctx.save(); this._bandPath(ctx, EMAX); ctx.setLineDash([9, 7]); ctx.strokeStyle = darken(rub, 0.1); ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
    }
    this._bandPath(ctx, b.e); ctx.lineJoin = 'round'; ctx.strokeStyle = darken(rub, 0.4); ctx.lineWidth = 11; ctx.stroke();
    this._bandPath(ctx, b.e); ctx.strokeStyle = rub; ctx.lineWidth = 7; ctx.stroke();
    this._bandPath(ctx, b.e); ctx.strokeStyle = alpha(lighten(rub, 0.4), 0.8); ctx.lineWidth = 2; ctx.stroke();
    // The peg in front of the band's top: steel knob with a sheen and a rim.
    ctx.beginPath(); ctx.arc(MX, PEG_Y, PEG_R0, 0, Math.PI * 2); ctx.fillStyle = steel; ctx.fill();
    ctx.beginPath(); ctx.arc(MX + 3, PEG_Y + 3, PEG_R0 - 4, 0, Math.PI * 2); ctx.fillStyle = darken(steel, 0.15); ctx.fill();
    ctx.fillStyle = alpha(lighten(steel, 0.5), 0.9); ellipse(ctx, MX - 4, PEG_Y - 4, 4, 3); ctx.fill();
    ctx.beginPath(); ctx.arc(MX, PEG_Y, PEG_R0, 0, Math.PI * 2); ctx.strokeStyle = darken(steel, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
    // The student's finger: in the loop's bottom while it pulls, left where it let go after.
    const bot = PEG_Y + LOOP;
    const hy = b.hold ? bot + b.e + 6 : bot + EMAX + 14;
    const spec = figureFor(this, { role: 'student', x: 262, y: FLOOR, height: FIG_H, facing: 1, pose: 'stand', autoReach: false, hands: [{ x: MX + 2, y: hy }, null], i: 2 });
    drawFigure(ctx, c, spec, spec.look);
    if (s === 1) {
      drawForce(ctx, c, { x: MX, y: bot + EMAX + 4, dx: 0, dy: -54, tone: 'pull', width: 12 });
      pill(ctx, c, 'comes back', MX + 4, 140, { bg: c.s3, size: 26 });
    }
  }

  _drawBook(ctx, c, x, a = 1) {
    const y = TABLE_Y - BOOK_H, cover = c.s3, pages = mix(c.bgSurface, c.gold, 0.15);
    ctx.save(); ctx.globalAlpha *= a;
    drawShadow(ctx, c, x + BOOK_W / 2, TABLE_Y, BOOK_W * 0.55);
    rr(ctx, x, y, BOOK_W, BOOK_H, 4); ctx.fillStyle = cover; ctx.fill();
    ctx.fillStyle = pages; ctx.fillRect(x + 6, y + 4, BOOK_W - 10, BOOK_H - 8);
    ctx.fillStyle = darken(pages, 0.12); ctx.fillRect(x + 6, y + BOOK_H / 2 + 1, BOOK_W - 10, 3);
    ctx.fillStyle = alpha(lighten(cover, 0.4), 0.9); ctx.fillRect(x + 4, y + 1.5, BOOK_W - 10, 2.5);
    rr(ctx, x, y, BOOK_W, BOOK_H, 4); ctx.strokeStyle = darken(cover, 0.35); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }

  _drawBookStation(ctx, c, s) {
    drawBench(ctx, c, 478, 676, TABLE_Y, { h: FLOOR - TABLE_Y });
    const bx = this._bookX(), stopX = BOOK_X0 + BOOK_D + BOOK_W;
    // Skid mark behind the book, the stop tick ahead of it.
    if (bx > BOOK_X0 + 2) {
      rr(ctx, BOOK_X0 + 6, TABLE_Y - 3, bx - BOOK_X0, 5, 2.5); ctx.fillStyle = mix(c.label, c.bgSurface, 0.45); ctx.fill();
    }
    rr(ctx, stopX + 3, TABLE_Y - 30, 6, 30, 3); ctx.fillStyle = mix(c.label, c.bgSurface, 0.3); ctx.fill();
    const spec = figureFor(this, { role: 'student', x: 450, y: FLOOR, height: FIG_H, facing: 1, pose: 'push', autoReach: false, hands: [{ x: BOOK_X0 - 2, y: TABLE_Y - 10 }, null], i: 3 });
    drawFigure(ctx, c, spec, spec.look);
    this._drawBook(ctx, c, bx);
    if (s === 2) {
      // Friction at three points of the trip, each against the slide (right to left), at the contact face.
      for (const px of [530, 562, 594]) drawForce(ctx, c, { x: px, y: TABLE_Y + 3, dx: -25, dy: 0, tone: 7, width: 10 });
      pill(ctx, c, 'stays stopped', 580, 250, { bg: c.s6, size: 26 });
    }
  }
}
