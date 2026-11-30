// SpringHangScene - a coil spring on the iron stand beside a cm ruler; 100 g slotted weights.
// Setup (s01): 100 g on the hanger, pointer at 2 cm, three discs waiting on the bench.
// Beat 0: two more discs go on, one at a time: the pointer steps 2, 4, 6 cm; a tally of the readings.
// Beat 1: a second, thicker spring beside it, 200 g each: 4 cm and 2 cm; soft and stiff.
// Beat 2: past the limit the first spring stays longer when unloaded; the stiff spring's pull points UP.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { mix, alpha, pill, drawBackdrop, drawFloor, drawBench, drawCard, clamp01, lerp } from 'simulations/base/kit/SimLook.js';
import { drawBob, drawStand, drawCoilSpring, drawPointerRuler, drawSlotted, drawForce, toneCol, steelCol, TONES } from '../shared/MachineKit.js';

const MAP = [[{ idx: 0, dwellMs: null }], [{ idx: 1, dwellMs: null }], [{ idx: 2, dwellMs: null }]];
const GROUND = 488, ARM_Y = 62, TOP = 70, NAT = 124, PPC = 28;
const ZERO = TOP + NAT;                       // the empty spring's hook (0 on both rulers)
const XA = 220, XB = 470, RW = 58;            // spring x; ruler width
const CM_PER_100G = { A: 2, B: 1 };           // A: k = 0.98 N / 0.02 m = 49 N/m; B twice as stiff
const SET_CM = 2, HEAVY_CM = 8;             // beat 2: permanent set after the overstretch
const BENCH = { x0: 520, x1: 664, y: 404 };
const STEP0 = 0.3, FLY = 0.6, SETTLE = 0.4, GAP = 1.0;

const ease = (u) => { u = clamp01(u); return 1 - Math.pow(1 - u, 3); };

export class SpringHangScene extends SimScene {
  static BEAT_STEP_MAP = MAP;
  static BEAT_MAPS = { 3: MAP, [Number.MAX_SAFE_INTEGER]: [[{ idx: 3, dwellMs: null }]] };   // the setup mount: its own stage
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A coil spring hangs from an iron stand beside a centimetre ruler, with a pointer at its lower end. Slotted 100 g weights go on one at a time and the pointer steps down 2, 4 and 6 cm. A thicker spring beside it stretches only 2 cm under 200 g while the first stretches 4 cm. Past its elastic limit the first spring stays longer when unloaded; the stiff spring pulls its load up, against the stretch.';

  _setup() { return this.hostRole === 'setup' || this.stage === 3; }
  _t() { return reducedMotion() ? 99 : this.age; }
  busy() {
    if (this._setup()) return false;
    const lim = [STEP0 + GAP + FLY + SETTLE + 0.2, 0.8, 1.6][this.stage] ?? 0;
    return this.age < lim;
  }

  // Beat 0 timeline: discs on the hanger, A's extension (cm), a disc in flight (0..1) or null.
  _s0(t) {
    let n = 1, ext = 2, fly = null;
    for (let i = 1; i <= 2; i++) {
      const st = STEP0 + (i - 1) * GAP;
      if (t < st) break;
      if (t < st + FLY) { fly = (t - st) / FLY; break; }
      n = i + 1; ext = 2 * i + 2 * ease((t - st - FLY) / SETTLE);
    }
    return { n, ext, fly };
  }
  // Beat 2: A's extension and the heavy ghost's strength.
  _s2(t) {
    const u = ease((t - 0.5) / 0.7);
    return { ext: lerp(HEAVY_CM, SET_CM, u), heavy: 1 - clamp01((t - 0.5) / 0.3), arrow: ease((t - 0.9) / 0.5) };
  }

  testState() {
    const t = this._t(), st = this.stage;
    if (this._setup()) return { stage: 3, setup: true, extA: 2, nA: 1, bench: 3 };
    if (st === 0) { const s = this._s0(t); return { stage: 0, extA: +s.ext.toFixed(2), nA: s.n, rows: this._rows(s).length }; }
    if (st === 1) { const e = ease(t / 0.6); return { stage: 1, extA: +(4 * e).toFixed(2), extB: +(2 * e).toFixed(2), nA: 2, nB: 2 }; }
    const s = this._s2(t);
    return { stage: 2, extA: +s.ext.toFixed(2), extB: 2, nA: 0, nB: 2, arrowUp: s.arrow > 0.5 };
  }
  _rows(s) { const r = [2]; if (s.n >= 2 && s.ext >= 3.99) r.push(4); if (s.n >= 3 && s.ext >= 5.99) r.push(6); return r; }

