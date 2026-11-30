// GrowingPullScene - the k = 100 N/m spring on the iron stand, its end pulled down slowly by a hand.
// Beat 0: the pull grows 1 N per cm (0 -> 6 cm); each centimetre leaves its arrow in a six-frame strip.
//   The learner can drag the handle; Reset empties the strip.
// Beat 1: the strip lit, a dashed 6 N by 6 cm ghost over it and a question chip; the spring dimmed.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { mix, alpha, rr, pill, chipRow, drawBackdrop, drawFloor, drawCard, clamp, clamp01 } from 'simulations/base/kit/SimLook.js';
import { drawStand, drawCoilSpring, drawPointerRuler, drawHandOnBar, drawForce, toneCol, steelCol, TONES } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }]];
const FLOOR = 400, ARM_Y = 40, TOP = 48, XS = 300, PPC = 21, PX_PER_N = 12, K_N_PER_CM = 1;   // k = 100 N/m
const STRIP = { x: 16, y: 410, w: 648, h: 100 }, STEP_S = 0.4;

export class GrowingPullScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static CONTROLS_IN_SIGHT = true;
  static CONTROLS = [{ type: 'button', id: 'reset', label: 'Reset' }];
  static ARIA_LABEL = 'A coil spring with k = 100 N/m hangs from an iron stand beside a centimetre ruler. A hand pulls its end down slowly. A pull arrow grows with the stretch: 1 N at 1 cm up to 6 N at 6 cm. A strip of six frames below keeps the arrow at every centimetre; no two are the same length.';

  constructor(container, config) {
    super(container, config);
    this._ext = 0; this._filled = [false, false, false, false, false, false];
    this._auto = false; this._drag = null; this._mine = false; this._found = false;
  }

  enter(stage) {
    this._drag = null; this._mine = false; this._found = false;
    if (stage === 1) { this._ext = 6; this._filled = this._filled.map(() => true); this._auto = false; return; }
    this._ext = 0; this._filled = this._filled.map(() => false); this._auto = true;
    if (reducedMotion()) { this._ext = 6; this._fill(); this._auto = false; }
  }
  busy() { return this._auto; }
  isControlHidden(id) { return id === 'reset' && this.stage !== 0; }

  update() {
    if (this.stage === 0 && this._auto) {
      this._ext = Math.min(6, this.age / STEP_S);
      this._fill();
      if (this._ext >= 6) this._auto = false;
    }
  }
  _fill() {
    for (let k = 1; k <= 6; k++) if (this._ext >= k - 0.02) this._filled[k - 1] = true;
  }
  _pull() { return this._ext * K_N_PER_CM; }
  _hookY() { return this._zero() + this._ext * PPC; }
  _zero() { return TOP + this._nat; }
  get _nat() { return 121; }          // the module coil's natural length (MK default for 12 thin coils)
  _barY() { return this._hookY() + 26; }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'reset') {
      this._ext = 0; this._filled = this._filled.map(() => false); this._auto = false; this._mine = true; this._found = false;
    }
  }
  pointerDown(p) {
    if (this.stage !== 0) return;
    const by = this._barY();
    if (Math.abs(p.x - XS) < 60 && Math.abs(p.y - by) < 50) {
      this._auto = false; this._drag = { dy: p.y - by };
    }
  }
  pointerMove(p) {
    if (!this._drag) return;
    const y = p.y - this._drag.dy - 26 - this._zero();
    this._ext = clamp(y / PPC, 0, 6);
    if (Math.abs(this._ext - Math.round(this._ext)) < 0.12) this._ext = Math.round(this._ext);
    this._fill();
    if (this._mine && !this._found && this._filled.every(Boolean)) {
      this._found = true;
      this.celebrate(STRIP.x + STRIP.w / 2, STRIP.y + 40);
    }
  }
  pointerUp() { this._drag = null; }

  testState() {
    return { stage: this.stage, ext: +this._ext.toFixed(2), pull: +this._pull().toFixed(2), filled: this._filled.filter(Boolean).length, frames: this._frameLens() };
  }
  _frameLens() { return this._filled.map((f, i) => (f ? (i + 1) * K_N_PER_CM * PX_PER_N : 0)); }

  draw(ctx, c) {
    const st = this.stage, dimS = st === 1 ? 0.35 : 1;
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    drawFloor(ctx, c, FLOOR, { setting: 'lab' });
    ctx.save(); ctx.globalAlpha *= dimS;
    drawStand(ctx, c, { x: 100, groundY: FLOOR, h: FLOOR - 26 - (ARM_Y - 30), arm: 240 });
    ctx.beginPath(); ctx.ellipse(XS, ARM_Y, 6, 10, 0, 0, Math.PI * 2);
    ctx.strokeStyle = steelCol(c); ctx.lineWidth = 3.5; ctx.stroke();
    const sp = drawCoilSpring(ctx, c, { x: XS, top: TOP, ext: this._ext * PPC });
    drawPointerRuler(ctx, c, { x: XS + 40, top: this._zero() - 24, cm: 6, pxPerCm: PPC, zeroY: this._zero(), every: 2, minor: 2, pointer: this._ext, pointerFrom: XS + 4 });
    // T-handle on the hook, gripped by a fist; forearm down-right
    const by = this._barY();
    ctx.beginPath(); ctx.arc(XS, sp.hook.y + 7, 7, Math.PI * 0.95, Math.PI * 2.5);
    ctx.strokeStyle = steelCol(c); ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(XS, sp.hook.y + 14); ctx.lineTo(XS, by);
    ctx.strokeStyle = steelCol(c); ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(XS - 30, by); ctx.lineTo(XS + 30, by);
    ctx.strokeStyle = steelCol(c); ctx.lineWidth = 9; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 680, STRIP.y + 12); ctx.clip();   // the forearm runs behind the strip
    drawHandOnBar(ctx, c, { x: XS + 6, y: by, w: 40, angle: 0, arm: 28, armLen: 210, skin: 2, sleeve: 3 });
    ctx.restore();
    // the pull acts on the spring: from the spring's end (point of action), down its line, 12 px per N
    const F = this._pull(), L = F * PX_PER_N, ax = XS, ay = sp.hook.y;
    if (L > 3) drawForce(ctx, c, { x: ax, y: ay, dx: 0, dy: L, tone: 'pull', width: 14 });
    const shown = Math.abs(F - Math.round(F)) < 0.05 ? `${Math.round(F)} N` : `${F.toFixed(1)} N`;
    pill(ctx, c, shown, ax - 34, by - 46, { size: 40, display: true, align: 'right', bg: mix(c.raised, toneCol(c, TONES.pull), 0.3) });
    if (st === 0 && this._mine && this._ext === 0 && !this._drag) {
      const k = 0.5 + 0.5 * Math.sin(this.age * 4);
      pill(ctx, c, 'drag down', XS + 108, by + 6, { size: 26, align: 'left', bg: mix(c.raised, c.accent, 0.2 + 0.25 * k) });
    }
    ctx.restore();
    this._strip(ctx, c, st === 1);
    if (st === 1) {
      chipRow(ctx, c, [{ text: '6 N x 6 cm?', bg: mix(c.raised, toneCol(c, TONES.pull), 0.3) }, { text: '?', bg: mix(c.raised, c.accent, 0.35) }], 548, 300, { align: 'center', size: 34 });
    }
  }

  // The six frames: each the pull arrow at that centimetre, hanging from one top line.
  _strip(ctx, c, lit) {
    const { x, y, w, h } = STRIP, fw = w / 6, top = y + 10;
    if (lit) {
      ctx.save(); ctx.strokeStyle = alpha(toneCol(c, TONES.pull), 0.35); ctx.lineWidth = 14;
      rr(ctx, x - 2, y - 2, w + 4, h + 4, 14); ctx.stroke(); ctx.restore();
    }
    drawCard(ctx, c, x, y, w, h);
    for (let i = 0; i < 6; i++) {
      const fx = x + i * fw;
      if (i) {
        ctx.beginPath(); ctx.moveTo(fx, y + 8); ctx.lineTo(fx, y + h - 8);
        ctx.strokeStyle = alpha(c.stroke, 0.5); ctx.lineWidth = 2; ctx.stroke();
      }
      const on = this._filled[i], cx = fx + fw * 0.26;
      if (on) drawForce(ctx, c, { x: cx, y: top, dx: 0, dy: (i + 1) * K_N_PER_CM * PX_PER_N, tone: 'pull', width: 12 });
      else {
        ctx.save(); ctx.setLineDash([5, 5]); ctx.strokeStyle = alpha(c.label, 0.3); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx, top + (i + 1) * PX_PER_N); ctx.stroke(); ctx.restore();
      }
      ctx.save(); ctx.font = `700 26px ${c.fontDisplay || c.fontBody}`; ctx.fillStyle = on ? c.label : alpha(c.label, 0.45);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(`${i + 1} cm`, fx + fw * 0.44, y + h - 22); ctx.restore();
    }
    if (lit) {
      // ghost: one pull of 6 N held over all 6 cm
      ctx.save(); ctx.setLineDash([10, 7]); ctx.strokeStyle = alpha(c.label, 0.8); ctx.lineWidth = 3;
      const x0 = x + fw * 0.26 - 16, x1 = x + 5 * fw + fw * 0.26 + 16;
      ctx.strokeRect(x0, top - 2, x1 - x0, 6 * PX_PER_N + 4); ctx.restore();
    }
    void clamp01;
  }
}
