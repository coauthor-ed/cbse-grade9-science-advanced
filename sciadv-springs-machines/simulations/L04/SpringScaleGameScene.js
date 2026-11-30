/**
 * SpringScaleGameScene - L04 mini-game "mark the faces, then weigh" (no timer, retries free).
 * Three spring balances A, B, C hang from an iron rack, each with a blank face ruled in cm.
 * Hang a known weight (1, 2, 3 N): the pointer drops to its height; stamp the mark there.
 * With all three marks a balance's unknown unlocks: hang it, read the pointer against your own
 * marks, type the load in newtons and Check. Cleared when all three unknowns read within 0.5 N.
 * The stretch is computed from F = k x per balance; no k and no true load is ever printed.
 * Board = GameBoard (kit GameFrame); hero = a canvas inside it.
 */
import { GameBoard, mountGame, onTap, finishGame } from 'simulations/base/kit/GameFrame.js';
import { loadColors, pill, drawBackdrop, drawFloor, lighten, darken, mix } from 'simulations/base/kit/SimLook.js';
import { drawBob, drawCoilSpring, drawPointerRuler, drawSlotted, steelCol, ironCol, toneCol, woodCol } from '../shared/MachineKit.js';

const FH = 500, GY = 488, DPR = 2;
const XS_WIDE = [100, 290, 480], XS_PHONE = [90, 300, 510];
const NAMES = ['A', 'B', 'C'];
const K = [40, 20, 10];                 // N/m, never printed
const U = [1.5, 2.5, 1.5];              // unknown loads (N), never printed
const KNOWN = [1, 2, 3];
const TOL = 0.5;
const RACK = 12, TOP = 44, NAT = 120, Y0 = TOP + NAT, PX = 6;
// three different coils: A stiff (40 N/m), B (20 N/m), C soft (10 N/m); all hang 120 px empty
const COIL = [{ wire: 'thick', coils: 9, r: 23 }, { wire: 6, coils: 11, r: 21 }, { wire: 'thin', coils: 13, r: 19 }];
const DUR = 0.6;
const cmOf = (i, F) => (100 * F) / K[i];
const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1);

const CSS = `
.ss { gap: 6px; }
.ss .gm-head h2 { margin: 0; font-size: 30px; line-height: 1.15; }
.ss .gm-head { padding-right: 70px; }
.ss .kicker { display: none; }
.ss .play { display: flex; gap: 14px; align-items: stretch; flex: 1 1 auto; min-height: 0; }
.ss .board { position: relative; flex: 0 0 auto; height: 100%; aspect-ratio: 860 / 500; border-radius: var(--sim-radius-md, 12px); overflow: hidden;
  border: 3px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent); cursor: pointer; }
.ss .board canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.ss .panel { flex: 1 1 auto; display: flex; flex-direction: column; gap: 7px; min-width: 0; }
.ss .row { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.ss .pkr { padding-right: 74px; }
.ss .lab { display: none; }
.ss .row .btn { min-height: 50px; min-width: 56px; padding: 0 10px; font-size: 26px; font-weight: 800; }
.ss .pk { font-family: var(--sim-font-display); flex: 1 1 0; }
.ss .hg { flex: 1 1 0; padding: 0 4px !important; }
.ss .pk[aria-pressed="true"], .ss .hg[aria-pressed="true"] { background: var(--sim-series-1); color: var(--sim-ink-on-1, var(--sim-bg-deep)); border-color: var(--sim-series-1); }
.ss .pk[data-ok="1"]::after { content: ''; display: inline-block; width: 12px; height: 12px; margin-left: 6px; border-radius: 50%; background: var(--sim-good); }
.ss .btn:disabled { opacity: 0.4; }
.ss .stamp { flex: 1 1 auto; }
.ss .rd { display: none; }
.ss .num { width: 96px; min-height: 50px; box-sizing: border-box; font: 700 26px var(--sim-font-display); text-align: center;
  border-radius: var(--sim-radius-sm, 8px); border: 2px solid var(--sim-stroke); background: var(--sim-bg-surface); color: var(--sim-label); }
.ss .num:disabled { opacity: 0.45; }
.ss .unit { font-size: 26px; font-weight: 800; }
.ss .again { display: none; }
.ss .again[data-on="1"] { display: inline-flex; align-items: center; }
.ss .say { margin: 0; font-size: 26px; line-height: 1.2; font-weight: 800; min-height: 1.2em; }
.ss .say[data-k="good"] { color: var(--sim-good); }
.ss .say[data-k="miss"] { color: var(--sim-bad); }
.sim-dom-root--portrait .ss .play { flex-direction: column; gap: 8px; }
.sim-dom-root--portrait .ss .board { width: 100%; height: auto; aspect-ratio: 680 / 500; }
.sim-dom-root--portrait .ss .gm-head { padding-right: 0; }
.sim-dom-root--portrait .ss .gm-head h2 { font-size: 21px; }
.sim-dom-root--portrait .ss .panel { order: -1; gap: 6px; }
.sim-dom-root--portrait .ss .pkr { padding-right: 56px; }
.sim-dom-root--portrait .ss .say { font-size: 15px; min-height: 2.6em; }
.sim-dom-root--portrait .ss .row .btn { flex: 1 1 0; min-height: 44px; min-width: 44px; padding: 0 6px; font-size: 17px; }
.sim-dom-root--portrait .ss .pk { font-size: 20px !important; }
.sim-dom-root--portrait .ss .row.st .btn { flex: 1 1 auto; }
.sim-dom-root--portrait .ss .num { flex: 1 1 auto; width: 70px; min-height: 44px; font-size: 20px; }
.sim-dom-root--portrait .ss .unit { font-size: 17px; }
`;

