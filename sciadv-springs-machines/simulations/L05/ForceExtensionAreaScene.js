// ForceExtensionAreaScene - the force-extension graph of the k = 100 N/m spring; the work is the area under it.
// Beat 0: the triangle under the line to x (drag the corner, default 6 cm), "base x", "height kx", the
//   average pull kx/2 as a dashed line whose rectangle has the same area (the corner turns 180 deg into it).
// Beat 1: the 6 cm triangle tiled by four copies of the 3 cm triangle: 0.045 J and 0.18 J.
// Beat 2: the 6 cm triangle slides into a gauge beside a stretched spring: U = 1/2 kx^2 = 0.18 J.
import { SvgScene, liveChip, shade, glossOf } from 'simulations/base/kit/SimSvg.js';
import { ease, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { fracHtml, supHtml } from 'simulations/base/kit/SimText.js';
import { plotFrame, plotPanelSvg, axesOnSvg, plotLineSvg, toScreen } from 'simulations/base/kit/SimPlotSvg.js';

const XMAX = 7, K_N_PER_CM = 1;                                   // k = 100 N/m = 1 N per cm
const workJ = (x) => 0.5 * 100 * (x / 100) ** 2;                   // W = 1/2 k x^2, x in cm
const fmtJ = (v) => String(Number(v.toPrecision(3)));
const f1 = (v) => v.toFixed(1);
const clamp01 = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u);
const END = [1.8, 1.9, 1.6];
const STEEL = 'color-mix(in srgb, var(--sim-label-muted) 58%, var(--sim-bg-surface))';
const IRON = 'color-mix(in srgb, var(--sim-label) 62%, var(--sim-bg-deep))';
const T5 = 'var(--sim-series-5)', T2 = 'var(--sim-series-2)', T8 = 'var(--sim-series-8)';
const W_HTML = `W = ${fracHtml(1, 2)}k${supHtml('x', 2)}`;
const U_HTML = `U = ${fracHtml(1, 2)}k${supHtml('x', 2)} = 0.18 J`;
// Tiles of the 6 cm triangle: T1 and how each copy reaches its place (shift, or a half turn about a point).
const T1 = [[0, 0], [3, 0], [3, 3]];
const TILES = [{ dx: 0, dy: 0 }, { dx: 3, dy: 0 }, { dx: 3, dy: 3 }, { turn: [3, 1.5] }];

export class ForceExtensionAreaScene extends SvgScene {
  static BEAT_STEP_MAP = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
  static ARIA_LABEL = 'A force-extension graph for a spring with k = 100 N/m: a straight line F = kx from the origin. The triangle under it to 6 cm has area W = 1/2 kx^2 = 0.18 J; a dashed average pull kx/2 makes a rectangle of the same area. Four copies of the 3 cm triangle (0.045 J) tile the 6 cm triangle. The 6 cm triangle fills a gauge beside a stretched spring: U = 0.18 J.';
  static CONTROLS = [];
  static HEIGHT = 454;   // stage 430 + the 24 px head row
  static PORTRAIT_HEIGHT = 314;   // stage 290 + head row

  async setup() {
    this._x = 6; this._grab = false; this._seen = new Set(); this._found = false;
    await super.setup();
  }
  stageHeight(st) { return st.portrait ? 290 : 430; }

  enter(step) {
    this._x = 6; this._grab = false; this._seen = new Set();
    this.play(reducedMotion() ? 0 : END[step]);
  }

  geo(st) {
    const P = st.portrait, W = st.W, H = st.H;
    const rect = P ? { x: 4, y: 4, w: W - 8, h: 282 } : { x: 6, y: 6, w: 458, h: H - 12 };
    const side = P ? { x: 10, y: 10, w: W - 20, h: H - 20 } : { x: 476, y: 10, w: W - 486, h: H - 20 };
    const f = plotFrame(rect, { x: { min: 0, max: XMAX, n: 7, label: 'extension x (cm)' }, y: { min: 0, max: XMAX, n: 7, label: 'force F (N)' } });
    return { P, W, H, rect, side, f };
  }

  paint(st) {
    const g = this.geo(st);
    return { svg: g.P && this.stepIndex === 2 ? '' : plotPanelSvg(g.f) };
  }

