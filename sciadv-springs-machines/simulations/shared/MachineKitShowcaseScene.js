// MachineKitShowcaseScene.js - dev scene, not attached to a lesson: every MachineKit part on 3 beats.
// Beat 0: the stuck truck on the muddy village road, with the truck top-view inset.
// Beat 1: steering wheel face-on (R 190, r 19) with hands, the same wheel in tilt view, force arrows, a two-drum winch.
// Beat 2: tower crane with cable, hook block and beam, magnifier on the cable; watch with open back; three meshing gears.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { drawBackdrop, drawFloor, drawCard } from 'simulations/base/kit/SimLook.js';
import {
  drawSteeringWheel, drawHandsOnRim, drawHandOnBar, drawMudRoad, drawStuckTruck, drawTruckTopView, drawGear, meshAngle,
  drawWatch, drawWatchMotor, drawCrane, drawCable, drawHookBlock, drawBeam, drawMagnifier, drawWinch, drawLoad, drawForce,
} from './MachineKit.js';

export class MachineKitShowcaseScene extends SimScene {
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'MachineKit parts: stuck truck on a mud road, steering wheel with hands, winch, tower crane, watch, gears.';

  draw(ctx, c) {
    if (this.stage === 0) this._road(ctx, c);
    else if (this.stage === 1) this._wheel(ctx, c);
    else this._site(ctx, c);
  }

  _road(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'field' });
    drawMudRoad(ctx, c, { x0: 0, x1: 680, y: 370, depth: 96, puddles: 3 });
    drawStuckTruck(ctx, c, { x: 300, y: 400, length: 420, sink: 0.45 });
    drawCard(ctx, c, 500, 20, 160, 170, 1);
    drawTruckTopView(ctx, c, { cx: 580, cy: 108, len: 120, steer: 25 });
  }

  _wheel(ctx, c) {
    drawBackdrop(ctx, c, 'dots');
    drawFloor(ctx, c, 470);
    const w = drawSteeringWheel(ctx, c, { cx: 236, cy: 250, R: 190, r: 19, angle: 0, hilite: 'rim' });
    drawHandsOnRim(ctx, c, { wheel: w, thetas: [200, 340], skin: 1, sleeve: 5, bottom: 520 });
    const p = w.rimAt(200), ta = 290 * Math.PI / 180;
    drawForce(ctx, c, { x: p.x, y: p.y, dx: 110 * Math.cos(ta), dy: 110 * Math.sin(ta), tone: 'effort', label: 'effort', at: 'tip' });
    const s = drawSteeringWheel(ctx, c, { cx: 560, cy: 86, R: 72, r: 7.2, view: 'tilt', hilite: 'column' });
    const q = s.rimAt(0);
    drawForce(ctx, c, { x: q.x, y: q.y, dx: 0, dy: 64, tone: 'effort', width: 10 });
    const wn = drawWinch(ctx, c, { x: 566, groundY: 482, wheelR: 74, angle: 0, drums: [{ r: 32 }, { r: 18 }], ropeLen: 30 });
    drawLoad(ctx, c, { x: wn.ropes[0].x, y: wn.ropes[0].y1, kind: 'bucket', w: 34 });
    drawHandOnBar(ctx, c, { x: wn.handle.x, y: wn.handle.y - 14, w: 30, angle: 90, arm: -20, armLen: 90, skin: 2, sleeve: 3 });
  }

  _site(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'sky' });
    drawFloor(ctx, c, 470);
    const cr = drawCrane(ctx, c, { baseX: 100, groundY: 470, mastH: 360, jibL: 250, counterL: 86, trolleyX: 290 });
    const sh = cr.trolleySheave, hookY = 290;
    drawCable(ctx, c, { pts: [[cr.cableFrom.x, cr.cableFrom.y], [cr.mastTop.x + 24, cr.jibY + 4], [sh.x - sh.r, sh.y - 2]], width: 4 });
    drawCable(ctx, c, { pts: [[sh.x + sh.r - 2, sh.y], [sh.x + sh.r - 2, hookY]], width: 6 });
    const hb = drawHookBlock(ctx, c, { x: sh.x + sh.r - 2, y: hookY });
    drawBeam(ctx, c, { cx: hb.hookTip.x, top: 400, w: 170, h: 36, hook: hb.hookTip });
    const mg = drawMagnifier(ctx, c, { x: 176, y: 330, r: 54, from: [sh.x + sh.r - 2, 240] });
    mg.clip(() => drawCable(ctx, c, { pts: [[176, 260], [176, 400]], width: 30 }));
    drawForce(ctx, c, { x: sh.x + sh.r - 2, y: 250, dx: 0, dy: -50, tone: 'pull', width: 10 });
    // watch with open back, motor and a gear inside
    const wt = drawWatch(ctx, c, { cx: 594, cy: 112, r: 70, back: true });
    ctx.save(); ctx.beginPath(); ctx.arc(wt.backBox.cx, wt.backBox.cy, wt.backBox.r - 2, 0, Math.PI * 2); ctx.clip();
    drawWatchMotor(ctx, c, { x: 590, y: 90, s: 32, angle: 30 });
    drawGear(ctx, c, { cx: 614, cy: 134, r: 22, teeth: 14, angle: 8, metal: 'brass' });
    ctx.restore();
    // three meshing gears r 20, 60, 120 (same tooth pitch), compound pinion on the big one
    const g3 = { cx: 560, cy: 392, r: 120, teeth: 48 }, a3 = 0;
    const g2 = { cx: g3.cx - 180 * Math.cos(Math.PI / 3.2), cy: g3.cy - 180 * Math.sin(Math.PI / 3.2), r: 60, teeth: 24 };
    const g1 = { cx: g2.cx - 80 * Math.cos(-Math.PI / 5), cy: g2.cy - 80 * Math.sin(-Math.PI / 5), r: 20, teeth: 8 };
    const a2 = meshAngle(g3, g2, a3), a1 = meshAngle(g2, g1, a2);
    drawGear(ctx, c, { ...g3, angle: a3, tone: 1, spokes: 5, pinion: { r: 40, teeth: 16 } });
    drawGear(ctx, c, { ...g2, angle: a2, tone: 2, spokes: 4 });
    drawGear(ctx, c, { ...g1, angle: a1, tone: 3 });
  }
}
