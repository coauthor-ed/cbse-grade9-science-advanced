// CanalRayScene.js - L01 blk-l01-s01 (3-beat explain) & blk-l01-s02 (poe-predict setup, plates off, zero spoiler).
// Built on shared Quill cast: LabBackdrop('bench') + DischargeTube (strictly L->R orientation).
// s01 b0: power Off, tube dark; gentle highlight sweeps anode (+ left) -> perforated cathode (- mid-left) -> far screen (0.75s), settles at rest.
// s01 b1: power On; luminous pulses stream L->R through all 3 cathode holes lighting 3 spots on far screen (0.7s), settles at rest; Power Off/On replays.
// s01 b2: gas dial (H2, N2, Ne) steps Hydrogen -> Nitrogen -> Neon (0.75s colour-shift stream), resting on Neon; tapping any gas replays stream (0.55s).
// s02 setup (hostRole === 'setup' / beat >= 999): upper + & lower - plates drawn dim/Off; all 3 beams strictly STRAIGHT L->R for every gas (ZERO SPOILER).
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
const MAP_SETUP = [
  [{ idx: 3, dwellMs: null }],
];

const GAS_ORDER = ['H2', 'N2', 'Ne'];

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

export class CanalRayScene extends SimScene {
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
    1: MAP_SETUP,
    0: MAP_SETUP,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static ARIA_LABEL = 'A sealed glass discharge tube on a lab bench with a positive anode on the left, a perforated negative cathode with three holes in the middle, and a far screen on the right. Switching power on sends glowing streams left to right through the three holes; changing the gas shifts their colour. In setup mode, two switched-off plates sit around the strictly straight beams.';
  static CONTROLS = [
    {
      type: 'segmented',
      id: 'power',
      label: 'Power',
      options: [
        { value: 'off', label: 'Off' },
        { value: 'on', label: 'On' },
      ],
      value: 'off',
    },
    {
      type: 'segmented',
      id: 'gas',
      label: 'Gas',
      options: [
        { value: 'H2', label: 'Hydrogen' },
        { value: 'N2', label: 'Nitrogen' },
        { value: 'Ne', label: 'Neon' },
      ],
      value: 'H2',
    },
  ];

  constructor(container, config) {
    super(container, config);
    this._powerOn = false;
    this._gasId = 'H2';
    this._animT = 0;
    this._animDur = 0.75;
    this._animKind = 'sweep'; // 'sweep' | 'power-on' | 'power-off' | 'gas-tour' | 'gas-swap' | 'setup-intro'
    this._lastBoxes = null;
    this._gasBadgeBox = { x: 468, y: 12, w: 188, h: 38 };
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
    const gb = this._gasBadgeBox;
    const anode = b ? [b.anode.x - 14, b.tube.y - 36, b.anode.w + 28, b.tube.h + 104] : [102, 70, 62, 246];
    const cath = b ? [b.cathode.x - 16, b.tube.y - 36, b.cathode.w + 32, b.tube.h + 104] : [222, 70, 70, 246];
    const scr = b ? [b.screen.x - 16, b.tube.y - 12, b.screen.w + 32, b.tube.h + 80] : [558, 94, 68, 224];
    const glow = b ? [b.beam.x - 6, b.beam.y - 12, b.beam.w + 18, b.beam.h + 24] : [260, 130, 344, 108];
    const plates = b ? [b.plates.x - 10, b.tube.y - 36, b.plates.w + 20, b.tube.h + 72] : [300, 70, 208, 214];
    return {
      'anode': anode,
      'perforated-cathode': cath,
      'far-screen': scr,
      'canal-glow': glow,
      'gas-dial': [gb.x - 8, gb.y - 6, gb.w + 16, gb.h + 12],
      'plates-off': plates,
      'straight-beam': glow,
    };
  }

  isControlHidden(id) {
    if (this._isSetup()) return id === 'power';
    if (id === 'gas') return this.stage === 0;
    return false;
  }

  getControlValue(id) {
    if (id === 'power') return this._powerOn ? 'on' : 'off';
    if (id === 'gas') return this._gasId;
    return super.getControlValue(id);
  }

