// ElectronPathScene.js - L04 blk-l04-s05 (3 beats + world lever + breakIt g-em-refusal)
// and blk-l04-d02 (1-beat vacuum refutation detour).
// Grounded lab column (OpticsKit.drawElectronColumn):
// - TEM mode (tem-valid): straight/diverging electron rays pass through 50–90 nm slice onto
//   phosphor screen (NO 90 deg kink!), building a flat 2D interior micrograph (0.7 s).
// - SEM mode (sem-valid): beam sweeps gold-palladium coated mount; amber reflected electrons
//   bounce to side detector strictly INSIDE vacuum chamber wall, building 3D surface (0.7 s).
// - Interactive breakIt (g-em-refusal): specimen picker + Run beam. Thick block on TEM halts
//   beam dark (refused=1, thick-on-tem); live drop boils & collapses in vacuum (refused=1,
//   live-in-vacuum, 0.6 s). Host Switch the world bar drives TEM/SEM (never duplicated).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, inkOn, clamp01, lerp, inOutSine, rr, pill, leader, font, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import {
  TONES, quillBody, quillDisc, drawLabBackdrop, drawElectronColumn, drawRaySegment,
} from '../shared/OpticsKit.js';

const TAU = Math.PI * 2;
const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const MAP_1 = [[{ idx: 3, dwellMs: null }]];

// Design layout (680 x 340, aspect 2.00 so 390 phone stays >= 285 px wide & >= 12 px labels)
const BENCH_Y = 314;
const COL = { x: 18, y: 12, w: 256, h: 302 };
const MONITOR = { x: 292, y: 54, w: 372, h: 152 };
const PICKER = { x: 292, y: 214, w: 372, h: 106 };

const BEAM_ANIM_S = 0.7;
const BOIL_ANIM_S = 0.6;
const SWITCH_ANIM_S = 0.5;
const PULSE_ANIM_S = 0.55;

const SPECIMENS = [
  { id: 'thin-slice', short: 'Thin slice', sub: '50–90 nm', detail: 'Ultra-thin slice (50–90 nm)' },
  { id: 'coated-whole', short: 'Coat mount', sub: 'Au-Pd coat', detail: 'Coated whole mount' },
  { id: 'thick-block', short: 'Thick block', sub: 'Unsectioned', detail: 'Thick unsectioned block' },
  { id: 'live-drop', short: 'Live drop', sub: 'Water mount', detail: 'Living cell in water' },
];

// Deterministic SEM 3D surface relief mounds
const SEM_BUMPS = (() => {
  const rnd = mulberry32(19);
  const out = [];
  for (let row = 0; row < 4; row++) {
    const n = 5 + (row % 2);
    for (let i = 0; i < n; i++) {
      out.push({
        row,
        fx: (i + 0.55 + (rnd() - 0.5) * 0.35) / n,
        fy: (row + 0.5 + (rnd() - 0.5) * 0.28) / 4,
        r: 9 + rnd() * 6,
      });
    }
  }
  return out;
})();

const BOIL_BUBBLES = (() => {
  const rnd = mulberry32(43);
  return Array.from({ length: 12 }, (_, i) => ({
    dx: (rnd() - 0.5) * 62,
    rise: 28 + rnd() * 62,
    r: 3.5 + rnd() * 4.5,
    delay: (i % 4) * 0.1,
  }));
})();

