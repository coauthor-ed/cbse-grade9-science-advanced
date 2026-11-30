// DeflectionScene.js - L01 blk-l01-s03 (3-beat POE explain catching blk-l01-s02).
// Built on shared Quill cast: LabBackdrop('bench') + DischargeTube (strictly L->R, downward bend toward - plate).
// s03 b0: plates power ON (+ top, - bottom); 3 straight beams smoothly bend downward toward - plate (0.7s); Replay re-runs bend.
// s03 b1: gas selector (H2, Ne, N2) animates smooth 0.7s bend morph (H+ 1 u steepest > Ne+ 20 u medium > N2+ 28 u shallowest) + compact mass chip.
// s03 b2: locks to Hydrogen (H+, steepest bend) with brief pulse on cathode holes ("canals") and H+ = proton callout, settling at rest.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, inkOn, clamp01, lerp, inOutSine, rr, font,
} from 'simulations/base/kit/SimLook.js';
import { drawLabBackdrop, isLightLab } from '../shared/LabBackdrop.js';
import { drawDischargeTube, CANAL_GASES } from '../shared/DischargeTube.js';

const W = 680;
const H = 380;
const BENCH_Y = Math.round(H * 0.78);
const TUBE_RECT = { x: 24, y: 58, w: 632, h: 252 };

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const MASS_TEXT = {
  H2: 'H+  1 u',
  Ne: 'Ne+  20 u',
  N2: 'N2+  28 u',
};

