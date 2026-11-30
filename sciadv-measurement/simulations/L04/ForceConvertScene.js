// ForceConvertScene - blk-l04-s03 (example, 3 beats). REBUILT 2026-11-12 (wave 2, agent H) as a
// canvas SimScene. The substitution is the hero: one big equation line built from unit blocks
// (the unit-rack look) on a classroom wall. Each beat copies the last line down and swaps one
// group with a lift-and-drop (the factor chip it comes from sits below); earlier lines stay,
// dimmed, above (at most 3). b0 swap the kilogram, b1 swap the metre, 10^5 g cm/s^2 = 1 dyne,
// b2 250 N in dyne beside a drawn push on a crate that never changes (the force is the same).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, darken, lighten, mix, inkOn, font, clamp01, rr } from 'simulations/base/kit/SimLook.js';
import { spring } from 'simulations/base/kit/SimAnim.js';
import { drawFigure, figureFor } from 'simulations/base/kit/SimFigure.js';
import { drawUnitBlock } from '../shared/UnitRack.js';
import { drawClassroom, woodCol, toneCol } from '../shared/MeasureKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const X = '\u00d7', SQ = '\u00b2', P5 = '10\u2075', P7 = '10\u2077';
const U = (u, tone) => ({ u, tone });
const KG = U('kg', 2), G = U('g', 2), M = U('m', 1), CM = U('cm', 1), S2 = U('s' + SQ, 3), DY = U('dyne', 5);

// a line: { items, swap: [from, to) index range of the group that drops in, old: the group it replaces }
const LINE = {
  start: { items: ['1 N =', '1', KG, M, '/', S2] },
  gram: { items: ['1 N =', '1000', G, X, '1', M, '/', S2], swap: [1, 5], old: ['1', KG] },
  cm: { items: ['1 N =', '1000', G, X, '100', CM, '/', S2], swap: [4, 6], old: ['1', M] },
  prod: { items: ['=', P5, G, CM, '/', S2] },
  nDyne: { items: ['1 N =', P5, DY] },
  f250: { items: ['250 N =', '250 ' + X + ' ' + P5, DY] },
  f250b: { items: ['= 2.5 ' + X + ' ' + P7, DY] },
};
// per beat: the lines top to bottom, the one that swaps in, the factor chip, the timings
const BEATS = [
  { lines: ['start', 'gram'], swapLine: 1, chip: ['1 kg =', '1000 g', 2] },
  { lines: ['gram', 'cm', 'prod'], swapLine: 1, chip: ['1 m =', '100 cm', 1], dyne: true },
  { lines: ['nDyne', 'f250', 'f250b'], push: true },
];
const ROW_Y = [62, 158, 254];
const SIZE = 38, BH = 58, GAP = 10, MAXW = 636;
const T = { copy: 0.2, lift: 0.4, drop: 0.7, prod: 1.3, tag: 1.8, result: 2.1 };
const ease = (u) => { const k = clamp01(u); return k * k * (3 - 2 * k); };

