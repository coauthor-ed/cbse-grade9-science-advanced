/**
 * FastestRouteScene - L03 mini-game "the fastest way down" (no timer, retries free).
 * Three hills of the same 5 m height, a cart on each summit, three tracks down each face
 * (straight, zigzag, a dip) and two surfaces (smooth, rough). Release rolls the cart down;
 * its bottom speed is v = sqrt(2 g (h - f L)): the height's gift is the same on every hill,
 * only friction's bill (path length x roughness) can be cut. Win: all three at their best.
 * Board = GameBoard (kit GameFrame); hero = a canvas inside it, as AtwoodSetGameScene.
 */
import { GameBoard, mountGame, onTap, finishGame } from 'simulations/base/kit/GameFrame.js';
import { loadColors, pill, rr, lighten, darken, mix, alpha, drawBackdrop, drawFloor, ellipse } from 'simulations/base/kit/SimLook.js';
import { toneCol, steelCol, mudCol } from '../shared/MachineKit.js';

const G = 9.8, H = 5, DPR = 2, TS = 1.25;
const SURF = { smooth: { f: 0.04, label: 'Smooth' }, rough: { f: 0.12, label: 'Rough' } };
const ROUTES = ['straight', 'zigzag', 'dip'];
const RLAB = { straight: 'Straight', zigzag: 'Zigzag', dip: 'Dip' };
const HILLS = [
  { name: 'A', len: { straight: 8, zigzag: 14, dip: 11 } },
  { name: 'B', len: { straight: 10, zigzag: 12, dip: 9 } },
  { name: 'C', len: { straight: 9, zigzag: 15, dip: 12 } },
];
const D0 = 230;                       // drawn drop of 5 m at scale 1 (px)
const pxLen = (L) => 300 + 14 * (L - 8);
const speed = (L, f) => Math.sqrt(2 * G * (H - f * L));
const fmt = (v) => `${v.toFixed(2)} m/s`;

// ---- pure track geometry (local frame: summit at 0,0, y down, drop D0)
function catmull(pts, n = 10) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c2, d) => 0.5 * (2 * b + (-a + c2) * t + (2 * a - 5 * b + 4 * c2 - d) * t2 + (-a + 3 * b - 3 * c2 + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function shape(route, p) {
  if (route === 'straight') return [{ x: 0, y: 0 }, { x: p, y: D0 }];
  if (route === 'dip') return catmull([{ x: 0, y: 0 }, { x: 0.4 * p, y: 0.5 * D0 }, { x: 0.66 * p, y: 0.42 * D0 }, { x: p, y: D0 }], 12);
  const xs = [0, p, 0.18 * p, p * 1.02, 0.42 * p];                        // four switchback legs
  const pts = xs.map((x, i) => ({ x, y: (i * D0) / 4 }));
  return catmull(pts, 8);
}
function lengthOf(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); return s; }
function track(route, L) {
  const T = pxLen(L);
  let lo = 1, hi = 600;
  for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (lengthOf(shape(route, mid)) < T) lo = mid; else hi = mid; }
  const pts = shape(route, (lo + hi) / 2), cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { pts, cum, total: cum[cum.length - 1], L };
}
function at(tr, u) {                  // u = 0..1 of the track's length -> point and tangent angle
  const s = Math.max(0, Math.min(1, u)) * tr.total;
  let i = 1;
  while (i < tr.cum.length - 1 && tr.cum[i] < s) i++;
  const a = tr.pts[i - 1], b = tr.pts[i], seg = (tr.cum[i] - tr.cum[i - 1]) || 1, k = (s - tr.cum[i - 1]) / seg;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, ang: Math.atan2(b.y - a.y, b.x - a.x) };
}
const TRACKS = HILLS.map((h) => Object.fromEntries(ROUTES.map((r) => [r, track(r, h.len[r])])));
const BEST = HILLS.map((h) => {
  let best = null;
  for (const r of ROUTES) for (const s of Object.keys(SURF)) {
    const v = speed(h.len[r], SURF[s].f);
    if (!best || v > best.v) best = { r, s, v };
  }
  return best;
});
const EXTENT = TRACKS.map((t) => Math.max(...ROUTES.map((r) => Math.max(...t[r].pts.map((p) => p.x)))));

