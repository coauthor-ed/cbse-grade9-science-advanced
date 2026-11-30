/**
 * TargetLaunchGameScene - L05 mini-game "target launch" (no timer, retries free).
 * The L05 spring launcher fires a ball down a range; it flies 4 m per joule stored (U = 1/2 k x^2).
 * Three zones need 0.5 J, 1.8 J and 3.2 J. Pick a zone, set k and the pull-back x, Launch.
 * Board = GameBoard (kit GameFrame); hero = a canvas inside it (MachineKit drawLauncher).
 */
import { GameBoard, mountGame, onTap, finishGame } from 'simulations/base/kit/GameFrame.js';
import { loadColors, pill, rr, darken, lighten, mix, alpha, drawBackdrop, drawFloor, drawBadge, setFrame, font } from 'simulations/base/kit/SimLook.js';
import { drawLauncher, toneCol, woodCol } from '../shared/MachineKit.js';

const FH = 520, DPR = 2;
const K_MIN = 20, K_MAX = 200, K_STEP = 5, K_DEF = 100;
const X_MIN = 2, X_MAX = 20, X_STEP = 0.5, X_DEF = 10;           // cm
const M_PER_J = 4, TOL_J = 0.1, RANGE_M = 14;
const ZONES = [{ req: 0.5, tone: 2 }, { req: 1.8, tone: 3 }, { req: 3.2, tone: 4 }];
const GROUND = 430, TILT = 30 * Math.PI / 180, LY = 414, FLY_S = 1.1;
const LLEN = 493, RAIL_DY = -124, BALL_R = 16;               // drawLauncher with cm 20, ppc 12, ballR 16
const jl = (v) => `${v} J`;
const stored = (k, xcm) => 0.5 * k * (xcm / 100) ** 2;
const verdictOf = (u, req) => (Math.abs(u - req) <= TOL_J + 1e-9 ? 'in' : u < req ? 'short' : 'long');
const WORDS = { in: 'In the zone', short: 'Short', long: 'Long' };

const CSS = `
.tl { gap: 8px; }
.tl .gm-head h2 { margin: 0; font-size: 28px; line-height: 1.15; }
.tl .kicker { display: none; }
.tl .play { display: flex; gap: 18px; align-items: stretch; flex: 1 1 auto; min-height: 0; }
.tl .board { position: relative; flex: 0 0 60%; height: 100%; border-radius: var(--sim-radius-md, 12px); overflow: hidden;
  border: 3px solid color-mix(in oklab, var(--sim-stroke) 55%, transparent); }
.tl .board canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.tl .panel { flex: 1 1 auto; display: flex; flex-direction: column; gap: 10px; min-width: 0; padding-top: 2px; }
.tl .gm-head { padding-right: 78px; }
.tl .dial { display: flex; align-items: center; gap: 10px; }
.tl .panel .dial:nth-child(2) { padding-right: 70px; }
.tl .dial .lab { font-size: 26px; font-weight: 800; white-space: nowrap; }
.tl .dial .val { font-family: var(--sim-font-display); font-size: 28px; font-weight: 700; min-width: 112px; white-space: nowrap; }
.tl .dial input { flex: 1 1 auto; min-width: 0; height: 44px; accent-color: var(--sim-accent); }
.tl .zones { display: flex; gap: 8px; }
.tl .zone { flex: 1 1 0; min-width: 0; min-height: 66px; padding: 4px 6px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
.tl .zone .zj { font-family: var(--sim-font-display); font-size: 26px; font-weight: 700; line-height: 1.05; }
.tl .zone .zv { font-size: 18px; font-weight: 800; line-height: 1.1; min-height: 20px; }
.tl .zone[aria-pressed="true"] { outline: 4px solid var(--sim-accent); outline-offset: 1px; }
.tl .zone[data-v="in"] .zv { color: var(--sim-good); }
.tl .zone[data-v="short"] .zv, .tl .zone[data-v="long"] .zv { color: var(--sim-bad); }
.tl .acts { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.tl .go, .tl .again { min-height: 54px; padding: 0 22px; font-size: 28px; font-weight: 800; }
.tl .again { display: none; }
.tl .again[data-on="1"] { display: inline-flex; align-items: center; }
.tl .go[data-off="1"] { display: none; }
.tl .say { margin: 0; flex: 1 1 160px; font-size: 26px; line-height: 1.22; font-weight: 800; }
.tl .say[data-k="good"] { color: var(--sim-good); }
.tl .say[data-k="miss"] { color: var(--sim-bad); }
.sim-dom-root--portrait .tl .play { flex-direction: column-reverse; gap: 8px; }
.sim-dom-root--portrait .tl .board { flex: 0 0 auto; width: 100%; height: auto; aspect-ratio: 680 / 520; }
.sim-dom-root--portrait .tl .panel { gap: 7px; padding-top: 0; }
.sim-dom-root--portrait .tl .gm-head { display: none; }
.sim-dom-root--portrait .tl .panel .dial:nth-child(2) { padding-right: 56px; }
.sim-dom-root--portrait .tl .dial .lab { font-size: 17px; }
.sim-dom-root--portrait .tl .dial .val { font-size: 18px; min-width: 74px; }
.sim-dom-root--portrait .tl .zone { min-height: 52px; }
.sim-dom-root--portrait .tl .zone .zj { font-size: 18px; }
.sim-dom-root--portrait .tl .zone .zv { font-size: 14px; min-height: 16px; }
.sim-dom-root--portrait .tl .go, .sim-dom-root--portrait .tl .again { min-height: 48px; font-size: 19px; padding: 0 20px; }
.sim-dom-root--portrait .tl .say { font-size: 15px; line-height: 1.3; }
`;

