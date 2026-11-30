// SpringWorkStepsScene - the work to stretch the k = 100 N/m spring from 2 cm to 6 cm is the strip under F = kx.
// Beat 0: the strip between 2 cm and 6 cm (a trapezium), its sides 2 N and 6 N.
// Beat 1: the 6 cm triangle (0.18 J) minus the 2 cm triangle (0.02 J) leaves 0.16 J; the average pull 4 N x 0.04 m.
// Beat 2: the tempting rectangle 6 N x 0.04 m = 0.24 J; the triangle above the line is 0.08 J too much.
import { SvgScene, liveChip } from 'simulations/base/kit/SimSvg.js';
import { ease, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { plotFrame, plotPanelSvg, axesOnSvg, plotLineSvg, toScreen } from 'simulations/base/kit/SimPlotSvg.js';

const XMAX = 7, K = 100, X1 = 2, X2 = 6;                          // k = 100 N/m = 1 N per cm
const F = (x) => K * x / 100;                                     // pull in N at x cm
const areaJ = (a, b) => 0.5 * K * ((b / 100) ** 2 - (a / 100) ** 2);
const fmtJ = (v) => String(Number(v.toPrecision(3)));
const f1 = (v) => v.toFixed(1);
const clamp01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u);
const END = [0.9, 1.3, 0.9];
const T5 = 'var(--sim-series-5)', T2 = 'var(--sim-series-2)', T8 = 'var(--sim-series-8)', T3 = 'var(--sim-series-3)', BAD = 'var(--sim-bad)';
const BIG = areaJ(0, X2), SMALL = areaJ(0, X1), STRIP = areaJ(X1, X2);
const AVG = (F(X1) + F(X2)) / 2, DX = (X2 - X1) / 100;
const RECT = F(X2) * DX, OVER = RECT - STRIP;
const fillOf = (col, a, w = 3) => `fill:color-mix(in srgb, ${col} ${a}%, transparent);stroke:${col};stroke-width:${w};stroke-linejoin:round`;

export class SpringWorkStepsScene extends SvgScene {
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'A force-extension graph for the spring with k = 100 N/m. The strip under the line F = kx between 2 cm and 6 cm is a trapezium with sides 2 N and 6 N. The 6 cm triangle, 0.18 J, minus the 2 cm triangle, 0.02 J, leaves 0.16 J; the average pull 4 N times 0.04 m gives the same. A rectangle 6 N high over the strip gives 0.24 J, which is 0.08 J too much: the triangle between the line and 6 N.';
  static CONTROLS = [];
  static HEIGHT = 454;            // stage 430 + the 24 px head row
  static PORTRAIT_HEIGHT = 314;   // stage 290 + head row

  async setup() {
    await super.setup();
  }
  stageHeight(st) { return st.portrait ? 290 : 430; }

  enter(step) {
    this.play(reducedMotion() ? 0 : END[step]);
  }

  geo(st) {
    const P = st.portrait, W = st.W, H = st.H;
    const rect = P ? { x: 4, y: 4, w: W - 8, h: 282 } : { x: 6, y: 6, w: 458, h: H - 12 };
    const side = P ? null : { x: 476, y: 10, w: W - 486, h: H - 20 };
    const f = plotFrame(rect, { x: { min: 0, max: XMAX, n: 7, label: 'extension x (cm)' }, y: { min: 0, max: XMAX, n: 7, label: 'force F (N)' } });
    return { P, W, H, rect, side, f };
  }

  paint(st) {
    return { svg: plotPanelSvg(this.geo(st).f) };
  }

  // A tap skips a run, or replays the beat when it is at rest.
  pointerDown() {
    if (this.busy?.()) this.skip();
    else this.play(reducedMotion() ? 0 : END[this.stepIndex]);
    return false;
  }

  _poly(key, f, pts, style, attrs = {}) {
    const d = toScreen(f, pts).map(([x, y], i) => `${i ? 'L' : 'M'}${f1(x)} ${f1(y)}`).join(' ') + ' Z';
    const e = this.live.shape(key, 'path');
    this.live.attrs(e, { d, style, ...attrs });
    return e;
  }
  _hline(key, f, y, xa, xb, style) {
    const e = this.live.shape(key, 'path');
    this.live.attrs(e, { d: `M${f1(f.px(xa))} ${f1(f.py(y))} H${f1(f.px(xb))}`, style });
    return e;
  }

