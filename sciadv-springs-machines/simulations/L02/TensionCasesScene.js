// TensionCasesScene - which thread pulls hardest? Three slotted bobs hung in series: 1 kg, 2 kg, 3 kg.
// Beat 0: each thread's tension bar (mass below x 9.8): 58.8 / 49 / 29.4 N; brackets over the bobs each thread holds.
// Beat 1: the chain on a lift accelerating up at a (dial 0-2 m/s2): bars = mass below x (9.8 + a); factor chip.
// Beat 2: the chain becomes a heavy 1 kg rope with a 5 kg load: tension 49 N at the bottom, 58.8 N at the top.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { alpha, mix, darken, lighten, pill, rr, drawBackdrop, drawFloor, clamp01 } from 'simulations/base/kit/SimLook.js';
import { drawThread, drawBob, drawForce, toneCol, steelCol, woodCol } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const G = 9.8, GROUND = 488, CX = 250, RING_Y = 76, THREAD = 30;
const MASSES = [1, 2, 3], BOB_W = [66, 80, 92];
const BAR_X = 330, BAR_H = 30, PX_PER_N = 3, ROPE_PX_PER_N = 2;
const CYCLE = 0.6, MORPH_S = 0.8, ROPE_KG = 1, LOAD_KG = 5;
const SUP = '\u00b2';
const fmt = (v) => String(Math.round(v * 10) / 10);