  // One spring with its ruler, pointer and hanger. Returns the hanger.
  _rig(ctx, c, { x, ext, n, wire = 'thin', coils = 12, lit = false, dim = 1, reading = null, readTone, hilitePointer = false, numberEvery = 2 }) {
    ctx.save(); ctx.globalAlpha *= dim;
    // a ring on the cross-rod for the spring's top loop
    ctx.beginPath(); ctx.ellipse(x, ARM_Y, 6, 10, 0, 0, Math.PI * 2);
    ctx.strokeStyle = steelCol(c); ctx.lineWidth = 3.5; ctx.stroke();
    const sp = drawCoilSpring(ctx, c, { x, top: TOP, natural: NAT, ext: ext * PPC, wire, coils, r: wire === 'thick' ? 20 : 17, lit });
    const hg = n > 0 ? drawSlotted(ctx, c, { x, top: sp.hook.y, n }) : null;
    const ru = drawPointerRuler(ctx, c, { x: x + 40, top: ZERO - 24, cm: 8, pxPerCm: PPC, zeroY: ZERO, w: RW, every: numberEvery, pointer: ext, pointerFrom: x + 4, tone: readTone ?? c.accent, lit: hilitePointer });
    ctx.restore();
    if (reading != null) {
      pill(ctx, c, reading, x + 40 + RW + 12, ru.pointerY, { size: 34, display: true, align: 'left', bg: mix(c.raised, readTone ?? c.accent, 0.28) });
    }
    return { sp, hg, ru };
  }

