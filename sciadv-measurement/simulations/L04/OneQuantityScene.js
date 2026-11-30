// OneQuantityScene.js - REBUILT 2026-11-12 (wave 1, agent D) as a canvas SimScene with the
// MeasureKit dial (the old DOM card, bar and blank "mg" chip are gone; 3 beats = 3 steps).
// Beats: 0 the sack never changes (one dial scale + sack; tap a name chip, the big reading
// takes that name, needle and sack never move; "5 kg" lit at rest); 1 the chapter in three
// steps (three drawn panels: count, agree, convert; Q = n1u1 = n2u2 below);
// 2 a number needs its unit ("5" with its glowing "kg" chip; a bare "5" with "?").
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, lighten, luma, inkOn, font, rr, pill, drawShadow } from 'simulations/base/kit/SimLook.js';
import { drawSack } from 'simulations/base/kit/SimApparatus.js';
import { drawDialScale, drawStickRow, LB_PER_KG, woodCol, toneCol } from '../shared/MeasureKit.js';

const KG = 5;
const NAMES = [
  { id: 'kg', num: String(KG), unit: 'kg' },
  { id: 'g', num: String(KG * 1000), unit: 'g' },
  { id: 'lb', num: String(Math.round(KG * LB_PER_KG)), unit: 'lb' },
];
const DIAL = { cx: 212, cy: 200, r: 122 };
const COUNTER_Y = 482;
const COL_X = 520;
const CHIP = { w: 196, h: 84, y0: 236, gap: 12 };
const SI = ['m', 'kg', 's', 'A', 'K', 'mol', 'cd'];
const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

