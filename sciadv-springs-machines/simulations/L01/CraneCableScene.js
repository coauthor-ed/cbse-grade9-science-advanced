// CraneCableScene - a wheel is rigid, a rope is not.
// Beat 0: a tower crane holds a concrete beam on one steel cable from its drum.
// Beat 1: a cable can only pull: a loose piece buckles when pushed, goes straight when pulled; a heavier beam stretches it more.
// Beat 2: the beam pulls the bottom end down, the drum pulls the top end up; every piece is pulled from both sides.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, pill, drawBackdrop, drawFloor, drawCard, clamp01, lerp } from 'simulations/base/kit/SimLook.js';
import { ease, spring } from 'simulations/base/kit/SimAnim.js';
import { drawCrane, drawCable, drawCableLoose, drawHookBlock, drawBeam, drawMagnifier, drawForce, toneCol } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const GROUND = 474, HOOK_Y = 262, BEAM_TOP = 352;
const W_MIN = 5000, W_MAX = 20000, W_DEF = 12000;
const END_LEN = 90, MID_LEN = 44, PUSH_S = 1.6;
const CARD = { x: 470, y: 14, w: 196, h: 150 };

export class CraneCableScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'A tower crane holds a concrete beam on one steel cable wound on its drum. A loose cable piece bends when pushed and goes straight when pulled; a heavier beam stretches the cable more. The beam pulls the lower end down and the drum pulls the top end up.';
  static CONTROLS = [
    { type: 'slider', id: 'weight', label: 'Beam weight', min: W_MIN, max: W_MAX, step: 1000, value: W_DEF, suffix: ' N' },
  ];

  constructor(container, config) {
    super(container, config);
    this._w = W_DEF;
  }

  enter() {}
  busy() { return (this.stage === 1 && this.age < PUSH_S + 0.3) || (this.stage === 2 && this.age < 0.9); }
  isControlHidden(id) { return id === 'weight' ? this.stage !== 1 : super.isControlHidden(id); }
  getControlValue(id) { return id === 'weight' ? this._w : super.getControlValue(id); }
  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'weight') this._w = Number(v);
    this.requestUiUpdate?.();
  }

  get _gap() { return 8 + 40 * this._w / W_MAX; }

  testState() {
    return { stage: this.stage, weight: this._w, gap: Math.round(this._gap), upLen: END_LEN, downLen: END_LEN, midUp: MID_LEN, midDown: MID_LEN };
  }

  draw(ctx, c) {
    const s = this.stage;
    drawBackdrop(ctx, c, 'plain', { setting: 'sky' });
    drawFloor(ctx, c, GROUND);
    ctx.save();
    if (s === 2) ctx.globalAlpha = 0.32;
    const cr = drawCrane(ctx, c, { baseX: 132, groundY: GROUND, mastH: 344, jibL: 300, counterL: 92, trolleyX: 330 });
    const sh = cr.trolleySheave, cx = sh.x + sh.r - 2;
    const lit = s === 0 ? toneCol(c, 5) : null;
    const top = [[cr.cableFrom.x, cr.cableFrom.y], [cr.mastTop.x + 24, cr.jibY + 4], [sh.x - sh.r, sh.y - 2]];
    drawCable(ctx, c, { pts: top, width: 4, hilite: lit });
    ctx.restore();
    if (s !== 2) drawCable(ctx, c, { pts: [[cx, sh.y], [cx, HOOK_Y]], width: 6, hilite: lit });
    ctx.save();
    if (s === 2) ctx.globalAlpha = 0.32;
    const hb = drawHookBlock(ctx, c, { x: cx, y: HOOK_Y });
    drawBeam(ctx, c, { cx: hb.hookTip.x, top: BEAM_TOP, w: 220, h: 42, hook: hb.hookTip, seed: 3 });
    ctx.restore();
    if (s === 0) {
      pill(ctx, c, 'drum', cr.drum.x - 46, cr.drum.y - 46, { size: 26, align: 'center', bg: c.raised });
      pill(ctx, c, 'cable', cx + 18, (sh.y + HOOK_Y) / 2, { size: 26, align: 'left', bg: mix(c.raised, toneCol(c, 5), 0.25) });
      pill(ctx, c, 'beam', hb.hookTip.x + 130, BEAM_TOP + 64, { size: 26, align: 'left', bg: c.raised });
    } else if (s === 1) {
      this._pushPull(ctx, c);
      this._stretch(ctx, c, cx, sh.y);
    } else {
      this._forces(ctx, c, cx, sh, hb);
    }
  }

  // a loose piece of cable: pushed, it buckles; pulled, it goes straight
  _pushPull(ctx, c) {
    const t = this.age, k = CARD;
    drawCard(ctx, c, k.x, k.y, k.w, k.h, 1);
    const push = clamp01(t / 0.6), pull = clamp01((t - 1.0) / 0.6);
    const sag = pull > 0 ? lerp(34, 0, ease.inOutCubic(pull)) : 34 * ease.inOutCubic(push);
    const y = k.y + 64, x0 = k.x + 26, x1base = k.x + k.w - 34;
    const x1 = pull > 0 ? x1base : lerp(x1base, x1base - 30, ease.inOutCubic(push));
    // the left end is held in a clamp
    ctx.fillStyle = c.stroke; ctx.beginPath(); ctx.roundRect(x0 - 16, y - 16, 16, 32, 4); ctx.fill();
    if (sag > 0.5) drawCableLoose(ctx, c, { x0, y0: y, x1, y1: y, sag, width: 8 });
    else drawCable(ctx, c, { pts: [[x0, y], [x1, y]], width: 8 });
    if (pull > 0) drawForce(ctx, c, { x: x1, y, dx: 30 + 10 * pull, dy: 0, tone: 'pull', width: 10 });
    else drawForce(ctx, c, { x: x1 + 44, y, dx: -40, dy: 0, tone: 'effort', width: 10 });
    pill(ctx, c, pull > 0 ? 'pull: tight' : 'push: bends', k.x + k.w / 2, k.y + k.h - 30, { size: 26, align: 'center', bg: c.raised });
  }

  // close-up of the cable above the hook: two paint marks, the stretch between them grows with the weight
  _stretch(ctx, c, cx, shY) {
    const py = (shY + HOOK_Y) / 2;
    const mg = drawMagnifier(ctx, c, { x: 560, y: 330, r: 88, from: [cx, py] });
    const g = this._gap, mid = mg.cy;
    mg.clip(() => {
      drawCable(ctx, c, { pts: [[mg.cx - 40, mg.cy - 120], [mg.cx - 40, mg.cy + 120]], width: 30 });
      ctx.fillStyle = toneCol(c, 8);
      for (const yy of [mid - 34 - g / 2, mid + 34 + g / 2]) { ctx.beginPath(); ctx.roundRect(mg.cx - 58, yy - 4, 36, 8, 3); ctx.fill(); }
      // the unloaded mark position, as a dashed ghost
      ctx.strokeStyle = alpha(c.label, 0.6); ctx.lineWidth = 3; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(mg.cx - 62, mid + 34 + 4); ctx.lineTo(mg.cx - 18, mid + 34 + 4); ctx.stroke(); ctx.setLineDash([]);
      // bracket for the stretch
      const bx = mg.cx - 8, y0 = mid + 34 + 4, y1 = mid + 34 + g / 2 + g / 2;
      ctx.strokeStyle = c.label; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(bx, y0); ctx.lineTo(bx, y1); ctx.moveTo(bx - 6, y0); ctx.lineTo(bx + 6, y0); ctx.moveTo(bx - 6, y1); ctx.lineTo(bx + 6, y1); ctx.stroke();
    });
    pill(ctx, c, `${this._w} N`, mg.cx, mg.cy - mg.r - 26, { size: 28, align: 'center', bg: mix(c.raised, toneCol(c, 6), 0.25) });
    pill(ctx, c, 'stretch', mg.cx + 6, mg.cy + 56, { size: 26, align: 'left', bg: c.raised });
  }

  // the two end pulls sit off the cable run (on the sheave top, at the hook tip under the block), so the lit cable
  // stays bare between them; one middle piece goes into a magnifier, pulled from both of its ends
  _forces(ctx, c, x, sh, hb) {
    const a = clamp01(spring(this.age - 0.1));
    const yTop = sh.y + sh.r + 6, yBot = HOOK_Y;
    drawCable(ctx, c, { pts: [[x, yTop - 8], [x, yBot]], width: 8, hilite: toneCol(c, 5) });
    const L = END_LEN * a;
    const upY = sh.y - sh.r - 4, downY = hb.hookTip.y + 2;   // the beam acts on the hook tip
    drawForce(ctx, c, { x, y: upY, dx: 0, dy: -L, tone: 'pull', label: 'drum', side: 1, width: 14 });
    drawForce(ctx, c, { x, y: downY, dx: 0, dy: L, tone: 'pull', label: 'beam', side: -1, width: 14 });
    // the middle piece: two paint ticks on the real cable, and the same piece in the lens
    const my = Math.round((yTop + yBot) / 2), h = 30;
    ctx.save(); ctx.strokeStyle = c.accent; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const yy of [my - h / 2, my + h / 2]) { ctx.beginPath(); ctx.moveTo(x - 11, yy); ctx.lineTo(x + 11, yy); ctx.stroke(); }
    ctx.restore();
    const mg = drawMagnifier(ctx, c, { x: x + 172, y: my + 10, r: 82, from: [x + 8, my] });
    const m = MID_LEN * a, ph = 44;
    mg.clip(() => {
      // the rest of the cable, faint, then the piece itself, bold, with its two cut ends marked
      ctx.save(); ctx.globalAlpha = 0.28;
      drawCable(ctx, c, { pts: [[mg.cx, mg.cy - mg.r - 4], [mg.cx, mg.cy + mg.r + 4]], width: 26 });
      ctx.restore();
      drawCable(ctx, c, { pts: [[mg.cx, mg.cy - ph / 2], [mg.cx, mg.cy + ph / 2]], width: 26 });
      ctx.strokeStyle = c.accent; ctx.lineWidth = 5; ctx.lineCap = 'round';
      for (const yy of [mg.cy - ph / 2, mg.cy + ph / 2]) { ctx.beginPath(); ctx.moveTo(mg.cx - 20, yy); ctx.lineTo(mg.cx + 20, yy); ctx.stroke(); }
      drawForce(ctx, c, { x: mg.cx, y: mg.cy - ph / 2 - 3, dx: 0, dy: -m, tone: 'pull', width: 12 });
      drawForce(ctx, c, { x: mg.cx, y: mg.cy + ph / 2 + 3, dx: 0, dy: m, tone: 'pull', width: 12 });
    });
    pill(ctx, c, '?', x - 40, my, { size: 40, align: 'right', bg: c.accent });
  }
}
