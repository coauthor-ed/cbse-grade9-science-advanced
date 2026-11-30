// MachineBillScene - the price of a bigger force (L03, blk-l03-s06).
// The course winch (R 30 cm, r 3 cm) lifts a 1200 N crate 1 m while a worker turns the handle 5.3 times.
// Beat 0: rim tape 10 m against load tape 1 m. Beat 1: work in = work out = 1200 J, plus a bicycle.
// Beat 2: friction takes a share at the axle: paid 1500 J, delivered 1200 J, efficiency 80% (friction slider).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { pill, drawBackdrop, drawFloor, drawCard, drawShadow, mix, alpha, darken, lighten, inkOn, clamp01,
  inOutSine, outBack, rr, leader } from 'simulations/base/kit/SimLook.js';
import { figureFor, drawFigure, solveFigure, figureMetrics } from 'simulations/base/kit/SimFigure.js';
import { bicycleRig, drawBicycle } from 'simulations/base/kit/SimProps.js';
import { drawWinch, drawLoad, drawForce, toneCol, TONES } from '../shared/MachineKit.js';

const FW = 680, GY = 486;
const WX = 330, WR = 130, AR = 13;                       // wheel and axle drawn to scale: 30 cm : 3 cm
const AXLE_Y = GY - WR - 40;
const R_M = 0.30, r_M = 0.03, EFFORT = 120, LOAD = 1200, RISE_M = 1;
const RIM_M = RISE_M * R_M / r_M;                        // 10 m of rim travel for 1 m of rise
const TURNS = RIM_M / (2 * Math.PI * R_M);               // 5.3 turns
const PXM = 40;                                          // one distance scale: tapes and the crate's rise
const END_DEG = 165;                                     // handle angle (screen deg) where the turn ends
const LOAD_Y0 = 372;                                     // rope end with the crate down
const RUN_S = 3;
const TAPE_X = 170;
const CARD_S = 0.4;                                      // efficiency numbers fade in after the bars finish
const J_PX = 0.2;                                        // bar px per joule (1800 J = 360 px)
const BAR_X = 178;

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

