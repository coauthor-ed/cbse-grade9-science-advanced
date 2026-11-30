/**
 * HookeDataScene - the book's spring table becomes a line (L04, blk-l04-s03, 3 beats).
 *   Beat 0: the six rows land on the force-extension grid one by one; the spring on the stand
 *           stretches to each row as it lands. Row chips pick a row to read (F, x).
 *   Beat 1: the line draws through all six points and the origin, which is ringed.
 *   Beat 2: slope triangle (1 m across, 100 N up) tagged k = 100 N/m; a softer spring's flatter
 *           line (50 N/m) in a second tone; the card prints F / x for the picked row.
 * Every number is computed from F = k x (k = 100 or 50 N/m). Portrait is its own layout.
 */
import { SvgScene, liveChip, fill, shade, glossOf } from 'simulations/base/kit/SimSvg.js';
import { ease } from 'simulations/base/kit/SimAnim.js';
import { bindFlow } from 'simulations/base/kit/SimFlowDom.js';
import { plotFrame, plotPanelSvg, axesOnSvg, plotLineSvg, calloutSvg, toScreen, AXES } from 'simulations/base/kit/SimPlotSvg.js';

const K1 = 100, K2 = 50;
const ROWS = [0, 20, 40, 60, 80, 100];
const SOFT_ROWS = [0, 20, 40];
const LAND = 0.4;
const f1 = (v) => v.toFixed(1);
const fx = (v) => (v === 0 ? '0' : v.toFixed(2));
const clamp01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u);
const STEEL = 'color-mix(in srgb, var(--sim-label-muted) 58%, var(--sim-bg-surface))';
const IRON = 'color-mix(in srgb, var(--sim-label) 62%, var(--sim-bg-deep))';
const BRASS = 'var(--sim-gold)';
const WOOD = 'color-mix(in srgb, var(--sim-gold) 55%, var(--sim-bg-surface))';
const DEFAULT_ROW = [5, 5, 3];

export class HookeDataScene extends SvgScene {
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'A spring on a stand and a force-extension graph. Six rows of the table, 0 to 100 newtons with extensions 0 to 1 metre, are plotted one by one; they sit on one straight line through the origin. A slope triangle 1 metre across and 100 newtons up gives k = 100 newtons per metre; a softer spring of 50 newtons per metre gives a flatter line. Row buttons pick a row to read.';
  static CONTROLS = [];
  static HEIGHT = 430;
  static PORTRAIT_HEIGHT = 594;

  async setup() {
    this._row = 5; this._soft = false; this._entryDone = false; this._pick = null;
    this._seen = new Set(); this._found = false;
    await super.setup();
    bindFlow(this.root, { action: (name, v) => this.act(name, v) });
  }

  stageHeight(st) { return st.portrait ? 570 : 430; }

  enter(step) {
    this._row = DEFAULT_ROW[step] ?? 5;
    this._soft = false; this._entryDone = false; this._pick = null; this._seen = new Set();
    this._end = step === 0 ? AXES.end + LAND * ROWS.length + 0.6 : step === 1 ? 1.9 : 0.6;   // beat 2 settles in 0.6 s on the stub's frame
    this.play(this._end);
  }

  pointerDown() { this.skip(); return false; }

  act(name, v) {
    if (name === 'row') {
      const i = Number(v);
      const rows = this._soft ? SOFT_ROWS : ROWS;
      if (!(i >= 0 && i < rows.length)) return;
      this._startPick(i, this._soft);
      if (this.stepIndex === 2 && rows[i] > 0) {
        this._seen.add(`${this._soft ? 's' : 'h'}${i}`);
        const n = [...this._seen].filter((k) => k[0] === (this._soft ? 's' : 'h')).length;
        if (n >= 2 && !this._found) { this._found = true; this.after(0.5, () => this.celebrate()); }
      }
    } else if (name === 'soft' && this.stepIndex === 2) {
      const on = !this._soft;
      this._startPick(on ? 1 : 3, on);
    }
  }

  _startPick(i, soft) {
    const from = this._extNow ?? 0;
    this._soft = soft; this._row = i; this._entryDone = true; this._pick = { from };
    this._end = 0.7;
    this.repaint();
    this.play(0.7);
  }

