// RubberBandScene - a pull that keeps changing (L03, blk-l03-s09).
// A rubber band hooked to a wall holds a small block on a table; a hand pulls the block's ring out to three marks.
// The band's pull on the block (a purple arrow) grows with the stretch; a strip under the table records the pull
// at each mark. Beat 2 sets each stretch beside its pull with a "?" between: which force times which distance?
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { inkOn, drawBackdrop, drawBench, drawCard, drawShadow, pill, mix, alpha, darken, lighten, clamp, clamp01,
  inOutSine, outBack, rr } from 'simulations/base/kit/SimLook.js';
import { drawCrate } from 'simulations/base/kit/SimApparatus.js';
import { drawHandOnBar, drawForce, steelCol, woodCol, toneCol, TONES } from '../shared/MachineKit.js';

const TABLE_Y = 404, BAND_Y = 372;
const HOOK_X = 80;
const REST = 254;                                  // ring x with the band just straight
const MARKS = [100, 200, 300];                     // stretch (px) at the first, second and third mark
const MAX_RX = REST + 340;
const K_ARROW = 0.6;                               // arrow px per px of stretch: the pull grows with the stretch
const BLOCK_W = 82, BLOCK_H = 64, RING_R = 16;
const NAMES = ['first', 'second', 'third'];
const ROW_Y = [62, 114, 166], ROW_Y2 = [82, 128, 174];
const TAIL_X = 624;

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