export class TargetLaunchGameScene extends GameBoard {
  static HEIGHT = 405;
  static ARIA_LABEL = 'A spring launcher game. Set the spring constant k and how far the ball is pulled back, pick one of three target zones, '
    + 'and press Launch. The ball flies 4 metres for every joule the spring stores, half k x squared. The zones need 0.5 J at 2 m, '
    + '1.8 J at 7.2 m and 3.2 J at 12.8 m. Land a shot in all three zones.';
  static OBJECTIVE = { prompt: { en: 'Land a shot in each of the three zones by making 1/2 kx^2 equal each zone\'s requirement.' } };

  constructor(container, config) {
    super(container, config);
    this._reset();
  }

  _reset() {
    this.k = K_DEF; this.x = X_DEF; this.target = 0;
    this.shots = [null, null, null];   // latest result per zone: { u, v }
    this.last = null;                  // { zone, u, d, v } of the latest shot (the ball stays where it landed)
    this.allWon = false;
    this._fly = null;
  }

  async setup() {
    await super.setup();
    mountGame(this, {
      check: false,
      css: CSS,
      onResize: () => this.paint(),
      html: `<div class="gm tl">
        <div class="play">
          <div class="board"><canvas aria-hidden="true"></canvas></div>
          <div class="panel">
            <div class="gm-head"><p class="kicker">Target launch</p><h2>Hit all three zones</h2></div>
            <div class="dial"><span class="lab">k</span><span class="val kv" aria-live="polite"></span>
              <input id="k" type="range" min="${K_MIN}" max="${K_MAX}" step="${K_STEP}" value="${K_DEF}" aria-label="Spring constant k in newtons per metre"></div>
            <div class="dial"><span class="lab">pull x</span><span class="val xv" aria-live="polite"></span>
              <input id="x" type="range" min="${X_MIN}" max="${X_MAX}" step="${X_STEP}" value="${X_DEF}" aria-label="Pull-back x in centimetres"></div>
            <div class="zones">${ZONES.map((z, i) => `<button type="button" class="tap btn zone" data-z="${i}" aria-pressed="false"><span class="zj">${jl(z.req)}</span><span class="zv"></span></button>`).join('')}</div>
            <div class="acts"><button type="button" class="tap btn go">Launch</button><button type="button" class="tap btn again">Try again</button>
              <p class="say" aria-live="polite"></p></div>
          </div>
        </div>
      </div>`,
    });
    const q = (s) => this.root?.querySelector(s);
    if (!q('.go')) return;
    q('#k').addEventListener('input', (e) => this.setK(Number(e.target.value)));
    q('#x').addEventListener('input', (e) => this.setX(Number(e.target.value)));
    this.root.querySelectorAll('.zone').forEach((el) => onTap(el, () => this.pick(Number(el.dataset.z))));
    onTap(q('.go'), () => this.launch());
    onTap(q('.again'), () => this.again());
    this.ui();
  }

