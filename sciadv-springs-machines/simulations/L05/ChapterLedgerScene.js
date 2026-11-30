// ChapterLedgerScene - four machines from the chapter, one rule.
// Beat 0: four tiles (winch, pulley, thread, spring), each with its force and distance cells; tap a tile to light its bill.
// Beat 1: in and out bars on every tile; a real winch gives back less (a heat slice); out is never more than in.
// Beat 2: the L01 crane lifts a 500 kg beam 20 m at steady speed; the motor glows; stored in the beam, heat in the gears, and a "?".
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { mix, alpha, darken, lighten, rr, pill, drawBackdrop, drawFloor, drawCard, clamp01, outBack, inOutSine, font, leader } from 'simulations/base/kit/SimLook.js';
import { drawPulley } from 'simulations/base/kit/SimProps.js';
import {
  drawWinch, drawLoad, drawStand, drawThread, drawBob, drawCoilSpring, drawSlotted, drawForce,
  drawCrane, drawCable, drawHookBlock, drawBeam, steelCol, toneCol,
} from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const RIM_CM = 30, AXLE_CM = 3, GAIN = RIM_CM / AXLE_CM;            // the chapter's wheel: x10
const TW = 322, TH = 214, TX = [14, 344], TY = [76, 298];
const MACH_W = 152, MACH_H = 172;
// each machine's drawn extent in its local frame (ground at 400)
const FRAMES = [{ x: 40, y: 130, w: 230, h: 276 }, { x: 0, y: 92, w: 270, h: 314 }, { x: 0, y: 92, w: 270, h: 314 }, { x: 0, y: 62, w: 270, h: 344 }];
// stand heights per tile (shorter stands scale up, so the rods read thicker)
const STAND_H = [0, 300, 300, 330];
const HALF = '\u00bd', SQ = '\u00b2';
// work units for the bars: in = 1 for every machine; a real winch loses a share to heat
const REAL_OUT = 0.7;
const TILES = [
  { id: 'wheel', name: 'Wheel and axle', force: 'x' + GAIN, dist: 'x' + GAIN, bill: 'the same work', out: REAL_OUT },
  { id: 'pulley', name: 'Pulley', force: 'turned', dist: 'the same', bill: 'the same work', out: 1 },
  { id: 'thread', name: 'Thread', force: 'passed on', dist: 'the same', bill: 'the same work', out: 1 },
  { id: 'spring', name: 'Spring', force: '0 to kx', dist: 'one stretch x', bill: 'stored: ' + HALF + 'kx' + SQ, out: 1 },
];
const GROUND = 474, LIFT_S = 2.4, BEAM_H = 42, BEAM_W = 200;
const BEAM_TOP0 = GROUND - BEAM_H - 6, BEAM_TOP1 = 300, HOOK_GAP = 90;

