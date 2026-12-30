// SpringHookeLabScene.js - Compact 680x340 companion lab for L04 Socratic episode
// (How much does it give? Hooke's law). Reuses MachineKit stand, helical coil spring,
// pointer ruler, and slotted discs with flying-disc loading, damped spring oscillation,
// live proportional Load-vs-Extension plot, stiff-vs-soft visual comparison, and Replay.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, alpha, darken, lighten, pill, rr, drawBackdrop, drawFloor, drawBench,
  clamp01, lerp, font, inkOn,
} from 'simulations/base/kit/SimLook.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  drawStand, drawCoilSpring, drawPointerRuler, drawSlotted, toneCol, steelCol, TONES,
} from '../shared/MachineKit.js';

const W = 680;
const H = 340;
const GROUND = 314;
const ARM_Y = 30;
const TOP = 36;
const NAT = 70;
const ZERO = TOP + NAT; // 106
const PPC = 20;
const XA = 166;
const XB = 334;
const RW = 44;
const SETUP_BENCH = { x0: 330, x1: 492, y: 274 };
const LAB_BENCH = { x0: 306, x1: 392, y: 254 };
const REPLAY_BTN = { x: W - 26, y: 24, r: 16 };
const RUN_S = 0.95;
const FLY_S = 0.32;
const SUMMARY_S = 0.72;
const REPLAY_SUMMARY_S = 1.5;
const TAU = Math.PI * 2;
const one = (idx) => [{ idx, dwellMs: null }];
const easeOut = (u) => 1 - Math.pow(1 - clamp01(u), 3);

// Damped spring settle: 0 -> 1 with gentle physical overshoot, settles cleanly at u = 1
function springSettle(u) {
  const t = clamp01(u);
  if (t >= 1) return 1;
  return 1 - Math.exp(-5.4 * t) * Math.cos(Math.PI * 2.1 * t) * (1 - t);
}