  geo(st) {
    const P = st.portrait, W = st.W, H = st.H;
    if (P) {
      // chips first: at 390 the scene starts under the slide prose, so the row chips must be the top band
      const chips = { x: 10, y: 8, w: W - 20, rows: 2, h: 44, gap: 6 };
      const card = { x: 192, y: 110, w: W - 202 };
      const rig = { rodX: 26, sx: 100, armY: 130, top: 140, rest: 30, scale: 56, floorY: 322, rulerX: 146 };
      const rect = { x: 4, y: 330, w: W - 8, h: 230 };
      return { P, W, H, card, rig, rect, chips, f: this._frame(rect) };
    }
    const card = { x: 14, y: 10, w: 206 };
    const rig = { rodX: 34, sx: 112, armY: 172, top: 182, rest: 42, scale: 90, floorY: H - 22, rulerX: 172 };
    const rect = { x: 232, y: 6, w: W - 238, h: H - 68 };
    const chips = { x: 240, y: H - 54, w: W - 248, rows: 1, h: 44, gap: 6 };
    return { P, W, H, card, rig, rect, chips, f: this._frame(rect) };
  }

  _frame(rect) {
    return plotFrame(rect, { x: { min: 0, max: 1, n: 5, label: 'extension x (m)' }, y: { min: 0, max: 100, n: 5, label: 'force F (N)' } });
  }

  // Rows of the spring now shown: [F, x] pairs, computed.
  _data(soft) { return (soft ? SOFT_ROWS : ROWS).map((F) => [F, F / (soft ? K2 : K1)]); }

  paint(st) {
    const g = this.geo(st), step = this.stepIndex;
    const rows = this._soft ? SOFT_ROWS : ROWS;
    const items = ROWS.map((F, i) => {
      const off = this._soft && F > 40;
      const idx = this._soft ? SOFT_ROWS.indexOf(F) : i;
      const on = !off && idx === this._row && (this._entryDone || step !== 1);
      return { label: `${F} N`, act: 'row', val: idx, on, off, tone: this._soft ? 3 : 1 };
    });
    if (step === 2) items.push({ label: 'softer', act: 'soft', val: 's', on: this._soft, off: false, tone: 3, sw: true });
    const n = items.length, perRow = Math.ceil(n / g.chips.rows);
    const cw = (g.chips.w - g.chips.gap * (perRow - 1)) / perRow;
    let over = '';
    items.forEach((it, k) => {
      const r = Math.floor(k / perRow), c = k % perRow;
      const x = g.chips.x + c * (cw + g.chips.gap), y = g.chips.y + r * (g.chips.h + g.chips.gap);
      over += `<button type="button" class="tap btn hk-chip${it.on ? ' is-on' : ''}" data-sflow-action="${it.act}" data-sflow-value="${it.val}"`
        + ` aria-pressed="${it.on}"${it.off ? ' disabled' : ''} style="left:${f1(x)}px;top:${f1(y)}px;width:${f1(cw)}px;height:${g.chips.h}px;--c:var(--sim-series-${it.tone});--ci:var(--sim-ink-on-${it.tone}, var(--sim-bg-deep))">`
        + `${it.sw ? '<i class="hk-sw"></i>' : ''}${it.label}</button>`;
    });
    void rows;
    return { svg: plotPanelSvg(g.f) + standSvg(g.rig), over, floor: g.rig.floorY };
  }