export class OneQuantityScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'One rice sack hangs on a dial scale whose needle points at 5 kg and 11 lb. Three name chips, 5 kg, 5000 g and 11 lb, each rename the reading; the needle and the sack never move.';

  constructor(container, cfg) {
    super(container, cfg);
    this._pick = 'kg';
    this._popAt = -10;
  }

  enter() { this._pick = 'kg'; this._popAt = -10; }

  busy() { return this.clock - this._popAt < 0.5; }

  update() {}

  _chipY(i) { return CHIP.y0 + i * (CHIP.h + CHIP.gap) + CHIP.h / 2; }

  pointerDown(p) {
    if (this.stage !== 0) return;
    NAMES.forEach((n, i) => {
      if (Math.abs(p.x - COL_X) <= CHIP.w / 2 && Math.abs(p.y - this._chipY(i)) <= CHIP.h / 2 + 4 && this._pick !== n.id) {
        this._pick = n.id; this._popAt = this.clock; this.animateFor(600);
      }
    });
  }

  draw(ctx, c) {
    const st = this.stage === Number.MAX_SAFE_INTEGER ? 0 : this.stage;
    this._wall(ctx, c);
    if (st === 1) { this._steps(ctx, c); return; }
    this._hanger(ctx, c, DIAL.cx, DIAL.cy - DIAL.r - 30);
    this._dialAndSack(ctx, c, DIAL, 104, 96);
    this._counter(ctx, c);
    if (st === 0) this._names(ctx, c); else this._unit(ctx, c);
  }

  // ---- setting (the shop of BagScalesScene, same wall, beam and counter)
  _wall(ctx, c) {
    const day = luma(c.bgDeep) > 0.5;
    const wall = mix(c.bgSurface, c.gold, day ? 0.12 : 0.18);
    ctx.fillStyle = darken(wall, day ? 0 : 0.35); ctx.fillRect(0, 0, 680, 520);
    for (let x = 0; x < 680; x += 85) {
      ctx.fillStyle = alpha(darken(wall, 0.4), 0.12); ctx.fillRect(x, 0, 3, COUNTER_Y);
      ctx.fillStyle = alpha(lighten(wall, 0.5), 0.18); ctx.fillRect(x + 3, 0, 2, COUNTER_Y);
    }
    const g = ctx.createRadialGradient(140, 60, 20, 140, 60, 520);
    g.addColorStop(0, alpha(lighten(wall, 0.6), day ? 0.35 : 0.12)); g.addColorStop(1, alpha(wall, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, 680, 520);
  }

  _hanger(ctx, c, x, ringY) {      // a wooden beam with a steel hook the dial's top ring hangs on
    const wood = woodCol(c);
    rr(ctx, -10, 8, 420, 24, 8); ctx.fillStyle = darken(wood, 0.3); ctx.fill();
    rr(ctx, -10, 4, 420, 22, 8); ctx.fillStyle = wood; ctx.fill();
    ctx.fillStyle = alpha(lighten(wood, 0.5), 0.6); ctx.fillRect(0, 7, 400, 3);
    ctx.strokeStyle = darken(wood, 0.5); ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, 26); ctx.lineTo(x, ringY - 13); ctx.stroke();
  }

  _dialAndSack(ctx, c, d, sw, sh, o = {}) {
    const k = drawDialScale(ctx, c, { ...d, kg: KG, lbSize: o.lbSize ?? 24, lit: true, ...o });
    drawSack(ctx, c, { x: k.hookBottom.x + 10, y: k.hookBottom.y + sh - 6, w: sw, h: sh, held: true });
  }

  _counter(ctx, c) {
    const wood = woodCol(c);
    drawShadow(ctx, c, 340, COUNTER_Y + 2, 360, 6, 0.6);
    ctx.fillStyle = darken(wood, 0.22); ctx.fillRect(0, COUNTER_Y + 10, 680, 520 - COUNTER_Y);
    rr(ctx, -10, COUNTER_Y, 700, 16, 6); ctx.fillStyle = wood; ctx.fill();
    ctx.fillStyle = alpha(lighten(wood, 0.5), 0.6); ctx.fillRect(0, COUNTER_Y + 2, 680, 3);
    ctx.fillStyle = darken(wood, 0.45); ctx.fillRect(0, COUNTER_Y + 14, 680, 3);
  }

  // a rimmed reading card: number big, unit chip beside it
  _reading(ctx, c, cx, cy, num, unit, o = {}) {
    const w = o.w ?? 230, h = o.h ?? 104, x0 = cx - w / 2, y0 = cy - h / 2;
    const rim = o.rim ?? darken(c.labelMuted, 0.1);
    ctx.save(); ctx.globalAlpha = o.alpha ?? 1;
    rr(ctx, x0, y0 + 6, w, h, 20); ctx.fillStyle = darken(rim, 0.25); ctx.fill();
    rr(ctx, x0, y0, w, h, 20); ctx.fillStyle = c.bgSurface; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = rim; ctx.stroke();
    ctx.fillStyle = alpha(lighten(c.bgSurface, 0.6), 0.7); rr(ctx, x0 + 14, y0 + 6, w - 28, 5, 3); ctx.fill();
    ctx.font = font(c, 700, o.size ?? 64, true); ctx.textBaseline = 'middle';
    const nw = ctx.measureText(num).width;
    ctx.font = font(c, 700, 34, true);
    const uw = ctx.measureText(unit).width + 28, gap = 12, tot = nw + gap + uw, left = cx - tot / 2;
    ctx.font = font(c, 700, o.size ?? 64, true); ctx.textAlign = 'left'; ctx.fillStyle = c.label;
    ctx.fillText(num, left, cy + 3);
    const ux = left + nw + gap, ucol = o.unitCol ?? c.s5;
    if (o.glow) {
      ctx.fillStyle = alpha(ucol, 0.28); rr(ctx, ux - 8, cy - 32, uw + 16, 64, 24); ctx.fill();
    }
    ctx.restore();
    ctx.save(); ctx.globalAlpha = o.alpha ?? 1;
    if (o.dashed) {
      ctx.setLineDash([7, 6]); ctx.lineWidth = 3; ctx.strokeStyle = c.labelMuted;
      rr(ctx, ux, cy - 24, uw, 48, 20); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = font(c, 700, 34, true); ctx.textAlign = 'center'; ctx.fillStyle = c.labelMuted;
      ctx.fillText(unit, ux + uw / 2, cy + 2);
    } else {
      pill(ctx, c, unit, ux, cy, { size: 34, bg: ucol, display: true, align: 'left' });
    }
    ctx.restore();
  }

  // ---- beat 0: three names for one reading
  _names(ctx, c) {
    const n = NAMES.find((v) => v.id === this._pick);
    const u = Math.min(1, (this.clock - this._popAt) / 0.4), pop = 1 + 0.08 * Math.sin(Math.PI * u);
    ctx.save(); ctx.translate(COL_X, 128); ctx.scale(pop, pop);
    this._reading(ctx, c, 0, 0, n.num, n.unit, { w: 250, h: 112, size: 66, unitCol: n.id === 'lb' ? c.s5 : c.accent });
    ctx.restore();
    NAMES.forEach((v, i) => {
      const y = this._chipY(i), on = v.id === this._pick, x0 = COL_X - CHIP.w / 2, y0 = y - CHIP.h / 2;
      const bg = on ? c.accent : c.bgSurface, lip = on ? darken(c.accent, 0.35) : darken(c.labelMuted, 0.15);
      rr(ctx, x0, y0 + 6, CHIP.w, CHIP.h - 4, 22); ctx.fillStyle = lip; ctx.fill();
      rr(ctx, x0, y0, CHIP.w, CHIP.h - 4, 22); ctx.fillStyle = bg; ctx.fill();
      if (!on) { ctx.lineWidth = 2.5; ctx.strokeStyle = lip; ctx.stroke(); }
      ctx.font = font(c, 700, 36, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = on ? inkOn(c, c.accent) : c.label;
      ctx.fillText(v.num + ' ' + v.unit, COL_X, y - 2);
    });
  }

  // ---- beat 2: a number needs its unit
  _unit(ctx, c) {
    this._reading(ctx, c, COL_X, 150, String(KG), 'kg', { w: 250, h: 120, size: 76, unitCol: c.accent, glow: true });
    this._reading(ctx, c, COL_X, 330, String(KG), '?', { w: 250, h: 104, size: 64, dashed: true, alpha: 0.75 });
  }

  // ---- beat 1: the chapter in three steps, three drawn panels
  _steps(ctx, c) {
    const P = [{ x: 14, t: 'count' }, { x: 236, t: 'agree' }, { x: 458, t: 'convert' }], pw = 208, py = 36, ph = 318;
    P.forEach((p, i) => {
      rr(ctx, p.x, py + 6, pw, ph, 22); ctx.fillStyle = darken(c.labelMuted, 0.2); ctx.fill();
      rr(ctx, p.x, py, pw, ph, 22); ctx.fillStyle = c.bgSurface; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = darken(c.labelMuted, 0.1); ctx.stroke();
      // step number disc + word
      ctx.beginPath(); ctx.arc(p.x + 30, py + 32, 18, 0, Math.PI * 2); ctx.fillStyle = toneCol(c, i + 1); ctx.fill();
      ctx.font = font(c, 700, 26, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = inkOn(c, toneCol(c, i + 1)); ctx.fillText(String(i + 1), p.x + 30, py + 33);
      ctx.textAlign = 'left'; ctx.fillStyle = c.label; ctx.font = font(c, 700, 30, true);
      ctx.fillText(p.t, p.x + 58, py + 33);
    });
    this._panelCount(ctx, c, P[0].x, py + 64, pw);
    this._panelRack(ctx, c, P[1].x, py + 64, pw);
    this._panelDial(ctx, c, P[2].x, py + 64, pw);
    this._formula(ctx, c, 340, 436);
  }

  _panelCount(ctx, c, x, y, w) {        // a stretch of wall, sticks counted along its foot
    const wx = x + 14, ww = w - 28, wh = 200, day = luma(c.bgDeep) > 0.5;
    const wall = mix(c.bgSurface, c.gold, day ? 0.2 : 0.25);
    rr(ctx, wx, y, ww, wh, 10); ctx.fillStyle = wall; ctx.fill();
    ctx.fillStyle = mix(wall, c.s3, 0.3); ctx.fillRect(wx, y + wh - 70, ww, 54);
    ctx.fillStyle = darken(wall, 0.3); ctx.fillRect(wx, y + wh - 16, ww, 16);
    drawStickRow(ctx, c, { x: wx + 6, y: y + wh - 34, unitLen: 34, count: 5, tone: 1, thick: 22, highlight: 0 });
    ctx.font = font(c, 700, 40, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c.label;
    ctx.fillText('1, 2, 3', x + w / 2, y + 64);
  }

  _panelRack(ctx, c, x, y, w) {         // the seven SI base units in one wooden rack
    const wood = woodCol(c), rx = x + 12, rw = w - 24, rh = 230;
    rr(ctx, rx, y, rw, rh, 12); ctx.fillStyle = darken(wood, 0.15); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = darken(wood, 0.45); ctx.stroke();
    ctx.font = font(c, 700, 30, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = inkOn(c, darken(wood, 0.15)); ctx.fillText('SI', x + w / 2, y + 24);
    const bw = 76, bh = 40, gx = 12;
    SI.forEach((u, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const bx = i === 6 ? x + w / 2 - bw / 2 : rx + 12 + col * (bw + gx), by = y + 48 + row * (bh + 8);
      rr(ctx, bx, by + 4, bw, bh, 10); ctx.fillStyle = darken(toneCol(c, (i % 8) + 1), 0.3); ctx.fill();
      rr(ctx, bx, by, bw, bh, 10); ctx.fillStyle = toneCol(c, (i % 8) + 1); ctx.fill();
      ctx.font = font(c, 700, 26, true); ctx.fillStyle = inkOn(c, toneCol(c, (i % 8) + 1));
      ctx.fillText(u, bx + bw / 2, by + bh / 2 + 1);
    });
  }

  _panelDial(ctx, c, x, y, w) {         // the dial: one sack, two names
    drawDialScale(ctx, c, { cx: x + w / 2, cy: y + 136, r: 86, kg: KG, numberSize: 26, kgEvery: 5, lbSize: 24, lbEvery: 5, lit: true });
  }

  _formula(ctx, c, cx, cy) {             // Q = n1u1 = n2u2 with real subscripts
    const parts = [['Q = n', ''], ['', '1'], ['u', ''], ['', '1'], [' = n', ''], ['', '2'], ['u', ''], ['', '2']];
    const big = 46, sub = 28;
    let w = 0;
    for (const [t, s] of parts) { ctx.font = font(c, 700, t ? big : sub, true); w += ctx.measureText(t || s).width; }
    const bw = w + 60, x0 = cx - bw / 2;
    rr(ctx, x0, cy - 40 + 6, bw, 80, 22); ctx.fillStyle = darken(c.accent, 0.35); ctx.fill();
    rr(ctx, x0, cy - 40, bw, 80, 22); ctx.fillStyle = mix(c.bgSurface, c.accent, 0.14); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = darken(c.accent, 0.2); ctx.stroke();
    let x = cx - w / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = c.label;
    for (const [t, s] of parts) {
      ctx.font = font(c, 700, t ? big : sub, true);
      ctx.fillText(t || s, x, t ? cy + 16 : cy + 26);
      x += ctx.measureText(t || s).width;
    }
  }

  testState() {
    return { stage: this.stage, pick: this._pick, kg: KG, lb: Math.round(KG * LB_PER_KG * 10) / 10, err: null };
  }
}
