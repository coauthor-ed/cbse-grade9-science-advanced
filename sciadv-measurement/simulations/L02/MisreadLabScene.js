// MisreadLabScene.js - measurement L02 s01: a number without its unit.
// Rebuilt 2026-11-12 as a drawn canvas scene on the course cast (../shared/MeasureKit.js):
// two lab rooms side by side (stacked on a phone). Lab 1: a lab worker, a 2 m metal rod on a
// metre scale, the reading "2 m". The message card leaves Lab 1 carrying only "2"; the "m"
// stays behind, greyed. Lab 2: a lab worker and an order form headed "length (feet)"; the card
// lands on its blank. No cut rod here.
// The one exported class also carries the shared drawing parts (rooms, bench, worker, card,
// form, cloth, text runs) as methods; MisreadLabScene-setup.js and MisreadLabScene-verdict.js
// extend it and draw their own frames with them. State comes from the beat and its age only.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, darken, lighten, mix, luma, pill, font, rr, inkOn, clamp01, inOutSine, outBack, drawShadow,
} from 'simulations/base/kit/SimLook.js';
import { figureFor, drawFigure } from 'simulations/base/kit/SimFigure.js';
import { drawClassroom, drawMetreScale, drawRod, woodCol, steelCol } from '../shared/MeasureKit.js';

const MAP3 = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const DELAY = 0.35, FLY = 0.7;      // the card waits, then flies 0.7 s
const CARD = { w: 100, h: 116 };

export class MisreadLabScene extends SimScene {
  static BEAT_STEP_MAP = MAP3;
  static NOTE_STAGE = -1;
  static IRIS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Two labs side by side. Lab 1: a worker with a metal rod on a metre scale; the rod reads 2 m. Lab 1 sends a message card that carries only the number 2; the m stays behind on Lab 1\'s bench. Lab 2 has an order form headed length (feet); the card with 2 lands on its blank.';

  busy() { return this.age < DELAY + FLY + 0.6; }

  // ------------------------------------------------------------------ layout
  // Two rooms: side by side (landscape) or Lab 1 above Lab 2 (portrait). ppm = px per metre.
  _layout() {
    if (this.portrait) {
      const a = { x: 0, y: 0, w: 680, h: 256, floor: 238, ppm: 100 };
      const b = { x: 0, y: 264, w: 680, h: 256, floor: 502, ppm: 100 };
      a.bt = a.floor - 0.9 * a.ppm; b.bt = b.floor - 0.9 * b.ppm;
      return {
        a, b, seam: { x: 0, y: 256, w: 680, h: 8 },
        s0: 200, wx1: 132, reading: { x: 520, y: 92 }, rest: { x: 596, y: 262 },
        bench1: [96, 470], bench2: [186, 640],
        form: { x: 232, y: 276, w: 268, h: 128 }, wx2: 592,
      };
    }
    const a = { x: 0, y: 0, w: 336, h: 520, floor: 432, ppm: 120 };
    const b = { x: 344, y: 0, w: 336, h: 520, floor: 432, ppm: 120 };
    a.bt = a.floor - 0.9 * a.ppm; b.bt = b.floor - 0.9 * b.ppm;
    return {
      a, b, seam: { x: 336, y: 0, w: 8, h: 520 },
      s0: 80, wx1: 48, reading: { x: 196, y: 222 }, rest: { x: 340, y: 128 },
      bench1: [16, 326], bench2: [356, 664],
      form: { x: 362, y: 92, w: 230, h: 184 }, wx2: 628,
    };
  }

  // ------------------------------------------------------------------ shared parts
  _day(c) { return luma(c.bgSurface) > 0.5; }

  // A room: lab wall, skirting, floor; clipped to r. Sign plate "Lab n" top left.
  _room(ctx, c, r, name) {
    ctx.save();
    ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    drawClassroom(ctx, c, { x0: r.x, x1: r.x + r.w, floorY: r.floor, wallTop: r.y + 8, bottom: r.y + r.h, side: 16 });
    if (name) {
      const sx = r.x + 30, sy = r.y + (this.portrait ? 30 : 40);
      pill(ctx, c, name, sx, sy, { size: 26, bg: mix(c.raised, c.label, 0.06), align: 'left', display: true });
    }
    ctx.restore();
  }

  _dim(ctx, c, r, k = 0.55) {
    ctx.fillStyle = alpha(c.bgSurface, k);
    ctx.fillRect(r.x, r.y, r.w, r.h);
  }

