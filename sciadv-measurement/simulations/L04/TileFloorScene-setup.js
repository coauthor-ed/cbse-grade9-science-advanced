// TileFloorScene-setup - blk-l04-s01 (poe-predict setup, no beats). The Lesson 3 classroom
// floor from above (16 x 12 tiles of 25 cm), one 1 m square marked on it (4 x 4 tiles). The
// marked square, drawn big beside the room: a metre scale along its top edge (0 to 100 cm),
// "1 m" over it and "100 cm" down its side, "1 m2" in the middle, and an empty "? cm2" box.
// No cm grid, no 100 x 100, no 10,000: the answer belongs to the next slide.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, lighten, font, clamp01, rr, ellipse, outBack, lerp, pill } from 'simulations/base/kit/SimLook.js';
import { drawTileFloor, drawMetreScale, woodCol } from '../shared/MeasureKit.js';

const MAP = [[{ idx: 0, dwellMs: null }]];
const SQ = '\u00b2';
// the room plan (small): 16 x 12 tiles, 16 px each
const T = 16, COLS = 16, ROWS = 12, FX = 40, FY = 200, WALL = 10;
const MARK = { c0: 6, r0: 4, n: 4 };
// the marked square, big
const BX = 392, BY = 148, BT = 62, BS = BT * 4;

const boardCol = (c) => darken(mix(c.s3, c.stroke, 0.55), 0.74);

