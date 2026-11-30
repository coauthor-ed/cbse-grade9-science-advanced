// TileFloorScene-reveal - blk-l04-s02 (explain, 3 beats). One hero: the marked 1 m square of
// the classroom floor, drawn large over its dimmed 25 cm tiles.
// b0: the square fills with 1 cm squares, row by row (100 rows of 100, about 2 s) while a
//     counter ticks to 10,000; at rest the grid is full, "10,000 cm2" big, and a lens shows
//     a few of the 1 cm squares at a readable size. The edges still read 1 m: same square.
// b1: the edge labels change one after the other, 1 m -> 100 cm (0.6 s each); one method
//     line under the square: 1 m2 = 1 m x 1 m = 100 cm x 100 cm = 10,000 cm2.
// b2: the square steps left; the small 2 in m2 glows; beside it a cube, 1 m3, three edges
//     100 cm, 1,000,000 cm3; one line: m2: 100 twice; m3: 100 three times.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, lighten, font, clamp01, rr, outBack, lerp, inOutSine } from 'simulations/base/kit/SimLook.js';
import { drawTileFloor } from '../shared/MeasureKit.js';

const S_FILL = 0, S_EDGE = 1, S_POWER = 2;
const SQ = '\u00b2', CU = '\u00b3', TIMES = '\u00d7';
const BIG = { x: 62, y: 58, s: 410 };     // b0, b1: the square, 60 per cent of the width
const SMALL = { x: 46, y: 132, s: 250 };  // b2: it steps left to make room for the cube
const FILL_AT = 0.2, FILL_DUR = 1.3;
const CUBE = { x: 392, y: 182, s: 170, dx: 70, dy: -58 };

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
function textW(ctx, c, text, size, display = true, weight = 600) {
  ctx.save(); ctx.font = font(c, weight, size, display); const w = ctx.measureText(text).width; ctx.restore();
  return w;
}

export class TileFloorSceneReveal extends SimScene {
  static BEAT_STEP_MAP = [S_FILL, S_EDGE, S_POWER].map((i) => [{ idx: i, dwellMs: null }]);
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'The marked 1 metre square of the classroom floor fills with 1 centimetre squares, 100 rows of 100, and a counter reaches 10,000 square centimetres. Then each edge label changes from 1 m to 100 cm: 1 m squared = 100 cm times 100 cm = 10,000 square centimetres. Then the small 2 in m squared glows and a 1 metre cube with edges of 100 centimetres holds 1,000,000 cubic centimetres.';
  static CONTROLS = [];

  busy() {
    if (this.stage === S_FILL) return this.age < FILL_AT + FILL_DUR + 1.0;
    return this.age < 2.0;
  }

  _rows() {
    if (this.stage !== S_FILL) return 100;
    return Math.round(100 * clamp01((this.age - FILL_AT) / FILL_DUR));
  }

  _box() {
    if (this.stage !== S_POWER) return BIG;
    const u = inOutSine(clamp01(this.age / 0.6));
    return { x: lerp(BIG.x, SMALL.x, u), y: lerp(BIG.y, SMALL.y, u), s: lerp(BIG.s, SMALL.s, u) };
  }

  draw(ctx, c) {
    const st = this.stage, age = this.age;
    const b = this._box();
    // the floor around the square: the same 25 cm tiles, stepped back
    const T = b.s / 4;
    drawTileFloor(ctx, c, { x: b.x - T * Math.ceil(b.x / T + 1), y: b.y - T * Math.ceil(b.y / T + 1), cols: 14, rows: 12, tile: T });
    ctx.fillStyle = alpha(c.bgDeep, 0.74); ctx.fillRect(0, 0, 680, 520);
    const rows = this._rows();
    this._drawSquare(ctx, c, b, rows, st === S_FILL ? 1 : 0.8);
    this._drawEdges(ctx, c, b, st, age);
    if (st === S_FILL) this._drawCount(ctx, c, b, rows, age);
    if (st === S_EDGE) this._drawMethod(ctx, c, age);
    if (st === S_POWER) this._drawPower(ctx, c, b, age);
  }