export class SpringScaleGameScene extends GameBoard {
  static HEIGHT = 405;
  static ARIA_LABEL = 'Three spring balances A, B and C hang from a rack, each with a blank face ruled in centimetres. '
    + 'Hang the 1, 2 and 3 newton weights on a balance and stamp a mark where its pointer rests. With all three marks, '
    + 'its unknown load unlocks: hang it, read the pointer against your marks, type the load in newtons and check it.';
  static OBJECTIVE = { prompt: { en: 'Calibrate all three blank balances with the known weights, then read all three unknown loads to within half a newton.' } };

  constructor(container, config) {
    super(container, config);
    this._reset();
  }

  _reset() {
    this.sel = 0;
    this.bal = NAMES.map(() => ({ marks: new Set(), hang: null, ext: 0, from: 0, to: 0, t0: 0, res: null, entry: '' }));
    this.allWon = false;
    this._anim = false;
  }

  async setup() {
    await super.setup();
    mountGame(this, {
      check: false,
      css: CSS,
      onResize: () => this.paint(),
      html: `<div class="gm ss">
        <div class="gm-head"><p class="kicker">Spring balances</p><h2>Mark, then weigh</h2></div>
        <div class="play">
          <div class="board" aria-hidden="true"><canvas></canvas></div>
          <div class="panel">
            <div class="row pkr"><span class="lab">Balance</span>${NAMES.map((n, i) => `<button type="button" class="tap btn pk" data-i="${i}" aria-pressed="false">${n}</button>`).join('')}</div>
            <div class="row hgr"><span class="lab">Hang</span>${KNOWN.map((w) => `<button type="button" class="tap btn hg" data-w="${w}" aria-pressed="false">${w} N</button>`).join('')}<button type="button" class="tap btn hg hgu" data-w="u" aria-pressed="false" aria-label="Hang the unknown load">?</button></div>
            <div class="row st"><button type="button" class="tap btn stamp">Stamp the mark</button><span class="rd" aria-live="polite"></span></div>
            <div class="row en"><span class="lab">Unknown</span><input class="num" type="text" inputmode="decimal" aria-label="Unknown load in newtons" maxlength="5"><span class="unit">N</span>
              <button type="button" class="tap btn chk">Check</button><button type="button" class="tap btn again">Try again</button></div>
            <p class="say" aria-live="polite"></p>
          </div>
        </div>
      </div>`,
    });
    const q = (s) => this.root?.querySelector(s);
    if (!q('.stamp')) return;
    this.root.querySelectorAll('.pk').forEach((el) => onTap(el, () => this.pick(Number(el.dataset.i))));
    this.root.querySelectorAll('.hg').forEach((el) => onTap(el, () => this.hang(el.dataset.w === 'u' ? 'u' : Number(el.dataset.w))));
    onTap(q('.stamp'), () => this.stamp());
    onTap(q('.chk'), () => this.check());
    onTap(q('.again'), () => this.again());
    q('.num').addEventListener('input', (e) => { this.bal[this.sel].entry = e.target.value; this.ui(); });
    q('.num').addEventListener('keydown', (e) => { if (e.key === 'Enter') this.check(); });
    q('.board').addEventListener('click', (e) => {
      const r = e.currentTarget.getBoundingClientRect();
      const xs = this.xs || XS_WIDE, x = ((e.clientX - r.left) / r.width) * (this.fw || 860);
      this.pick(x < (xs[0] + xs[1]) / 2 + 60 ? 0 : x < (xs[1] + xs[2]) / 2 + 60 ? 1 : 2);
    });
    this.ui();
  }

