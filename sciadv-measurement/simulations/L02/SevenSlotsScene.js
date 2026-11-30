// SevenSlotsScene - blk-l02-s07 (explain, 3 beats). The course unit rack (shared/UnitRack.js)
// on a lab wall. b0 fixed sets: seven empty cubbies, the length, mass and time plates lit,
// "one unit each". b1 CGS, FPS, MKS: three system tabs above the rack; CGS at rest; a tap
// drops that system's three blocks in (the s block never moves: every system keeps it).
// b2 the same second: MKS in place, the s block glows, the four other slots ask "?".
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, darken, lighten, inkOn, font, clamp01, rr, pill } from 'simulations/base/kit/SimLook.js';
import { drawLabWall, drawRack, slotsBox, arrive } from '../shared/UnitRack.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const SYSTEMS = { CGS: ['cm', 'g', 's'], FPS: ['ft', 'lb', 's'], MKS: ['m', 'kg', 's'] };
const NAMES = ['CGS', 'FPS', 'MKS'];
const RACK = { x: 6, y: 120 };
const TAB = { w: 150, h: 84, gap: 20, y: 14 };
const tabX = (k) => 340 - (3 * TAB.w + 2 * TAB.gap) / 2 + k * (TAB.w + TAB.gap);

export class SevenSlotsScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A wooden unit rack with seven cubbies on a lab wall. Length, mass and time are named. Tap CGS, FPS or MKS to drop that system\'s three unit blocks in; the second stays the same in all three, and four slots stay empty.';
  static CONTROLS = [];

  constructor(container, config) {
    super(container, config);
    this._sys = 'CGS';
    this._prev = null;
    this._swapAt = 0;
  }

  enter(stage) {
    this._sys = stage === 2 ? 'MKS' : 'CGS';
    this._prev = null;
    this._swapAt = 0;           // age at which the current blocks start dropping
  }

  _pick(name) {
    if (this.stage !== 1 || name === this._sys) return;
    this._prev = this._sys;
    this._sys = name;
    this._swapAt = this.age;
    this.animateFor(1600);
  }

  update() {}

  busy() { return this.age - this._swapAt < 1.4; }

  pointerDown(p) {
    if (this.stage !== 1) return;
    if (p.y < TAB.y - 8 || p.y > TAB.y + TAB.h + 8) return;
    NAMES.forEach((n, k) => { if (p.x >= tabX(k) - 6 && p.x <= tabX(k) + TAB.w + 6) this._pick(n); });
  }

  _slotStates() {
    const st = this.stage, age = this.age;
    const slots = [];
    for (let i = 0; i < 7; i++) {
      if (i < 3) {
        const s = { named: true, lit: 1, empty: 'dashed' };
        if (st >= 1) {
          const units = SYSTEMS[this._sys];
          s.unit = units[i];
          const same = this._prev && SYSTEMS[this._prev][i] === units[i];
          const t0 = this._swapAt + (this._prev ? 0.2 : 0.15) + i * 0.12;
          s.drop = same ? 1 : arrive(age, t0, 0.55);
          if (st === 2) {
            s.glow = i === 2 ? clamp01((age - 0.5) / 0.4) : 0;
            s.dim = i === 2 ? 0 : 0.45;
            s.ring = i === 2 ? clamp01((age - 0.5) / 0.4) : 0;
          }
        }
        slots.push(s);
      } else {
        slots.push(st === 2 ? { empty: 'ask', dim: 0 } : { empty: 'blank', dim: 0.55 });
      }
    }
    return slots;
  }

  draw(ctx, c) {
    drawLabWall(ctx, c, { tileTop: 310, benchY: 474 });
    const slots = drawRack(ctx, c, { x: RACK.x, y: RACK.y, slots: this._slotStates() });
    if (this.stage === 0) this._drawBrace(ctx, c, slots);
    if (this.stage === 1) this._drawTabs(ctx, c);
    if (this.stage === 2) this._drawShared(ctx, c, slots);
  }

  _drawBrace(ctx, c, slots) {
    const b = slotsBox(slots, 0, 2);
    const y = b.y0 - 14;
    const k = clamp01(this.age / 0.5);
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.strokeStyle = c.gold; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(b.x0 + 8, y + 8); ctx.lineTo(b.x0 + 8, y); ctx.lineTo(b.x1 - 8, y); ctx.lineTo(b.x1 - 8, y + 8);
    ctx.moveTo((b.x0 + b.x1) / 2, y); ctx.lineTo((b.x0 + b.x1) / 2, y - 12);
    ctx.stroke();
    ctx.restore();
    pill(ctx, c, 'one unit each', (b.x0 + b.x1) / 2, 56, { size: 30, bg: c.gold, display: true, alpha: k });
  }

  _drawTabs(ctx, c) {
    NAMES.forEach((n, k) => {
      const x = tabX(k), on = n === this._sys;
      const bg = on ? c.accent : c.raised;
      rr(ctx, x, TAB.y + 6, TAB.w, TAB.h, 18); ctx.fillStyle = darken(bg, 0.4); ctx.fill();
      rr(ctx, x, TAB.y + (on ? 3 : 0), TAB.w, TAB.h, 18); ctx.fillStyle = bg; ctx.fill();
      rr(ctx, x + 10, TAB.y + (on ? 7 : 4), TAB.w - 20, 6, 3); ctx.fillStyle = alpha(lighten(bg, 0.4), 0.7); ctx.fill();
      if (!on) { ctx.lineWidth = 3; ctx.strokeStyle = alpha(c.stroke, 0.8); rr(ctx, x, TAB.y, TAB.w, TAB.h, 18); ctx.stroke(); }
      ctx.font = font(c, 700, 40, true);
      ctx.fillStyle = on ? inkOn(c, bg) : c.label;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(n, x + TAB.w / 2, TAB.y + TAB.h / 2 + (on ? 5 : 2));
    });
  }

  _drawShared(ctx, c, slots) {
    const s = slots[2];
    const k = clamp01((this.age - 0.4) / 0.5);
    const cx = s.cub.x + s.cub.w / 2;
    pill(ctx, c, 'CGS  FPS  MKS', cx, 62, { size: 26, bg: c.gold, display: true, alpha: k });
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.strokeStyle = c.gold; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, 84); ctx.lineTo(cx, s.cub.y - 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 9, s.cub.y - 19); ctx.lineTo(cx, s.cub.y - 9); ctx.lineTo(cx + 9, s.cub.y - 19); ctx.stroke();
    ctx.restore();
  }

  testState() {
    return { stage: this.stage, system: this.stage >= 1 ? this._sys : null, filled: this.stage >= 1 ? 3 : 0, empty: this.stage >= 1 ? 4 : 7 };
  }
}