  animate(st, t) {
    const live = this.live, g = this.geo(st), step = this.stepIndex, f = g.f;
    const te = this._entryDone ? 99 : t;
    if (t < (this._end ?? 0)) live.more();
    axesOnSvg(live, 'axes', f, step === 0 ? te : 99, { size: 17, fmtX: (v) => (v === 0 ? '0' : v.toFixed(1)) });
    const hard = this._data(false), soft = this._data(true);
    const [ox, oy] = [f.px(0), f.py(0)];
    const A = AXES.end;

    // Beat 2 first draws its own marks under the points.
    if (step === 2) {
      const u = clamp01(te / 0.4), e = ease.smooth(u);
      const x1 = f.px(1), y1 = f.py(100);
      // the triangle's long side lies on the line: a light fill under it, from the origin to (1 m, 100 N)
      const fill = live.shape('trifill', 'path');
      live.attrs(fill, { d: `M${f1(ox)} ${f1(oy)} L${f1(x1)} ${f1(oy)} L${f1(x1)} ${f1(y1)} Z`, style: `fill:var(--sim-annot);fill-opacity:${(0.16 * e).toFixed(3)};stroke:none` });
      const run = `M${f1(ox)} ${f1(oy)} L${f1(ox + (x1 - ox) * e)} ${f1(oy)}`;
      const rise = e > 0 ? `M${f1(x1)} ${f1(oy)} L${f1(x1)} ${f1(oy + (y1 - oy) * clamp01((u - 0.4) / 0.6))}` : '';
      const tri = live.shape('tri', 'path');
      live.attrs(tri, { d: `${run} ${rise}`, style: 'fill:none;stroke:var(--sim-annot);stroke-width:7;stroke-linecap:round;opacity:0.9' });
      const sl = plotLineSvg(live, 'soft', toScreen(f, [[0, 0], [1, K2]]), te, { dur: 0.35, delay: 0.15, by: 'x', tone: 3, width: 5, head: false });
      void sl;
    }
    // The line through the origin (beat 1 draws it, beat 2 keeps it).
    if (step >= 1) {
      plotLineSvg(live, 'line', toScreen(f, [[0, 0], [1, K1]]), step === 1 ? te : 99, { dur: 0.8, delay: 0.02, by: 'x', tone: 1, width: 6, head: false });
    }
    // Points: the hard spring's six rows, then (beat 2) the softer spring's rows.
    const lit = this._litIndex(te, step);
    const ring = step === 1 && !this._entryDone ? -1 : lit;
    hard.forEach(([F, x], i) => {
      const land = step === 0 ? A + LAND * i : -1;
      const u = clamp01((te - land) / 0.35);
      if (u <= 0) return;
      const dy = (1 - quart(u)) * -34;
      const isLit = !this._soft && i === ring;
      const e = live.shape(`p${i}`, 'g', { html: dotSvg(1, isLit) });
      live.attrs(e, { transform: `translate(${f1(f.px(x))} ${f1(f.py(F) + dy)})`, 'data-f': F, 'data-x': x, class: 'hk-pt' });
      live.css(e, { opacity: f1(Math.min(1, u * 2)) });
    });
    if (step === 2) {
      soft.forEach(([F, x], i) => {
        if (F === 0) return;
        const u = clamp01((te - 0.25 - 0.04 * i) / 0.2);
        if (u <= 0) return;
        const e = live.shape(`s${i}`, 'g', { html: dotSvg(3, this._soft && i === lit) });
        live.attrs(e, { transform: `translate(${f1(f.px(x))} ${f1(f.py(F) - (1 - quart(u)) * 30)})`, 'data-f': F, 'data-x': x, class: 'hk-pt hk-soft' });
      });
    }
    // Labels on the figure.
    if (step === 1) {
      calloutSvg(live, 'origin', te - 0.3, { x: ox, y: oy, tx: f.px(0.05), ty: f.py(g.P ? 46 : 40), text: '0 N, 0 m', align: 'left', tone: 'accent' });
    }
    if (step === 2) {
      const pop = te > 0.4 ? 'sv-pop' : null;
      if (pop) {
        liveChip(live, 'k', 'k = 100 N/m', f.px(g.P ? 0.03 : 0.04), f.py(g.P ? 86 : 88), { tone: 1, size: 'big', align: 'left', cls: 'sv-pop hk-k' });
        liveChip(live, 'run', '1 m', f.px(0.62), oy - 20, { tone: 'plain', size: 'sm', cls: 'sv-pop' });
        liveChip(live, 'rise', '100 N', f.px(1) - 10, f.py(66), { tone: 'plain', size: 'sm', align: 'right', cls: 'sv-pop' });
        liveChip(live, 'softer', 'softer', f.px(0.86), f.py(g.P ? 29 : 31), { tone: 3, size: 'sm', cls: 'sv-pop' });
      }
    }
    // The spring on the stand, stretched to the row being read.
    const ext = this._ext(te, t, step, lit);
    this._extNow = ext;
    const row = this._rowNow(lit);
    const rig = live.shape('rig', 'g', { html: rigSvg(g.rig, ext, row.F, this._soft, step === 1 && !this._entryDone) });
    void rig;
    // The reading card.
    const card = live.el('card', { html: cardHtml(g.card, step, row, this._soft, g.P) });
    live.css(card, { opacity: step === 1 && !this._entryDone ? '0.0' : null });
  }