const CSS = `
.fr { gap: 8px; }
.fr .gm-head h2 { margin: 0; font-size: 26px; line-height: 1.15; }
.fr .kicker { display: none; }
.fr .play { display: flex; gap: 12px; align-items: stretch; flex: 1 1 auto; min-height: 0; }
.fr .board { position: relative; flex: 0 0 64%; height: 100%; border-radius: var(--sim-radius-md, 12px); overflow: hidden; cursor: pointer;
  border: 3px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent); }
.fr .board canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.fr .panel { flex: 1 1 auto; display: flex; flex-direction: column; gap: 5px; min-width: 0; padding-top: 2px; }
.fr .gm-head { padding-right: 62px; }
.fr .row { display: flex; gap: 7px; align-items: stretch; }
.fr .row .btn { flex: 1 1 0; min-width: 0; min-height: 46px; padding: 0 6px; font-size: 26px; font-weight: 800; justify-content: center; }
.fr .hill .hd { font-family: var(--sim-font-display); font-weight: 700; }
.fr .hill[aria-pressed="true"], .fr .route[aria-pressed="true"], .fr .surf[aria-pressed="true"] {
  background: var(--sim-accent); color: var(--sim-bg-surface); border-color: var(--sim-accent); }
.fr .hill .tick { display: none; margin-left: 6px; font-size: 20px; }
.fr .hill[data-best="1"] .tick { display: inline; }
.fr .row .route { display: flex; flex-direction: column; align-items: center; line-height: 1.0; padding: 2px 2px; min-height: 52px; }
.fr .route .rn, .fr .route .rl { display: block; }
.fr .route .rn { font-size: 22px; font-weight: 800; }
.fr .route .rl { font-family: var(--sim-font-display); font-size: 26px; font-weight: 700; }
.fr .go { flex: 1.3 1 0; }
.fr .acts { align-items: center; flex-wrap: wrap; }
.fr .again { display: none; flex: 0 0 auto; min-height: 48px; padding: 0 16px; font-size: 24px; font-weight: 800; }
.fr .again[data-on="1"] { display: inline-flex; align-items: center; }
.fr .say { margin: 0; flex: 1 1 100%; font-size: 26px; line-height: 1.15; font-weight: 800; }
.fr .say[data-k="good"] { color: var(--sim-good); }
.fr .say[data-k="miss"] { color: var(--sim-bad); }
.sim-dom-root--portrait .fr .play { flex-direction: column-reverse; gap: 10px; }
.sim-dom-root--portrait .fr .board { flex: 0 0 auto; width: 100%; height: auto; aspect-ratio: 680 / 440; }
.sim-dom-root--portrait .fr .panel { flex: 0 0 auto; gap: 8px; padding-top: 0; }
.sim-dom-root--portrait .fr .gm-head { padding-right: 70px; min-height: 64px; }
.sim-dom-root--portrait .fr .gm-head h2 { font-size: 21px; line-height: 1.2; }
.sim-dom-root--portrait .fr .row .btn { min-height: 48px; font-size: 17px; padding: 0 4px; }
.sim-dom-root--portrait .fr .route { min-height: 52px; }
.sim-dom-root--portrait .fr .route .rn { font-size: 15px; }
.sim-dom-root--portrait .fr .route .rl { font-size: 17px; }
.sim-dom-root--portrait .fr .hill .tick { font-size: 14px; }
.sim-dom-root--portrait .fr .again { min-height: 48px; font-size: 16px; }
.sim-dom-root--portrait .fr .say { font-size: 16px; line-height: 1.35; flex: 1 1 160px; }
`;

export class FastestRouteScene extends GameBoard {
  static HEIGHT = 405;
  static ARIA_LABEL = 'A game with three hills of the same 5 metre height, a cart on each summit. Each hill has three tracks down: '
    + 'straight, zigzag and a dip, each with its length in metres, and two surfaces, smooth or rough. Pick a hill, a route and a surface, '
    + 'then press Release: the cart rolls down and its speed at the bottom is shown. Get every cart to its fastest possible bottom speed.';
  static OBJECTIVE = { prompt: { en: 'Choose a route and a surface on each of the three hills so every cart reaches its fastest possible speed at the bottom.' } };

  constructor(container, config) {
    super(container, config);
    this._reset();
  }

  _reset() {
    this.sel = 0;
    this.hills = HILLS.map(() => ({ route: null, surf: null, run: null }));
    this.allWon = false;
    this._go = null;
  }

