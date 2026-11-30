// EyeLimitScene.js - sciadv-microscopy L01 blk-l01-s01 (lever + whatIf), q-l01-t01 (blind setup
// + farther50 probe), and blk-l01-d01 (closer12 near-point refutation detour).
// Grounded bench optical rail using OpticsKit: Quill eye on stand, sight wedge & angle arc,
// sliding page card with two vertical dots (fusing into a VERTICAL rounded pill when FUSED),
// top angle readout card (0.1' precision), and top-right Eye View disc (showing split dots,
// vertical fused pill, or near-point focus blur inside 25 cm).
// Pure static WORLDS + static outcome({ dist, gap }) matching THINKING-PLAN.md.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, lighten, darken, inkOn, clamp, clamp01, lerp, inOutSine,
  rr, pill, leader, font, drawCard, drawShadow,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { TONES, quillBody, quillDisc, softGlow, drawLabBackdrop } from '../shared/OpticsKit.js';

// ---- Exact geometry (680 x 350, aspect 1.94 so 390 phone stays >= 285 px wide) ----
const EYE = { x: 76, y: 198, r: 27 };
const BENCH_Y = 272;
const RAIL_X0 = 112;
const RAIL_X1 = 648;
const K = 5.0;                       // px per cm along rail: 10 cm -> 126, 25 cm -> 201, 50 cm -> 326, 100 cm -> 576
const M = 200;                       // px per mm dot gap (0.10 mm -> 20 px; 0.40 mm -> 80 px inside 124 px page)
const PAGE_W = 54;
const PAGE_H = 124;                  // y = 136..260 (strictly below top cards ending at y = 124)
const NEAR_CM = 25;
const VIEW = { x: 590, y: 64, r: 44 };
const CARD = { x: 16, y: 8, w: 288, h: 116 };

const MAP_1 = [[{ idx: 0, dwellMs: null }]];
const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const snapTo = (v, step, lo, hi) => clamp(Math.round(v / step) * step, lo, hi);

