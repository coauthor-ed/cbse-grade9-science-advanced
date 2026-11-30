// DepthGravityScene.js - L07 Gravity Inside a Uniform-Density Earth (4 decoupled setupModes):
//   1. explain_depth (s03, 3 beats):
//        Beat 0: surface d = 0 km (9.80 m/s², 0.5 s pop-in)
//        Beat 1: 1.4 s descent 0 -> 3200 km (4.90 m/s²), dimmed outer shell + symmetric arrows
//                + 'Outer shell cancels' + Fig 3.2 brackets (R, d, R - d)
//        Beat 2: 1.3 s descent 3200 -> 6400 km (0.00 m/s²), inner sphere collapses to 0,
//                symmetric cancelling arrows ring Earth's centre
//   2. mine_centre (q01 setup + whatIf world 'centre'):
//        Locked setup: 10 kg rock capsule at Earth's centre (d = 6400 km), blank '?' gauge (no 0 leak)
//        whatIf 'centre': reveals cancelling arrows + 'Outer shell cancels' + g = 0.00 m/s²
//                + 'Mass: 10 kg | Weight: 0 N'
//   3. detour_shell (d01, 2 beats):
//        Beat 0: 1.3 s descent 0 -> 3200 km, outer shell cancels, inner sphere R/2
//        Beat 1: highlights inner sphere + 'Mass: 1/8 | 1/r²: 4× | Net g: 1/2' (0.6 s pulse)
//   4. example_tenth (s05, 3 beats):
//        Beat 0: d = 0 km (9.80 m/s²), pulsing green dashed 'Target: 0.98 m/s²' line on dial (no 5760 leak)
//        Beat 1: 1.5 s descent 0 -> 5760 km, tiny 1/10 R core, dial 9.80 -> 0.98 m/s²,
//                green badge 'd = 5760 km ✓' + celebrate() once
//        Beat 2: keeps 5760 km + slides in 'Inside: d = 5760 km | Outside: h ≈ 13,840 km' (0.6 s)
// Uses FramesSpace + FramesArrows, theme tokens ONLY, CONTINUOUS = false, D06 strict m/s².
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, alpha, darken, lighten, inkOn, font, rr, clamp, clamp01, lerp, inOutSine,
} from 'simulations/base/kit/SimLook.js';
import { indicate } from 'simulations/base/kit/SimFocus.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  EARTH_R_KM, gravityAtDepth,
  drawSpaceBackdrop, drawEarthCutaway, drawGravityProbe, drawGDial,
} from '../shared/FramesSpace.js';
import { drawArrow, drawBadgePill } from '../shared/FramesArrows.js';

const W = 680;
const H = 440;
const TAU = Math.PI * 2;
const FOCUS_PULSE_S = 0.65;
const TARGET_G = 0.98;
const TENTH_DEPTH = 5760;

const S_B0 = 0;
const S_B1 = 1;
const S_B2 = 2;
const S_SETUP = 99;

const MAP_SETUP = [[{ idx: S_SETUP, dwellMs: null }]];
const MAP2 = [
  [{ idx: S_B0, dwellMs: null }],
  [{ idx: S_B1, dwellMs: null }],
];
const MAP3 = [
  [{ idx: S_B0, dwellMs: null }],
  [{ idx: S_B1, dwellMs: null }],
  [{ idx: S_B2, dwellMs: null }],
];

// Clean layout geometry inside 680 x 440 (zero overlaps, >= 26 design px text everywhere)
const CX = 214;
const CY = 200;
const R_PX = 126;
const SURF_Y = CY - R_PX;         // 74
const DIAL_X = 566;
const DIAL_Y = 144;
const DIAL_R = 88;
const NOTE_Y = 416;
const FRAME = { x: 8, y: 6, w: W - 16, h: H - 12 };

const FOCUS_IDS = [
  'probe',
  'outer-shell',
  'inner-sphere',
  'depth-brackets',
  'g-dial',
  'centre-dot',
  'target-line',
  'compare-card',
];

