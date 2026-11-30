// GearTrainScene - one motor, three hands: a watch's gear train and why it needs many small steps.
// Beat 0: a watch, front and open back; the seconds gear turns 60 times while the minutes gear turns once.
// Beat 1: true sizes: 2 mm and 120 mm gears in an inset, a 7.2 m gear towering over a person.
// Beat 2: the watch back with a compound train of small gears, motor at the fast end.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, pill, chipSize, drawBackdrop, drawFloor, drawCard, drawShadow, clamp01, lerp } from 'simulations/base/kit/SimLook.js';
import { ease } from 'simulations/base/kit/SimAnim.js';
import { figureFor, drawFigure } from 'simulations/base/kit/SimFigure.js';
import { drawWatch, drawWatchMotor, drawGear, meshAngle, toneCol, steelCol } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const D = Math.PI / 180, TAU = Math.PI * 2;
const RUN_S = 6, ZOOM_S = 1.5, SPIN_S = 3;
// stage 0: open back (centre 505, 236, case r 150)
const BACK = { cx: 505, cy: 206, r: 150 };
// small seconds gear (r 22) up top; the big minutes wheel (r 74) below, driven by its own small pinion (r 12);
// the hidden steps between them sit under a short bridge that covers neither named gear.
const P0 = { cx: 532, cy: 132, r: 12, teeth: 6 };
const SG = { cx: P0.cx + 34, cy: P0.cy, r: 22, teeth: 11 };
const MG = { cx: 482, cy: 252, r: 70, teeth: 35 };
const QG = { cx: MG.cx + 82 * Math.cos(-30 * D), cy: MG.cy + 82 * Math.sin(-30 * D), r: 12, teeth: 6 };
const PHI_END = 60 * 360 * SG.r / P0.r;               // motor pinion angle for 60 seconds-gear turns
// stage 1: 58 px per metre
const PXM = 58, GROUND = 452;
const BIG = { cx: 650, cy: GROUND - 7.2 * PXM, r: 7.2 * PXM };
const MID = { x: 236, y: GROUND - 0.12 * PXM - 2, r: 0.12 * PXM };
const INSET = { x: 16, y: 14, w: 300, h: 250 };
// stage 2: compound train, wheels r 54, pinions r 18 (3:1 each step)
const T2 = { cx: 340, cy: 262, r: 200 };
const TRAIN = (() => {
  const pts = [{ x: 268, y: 346 }], dirs = [-50, 0, -60, -120];
  for (const a of dirs) { const p = pts[pts.length - 1]; pts.push({ x: p.x + 72 * Math.cos(a * D), y: p.y + 72 * Math.sin(a * D) }); }
  return pts;
})();