  // ---- input
  pick(i) { if (i === this.sel) return; this.sel = i; this.ui(); }
  hang(w) {
    const b = this.bal[this.sel];
    if (w === 'u' && b.marks.size < 3) return;
    if (b.hang === w) return;
    b.hang = w;
    b.from = b.ext; b.to = w == null ? 0 : cmOf(this.sel, w === 'u' ? U[this.sel] : w); b.t0 = performance.now();
    if (w !== 'u' && b.res && !b.res.ok) { b.res = null; }
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) b.ext = b.to;
    this.ui();
    if (!reduce) this._spin();
  }
  stamp() {
    const b = this.bal[this.sel];
    if (!this.canStamp()) return;
    b.marks.add(b.hang);
    this.ui();
  }
  canStamp() { const b = this.bal[this.sel]; return typeof b.hang === 'number' && !b.marks.has(b.hang) && !this._moving(b); }
  check() {
    const b = this.bal[this.sel], i = this.sel;
    if (b.hang !== 'u' || this._moving(b)) return;
    const v = parseFloat(String(b.entry).replace(',', '.'));
    if (!Number.isFinite(v)) { this._say = { k: 'miss', t: 'Type the load in newtons first.' }; this.ui(); return; }
    const d = v - U[i];
    b.res = { ok: Math.abs(d) < TOL - 1e-9, hi: d > 0, v };
    this._say = null;
    if (!this.allWon && this.bal.every((x) => x.res?.ok)) {
      this.allWon = true;
      finishGame(this);
      this.quill?.perform?.('hop');
    }
    this.ui();
  }
  again() { const b = this.bal[this.sel]; b.res = null; b.entry = ''; this._say = null; this.ui(); this.root?.querySelector('.num')?.focus(); }

  _moving(b) { return b.t0 > 0 && performance.now() - b.t0 < DUR * 1000 && b.ext !== b.to; }
  busy() { return this._anim; }
  _spin() {
    if (this._anim) return;
    this._anim = true;
    const step = () => {
      const now = performance.now();
      let any = false;
      for (const b of this.bal) {
        const u = Math.min(1, (now - b.t0) / (DUR * 1000));
        b.ext = b.from + (b.to - b.from) * (1 - (1 - u) ** 3);
        if (u < 1) any = true; else b.ext = b.to;
      }
      this.paint();
      if (any && this.root) requestAnimationFrame(step);
      else { this._anim = false; this.ui(); }
    };
    requestAnimationFrame(step);
  }

  checkObjective() {
    if (this.bal.some((b) => !b.res)) return null;
    const miss = this.bal.filter((b) => !b.res.ok).length;
    return miss === 0 ? { ok: true } : { ok: false, hint: `${miss} balance${miss > 1 ? 's' : ''} to re-read.` };
  }
  resetChallenge() { super.resetChallenge?.(); this._reset(); this.ui(); }

  // ---- DOM
  ui() {
    const q = (s) => this.root?.querySelector(s);
    if (!q('.stamp')) return;
    const i = this.sel, b = this.bal[i], moving = this._moving(b);
    this.root.querySelectorAll('.pk').forEach((el) => {
      const k = Number(el.dataset.i);
      el.setAttribute('aria-pressed', String(k === i));
      el.dataset.ok = this.bal[k].res?.ok ? '1' : '0';
      el.setAttribute('aria-label', `Balance ${NAMES[k]}: ${this.bal[k].marks.size} of 3 marks${this.bal[k].res?.ok ? ', read' : ''}`);
    });
    this.root.querySelectorAll('.hg').forEach((el) => {
      const w = el.dataset.w === 'u' ? 'u' : Number(el.dataset.w);
      el.setAttribute('aria-pressed', String(b.hang === w));
      if (w === 'u') el.disabled = b.marks.size < 3;
    });
    const st = q('.stamp');
    st.disabled = !this.canStamp();
    st.textContent = typeof b.hang === 'number' ? (b.marks.has(b.hang) ? `${b.hang} N mark stamped` : `Stamp the ${b.hang} N mark`) : 'Stamp the mark';
    q('.rd').textContent = b.hang == null ? '' : `pointer ${f1(b.to)} cm`;
    const num = q('.num');
    num.disabled = b.hang !== 'u' || !!b.res;
    if (num.value !== b.entry) num.value = b.entry;
    q('.chk').disabled = b.hang !== 'u' || !!b.res || moving || !String(b.entry).trim();
    q('.again').dataset.on = b.res && !b.res.ok ? '1' : '0';
    const say = q('.say');
    let k = '', t = '';
    if (this._say) { k = this._say.k; t = this._say.t; }
    else if (b.res?.ok) {
      k = 'good';
      const left = this.bal.filter((x) => !x.res?.ok).length;
      t = this.allWon ? `${NAMES[i]}: within half a newton. All three balances read.` : `${NAMES[i]}: within half a newton (pointer ${f1(b.to)} cm). ${left} to go.`;
    } else if (b.res) {
      k = 'miss';
      t = `${NAMES[i]}: too ${b.res.hi ? 'high' : 'low'}. The pointer sits at ${f1(b.to)} cm: compare it with your marks.`;
    } else if (b.hang === 'u') t = 'Read the pointer against your marks, then type the load.';
    else if (b.marks.size < 3) t = `${NAMES[i]}: ${b.marks.size} of 3 marks stamped.`;
    else t = `${NAMES[i]}: face marked. Hang the unknown load.`;
    say.dataset.k = k; say.textContent = t;
    this.requestUiUpdate?.();
    this.paint();
  }

  // ---- drawing
  canvasCtx(cv) {
    // design height is fixed (500); the wide desktop board draws 860 wide (with the weight bench),
    // the phone board 680 (no bench), so text stays readable at 390
    const el = cv.parentElement;
    const w = Math.max(160, Math.round(el?.clientWidth || 340));
    const h = Math.max(120, Math.round(el?.clientHeight || (w * FH) / 680));
    const fw = this.fw = (FH * w) / h > 770 ? 860 : 680;
    this.xs = fw > 770 ? XS_WIDE : XS_PHONE;
    cv.width = w * DPR; cv.height = h * DPR;
    const ctx = cv.getContext('2d');
    ctx.setTransform((DPR * w) / fw, 0, 0, (DPR * h) / FH, 0, 0);
    ctx.clearRect(0, 0, fw, FH);
    return ctx;
  }

  paint() {
    const cv = this.root?.querySelector('.board canvas');
    if (!cv) return;
    this.colors = this.colors || loadColors(this.root);
    const c = this.colors, ctx = this.canvasCtx(cv), fw = this.fw;
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    drawFloor(ctx, c, GY);
    drawRack(ctx, c, fw);
    if (fw > 770) drawBench(ctx, c);
    const ts = fw > 770 ? 32 : 26;
    this.bal.forEach((b, i) => { if (i !== this.sel) drawBalance(ctx, c, i, this.xs[i], b, false, ts); });
    drawBalance(ctx, c, this.sel, this.xs[this.sel], this.bal[this.sel], true, ts);
  }
}