export class ElectronPathScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 340;
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = { 3: MAP_3, 1: MAP_1 };
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'Electron microscope column inside a vacuum chamber. In TEM mode a straight diverging beam passes through an ultra-thin slice onto a glowing screen; in SEM mode the beam sweeps a coated mount and reflected electrons hit an internal side detector. A specimen picker and Run beam control test thick-block and living-drop refusals.';

  static CONTROLS = [
    {
      type: 'select',
      id: 'specimen',
      label: 'Specimen',
      value: 'thin-slice',
      options: [
        { value: 'thin-slice', label: 'Thin slice (50–90 nm)' },
        { value: 'coated-whole', label: 'Coated whole mount' },
        { value: 'thick-block', label: 'Thick block' },
        { value: 'live-drop', label: 'Living drop' },
      ],
    },
    { type: 'button', id: 'run', label: 'Run beam' },
  ];

  static WORLDS = {
    'tem-valid': {
      label: { en: 'TEM · through slice' },
      params: { mode: 'tem', specimen: 'thin-slice' },
    },
    'sem-valid': {
      label: { en: 'SEM · surface sweep' },
      params: { mode: 'sem', specimen: 'coated-whole' },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._mode = 'tem';
    this._specimen = 'thin-slice';
    this._refused = 0;
    this._refusalKind = 'none';
    this._hasRun = true;
    this._beamProg = 1;
    this._scanPhase = 0.14;
    this._boilProg = 0;
    this._switchProg = 1;
    this._pickerPulse = 1;
    this._benchIntro = 1;
    this._hitBoxes = [];
    this._anchors = null;
  }

  _isDetourMount() {
    return (this.stage === 3 || this.beatCount === 1) && this.hostRole !== 'setup' && this.config?.role !== 'setup';
  }

  noteRows() { return []; }

  narrParts() {
    const a = this._anchors || {
      emitter: { x: COL.x + COL.w / 2, y: COL.y + 44 },
      specimen: { x: COL.x + COL.w / 2, y: COL.y + (this._mode === 'tem' ? 254 : 350) },
      screen: { x: COL.x + COL.w / 2, y: COL.y + COL.h - 36 },
      detector: { x: COL.x + COL.w - 46, y: COL.y + 314 },
      vacuum: { x: COL.x + 50, y: COL.y + 84 },
    };
    const beamH = Math.max(80, (this._mode === 'tem' ? a.screen.y : a.specimen.y) - a.emitter.y);
    return {
      'tem-beam': [a.emitter.x - 44, a.emitter.y, 88, beamH],
      'sem-beam': [a.emitter.x - 44, a.emitter.y, 88, Math.max(80, a.specimen.y - a.emitter.y)],
      'specimen': [a.specimen.x - 58, a.specimen.y - 26, 116, 52],
      'screen': [MONITOR.x, MONITOR.y, MONITOR.w, MONITOR.h],
      'detector': [a.detector.x - 30, a.detector.y - 28, 60, 56],
      'vacuum': [COL.x + 18, COL.y + 20, COL.w - 36, COL.h - 40],
      'specimen-picker': [PICKER.x, PICKER.y, PICKER.w, PICKER.h],
    };
  }

  _evalRefusal(mode, specimen) {
    if (specimen === 'live-drop') return { refused: 1, kind: 'live-in-vacuum' };
    if (mode === 'tem' && (specimen === 'thick-block' || specimen === 'coated-whole')) {
      return { refused: 1, kind: 'thick-on-tem' };
    }
    return { refused: 0, kind: 'none' };
  }

  _runBeam() {
    const verdict = this._evalRefusal(this._mode, this._specimen);
    this._hasRun = true;
    this._refused = verdict.refused;
    this._refusalKind = verdict.kind;
    this._beamProg = 0;
    this._boilProg = 0;
    this._scanPhase = 0.14;
    if (verdict.kind === 'live-in-vacuum') {
      this.animateFor(Math.round((BOIL_ANIM_S + 0.35) * 1000));
    } else {
      this.animateFor(Math.round((BEAM_ANIM_S + 0.35) * 1000));
    }
    this.requestUiUpdate?.();
  }

  enter(stage) {
    const W = this.constructor.WORLDS;
    this._scanPhase = 0.14;
    if (this._isDetourMount()) {
      // Detour blk-l04-d02: animated live-drop boiling collapse in vacuum (0.6 s)
      this._mode = 'tem';
      this._specimen = 'live-drop';
      this._switchProg = 1;
      this._pickerPulse = 1;
      this._benchIntro = 1;
      this._runBeam();
      return;
    }

    if (stage === 0) {
      this._mode = 'tem';
      this._specimen = 'thin-slice';
      this._switchProg = 1;
      this._pickerPulse = 1;
      this._benchIntro = 1;
      this.worldChanged?.('tem-valid', W['tem-valid'].params, 'beat');
      this._runBeam();
    } else if (stage === 1) {
      this._mode = 'sem';
      this._specimen = 'coated-whole';
      this._switchProg = 0;
      this._pickerPulse = 1;
      this._benchIntro = 1;
      this.worldChanged?.('sem-valid', W['sem-valid'].params, 'beat');
      this._runBeam();
      this.animateFor(1050);
    } else {
      // Beat 2 (breakIt test-bench mode): settled distinct from Beat 0 while keeping refused=0
      // so the learner interactively picks Thick block or Live drop and taps Run beam.
      this._mode = 'tem';
      this._specimen = 'thin-slice';
      this._hasRun = false;
      this._refused = 0;
      this._refusalKind = 'none';
      this._beamProg = 0;
      this._boilProg = 0;
      this._scanPhase = 0.14;
      this._switchProg = 1;
      this._pickerPulse = 0;
      this._benchIntro = 0;
      this.worldChanged?.('tem-valid', W['tem-valid'].params, 'beat');
      this.animateFor(750);
      this.requestUiUpdate?.();
    }
  }

  applyWorldParams(rest) {
    const nextMode = rest?.mode === 'sem' ? 'sem' : (rest?.mode === 'tem' ? 'tem' : this._mode);
    const modeChanged = nextMode !== this._mode;
    this._mode = nextMode;
    if (modeChanged) this._switchProg = 0;
    if (typeof rest?.specimen === 'string' && SPECIMENS.some((s) => s.id === rest.specimen)) {
      this._specimen = rest.specimen;
    }
    this._runBeam();
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'specimen') {
      const val = String(v);
      if (SPECIMENS.some((s) => s.id === val)) {
        this._specimen = val;
        this._hasRun = false;
        this._refused = 0;
        this._refusalKind = 'none';
        this._beamProg = 0;
        this._boilProg = 0;
        this._pickerPulse = 0;
        this.animateFor(650);
      }
    } else if (id === 'run') {
      this._runBeam();
    }
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'specimen') return this._specimen;
    return super.getControlValue(id);
  }

  worldValues() {
    return {
      ...super.worldValues(),
      mode: this._mode,
      specimen: this._specimen,
      refused: this._refused,
      refusalKind: this._refusalKind,
    };
  }

  update(d) {
    if (this._switchProg < 1) {
      this._switchProg = Math.min(1, this._switchProg + d / SWITCH_ANIM_S);
    }
    if (this._pickerPulse < 1) {
      this._pickerPulse = Math.min(1, this._pickerPulse + d / PULSE_ANIM_S);
    }
    if (this._benchIntro < 1) {
      this._benchIntro = Math.min(1, this._benchIntro + d / PULSE_ANIM_S);
    }
    if (this._hasRun) {
      if (this._refusalKind === 'live-in-vacuum') {
        if (this._boilProg < 1) {
          this._boilProg = Math.min(1, this._boilProg + d / BOIL_ANIM_S);
        }
      } else if (this._beamProg < 1) {
        this._beamProg = Math.min(1, this._beamProg + d / BEAM_ANIM_S);
        if (this._mode === 'sem' && this._refused === 0) {
          this._scanPhase = lerp(0.14, 0.86, inOutSine(this._beamProg));
        } else {
          this._scanPhase = 0.14;
        }
      }
    } else {
      this._scanPhase = 0.14;
    }
  }

  busy() {
    const runningBeam = this._hasRun && this._refusalKind !== 'live-in-vacuum' && this._beamProg < 1;
    const runningBoil = this._hasRun && this._refusalKind === 'live-in-vacuum' && this._boilProg < 1;
    return runningBeam || runningBoil || this._switchProg < 1 || this._pickerPulse < 1 || this._benchIntro < 1;
  }

  pointerDown(p) {
    for (const box of this._hitBoxes) {
      if (p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h) {
        if (box.act === 'specimen') {
          this._specimen = box.id;
          this._hasRun = false;
          this._refused = 0;
          this._refusalKind = 'none';
          this._beamProg = 0;
          this._boilProg = 0;
          this._pickerPulse = 0;
          this.animateFor(650);
          this.requestUiUpdate?.();
          return;
        }
      }
    }
  }

  testState() {
    return {
      stage: this.stage,
      mode: this._mode,
      specimen: this._specimen,
      refused: this._refused,
      refusalKind: this._refusalKind,
      hasRun: this._hasRun,
      picture: this._refused
        ? this._refusalKind
        : (!this._hasRun ? 'ready' : (this._mode === 'tem' ? 'flat2d' : 'surface3d')),
    };
  }

  draw(ctx, c) {
    const T = TONES(c);
    drawLabBackdrop(ctx, c, 680, 340, {
      variant: 'bench',
      benchY: BENCH_Y,
      window: false,
      shelf: false,
      tileWall: true,
    });

    this._drawColumnStage(ctx, c, T);
    this._drawHeader(ctx, c, T);
    this._drawMonitor(ctx, c, T);
    this._drawSpecimenPicker(ctx, c, T);
  }

  _drawColumnStage(ctx, c, T) {
    const showKitBeam = this._hasRun && this._refused === 0;
    const colOut = drawElectronColumn(ctx, c, COL.x, COL.y, COL.w, COL.h, {
      mode: this._mode,
      beamProgress: showKitBeam ? this._beamProg : 0,
      scanPhase: this._scanPhase,
      refused: false,
    });
    this._anchors = colOut.anchors;
    const a = colOut.anchors;

    // Mode switch confirmation glow around column outer wall (0.5 s)
    if (this._switchProg < 1) {
      const k = inOutSine(this._switchProg);
      ctx.save();
      rr(ctx, COL.x + 2, COL.y - 2, COL.w - 4, COL.h + 4, 16);
      ctx.strokeStyle = alpha(this._mode === 'tem' ? T.eBeam : T.semBounce, 0.55 * (1 - k));
      ctx.lineWidth = 6 * (1 - k * 0.4);
      ctx.stroke();
      ctx.restore();
    }

    // Custom specimen visuals inside vacuum chamber for thick-block, live-drop, or mismatched mounts
    const cx = a.specimen.x;
    const sy = a.specimen.y;
    if (this._specimen === 'thick-block') {
      // Chunky dark unsectioned block sitting on the specimen holder
      quillBody(ctx, cx - 40, sy - 20, 80, 32, 6, darken(T.specimenWarm, 0.35), {
        shade: 0.25,
        rim: 0.45,
        lw: 2.2,
      });
      if (this._hasRun && this._refusalKind === 'thick-on-tem') {
        // Straight beam descends from emitter and HALTS DARK at top of thick block (NO pass-through!)
        const p = clamp01(this._beamProg);
        drawRaySegment(ctx, c, [
          { x: cx, y: a.emitter.y + 4 },
          { x: cx, y: sy - 20 },
        ], {
          tone: T.eBeam,
          width: 3.8,
          progress: p,
          arrow: true,
          arrowAt: 0.52,
          glow: true,
        });
        if (p > 0.72) {
          const hitA = clamp01((p - 0.72) / 0.28);
          ctx.save();
          ctx.globalAlpha = hitA;
          ctx.strokeStyle = T.bad;
          ctx.lineWidth = 4.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx - 26, sy - 22);
          ctx.lineTo(cx + 26, sy - 22);
          ctx.stroke();
          // Impact stop flash
          ctx.beginPath();
          ctx.arc(cx, sy - 21, 9, 0, TAU);
          ctx.fillStyle = alpha(T.bad, 0.45);
          ctx.fill();
          ctx.restore();
        }
      }
    } else if (this._specimen === 'coated-whole' && this._mode === 'tem') {
      // Whole coated mound placed into TEM holder — also too thick for transmitted beam!
      quillBody(ctx, cx - 34, sy - 16, 68, 24, 10, T.brass, { shade: 0.2, rim: 0.4, lw: 2 });
      if (this._hasRun && this._refusalKind === 'thick-on-tem') {
        const p = clamp01(this._beamProg);
        drawRaySegment(ctx, c, [
          { x: cx, y: a.emitter.y + 4 },
          { x: cx, y: sy - 16 },
        ], {
          tone: T.eBeam,
          width: 3.8,
          progress: p,
          arrow: true,
          arrowAt: 0.52,
          glow: true,
        });
        if (p > 0.72) {
          ctx.save();
          ctx.strokeStyle = T.bad;
          ctx.lineWidth = 4.5;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx - 24, sy - 18);
          ctx.lineTo(cx + 24, sy - 18);
          ctx.stroke();
          ctx.restore();
        }
      }
    } else if (this._specimen === 'live-drop') {
      // Water drop with living cell; animates rapid boiling collapse (0.6 s) inside vacuum!
      const bp = this._hasRun && this._refusalKind === 'live-in-vacuum' ? inOutSine(this._boilProg) : 0;
      const dropW = lerp(42, 16, bp);
      const dropH = lerp(22, 4, bp);
      const dropAlpha = lerp(0.68, 0.14, bp);

      ctx.save();
      // Evaporating water dome
      ctx.beginPath();
      ctx.ellipse(cx, sy - dropH * 0.3, dropW, dropH, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = alpha(c.water, dropAlpha);
      ctx.fill();
      ctx.strokeStyle = alpha(c.water, clamp01(dropAlpha + 0.22));
      ctx.lineWidth = 2;
      ctx.stroke();

      // Living cell collapsing flat as water boils off in vacuum
      const cellRx = lerp(15, 11, bp);
      const cellRy = lerp(10, 3.2, bp);
      ctx.beginPath();
      ctx.ellipse(cx, sy - cellRy * 0.6, cellRx, cellRy, 0, 0, TAU);
      ctx.fillStyle = bp > 0.5 ? T.bad : T.ok;
      ctx.fill();
      ctx.strokeStyle = darken(bp > 0.5 ? T.bad : T.ok, 0.35);
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Rising boiling vapour bubbles during 0.6 s collapse
      if (this._hasRun && this._refusalKind === 'live-in-vacuum') {
        for (const bub of BOIL_BUBBLES) {
          const lp = clamp01((this._boilProg - bub.delay) / 0.78);
          if (lp <= 0) continue;
          const bx = cx + bub.dx * (0.4 + lp * 0.7);
          const by = sy - 8 - bub.rise * lp;
          const fade = lp < 0.75 ? 0.85 : (1 - lp) / 0.25 * 0.85;
          ctx.beginPath();
          ctx.arc(bx, by, bub.r * (0.65 + lp * 0.55), 0, TAU);
          ctx.strokeStyle = alpha(c.water, fade);
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        // Final refusal X badge at specimen once collapsed
        if (this._boilProg > 0.72) {
          const xa = clamp01((this._boilProg - 0.72) / 0.28);
          ctx.globalAlpha = xa;
          ctx.strokeStyle = T.bad;
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cx - 18, sy - 28); ctx.lineTo(cx + 18, sy - 4);
          ctx.moveTo(cx + 18, sy - 28); ctx.lineTo(cx - 18, sy - 4);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Crisp Vacuum badge at top bezel & Screen / Detector callout clear of beam
    pill(ctx, c, 'Vacuum', COL.x + COL.w / 2, COL.y + 20, {
      align: 'center',
      size: 26,
      bg: alpha(T.darkMetal, 0.94),
      ink: inkOn(c, T.darkMetal),
    });

    if (this._mode === 'tem') {
      pill(ctx, c, 'Screen', COL.x + COL.w / 2, COL.y + COL.h - 22, {
        align: 'center',
        size: 26,
        bg: T.fluorGlow,
        ink: inkOn(c, T.fluorGlow),
      });
    } else {
      // Place SEM Detector pill at bottom of chamber strictly clear of vertical beam & amber bounce ray
      const tagX = COL.x + COL.w / 2;
      const tagY = COL.y + COL.h - 22;
      leader(ctx, tagX + 54, tagY - 12, a.detector.x - 2, a.detector.y + 12, alpha(T.semBounce, 0.9), 2.4);
      pill(ctx, c, 'Detector', tagX, tagY, {
        align: 'center',
        size: 26,
        bg: T.semBounce,
        ink: inkOn(c, T.semBounce),
      });
    }
  }

  _drawHeader(ctx, c, T) {
    let title = this._mode === 'tem' ? 'TEM · 2D interior' : 'SEM · 3D surface';
    let bg = this._mode === 'tem' ? T.eBeam : T.semBounce;
    if (this._refused === 1) {
      title = this._refusalKind === 'live-in-vacuum' ? 'Refused · Vacuum' : 'Refused · Too thick';
      bg = T.bad;
    } else if (!this._hasRun) {
      title = this.stage === 2 ? 'Test a specimen' : (this._mode === 'tem' ? 'TEM · Ready' : 'SEM · Ready');
      bg = this.stage === 2 ? c.accent : c.bgSurface;
    }
    pill(ctx, c, title, MONITOR.x + MONITOR.w / 2, 28, {
      align: 'center',
      size: 28,
      bg,
      ink: inkOn(c, bg),
    });
  }

  _drawMonitor(ctx, c, T) {
    const { x, y, w, h } = MONITOR;
    const accent = this._refused === 1
      ? T.bad
      : (!this._hasRun ? c.accent : (this._mode === 'tem' ? T.fluorGlow : T.semBounce));
    quillBody(ctx, x, y, w, h, 14, T.darkMetal, { shade: 0.22, rim: 0.45, lw: 2.5 });

    const ix = x + 10, iy = y + 10, iw = w - 20, ih = h - 20;
    ctx.save();
    rr(ctx, ix, iy, iw, ih, 8);
    ctx.fillStyle = T.vacuum;
    ctx.fill();
    ctx.clip();

    if (!this._hasRun) {
      // Test-bench standby waiting for specimen pick & Run beam
      const k = inOutSine(this._benchIntro);
      ctx.globalAlpha = lerp(0.25, 1, k);
      const lift = lerp(10, 0, k);
      const cx = ix + iw / 2;
      const cy = iy + ih / 2 + lift;

      ctx.strokeStyle = alpha(c.accent, 0.55);
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 6]);
      rr(ctx, ix + 12, iy + 10, iw - 24, ih - 20, 8);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = font(c, 800, 28, true);
      ctx.fillStyle = inkOn(c, T.vacuum);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Pick a specimen', cx, cy - 18);
      ctx.fillStyle = lighten(c.accent, 0.3);
      ctx.fillText('& tap Run beam', cx, cy + 18);
    } else if (this._refusalKind === 'thick-on-tem') {
      // Dark blank phosphor screen — beam stopped cold!
      const fade = clamp01(this._beamProg);
      ctx.globalAlpha = fade;
      ctx.font = font(c, 800, 28, true);
      ctx.fillStyle = lighten(T.bad, 0.25);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Beam stopped', ix + iw / 2, iy + ih / 2 - 18);
      ctx.font = font(c, 700, 28, true);
      ctx.fillStyle = inkOn(c, T.vacuum);
      ctx.fillText('No 2D image', ix + iw / 2, iy + ih / 2 + 18);
    } else if (this._refusalKind === 'live-in-vacuum') {
      // Boiled collapse in vacuum
      const bp = inOutSine(this._boilProg);
      const ccx = ix + iw / 2;
      const ccy = iy + ih / 2 - 16;
      ctx.beginPath();
      ctx.ellipse(ccx, ccy, lerp(46, 30, bp), lerp(24, 7, bp), 0, 0, TAU);
      ctx.fillStyle = alpha(T.bad, 0.42);
      ctx.fill();
      ctx.strokeStyle = lighten(T.bad, 0.25);
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.font = font(c, 800, 28, true);
      ctx.fillStyle = lighten(T.bad, 0.28);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Water boiled off', ccx, iy + ih - 24);
    } else if (this._mode === 'tem') {
      // Flat 2D ultrathin cut-section interior micrograph
      const p = clamp01((this._beamProg - 0.25) / 0.75);
      ctx.globalAlpha = p;
      const bg = lighten(T.vacuum, 0.22);
      ctx.fillStyle = bg;
      ctx.fillRect(ix, iy, iw, ih);

      const ccx = ix + iw / 2;
      const ccy = iy + ih / 2;
      const darkLine = darken(T.vacuum, 0.4);
      // Cut cell membrane wall (extends to edges like a true ultrathin section)
      ctx.beginPath();
      ctx.ellipse(ccx, ccy, 122, 52, 0, 0, TAU);
      ctx.fillStyle = lighten(T.vacuum, 0.34);
      ctx.fill();
      ctx.strokeStyle = darkLine;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Flat dense nucleus (uranyl acetate / lead citrate contrast)
      ctx.beginPath();
      ctx.ellipse(ccx - 36, ccy - 4, 32, 20, -0.1, 0, TAU);
      ctx.fillStyle = darken(T.vacuum, 0.25);
      ctx.fill();
      ctx.strokeStyle = lighten(T.fluorGlow, 0.3);
      ctx.lineWidth = 2;
      ctx.stroke();

      // Flat organelle membranes (mitochondria cristae & ER folds)
      for (const [ox, oy, rx, ry] of [[44, -18, 24, 10], [50, 18, 26, 9], [-64, 24, 20, 8]]) {
        ctx.beginPath();
        ctx.ellipse(ccx + ox, ccy + oy, rx, ry, 0.15, 0, TAU);
        ctx.fillStyle = darken(T.vacuum, 0.15);
        ctx.fill();
        ctx.strokeStyle = darkLine;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      pill(ctx, c, 'Flat 2D slice', ix + iw - 10, iy + ih - 22, {
        align: 'right',
        size: 26,
        bg: T.fluorGlow,
        ink: inkOn(c, T.fluorGlow),
      });
    } else {
      // SEM 3D shaded exterior building band by band as beam sweeps
      const p = clamp01(this._beamProg);
      const bandH = ih / 4;
      const progBands = p * 4;
      for (let row = 0; row < 4; row++) {
        const frac = clamp01(progBands - row);
        if (frac <= 0) continue;
        const by = iy + row * bandH;
        ctx.save();
        ctx.beginPath();
        ctx.rect(ix, by, iw * frac, bandH + 1);
        ctx.clip();

        ctx.fillStyle = mix(T.vacuum, c.labelMuted, 0.22);
        ctx.fillRect(ix, by, iw, bandH + 1);
        for (const b of SEM_BUMPS) {
          if (b.row !== row) continue;
          const bx = ix + b.fx * iw;
          const byy = iy + b.fy * ih;
          quillDisc(ctx, bx, byy, b.r * 0.82, mix(c.waste, c.labelMuted, 0.45), {
            shade: 0.35,
            rim: 0.5,
            lw: 1.6,
          });
        }
        ctx.restore();
        if (frac > 0 && frac < 1) {
          ctx.fillStyle = T.semBounce;
          ctx.fillRect(ix + iw * frac - 2, by, 4, bandH);
        }
      }
      if (p > 0.7) {
        pill(ctx, c, '3D surface', ix + iw - 10, iy + ih - 22, {
          align: 'right',
          size: 26,
          bg: T.semBounce,
          ink: inkOn(c, T.semBounce),
        });
      }
    }
    ctx.restore();

    // Accent monitor bezel ring
    ctx.save();
    rr(ctx, ix, iy, iw, ih, 8);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.restore();
  }

  _drawSpecimenPicker(ctx, c, T) {
    const { x, y, w, h } = PICKER;
    quillBody(ctx, x, y, w, h, 14, c.bgSurface, { shade: 0.08, rim: 0.28, lw: 2.2 });

    // Steady accent highlight border in Beat 2 test-bench standby
    if (this.stage === 2 && !this._hasRun && !this._isDetourMount()) {
      ctx.save();
      rr(ctx, x - 2, y - 2, w + 4, h + 4, 15);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
    }

    // Subtle focus pulse ring when Beat 2 lands or specimen changes
    if (this._pickerPulse < 1) {
      const k = inOutSine(this._pickerPulse);
      ctx.save();
      rr(ctx, x - 4 - k * 4, y - 4 - k * 4, w + 8 + k * 8, h + 8 + k * 8, 17);
      ctx.strokeStyle = alpha(c.accent, 0.7 * (1 - k));
      ctx.lineWidth = 4.5;
      ctx.stroke();
      ctx.restore();
    }

    // 2 x 2 specimen cards inside PICKER (clickable + mirrors host CONTROLS specimen select)
    const pad = 6;
    const gap = 6;
    const cw = (w - pad * 2 - gap) / 2;
    const ch = (h - pad * 2 - gap) / 2;
    this._hitBoxes = [];

    SPECIMENS.forEach((sp, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = x + pad + col * (cw + gap);
      const by = y + pad + row * (ch + gap);
      this._hitBoxes.push({ act: 'specimen', id: sp.id, x: bx, y: by, w: cw, h: ch });

      const active = this._specimen === sp.id;
      const isBad = active && this._refused === 1;
      const fill = isBad
        ? mix(T.bad, c.bgSurface, 0.72)
        : (active ? mix(c.accent, c.bgSurface, 0.76) : (c.raised || mix(c.bgSurface, c.stroke, 0.14)));
      const rim = isBad ? T.bad : (active ? c.accent : c.stroke);

      ctx.save();
      rr(ctx, bx, by, cw, ch, 10);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = active ? 3 : 1.8;
      ctx.stroke();

      ctx.font = font(c, 800, 28, true);
      ctx.fillStyle = inkOn(c, fill);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sp.short, bx + cw / 2, by + ch / 2);
      ctx.restore();
    });
  }
}
