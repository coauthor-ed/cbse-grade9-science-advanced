// MisreadLabScene-setup.js - measurement L02 s02 (poe-predict setup, 1 beat): Lab 2's rod.
// Rebuilt 2026-11-12 as a drawn canvas scene on MisreadLabScene's parts (extends it).
// Top: Lab 1's 2 m rod on its metre scale, for reference. Below: Lab 2's room: the order form
// reads "length (feet): 2", a cloth covers the bench (the new rod's length stays hidden) and a
// 30 cm school ruler lies on the bench as the foot reference. One scale for every length:
// 200 px per metre (rod 400 px, ruler 60 px, worker 1.7 m). The answer is never drawn.
import { darken, lighten, pill, drawShadow } from 'simulations/base/kit/SimLook.js';
import { drawMetreScale, drawRod, woodCol } from '../shared/MeasureKit.js';
import { MisreadLabScene } from './MisreadLabScene.js';

const PPM = 200;

export class MisreadLabSceneSetup extends MisreadLabScene {
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static ARIA_LABEL = 'Top: Lab 1\'s rod lies on a metre scale and reads 2 m. Below: Lab 2. Its order form reads length (feet): 2. A cloth covers Lab 2\'s bench, so the new rod cannot be seen. A 30 cm school ruler lies on the bench.';

  busy() { return this.age < 0.8; }

  draw(ctx, c) {
    const top = { x: 0, y: 0, w: 680, h: 150, floor: 150, ppm: PPM };
    const room = { x: 0, y: 158, w: 680, h: 362, floor: 512, ppm: PPM };
    const bt = room.floor - 0.9 * PPM;   // 332

    // --- Lab 1, for reference: the bench top with the rod on its scale
    this._room(ctx, c, top, 'Lab 1');
    ctx.save(); ctx.beginPath(); ctx.rect(top.x, top.y, top.w, top.h); ctx.clip();
    const s0 = 56, sy = 100;
    this._bench(ctx, c, 24, 486, 132, 170);
    drawMetreScale(ctx, c, { x: s0, y: sy, len: PPM, metres: 2, thick: 30, numbersEvery: 50, numberSize: 26 });
    drawRod(ctx, c, { x: s0, y: sy - 9, len: 2 * PPM, thick: 16 });
    ctx.restore();
    this._runs(ctx, c, [{ t: '2', col: c.s1ink }, { t: 'm', col: c.s1ink }], 580, 92, 56);
    this._seam(ctx, c, { x: 0, y: 150, w: 680, h: 8 });

    // --- Lab 2
    this._room(ctx, c, room, 'Lab 2');
    ctx.save(); ctx.beginPath(); ctx.rect(room.x, room.y, room.w, room.h); ctx.clip();
    const F = { x: 150, y: 180, w: 340, h: 110 };
    const f = this._form(ctx, c, F, { inline: true });
    const b = f.blank;
    this._card(ctx, c, b.x + b.w / 2, b.y + b.h / 2, b.w, b.h, { text: '2', shadow: false });
    // worker at the right end, both hands on the cloth
    const wx = 618;
    this._worker(ctx, c, {
      x: wx, y: room.floor, h: 1.7 * PPM, facing: -1, i: 4, pose: 'stand',
      hands: [{ x: 552, y: bt - 30 }, { x: 540, y: bt - 22 }],
    });
    this._bench(ctx, c, 20, 660, bt, room.floor);
    // the cloth over the bench: Lab 2's rod lies somewhere under it
    this._cloth(ctx, c, 200, 540, bt - 40, bt + 2);
    // the 30 cm school ruler, to the same scale
    const rx = 64, rl = 0.3 * PPM;
    this._ruler(ctx, c, rx, bt - 24, rl);
    ctx.restore();
    pill(ctx, c, '30 cm ruler', rx + rl / 2 + 20, bt + 54, { size: 26, bg: c.raised, align: 'center' });
  }

  // A school ruler lying flat: wood strip, cm ticks, end rims. (x, y) = left end, top edge.
  _ruler(ctx, c, x, y, len) {
    const t = 18, col = lighten(woodCol(c), 0.3);
    drawShadow(ctx, c, x + len / 2, y + t + 3, len / 2 + 4, 3, 0.7);
    this._slab(ctx, x - 4, y, len + 8, t, 3, col, 0.75);
    ctx.strokeStyle = darken(col, 0.7); ctx.lineCap = 'butt';
    for (let cm = 0; cm <= 30; cm++) {
      const h = cm % 10 === 0 ? 10 : cm % 5 === 0 ? 7 : 4;
      ctx.lineWidth = cm % 10 === 0 ? 2 : 1.2;
      const tx = x + (len * cm) / 30;
      ctx.beginPath(); ctx.moveTo(tx, y + 1); ctx.lineTo(tx, y + h); ctx.stroke();
    }
  }

  testState() { return { stage: this.stage, coverClosed: true }; }
}
