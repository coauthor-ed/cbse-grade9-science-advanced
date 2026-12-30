// TowerGravityLabScene.js - Compact 680x340 companion lab scene for L07 socratic episode
// (Gravity Above Earth's Surface). Deep-space view of Earth + atmosphere rim, vertical tower
// with draggable/tappable gravity probe, proportional downward g-pull vector, live g-dial gauge,
// Surface-vs-Probe visual comparison bar, centre-to-probe distance brackets (R, h, R+h),
// 1:1 satellite orbit arc at h = 6400 km (R + h = 2R), entry animations, and Replay button.
// Uses FramesSpace + FramesArrows, theme tokens ONLY, CONTINUOUS = false, strict m/s².
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, darken, inkOn, font, rr, clamp, clamp01, lerp, inOutSine,
} from 'simulations/base/kit/SimLook.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  EARTH_R_KM, gravityAtHeight,
  drawSpaceBackdrop, drawEarthGlobe, drawGravityProbe, drawSatellite, drawGDial,
} from '../shared/FramesSpace.js';
import { drawBadgePill, drawArrow } from '../shared/FramesArrows.js';

const W = 680;
const H = 340;
const TAU = Math.PI * 2;
const FRAME = { x: 8, y: 6, w: W - 16, h: H - 12 };
const REPLAY_BTN = { x: 26, y: 26, r: 16 };

// Compact 680x340 geometry for two scales:
// zoom = 0 (Surface / 800 km closeup): surface y=194, tower top y=82, centre y=300
// zoom = 1 (6400 km 1:1 scale): surface y=176, tower top y=104 (exact 1:1 R), centre y=248
const EX = 228;
const ZOOM0 = { ey: 300, er: 106, towerH: 112, maxH: 800 };
const ZOOM1 = { ey: 248, er: 72,  towerH: 72,  maxH: 6400 };

const DIAL_X = 558;
const DIAL_Y = 98;
const DIAL_R = 74;

const one = (idx) => [{ idx, dwellMs: null }];

const ALT_TO_KM = {
  'Surface': 0,
  '800 km': 800,
  '6400 km': 6400,
};

const OBS_TOWER = {
  'Surface': 'At Earth surface (h = 0 km, distance R = 6400 km from centre), the probe gauge reads 9.80 m/s\u00b2.',
  '800 km': 'At the top of the 800 km tower (above the air, distance R + h = 7200 km from Earth centre), the gauge reads 7.74 m/s\u00b2 — slightly weaker, far above zero.',
  '6400 km': 'The 6400 km altitude is for the satellite check ahead — compare Surface and 800 km on the tower first.',
};

const OBS_SAT = {
  'Surface': 'At Earth surface (distance R = 6400 km from centre), Earth pulls with 9.80 m/s\u00b2.',
  '800 km': 'At 800 km above the ground (R + h = 7200 km), the gauge reads 7.74 m/s\u00b2. Now test 6400 km to reach the satellite.',
  '6400 km': 'At the satellite altitude of 6400 km (distance 2R from Earth centre), the gauge reads 2.45 m/s\u00b2 — one quarter of 9.80 m/s\u00b2, not half and not zero.',
};

