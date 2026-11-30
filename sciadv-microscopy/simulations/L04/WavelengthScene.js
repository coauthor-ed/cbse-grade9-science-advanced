// WavelengthScene.js - L04 blk-l04-s03 (3 beats, world lever + whatIf) & blk-l04-d01 (detour, light-high-zoom).
// Grounded Quill optics stage (OpticsKit.drawLabBackdrop + drawElectronColumn):
//   Top wave monitor: 550 nm visible light down to 0.005 nm electron beam.
//   Left-to-right optical bench: two fixed-gap point sources -> constant aperture opening ->
//   vertical diffraction detector screen (ZERO cartoon-face layout, ZERO fake canvas slider).
//   Beat 0: zoom sweep scales overlapping blur discs still fused (0.65 s).
//   Beat 1: wave smoothly shortens 550 nm -> 0.005 nm (0.7 s), tightening discs until split (u >= 0.42).
//   Beat 2: fades in electron column cutaway inset (0.5 s) lighting filament, coils, vacuum.
//   Detour (light-high-zoom): animates 1,000× -> 5,000× fused stretch (0.6 s).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, inkOn, clamp, clamp01, lerp, inOutSine, rr, pill, leader, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TONES, quillBody, quillDisc, softGlow, drawLabBackdrop, drawElectronColumn,
} from '../shared/OpticsKit.js';

const MAP_3 = [0, 1, 2].map((i) => [{ idx: i, dwellMs: null }]);
const MAP_1 = [[{ idx: 0, dwellMs: null }]];

const NM_MAX = 550;
const NM_MIN = 0.005;
const ZOOM_MIN = 1000;
const ZOOM_MAX = 5000;
const SPLIT_U = 0.42;

// Layout constants (680 x 350 design px, aspect 1.94 so 390 phone stays >= 285 px wide, >= 28 px labels)
const WAVE_BOX = { x: 16, y: 10, w: 648, h: 74 };
const BENCH_Y = 324;
const SRC_X = 58;
const MID_Y = 196;
const SRC_HALF_GAP = 26;
const AP_X = 126;
const AP_W = 22;
const AP_TOP = 128;
const AP_BOT = 272;
const AP_HOLE_HALF = 18;

const DET = { x: 174, y: 98, w: 184, h: 184 };
const DET_CX = DET.x + DET.w / 2;
const DET_CY = DET.y + DET.h / 2;
const DISC_HALF_GAP = 20;

const RIGHT_CARD = { x: 400, y: 98, w: 264, h: 218 };
const COL_BOX = { x: 534, y: 96, w: 128, h: 226 };

const TWEEN_ZOOM_S = 0.6;
const TWEEN_WAVE_S = 0.7;
const TWEEN_COL_S = 0.5;
const TWEEN_BEAM_S = 0.55;

function nmAt(u) {
  return +(NM_MAX * Math.pow(NM_MIN / NM_MAX, clamp01(u))).toFixed(3);
}

function fmtNm(nm) {
  if (nm >= 10) return `${Math.round(nm)} nm`;
  if (nm >= 1) return `${nm.toFixed(1)} nm`;
  return `${nm.toFixed(3)} nm`;
}

function fmtZoom(z) {
  return `${Math.round(z).toLocaleString('en-US')}×`;
}

function baseRadiusAt(u) {
  return 5 + 36 * Math.pow(1 - clamp01(u), 1.65);
}

