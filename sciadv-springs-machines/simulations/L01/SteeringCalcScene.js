// SteeringCalcScene - the driver's numbers worked on the wheel and axle itself.
// Beat 0: MA = R / r = 30 cm / 3 cm = 10 with the 1200 N mud resistance at the column.
// Beat 1: effort = 1200 N / 10 = 120 N at the rim (a 12 kg school bag for feel).
// Beat 2: the column swells to the wheel's size: MA = 1, effort 1200 N; chips flip r back to 3 cm.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, lighten, pill, chipSize, drawBackdrop, drawCard, drawShadow, clamp01, lerp } from 'simulations/base/kit/SimLook.js';
import { spring, ease } from 'simulations/base/kit/SimAnim.js';
import { drawSack } from 'simulations/base/kit/SimApparatus.js';
import { drawSteeringWheel, drawForce, drawMudRoad, toneCol, steelCol, rubberCol, mudCol } from '../shared/MachineKit.js';

const CX = 330, CY = 192, RPX = 150, K = 0.45, COL_L = 196;
const R_CM = 30, LOAD = 1200, PXN = 0.25;            // 1200 N = 300 px, 120 N = 30 px (ten times)
const RIM_Y = CY + RPX * K;                          // front of the rim, where the hand pushes
const RES_Y = CY + 148;                              // a point on the column's front face
const TYRE = { x: 590, y: 448, r: 40 };
const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const D = Math.PI / 180;