  animate(st, t) {
    const live = this.live, g = this.geo(st), f = g.f, step = this.stepIndex;
    if (t < END[step]) live.more();
    axesOnSvg(live, 'axes', f, 99, { size: 17 });
    if (step === 0) this._beat0(t, g, f);
    if (step === 1) this._beat1(t, g, f);
    if (step === 2) this._beat2(t, g, f);
    plotLineSvg(live, 'line', toScreen(f, [[0, 0], [XMAX, F(XMAX)]]), 99, { tone: 1, width: 6, head: false });
    // Edges of the strip: the 2 cm and 6 cm marks up to the line.
    [X1, X2].forEach((x, i) => {
      const e = live.shape(`edge${i}`, 'path');
      live.attrs(e, { d: `M${f1(f.px(x))} ${f1(f.py(0))} V${f1(f.py(F(x)))}`, style: `fill:none;stroke:${T5};stroke-width:4;stroke-linecap:round` });
    });
    if (!(g.P && step === 2)) liveChip(live, 'fkx', 'F = kx', f.px(g.P ? 6.2 : 6.3), f.py(g.P ? 6.95 : 6.85), { tone: 1, align: 'right' });
  }

  // Column of readings on the right (landscape) or chips in the empty corner above the line (portrait).
  _col(g, f, i) {
    if (g.P) return { x: f.px(0.15), y: f.py(6.5 - 1.15 * i), align: 'left' };
    return { x: g.side.x + g.side.w / 2, y: g.side.y + 60 + 72 * i, align: 'center' };
  }

  _beat0(t, g, f) {
    const live = this.live, u = ease.smooth(clamp01(t / 0.7)), xb = X1 + (X2 - X1) * u;
    this._poly('strip', f, [[X1, 0], [xb, 0], [xb, F(xb)], [X1, F(X1)]], fillOf(T5, 40));
    const a = clamp01((t - 0.6) / 0.3);
    liveChip(live, 's1', `${F(X1)} N`, f.px(X1) + 10, f.py(F(X1) / 2), { tone: 5, align: 'left', alpha: a });
    liveChip(live, 's2', `${F(X2)} N`, f.px(X2) - 10, f.py(F(X2) * 0.62), { tone: 5, align: 'right', alpha: a });
    const c0 = this._col(g, f, 0), c1 = this._col(g, f, 1), c2 = this._col(g, f, 2);
    liveChip(live, 'k', 'k = 100 N/m', c0.x, c0.y, { tone: 1, align: c0.align });
    liveChip(live, 'span', `${X1} cm to ${X2} cm`, c1.x, c1.y, { tone: 5, size: 'big', align: c1.align, cls: 'sw-mid' });
    if (!g.P) liveChip(live, 'q', 'W = ?', c2.x, c2.y + 10, { tone: 5, size: 'big', align: c2.align, cls: 'sw-big' });
  }

