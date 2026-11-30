// ThreadStretchScene - three white threads on an iron stand: bare, a brass bob, a steel bob.
// Beat 0: the stand and threads at true scale, a dashed line at the bare thread's end; tap a thread for its length.
// Beat 1: the stretch magnified (x4): brass a little below the line, steel farther; the three lengths.
// Beat 2: the steel thread alone: the bob pulls the thread end down, the thread pulls the bob up, equal arrows, a "?".
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, pill, drawBackdrop, drawFloor, clamp01 } from 'simulations/base/kit/SimLook.js';
import { drawMagnifier, drawStand, drawThread, drawBob, drawForce, toneCol, steelCol } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const GROUND = 488, ROD_X = 96, XS = [235, 385, 540];
const LENS = ['20.0 cm', '20.4 cm', '21.1 cm'];
const EXT_PX = [0, 4.4, 12.1];        // (length - 20 cm) at 11 px per cm
const MAG = 4, NAT = 220;             // the stretch is drawn x4 from beat 1; natural length 20 cm = 220 px
const BOBS = [null, { mass: 0.35, metal: 'brass', tag: 'brass' }, { mass: 1.0, metal: 'steel', tag: 'steel' }];
const EASE_S = 0.6, GROW_S = 0.5, ARROW = 104;

const outCubic = (u) => 1 - Math.pow(1 - clamp01(u), 3);

