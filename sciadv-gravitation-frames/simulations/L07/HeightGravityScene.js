// HeightGravityScene.js - L07 Gravity Above Earth's Surface:
//   - s01 predict setup (setupMode: 'predict_800', locked, blank '?' gauge, zero 7.74 leak)
//   - s02 explain (BEAT_MAPS[5]: 3 beats + 2 inline spoiler-free asks = 5 distinct visual stages):
//       0 (S_B0):   probe climbs 0 -> 800 km (1.2 s), g dial sweeps 9.80 -> 7.74 m/s²
//       1 (S_ASK1): probe holds at 800 km (7.74 m/s²), pulsing halo on centre dot + tower top,
//                   badge 'Check: measure from where?' (no brackets yet)
//       2 (S_B1):   Fig 3.1 brackets fade in (0.6 s): R = 6400 km & h = 800 km left, R + h = 7200 km right
//       3 (S_ASK2): brackets stay, dashed upward marker + 'Check: g at h = 6400 km (2R) = ?' (holds 7.74)
//       4 (S_B2):   scales to 1:1 one_radius_up (r = 88, tower = 88 px, 800 km tick), probe climbs
//                   800 -> 6400 km (1.2 s), g dial sweeps 7.74 -> 2.45 m/s²
// Uses FramesSpace + FramesArrows, theme tokens ONLY, CONTINUOUS = false, D06 strict m/s².
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, darken, inkOn, font, rr, clamp, clamp01, lerp, inOutSine,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  EARTH_R_KM, gravityAtHeight,
  drawSpaceBackdrop, drawEarthGlobe, drawGravityProbe, drawGDial,
} from '../shared/FramesSpace.js';
import { drawBadgePill } from '../shared/FramesArrows.js';

const W = 680;
const H = 440;
const TAU = Math.PI * 2;
const FOCUS_PULSE_S = 0.7;

const S_B0 = 0;
const S_ASK1 = 1;
const S_B1 = 2;
const S_ASK2 = 3;
const S_B2 = 4;
const S_SETUP = 99;

const MAP_SETUP = [[{ idx: S_SETUP, dwellMs: null }]];
const MAP3 = [
  [{ idx: S_B0, dwellMs: null }],
  [{ idx: S_B1, dwellMs: null }],
  [{ idx: S_B2, dwellMs: null }],
];
const MAP5 = [
  [{ idx: S_B0, dwellMs: null }],
  [{ idx: S_ASK1, dwellMs: null }],
  [{ idx: S_B1, dwellMs: null }],
  [{ idx: S_ASK2, dwellMs: null }],
  [{ idx: S_B2, dwellMs: null }],
];

// Geometry for the two scales (zoom = 0: 800 km closeup; zoom = 1: 1:1 one_radius_up)
const EX = 218;
const ZOOM0 = { ey: 368, er: 122, towerH: 122, maxH: 800 };    // surface y=246, top y=124 (beacon top y=95)
const ZOOM1 = { ey: 294, er: 88,  towerH: 88,  maxH: 6400 };   // surface y=206, top y=118 (1:1 R)
const DIAL_X = 566;
const DIAL_Y = 148;
const DIAL_R = 88;
const NOTE_Y = 416;
const FRAME = { x: 8, y: 6, w: W - 16, h: H - 12 };

const FOCUS_IDS = [
  'probe',
  'g-dial',
  'ground-tag',
  'centre-dot',
  'brackets',
  'tower',
];