export class SteeringCalcScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;                           // note dropped: its kit line is under 12 px at 390
  static ARIA_LABEL = 'A steering wheel of radius 30 cm on a column of radius 3 cm. The mud resists the column with 1200 N; the rim needs 120 N. Made as wide as the wheel, the column needs the full 1200 N.';

  constructor(container, config) {
    super(container, config);
    this._rFrom = 3; this._rTo = 3; this._swT = 9;
  }

  noteRows() { return [{ text: 'friction ignored; arrows to one scale: 1200 N is ten times 120 N' }]; }

  enter(stage) {
    const r = stage === 2 ? 30 : 3;
    this._rFrom = stage === 2 ? 3 : r; this._rTo = r; this._swT = stage === 2 ? 0 : 9;
  }

  update(d) { this._swT += d; }
  busy() { return this.age < 1.3 || this._swT < 1.0; }

  get _rCm() {
    const u = ease.smooth(clamp01(this._swT / 0.8));
    return lerp(this._rFrom, this._rTo, u);
  }
  get _effortN() { return LOAD * this._rCm / R_CM; }

  testState() {
    const s = this.stage, eff = s >= 1 ? this._effortN : 0;
    return { stage: s, rCm: Math.round(this._rCm * 10) / 10, effortN: Math.round(eff), effortLen: Math.round(eff * PXN), loadLen: LOAD * PXN };
  }

  draw(ctx, c) {
    const s = this.stage, t = this.age;
    drawBackdrop(ctx, c, 'plain', { setting: 'field' });
    drawMudRoad(ctx, c, { x0: 0, x1: 680, y: 418, depth: 70, puddles: 2, seed: 4 });
    const rCm = this._rCm, rp = RPX * rCm / R_CM;
    this._linkage(ctx, c, rp);
    drawShadow(ctx, c, CX, CY + COL_L + 30, Math.max(60, rp * 1.2), 14, 0.6);
    this._column(ctx, c, rp, s === 0 || s === 2);
    drawSteeringWheel(ctx, c, { cx: CX, cy: CY, R: RPX, r: Math.min(rp, 20), view: 'tilt', tilt: K, column: false, hilite: s === 1 ? 'rim' : null });
    this._dims(ctx, c, rp, s === 1 ? 0.3 : 1);
    // resistance at the column: arrives on beat 0, stays after
    const pa = s === 0 ? spring(t - 0.15) : 1;
    if (pa > 0.02) {
      const tip = drawForce(ctx, c, { x: CX, y: RES_Y, dx: LOAD * PXN * pa, dy: 0, tone: 'load' }).tip;
      // the chip right under the arrow's tip, above the road wheel (beat 2's r chip sits above the arrow)
      ctx.save(); ctx.globalAlpha *= clamp01((pa - 0.6) / 0.4);
      pill(ctx, c, '1200 N', tip.x + 8, RES_Y + 36, { size: 26, align: 'right', bg: toneCol(c, 6) });
      ctx.restore();
    }
    if (s >= 1) this._effort(ctx, c, t);
    this._equation(ctx, c, s, rCm);
  }

  _linkage(ctx, c, rp) {
    const steel = steelCol(c), rub = rubberCol(c);
    const bx = CX + 6, by = CY + COL_L + 10;
    ctx.lineCap = 'round';
    ctx.strokeStyle = darken(steel, 0.35); ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(TYRE.x - 10, TYRE.y - 6); ctx.stroke();
    ctx.strokeStyle = steel; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(TYRE.x - 10, TYRE.y - 6); ctx.stroke();
    // front tyre: treads, steel hub, mud over its lower half
    const { x, y, r } = TYRE;
    ctx.fillStyle = rub; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = darken(rub, 0.4); ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = lighten(rub, 0.18); ctx.lineWidth = 5;
    for (let i = 0; i < 12; i++) {
      const a = i * 30 * D;
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7)); ctx.lineTo(x + Math.cos(a) * (r - 1), y + Math.sin(a) * (r - 1)); ctx.stroke();
    }
    ctx.fillStyle = steel; ctx.beginPath(); ctx.arc(x, y, r * 0.48, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = darken(steel, 0.4); ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = lighten(steel, 0.35); ctx.beginPath(); ctx.arc(x - 5, y - 5, r * 0.14, 0, Math.PI * 2); ctx.fill();
    const mud = mudCol(c);
    ctx.fillStyle = mud; ctx.beginPath();
    ctx.moveTo(x - r - 26, y + r + 8); ctx.quadraticCurveTo(x - r - 6, y + 2, x - r * 0.4, y + 6);
    ctx.quadraticCurveTo(x, y - 4, x + r * 0.5, y + 8); ctx.quadraticCurveTo(x + r + 8, y + 2, x + r + 30, y + r + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = lighten(mud, 0.18); ctx.beginPath(); ctx.ellipse(x - 8, y + 9, 14, 4, -0.1, 0, Math.PI * 2); ctx.fill();
    // steering box at the column foot
    ctx.fillStyle = darken(steel, 0.12); ctx.strokeStyle = darken(steel, 0.45); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(bx - 22, by - 16, 44, 32, 8); ctx.fill(); ctx.stroke();
  }

  _column(ctx, c, rp, lit) {
    const steel = steelCol(c), glowCol = toneCol(c, 4);
    const top = CY, bot = CY + COL_L, ry = rp * K;
    const path = () => {
      ctx.beginPath(); ctx.moveTo(CX - rp, top); ctx.lineTo(CX - rp, bot);
      ctx.ellipse(CX, bot, rp, ry, 0, Math.PI, 0, true); ctx.lineTo(CX + rp, top); ctx.closePath();
    };
    if (lit) { path(); ctx.strokeStyle = alpha(glowCol, 0.45); ctx.lineWidth = 16; ctx.stroke(); }
    const col = lit ? mix(steel, glowCol, 0.4) : steel;
    path(); ctx.fillStyle = col; ctx.fill();
    // shade side (right, away from the top-left key light) and a sheen strip on the lit side
    ctx.save(); path(); ctx.clip();
    ctx.fillStyle = darken(col, 0.2); ctx.fillRect(CX + rp * 0.35, top - ry, rp, COL_L + ry * 3);
    ctx.fillStyle = alpha(lighten(col, 0.55), 0.85); ctx.fillRect(CX - rp * 0.62, top, Math.max(3, rp * 0.18), COL_L + ry);
    ctx.restore();
    path(); ctx.strokeStyle = darken(col, 0.42); ctx.lineWidth = 3; ctx.stroke();
    if (rp > 22) {                                   // the drum's top face, seen through the wheel
      ctx.beginPath(); ctx.ellipse(CX, top, rp, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = lighten(col, 0.22); ctx.fill(); ctx.strokeStyle = darken(col, 0.42); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(CX, top, rp * 0.82, ry * 0.82, 0, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(darken(col, 0.3), 0.6); ctx.lineWidth = 3; ctx.stroke();
    }
  }

  _dims(ctx, c, rp, a) {
    ctx.save(); ctx.globalAlpha = a;
    const ink = c.label, by = CY - RPX * K - 36;
    ctx.strokeStyle = alpha(ink, 0.6); ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.moveTo(CX, by); ctx.lineTo(CX, CY - 8); ctx.moveTo(CX + RPX, by); ctx.lineTo(CX + RPX, CY - 6); ctx.stroke();
    ctx.setLineDash([]);
    bracket(ctx, ink, CX, CX + RPX, by);
    pill(ctx, c, 'R = 30 cm', CX + RPX + 14, by, { size: 26, align: 'left', bg: c.raised });
    const ry = RES_Y - 46;
    bracket(ctx, ink, CX, CX + rp, ry);
    const rTxt = `r = ${Math.round(this._rCm)} cm`;
    const tw = chipSize(ctx, c, rTxt, 26).w, tx = CX + rp + 16;
    pill(ctx, c, rTxt, tx, ry, { size: 26, align: 'left', bg: this.stage === 2 ? c.accent : c.raised });
    this._rTag = { x0: tx - 8, x1: tx + tw + 8, y0: ry - 45, y1: ry + 45 };
    ctx.restore();
  }

  _effort(ctx, c, t) {
    const s = this.stage;
    const grow = s === 1 ? clamp01(spring(t - 0.2)) : 1;
    const eff = this._effortN * grow;
    const shown = Math.round(eff / 10) * 10;
    const big = this._rCm > 15;
    drawForce(ctx, c, { x: CX, y: RIM_Y, dx: -eff * PXN, dy: 0, tone: 'effort', label: `${shown} N`, at: big ? undefined : 'tip', side: big ? -1 : 1 });
    if (s === 1 && grow > 0.95) {
      // a 12 kg school bag hangs by its strap from the arrow's head: the feel of 120 N
      const hx = CX - 30, bagX = hx - 26, bagTop = RIM_Y + 34;
      ctx.strokeStyle = darken(toneCol(c, 3), 0.35); ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(hx, RIM_Y + 6); ctx.lineTo(bagX, bagTop + 6); ctx.stroke();
      drawSack(ctx, c, { x: bagX, y: bagTop + 70, kind: 'bag', w: 58, h: 66, tone: 3 });
      pill(ctx, c, 'about 12 kg', bagX - 40, bagTop + 40, { size: 26, align: 'right', bg: c.raised });
    }
  }

  _equation(ctx, c, s, rCm) {
    const rr = Math.round(rCm);
    const ma = Math.round(R_CM / rr);
    let parts;
    if (s === 1) parts = [['E = 1200 N / 10 = ', c.label], ['120 N', toneCol(c, 8)]];
    else if (s === 2 && this._swT < 0.8) parts = [['MA = 30 cm / ', c.label], [`${rr} cm`, c.label]];
    else parts = [[`MA = 30 cm / ${rr} cm = `, c.label], [String(ma), ma === 1 ? c.warning : c.accent]];
    ctx.save();
    ctx.font = `600 40px ${c.fontDisplay}`;
    const w = parts.reduce((a, p) => a + ctx.measureText(p[0]).width, 0);
    const x0 = 340 - w / 2;
    drawCard(ctx, c, x0 - 18, 10, w + 36, 56, 1);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    let x = x0;
    for (const [txt, col] of parts) {
      ctx.fillStyle = col;
      ctx.fillText(txt, x, 39); x += ctx.measureText(txt).width;
    }
    ctx.restore();
  }

  pointerDown(p) {
    const b = this._rTag;                            // beat 2: tap the r tag to flip r between 30 cm and 3 cm
    if (this.stage !== 2 || !b || p.x < b.x0 || p.x > b.x1 || p.y < b.y0 || p.y > b.y1) return;
    this._rFrom = this._rCm; this._rTo = this._rTo === 30 ? 3 : 30; this._swT = 0;
    this.animateFor(1200);
  }
}

function bracket(ctx, ink, x0, x1, y) {
  ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y);
  ctx.moveTo(x0, y - 9); ctx.lineTo(x0, y + 9); ctx.moveTo(x1, y - 9); ctx.lineTo(x1, y + 9); ctx.stroke();
}