  enter(stage) {
    if (this._isSetup() || stage === 3) {
      this._powerOn = true;
      this._gasId = 'H2';
      this._animKind = 'setup-intro';
      this._animDur = 0.6;
      this._animT = 0;
      this.animateFor(720);
    } else if (stage === 0) {
      this._powerOn = false;
      this._gasId = 'H2';
      this._animKind = 'sweep';
      this._animDur = 0.78;
      this._animT = 0;
      this.animateFor(900);
    } else if (stage === 1) {
      this._powerOn = true;
      this._gasId = 'H2';
      this._animKind = 'power-on';
      this._animDur = 0.72;
      this._animT = 0;
      this.animateFor(850);
    } else {
      // stage === 2: step Hydrogen -> Nitrogen -> Neon, resting on Neon
      this._powerOn = true;
      this._gasId = 'Ne';
      this._animKind = 'gas-tour';
      this._animDur = 0.78;
      this._animT = 0;
      this.animateFor(920);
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

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    const val = String(v);
    if (id === 'power' && !this._isSetup()) {
      const wantOn = val === 'on';
      this._powerOn = wantOn;
      this._animKind = wantOn ? 'power-on' : 'power-off';
      this._animDur = wantOn ? 0.7 : 0.45;
      this._animT = 0;
      this.animateFor(Math.ceil(this._animDur * 1000) + 120);
    } else if (id === 'gas' && CANAL_GASES[val]) {
      this._gasId = val;
      if (!this._isSetup() && !this._powerOn) this._powerOn = true;
      this._animKind = 'gas-swap';
      this._animDur = 0.55;
      this._animT = 0;
      this.animateFor(680);
    }
    this.requestUiUpdate?.();
  }

  _activeDrawParams() {
    const p = this._animDur > 0 ? clamp01(this._animT / this._animDur) : 1;
    const ep = inOutSine(p);
    let gas = this._gasId;
    let beamAlpha = this._powerOn ? 1 : 0;
    let streamPhase = 0.78;
    let sweepP = -1;

    if (this._animKind === 'sweep') {
      beamAlpha = 0;
      sweepP = p < 1 ? p : -1;
    } else if (this._animKind === 'power-on') {
      beamAlpha = this._powerOn ? lerp(0.18, 1, ep) : 0;
      streamPhase = lerp(0.05, 0.85, ep);
    } else if (this._animKind === 'power-off') {
      beamAlpha = lerp(1, 0, ep);
      streamPhase = 0.85;
    } else if (this._animKind === 'gas-tour') {
      // Smoothly step Hydrogen -> Nitrogen -> Neon, resting on Neon
      if (p < 0.34) gas = 'H2';
      else if (p < 0.67) gas = 'N2';
      else gas = 'Ne';
      beamAlpha = this._powerOn ? 1 : 0;
      streamPhase = lerp(0.08, 0.82, ep);
    } else if (this._animKind === 'gas-swap') {
      beamAlpha = this._powerOn ? lerp(0.45, 1, ep) : 0;
      streamPhase = lerp(0.06, 0.8, ep);
    } else if (this._animKind === 'setup-intro') {
      beamAlpha = lerp(0.35, 1, ep);
      streamPhase = lerp(0.08, 0.75, ep);
    }
    return { gas, beamAlpha, streamPhase, sweepP };
  }

  draw(ctx, t) {
    const setup = this._isSetup();
    const light = isLightLab(t);
    const { gas, beamAlpha, streamPhase, sweepP } = this._activeDrawParams();
    const gasInfo = CANAL_GASES[gas] ?? CANAL_GASES.H2;

    // 1. Shared indoor chemistry lab bench backdrop
    drawLabBackdrop(ctx, W, H, t, { mode: 'bench', benchY: BENCH_Y, seed: 19, tileGrid: true });

    // 2. Shared canal-ray discharge tube (strictly L->R; setup shows dim plates Off with ZERO deflection)
    const res = drawDischargeTube(ctx, TUBE_RECT, t, {
      gas,
      streamPhase,
      platesOn: false,
      showPlates: setup,
      deflectProgress: 0,
      beamAlpha,
      showReference: false,
      showPumpPort: true,
      focusId: null,
      labels: true,
      labelSize: 24,
    });
    this._lastBoxes = res.boxes;

    // 3. Gentle continuous highlight sweep on b0 (anode -> cathode -> screen), fades out smoothly at rest
    if (sweepP >= 0 && sweepP < 1) {
      const pts = [res.boxes.anode, res.boxes.cathode, res.boxes.screen];
      const seg = sweepP * 2;
      const idx = Math.min(1, Math.floor(seg));
      const localU = inOutSine(clamp01(seg - idx));
      const a = pts[idx];
      const b = pts[idx + 1];
      const hx = lerp(a.x, b.x, localU);
      const hy = lerp(a.y, b.y, localU);
      const hw = lerp(a.w, b.w, localU);
      const hh = lerp(a.h, b.h, localU);
      const env = Math.sin(Math.PI * sweepP);
      const col = t.annot ?? t.gold ?? t.accent;
      ctx.save();
      rr(ctx, hx - 6, hy - 6, hw + 12, hh + 12, 16);
      ctx.fillStyle = alpha(col, (light ? 0.14 : 0.18) * env);
      ctx.fill();
      ctx.strokeStyle = alpha(col, 0.85 * env);
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Compact status / gas chip in top band (<= 4 labels total on stage)
    const gasCol = t[gasInfo.glowKey] ?? t.accent;
    if (setup) {
      drawBadge(ctx, t, 'Plates Off', 24, 12, mix(t.bgSurface, t.stroke, 0.35), 'left', 24);
      this._gasBadgeBox = drawBadge(ctx, t, gasInfo.name, W - 24, 12, gasCol, 'right', 24);
    } else if (!this._powerOn) {
      this._gasBadgeBox = drawBadge(ctx, t, 'Power Off', W - 24, 12, mix(t.bgSurface, t.stroke, 0.35), 'right', 24);
    } else {
      this._gasBadgeBox = drawBadge(ctx, t, gasInfo.name, W - 24, 12, gasCol, 'right', 24);
    }

    // 5. Three concise bench labels (24px, crisp contrast on lab bench, strictly inside canvas)
    const labelY = Math.min(H - 18, BENCH_Y + 46);
    const anodeCx = res.boxes.anode.x + res.boxes.anode.w / 2;
    const cathCx = res.boxes.cathode.x + res.boxes.cathode.w / 2;
    const scrCx = Math.min(W - 54, res.boxes.screen.x + res.boxes.screen.w / 2);

    ctx.save();
    ctx.font = font(t, 700, 24, false);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const inkCol = light ? darken(t.label, 0.1) : lighten(t.label, 0.12);
    ctx.fillStyle = inkCol;
    ctx.fillText('Anode', anodeCx, labelY);
    ctx.fillText('Cathode', cathCx, labelY);
    ctx.fillText('Screen', scrCx, labelY);
    ctx.restore();
  }

  testState() {
    const { gas, beamAlpha } = this._activeDrawParams();
    return {
      stage: this.stage,
      setup: this._isSetup(),
      powered: this._powerOn,
      gas,
      beamAlpha: Number(beamAlpha.toFixed(2)),
      platesOn: false,
      bendPx: 0,
    };
  }
}
