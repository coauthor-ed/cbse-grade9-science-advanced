// ContrastModesScene.js - L03 blk-l03-s03 (explain, 3 beats), q-l03-g01 (predict-grid setup),
// and blk-l03-d01 (detour refuting stains-show-true-colour).
// Uses SpecimenKit.drawCheekCell at MATCHED 400× scale across all 4 modes:
// Brightfield (faint ghost), Phase contrast (bright/dark halo, alive), Fluorescence
// (jet-black field + glowing nuclei, not alive), and Stain (crisp cobalt-blue nucleus, not alive).
// Host `Switch the world` bar drives WORLDS — zero duplicate internal buttons.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, inkOn, clamp01, inOutSine, rr, pill, font, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import { TONES, quillDisc, drawLabBackdrop, drawScaleField } from '../shared/OpticsKit.js';
import { drawCheekCell, cheekFieldBg } from '../shared/SpecimenKit.js';

const TAU = Math.PI * 2;
const CX = 340, CY = 264, FIELD_R = 176;
const MORPH_S = 0.6;
const DETOUR_S = 0.78;

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const MAP_1 = [[{ idx: 0, dwellMs: null }]];

const MODE_META = {
  bright: { worldId: 'brightfield', title: 'Brightfield', alive: true },
  phase: { worldId: 'phase', title: 'Phase contrast', alive: true },
  fluor: { worldId: 'fluorescence', title: 'Fluorescence', alive: false },
  stain: { worldId: 'stain', title: 'Stain', alive: false },
};

// Replicates SpecimenKit's cluster layout so detour dye swatches (safranin pink-red, iodine brown)
// morph seamlessly across the exact same cheek cells before settling on methylene-blue stain.
function cheekPath(ctx, cx, cy, rx, ry, rot) {
  ctx.beginPath();
  const steps = 16;
  const lobes = [1.0, 0.94, 1.04, 0.96, 0.9, 1.03, 1.06, 0.95, 0.91, 1.02, 1.05, 0.94, 0.92, 1.04, 0.97, 0.95];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * TAU;
    const rad = lobes[i % steps];
    const lx = Math.cos(t) * rx * rad;
    const ly = Math.sin(t) * ry * rad;
    const wx = cx + lx * Math.cos(rot) - ly * Math.sin(rot);
    const wy = cy + lx * Math.sin(rot) + ly * Math.cos(rot);
    if (i === 0) ctx.moveTo(wx, wy);
    else {
      const prevT = ((i - 0.5) / steps) * TAU;
      const pRad = (lobes[(i - 1) % steps] + rad) * 0.52;
      const px = Math.cos(prevT) * rx * pRad;
      const py = Math.sin(prevT) * ry * pRad;
      ctx.quadraticCurveTo(
        cx + px * Math.cos(rot) - py * Math.sin(rot),
        cy + px * Math.sin(rot) + py * Math.cos(rot),
        wx, wy
      );
    }
  }
  ctx.closePath();
}

function drawTintedStainCluster(ctx, c, cx, cy, r, dyeCol) {
  const cells = [
    { ox: -0.26 * r, oy: -0.18 * r, rx: 0.34 * r, ry: 0.25 * r, rot: -0.3 },
    { ox: 0.26 * r, oy: 0.22 * r, rx: 0.31 * r, ry: 0.24 * r, rot: 0.42 },
    { ox: 0.02 * r, oy: 0.01 * r, rx: 0.4 * r, ry: 0.3 * r, rot: 0.14 },
  ];
  const rnd = mulberry32(42);
  for (const cell of cells) {
    const x = cx + cell.ox;
    const y = cy + cell.oy;
    const nucX = x + cell.rx * 0.12;
    const nucY = y - cell.ry * 0.06;
    const nucR = Math.min(cell.rx, cell.ry) * 0.27;
    cheekPath(ctx, x, y, cell.rx, cell.ry, cell.rot);
    ctx.fillStyle = alpha(dyeCol, 0.24);
    ctx.fill();
    ctx.strokeStyle = darken(dyeCol, 0.22);
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = alpha(dyeCol, 0.35);
    for (let i = 0; i < 8; i++) {
      const gx = x + (rnd() - 0.5) * cell.rx * 1.1;
      const gy = y + (rnd() - 0.5) * cell.ry * 1.0;
      ctx.beginPath();
      ctx.arc(gx, gy, Math.max(1.6, nucR * 0.14), 0, TAU);
      ctx.fill();
    }
    quillDisc(ctx, nucX, nucY, nucR, dyeCol, { shade: 0.22, rim: 0.45, lw: 2 });
    ctx.beginPath();
    ctx.arc(nucX - nucR * 0.18, nucY - nucR * 0.1, nucR * 0.25, 0, TAU);
    ctx.fillStyle = darken(dyeCol, 0.52);
    ctx.fill();
  }
}