export class TensionCasesScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static NOTE_STAGE = -1;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'Three bobs hang one below the other: 1 kg, 2 kg and 3 kg. Each thread holds everything below it, so the top thread pulls hardest: 58.8 N, 49 N, 29.4 N. Lifting the chain with acceleration 2 m/s squared raises them to 70.8 N, 59 N and 35.4 N. A heavy 1 kg rope holding 5 kg carries 49 N at the bottom and 58.8 N at the top.';
  static CONTROLS = [
    { type: 'slider', id: 'acc', label: 'Lift acceleration a', min: 0, max: 2, step: 0.5, value: 2, suffix: ' m/s' + SUP },
  ];

  constructor(container, config) {
    super(container, config);
    this._a = 0;
  }

  enter(stage) { this._a = stage === 1 ? 2 : 0; this.requestUiUpdate?.(); }
  busy() {
    if (this.stage === 0) return this.age < CYCLE * 3 + 0.3;
    if (this.stage === 2) return this.age < MORPH_S + 0.2;
    return false;
  }
  isControlHidden(id) { return id === 'acc' ? this.stage !== 1 : super.isControlHidden(id); }
  getControlValue(id) { return id === 'acc' ? this._a : super.getControlValue(id); }
  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'acc') this._a = Math.max(0, Math.min(2, Number(v) || 0));
  }

  // tension in thread i (0 = top) = mass below x (g + a)
  _below(i) { return MASSES.slice(i).reduce((a, b) => a + b, 0); }
  _T(i) { return this._below(i) * (G + this._a); }

  testState() {
    return {
      stage: this.stage, a: this._a,
      bars: [0, 1, 2].map((i) => fmt(this._T(i))).join(','),
      lens: [0, 1, 2].map((i) => Math.round(this._T(i) * PX_PER_N)).join(','),
      factor: ((G + this._a) / G).toFixed(2),
      rope: [fmt(LOAD_KG * G), fmt((LOAD_KG + ROPE_KG) * G)].join(','),
    };
  }

  // chain geometry: thread i runs from tops[i] to bobTop[i]
  _layout() {
    const rows = [];
    let y = RING_Y + 8;
    for (let i = 0; i < 3; i++) {
      const w = BOB_W[i], h = Math.round(w * 0.95);
      rows.push({ y0: y, y1: y + THREAD, w, h, bottom: y + THREAD + 16 + h });
      y = y + THREAD + 16 + h;
    }
    return rows;
  }

  draw(ctx, c) {
    const st = this.stage;
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    drawFloor(ctx, c, GROUND, { setting: 'lab' });
    this._support(ctx, c, st === 1);
    const morph = st === 2 ? clamp01(this.age / MORPH_S) : 0;
    const rows = this._layout();
    if (morph < 1) {
      ctx.save(); ctx.globalAlpha *= 1 - morph;
      this._chain(ctx, c, rows, st);
      ctx.restore();
    }
    if (st === 2) {
      ctx.save(); ctx.globalAlpha *= morph;
      this._rope(ctx, c);
      ctx.restore();
    }
    if (st === 1) {
      const a = this._a;
      if (a > 0) drawForce(ctx, c, { x: 110, y: 250, dx: 0, dy: -40 - 45 * a, tone: 1, width: 15 });
      else { ctx.beginPath(); ctx.arc(110, 250, 9, 0, Math.PI * 2); ctx.fillStyle = toneCol(c, 1); ctx.fill(); }
      pill(ctx, c, 'a = ' + fmt(a) + ' m/s' + SUP, 110, 290, { size: 26, align: 'center', bg: mix(c.raised, toneCol(c, 1), 0.25) });
      pill(ctx, c, '(g + a)/g = ' + ((G + a) / G).toFixed(2), 500, 466, { size: 28, align: 'center', bg: c.raised });
    }
  }

  // a steel support beam with a ring; on the lift beat it hangs from a cable
  _support(ctx, c, lift) {
    const steel = steelCol(c), rim = darken(steel, 0.5);
    ctx.save(); ctx.lineCap = 'round';
    if (lift) {
      for (const w of [9, 5]) { ctx.beginPath(); ctx.moveTo(CX, 0); ctx.lineTo(CX, 40); ctx.strokeStyle = w === 9 ? rim : steel; ctx.lineWidth = w; ctx.stroke(); }
    } else {
      for (const x of [CX - 80, CX + 80]) {
        rr(ctx, x - 6, 0, 12, 44, 4); ctx.fillStyle = steel; ctx.fill(); ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
      }
    }
    rr(ctx, CX - 110, 38, 220, 22, 6); ctx.fillStyle = steel; ctx.fill();
    ctx.fillStyle = darken(steel, 0.18); ctx.fillRect(CX - 108, 52, 216, 7);
    ctx.fillStyle = alpha(lighten(steel, 0.5), 0.85); ctx.fillRect(CX - 102, 42, 204, 4);
    rr(ctx, CX - 110, 38, 220, 22, 6); ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(CX, RING_Y - 4, 9, 0, Math.PI * 2); ctx.strokeStyle = rim; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = steel; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.restore();
  }

  _chain(ctx, c, rows, st) {
    // brackets (beat 0): thread i over every bob below it, lit one at a time then all
    if (st === 0) {
      const last = rows[2].bottom, all = clamp01((this.age - CYCLE * 3) / 0.3);
      for (let i = 0; i < 3; i++) {
        const p = (this.age - i * CYCLE) / CYCLE, pulse = p > 0 && p < 1 ? Math.sin(Math.PI * p) : 0;
        const on = Math.max(pulse, all);
        const bx = 150 + i * 20, y0 = (rows[i].y0 + rows[i].y1) / 2;
        const col = toneCol(c, 3);
        ctx.save(); ctx.globalAlpha *= 0.25 + 0.75 * on; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(bx + 14, y0); ctx.lineTo(bx, y0); ctx.lineTo(bx, last); ctx.lineTo(bx + 14, last);
        ctx.strokeStyle = darken(col, 0.35); ctx.lineWidth = 8; ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = 4.5; ctx.stroke();
        ctx.restore();
      }
    }
    for (let i = 0; i < 3; i++) {
      const r = rows[i];
      drawThread(ctx, c, { x0: CX, y0: r.y0, x1: CX, y1: r.y1 + 2, w: 3.5, lit: st === 0 && this.age < CYCLE * 3 && Math.floor(this.age / CYCLE) === i });
      drawBob(ctx, c, { x: CX, top: r.y1, w: r.w, mass: MASSES[i], metal: 'brass', form: 'slotted', label: MASSES[i] + ' kg', labelSize: 26 });
    }
    // tension bars, one per thread, computed (gone at once when the chain becomes the rope)
    for (let i = 0; i < 3 && st !== 2; i++) {
      const r = rows[i], y = (r.y0 + r.y1) / 2, T = this._T(i), L = T * PX_PER_N, col = toneCol(c, 5);
      ctx.save(); ctx.setLineDash([6, 6]); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(CX + 12, y); ctx.lineTo(BAR_X - 6, y); ctx.strokeStyle = alpha(c.label, 0.55); ctx.lineWidth = 3; ctx.stroke();
      ctx.restore();
      rr(ctx, BAR_X, y - BAR_H / 2, L, BAR_H, 8); ctx.fillStyle = col; ctx.fill();
      ctx.save(); rr(ctx, BAR_X, y - BAR_H / 2, L, BAR_H, 8); ctx.clip();
      ctx.fillStyle = darken(col, 0.16); ctx.fillRect(BAR_X, y + 4, L, BAR_H);
      ctx.fillStyle = alpha(lighten(col, 0.45), 0.8); ctx.fillRect(BAR_X + 6, y - BAR_H / 2 + 4, L - 12, 4);
      ctx.restore();
      rr(ctx, BAR_X, y - BAR_H / 2, L, BAR_H, 8); ctx.strokeStyle = darken(col, 0.42); ctx.lineWidth = 2.5; ctx.stroke();
      ctx.save(); ctx.font = `800 24px ${c.fontBody}`; ctx.fillStyle = lighten(col, 0.85); ctx.textBaseline = 'middle';
      ctx.fillText(this._below(i) + ' kg', BAR_X + 10, y + 1); ctx.restore();
      pill(ctx, c, fmt(T) + ' N', BAR_X + L + 10, y, { size: 30, align: 'left', bg: c.raised });
    }
  }

  // a thick 1 kg rope with a 5 kg load; a band beside it as wide as the tension at each height
  _rope(ctx, c) {
    const y0 = RING_Y + 6, y1 = 330, rw = 22;
    const rope = mix(woodCol(c), c.gold, 0.35), rim = darken(rope, 0.45);
    rr(ctx, CX - rw / 2, y0, rw, y1 - y0, 8); ctx.fillStyle = rope; ctx.fill();
    ctx.save(); rr(ctx, CX - rw / 2, y0, rw, y1 - y0, 8); ctx.clip();
    ctx.fillStyle = darken(rope, 0.18); ctx.fillRect(CX + 2, y0, rw, y1 - y0);
    ctx.strokeStyle = alpha(darken(rope, 0.4), 0.85); ctx.lineWidth = 3;
    for (let y = y0 - 10; y < y1; y += 14) { ctx.beginPath(); ctx.moveTo(CX - rw / 2, y); ctx.lineTo(CX + rw / 2, y + 12); ctx.stroke(); }
    ctx.restore();
    rr(ctx, CX - rw / 2, y0, rw, y1 - y0, 8); ctx.strokeStyle = rim; ctx.lineWidth = 2.5; ctx.stroke();
    drawBob(ctx, c, { x: CX, top: y1 - 8, w: 96, mass: LOAD_KG, metal: 'brass', form: 'slotted', label: LOAD_KG + ' kg', labelSize: 28 });
    // the tension band: width = T x 2 px, T = (load + rope below) x g, from 49 N at the bottom to 58.8 N at the top
    const Tb = LOAD_KG * G, Tt = (LOAD_KG + ROPE_KG) * G, bx = BAR_X;
    const col = toneCol(c, 5);
    const gr = ctx.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, darken(col, 0.12)); gr.addColorStop(1, lighten(col, 0.25));
    ctx.beginPath(); ctx.moveTo(bx, y0); ctx.lineTo(bx + Tt * ROPE_PX_PER_N, y0); ctx.lineTo(bx + Tb * ROPE_PX_PER_N, y1); ctx.lineTo(bx, y1); ctx.closePath();
    ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = darken(col, 0.42); ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save(); ctx.setLineDash([6, 6]); ctx.strokeStyle = alpha(c.label, 0.55); ctx.lineWidth = 3;
    for (const y of [y0 + 4, y1 - 4]) { ctx.beginPath(); ctx.moveTo(CX + 16, y); ctx.lineTo(bx - 6, y); ctx.stroke(); }
    ctx.restore();
    pill(ctx, c, fmt(Tt) + ' N', bx + Tt * ROPE_PX_PER_N + 12, y0 + 16, { size: 30, align: 'left', bg: c.raised });
    pill(ctx, c, fmt(Tb) + ' N', bx + Tb * ROPE_PX_PER_N + 12, y1 - 16, { size: 30, align: 'left', bg: c.raised });
    pill(ctx, c, ROPE_KG + ' kg rope', CX - 24, (y0 + y1) / 2, { size: 26, align: 'right', bg: c.raised });
  }
}