export class ThreadStretchScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'An iron stand holds three white threads. The left hangs empty, the middle holds a small brass bob, the right a larger steel bob. A dashed line marks the empty thread\'s end. The threads read 20.0 cm, 20.4 cm and 21.1 cm: the heavier bob stretches its thread more. On the steel thread, the bob pulls the thread down and the thread pulls the bob up, with equal arrows.';

  constructor(container, config) {
    super(container, config);
    this._tapped = [false, false, false];
  }

  enter() { this._tapped = [false, false, false]; }
  busy() { return (this.stage === 1 && this.age < EASE_S + 0.1) || (this.stage === 2 && this.age < GROW_S + 0.1); }

  get _mag() { return this.stage === 0 ? 1 : 1 + (MAG - 1) * outCubic(this.stage === 1 ? this.age / EASE_S : 1); }
  get _armY() { return GROUND - 26 - 410 + 30; }
  get _lineY() { return this._armY + 8 + NAT; }
  _endY(i) { return this._lineY + EXT_PX[i] * this._mag; }

  pointerDown(p) {
    if (this.stage > 1) return;
    for (let i = 0; i < 3; i++) {
      if (Math.abs(p.x - XS[i]) < 36 && p.y > this._armY && p.y < this._endY(i) + 100) {
        this._tapped[i] = true;
      }
    }
  }

  testState() {
    return { stage: this.stage, chips: this._chips().map((k) => LENS[k]), ends: [0, 1, 2].map((i) => Math.round(this._endY(i) - this._lineY)) };
  }
  _chips() { return [0, 1, 2].filter((i) => this.stage === 1 || (this.stage === 0 && this._tapped[i])); }

  draw(ctx, c) {
    const s = this.stage, armY = this._armY, lineY = this._lineY;
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    drawFloor(ctx, c, GROUND, { setting: 'lab' });
    const st = drawStand(ctx, c, { x: ROD_X, groundY: GROUND, h: 410, arm: 520 });
    // dashed reference line at the bare thread's natural end
    ctx.save();
    if (s === 2) ctx.globalAlpha = 0.3;
    ctx.setLineDash([14, 9]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(XS[0] - 50, lineY); ctx.lineTo(XS[2] + 62, lineY);
    ctx.strokeStyle = alpha(c.label, 0.75); ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    const bobs = [];
    for (let i = 0; i < 3; i++) {
      const dim = s === 2 && i !== 2, x = XS[i], end = this._endY(i);
      ctx.save();
      if (dim) ctx.globalAlpha = 0.3;
      // a ring on the cross-rod
      ctx.beginPath(); ctx.ellipse(x, armY, 5, 9, 0, 0, Math.PI * 2);
      ctx.strokeStyle = steelCol(c); ctx.lineWidth = 3; ctx.stroke();
      drawThread(ctx, c, { x0: x, y0: armY + 9, x1: x, y1: end, w: 3.5, lit: s === 2 && i === 2 });
      if (BOBS[i]) {
        const b = drawBob(ctx, c, { x, top: end - 2, mass: BOBS[i].mass, metal: BOBS[i].metal });
        bobs[i] = b;
        if (s < 2) {
          const left = i === 1;
          pill(ctx, c, BOBS[i].tag, left ? x - b.w / 2 - 12 : x + b.w / 2 + 12, b.centre.y + 6, { size: 26, align: left ? 'right' : 'left', bg: c.raised });
        }
      } else {
        ctx.beginPath(); ctx.arc(x, end, 3.5, 0, Math.PI * 2); ctx.fillStyle = alpha(c.label, 0.9); ctx.fill();
      }
      ctx.restore();
    }
    if (s === 1) this._loupes(ctx, c, lineY);
    // chips: lengths under the threads, off the stand base (the steel one is past the base's end)
    for (const i of this._chips()) {
      const y = i === 2 ? GROUND - 26 : 428;
      pill(ctx, c, LENS[i], XS[i], y, { size: 26, align: 'center', bg: mix(c.raised, toneCol(c, 1), 0.22) });
    }
    if (s === 0) pill(ctx, c, 'Tap a thread to read its length', 390, 26, { size: 26, align: 'center', bg: c.raised });
    if (s === 1) pill(ctx, c, 'stretch magnified', 390, 26, { size: 26, align: 'center', bg: mix(c.raised, toneCol(c, 2), 0.3) });
    if (s === 2) {
      const j = this._endY(2), g = outCubic(this.age / GROW_S), L = ARROW * g;
      if (L > 4) {
        drawForce(ctx, c, { x: XS[2] - 15, y: j, dx: 0, dy: L, tone: 'load', width: 13 });
        drawForce(ctx, c, { x: XS[2] + 15, y: j, dx: 0, dy: -L, tone: 'pull', width: 13 });
      }
      pill(ctx, c, '?', XS[2] - 30, j - 120, { size: 34, align: 'right', bg: mix(c.raised, toneCol(c, 5), 0.3) });
    }
    void st; void bobs;
  }

  // Beat 1: a magnifier over each loaded thread's end, at 9 x real size (1 cm = 100 px):
  // the dashed line near the top, the thread running past it, a bracket on the stretch.
  _loupes(ctx, c, lineY) {
    const u = outCubic(this.age / EASE_S), Z = 100;
    if (u <= 0.02) return;
    ctx.save(); ctx.globalAlpha *= u;
    for (const [i, cx] of [[1, 310], [2, 462]]) {
      const cy = 196, top = cy - 56, ext = (EXT_PX[i] / 11) * Z * u;
      const mg = drawMagnifier(ctx, c, { x: cx, y: cy, r: 72, from: [XS[i], this._endY(i)] });
      mg.clip((g) => {
        g.save(); g.setLineDash([22, 13]); g.lineCap = 'round';
        g.beginPath(); g.moveTo(cx - 80, top); g.lineTo(cx + 80, top);
        g.strokeStyle = alpha(c.label, 0.8); g.lineWidth = 5; g.stroke(); g.restore();
        drawThread(g, c, { x0: cx - 10, y0: cy - 90, x1: cx - 10, y1: top + ext, w: 8 });
        g.beginPath(); g.arc(cx - 10, top + ext + 7, 7, 0, Math.PI * 2);
        g.strokeStyle = steelCol(c); g.lineWidth = 5; g.stroke();
        const col = toneCol(c, 2);
        g.save(); g.lineCap = 'round';
        g.beginPath(); g.moveTo(cx + 22, top); g.lineTo(cx + 36, top); g.moveTo(cx + 29, top); g.lineTo(cx + 29, top + ext);
        g.moveTo(cx + 22, top + ext); g.lineTo(cx + 36, top + ext);
        g.strokeStyle = darken(col, 0.35); g.lineWidth = 9; g.stroke();
        g.strokeStyle = col; g.lineWidth = 5; g.stroke(); g.restore();
      });
    }
    ctx.restore();
  }
}