export class RubberBandScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static DRAGGABLE = true;
  static ARIA_LABEL = 'A rubber band hooked to a wall holds a small block on a table. A hand pulls the block out to a first, '
    + 'second and third mark. An arrow shows the band pulling the block back toward the wall: it is short at the first mark '
    + 'and longer at each further mark. Drag the block to stretch the band.';

  constructor(container, config) {
    super(container, config);
    this._rx = REST;
    this._shown = 0;                               // strip rows revealed (beat 0 play)
    this._play = null;                             // { t } while beat 0 plays mark 1, 2, 3
    this._ease = null;                             // { t, from, to } while the ring springs to a mark
    this._drag = null;
  }

  enter(stage) {
    this._play = null; this._ease = null; this._drag = null;
    if (stage === 0) { this._rx = REST; this._shown = 0; this._play = { t: 0 }; }
    else if (stage === 1) { this._shown = 3; this._ease = { t: 0, from: REST + MARKS[1], to: REST + MARKS[2] }; this._rx = REST + MARKS[1]; }
    else { this._shown = 3; this._rx = REST + MARKS[2]; }
  }

  update(d) {
    const pl = this._play;
    if (pl) {
      pl.t += d;
      // 0.3 s wait, then for each mark: 0.6 s move, 0.3 s hold
      const t = pl.t - 0.3;
      if (t < 0) this._rx = REST;
      else {
        const i = Math.min(2, Math.floor(t / 0.9)), u = clamp01((t - i * 0.9) / 0.6);
        const from = REST + (i ? MARKS[i - 1] : 0), to = REST + MARKS[i];
        this._rx = from + (to - from) * inOutSine(u);
        if (u >= 1) this._shown = Math.max(this._shown, i + 1);
      }
      if (pl.t >= 0.3 + 2.7) { this._play = null; this._rx = REST + MARKS[2]; this._shown = 3; }
    }
    const ez = this._ease;
    if (ez) {
      ez.t += d;
      const u = clamp01(ez.t / 0.6);
      this._rx = ez.from + (ez.to - ez.from) * inOutSine(u);
      if (u >= 1) this._ease = null;
    }
  }

  busy() { return !!this._play || !!this._ease || !!this._drag; }

  get _stretch() { return this._rx - REST; }
  _arrowLen(s) { return K_ARROW * s; }
  _chipW(L) { return 78 + 0.5 * L; }

  testState() {
    const s = this._stretch, L = this._arrowLen(s);
    return { stage: this.stage, stretch: Math.round(s), arrow: Math.round(L * 10) / 10,
      chip: Math.round(this._chipW(L) * 10) / 10, ratio: L > 0 ? Math.round(((this._chipW(L) - 78) / L) * 1000) / 1000 : 0.5, shown: this._shown };
  }

  // ---------------------------------------------------------------- input
  pointerDown(p) {
    const x0 = this._rx - RING_R - 6 - BLOCK_W;
    if (p.x < x0 - 12 || p.x > this._rx + 70 || Math.abs(p.y - BAND_Y) > 70) return;
    this._play = null; this._ease = null; this._shown = 3;
    this._drag = { dx: p.x - this._rx };
    this.animateFor(600);
  }
  pointerMove(p) {
    if (!this._drag) return false;
    this._rx = clamp(p.x - this._drag.dx, REST, MAX_RX);
    this.animateFor(600);
    return false;
  }
  pointerUp() { this._drag = null; this.animateFor(300); }

  // ---------------------------------------------------------------- drawing
  draw(ctx, c) {
    const st = this.stage;
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    this._dimLayer(ctx, st === 2 ? 0.34 : 1, (cx) => this._rig(cx, c, st));
    this._strip(ctx, c, st);
  }

  _dimLayer(ctx, k, fn) {
    const cv = ctx.canvas;
    if (k >= 1 || typeof document === 'undefined' || !cv || !ctx.getTransform) {
      ctx.save(); ctx.globalAlpha = k; fn(ctx); ctx.restore(); return;
    }
    if (!this._off) this._off = document.createElement('canvas');
    const off = this._off;
    if (off.width !== cv.width || off.height !== cv.height) { off.width = cv.width; off.height = cv.height; }
    const o = off.getContext('2d');
    o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, off.width, off.height);
    o.setTransform(ctx.getTransform());
    fn(o);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = k; ctx.drawImage(off, 0, 0); ctx.restore();
  }

  _rig(ctx, c, st) {
    const rx = this._rx, s = this._stretch, L = this._arrowLen(s);
    const bx1 = rx - RING_R - 4, bx0 = bx1 - BLOCK_W;
    const wood = woodCol(c), steel = steelCol(c);
    drawBench(ctx, c, 10, 676, TABLE_Y);
    // mark ticks on the table's front edge, numbered 1-3 (numbers, not word tags)
    for (let i = 0; i < 3; i++) {
      const x = REST + MARKS[i], lit = st < 2;
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = darken(c.label, 0.05); ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x, TABLE_Y + 2); ctx.lineTo(x, TABLE_Y + 22); ctx.stroke();
      ctx.restore();
      if (lit) pill(ctx, c, String(i + 1), x, TABLE_Y + 46, { size: 26, align: 'center', bg: mix(c.bgSurface, c.label, 0.08) });
    }
    // the peg: a wooden dowel standing in the table, with a cap (shade side, highlight, rim), fully in frame
    const pegTop = BAND_Y - 34, pw = 24;
    ctx.save();
    drawShadow(ctx, c, HOOK_X, TABLE_Y + 1, 22);
    rr(ctx, HOOK_X - pw / 2, pegTop, pw, TABLE_Y - pegTop, 6); ctx.fillStyle = wood; ctx.fill();
    ctx.save(); rr(ctx, HOOK_X - pw / 2, pegTop, pw, TABLE_Y - pegTop, 6); ctx.clip();
    ctx.fillStyle = darken(wood, 0.2); ctx.fillRect(HOOK_X + 3, pegTop, pw / 2, TABLE_Y - pegTop);
    ctx.fillStyle = alpha(lighten(wood, 0.4), 0.85); ctx.fillRect(HOOK_X - pw / 2 + 4, pegTop + 6, 4, TABLE_Y - pegTop - 10);
    ctx.restore();
    rr(ctx, HOOK_X - pw / 2, pegTop, pw, TABLE_Y - pegTop, 6); ctx.lineWidth = 2.5; ctx.strokeStyle = darken(wood, 0.4); ctx.stroke();
    rr(ctx, HOOK_X - 19, pegTop - 12, 38, 16, 8); ctx.fillStyle = lighten(wood, 0.08); ctx.fill();
    ctx.fillStyle = darken(wood, 0.18); ctx.fillRect(HOOK_X - 15, pegTop - 1, 30, 4);
    rr(ctx, HOOK_X - 19, pegTop - 12, 38, 16, 8); ctx.lineWidth = 2.5; ctx.strokeStyle = darken(wood, 0.4); ctx.stroke();
    ctx.restore();
    // the band: a loop of two strands, thinner as it stretches
    const rub = darken(mix(c.gold, c.flame, 0.35), 0.12), w = Math.max(6, 13 - s * 0.018), spread = 9;
    ctx.save(); ctx.lineCap = 'round';
    for (const off of [-spread, spread]) {
      ctx.beginPath(); ctx.moveTo(HOOK_X + 4, BAND_Y + off * 1.5); ctx.lineTo(bx0 + 2, BAND_Y + off);
      ctx.strokeStyle = darken(rub, 0.35); ctx.lineWidth = w + 3; ctx.stroke();
      ctx.strokeStyle = rub; ctx.lineWidth = w; ctx.stroke();
      ctx.strokeStyle = alpha(lighten(rub, 0.45), 0.7); ctx.lineWidth = Math.max(1.5, w * 0.25);
      ctx.beginPath(); ctx.moveTo(HOOK_X + 8, BAND_Y + off * 1.5 - w * 0.2); ctx.lineTo(bx0 - 2, BAND_Y + off - w * 0.2); ctx.stroke();
    }
    ctx.restore();
    // the band's loop wraps round the front of the peg
    ctx.save(); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(HOOK_X, BAND_Y + 1, 15, Math.PI * 0.62, Math.PI * 1.38);
    ctx.strokeStyle = darken(rub, 0.35); ctx.lineWidth = w + 3; ctx.stroke();
    ctx.strokeStyle = rub; ctx.lineWidth = w; ctx.stroke();
    ctx.restore();
    // beat 0: the pull at each earlier mark, left behind as a faint ghost above the band (small, medium)
    if (st === 0) {
      for (let i = 0; i < 2; i++) {
        if (i >= this._shown) continue;
        const gx = REST + MARKS[i] - RING_R - 4 - BLOCK_W, gy = BAND_Y - 150 + i * 56, gl = this._arrowLen(MARKS[i]);
        ctx.save(); ctx.globalAlpha = 0.45;
        drawForce(ctx, c, { x: gx, y: gy, dx: -gl, dy: 0, tone: 'pull', width: 13 });
        ctx.restore();
      }
    }
    // block and ring
    drawShadow(ctx, c, (bx0 + bx1) / 2, TABLE_Y + 2, BLOCK_W * 0.6);
    drawCrate(ctx, c, { x: (bx0 + bx1) / 2, y: TABLE_Y, w: BLOCK_W, h: BLOCK_H, kind: 'carton' });
    ctx.save();
    ctx.fillStyle = steel; rr(ctx, bx1 - 2, BAND_Y - 4, 8, 8, 3); ctx.fill();
    ctx.beginPath(); ctx.arc(rx, BAND_Y, RING_R, 0, Math.PI * 2);
    ctx.lineWidth = 9; ctx.strokeStyle = darken(steel, 0.3); ctx.stroke();
    ctx.lineWidth = 5; ctx.strokeStyle = steel; ctx.stroke();
    ctx.restore();
    // the band's pull on the block: from the block's left face toward the wall
    if (L > 3) drawForce(ctx, c, { x: bx0, y: BAND_Y, dx: -L, dy: 0, tone: 'pull', width: 15, label: L > 50 ? 'pull' : undefined, side: 1 });
    // the hand on the ring
    drawHandOnBar(ctx, c, { x: rx + RING_R - 2, y: BAND_Y, w: 40, angle: 90, arm: 30, armLen: 220, skin: 1, sleeve: 3 });
  }

  /** The feel chip: a lipped pill above the fist whose width grows with the pull arrow (the hand feels it). */
  _feel(ctx, c, x, y, w) {
    const col = toneCol(c, TONES.pull), h = 40, x0 = Math.min(674 - w, x - w / 2);
    ctx.save();
    rr(ctx, x0, y - h / 2 + 4, w, h, h / 2); ctx.fillStyle = darken(col, 0.35); ctx.fill();
    rr(ctx, x0, y - h / 2, w, h, h / 2); ctx.fillStyle = col; ctx.fill();
    rr(ctx, x0 + 10, y - h / 2 + 5, w - 20, 7, 4); ctx.fillStyle = alpha(lighten(col, 0.5), 0.5); ctx.fill();
    ctx.font = `800 26px ${c.fontBody}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = inkOn(c, col);
    ctx.fillText('feel', x0 + w / 2, y + 1);
    ctx.restore();
  }

  _strip(ctx, c, st) {
    if (st === 0) return;                          // the strip belongs to beat 1 on
    drawCard(ctx, c, 30, 14, 620, st === 1 ? 222 : 186, 1);
    const rows = st === 2 ? ROW_Y2 : st === 1 ? [56, 104, 152] : ROW_Y;
    if (st === 1) {   // the live pull: follows the learner's drag
      const L = this._arrowLen(this._stretch), y = 204;
      ctx.save(); ctx.setLineDash([6, 8]); ctx.strokeStyle = alpha(c.label, 0.25); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(48, y - 26); ctx.lineTo(632, y - 26); ctx.stroke(); ctx.restore();
      pill(ctx, c, 'now', 48, y, { size: 26, align: 'left', bg: toneCol(c, TONES.pull) });
      if (L > 3) drawForce(ctx, c, { x: TAIL_X, y, dx: -L, dy: 0, tone: 'pull', width: 15 });
    }
    const pullC = toneCol(c, TONES.pull), dist = c.s1;
    for (let i = 0; i < 3; i++) {
      const y = rows[i], L = this._arrowLen(MARKS[i]);
      const on = i < this._shown;
      pill(ctx, c, NAMES[i], 48, y, { size: 26, align: 'left', bg: mix(c.bgSurface, c.label, 0.08) });
      if (!on) continue;
      const k = st === 0 ? 0.42 : 1;
      if (st === 2) {
        // stretch bar: how far the band was pulled at this mark
        const sx = 186, sw = MARKS[i] * 0.5;
        ctx.save(); ctx.lineCap = 'round';
        rr(ctx, sx, y - 9, sw, 18, 9); ctx.fillStyle = dist; ctx.fill();
        rr(ctx, sx, y - 9, sw, 18, 9); ctx.lineWidth = 3; ctx.strokeStyle = darken(dist, 0.35); ctx.stroke();
        ctx.restore();
      }
      ctx.save(); ctx.globalAlpha = k;
      drawForce(ctx, c, { x: TAIL_X, y, dx: -L, dy: 0, tone: 'pull', width: 13 });
      ctx.restore();
    }
    if (st === 2) {
      const qx = 382, qy = rows[1];
      const pop = outBack(clamp01(this.age / 0.4));
      ctx.save();
      ctx.beginPath(); ctx.arc(qx, qy + 4, 34 * pop, 0, Math.PI * 2); ctx.fillStyle = darken(c.gold, 0.3); ctx.fill();
      ctx.beginPath(); ctx.arc(qx, qy, 34 * pop, 0, Math.PI * 2); ctx.fillStyle = c.gold; ctx.fill();
      ctx.font = `600 ${Math.round(48 * pop)}px ${c.fontDisplay}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = darken(c.gold, 0.6); ctx.fillText('?', qx, qy + 2);
      ctx.restore();
      pill(ctx, c, 'stretch', 186, 36, { size: 26, align: 'left', bg: dist });
      pill(ctx, c, 'pull', TAIL_X, 36, { size: 26, align: 'right', bg: pullC });
    }
  }
}
