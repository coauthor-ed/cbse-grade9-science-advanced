// MeasureKitShowcaseScene.js - dev scene, not attached to a lesson: every MeasureKit part on 2 beats.
// Beat 0: classroom, blackboard with chalk, stick rows 30 / 15 / 10 to scale, metre scale.
// Beat 1: one dial at 5 kg holding a sack, rod, clinical thermometer, tile floor with a 4 x 4 square.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { drawBackdrop, pill } from 'simulations/base/kit/SimLook.js';
import { drawSack } from 'simulations/base/kit/SimApparatus.js';
import {
  drawClassroom, drawBlackboard, drawStickRow, drawMetreScale, drawDialScale, drawRod,
  drawThermometer, drawTileFloor, toneCol,
} from './MeasureKit.js';

export class MeasureKitShowcaseScene extends SimScene {
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'MeasureKit parts: classroom, blackboard, sticks, metre scale, dial scale, rod, thermometer, tile floor.';

  draw(ctx, c) {
    if (this.stage === 0) this._room(ctx, c); else this._lab(ctx, c);
  }

  _room(ctx, c) {
    drawClassroom(ctx, c, { x0: 0, x1: 680, floorY: 300, wallTop: 24, bottom: 520, window: { x: 430, y: 70, w: 130, h: 120 } });
    const bb = drawBlackboard(ctx, c, { x: 80, y: 66, w: 260, h: 140 });
    bb.write(['wall = 30', 'lengths of stick 1'].map((t, i) => ({ text: t, size: i ? 26 : 40 })));
    [[1, 20, 30], [2, 40, 15], [3, 60, 10]].forEach(([tone, u, n], i) => {
      drawStickRow(ctx, c, { x: 40, y: 330 + i * 34, unitLen: u, count: n, tone, thick: 16 });
    });
    drawMetreScale(ctx, c, { x: 60, y: 440, len: 400 });
    pill(ctx, c, 'stick 1', 560, 470, { size: 26, bg: toneCol(c, 1) });
  }

  _lab(ctx, c) {
    drawBackdrop(ctx, c, 'dots');
    const d = drawDialScale(ctx, c, { cx: 160, cy: 190, r: 116, kg: 5 });
    drawSack(ctx, c, { x: d.hookBottom.x + 10, y: d.hookBottom.y + 82, held: true });
    drawRod(ctx, c, { x: 340, y: 60, len: 300, thick: 20 });
    drawThermometer(ctx, c, { x: 360, y: 150, len: 290, reading: 37 });
    drawTileFloor(ctx, c, { x: 340, y: 210, cols: 12, rows: 8, tile: 24, mark: { c0: 1, r0: 1, n: 4 } });
  }
}