export class HeightGravityScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'none';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP5;
  static BEAT_MAPS = {
    0: MAP_SETUP,
    1: MAP_SETUP,
    3: MAP3,
    5: MAP5,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static FOCUS_IDS = FOCUS_IDS;
  static ARIA_LABEL =
    'Deep-space view of Earth with a vertical tower and gravity probe. Move the probe from Earth surface up to 800 km or 6400 km and watch acceleration due to gravity g drop from 9.80 to 7.74 to 2.45 metres per second squared.';

  static CONTROLS = [
    {
      type: 'slider',
      id: 'height',
      label: 'Height (km)',
      min: 0,
      max: 6400,
      step: 200,
      value: 800,
      suffix: ' km',
    },
  ];

  static WORLDS = {
    surface:       { label: { en: 'At surface' },    params: { h: 0 } },
    tower_800:     { label: { en: '800 km tower' },  params: { h: 800 } },
    one_radius_up: { label: { en: '6400 km up' },    params: { h: 6400 } },
  };

  constructor(container, config) {
    super(container, config);
    this._h = 800;
    this._zoom = 0;          // 0 = tower_800 closeup, 1 = one_radius_up 1:1 scale
    this._scaleMode = 'tower800';
    this._brAlpha = 0;
    this._anim = null;
    this._pulseT = FOCUS_PULSE_S;
    this._drag = false;
    this._celebratedDrag = false;
    this._narrFocus = { narrated: false, on: new Set(), held: new Set(), since: 0 };
  }

  get setupMode() {
    const sm = this.config?.setupMode || this.config?.config?.setupMode || this.host?._data?.simulation?.setupMode;
    if (sm) return sm;
    try {
      const sim = this.container?.getRootNode?.()?.host?._data?.simulation;
      return sim?.setupMode ?? sim?.config?.setupMode ?? null;
    } catch {
      return null;
    }
  }

  get isSetup() {
    return this.setupMode === 'predict_800'
      || this.hostRole === 'setup'
      || this.config?.role === 'setup'
      || this.config?.config?.role === 'setup'
      || this.stage === S_SETUP
      || this.beatCount === 0
      || this.beatCount >= Number.MAX_SAFE_INTEGER;
  }

  narrationFocus(f) {
    this._narrFocus = {
      narrated: !!f?.narrated,
      on: new Set(f?.on || []),
      held: new Set(f?.held || []),
      since: this.clock,
    };
    this.animateFor?.(800);
  }

  _isFocused(id) {
    return this._narrFocus.narrated && this._narrFocus.on.has(id);
  }

  _geom() {
    const z = clamp01(this._zoom);
    const ey = lerp(ZOOM0.ey, ZOOM1.ey, z);
    const er = lerp(ZOOM0.er, ZOOM1.er, z);
    const towerH = lerp(ZOOM0.towerH, ZOOM1.towerH, z);
    const surfY = ey - er;
    const topY = surfY - towerH;
    const maxH = z >= 0.5 ? ZOOM1.maxH : ZOOM0.maxH;
    const frac = clamp01(this._h / Math.max(1, maxH));
    // Smooth probe y across scale transitions using exact interpolation
    const y0 = ZOOM0.ey - ZOOM0.er - clamp01(this._h / ZOOM0.maxH) * ZOOM0.towerH;
    const y1 = ZOOM1.ey - ZOOM1.er - clamp01(this._h / ZOOM1.maxH) * ZOOM1.towerH;
    const probeY = lerp(y0, y1, z);
    return { ey, er, towerH, surfY, topY, maxH, frac, probeY };
  }

  enter(stage) {
    this._anim = null;
    this._drag = false;
    this._pulseT = FOCUS_PULSE_S;
    const still = reducedMotion();

    if (this.isSetup) {
      this._h = 800;
      this._zoom = 0;
      this._scaleMode = 'tower800';
      this._brAlpha = 0;
      return;
    }

    if (stage === S_B0) {
      this._scaleMode = 'tower800';
      this._zoom = 0;
      this._brAlpha = 0;
      if (still) {
        this._h = 800;
      } else {
        this._h = 0;
        const d = dur(1.2);
        this._anim = { kind: 'climb', t: 0, dur: d, h0: 0, h1: 800, z0: 0, z1: 0, br0: 0, br1: 0 };
        this.animateFor?.(Math.round((d + 0.35) * 1000));
      }
      return;
    }

    if (stage === S_ASK1) {
      this._scaleMode = 'tower800';
      this._zoom = 0;
      this._h = 800;
      this._brAlpha = 0;
      this._pulseT = still ? FOCUS_PULSE_S : 0;
      if (!still) this.animateFor?.(900);
      return;
    }

    if (stage === S_B1) {
      this._scaleMode = 'tower800';
      this._zoom = 0;
      this._h = 800;
      if (still) {
        this._brAlpha = 1;
      } else {
        this._brAlpha = 0;
        const d = dur(0.6);
        this._anim = { kind: 'brackets', t: 0, dur: d, h0: 800, h1: 800, z0: 0, z1: 0, br0: 0, br1: 1 };
        this.animateFor?.(Math.round((d + 0.3) * 1000));
      }
      return;
    }

    if (stage === S_ASK2) {
      this._scaleMode = 'tower800';
      this._zoom = 0;
      this._h = 800;
      this._brAlpha = 1;
      this._pulseT = still ? FOCUS_PULSE_S : 0;
      if (!still) this.animateFor?.(900);
      return;
    }

    // S_B2: scale to one_radius_up + climb 800 -> 6400 km
    this._scaleMode = 'full';
    this._brAlpha = 1;
    if (still) {
      this._zoom = 1;
      this._h = 6400;
    } else {
      const d = dur(1.2);
      this._zoom = 0;
      this._h = 800;
      this._anim = { kind: 'climb_full', t: 0, dur: d, h0: 800, h1: 6400, z0: 0, z1: 1, br0: 1, br1: 1 };
      this.animateFor?.(Math.round((d + 0.35) * 1000));
    }
  }

  _startMove(targetH, targetZoom, runSec = 0.85) {
    const h1 = clamp(Math.round(targetH), 0, 6400);
    const z1 = clamp01(targetZoom);
    if (reducedMotion()) {
      this._anim = null;
      this._h = h1;
      this._zoom = z1;
      return;
    }
    const d = dur(runSec);
    this._anim = {
      kind: 'world',
      t: 0,
      dur: d,
      h0: this._h,
      h1,
      z0: this._zoom,
      z1,
      br0: this._brAlpha,
      br1: this._brAlpha,
    };
    this.animateFor?.(Math.round((d + 0.3) * 1000));
  }

  applyWorldParams(rest, worldId) {
    if (this.isSetup) return;
    if (!rest && !worldId) return;
    if (worldId === 'surface' || rest?.h === 0) {
      this._scaleMode = 'tower800';
      this._startMove(0, 0, 0.7);
    } else if (worldId === 'tower_800' || rest?.h === 800) {
      this._scaleMode = 'tower800';
      this._startMove(800, 0, 0.85);
    } else if (worldId === 'one_radius_up' || rest?.h === 6400) {
      this._scaleMode = 'full';
      this._startMove(6400, 1, 1.0);
    } else if (Number.isFinite(rest?.h)) {
      const targetH = clamp(rest.h, 0, 6400);
      const z1 = targetH > 800 ? 1 : 0;
      this._scaleMode = z1 > 0.5 ? 'full' : 'tower800';
      this._startMove(targetH, z1, 0.8);
    }
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      ...super.worldValues(),
      h: Math.round(this._h),
    };
  }

  isControlHidden() {
    return this.isSetup;
  }

  getControlValue(id) {
    if (id === 'height') return Math.round(this._h / 200) * 200;
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (this.isSetup || !this._guard(id)) return;
    if (id === 'height') {
      const next = clamp(Math.round(Number(v) / 200) * 200, 0, 6400);
      if (!Number.isFinite(next)) return;
      this._anim = null;
      this._h = next;
      if (next > 800) {
        this._scaleMode = 'full';
        if (this._zoom < 0.99) this._startMove(next, 1, 0.45);
      } else if (this._scaleMode === 'tower800') {
        this._zoom = 0;
      }
      this.animateFor?.(400);
      this.requestUiUpdate?.();
    }
  }

  pointerDown(p) {
    if (this.isSetup) return;
    const g = this._geom();
    const onProbe = Math.hypot(p.x - EX, p.y - g.probeY) <= 30;
    const onTower = Math.abs(p.x - EX) <= 34 && p.y >= g.topY - 22 && p.y <= g.surfY + 18;
    if (!onProbe && !onTower) return;
    this._drag = true;
    this._anim = null;
    this._setHeightFromY(p.y, g);
    this.animateFor?.(450);
  }

  pointerMove(p) {
    if (!this._drag || this.isSetup) return false;
    const g = this._geom();
    this._setHeightFromY(p.y, g);
    this.animateFor?.(450);
    return true;
  }

  pointerUp() {
    if (!this._drag) return;
    this._drag = false;
    if (this.stage === S_B2 && !this._celebratedDrag && (this._h === 800 || this._h === 6400)) {
      this._celebratedDrag = true;
      const g = this._geom();
      this.celebrate(EX, g.probeY - 12, 18);
    }
  }

  _setHeightFromY(py, g) {
    const frac = clamp01((g.surfY - py) / Math.max(1, g.towerH));
    const maxH = this._zoom >= 0.5 ? ZOOM1.maxH : ZOOM0.maxH;
    const step = maxH > 800 ? 200 : 50;
    this._h = clamp(Math.round((frac * maxH) / step) * step, 0, maxH);
  }

  update(d) {
    if (this._anim) {
      const an = this._anim;
      an.t = Math.min(an.dur, an.t + d);
      const u = inOutSine(clamp01(an.t / Math.max(0.01, an.dur)));
      this._h = lerp(an.h0, an.h1, u);
      this._zoom = lerp(an.z0, an.z1, u);
      this._brAlpha = lerp(an.br0, an.br1, u);
      if (an.t >= an.dur) {
        this._h = an.h1;
        this._zoom = an.z1;
        this._brAlpha = an.br1;
        this._anim = null;
        this.requestUiUpdate?.();
      }
    } else if (this._pulseT < FOCUS_PULSE_S) {
      this._pulseT = Math.min(FOCUS_PULSE_S, this._pulseT + d);
      if (this._pulseT >= FOCUS_PULSE_S) this.requestUiUpdate?.();
    }
  }

  busy() {
    if (this._anim || this._drag) return true;
    if (this._pulseT < FOCUS_PULSE_S) return true;
    if (this._narrFocus.narrated && (this.clock - this._narrFocus.since) < FOCUS_PULSE_S) return true;
    return false;
  }

  _drawFocusRing(ctx, c, x, y, w, h, r = 14) {
    const u = clamp01((this.clock - this._narrFocus.since) / FOCUS_PULSE_S);
    const ind = indicate(u, 0.08);
    const pad = 4 + ind.k * 4;
    ctx.save();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = alpha(c.accent, 0.36 + 0.3 * ind.k);
    ctx.lineWidth = 4;
    ctx.stroke();
    rr(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, r + 4);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  _drawNoteBar(ctx, c, text) {
    const barW = 636;
    const barH = 34;
    const x0 = (W - barW) / 2;
    const y0 = NOTE_Y - barH / 2;
    ctx.save();
    rr(ctx, x0, y0, barW, barH, 10);
    ctx.fillStyle = alpha(c.raised, 0.9);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = inkOn(c, c.raised);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, W / 2, NOTE_Y + 1);
    ctx.restore();
  }

  _drawBlankDial(ctx, c) {
    const x = DIAL_X;
    const y = DIAL_Y;
    const r = DIAL_R;
    const rimCol = c.s7;
    const face = c.raised;
    ctx.save();
    // Lip + rim + face matching drawGDial silhouette
    ctx.beginPath(); ctx.arc(x, y + 5, r, 0, TAU);
    ctx.fillStyle = darken(rimCol, 0.42); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = rimCol; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r * 0.88, 0, TAU);
    ctx.fillStyle = face; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    ctx.strokeStyle = darken(rimCol, 0.38); ctx.lineWidth = 2.5; ctx.stroke();

    // Dashed '?' box inside dial face (ZERO needle, ZERO numeric leak)
    ctx.setLineDash([6, 5]);
    rr(ctx, x - 34, y - 34, 68, 44, 10);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = font(c, 800, 34, true);
    ctx.fillStyle = inkOn(c, face);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', x, y - 11);

    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = inkOn(c, face);
    ctx.fillText('m/s\u00b2', x, y + 32);

    // Dashed digital readout slot below dial
    const dw = 152;
    const dh = 40;
    const dy = y + r + 14;
    rr(ctx, x - dw / 2, dy + 3, dw, dh, 10);
    ctx.fillStyle = darken(rimCol, 0.44); ctx.fill();
    rr(ctx, x - dw / 2, dy, dw, dh, 10);
    ctx.fillStyle = c.raised; ctx.fill();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = inkOn(c, c.raised);
    ctx.fillText('?  m/s\u00b2', x, dy + dh / 2 + 1);
    ctx.restore();
  }

  _drawBracket(ctx, c, x, y0, y1, col) {
    if (Math.abs(y1 - y0) < 6) return;
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
    ctx.stroke();
    ctx.setLineDash([]);
    // End caps
    ctx.beginPath();
    ctx.moveTo(x - 7, y0); ctx.lineTo(x + 7, y0);
    ctx.moveTo(x - 7, y1); ctx.lineTo(x + 7, y1);
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx, c) {
    const setup = this.isSetup;
    const g = this._geom();
    const h = setup ? 800 : this._h;
    const gVal = gravityAtHeight(h);
    const pulseK = this._pulseT < FOCUS_PULSE_S ? indicate(this._pulseT / FOCUS_PULSE_S, 0.14).k : 0;

    // 1. Deep-space starfield backdrop (wins in both light and dark themes)
    drawSpaceBackdrop(ctx, c, { x: 0, y: 0, w: W, h: H, stars: 56, seed: 71 });

    // 2. Earth globe + vertical tower (clipped above bottom note bar so Earth stays clean)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, NOTE_Y - 20);
    ctx.clip();
    drawEarthGlobe(ctx, c, { cx: EX, cy: g.ey, r: g.er, towerH: g.towerH });

    // 800 km reference tick on tower in one_radius_up scale
    if (this._zoom > 0.55) {
      const y800 = g.surfY - (800 / ZOOM1.maxH) * g.towerH;
      ctx.strokeStyle = c.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(EX - 10, y800);
      ctx.lineTo(EX + 10, y800);
      ctx.stroke();
    }

    // Earth centre dot (clearly visible inside canvas!)
    ctx.beginPath();
    ctx.arc(EX, g.ey, 6.5, 0, TAU);
    ctx.fillStyle = c.gold;
    ctx.fill();
    ctx.strokeStyle = darken(c.gold, 0.45);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Ask 1 pulsing focus halos on BOTH Earth's centre dot and tower top
    if (!setup && this.stage === S_ASK1) {
      const rHalo = 16 + pulseK * 7;
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(EX, g.ey, rHalo, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(EX, g.topY, rHalo + 4, 0, TAU); ctx.stroke();
    }

    // Ask 2 dashed upward marker above probe antenna, cleanly below top Ask banner (no 2.45 leak!)
    if (!setup && this.stage === S_ASK2) {
      const startY = g.topY - 34;
      const tipY = g.topY - 54 - pulseK * 3;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(EX, startY);
      ctx.lineTo(EX, tipY + 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Small upward chevron
      ctx.beginPath();
      ctx.moveTo(EX - 8, tipY + 9);
      ctx.lineTo(EX, tipY);
      ctx.lineTo(EX + 8, tipY + 9);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Focus ring on tower / centre-dot
    if (!setup && this._isFocused('tower')) {
      this._drawFocusRing(ctx, c, EX - 18, g.topY - 8, 36, g.towerH + 16, 12);
    }
    if (!setup && this._isFocused('centre-dot')) {
      this._drawFocusRing(ctx, c, EX - 18, g.ey - 18, 36, 36, 18);
    }

    // 3. Fig 3.1 brackets (S_B1, S_ASK2, S_B2 only — NEVER on setup, S_B0, or S_ASK1!)
    if (!setup && this._brAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = this._brAlpha;
      const bxL = EX - 32;
      const bxR = EX + 30;
      const showH = h > 20;

      // Left brackets: R = 6400 km (centre -> surface) and h (surface -> probe)
      this._drawBracket(ctx, c, bxL, g.surfY, g.ey, c.gold);
      const rMidY = (g.surfY + g.ey) / 2;
      drawBadgePill(ctx, c, 'R = 6400 km', 94, rMidY, {
        bg: c.raised, size: 26, frame: FRAME,
      });

      if (showH) {
        this._drawBracket(ctx, c, bxL, g.probeY, g.surfY, c.s7);
        const hMidY = clamp((g.probeY + g.surfY) / 2, 74, rMidY - 44);
        drawBadgePill(ctx, c, `h = ${Math.round(h)} km`, 94, hMidY, {
          bg: c.s7, size: 26, frame: FRAME,
        });

        // Right bracket: R + h (centre -> probe)
        this._drawBracket(ctx, c, bxR, g.probeY, g.ey, c.accent);
        const totLabel = Math.abs(h - 6400) < 10
          ? 'R + h = 2R'
          : `R + h = ${Math.round(EARTH_R_KM + h)} km`;
        const totMidY = clamp((g.probeY + g.ey) / 2, 92, 260);
        drawBadgePill(ctx, c, totLabel, 358, totMidY, {
          bg: c.accent, size: 26, frame: FRAME,
        });
      }
      ctx.restore();

      if (this._isFocused('brackets')) {
        this._drawFocusRing(ctx, c, bxL - 10, g.probeY - 8, (bxR - bxL) + 20, (g.ey - g.probeY) + 16, 12);
      }
    }

    // 4. Gravity probe on tower + height pill when brackets are off
    drawGravityProbe(ctx, c, { x: EX, y: g.probeY, r: 14 });
    if (setup) {
      drawBadgePill(ctx, c, '800 km', 112, g.probeY, { bg: c.s7, size: 26, frame: FRAME });
    } else if (this._brAlpha < 0.25) {
      drawBadgePill(ctx, c, `h = ${Math.round(h)} km`, 104, clamp(g.probeY, 72, 236), {
        bg: c.s7, size: 26, frame: FRAME,
      });
    }
    if (!setup && this._isFocused('probe')) {
      this._drawFocusRing(ctx, c, EX - 24, g.probeY - 30, 48, 52, 16);
    }

    // 5. g dial gauge (blank '?' on setup; live drawGDial on s02)
    if (setup) {
      this._drawBlankDial(ctx, c);
    } else {
      const dial = drawGDial(ctx, c, {
        x: DIAL_X,
        y: DIAL_Y,
        r: DIAL_R,
        gValue: gVal,
        max: 12,
        size: 19,
        tone: 7,
        digital: `${gVal.toFixed(2)} m/s\u00b2`,
      });
      if (this._isFocused('g-dial') && dial?.box) {
        this._drawFocusRing(ctx, c, dial.box.x0 - 6, dial.box.y0 - 6, dial.box.w + 12, dial.box.h + 12, 16);
      }
    }

    // 6. Ground reference tag (clear of dial, Earth, and all brackets!)
    const groundTxt = setup ? 'Surface: 9.8 m/s\u00b2' : 'Surface: 9.80 m/s\u00b2';
    const gtBox = drawBadgePill(ctx, c, groundTxt, 550, 356, {
      bg: c.raised,
      size: 26,
      frame: FRAME,
    });
    if (!setup && this._isFocused('ground-tag') && gtBox) {
      this._drawFocusRing(ctx, c, gtBox.x0 - 4, gtBox.y0 - 4, gtBox.w + 8, gtBox.h + 8, 14);
    }

    // 7. Spoiler-free Ask prompt banners at top (host steps 1 and 3)
    if (!setup && this.stage === S_ASK1) {
      drawBadgePill(ctx, c, 'Check: measure from where?', W / 2, 26, {
        bg: c.accent, size: 26, frame: FRAME,
      });
    } else if (!setup && this.stage === S_ASK2) {
      drawBadgePill(ctx, c, 'Check: g at h = 6400 km (2R) = ?', W / 2, 26, {
        bg: c.accent, size: 26, frame: FRAME,
      });
    }

    // 8. Bottom schematic note bar (>= 26 design px)
    this._drawNoteBar(ctx, c, 'Tower schematic; g readings exact');
  }

  testState() {
    const setup = this.isSetup;
    const h = setup ? 800 : Math.round(this._h);
    const gVal = gravityAtHeight(h);
    return {
      stage: this.stage,
      setup,
      setupMode: this.setupMode,
      hKm: h,
      gReading: setup ? '?' : `${gVal.toFixed(2)} m/s\u00b2`,
      brackets: !setup && this._brAlpha > 0.5,
      zoom: +this._zoom.toFixed(2),
      focusIds: FOCUS_IDS,
    };
  }
}