export class GearTrainScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A wristwatch with its back open: one motor turns a train of gears. The seconds gear turns 60 times while the minutes gear turns once. A 60 times slower gear would need a 60 times bigger radius: 2 mm, 120 mm, then 7.2 m, taller than a person.';

  constructor(container, config) {
    super(container, config);
    this._runT = RUN_S; this._chip = null;
  }

  enter(stage) { this._runT = RUN_S; }

  update(d) { if (this._runT < RUN_S) this._runT = Math.min(RUN_S, this._runT + d); }
  busy() {
    const s = this.stage;
    return (s === 0 && this._runT < RUN_S) || (s === 1 && this.age < ZOOM_S + 0.6) || (s === 2 && this.age < SPIN_S + 0.2);
  }

  // one drive angle -> every gear angle; counters read back from the gear angles
  _gears0() {
    const u = this._runT >= RUN_S ? 1 : ease.inOutCubic(this._runT / RUN_S);
    const phi = PHI_END * u;
    const aS0 = meshAngle(P0, SG, 0), aS = meshAngle(P0, SG, phi);
    const aM = 4 + phi * (P0.r / SG.r) / 60;          // minutes gear turns 1/60 of the seconds gear
    const aQ = (meshAngle(MG, QG, aM));                 // the visible pinion that drives it, meshed
    const sTurns = Math.abs(aS - aS0) / 360, mTurns = Math.abs(aM - 4) / 360;
    return { phi, aS, aM, aQ, sTurns, mTurns };
  }

  testState() {
    const g = this._gears0();
    const maxR = Math.max(...TRAIN.map((p) => Math.hypot(p.x - T2.cx, p.y - T2.cy) + 56));
    return { stage: this.stage, sTurns: Math.round(g.sTurns * 10) / 10, mTurns: Math.round(g.mTurns * 100) / 100, trainMaxR: Math.round(maxR), caseR: Math.round(this._caseR ?? 0) };
  }

  draw(ctx, c) {
    const s = this.stage;
    if (s === 1) { this._scale(ctx, c); return; }
    drawBackdrop(ctx, c, 'dots');
    drawFloor(ctx, c, 470);
    if (s === 0) this._watch0(ctx, c); else this._train(ctx, c);
  }

  _watch0(ctx, c) {
    const g = this._gears0();
    const secs = Math.round(g.sTurns * 60 * 10) / 10;
    drawShadow(ctx, c, 170, 472, 90, 12, 0.5);
    drawWatch(ctx, c, { cx: 170, cy: 206, r: 118, h: 10, m: 10 + secs / 60, s: secs % 60 });
    drawShadow(ctx, c, BACK.cx, 472, 110, 12, 0.5);
    const w = drawWatch(ctx, c, { cx: BACK.cx, cy: BACK.cy, r: BACK.r, back: true, strap: false });
    const bb = w.backBox;
    ctx.save(); ctx.beginPath(); ctx.arc(bb.cx, bb.cy, bb.r - 2, 0, TAU); ctx.clip();
    drawGear(ctx, c, { ...MG, angle: g.aM, tone: TONES_M, spokes: 4, hilite: this._runT >= RUN_S ? toneCol(c, 1) : null });
    // short bridge plate over the hidden steps (between the seconds gear and the minutes pinion), two jewels
    ctx.save(); ctx.translate((SG.cx + QG.cx) / 2 - 4, (SG.cy + QG.cy) / 2 + 2); ctx.rotate(80 * D);
    ctx.beginPath(); ctx.roundRect(-42, -15, 84, 30, 15);
    ctx.fillStyle = steelCol(c); ctx.fill();
    ctx.fillStyle = darken(steelCol(c), 0.15); ctx.fillRect(-42, 5, 84, 10);
    ctx.beginPath(); ctx.roundRect(-42, -15, 84, 30, 15); ctx.strokeStyle = darken(steelCol(c), 0.45); ctx.lineWidth = 3; ctx.stroke();
    for (const jx of [-20, 20]) { ctx.beginPath(); ctx.arc(jx, -1, 5, 0, TAU); ctx.fillStyle = toneCol(c, 6); ctx.fill(); ctx.strokeStyle = darken(toneCol(c, 6), 0.4); ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
    drawGear(ctx, c, { ...QG, angle: g.aQ, metal: 'steel' });
    drawWatchMotor(ctx, c, { x: P0.cx - 22, y: P0.cy + 16, s: 34, angle: g.phi });
    drawGear(ctx, c, { ...SG, angle: g.aS, metal: 'brass', hilite: this._runT < RUN_S ? toneCol(c, 2) : null });
    drawGear(ctx, c, { ...P0, angle: g.phi, metal: 'steel' });
    ctx.restore();
    // counters: read from the gear angles
    const sN = Math.floor(g.sTurns + 1e-6), mN = Math.floor(g.mTurns + 1e-6);
    this._counter(ctx, c, 506, 'seconds gear', `${sN} turns`, toneCol(c, 2), SG);
    this._counter(ctx, c, 330, 'minutes gear', `${mN} ${mN === 1 ? 'turn' : 'turns'}`, toneCol(c, 1), MG);
    // Run chip
    const sz = chipSize(ctx, c, 'Run again', 28);
    pill(ctx, c, 'Run again', 20, 40, { size: 28, align: 'left', bg: this._runT < RUN_S ? c.raised : c.accent });
    this._chip = { x0: 10, x1: 30 + sz.w, y0: 0, y1: 90 };
  }

  _counter(ctx, c, x, label, val, col, gear) {
    const y = 404, w = 166, h = 100;
    // leader from the card's top to the edge of its gear, in the gear's colour
    const ax = x + w / 2, ay = y, dx = ax - gear.cx, dy = ay - gear.cy, d = Math.hypot(dx, dy);
    const ex = gear.cx + dx / d * (gear.r + 6), ey = gear.cy + dy / d * (gear.r + 6);
    ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = darken(col, 0.35); ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.arc(ex, ey, 6, 0, TAU); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = darken(col, 0.35); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
    drawCard(ctx, c, x, y, w, h, 1);
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x, y, w, 8, 4); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = c.labelMuted; ctx.font = `700 26px ${c.fontBody}`; ctx.fillText(label, x + w / 2, y + 30);
    ctx.fillStyle = c.label; ctx.font = `600 40px ${c.fontDisplay}`; ctx.fillText(val, x + w / 2, y + 68);
  }

  _scale(ctx, c) {
    const t = this.age;
    const u = ease.inOutCubic(clamp01(t / ZOOM_S));
    const k = lerp(12, 1, u);
    drawBackdrop(ctx, c, 'plain', { setting: 'field' });
    ctx.save();
    ctx.translate(MID.x, MID.y); ctx.scale(k, k); ctx.translate(-MID.x, -MID.y);
    drawFloor(ctx, c, GROUND);
    drawGear(ctx, c, { ...BIG, teeth: 150, angle: 0, tone: 3, spokes: 5, hilite: toneCol(c, 3) });
    // 7.2 m radius line from the centre
    const ra = 128 * D, rx = BIG.cx + BIG.r * Math.cos(ra), ry = BIG.cy + BIG.r * Math.sin(ra);
    ctx.strokeStyle = c.label; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.moveTo(BIG.cx, BIG.cy); ctx.lineTo(rx, ry); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = c.label; ctx.beginPath(); ctx.arc(BIG.cx, BIG.cy, 7, 0, TAU); ctx.fill();
    // the person, 1.6 m, with a watch on the wrist
    const spec = figureFor(this, { role: 'adult', pose: 'stand', x: 150, y: GROUND, height: 1.6 * PXM });
    const sk = drawFigure(ctx, c, { ...spec, facing: 1 }, spec.look);
    const hand = sk.anchors?.hand?.[0];
    if (hand) {
      ctx.fillStyle = steelCol(c); ctx.beginPath(); ctx.arc(hand.x, hand.y - 8, 4.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = darken(steelCol(c), 0.5); ctx.lineWidth = 1.5; ctx.stroke();
    }
    drawShadow(ctx, c, MID.x, GROUND + 2, 10, 3, 0.6);
    drawGear(ctx, c, { cx: MID.x, cy: MID.y, r: MID.r, teeth: 10, angle: 0, tone: 1, metal: 'steel', hub: true });
    ctx.restore();
    if (u < 0.98) return;
    const a = clamp01((t - ZOOM_S) / 0.35);
    ctx.save(); ctx.globalAlpha = a;
    // ring the 120 mm gear; zoom lines to the inset
    ctx.strokeStyle = c.accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(MID.x, MID.y, 15, 0, TAU); ctx.stroke();
    ctx.setLineDash([6, 6]); ctx.strokeStyle = alpha(c.label, 0.5); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(MID.x - 12, MID.y - 9); ctx.lineTo(INSET.x + 4, INSET.y + INSET.h);
    ctx.moveTo(MID.x + 12, MID.y - 9); ctx.lineTo(INSET.x + INSET.w, INSET.y + INSET.h); ctx.stroke(); ctx.setLineDash([]);
    drawCard(ctx, c, INSET.x, INSET.y, INSET.w, INSET.h, 1);
    const gx = INSET.x + 100, gy = INSET.y + 112;
    drawGear(ctx, c, { cx: gx, cy: gy, r: 80, teeth: 40, angle: 0, tone: 1, metal: 'steel', spokes: 4 });
    const sx = gx + 81.5;
    drawGear(ctx, c, { cx: sx, cy: gy, r: 1.5, teeth: 6, angle: 0, metal: 'brass', hub: false });
    ctx.strokeStyle = c.accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(sx, gy, 11, 0, TAU); ctx.stroke();
    pill(ctx, c, '2 mm', sx + 24, gy - 44, { size: 26, align: 'left', bg: mix(c.raised, toneCol(c, 2), 0.3) });
    pill(ctx, c, '120 mm', gx, INSET.y + INSET.h - 22, { size: 26, align: 'center', bg: c.raised });
    // tags on the main picture
    pill(ctx, c, '120 mm', MID.x + 24, MID.y - 34, { size: 26, align: 'left', bg: c.raised });
    pill(ctx, c, '7.2 m', (BIG.cx + rx) / 2 + 22, (BIG.cy + ry) / 2 + 20, { size: 32, align: 'left', bg: mix(c.raised, toneCol(c, 3), 0.3) });
    // 1 m scale bar on the floor
    const bx = 330, by = 492;
    ctx.strokeStyle = c.label; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + PXM, by); ctx.moveTo(bx, by - 8); ctx.lineTo(bx, by + 8); ctx.moveTo(bx + PXM, by - 8); ctx.lineTo(bx + PXM, by + 8); ctx.stroke();
    pill(ctx, c, '1 m', bx + PXM + 12, by, { size: 26, align: 'left', bg: c.raised });
    ctx.restore();
  }

  _train(ctx, c) {
    const t = Math.min(this.age, SPIN_S);
    const phi = 360 * 1.1 * t;                          // motor pinion: 1.1 turns per second, then rests
    const w = drawWatch(ctx, c, { cx: T2.cx, cy: T2.cy, r: T2.r, back: true, strap: true });
    const bb = w.backBox; this._caseR = bb.r;
    ctx.save(); ctx.beginPath(); ctx.arc(bb.cx, bb.cy, bb.r - 2, 0, TAU); ctx.clip();
    const tones = [2, 1, 3, 2];
    let drive = { cx: TRAIN[0].x, cy: TRAIN[0].y, r: 18, teeth: 9 }, a = phi;
    const gears = [];
    for (let i = 1; i < TRAIN.length; i++) {
      const wheel = { cx: TRAIN[i].x, cy: TRAIN[i].y, r: 54, teeth: 27 };
      const aw = meshAngle(drive, wheel, a);
      gears.push({ wheel, aw, tone: tones[i - 1], last: i === TRAIN.length - 1 });
      drive = { cx: wheel.cx, cy: wheel.cy, r: 18, teeth: 9 }; a = aw;
    }
    for (const g of gears) {
      drawGear(ctx, c, { ...g.wheel, angle: g.aw, tone: g.tone, spokes: 4, pinion: g.last ? null : { r: 18, teeth: 9, tone: g.tone } });
    }
    // motor at the fast end, glowing
    const m = TRAIN[0];
    ctx.fillStyle = alpha(toneCol(c, 8), 0.28); ctx.beginPath(); ctx.arc(m.x - 20, m.y + 20, 46, 0, TAU); ctx.fill();
    drawWatchMotor(ctx, c, { x: m.x - 20, y: m.y + 20, s: 42, angle: phi });
    drawGear(ctx, c, { cx: m.x, cy: m.y, r: 18, teeth: 9, angle: phi, metal: 'steel' });
    ctx.restore();
    // outside the case: an arc of chevrons that shrink, motor end to slow end
    const R = T2.r + 26, a0 = 128, a1 = 292, n = 5;
    ctx.strokeStyle = alpha(toneCol(c, 8), 0.5); ctx.lineWidth = 4; ctx.setLineDash([4, 10]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(T2.cx, T2.cy, R, a0 * D, a1 * D); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < n; i++) {
      const aa = (a0 + (a1 - a0) * (i + 0.5) / n) * D;
      chevron(ctx, c, T2.cx + R * Math.cos(aa), T2.cy + R * Math.sin(aa), aa + Math.PI / 2, 1.3 - i * 0.18);
    }
    pill(ctx, c, 'motor', TRAIN[0].x - 96, TRAIN[0].y + 92, { size: 26, align: 'center', bg: mix(c.raised, toneCol(c, 8), 0.3) });
    const ae = a1 * D;
    pill(ctx, c, 'slower', T2.cx + R * Math.cos(ae) + 30, T2.cy + R * Math.sin(ae) + 4, { size: 26, align: 'left', bg: c.raised });
  }

  pointerDown(p) {
    if (this.stage !== 0 || !this._chip) return;
    const b = this._chip;
    if (p.x < b.x0 || p.x > b.x1 || p.y < b.y0 || p.y > b.y1) return;
    this._runT = 0;
    this.animateFor((RUN_S + 0.5) * 1000);
  }
}

const TONES_M = 1;

function chevron(ctx, c, x, y, ang, scale) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(scale, scale);
  ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(8, 0); ctx.lineTo(-10, 14);
  ctx.strokeStyle = darken(toneCol(c, 8), 0.1); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}
