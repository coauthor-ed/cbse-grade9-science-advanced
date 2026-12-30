// LightBarrierLabScene.js - L04 blk-l04-s01-socratic companion simulation.
// Canvas2D SimScene (680 x 330, H/W = 0.485) reusing OpticsKit & SpecimenKit and
// adopting sibling WavelengthScene's propagating wave monitor, optical bench apparatus,
// and Airy diffraction blur-vs-split detector.
// Compares 1,000x light, 5,000x zoom (empty magnification), Bright lamp, Dye stain,
// and Electron beam on a pair of 100 nm virus particles.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, inkOn, clamp01, lerp, inOutSine, rr, pill, font,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  TONES, quillBody, quillDisc, softGlow, drawLabBackdrop, drawThinLens,
} from '../shared/OpticsKit.js';
import { drawVirusParticle } from '../shared/SpecimenKit.js';

const TAU = Math.PI * 2;
const MODES = ['1,000x light', '5,000x zoom', 'Bright lamp', 'Dye stain', 'Electron beam'];
const RUN_S = 0.6;
const WAVE_RUN_S = 1.6;
const WAVE_RUN_MS = 1800;

const SETTING_OBSERVATIONS = {
  '1,000x light': 'Baseline 1,000x light view: one small grey smudge.',
  '5,000x zoom': '5,000x zoom made the smudge much larger, still one fused blur.',
  'Bright lamp': 'Brighter lamp lit up both background and smudge, still blurred.',
  'Dye stain': 'Dye stain tinted the smudge blue, still one fused blur.',
  'Electron beam': 'Short-wavelength electron beam snapped both 100 nm viruses sharp.',
};

// Layout geometry (680 x 330)
const EYE = { cx: 122, cy: 162, r: 90 };
const WAVE_BOX = { x: 238, y: 12, w: 428, h: 114 };
const BENCH_BOX = { x: 238, y: 134, w: 428, h: 184 };

// Optical bench stations inside BENCH_BOX (left-to-right optical axis)
const AXIS_Y = BENCH_BOX.y + 84;
const SRC_X = BENCH_BOX.x + 42;
const STAGE_X = BENCH_BOX.x + 132;
const LENS_X = BENCH_BOX.x + 224;
const DET_BOX = { x: BENCH_BOX.x + 294, y: BENCH_BOX.y + 34, w: 120, h: 102 };