// The bench right of C (wide board only): the weight set, 100 g slotted masses (1, 2, 3 N) and the unknown.
const BENCH_Y = 392, BENCH_X0 = 636, BENCH_X1 = 854;
const BENCH_ITEMS = [{ x: 664, n: 1 }, { x: 728, n: 2 }, { x: 792, n: 3 }, { x: 838, n: null }];
function drawBench(ctx, c) {
  const wood = woodCol(c), rim = darken(wood, 0.45), y = BENCH_Y, w = BENCH_X1 - BENCH_X0;
  for (const x of [BENCH_X0 + 14, BENCH_X1 - 26]) {
    ctx.fillStyle = darken(wood, 0.25); ctx.beginPath(); ctx.roundRect(x, y + 12, 12, GY - y - 12, 3); ctx.fill();
  }
  ctx.fillStyle = rim; ctx.beginPath(); ctx.roundRect(BENCH_X0 - 2, y - 2, w + 4, 22, 7); ctx.fill();
  ctx.fillStyle = wood; ctx.beginPath(); ctx.roundRect(BENCH_X0, y, w, 16, 6); ctx.fill();
  ctx.fillStyle = lighten(wood, 0.3); ctx.fillRect(BENCH_X0 + 6, y + 2, w - 12, 3);
  for (const it of BENCH_ITEMS) {
    if (it.n == null) {
      drawBob(ctx, c, { x: it.x, top: y - 16 - Math.round(30 * 1.12), mass: 0.2, metal: 'iron', w: 30, label: '?', labelSize: 22 });
      continue;
    }
    const dh = Math.round(40 * 0.24);
    drawSlotted(ctx, c, { x: it.x, top: y - it.n * dh - 4, n: it.n, w: 40, hanger: false });
    pill(ctx, c, `${it.n} N`, it.x, y + 46, { size: 24, align: 'center', bg: c.raised });
  }
}