  _handle(f) { return { x: f.px(this._x), y: f.py(this._x * K_N_PER_CM) }; }
  pointerDown(p) {
    if (this.stepIndex !== 0) { this.skip(); return false; }
    const h = this._handle(this.geo(this.sv).f);
    if (Math.hypot(p.x - h.x, p.y - h.y) > 34) { this.skip(); return false; }
    this.skip(); this._grab = true; return true;
  }
  pointerMove(p) {
    if (!this._grab) return false;
    const f = this.geo(this.sv).f;
    const v = (p.x - f.px(0)) / (f.px(1) - f.px(0));
    const x = Math.min(XMAX, Math.max(0.5, Math.round(v * 2) / 2));
    if (x === this._x) return false;
    this._x = x;
    return true;
  }
  pointerUp() {
    if (!this._grab) return;
    this._grab = false;
    if (this._x === 3 || this._x === 6) this._seen.add(this._x);
    if (this._seen.size === 2 && !this._found) { this._found = true; this.celebrate(); }
  }

  // A filled polygon in data units on the live layer.
  _poly(key, f, pts, style, attrs = {}) {
    const d = toScreen(f, pts).map(([x, y], i) => `${i ? 'L' : 'M'}${f1(x)} ${f1(y)}`).join(' ') + ' Z';
    const e = this.live.shape(key, 'path');
    this.live.attrs(e, { d, style, ...attrs });
    return e;
  }
  _text(key, x, y, text, o = {}) {
    const e = this.live.shape(key, 'text');
    this.live.attrs(e, { x: f1(x), y: f1(y), 'text-anchor': o.anchor ?? 'start', style: `fill:${o.col ?? 'var(--sim-label)'};font:${o.weight ?? 800} ${o.size ?? 17}px var(--sim-font);paint-order:stroke;stroke:var(--sim-bg-surface);stroke-width:4px` });
    if (e.textContent !== text) e.textContent = text;
    return e;
  }

  animate(st, t) {
    const live = this.live, g = this.geo(st), f = g.f, step = this.stepIndex, P = g.P;
    if (t < END[step]) live.more();
    if (P && step === 2) { this._beat2(t, g, f); return; }
    axesOnSvg(live, 'axes', f, 99, { size: 17 });
    const x = step === 0 ? this._x : 6, h = x * K_N_PER_CM;
    const graphDim = step === 2 ? 0.45 : 1;
    const fillOf = (col, a) => `fill:color-mix(in srgb, ${col} ${a}%, transparent);stroke:${col};stroke-width:3;stroke-linejoin:round`;

    if (step === 0) this._beat0(t, f, x, h, fillOf, P);
    if (step === 1) this._beat1(t, f, fillOf);
    if (step === 2) {
      this._poly('big', f, [[0, 0], [6, 0], [6, 6]], fillOf(T5, 34));
      this.live.attrs(this.live.get('big'), { style: fillOf(T5, 34) + `;opacity:${graphDim}` });
    }
    // The line F = kx through the origin, on top of the fills.
    plotLineSvg(live, 'line', toScreen(f, [[0, 0], [XMAX, XMAX * K_N_PER_CM]]), 99, { tone: 1, width: 6, head: false });
    liveChip(live, 'fkx', 'F = kx', f.px(P && step < 2 ? 0.15 : P ? 4.1 : 4.7), f.py(P && step < 2 ? (step ? 4.0 : 5.2) : 6.4), { tone: 1, alpha: graphDim, align: P && step < 2 ? 'left' : undefined });
    if (step === 0) {
      const hd = this._handle(f), e = live.shape('handle', 'rect');
      live.attrs(e, { x: f1(hd.x - 13), y: f1(hd.y - 13), width: 26, height: 26, rx: 6, tabindex: 0, role: 'slider', 'aria-label': `stretch ${x} cm`,
        style: `fill:${T5};stroke:${shade(T5)};stroke-width:3;cursor:grab;pointer-events:auto` });
    }
    if (step === 2) this._beat2(t, g, f);
  }