export class LightBarrierLabScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 330;
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'Optical bench testing a 100 nm virus pair under 1,000x light, 5,000x zoom, brighter lamp, dye stain, and a short-wavelength electron beam.';

  static CONTROLS = [
    {
      id: 'setting',
      label: 'Test',
      type: 'segmented',
      options: [
        { value: '1,000x light', label: '1,000×' },
        { value: '5,000x zoom', label: '5,000×' },
        { value: 'Bright lamp', label: 'Lamp' },
        { value: 'Dye stain', label: 'Stain' },
        { value: 'Electron beam', label: 'Electron' },
      ],
    },
  ];

  static EPISODE_STATES = {
    'setup-initial': {
      ariaLabel: 'Two 100 nm viruses viewed at 1,000x under visible light, appearing as one small grey smudge.',
      params: { setting: '1,000x light', showWave: false },
      interactiveControls: [],
    },
    'observe-bench': {
      ariaLabel: 'Interactive microscope bench. Test 5,000x zoom, brighter lamp, dye stain, and electron beam on the 100 nm virus pair.',
      params: { setting: '1,000x light', showWave: true },
      interactiveControls: ['setting'],
      observations: { setting: SETTING_OBSERVATIONS },
    },
    'coach-zoom': {
      ariaLabel: 'Zoom test bench comparing 1,000x light, 5,000x zoom, and electron beam on the 100 nm virus pair.',
      params: { setting: '1,000x light', showWave: true },
      interactiveControls: ['setting'],
      observations: { setting: SETTING_OBSERVATIONS },
    },
    'coach-lamp': {
      ariaLabel: 'Lamp test bench comparing normal light, brighter lamp, and electron beam on the 100 nm virus pair.',
      params: { setting: '1,000x light', showWave: true },
      interactiveControls: ['setting'],
      observations: { setting: SETTING_OBSERVATIONS },
    },
    'coach-stain': {
      ariaLabel: 'Stain test bench comparing unstained light, blue dye stain, and electron beam on the 100 nm virus pair.',
      params: { setting: '1,000x light', showWave: true },
      interactiveControls: ['setting'],
      observations: { setting: SETTING_OBSERVATIONS },
    },
    'summary-resolved': {
      ariaLabel: 'Summary view showing both 100 nm viruses crisply separated under the short-wavelength electron beam.',
      params: { setting: 'Electron beam', showWave: true },
      interactiveControls: [],
    },
  };

  constructor(container, config) {
    super(container, config);
    this.setting = '1,000x light';
    this.prevSetting = '1,000x light';
    this.showWave = true;
    this._animT = RUN_S;
    this._waveT = WAVE_RUN_S;
    this._wavePhase = 0;
    this._hotspots = [];
  }

  init() {
    this.setting = this.setting || '1,000x light';
    this.prevSetting = this.prevSetting || this.setting;
    if (typeof this.showWave !== 'boolean') this.showWave = true;
    if (!Number.isFinite(this._animT)) this._animT = RUN_S;
    if (!Number.isFinite(this._waveT)) this._waveT = WAVE_RUN_S;
    if (!Number.isFinite(this._wavePhase)) this._wavePhase = 0;
    this._hotspots = [];
  }

  applyWorldParams(p = {}) {
    if (typeof p.showWave === 'boolean') this.showWave = p.showWave;
    if (typeof p.setting === 'string' && MODES.includes(p.setting)) {
      this.prevSetting = p.setting;
      this.setting = p.setting;
    }
    this._animT = RUN_S;
    if (!reducedMotion() && this.showWave) {
      this._waveT = 0;
      this.animateFor?.(WAVE_RUN_MS);
    } else {
      this._waveT = WAVE_RUN_S;
    }
  }

  getControlValue(id) {
    if (id === 'setting') return this.setting;
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._applyingEpisodeState && !this._guard(id)) return;
    if (id === 'setting' && MODES.includes(v)) {
      if (this._applyingEpisodeState) {
        this.prevSetting = v;
        this.setting = v;
        this._animT = RUN_S;
      } else {
        this._switchSetting(v);
      }
      this.requestUiUpdate?.();
    }
  }

  _switchSetting(v) {
    this.prevSetting = this.setting;
    this.setting = v;
    this._animT = reducedMotion() ? RUN_S : 0;
    this._waveT = reducedMotion() ? WAVE_RUN_S : 0;
    this.recordObservation('setting', v);
    if (!reducedMotion()) this.animateFor?.(WAVE_RUN_MS);
  }

  // Fixed pointerDown(p) contract (SimScene passes p = { x, y })
  pointerDown(p) {
    if (!p || !this._guard('setting')) return;
    const { x, y } = p;
    for (const h of this._hotspots) {
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) {
        this._switchSetting(h.value);
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  busy() {
    return !reducedMotion() && (this._animT < RUN_S || this._waveT < WAVE_RUN_S);
  }

  update(dt) {
    let active = false;
    if (!reducedMotion() && this._waveT < WAVE_RUN_S) {
      this._waveT = Math.min(WAVE_RUN_S, this._waveT + dt);
      this._wavePhase += dt * 4.2;
      active = true;
    }
    if (this._animT < RUN_S) {
      this._animT = Math.min(RUN_S, this._animT + dt);
      active = true;
    }
    return active;
  }

  _modeMetrics(mode) {
    switch (mode) {
      case '5,000x zoom':
        return { scale: 1.78, bright: 0.0, stain: 0.0, sharp: 0.0 };
      case 'Bright lamp':
        return { scale: 1.0, bright: 1.0, stain: 0.0, sharp: 0.0 };
      case 'Dye stain':
        return { scale: 1.0, bright: 0.0, stain: 1.0, sharp: 0.0 };
      case 'Electron beam':
        return { scale: 1.24, bright: 0.0, stain: 0.0, sharp: 1.0 };
      default:
        return { scale: 1.0, bright: 0.0, stain: 0.0, sharp: 0.0 };
    }
  }

  _lerpedMetrics(p) {
    const a = this._modeMetrics(this.prevSetting);
    const b = this._modeMetrics(this.setting);
    return {
      scale: lerp(a.scale, b.scale, p),
      bright: lerp(a.bright, b.bright, p),
      stain: lerp(a.stain, b.stain, p),
      sharp: lerp(a.sharp, b.sharp, p),
    };
  }

  draw(ctx, c) {
    const W = LightBarrierLabScene.WIDTH;
    const H = LightBarrierLabScene.HEIGHT;
    const T = TONES(c);
    const p = inOutSine(clamp01(this._animT / RUN_S));
    const M = this._lerpedMetrics(p);

    drawLabBackdrop(ctx, c, W, H, { variant: 'optics', benchY: H - 14 });

    this._hotspots = [];
    this._drawEyepiece(ctx, c, T, M);
    this._drawWaveMonitor(ctx, c, T, M);
    this._drawOpticalBench(ctx, c, T, M);
  }

  _drawEyepiece(ctx, c, T, M) {
    const { scale, bright, stain, sharp } = M;

    quillDisc(ctx, EYE.cx, EYE.cy, EYE.r + 10, T.bodyMetal, { shade: 0.25, rim: 0.45, lw: 2.5 });

    let fieldBg = T.day ? lighten(c.bgSurface, 0.25) : lighten(c.bgSurface, 0.14);
    if (bright > 0.01) fieldBg = mix(fieldBg, lighten(c.s3, 0.65), bright * 0.65);
    if (stain > 0.01) fieldBg = mix(fieldBg, lighten(T.stainBlue, 0.45), stain * 0.35);
    if (sharp > 0.01) fieldBg = mix(fieldBg, T.vacuum, sharp);

    ctx.save();
    ctx.beginPath();
    ctx.arc(EYE.cx, EYE.cy, EYE.r, 0, TAU);
    ctx.fillStyle = fieldBg;
    ctx.fill();
    ctx.clip();

    // Subtle reticle crosshair
    ctx.strokeStyle = alpha(inkOn(c, fieldBg), 0.12);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(EYE.cx - EYE.r, EYE.cy);
    ctx.lineTo(EYE.cx + EYE.r, EYE.cy);
    ctx.moveTo(EYE.cx, EYE.cy - EYE.r);
    ctx.lineTo(EYE.cx, EYE.cy + EYE.r);
    ctx.stroke();

    // Overlapping Airy diffraction blur discs (visible light modes)
    if (sharp < 0.99) {
      const smudgeCol = stain > 0.05
        ? mix(darken(T.stainBlue, 0.2), c.s5, 0.25)
        : bright > 0.05
          ? mix(c.stroke, lighten(T.lampGlow, 0.25), bright * 0.45)
          : darken(c.stroke, 0.22);
      const discR = 34 * scale;
      const halfSep = 12 * scale;
      ctx.save();
      ctx.globalAlpha = 1 - sharp;
      for (const sx of [EYE.cx - halfSep, EYE.cx + halfSep]) {
        const grad = ctx.createRadialGradient(sx, EYE.cy - 4, 2, sx, EYE.cy - 4, discR);
        grad.addColorStop(0, alpha(smudgeCol, 0.68));
        grad.addColorStop(0.55, alpha(smudgeCol, 0.34));
        grad.addColorStop(1, alpha(smudgeCol, 0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sx, EYE.cy - 4, discR, 0, TAU);
        ctx.fill();

        // Faint first Airy diffraction ring
        ctx.strokeStyle = alpha(smudgeCol, 0.22);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, EYE.cy - 4, discR * 0.78, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Crisp separated 100 nm virus pair (Electron beam)
    if (sharp > 0.02) {
      ctx.save();
      ctx.globalAlpha = sharp;
      const sep = 31;
      const vr = 20;
      drawVirusParticle(ctx, c, EYE.cx - sep, EYE.cy - 6, vr, { tone: T.eBeam });
      drawVirusParticle(ctx, c, EYE.cx + sep, EYE.cy - 6, vr, { tone: T.eBeam });
      ctx.strokeStyle = alpha(c.s4, 0.92);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(EYE.cx - 8, EYE.cy + 26);
      ctx.lineTo(EYE.cx + 8, EYE.cy + 26);
      ctx.stroke();
      ctx.font = font(c, 700, 15);
      ctx.fillStyle = inkOn(c, fieldBg);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText('100 nm gap', EYE.cx, EYE.cy + 30);
      ctx.restore();
    }

    // Scale bar inside eyepiece (>= 15px font)
    const barInk = inkOn(c, fieldBg);
    const barW = 28 * Math.min(1.65, scale);
    ctx.strokeStyle = alpha(barInk, 0.88);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(EYE.cx - barW / 2, EYE.cy + EYE.r - 14);
    ctx.lineTo(EYE.cx + barW / 2, EYE.cy + EYE.r - 14);
    ctx.stroke();
    ctx.font = font(c, 700, 15);
    ctx.fillStyle = barInk;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('100 nm', EYE.cx, EYE.cy + EYE.r - 18);

    ctx.restore();

    ctx.beginPath();
    ctx.arc(EYE.cx, EYE.cy, EYE.r, 0, TAU);
    ctx.strokeStyle = darken(T.bodyMetal, 0.35);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    pill(ctx, c, 'Eyepiece view', EYE.cx, 26, { variant: 'outline', size: 15, display: true });
    const statusLabel = this.setting === 'Electron beam'
      ? 'Two crisp viruses'
      : this.setting === '5,000x zoom'
        ? '5× bigger smudge'
        : this.setting === 'Bright lamp'
          ? 'Brighter smudge'
          : this.setting === 'Dye stain'
            ? 'Blue-tinted smudge'
            : 'One grey smudge';
    pill(ctx, c, statusLabel, EYE.cx, 298, {
      variant: this.setting === 'Electron beam' ? 'solid' : 'outline',
      bg: this.setting === 'Electron beam' ? c.good : c.bgSurface,
      size: 15,
      display: true,
    });
  }

  _drawWaveMonitor(ctx, c, T, M) {
    const { x, y, w, h } = WAVE_BOX;
    quillBody(ctx, x, y, w, h, 14, c.bgSurface, { shade: 0.06, rim: 0.18, lw: 2 });
    const ink = inkOn(c, c.bgSurface);

    if (!this.showWave) {
      // Pre-observe state: visual specimen schematic with ZERO wavelength spoilers
      ctx.font = font(c, 700, 15);
      ctx.fillStyle = ink;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('Target specimen on the stage', x + 14, y + 12);

      pill(ctx, c, '1,000× light', x + w - 64, y + 22, { bg: c.raised, ink: c.label, size: 15 });

      const sx = x + 14;
      const sy = y + 38;
      const sw = w - 28;
      const sh = h - 48;
      rr(ctx, sx, sy, sw, sh, 10);
      ctx.fillStyle = T.vacuum;
      ctx.fill();

      const midX = sx + sw * 0.23;
      const midY = sy + sh / 2;
      drawVirusParticle(ctx, c, midX - 24, midY, 15, { tone: c.s5 });
      drawVirusParticle(ctx, c, midX + 24, midY, 15, { tone: c.s5 });

      // 100 nm gap bracket
      ctx.strokeStyle = lighten(c.s3, 0.35);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(midX - 9, midY + 20);
      ctx.lineTo(midX + 9, midY + 20);
      ctx.stroke();

      ctx.font = font(c, 700, 15);
      ctx.fillStyle = inkOn(c, T.vacuum);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('Two 100 nm viruses', midX + 52, midY - 11);
      ctx.font = font(c, 500, 15);
      ctx.fillStyle = alpha(inkOn(c, T.vacuum), 0.84);
      ctx.fillText('Eyepiece shows 1 grey smudge', midX + 52, midY + 13);
      return;
    }

    const isEM = this.setting === 'Electron beam';
    const isBright = this.setting === 'Bright lamp';
    const isStain = this.setting === 'Dye stain';
    const beamCol = mix(isBright ? lighten(T.lampGlow, 0.15) : T.lampGlow, T.eBeam, M.sharp);

    ctx.font = font(c, 700, 15);
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(isEM ? 'Electron wave (~0.005 nm)' : 'Visible light (~550 nm)', x + 14, y + 10);

    pill(ctx, c, isEM ? 'Wave < 100 nm' : 'Wave > 100 nm', x + w - 76, y + 20, {
      variant: 'solid',
      bg: isEM ? c.good : c.warning,
      size: 15,
    });

    // Dark vacuum wave trace sub-panel (adapted from WavelengthScene)
    const wx = x + 12;
    const wy = y + 36;
    const ww = w - 24;
    const wh = h - 46;
    rr(ctx, wx, wy, ww, wh, 8);
    ctx.fillStyle = T.vacuum;
    ctx.fill();
    ctx.strokeStyle = darken(T.darkMetal, 0.25);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const midY = wy + wh / 2;
    const gapCenter = wx + ww * 0.52;
    const barH = 44;

    // Two 100 nm virus targets with 100 nm gap between them
    const targetCol = isStain ? T.stainBlue : c.s5;
    ctx.fillStyle = alpha(targetCol, 0.34);
    rr(ctx, gapCenter - 26, midY - barH / 2, 16, barH, 6);
    ctx.fill();
    rr(ctx, gapCenter + 10, midY - barH / 2, 16, barH, 6);
    ctx.fill();
    ctx.strokeStyle = lighten(targetCol, 0.2);
    ctx.lineWidth = 2;
    rr(ctx, gapCenter - 26, midY - barH / 2, 16, barH, 6);
    ctx.stroke();
    rr(ctx, gapCenter + 10, midY - barH / 2, 16, barH, 6);
    ctx.stroke();

    // Propagating sine wave (moves left-to-right; respects reducedMotion)
    const waveLenPx = lerp(142, 13, M.sharp);
    const amp = lerp(17, 13, M.sharp) + M.bright * 5;
    const phase = reducedMotion() ? 0 : this._wavePhase;

    const drawWavePath = (g) => {
      g.beginPath();
      const steps = 160;
      for (let i = 0; i <= steps; i++) {
        const px = wx + 8 + (i / steps) * (ww - 16);
        const py = midY - Math.sin(((px - wx) / waveLenPx) * TAU - phase) * amp;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
    };
    softGlow(ctx, drawWavePath, beamCol, isBright ? 3.5 : 2.2);
    drawWavePath(ctx);
    ctx.strokeStyle = lighten(beamCol, 0.3);
    ctx.lineWidth = isBright ? 3.2 : 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Compact 100 nm gap caption at right inside monitor
    ctx.font = font(c, 700, 15);
    ctx.fillStyle = alpha(inkOn(c, T.vacuum), 0.9);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('100 nm gap', wx + ww - 8, wy + wh - 4);
  }

  _drawOpticalBench(ctx, c, T, M) {
    const { x, y, w, h } = BENCH_BOX;
    quillBody(ctx, x, y, w, h, 14, c.bgSurface, { shade: 0.06, rim: 0.18, lw: 2 });
    const ink = inkOn(c, c.bgSurface);
    const interactive = this._guard('setting');
    const isEM = this.setting === 'Electron beam';
    const isZoom = this.setting === '5,000x zoom';
    const isBright = this.setting === 'Bright lamp';
    const isStain = this.setting === 'Dye stain';
    const beamCol = mix(isBright ? lighten(T.lampGlow, 0.18) : T.lampGlow, T.eBeam, M.sharp);

    // Header row
    ctx.font = font(c, 700, 15);
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      interactive ? 'Optical bench (tap any part to test)' : 'Optical bench apparatus',
      x + 14,
      y + 10,
    );

    // Mini optical rail along bottom of apparatus area
    const railY = y + h - 38;
    quillBody(ctx, x + 14, railY, w - 28, 9, 4, T.darkMetal, { shade: 0.2, rim: 0.35, lw: 1.5 });

    // Translucent beam cone: Source -> Stage -> Lens -> Detector
    const coneA = (T.day ? 0.18 : 0.24) + M.bright * 0.16;
    ctx.save();
    ctx.fillStyle = alpha(beamCol, coneA);
    ctx.beginPath();
    ctx.moveTo(SRC_X + 12, AXIS_Y - 6);
    ctx.lineTo(STAGE_X, AXIS_Y - 18);
    ctx.lineTo(LENS_X, AXIS_Y - (isZoom ? 34 : 24));
    ctx.lineTo(DET_BOX.x + 6, AXIS_Y - (isZoom ? 36 : isEM ? 14 : 26));
    ctx.lineTo(DET_BOX.x + 6, AXIS_Y + (isZoom ? 36 : isEM ? 14 : 26));
    ctx.lineTo(LENS_X, AXIS_Y + (isZoom ? 34 : 24));
    ctx.lineTo(STAGE_X, AXIS_Y + 18);
    ctx.lineTo(SRC_X + 12, AXIS_Y + 6);
    ctx.closePath();
    ctx.fill();

    // Propagating wave-front ticks along the optical axis
    const tickSpacing = lerp(24, 9, M.sharp);
    const shift = reducedMotion() ? 0 : (this._wavePhase * 4.5) % tickSpacing;
    ctx.strokeStyle = alpha(lighten(beamCol, 0.25), 0.72);
    ctx.lineWidth = isEM ? 1.6 : 2.2;
    for (let tx = SRC_X + 20 + shift; tx < DET_BOX.x - 4; tx += tickSpacing) {
      const halfH = tx < STAGE_X ? 9 : tx < LENS_X ? 14 : (isZoom ? 22 : isEM ? 10 : 16);
      ctx.beginPath();
      ctx.moveTo(tx, AXIS_Y - halfH);
      ctx.lineTo(tx, AXIS_Y + halfH);
      ctx.stroke();
    }
    ctx.restore();

    // ---- Station 1: Source (Lamp vs Electron Gun) ----
    const srcHot = { x: x + 10, y: y + 32, w: 72, h: 142, value: isBright ? '1,000x light' : 'Bright lamp' };
    this._hotspots.push(srcHot);
    if (isEM) {
      // Compact electron gun cylinder + magnetic coil rings
      quillBody(ctx, SRC_X - 24, AXIS_Y - 22, 34, 44, 6, T.darkMetal, { lw: 2 });
      quillBody(ctx, SRC_X + 2, AXIS_Y - 14, 10, 28, 3, T.brass, { lw: 1.5 });
      softGlow(ctx, (g) => { g.beginPath(); g.arc(SRC_X - 6, AXIS_Y, 6, 0, TAU); }, T.eBeam, 3);
      quillDisc(ctx, SRC_X - 6, AXIS_Y, 6, lighten(T.eBeam, 0.2), { lw: 1.6 });
    } else {
      // Microscope lamp housing + glowing filament bulb
      quillBody(ctx, SRC_X - 24, AXIS_Y - 20, 28, 40, 7, T.darkMetal, { lw: 2 });
      const bulbR = isBright ? 12 : 9;
      softGlow(ctx, (g) => { g.beginPath(); g.arc(SRC_X + 6, AXIS_Y, bulbR, 0, TAU); }, T.lampGlow, isBright ? 6 : 3);
      quillDisc(ctx, SRC_X + 6, AXIS_Y, bulbR, lighten(T.lampGlow, isBright ? 0.35 : 0.1), { lw: 1.8 });
    }
    // Mount post to rail
    ctx.fillStyle = T.darkMetal;
    ctx.fillRect(SRC_X - 12, AXIS_Y + 20, 6, railY - (AXIS_Y + 20));

    // ---- Station 2: Specimen Stage (100 nm Virus Pair + Dye Stain Dropper) ----
    const stageHot = { x: STAGE_X - 42, y: y + 32, w: 84, h: 142, value: isStain ? '1,000x light' : 'Dye stain' };
    this._hotspots.push(stageHot);
    // Glass slide holder
    quillBody(ctx, STAGE_X - 6, AXIS_Y - 30, 12, 60, 4, T.glass, { lw: 1.8, fillAlpha: 0.72 });
    ctx.fillStyle = T.darkMetal;
    ctx.fillRect(STAGE_X - 3, AXIS_Y + 30, 6, railY - (AXIS_Y + 30));
    // Two 100 nm virus dots on the stage
    const vCol = isStain ? T.stainBlue : c.s5;
    quillDisc(ctx, STAGE_X, AXIS_Y - 12, 6, vCol, { lw: 1.5 });
    quillDisc(ctx, STAGE_X, AXIS_Y + 12, 6, vCol, { lw: 1.5 });
    if (isStain) {
      // Blue dye wash + droplet above slide
      ctx.fillStyle = alpha(T.stainBlue, 0.32);
      ctx.beginPath();
      ctx.arc(STAGE_X, AXIS_Y, 22, 0, TAU);
      ctx.fill();
      ctx.fillStyle = T.stainBlue;
      ctx.beginPath();
      ctx.moveTo(STAGE_X, AXIS_Y - 46);
      ctx.quadraticCurveTo(STAGE_X + 7, AXIS_Y - 35, STAGE_X, AXIS_Y - 31);
      ctx.quadraticCurveTo(STAGE_X - 7, AXIS_Y - 35, STAGE_X, AXIS_Y - 46);
      ctx.fill();
    }

    // ---- Station 3: Objective Lens / Aperture (5,000x zoom) ----
    const lensHot = { x: LENS_X - 40, y: y + 32, w: 80, h: 142, value: isZoom ? '1,000x light' : '5,000x zoom' };
    this._hotspots.push(lensHot);
    // Aperture jaws top & bottom (from WavelengthScene)
    quillBody(ctx, LENS_X - 18, AXIS_Y - 42, 10, 22, 3, T.darkMetal, { lw: 1.6 });
    quillBody(ctx, LENS_X - 18, AXIS_Y + 20, 10, 22, 3, T.darkMetal, { lw: 1.6 });
    if (isEM) {
      // Magnetic lens coil pair
      quillBody(ctx, LENS_X - 4, AXIS_Y - 36, 16, 16, 4, T.brass, { lw: 1.8 });
      quillBody(ctx, LENS_X - 4, AXIS_Y + 20, 16, 16, 4, T.brass, { lw: 1.8 });
    } else {
      // Slim optical glass lens (double-element look when 5,000x zoom is active)
      drawThinLens(ctx, c, LENS_X + 4, AXIS_Y, isZoom ? 74 : 58, {
        centerline: false,
        glow: isZoom,
      });
    }
    ctx.fillStyle = T.darkMetal;
    ctx.fillRect(LENS_X + 1, AXIS_Y + 34, 6, railY - (AXIS_Y + 34));

    // ---- Station 4: Airy Diffraction Detector (tap for Electron beam) ----
    const detHot = { x: DET_BOX.x - 4, y: y + 32, w: DET_BOX.w + 8, h: 142, value: 'Electron beam' };
    this._hotspots.push(detHot);
    quillBody(ctx, DET_BOX.x, DET_BOX.y, DET_BOX.w, DET_BOX.h, 10, T.darkMetal, { lw: 2, shade: 0.2 });
    const dx = DET_BOX.x + 6;
    const dy = DET_BOX.y + 6;
    const dw = DET_BOX.w - 12;
    const dh = DET_BOX.h - 12;
    ctx.save();
    rr(ctx, dx, dy, dw, dh, 6);
    ctx.fillStyle = T.vacuum;
    ctx.fill();
    ctx.clip();

    // Draw summed Airy intensity profile (1 fused hump under light vs 2 crisp peaks under electrons)
    const sep = lerp(12 * Math.min(1.35, M.scale), 20, M.sharp);
    const sigma = lerp(18 * Math.min(1.35, M.scale), 5.5, M.sharp);
    const peakGain = 0.72 + M.bright * 0.22;
    const profileCol = isStain ? lighten(T.stainBlue, 0.25) : beamCol;

    ctx.beginPath();
    const baseLineX = dx + 10;
    const maxW = dw - 20;
    for (let i = 0; i <= 80; i++) {
      const f = i / 80;
      const py = dy + 6 + f * (dh - 12);
      const cy = dy + dh / 2;
      const g1 = Math.exp(-0.5 * Math.pow((py - (cy - sep)) / sigma, 2));
      const g2 = Math.exp(-0.5 * Math.pow((py - (cy + sep)) / sigma, 2));
      const val = Math.min(1, (g1 + g2) * 0.62 * peakGain);
      const px = baseLineX + val * maxW;
      if (i === 0) ctx.moveTo(baseLineX, py);
      ctx.lineTo(px, py);
    }
    ctx.lineTo(baseLineX, dy + dh - 6);
    ctx.closePath();
    ctx.fillStyle = alpha(profileCol, 0.34);
    ctx.fill();
    ctx.strokeStyle = lighten(profileCol, 0.28);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Small label inside detector screen
    ctx.font = font(c, 700, 15);
    ctx.fillStyle = inkOn(c, T.vacuum);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(isEM ? '2 peaks' : '1 blur', dx + dw - 6, dy + 4);
    ctx.restore();

    // Clean station captions along the rail (>= 15px, zero overlap)
    ctx.font = font(c, 700, 15);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const capY = railY + 13;

    ctx.fillStyle = isBright ? c.warning : ink;
    ctx.fillText(isEM ? 'e⁻ gun' : isBright ? 'Lamp+' : 'Lamp', SRC_X, capY);

    ctx.fillStyle = isStain ? T.stainBlue : ink;
    ctx.fillText(isStain ? 'Stain' : 'Stage', STAGE_X, capY);

    ctx.fillStyle = isZoom ? c.warning : ink;
    ctx.fillText(isZoom ? '5,000×' : isEM ? 'Coils' : 'Lens', LENS_X, capY);

    ctx.fillStyle = isEM ? c.good : ink;
    ctx.fillText(isEM ? 'e⁻ split' : 'Airy blur', DET_BOX.x + DET_BOX.w / 2, capY);
  }
}