  draw(ctx, c) {
    const st = this.stage, setup = this._setup(), t = this._t();
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    drawFloor(ctx, c, GROUND, { setting: 'lab' });
    const showBench = setup || st === 0;
    if (showBench) drawBench(ctx, c, BENCH.x0, BENCH.x1, BENCH.y, { h: GROUND - BENCH.y });
    drawStand(ctx, c, { x: 60, groundY: GROUND, h: GROUND - 26 - (ARM_Y - 30), arm: 470 });
    const dTop = 58;   // disc stack top on the bench: w 58 -> dh 14, ry 8.7
    const benchTop = (n) => BENCH.y - 8.7 - n * 14;

    if (setup) {
      this._ghostZero(ctx, c, XA);
      this._rig(ctx, c, { x: XA, ext: 2, n: 1, reading: '2 cm' });
      drawSlotted(ctx, c, { x: (BENCH.x0 + BENCH.x1) / 2, top: benchTop(3), n: 3, hanger: false });
      pill(ctx, c, '100 g each', (BENCH.x0 + BENCH.x1) / 2, BENCH.y - 82, { size: 26, align: 'center', bg: c.raised });
      void dTop;
      return;
    }
    if (st === 0) {
      const s = this._s0(t);
      const rows = this._rows(s), last = rows[rows.length - 1];
      this._rig(ctx, c, { x: XA, ext: s.ext, n: s.n, reading: `${last} cm`, hilitePointer: true });
      const left = 3 - (s.n - 1) - (s.fly != null ? 1 : 0);
      if (left > 0) drawSlotted(ctx, c, { x: (BENCH.x0 + BENCH.x1) / 2, top: benchTop(left), n: left, hanger: false, alpha: 0.75 });
      if (s.fly != null) {
        // one disc lifts off the bench and drops onto the hanger's stack
        const hy = ZERO + s.ext * PPC, stackTop = hy + 14 + Math.max(3, s.n + 1) * 14 + 22 - (s.n + 1) * 14;
        const x0 = (BENCH.x0 + BENCH.x1) / 2, y0 = benchTop(left + 1), u = ease(s.fly);
        const x = lerp(x0, XA, u), y = lerp(y0, stackTop, u) - Math.sin(Math.PI * clamp01(s.fly)) * 90;
        drawSlotted(ctx, c, { x, top: y, n: 1, hanger: false });
      }
      this._tally(ctx, c, rows);
      pill(ctx, c, 'F = kx', (BENCH.x0 + BENCH.x1) / 2, 318, { size: 30, display: true, align: 'center', bg: mix(c.raised, toneCol(c, TONES.pull), 0.3) });
      return;
    }
    if (st === 1) {
      const e = ease(t / 0.6);
      const a = this._rig(ctx, c, { x: XA, ext: 4 * e, n: 2, reading: e > 0.98 ? '4 cm' : null, numberEvery: 2 });
      const b = this._rig(ctx, c, { x: XB, ext: 2 * e, n: 2, wire: 'thick', coils: 8, reading: e > 0.98 ? '2 cm' : null, readTone: toneCol(c, 3) });
      for (const [r, tag, bg] of [[a, 'soft', toneCol(c, 1)], [b, 'stiff', toneCol(c, 3)]]) {
        pill(ctx, c, tag, r.sp.hook.x - 30, TOP + 52, { size: 28, display: true, align: 'right', bg: mix(c.raised, bg, 0.35) });
        pill(ctx, c, '200 g', r.sp.hook.x, r.hg.bottom + 24, { size: 26, align: 'center', bg: c.raised });
      }
      return;
    }
    // stage 2: elastic limit. A: a heavy bob took it past the limit; set down, A stays longer.
    const s = this._s2(t), BOB = { x: 130, floor: 462 };
    this._ghostZero(ctx, c, XA);
    const a = this._rig(ctx, c, { x: XA, ext: s.ext, n: 0, reading: null, hilitePointer: s.heavy <= 0 });
    if (s.heavy > 0) {
      ctx.save(); ctx.globalAlpha *= s.heavy; drawBob(ctx, c, { x: XA, top: a.sp.hook.y - 2, mass: 0.7, metal: 'iron' }); ctx.restore();
    }
    const on = clamp01((this._t() - 0.7) / 0.35);
    if (on > 0) {
      ctx.save(); ctx.globalAlpha *= on;
      drawBob(ctx, c, { x: BOB.x, top: BOB.floor - 74, mass: 0.7, metal: 'iron' });
      ctx.restore();
    }
    if (s.heavy <= 0) {
      // the gap the overstretch left: empty mark to the pointer
      const gx = XA + 26, y0 = ZERO, y1 = ZERO + SET_CM * PPC, col = toneCol(c, TONES.load);
      ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(gx - 6, y0); ctx.lineTo(gx, y0); ctx.lineTo(gx, y1); ctx.lineTo(gx - 6, y1); ctx.stroke(); ctx.restore();
      pill(ctx, c, 'stays longer', XA + 32, y1 + 56, { size: 26, align: 'right', bg: mix(c.raised, col, 0.3) });
    }
    const b = this._rig(ctx, c, { x: XB, ext: 2, n: 2, wire: 'thick', coils: 8, readTone: toneCol(c, 3) });
    this._ghostZero(ctx, c, XB, false);
    // F: the spring's pull on the load, UP, back toward the natural length (the dashed mark)
    const hx = XB - 34, hy = b.sp.hook.y;
    if (s.arrow > 0.05) drawForce(ctx, c, { x: hx, y: hy, dx: 0, dy: -96 * s.arrow, tone: 'pull', width: 14 });
    if (s.arrow > 0.9) pill(ctx, c, 'F = -kx', hx - 8, hy - 128, { size: 30, display: true, align: 'right', bg: mix(c.raised, toneCol(c, TONES.pull), 0.3) });
  }

  // The empty spring's mark: a dashed tick at 0 and a small "empty" tag.
  _ghostZero(ctx, c, x, tag = true) {
    ctx.save(); ctx.setLineDash([9, 7]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - 30, ZERO); ctx.lineTo(x + 40, ZERO);
    ctx.strokeStyle = alpha(c.label, 0.75); ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    if (tag) pill(ctx, c, 'empty', x - 34, ZERO, { size: 26, align: 'right', bg: c.raised });
  }

  // Tally card: up to 3 rows, each a small disc stack and its reading.
  _tally(ctx, c, rows) {
    const x = 486, y = 84, w = 178, rh = 54;
    drawCard(ctx, c, x, y, w, 26 + rh * 3);
    rows.forEach((cm, i) => {
      const ry = y + 22 + i * rh;
      drawSlotted(ctx, c, { x: x + 40, top: ry + 34 - 8 - (i + 1) * 9, n: i + 1, w: 38, hanger: false });
      ctx.save(); ctx.font = `700 34px ${c.fontDisplay || c.fontBody}`; ctx.fillStyle = c.label;
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(`${cm} cm`, x + 78, ry + 22); ctx.restore();
    });
  }
}
