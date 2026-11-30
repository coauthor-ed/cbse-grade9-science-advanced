// MeasureAtWorkScene.js - measurement L01 s00: three people measure at work.
// b0: a tailor lays a tape along cloth (3 m), a doctor reads a clinical thermometer
// (38.5 degC), a shopkeeper weighs rice on a hanging dial scale (5 kg); one reading chip each.
// b1: the unit parts lift off the chips and fade to dashed ghosts; bare numbers with "?" stay.
// New 2026-11-11 (agent B) on the course cast ../shared/MeasureKit.js.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, darken, lighten, font, rr, outBack } from 'simulations/base/kit/SimLook.js';
import { figureFor, drawFigure } from 'simulations/base/kit/SimFigure.js';
import { drawSack } from 'simulations/base/kit/SimApparatus.js';
import {
  drawClassroom, drawDialScale, drawThermometer, toneCol, woodCol,
} from '../shared/MeasureKit.js';

const PXM = 96;                 // px per metre for people and furniture
const FLOOR = 404, FEET = 452;
const CHIP_Y = 78;              // chip centre line
const TT = FEET - 0.8 * PXM;    // cutting-table top
const LIFT_AT = 0.35, LIFT_S = 0.6;
const STATIONS = [
  { cx: 113, num: '3', unit: 'm', tone: 1 },
  { cx: 340, num: '38.5', unit: '\u00b0C', tone: 6 },
  { cx: 567, num: '5', unit: 'kg', tone: 3 },
];
const MAP2 = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];

export class MeasureAtWorkScene extends SimScene {
  static BEAT_STEP_MAP = MAP2;
  static NOTE_STAGE = -1;
  static IRIS = false;
  static ARIA_LABEL = 'Three people at work. A tailor lays a measuring tape along cloth on a table: 3 m. A doctor reads a clinical thermometer: 38.5 degrees Celsius. A shopkeeper weighs a sack of rice on a hanging dial scale: 5 kg. Then the units are taken away and only 3, 38.5 and 5 are left, each with a question mark.';

  _st() { return this.stage === Number.MAX_SAFE_INTEGER ? 0 : Math.max(0, Math.min(1, this.stage | 0)); }

  enter() { if (this._st() === 1) this.animateFor((LIFT_AT + LIFT_S) * 1000 + 400); }

  busy() { return this._st() === 1 && this.age < LIFT_AT + LIFT_S; }

  _person(ctx, c, role, i, o) {
    const spec = figureFor(this, { role, scale: PXM, x: o.x, y: FEET, facing: o.facing, pose: o.pose ?? 'stand', i, autoReach: false, hands: o.hands, look: o.look });
    return drawFigure(ctx, c, spec, spec.look);
  }

  draw(ctx, c) {
    const st = this._st();
    drawClassroom(ctx, c, { x0: 0, x1: 680, floorY: FLOOR, wallTop: 14, bottom: 520, side: 22 });
    this._tailor(ctx, c);
    this._doctor(ctx, c);
    this._shop(ctx, c);
    const u = st === 1 ? Math.max(0, Math.min(1, (this.age - LIFT_AT) / LIFT_S)) : 0;
    if (st === 1) {               // people and tools step back; the numbers stay bright
      ctx.fillStyle = alpha(c.bgSurface, 0.42 * Math.min(1, u * 2));
      ctx.fillRect(0, 0, 680, 520);
    }
    STATIONS.forEach((s, i) => this._chip(ctx, c, s, st, u, i));
  }