  _beat1(t, g, f) {
    const live = this.live, P = g.P;
    const u = ease.smooth(clamp01((t - 0.25) / 0.6)), v = ease.smooth(clamp01((t - 0.8) / 0.4));
    // The 6 cm triangle starts whole (series-2); the 2 cm piece lifts out (series-8), the strip left is the work (series-5).
    const stripCol = `color-mix(in srgb, ${T5} ${f1(100 * u)}%, ${T2})`;
    this._poly('strip', f, [[X1, 0], [X2, 0], [X2, F(X2)], [X1, F(X1)]], fillOf(stripCol, 40));
    this._poly('ghost', f, [[0, 0], [X1, 0], [X1, F(X1)]], `fill:color-mix(in srgb, ${T8} ${f1(14 * u)}%, transparent);stroke:none`);
    const pieceCol = `color-mix(in srgb, ${T8} ${f1(100 * u)}%, ${T2})`;
    this._poly('smallT', f, [[0, 0], [X1, 0], [X1, F(X1)]], fillOf(pieceCol, 45 + 15 * u), { transform: `translate(0 ${f1(f.py(1.1 * u) - f.py(0))})` });
    // The average pull: a dashed line at 4 N across the strip.
    this._hline('avg', f, AVG, X1, X1 + (X2 - X1) * v, `fill:none;stroke:${T3};stroke-width:4;stroke-dasharray:10 7;opacity:${f1(v ? 1 : 0)}`);
    const c0 = this._col(g, f, 0), c1 = this._col(g, f, 1), c2 = this._col(g, f, 2);
    liveChip(live, 'minus', `${fmtJ(BIG)} J &minus; ${fmtJ(SMALL)} J`, c0.x, c0.y, { tone: 2, math: true, align: c0.align, cls: 'sw-sm' });
    liveChip(live, 'res', `= ${fmtJ(STRIP)} J`, c1.x, c1.y + (P ? 0 : 8), { tone: 5, size: 'big', align: c1.align, cls: P ? 'sw-mid' : 'sw-big' });
    const avgTxt = `${AVG} N &times; ${DX} m`;
    if (P) liveChip(live, 'avgL', avgTxt, f.px(4.3), f.py(1.3), { tone: 3, math: true, alpha: v });
    else {
      liveChip(live, 'avgL', `average ${AVG} N`, f.px(X2) - 6, f.py(AVG - 0.65), { tone: 3, align: 'right', alpha: v, cls: 'sw-sm' });
      liveChip(live, 'avgR', `${avgTxt} = ${fmtJ(AVG * DX)} J`, c2.x, c2.y + 30, { tone: 3, math: true, align: c2.align, alpha: v });
    }
    if (!P) liveChip(live, 'bigL', `${X2} cm: ${fmtJ(BIG)} J`, g.side.x + g.side.w / 2, g.side.y + g.side.h - 30, { tone: 2, align: 'center' });
  }

  _beat2(t, g, f) {
    const live = this.live, P = g.P;
    const u = ease.smooth(clamp01((t - 0.1) / 0.5)), v = ease.smooth(clamp01((t - 0.5) / 0.35));
    this._poly('strip', f, [[X1, 0], [X2, 0], [X2, F(X2)], [X1, F(X1)]], fillOf(T5, 30));
    // The rectangle: its top rises from the line to 6 N over the whole 2-6 cm.
    const top = F(X1) + (F(X2) - F(X1)) * u;
    this._poly('rect', f, [[X1, 0], [X2, 0], [X2, F(X2)], [X1, top]], `fill:none;stroke:${BAD};stroke-width:3;stroke-dasharray:9 6;stroke-linejoin:round`);
    this._poly('over', f, [[X1, F(X1)], [X1, top], [X2, F(X2)]], fillOf(BAD, 34 * v + 4, 0));
    liveChip(live, 'tooMuch', `${fmtJ(OVER)} J too much`, f.px(X1) + 8, f.py(5.35), { tone: 'bad', align: 'left', alpha: v, cls: 'sw-sm' });
    if (P) {
      liveChip(live, 'tempt', `${F(X2)} N &times; ${DX} m = <s>${fmtJ(RECT)} J</s>`, f.px(0.15), f.py(6.65), { tone: 'bad', math: true, align: 'left', cls: 'sw-s' });
      liveChip(live, 'true', `${fmtJ(STRIP)} J`, f.px(4.4), f.py(1.2), { tone: 5, size: 'big', align: 'center', cls: 'sw-mid' });
      return;
    }
    const c0 = this._col(g, f, 0), c1 = this._col(g, f, 1), c2 = this._col(g, f, 2);
    liveChip(live, 'tempt', `${F(X2)} N &times; ${DX} m`, c0.x, c0.y, { tone: 'plain', math: true, align: c0.align });
    liveChip(live, 'rectJ', `${fmtJ(RECT)} J`, c1.x, c1.y, { tone: 'bad', size: 'big', align: c1.align, cls: 'sw-big sw-strike' });
    liveChip(live, 'true', `${fmtJ(STRIP)} J`, c2.x, c2.y + 20, { tone: 5, size: 'big', align: c2.align, cls: 'sw-big' });
  }

  testState() { return { step: this.stepIndex, strip: fmtJ(STRIP), rect: fmtJ(RECT), over: fmtJ(OVER) }; }

  css() {
    return `
.sw-big.sv-chip--big { font-size: 30px; padding: 6px 16px; }
.sw-mid.sv-chip--big { font-size: 24px; padding: 5px 14px; }
.sw-sm { font-size: 17px; }
.sw-strike, .sw-s s { text-decoration: line-through; text-decoration-thickness: 3px; }
`;
  }
}