  _seam(ctx, c, s) {
    const col = darken(mix(c.bgSurface, c.stroke, 0.5), 0.2);
    ctx.fillStyle = col; ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.fillStyle = alpha(lighten(col, 0.3), 0.7);
    if (s.w < s.h) ctx.fillRect(s.x, s.y, 2, s.h); else ctx.fillRect(s.x, s.y, s.w, 2);
  }

  // A shaded slab: flat fill, lower cushion shade, top highlight, darker rim.
  _slab(ctx, x, y, w, h, r, col, split = 0.6) {
    rr(ctx, x, y, w, h, r); ctx.fillStyle = col; ctx.fill();
    ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip();
    ctx.fillStyle = darken(col, 0.14); ctx.fillRect(x, y + h * split, w, h);
    ctx.fillStyle = alpha(lighten(col, 0.4), 0.8); ctx.fillRect(x + 4, y + Math.max(2, h * 0.1), w - 8, Math.max(2, h * 0.14));
    ctx.restore();
    rr(ctx, x, y, w, h, r); ctx.strokeStyle = darken(col, 0.4); ctx.lineWidth = 2; ctx.stroke();
  }

  // A lab bench: top face ending at bt, front apron, two legs to the floor.
  _bench(ctx, c, x0, x1, bt, floor) {
    const wood = woodCol(c), w = x1 - x0;
    drawShadow(ctx, c, (x0 + x1) / 2, floor, w / 2 + 6, 7, 0.9);
    const legT = bt + 30;
    for (const lx of [x0 + 14, x1 - 30]) this._slab(ctx, lx, legT - 4, 16, Math.max(8, floor - legT + 2), 4, darken(wood, 0.22), 0.5);
    this._slab(ctx, x0 + 4, bt, w - 8, 32, 5, darken(wood, 0.1), 0.55);
    this._slab(ctx, x0, bt - 18, w, 22, 6, lighten(wood, 0.12), 0.7);
    // wood grain on the apron
    ctx.strokeStyle = alpha(darken(wood, 0.35), 0.35); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0 + 18, bt + 13); ctx.lineTo(x0 + w * 0.45, bt + 13);
    ctx.moveTo(x0 + w * 0.55, bt + 20); ctx.lineTo(x1 - 22, bt + 20); ctx.stroke();
  }

  // A lab worker in a lab coat. One fixed pose per beat, auto-reach off.
  _worker(ctx, c, o) {
    const spec = figureFor(this, {
      role: 'worker', height: o.h, x: o.x, y: o.y, facing: o.facing ?? 1, pose: o.pose ?? 'stand',
      i: o.i ?? 0, autoReach: false, ...(o.hands ? { hands: o.hands } : {}),
    });
    spec.look = { ...spec.look, outfit: 'coat', ...(o.look || {}) };
    return drawFigure(ctx, c, spec, spec.look, o.between ? { between: o.between } : {});
  }

  _paper(c) { return this._day(c) ? lighten(c.glass, 0.9) : mix(lighten(c.glass, 0.82), c.bgSurface, 0.22); }

  // Text with a halo; returns its width.
  _text(ctx, c, str, x, y, size, col, o = {}) {
    ctx.save();
    ctx.font = font(c, o.weight ?? 700, size, o.display !== false);
    ctx.textAlign = o.align ?? 'center'; ctx.textBaseline = 'middle';
    if (o.halo !== false) {
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(6, size * 0.16);
      ctx.strokeStyle = alpha(o.haloCol ?? c.bgSurface, 0.92); ctx.strokeText(str, x, y);
    }
    if (o.glow) { ctx.shadowColor = alpha(o.glow, 0.85); ctx.shadowBlur = size * 0.45; }
    ctx.fillStyle = col; ctx.fillText(str, x, y);
    const w = ctx.measureText(str).width;
    ctx.restore();
    return w;
  }

  // Runs of text centred on (x, y): [{ t, col, glow, ghost }]. ghost = a dashed empty slot.
  // Returns the run boxes.
  _runs(ctx, c, runs, x, y, size, o = {}) {
    ctx.save();
    ctx.font = font(c, 700, size, true);
    const ws = runs.map((r) => ctx.measureText(r.t).width);
    ctx.restore();
    const gap = size * 0.12, total = ws.reduce((a, b) => a + b, 0) + gap * (runs.length - 1);
    let cx = o.align === 'left' ? x : x - total / 2;
    const boxes = [];
    runs.forEach((r, i) => {
      const w = ws[i];
      if (r.ghost) {
        ctx.save();
        rr(ctx, cx - 4, y - size * 0.46, w + 8, size * 0.92, 8);
        ctx.setLineDash([7, 6]); ctx.strokeStyle = alpha(c.labelMuted, 0.9); ctx.lineWidth = 3; ctx.stroke();
        ctx.restore();
      } else if (r.chip) {
        rr(ctx, cx - 8, y - size * 0.5, w + 16, size, 12);
        ctx.fillStyle = alpha(c.raised, 0.95); ctx.fill();
        ctx.strokeStyle = alpha(c.labelMuted, 0.8); ctx.lineWidth = 3; ctx.stroke();
        this._text(ctx, c, r.t, cx + w / 2, y + 1, size, r.col ?? c.labelMuted, { halo: false });
      } else {
        this._text(ctx, c, r.t, cx + w / 2, y, size, r.col ?? c.label, { glow: r.glow });
      }
      boxes.push({ x: cx, w, y: y - size / 2, h: size });
      cx += w + gap;
    });
    return boxes;
  }

  // The message card: a paper note with a folded corner and a big number. (x, y) = centre.
  _card(ctx, c, x, y, w, h, o = {}) {
    const paper = this._paper(c), ink = darken(c.s1ink, this._day(c) ? 0.25 : 0.55);
    ctx.save();
    ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot);
    if (o.shadow !== false) drawShadow(ctx, c, 4, h / 2 + 10, w * 0.42, 5, 0.6);
    const f = Math.min(22, w * 0.22);
    const edge = () => {
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 8, -h / 2); ctx.lineTo(w / 2 - f, -h / 2); ctx.lineTo(w / 2, -h / 2 + f);
      ctx.lineTo(w / 2, h / 2 - 8); ctx.quadraticCurveTo(w / 2, h / 2, w / 2 - 8, h / 2);
      ctx.lineTo(-w / 2 + 8, h / 2); ctx.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - 8);
      ctx.lineTo(-w / 2, -h / 2 + 8); ctx.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + 8, -h / 2); ctx.closePath();
    };
    if (o.glow) { ctx.save(); ctx.shadowColor = alpha(c.annot, 0.8); ctx.shadowBlur = 22; edge(); ctx.fillStyle = paper; ctx.fill(); ctx.restore(); }
    edge(); ctx.fillStyle = paper; ctx.fill();
    ctx.save(); edge(); ctx.clip();
    ctx.fillStyle = darken(paper, 0.07); ctx.fillRect(-w / 2, h * 0.18, w, h);
    ctx.restore();
    // folded corner
    ctx.beginPath(); ctx.moveTo(w / 2 - f, -h / 2); ctx.lineTo(w / 2 - f, -h / 2 + f); ctx.lineTo(w / 2, -h / 2 + f); ctx.closePath();
    ctx.fillStyle = darken(paper, 0.16); ctx.fill();
    edge(); ctx.strokeStyle = darken(paper, 0.42); ctx.lineWidth = 2.5; ctx.stroke();
    if (o.text != null) {
      ctx.font = font(c, 700, Math.round(h * 0.62), true);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = ink; ctx.fillText(o.text, 0, h * 0.04);
    }
    ctx.restore();
  }

  // The order form on a clipboard, hung on the wall. Returns { blank } (the number box).
  _form(ctx, c, F, o = {}) {
    const board = darken(woodCol(c), 0.12), paper = this._paper(c), ink = inkOn(c, paper);
    if (o.glow) { ctx.save(); ctx.shadowColor = alpha(c.annot, 0.7); ctx.shadowBlur = 26; rr(ctx, F.x, F.y, F.w, F.h, 10); ctx.fillStyle = board; ctx.fill(); ctx.restore(); }
    this._slab(ctx, F.x, F.y, F.w, F.h, 10, board, 0.85);
    const px = F.x + 12, py = F.y + 18, pw = F.w - 24, ph = F.h - 28;
    rr(ctx, px, py, pw, ph, 4); ctx.fillStyle = paper; ctx.fill();
    ctx.strokeStyle = darken(paper, 0.3); ctx.lineWidth = 2; ctx.stroke();
    // the clip
    this._slab(ctx, F.x + F.w / 2 - 30, F.y + 4, 60, 22, 6, steelCol(c), 0.55);
    if (o.inline) {   // one row: the heading, then the blank beside it
      const size = 30, my = py + ph / 2;
      const tw = this._text(ctx, c, 'length (feet):', px + 14, my, size, ink, { halo: false, align: 'left' });
      const bh = ph - 16, bw = Math.min(CARD.w, bh * 0.86 + 10);
      const blank = { x: Math.min(px + pw - bw - 10, px + 26 + tw), y: py + 8, w: bw, h: bh };
      return { blank };
    }
    // heading row
    const hy = py + 30, size = 30;
    if (o.lit) { rr(ctx, px + 6, hy - 20, pw - 12, 40, 8); ctx.fillStyle = alpha(c.annot, 0.24); ctx.fill(); }
    this._text(ctx, c, 'length (feet)', px + pw / 2, hy, size, ink, { halo: false, glow: o.lit ? c.annot : null });
    ctx.strokeStyle = alpha(ink, 0.35); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 12, hy + 24); ctx.lineTo(px + pw - 12, hy + 24); ctx.stroke();
    // the blank
    const bh = Math.min(CARD.h, py + ph - (hy + 34) - 8), bw = Math.min(CARD.w, bh * 0.86 + 10);
    const blank = { x: px + pw / 2 - bw / 2, y: hy + 34, w: bw, h: bh };
    ctx.save();
    rr(ctx, blank.x, blank.y, blank.w, blank.h, 8); ctx.setLineDash([8, 6]);
    ctx.strokeStyle = alpha(ink, 0.6); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    return { blank };
  }

  // A cloth cover: a draped sheet over [x0, x1] whose top runs at y, hanging to y1.
  _cloth(ctx, c, x0, x1, y, y1, o = {}) {
    const col = o.col ?? mix(c.s5, c.bgSurface, 0.2);
    const sag = Math.min(14, (x1 - x0) * 0.06);
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(x0, y1);
      ctx.quadraticCurveTo(x0 - 4, y + 6, x0 + 18, y);
      ctx.bezierCurveTo(x0 + (x1 - x0) * 0.35, y - sag, x0 + (x1 - x0) * 0.65, y + sag * 0.5, x1 - 16, y);
      ctx.quadraticCurveTo(x1 + 4, y + 6, x1, y1);
      ctx.lineTo(x0, y1); ctx.closePath();
    };
    path(); ctx.fillStyle = col; ctx.fill();
    ctx.save(); path(); ctx.clip();
    ctx.fillStyle = darken(col, 0.16); ctx.fillRect(x0 - 6, y + (y1 - y) * 0.55, x1 - x0 + 12, y1 - y);
    ctx.strokeStyle = alpha(darken(col, 0.3), 0.6); ctx.lineWidth = 3;
    const n = Math.max(2, Math.round((x1 - x0) / 70));
    for (let i = 1; i <= n; i++) {
      const fx = x0 + ((x1 - x0) * i) / (n + 1);
      ctx.beginPath(); ctx.moveTo(fx, y + 6); ctx.quadraticCurveTo(fx + 8, (y + y1) / 2, fx - 2, y1); ctx.stroke();
    }
    ctx.fillStyle = alpha(lighten(col, 0.4), 0.7); ctx.fillRect(x0 + 20, y + 3, (x1 - x0) * 0.5, 4);
    ctx.restore();
    path(); ctx.strokeStyle = darken(col, 0.42); ctx.lineWidth = 2.5; ctx.stroke();
  }

  // ------------------------------------------------------------------ this scene
  _lab1(ctx, c, L, st) {
    const r = L.a, ppm = r.ppm, s0 = L.s0, len = 2 * ppm, bt = r.bt;
    this._room(ctx, c, r, 'Lab 1');
    ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    const scaleY = bt - 30, rodY = scaleY - 9;
    const h = 1.7 * ppm;
    // worker behind the bench, near hand on the rod's left end
    this._worker(ctx, c, {
      x: L.wx1, y: r.floor, h, facing: 1, i: 1, pose: 'stand',
      hands: [{ x: s0 + 6, y: rodY - 2 }, { x: s0 - 6, y: rodY - 3 }],
    });
    this._bench(ctx, c, L.bench1[0], L.bench1[1], bt, r.floor);
    drawMetreScale(ctx, c, { x: s0, y: scaleY, len: ppm, metres: 2, thick: 30, numbersEvery: this.portrait ? 100 : 50, numberSize: 24 });
    if (st === 0) { ctx.save(); ctx.shadowColor = alpha(c.annot, 0.75); ctx.shadowBlur = 18; drawRod(ctx, c, { x: s0, y: rodY, len, thick: 16 }); ctx.restore(); }
    drawRod(ctx, c, { x: s0, y: rodY, len, thick: 16 });
    ctx.restore();
    // the reading over the rod: "2 m"; from beat 1 the "2" is gone and a greyed "m" stays
    const R = L.reading, size = 60;
    const pop = st === 0 ? outBack(clamp01((this.age - 0.15) / 0.5)) : 1;
    if (st === 0) {
      ctx.save(); ctx.translate(R.x, R.y); ctx.scale(pop, pop);
      this._runs(ctx, c, [{ t: '2', col: c.s1ink, glow: c.s1 }, { t: 'm', col: c.s1ink, glow: c.s1 }], 0, 0, size);
      ctx.restore();
      return null;
    }
    const left = st === 1 && this.age < DELAY;   // a moment before the "2" leaves
    const boxes = this._runs(ctx, c, left
      ? [{ t: '2', col: c.s1ink }, { t: 'm', col: c.s1ink }]
      : [{ t: '2', ghost: true }, { t: 'm', chip: true }], R.x, R.y, size);
    return { x: boxes[0].x + boxes[0].w / 2, y: R.y };
  }

  _lab2(ctx, c, L, st) {
    const r = L.b, ppm = r.ppm, bt = r.bt;
    this._room(ctx, c, r, 'Lab 2');
    ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
    const f = this._form(ctx, c, L.form, { lit: st === 2, glow: st === 2 });
    const h = 1.7 * ppm;
    const point = st === 2;
    this._worker(ctx, c, {
      x: L.wx2, y: r.floor, h, facing: -1, i: 4,
      pose: point ? 'point' : 'stand',
      hands: point ? [{ x: L.form.x + L.form.w + 8, y: L.form.y + L.form.h * 0.62 }, null] : [{ x: L.wx2 - 30, y: bt - 20 }, { x: L.wx2 - 18, y: bt - 18 }],
    });
    this._bench(ctx, c, L.bench2[0], L.bench2[1], bt, r.floor);
    ctx.restore();
    return f;
  }

  draw(ctx, c) {
    const st = this.stage === Number.MAX_SAFE_INTEGER ? 0 : Math.max(0, Math.min(2, this.stage | 0));
    const L = this._layout();
    const from = this._lab1(ctx, c, L, st);
    if (st === 2) this._dim(ctx, c, L.a);
    const f = this._lab2(ctx, c, L, st);
    if (st !== 2) this._dim(ctx, c, L.b);
    this._seam(ctx, c, L.seam);
    if (st === 0) return;
    const rest = L.rest;
    if (st === 1) {
      const u = clamp01((this.age - DELAY) / FLY);
      if (this.age < DELAY) return;
      const e = inOutSine(u), sx = from.x, sy = from.y;
      const x = sx + (rest.x - sx) * e, y = sy + (rest.y - sy) * e - Math.sin(Math.PI * u) * 60;
      const k = 0.55 + 0.45 * outBack(u);
      this._card(ctx, c, x, y, CARD.w * k, CARD.h * k, { text: '2', rot: Math.sin(Math.PI * u) * 0.18, glow: true });
      if (u >= 1) this._tag(ctx, c, rest);
      return;
    }
    // beat 2: the card flies from the gap onto the form's blank
    const b = f.blank, tx = b.x + b.w / 2, ty = b.y + b.h / 2;
    const u = clamp01((this.age - DELAY) / FLY), e = inOutSine(u);
    const x = rest.x + (tx - rest.x) * e, y = rest.y + (ty - rest.y) * e - Math.sin(Math.PI * u) * 40;
    const w = CARD.w + (b.w - CARD.w) * e, h = CARD.h + (b.h - CARD.h) * e;
    this._card(ctx, c, x, y, w, h, { text: '2', rot: Math.sin(Math.PI * u) * -0.14, glow: u < 1, shadow: u < 1 });
  }

  // "message" tag beside the resting card (never on it).
  _tag(ctx, c, rest) {
    if (this.portrait) pill(ctx, c, 'message', rest.x - CARD.w / 2 - 14, rest.y, { size: 26, bg: c.raised, align: 'right' });
    else pill(ctx, c, 'message', rest.x, rest.y + CARD.h / 2 + 26, { size: 26, bg: c.raised, align: 'center' });
  }

  testState() { return { stage: this.stage, portrait: !!this.portrait }; }
}
