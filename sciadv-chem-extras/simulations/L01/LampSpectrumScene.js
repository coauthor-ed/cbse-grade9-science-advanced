// LampSpectrumScene.js - L01 blk-l01-s04 (3-beat explain + worlds white/sodium/mercury)
// AND q-l01-g01 (predict-grid@1 via WORLDS: hydrogen/helium/neon).
// Built on shared Quill cast: LabBackdrop('field') + SpectrumApparatus (ONE vertical red-top -> violet-bottom axis across all 6 sources).
// s04 b0: white fan sweeps rightward (0.7s) into continuous red-to-violet band.
// s04 b1: switches to sodium (2 close yellow lines appear one by one, 0.55s); learner toggles white/sodium/mercury.
// s04 b2: switches back to white (0.6s fan-out with faint alignment ticks showing same axis as Na/Hg).
// WORLDS (all 6): white, sodium, mercury, hydrogen, helium, neon ({ source: '...' }); setWorld/applyWorldParams animate revealT 0->1 (0.6s) and settle at rest.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, inkOn, clamp01, inOutSine, rr, font,
} from 'simulations/base/kit/SimLook.js';
import { drawLabBackdrop, isLightLab } from '../shared/LabBackdrop.js';
import {
  drawSpectrumApparatus, SPECTRA, wavelengthColor,
} from '../shared/SpectrumApparatus.js';

const W = 680;
const H = 380;
const APP_RECT = { x: 14, y: 66, w: 616, h: 254 };

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const MAP_SETUP = [
  [{ idx: 3, dwellMs: null }],
];

const LESSON_SOURCES = ['white', 'sodium', 'mercury'];
// Reference ticks shown faintly on s04 b2 (Na doublet + key Hg lines on the exact same vertical wavelength axis)
const ALIGN_TICKS = [
  { nm: 589.3, tag: 'Na' },
  { nm: 546.1, tag: '' },
  { nm: 435.8, tag: 'Hg' },
  { nm: 404.7, tag: '' },
];

function drawBadge(ctx, t, text, x, y, bg, align = 'left', size = 26) {
  ctx.save();
  ctx.font = font(t, 700, size, false);
  const padX = 16;
  const h = 38;
  const tw = ctx.measureText(text).width;
  const w = Math.ceil(tw + padX * 2);
  const rx = align === 'center' ? Math.round(x - w / 2)
    : align === 'right' ? Math.round(x - w)
    : Math.round(x);
  const ry = Math.round(y);
  rr(ctx, rx, ry, w, h, 12);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = darken(bg, 0.3);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = inkOn(t, bg);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, rx + w / 2, ry + h / 2 + 1);
  ctx.restore();
  return { x: rx, y: ry, w, h };
}