export class ForceConvertScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'From newton to dyne, built from unit blocks. Beat 1: 1 N = 1 kg m/s squared; the kg block lifts out and 1000 g drops in: 1 N = 1000 g x 1 m/s squared. Beat 2: the m block becomes 100 cm: 1 N = 1000 g x 100 cm/s squared = 10 to the 5 g cm/s squared; 1 g cm/s squared = 1 dyne, so 1 N = 10 to the 5 dyne. Beat 3: a worker pushes a crate with 250 N; 250 N = 250 x 10 to the 5 dyne = 2.5 x 10 to the 7 dyne. The push does not change.';
  static CONTROLS = [];

  constructor(container, config) {
    super(container, config);
    this._t0 = 0;
  }

  enter() { this._t0 = 0; }

  update() {}

  busy() {
    const end = this.stage === 1 ? 2.8 : this.stage === 2 ? 2.2 : 1.8;
    return this.age - this._t0 < end;
  }

  pointerDown() {
    // a tap anywhere replays this beat's swap
    if (!this.busy()) { this._t0 = this.age; this.animateFor(3800); }
  }

  _beat() { return BEATS[Math.max(0, Math.min(2, this.stage))]; }

  // ---------- layout of one line of text and unit blocks ----------
  _layout(ctx, c, items, size) {
    const out = [];
    let w = 0;
    items.forEach((it, i) => {
      ctx.font = font(c, 700, size, true);
      const isB = typeof it !== 'string';
      const tw = ctx.measureText(isB ? it.u : it).width;
      const iw = isB ? tw + size * 0.8 : tw;
      out.push({ it, w: iw, x: w, isB });
      w += iw + (i < items.length - 1 ? (isB && typeof items[i + 1] !== 'string' ? 6 : GAP) : 0);
    });
    return { parts: out, w };
  }

  _drawItem(ctx, c, part, x, y, size, k, ink) {
    const { it, w } = part;
    if (part.isB) {
      drawUnitBlock(ctx, c, '', x + w / 2, y, { w, h: BH * size / SIZE, col: toneCol(c, it.tone), a: k });
      ctx.save(); ctx.globalAlpha *= k;
      ctx.font = font(c, 700, size, true); ctx.fillStyle = inkOn(c, toneCol(c, it.tone));
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.u, x + w / 2, y + 2);
      ctx.restore();
    } else {
      ctx.save(); ctx.globalAlpha *= k;
      ctx.font = font(c, 700, size, true); ctx.fillStyle = ink;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(it, x, y + 2);
      ctx.restore();
    }
  }

  // draws a line centred at y; opt.swap animates the swap group (lift old, drop new from (fx, fy))
  _drawLine(ctx, c, key, y, a, o = {}) {
    const L = LINE[key];
    const size = o.size ?? SIZE;
    const lay = this._layout(ctx, c, L.items, size);
    const s = Math.min(1, MAXW / lay.w);
    const sz = Math.round(size * s);
    const lay2 = s < 1 ? this._layout(ctx, c, L.items, sz) : lay;
    const x0 = 340 - lay2.w / 2;
    const ink = c.label;
    if (o.box) {
      const bx = x0 - 22, bw = lay2.w + 44, bh = BH * sz / SIZE + 30;
      ctx.save(); ctx.globalAlpha *= a;
      ctx.shadowColor = alpha(c.gold, 0.7); ctx.shadowBlur = 20;
      rr(ctx, bx, y - bh / 2 + 5, bw, bh, 20); ctx.fillStyle = darken(c.gold, 0.25); ctx.fill();
      ctx.shadowBlur = 0;
      rr(ctx, bx, y - bh / 2, bw, bh, 20); ctx.fillStyle = mix(c.bgSurface, c.gold, 0.22); ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = darken(c.gold, 0.2); ctx.stroke();
      ctx.restore();
    }
    const sw = o.swap && L.swap;
    lay2.parts.forEach((pt, i) => {
      const inSwap = sw && i >= L.swap[0] && i < L.swap[1];
      if (!inSwap) { this._drawItem(ctx, c, pt, x0 + pt.x, y, sz, a, ink); return; }
      const d = o.drop;               // 0..1 drop progress (spring)
      if (d <= 0) return;
      const dy = (1 - d) * (o.fy - y), dx = (1 - d) * (o.fx - (x0 + pt.x));
      this._drawItem(ctx, c, pt, x0 + pt.x + dx, y + dy, sz, a * clamp01(d * 3), ink);
    });
    if (sw && o.lift < 1) {
      // the old group, where the new one lands, lifting out and fading
      const first = lay2.parts[L.swap[0]];
      const olay = this._layout(ctx, c, L.old, sz);
      olay.parts.forEach((pt) => this._drawItem(ctx, c, pt, x0 + first.x + pt.x, y - 46 * ease(o.lift), sz, a * (1 - ease(o.lift)), ink));
    }
    return { x0, w: lay2.w };
  }

  draw(ctx, c) {
    const b = this._beat(), p = this.age - this._t0;
    drawClassroom(ctx, c, { x0: 0, x1: 680, floorY: 430, wallTop: 0, bottom: 520, side: 0 });
    this._drawPanel(ctx, c, b);
    if (b.push) this._drawPush(ctx, c);
    const n = b.lines.length;
    if (b.chip) this._drawChip(ctx, c, b, p);
    b.lines.forEach((key, i) => {
      const y = ROW_Y[i];
      if (this.stage === 2) { this._b2Line(ctx, c, key, i, y, p); return; }
      if (i < b.swapLine) { this._drawLine(ctx, c, key, y, 1 - 0.6 * ease((p - T.drop - 0.4) / 0.4)); return; }
      if (i === b.swapLine) {
        const appear = ease((p - T.copy) / 0.25);
        if (appear <= 0) return;
        const later = n > i + 1 ? 1 - 0.55 * ease((p - T.prod - 0.4) / 0.4) : 1;
        const chipXY = { fx: 340, fy: 392 };
        this._drawLine(ctx, c, key, y, appear * later, {
          swap: true, lift: clamp01((p - T.lift) / 0.3), drop: spring(p - T.drop), ...chipXY,
        });
        return;
      }
      // the product line (b1)
      const k = clamp01((p - T.prod) / 0.25);
      if (k <= 0) return;
      const sc = 0.75 + 0.25 * spring(p - T.prod);
      ctx.save(); ctx.translate(340, y); ctx.scale(sc, sc); ctx.translate(-340, -y);
      this._drawLine(ctx, c, key, y, k);
      ctx.restore();
    });
    if (b.dyne) this._drawDyne(ctx, c, p);
  }

  _drawPanel(ctx, c, b) {
    // a pale board behind the lines so the blocks read on the wall
    const h = b.push ? 300 : 300;
    ctx.save();
    rr(ctx, 14, 12 + 6, 652, h, 24); ctx.fillStyle = alpha(darken(c.stroke, 0.3), 0.35); ctx.fill();
    rr(ctx, 14, 12, 652, h, 24); ctx.fillStyle = mix(c.bgSurface, c.bgDeep, 0.2); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = woodCol(c); ctx.stroke();
    ctx.restore();
  }

  _b2Line(ctx, c, key, i, y, p) {
    if (i === 0) { this._drawLine(ctx, c, key, y, 0.45); return; }
    const at = i === 1 ? 0.3 : 1.0;
    const k = clamp01((p - at) / 0.25);
    if (k <= 0) return;
    const sc = 0.75 + 0.25 * spring(p - at);
    const dim = i === 1 ? 1 - 0.4 * ease((p - 1.4) / 0.4) : 1;
    ctx.save(); ctx.translate(340, y); ctx.scale(sc, sc); ctx.translate(-340, -y);
    this._drawLine(ctx, c, key, y, k * dim, { box: i === 2, size: i === 2 ? 44 : SIZE });
    ctx.restore();
  }

  _drawChip(ctx, c, b, p) {
    const [a, bb, tone] = b.chip;
    const fade = b.dyne ? 1 - ease((p - T.tag + 0.2) / 0.3) : 1;
    if (fade <= 0) return;
    const glow = ease(p / 0.4) * (1 - ease((p - T.drop - 0.5) / 0.4));
    const x = 340, y = 392, col = toneCol(c, tone);
    drawUnitBlock(ctx, c, '', x, y, { w: 170, h: 92, col, a: fade, glow });
    ctx.save(); ctx.globalAlpha *= fade;
    ctx.fillStyle = inkOn(c, col); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = font(c, 700, 30, true);
    ctx.fillText(a, x, y - 17); ctx.fillText(bb, x, y + 21);
    ctx.restore();
  }

  _drawDyne(ctx, c, p) {
    // the name tag, then the result, big
    const k = clamp01((p - T.tag) / 0.25);
    if (k > 0) {
      ctx.save(); ctx.globalAlpha *= k;
      const text = '1 g cm/s' + SQ + ' = 1 dyne';
      ctx.font = font(c, 700, 30, true);
      const w = ctx.measureText(text).width + 40, x = 340, y = 352;
      rr(ctx, x - w / 2, y - 24 + 5, w, 48, 24); ctx.fillStyle = darken(toneCol(c, 5), 0.35); ctx.fill();
      rr(ctx, x - w / 2, y - 24, w, 48, 24); ctx.fillStyle = toneCol(c, 5); ctx.fill();
      ctx.fillStyle = inkOn(c, toneCol(c, 5)); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y + 2);
      ctx.restore();
    }
    const r = clamp01((p - T.result) / 0.25);
    if (r <= 0) return;
    const sc = 0.7 + 0.3 * spring(p - T.result), y = 448;
    ctx.save(); ctx.translate(340, y); ctx.scale(sc, sc); ctx.translate(-340, -y);
    this._drawLine(ctx, c, 'nDyne', y, r, { box: true, size: 46 });
    ctx.restore();
  }

  _drawPush(ctx, c) {
    // a worker pushing a crate on the classroom floor; the same picture under both lines
    const fy = 500, bx = 352, bw = 128, bh = 112;
    const wood = woodCol(c);
    ctx.save();
    ctx.fillStyle = alpha(darken(c.stroke, 0.5), 0.3);
    ctx.beginPath(); ctx.ellipse(bx + bw / 2, fy + 4, bw * 0.62, 8, 0, 0, Math.PI * 2); ctx.fill();
    rr(ctx, bx, fy - bh + 5, bw, bh, 10); ctx.fillStyle = darken(wood, 0.4); ctx.fill();
    rr(ctx, bx, fy - bh, bw, bh, 10); ctx.fillStyle = wood; ctx.fill();
    ctx.fillStyle = darken(wood, 0.16);
    for (let i = 1; i < 4; i++) ctx.fillRect(bx + 6, fy - bh + i * bh / 4 - 2, bw - 12, 4);
    ctx.fillStyle = alpha(lighten(wood, 0.45), 0.7); ctx.fillRect(bx + 8, fy - bh + 6, bw - 16, 5);
    ctx.lineWidth = 4; ctx.strokeStyle = darken(wood, 0.45); rr(ctx, bx, fy - bh, bw, bh, 10); ctx.stroke();
    ctx.restore();
    const spec = figureFor(this, { role: 'worker', pose: 'push', x: bx - 52, y: fy, height: 170, facing: 1,
      hands: [{ x: bx + 2, y: fy - 70 }, { x: bx + 2, y: fy - 84 }], autoReach: false });
    drawFigure(ctx, c, spec, spec.look);
    // the push: one arrow on the crate, a tag above its tail
    const ay = fy - bh / 2, ax0 = bx + bw + 14, ax1 = ax0 + 120;
    ctx.save();
    ctx.strokeStyle = c.accent; ctx.fillStyle = c.accent; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ax0, ay); ctx.lineTo(ax1 - 16, ay); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax1 + 8, ay); ctx.lineTo(ax1 - 20, ay - 20); ctx.lineTo(ax1 - 20, ay + 20); ctx.closePath(); ctx.fill();
    ctx.font = font(c, 700, 34, true); ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
    ctx.fillText('250 N', ax0, ay - 22);
    ctx.restore();
  }

  testState() {
    const b = this._beat();
    return { stage: this.stage, lines: b.lines.slice(), dyne: !!b.dyne, push: !!b.push, settled: !this.busy() };
  }
}