  _beat0(t, f, x, h, fillOf, P) {
    const live = this.live, rest = this._grab || t >= END[0] - 0.01;
    const a = rest ? 1 : clamp01((t - 0.3) / 0.4);
    // The average pull: dashed line at kx/2 and its rectangle; the corner above it turns into the empty corner.
    const m = h / 2;
    const dash = live.shape('avg', 'path');
    live.attrs(dash, { d: `M${f1(f.px(0))} ${f1(f.py(m))} H${f1(f.px(x))}`, style: `fill:none;stroke:${T8};stroke-width:4;stroke-dasharray:10 7;opacity:${a}` });
    this._poly('rect', f, [[0, 0], [x, 0], [x, m], [0, m]], `fill:none;stroke:${T8};stroke-width:2.5;stroke-dasharray:6 6;opacity:${a * 0.9}`);
    const u = rest ? 1 : ease.smooth(clamp01((t - 0.8) / 0.8));
    const cx = f.px(x / 2), cy = f.py(m);
    this._poly('tri', f, [[0, 0], [x, 0], [x, m], [x / 2, m]], fillOf(T5, 34));
    this._poly('corner', f, [[x / 2, m], [x, m], [x, h]], `fill:color-mix(in srgb, ${T5} ${f1(34 * (1 - u))}%, transparent);stroke:${T5};stroke-width:3;stroke-linejoin:round`);
    this._poly('cut', f, [[x / 2, m], [x, m], [x, h]], `fill:none;stroke:${T8};stroke-width:2.5;stroke-dasharray:5 5;opacity:${u}`);
    this._poly('piece', f, [[x / 2, m], [x, m], [x, h]], fillOf(T8, 40), { transform: `rotate(${f1(180 * u)} ${f1(cx)} ${f1(cy)})` });
    // Tags: base, height, average; placed so none sits on the line F = kx.
    if (x >= 2.5) {
      liveChip(live, 'base', 'base x', f.px(x * 0.62), f.py(0) - 22, { tone: 'plain' });
      const right = x <= 5;
      // Portrait, 5-6 cm: the inside tag would cross the line, so a short tag sits just outside the edge.
      if (P && !right && x <= 6) liveChip(live, 'height', 'kx', f.px(x) + 8, f.py(h * 0.5), { tone: 5, align: 'left' });
      else liveChip(live, 'height', 'height kx', f.px(x) + (right ? 10 : -16), f.py(h * (right ? 0.8 : 0.36)), { tone: 5, align: right ? 'left' : 'right' });   // inside: low, where the gap to F = kx is wide, clear of the dotted edge
    }
    const labW = 10.2 * 19, unit = f.px(1) - f.px(0);
    const lx = f.px(0.15), endData = 0.15 + labW / unit;
    if (x >= 4 && P) {
      liveChip(live, 'avgL', 'average pull = kx/2', lx, f.py(m - 0.6), { tone: 8, align: 'left', alpha: a });
    } else if (x >= 4) {
      const ly = Math.max(m + 0.5, endData + 0.35);
      liveChip(live, 'avgL', 'average pull = kx/2', lx, f.py(ly), { tone: 8, align: 'left', alpha: a });
    } else {
      liveChip(live, 'avgL', 'average pull = kx/2', f.px(x) + 10, f.py(m), { tone: 8, align: 'left', alpha: a });
    }
    const s = this.geo(this.sv).side, P2 = this.geo(this.sv).P;
    const cxS = s.x + s.w / 2;
    if (P2) {
      liveChip(live, 'W', `${W_HTML} = ${fmtJ(workJ(x))} J`, f.px(0.15), f.py(6.5), { tone: 5, size: 'big', math: true, align: 'left', cls: 'fa-p' });
      return;
    }
    liveChip(live, 'W', W_HTML, P2 ? s.x : cxS, P2 ? s.y + 30 : s.y + 60, { tone: 5, size: 'big', math: true, align: P2 ? 'left' : 'center', cls: 'fa-big' });
    liveChip(live, 'area', `W = ${fmtJ(workJ(x))} J`, P2 ? s.x + s.w : cxS, P2 ? s.y + 30 : s.y + 140, { tone: 5, size: 'big', align: P2 ? 'right' : 'center', cls: 'fa-big' });
    liveChip(live, 'xval', `x = ${x} cm`, P2 ? s.x : cxS, P2 ? s.y + 100 : s.y + 200, { tone: 'plain', align: P2 ? 'left' : 'center' });
    if (!this._seen.size && !this._grab) liveChip(live, 'hint', 'drag the corner', P2 ? s.x + s.w : cxS, P2 ? s.y + 100 : s.y + 250, { tone: 'accent', align: P2 ? 'right' : 'center' });
  }