export class ChapterLedgerScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'Four machines from the chapter in four tiles: a winch (force times 10, distance times 10), a pulley (turns the pull), a thread (passes the pull on) and a spring (stores half k x squared). Tap a tile to light its bill. Then each tile shows work in and work out: out is never more than in, and a real winch loses a share to heat. Last, a tower crane lifts a 500 kg concrete beam 20 m: where does the motor\'s work go?';

  constructor(container, config) {
    super(container, config);
    this._lit = new Set(); this._found = false;
  }

  enter(stage) {
    if (stage === 0) this._lit = new Set();
  }
  _rm() { return reducedMotion(); }
  _popK(i) { return this._rm() || this.stage !== 0 ? 1 : clamp01((this.age - 0.08 * i) / 0.35); }
  _barK() { return this._rm() ? 1 : clamp01((this.age - 0.15) / 0.6); }
  _liftK() { return this._rm() ? 1 : clamp01((this.age - 0.3) / LIFT_S); }
  busy() {
    if (this.stage === 0) return this.age < 0.7;
    if (this.stage === 1) return this.age < 0.9;
    return this.age < LIFT_S + 0.5;
  }

  _tileAt(i) { return { x: TX[i % 2], y: TY[i >> 1], w: TW, h: TH }; }
  pointerDown(p) {
    if (this.stage !== 0) return;
    for (let i = 0; i < 4; i++) {
      const t = this._tileAt(i);
      if (p.x >= t.x && p.x <= t.x + t.w && p.y >= t.y && p.y <= t.y + t.h) {
        this._lit.add(i);
        if (this._lit.size === 4 && !this._found) {
          this._found = true;
          this.after(0.3, () => this.celebrate(t.x + t.w - 80, t.y + t.h - 20));
        }
        return;
      }
    }
  }

  testState() {
    const k = this._liftK();
    return { stage: this.stage, tiles: TILES.length, lit: [...this._lit].sort().join(','), gain: GAIN,
      outs: TILES.map((t) => t.out).join(','), wheel: TILES[0].force + '/' + TILES[0].dist,
      bills: TILES.map((t, i) => (this.stage === 1 || this._lit.has(i) ? t.bill : '-')).join('|'), beamTop: Math.round(BEAM_TOP0 + (BEAM_TOP1 - BEAM_TOP0) * k) };
  }

  // ---- the four machines, in a 300 x 420 local frame, ground at 400 ----
  _winch(ctx, c) {
    const w = drawWinch(ctx, c, { x: 150, groundY: 400, wheelR: 100, axleR: 100 / GAIN, ropeLen: 64 });
    const r = w.ropes?.[0];
    if (r) drawLoad(ctx, c, { x: r.x, y: r.y1, kind: 'bucket', w: 52 });
    // effort at the handle (tangent, turning the rope side up) and the load's pull up the rope.
    // The load is GAIN times the effort: the load arrow is drawn capped (broken shaft), the effort is LOAD_LEN / GAIN.
    const h = w.handle, ax = w.axle, LOAD_LEN = 600;
    if (h && ax) {
      const rx = h.x - ax.x, ry = h.y - ax.y, rl = Math.hypot(rx, ry) || 1, eff = LOAD_LEN / GAIN;
      drawForce(ctx, c, { x: h.x, y: h.y, dx: (ry / rl) * eff, dy: (-rx / rl) * eff, tone: 'pull', width: 20 });
    }
    if (r) drawForce(ctx, c, { x: r.x, y: r.y1 + 4, dx: 0, dy: -110, tone: 'load', width: 18, broken: true });
  }
  _standArm(ctx, c, i) {
    return drawStand(ctx, c, { x: 34, groundY: 400, h: STAND_H[i], arm: 220 });
  }
  _pulley(ctx, c) {
    const st = this._standArm(ctx, c, 1), a = st.armAt(0.8), px = a.x, py = st.armY + 54, R = 30;
    rr(ctx, px - 5, st.armY, 10, py - st.armY, 4); ctx.fillStyle = steelCol(c); ctx.fill();
    ctx.strokeStyle = darken(steelCol(c), 0.5); ctx.lineWidth = 2; ctx.stroke();
    drawPulley(ctx, c, px, py, R);
    const bobTop = 282, endY = 316;
    drawThread(ctx, c, { x0: px - R, y0: py, x1: px - R, y1: bobTop + 2, w: 4 });
    drawThread(ctx, c, { x0: px + R, y0: py, x1: px + R, y1: endY, w: 4 });
    const b = drawBob(ctx, c, { x: px - R, top: bobTop, mass: 0.5, metal: 'brass' });
    drawForce(ctx, c, { x: px + R, y: endY, dx: 0, dy: 62, tone: 'pull', width: 16 });
    drawForce(ctx, c, { x: px - R, y: b.hook?.y ?? bobTop, dx: 0, dy: -62, tone: 'pull', width: 16 });
  }
  _thread(ctx, c) {
    const st = this._standArm(ctx, c, 2), a = st.armAt(0.8), bobTop = 280;
    drawThread(ctx, c, { x0: a.x, y0: st.armY, x1: a.x, y1: bobTop + 2, w: 4 });
    drawBob(ctx, c, { x: a.x, top: bobTop, mass: 1, metal: 'iron' });
    // the same pull at both ends: down on the arm, up on the bob (each from where the thread is tied)
    drawForce(ctx, c, { x: a.x, y: st.armY + 4, dx: 0, dy: 62, tone: 'pull', width: 16 });
    drawForce(ctx, c, { x: a.x, y: bobTop, dx: 0, dy: -62, tone: 'pull', width: 16 });
  }
  _spring(ctx, c) {
    const st = this._standArm(ctx, c, 3), a = st.armAt(0.8);
    ctx.beginPath(); ctx.arc(a.x, st.armY + 8, 9, 0, Math.PI * 2);
    ctx.strokeStyle = darken(steelCol(c), 0.45); ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = steelCol(c); ctx.lineWidth = 3; ctx.stroke();
    const sp = drawCoilSpring(ctx, c, { x: a.x, top: st.armY + 14, ext: 40 });
    drawSlotted(ctx, c, { x: a.x, top: sp.hook?.y ?? sp.bottom, n: 3 });
  }

  _machine(ctx, c, i, box) {
    const f = FRAMES[i], s = Math.min(box.w / f.w, box.h / f.h);
    ctx.save();
    ctx.translate(box.x + (box.w - f.w * s) / 2 - f.x * s, box.y + box.h - (f.y + f.h) * s);
    ctx.scale(s, s);
    [this._winch, this._pulley, this._thread, this._spring][i].call(this, ctx, c);
    ctx.restore();
  }

  _cell(ctx, c, key, val, x, y, lit, maxW) {
    ctx.save();
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = font(c, 700, 24); ctx.fillStyle = c.labelMuted; ctx.fillText(key, x, y);
    let sz = val.length > 10 ? 26 : val.length > 7 ? 28 : 32;
    ctx.font = font(c, 600, sz, true);
    while (sz > 24 && ctx.measureText(val).width > maxW) { sz -= 1; ctx.font = font(c, 600, sz, true); }
    ctx.fillStyle = lit ? c.label : c.labelMuted; ctx.fillText(val, x, y + 32);
    ctx.restore();
  }

  _bars(ctx, c, t, x, y, k) {
    const base = y + 128, H = 92, bw = 40;
    const inCol = toneCol(c, 1), outCol = toneCol(c, 3), heat = c.flame;
    const bar = (bx, h, col) => {
      if (h < 1) return;
      rr(ctx, bx, base - h, bw, h, 7); ctx.fillStyle = col; ctx.fill();
      rr(ctx, bx + 5, base - h + 5, 8, Math.max(0, h - 10), 4); ctx.fillStyle = alpha(lighten(col, 0.5), 0.6); ctx.fill();
      rr(ctx, bx, base - h, bw, h, 7); ctx.strokeStyle = darken(col, 0.45); ctx.lineWidth = 3; ctx.stroke();
    };
    // empty frames at full height
    for (const bx of [x, x + 52]) { rr(ctx, bx, base - H, bw, H, 7); ctx.fillStyle = mix(c.bgSurface, c.track, 0.35); ctx.fill(); }
    bar(x, H * k, inCol);
    const ho = H * t.out * k, hh = H * (1 - t.out) * k;
    bar(x + 52, ho, outCol);
    if (hh > 1) {
      rr(ctx, x + 52, base - ho - hh, bw, hh, 7); ctx.fillStyle = heat; ctx.fill();
      ctx.strokeStyle = darken(heat, 0.45); ctx.lineWidth = 3; ctx.stroke();
      pill(ctx, c, 'heat', x + 150, base - H - 20, { size: 24, align: 'right', bg: mix(c.raised, heat, 0.35) });
    }
    ctx.save(); ctx.font = font(c, 700, 24); ctx.fillStyle = c.label; ctx.textAlign = 'center';
    ctx.fillText('in', x + bw / 2, base + 24); ctx.fillText('out', x + 52 + bw / 2, base + 24); ctx.restore();
  }

  _tile(ctx, c, i) {
    const t = TILES[i], b = this._tileAt(i), st = this.stage, lit = this._lit.has(i) || st === 1;
    const k = this._popK(i), sc = 0.6 + 0.4 * outBack(k);
    ctx.save();
    ctx.globalAlpha *= clamp01(k * 2);
    ctx.translate(b.x + b.w / 2, b.y + b.h / 2); ctx.scale(sc, sc); ctx.translate(-b.x - b.w / 2, -b.y - b.h / 2);
    drawCard(ctx, c, b.x, b.y, b.w, b.h, 1, { accent: lit ? toneCol(c, i === 3 ? 5 : 3) : null });
    // a quiet floor band for the machine
    rr(ctx, b.x + 8, b.y + b.h - 18, MACH_W + 10, 10, 5); ctx.fillStyle = mix(c.bgSurface, c.track, 0.5); ctx.fill();
    ctx.save(); if (st === 1) ctx.globalAlpha *= 0.45;
    this._machine(ctx, c, i, { x: b.x + 8, y: b.y + b.h - 14 - MACH_H, w: MACH_W + 10, h: MACH_H });
    ctx.restore();
    pill(ctx, c, t.name, b.x + 12, b.y + 22, { size: 24, align: 'left', bg: c.raised });
    const rx = b.x + MACH_W + 12, colW = b.x + b.w - 8 - rx;
    if (st === 0) {
      this._cell(ctx, c, 'force', t.force, rx, b.y + 76, true, colW);
      this._cell(ctx, c, 'distance', t.dist, rx, b.y + 134, true, colW);
    } else {
      this._bars(ctx, c, t, rx, b.y + 20, this._barK());
    }
    const billBg = lit ? (i === 3 ? mix(c.raised, toneCol(c, 5), 0.45) : mix(c.raised, toneCol(c, 3), 0.45)) : mix(c.bgSurface, c.labelMuted, 0.18);
    ctx.save(); if (!lit) ctx.globalAlpha *= 0.7;
    pill(ctx, c, lit ? t.bill : 'bill: tap', b.x + b.w - 10, b.y + b.h - 20, { size: 24, align: 'right', bg: billBg });
    ctx.restore();
    ctx.restore();
  }

  // ---- beat 2: the crane ----
  _crane(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'sky' });
    drawFloor(ctx, c, GROUND);
    const k = inOutSine(this._liftK());
    const top = BEAM_TOP0 + (BEAM_TOP1 - BEAM_TOP0) * k, hookY = top - HOOK_GAP;
    const cr = drawCrane(ctx, c, { baseX: 122, groundY: GROUND, mastH: 386, jibL: 316, counterL: 92, trolleyX: 330 });
    const sh = cr.trolleySheave, cx = sh.x + sh.r - 2, good = toneCol(c, 3), heat = c.flame;
    // the motor and its gears at the drum: warm glow
    const d = cr.drum;
    ctx.save();
    ctx.beginPath(); ctx.arc(d.x, d.y, 44, 0, Math.PI * 2); ctx.fillStyle = alpha(heat, 0.32); ctx.fill();
    ctx.beginPath(); ctx.arc(d.x, d.y, 30, 0, Math.PI * 2); ctx.fillStyle = alpha(heat, 0.35); ctx.fill();
    ctx.restore();
    drawCable(ctx, c, { pts: [[cr.cableFrom.x, cr.cableFrom.y], [cr.mastTop.x + 24, cr.jibY + 4], [sh.x - sh.r, sh.y - 2]], width: 4, hilite: good });
    drawCable(ctx, c, { pts: [[cx, sh.y], [cx, hookY]], width: 6, hilite: good });
    // ghost of the beam at the start
    ctx.save(); ctx.globalAlpha *= 0.28;
    drawBeam(ctx, c, { cx, top: BEAM_TOP0, w: BEAM_W, h: BEAM_H, slings: false, seed: 3 });
    ctx.restore();
    const hb = drawHookBlock(ctx, c, { x: cx, y: hookY });
    drawBeam(ctx, c, { cx: hb.hookTip.x, top, w: BEAM_W, h: BEAM_H, hook: hb.hookTip, seed: 3 });
    // heat lines rising from the drum
    ctx.save(); ctx.lineCap = 'round';
    for (let j = 0; j < 3; j++) {
      const x0 = d.x + 34 + j * 16, y0 = d.y + 4 - j * 6;
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(x0 + 10, y0 - 8, x0 + 2, y0 - 18, x0 + 12, y0 - 28);
      ctx.strokeStyle = darken(heat, 0.2); ctx.lineWidth = 5; ctx.stroke();
    }
    ctx.restore();
    leader(ctx, 196, d.y + 100, d.x + 20, d.y + 30, darken(heat, 0.2));
    pill(ctx, c, 'hot gears', 241, d.y + 118, { size: 26, align: 'center',   // centred between mast and hook cable
      bg: mix(c.raised, heat, 0.4) });
    // the lift: a bracket from the old beam bottom to the new one
    const bx = cx + BEAM_W / 2 + 26, y0 = BEAM_TOP0 + BEAM_H, y1 = top + BEAM_H;
    if (y0 - y1 > 30) {
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const [w, s] of [[8, darken(good, 0.4)], [4, good]]) {
        ctx.beginPath(); ctx.moveTo(bx - 10, y0); ctx.lineTo(bx, y0); ctx.lineTo(bx, y1); ctx.lineTo(bx - 10, y1);
        ctx.strokeStyle = s; ctx.lineWidth = w; ctx.stroke();
      }
      ctx.restore();
    }
    pill(ctx, c, '20 m', bx + 10, (y0 + y1) / 2, { size: 32, align: 'left', bg: mix(c.raised, good, 0.35), alpha: clamp01(k * 3) });
    // the mass beside the beam (not on it), right of its end, above the lift bracket
    pill(ctx, c, '500 kg', bx + 6, top + BEAM_H / 2 - 4, { size: 26, align: 'left', bg: c.raised });
    leader(ctx, 600, 178, cx + BEAM_W / 2 - 12, top + 4, good, clamp01(k * 2 - 1));
    pill(ctx, c, 'stored in beam', 668, 160, { size: 26, align: 'right', bg: mix(c.raised, good, 0.4), alpha: clamp01(k * 2 - 1) });
    pill(ctx, c, '?', 620, 56, { size: 44, align: 'center', bg: c.accent });
  }

  draw(ctx, c) {
    if (this.stage === 2) { this._crane(ctx, c); return; }
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    for (let i = 0; i < 4; i++) this._tile(ctx, c, i);
    if (this.stage === 0 && this._lit.size === 0) pill(ctx, c, 'tap a machine', 340, 40, { size: 26, align: 'center', bg: c.accent });
    if (this.stage === 1) pill(ctx, c, 'out <= in', 340, 40, { size: 32, align: 'center', bg: mix(c.raised, toneCol(c, 3), 0.4) });
  }
}