  async setup() {
    await super.setup();
    mountGame(this, {
      check: false,
      css: CSS,
      onResize: () => this.paint(),
      html: `<div class="gm fr">
        <div class="play">
          <div class="board"><canvas aria-hidden="true"></canvas></div>
          <div class="panel">
            <div class="gm-head"><p class="kicker">Three hills</p><h2>The fastest way down</h2></div>
            <div class="row hills" role="group" aria-label="Hill">
              ${HILLS.map((h, i) => `<button type="button" class="tap btn hill" data-h="${i}" aria-pressed="false"><span class="hd">Hill ${h.name}</span><span class="tick">best</span></button>`).join('')}</div>
            <div class="row routes" role="group" aria-label="Route">
              ${ROUTES.map((r) => `<button type="button" class="tap btn route" data-r="${r}" aria-pressed="false"><span class="rn">${RLAB[r]}</span><span class="rl"></span></button>`).join('')}</div>
            <div class="row surfs" role="group" aria-label="Surface">
              ${Object.keys(SURF).map((s) => `<button type="button" class="tap btn surf" data-s="${s}" aria-pressed="false">${SURF[s].label}</button>`).join('')}
              <button type="button" class="tap btn go">Release</button></div>
            <div class="row acts"><p class="say" aria-live="polite"></p><button type="button" class="tap btn again">Try again</button></div>
          </div>
        </div>
      </div>`,
    });
    const q = (s) => this.root?.querySelector(s);
    if (!q('.go')) return;
    this.root.querySelectorAll('.hill').forEach((el) => onTap(el, () => this.pickHill(Number(el.dataset.h))));
    this.root.querySelectorAll('.route').forEach((el) => onTap(el, () => this.pickRoute(el.dataset.r)));
    this.root.querySelectorAll('.surf').forEach((el) => onTap(el, () => this.pickSurf(el.dataset.s)));
    onTap(q('.go'), () => this.release());
    onTap(q('.again'), () => this.again());
    q('.board').addEventListener('click', (e) => {
      const r = q('.board').getBoundingClientRect();
      if (r.width > 0 && e.clientX != null) this.pickHill(Math.max(0, Math.min(2, Math.floor(((e.clientX - r.left) / r.width) * 3))));
    });
    this.ui();
  }

  // ---- the model
  get cur() { return this.hills[this.sel]; }
  isBest(i) { const r = this.hills[i].run; return !!r && r.route === BEST[i].r && r.surf === BEST[i].s; }
  busy() { return !!this._go; }
  testState() {
    return { sel: HILLS[this.sel].name, going: !!this._go, won: this.allWon,
      hills: this.hills.map((h, i) => `${HILLS[i].name}:${h.route ?? '-'}/${h.surf ?? '-'}:${h.run ? h.run.v.toFixed(2) : '-'}${this.isBest(i) ? '*' : ''}`).join(' '),
      px: TRACKS.map((t) => ROUTES.map((r) => Math.round(t[r].total)).join('/')).join(' ') };
  }