  // the square: a lit tile surface; filled rows carry the 1 cm grid (a stronger line every 10 cm)
  _drawSquare(ctx, c, b, rows, gridA) {
    const { x, y, s } = b, cell = s / 100;
    const base = mix(c.bgSurface, c.s2, 0.1);
    ctx.save();
    ctx.shadowColor = alpha(c.annot, 0.5); ctx.shadowBlur = 24;
    rr(ctx, x - 5, y - 5, s + 10, s + 10, 7); ctx.fillStyle = c.annot; ctx.fill();
    ctx.restore();
    ctx.fillStyle = base; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = alpha(darken(base, 0.08), 0.8); ctx.fillRect(x, y + s * 0.72, s, s * 0.28);
    if (rows > 0) {
      const h = rows * cell;
      const fillCol = mix(base, c.s1, 0.2);
      ctx.fillStyle = fillCol; ctx.fillRect(x, y, s, h);
      ctx.fillStyle = alpha(lighten(fillCol, 0.5), 0.45); ctx.fillRect(x, y, s, Math.min(h, s * 0.05));
      ctx.save();
      ctx.beginPath(); ctx.rect(x, y, s, h); ctx.clip();
      ctx.lineWidth = 1; ctx.strokeStyle = alpha(darken(c.s1, 0.3), 0.38 * gridA);
      ctx.beginPath();
      for (let i = 1; i < 100; i++) {
        if (i % 10 === 0) continue;
        const d = Math.round(i * cell) + 0.5;
        ctx.moveTo(x + d, y); ctx.lineTo(x + d, y + h);
        ctx.moveTo(x, y + d); ctx.lineTo(x + s, y + d);
      }
      ctx.stroke();
      ctx.lineWidth = 2; ctx.strokeStyle = alpha(darken(c.s1, 0.4), 0.75 * gridA);
      ctx.beginPath();
      for (let i = 10; i < 100; i += 10) {
        const d = i * cell;
        ctx.moveTo(x + d, y); ctx.lineTo(x + d, y + h);
        ctx.moveTo(x, y + d); ctx.lineTo(x + s, y + d);
      }
      ctx.stroke();
      ctx.restore();
      // the row being laid
      if (rows < 100) {
        ctx.fillStyle = alpha(c.gold, 0.85);
        ctx.fillRect(x, y + h - cell * 1.5, s, cell * 1.5);
      }
    }
    ctx.lineWidth = 4; ctx.strokeStyle = darken(c.annot, 0.2);
    ctx.strokeRect(x, y, s, s);
  }

  // edge labels: top and left. b0 "1 m"; b1 they change to "100 cm" one after the other
  _drawEdges(ctx, c, b, st, age) {
    const { x, y, s } = b;
    const size = st === S_POWER ? 28 : 34;
    const swap = (at) => (st === S_FILL ? 0 : st === S_POWER ? 1 : clamp01((age - at) / 0.6));
    const label = (u, cx, cy, rot) => {
      ctx.save();
      ctx.translate(cx, cy); if (rot) ctx.rotate(-Math.PI / 2);
      const lit = st === S_EDGE ? Math.sin(Math.PI * u) : 0;
      if (lit > 0.02) {
        const w = textW(ctx, c, '100 cm', size) + 26;
        rr(ctx, -w / 2, -size * 0.75, w, size * 1.5, size * 0.75); ctx.fillStyle = alpha(c.gold, 0.6 * lit); ctx.fill();
      }
      if (u < 1) txt(ctx, c, '1 m', 0, -u * 16, { size, alpha: 1 - u });
      if (u > 0) txt(ctx, c, '100 cm', 0, (1 - u) * 16, { size, alpha: u, col: st === S_EDGE ? darken(c.gold, 0.45) : c.label });
      ctx.restore();
    };
    label(swap(0.2), x + s / 2, y - 30, false);
    label(swap(0.9), x - 32, y + s / 2, true);
  }