  _beat1(t, f, fillOf) {
    const live = this.live;
    this._poly('big', f, [[0, 0], [6, 0], [6, 6]], `fill:none;stroke:${T5};stroke-width:4;stroke-linejoin:round`);
    TILES.forEach((tl, i) => {
      const u = i === 0 ? 1 : ease.smooth(clamp01((t - 0.3 - 0.5 * (i - 1)) / 0.5));
      let pts = T1, tr = '';
      if (tl.turn) {
        const [px, py] = toScreen(f, [tl.turn])[0];
        tr = `rotate(${f1(180 * u)} ${f1(px)} ${f1(py)})`;
      } else pts = T1.map(([a, b]) => [a + tl.dx * u, b + tl.dy * u]);
      this._poly(`tile${i}`, f, pts, fillOf(T2, i === 0 ? 62 : 40), { transform: tr });
      if (u >= 1) {
        const c = tl.turn ? [4, 2] : [2 + tl.dx, 1 + tl.dy];
        const [cx, cy] = toScreen(f, [c])[0];
        this._text(`n${i}`, cx, cy + 6, String(i + 1), { anchor: 'middle', size: 20 });
      }
    });
    const s = this.geo(this.sv).side, P = this.geo(this.sv).P, cx = s.x + s.w / 2;
    const done = t >= END[1] - 0.15;
    if (P) {
      liveChip(live, 'c3', '3 cm: 0.045 J', f.px(0.15), f.py(6.4), { tone: 2, size: 'big', align: 'left', cls: 'fa-mid' });
      liveChip(live, 'c6', '6 cm: 0.18 J', f.px(0.15), f.py(5.2), { tone: 5, size: 'big', align: 'left', cls: 'fa-mid' });
      return;
    }
    liveChip(live, 'c3', '3 cm: 0.045 J', P ? s.x : cx, P ? s.y + 24 : s.y + 60, { tone: 2, size: 'big', align: P ? 'left' : 'center', cls: 'fa-mid' });
    liveChip(live, 'c6', '6 cm: 0.18 J', P ? s.x : cx, P ? s.y + 76 : s.y + 130, { tone: 5, size: 'big', align: P ? 'left' : 'center', cls: 'fa-mid' });
    if (done) liveChip(live, 'c4', '0.18 J = 4 &times; 0.045 J', P ? s.x : cx, P ? s.y + 128 : s.y + 200, { tone: 'plain', math: true, align: P ? 'left' : 'center', cls: 'sv-pop' });
  }

  _beat2(t, g, f) {
    const live = this.live, s = g.side, P = g.P;
    const u = ease.smooth(clamp01((t - 0.2) / 1.0)), fillU = ease.smooth(clamp01((t - 0.6) / 0.8));
    // Spring: a wall plate and a stretched coil.
    const sy = P ? s.y + 60 : s.y + 104, x0 = s.x + 8, x1 = P ? s.x + s.w * 0.52 : s.x + s.w - 6;
    live.shape('spring', 'g', { html: coilSvg(x0, x1, sy) });
    // Gauge: a tank 0-0.2 J filling to 0.18 J.
    const gw = 64, gh = P ? 230 : 236, gx = P ? s.x + s.w - gw - 6 : s.x + s.w / 2 - gw / 2 + 24, gy = P ? s.y + 20 : s.y + 160;
    const lev = 0.18 / 0.2 * fillU;
    live.shape('gauge', 'g', { html: gaugeSvg(gx, gy, gw, gh, lev) });
    // The 6 cm triangle slides off the graph and shrinks into the tank.
    if (u < 1 && !P) {
      const [ax, ay] = toScreen(f, [[4, 2]])[0];
      const tx = gx + gw / 2, ty = gy + gh * 0.6;
      const k = 1 - 0.75 * u;
      const e = this._poly('fly', f, [[0, 0], [6, 0], [6, 6]], `fill:color-mix(in srgb, ${T5} 50%, transparent);stroke:${T5};stroke-width:3`);
      this.live.attrs(e, { transform: `translate(${f1((tx - ax) * u)} ${f1((ty - ay) * u)}) translate(${f1(ax)} ${f1(ay)}) scale(${k.toFixed(3)}) translate(${f1(-ax)} ${f1(-ay)})`, style: `fill:color-mix(in srgb, ${T5} 50%, transparent);stroke:${T5};stroke-width:3;opacity:${f1(1 - 0.6 * u)}` });
    }
    // desktop: centred in the side column at the compact size, so it never crosses the graph card's rim
    liveChip(live, 'U', U_HTML, P ? s.x : s.x + s.w / 2, P ? s.y + 150 : s.y + 30, { tone: 5, size: 'big', math: true, align: P ? 'left' : 'center', cls: P ? 'fa-mid' : 'fa-p' });
  }

  testState() { return { step: this.stepIndex, x: this._x, W: fmtJ(workJ(this.stepIndex === 0 ? this._x : 6)) }; }