  // --- tailor: cutting table, cloth, a tape laid along it, a tape round the neck ---
  _tailor(ctx, c) {
    const wood = woodCol(c), x0 = 14, x1 = 196;
    ctx.fillStyle = alpha(c.label, 0.16);                       // contact shadow
    ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, FEET - 6, 96, 7, 0, 0, Math.PI * 2); ctx.fill();
    for (const lx of [x0 + 12, x1 - 22]) {                      // legs
      ctx.beginPath(); rr(ctx, lx, TT + 12, 12, FEET - 8 - TT - 12, 3);
      ctx.fillStyle = darken(wood, 0.14); ctx.fill();
      ctx.strokeStyle = darken(wood, 0.42); ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = lighten(wood, 0.12); ctx.fillRect(lx + 2, TT + 14, 3, FEET - 12 - TT - 14);
    }
    ctx.beginPath(); rr(ctx, x0, TT, x1 - x0, 16, 4);           // slab
    ctx.fillStyle = wood; ctx.fill();
    ctx.fillStyle = darken(wood, 0.16); ctx.fillRect(x0 + 2, TT + 9, x1 - x0 - 4, 6);
    ctx.beginPath(); rr(ctx, x0, TT, x1 - x0, 16, 4);
    ctx.strokeStyle = darken(wood, 0.42); ctx.lineWidth = 2; ctx.stroke();
    // cloth: a sheet on the table, its free end draping over the left edge
    const cloth = c.s5, cy = TT - 9;
    ctx.beginPath();
    ctx.moveTo(x0 + 4, cy); ctx.lineTo(x1 - 6, cy); ctx.lineTo(x1 - 6, TT + 1);
    ctx.lineTo(x0 + 2, TT + 1);
    ctx.quadraticCurveTo(x0 - 8, TT + 30, x0 - 2, TT + 66);
    ctx.lineTo(x0 + 18, TT + 62);
    ctx.quadraticCurveTo(x0 + 12, TT + 30, x0 + 14, TT + 6);
    ctx.closePath();
    ctx.fillStyle = cloth; ctx.fill();
    ctx.fillStyle = darken(cloth, 0.16);
    ctx.beginPath(); ctx.moveTo(x0 + 2, TT + 4); ctx.quadraticCurveTo(x0 - 6, TT + 32, x0 - 2, TT + 66); ctx.lineTo(x0 + 6, TT + 64); ctx.quadraticCurveTo(x0 + 2, TT + 32, x0 + 8, TT + 4); ctx.fill();
    ctx.fillStyle = lighten(cloth, 0.22); ctx.fillRect(x0 + 18, cy + 1, x1 - x0 - 30, 2.5);
    ctx.beginPath(); ctx.moveTo(x0 + 4, cy); ctx.lineTo(x1 - 6, cy); ctx.lineTo(x1 - 6, TT + 1);
    ctx.strokeStyle = darken(cloth, 0.4); ctx.lineWidth = 2; ctx.stroke();
    // the tape: laid along the cloth from its left end, cm marks, a metal tab at zero
    this._tape(ctx, c, x0 + 8, cy - 4, x1 - x0 - 16);
    // the tailor holds the far end of the tape down
    const hx = x1 - 10;
    const sk = this._person(ctx, c, 'adult', 0, {
      x: 218, facing: -1, pose: 'stand', hands: [{ x: hx, y: cy - 2 }, { x: hx - 18, y: cy - 1 }],
      look: { outfit: 'kurta', sleeves: 'rolled' },
    });
    // a tape round the neck: the tailor's sign
    const h = sk?.anchors?.head;
    if (h) {
      const tape = toneCol(c, 4), ny = h.y + h.r * 1.25;
      ctx.lineCap = 'round';
      for (const [dx, len] of [[-10, 46], [9, 38]]) {
        ctx.strokeStyle = darken(tape, 0.35); ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(h.x + dx * 0.4, ny - 2); ctx.lineTo(h.x + dx, ny + len); ctx.stroke();
        ctx.strokeStyle = tape; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(h.x + dx * 0.4, ny - 2); ctx.lineTo(h.x + dx, ny + len); ctx.stroke();
      }
    }
  }

  _tape(ctx, c, x, y, w) {
    const tape = toneCol(c, 4), hgt = 13;
    ctx.beginPath(); rr(ctx, x, y - hgt / 2, w, hgt, 2);
    ctx.fillStyle = tape; ctx.fill();
    ctx.fillStyle = lighten(tape, 0.3); ctx.fillRect(x + 2, y - hgt / 2 + 1.5, w - 4, 2);
    ctx.strokeStyle = darken(tape, 0.45); ctx.lineWidth = 1.5;
    for (let k = 1; k * 8 < w; k++) {
      const tx = x + k * 8, long = k % 5 === 0;
      ctx.beginPath(); ctx.moveTo(tx, y - hgt / 2); ctx.lineTo(tx, y - hgt / 2 + (long ? 7 : 4)); ctx.stroke();
    }
    ctx.lineWidth = 2;
    ctx.beginPath(); rr(ctx, x, y - hgt / 2, w, hgt, 2); ctx.stroke();
    const steel = lighten(c.glass, 0.5);                           // metal end tab
    ctx.beginPath(); rr(ctx, x - 6, y - hgt / 2 - 2, 8, hgt + 4, 2);
    ctx.fillStyle = steel; ctx.fill(); ctx.strokeStyle = darken(steel, 0.45); ctx.stroke();
  }

  // --- doctor: holds a clinical thermometer up at eye level and reads it ---
  _doctor(ctx, c) {
    const ty = FEET - 1.58 * PXM;
    this._person(ctx, c, 'doctor', 1, {
      x: 446, facing: -1, pose: 'stand', hands: [{ x: 404, y: ty + 2 }, null],
    });
    drawThermometer(ctx, c, { x: 250, y: ty, len: 158, angle: 0, reading: 38.5, thick: 22, numberSize: 24 });
  }

  // --- shopkeeper: a hanging dial scale on a wall bracket, a rice sack on its hook ---
  _shop(ctx, c) {
    const wood = woodCol(c), bx = 556, by = 146;
    ctx.beginPath(); rr(ctx, bx - 14, by - 10, 680 - 22 - bx + 14, 18, 4);   // bracket arm
    ctx.fillStyle = wood; ctx.fill();
    ctx.fillStyle = darken(wood, 0.16); ctx.fillRect(bx - 12, by + 1, 680 - 22 - bx + 10, 5);
    ctx.strokeStyle = darken(wood, 0.42); ctx.lineWidth = 2;
    ctx.beginPath(); rr(ctx, bx - 14, by - 10, 680 - 22 - bx + 14, 18, 4); ctx.stroke();
    const dial = drawDialScale(ctx, c, { cx: bx, cy: by + 96, r: 84, kg: 5, rings: [{ unit: '', max: 10, major: 1 }, { unit: 'lb', max: 22, major: 2 }], numberSize: 24, kgEvery: 5, lbEvery: 5 });
    // MK work-around: its inner "kg" name sits on the 10 at this size; write it left of the hub instead
    ctx.font = font(c, 800, 24, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label; ctx.fillText('kg', bx - 30, by + 96 + 2);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const hb = dial?.hookBottom ?? { x: bx, y: by + 196 };
    const sack = drawSack(ctx, c, { x: hb.x + 10, y: hb.y + 84, held: true });
    void sack;
    this._person(ctx, c, 'shopkeeper', 2, {
      x: 636, facing: -1, pose: 'stand', hands: [{ x: hb.x + 44, y: hb.y + 46 }, null],
    });
  }

  // --- one reading chip: big number, the unit in a tinted part; b1 lifts the unit away ---
  _chip(ctx, c, s, st, u, i) {
    const ns = 54, us = 36;
    ctx.font = font(c, 700, ns, true); const nw = ctx.measureText(s.num).width;
    ctx.font = font(c, 700, us, true); const uw = Math.max(ctx.measureText(s.unit).width, ctx.measureText('?').width + 8);
    const padL = 16, gap = 10, uPad = 12, h = 76;
    const w = padL + nw + gap + uw + 2 * uPad + 8;
    const x = s.cx - w / 2, y = CHIP_Y - h / 2;
    const tone = toneCol(c, s.tone);
    // body: raised card with a rim and a lip, a tail pointing at the work
    ctx.fillStyle = darken(c.raised, 0.2);
    ctx.beginPath(); rr(ctx, x, y + 5, w, h, 16); ctx.fill();
    ctx.beginPath(); ctx.moveTo(s.cx - 12, y + h - 2); ctx.lineTo(s.cx, y + h + 16); ctx.lineTo(s.cx + 12, y + h - 2); ctx.closePath();
    ctx.fillStyle = c.raised; ctx.fill();
    ctx.strokeStyle = darken(c.raised, 0.35); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); rr(ctx, x, y, w, h, 16);
    ctx.fillStyle = c.raised; ctx.fill();
    ctx.strokeStyle = darken(c.raised, 0.35); ctx.lineWidth = 2.5; ctx.stroke();
    if (st === 1 && u > 0.5) {
      ctx.save(); ctx.shadowColor = alpha(c.accent, 0.55); ctx.shadowBlur = 16 * (u - 0.5) * 2;
      ctx.beginPath(); rr(ctx, x, y, w, h, 16); ctx.strokeStyle = alpha(c.accent, 0.8); ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
    }
    // the number
    ctx.font = font(c, 700, ns, true); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = c.label;
    ctx.fillText(s.num, x + padL, CHIP_Y + 3);
    // the unit part
    const ux = x + padL + nw + gap, uy = y + 9, uW = uw + 2 * uPad, uH = h - 18;
    if (st === 1) {                                     // the ghost and its question mark
      const g = Math.min(1, u * 1.4);
      ctx.save(); ctx.globalAlpha = g;
      ctx.setLineDash([6, 5]); ctx.lineWidth = 2.5; ctx.strokeStyle = alpha(c.label, 0.6);
      ctx.beginPath(); rr(ctx, ux, uy, uW, uH, 10); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = font(c, 700, 40, true); ctx.textAlign = 'center';
      ctx.fillStyle = c.label; ctx.fillText('?', ux + uW / 2, CHIP_Y + 3);
      ctx.restore();
    }
    const e = st === 1 ? outBack(Math.min(1, u)) : 0;
    const a = st === 1 ? 1 - u : 1;
    if (a > 0.01) {
      ctx.save(); ctx.globalAlpha = a;
      const dy = -40 * e;
      ctx.beginPath(); rr(ctx, ux, uy + dy, uW, uH, 10);
      ctx.fillStyle = alpha(tone, 0.34); ctx.fill();
      ctx.strokeStyle = darken(tone, 0.25); ctx.lineWidth = 2; ctx.stroke();
      ctx.font = font(c, 700, us, true); ctx.textAlign = 'center';
      ctx.fillStyle = c.label; ctx.fillText(s.unit, ux + uW / 2, CHIP_Y + 3 + dy);
      ctx.restore();
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    void i;
  }

  testState() { return { stage: this.stage, lifted: this._st() === 1 && !this.busy() }; }
}