  // Which row is lit at entry time te (beat 0 follows the landing points).
  _litIndex(te, step) {
    if (step === 0 && !this._entryDone) return Math.max(0, Math.min(5, Math.floor((te - AXES.end) / LAND)));
    return this._row;
  }

  _rowNow(i) {
    const F = (this._soft ? SOFT_ROWS : ROWS)[i] ?? 0;
    return { F, x: F / (this._soft ? K2 : K1) };
  }

  _ext(te, t, step, lit) {
    const xs = (this._soft ? SOFT_ROWS : ROWS).map((F) => F / (this._soft ? K2 : K1));
    if (this._pick) return this._pick.from + (xs[this._row] - this._pick.from) * ease.smooth(clamp01(t / 0.55));
    if (step === 0) {
      const u = clamp01((te - AXES.end - LAND * lit) / 0.3);
      const prev = lit > 0 ? xs[lit - 1] : 0;
      return prev + (xs[lit] - prev) * ease.smooth(u);
    }
    return xs[this._row] ?? 0;
  }

  css() {
    return `
.hk-chip { position: absolute; box-sizing: border-box; margin: 0; pointer-events: auto; cursor: pointer;
  border-radius: var(--look-pill); border: calc(2px * var(--look-rim)) solid var(--sim-stroke);
  background: var(--sim-bg-surface); color: var(--sim-label); font: 800 17px/1 var(--sim-font-display, var(--sim-font));
  box-shadow: 0 calc(4px * var(--look-lip)) 0 var(--sim-stroke); display: flex; align-items: center; justify-content: center; gap: 5px; padding: 0 2px; white-space: nowrap; }
.hk-chip.is-on { background: var(--c); color: var(--ci); border-color: color-mix(in oklab, var(--c) 62%, black);
  box-shadow: 0 calc(4px * var(--look-lip)) 0 color-mix(in oklab, var(--c) 62%, black); }
.hk-chip:disabled { opacity: 0.35; cursor: default; }
.hk-chip:active:not(:disabled) { transform: translateY(2px); box-shadow: 0 calc(2px * var(--look-lip)) 0 var(--sim-stroke); }
.hk-sw { width: 14px; height: 14px; border-radius: 50%; background: var(--sim-series-3); display: inline-block; }
.hk-card { position: absolute; }
.hk-card .sv-card__row b.hk-big { font: 800 32px/1.05 var(--sim-font-display, var(--sim-font)); color: var(--c); }
.hk-card .sv-card__row b { font-size: 24px; }
.hk-k.sv-chip--big { font-size: 30px; padding: 5px 16px; }
`;
  }
}

const quart = (u) => 1 - (1 - u) ** 4;

// A data point: a cushioned dot in series n, ringed when lit.
function dotSvg(n, lit) {
  const col = `var(--sim-series-${n})`;
  return (lit ? `<circle r="17" ${fill(`color-mix(in srgb, ${col} 26%, transparent)`)}/><circle r="17" style="fill:none;stroke:${col};stroke-width:3"/>` : '')
    + `<circle cy="2" r="10" ${fill(shade(col, 62))}/><circle r="10" ${fill(col)}/>`
    + `<circle cx="-3" cy="-3.5" r="3.4" ${fill(glossOf(col, 45))}/>`;
}