  css() {
    return `
.fa-big.sv-chip--big { font-size: 30px; padding: 6px 16px; }
.fa-mid.sv-chip--big { font-size: 24px; padding: 5px 14px; }
.fa-p.sv-chip--big { font-size: 21px; padding: 4px 12px; }
`;
  }
}

// A stretched coil spring, horizontal, from a wall plate at x0 to a hook at x1, axis at y.
function coilSvg(x0, x1, y) {
  const n = 7, r = 16, ry = 6, xa = x0 + 20, xb = x1 - 18, pitch = (xb - xa) / n;
  const P = (phi) => [xa + (phi / (Math.PI * 2)) * pitch + ry * Math.sin(phi), y - r * Math.cos(phi)];
  const half = (k) => {
    let d = '';
    for (let i = 0; i <= 12; i++) { const [px, py] = P((k + i / 12) * Math.PI); d += `${i ? 'L' : 'M'}${f1(px)} ${f1(py)}`; }
    return d;
  };
  let back = '', front = '';
  for (let k = 0; k < 2 * n; k++) (k % 2 ? (back += half(k)) : (front += half(k)));
  const wire = (d, col, w) => `<path d="${d}" style="fill:none;stroke:${col};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round"/>`;
  return `<rect x="${f1(x0 - 6)}" y="${f1(y - 30)}" width="12" height="60" rx="4" style="fill:${IRON};stroke:${shade(IRON)};stroke-width:2.5"/>`
    + wire(`M${f1(x0 + 6)} ${f1(y)} L${f1(xa)} ${f1(y - r)}`, STEEL, 4)
    + wire(back, shade(STEEL, 40), 7) + wire(back, shade(STEEL, 70), 4)
    + wire(front, shade(STEEL, 45), 7.5) + wire(front, STEEL, 4.5)
    + wire(front, glossOf(STEEL), 1.6)
    + wire(`M${f1(xb)} ${f1(y - r)} L${f1(x1)} ${f1(y)}`, STEEL, 4)
    + `<circle cx="${f1(x1)}" cy="${f1(y)}" r="5" style="fill:${STEEL};stroke:${IRON};stroke-width:2"/>`;
}

// A store gauge: a rimmed tank with a scale 0, 0.1 J, 0.2 J and a fill at lev (0..1 of the height).
function gaugeSvg(x, y, w, h, lev) {
  const fy = y + h * (1 - lev);
  const tick = (v) => {
    const ty = y + h * (1 - v / 0.2);
    return `<path d="M${f1(x - 10)} ${f1(ty)} H${f1(x)}" style="stroke:var(--sim-label);stroke-width:3"/>`
      + `<text x="${f1(x - 14)}" y="${f1(ty + 6)}" text-anchor="end" style="fill:var(--sim-label);font:800 17px var(--sim-font)">${v === 0 ? '0' : v + ' J'}</text>`;
  };
  return `<rect x="${f1(x)}" y="${f1(y)}" width="${w}" height="${h}" rx="14" style="fill:var(--sim-bg-surface);stroke:var(--sim-stroke);stroke-width:3"/>`
    + (lev > 0 ? `<clipPath id="fa-g"><rect x="${f1(x)}" y="${f1(y)}" width="${w}" height="${h}" rx="14"/></clipPath>`
      + `<g clip-path="url(#fa-g)"><rect x="${f1(x)}" y="${f1(fy)}" width="${w}" height="${f1(y + h - fy)}" style="fill:${T5}"/>`
      + `<rect x="${f1(x + 8)}" y="${f1(fy + 6)}" width="8" height="${f1(Math.max(0, y + h - fy - 12))}" rx="4" style="fill:${glossOf(T5)}"/>`
      + `<rect x="${f1(x + w * 0.62)}" y="${f1(fy)}" width="${f1(w * 0.38)}" height="${f1(y + h - fy)}" style="fill:${shade(T5, 82)}"/></g>` : '')
    + `<rect x="${f1(x)}" y="${f1(y)}" width="${w}" height="${h}" rx="14" style="fill:none;stroke:${shade('var(--sim-stroke)')};stroke-width:3.5"/>`
    + [0, 0.1, 0.2].map(tick).join('')
    + `<path d="M${f1(x - 4)} ${f1(y + h * 0.1)} H${f1(x + w + 4)}" style="stroke:${T5};stroke-width:3;stroke-dasharray:6 4"/>`;
}