  // ---- the model
  get u() { return stored(this.k, this.x); }
  _locked() { return !!this._fly; }
  setK(v) { if (this._locked()) return; this.k = Math.max(K_MIN, Math.min(K_MAX, v)); this._clearLast(); this.ui(); }
  setX(v) { if (this._locked()) return; this.x = Math.max(X_MIN, Math.min(X_MAX, v)); this._clearLast(); this.ui(); }
  _clearLast() { if (this.last && !this._fly) this.last = null; }
  pick(i) { if (this._locked()) return; this.target = i; this.ui(); }
  busy() { return !!this._fly; }
  testState() {
    return { k: this.k, x: this.x, target: this.target, u: +this.u.toFixed(3), d: +(M_PER_J * this.u).toFixed(2),
      verdicts: this.shots.map((s) => (s ? s.v : '-')).join(','), won: this.allWon, flying: !!this._fly };
  }

  launch() {
    if (this._locked() || (this.last && this.last.v !== 'in')) return;
    const u = this.u, zone = this.target;
    this._fly = { zone, u, d: M_PER_J * u, v: verdictOf(u, ZONES[zone].req), t0: performance.now() };
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.last = null;
    if (reduce) { this._finish(); return; }
    this.ui();
    this._spin();
  }
  _prog() { return this._fly ? Math.min(1, (performance.now() - this._fly.t0) / 1000 / FLY_S) : 1; }
  _spin() {
    if (!this._fly) return;
    if (this._prog() >= 1) { this._finish(); return; }
    this.paint();
    requestAnimationFrame(() => this._spin());
  }
  _finish() {
    const f = this._fly;
    this._fly = null;
    if (!f) { this.ui(); return; }
    this.last = { zone: f.zone, u: f.u, d: f.d, v: f.v };
    this.shots[f.zone] = { u: f.u, v: f.v };
    if (f.v === 'in') {
      if (!this.allWon && this.shots.every((s) => s && s.v === 'in')) {
        this.allWon = true;
        finishGame(this);
        this.quill?.perform?.('hop');
      } else this.quill?.perform?.('nod');
    }
    this.ui();
  }
  again() { if (this._fly) return; this.last = null; this.ui(); }

  // ---- DOM
  ui() {
    const q = (s) => this.root?.querySelector(s);
    if (!q('.go')) return;
    const lock = this._locked(), miss = !!this.last && this.last.v !== 'in';
    q('.kv').textContent = `${this.k} N/m`;
    q('.xv').textContent = `${this.x} cm`;
    q('#k').value = String(this.k); q('#x').value = String(this.x);
    q('#k').disabled = lock; q('#x').disabled = lock;
    this.root.querySelectorAll('.zone').forEach((b) => {
      const i = Number(b.dataset.z), s = this.shots[i];
      b.setAttribute('aria-pressed', String(i === this.target));
      b.dataset.v = s ? s.v : '';
      b.querySelector('.zv').textContent = s ? WORDS[s.v] : '';
      b.disabled = lock;
    });
    q('.go').disabled = lock;
    q('.go').dataset.off = miss ? '1' : '0';
    q('.again').dataset.on = miss ? '1' : '0';
    const say = q('.say'), z = ZONES[this.target];
    say.dataset.k = '';
    if (this.allWon) { say.dataset.k = 'good'; say.textContent = 'All three zones hit.'; }
    else if (lock) say.textContent = '';
    else if (this.last?.v === 'in') { say.dataset.k = 'good'; say.textContent = `In the ${jl(ZONES[this.last.zone].req)} zone. Pick another zone.`; }
    else if (miss) { say.dataset.k = 'miss'; say.textContent = `${WORDS[this.last.v]} of the ${jl(ZONES[this.last.zone].req)} zone.`; }
    else say.textContent = `Aim: ${jl(z.req)}. Set k and x, then Launch.`;
    this.requestUiUpdate?.();
    this.paint();
  }