  // b0: the counter and the lens
  _drawCount(ctx, c, b, rows, age) {
    const cx = 580;
    txt(ctx, c, '1 cm squares', cx, 92, { size: 24, display: false, weight: 700, col: c.labelMuted });
    const n = rows * 100;
    const done = rows >= 100;
    const pop = done ? outBack(clamp01((age - FILL_AT - FILL_DUR) / 0.45)) : 0;
    txt(ctx, c, n.toLocaleString('en-US'), cx, 150, { size: 50 + 6 * pop, col: done ? c.label : c.labelMuted });
    txt(ctx, c, 'cm' + SQ, cx, 200, { size: 36 });
    // the lens: a corner of the grid, 1 cm squares drawn big enough to see
    const k = clamp01((age - FILL_AT - FILL_DUR - 0.2) / 0.5);
    if (k <= 0) return;
    const lx = 580, ly = 340, r = 74, cell = 24;
    const px = b.x + b.s, py = b.y + b.s, pw = (b.s / 100) * 6;
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.strokeStyle = alpha(c.label, 0.5); ctx.lineWidth = 2;
    ctx.strokeRect(px - pw, py - pw, pw, pw);
    ctx.beginPath(); ctx.moveTo(px, py - pw); ctx.lineTo(lx - r * 0.8, ly - r * 0.6); ctx.moveTo(px, py); ctx.lineTo(lx - r * 0.7, ly + r * 0.7); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(lx, ly, r, 0, Math.PI * 2); ctx.clip();
    const fillCol = mix(mix(c.bgSurface, c.s2, 0.1), c.s1, 0.2);
    ctx.fillStyle = fillCol; ctx.fillRect(lx - r, ly - r, 2 * r, 2 * r);
    ctx.strokeStyle = alpha(darken(c.s1, 0.3), 0.7); ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = -4; i <= 4; i++) {
      ctx.moveTo(lx + i * cell, ly - r); ctx.lineTo(lx + i * cell, ly + r);
      ctx.moveTo(lx - r, ly + i * cell); ctx.lineTo(lx + r, ly + i * cell);
    }
    ctx.stroke();
    ctx.fillStyle = alpha(c.gold, 0.75); ctx.fillRect(lx, ly - cell, cell, cell);
    ctx.restore();
    ctx.lineWidth = 7; ctx.strokeStyle = darken(c.stroke, 0.1);
    ctx.beginPath(); ctx.arc(lx, ly, r, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.strokeStyle = alpha(lighten(c.stroke, 0.6), 0.8);
    ctx.beginPath(); ctx.arc(lx, ly, r - 5, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke();
    ctx.restore();
    txt(ctx, c, '1 cm', lx, ly + r + 26, { size: 28, alpha: k });
  }

  // b1: one method line, then the same area under two names
  _drawMethod(ctx, c, age) {
    const k = clamp01((age - 1.5) / 0.45);
    const line = '1 m' + SQ + ' = 1 m ' + TIMES + ' 1 m = 100 cm ' + TIMES + ' 100 cm = 10,000 cm' + SQ;
    let size = 28;
    while (size > 24 && textW(ctx, c, line, size, false, 800) > 660) size -= 1;
    ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 12);
    const w = Math.min(670, textW(ctx, c, line, size, false, 800) + 24);
    rr(ctx, 340 - w / 2, 478, w, 40, 12); ctx.fillStyle = darken(c.raised, 0.2); ctx.fill();
    rr(ctx, 340 - w / 2, 474, w, 40, 12); ctx.fillStyle = c.raised; ctx.fill();
    txt(ctx, c, line, 340, 495, { size, display: false, weight: 800 });
    ctx.restore();
    const k2 = clamp01((age - 1.9) / 0.4);
    txt(ctx, c, '1 m' + SQ, 580, 170, { size: 44, alpha: k2 });
    txt(ctx, c, '=', 580, 222, { size: 40, alpha: k2, col: c.labelMuted });
    txt(ctx, c, '10,000', 580, 276, { size: 44, alpha: k2 });
    txt(ctx, c, 'cm' + SQ, 580, 322, { size: 34, alpha: k2 });
  }

  // a unit with a glowing power: "1 m" then a big raised digit
  _power(ctx, c, base, p, x, y, k) {
    const size = 44, ps = 34;
    const wb = textW(ctx, c, base, size), wp = textW(ctx, c, p, ps);
    const x0 = x - (wb + wp + 2) / 2;
    txt(ctx, c, base, x0, y, { size, align: 'left' });
    const px = x0 + wb + 2 + wp / 2, py = y - 16;
    ctx.save();
    ctx.beginPath(); ctx.arc(px, py, 24, 0, Math.PI * 2);
    ctx.fillStyle = alpha(c.gold, 0.35 * k); ctx.shadowColor = alpha(c.gold, 0.9 * k); ctx.shadowBlur = 20 * k; ctx.fill();
    ctx.restore();
    txt(ctx, c, p, px, py, { size: ps, col: c.label });
  }

