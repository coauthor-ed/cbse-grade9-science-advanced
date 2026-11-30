// TileFloorScene - blk-l03-s05 (3 beats). One classroom floor seen from above, three units.
// b0: the bare floor, 3 m by 4 m, chalked into twelve metre squares; "12 m2" in the middle;
//     two paper tags at the side: "Rs 250 per m2" and the cost "Rs 3000" (12 x 250).
// b1: 25 cm tiles fill the floor row by row (12 rows of 16); the left column and the bottom
//     row light up with their counts, 12 along 3 m and 16 along 4 m; one sample tile
//     beside the room reads 25 cm by 25 cm. The price tag stays, dimmed.
// b2: the floor dims; the m2 from the tag flies to the middle and splits into two metre
//     blocks, m x m; under it the course unit rack (shared/UnitRack.js): seven base units,
//     the metre slot lit, and no m2 slot.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, lighten, inkOn, font, clamp01, rr, ellipse, outBack, lerp, pill } from 'simulations/base/kit/SimLook.js';
import { drawTileFloor, woodCol, chalkCol } from '../shared/MeasureKit.js';
import { drawRack, drawUnitBlock, RACK_W, RACK_H, SI_UNITS } from '../shared/UnitRack.js';

const S_AREA = 0, S_TILES = 1, S_RACK = 2;
const T = 22, COLS = 16, ROWS = 12, MPX = T * 4;        // 25 cm tile = 22 px, 1 m = 88 px
const FX = 120, FY = 100, FW = COLS * T, FH = ROWS * T;  // floor 4 m across, 3 m down
const WALL = 14;
const DOOR = { x0: FX + FW - 58, x1: FX + FW - 8 };
const TAGX = 512, TAGW = 156;
const RUPEE = '\u20b9', SQ = '\u00b2', TIMES = '\u00d7';
const RACK_S = 0.62, RACK_X = (680 - RACK_W * RACK_S) / 2, RACK_Y = 306;
const ROW_DT = 0.14, ROW_DUR = 0.32, COUNT_AT = 2.0;

const boardCol = (c) => darken(mix(c.s3, c.stroke, 0.55), 0.74);

function txt(ctx, c, text, x, y, o = {}) {
  ctx.save();
  ctx.globalAlpha *= o.alpha ?? 1;
  ctx.font = font(c, o.weight ?? 700, o.size ?? 26, o.display ?? false);
  ctx.fillStyle = o.col ?? c.label;
  ctx.textAlign = o.align ?? 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
  ctx.restore();
}

export class TileFloorScene extends SimScene {
  static BEAT_STEP_MAP = [S_AREA, S_TILES, S_RACK].map((i) => [{ idx: i, dwellMs: null }]);
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A classroom floor seen from above, 3 metres by 4 metres, area 12 square metres, tiling at 250 rupees per square metre costs 3000 rupees. Then 25 centimetre tiles fill it, 12 along 3 metres and 16 along 4 metres. Then the m squared splits into metre times metre beside the unit rack of seven base units, which has no m squared slot.';
  static CONTROLS = [];

  busy() { return this.age < (this.stage === S_TILES ? 2.8 : this.stage === S_RACK ? 2.4 : 1.2); }

  draw(ctx, c) {
    const st = this.stage, age = this.age;
    this._drawSurround(ctx, c);
    this._drawRoom(ctx, c);
    if (st === S_AREA) this._drawBare(ctx, c, 1);
    else this._drawTiles(ctx, c, st === S_TILES ? age : 99);
    if (st === S_AREA) this._drawChalkSquares(ctx, c);
    this._drawDoor(ctx, c);
    if (st === S_RACK) {
      ctx.fillStyle = alpha(c.bgDeep, 0.72 * clamp01(age / 0.4));
      ctx.fillRect(0, 0, 680, 520);
      this._drawSplit(ctx, c, age);
      return;
    }
    this._drawDims(ctx, c, st, age);
    this._drawTags(ctx, c, st === S_AREA ? age : 99, st === S_AREA ? 1 : 0.4);
    if (st === S_AREA) {
      const u = outBack(clamp01((age - 0.3) / 0.5));
      if (u > 0) pill(ctx, c, '12 m' + SQ, FX + FW / 2, FY + FH / 2, { size: 44, display: true, bg: c.raised, ink: c.label, scale: u });
    }
    if (st === S_TILES) this._drawSample(ctx, c, age);
  }