  // ---- drawing
  canvasCtx(cv) {
    const el = cv.parentElement;
    const w = Math.max(160, Math.round(el?.clientWidth || 340));
    const h = Math.max(120, Math.round(el?.clientHeight || (w * FH) / 680));
    const fw = this.fw = Math.max(640, Math.min(1000, Math.round((FH * w) / h)));
    // the launcher is the hero: it grows with the board width (0.7 on a 680 board, 0.88 on a 1000 board),
    // and sits far enough right that its raised rear end stays inside the frame
    this._ls = Math.max(0.7, Math.min(0.88, 0.7 + ((fw - 680) / 320) * 0.18));
    this._lx = 18 + this._ls * (-RAIL_DY * Math.sin(TILT) + 24);
    cv.width = w * DPR; cv.height = h * DPR;
    const ctx = cv.getContext('2d');
    ctx.setTransform((DPR * w) / fw, 0, 0, (DPR * h) / FH, 0, 0);
    ctx.clearRect(0, 0, fw, FH);
    return ctx;
  }
  // launcher local -> board
  _toBoard(px, py) {
    const cs = Math.cos(TILT), sn = Math.sin(TILT);
    const ls = this._ls || 0.7, lx = this._lx || 22;
    return { x: lx + ls * (px * cs + py * sn), y: LY + ls * (-px * sn + py * cs) };
  }
  get _mouth() { return this._toBoard(LLEN - 10, RAIL_DY - BALL_R); }
  // 0 m at the front of the launcher's stand (the shot is measured from there)
  _xAtM(m) { const x0 = this._toBoard(LLEN, 0).x + 14, x1 = this.fw - 34; return x0 + (x1 - x0) * (m / RANGE_M); }

  paint() {
    const cv = this.root?.querySelector('.board canvas');
    if (!cv) return;
    this.colors = this.colors || loadColors(this.root);
    const c = this.colors, ctx = this.canvasCtx(cv), fw = this.fw;
    setFrame?.(fw, FH);
    drawBackdrop(ctx, c, 'plain', { setting: 'field' });
    drawFloor(ctx, c, GROUND, { setting: 'field' });
    this._range(ctx, c);
    const fly = this._fly, p = this._prog();
    this._launcher(ctx, c, fly || this.last ? 0 : this.x, !(fly || this.last));
    if (fly) this._ball(ctx, c, fly.d, p, true);
    else if (this.last) this._ball(ctx, c, this.last.d, 1, false);
    setFrame?.(680, FH);
  }

  _range(ctx, c) {
    const x0 = this._xAtM(0), x14 = this._xAtM(RANGE_M), ink = c.label;
    // tape along the ground
    rr(ctx, x0 - 6, GROUND + 4, x14 - x0 + 12, 14, 6); ctx.fillStyle = mix(c.raised, c.gold, 0.25); ctx.fill();
    ctx.strokeStyle = darken(mix(c.raised, c.gold, 0.25), 0.4); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.save(); ctx.strokeStyle = darken(ink, 0.1); ctx.lineCap = 'round';
    for (let m = 0; m <= RANGE_M; m++) {
      const x = this._xAtM(m), maj = m % 2 === 0;
      ctx.lineWidth = maj ? 3.5 : 2; ctx.beginPath(); ctx.moveTo(x, GROUND + 4); ctx.lineTo(x, GROUND + (maj ? 18 : 12)); ctx.stroke();
    }
    ctx.font = font(c, 700, 26, true); ctx.fillStyle = ink; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    // on a narrow board the 12 would run into the 14 m end label: skip it there
    const tight = this._xAtM(2) - this._xAtM(0) < 56;
    for (let m = 0; m <= RANGE_M; m += 2) if (!(tight && m === 12)) ctx.fillText(m === RANGE_M ? `${m} m` : String(m), this._xAtM(m) + (m === RANGE_M ? -6 : 0), GROUND + 48);
    ctx.restore();
    // the three zone bands
    ZONES.forEach((z, i) => {
      const xc = this._xAtM(M_PER_J * z.req), half = this._xAtM(TOL_J * M_PER_J) - x0, col = toneCol(c, z.tone);
      const on = i === this.target, top = GROUND - 210;
      ctx.save();
      rr(ctx, xc - half, top, 2 * half, GROUND - top, 8); ctx.fillStyle = alpha(col, on ? 0.42 : 0.24); ctx.fill();
      ctx.strokeStyle = darken(col, 0.35); ctx.lineWidth = on ? 4 : 2.5; ctx.stroke();
      ctx.restore();
      pill(ctx, c, jl(z.req), xc, top - 22, { size: 26, align: 'center', bg: on ? mix(c.raised, col, 0.55) : c.raised });
      if (this.shots[i]?.v === 'in') drawBadge(ctx, c, 'check', xc, top - 60, 16, c.good);
    });
  }