export class MachineBillScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'A worker turns a winch with a wheel of radius 30 cm and an axle of radius 3 cm. A 120 N push at the handle '
    + 'lifts a 1200 N crate. The rim moves 10 m, about 5.3 turns, while the crate rises 1 m. Work in and work out are both 1200 J; '
    + 'with friction at the axle the worker pays 1500 J and the efficiency is 80%.';
  static CONTROLS = [
    { type: 'button', id: 'turn', label: 'Turn the wheel' },
    { type: 'slider', id: 'friction', label: 'Friction', min: 0, max: 600, step: 50, value: 300, suffix: ' J' },
  ];

  constructor(container, config) {
    super(container, config);
    this._fric = 300;
    this._turn = null;                                   // { t, stage } while the wheel turns
    this._e = 1;                                         // eased progress of the last turn (1 = done)
    this._found = false;
    this._pending = false;
    this._done = 1;                                      // seconds since the last turn finished (card numbers wait for it)
  }

  enter(stage) {
    if (stage === 2) this._fric = 300;
    this._found = false;
    this._turn = null;
    this._e = 0; this._done = 0;
    this._pending = true;
    this.after(0.35, () => this._start());
  }

  _start() {
    this._pending = false;
    if (this._turn) return;
    this._turn = { t: 0, stage: this.stage };
    this._e = 0; this._done = 0;
    this.requestUiUpdate?.();
  }

  update(d) {
    const r = this._turn;
    if (!r) { if (this._e >= 1 && this._done < CARD_S) this._done = Math.min(CARD_S, this._done + d); return; }
    r.t += d;
    const p = clamp01(r.t / RUN_S);
    this._e = inOutSine(p);
    if (p >= 1) { this._turn = null; this._e = 1; this.requestUiUpdate?.(); }
  }

  busy() { return !!this._turn || !!this._pending || (this.stage === 2 && this._done < CARD_S); }

  isControlHidden(id) { return id === 'friction' ? this.stage !== 2 : false; }
  isControlDisabled(id) { return id === 'turn' ? !!this._turn : super.isControlDisabled(id); }
  getControlValue(id) { return id === 'friction' ? this._fric : super.getControlValue(id); }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'turn') this._start();
    else if (id === 'friction') {
      this._fric = Math.max(0, Math.min(600, Number(v) || 0));
      if (this._fric === 0 && !this._found && !this._turn) {
        this._found = true;
        this.celebrate(BAR_X + LOAD * J_PX, 96, 16);
      }
    }
    this.animateFor(600);
    this.requestUiUpdate?.();
  }

  testState() {
    const paid = LOAD + (this.stage === 2 ? this._fric : 0);
    return { stage: this.stage, e: Math.round(this._e * 100) / 100, fric: this._fric, paid, out: LOAD,
      rimTape: RIM_M * PXM, loadTape: RISE_M * PXM, turns: Math.round(TURNS * 10) / 10 };
  }

  // ---------------------------------------------------------------- drawing
  draw(ctx, c) {
    const st = this.stage, e = this._e;
    drawBackdrop(ctx, c, 'plain', { setting: 'field' });
    drawFloor(ctx, c, GY);

    const dimWinch = st >= 1;
    const g = this._dimLayer(ctx, dimWinch ? 0.36 : 1, (cx) => this._drawWinchAndWorker(cx, c, e, st));

    if (st === 0) { this._tapes(ctx, c, e); this._forces(ctx, c, g, e); this._turnsChip(ctx, c, e); }
    if (st >= 1) this._bars(ctx, c, e, st);
    if (st === 1) this._bike(ctx, c, e);
    if (st === 2) { this._heat(ctx, c, g); this._effCard(ctx, c, e); }
  }

  /** Draw fn on an offscreen layer and composite it at alpha k, so a dimmed machine does not show its parts through each other. */
  _dimLayer(ctx, k, fn) {
    const cv = ctx.canvas;
    if (k >= 1 || typeof document === 'undefined' || !cv || !ctx.getTransform) {
      ctx.save(); ctx.globalAlpha = k; const r = fn(ctx); ctx.restore(); return r;
    }
    if (!this._off) this._off = document.createElement('canvas');
    const off = this._off;
    if (off.width !== cv.width || off.height !== cv.height) { off.width = cv.width; off.height = cv.height; }
    const o = off.getContext('2d');
    o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, off.width, off.height);
    o.setTransform(ctx.getTransform());
    const r = fn(o);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = k; ctx.drawImage(off, 0, 0); ctx.restore();
    return r;
  }

  _drawWinchAndWorker(ctx, c, e, st) {
    const deg = END_DEG + (1 - e) * TURNS * 360;
    const rise = e * RISE_M * PXM;
    const ropeEnd = LOAD_Y0 - rise;
    const a = (deg * Math.PI) / 180;
    const handle = { x: WX + Math.cos(a) * WR, y: AXLE_Y + Math.sin(a) * WR };
    const grip = { x: handle.x, y: handle.y - 13 };
    const hand = this._handFor(deg, grip);

    drawShadow(ctx, c, WX, GY + 2, WR * 0.9);
    const w = drawWinch(ctx, c, { x: WX, groundY: GY, wheelR: WR, axleR: AR, angle: deg + 45,
      drums: [{ r: AR }], handleOn: 1, ropeLen: ropeEnd - AXLE_Y, hilite: null });
    const lb = drawLoad(ctx, c, { x: w.ropes[0].x, y: ropeEnd, kind: 'crate', w: 78 });
    const box = lb?.box ?? lb;

    const spec = figureFor(this, { role: 'worker', x: 132, y: GY, height: 290, facing: 1, pose: 'pull',
      autoReach: false, mood: st === 0 && this._turn ? 'effort' : 'smile',
      hands: hand });
    const sk = drawFigure(ctx, c, spec, spec.look);
    return { w, box, handle, grip, sk, ropeEnd, rise };
  }

  /** The hands ride the handle while it is in reach; on the far half of a turn each reaches toward it as far as its
   * arm goes. Shoulders come from ONE solve of the end pose (cached), so the feet never move and frames repeat. */
  _handFor(deg, grip) {
    if (!this._sh) {
      const a = (END_DEG * Math.PI) / 180, g = { x: WX + Math.cos(a) * WR, y: AXLE_Y + Math.sin(a) * WR - 13 };
      const spec = figureFor(this, { role: 'worker', x: 132, y: GY, height: 290, facing: 1, pose: 'pull', autoReach: false,
        hands: [{ x: g.x, y: g.y + 7 }, { x: g.x, y: g.y - 8 }] });
      this._sh = solveFigure(spec).joints.fr.sh.map((q) => ({ x: q.x, y: q.y }));
      this._armL = 0.78 * figureMetrics(290).reach;
    }
    return [7, -8].map((off, i) => {
      const s = this._sh[i], t = { x: grip.x, y: grip.y + off }, dx = t.x - s.x, dy = t.y - s.y, d = Math.hypot(dx, dy);
      return d > this._armL ? { x: s.x + (dx * this._armL) / d, y: s.y + (dy * this._armL) / d } : t;
    });
  }

  _tapes(ctx, c, e) {
    const eff = toneCol(c, TONES.effort), ld = toneCol(c, TONES.load);
    drawCard(ctx, c, 16, 12, FW - 32, 128, 1);
    const rows = [
      { y: 48, len: RIM_M, col: eff, label: 'rim moves', read: `${RIM_M} m` },
      { y: 104, len: RISE_M, col: ld, label: 'load rises', read: `${RISE_M} m` },
    ];
    for (const r of rows) {
      ctx.save();
      ctx.font = `800 26px ${c.fontBody}`; ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(r.label, 32, r.y);
      const L = r.len * PXM, x0 = TAPE_X, y0 = r.y - 11, h = 22;
      // tape body: track, then the run's fill
      rr(ctx, x0, y0, L, h, 7); ctx.fillStyle = mix(c.track, c.bgSurface, 0.2); ctx.fill();
      const fw = L * e;
      if (fw > 1) { rr(ctx, x0, y0, Math.max(10, fw), h, 7); ctx.fillStyle = r.col; ctx.fill();
        rr(ctx, x0 + 3, y0 + 3, Math.max(4, fw - 6), 5, 3); ctx.fillStyle = alpha(lighten(r.col, 0.4), 0.8); ctx.fill(); }
      rr(ctx, x0, y0, L, h, 7); ctx.lineWidth = 3; ctx.strokeStyle = darken(c.track, 0.3); ctx.stroke();
      // one tick per metre
      ctx.strokeStyle = darken(c.label, 0.05); ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let m = 0; m <= r.len; m++) {
        const tx = x0 + m * PXM;
        ctx.beginPath(); ctx.moveTo(tx, y0 + h + 3); ctx.lineTo(tx, y0 + h + 11); ctx.stroke();
      }
      ctx.font = `600 40px ${c.fontDisplay}`; ctx.fillStyle = r.col === eff ? darken(eff, 0.25) : darken(ld, 0.15);
      ctx.fillStyle = mix(r.col, c.label, 0.35);
      ctx.fillText(r.read, x0 + L + 14, r.y + 2);
      ctx.restore();
    }
  }

  _forces(ctx, c, g, e) {
    if (e < 1) return;
    const a = (END_DEG * Math.PI) / 180, dir = { x: Math.sin(a), y: -Math.cos(a) };   // handle moves this way as the crate rises
    const ef = drawForce(ctx, c, { x: g.handle.x + 4, y: g.handle.y + 12, dx: dir.x * 54, dy: dir.y * 54, tone: 'effort' });
    // the effort chip just under the arrow tip, in the gap between the worker's front leg and the frame
    const ey = ef.tip.y + 40;
    leader(ctx, ef.tip.x + 4, ey - 18, ef.tip.x + 2, ef.tip.y + 6, darken(toneCol(c, TONES.effort), 0.2), 1);
    pill(ctx, c, `${EFFORT} N`, ef.tip.x + 16, ey, { size: 26, align: 'center', bg: toneCol(c, TONES.effort) });
    if (g.box) {
      const bx = g.box.x0 + g.box.w / 2, by = g.box.y0 + g.box.h, cy = g.box.y0 + g.box.h / 2;
      drawForce(ctx, c, { x: bx, y: cy, dx: 0, dy: GY - 8 - cy, tone: 'load', broken: true });
      // the load chip right of the frame's foot, a short leader back to the arrow
      const ly = GY - 40;
      leader(ctx, 432, ly, bx + 10, ly, darken(toneCol(c, TONES.load), 0.2), 1);
      pill(ctx, c, `${LOAD} N`, 432, ly, { size: 26, align: 'left', bg: toneCol(c, TONES.load) });
      // the 1 m bracket right of the crate top: same scale as the load tape
      const x = g.box.x0 + g.box.w + 18, y1 = g.box.y0, y0 = g.box.y0 + g.rise;
      ctx.save(); ctx.strokeStyle = toneCol(c, TONES.load); ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 8, y1); ctx.lineTo(x + 8, y1); ctx.moveTo(x, y1); ctx.lineTo(x, y0); ctx.moveTo(x - 8, y0); ctx.lineTo(x + 8, y0); ctx.stroke();
      ctx.restore();
      pill(ctx, c, '1 m', x + 18, (y0 + y1) / 2, { size: 26, align: 'left', bg: toneCol(c, TONES.load) });
    }
  }

  _turnsChip(ctx, c, e) {
    const n = (TURNS * e).toFixed(1);
    const x = WX + WR + 30, y = AXLE_Y - WR + 20;
    ctx.save();
    ctx.font = `600 44px ${c.fontDisplay}`; ctx.fillStyle = mix(toneCol(c, TONES.effort), c.label, 0.35);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(n, x, y);
    const nw = ctx.measureText(n).width;
    ctx.font = `800 26px ${c.fontBody}`; ctx.fillStyle = c.label;
    ctx.fillText('turns', x + nw + 10, y + 4);
    ctx.restore();
  }

  _bars(ctx, c, e, st) {
    const fric = st === 2 ? this._fric : 0;
    const eff = toneCol(c, TONES.effort), ld = toneCol(c, TONES.load), heat = c.flame;
    const h = st === 2 ? 168 : 140;
    drawCard(ctx, c, 16, 12, FW - 32, h, 1);
    const rows = [
      { y: 52, label: 'work in', J: LOAD + fric, use: LOAD, col: eff, inside: fric ? '' : `${EFFORT} N x ${RIM_M} m` },
      { y: 112, label: 'work out', J: LOAD, use: LOAD, col: ld, inside: `${LOAD} N x ${RISE_M} m` },
    ];
    for (const r of rows) {
      ctx.save();
      ctx.font = `800 26px ${c.fontBody}`; ctx.fillStyle = c.label; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(r.label, 32, r.y);
      const bh = 46, y0 = r.y - bh / 2, full = r.J * J_PX * e, useW = Math.min(full, r.use * J_PX * e);
      rr(ctx, BAR_X, y0, r.J * J_PX, bh, 9); ctx.fillStyle = mix(c.track, c.bgSurface, 0.35); ctx.fill();
      if (full > 2) {
        rr(ctx, BAR_X, y0, Math.max(14, full), bh, 9); ctx.fillStyle = heat; ctx.fill();
        if (full - useW > 4) {   // the heat slice: warm stripes, so it reads apart from the bar in both themes
          ctx.save(); rr(ctx, BAR_X, y0, Math.max(14, full), bh, 9); ctx.clip();
          ctx.strokeStyle = darken(heat, 0.35); ctx.lineWidth = 6;
          for (let sx = BAR_X + useW - bh; sx < BAR_X + full + bh; sx += 16) { ctx.beginPath(); ctx.moveTo(sx, y0 + bh); ctx.lineTo(sx + bh, y0); ctx.stroke(); }
          ctx.restore();
        }
        rr(ctx, BAR_X, y0, Math.max(14, useW), bh, 9); ctx.fillStyle = r.col; ctx.fill();
        rr(ctx, BAR_X, y0 + bh - 9, Math.max(14, full), 9, [0, 0, 9, 9]); ctx.fillStyle = alpha(darken(r.col, 0.3), 0.45); ctx.fill();
        rr(ctx, BAR_X + 4, y0 + 4, Math.max(6, full - 8), 6, 3); ctx.fillStyle = alpha(lighten(r.col, 0.45), 0.7); ctx.fill();
        rr(ctx, BAR_X, y0, Math.max(14, full), bh, 9); ctx.lineWidth = 3; ctx.strokeStyle = darken(r.col, 0.35); ctx.stroke();
      }
      if (r.inside && e > 0.6) {
        ctx.globalAlpha = clamp01((e - 0.6) / 0.3);
        ctx.font = `800 26px ${c.fontBody}`; ctx.fillStyle = inkOn(c, r.col); ctx.textAlign = 'center';
        ctx.fillText(r.inside, BAR_X + (r.use * J_PX) / 2, r.y + 1);
        ctx.globalAlpha = 1;
      }
      const shown = Math.round(r.J * e / 10) * 10;
      ctx.font = `600 38px ${c.fontDisplay}`; ctx.fillStyle = mix(r.col, c.label, 0.35); ctx.textAlign = 'left';
      ctx.fillText(`${shown} J`, BAR_X + r.J * J_PX + 14, r.y + 2);
      ctx.restore();
    }
    if (fric > 0 && e > 0.5) {
      const x0 = BAR_X + LOAD * J_PX, x1 = BAR_X + (LOAD + fric) * J_PX;
      pill(ctx, c, `heat ${fric} J`, (x0 + x1) / 2, 158, { size: 26, bg: heat, align: 'center', alpha: clamp01((e - 0.5) / 0.3) });
    }
  }

  _bike(ctx, c, e) {
    const k = clamp01(this.age / 0.4), s = outBack(k);
    const bike = bicycleRig({ x: 572, y: GY, forHeight: 180 * (0.6 + 0.4 * s), facing: 1, dist: e * 260, tone: 1 });
    drawShadow(ctx, c, 572, GY + 2, 74);
    drawBicycle(ctx, c, bike);
    pill(ctx, c, 'trades force for speed', 520, GY - 176, { size: 26, align: 'center', bg: toneCol(c, 1) });
  }

  _heat(ctx, c, g) {
    const k = this._fric / 300;
    if (k <= 0) return;
    const ax = WX, ay = AXLE_Y, col = c.flame;
    ctx.save();
    ctx.beginPath(); ctx.arc(ax, ay, AR + 14, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = alpha(col, 0.85); ctx.stroke();
    ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = col;
    const n = Math.min(4, 1 + Math.round(k * 1.5));
    for (let i = 0; i < n; i++) {
      const x = ax - 30 + i * 20, L = 20 + 12 * Math.min(2, k), y0 = ay - AR - 22;
      ctx.beginPath(); ctx.moveTo(x, y0);
      for (let j = 1; j <= 6; j++) ctx.lineTo(x + Math.sin(j * 1.4 + i) * 5, y0 - (L * j) / 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  _effCard(ctx, c, e) {
    const paid = LOAD + this._fric, pct = (LOAD / paid) * 100;
    const exact = Math.abs(pct - Math.round(pct)) < 1e-9;
    const txt = exact ? `${Math.round(pct)}%` : `${pct.toFixed(1)}%`;
    const x = 460, y = 200, w = 204, h = 156;
    drawCard(ctx, c, x, y, w, h, 1, { accent: c.good });
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `800 26px ${c.fontBody}`; ctx.fillStyle = c.label;
    ctx.fillText('efficiency', x + w / 2, y + 30);
    ctx.globalAlpha = e >= 1 ? clamp01(this._done / CARD_S) : 0;   // the numbers land once the bars are full
    ctx.font = `600 ${exact ? 60 : 52}px ${c.fontDisplay}`; ctx.fillStyle = mix(c.good, c.label, 0.3);
    ctx.fillText(txt, x + w / 2, y + 82);
    ctx.font = `700 26px ${c.fontBody}`; ctx.fillStyle = c.label;
    ctx.fillText(`${LOAD} / ${paid}`, x + w / 2, y + 128);
    ctx.restore();
  }
}
