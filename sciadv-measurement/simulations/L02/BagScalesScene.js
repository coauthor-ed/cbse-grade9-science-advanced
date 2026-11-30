// BagScalesScene.js - REBUILT 2026-11-12 (wave 1, agent D): the old scene hung one sack
// between two dials that both read the full load (wrong physics). Now: ONE hanging dial
// scale (MeasureKit drawDialScale: kg ring inside, lb ring outside, ONE needle), held up by
// a shopkeeper behind the shop counter, one rice sack on its hook.
// Beats: 0 one scale, two rings (5 kg = 11 lb); 1 swap the sack (preset: the 2 kg sack,
// needle swings 0.6 s on entry; the drawn Swap button toggles 5 kg / 2 kg);
// 2 both numbers are right (back to 5 kg, tag 1 kg = 2.2 lb, a buyer who says lb).
// State comes from the beat only; readings are always computed from LB_PER_KG.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, lighten, luma, inkOn, font, rr, pill, speechBubble, drawShadow } from 'simulations/base/kit/SimLook.js';
import { drawSack } from 'simulations/base/kit/SimApparatus.js';
import { drawFigure, figureFor } from 'simulations/base/kit/SimFigure.js';
import { drawDialScale, LB_PER_KG, woodCol } from '../shared/MeasureKit.js';

const DIAL = { cx: 300, cy: 223, r: 115 };
const HAND = { x: DIAL.cx, y: DIAL.cy - DIAL.r - 30 };     // the dial's top ring
const COUNTER_Y = 482;
const SACKS = { big: { kg: 5, w: 108, h: 98 }, small: { kg: 2, w: 78, h: 70 } };
const CARD = { x: 515, w: 176, h: 92, kgY: 132, lbY: 300 };
const BTN = { x: 515, y: 414, w: 176, h: 84 };
const SWING_S = 0.6;
const fmt = (v) => String(Math.round(v * 10) / 10);
const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];