  // the school floor outside the room: calm, darker, a soft vignette toward the corners
  _drawSurround(ctx, c) {
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.35);
    ctx.fillRect(0, 0, 680, 520);
    ctx.fillStyle = alpha(lighten(c.bgSurface, 0.2), 0.25);
    ellipse(ctx, 220, 140, 300, 180, 0); ctx.fill();
  }

  // walls in plan: a thick painted band, the inner face darker; the blackboard along the top wall
  _drawRoom(ctx, c) {
    const paint = mix(c.bgSurface, c.s2, 0.16);
    const x0 = FX - WALL, y0 = FY - WALL, w = FW + 2 * WALL, h = FH + 2 * WALL;
    rr(ctx, x0 + 4, y0 + 7, w, h, 6); ctx.fillStyle = alpha(c.bgDeep, 0.5); ctx.fill();
    rr(ctx, x0, y0, w, h, 6); ctx.fillStyle = paint; ctx.fill();
    ctx.fillStyle = alpha(lighten(paint, 0.5), 0.8);
    ctx.fillRect(x0 + 6, y0 + 3, w - 12, 4);
    rr(ctx, x0, y0, w, h, 6); ctx.strokeStyle = darken(paint, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = darken(paint, 0.3);
    ctx.fillRect(FX - 3, FY - 3, FW + 6, FH + 6);
    // blackboard on the top wall, seen from above: a dark board on a wooden frame
    const bx = FX + 60, bw = FW - 150;
    ctx.fillStyle = darken(woodCol(c), 0.1); ctx.fillRect(bx - 6, FY - 9, bw + 12, 12);
    ctx.fillStyle = boardCol(c); ctx.fillRect(bx, FY - 7, bw, 8);
    ctx.fillStyle = alpha(chalkCol(c), 0.5); ctx.fillRect(bx + 20, FY + 1, 26, 3);
  }

  // b0: bare stone floor, with a cushion shade and a few fixed specks (not one flat fill)
  _drawBare(ctx, c, a) {
    const base = mix(c.bgSurface, c.labelMuted, 0.14);
    ctx.save(); ctx.globalAlpha *= a;
    ctx.fillStyle = base; ctx.fillRect(FX, FY, FW, FH);
    ctx.fillStyle = alpha(darken(base, 0.12), 0.7); ctx.fillRect(FX, FY + FH * 0.7, FW, FH * 0.3);
    ctx.fillStyle = alpha(lighten(base, 0.5), 0.45);
    ctx.beginPath(); ctx.moveTo(FX, FY); ctx.lineTo(FX + FW * 0.4, FY); ctx.lineTo(FX, FY + FH * 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = alpha(darken(base, 0.3), 0.35);
    for (let i = 0; i < 46; i++) {
      const u = ((i * 73) % 97) / 97, v = ((i * 41) % 89) / 89;
      ctx.fillRect(FX + 6 + u * (FW - 12), FY + 6 + v * (FH - 12), 2.5, 2.5);
    }
    ctx.restore();
  }

  // b0: the twelve metre squares in chalk (dashed lines every 1 m)
  _drawChalkSquares(ctx, c) {
    const k = clamp01(this.age / 0.5);
    ctx.save();
    ctx.strokeStyle = alpha(mix(c.labelMuted, c.label, 0.4), 0.55 * k);
    ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 1; i < 4; i++) { ctx.moveTo(FX + i * MPX, FY + 4); ctx.lineTo(FX + i * MPX, FY + FH - 4); }
    for (let j = 1; j < 3; j++) { ctx.moveTo(FX + 4, FY + j * MPX); ctx.lineTo(FX + FW - 4, FY + j * MPX); }
    ctx.stroke();
    ctx.restore();
  }

  // b1: the tiles arrive row by row from the blackboard wall
  _drawTiles(ctx, c, age) {
    this._drawBare(ctx, c, 1);
    const done = clamp01((age - (ROWS - 1) * ROW_DT - 0.2) / ROW_DUR) >= 1;
    if (done) {
      drawTileFloor(ctx, c, { x: FX, y: FY, cols: COLS, rows: ROWS, tile: T });
    } else {
      for (let r = 0; r < ROWS; r++) {
        const p = clamp01((age - 0.2 - r * ROW_DT) / ROW_DUR);
        if (p <= 0) continue;
        ctx.save();
        ctx.beginPath(); ctx.rect(FX - 2, FY + r * T - (r === 0 ? 2 : 0), FW + 4, T + (r === 0 ? 2 : 0)); ctx.clip();
        ctx.globalAlpha *= p;
        ctx.translate(0, (1 - p) * -8);
        drawTileFloor(ctx, c, { x: FX, y: FY, cols: COLS, rows: ROWS, tile: T });
        ctx.restore();
      }
    }
    if (this.stage !== S_TILES) return;
    // the counted column and row light up once the floor is full
    const k = clamp01((age - COUNT_AT) / 0.4);
    if (k <= 0) return;
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.fillStyle = alpha(c.s3, 0.42); ctx.fillRect(FX, FY, T, FH);
    ctx.fillStyle = alpha(c.s1, 0.42); ctx.fillRect(FX, FY + FH - T, FW, T);
    ctx.lineWidth = 3;
    ctx.strokeStyle = darken(c.s3, 0.2); ctx.strokeRect(FX + 1.5, FY + 1.5, T - 3, FH - 3);
    ctx.strokeStyle = darken(c.s1, 0.2); ctx.strokeRect(FX + 1.5, FY + FH - T + 1.5, FW - 3, T - 3);
    ctx.restore();
  }

  _drawDoor(ctx, c) {
    // a gap in the top wall right of the blackboard; the leaf swings out into the corridor
    const y = FY - WALL - 1, w = DOOR.x1 - DOOR.x0;
    ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.35);
    ctx.fillRect(DOOR.x0, y, w, WALL + 1);
    ctx.save();
    ctx.strokeStyle = alpha(c.labelMuted, 0.7); ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(DOOR.x1, y, w, Math.PI, Math.PI * 1.5); ctx.stroke();
    ctx.restore();
    const wood = woodCol(c);
    rr(ctx, DOOR.x1 - 4, y - w, 8, w, 3); ctx.fillStyle = wood; ctx.fill();
    ctx.strokeStyle = darken(wood, 0.4); ctx.lineWidth = 2; ctx.stroke();
  }

  _dimLine(ctx, c, x0, y0, x1, y1, col) {
    ctx.save();
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
    const vert = x0 === x1;
    for (const [px, py] of [[x0, y0], [x1, y1]]) {
      if (vert) { ctx.moveTo(px - 9, py); ctx.lineTo(px + 9, py); } else { ctx.moveTo(px, py - 9); ctx.lineTo(px, py + 9); }
    }
    ctx.stroke();
    ctx.restore();
  }

  _drawDims(ctx, c, st, age) {
    const metreA = st === S_AREA ? 1 : 0.6;
    const ink = c.label;
    // 3 m down the left, 4 m along the bottom
    this._dimLine(ctx, c, 94, FY, 94, FY + FH, alpha(st === S_TILES ? c.s3 : ink, 0.8));
    this._dimLine(ctx, c, FX, FY + FH + 30, FX + FW, FY + FH + 30, alpha(st === S_TILES ? c.s1 : ink, 0.8));
    const big = st === S_AREA ? 40 : 32;
    txt(ctx, c, '3 m', 82, st === S_AREA ? FY + FH / 2 : FY + FH / 2 - 44, { size: big, display: true, align: 'right', alpha: metreA });
    txt(ctx, c, '4 m', FX + FW / 2, FY + FH + 62, { size: big, display: true, alpha: metreA });
    if (st !== S_TILES) return;
    const k = clamp01((age - COUNT_AT - 0.2) / 0.4), u = outBack(k);
    if (k <= 0) return;
    ctx.save();
    ctx.globalAlpha *= k;
    txt(ctx, c, '12', 82, FY + FH / 2 + 4, { size: 44 * (0.6 + 0.4 * u), display: true, align: 'right', col: darken(c.s3, 0.25) });
    txt(ctx, c, 'tiles', 82, FY + FH / 2 + 42, { size: 26, align: 'right', col: c.label });
    txt(ctx, c, '16 tiles', FX + FW / 2, FY + FH + 104, { size: 36 * (0.6 + 0.4 * u), display: true, col: darken(c.s1, 0.25) });
    ctx.restore();
  }

  // a paper price tag on a string; lines: [{ text, size, display, col }]
  _tag(ctx, c, y, h, lines, a, lift) {
    const x = TAGX, w = TAGW, paper = mix(c.bgSurface, c.gold, 0.18);
    ctx.save();
    ctx.globalAlpha *= a;
    ctx.translate(0, lift);
    ctx.strokeStyle = darken(woodCol(c), 0.2); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x + w / 2, y - 18); ctx.quadraticCurveTo(x + w / 2 - 14, y - 6, x + w / 2, y + 14); ctx.stroke();
    rr(ctx, x + 3, y + 5, w, h, 12); ctx.fillStyle = alpha(c.bgDeep, 0.45); ctx.fill();
    rr(ctx, x, y, w, h, 12); ctx.fillStyle = paper; ctx.fill();
    ctx.save(); rr(ctx, x, y, w, h, 12); ctx.clip();
    ctx.fillStyle = darken(paper, 0.07); ctx.fillRect(x, y + h * 0.72, w, h);
    ctx.fillStyle = alpha(lighten(paper, 0.6), 0.8); ctx.fillRect(x + 10, y + 4, w - 20, 4);
    ctx.restore();
    rr(ctx, x, y, w, h, 12); ctx.strokeStyle = darken(paper, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(x + w / 2, y + 14, 5, 0, Math.PI * 2); ctx.fillStyle = mix(c.bgDeep, c.bgSurface, 0.35); ctx.fill();
    ctx.strokeStyle = darken(paper, 0.4); ctx.lineWidth = 2; ctx.stroke();
    let yy = y + 26;
    for (const l of lines) {
      yy += l.size * 0.62;
      txt(ctx, c, l.text, x + w / 2, yy, { size: l.size, display: l.display, col: l.col ?? c.label, weight: l.display ? 600 : 700 });
      yy += l.size * 0.62;
    }
    ctx.restore();
  }

  _drawTags(ctx, c, age, a) {
    const k1 = outBack(clamp01((age - 0.5) / 0.5)), k2 = outBack(clamp01((age - 0.9) / 0.5));
    this._tag(ctx, c, 104, 140, [
      { text: 'tiling', size: 24, col: c.labelMuted },
      { text: RUPEE + ' 250', size: 42, display: true },
      { text: 'per m' + SQ, size: 30 },
    ], a * clamp01(k1 * 2), (1 - k1) * -30);
    this._tag(ctx, c, 272, 132, [
      { text: '12 ' + TIMES + ' 250', size: 24, col: c.labelMuted },
      { text: RUPEE + ' 3000', size: 44, display: true },
      { text: 'cost', size: 24, col: c.labelMuted },
    ], (this.stage === S_AREA ? a : 0) * clamp01(k2 * 2), (1 - k2) * -30);
  }

  // b1: one tile from the box, drawn big, its two edges labelled
  _drawSample(ctx, c, age) {
    const u = outBack(clamp01((age - 0.3) / 0.5));
    if (u <= 0) return;
    const s = 108, x = 552, y = 366;
    ctx.save();
    ctx.globalAlpha *= clamp01(u * 2);
    ctx.translate(x + s / 2, y + s / 2); ctx.scale(u, u); ctx.translate(-(x + s / 2), -(y + s / 2));
    // two more tiles under it: a small stack
    drawTileFloor(ctx, c, { x: x + 8, y: y + 8, cols: 1, rows: 1, tile: s });
    drawTileFloor(ctx, c, { x: x + 4, y: y + 4, cols: 1, rows: 1, tile: s });
    drawTileFloor(ctx, c, { x, y, cols: 1, rows: 1, tile: s });
    rr(ctx, x - 2, y - 2, s + 4, s + 4, 4); ctx.strokeStyle = c.gold; ctx.lineWidth = 3.5; ctx.stroke();
    txt(ctx, c, '25 cm', x + s / 2, y - 22, { size: 26, display: true });
    ctx.translate(x - 22, y + s / 2); ctx.rotate(-Math.PI / 2);
    txt(ctx, c, '25 cm', 0, 0, { size: 26, display: true });
    ctx.restore();
  }

  // b2: m2 = m x m beside the rack
  _drawSplit(ctx, c, age) {
    const y = 170;
    const fly = clamp01(age / 0.6), e = outBack(fly);
    const sx = lerp(TAGX + TAGW / 2, 200, e), sy = lerp(206, y, e);
    // the m2 card: not a rack block, so a dashed outline on a plain card
    const cw = 110, ch = 76;
    rr(ctx, sx - cw / 2, sy - ch / 2 + 5, cw, ch, 14); ctx.fillStyle = darken(c.raised, 0.25); ctx.fill();
    rr(ctx, sx - cw / 2, sy - ch / 2, cw, ch, 14); ctx.fillStyle = c.raised; ctx.fill();
    ctx.save(); ctx.setLineDash([9, 6]); ctx.lineWidth = 3; ctx.strokeStyle = c.labelMuted;
    rr(ctx, sx - cw / 2 + 5, sy - ch / 2 + 5, cw - 10, ch - 10, 10); ctx.stroke(); ctx.restore();
    txt(ctx, c, 'm' + SQ, sx, sy + 2, { size: 50, display: true, weight: 600 });
    const sp = clamp01((age - 0.7) / 0.6), es = outBack(sp);
    if (sp > 0) {
      txt(ctx, c, '=', 290, y, { size: 50, display: true, alpha: clamp01(sp * 3) });
      for (const [tx, d] of [[380, 0], [540, 0.12]]) {
        const p = outBack(clamp01((age - 0.7 - d) / 0.55));
        drawUnitBlock(ctx, c, 'm', lerp(sx, tx, p), y, { col: c.s1, w: 92, h: 76, size: 48, a: clamp01(p * 4), glow: clamp01((age - 1.9) / 0.4) * 0.6 });
      }
      txt(ctx, c, TIMES, 460, y + 2, { size: 50, display: true, alpha: clamp01((age - 1.1) / 0.3) });
    }
    // the rack: seven base units, all present; the metre slot lit
    const ra = clamp01((age - 1.2) / 0.5);
    if (ra <= 0) return;
    ctx.save();
    ctx.globalAlpha *= ra;
    ctx.translate(0, (1 - outBack(ra)) * 30);
    const slots = SI_UNITS.map((u, i) => ({ unit: u, named: false, lit: i === 0 ? 1 : 0, dim: i === 0 ? 0 : 0.35, glow: i === 0 ? clamp01((age - 1.7) / 0.4) : 0 }));
    const sl = drawRack(ctx, c, { x: RACK_X, y: RACK_Y, s: RACK_S, slots, plateText: 0 });
    ctx.restore();
    pill(ctx, c, '7 base units', RACK_X + RACK_W * RACK_S, RACK_Y - 18, { align: 'right', size: 24, bg: c.raised, ink: c.label, alpha: ra });
    // two arrows from the metre slot up to the two blocks
    const ka = clamp01((age - 1.8) / 0.5);
    if (ka <= 0) return;
    const m = sl[0];
    ctx.save();
    ctx.globalAlpha *= ka;
    ctx.strokeStyle = c.gold; ctx.fillStyle = c.gold; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const tx of [380, 540]) {
      const x0 = m.bx + 30, y0 = m.by - 20, x1 = tx - 30, y1 = y + 46;
      const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) + 20;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke();
      const ang = Math.atan2(y1 - cy, x1 - cx);
      ctx.beginPath(); ctx.moveTo(x1, y1);
      ctx.lineTo(x1 - 14 * Math.cos(ang - 0.45), y1 - 14 * Math.sin(ang - 0.45));
      ctx.lineTo(x1 - 14 * Math.cos(ang + 0.45), y1 - 14 * Math.sin(ang + 0.45));
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    void RACK_H; void inkOn;
  }

  testState() {
    const st = this.stage;
    return {
      stage: st,
      floor: { across: '4 m', down: '3 m', area: '12 m' + SQ },
      tiles: st >= S_TILES ? { along3m: 12, along4m: 16, size: '25 cm' } : null,
      price: st <= S_TILES ? { perM2: 250, cost: 3000 } : null,
      split: st === S_RACK ? ['m', 'm'] : null,
      rack: st === S_RACK ? SI_UNITS.slice() : null,
    };
  }
}