  _launcher(ctx, c, pullCm, withBall) {
    // wooden wedge stand under the tilted beam
    const a = this._toBoard(0, 0), b = this._toBoard(LLEN, 0), wood = woodCol(c);
    ctx.beginPath(); ctx.moveTo(a.x, GROUND); ctx.lineTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x, GROUND); ctx.closePath();
    ctx.fillStyle = wood; ctx.fill();
    ctx.beginPath(); ctx.moveTo(b.x - 18, b.y + 12); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x, GROUND); ctx.lineTo(b.x - 18, GROUND); ctx.closePath();
    ctx.fillStyle = darken(wood, 0.18); ctx.fill();
    ctx.beginPath(); ctx.moveTo(a.x, GROUND); ctx.lineTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x, GROUND); ctx.closePath();
    ctx.strokeStyle = darken(wood, 0.45); ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.save();
    ctx.translate(this._lx || 22, LY); ctx.rotate(-TILT); ctx.scale(this._ls || 0.7, this._ls || 0.7);
    // its per-cm numbers (0-20, 6 px apart at this scale) are skipped: the plate below replaces that ruler
    const ft = ctx.fillText;
    ctx.fillText = function (t, ...rest) { if (/^\d+$/.test(String(t))) return; ft.call(this, t, ...rest); };
    let L;
    try { L = drawLauncher(ctx, c, { x: 0, y: 0, cm: 20, pxPerCm: 12, ballR: BALL_R, pull: pullCm, ball: withBall, bench: false, len: LLEN }); }
    finally { ctx.fillText = ft; }
    // cover the per-cm ruler (unreadable at 20 cm): a plain wooden plate with a tick every 5 cm
    const rTop = RAIL_DY + 70, x0 = L.xAt(20) - 20, x1 = L.xAt(0) + 26, plate = mix(wood, c.gold, 0.35);
    rr(ctx, x0, rTop, x1 - x0, 46, 6); ctx.fillStyle = plate; ctx.fill();
    ctx.strokeStyle = darken(plate, 0.45); ctx.lineWidth = 3; ctx.stroke();
    for (let v = 0; v <= 20; v += 5) { ctx.fillStyle = darken(plate, 0.55); ctx.fillRect(L.xAt(v) - 2, rTop + 2, 4, v % 10 === 0 ? 22 : 14); }
    ctx.restore();
  }

  _ball(ctx, c, dM, p, flying) {
    const m = this._mouth, land = { x: this._xAtM(Math.min(dM, RANGE_M + 0.6)), y: GROUND - 11 };
    const dx = land.x - m.x, a = -Math.tan(TILT) * dx, bq = land.y - m.y - a;
    const at = (u) => ({ x: m.x + dx * u, y: m.y + a * u + bq * u * u });
    // the path: dashed trail up to the ball
    ctx.save(); ctx.setLineDash([7, 8]); ctx.lineWidth = 3; ctx.strokeStyle = alpha(c.label, flying ? 0.45 : 0.3);
    ctx.beginPath(); for (let i = 0; i <= 40; i++) { const q = at((i / 40) * p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke(); ctx.restore();
    const pt = at(p), st = mix(c.label, c.bgSurface, 0.45);
    if (!flying) { ctx.beginPath(); ctx.ellipse(pt.x, GROUND - 1, 16, 4, 0, 0, Math.PI * 2); ctx.fillStyle = alpha(darken(c.bgDeep, 0.2), 0.35); ctx.fill(); }
    ctx.beginPath(); ctx.arc(pt.x, pt.y, 12, 0, Math.PI * 2); ctx.fillStyle = st; ctx.fill();
    ctx.strokeStyle = darken(st, 0.5); ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(pt.x - 4, pt.y - 4, 4, 0, Math.PI * 2); ctx.fillStyle = lighten(st, 0.6); ctx.fill();
  }

  refreshTheme() { if (this.root?.querySelector('.board canvas')) { this.colors = loadColors(this.root); this.paint(); } }

  resetChallenge() {
    super.resetChallenge?.();
    this._reset();
    this.ui();
  }

  checkObjective() {
    if (this.shots.some((s) => !s)) return null;
    const left = this.shots.filter((s) => s.v !== 'in').length;
    return left ? { ok: false, hint: `${left} zone${left > 1 ? 's' : ''} still to hit.` } : { ok: true };
  }
}