export class LampSpectrumScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'field';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = {
    3: MAP_3,
    1: MAP_SETUP,
    0: MAP_SETUP,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static ARIA_LABEL = 'An optical spectrum apparatus: a lamp sends a beam through a slit and upright glass prism onto a dark vertical screen with red at the top and violet at the bottom. White light spreads into a continuous rainbow fan, while glowing gases such as sodium, mercury, hydrogen, helium, and neon produce sharp element-specific lines on the exact same vertical axis.';
  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay' },
  ];
  static WORLDS = {
    white:    { label: { en: 'White light' }, params: { source: 'white' } },
    sodium:   { label: { en: 'Sodium (Na)' }, params: { source: 'sodium' } },
    mercury:  { label: { en: 'Mercury (Hg)' }, params: { source: 'mercury' } },
    hydrogen: { label: { en: 'Hydrogen (H)' }, params: { source: 'hydrogen' } },
    helium:   { label: { en: 'Helium (He)' }, params: { source: 'helium' } },
    neon:     { label: { en: 'Neon (Ne)' }, params: { source: 'neon' } },
  };

  constructor(container, config) {
    super(container, config);
    this._src = 'white';
    this._animT = 0;
    this._animDur = 0.7;
    this._worldApplied = false;
    this._lastBoxes = null;
    this._sourceBadgeBox = { x: 24, y: 12, w: 196, h: 38 };
  }

  noteRows() { return []; }

  _isSetup() {
    return this.hostRole === 'setup'
      || this.stage === 3
      || this.beatCount === 0
      || this.beatCount === 1
      || this.beatCount >= 999;
  }

  narrParts() {
    const b = this._lastBoxes;
    const sb = this._sourceBadgeBox;
    const lamp = b ? [b.lamp.x - 10, b.lamp.y - 12, b.lamp.w + 20, b.lamp.h + 24] : [22, 146, 110, 106];
    const prism = b ? [b.prism.x - 10, b.prism.y - 10, b.prism.w + 20, b.prism.h + 20] : [206, 120, 168, 152];
    const fan = b ? [b.fan.x - 6, b.fan.y - 6, b.fan.w + 12, b.fan.h + 12] : [328, 86, 240, 214];
    const screen = b ? [b.screen.x - 10, b.screen.y - 10, b.screen.w + 20, b.screen.h + 20] : [554, 76, 106, 234];
    return {
      'lamp': lamp,
      'prism': prism,
      'continuous-fan': fan,
      'source-switch': [sb.x - 8, sb.y - 6, sb.w + 16, sb.h + 12],
      'line-screen': screen,
    };
  }

  isControlHidden(id) {
    if (id === 'replay') return this._isSetup();
    return false;
  }

  worldValues() {
    return { ...super.worldValues(), source: this._src };
  }

  _selectSource(next, durSec = 0.6, notifyHost = false) {
    if (!SPECTRA[next]) return;
    this._src = next;
    this._animDur = durSec;
    this._animT = 0;
    this.animateFor(Math.ceil(durSec * 1000) + 120);
    if (notifyHost) {
      this.worldChanged?.(next, { source: next }, 'beat');
    }
    this.requestUiUpdate?.();
  }

  applyWorldParams(params) {
    if (params && typeof params.source === 'string' && SPECTRA[params.source]) {
      this._worldApplied = true;
      this._selectSource(params.source, 0.6, false);
    }
  }

  setWorld(id, opts = {}) {
    return super.setWorld(id, opts);
  }

  enter(stage) {
    if (this._isSetup() || stage === 3) {
      if (!this._worldApplied) {
        this._src = 'white';
        this._animDur = 0.6;
        this._animT = 0;
        this.animateFor(720);
      }
    } else if (stage === 0) {
      this._worldApplied = false;
      this._selectSource('white', 0.7, true);
    } else if (stage === 1) {
      this._worldApplied = false;
      this._selectSource('sodium', 0.55, true);
    } else {
      this._worldApplied = false;
      this._selectSource('white', 0.6, true);
    }
    this.requestUiUpdate?.();
  }

  update(dt) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + dt);
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      this._selectSource(this._src, 0.6, false);
    }
  }

  pointerDown(pt) {
    if (this._isSetup() || !this._lastBoxes) return false;
    const lb = this._lastBoxes.lamp;
    if (pt.x < lb.x - 10 || pt.x > lb.x + lb.w + 10 || pt.y < lb.y - 10 || pt.y > lb.y + lb.h + 10) {
      return false;
    }
    const idx = LESSON_SOURCES.indexOf(this._src);
    const next = LESSON_SOURCES[(idx + 1) % LESSON_SOURCES.length];
    this._selectSource(next, 0.55, true);
    return true;
  }

  draw(ctx, t) {
    const light = isLightLab(t);
    const src = SPECTRA[this._src] ?? SPECTRA.white;
    const p = this._animDur > 0 ? clamp01(this._animT / this._animDur) : 1;
    const revealT = inOutSine(p);

    // 1. Shared quiet depth field backdrop
    drawLabBackdrop(ctx, W, H, t, { mode: 'field', cx: W * 0.48, cy: H * 0.52, seed: 42, specks: 10 });

    // 2. Shared optical prism + lamp + vertical spectrum screen (red top -> violet bottom, 1:1 axis across all 6 sources)
    const res = drawSpectrumApparatus(ctx, APP_RECT, t, {
      source: src.id,
      revealT,
      focusId: null,
      showWavelengths: false,
      labelSize: 32,
    });
    this._lastBoxes = res.boxes;

    // 3. On s04 b2 when white light is shown, faint alignment ticks + >=25px Na/Hg markers sit right of screen on the same axis
    if (this.stage === 2 && src.id === 'white' && revealT > 0.35) {
      const tickAlpha = clamp01((revealT - 0.35) / 0.65) * 0.88;
      const sx = res.boxes.screen.x + res.boxes.screen.w + 3;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = 3.4;
      ctx.font = font(t, 700, 25, true);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (const item of ALIGN_TICKS) {
        const ty = res.lineY(item.nm);
        const col = wavelengthColor(t, item.nm);
        ctx.strokeStyle = alpha(col, tickAlpha);
        ctx.beginPath();
        ctx.moveTo(sx, ty);
        ctx.lineTo(sx + 10, ty);
        ctx.stroke();
        if (item.tag) {
          ctx.fillStyle = alpha(light ? darken(col, 0.25) : lighten(col, 0.2), tickAlpha);
          ctx.fillText(item.tag, sx + 14, ty + 1);
        }
      }
      ctx.restore();
    }

    // 4. Compact top-left source pill
    const badgeBg = src.continuous
      ? mix(t.gold, t.bgSurface, light ? 0.18 : 0.25)
      : (t[src.lampColorKey] ?? t.accent);
    this._sourceBadgeBox = drawBadge(ctx, t, src.name, 20, 12, badgeBg, 'left', 26);

    // 5. Three concise bottom labels (26px >= 13px @390, crisp contrast, strictly inside canvas)
    const labelY = H - 24;
    const lampCx = res.boxes.lamp.x + res.boxes.lamp.w / 2;
    const prismCx = res.boxes.prism.x + res.boxes.prism.w / 2;
    const scrCx = Math.min(W - 60, res.boxes.screen.x + res.boxes.screen.w / 2);

    ctx.save();
    ctx.font = font(t, 700, 26, false);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = light ? darken(t.label, 0.08) : lighten(t.label, 0.1);
    ctx.fillText('Lamp', lampCx, labelY);
    ctx.fillText('Prism', prismCx, labelY);
    ctx.fillText('Screen', scrCx, labelY);
    ctx.restore();
  }

  testState() {
    const src = SPECTRA[this._src] ?? SPECTRA.white;
    return {
      stage: this.stage,
      source: src.id,
      continuous: src.continuous,
      lineCount: src.lines.length,
      revealT: Number((this._animDur > 0 ? clamp01(this._animT / this._animDur) : 1).toFixed(2)),
    };
  }
}