function drawBadge(ctx, t, text, x, y, bg, align = 'left', size = 24) {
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

export class DeflectionScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = {
    3: MAP_3,
    [Number.MAX_SAFE_INTEGER]: MAP_3,
  };
  static ARIA_LABEL = 'A canal-ray discharge tube with energized electric plates: positive on top and negative on the bottom. Three glowing streams bend downward toward the negative plate. Comparing gases shows hydrogen bending most, neon medium, and nitrogen least, identifying the lightest hydrogen ion as the proton.';
  static CONTROLS = [
    {
      type: 'segmented',
      id: 'gas',
      label: 'Gas',
      options: [
        { value: 'H2', label: 'Hydrogen' },
        { value: 'Ne', label: 'Neon' },
        { value: 'N2', label: 'Nitrogen' },
      ],
      value: 'H2',
    },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._gasId = 'H2';
    this._startDeflect = 0;
    this._animT = 0;
    this._animDur = 0.72;
    this._pulseHoles = false;
    this._lastBoxes = null;
    this._lastBendPx = 0;
    this._gasChipBox = { x: 24, y: 12, w: 146, h: 38 };
    this._massChipBox = { x: 486, y: 12, w: 170, h: 38 };
  }

  noteRows() { return []; }

  narrParts() {
    const b = this._lastBoxes;
    const gc = this._gasChipBox;
    const mc = this._massChipBox;
    const posPlate = b
      ? [b.plates.x - 6, b.tube.y - 36, b.plates.w + 12, Math.round(b.tube.h * 0.48) + 34]
      : [304, 70, 200, 102];
    const negPlate = b
      ? [b.plates.x - 6, b.tube.y + Math.round(b.tube.h * 0.56), b.plates.w + 12, Math.round(b.tube.h * 0.44) + 36]
      : [304, 186, 200, 100];
    const bentBeam = b
      ? [b.beam.x - 6, b.beam.y - 6, b.beam.w + 26, b.beam.h + 26]
      : [260, 134, 352, 114];
    const holes = b
      ? [b.holes.x - 14, b.holes.y - 12, b.holes.w + 28, b.holes.h + 24]
      : [226, 128, 60, 106];
    return {
      'pos-plate': posPlate,
      'neg-plate': negPlate,
      'bent-beam': bentBeam,
      'gas-dial': [gc.x - 8, gc.y - 6, gc.w + 16, gc.h + 12],
      'mass-readout': [mc.x - 8, mc.y - 6, mc.w + 16, mc.h + 12],
      'cathode-holes': holes,
    };
  }

  isControlHidden(id) {
    if (id === 'gas') return this.stage !== 1;
    return false;
  }

  getControlValue(id) {
    if (id === 'gas') return this._gasId;
    return super.getControlValue(id);
  }

  enter(stage) {
    this._animT = 0;
    this._animDur = 0.72;
    this._startDeflect = 0;
    if (stage === 0) {
      this._gasId = 'H2';
      this._pulseHoles = false;
    } else if (stage === 1) {
      // Open on Neon (20 u, medium bend) so b1 visibly differs from b0/b2; learner compares H2/Ne/N2
      this._gasId = 'Ne';
      this._pulseHoles = false;
    } else {
      // b2 locks to Hydrogen (H+, steepest bend) with brief cathode-holes pulse
      this._gasId = 'H2';
      this._pulseHoles = true;
    }
    this.animateFor(860);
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

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'gas' && this.stage === 1) {
      const next = String(v);
      if (CANAL_GASES[next]) {
        const prevBend = CANAL_GASES[this._gasId].bendFactor;
        const nextBend = CANAL_GASES[next].bendFactor;
        this._gasId = next;
        // Morph smoothly from previous bend when steepening, or sweep in from straight when switching to heavier ion
        this._startDeflect = prevBend < nextBend ? clamp01(prevBend / nextBend) : 0.08;
        this._animDur = 0.7;
        this._animT = 0;
        this._pulseHoles = false;
        this.animateFor(840);
      }
    } else if (id === 'replay') {
      this._startDeflect = 0;
      this._animDur = 0.72;
      this._animT = 0;
      this._pulseHoles = this.stage === 2;
      this.animateFor(860);
    }
    this.requestUiUpdate?.();
  }

  draw(ctx, t) {
    const light = isLightLab(t);
    const gasInfo = CANAL_GASES[this._gasId] ?? CANAL_GASES.H2;
    const p = this._animDur > 0 ? clamp01(this._animT / this._animDur) : 1;
    const ep = inOutSine(p);
    const deflectProgress = lerp(this._startDeflect, 1, ep);
    const streamPhase = lerp(0.06, 0.84, ep);

    // 1. Shared indoor chemistry lab bench backdrop
    drawLabBackdrop(ctx, W, H, t, { mode: 'bench', benchY: BENCH_Y, seed: 23, tileGrid: true });

    // 2. Shared canal-ray discharge tube with live energized plates (+ top, - bottom)
    const res = drawDischargeTube(ctx, TUBE_RECT, t, {
      gas: this._gasId,
      streamPhase,
      platesOn: true,
      showPlates: true,
      deflectProgress,
      beamAlpha: 1,
      showReference: true,
      showPumpPort: false,
      focusId: null,
      labels: true,
      labelSize: 24,
    });
    this._lastBoxes = res.boxes;
    this._lastBendPx = res.bendPx;

    // 3. On b1, draw subtle comparison target rings on the right glass wall for the other two gases
    if (this.stage === 1) {
      const tubeCy = res.boxes.tube.y + res.boxes.tube.h / 2;
      const scrX = res.boxes.screen.x + 20;
      const fullDropH = gasInfo.bendFactor > 0 && deflectProgress > 0.01
        ? res.bendPx / (gasInfo.bendFactor * deflectProgress)
        : 0;
      if (fullDropH > 2) {
        ctx.save();
        for (const key of ['H2', 'Ne', 'N2']) {
          if (key === this._gasId) continue;
          const g = CANAL_GASES[key];
          const gy = tubeCy + fullDropH * g.bendFactor;
          const gCol = t[g.glowKey] ?? t.labelMuted;
          ctx.beginPath();
          ctx.arc(scrX, gy, 7.5, 0, Math.PI * 2);
          ctx.strokeStyle = alpha(gCol, 0.85);
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 4. On b2, brief smooth highlight pulse around cathode holes ("canals") that settles cleanly at rest
    if (this.stage === 2 && this._pulseHoles && p < 1) {
      const env = Math.sin(Math.PI * p);
      const hb = res.boxes.holes;
      const col = t.annot ?? t.gold ?? t.accent;
      ctx.save();
      rr(ctx, hb.x - 6, hb.y - 6, hb.w + 12, hb.h + 12, 14);
      ctx.fillStyle = alpha(col, (light ? 0.16 : 0.22) * env);
      ctx.fill();
      ctx.strokeStyle = alpha(col, 0.9 * env);
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }

    // 5. Top-band compact badges (<= 4 labels total on stage; zero contradictory "same bend" chip)
    const gasCol = t[gasInfo.glowKey] ?? t.accent;
    if (this.stage === 0) {
      this._gasChipBox = drawBadge(ctx, t, 'Plates On', 24, 12, t.accent, 'left', 24);
      this._massChipBox = { x: W - 194, y: 12, w: 170, h: 38 };
    } else if (this.stage === 1) {
      this._gasChipBox = drawBadge(ctx, t, gasInfo.name, 24, 12, gasCol, 'left', 24);
      this._massChipBox = drawBadge(ctx, t, MASS_TEXT[this._gasId], W - 24, 12, gasCol, 'right', 24);
    } else {
      // b2: locked to Hydrogen with compact H+ = proton callout
      this._gasChipBox = drawBadge(ctx, t, 'Canals', 24, 12, mix(t.bgSurface, t.stroke, 0.35), 'left', 24);
      this._massChipBox = drawBadge(ctx, t, 'H+ = proton', W - 24, 12, gasCol, 'right', 24);
    }

    // 6. Concise bench labels (24px, crisp contrast, strictly inside canvas; 2 labels on b1-b2 so total <= 4)
    const labelY = Math.min(H - 18, BENCH_Y + 46);
    const cathCx = res.boxes.cathode.x + res.boxes.cathode.w / 2;
    const scrCx = Math.min(W - 54, res.boxes.screen.x + res.boxes.screen.w / 2);

    ctx.save();
    ctx.font = font(t, 700, 24, false);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = light ? darken(t.label, 0.1) : lighten(t.label, 0.12);
    ctx.fillText(this.stage === 2 ? 'Holes' : 'Cathode', cathCx, labelY);
    ctx.fillText('Screen', scrCx, labelY);
    ctx.restore();
  }

  testState() {
    const g = CANAL_GASES[this._gasId] ?? CANAL_GASES.H2;
    return {
      stage: this.stage,
      platesOn: true,
      gas: this._gasId,
      ion: g.ion,
      massAmu: g.massAmu,
      bendFactor: g.bendFactor,
      bendPx: Math.round(this._lastBendPx),
    };
  }
}
