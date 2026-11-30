// StretchedBandScene - the force that gives back (blk-l02-s08), on the L02 iron stand.
// Beat 0: a rubber band holds a 200 g bob, stretched well past the dashed natural-length mark; its pull arrow.
// Beat 1: a hand pushes the bob slowly up to the mark; the pull shrinks with the stretch and is zero there.
// Beat 2: the band at its natural length, lit; a book that slid to a stop, dim, beside a question chip.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, lighten, pill, rr, drawBackdrop, drawFloor, drawCard, clamp, clamp01 } from 'simulations/base/kit/SimLook.js';
import { figureLook } from 'simulations/base/kit/SimFigure.js';
import { drawStand, drawBob, drawForce, toneCol, steelCol, woodCol } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const GROUND = 488, ROD_X = 90, ARM = 220, HX = ROD_X + ARM;
const PX_CM = 8, NAT_CM = 20, START_CM = 30, ARROW_PER_CM = 13;
const BOB_W = 72;
const PUSH_AT = 0.3, PUSH_S = 2;
const inOut = (u) => { u = clamp01(u); return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; };

export class StretchedBandScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A rubber band hangs from the iron stand and holds a 200 g bob. It is stretched to 30 cm, well past the dashed mark at its natural length of 20 cm, and an arrow shows it pulling the bob up. A hand pushes the bob slowly up: the arrow shrinks as the stretch shrinks and is gone at the mark. Drag the bob to stretch the band again. Last, a book that slid to a stop on a table, beside a question mark.';

  constructor(container, config) {
    super(container, config);
    this._cm = START_CM;
    this._drag = null;
    this._manual = false;
  }

  get _hookY() { return 98 + 34; }
  get _markY() { return this._hookY + NAT_CM * PX_CM; }

  enter(stage) {
    this._drag = null;
    this._manual = false;
    this._cm = stage === 2 ? NAT_CM : START_CM;
  }
  busy() {
    if (this._drag) return true;
    if (this.stage === 1 && !this._manual) return this.age < PUSH_AT + PUSH_S + 0.2;
    if (this.stage === 2) return this.age < 0.7;
    return false;
  }
  update() {
    if (this.stage === 1 && !this._manual) {
      this._cm = START_CM - (START_CM - NAT_CM) * inOut((this.age - PUSH_AT) / PUSH_S);
    }
  }

  get _bobTop() { return this._hookY + this._cm * PX_CM; }
  get _arrowLen() { return (this._cm - NAT_CM) * ARROW_PER_CM; }

  pointerDown(p) {
    if (this.stage > 1) return;
    const y = this._bobTop;
    if (Math.abs(p.x - HX) < 56 && p.y > y - 30 && p.y < y + 100) {
      this._drag = { dy: p.y - y };
      this._manual = true;
    }
  }
  pointerMove(p) {
    if (!this._drag) return;
    const top = p.y - this._drag.dy;
    this._cm = clamp((top - this._hookY) / PX_CM, NAT_CM, START_CM);
  }
  pointerUp() { this._drag = null; }

  testState() {
    const L = this._arrowLen, s = this._cm - NAT_CM;
    return { stage: this.stage, cm: Math.round(this._cm * 10) / 10, stretch: Math.round(s * 100) / 100, arrow: Math.round(L * 10) / 10, ratio: s > 0.05 ? Math.round(L / s * 100) / 100 : 0, hand: this._handOn() };
  }
  _handOn() { return this.stage >= 1 || this._cm < START_CM - 0.05; }

  draw(ctx, c) {
    const st = this.stage;
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    drawFloor(ctx, c, GROUND, { setting: 'lab' });
    const stand = drawStand(ctx, c, { x: ROD_X, groundY: GROUND, h: 420, arm: ARM + 40 });
    const hookY = this._hookY, markY = this._markY, top = this._bobTop;
    // the S-hook hangs from the arm: a ring round the cross-rod, then the shank down to the band
    ctx.beginPath(); ctx.ellipse(HX, stand.armY, 6, 10, 0, 0, Math.PI * 2);
    ctx.strokeStyle = darken(steelCol(c), 0.45); ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = steelCol(c); ctx.lineWidth = 3.5; ctx.stroke();
    this._hook(ctx, c, HX, stand.armY + 6, hookY);

    // the dashed natural-length mark
    ctx.save(); ctx.lineCap = 'round'; ctx.setLineDash([12, 9]); ctx.lineWidth = 4;
    ctx.strokeStyle = st === 2 ? alpha(c.label, 0.45) : alpha(c.label, 0.75);
    ctx.beginPath(); ctx.moveTo(150, markY); ctx.lineTo(440, markY); ctx.stroke(); ctx.restore();
    if (st < 2) pill(ctx, c, 'natural length', 450, markY, { size: 26, align: 'left', bg: c.raised });

    // beat 1: ghost arrows at the heights the push passed
    if (st === 1) {
      const u = this._manual ? 1 : (this.age - PUSH_AT) / PUSH_S;
      [0, 1 / 3, 2 / 3].forEach((f, i) => {
        if (u + 1e-6 < f) return;
        const cm = START_CM - (START_CM - NAT_CM) * f, y = hookY + cm * PX_CM, L = (cm - NAT_CM) * ARROW_PER_CM;
        const x = HX - 74 - i * 34;
        ctx.save(); ctx.globalAlpha = 0.38;
        drawForce(ctx, c, { x, y, dx: 0, dy: -L, tone: 'pull', width: 12 });
        ctx.restore();
        ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = alpha(toneCol(c, 5), 0.5); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + 8, y); ctx.lineTo(HX - 34, y); ctx.stroke(); ctx.restore();
      });
    }

    // the band
    const lit = st === 2;
    this._band(ctx, c, HX, hookY, top + 6, lit);
    const bob = drawBob(ctx, c, { x: HX, top, w: BOB_W, metal: 'brass' });
    pill(ctx, c, '200 g', HX + BOB_W / 2 + 12, bob.centre.y + 6, { size: 26, align: 'left', bg: c.raised });
    if (this._handOn()) this._hand(ctx, c, HX, bob.bottom, st === 2 ? 0.55 : 1);

    // the pull arrow: from the bob's top (where the band holds it), up, beside the band so the band stays seen
    const L = this._arrowLen;
    if (L > 2) drawForce(ctx, c, { x: HX - 28, y: top + 4, dx: 0, dy: -L, tone: 'pull', width: 15 });

    // the length: a bracket and a reading beside the band
    const bx = HX + 40;
    ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = st === 2 ? toneCol(c, 3) : c.labelMuted; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx - 8, hookY); ctx.lineTo(bx + 4, hookY); ctx.moveTo(bx, hookY); ctx.lineTo(bx, top); ctx.moveTo(bx - 8, top); ctx.lineTo(bx + 4, top); ctx.stroke();
    ctx.restore();
    const shown = Math.round(this._cm * 10) / 10;
    pill(ctx, c, `${shown.toFixed(1)} cm`, bx + 14, hookY + 30, { size: 34, display: true, align: 'left', bg: lit ? mix(c.raised, toneCol(c, 3), 0.3) : c.raised });

    if (st === 0 && !this._manual && this.age > 1.2) {
      const k = 0.5 + 0.5 * Math.sin(this.age * 4);
      pill(ctx, c, 'drag the bob', HX, bob.bottom + 34, { size: 26, align: 'center', bg: mix(c.raised, toneCol(c, 1), 0.2 + 0.15 * k) });
    }
    if (st === 2) this._inset(ctx, c);
  }

  // a steel S-hook from the arm
  _hook(ctx, c, x, y0, y1) {
    const s = steelCol(c);
    ctx.save(); ctx.lineCap = 'round';
    for (const [w, col] of [[8, darken(s, 0.45)], [4.5, s]]) {
      ctx.beginPath(); ctx.moveTo(x, y0 + 4); ctx.lineTo(x, y1 - 12);
      ctx.arc(x + 7, y1 - 7, 7, Math.PI, Math.PI * 0.05, true);
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
    }
    ctx.restore();
  }

  // the rubber band: a flat loop of two strands, thinner as it stretches (L03 band colour)
  _band(ctx, c, x, y0, y1, lit) {
    const rub = darken(mix(c.gold, c.flame, 0.35), 0.12);
    const len = y1 - y0, w = Math.max(6, 11 - (len / PX_CM - NAT_CM) * 0.35), spread = 7 + 5 * (NAT_CM * PX_CM / len);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const path = () => {
      ctx.beginPath(); ctx.moveTo(x - 3, y0 - 2);
      ctx.bezierCurveTo(x - spread, y0 + len * 0.3, x - spread, y1 - len * 0.25, x - 3, y1);
      ctx.moveTo(x + 3, y0 - 2);
      ctx.bezierCurveTo(x + spread, y0 + len * 0.3, x + spread, y1 - len * 0.25, x + 3, y1);
    };
    if (lit) { path(); ctx.strokeStyle = alpha(toneCol(c, 3), 0.35); ctx.lineWidth = w + 18; ctx.stroke(); }
    path(); ctx.strokeStyle = darken(rub, 0.38); ctx.lineWidth = w + 3; ctx.stroke();
    path(); ctx.strokeStyle = rub; ctx.lineWidth = w; ctx.stroke();
    ctx.translate(-w * 0.2, 0); path(); ctx.strokeStyle = alpha(lighten(rub, 0.45), 0.7); ctx.lineWidth = Math.max(1.5, w * 0.25); ctx.stroke();
    ctx.restore();
    // the loops over the hook and through the bob's eye
    ctx.save();
    for (const yy of [y0 - 2, y1]) {
      ctx.beginPath(); ctx.ellipse(x, yy, 6, 4, 0, 0, Math.PI * 2);
      ctx.strokeStyle = darken(rub, 0.38); ctx.lineWidth = 5; ctx.stroke();
      ctx.strokeStyle = rub; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.restore();
  }

  // a hand from the lower right, palm up, fingers flat under the bob
  _hand(ctx, c, x, yb, a) {
    let skin;
    try { skin = figureLook(c, { skin: 1 }).skin; } catch (e) { skin = mix(c.flame, c.gold, 0.5); }
    const rim = darken(skin, 0.35), sleeve = toneCol(c, 5);
    const px = x + 4, py = yb + 2;
    ctx.save(); ctx.globalAlpha = a; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // forearm and sleeve
    const ax = px + 150, ay = 540;
    for (const [w, col] of [[40, rim], [35, skin]]) {
      ctx.beginPath(); ctx.moveTo(px + 34, py + 18); ctx.lineTo(ax, ay);
      ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(px + 34 + (ax - px - 34) * 0.62, py + 18 + (ay - py - 18) * 0.62); ctx.lineTo(ax + 10, ay + 10);
    ctx.strokeStyle = darken(sleeve, 0.35); ctx.lineWidth = 50; ctx.stroke();
    ctx.strokeStyle = sleeve; ctx.lineWidth = 45; ctx.stroke();
    // palm, flat under the bob
    rr(ctx, px - 30, py, 76, 26, 13); ctx.fillStyle = skin; ctx.fill(); ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
    rr(ctx, px - 26, py + 15, 66, 9, 5); ctx.fillStyle = darken(skin, 0.12); ctx.fill();
    // fingers toward the left, tips curled up at the bob's far side
    for (let i = 0; i < 4; i++) {
      const fy = py + 3 + i * 5.5;
      rr(ctx, px - 46 - (i === 0 ? 0 : 3), fy, 34, 8, 4); ctx.fillStyle = i % 2 ? darken(skin, 0.06) : skin; ctx.fill();
      ctx.strokeStyle = rim; ctx.lineWidth = 2; ctx.stroke();
    }
    // thumb on the near side
    rr(ctx, px + 14, py - 8, 26, 12, 6); ctx.fillStyle = skin; ctx.fill(); ctx.strokeStyle = rim; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  // beat 2: a dim inset of a book that slid to a stop on a table, and a question chip
  _inset(ctx, c) {
    const k = clamp01(this.age / 0.4), x = 452, y = 196, w = 212, h = 170;
    ctx.save(); ctx.globalAlpha = 0.75 * k;
    drawCard(ctx, c, x, y, w, h);
    const ty = y + h - 52, wood = woodCol(c);
    rr(ctx, x + 12, ty, w - 24, 14, 5); ctx.fillStyle = wood; ctx.fill(); ctx.strokeStyle = darken(wood, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
    rr(ctx, x + 22, ty + 14, 12, 30, 4); ctx.fill(); ctx.stroke();
    rr(ctx, x + w - 34, ty + 14, 12, 30, 4); ctx.fill(); ctx.stroke();
    const cover = toneCol(c, 6), bw = 64, bh = 22;
    for (const [bx, a] of [[x + 22, 0.18], [x + 58, 0.3]]) {
      ctx.save(); ctx.globalAlpha *= a; rr(ctx, bx, ty - bh, bw, bh, 5); ctx.fillStyle = cover; ctx.fill(); ctx.restore();
    }
    const bx = x + w - 24 - bw;
    rr(ctx, bx, ty - bh, bw, bh, 5); ctx.fillStyle = cover; ctx.fill(); ctx.strokeStyle = darken(cover, 0.4); ctx.lineWidth = 2.5; ctx.stroke();
    rr(ctx, bx + 6, ty - bh + 6, bw - 12, bh - 12, 3); ctx.fillStyle = lighten(c.raised, 0.2); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.globalAlpha = k;
    pill(ctx, c, '?', 400, 232, { size: 44, display: true, align: 'center', bg: mix(c.raised, toneCol(c, 1), 0.3) });
    ctx.restore();
  }
}