// The iron stand: base plate, rod, boss clamp, cross arm (static under the live spring).
function standSvg(r) {
  const baseW = 150, bx = r.rodX - 22, by = r.floorY - 16;
  const rodTop = r.armY - 18;
  return `<g class="hk-stand">`
    + `<ellipse cx="${bx + baseW / 2}" cy="${r.floorY + 2}" rx="${baseW / 2 + 6}" ry="6" ${fill('var(--sim-bg-deep)', 'opacity:0.28')}/>`
    + `<rect x="${bx}" y="${by + 3}" width="${baseW}" height="16" rx="5" ${fill(shade(IRON, 60))}/>`
    + `<rect x="${bx}" y="${by}" width="${baseW}" height="14" rx="5" ${fill(IRON)}/>`
    + `<rect x="${bx + 6}" y="${by + 2}" width="${baseW - 30}" height="3" rx="1.5" ${fill(glossOf(IRON, 30))}/>`
    + `<rect x="${r.rodX - 5}" y="${rodTop}" width="10" height="${by - rodTop}" rx="4" ${fill(STEEL)}/>`
    + `<rect x="${r.rodX + 1}" y="${rodTop}" width="4" height="${by - rodTop}" rx="2" ${fill(shade(STEEL, 70))}/>`
    + `<rect x="${r.rodX - 4}" y="${rodTop + 2}" width="2.5" height="${by - rodTop - 4}" rx="1.2" ${fill(glossOf(STEEL, 40))}/>`
    + `<rect x="${r.rodX}" y="${r.armY - 5}" width="${r.sx - r.rodX + 10}" height="10" rx="5" ${fill(STEEL)}/>`
    + `<rect x="${r.rodX}" y="${r.armY + 1}" width="${r.sx - r.rodX + 10}" height="4" rx="2" ${fill(shade(STEEL, 70))}/>`
    + `<rect x="${r.rodX - 12}" y="${r.armY - 13}" width="24" height="26" rx="6" ${fill(shade(IRON, 85))}/>`
    + `<rect x="${r.rodX - 12}" y="${r.armY - 13}" width="24" height="22" rx="6" ${fill(IRON)}/>`
    + `<rect x="${r.rodX - 22}" y="${r.armY - 4}" width="12" height="8" rx="3" ${fill(BRASS)}/>`
    + `<rect x="${r.rodX - 8}" y="${r.armY - 10}" width="10" height="3" rx="1.5" ${fill(glossOf(IRON, 30))}/>`
    + `</g>`;
}