  _drawPower(ctx, c, b, age) {
    const k = clamp01((age - 0.4) / 0.4);
    // the square: 1 m2, the 2 glowing, 100 used twice
    txt(ctx, c, '10,000 cm' + SQ, b.x + b.s / 2, b.y + b.s + 40, { size: 32, alpha: k });
    this._power(ctx, c, '1 m', '2', SMALL.x + SMALL.s / 2, 50, k);
    // the cube: 1 m3, three edges of 100 cm
    const u = outBack(clamp01((age - 0.5) / 0.6));
    if (u > 0) {
      ctx.save();
      ctx.globalAlpha *= clamp01(u * 2);
      const cx = CUBE.x + CUBE.s / 2, cy = CUBE.y + CUBE.s / 2;
      ctx.translate(cx, cy); ctx.scale(u, u); ctx.translate(-cx, -cy);
      this._drawCube(ctx, c);
      ctx.restore();
    }
    const k2 = clamp01((age - 1.0) / 0.4);
    const { x, y, s, dx, dy } = CUBE;
    txt(ctx, c, '100 cm', x + s / 2, y + s + 26, { size: 28, alpha: k2 });
    ctx.save(); ctx.globalAlpha *= k2;
    ctx.translate(x - 24, y + s / 2); ctx.rotate(-Math.PI / 2); txt(ctx, c, '100 cm', 0, 0, { size: 28 });
    ctx.restore();
    ctx.save(); ctx.globalAlpha *= k2;
    ctx.translate(x + s + dx / 2 + 26, y + s + dy / 2 + 4); ctx.rotate(Math.atan2(dy, dx)); txt(ctx, c, '100 cm', 0, 0, { size: 26 });
    ctx.restore();
    this._power(ctx, c, '1 m', '3', x + (s + dx) / 2, 50, k2);
    txt(ctx, c, '1,000,000 cm' + CU, x + (s + dx) / 2 - 10, y + s + 72, { size: 32, alpha: k2 });
    const k3 = clamp01((age - 1.4) / 0.4);
    txt(ctx, c, 'm' + SQ + ': 100 twice;  m' + CU + ': 100 three times', 340, 494, { size: 28, display: false, weight: 800, alpha: k3 });
  }

  // a 1 m cube in oblique view: front face, top face, right face; a stronger line every 10 cm
  _drawCube(ctx, c) {
    const { x, y, s, dx, dy } = CUBE;
    const base = mix(mix(c.bgSurface, c.s2, 0.1), c.s4, 0.22);
    const faces = [
      { pts: [[x, y], [x + s, y], [x + s + dx, y + dy], [x + dx, y + dy]], col: lighten(base, 0.25) },
      { pts: [[x + s, y], [x + s + dx, y + dy], [x + s + dx, y + s + dy], [x + s, y + s]], col: darken(base, 0.18) },
      { pts: [[x, y], [x + s, y], [x + s, y + s], [x, y + s]], col: base },
    ];
    const lineCol = alpha(darken(c.s4, 0.35), 0.5);
    for (const f of faces) {
      ctx.beginPath(); f.pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath();
      ctx.fillStyle = f.col; ctx.fill();
      // grid every 10 cm on the face (bilinear in its four corners)
      const [p0, p1, , p3] = f.pts;
      ctx.save(); ctx.clip();
      ctx.strokeStyle = lineCol; ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 1; i < 10; i++) {
        const t = i / 10;
        const ax = p0[0] + (p1[0] - p0[0]) * t, ay = p0[1] + (p1[1] - p0[1]) * t;
        ctx.moveTo(ax, ay); ctx.lineTo(ax + (p3[0] - p0[0]), ay + (p3[1] - p0[1]));
        const bx = p0[0] + (p3[0] - p0[0]) * t, by = p0[1] + (p3[1] - p0[1]) * t;
        ctx.moveTo(bx, by); ctx.lineTo(bx + (p1[0] - p0[0]), by + (p1[1] - p0[1]));
      }
      ctx.stroke();
      ctx.restore();
      ctx.beginPath(); f.pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath();
      ctx.strokeStyle = darken(c.s4, 0.35); ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    }
  }

  testState() {
    const st = this.stage;
    return {
      stage: st,
      rows: this._rows(),
      count: this._rows() * 100,
      edges: st === S_FILL ? ['1 m', '1 m'] : ['100 cm', '100 cm'],
      method: st === S_EDGE,
      cube: st === S_POWER ? '1,000,000 cm' + CU : null,
    };
  }
}