  // ---- input
  pickHill(i) { if (this._go || i === this.sel) return; this.sel = i; this.ui(); }
  pickRoute(r) { if (this._go) return; const h = this.cur; if (h.route === r) return; h.route = r; h.run = null; this.ui(); }
  pickSurf(s) { if (this._go) return; const h = this.cur; if (h.surf === s) return; h.surf = s; h.run = null; this.ui(); }
  again() { if (this._go) return; this.cur.run = null; this.ui(); }
  canRelease() { const h = this.cur; return !this._go && !!h.route && !!h.surf; }
  release() {
    if (!this.canRelease()) return;
    const h = this.cur;
    h.run = null;
    this._go = { hill: this.sel, route: h.route, surf: h.surf, u: 0, last: performance.now() };
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { this._finish(); return; }
    this.ui();
    this._spin();
  }
  /** Speed (m/s) a fraction u along a track: v^2 = 2 g (drop so far - f x path so far). */
  _vAt(tr, f, u) {
    const p = at(tr, u), drop = (p.y / D0) * H, s = u * tr.L;
    return Math.sqrt(Math.max(0, 2 * G * (drop - f * s)));
  }
  _spin() {
    const go = this._go;
    if (!go) return;
    const now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - go.last) / 1000));
    go.last = now;
    const tr = TRACKS[go.hill][go.route];
    const v = Math.max(1.2, this._vAt(tr, SURF[go.surf].f, go.u));
    go.u += (v * dt * TS) / tr.L;
    if (go.u >= 1) { this._finish(); return; }
    this.paint();
    requestAnimationFrame(() => this._spin());
  }
  _finish() {
    const go = this._go;
    this._go = null;
    if (!go) { this.ui(); return; }
    const h = this.hills[go.hill];
    if (h.route === go.route && h.surf === go.surf) {
      h.run = { route: go.route, surf: go.surf, v: speed(HILLS[go.hill].len[go.route], SURF[go.surf].f) };
    }
    if (!this.allWon && this.hills.every((_, i) => this.isBest(i))) {
      this.allWon = true;
      finishGame(this);
      this.quill?.perform?.('hop');
    }
    this.ui();
  }

  // ---- DOM
  ui() {
    const q = (s) => this.root?.querySelector(s);
    if (!q('.go')) return;
    const h = this.cur, lock = !!this._go, hd = HILLS[this.sel];
    this.root.querySelectorAll('.hill').forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === this.sel)); b.dataset.best = this.isBest(i) ? '1' : '0'; b.disabled = lock;
    });
    this.root.querySelectorAll('.route').forEach((b) => {
      const r = b.dataset.r;
      b.setAttribute('aria-pressed', String(h.route === r)); b.disabled = lock;
      b.querySelector('.rl').textContent = `${hd.len[r]} m`;
      b.setAttribute('aria-label', `${RLAB[r]}, ${hd.len[r]} metres`);
    });
    this.root.querySelectorAll('.surf').forEach((b) => { b.setAttribute('aria-pressed', String(h.surf === b.dataset.s)); b.disabled = lock; });
    q('.go').disabled = !this.canRelease();
    const say = q('.say'), slower = h.run && !this.isBest(this.sel);
    q('.again').dataset.on = slower && !lock ? '1' : '0';
    say.dataset.k = '';
    const left = this.hills.filter((_, i) => !this.isBest(i)).length;
    if (this.allWon) { say.dataset.k = 'good'; say.textContent = 'All three carts reach their fastest speed.'; }
    else if (lock) say.textContent = `Hill ${hd.name}: the cart is rolling.`;
    else if (h.run && !slower) { say.dataset.k = 'good'; say.textContent = `Hill ${hd.name}: ${fmt(h.run.v)}, the fastest this hill allows. ${left} to go.`; }
    else if (slower) {
      say.dataset.k = 'miss';
      say.textContent = `Hill ${hd.name}: ${fmt(h.run.v)}, ${(BEST[this.sel].v - h.run.v).toFixed(2)} m/s slower than its fastest.`;
    } else if (!h.route || !h.surf) say.textContent = `Hill ${hd.name}: pick a route and a surface.`;
    else say.textContent = `Hill ${hd.name}: press Release.`;
    this.requestUiUpdate?.();
    this.paint();
  }

  // ---- drawing
  canvasCtx(cv) {
    const el = cv.parentElement, portrait = !!this.root?.classList?.contains('sim-dom-root--portrait')
      || !!this.root?.closest?.('.sim-dom-root--portrait');
    const fh = this.fh = portrait ? 440 : 520;
    const w = Math.max(160, Math.round(el?.clientWidth || 340));
    const h = Math.max(120, Math.round(el?.clientHeight || (w * fh) / 680));
    const fw = this.fw = Math.max(640, Math.min(1000, Math.round((fh * w) / h)));
    cv.width = w * DPR; cv.height = h * DPR;
    const ctx = cv.getContext('2d');
    ctx.setTransform((DPR * w) / fw, 0, 0, (DPR * h) / fh, 0, 0);
    ctx.clearRect(0, 0, fw, fh);
    return ctx;
  }

  _layout() {
    const fw = this.fw, fh = this.fh, cw = (fw - 70) / 3;
    const sc = Math.min(1.2, cw / (96 + Math.max(...EXTENT)), (fh - 190) / D0), floor = fh - 76, sy = floor - D0 * sc;
    return HILLS.map((_, i) => {
      const x0 = 60 + i * cw, wid = (90 + EXTENT[i]) * sc;
      return { sc, floor, sy, sx: x0 + (cw - wid) / 2 + 58 * sc, x0, cw };
    });
  }

  paint() {
    const cv = this.root?.querySelector('.board canvas');
    if (!cv) return;
    this.colors = this.colors || loadColors(this.root);
    const c = this.colors, ctx = this.canvasCtx(cv), L = this._layout();
    drawBackdrop(ctx, c, 'plain', { setting: 'sky' });
    drawFloor(ctx, c, L[0].floor);
    // the one height line across all three summits
    ctx.save(); ctx.setLineDash([10, 9]); ctx.strokeStyle = alpha(c.label, 0.5); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(8, L[0].sy); ctx.lineTo(this.fw - 8, L[0].sy); ctx.stroke(); ctx.restore();
    // the selected hill last, so its whole mound is on top; every hill is opaque
    for (const i of [0, 1, 2].filter((k) => k !== this.sel).concat(this.sel)) this._hill(ctx, c, i, L[i], i === this.sel);
    pill(ctx, c, '5 m', 34, (L[0].sy + L[0].floor) / 2, { size: this.tag(), display: true, align: 'center', bg: c.raised });
    ctx.save(); ctx.strokeStyle = alpha(c.label, 0.55); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(34, L[0].sy + 4); ctx.lineTo(34, (L[0].sy + L[0].floor) / 2 - 26);
    ctx.moveTo(34, (L[0].sy + L[0].floor) / 2 + 26); ctx.lineTo(34, L[0].floor - 4); ctx.stroke(); ctx.restore();
  }

  /** Tag size: 34 on the wide board (about 24 px in the frame), 26 on the phone board (680 wide). */
  tag() { return this.fh === 440 ? 26 : 34; }

  _hill(ctx, c, i, g, lit) {
    const { sc, floor, sy, sx } = g, h = this.hills[i], go = this._go && this._go.hill === i ? this._go : null;
    const ext = EXTENT[i] * sc;
    ctx.save();
    // the hill: a grassy mound with a cushion shade on the right, a highlight on the left, a darker rim
    const grass = mix(c.setGround ?? c.s3, toneCol(c, 3), 0.45);
    const left = sx - 62 * sc, right = sx + ext + 34 * sc;
    const mound = () => {
      ctx.beginPath(); ctx.moveTo(left - 20 * sc, floor);
      ctx.bezierCurveTo(left + 10 * sc, floor - 60 * sc, sx - 40 * sc, sy - 6 * sc, sx - 6 * sc, sy - 4 * sc);
      ctx.lineTo(sx + 8 * sc, sy - 4 * sc);
      ctx.bezierCurveTo(sx + ext * 0.75, sy - 6 * sc, right, floor - 80 * sc, right + 12 * sc, floor);
      ctx.closePath();
    };
    mound(); ctx.fillStyle = grass; ctx.fill();
    ctx.save(); mound(); ctx.clip();
    ctx.fillStyle = darken(grass, 0.16);
    ctx.beginPath(); ctx.ellipse(right, floor, ext * 0.55, (floor - sy) * 0.75, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = alpha(lighten(grass, 0.35), 0.7);
    ctx.beginPath(); ctx.ellipse(sx - 30 * sc, sy + 34 * sc, 22 * sc, 60 * sc, 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    mound(); ctx.strokeStyle = darken(grass, 0.4); ctx.lineWidth = 3.5; ctx.stroke();
    // a hill not in play: an opaque sky wash over it (never see-through)
    if (!lit) { mound(); ctx.fillStyle = alpha(c.bgSurface, 0.38); ctx.fill(); }
    // the track: only the chosen one, a raised bed in its surface (the buttons name the other two)
    const P = (p) => ({ x: sx + p.x * sc, y: sy + p.y * sc });
    const path = (tr) => { ctx.beginPath(); tr.pts.forEach((p, k) => { const q = P(p); if (k) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); }); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const route = go ? go.route : h.route, surf = go ? go.surf : h.surf;
    if (route) {
      const tr = TRACKS[i][route];
      const bed = surf === 'rough' ? mudCol(c) : surf === 'smooth' ? steelCol(c) : mix(grass, c.raised, 0.5);
      if (lit) { path(tr); ctx.strokeStyle = alpha(c.accent, 0.4); ctx.lineWidth = 26 * sc; ctx.stroke(); }
      path(tr); ctx.strokeStyle = darken(bed, 0.45); ctx.lineWidth = 17 * sc; ctx.stroke();
      path(tr); ctx.strokeStyle = bed; ctx.lineWidth = 11 * sc; ctx.stroke();
      if (surf === 'smooth') { path(tr); ctx.strokeStyle = alpha(lighten(bed, 0.6), 0.8); ctx.lineWidth = 2.5 * sc; ctx.stroke(); }
      if (surf === 'rough') {                                     // gravel pressed into the bed, fixed positions
        const grit = lighten(bed, 0.35), dark = darken(bed, 0.4);
        for (let k = 1, n = Math.floor(tr.total / 9); k < n; k++) {
          const p = P(at(tr, k / n)), off = ((k * 7) % 5 - 2) * 1.4 * sc;
          ctx.fillStyle = k % 2 ? grit : dark; ellipse(ctx, p.x + off * 0.5, p.y + off, 2.2 * sc, 1.7 * sc); ctx.fill();
        }
      }
      // the foot: a stop board
      const end = P(tr.pts[tr.pts.length - 1]);
      rr(ctx, end.x - 4 * sc, end.y - 18 * sc, 8 * sc, 22 * sc, 3); ctx.fillStyle = darken(c.raised, 0.3); ctx.fill();
    }
    // summit platform and the cart (on its track while rolling, at the foot after a run)
    rr(ctx, sx - 24 * sc, sy - 2 * sc, 48 * sc, 9 * sc, 4); ctx.fillStyle = darken(grass, 0.25); ctx.fill();
    let pos = { x: sx, y: sy, ang: 0 };
    if (go) { const p = at(TRACKS[i][go.route], go.u); pos = { ...P(p), ang: p.ang }; }
    else if (h.run) { const tr = TRACKS[i][h.run.route], p = at(tr, 0.97); pos = { ...P(p), ang: at(tr, 1).ang }; }
    if (!go && h.run) pos.ang = 0;
    this._cart(ctx, c, pos.x, pos.y, pos.ang, sc);
    ctx.restore();
    // chips stay readable on dimmed hills: hill name above the summit, posted speed in the ground band
    const best = this.isBest(i);
    pill(ctx, c, best ? `Hill ${HILLS[i].name}: fastest` : `Hill ${HILLS[i].name}`, sx, sy - 58 * sc - 10,
      { size: this.tag(), align: 'center', bg: best ? mix(c.raised, c.good, 0.4) : lit ? mix(c.raised, c.accent, 0.3) : c.raised });
    if (h.run) {
      pill(ctx, c, fmt(h.run.v), g.x0 + g.cw / 2, floor + 38, { size: lit ? 44 : this.tag(), display: true, align: 'center',
        bg: best ? mix(c.raised, c.good, 0.4) : c.raised });
    }
  }

  // a small cart: a box body with a rim, a highlight lip, two wheels
  _cart(ctx, c, x, y, ang, sc) {
    const body = toneCol(c, 7), w = 44 * sc, hgt = 22 * sc, r = 7 * sc;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    for (const dx of [-w * 0.3, w * 0.3]) {
      ctx.beginPath(); ctx.arc(dx, -r, r, 0, Math.PI * 2); ctx.fillStyle = darken(steelCol(c), 0.55); ctx.fill();
      ctx.beginPath(); ctx.arc(dx, -r, r * 0.4, 0, Math.PI * 2); ctx.fillStyle = steelCol(c); ctx.fill();
    }
    const top = -r * 1.4 - hgt;
    ctx.beginPath(); ctx.moveTo(-w / 2, top); ctx.lineTo(w / 2, top); ctx.lineTo(w * 0.42, top + hgt); ctx.lineTo(-w * 0.42, top + hgt); ctx.closePath();
    ctx.fillStyle = body; ctx.fill();
    ctx.fillStyle = darken(body, 0.2); ctx.fillRect(-w * 0.42, top + hgt * 0.6, w * 0.84, hgt * 0.4);
    ctx.strokeStyle = darken(body, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
    rr(ctx, -w / 2 - 2, top - 4 * sc, w + 4, 6 * sc, 3); ctx.fillStyle = lighten(body, 0.3); ctx.fill();
    ctx.restore();
  }

  refreshTheme() { if (this.root?.querySelector('.board canvas')) { this.colors = loadColors(this.root); this.paint(); } }

  resetChallenge() {
    super.resetChallenge?.();
    this._reset();
    this.ui();
  }

  checkObjective() {
    if (!this.hills.every((h) => h.run)) return null;
    const left = this.hills.filter((_, i) => !this.isBest(i)).length;
    return left ? { ok: false, hint: `${left} hill${left > 1 ? 's' : ''} can still go faster.` } : { ok: true };
  }
}