export class WavelengthScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 350;
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = { 1: MAP_1, 3: MAP_3 };
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'Optical bench comparing visible light at 550 nm with an electron beam at 0.005 nm through one fixed opening. Zoom stretches fused blur discs without separating them; shortening wavelength tightens the discs until two sharp points split apart, beside an electron column cutaway.';

  static CONTROLS = [
    { type: 'slider', id: 'wl', label: 'Beam wavelength', min: 0, max: 1, step: 0.01, value: 0 },
    { type: 'slider', id: 'zoom', label: 'Zoom', min: ZOOM_MIN, max: ZOOM_MAX, step: 500, value: ZOOM_MIN, suffix: '×' },
  ];

  static WORLDS = {
    'visible-light': {
      label: { en: 'Visible light (1,000×)' },
      params: { wl: 0, zoom: 1000 },
    },
    'light-high-zoom': {
      label: { en: 'Visible light (5,000×)' },
      params: { wl: 0, zoom: 5000 },
    },
    'electron-beam': {
      label: { en: 'Electron beam (1,000×)' },
      params: { wl: 1, zoom: 1000 },
    },
  };

  static outcome({ wl, zoom }) {
    void zoom;
    const u = clamp01(Number(wl) || 0);
    const wavelengthNm = +(550 * Math.pow(0.005 / 550, u)).toFixed(3);
    const state = u >= SPLIT_U ? 'split' : 'fused';
    return { wavelengthNm: wavelengthNm, state: state };
  }

  constructor(container, config) {
    super(container, config);
    this._u = 0;
    this._uFrom = 0;
    this._uShown = 0;
    this._uTween = 1;

    this._zoom = ZOOM_MIN;
    this._zoomFrom = ZOOM_MIN;
    this._zoomShown = ZOOM_MIN;
    this._zoomTween = 1;
    this._zoomPulse = 1; // 0..1 triangle pulse on Beat 0 visible-light demo

    this._colAlpha = 0;
    this._colFrom = 0;
    this._colTo = 0;
    this._colTween = 1;
    this._colBeamProg = 0;

    this._found = false;
    this._worldId = 'visible-light';
  }

  narrParts() {
    return {
      'wave-strip': [WAVE_BOX.x, WAVE_BOX.y, WAVE_BOX.w, WAVE_BOX.h],
      'aperture': [AP_X - 18, AP_TOP - 8, AP_W + 36, AP_BOT - AP_TOP + 16],
      'blur-discs': [DET.x, DET.y, DET.w, DET.h],
      'filament': [COL_BOX.x + 26, COL_BOX.y + 18, COL_BOX.w - 52, 48],
      'vacuum': [COL_BOX.x + 14, COL_BOX.y + 20, COL_BOX.w - 28, COL_BOX.h - 40],
      'coils': [COL_BOX.x + 16, COL_BOX.y + 78, COL_BOX.w - 32, 86],
    };
  }

  noteRows() { return []; }

  enter(stage) {
    const startDetour = this.config?.world === 'light-high-zoom' && stage === 0;
    if (startDetour) {
      this._worldId = 'light-high-zoom';
      this._u = 0;
      this._uFrom = 0;
      this._uShown = 0;
      this._uTween = 1;
      this._zoom = ZOOM_MAX;
      this._zoomFrom = ZOOM_MIN;
      this._zoomShown = ZOOM_MIN;
      this._zoomTween = 0;
      this._zoomPulse = 1;
      this._colAlpha = 0;
      this._colFrom = 0;
      this._colTo = 0;
      this._colTween = 1;
      this._colBeamProg = 0;
      this.animateFor(900);
      return;
    }

    if (stage === 0) {
      this._worldId = 'visible-light';
      this._u = 0;
      this._uFrom = 0;
      this._uShown = 0;
      this._uTween = 1;
      this._zoom = ZOOM_MIN;
      this._zoomFrom = ZOOM_MIN;
      this._zoomShown = ZOOM_MIN;
      this._zoomTween = 1;
      this._zoomPulse = 0;
      this._colAlpha = 0;
      this._colFrom = 0;
      this._colTo = 0;
      this._colTween = 1;
      this._colBeamProg = 0;
      this.worldChanged('visible-light', WavelengthScene.WORLDS['visible-light'].params, 'beat');
      this.animateFor(900);
    } else if (stage === 1) {
      this._worldId = 'electron-beam';
      this._u = 1;
      this._uFrom = 0;
      this._uShown = 0;
      this._uTween = 0;
      this._zoom = ZOOM_MIN;
      this._zoomFrom = ZOOM_MIN;
      this._zoomShown = ZOOM_MIN;
      this._zoomTween = 1;
      this._zoomPulse = 1;
      this._colAlpha = 0;
      this._colFrom = 0;
      this._colTo = 0;
      this._colTween = 1;
      this._colBeamProg = 0;
      this.worldChanged('electron-beam', WavelengthScene.WORLDS['electron-beam'].params, 'beat');
      this.animateFor(1000);
    } else {
      this._worldId = 'electron-beam';
      this._u = 1;
      this._uFrom = 1;
      this._uShown = 1;
      this._uTween = 1;
      this._zoom = ZOOM_MIN;
      this._zoomFrom = ZOOM_MIN;
      this._zoomShown = ZOOM_MIN;
      this._zoomTween = 1;
      this._zoomPulse = 1;
      this._colFrom = 0;
      this._colTo = 1;
      this._colAlpha = 0;
      this._colTween = 0;
      this._colBeamProg = 0;
      this.worldChanged('electron-beam', WavelengthScene.WORLDS['electron-beam'].params, 'beat');
      this.animateFor(1000);
    }
  }

  setWorld(id, opts = {}) {
    const W = WavelengthScene.WORLDS;
    if (!W || !W[id]) return false;
    this._worldId = id;
    const p = W[id].params;
    const nextU = clamp01(Number(p.wl) || 0);
    const nextZoom = clamp(Number(p.zoom) || ZOOM_MIN, ZOOM_MIN, ZOOM_MAX);
    this._zoomPulse = 1;

    if (id === 'light-high-zoom') {
      this._uFrom = this._uShown;
      this._u = 0;
      this._uTween = Math.abs(this._uShown - 0) > 0.01 ? 0 : 1;
      this._zoomFrom = ZOOM_MIN;
      this._zoomShown = ZOOM_MIN;
      this._zoom = ZOOM_MAX;
      this._zoomTween = 0;
    } else {
      this._uFrom = this._uShown;
      this._u = nextU;
      this._uTween = Math.abs(nextU - this._uShown) > 0.01 ? 0 : 1;
      this._zoomFrom = this._zoomShown;
      this._zoom = nextZoom;
      this._zoomTween = Math.abs(nextZoom - this._zoomShown) > 10 ? 0 : 1;
    }

    this.worldChanged(id, p, opts?.source ?? null);
    this.animateFor(1000);
    this.requestUiUpdate?.();
    return true;
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    const n = Number(v);
    if (!Number.isFinite(n)) return;
    if (id === 'wl') {
      const next = clamp01(n);
      this._u = next;
      this._uFrom = next;
      this._uShown = next;
      this._uTween = 1;
      if (next >= SPLIT_U && !this._found) {
        this._found = true;
        this.celebrate(DET_CX, DET_CY, 20);
      }
      this.animateFor(700);
    } else if (id === 'zoom') {
      const next = clamp(Math.round(n / 500) * 500, ZOOM_MIN, ZOOM_MAX);
      this._zoomPulse = 1;
      this._zoom = next;
      this._zoomFrom = next;
      this._zoomShown = next;
      this._zoomTween = 1;
      this.animateFor(700);
    }
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'wl') return this._u;
    if (id === 'zoom') return this._zoom;
    return super.getControlValue(id);
  }

  update(d) {
    if (this._uTween < 1) {
      this._uTween = Math.min(1, this._uTween + d / TWEEN_WAVE_S);
      this._uShown = lerp(this._uFrom, this._u, inOutSine(this._uTween));
    } else {
      this._uShown = this._u;
    }

    if (this._zoomPulse < 1) {
      this._zoomPulse = Math.min(1, this._zoomPulse + d / TWEEN_ZOOM_S);
      const tri = Math.sin(this._zoomPulse * Math.PI);
      this._zoomShown = lerp(ZOOM_MIN, 4400, tri);
    } else if (this._zoomTween < 1) {
      this._zoomTween = Math.min(1, this._zoomTween + d / TWEEN_ZOOM_S);
      this._zoomShown = lerp(this._zoomFrom, this._zoom, inOutSine(this._zoomTween));
    } else {
      this._zoomShown = this._zoom;
    }

    if (this._colTween < 1) {
      this._colTween = Math.min(1, this._colTween + d / TWEEN_COL_S);
      this._colAlpha = lerp(this._colFrom, this._colTo, inOutSine(this._colTween));
    } else {
      this._colAlpha = this._colTo;
    }

    if (this._colTo > 0.5 && this._colBeamProg < 1) {
      this._colBeamProg = Math.min(1, this._colBeamProg + d / TWEEN_BEAM_S);
    }
  }

  busy() {
    return this._uTween < 1
      || this._zoomTween < 1
      || this._zoomPulse < 1
      || this._colTween < 1
      || (this._colTo > 0.5 && this._colBeamProg < 1);
  }

  draw(ctx, c) {
    const T = TONES(c);
    drawLabBackdrop(ctx, c, 680, 350, { variant: 'optics', benchY: BENCH_Y });
    this._drawWaveStrip(ctx, c, T);
    this._drawSourcesAndAperture(ctx, c, T);
    this._drawDetector(ctx, c, T);
    this._drawRightSide(ctx, c, T);
  }

  _beamTone(c, T) {
    return mix(T.lampGlow, T.eBeam, clamp01(this._uShown));
  }

  _drawWaveStrip(ctx, c, T) {
    const bx = WAVE_BOX.x, by = WAVE_BOX.y, bw = WAVE_BOX.w, bh = WAVE_BOX.h;
    quillBody(ctx, bx, by, bw, bh, 12, c.bgSurface, { lw: 2.2, shade: 0.1 });

    // Wave trace sub-panel on the left
    const wx = bx + 10, wy = by + 8, ww = 356, wh = bh - 16;
    rr(ctx, wx, wy, ww, wh, 8);
    ctx.fillStyle = T.vacuum;
    ctx.fill();
    ctx.strokeStyle = darken(T.darkMetal, 0.3);
    ctx.lineWidth = 2;
    ctx.stroke();

    const beamCol = this._beamTone(c, T);
    const cycles = lerp(2.5, 22, Math.pow(clamp01(this._uShown), 1.25));
    const midY = wy + wh / 2;
    const amp = wh * 0.34;
    const drawWave = (g) => {
      g.beginPath();
      const steps = 160;
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const px = wx + 10 + f * (ww - 20);
        const py = midY - Math.sin(f * cycles * Math.PI * 2) * amp;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
    };
    softGlow(ctx, drawWave, beamCol, 2.5);
    drawWave(ctx);
    ctx.strokeStyle = lighten(beamCol, 0.25);
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Right readout inside wave strip (>= 28 px bold!)
    const rx = wx + ww + 12;
    const rw = bx + bw - rx - 10;
    const nm = nmAt(this._uShown);
    const kindTxt = this._uShown < 0.2 ? 'Visible light' : (this._uShown >= 0.8 ? 'Electron beam' : 'Shorter wave');
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 30, true);
    ctx.fillStyle = c.label;
    ctx.fillText(fmtNm(nm), rx + rw / 2, by + 24);
    ctx.font = font(c, 700, 28);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(kindTxt, rx + rw / 2, by + 56);
    ctx.restore();
  }

  _drawSourcesAndAperture(ctx, c, T) {
    const beamCol = this._beamTone(c, T);
    const sy0 = MID_Y - SRC_HALF_GAP;
    const sy1 = MID_Y + SRC_HALF_GAP;

    // Translucent light/electron cones from both point sources through the single opening
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(SRC_X, sy0);
    ctx.lineTo(AP_X + AP_W / 2, MID_Y - AP_HOLE_HALF);
    ctx.lineTo(DET.x + 8, DET.y + 42);
    ctx.lineTo(DET.x + 8, DET.y + DET.h - 42);
    ctx.lineTo(AP_X + AP_W / 2, MID_Y + AP_HOLE_HALF);
    ctx.lineTo(SRC_X, sy1);
    ctx.closePath();
    ctx.fillStyle = alpha(beamCol, T.day ? 0.18 : 0.22);
    ctx.fill();
    ctx.restore();

    // Two fixed-gap point sources
    for (const sy of [sy0, sy1]) {
      softGlow(ctx, (g) => { g.beginPath(); g.arc(SRC_X, sy, 9, 0, Math.PI * 2); }, beamCol, 4);
      quillDisc(ctx, SRC_X, sy, 9.5, beamCol, { lw: 2 });
    }

    // Fixed-gap bracket left of sources
    ctx.save();
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(SRC_X - 20, sy0);
    ctx.lineTo(SRC_X - 28, sy0);
    ctx.lineTo(SRC_X - 28, sy1);
    ctx.lineTo(SRC_X - 20, sy1);
    ctx.stroke();
    ctx.restore();

    // Aperture plate (top & bottom solid baffle jaws with fixed opening in middle)
    const jawTopH = (MID_Y - AP_HOLE_HALF) - AP_TOP;
    const jawBotY = MID_Y + AP_HOLE_HALF;
    const jawBotH = AP_BOT - jawBotY;
    quillBody(ctx, AP_X, AP_TOP, AP_W, jawTopH, 6, T.darkMetal, { side: true, lw: 2.2 });
    quillBody(ctx, AP_X, jawBotY, AP_W, jawBotH, 6, T.darkMetal, { side: true, lw: 2.2 });
    // Slim brass aperture lip markers at top and bottom of opening
    quillBody(ctx, AP_X - 2, MID_Y - AP_HOLE_HALF - 5, AP_W + 4, 6, 2, T.brass, { lw: 1.4 });
    quillBody(ctx, AP_X - 2, MID_Y + AP_HOLE_HALF - 1, AP_W + 4, 6, 2, T.brass, { lw: 1.4 });

    // Clean >= 28 px pills (zero overlap!)
    pill(ctx, c, '2 points', 74, 304, { align: 'center', size: 28, bg: c.bgSurface, ink: c.label });
    leader(ctx, 60, 284, SRC_X, sy1 + 12, alpha(c.labelMuted, 0.72), 2);
    pill(ctx, c, 'Slit', AP_X + AP_W / 2, 105, { align: 'center', size: 28, bg: c.bgSurface, ink: c.label });
  }

  _drawDetector(ctx, c, T) {
    const beamCol = this._beamTone(c, T);
    // Quill bezel frame
    quillBody(ctx, DET.x, DET.y, DET.w, DET.h, 14, T.darkMetal, { lw: 2.4, shade: 0.2 });

    // Dark clipped interior field
    const pad = 10;
    const ix = DET.x + pad, iy = DET.y + pad, iw = DET.w - pad * 2, ih = DET.h - pad * 2;
    ctx.save();
    rr(ctx, ix, iy, iw, ih, 8);
    ctx.fillStyle = T.vacuum;
    ctx.fill();
    ctx.clip();

    const zFrac = clamp01((this._zoomShown - ZOOM_MIN) / (ZOOM_MAX - ZOOM_MIN));
    const zScale = lerp(1.0, 1.44, zFrac);
    const halfSep = DISC_HALF_GAP * zScale;
    const discR = baseRadiusAt(this._uShown) * zScale;
    const ys = [DET_CY - halfSep, DET_CY + halfSep];

    // Overlapping diffraction blur discs + faint diffraction rings
    for (const dy of ys) {
      const grad = ctx.createRadialGradient(DET_CX, dy, 0, DET_CX, dy, discR);
      grad.addColorStop(0, alpha(lighten(beamCol, 0.35), 0.94));
      grad.addColorStop(0.45, alpha(beamCol, 0.48));
      grad.addColorStop(1, alpha(beamCol, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(DET_CX, dy, discR, 0, Math.PI * 2);
      ctx.fill();

      if (discR > 12) {
        ctx.strokeStyle = alpha(lighten(beamCol, 0.25), 0.28);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(DET_CX, dy, discR * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Crisp bright point core once separated
      if (this._uShown >= SPLIT_U) {
        const coreA = clamp01((this._uShown - SPLIT_U) / 0.25);
        ctx.beginPath();
        ctx.arc(DET_CX, dy, Math.max(4.5, discR * 0.32), 0, Math.PI * 2);
        ctx.fillStyle = alpha(lighten(beamCol, 0.72), 0.9 * coreA);
        ctx.fill();
      }
    }
    ctx.restore();

    // Status pill cleanly below detector (>= 28 px)
    const isSplit = this._uShown >= SPLIT_U;
    const statusTxt = isSplit ? 'Split (2 dots)' : 'Fused smudge';
    const pillBg = isSplit ? c.good : c.warning;
    pill(ctx, c, statusTxt, DET_CX, 312, { align: 'center', size: 28, bg: pillBg, ink: inkOn(c, pillBg) });
  }

  _drawRightSide(ctx, c, T) {
    const colA = clamp01(this._colAlpha);

    // Beats 0 & 1 (and detour): crisp zoom telemetry card (fades out cleanly as Beat 2 column fades in)
    if (colA < 0.98) {
      ctx.save();
      ctx.globalAlpha *= (1 - colA);
      const rx = RIGHT_CARD.x, ry = RIGHT_CARD.y, rw = RIGHT_CARD.w, rh = RIGHT_CARD.h;
      quillBody(ctx, rx, ry, rw, rh, 12, c.bgSurface, { lw: 2.2, shade: 0.1 });

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font(c, 700, 28);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText('Zoom', rx + rw / 2, ry + 28);

      ctx.font = font(c, 800, 34, true);
      ctx.fillStyle = c.label;
      ctx.fillText(fmtZoom(this._zoomShown), rx + rw / 2, ry + 68);

      // Zoom fill bar (pure readout, NOT a fake slider!)
      const barX = rx + 22, barY = ry + 98, barW = rw - 44, barH = 16;
      rr(ctx, barX, barY, barW, barH, 8);
      ctx.fillStyle = c.bgDeep;
      ctx.fill();
      ctx.strokeStyle = c.stroke;
      ctx.lineWidth = 2;
      ctx.stroke();

      const zFrac = clamp01((this._zoomShown - ZOOM_MIN) / (ZOOM_MAX - ZOOM_MIN));
      const fillW = Math.max(18, barW * (0.2 + 0.8 * zFrac));
      rr(ctx, barX, barY, fillW, barH, 8);
      ctx.fillStyle = this._beamTone(c, T);
      ctx.fill();

      // Clear optical verdict line inside card (live formatted wavelength!)
      const isSplit = this._uShown >= SPLIT_U;
      const line1 = isSplit ? 'Gap opens' : 'Same blur,';
      const line2 = isSplit ? `at ${fmtNm(nmAt(this._uShown))}` : 'only bigger';
      ctx.font = font(c, 700, 28);
      ctx.fillStyle = isSplit ? c.good : c.label;
      ctx.fillText(line1, rx + rw / 2, ry + 148);
      ctx.fillText(line2, rx + rw / 2, ry + 184);
      ctx.restore();
    }

    // Beat 2: grounded OpticsKit electron column cutaway inset fading in smoothly (0.5 s)
    if (colA > 0.02) {
      ctx.save();
      ctx.globalAlpha *= colA;
      const col = drawElectronColumn(ctx, c, COL_BOX.x, COL_BOX.y, COL_BOX.w, COL_BOX.h, {
        mode: 'tem',
        beamProgress: this._colBeamProg,
      });

      // Three crisp >= 28 px labels anchored to filament, coils, vacuum (zero overlap!)
      const lblX = 522;
      pill(ctx, c, 'Filament', lblX, 128, { align: 'right', size: 28, bg: c.bgSurface, ink: c.label });
      leader(ctx, lblX + 4, 128, col.anchors.emitter.x - 10, col.anchors.emitter.y, alpha(c.labelMuted, 0.8), 2);

      pill(ctx, c, 'Coils', lblX, 198, { align: 'right', size: 28, bg: c.bgSurface, ink: c.label });
      leader(ctx, lblX + 4, 198, COL_BOX.x + 26, col.anchors.coils.y + 12, alpha(c.labelMuted, 0.8), 2);

      pill(ctx, c, 'Vacuum', lblX, 268, { align: 'right', size: 28, bg: c.bgSurface, ink: c.label });
      leader(ctx, lblX + 4, 268, col.anchors.vacuum.x + 8, col.anchors.vacuum.y + 52, alpha(c.labelMuted, 0.8), 2);
      ctx.restore();
    }
  }

  testState() {
    const out = WavelengthScene.outcome({ wl: this._uShown, zoom: this._zoomShown });
    return {
      stage: this.stage,
      world: this._worldId,
      wl: Number(this._uShown.toFixed(3)),
      zoom: Math.round(this._zoomShown),
      wavelengthNm: out.wavelengthNm,
      state: out.state,
      columnAlpha: Number(this._colAlpha.toFixed(2)),
      found: this._found,
    };
  }
}