// The iron rack: two posts on feet and a crossbar the balances hang from.
function drawRack(ctx, c, fw) {
  const iron = ironCol(c);
  for (const x of [16, fw - 16]) {
    ctx.fillStyle = darken(iron, 0.25); ctx.beginPath(); ctx.roundRect(x - 22, GY - 10, 44, 12, 5); ctx.fill();
    ctx.fillStyle = iron; ctx.beginPath(); ctx.roundRect(x - 6, RACK, 12, GY - RACK - 6, 5); ctx.fill();
    ctx.fillStyle = lighten(iron, 0.25); ctx.fillRect(x - 4, RACK + 6, 3, GY - RACK - 20);
  }
  ctx.fillStyle = darken(iron, 0.3); ctx.beginPath(); ctx.roundRect(8, RACK + 2, fw - 16, 14, 6); ctx.fill();
  ctx.fillStyle = iron; ctx.beginPath(); ctx.roundRect(8, RACK, fw - 16, 12, 6); ctx.fill();
  ctx.fillStyle = lighten(iron, 0.3); ctx.fillRect(16, RACK + 2, fw - 32, 3);
}

// One balance: a coil hung from the rack, a pale cm scale beside it with the pointer needle from the hook,
// the learner's marks, and the weight on the hook.
function drawBalance(ctx, c, i, cx, b, lit, ts = 26) {
  const steel = steelCol(c), rim = darken(steel, 0.35);
  ctx.save();
  ctx.globalAlpha = lit ? 1 : 0.45;
  // hanger ring and strap from the rack (the coil and the scale hang from it)
  ctx.lineWidth = 5; ctx.strokeStyle = rim;
  ctx.beginPath(); ctx.arc(cx, RACK + 16, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = rim; ctx.beginPath(); ctx.roundRect(cx - 4, RACK + 22, 8, TOP - RACK - 22, 2); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx - 4, RACK + 30, 72, 7, 3); ctx.fill();
  ctx.beginPath(); ctx.roundRect(cx + 61, RACK + 30, 6, Y0 - 46 - RACK - 28, 2); ctx.fill();
  const ext = b.ext * PX;
  const sp = drawCoilSpring(ctx, c, { x: cx, top: TOP, natural: NAT, ext, ...COIL[i], lit: lit ? toneCol(c, 5) : undefined });
  const ru = drawPointerRuler(ctx, c, { x: cx + 34, top: Y0 - 46, cm: 32, pxPerCm: PX, zeroY: Y0, w: 60, side: 'left', minor: 1, every: 10, numSize: ts, pointer: b.ext, pointerFrom: cx + 4, tone: 6 });
  ctx.font = `800 24px ${c.fontBody || 'Nunito, sans-serif'}`; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = c.label;
  ctx.fillText('cm', cx + 64, (ru?.box?.y1 ?? 400) + 4);
  // the learner's marks: a bar across the ticks, a pill fanned out to the right of the scale
  const mk = toneCol(c, 1);
  let last = -1e9;
  [...b.marks].sort((a, z) => a - z).forEach((F) => {
    const y = Y0 + cmOf(i, F) * PX;
    ctx.fillStyle = mk; ctx.beginPath(); ctx.roundRect(cx + 34, y - 2.5, 60, 5, 2); ctx.fill();
    const ly = Math.max(y, last + ts + 8);
    last = ly;
    ctx.strokeStyle = mk; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx + 94, y); ctx.lineTo(cx + 100, ly); ctx.stroke();
    pill(ctx, c, `${F} N`, cx + 102, ly, { align: 'left', bg: mk, size: ts - 2 });
  });
  // name plate left of the coil top
  pill(ctx, c, NAMES[i], cx - 30, TOP + 26, { size: ts, display: true, align: 'right', bg: lit ? toneCol(c, 1) : steel });
  // the hung weight: 100 g slotted masses, or the unknown
  if (b.hang != null) {
    const hook = sp?.hook?.y ?? sp?.bottom ?? (Y0 + ext);
    if (b.hang === 'u') {
      drawBob(ctx, c, { x: cx, top: hook, mass: 0.2, metal: 'iron', w: 48, label: '?', labelSize: 26 });
    } else {
      const sl = drawSlotted(ctx, c, { x: cx, top: hook, n: b.hang, w: 52 });
      pill(ctx, c, `${b.hang} N`, cx, (sl?.bottom ?? hook + 90) + ts * 0.5 + 8, { size: ts - 2, align: 'center', bg: c.raised });
    }
  }
  ctx.restore();
}