const yOfDepth = (dKm) => SURF_Y + (clamp(dKm, 0, EARTH_R_KM) / EARTH_R_KM) * R_PX;
const depthOfY = (py) => clamp(Math.round((((py - SURF_Y) / R_PX) * EARTH_R_KM) / 10) * 10, 0, EARTH_R_KM);

export class DepthGravityScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'none';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP3;
  static BEAT_MAPS = {
    0: MAP_SETUP,
    1: MAP_SETUP,
    2: MAP2,
    3: MAP3,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static FOCUS_IDS = FOCUS_IDS;
  static ARIA_LABEL =
    'Cutaway view of a uniform-density Earth with a vertical shaft from surface to centre. Lower the gravity probe down the shaft to see the outer shell cancel and acceleration due to gravity g fall linearly from 9.80 to 0.00 metres per second squared at the centre.';

  static CONTROLS = [
    {
      type: 'slider',
      id: 'depth',
      label: 'Depth (km)',
      min: 0,
      max: 6400,
      step: 10,
      value: 0,
      suffix: ' km',
    },
  ];

  static WORLDS = {
    surface:    { label: { en: 'At surface' },  params: { d: 0 } },
    half_depth: { label: { en: 'Half depth' },  params: { d: 3200 } },
    tenth_g:    { label: { en: 'One-tenth g' }, params: { d: 5760 } },
    centre:     { label: { en: 'At centre' },   params: { d: 6400 } },
  };

  constructor(container, config) {
    super(container, config);
    this._d = 0;
    this._anim = null;
    this._popU = 1;
    this._revealU = 0;
    this._compareU = 0;
    this._pulseT = FOCUS_PULSE_S;
    this._mineRevealed = false;
    this._celebratedTenth = false;
    this._drag = false;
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

  get mode() {
    const sm = this.setupMode;
    if (sm === 'mine_centre' || sm === 'detour_shell' || sm === 'example_tenth' || sm === 'explain_depth') {
      return sm;
    }
    if (
      this.hostRole === 'setup'
      || this.config?.role === 'setup'
      || this.config?.config?.role === 'setup'
      || this.stage === S_SETUP
      || this.beatCount === 0
      || this.beatCount >= Number.MAX_SAFE_INTEGER
    ) {
      return 'mine_centre';
    }
    if (this.beatCount === 2) return 'detour_shell';
    return 'explain_depth';
  }

  get isLockedMine() {
    return this.mode === 'mine_centre' && !this._mineRevealed;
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

  enter(stage) {
    this._anim = null;
    this._drag = false;
    this._popU = 1;
    this._compareU = 0;
    this._pulseT = FOCUS_PULSE_S;
    const still = reducedMotion();
    const m = this.mode;

    // 1. mine_centre (q01 setup; unlocked only by whatIf world 'centre')
    if (m === 'mine_centre') {
      this._d = EARTH_R_KM;
      this._mineRevealed = false;
      this._revealU = 0;
      return;
    }

    // 2. detour_shell (d01, 2 beats)
    if (m === 'detour_shell') {
      if (stage === S_B0) {
        if (still) {
          this._d = 3200;
        } else {
          this._d = 0;
          const d = dur(1.3);
          this._anim = { kind: 'descend', t: 0, dur: d, d0: 0, d1: 3200 };
          this.animateFor?.(Math.round((d + 0.35) * 1000));
        }
      } else {
        this._d = 3200;
        this._pulseT = still ? FOCUS_PULSE_S : 0;
        if (!still) this.animateFor?.(900);
      }
      return;
    }

    // 3. example_tenth (s05, 3 distinct beats)
    if (m === 'example_tenth') {
      if (stage === S_B0) {
        this._d = 0;
        this._celebratedTenth = false;
        this._pulseT = still ? FOCUS_PULSE_S : 0;
        if (!still) this.animateFor?.(900);
      } else if (stage === S_B1) {
        if (still) {
          this._d = TENTH_DEPTH;
        } else {
          this._d = 0;
          const d = dur(1.5);
          this._anim = { kind: 'descend_tenth', t: 0, dur: d, d0: 0, d1: TENTH_DEPTH };
          this.animateFor?.(Math.round((d + 0.35) * 1000));
        }
      } else {
        this._d = TENTH_DEPTH;
        if (still) {
          this._compareU = 1;
        } else {
          this._compareU = 0;
          const d = dur(0.6);
          this._anim = { kind: 'compare', t: 0, dur: d };
          this.animateFor?.(Math.round((d + 0.3) * 1000));
        }
      }
      return;
    }

    // 4. explain_depth (s03, 3 beats)
    if (stage === S_B0) {
      this._d = 0;
      if (still) {
        this._popU = 1;
      } else {
        this._popU = 0;
        const d = dur(0.5);
        this._anim = { kind: 'pop', t: 0, dur: d };
        this.animateFor?.(Math.round((d + 0.3) * 1000));
      }
    } else if (stage === S_B1) {
      if (still) {
        this._d = 3200;
      } else {
        this._d = 0;
        const d = dur(1.4);
        this._anim = { kind: 'descend', t: 0, dur: d, d0: 0, d1: 3200 };
        this.animateFor?.(Math.round((d + 0.35) * 1000));
      }
    } else {
      if (still) {
        this._d = EARTH_R_KM;
      } else {
        this._d = 3200;
        const d = dur(1.3);
        this._anim = { kind: 'descend', t: 0, dur: d, d0: 3200, d1: EARTH_R_KM };
        this.animateFor?.(Math.round((d + 0.35) * 1000));
      }
    }
  }

  _startDescent(targetD, runSec = 0.9) {
    const d1 = clamp(Math.round(targetD / 10) * 10, 0, EARTH_R_KM);
    if (reducedMotion()) {
      this._anim = null;
      this._d = d1;
      return;
    }
    const d = dur(runSec);
    this._anim = { kind: 'descend', t: 0, dur: d, d0: this._d, d1 };
    this.animateFor?.(Math.round((d + 0.3) * 1000));
  }

  applyWorldParams(rest, worldId) {
    if (!rest && !worldId) return;
    if (this.mode === 'mine_centre') {
      if (worldId === 'centre' || rest?.d === EARTH_R_KM) {
        this._d = EARTH_R_KM;
        this._mineRevealed = true;
        if (reducedMotion()) {
          this._revealU = 1;
          this._anim = null;
        } else {
          const d = dur(0.7);
          this._revealU = 0;
          this._anim = { kind: 'mine_reveal', t: 0, dur: d };
          this.animateFor?.(Math.round((d + 0.3) * 1000));
        }
        this.requestUiUpdate?.();
      }
      return;
    }

    if (worldId === 'surface' || rest?.d === 0) {
      this._startDescent(0, 0.75);
    } else if (worldId === 'half_depth' || rest?.d === 3200) {
      this._startDescent(3200, 0.9);
    } else if (worldId === 'tenth_g' || rest?.d === TENTH_DEPTH) {
      this._startDescent(TENTH_DEPTH, 1.0);
    } else if (worldId === 'centre' || rest?.d === EARTH_R_KM) {
      this._startDescent(EARTH_R_KM, 0.95);
    } else if (Number.isFinite(rest?.d)) {
      this._startDescent(rest.d, 0.85);
    }
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      ...super.worldValues(),
      d: Math.round(this._d),
    };
  }

  isControlHidden() {
    return this.mode === 'mine_centre';
  }

  getControlValue(id) {
    if (id === 'depth') return Math.round(this._d / 10) * 10;
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (this.mode === 'mine_centre' || !this._guard(id)) return;
    if (id === 'depth') {
      const next = clamp(Math.round(Number(v) / 10) * 10, 0, EARTH_R_KM);
      if (!Number.isFinite(next)) return;
      this._anim = null;
      this._d = next;
      this._checkTenthCelebrate();
      this.animateFor?.(400);
      this.requestUiUpdate?.();
    }
  }

  pointerDown(p) {
    if (this.mode === 'mine_centre') return;
    const py = yOfDepth(this._d);
    const onProbe = Math.hypot(p.x - CX, p.y - py) <= 28;
    const onShaft = Math.abs(p.x - CX) <= 28 && p.y >= SURF_Y - 14 && p.y <= CY + 14;
    if (!onProbe && !onShaft) return;
    this._drag = true;
    this._anim = null;
    this._d = depthOfY(p.y);
    this._checkTenthCelebrate();
    this.animateFor?.(450);
  }

  pointerMove(p) {
    if (!this._drag || this.mode === 'mine_centre') return false;
    this._d = depthOfY(p.y);
    this._checkTenthCelebrate();
    this.animateFor?.(450);
    return true;
  }

  pointerUp() {
    this._drag = false;
  }

  _checkTenthCelebrate() {
    if (this.mode !== 'example_tenth' || this._celebratedTenth) return;
    if (Math.abs(gravityAtDepth(this._d) - TARGET_G) <= 0.011) {
      this._celebratedTenth = true;
      this.celebrate(CX, yOfDepth(this._d), 20);
    }
  }

  update(d) {
    if (this._anim) {
      const an = this._anim;
      an.t = Math.min(an.dur, an.t + d);
      const u = inOutSine(clamp01(an.t / Math.max(0.01, an.dur)));

      if (an.kind === 'pop') {
        this._popU = u;
      } else if (an.kind === 'mine_reveal') {
        this._revealU = u;
      } else if (an.kind === 'compare') {
        this._compareU = u;
      } else if (an.kind === 'descend' || an.kind === 'descend_tenth') {
        this._d = lerp(an.d0, an.d1, u);
      }

      if (an.t >= an.dur) {
        if (an.kind === 'pop') this._popU = 1;
        else if (an.kind === 'mine_reveal') this._revealU = 1;
        else if (an.kind === 'compare') this._compareU = 1;
        else if (an.kind === 'descend') this._d = an.d1;
        else if (an.kind === 'descend_tenth') {
          this._d = an.d1;
          this._checkTenthCelebrate();
        }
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
    const barW = 648;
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
    ctx.beginPath(); ctx.arc(x, y + 5, r, 0, TAU);
    ctx.fillStyle = darken(rimCol, 0.42); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = rimCol; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r * 0.88, 0, TAU);
    ctx.fillStyle = face; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    ctx.strokeStyle = darken(rimCol, 0.38); ctx.lineWidth = 2.5; ctx.stroke();

    ctx.setLineDash([6, 5]);
    rr(ctx, x - 34, y - 34, 68, 44, 10);
    ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = font(c, 800, 34, true);
    ctx.fillStyle = inkOn(c, face);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', x, y - 11);

    ctx.font = font(c, 700, 26, false);
    ctx.fillStyle = inkOn(c, face);
    ctx.fillText('m/s\u00b2', x, y + 32);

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

  _drawRockCapsule(ctx, c, x, y) {
    const col = mix(c.s8, c.waste, 0.35);
    ctx.save();
    // Chunky rounded 10 kg rock capsule
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, 16, 0, TAU); ctx.clip();
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, TAU);
    ctx.arc(x - 4, y - 4, 15, 0, TAU, true);
    ctx.fillStyle = darken(col, 0.3);
    ctx.fill('evenodd');
    ctx.restore();
    ctx.beginPath();
    ctx.arc(x - 5, y - 5, 4, 0, TAU);
    ctx.fillStyle = alpha(lighten(col, 0.5), 0.8);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, TAU);
    ctx.strokeStyle = darken(col, 0.45);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
    drawBadgePill(ctx, c, '10 kg', x + 54, y - 28, { bg: c.gold, size: 26, frame: FRAME });
  }

  _drawCancellingArrows(ctx, c, d, grow = 1) {
    if (d <= 20 || grow <= 0.02) return;
    const a = clamp01(grow);
    // Smooth cross-fade between outer-shell pairs (mid depth) and 6-way centre ring (near centre)
    const centreFade = clamp01((d - 5400) / 800);
    const shellFade = clamp01(d / 600) * (1 - centreFade);

    if (shellFade > 0.02) {
      const dFrac = d / EARTH_R_KM;
      const rIn = R_PX * (1 - dFrac);
      const midR = clamp((rIn + R_PX) / 2, rIn + 14, R_PX - 14);
      const arrowLen = clamp((R_PX - rIn) * 0.42, 22, 36);
      const dirs = [Math.PI, 0, Math.PI * 0.72, Math.PI * 0.28];
      for (const ang of dirs) {
        const mx = CX + Math.cos(ang) * midR;
        const my = CY + Math.sin(ang) * midR;
        drawArrow(ctx, c, {
          x: mx - Math.cos(ang) * (arrowLen * 0.45),
          y: my - Math.sin(ang) * (arrowLen * 0.45),
          angle: ang,
          length: arrowLen,
          kind: 'gravity',
          width: 8,
          dot: false,
          grow: a * shellFade,
          alpha: 0.8 * a * shellFade,
        });
      }
    }

    if (centreFade > 0.02) {
      // 6 symmetric equal-length cancelling arrows ringing Earth's centre
      for (let i = 0; i < 6; i++) {
        const ang = (i * TAU) / 6 + Math.PI / 6;
        const sx = CX + Math.cos(ang) * 24;
        const sy = CY + Math.sin(ang) * 24;
        drawArrow(ctx, c, {
          x: sx, y: sy,
          angle: ang,
          length: 44,
          kind: 'gravity',
          width: 9,
          dot: false,
          grow: a * centreFade,
          alpha: 0.9 * a * centreFade,
        });
      }
    }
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
    ctx.beginPath();
    ctx.moveTo(x - 6, y0); ctx.lineTo(x + 6, y0);
    ctx.moveTo(x - 6, y1); ctx.lineTo(x + 6, y1);
    ctx.stroke();
    ctx.restore();
  }

  _drawDialTargetMarker(ctx, c, pulseK) {
    const a0 = Math.PI * 0.75;
    const a1 = Math.PI * 2.25;
    const ang = a0 + (a1 - a0) * (TARGET_G / 12);
    const rInner = DIAL_R * 0.34;
    const rOuter = DIAL_R * 0.94;
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(DIAL_X + Math.cos(ang) * rInner, DIAL_Y + Math.sin(ang) * rInner);
    ctx.lineTo(DIAL_X + Math.cos(ang) * rOuter, DIAL_Y + Math.sin(ang) * rOuter);
    ctx.stroke();
    ctx.setLineDash([]);
    // Crisp green target dot on rim
    const tx = DIAL_X + Math.cos(ang) * (DIAL_R * 0.88);
    const ty = DIAL_Y + Math.sin(ang) * (DIAL_R * 0.88);
    ctx.beginPath();
    ctx.arc(tx, ty, 6 + pulseK * 2.5, 0, TAU);
    ctx.fillStyle = c.good;
    ctx.fill();
    ctx.strokeStyle = darken(c.good, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    if (this._isFocused('target-line')) {
      this._drawFocusRing(ctx, c, tx - 18, ty - 18, 36, 36, 18);
    }
  }

  draw(ctx, c) {
    const m = this.mode;
    const lockedMine = this.isLockedMine;
    const d = clamp(this._d, 0, EARTH_R_KM);
    const dFrac = d / EARTH_R_KM;
    const gVal = gravityAtDepth(d);
    const yProbe = yOfDepth(d);
    const innerR = R_PX * (1 - dFrac);
    const pulseK = this._pulseT < FOCUS_PULSE_S ? indicate(this._pulseT / FOCUS_PULSE_S, 0.14).k : 0;

    // 1. Quiet deep-space starfield backdrop (zero outdoor sky/grass!)
    drawSpaceBackdrop(ctx, c, { x: 0, y: 0, w: W, h: H, stars: 52, seed: 73 });

    // 2. Cutaway Earth (locked mine shows uniform slate cutaway without shell-cancel spoil)
    drawEarthCutaway(ctx, c, {
      cx: CX,
      cy: CY,
      r: R_PX,
      depthFrac: dFrac,
    });

    // Detour Beat 1 inner-sphere highlight glow
    if (m === 'detour_shell' && this.stage === S_B1 && innerR > 6) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(CX, CY, innerR + 6 + pulseK * 5, 0, TAU);
      ctx.strokeStyle = c.gold;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    // Focus rings on outer-shell, inner-sphere, centre-dot
    if (this._isFocused('outer-shell')) {
      this._drawFocusRing(ctx, c, CX - R_PX - 6, CY - R_PX - 6, R_PX * 2 + 12, R_PX * 2 + 12, R_PX + 6);
    }
    if (this._isFocused('inner-sphere') && innerR > 4) {
      const rrBox = Math.max(22, innerR);
      this._drawFocusRing(ctx, c, CX - rrBox - 4, CY - rrBox - 4, rrBox * 2 + 8, rrBox * 2 + 8, rrBox + 4);
    }
    if (this._isFocused('centre-dot')) {
      this._drawFocusRing(ctx, c, CX - 18, CY - 18, 36, 36, 18);
    }

    // 3. Symmetric cancelling arrows & 'Outer shell cancels' top pill (smooth fade-in, zero pop!)
    const shellEase = lockedMine ? 0 : (m === 'mine_centre' ? this._revealU : clamp01(d / 600));
    if (shellEase > 0.02) {
      this._drawCancellingArrows(ctx, c, d, m === 'mine_centre' ? this._revealU : 1);
      drawBadgePill(ctx, c, 'Outer shell cancels', CX, 28, {
        bg: c.raised,
        size: 26,
        alpha: shellEase,
        frame: FRAME,
      });
    }

    // 4. Fig 3.2 depth brackets (R on left, d and R - d on right) with smooth fade in/out
    const brEase = m === 'explain_depth'
      ? Math.min(clamp01(d / 600), clamp01((EARTH_R_KM - 300 - d) / 700))
      : 0;
    if (brEase > 0.02) {
      ctx.save();
      ctx.globalAlpha = brEase;
      const bxL = CX - R_PX - 18;
      const bxR = CX + R_PX + 18;
      this._drawBracket(ctx, c, bxL, SURF_Y, CY, c.gold);
      drawBadgePill(ctx, c, 'R', 34, (SURF_Y + CY) / 2, {
        bg: c.raised, size: 26, frame: FRAME,
      });

      this._drawBracket(ctx, c, bxR, SURF_Y, yProbe, c.s7);
      const dMid = clamp((SURF_Y + yProbe) / 2, 82, yProbe - 16);
      drawBadgePill(ctx, c, 'd', bxR + 36, dMid, {
        bg: c.s7, size: 26, frame: FRAME,
      });

      if (CY - yProbe > 24) {
        this._drawBracket(ctx, c, bxR, yProbe, CY, c.accent);
        const rMid = clamp((yProbe + CY) / 2, dMid + 42, CY + 8);
        drawBadgePill(ctx, c, 'R \u2212 d', bxR + 54, rMid, {
          bg: c.accent, size: 26, frame: FRAME,
        });
      }
      ctx.restore();

      if (this._isFocused('depth-brackets')) {
        this._drawFocusRing(ctx, c, bxR - 8, SURF_Y - 6, 118, R_PX + 12, 12);
      }
    }

    // 5. Probe (or 10 kg rock capsule in mine_centre)
    if (m === 'mine_centre') {
      this._drawRockCapsule(ctx, c, CX, CY);
    } else {
      const pScale = m === 'explain_depth' && this.stage === S_B0 ? (0.65 + 0.35 * this._popU) : 1;
      drawGravityProbe(ctx, c, { x: CX, y: yProbe, r: Math.round(13 * pScale) });
      if (this._isFocused('probe')) {
        this._drawFocusRing(ctx, c, CX - 24, yProbe - 30, 48, 52, 16);
      }
    }

    // 6. Live g dial (blank '?' on locked mine_centre; live drawGDial otherwise)
    if (lockedMine) {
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
      if (m === 'example_tenth') {
        this._drawDialTargetMarker(ctx, c, this.stage === S_B0 ? pulseK : 0);
      }
      if (this._isFocused('g-dial') && dial?.box) {
        this._drawFocusRing(ctx, c, dial.box.x0 - 6, dial.box.y0 - 6, dial.box.w + 12, dial.box.h + 12, 16);
      }
    }

    // 7. Mode-specific status & comparison badges (y = 320..366, clear of Earth y<=326 & note y>=399)
    if (m === 'mine_centre') {
      if (this._mineRevealed && this._revealU > 0.05) {
        drawBadgePill(ctx, c, 'Mass: 10 kg  |  Weight: 0 N', W / 2, 364, {
          bg: c.s3,
          size: 26,
          alpha: this._revealU,
          frame: FRAME,
        });
      } else {
        drawBadgePill(ctx, c, 'At centre: d = 6400 km', CX, 364, {
          bg: c.raised, size: 26, frame: FRAME,
        });
      }
    } else if (m === 'detour_shell') {
      if (this.stage === S_B1) {
        drawBadgePill(ctx, c, 'Mass: 1/8  |  1/r\u00b2: 4\u00d7  |  Net g: 1/2', W / 2, 364, {
          bg: c.gold, size: 26, frame: FRAME,
        });
      } else {
        drawBadgePill(ctx, c, `Depth: ${Math.round(d)} km`, CX, 364, {
          bg: c.raised, size: 26, frame: FRAME,
        });
      }
    } else if (m === 'example_tenth') {
      // Target pill below dial (all 3 beats of s05)
      const tBox = drawBadgePill(ctx, c, 'Target: 0.98 m/s\u00b2', 544, 314, {
        bg: c.good, size: 26, frame: FRAME,
      });
      if (this._isFocused('target-line') && tBox) {
        this._drawFocusRing(ctx, c, tBox.x0 - 4, tBox.y0 - 4, tBox.w + 8, tBox.h + 8, 14);
      }

      if (this.stage === S_B2 && this._compareU > 0.02) {
        const cxCard = lerp(W + 120, W / 2, this._compareU);
        const cBox = drawBadgePill(ctx, c, 'Inside: d = 5760 km  |  Outside: h \u2248 13,840 km', cxCard, 364, {
          bg: c.accent, size: 26, alpha: this._compareU, frame: FRAME,
        });
        if (this._isFocused('compare-card') && cBox) {
          this._drawFocusRing(ctx, c, cBox.x0 - 4, cBox.y0 - 4, cBox.w + 8, cBox.h + 8, 14);
        }
      } else {
        const hitTarget = Math.abs(gVal - TARGET_G) <= 0.011;
        const depthTxt = hitTarget ? `d = ${Math.round(d)} km \u2713` : `Depth: ${Math.round(d)} km`;
        drawBadgePill(ctx, c, depthTxt, CX, 364, {
          bg: hitTarget ? c.good : c.raised,
          size: 26,
          frame: FRAME,
        });
      }
    } else {
      // explain_depth
      drawBadgePill(ctx, c, `Depth: ${Math.round(d)} km`, CX, 364, {
        bg: c.raised, size: 26, frame: FRAME,
      });
    }

    // 8. Bottom PM-ruling note bar (>= 26 design px)
    this._drawNoteBar(ctx, c, 'Uniform-density Earth (schematic); g exact');
  }

  testState() {
    const locked = this.isLockedMine;
    const d = Math.round(this._d);
    const gVal = gravityAtDepth(d);
    return {
      stage: this.stage,
      mode: this.mode,
      setupMode: this.setupMode,
      locked,
      mineRevealed: this._mineRevealed,
      depthKm: d,
      gReading: locked ? '?' : `${gVal.toFixed(2)} m/s\u00b2`,
      hitTenth: Math.abs(gVal - TARGET_G) <= 0.011,
      focusIds: FOCUS_IDS,
    };
  }
}