export class ContrastModesScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 520;
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = { 3: MAP_3, 1: MAP_1, [Number.MAX_SAFE_INTEGER]: MAP_1 };
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS = [];
  static ARIA_LABEL = 'Circular 400× microscope field showing the same cheek cells switched between brightfield, phase contrast, fluorescence, and methylene-blue stain, with a living status badge.';
  static WORLDS = {
    brightfield: { label: { en: 'Brightfield' }, params: { mode: 'bright' } },
    phase: { label: { en: 'Phase contrast' }, params: { mode: 'phase' } },
    fluorescence: { label: { en: 'Fluorescence' }, params: { mode: 'fluor' } },
    stain: { label: { en: 'Stain' }, params: { mode: 'stain' } },
  };

  constructor(container, config) {
    super(container, config);
    this._mode = 'bright';
    this._fromMode = 'bright';
    this._blend = 1;
    this._pulse = 1;
    this._detourCycle = false;
    this._detourProg = 1;
    this._gridRevealed = false;
    this._initialWorld = config?.world ?? null;
  }

  _isSetupHost() {
    return this.hostRole === 'setup' || this.config?.hostRole === 'setup' || this.config?.role === 'setup';
  }

  _isBlindSetup() {
    return this._isSetupHost() && !this._gridRevealed;
  }

  _isDetourMount() {
    return !this._isSetupHost() && this._initialWorld === 'stain' && (this.beats === 1 || this.beats == null);
  }

  noteRows() { return []; }

  narrParts() {
    const fieldBox = [CX - FIELD_R, CY - FIELD_R, FIELD_R * 2, FIELD_R * 2];
    return {
      'phase-field': fieldBox,
      'fluor-field': fieldBox,
      'stain-field': fieldBox,
      'living-tag': [196, 464, 288, 48],
    };
  }

  _transitionTo(nextMode, fromMode = null) {
    this._detourCycle = false;
    this._detourProg = 1;
    this._fromMode = fromMode ?? this._mode;
    this._mode = nextMode;
    this._blend = 0;
    this._pulse = 0;
    this.animateFor(850);
  }

  enter(stage) {
    const W = this.constructor.WORLDS;
    if (this._isBlindSetup()) {
      this._detourCycle = false;
      this._detourProg = 1;
      this._mode = 'bright';
      this._fromMode = 'bright';
      this._blend = 1;
      this._pulse = 0;
      this.animateFor(600);
      return;
    }

    if (this._isDetourMount()) {
      // Detour blk-l03-d01: quick dye-swatch cycle (safranin -> iodine -> phase -> methylene blue),
      // settling deterministically on 'stain' with 'Not alive' held throughout.
      this._mode = 'stain';
      this._fromMode = 'phase';
      this._blend = 1;
      this._detourCycle = true;
      this._detourProg = 0;
      this._pulse = 0;
      this.worldChanged?.('stain', W.stain.params, 'beat');
      this.animateFor(1000);
      return;
    }

    // 3-beat spine blk-l03-s03: deterministic morph on every beat land
    if (stage === 0) {
      this._transitionTo('phase', 'bright');
      this.worldChanged?.('phase', W.phase.params, 'beat');
    } else if (stage === 1) {
      this._transitionTo('fluor', 'phase');
      this.worldChanged?.('fluorescence', W.fluorescence.params, 'beat');
    } else {
      this._transitionTo('stain', 'fluor');
      this.worldChanged?.('stain', W.stain.params, 'beat');
    }
  }

  setWorld(id, opts = {}) {
    const W = this.constructor.WORLDS;
    if (!W || !W[id]) return false;
    if (opts?.source === 'grid' || id !== 'brightfield') {
      this._gridRevealed = true;
    }
    if (this._isBlindSetup() && id === 'brightfield' && opts?.source !== 'grid') {
      this._mode = 'bright';
      this._fromMode = 'bright';
      this._blend = 1;
      this._pulse = 0;
      this.worldChanged?.(id, W[id].params, opts?.source);
      this.animateFor(600);
      return true;
    }
    if (id === 'stain' && opts?.source !== 'user' && opts?.source !== 'grid' && this._isDetourMount()) {
      this._initialWorld = 'stain';
      this._mode = 'stain';
      this._fromMode = 'phase';
      this._detourCycle = true;
      this._detourProg = 0;
      this._pulse = 0;
      this.worldChanged?.(id, W[id].params, opts?.source);
      this.animateFor(1000);
      return true;
    }
    return super.setWorld(id, opts);
  }

  applyWorldParams(rest) {
    const next = rest?.mode;
    if (!next || !MODE_META[next]) return;
    if (next !== this._mode) {
      this._transitionTo(next, this._mode);
    } else {
      this._pulse = 0;
      this.animateFor(650);
    }
  }

  update(d) {
    if (this._blend < 1) {
      this._blend = Math.min(1, this._blend + d / MORPH_S);
    }
    if (this._pulse < 1) {
      this._pulse = Math.min(1, this._pulse + d / MORPH_S);
    }
    if (this._detourCycle) {
      this._detourProg = Math.min(1, this._detourProg + d / DETOUR_S);
      if (this._detourProg >= 1) this._detourCycle = false;
    }
  }

  busy() {
    return this._blend < 1 || this._pulse < 1 || this._detourCycle;
  }

  testState() {
    const meta = MODE_META[this._mode] || MODE_META.bright;
    return {
      stage: this.stage,
      mode: this._mode,
      world: meta.worldId,
      mag: '400×',
      stained: this._mode === 'stain',
      alive: meta.alive,
      tag: meta.alive ? 'alive' : 'not alive',
      blindSetup: this._isBlindSetup(),
    };
  }

  draw(ctx, c) {
    const T = TONES(c);
    const u = inOutSine(this._blend);
    const meta = MODE_META[this._mode] || MODE_META.bright;

    // Interpolated optical field background during mode morph
    let fieldBg;
    if (this._detourCycle && this._detourProg < 1) {
      const p = this._detourProg;
      const phaseBg = cheekFieldBg(c, 'phase', 1.0);
      const stainBg = cheekFieldBg(c, 'stain', 1.0);
      fieldBg = p > 0.5 && p < 0.78 ? phaseBg : stainBg;
    } else if (this._blend < 0.999 && this._fromMode) {
      fieldBg = mix(cheekFieldBg(c, this._fromMode, 1.0), cheekFieldBg(c, this._mode, 1.0), u);
    } else {
      fieldBg = cheekFieldBg(c, this._mode, 1.0);
    }
    const fieldInk = inkOn(c, fieldBg);

    drawLabBackdrop(ctx, c, 680, 520, { variant: 'optics', benchY: 470 });

    // Subtle mode-switch confirmation ring around eyepiece barrel during 0.6 s morph
    if (this._pulse < 1) {
      const k = inOutSine(this._pulse);
      const ringCol = this._mode === 'fluor' ? T.fluorGlow : this._mode === 'stain' ? T.stainBlue : c.accent;
      ctx.save();
      ctx.beginPath();
      ctx.arc(CX, CY, FIELD_R + 12 + 16 * k, 0, TAU);
      ctx.strokeStyle = alpha(ringCol, 0.55 * (1 - k));
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    // Single hero 400× eyepiece field — matched 400× scale across all 4 modes!
    drawScaleField(ctx, c, CX, CY, FIELD_R, {
      fieldMm: 0.2,
      showScaleBar: false,
      fieldBg,
      drawInside: (g) => {
        if (this._detourCycle && this._detourProg < 1) {
          const p = this._detourProg;
          if (p < 0.28) {
            // Safranin pink-red dye
            drawTintedStainCluster(g, c, CX, CY, FIELD_R * 0.94, mix(c.s6, c.s8, 0.3));
          } else if (p < 0.52) {
            // Iodine warm amber-brown dye
            drawTintedStainCluster(g, c, CX, CY, FIELD_R * 0.94, T.specimenWarm);
          } else if (p < 0.76) {
            // Colourless phase contrast
            drawCheekCell(g, c, CX, CY, FIELD_R * 0.94, {
              mode: 'phase',
              lamp: 1.0,
              mag: 1.0,
              cluster: true,
              drawField: false,
            });
          } else {
            // Settles cleanly into methylene-blue stain
            drawCheekCell(g, c, CX, CY, FIELD_R * 0.94, {
              mode: 'stain',
              fromMode: 'phase',
              blend: clamp01((p - 0.76) / 0.24),
              lamp: 1.0,
              mag: 1.0,
              cluster: true,
              drawField: false,
            });
          }
        } else {
          drawCheekCell(g, c, CX, CY, FIELD_R * 0.94, {
            mode: this._mode,
            fromMode: this._fromMode,
            blend: u,
            lamp: 1.0,
            mag: 1.0,
            cluster: true,
            drawField: true,
          });
        }

        // Calibrated 50 µm scale bar at matched 400× scale (flips ink cleanly on jet-black fluorescence)
        const barW = FIELD_R * 0.5;
        const bx0 = CX - barW / 2;
        const by = CY + FIELD_R - 46;
        const pillW = barW + 44;
        rr(g, CX - pillW / 2, by - 32, pillW, 46, 10);
        g.fillStyle = alpha(fieldBg, 0.84);
        g.fill();
        g.strokeStyle = alpha(fieldInk, 0.82);
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(bx0, by + 4); g.lineTo(bx0 + barW, by + 4);
        g.moveTo(bx0, by - 2); g.lineTo(bx0, by + 10);
        g.moveTo(bx0 + barW, by - 2); g.lineTo(bx0 + barW, by + 10);
        g.stroke();
        g.font = font(c, 700, 26, true);
        g.fillStyle = alpha(fieldInk, 0.88);
        g.textAlign = 'center';
        g.textBaseline = 'bottom';
        g.fillText('50 µm', CX, by - 4);
      },
    });

    // Top-left active mode label (>= 26 design px; updates with detour swatch if cycling)
    let modeTitle = meta.title;
    if (this._detourCycle && this._detourProg < 1) {
      modeTitle = this._detourProg < 0.28
        ? 'Safranin dye'
        : this._detourProg < 0.52
          ? 'Iodine dye'
          : this._detourProg < 0.76
            ? 'Phase contrast'
            : 'Methylene blue';
    }
    const modeBg = this._mode === 'fluor'
      ? darken(T.fluorGlow, 0.22)
      : this._mode === 'stain'
        ? T.stainBlue
        : this._mode === 'phase'
          ? c.accent
          : c.bgSurface;
    pill(ctx, c, modeTitle, 20, 38, { align: 'left', size: 26, bg: modeBg, ink: inkOn(c, modeBg) });

    // Top-right matched magnification pill across all 4 modes
    pill(ctx, c, '400×', 660, 38, { align: 'right', size: 26, bg: c.bgSurface, ink: c.label });

    // Bottom badge: neutral caption on blind predict-grid setup; Living: Alive / Not alive otherwise (focus.living-tag)
    if (this._isBlindSetup()) {
      pill(ctx, c, 'Same cheek cells', CX, 488, { align: 'center', size: 26, bg: c.bgSurface, ink: c.label });
    } else {
      const alive = meta.alive && !this._detourCycle;
      const tagBg = alive ? c.good : c.bad;
      const tagTxt = alive ? 'Living: Alive' : 'Living: Not alive';
      pill(ctx, c, tagTxt, CX, 488, { align: 'center', size: 26, bg: tagBg, ink: inkOn(c, tagBg) });
    }
  }
}
