// PulleyTensionLabScene.js - Compact 680x340 companion lab for L02 Socratic episode
// (The force inside the thread). Reuses MachineKit stand, pulleys, thread, bobs, washer,
// and force arrows across single-pulley imbalance (200 g + 1 g) and twin-pulley middle spring scale.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, pill, rr, drawBackdrop, drawFloor, clamp01, font, inkOn,
} from 'simulations/base/kit/SimLook.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { drawPulley } from 'simulations/base/kit/SimProps.js';
import {
  drawStand, drawThread, drawBob, drawWasher, drawForce, toneCol, steelCol, rubberCol, ironCol,
} from '../shared/MachineKit.js';

const W = 680;
const H = 340;
const GROUND = 314;
const RUN_S = 1.15;
const one = (idx) => [{ idx, dwellMs: null }];
const outCubic = (u) => 1 - Math.pow(1 - clamp01(u), 3);

// Single-pulley geometry (stages 0 & 1)
const ROD_X = 116;
const PX = 344;
const PR = 38;
const SR = PR - 4;
const XL = PX - SR;
const XR = PX + SR;
const Y0 = 152;
const BOB_W = 44;
const BOB_H = Math.round(BOB_W * 1.12);
const DROP_DIST = 44;
const PAD_Y = Y0 + 16 + BOB_H + DROP_DIST;

// Twin-pulley horizontal scale geometry (stages 2 & 3)
const GX1 = 204;
const GX2 = 476;
const GPY = 122;
const GR = 22;
const GSR = GR - 3;

