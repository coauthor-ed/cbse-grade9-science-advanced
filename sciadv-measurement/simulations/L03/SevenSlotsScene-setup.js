// SevenSlotsScene-setup - blk-l03-s01 (poe-predict setup, no beats). The course unit rack
// (shared/UnitRack.js) as a still: m, kg and s in the length, mass and time cubbies, the other
// four cubbies empty with blank plates, and a clinical thermometer (MeasureKit) lying across
// the empty bottom shelf, its column at 37. Nothing names the empty slots: no answer shown.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { drawLabWall, drawRack, SI_UNITS } from '../shared/UnitRack.js';
import { drawThermometer } from '../shared/MeasureKit.js';

const MAP = [[{ idx: 0, dwellMs: null }]];
const THERMO = { x: 74, y: 368, len: 560, angle: -0.13, reading: 37, thick: 30, numberSize: 26 };

export class SevenSlotsSceneSetup extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A wooden unit rack with seven cubbies: metre, kilogram and second fill the first three; four cubbies are empty. A clinical thermometer reading 37 lies across the empty slots.';
  static CONTROLS = [];

  enter() {}
  update() {}
  busy() { return this.age < 0.7; }

  draw(ctx, c) {
    drawLabWall(ctx, c, { tileTop: 310, benchY: 474 });
    const slots = [];
    for (let i = 0; i < 7; i++) slots.push(i < 3 ? { unit: SI_UNITS[i], named: true, lit: 1 } : { empty: 'blank' });
    drawRack(ctx, c, { x: 6, y: 120, slots });
    const k = Math.min(1, this.age / 0.6);
    const e = 1 - Math.pow(1 - k, 3);
    ctx.save();
    ctx.globalAlpha *= k;
    drawThermometer(ctx, c, { ...THERMO, y: THERMO.y - (1 - e) * 40 });
    ctx.restore();
  }

  testState() { return { filled: 3, empty: 4, reading: THERMO.reading }; }
}