function txt(ctx, c, text, x, y, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.font = font(c, o.weight ?? 600, o.size ?? 26, o.display ?? true);
  ctx.fillStyle = o.col ?? c.label;
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

export class TileFloorSceneSetup extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'The classroom floor from Lesson 3 seen from above, tiled with 25 centimetre tiles, with one square of 4 by 4 tiles marked: 1 metre by 1 metre, area 1 square metre. Drawn big beside the room, a metre scale along its edge reads 0 to 100 centimetres, so each edge is also 100 centimetres. An empty box asks how many square centimetres.';
  static CONTROLS = [];

  busy() { return this.age < 1.6; }

  draw(ctx, c) {
    const age = this.age;
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.35);
    ctx.fillRect(0, 0, 680, 520);
    ctx.fillStyle = alpha(lighten(c.bgSurface, 0.2), 0.25);
    ellipse(ctx, 200, 180, 280, 200, 0); ctx.fill();
    const fl = this._drawRoom(ctx, c);
    const m = fl.markBox;
    // the big square grows out of the marked one
    const u = outBack(clamp01((age - 0.15) / 0.6));
    const g = clamp01((age - 0.15) / 0.6);
    // zoom guides: from the marked square to the big one
    ctx.save();
    ctx.globalAlpha *= 0.55 * g;
    ctx.strokeStyle = c.annot; ctx.lineWidth = 2.5; ctx.setLineDash([8, 7]);
    ctx.beginPath();
    ctx.moveTo(m.x + m.w, m.y); ctx.lineTo(BX, BY);
    ctx.moveTo(m.x + m.w, m.y + m.h); ctx.lineTo(BX, BY + BS);
    ctx.stroke();
    ctx.restore();
    const x = lerp(m.x, BX, u), y = lerp(m.y, BY, u), t = lerp(m.w / 4, BT, u);
    ctx.save();
    ctx.shadowColor = alpha(c.annot, 0.55); ctx.shadowBlur = 26 * g;
    rr(ctx, x - 4, y - 4, t * 4 + 8, t * 4 + 8, 6); ctx.fillStyle = alpha(c.annot, 0.5 * g); ctx.fill();
    ctx.restore();
    drawTileFloor(ctx, c, { x, y, cols: 4, rows: 4, tile: t, mark: { c0: 0, r0: 0, n: 4 } });
    if (g < 1) return;
    const k1 = clamp01((age - 0.75) / 0.4), k2 = clamp01((age - 1.0) / 0.4), k3 = clamp01((age - 1.2) / 0.4);
    // top edge: a metre scale, 0 to 100 cm, and "1 m" over it
    ctx.save(); ctx.globalAlpha *= k1; ctx.translate(0, (1 - k1) * -12);
    drawMetreScale(ctx, c, { x: BX, y: BY - 46, len: BS, thick: 34, numbersEvery: 50, numberSize: 24 });
    txt(ctx, c, '1 m', BX + BS / 2, BY - 78, { size: 40 });
    ctx.restore();
    // side edge: 100 cm
    ctx.save(); ctx.globalAlpha *= k2;
    ctx.strokeStyle = c.label; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(BX - 18, BY); ctx.lineTo(BX - 18, BY + BS);
    ctx.moveTo(BX - 27, BY); ctx.lineTo(BX - 9, BY); ctx.moveTo(BX - 27, BY + BS); ctx.lineTo(BX - 9, BY + BS);
    ctx.stroke();
    ctx.translate(BX - 44, BY + BS / 2); ctx.rotate(-Math.PI / 2);
    txt(ctx, c, '100 cm', 0, 0, { size: 34 });
    ctx.restore();
    // 1 m2 in the middle
    pill(ctx, c, '1 m' + SQ, BX + BS / 2, BY + BS / 2, { size: 44, display: true, bg: c.raised, ink: c.label, scale: outBack(k2) });
    // the empty box: how many cm2?
    this._askBox(ctx, c, BX + BS / 2, BY + BS + 58, k3);
  }

  _drawRoom(ctx, c) {
    const W = COLS * T, H = ROWS * T, paint = mix(c.bgSurface, c.s2, 0.16);
    const x0 = FX - WALL, y0 = FY - WALL, w = W + 2 * WALL, h = H + 2 * WALL;
    rr(ctx, x0 + 3, y0 + 6, w, h, 5); ctx.fillStyle = alpha(c.bgDeep, 0.5); ctx.fill();
    rr(ctx, x0, y0, w, h, 5); ctx.fillStyle = paint; ctx.fill();
    ctx.fillStyle = alpha(lighten(paint, 0.5), 0.8); ctx.fillRect(x0 + 5, y0 + 2, w - 10, 3);
    rr(ctx, x0, y0, w, h, 5); ctx.strokeStyle = darken(paint, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
    // blackboard on the top wall
    const bx = FX + 40, bw = W - 110;
    ctx.fillStyle = darken(woodCol(c), 0.1); ctx.fillRect(bx - 5, FY - 7, bw + 10, 9);
    ctx.fillStyle = boardCol(c); ctx.fillRect(bx, FY - 5, bw, 6);
    // door gap, top right, leaf swung out
    const dx0 = FX + W - 44, dx1 = FX + W - 8;
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.35); ctx.fillRect(dx0, y0 - 1, dx1 - dx0, WALL + 1);
    rr(ctx, dx1 - 3, y0 - (dx1 - dx0), 6, dx1 - dx0, 2); ctx.fillStyle = woodCol(c); ctx.fill();
    const fl = drawTileFloor(ctx, c, { x: FX, y: FY, cols: COLS, rows: ROWS, tile: T, mark: MARK });
    // the rest of the floor steps back: only the marked square stays lit
    const mb = fl.markBox;
    ctx.save();
    ctx.beginPath(); ctx.rect(FX, FY, W, H); ctx.rect(mb.x + mb.w, mb.y, -mb.w, mb.h); ctx.clip('evenodd');
    ctx.fillStyle = alpha(c.bgDeep, 0.3); ctx.fillRect(FX, FY, W, H);
    ctx.restore();
    return fl;
  }

  _askBox(ctx, c, cx, cy, k) {
    if (k <= 0) return;
    const w = 190, h = 70, x = cx - w / 2, y = cy - h / 2;
    ctx.save();
    ctx.globalAlpha *= k;
    rr(ctx, x, y + 5, w, h, 16); ctx.fillStyle = darken(c.raised, 0.25); ctx.fill();
    rr(ctx, x, y, w, h, 16); ctx.fillStyle = c.raised; ctx.fill();
    ctx.setLineDash([10, 7]); ctx.lineWidth = 3; ctx.strokeStyle = c.accent;
    rr(ctx, x + 6, y + 6, w - 12, h - 12, 11); ctx.stroke();
    ctx.restore();
    txt(ctx, c, '? cm' + SQ, cx, cy + 2, { size: 40, alpha: k, col: c.label });
  }

  testState() {
    return { stage: this.stage, square: { edge: '1 m', edgeCm: '100 cm', area: '1 m' + SQ }, tilesInSquare: 16, ask: '? cm' + SQ, answerShown: false };
  }
}