export class SpringHookeLabScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static PORTRAIT_HEIGHT = H;
  static CONTINUOUS = false;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTROLS_IN_SIGHT = true;
  static BEAT_STEP_MAP = [one(0), one(1), one(2), one(3)];
  static ARIA_LABEL = 'Coil spring on an iron stand beside a centimetre ruler with 100 g slotted weights. Testing 100 g, 200 g, and 300 g shows equal 2 cm steps (2, 4, 6 cm) on a straight proportional line, while a thicker spring stretches 2 cm under 200 g.';

  static CONTROLS = [
    {
      id: 'test',
      type: 'segmented',
      label: 'Load',
      options: ['100 g', '200 g', '300 g', 'Stiff 200 g'],
      value: '100 g',
    },
  ];

  static EPISODE_STATES = {
    'setup-100g': {
      beat: 0,
      params: { test: '100 g' },
      interactiveControls: [],
      ariaLabel: { en: 'A coil spring holds 100 g with the pointer at 2 cm below empty zero. A 300 g stack waits on the bench.' },
    },
    'observe-stretch-lab': {
      beat: 1,
      params: { test: '100 g' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Spring beside a cm ruler at 2 cm under 100 g. Pick 200 g and 300 g (or tap the weights) to measure each step.' },
      observations: {
        test: {
          '100 g': '100 g stretches the spring 2 cm past its empty zero mark.',
          '200 g': '200 g moves the pointer down to 4 cm — another 2 cm step.',
          '300 g': '300 g moves the pointer down to 6 cm — three equal 2 cm steps (2, 4, 6 cm).',
          'Stiff 200 g': 'A thicker, stiffer spring stretches only 2 cm under 200 g, half as far as the soft spring (4 cm).',
        },
      },
    },
    'coach-hardens-lab': {
      beat: 1,
      params: { test: '100 g' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Check whether the spring gets harder to stretch: select 200 g then 300 g and compare each step.' },
      observations: {
        test: {
          '100 g': 'First 100 g adds 2 cm (reading: 2 cm).',
          '200 g': 'Second 100 g adds another full 2 cm (reading: 4 cm) — not smaller.',
          '300 g': 'Third 100 g still adds a full 2 cm (reading: 6 cm), so the spring did not harden.',
          'Stiff 200 g': 'Only swapping to a thicker spring makes the stretch smaller (2 cm at 200 g).',
        },
      },
    },
    'coach-softens-lab': {
      beat: 1,
      params: { test: '100 g' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Check whether the spring gets easier to stretch: select 300 g and watch the step size.' },
      observations: {
        test: {
          '100 g': 'First 100 g stretches the spring by 2 cm.',
          '200 g': 'At 200 g the pointer sits at 4 cm, an exact 2 cm step.',
          '300 g': 'At 300 g the pointer sits at 6 cm, never jumping past 6 cm.',
          'Stiff 200 g': 'A thicker spring stretches 2 cm under 200 g.',
        },
      },
    },
    'coach-saturates-lab': {
      beat: 1,
      params: { test: '100 g' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Check whether 100 g already maxed out the spring: test 300 g.' },
      observations: {
        test: {
          '100 g': '100 g sits at 2 cm; two more discs wait on the bench.',
          '200 g': 'Adding a second 100 g moves the pointer down to 4 cm.',
          '300 g': 'Adding the third 100 g moves the pointer right down to 6 cm.',
          'Stiff 200 g': 'Different springs stretch different fixed amounts per 100 g.',
        },
      },
    },
    'coach-stiff-lab': {
      beat: 2,
      params: { test: '300 g' },
      interactiveControls: ['test'],
      ariaLabel: { en: 'Compare load vs spring stiffness: select Stiff 200 g to test a thicker spring alongside the first.' },
      observations: {
        test: {
          '100 g': 'Soft spring: 2 cm under 100 g (2 cm per 100 g).',
          '200 g': 'Soft spring: 4 cm under 200 g (still 2 cm per 100 g).',
          '300 g': 'Soft spring: 6 cm under 300 g (still 2 cm per 100 g).',
          'Stiff 200 g': 'With the same 200 g load, the thick spring stretches 2 cm while the thin spring stretches 4 cm — stiffness belongs to the spring.',
        },
      },
    },
    'summary-hooke': {
      beat: 3,
      params: { test: '300 g' },
      interactiveControls: [],
      ariaLabel: { en: 'Spring stretched 6 cm under 300 g with three equal 2 cm steps from the dashed zero mark.' },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._test = '100 g';
    this._prevExt = 2;
    this._prevN = 1;
    this._stateId = 'setup-100g';
    this._animT = RUN_S;
    this._animDur = RUN_S;
    this._summaryAnim = false;
    this._hitBox = { x: 118, y: 36, w: 300, h: 270 };
  }

  _targetOf(val) {
    if (val === '200 g') return { nA: 2, extA: 4, stiff: false };
    if (val === '300 g') return { nA: 3, extA: 6, stiff: false };
    if (val === 'Stiff 200 g') return { nA: 2, extA: 4, stiff: true };
    return { nA: 1, extA: 2, stiff: false };
  }

  _startAnim(durationSec, isSummary = false) {
    const still = reducedMotion() || dur(durationSec) <= 0;
    this._summaryAnim = isSummary && !still;
    this._animDur = durationSec;
    this._animT = still ? durationSec : 0;
    if (!still) this.animateFor?.(Math.round((dur(durationSec) + 0.35) * 1000));
  }

  enter(stage) {
    this._stateId = stage === 0
      ? 'setup-100g'
      : stage === 1
        ? 'observe-stretch-lab'
        : stage === 2
          ? 'coach-stiff-lab'
          : 'summary-hooke';
    this._test = stage === 0 ? '100 g' : (stage === 2 ? 'Stiff 200 g' : '300 g');
    if (stage === 0) {
      this._prevExt = 2;
      this._prevN = 1;
      this._startAnim(RUN_S, false);
      this._animT = RUN_S;
    } else if (stage === 3) {
      this._prevExt = 0;
      this._prevN = 0;
      this._startAnim(SUMMARY_S, true);
    } else {
      this._prevExt = stage === 2 ? 0 : 2;
      this._prevN = stage === 2 ? 0 : 1;
      this._startAnim(RUN_S, false);
    }
    this.requestUiUpdate?.();
  }

  applyEpisodeStateCustom(stateId) {
    this._stateId = stateId;
    if (stateId === 'setup-100g') {
      this._prevExt = 2;
      this._prevN = 1;
      this._summaryAnim = false;
      this._animDur = RUN_S;
      this._animT = RUN_S;
      return;
    }
    if (stateId === 'summary-hooke') {
      this._prevExt = 2;
      this._prevN = 1;
      this._startAnim(SUMMARY_S, false);
      return;
    }
    const tgt = this._targetOf(this._test);
    this._prevExt = Math.max(0, tgt.extA - 2);
    this._prevN = Math.max(0, tgt.nA - 1);
    this._startAnim(RUN_S, false);
  }

  isControlHidden(id) {
    if (id === 'test') return this.stage === 0 || this.stage === 3;
    return super.isControlHidden(id);
  }

  getControlValue(id) {
    return id === 'test' ? this._test : super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (id !== 'test') return;
    if (!this._applyingEpisodeState && !this._guard('test')) return;
    const prevTgt = this._targetOf(this._test);
    this._prevExt = prevTgt.extA;
    this._prevN = prevTgt.nA;
    this._test = String(v);
    if (this._applyingEpisodeState) {
      if (this._stateId === 'setup-100g') {
        this._animT = RUN_S;
        this._animDur = RUN_S;
        this._summaryAnim = false;
      } else if (this._stateId === 'summary-hooke') {
        this._prevExt = 2;
        this._prevN = 1;
        this._startAnim(SUMMARY_S, false);
      } else {
        this._startAnim(RUN_S, false);
      }
    } else {
      this._startAnim(RUN_S, false);
    }
    this.requestUiUpdate?.();
  }

  _replay() {
    const isSummary = this.stage === 3 || this._stateId === 'summary-hooke';
    if (isSummary) {
      this._prevExt = 0;
      this._prevN = 0;
      this._startAnim(REPLAY_SUMMARY_S, true);
    } else {
      const tgt = this._targetOf(this._test);
      this._prevExt = tgt.stiff ? 0 : Math.max(0, tgt.extA - 2);
      this._prevN = tgt.stiff ? 0 : Math.max(0, tgt.nA - 1);
      this._startAnim(RUN_S, false);
    }
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (!p) return false;
    const isSetup = this.stage === 0 || this._stateId === 'setup-100g';
    if (!isSetup && Math.hypot(p.x - REPLAY_BTN.x, p.y - REPLAY_BTN.y) <= REPLAY_BTN.r + 8) {
      this._replay();
      return true;
    }
    if (!this._guard('test')) return false;
    const b = this._hitBox;
    if (p.x < b.x || p.x > b.x + b.w || p.y < b.y || p.y > b.y + b.h) return false;
    const next = this._stateId === 'coach-stiff-lab'
      ? (this._test === 'Stiff 200 g' ? '300 g' : 'Stiff 200 g')
      : (this._test === '100 g' ? '200 g' : (this._test === '200 g' ? '300 g' : '100 g'));
    const prevTgt = this._targetOf(this._test);
    this._prevExt = prevTgt.extA;
    this._prevN = prevTgt.nA;
    this._test = next;
    this._startAnim(RUN_S, false);
    this.recordObservation('test', next);
    this.requestUiUpdate?.();
    return true;
  }

  update(d) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + d);
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  _rig(ctx, c, { x, ext, n, wire = 'thin', coils = 10, reading = null, readTone = null, showNumbers = true }) {
    ctx.beginPath();
    ctx.ellipse(x, ARM_Y, 5, 8, 0, 0, TAU);
    ctx.strokeStyle = steelCol(c);
    ctx.lineWidth = 3;
    ctx.stroke();

    const sp = drawCoilSpring(ctx, c, {
      x, top: TOP, natural: NAT, ext: ext * PPC, wire, coils, r: wire === 'thick' ? 16 : 14,
    });
    let hg = null;
    if (n > 0) {
      hg = drawSlotted(ctx, c, { x, top: sp.hook.y, n, w: 42 });
    }
    const ru = drawPointerRuler(ctx, c, {
      x: x + 32,
      top: ZERO - 16,
      cm: 7,
      pxPerCm: PPC,
      zeroY: ZERO,
      w: RW,
      every: 2,
      numSize: showNumbers ? 16 : 15,
      pointer: ext,
      pointerFrom: x + 3,
      tone: readTone ?? c.accent,
      hilitePointer: true,
    });
    if (reading != null) {
      pill(ctx, c, reading, x + 32 + RW + 8, ru.pointerY, {
        size: 16, align: 'left', bg: mix(c.raised, readTone ?? c.accent, 0.24),
      });
    }
    return { sp, ru, hg };
  }

  _ghostZero(ctx, c, x, tag = true) {
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 24, ZERO);
    ctx.lineTo(x + 30, ZERO);
    ctx.strokeStyle = alpha(c.label, 0.78);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
    if (tag) pill(ctx, c, 'empty (0)', x - 32, ZERO - 14, { size: 15, align: 'right', bg: c.raised });
  }

  _drawReplayButton(ctx, c) {
    const { x, y, r } = REPLAY_BTN;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y + 2, r, 0, TAU);
    ctx.fillStyle = darken(c.raised, 0.22);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.75);
    ctx.lineWidth = 2;
    ctx.stroke();

    const ink = inkOn(c, c.raised);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, 7.2, -Math.PI * 0.72, Math.PI * 0.72, false);
    ctx.stroke();
    // Arrowhead at top-left end
    const ax = x + Math.cos(-Math.PI * 0.72) * 7.2;
    const ay = y + Math.sin(-Math.PI * 0.72) * 7.2;
    ctx.beginPath();
    ctx.moveTo(ax - 3.5, ay - 2);
    ctx.lineTo(ax + 1.5, ay - 3.5);
    ctx.lineTo(ax + 1, ay + 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Live Load-vs-Extension proportional graph + readings (replaces static text-wall card)
  _drawReadingsPlot(ctx, c, { nLit, extNow, isSummary }) {
    const px = 408;
    const py = 46;
    const pw = 254;
    const ph = 204;

    ctx.save();
    rr(ctx, px, py, pw, ph, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.92);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Header
    ctx.fillStyle = inkOn(c, c.bgSurface);
    ctx.font = font(c, 700, 15, true);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Readings (Load vs Stretch)', px + 14, py + 18);

    // Plot area inside panel
    const gx0 = px + 48;
    const gy0 = py + ph - 36; // origin (0 g, 0 cm)
    const gx1 = px + pw - 22;
    const gy1 = py + 42;      // top (6 cm)
    const gw = gx1 - gx0;
    const gh = gy0 - gy1;

    const toX = (g) => gx0 + (g / 300) * gw;
    const toY = (cm) => gy0 - (cm / 6) * gh;

    // Grid lines
    ctx.strokeStyle = alpha(c.stroke, 0.2);
    ctx.lineWidth = 1.5;
    for (const cm of [2, 4, 6]) {
      const y = toY(cm);
      ctx.beginPath();
      ctx.moveTo(gx0, y);
      ctx.lineTo(gx1, y);
      ctx.stroke();
    }
    for (const g of [100, 200, 300]) {
      const x = toX(g);
      ctx.beginPath();
      ctx.moveTo(x, gy0);
      ctx.lineTo(x, gy1);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = alpha(c.label, 0.72);
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(gx0, gy1 - 4);
    ctx.lineTo(gx0, gy0);
    ctx.lineTo(gx1 + 4, gy0);
    ctx.stroke();

    // Axis tick labels (>= 15px)
    ctx.fillStyle = inkOn(c, c.bgSurface);
    ctx.font = font(c, 600, 15, false);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const cm of [0, 2, 4, 6]) {
      ctx.fillText(`${cm}`, gx0 - 8, toY(cm));
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const g of [100, 200, 300]) {
      ctx.fillText(`${g}g`, toX(g), gy0 + 7);
    }

    // Dashed proportional trendline from (0,0) up to current extension
    const colLine = toneCol(c, TONES.pull);
    const maxG = Math.min(300, Math.max(100, (extNow / 2) * 100));
    const maxCm = Math.min(6, Math.max(0, extNow));
    ctx.strokeStyle = colLine;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    ctx.lineTo(toX(maxG), toY(maxCm));
    ctx.stroke();

    // Equal +2 cm staircase steps between tested points
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = alpha(darken(colLine, 0.2), 0.75);
    ctx.lineWidth = 2;
    for (let i = 0; i < nLit; i++) {
      const xA = toX(i * 100);
      const yA = toY(i * 2);
      const xB = toX((i + 1) * 100);
      const yB = toY((i + 1) * 2);
      ctx.beginPath();
      ctx.moveTo(xA, yA);
      ctx.lineTo(xB, yA);
      ctx.lineTo(xB, yB);
      ctx.stroke();
    }
    ctx.restore();

    // Plotted data dots: tested = solid glowing dot; untested = subtle dashed ring
    for (let i = 1; i <= 3; i++) {
      const cx = toX(i * 100);
      const cy = toY(i * 2);
      if (i <= nLit) {
        ctx.beginPath();
        ctx.arc(cx, cy, 9.5, 0, TAU);
        ctx.fillStyle = alpha(colLine, 0.22);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, TAU);
        ctx.fillStyle = colLine;
        ctx.fill();
        ctx.strokeStyle = c.bgSurface;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, TAU);
        ctx.strokeStyle = alpha(c.label, 0.45);
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Current reading badge inside top-left of plot
    const readTxt = nLit >= 3
      ? '2, 4, 6 cm (+2 each)'
      : nLit === 2
        ? '2, 4 cm (+2 step)'
        : '100 g \u2192 2 cm';
    pill(ctx, c, readTxt, px + pw / 2, py + ph + 18, {
      size: 15,
      align: 'center',
      bg: isSummary ? mix(c.raised, colLine, 0.28) : c.raised,
    });
    ctx.restore();
  }

  // Visual side-by-side comparison bars for Soft vs Stiff spring at 200 g
  _drawStiffCompare(ctx, c, { extSoft, extStiff, stiffActive }) {
    const px = 472;
    const py = 54;
    const pw = 192;
    const ph = 188;

    ctx.save();
    rr(ctx, px, py, pw, ph, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.92);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = inkOn(c, c.bgSurface);
    ctx.font = font(c, 700, 15, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Same 200 g load', px + pw / 2, py + 22);

    const barX = px + 16;
    const maxW = pw - 32;
    const barH = 26;
    const softCol = toneCol(c, 1);
    const stiffCol = toneCol(c, 3);

    // Soft bar (4 cm = 100% of 4 cm scale)
    const softY = py + 52;
    ctx.font = font(c, 600, 15, false);
    ctx.textAlign = 'left';
    ctx.fillStyle = inkOn(c, c.bgSurface);
    ctx.fillText(`Soft: ${extSoft.toFixed(0)} cm`, barX, softY);
    rr(ctx, barX, softY + 12, maxW, barH, 8);
    ctx.fillStyle = alpha(c.stroke, 0.16);
    ctx.fill();
    const wSoft = Math.max(8, (clamp01(extSoft / 4) * maxW));
    rr(ctx, barX, softY + 12, wSoft, barH, 8);
    ctx.fillStyle = softCol;
    ctx.fill();

    // Stiff bar (2 cm = 50% of 4 cm scale)
    const stiffY = py + 116;
    ctx.fillStyle = inkOn(c, c.bgSurface);
    ctx.fillText(stiffActive ? `Stiff: ${extStiff.toFixed(0)} cm` : 'Stiff: pick 200 g', barX, stiffY);
    rr(ctx, barX, stiffY + 12, maxW, barH, 8);
    ctx.fillStyle = alpha(c.stroke, 0.16);
    ctx.fill();
    if (stiffActive) {
      const wStiff = Math.max(8, (clamp01(extStiff / 4) * maxW));
      rr(ctx, barX, stiffY + 12, wStiff, barH, 8);
      ctx.fillStyle = stiffCol;
      ctx.fill();
    }

    if (stiffActive) {
      pill(ctx, c, 'Half the stretch', px + pw / 2, py + ph + 20, {
        size: 15, align: 'center', bg: mix(c.raised, stiffCol, 0.28),
      });
    }
    ctx.restore();
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    drawFloor(ctx, c, GROUND, { setting: 'lab' });

    const isSetup = this.stage === 0 || this._stateId === 'setup-100g';
    const isStiffStage = this.stage === 2 || this._stateId === 'coach-stiff-lab';
    const isSummary = this.stage === 3 || this._stateId === 'summary-hooke';
    const tgt = this._targetOf(this._test);

    // Compute live spring extension, disc count, and optional flying disc
    let extA = tgt.extA;
    let nA = tgt.nA;
    let flyDisc = null;
    let settledSteps = tgt.nA;

    if (isSetup) {
      extA = 2;
      nA = 1;
      settledSteps = 1;
    } else if (this._summaryAnim && this._animT < this._animDur) {
      // Sequential 0 -> 2 -> 4 -> 6 cm step-down across 3 equal phases
      const segDur = this._animDur / 3;
      const idx = Math.min(2, Math.floor(this._animT / segDur));
      const localU = clamp01((this._animT - idx * segDur) / segDur);
      nA = idx + 1;
      extA = idx * 2 + 2 * springSettle(localU);
      settledSteps = idx + (localU > 0.72 ? 1 : 0);
    } else if (this._animT < this._animDur) {
      const addingDisc = !tgt.stiff && !isStiffStage && tgt.nA > this._prevN;
      if (addingDisc && this._animT < FLY_S) {
        const fu = easeOut(this._animT / FLY_S);
        extA = this._prevExt;
        nA = this._prevN;
        settledSteps = this._prevN;
        const bx = (LAB_BENCH.x0 + LAB_BENCH.x1) / 2;
        const by = LAB_BENCH.y - 18;
        const hy = ZERO + extA * PPC + 34;
        flyDisc = {
          x: lerp(bx, XA, fu),
          y: lerp(by, hy, fu) - Math.sin(Math.PI * fu) * 56,
        };
      } else {
        const moveStart = addingDisc ? FLY_S : 0;
        const su = clamp01((this._animT - moveStart) / Math.max(0.05, this._animDur - moveStart));
        extA = this._prevExt + (tgt.extA - this._prevExt) * springSettle(su);
        nA = tgt.nA;
        settledSteps = su > 0.55 ? tgt.nA : this._prevN;
      }
    } else if (isSummary) {
      extA = 6;
      nA = 3;
      settledSteps = 3;
    }

    drawStand(ctx, c, {
      x: 46,
      groundY: GROUND,
      h: GROUND - 26 - (ARM_Y - 24),
      arm: isStiffStage || tgt.stiff ? 416 : 268,
    });

    this._ghostZero(ctx, c, XA, true);
    const a = this._rig(ctx, c, {
      x: XA,
      ext: extA,
      n: nA,
      reading: isSetup ? '2 cm' : `${Math.max(0, Math.round(extA))} cm`,
    });

    if (isSetup) {
      drawBench(ctx, c, SETUP_BENCH.x0, SETUP_BENCH.x1, SETUP_BENCH.y, { h: GROUND - SETUP_BENCH.y });
      const bx = (SETUP_BENCH.x0 + SETUP_BENCH.x1) / 2;
      drawSlotted(ctx, c, { x: bx, top: SETUP_BENCH.y - 7 - 3 * 11, n: 3, w: 46, hanger: false });
      pill(ctx, c, '300 g waiting', bx, SETUP_BENCH.y - 68, { size: 16, align: 'center', bg: c.raised });

      // Compact spoiler-free prediction prompt card on the right
      const qx = 516;
      const qy = 74;
      const qw = 148;
      const qh = 132;
      ctx.save();
      rr(ctx, qx, qy, qw, qh, 14);
      ctx.fillStyle = alpha(c.bgSurface, 0.92);
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = inkOn(c, c.bgSurface);
      ctx.font = font(c, 700, 16, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('100 g \u2192 2 cm', qx + qw / 2, qy + 34);
      ctx.setLineDash([5, 4]);
      rr(ctx, qx + 14, qy + 62, qw - 28, 48, 10);
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = inkOn(c, c.bgSurface);
      ctx.font = font(c, 800, 17, true);
      ctx.fillText('300 g \u2192 ? cm', qx + qw / 2, qy + 86);
      ctx.restore();
      return;
    }

    if (isStiffStage || tgt.stiff) {
      const su = clamp01(this._animT / Math.max(0.05, this._animDur));
      const extB = tgt.stiff ? 2 * springSettle(su) : 0;
      const nB = tgt.stiff ? 2 : 0;
      this._ghostZero(ctx, c, XB, false);
      this._rig(ctx, c, {
        x: XB,
        ext: extB,
        n: nB,
        wire: 'thick',
        coils: 7,
        reading: tgt.stiff ? `${Math.max(0, Math.round(extB))} cm` : '0 cm',
        readTone: toneCol(c, 3),
      });
      pill(ctx, c, 'Soft spring', XA, 20, { size: 15, align: 'center', bg: mix(c.raised, toneCol(c, 1), 0.25) });
      pill(ctx, c, 'Stiff spring', XB, 20, { size: 15, align: 'center', bg: mix(c.raised, toneCol(c, 3), 0.25) });

      this._drawStiffCompare(ctx, c, {
        extSoft: extA,
        extStiff: extB,
        stiffActive: tgt.stiff,
      });
    } else {
      // Equal +2 cm step brackets beside Spring A
      const bx = XA - 24;
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 0; i < nA; i++) {
        const y0 = ZERO + i * 2 * PPC;
        const y1 = ZERO + (i + 1) * 2 * PPC;
        if (y1 > ZERO + extA * PPC + 3) break;
        const col = toneCol(c, TONES.pull);
        ctx.strokeStyle = darken(col, 0.25);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bx + 5, y0 + 2);
        ctx.lineTo(bx, y0 + 2);
        ctx.lineTo(bx, y1 - 2);
        ctx.lineTo(bx + 5, y1 - 2);
        ctx.stroke();
        pill(ctx, c, '+2', bx - 16, (y0 + y1) / 2, { size: 15, align: 'center', bg: mix(c.raised, col, 0.28) });
      }
      ctx.restore();

      // Bench with remaining discs when on observe stage
      const rem = Math.max(0, 3 - nA - (flyDisc ? 1 : 0));
      if (!isSummary && rem > 0) {
        drawBench(ctx, c, LAB_BENCH.x0, LAB_BENCH.x1, LAB_BENCH.y, { h: 36 });
        const benchMid = (LAB_BENCH.x0 + LAB_BENCH.x1) / 2;
        drawSlotted(ctx, c, {
          x: benchMid,
          top: LAB_BENCH.y - 7 - rem * 11,
          n: rem,
          w: 42,
          hanger: false,
          alpha: 0.85,
        });
      }

      if (flyDisc) {
        drawSlotted(ctx, c, { x: flyDisc.x, top: flyDisc.y, n: 1, w: 42, hanger: false });
      }

      this._drawReadingsPlot(ctx, c, {
        nLit: isSummary && !this._summaryAnim ? 3 : settledSteps,
        extNow: isSummary && !this._summaryAnim ? Math.max(extA, 6) : extA,
        isSummary,
      });
    }

    this._drawReplayButton(ctx, c);

    if (this._guard('test')) {
      pill(ctx, c, 'Tap weights or pick a load below', W / 2, H - 18, { size: 15, align: 'center', bg: c.accent });
    }
    void lighten;
    void a;
  }
}