export class EyeLimitScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 350;
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = { 1: MAP_1, 3: MAP_3, [Number.MAX_SAFE_INTEGER]: MAP_1 };
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static DRAGGABLE = true;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'A page with two vertical dots stands on a bench rail before an eye. Moving the page closer widens the sight angle and splits the dots; moving it farther shrinks the angle until the dots fuse into one vertical blob. Inside 25 cm the unaided eye blurs.';
  static CONTROLS = [
    { type: 'slider', id: 'dist', label: 'Distance', min: 10, max: 100, step: 2.5, value: 25, suffix: ' cm' },
    { type: 'slider', id: 'gap', label: 'Dot gap', min: 0.02, max: 0.4, step: 0.01, value: 0.1, suffix: ' mm' },
  ];

  static WORLDS = {
    near25: { label: { en: 'Near point (25 cm)' }, params: { dist: 25, gap: 0.10 } },
    closer12: { label: { en: 'Closer (12.5 cm)' }, params: { dist: 12.5, gap: 0.10 } },
    farther50: { label: { en: 'Farther (50 cm)' }, params: { dist: 50, gap: 0.10 } },
  };

  static outcome({ dist, gap }) {
    const angleArcMin = +((gap / (dist * 10)) * (180 / Math.PI) * 60).toFixed(2);
    const minGapMm = +(0.10 * dist / 25).toFixed(3);
    const state = gap >= minGapMm - 1e-6 ? 'split' : 'fused';
    return { angleArcMin: angleArcMin, minGapMm: minGapMm, state: state };
  }

  constructor(container, config) {
    super(container, config);
    this._dist = 25;
    this._gap = 0.10;
    this._distShown = 25;
    this._gapShown = 0.10;
    this._tween = null;      // { fromD, toD, fromG, toG, t, dur }
    this._demo = null;       // finite multi-leg demo on beat 1 (25 -> 12.5 -> 50 cm)
    this._rayProg = 1;
    this._dragKind = null;   // 'page' | 'dot' | null
    this._lastState = 'split';
    this._worldId = 'near25';
    this._probeActive = false;
  }

  _isSetupHost() {
    return this.hostRole === 'setup' || this.config?.hostRole === 'setup' || this.config?.role === 'setup';
  }

  _isDetourCloser() {
    return !this._isSetupHost() && this.config?.world === 'closer12';
  }

  _pageX(d = this._distShown) { return EYE.x + K * d; }
  _sep(g = this._gapShown) { return M * g; }
  _out(d = this._distShown, g = this._gapShown) {
    return EyeLimitScene.outcome({ dist: d, gap: g });
  }

  noteRows() { return []; }

  narrParts() {
    const px = this._pageX();
    const sh = this._sep() / 2;
    const nearX = this._pageX(NEAR_CM);
    return {
      'dots': [px - 28, EYE.y - Math.max(30, sh + 18), 56, Math.max(60, sh * 2 + 36)],
      'page': [px - PAGE_W / 2 - 8, BENCH_Y - PAGE_H - 12, PAGE_W + 16, PAGE_H + 18],
      'angle-arc': [EYE.x - 10, EYE.y - 68, 126, 136],
      'near-point': [RAIL_X0, BENCH_Y - 12, Math.max(120, nearX - RAIL_X0 + 36), 96],
    };
  }

  _startTween(toDist, toGap, durS = 0.55) {
    this._demo = null;
    this._dist = toDist;
    this._gap = toGap;
    if (reducedMotion() || durS <= 0) {
      this._distShown = toDist;
      this._gapShown = toGap;
      this._tween = null;
      return;
    }
    this._tween = {
      fromD: this._distShown,
      toD: toDist,
      fromG: this._gapShown,
      toG: toGap,
      t: 0,
      dur: durS,
    };
    this.animateFor(Math.round(durS * 1000) + 320);
  }

  enter(stage) {
    this._dragKind = null;
    this._demo = null;
    this._tween = null;
    const W = EyeLimitScene.WORLDS;

    if (this._isSetupHost()) {
      const targetId = this.config?.world && W[this.config.world] ? this.config.world : 'near25';
      const p = W[targetId].params;
      this._worldId = targetId;
      this._dist = p.dist;
      this._gap = p.gap;
      this._distShown = p.dist;
      this._gapShown = p.gap;
      this._rayProg = reducedMotion() ? 1 : 0;
      this.animateFor(600);
      this.requestUiUpdate?.();
      return;
    }

    if (this._isDetourCloser()) {
      // Detour blk-l01-d01: slide smoothly 25 -> 12.5 cm (0.5 s) into near-point blur band
      this._worldId = 'closer12';
      this._distShown = 25;
      this._gapShown = 0.10;
      this._rayProg = 1;
      this._startTween(12.5, 0.10, 0.5);
      this.worldChanged('closer12', W.closer12.params, 'beat');
      this.requestUiUpdate?.();
      return;
    }

    if (stage === 0) {
      this._worldId = 'near25';
      this._dist = 25;
      this._gap = 0.10;
      this._distShown = 25;
      this._gapShown = 0.10;
      this._rayProg = reducedMotion() ? 1 : 0;
      this.worldChanged('near25', W.near25.params, 'beat');
      this.animateFor(650);
    } else if (stage === 1) {
      // Beat 1: smooth page slide 25 -> 12.5 -> 50 cm (0.6 s per leg) showing split then vertical fusion
      this._worldId = 'farther50';
      this._dist = 50;
      this._gap = 0.10;
      this._rayProg = 1;
      if (reducedMotion()) {
        this._distShown = 50;
        this._gapShown = 0.10;
        this._demo = null;
      } else {
        this._distShown = 25;
        this._gapShown = 0.10;
        this._demo = { t: 0, leg1: 0.6, hold: 0.25, leg2: 0.6 };
        this.animateFor(1750);
      }
      this.worldChanged('farther50', W.farther50.params, 'beat');
    } else {
      // Beat 2: settle cleanly on near25 (25 cm, 1.4' split) highlighting angle readout & near point
      this._worldId = 'near25';
      this._rayProg = 1;
      if (Math.abs(this._distShown - 25) < 1 && !reducedMotion()) {
        this._distShown = 37.5; // gentle settle slide into near25 even on cold start
      }
      this._startTween(25, 0.10, 0.5);
      this.worldChanged('near25', W.near25.params, 'beat');
    }
    this.requestUiUpdate?.();
  }

  setWorld(id, opts = {}) {
    const W = EyeLimitScene.WORLDS;
    if (!W[id]) return false;
    this._worldId = id;
    if (this._isSetupHost() && id !== 'near25') this._probeActive = true;
    const p = W[id].params;
    const dur = id === 'closer12' ? 0.5 : 0.55;
    if (opts?.instant || reducedMotion()) {
      this._demo = null;
      this._tween = null;
      this._dist = p.dist;
      this._gap = p.gap;
      this._distShown = p.dist;
      this._gapShown = p.gap;
    } else {
      if (Math.abs(this._distShown - p.dist) < 0.2 && id === 'closer12') {
        this._distShown = 25;
      }
      this._startTween(p.dist, p.gap, dur);
    }
    this.worldChanged(id, p, opts?.source);
    this.requestUiUpdate?.();
    return true;
  }

  applyWorldParams(rest, id) {
    const nextDist = rest?.dist != null ? clamp(Number(rest.dist), 10, 100) : this._dist;
    const nextGap = rest?.gap != null ? clamp(Number(rest.gap), 0.02, 0.4) : this._gap;
    if (id && EyeLimitScene.WORLDS[id]) this._worldId = id;
    this._startTween(nextDist, nextGap, 0.5);
    this.requestUiUpdate?.();
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    this._demo = null;
    this._tween = null;
    const num = Number(v);
    if (!Number.isFinite(num)) return;
    if (id === 'dist') {
      this._dist = clamp(num, 10, 100);
      this._distShown = this._dist;
    } else if (id === 'gap') {
      this._gap = clamp(num, 0.02, 0.4);
      this._gapShown = this._gap;
    }
    this.animateFor(450);
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'dist') return this._dist;
    if (id === 'gap') return this._gap;
    return super.getControlValue(id);
  }

  update(d) {
    if (this._rayProg < 1) {
      this._rayProg = Math.min(1, this._rayProg + d / 0.42);
    }
    if (this._demo) {
      const dm = this._demo;
      dm.t += d;
      if (dm.t <= dm.leg1) {
        this._distShown = lerp(25, 12.5, inOutSine(clamp01(dm.t / dm.leg1)));
      } else if (dm.t <= dm.leg1 + dm.hold) {
        this._distShown = 12.5;
      } else {
        const u = clamp01((dm.t - dm.leg1 - dm.hold) / dm.leg2);
        this._distShown = lerp(12.5, 50, inOutSine(u));
        if (u >= 1) {
          this._distShown = 50;
          this._dist = 50;
          this._demo = null;
        }
      }
      this._gapShown = 0.10;
    } else if (this._tween) {
      const tw = this._tween;
      tw.t += d;
      const u = clamp01(tw.t / tw.dur);
      const e = inOutSine(u);
      this._distShown = lerp(tw.fromD, tw.toD, e);
      this._gapShown = lerp(tw.fromG, tw.toG, e);
      if (u >= 1) {
        this._distShown = tw.toD;
        this._gapShown = tw.toG;
        this._tween = null;
      }
    }

    const st = this._out().state;
    if (this._lastState && st !== this._lastState) {
      this._lastState = st;
    }
  }

  busy() {
    return this._rayProg < 1 || this._demo !== null || this._tween !== null || this._dragKind !== null;
  }

  pointerDown(p) {
    const px = this._pageX();
    const sh = this._sep() / 2;
    const onDot = Math.abs(p.x - px) <= 28
      && (Math.abs(p.y - (EYE.y - sh)) <= 20 || Math.abs(p.y - (EYE.y + sh)) <= 20);
    if (onDot) {
      this._dragKind = 'dot';
    } else if (p.x >= px - PAGE_W / 2 - 12 && p.x <= px + PAGE_W / 2 + 12 && p.y >= BENCH_Y - PAGE_H - 12 && p.y <= BENCH_Y + 10) {
      this._dragKind = 'page';
    }
    if (this._dragKind) {
      this._demo = null;
      this._tween = null;
      this.animateFor(400);
    }
  }

  pointerMove(p) {
    if (!this._dragKind) return false;
    if (this._dragKind === 'page') {
      this._dist = snapTo((p.x - EYE.x) / K, 2.5, 10, 100);
      this._distShown = this._dist;
    } else {
      this._gap = snapTo((Math.abs(p.y - EYE.y) * 2) / M, 0.01, 0.02, 0.4);
      this._gapShown = this._gap;
    }
    this.animateFor(400);
    return true;
  }

  pointerUp() { this._dragKind = null; }

  testState() {
    const out = this._out(this._dist, this._gap);
    return {
      stage: this.stage,
      world: this._worldId,
      distCm: this._dist,
      gapMm: this._gap,
      angleArcMin: out.angleArcMin,
      angleShown: out.angleArcMin.toFixed(1) + "'",
      minGapMm: out.minGapMm,
      state: out.state,
      inNear: this._dist < NEAR_CM - 1e-6,
      blindSetup: this._isSetupHost() && !this._probeActive,
    };
  }

  draw(ctx, c) {
    const T = TONES(c);
    drawLabBackdrop(ctx, c, 680, 350, {
      variant: 'bench',
      benchY: BENCH_Y,
      window: false,
      shelf: false,
      tileWall: true,
    });
    this._drawRailAndBench(ctx, c, T);
    this._drawSightAndArc(ctx, c, T);
    this._drawEyeStand(ctx, c, T);
    this._drawPageAndDots(ctx, c, T);
    this._drawReadoutCard(ctx, c, T);
    this._drawEyeViewDisc(ctx, c, T);
    this._drawBottomTags(ctx, c, T);
  }

  _drawRailAndBench(ctx, c, T) {
    const nearX = this._pageX(NEAR_CM);
    const inNear = this._distShown < NEAR_CM - 0.1;

    // Optical bench rail on top of lab bench
    quillBody(ctx, RAIL_X0 - 6, BENCH_Y - 10, RAIL_X1 - RAIL_X0 + 14, 16, 5, T.bodyMetal, { lw: 2 });

    // Near-point blur band along rail (10..25 cm)
    const bandAlpha = inNear || this.stage >= 2 || this._isDetourCloser() ? 0.55 : 0.28;
    ctx.save();
    rr(ctx, RAIL_X0, BENCH_Y - 9, nearX - RAIL_X0, 14, 3);
    ctx.fillStyle = alpha(T.warn, bandAlpha);
    ctx.fill();
    ctx.restore();

    // Vertical soft blur-zone wash above rail when inside 25 cm or on beat 2 / detour
    if (inNear || this._isDetourCloser()) {
      ctx.save();
      const grad = ctx.createLinearGradient(RAIL_X0, 0, nearX, 0);
      grad.addColorStop(0, alpha(T.warn, 0.22));
      grad.addColorStop(1, alpha(T.warn, 0.06));
      ctx.fillStyle = grad;
      ctx.fillRect(RAIL_X0, 130, nearX - RAIL_X0, BENCH_Y - 140);
      ctx.restore();
    }

    // Distance ruler ticks & readable labels (>= 28 px) on bench apron
    const marks = [12.5, 25, 50, 75, 100];
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const d of marks) {
      const tx = this._pageX(d);
      const isNear = d === NEAR_CM;
      ctx.strokeStyle = isNear ? T.warn : alpha(inkOn(c, T.bench), 0.72);
      ctx.lineWidth = isNear ? 3.5 : 2;
      ctx.beginPath();
      ctx.moveTo(tx, BENCH_Y - 10);
      ctx.lineTo(tx, BENCH_Y + (isNear ? 12 : 8));
      ctx.stroke();

      if (d === 25 || d === 50 || d === 100) {
        ctx.font = font(c, 700, 28, true);
        ctx.fillStyle = isNear ? lighten(T.warn, 0.28) : inkOn(c, T.bench);
        ctx.fillText(`${d} cm`, tx, BENCH_Y + 8);
      }
    }
    ctx.restore();
  }

  _drawEyeStand(ctx, c, T) {
    // Brass optical sighting stand holding the eye at bench level
    drawShadow(ctx, c, EYE.x, BENCH_Y + 3, 42, 6, 0.5);
    quillBody(ctx, EYE.x - 28, BENCH_Y - 14, 56, 16, 5, T.darkMetal, { lw: 2 });
    quillBody(ctx, EYE.x - 7, EYE.y + EYE.r - 4, 14, BENCH_Y - (EYE.y + EYE.r) - 6, 4, T.brass, { side: true, lw: 2 });

    // Quill-shaded eye disc (no lens/retina interior)
    const sclera = T.day ? lighten(c.bgSurface, 0.55) : lighten(c.bgSurface, 0.78);
    quillDisc(ctx, EYE.x, EYE.y, EYE.r, sclera, { shade: 0.16, rim: 0.38, lw: 2.8 });
    // Iris & pupil turned toward the page
    quillDisc(ctx, EYE.x + 11, EYE.y, 17, c.s1, { shade: 0.22, rim: 0.4, lw: 2 });
    ctx.beginPath();
    ctx.arc(EYE.x + 14, EYE.y, 8.5, 0, Math.PI * 2);
    ctx.fillStyle = darken(T.darkMetal, 0.45);
    ctx.fill();
    // Specular highlight
    ctx.beginPath();
    ctx.arc(EYE.x + 6, EYE.y - 8, 4, 0, Math.PI * 2);
    ctx.fillStyle = lighten(sclera, 0.7);
    ctx.fill();
  }

  _drawSightAndArc(ctx, c, T) {
    const px = this._pageX();
    const sh = this._sep() / 2;
    const prog = clamp01(this._rayProg);
    const ex = lerp(EYE.x + EYE.r + 4, px, prog);
    const eyTop = lerp(EYE.y, EYE.y - sh, prog);
    const eyBot = lerp(EYE.y, EYE.y + sh, prog);

    // Translucent sight wedge between the two sight rays
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(EYE.x + EYE.r * 0.7, EYE.y);
    ctx.lineTo(ex, eyTop);
    ctx.lineTo(ex, eyBot);
    ctx.closePath();
    ctx.fillStyle = alpha(c.accent, T.day ? 0.14 : 0.2);
    ctx.fill();

    // Two crisp sight rays
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    for (const ty of [eyTop, eyBot]) {
      const ang = Math.atan2(ty - EYE.y, ex - EYE.x);
      ctx.beginPath();
      ctx.moveTo(EYE.x + Math.cos(ang) * (EYE.r + 2), EYE.y + Math.sin(ang) * (EYE.r + 2));
      ctx.lineTo(ex, ty);
      ctx.stroke();
    }

    // Angle arc at eye (minimum 3.5 deg visual sweep so narrow 50 cm angle still reads)
    const vis = Math.max(Math.atan2(sh, Math.max(20, px - EYE.x)), (3.5 * Math.PI) / 180);
    const arcR = EYE.r + 16;
    const arcPath = (g) => {
      g.beginPath();
      g.arc(EYE.x, EYE.y, arcR, -vis, vis);
    };
    if (this.stage >= 2 || this._isDetourCloser()) {
      softGlow(ctx, arcPath, c.accent, 3.5);
    }
    arcPath(ctx);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3.6;
    ctx.stroke();
    ctx.restore();
  }

  _drawPageAndDots(ctx, c, T) {
    const px = this._pageX();
    const x0 = px - PAGE_W / 2;
    const y0 = BENCH_Y - 12 - PAGE_H;
    const sh = this._sep() / 2;
    const out = this._out();
    const inNear = this._distShown < NEAR_CM - 0.1;

    // Sliding brass carrier block on rail
    drawShadow(ctx, c, px, BENCH_Y + 3, PAGE_W * 0.78, 5, 0.5);
    quillBody(ctx, x0 - 6, BENCH_Y - 22, PAGE_W + 12, 16, 5, T.brass, { lw: 2 });

    // Upright paper sheet (4-layer Quill card)
    const paper = T.day ? lighten(c.bgSurface, 0.55) : lighten(c.bgSurface, 0.74);
    quillBody(ctx, x0, y0, PAGE_W, PAGE_H, 7, paper, {
      shade: 0.1,
      hi: 0.55,
      rim: 0.35,
      lw: 2.2,
    });

    // Subtle gap bracket beside the dots
    const dotInk = darken(T.darkMetal, 0.35);
    const brX = px + 20;
    ctx.save();
    ctx.strokeStyle = alpha(dotInk, 0.65);
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(brX, EYE.y - sh);
    ctx.lineTo(brX, EYE.y + sh);
    ctx.moveTo(brX - 5, EYE.y - sh);
    ctx.lineTo(brX + 4, EYE.y - sh);
    ctx.moveTo(brX - 5, EYE.y + sh);
    ctx.lineTo(brX + 4, EYE.y + sh);
    ctx.stroke();

    // Two VERTICAL dots when SPLIT; ONE VERTICAL rounded pill when FUSED (never horizontal!)
    if (out.state === 'split') {
      if (inNear) {
        // Soft focus-blur aura when inside 25 cm near point
        for (const dy of [-sh, sh]) {
          ctx.beginPath();
          ctx.arc(px, EYE.y + dy, 15, 0, Math.PI * 2);
          ctx.fillStyle = alpha(T.warn, 0.28);
          ctx.fill();
        }
      }
      ctx.fillStyle = dotInk;
      for (const dy of [-sh, sh]) {
        ctx.beginPath();
        ctx.arc(px, EYE.y + dy, 8.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // VERTICAL rounded pill fusing the two vertical dots!
      const pillW = 17;
      const pillH = Math.max(26, this._sep() + 14);
      ctx.save();
      ctx.shadowColor = alpha(dotInk, 0.45);
      ctx.shadowBlur = 7;
      rr(ctx, px - pillW / 2, EYE.y - pillH / 2, pillW, pillH, pillW / 2);
      ctx.fillStyle = dotInk;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Clean dotted projection line from page dots toward Eye View disc on top-right
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.48);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + PAGE_W / 2 + 4, y0 + 20);
    ctx.lineTo(VIEW.x - VIEW.r * 0.7, VIEW.y + VIEW.r * 0.72);
    ctx.stroke();
    ctx.restore();

    // Gap tag positioned cleanly without colliding with page or top cards
    const gapTxt = `${this._gapShown.toFixed(2)} mm`;
    const tagRight = px < 460;
    const gx = tagRight ? px + PAGE_W / 2 + 16 : px - PAGE_W / 2 - 16;
    const gy = EYE.y;
    pill(ctx, c, gapTxt, gx, gy, {
      align: tagRight ? 'left' : 'right',
      size: 28,
      bg: c.bgSurface,
      ink: c.label,
    });
  }

  _drawReadoutCard(ctx, c, T) {
    const out = this._out();
    const isSplit = out.state === 'split';
    const blind = this._isSetupHost() && !this._probeActive;

    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, 1, { accent: c.accent });

    // Top line: Distance & angle at eye (0.1' precision — NEVER Math.round stuck at 1'!)
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = font(c, 700, 28, true);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(`At ${this._distShown.toFixed(this._distShown % 1 ? 1 : 0)} cm`, CARD.x + 14, CARD.y + 8);

    // Big exact 0.1' angle readout
    ctx.font = font(c, 800, 32, true);
    ctx.fillStyle = c.label;
    ctx.fillText(`${out.angleArcMin.toFixed(1)}'`, CARD.x + 14, CARD.y + 42);

    // Verdict pill beside angle
    const vBg = isSplit ? c.good : c.bad;
    pill(ctx, c, isSplit ? 'SPLIT' : 'FUSED', CARD.x + CARD.w - 14, CARD.y + 56, {
      align: 'right',
      size: 28,
      bg: vBg,
      ink: inkOn(c, vBg),
    });

    // Bottom line: in blind setup show neutral dot-gap reminder (ZERO minGap scaling spoiler!);
    // in lesson beats show smallest splittable gap at this distance.
    ctx.font = font(c, 700, 28, true);
    ctx.fillStyle = c.labelMuted;
    const footTxt = blind
      ? `Gap: ${this._gapShown.toFixed(2)} mm`
      : `Min gap: ${out.minGapMm.toFixed(2)} mm`;
    ctx.fillText(footTxt, CARD.x + 14, CARD.y + 82);
    ctx.restore();
  }

  _drawEyeViewDisc(ctx, c, T) {
    const out = this._out();
    const inNear = this._distShown < NEAR_CM - 0.1;
    const vx = VIEW.x;
    const vy = VIEW.y;
    const vr = VIEW.r;
    const bezel = 8;

    // Outer dark-metal ring
    drawShadow(ctx, c, vx, vy + vr + bezel + 3, vr * 0.78, 5, 0.55);
    quillDisc(ctx, vx, vy, vr + bezel, T.darkMetal, { shade: 0.22, rim: 0.45, lw: 2.4 });

    // Bright retinal / eye-view field interior
    const fieldBg = T.day ? lighten(c.bgSurface, 0.58) : lighten(c.bgSurface, 0.78);
    ctx.save();
    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    ctx.fillStyle = fieldBg;
    ctx.fill();
    ctx.clip();

    // Scale visual apparent separation proportional to visual angle!
    const ang = out.angleArcMin;
    const dotInk = darken(T.darkMetal, 0.35);
    const visHalf = clamp(ang * 9, 6, vr * 0.54);

    if (inNear) {
      // Soft near-point blur halo around vertical dots inside 25 cm
      for (const dy of [-visHalf, visHalf]) {
        const g = ctx.createRadialGradient(vx, vy + dy, 2, vx, vy + dy, 20);
        g.addColorStop(0, alpha(dotInk, 0.62));
        g.addColorStop(0.5, alpha(T.warn, 0.34));
        g.addColorStop(1, alpha(T.warn, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(vx, vy + dy, 20, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (out.state === 'split') {
      // Two crisp vertical dots
      ctx.fillStyle = dotInk;
      for (const dy of [-visHalf, visHalf]) {
        ctx.beginPath();
        ctx.arc(vx, vy + dy, 8.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // VERTICAL fused pill (NEVER horizontal!)
      const pW = 17;
      const pH = clamp(visHalf * 2 + 15, 24, 38);
      ctx.save();
      ctx.shadowColor = alpha(dotInk, 0.45);
      ctx.shadowBlur = 7;
      rr(ctx, vx - pW / 2, vy - pH / 2, pW, pH, pW / 2);
      ctx.fillStyle = dotInk;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // Crisp rim
    ctx.beginPath();
    ctx.arc(vx, vy, vr, 0, Math.PI * 2);
    ctx.strokeStyle = darken(T.darkMetal, 0.48);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Caption pill cleanly to the left of disc (zero overlap with CARD or sliding page!)
    const capTxt = inNear ? 'Blurs (< 25 cm)' : 'Eye view';
    const capBg = inNear ? T.warn : c.bgSurface;
    pill(ctx, c, capTxt, vx - vr - bezel - 12, vy, {
      align: 'right',
      size: 28,
      bg: capBg,
      ink: inkOn(c, capBg),
    });
  }

  _drawBottomTags(ctx, c, T) {
    // Non-overlapping bottom bench pills (strictly below 25/50/100 cm tick labels at y = 280..308)
    const nearX = this._pageX(NEAR_CM);
    const showNear = this.stage >= 2 || this._distShown < NEAR_CM - 0.1 || this._isDetourCloser();
    if (showNear) {
      const box = pill(ctx, c, 'Near point: 25 cm', 18, 330, {
        align: 'left',
        size: 28,
        bg: T.warn,
        ink: inkOn(c, T.warn),
      });
      leader(ctx, Math.min(nearX, box.x0 + box.w - 14), box.y0, nearX, BENCH_Y + 36, alpha(T.warn, 0.85), 2.2);
      pill(ctx, c, 'Closer blurs', 662, 330, {
        align: 'right',
        size: 28,
        bg: c.bgSurface,
        ink: c.label,
      });
    } else {
      pill(ctx, c, 'Drag page or slider', 340, 330, {
        align: 'center',
        size: 28,
        bg: c.bgSurface,
        ink: c.label,
      });
    }
  }
}