export class TowerGravityLabScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SETTING = 'none';
  static IRIS = false;
  static BEAT_STEP_MAP = [one(0), one(1), one(2), one(3)];
  static ARIA_LABEL =
    'Deep-space view of Earth with a vertical tower and gravity probe. Move the probe from Earth surface (9.80 m/s²) up to 800 km (7.74 m/s²) or 6400 km (2.45 m/s²) to see how gravity weakens with distance from Earth centre.';

  static CONTROLS = [
    {
      id: 'altitude',
      type: 'segmented',
      label: 'Probe',
      options: ['Surface', '800 km', '6400 km'],
      value: 'Surface',
    },
  ];

  static EPISODE_STATES = {
    'setup-tower': {
      beat: 0,
      params: { altitude: 'Surface' },
      interactiveControls: [],
      ariaLabel: {
        en: 'An 800 km tower rises above Earth surface and atmosphere. The probe waits at 800 km with a blank gauge reading ? m/s², while the surface reading is 9.80 m/s².',
      },
    },
    'observe-tower-lab': {
      beat: 1,
      params: { altitude: 'Surface' },
      interactiveControls: ['altitude'],
      ariaLabel: {
        en: 'The probe starts at Earth surface (9.80 m/s²). Choose 800 km or drag/tap the tower to send the probe up and read the gauge.',
      },
      observations: { altitude: { ...OBS_TOWER } },
    },
    'summary-tower-800': {
      beat: 1,
      params: { altitude: '800 km' },
      interactiveControls: [],
      ariaLabel: {
        en: 'Probe at 800 km above Earth surface (total distance R + h = 7200 km from Earth centre). The gauge reads 7.74 m/s².',
      },
    },
    'summary-radius-2r': {
      beat: 2,
      params: { altitude: '6400 km' },
      interactiveControls: [],
      ariaLabel: {
        en: 'Probe at 6400 km above Earth surface (one full radius up, total distance R + h = 2R from Earth centre). The gauge reads 2.45 m/s², one quarter of 9.80 m/s².',
      },
    },
    'coach-zero-lab': {
      beat: 1,
      params: { altitude: 'Surface' },
      interactiveControls: ['altitude'],
      ariaLabel: {
        en: 'Test whether gravity drops to zero above the air. Choose 800 km to send the probe above the atmosphere and read the gauge.',
      },
      observations: {
        altitude: {
          ...OBS_TOWER,
          '800 km': 'Even high above the air at 800 km, the gauge reads 7.74 m/s² — gravity does not stop above the atmosphere.',
        },
      },
    },
    'coach-constant-lab': {
      beat: 1,
      params: { altitude: 'Surface' },
      interactiveControls: ['altitude'],
      ariaLabel: {
        en: 'Test whether gravity stays fixed at 9.80 m/s² with height. Choose 800 km to compare the tower-top reading with the surface reading.',
      },
      observations: {
        altitude: {
          ...OBS_TOWER,
          '800 km': 'The gauge drops from 9.80 m/s² at the ground to 7.74 m/s² at 800 km — gravity clearly weakens as you move farther from Earth centre.',
        },
      },
    },
    'coach-linear-lab': {
      beat: 1,
      params: { altitude: 'Surface' },
      interactiveControls: ['altitude'],
      ariaLabel: {
        en: 'Compare 800 km against Earth radius of 6400 km. Choose 800 km to check whether gravity drops by half or only slightly.',
      },
      observations: {
        altitude: {
          ...OBS_TOWER,
          '800 km': 'Because Earth centre is 6400 km below the ground, climbing 800 km only moves you from 6400 km to 7200 km, so g drops slightly to 7.74 m/s² — not half.',
        },
      },
    },
    'setup-satellite-2r': {
      beat: 3,
      params: { altitude: 'Surface' },
      interactiveControls: [],
      ariaLabel: {
        en: 'A weather satellite orbits 6400 km above Earth surface — one full Earth radius up, so total distance from Earth centre is 2R. The satellite gauge reads ? m/s².',
      },
    },
    'coach-satellite-lab': {
      beat: 3,
      params: { altitude: 'Surface' },
      interactiveControls: ['altitude'],
      ariaLabel: {
        en: 'Send the probe to 6400 km (distance 2R from Earth centre) to measure gravity at the satellite altitude.',
      },
      observations: { altitude: { ...OBS_SAT } },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._altitude = 'Surface';
    this._h = 0;
    this._zoom = 0;
    this._brAlpha = 0;
    this._anim = null;
    this._stateId = 'setup-tower';
    this._drag = null;
  }

  _isBlankSetup() {
    return this._stateId === 'setup-tower' || this._stateId === 'setup-satellite-2r';
  }

  _isSatelliteMode() {
    return this.stage === 3
      || this._stateId === 'setup-satellite-2r'
      || this._stateId === 'coach-satellite-lab';
  }

  _startTransition(h0, h1, z0, z1, br0, br1, runSec = 0.9) {
    const still = reducedMotion() || dur(runSec) <= 0;
    if (still) {
      this._anim = null;
      this._h = h1;
      this._zoom = z1;
      this._brAlpha = br1;
      return;
    }
    const d = dur(runSec);
    this._h = h0;
    this._zoom = z0;
    this._brAlpha = br0;
    this._anim = { t: 0, dur: d, h0, h1, z0, z1, br0, br1 };
    this.animateFor?.(Math.round((d + 0.35) * 1000));
  }

  applyEpisodeStateCustom(stateId, spec) {
    this._stateId = stateId || 'setup-tower';
    this._anim = null;
    this._drag = null;

    if (this._stateId === 'setup-tower') {
      this._altitude = 'Surface';
      this._h = 800;
      this._zoom = 0;
      this._brAlpha = 0;
      return;
    }

    if (this._stateId === 'setup-satellite-2r') {
      this._altitude = 'Surface';
      this._h = 6400;
      this._zoom = 1;
      this._brAlpha = 1;
      return;
    }

    if (this._stateId === 'summary-tower-800') {
      this._altitude = '800 km';
      this._startTransition(0, 800, 0, 0, 0, 1, 0.95);
      return;
    }

    if (this._stateId === 'summary-radius-2r') {
      this._altitude = '6400 km';
      this._startTransition(800, 6400, 0, 1, 1, 1, 1.05);
      return;
    }

    const alt = spec?.params?.altitude || 'Surface';
    const targetH = ALT_TO_KM[alt] ?? 0;
    this._altitude = alt;
    this._h = targetH;
    this._zoom = (targetH > 800 || this._isSatelliteMode()) ? 1 : 0;
    this._brAlpha = targetH > 0 ? 1 : 0;
  }

  enter(stage) {
    this._anim = null;
    this._drag = null;
    if (stage === 0) {
      this._stateId = 'setup-tower';
      this._altitude = 'Surface';
      this._h = 800;
      this._zoom = 0;
      this._brAlpha = 0;
    } else if (stage === 1) {
      this._stateId = 'summary-tower-800';
      this._altitude = '800 km';
      this._startTransition(0, 800, 0, 0, 0, 1, 0.95);
    } else if (stage === 2) {
      this._stateId = 'summary-radius-2r';
      this._altitude = '6400 km';
      this._startTransition(800, 6400, 0, 1, 1, 1, 1.05);
    } else if (stage === 3) {
      this._stateId = 'setup-satellite-2r';
      this._altitude = 'Surface';
      this._h = 6400;
      this._zoom = 1;
      this._brAlpha = 1;
    }
  }

  getControlValue(id) {
    if (id === 'altitude') return this._altitude;
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._applyingEpisodeState && !this._guard(id)) return;
    if (id !== 'altitude') return;
    const nextAlt = Object.prototype.hasOwnProperty.call(ALT_TO_KM, v) ? v : 'Surface';
    if (!this._applyingEpisodeState && !this._isSatelliteMode() && nextAlt === '6400 km') {
      this.requestUiUpdate?.();
      return;
    }
    this._altitude = nextAlt;
    const h1 = ALT_TO_KM[nextAlt];
    const z1 = (h1 > 800 || this._isSatelliteMode()) ? 1 : 0;
    const br1 = h1 > 0 ? 1 : 0;

    if (this._applyingEpisodeState || reducedMotion()) {
      this._anim = null;
      this._h = h1;
      this._zoom = z1;
      this._brAlpha = br1;
      this.requestUiUpdate?.();
      return;
    }

    this._startTransition(this._h, h1, this._zoom, z1, this._brAlpha, br1, 0.85);
    this.requestUiUpdate?.();
  }

  _replay() {
    if (this._isBlankSetup()) return;
    if (this._altitude === '6400 km' || this._stateId === 'summary-radius-2r') {
      this._startTransition(800, 6400, 0, 1, 1, 1, 1.05);
    } else if (this._altitude === '800 km' || this._stateId === 'summary-tower-800') {
      this._startTransition(0, 800, 0, 0, 0, 1, 0.95);
    } else {
      const targetH = this._isSatelliteMode() ? 6400 : 800;
      const z = this._isSatelliteMode() ? 1 : 0;
      this._startTransition(targetH, 0, z, z, 1, 0, 0.85);
    }
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (!p) return false;
    if (!this._isBlankSetup() && Math.hypot(p.x - REPLAY_BTN.x, p.y - REPLAY_BTN.y) <= REPLAY_BTN.r + 8) {
      this._replay();
      return true;
    }
    if (!this._guard('altitude')) return false;
    const g = this._geom();
    const nearTower = Math.abs(p.x - EX) <= 58 && p.y >= 34 && p.y <= g.surfY + 26;
    if (!nearTower) return false;

    this._anim = null;
    this._drag = { startY: p.y, moved: false };
    return true;
  }

  pointerMove(p) {
    if (!this._drag || !this._guard('altitude')) return false;
    if (Math.abs(p.y - this._drag.startY) > 6) this._drag.moved = true;
    if (!this._drag.moved) return false;
    const g = this._geom();
    const frac = clamp01((g.surfY - p.y) / Math.max(1, g.towerH));
    const maxH = this._isSatelliteMode() ? ZOOM1.maxH : ZOOM0.maxH;
    this._h = Math.round(frac * maxH);
    this._brAlpha = clamp01(this._h / (maxH * 0.25));
    this.animateFor?.(350);
    return true;
  }

  pointerUp() {
    if (!this._drag) return false;
    const wasDrag = this._drag.moved;
    this._drag = null;
    let nextAlt;
    if (wasDrag) {
      if (this._isSatelliteMode()) {
        nextAlt = this._h >= 3200 ? '6400 km' : 'Surface';
      } else {
        nextAlt = this._h >= 400 ? '800 km' : 'Surface';
      }
    } else if (this._isSatelliteMode()) {
      nextAlt = this._altitude === '6400 km' ? 'Surface' : '6400 km';
    } else {
      nextAlt = this._altitude === '800 km' ? 'Surface' : '800 km';
    }
    this.onControlChange('altitude', nextAlt);
    this.recordObservation('altitude', nextAlt);
    return true;
  }

  update(d) {
    if (!this._anim) return;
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
  }

  busy() {
    return !!this._anim || !!this._drag;
  }

  _geom() {
    const z = clamp01(this._zoom);
    const ey = lerp(ZOOM0.ey, ZOOM1.ey, z);
    const er = lerp(ZOOM0.er, ZOOM1.er, z);
    const towerH = lerp(ZOOM0.towerH, ZOOM1.towerH, z);
    const surfY = ey - er;
    const topY = surfY - towerH;
    const y0 = ZOOM0.ey - ZOOM0.er - clamp01(this._h / ZOOM0.maxH) * ZOOM0.towerH;
    const y1 = ZOOM1.ey - ZOOM1.er - clamp01(this._h / ZOOM1.maxH) * ZOOM1.towerH;
    const probeY = lerp(y0, y1, z);
    return { ey, er, towerH, surfY, topY, probeY };
  }

  _drawReplayButton(ctx, c) {
    const { x, y, r } = REPLAY_BTN;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y + 2, r, 0, TAU);
    ctx.fillStyle = darken(c.raised, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = alpha(c.s7, 0.75);
    ctx.lineWidth = 2;
    ctx.stroke();

    const ink = inkOn(c, c.raised);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, 7, -Math.PI * 0.72, Math.PI * 0.72, false);
    ctx.stroke();
    const ax = x + Math.cos(-Math.PI * 0.72) * 7;
    const ay = y + Math.sin(-Math.PI * 0.72) * 7;
    ctx.beginPath();
    ctx.moveTo(ax - 3.5, ay - 2);
    ctx.lineTo(ax + 1.5, ay - 3.5);
    ctx.lineTo(ax + 1, ay + 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawBlankDial(ctx, c) {
    const x = DIAL_X;
    const y = DIAL_Y;
    const r = DIAL_R;
    const rimCol = c.s7;
    const face = c.raised;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y + 4, r, 0, TAU);
    ctx.fillStyle = darken(rimCol, 0.42); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = rimCol; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r * 0.88, 0, TAU);
    ctx.fillStyle = face; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
    ctx.strokeStyle = darken(rimCol, 0.38); ctx.lineWidth = 2.5; ctx.stroke();

    ctx.setLineDash([6, 5]);
    rr(ctx, x - 26, y - 28, 52, 34, 9);
    ctx.strokeStyle = c.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = font(c, 800, 28, true);
    ctx.fillStyle = inkOn(c, face);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', x, y - 10);

    ctx.font = font(c, 700, 20, false);
    ctx.fillStyle = inkOn(c, face);
    ctx.fillText('m/s\u00b2', x, y + 24);

    const dw = 136;
    const dh = 32;
    const dy = y + r + 10;
    rr(ctx, x - dw / 2, dy + 3, dw, dh, 9);
    ctx.fillStyle = darken(rimCol, 0.44); ctx.fill();
    rr(ctx, x - dw / 2, dy, dw, dh, 9);
    ctx.fillStyle = c.raised; ctx.fill();
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = c.accent; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = font(c, 800, 22, true);
    ctx.fillStyle = inkOn(c, c.raised);
    ctx.fillText('?  m/s\u00b2', x, dy + dh / 2 + 1);
    ctx.restore();
  }

  _drawComparisonPanel(ctx, c, { gVal, blank, h }) {
    const px = 450;
    const py = 232;
    const pw = 216;
    const ph = 94;
    ctx.save();
    rr(ctx, px, py, pw, ph, 12);
    ctx.fillStyle = alpha(c.raised, 0.94);
    ctx.fill();
    ctx.strokeStyle = alpha(c.s7, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();

    const ink = inkOn(c, c.raised);
    const barX = px + 12;
    const barW = pw - 24;
    const barH = 14;

    // Row 1: Surface 9.80 m/s² reference
    ctx.font = font(c, 700, 15, false);
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Surface (R)', barX, py + 18);
    ctx.textAlign = 'right';
    ctx.fillText('9.80 m/s\u00b2', px + pw - 12, py + 18);

    rr(ctx, barX, py + 30, barW, barH, 6);
    ctx.fillStyle = alpha(c.stroke, 0.2);
    ctx.fill();
    rr(ctx, barX, py + 30, barW, barH, 6);
    ctx.fillStyle = c.gold;
    ctx.fill();

    // Row 2: Probe reading vs surface
    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    const ratioLabel = blank
      ? 'Probe: ?'
      : Math.abs(h - 6400) < 30
        ? 'At 2R (\u00bc \u00d7)'
        : h < 20
          ? 'At R (100%)'
          : `Probe (${Math.round((gVal / 9.8) * 100)}%)`;
    ctx.fillText(ratioLabel, barX, py + 60);
    ctx.textAlign = 'right';
    ctx.fillText(blank ? '? m/s\u00b2' : `${gVal.toFixed(2)} m/s\u00b2`, px + pw - 12, py + 60);

    rr(ctx, barX, py + 72, barW, barH, 6);
    ctx.fillStyle = alpha(c.stroke, 0.2);
    ctx.fill();
    if (blank) {
      ctx.setLineDash([4, 4]);
      rr(ctx, barX, py + 72, barW * 0.55, barH, 6);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      const frac = clamp01(gVal / 9.8);
      rr(ctx, barX, py + 72, Math.max(10, barW * frac), barH, 6);
      ctx.fillStyle = c.s7;
      ctx.fill();
    }
    ctx.restore();
  }

  _drawBracket(ctx, c, x, y0, y1, col) {
    if (Math.abs(y1 - y0) < 6) return;
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.setLineDash([6, 4]);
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

  draw(ctx, c) {
    const blank = this._isBlankSetup();
    const satMode = this._isSatelliteMode();
    const g = this._geom();
    const h = this._h;
    const gVal = gravityAtHeight(h);

    // 1. Deep-space starfield backdrop
    drawSpaceBackdrop(ctx, c, { x: 0, y: 0, w: W, h: H, stars: 56, seed: 73 });

    // 2. Earth globe + thin Atmosphere rim + orbital arc + vertical tower
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H - 6);
    ctx.clip();

    // Thin atmosphere halo (~100 km above surface) so learner sees 800 km is far above the air
    const airThick = lerp(11, 5, clamp01(this._zoom));
    ctx.beginPath();
    ctx.arc(EX, g.ey, g.er + airThick, 0, TAU);
    ctx.fillStyle = alpha(c.s4, 0.22);
    ctx.fill();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = alpha(c.s4, 0.72);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    // Faint circular 2R orbit arc when in satellite / 1:1 scale
    if (this._zoom > 0.35) {
      ctx.save();
      ctx.globalAlpha = clamp01((this._zoom - 0.35) / 0.5) * 0.55;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(EX, g.ey, g.er + g.towerH, -Math.PI * 0.9, -Math.PI * 0.1);
      ctx.strokeStyle = c.s7;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    drawEarthGlobe(ctx, c, { cx: EX, cy: g.ey, r: g.er, towerH: g.towerH });

    // 800 km tick mark on tower when in 1:1 6400 km scale
    if (this._zoom > 0.55) {
      const y800 = g.surfY - (800 / ZOOM1.maxH) * g.towerH;
      ctx.strokeStyle = c.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(EX - 9, y800);
      ctx.lineTo(EX + 9, y800);
      ctx.stroke();
    }

    // Earth centre dot
    ctx.beginPath();
    ctx.arc(EX, g.ey, 6, 0, TAU);
    ctx.fillStyle = c.gold;
    ctx.fill();
    ctx.strokeStyle = darken(c.gold, 0.45);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();

    // Subtle "Air layer" tag pointing to the thin atmosphere rim in closeup scale (hidden once distance brackets appear)
    if (this._zoom < 0.25 && this._brAlpha < 0.35) {
      const airX = EX + 74;
      const airY = g.surfY + 8;
      drawBadgePill(ctx, c, 'Air layer', airX + 46, airY, {
        bg: c.raised, rim: c.s4, size: 17, frame: FRAME,
      });
    }

    // 3. Distance brackets (R, h, R+h) when settled above surface or in satellite setup
    if (this._brAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = this._brAlpha;
      const bxL = EX - 28;
      const bxR = EX + 26;

      this._drawBracket(ctx, c, bxL, g.surfY, g.ey, c.gold);
      const rMidY = clamp((g.surfY + g.ey) / 2, 184, 290);
      drawBadgePill(ctx, c, 'R = 6400 km', 100, rMidY, {
        bg: c.raised, size: 20, frame: FRAME,
      });

      if (h > 20) {
        this._drawBracket(ctx, c, bxL, g.probeY, g.surfY, c.s7);
        const hMidY = clamp((g.probeY + g.surfY) / 2, 68, rMidY - 36);
        drawBadgePill(ctx, c, `h = ${Math.round(h)} km`, 100, hMidY, {
          bg: c.raised, rim: c.s7, size: 20, frame: FRAME,
        });

        this._drawBracket(ctx, c, bxR, g.probeY, g.ey, c.accent);
        const totLabel = Math.abs(h - 6400) < 10
          ? 'R + h = 2R'
          : `R + h = ${Math.round(EARTH_R_KM + h)} km`;
        const totMidY = clamp((g.probeY + g.ey) / 2, 92, 168);
        drawBadgePill(ctx, c, totLabel, 356, totMidY, {
          bg: c.raised, rim: c.accent, size: 20, frame: FRAME,
        });
      }
      ctx.restore();
    }

    // 4. Probe or Satellite at target altitude + proportional downward Gravity Pull vector
    if (satMode && blank) {
      drawSatellite(ctx, c, { x: EX, y: g.topY, scale: 0.78, angle: -0.18 });
    } else {
      if (satMode) {
        drawSatellite(ctx, c, { x: EX + 32, y: g.topY - 6, scale: 0.62, angle: -0.18 });
      }
      // Proportional downward gravity pull arrow (visible whenever measured!)
      if (!blank) {
        const pullLen = Math.max(20, 62 * (gVal / 9.8));
        const ax = EX - 16;
        const ay0 = g.probeY + 10;
        const ay1 = Math.min(g.ey - 10, ay0 + pullLen);
        drawArrow(ctx, c, {
          x: ax,
          y: ay0,
          x2: ax,
          y2: ay1,
          kind: 'force',
          shaft: 7,
          headLen: 13,
          headW: 11,
        });
      }
      drawGravityProbe(ctx, c, { x: EX, y: g.probeY, r: 12 });
    }

    // Height tag when brackets are hidden
    if (this._brAlpha < 0.25) {
      const hTag = blank ? '800 km' : `h = ${Math.round(h)} km`;
      drawBadgePill(ctx, c, hTag, 100, clamp(g.probeY, 64, 196), {
        bg: c.raised, rim: c.s7, size: 20, frame: FRAME,
      });
    }

    // 5. g-dial gauge (blank '?' on setup states; live drawGDial otherwise)
    if (blank) {
      this._drawBlankDial(ctx, c);
    } else {
      drawGDial(ctx, c, {
        x: DIAL_X,
        y: DIAL_Y,
        r: DIAL_R,
        gValue: gVal,
        max: 12,
        size: 16,
        unit: '',
        tone: 7,
        digital: `${gVal.toFixed(2)} m/s\u00b2`,
      });
    }

    // 6. Visual Surface-vs-Probe gravity comparison bar below dial
    this._drawComparisonPanel(ctx, c, { gVal, blank, h });

    // 7. Replay button on non-blank states
    if (!blank) {
      this._drawReplayButton(ctx, c);
    }

    // 8. Interactive cue pill ONLY when control is unlocked
    if (this._guard('altitude')) {
      const cueTxt = satMode
        ? 'Drag/tap tower or pick 6400 km'
        : 'Drag/tap tower or pick 800 km';
      drawBadgePill(ctx, c, cueTxt, W / 2, 24, {
        bg: c.raised, rim: c.accent, size: 19, frame: FRAME,
      });
    }
  }

  testState() {
    const blank = this._isBlankSetup();
    const gVal = gravityAtHeight(this._h);
    return {
      stateId: this._stateId,
      altitude: this._altitude,
      hKm: Math.round(this._h),
      gReading: blank ? '?' : `${gVal.toFixed(2)} m/s\u00b2`,
      brackets: this._brAlpha > 0.5,
      zoom: +this._zoom.toFixed(2),
    };
  }
}