// The spring (helical coil, end loops), hanger with slotted discs, ruler with reference line and the
// extension bracket. ext in m.
function rigSvg(r, ext, F, soft, dim) {
  const sx = r.sx, top = r.top, coils = 9, w = 30;
  const len = r.rest + ext * r.scale;
  const c0 = top + 14, c1 = c0 + len, p = len / coils;
  const restEnd = c0 + r.rest + 14;
  let s = '';
  // Ruler and reference line.
  const rx = r.rulerX, ry0 = restEnd - 22, ry1 = restEnd + r.scale + 14;
  s += `<rect x="${rx - 11}" y="${ry0 + 3}" width="22" height="${ry1 - ry0}" rx="4" ${fill(shade(WOOD, 70))}/>`
    + `<rect x="${rx - 11}" y="${ry0}" width="22" height="${ry1 - ry0}" rx="4" ${fill(WOOD)}/>`
    + `<rect x="${rx - 8}" y="${ry0 + 3}" width="4" height="${ry1 - ry0 - 6}" rx="2" ${fill(glossOf(WOOD, 40))}/>`;
  for (let k = 0; k <= 10; k++) {
    const y = restEnd + (k / 10) * r.scale;
    s += `<rect x="${rx + 1}" y="${f1(y - 1)}" width="${k % 5 === 0 ? 10 : 6}" height="2" ${fill('var(--sim-label)')} style="opacity:0.7"/>`;
  }
  s += `<rect x="${sx - 26}" y="${f1(restEnd - 1.5)}" width="${rx - sx + 38}" height="3" rx="1.5" ${fill('var(--sim-label-muted)')} style="opacity:0.8"/>`;
  // Coil: back strands, then front strands.
  const col = STEEL, dark = shade(STEEL, 55);
  let back = '', front = '';
  for (let i = 0; i < coils; i++) {
    const y = c0 + i * p;
    front += `M${sx - w / 2} ${f1(y)} L${sx + w / 2} ${f1(y + p / 2)} `;
    back += `M${sx + w / 2} ${f1(y + p / 2)} L${sx - w / 2} ${f1(y + p)} `;
  }
  s += `<path d="${back}" style="fill:none;stroke:${dark};stroke-width:5;stroke-linecap:round"/>`;
  // Top loop to the arm, bottom loop to the hanger.
  s += `<path d="M${sx - w / 2} ${f1(c0)} C${sx - w / 2} ${top - 2} ${sx + 10} ${top - 6} ${sx} ${top}" style="fill:none;stroke:${col};stroke-width:5;stroke-linecap:round"/>`;
  s += `<circle cx="${sx}" cy="${top - 4}" r="6" style="fill:none;stroke:${dark};stroke-width:4"/>`;
  s += `<path d="${front}" style="fill:none;stroke:${shade(STEEL, 72)};stroke-width:7.5;stroke-linecap:round"/>`;
  s += `<path d="${front}" style="fill:none;stroke:${col};stroke-width:5.5;stroke-linecap:round"/>`;
  s += `<path d="${front}" transform="translate(-1 -1.6)" style="fill:none;stroke:${glossOf(STEEL, 55)};stroke-width:1.8;stroke-linecap:round;opacity:0.9"/>`;
  s += `<path d="M${sx - w / 2} ${f1(c1)} C${sx - w / 2} ${f1(c1 + 12)} ${sx + 12} ${f1(c1 + 14)} ${sx} ${f1(c1 + 12)}" style="fill:none;stroke:${col};stroke-width:5;stroke-linecap:round"/>`;
  // Hanger: hook, rod, discs (one per 20 N), base plate, pointer to the ruler.
  const hy = c1 + 14;
  const discs = Math.max(0, Math.round(F / 20));
  s += `<path d="M${sx} ${f1(hy - 4)} q-7 4 0 9 L${sx} ${f1(hy + 14)}" style="fill:none;stroke:${shade(BRASS, 70)};stroke-width:4;stroke-linecap:round"/>`;
  s += `<rect x="${sx - 2.5}" y="${f1(hy + 10)}" width="5" height="${14 + discs * 7}" ${fill(shade(BRASS, 70))}/>`;
  s += `<rect x="${sx - 3}" y="${f1(hy + 6)}" width="${rx - sx - 8}" height="4" rx="2" ${fill('var(--sim-series-1)')}/>`;
  s += `<path d="M${rx - 12} ${f1(hy + 2)} l7 6 l-7 6 z" ${fill('var(--sim-series-1)')}/>`;
  let dy = hy + 24 + discs * 7;
  s += `<rect x="${sx - 22}" y="${f1(dy)}" width="44" height="7" rx="3" ${fill(shade(BRASS, 72))}/>`;
  for (let k = 0; k < discs; k++) {
    const y = dy - 7 * (k + 1);
    s += `<rect x="${sx - 20}" y="${f1(y + 1)}" width="40" height="6.5" rx="3" ${fill(shade(BRASS, 70))}/>`
      + `<rect x="${sx - 20}" y="${f1(y)}" width="40" height="5.5" rx="2.8" ${fill(BRASS)}/>`
      + `<rect x="${sx - 16}" y="${f1(y + 1)}" width="14" height="1.6" rx="0.8" ${fill(glossOf(BRASS, 45))}/>`;
  }
  // Extension bracket on the ruler (series 1) with its reading.
  if (ext > 0.001) {
    const yA = restEnd, yB = hy + 8;
    s += `<path d="M${rx + 16} ${f1(yA)} h8 V${f1(yB)} h-8" style="fill:none;stroke:var(--sim-series-1);stroke-width:4;stroke-linecap:round;stroke-linejoin:round"/>`;
  }
  return `<g style="${dim ? 'opacity:0.55' : ''}">${s}</g>`;
}

// The reading card: the row's F and x (beat 0), plus F / x (beat 2).
function cardHtml(b, step, row, soft, P) {
  const n = soft ? 3 : 1;
  const k = row.F > 0 ? `${Math.round(row.F / row.x)} N/m` : '-';
  const rows = `<div class="sv-card__row"><span>${P ? 'F' : 'force F'}</span><b id="hk-f">${row.F} N</b></div>`
    + `<div class="sv-card__row"><span>${P ? 'x' : 'extension x'}</span><b id="hk-x">${fx(row.x)} m</b></div>`;
  const big = step !== 2 ? '' : P ? `<div class="sv-card__row"><span>F / x</span></div><div class="sv-card__row"><b class="hk-big" id="hk-k">${k}</b></div>`
    : `<div class="sv-card__row"><span>F / x</span><b class="hk-big" id="hk-k">${k}</b></div>`;
  return `<div class="sv-card hk-card" style="left:${b.x}px;top:${b.y}px;width:${b.w}px;--c:var(--sim-series-${n});--ci:var(--sim-ink-on-${n}, var(--sim-bg-deep))">`
    + `<span class="sv-card__title">${soft ? 'softer spring' : 'row'} ${row.F} N</span>${rows}${big}</div>`;
}
