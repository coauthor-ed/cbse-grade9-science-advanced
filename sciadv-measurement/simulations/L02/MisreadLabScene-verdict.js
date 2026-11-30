// MisreadLabScene-verdict.js - measurement L02 s03 (2 beats): a rod far too short.
// Rebuilt 2026-11-12 as a drawn canvas scene on MisreadLabScene's parts (extends it).
// One lab bench, close up, 250 px per metre. Both rods lie on ONE shared metre scale, left ends
// at 0: Lab 1's 2 m rod (500 px) and Lab 2's 2 ft rod (0.6096 m = 152.4 px, 0.3048 of it).
// b0: Lab 2's worker lifts the cloth (0.6 s); a bracket over the long rod marks thirds.
// b1: the rods dim a little; the labels stay lit with their unit parts glowing; one tag.
import { alpha, clamp01, inOutSine, outBack, pill, lerp } from 'simulations/base/kit/SimLook.js';
import { drawMetreScale, drawRod } from '../shared/MeasureKit.js';
import { MisreadLabScene } from './MisreadLabScene.js';

const PPM = 250, S0 = 34, BT = 384;
const FT_M = 0.3048 * 2;                 // 2 ft in metres = 0.6096
const LONG_Y = 284, SHORT_Y = 326, SCALE_Y = 346;
const LIFT_DELAY = 0.3, LIFT_S = 0.6;
const MAP2 = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];

export class MisreadLabSceneVerdict extends MisreadLabScene {
  static BEAT_STEP_MAP = MAP2;
  static ARIA_LABEL = 'The cloth is lifted. Two rods lie on one metre scale with their left ends at 0: Lab 1\'s rod is 2 m; Lab 2\'s rod is 2 ft, about 0.61 m, only about a third as long. Then the units m and ft glow: a measurement is a number and its unit together.';

  busy() { return this.stage === 0 && this.age < LIFT_DELAY + LIFT_S + 0.6; }

  draw(ctx, c) {
    const st = this.stage === Number.MAX_SAFE_INTEGER ? 0 : Math.max(0, Math.min(1, this.stage | 0));
    const room = { x: 0, y: 0, w: 680, h: 520, floor: 610, ppm: PPM };
    this._room(ctx, c, room, null);
    const u = st === 0 ? inOutSine(clamp01((this.age - LIFT_DELAY) / LIFT_S)) : 1;
    const L = 2 * PPM, Ls = FT_M * PPM, x1 = S0 + L;

    // the worker behind the bench, hands up holding the cloth
    const hand = { x: 590, y: lerp(BT - 26, 300, u) };
    this._worker(ctx, c, {
      x: 634, y: room.floor, h: 1.7 * PPM, facing: -1, i: 4, pose: 'stand',
      hands: [{ x: hand.x, y: hand.y }, { x: hand.x - 14, y: hand.y + 6 }],
    });
    this._bench(ctx, c, 24, 664, BT, room.floor);

    // guides: zero line and the thirds, behind the rods
    const thirds = [1 / 3, 2 / 3].map((k) => S0 + L * k);
    ctx.save();
    ctx.setLineDash([6, 7]); ctx.lineWidth = 3;
    ctx.strokeStyle = alpha(c.labelMuted, 0.75);
    for (const gx of [S0, ...thirds]) { ctx.beginPath(); ctx.moveTo(gx, 244); ctx.lineTo(gx, SCALE_Y); ctx.stroke(); }
    ctx.restore();

    drawMetreScale(ctx, c, { x: S0, y: SCALE_Y, len: PPM, metres: 2, thick: 34, numbersEvery: 20, numberSize: 24 });
    drawRod(ctx, c, { x: S0, y: LONG_Y, len: L, thick: 20 });
    if (u > 0.05) drawRod(ctx, c, { x: S0, y: SHORT_Y, len: Ls, thick: 20 });

    // the cloth: covers the short rod's row, then is lifted into the worker's hands
    const cx0 = lerp(36, hand.x - 30, u), cx1 = lerp(hand.x + 10, hand.x + 26, u);
    const ctop = lerp(SHORT_Y - 20, hand.y - 6, u), cbot = lerp(SHORT_Y + 22, hand.y + 120, u);
    this._cloth(ctx, c, cx0, cx1, ctop, cbot);

    // the thirds bracket over the long rod (b0), first third lit
    const by = 252, show = st === 0 ? clamp01((this.age - LIFT_DELAY - LIFT_S) / 0.5) : 1;
    ctx.save();
    ctx.globalAlpha = show;
    ctx.lineCap = 'round';
    ctx.strokeStyle = alpha(c.label, 0.7); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(S0, by); ctx.lineTo(x1, by); ctx.stroke();
    for (const gx of [S0, ...thirds, x1]) { ctx.beginPath(); ctx.moveTo(gx, by - 10); ctx.lineTo(gx, by + 10); ctx.stroke(); }
    ctx.strokeStyle = c.s2; ctx.lineWidth = 9;
    if (st === 0) { ctx.shadowColor = alpha(c.s2, 0.8); ctx.shadowBlur = 14; }
    ctx.beginPath(); ctx.moveTo(S0 + 4, by); ctx.lineTo(thirds[0] - 4, by); ctx.stroke();
    ctx.restore();

    if (st === 1) this._dim(ctx, c, { x: 0, y: 0, w: 680, h: 520 }, 0.4);

    // labels: "about 1/3", "2 m" over the long rod; "2 ft = 0.61 m" beside the short rod
    const sz = 44, glow = st === 1;
    const unit = (t) => ({ t, col: glow ? c.s4ink : c.label, glow: glow ? c.annot : null });
    const num = (t) => ({ t, col: c.label });
    ctx.save(); ctx.globalAlpha = st === 0 ? show : 1;
    if (st === 0) this._text(ctx, c, 'about 1/3', (S0 + thirds[0]) / 2, 214, 30, c.s2ink);
    this._runs(ctx, c, [num('2'), unit('m')], (thirds[0] + x1) / 2, 208, sz);
    const pop = st === 0 ? outBack(clamp01((this.age - LIFT_DELAY - LIFT_S) / 0.5)) : 1;
    ctx.translate(S0 + Ls + 22, SHORT_Y); ctx.scale(pop, pop);
    this._runs(ctx, c, [num('2'), unit('ft'), num('='), num('0.61'), unit('m')], 0, 0, 36, { align: 'left' });
    ctx.restore();

    if (st === 1) {
      const k = outBack(clamp01((this.age - 0.2) / 0.5));
      ctx.save(); ctx.translate(340, 120); ctx.scale(k, k);
      pill(ctx, c, 'number + unit', 0, 0, { size: 34, bg: c.annot, align: 'center', display: true });
      ctx.restore();
    }
  }

  testState() {
    return { stage: this.stage, ratio: FT_M / 2, longPx: 2 * PPM, shortPx: FT_M * PPM };
  }
}