export class BagScalesScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A shopkeeper holds up one dial scale with a rice sack on its hook. The dial has a kilogram ring inside and a pound ring outside, and one needle points at both: 5 kg and 11 lb. A Swap button hangs a 2 kg sack instead: 2 kg and 4.4 lb.';

  constructor(container, cfg) {
    super(container, cfg);
    this._sack = 'big';
    this._from = 5;            // needle start of the current swing (kg)
    this._t0 = -10;            // clock time the current swing began
  }

  // Beat 0 and 2: the 5 kg sack, settled. Beat 1: the 2 kg sack, the needle swings in.
  enter(stage) {
    if (stage === 1) { this._sack = 'small'; this._swing(5); } else { this._sack = 'big'; this._from = 5; this._t0 = -10; }
  }

  _swing(from) {
    this._from = from;
    this._t0 = this.clock;
    this.animateFor(1200);
  }

  _kgNow() {
    const target = SACKS[this._sack].kg, t = this.clock - this._t0;
    if (t >= SWING_S * 1.4) return target;
    const k = Math.exp(-6 * t) * Math.cos(9 * t);
    return target + (this._from - target) * k;
  }

  _sway() {                    // the sack swings a little on its hook after a swap
    const t = this.clock - this._t0;
    if (t >= SWING_S * 1.6) return 0;
    return 0.12 * Math.exp(-4 * t) * Math.sin(10 * t);
  }

  busy() { return this.clock - this._t0 < SWING_S * 1.6; }

  update() {}

  _swap() {
    if (this.stage !== 1) return;
    const from = this._kgNow();
    this._sack = this._sack === 'big' ? 'small' : 'big';
    this._swing(from);
  }

  draw(ctx, c, t) {
    const st = this.stage === Number.MAX_SAFE_INTEGER ? 0 : this.stage;
    const kg = this._kgNow(), lb = kg * LB_PER_KG;
    this._room(ctx, c, st);
    // the shopkeeper behind the counter, near hand on the dial's top ring
    const keeper = figureFor(this, {
      role: 'shopkeeper', pose: 'reach-up', x: 167, y: 514, height: 488, facing: 1,
      hands: [{ x: HAND.x - 6, y: HAND.y - 2 }, { x: 196, y: 330 }], autoReach: false, mood: 'smile',
    });
    // the whole person first, then the dial in front: the arm runs behind the case, the
    // fingers close round the top ring, and no kg or lb number is ever under the sleeve
    drawFigure(ctx, c, keeper, { ...keeper.look, t: 0 });
    this._dialAndSack(ctx, c, kg);
    if (st === 2) this._buyer(ctx, c);
    this._counter(ctx, c, st);
    // readings beside the dial: the biggest things after the dial
    this._card(ctx, c, fmt(kg), 'kg', CARD.kgY, false);
    this._card(ctx, c, fmt(lb), 'lb', CARD.lbY, true);
    if (st === 2) {
      pill(ctx, c, '1 kg = 2.2 lb', CARD.x, (CARD.kgY + CARD.lbY) / 2, { size: 28, bg: c.accent, display: true });
      speechBubble(ctx, c, 'kg', 48, 168, 112, 118, { size: 30, display: true });
    }
    if (st === 1) this._button(ctx, c);
  }

  _room(ctx, c, st) {
    const day = luma(c.bgDeep) > 0.5;
    const wall = mix(c.bgSurface, c.gold, day ? 0.12 : 0.18);
    ctx.fillStyle = darken(wall, day ? 0 : 0.35); ctx.fillRect(0, 0, 680, 520);
    // planks, lit from the top left
    for (let x = 0; x < 680; x += 85) {
      ctx.fillStyle = alpha(darken(wall, 0.4), 0.12); ctx.fillRect(x, 0, 3, COUNTER_Y);
      ctx.fillStyle = alpha(lighten(wall, 0.5), 0.18); ctx.fillRect(x + 3, 0, 2, COUNTER_Y);
    }
    const g = ctx.createRadialGradient(140, 60, 20, 140, 60, 520);
    g.addColorStop(0, alpha(lighten(wall, 0.6), day ? 0.35 : 0.12)); g.addColorStop(1, alpha(wall, 0));
    ctx.fillStyle = g; ctx.fillRect(0, 0, 680, 520);
    // a shelf of rice sacks behind, dimmed: the shop, not the subject
    ctx.save(); ctx.globalAlpha = 0.55;
    const sy = 236;
    rr(ctx, 586, sy, 94, 14, 5); ctx.fillStyle = darken(woodCol(c), 0.1); ctx.fill();
    rr(ctx, 586, sy + 10, 94, 6, 3); ctx.fillStyle = darken(woodCol(c), 0.4); ctx.fill();
    drawSack(ctx, c, { x: 612, y: sy, w: 46, h: 54 });
    drawSack(ctx, c, { x: 656, y: sy, w: 44, h: 50 });
    ctx.restore();
  }

  _dialAndSack(ctx, c, kg) {
    const d = drawDialScale(ctx, c, { ...DIAL, kg, lbSize: 24, lit: true });
    const s = SACKS[this._sack], hx = d.hookBottom.x + 10, hy = d.hookBottom.y;
    ctx.save();
    ctx.translate(hx, hy); ctx.rotate(this._sway()); ctx.translate(-hx, -hy);
    drawSack(ctx, c, { x: hx, y: hy + s.h - 6, w: s.w, h: s.h, held: true });
    ctx.restore();
  }

  _counter(ctx, c, st) {
    const wood = woodCol(c);
    drawShadow(ctx, c, 340, COUNTER_Y + 2, 360, 6, 0.6);
    ctx.fillStyle = darken(wood, 0.22); ctx.fillRect(0, COUNTER_Y + 10, 680, 520 - COUNTER_Y);
    ctx.fillStyle = alpha(darken(wood, 0.5), 0.35);
    for (let x = 40; x < 680; x += 120) ctx.fillRect(x, COUNTER_Y + 18, 3, 520);
    rr(ctx, -10, COUNTER_Y, 700, 16, 6); ctx.fillStyle = wood; ctx.fill();
    ctx.fillStyle = alpha(lighten(wood, 0.5), 0.6); ctx.fillRect(0, COUNTER_Y + 2, 680, 3);
    ctx.fillStyle = darken(wood, 0.45); ctx.fillRect(0, COUNTER_Y + 14, 680, 3);
  }

  _buyer(ctx, c) {
    const b = figureFor(this, { role: 'adult', pose: 'stand', x: 630, y: 514, height: 440, facing: -1, i: 3, mood: 'think' });
    drawFigure(ctx, c, b, { ...b.look, t: 0 });
    speechBubble(ctx, c, 'lb?', 600, 52, 628, 92, { size: 30, display: true });
  }

  _card(ctx, c, num, unit, cy, isLb) {
    const x0 = CARD.x - CARD.w / 2, y0 = cy - CARD.h / 2;
    const tint = isLb ? mix(c.bgSurface, c.s5, 0.22) : c.bgSurface;
    const rim = isLb ? darken(c.s5, 0.2) : darken(c.labelMuted, 0.1);
    rr(ctx, x0, y0 + 5, CARD.w, CARD.h, 18); ctx.fillStyle = darken(rim, 0.25); ctx.fill();
    rr(ctx, x0, y0, CARD.w, CARD.h, 18); ctx.fillStyle = tint; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = rim; ctx.stroke();
    ctx.fillStyle = alpha(lighten(tint, 0.6), 0.7); rr(ctx, x0 + 14, y0 + 6, CARD.w - 28, 5, 3); ctx.fill();
    ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
    ctx.font = font(c, 700, 62, true); ctx.fillStyle = c.label;
    ctx.fillText(num, CARD.x + 26, cy + 3);
    ctx.textAlign = 'left'; ctx.font = font(c, 700, 40, true); ctx.fillStyle = isLb ? (c.s5ink ?? c.label) : c.labelMuted;
    ctx.fillText(unit, CARD.x + 36, cy + 7);
  }

  _button(ctx, c) {
    const { x, y, w, h } = BTN, x0 = x - w / 2, y0 = y - h / 2;
    rr(ctx, x0, y0 + 7, w, h - 4, 20); ctx.fillStyle = darken(c.accent, 0.35); ctx.fill();
    rr(ctx, x0, y0, w, h - 4, 20); ctx.fillStyle = c.accent; ctx.fill();
    ctx.fillStyle = alpha(lighten(c.accent, 0.6), 0.5); rr(ctx, x0 + 16, y0 + 7, w - 32, 6, 3); ctx.fill();
    ctx.font = font(c, 700, 36, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = inkOn(c, c.accent);
    ctx.fillText('Swap', x, y - 1);
  }

  pointerDown(p) {
    if (this.stage === 1 && Math.abs(p.x - BTN.x) <= BTN.w / 2 + 6 && Math.abs(p.y - BTN.y) <= BTN.h / 2 + 6) this._swap();
  }

  testState() {
    const kg = Math.round(this._kgNow() * 10) / 10;
    return { stage: this.stage, sack: this._sack, kg, lb: Math.round(kg * LB_PER_KG * 10) / 10, settled: !this.busy(), err: null };
  }
}