export class PulleyTensionLabScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTROLS_IN_SIGHT = true;
  static BEAT_STEP_MAP = [one(0), one(1), one(2), one(3)];
  static ARIA_LABEL = 'Pulley bench lab comparing two 200 g bobs on one light string, adding a 1 g washer to break balance, and reading a spring scale tied in the middle of the string.';

  static CONTROLS = [
    {
      id: 'pulley',
      type: 'segmented',
      label: 'Pulley',
      options: ['200 g each', 'Add 1 g'],
      value: '200 g each',
    },
    {
      id: 'scale',
      type: 'segmented',
      label: 'Scale',
      options: ['Covered (?)', 'Wall + 200 g', '200 g + 200 g', 'Wall + 400 g'],
      value: 'Covered (?)',
    },
  ];

  static EPISODE_STATES = {
    'setup-balanced': {
      beat: 0,
      params: { pulley: '200 g each' },
      interactiveControls: [],
      ariaLabel: { en: 'Two equal 200 g brass bobs hang level over a smooth pulley while tweezers hold a 1 g washer above the left bob.' },
    },
    'observe-washer-lab': {
      beat: 1,
      params: { pulley: '200 g each' },
      interactiveControls: ['pulley'],
      ariaLabel: { en: 'Balanced 200 g bobs on one thread. Choose Add 1 g or tap the left bob to drop the 1 g washer and watch both sides.' },
      observations: {
        pulley: {
          '200 g each': 'With 200 g on each side, the weights balance and both bobs hang still.',
          'Add 1 g': 'The 1 g washer makes the left side (201 g) speed downward while the right bob (200 g) rides upward.',
        },
      },
    },
    'coach-threshold-lab': {
      beat: 1,
      params: { pulley: '200 g each' },
      interactiveControls: ['pulley'],
      ariaLabel: { en: 'Test whether 1 g is enough to move 200 g bobs: select Add 1 g and watch the growing-gap trail dots.' },
      observations: {
        pulley: {
          '200 g each': 'Equal 200 g bobs hold steady because zero net force acts.',
          'Add 1 g': 'Even 1 g leaves an unbalanced pull: the trail gaps grow wider as both bobs accelerate.',
        },
      },
    },
    'coach-local-pull-lab': {
      beat: 1,
      params: { pulley: '200 g each' },
      interactiveControls: ['pulley'],
      ariaLabel: { en: 'Watch the whole thread over the pulley when you select Add 1 g.' },
      observations: {
        pulley: {
          '200 g each': 'One continuous thread links the left bob over the pulley to the right bob.',
          'Add 1 g': 'The pull travels all along the thread over the pulley, lifting the right 200 g bob upward.',
        },
      },
    },
    'setup-scale-check': {
      beat: 2,
      params: { scale: 'Covered (?)' },
      interactiveControls: [],
      ariaLabel: { en: 'Two equal 200 g (1.96 N) bobs hang over two smooth guide pulleys with a covered spring scale tied in the middle.' },
    },
    'coach-scale-2w-lab': {
      beat: 2,
      params: { scale: 'Wall + 200 g' },
      interactiveControls: ['scale'],
      ariaLabel: { en: 'Compare Wall + 200 g, 200 g + 200 g, and Wall + 400 g on the middle spring scale.' },
      observations: {
        scale: {
          'Covered (?)': 'Scale window is covered so you can predict before testing.',
          'Wall + 200 g': 'The wall pulls left with 1.96 N while the bob pulls right with 1.96 N — the scale reads 1.96 N.',
          '200 g + 200 g': 'The left bob pulls left with 1.96 N (the exact same pull as the wall!), so the scale still reads 1.96 N.',
          'Wall + 400 g': 'Putting both 200 g bobs on the same side pulls with 3.92 N each way — now the scale stretches twice as far to 3.92 N!',
        },
      },
    },
    'coach-scale-0-lab': {
      beat: 2,
      params: { scale: 'Covered (?)' },
      interactiveControls: ['scale'],
      ariaLabel: { en: 'Choose 200 g + 200 g to uncover the middle spring scale between the two equal weights.' },
      observations: {
        scale: {
          'Covered (?)': 'Scale window is covered; choose 200 g + 200 g to check whether the middle pull cancels to zero.',
          'Wall + 200 g': 'The wall pulls left with 1.96 N and the bob pulls right with 1.96 N, stretching the coil to 1.96 N.',
          '200 g + 200 g': 'Outward 1.96 N pulls on both ends keep the scale stationary while stretching the spring inside to 1.96 N — not 0 N.',
          'Wall + 400 g': 'With 400 g pulling on the right and the wall pulling back 3.92 N on the left, the coil stretches twice as far to 3.92 N.',
        },
      },
    },
    'summary-tension': {
      beat: 3,
      params: { scale: '200 g + 200 g' },
      interactiveControls: [],
      ariaLabel: { en: 'Two 200 g (1.96 N) bobs hang at rest while the middle spring scale reads 1.96 N, matching one weight.' },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._pulley = '200 g each';
    this._scale = 'Covered (?)';
    this._stateId = 'setup-balanced';
    this._animT = RUN_S;
    this._hitBox = { x: 256, y: 50, w: 220, h: 246 };
    this._replayBox = null;
  }

  _startAnim() {
    this._animT = reducedMotion() || dur(RUN_S) <= 0 ? RUN_S : 0;
    if (this._animT < RUN_S) this.animateFor?.(1350);
  }

  enter(stage) {
    this._stateId = stage === 0
      ? 'setup-balanced'
      : stage === 1
        ? 'observe-washer-lab'
        : stage === 2
          ? 'coach-scale-2w-lab'
          : 'summary-tension';
    this._pulley = stage === 1 ? 'Add 1 g' : '200 g each';
    this._scale = stage === 2 ? 'Wall + 200 g' : (stage === 3 ? '200 g + 200 g' : 'Covered (?)');
    if (stage === 0) {
      this._animT = RUN_S;
    } else {
      this._startAnim();
    }
    this.requestUiUpdate?.();
  }

  applyEpisodeStateCustom(stateId) {
    this._stateId = stateId;
    const settled = stateId.startsWith('setup-') || reducedMotion() || dur(RUN_S) <= 0;
    this._animT = settled ? RUN_S : 0;
    if (this._animT < RUN_S) this.animateFor?.(1350);
  }

  isControlHidden(id) {
    if (id === 'pulley') return this.stage !== 1;
    if (id === 'scale') return this.stage !== 2;
    return super.isControlHidden(id);
  }

  getControlValue(id) {
    if (id === 'pulley') return this._pulley;
    if (id === 'scale') return this._scale;
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._applyingEpisodeState && !this._guard(id)) return;
    if (id === 'pulley') {
      this._pulley = String(v);
    } else if (id === 'scale') {
      this._scale = String(v);
    } else {
      return;
    }
    const settled = (this._applyingEpisodeState && this._stateId.startsWith('setup-'))
      || reducedMotion() || dur(RUN_S) <= 0;
    this._animT = settled ? RUN_S : 0;
    if (this._animT < RUN_S) this.animateFor?.(1350);
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (!p) return false;
    const rb = this._replayBox;
    if (rb && p.x >= rb.x - 8 && p.x <= rb.x + rb.w + 8 && p.y >= rb.y - 8 && p.y <= rb.y + rb.h + 8) {
      this._startAnim();
      return true;
    }
    const b = this._hitBox;
    if (p.x < b.x || p.x > b.x + b.w || p.y < b.y || p.y > b.y + b.h) return false;
    if (this.stage < 2 && this._guard('pulley')) {
      const next = this._pulley === 'Add 1 g' ? '200 g each' : 'Add 1 g';
      this._pulley = next;
      this._startAnim();
      this.recordObservation('pulley', next);
      this.requestUiUpdate?.();
      return true;
    }
    if (this.stage >= 2 && this._guard('scale')) {
      const next = this._scale === '200 g + 200 g' ? 'Wall + 200 g' : '200 g + 200 g';
      this._scale = next;
      this._startAnim();
      this.recordObservation('scale', next);
      this.requestUiUpdate?.();
      return true;
    }
    return false;
  }

  update(d) {
    if (this._animT < RUN_S) {
      this._animT = Math.min(RUN_S, this._animT + d);
    }
  }

  busy() {
    return this._animT < RUN_S;
  }

  draw(ctx, c) {
    drawBackdrop(ctx, c, 'plain', { setting: 'lab' });
    drawFloor(ctx, c, GROUND, { setting: 'lab' });
    this._replayBox = null;
    if (this.stage < 2) {
      this._drawSinglePulley(ctx, c);
    } else {
      this._drawScaleRig(ctx, c);
    }
  }

  _drawSinglePulley(ctx, c) {
    const isSetup = this.stage === 0 || this._stateId === 'setup-balanced';
    const isDrop = !isSetup && this._pulley === 'Add 1 g';
    const dropU = clamp01(this._animT / 0.25);
    const moveU = clamp01((this._animT - 0.25) / (RUN_S - 0.25));
    const s = isDrop ? DROP_DIST * moveU * moveU : 0;

    const stand = drawStand(ctx, c, { x: ROD_X, groundY: GROUND, h: 258, arm: PX - ROD_X + 16 });
    const py = stand.armY + 42;

    // Rubber landing pad under left bob
    rr(ctx, XL - 34, PAD_Y, 68, GROUND - PAD_Y + 2, 5);
    ctx.fillStyle = rubberCol(c);
    ctx.fill();
    ctx.strokeStyle = darken(rubberCol(c), 0.4);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Pulley fork
    rr(ctx, PX - 5, stand.armY, 10, py - stand.armY, 4);
    ctx.fillStyle = steelCol(c);
    ctx.fill();
    ctx.strokeStyle = darken(steelCol(c), 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Start mark dashed ticks outside bobs
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = alpha(c.label, 0.7);
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    for (const [a, b] of [[XL - 58, XL - 26], [XR + 26, XR + 58]]) {
      ctx.beginPath();
      ctx.moveTo(a, Y0);
      ctx.lineTo(b, Y0);
      ctx.stroke();
    }
    ctx.restore();

    const lTop = Y0 + s;
    const rTop = Y0 - s;

    // Glowing string when Add 1 g is running
    if (isDrop) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(XL, lTop);
      ctx.lineTo(XL, py);
      ctx.arc(PX, py, SR, Math.PI, 0);
      ctx.lineTo(XR, rTop);
      ctx.strokeStyle = alpha(toneCol(c, 5), 0.26);
      ctx.lineWidth = 16;
      ctx.stroke();
      ctx.strokeStyle = alpha(toneCol(c, 5), 0.55);
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.restore();
    }

    drawPulley(ctx, c, PX, py, PR);
    // Steel rim + rotating spoke markers so the pulley visibly turns as the string runs
    const wheelAng = -s / SR;
    ctx.save();
    ctx.translate(PX, py);
    ctx.rotate(wheelAng);
    ctx.strokeStyle = alpha(darken(steelCol(c), 0.45), 0.6);
    ctx.lineWidth = 2.5;
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -(PR - 8), Math.sin(a) * -(PR - 8));
      ctx.lineTo(Math.cos(a) * (PR - 8), Math.sin(a) * (PR - 8));
      ctx.stroke();
    }
    ctx.restore();

    ctx.beginPath();
    ctx.arc(PX, py, PR - 1, 0, Math.PI * 2);
    ctx.strokeStyle = darken(steelCol(c), 0.5);
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = steelCol(c);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PX, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = steelCol(c);
    ctx.fill();
    ctx.strokeStyle = darken(steelCol(c), 0.5);
    ctx.lineWidth = 2;
    ctx.stroke();

    for (let i = 0; i < 10; i++) {
      const a0 = Math.PI + (i / 10) * Math.PI;
      const a1 = Math.PI + ((i + 1) / 10) * Math.PI;
      drawThread(ctx, c, {
        x0: PX + SR * Math.cos(a0), y0: py + SR * Math.sin(a0),
        x1: PX + SR * Math.cos(a1), y1: py + SR * Math.sin(a1),
        w: 3,
      });
    }
    drawThread(ctx, c, { x0: XL, y0: py, x1: XL, y1: lTop + 2, w: 3 });
    drawThread(ctx, c, { x0: XR, y0: py, x1: XR, y1: rTop + 2, w: 3 });

    const bl = drawBob(ctx, c, { x: XL, top: lTop, w: BOB_W, metal: 'brass' });
    const br = drawBob(ctx, c, { x: XR, top: rTop, w: BOB_W, metal: 'brass' });

    // Washer in tweezers above left bob OR landed on top
    if (isDrop) {
      drawWasher(ctx, c, { x: XL, y: lTop + 16 - 40 * (1 - dropU * dropU), r: 12 });
    } else {
      const wy = lTop - 26;
      drawWasher(ctx, c, { x: XL, y: wy, r: 12 });
      this._tweezers(ctx, c, XL - 11, wy - 6);
    }

    // Equal-time growing-gap strobe dots between strands + force arrows when accelerating
    if (isDrop && moveU > 0.05) {
      const dots = 5;
      for (let k = 0; k <= dots; k++) {
        const sk = DROP_DIST * Math.pow(k / dots, 2);
        if (sk > s + 0.5) break;
        ctx.beginPath();
        ctx.arc(PX, Y0 + 40 + sk, 4.8, 0, Math.PI * 2);
        ctx.fillStyle = toneCol(c, 8);
        ctx.fill();
        ctx.strokeStyle = darken(toneCol(c, 8), 0.4);
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      const scaleU = outCubic(moveU);
      const tLen = 38 * scaleU;
      const wLeft = 46 * scaleU;
      const wRight = 32 * scaleU;
      if (tLen > 6) {
        drawForce(ctx, c, { x: XL, y: lTop, dx: 0, dy: -tLen, tone: 'pull', width: 9, label: 'Tension', side: -1, size: 15 });
        drawForce(ctx, c, { x: XR, y: rTop, dx: 0, dy: -tLen, tone: 'pull', width: 9, label: 'Tension', side: 1, size: 15 });
        drawForce(ctx, c, { x: XL, y: bl.centre.y, dx: 0, dy: wLeft, tone: 'load', width: 9, label: 'Weight', side: 1, size: 15 });
        drawForce(ctx, c, { x: XR, y: br.centre.y, dx: 0, dy: wRight, tone: 'load', width: 9, label: 'Weight', side: -1, size: 15 });
      }
    }

    // Mass pills
    pill(ctx, c, isDrop ? '201 g' : '200 g', XL - BOB_W / 2 - 10, bl.centre.y, { size: 18, align: 'right', bg: c.raised });
    pill(ctx, c, '200 g', XR + BOB_W / 2 + 10, br.centre.y, { size: 18, align: 'left', bg: c.raised });
    if (!isDrop) {
      pill(ctx, c, '1 g washer', XL - 52, Y0 - 52, { size: 16, align: 'right', bg: c.bgSurface });
    }

    // Open-canvas status pill (no heavy narration box!)
    if (isSetup) {
      pill(ctx, c, 'Both sides: 200 g at rest', 534, 30, { size: 16, align: 'center', bg: c.bgSurface });
    } else if (isDrop) {
      pill(ctx, c, '201 g > 200 g \u00b7 accelerating', 540, 30, {
        size: 16,
        align: 'center',
        bg: mix(c.raised, toneCol(c, 5), 0.25),
      });
      this._replayBox = pill(ctx, c, 'Replay', 610, GROUND - 36, {
        size: 16,
        align: 'center',
        bg: mix(c.raised, toneCol(c, 1), 0.22),
      });
    } else {
      pill(ctx, c, 'Balanced · 200 g each', 544, 30, { size: 16, align: 'center', bg: c.bgSurface });
    }

    if (this._guard('pulley')) {
      pill(ctx, c, 'Tap bobs or pick Pulley option below', W / 2, H - 18, { size: 15, align: 'center', bg: c.accent });
    }
  }

  _drawScaleRig(ctx, c) {
    const isSummary = this.stage === 3 || this._stateId === 'summary-tension';
    const mode = isSummary ? '200 g + 200 g' : this._scale;
    const isWall400 = mode === 'Wall + 400 g';
    const isWall = mode === 'Wall + 200 g' || isWall400;
    const isCovered = mode === 'Covered (?)';
    const u = outCubic(this._animT / 0.78);
    const ext = isCovered ? 0 : (isWall400 ? 18 : 9) * u;
    const forceLabel = isWall400 ? '3.92 N' : '1.96 N';
    const bobDip = ext * 0.45;

    // Horizontal overhead support frame on two posts
    const barY = 74;
    const steel = steelCol(c);
    const iron = ironCol(c);
    for (const px of [112, 568]) {
      rr(ctx, px - 6, barY, 12, GROUND - barY, 4);
      ctx.fillStyle = steel;
      ctx.fill();
      ctx.strokeStyle = darken(steel, 0.45);
      ctx.lineWidth = 2;
      ctx.stroke();
      rr(ctx, px - 24, GROUND - 16, 48, 16, 4);
      ctx.fillStyle = iron;
      ctx.fill();
      ctx.strokeStyle = darken(iron, 0.5);
      ctx.stroke();
    }
    rr(ctx, 104, barY - 8, 472, 14, 5);
    ctx.fillStyle = steel;
    ctx.fill();
    ctx.strokeStyle = darken(steel, 0.45);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Pulley brackets
    const sy = GPY - GSR;
    rr(ctx, GX2 - 5, barY + 6, 10, GPY - barY - 6, 4);
    ctx.fillStyle = steel;
    ctx.fill();
    ctx.strokeStyle = darken(steel, 0.45);
    ctx.stroke();
    if (!isWall) {
      rr(ctx, GX1 - 5, barY + 6, 10, GPY - barY - 6, 4);
      ctx.fillStyle = steel;
      ctx.fill();
      ctx.strokeStyle = darken(steel, 0.45);
      ctx.stroke();
    } else {
      // Sturdy left anchor post + eye hook
      rr(ctx, 124, barY + 6, 18, 48, 4);
      ctx.fillStyle = iron;
      ctx.fill();
      ctx.strokeStyle = darken(iron, 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(148, sy, 6, 0, Math.PI * 2);
      ctx.strokeStyle = darken(steel, 0.45);
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Inline horizontal spring scale in the middle (centred at x=340, y=sy)
    const sx = 340;
    const sw = 100;
    const sh = 36;
    const leftHookX = sx - sw / 2 - ext;
    const rightHookX = sx + sw / 2 + ext;

    // Threads from scale to pulleys/wall
    if (isWall) {
      drawThread(ctx, c, { x0: 152, y0: sy, x1: leftHookX, y1: sy, w: 3 });
    } else {
      drawThread(ctx, c, { x0: GX1, y0: sy, x1: leftHookX, y1: sy, w: 3 });
      for (let i = 0; i < 6; i++) {
        const a0 = Math.PI + (i / 6) * (Math.PI * 0.5);
        const a1 = Math.PI + ((i + 1) / 6) * (Math.PI * 0.5);
        drawThread(ctx, c, {
          x0: GX1 + GSR * Math.cos(a0), y0: GPY + GSR * Math.sin(a0),
          x1: GX1 + GSR * Math.cos(a1), y1: GPY + GSR * Math.sin(a1),
          w: 3,
        });
      }
      drawThread(ctx, c, { x0: GX1 - GSR, y0: GPY, x1: GX1 - GSR, y1: 184 + bobDip, w: 3 });
    }

    drawThread(ctx, c, { x0: rightHookX, y0: sy, x1: GX2, y1: sy, w: 3 });
    for (let i = 0; i < 6; i++) {
      const a0 = -Math.PI / 2 + (i / 6) * (Math.PI * 0.5);
      const a1 = -Math.PI / 2 + ((i + 1) / 6) * (Math.PI * 0.5);
      drawThread(ctx, c, {
        x0: GX2 + GSR * Math.cos(a0), y0: GPY + GSR * Math.sin(a0),
        x1: GX2 + GSR * Math.cos(a1), y1: GPY + GSR * Math.sin(a1),
        w: 3,
      });
    }
    drawThread(ctx, c, { x0: GX2 + GSR, y0: GPY, x1: GX2 + GSR, y1: 184 + bobDip, w: 3 });

    // Guide pulleys
    if (!isWall) drawPulley(ctx, c, GX1, GPY, GR);
    drawPulley(ctx, c, GX2, GPY, GR);

    // Hanging bobs (or wall anchor label)
    if (!isWall) {
      const bl = drawBob(ctx, c, { x: GX1 - GSR, top: 182 + bobDip, w: 42, metal: 'brass' });
      pill(ctx, c, '200 g (1.96 N)', GX1 - GSR - 14, bl.bottom + 20, { size: 15, align: 'center', bg: c.raised });
      if (isSummary && u > 0.2) {
        drawForce(ctx, c, { x: GX1 - GSR, y: 182 + bobDip, dx: 0, dy: -34 * u, tone: 'pull', width: 8, label: '1.96 N', side: -1, size: 15 });
        drawForce(ctx, c, { x: GX1 - GSR, y: bl.centre.y, dx: 0, dy: 34 * u, tone: 'load', width: 8, side: 1 });
      }
    } else {
      pill(ctx, c, `Wall \u2190 ${forceLabel}`, 148, 174, { size: 15, align: 'center', bg: c.raised });
    }
    if (isWall400) {
      const br1 = drawBob(ctx, c, { x: GX2 + GSR, top: 162 + bobDip, w: 38, metal: 'brass' });
      const br2 = drawBob(ctx, c, { x: GX2 + GSR, top: br1.bottom - 2, w: 38, metal: 'brass' });
      pill(ctx, c, '400 g (3.92 N)', GX2 + GSR + 14, br2.bottom + 18, { size: 15, align: 'center', bg: c.raised });
    } else {
      const br = drawBob(ctx, c, { x: GX2 + GSR, top: 182 + bobDip, w: 42, metal: 'brass' });
      pill(ctx, c, '200 g (1.96 N)', GX2 + GSR + 14, br.bottom + 20, { size: 15, align: 'center', bg: c.raised });
      if (isSummary && u > 0.2) {
        drawForce(ctx, c, { x: GX2 + GSR, y: 182 + bobDip, dx: 0, dy: -34 * u, tone: 'pull', width: 8, label: '1.96 N', side: 1, size: 15 });
        drawForce(ctx, c, { x: GX2 + GSR, y: br.centre.y, dx: 0, dy: 34 * u, tone: 'load', width: 8, side: -1 });
      }
    }

    // Inline spring scale body + coil + readout
    rr(ctx, sx - sw / 2, sy - sh / 2, sw, sh, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = darken(steel, 0.45);
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Scale hooks
    ctx.strokeStyle = steel;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - sw / 2, sy);
    ctx.lineTo(leftHookX, sy);
    ctx.moveTo(sx + sw / 2, sy);
    ctx.lineTo(rightHookX, sy);
    ctx.stroke();

    if (isCovered) {
      rr(ctx, sx - sw / 2 + 8, sy - sh / 2 + 6, sw - 16, sh - 12, 6);
      ctx.fillStyle = mix(c.s2, c.bgSurface, 0.35);
      ctx.fill();
      ctx.fillStyle = inkOn(c, mix(c.s2, c.bgSurface, 0.35));
      ctx.font = font(c, 800, 18, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('? N', sx, sy + 1);
    } else {
      // Horizontal pull arrows on BOTH hooks of the spring scale
      const fLen = (isWall400 ? 50 : 34) * u;
      if (fLen > 6) {
        drawForce(ctx, c, { x: leftHookX, y: sy, dx: -fLen, dy: 0, tone: 'pull', width: 8, label: forceLabel, side: -1, size: 15 });
        drawForce(ctx, c, { x: rightHookX, y: sy, dx: fLen, dy: 0, tone: 'pull', width: 8, label: forceLabel, side: 1, size: 15 });
      }

      // Internal zig-zag coil smoothly stretching with u
      ctx.save();
      const coilCol = toneCol(c, isWall400 ? 8 : 5);
      ctx.strokeStyle = coilCol;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const pad = 22 - (isWall400 ? 14 : 7) * u;
      const c0 = sx - sw / 2 + pad;
      const c1 = sx + sw / 2 - pad;
      ctx.moveTo(c0, sy);
      for (let i = 1; i <= 7; i++) {
        ctx.lineTo(c0 + ((c1 - c0) * i) / 8, sy + (i % 2 ? -7 : 7));
      }
      ctx.lineTo(c1, sy);
      ctx.stroke();
      ctx.restore();

      pill(ctx, c, `Scale: ${forceLabel}`, sx, sy + 58, {
        size: 16,
        align: 'center',
        bg: mix(c.raised, coilCol, 0.25),
      });

      // Calibrated visual Spring-Stretch Gauge (replaces static narration box)
      this._drawStretchGauge(ctx, c, sx, 212, isWall400 ? 1 : 0.5, u, coilCol, isWall, isWall400);

      this._replayBox = pill(ctx, c, 'Replay', 616, 26, {
        size: 15,
        align: 'center',
        bg: mix(c.raised, toneCol(c, 1), 0.22),
      });
    }

    const headText = isCovered
      ? 'Middle scale covered \u2014 predict the reading'
      : isWall400
        ? 'Wall + 400 g \u2192 2\u00d7 stretch (3.92 N)'
        : isWall
          ? 'Wall + 200 g \u2192 1\u00d7 stretch (1.96 N)'
          : '200 g + 200 g \u2192 same 1\u00d7 stretch (1.96 N)';
    pill(ctx, c, headText, isCovered ? W / 2 : 306, 26, { size: 16, align: 'center', bg: c.bgSurface });

    if (this._guard('scale')) {
      pill(ctx, c, 'Compare setups below to test the scale', W / 2, H - 18, { size: 15, align: 'center', bg: c.accent });
    }
  }

  _drawStretchGauge(ctx, c, cx, y, targetFrac, u, col, isWall, isWall400) {
    const bw = 204;
    const bh = 22;
    const bx = cx - bw / 2;
    const fillW = Math.max(0, bw * targetFrac * u);

    ctx.save();
    // Track background
    rr(ctx, bx, y, bw, bh, 9);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = alpha(c.label, 0.35);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Animated glossy tension bar
    if (fillW > 3) {
      rr(ctx, bx + 2, y + 2, Math.max(8, fillW - 4), bh - 4, 7);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.save();
      rr(ctx, bx + 2, y + 2, Math.max(8, fillW - 4), bh - 4, 7);
      ctx.clip();
      ctx.fillStyle = alpha(lighten(col, 0.45), 0.75);
      ctx.fillRect(bx + 6, y + 4, Math.max(0, fillW - 14), 4);
      ctx.restore();
    }

    // Center 1.96 N reference tick
    const midX = bx + bw / 2;
    ctx.strokeStyle = alpha(c.label, 0.65);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(midX, y - 4);
    ctx.lineTo(midX, y + bh + 4);
    ctx.stroke();

    // Axis ticks (all >= 15px)
    ctx.font = font(c, 700, 15, false);
    ctx.fillStyle = c.label;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText('0 N', bx, y + bh + 7);
    ctx.textAlign = 'center';
    ctx.fillText('1.96 N', midX, y + bh + 7);
    ctx.textAlign = 'right';
    ctx.fillText('3.92 N', bx + bw, y + bh + 7);
    ctx.restore();

    // Compact anchor-equivalence badge below meter
    const note = isWall400
      ? '2\u00d7 load \u2192 2\u00d7 stretch'
      : isWall
        ? 'Wall anchors left hook'
        : 'Left bob = wall hook';
    pill(ctx, c, note, cx, y + bh + 44, { size: 15, align: 'center', bg: c.bgSurface });
  }

  _tweezers(ctx, c, x, y) {
    const col = steelCol(c);
    const rim = darken(col, 0.45);
    ctx.save();
    ctx.lineCap = 'round';
    for (const [dx, dy] of [[-5, -2.5], [5, 2.5]]) {
      ctx.beginPath();
      ctx.moveTo(x - 86, y - 64);
      ctx.lineTo(x + dx * 0.3, y + dy);
      ctx.strokeStyle = rim;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
    ctx.restore();
  }
}
