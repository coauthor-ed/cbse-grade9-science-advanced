// SecondLensScene.js - sciadv-microscopy L01 blk-l01-s06 (closing hook to L02).
// Grounded bench cutaway using OpticsKit (drawLabBackdrop, drawThinLens, drawScaleField).
// CRITICAL SCIENCE: Lens 1 (objective) ALREADY produces an inverted view (rot = Math.PI)
// in the field ring on Beat 0! Dropping Lens 2 (eyepiece) smoothly scales 1.0x -> 2.2x
// and narrows the field (R: 95 -> 62, neighbours slide out) while keeping rot = Math.PI
// (ZERO second flip!). Drop/Lift buttons stay live on all 3 beats.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, lighten, darken, inkOn, lerp, inOutSine,
  rr, ellipse, pill, leader, drawShadow,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  TONES, quillBody, quillDisc, softGlow, drawLabBackdrop, drawThinLens, drawScaleField,
} from '../shared/OpticsKit.js';

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const MOVE_S = 0.6;
const BENCH_Y = 468;
const CX = 216;                          // cutaway tube centerline
const TUBE = { x: CX - 42, y: 146, w: 84, h: 274 };
const STAGE_Y = 408;
const LENS1_Y = 342;                     // objective seated over specimen
const HOLDER_Y = 98;                     // lens 2 waiting above tube mouth
const SEATED_Y = 194;                    // lens 2 seated inside upper tube
const EYE = { x: 500, y: 74, r: 32 };
const FIELD = { x: 500, y: 274, rWide: 95, rNarrow: 62 };
const SCALE_WIDE = 1.0;
const SCALE_NARROW = 2.2;
const FIXED_ROT = Math.PI;               // lens 1 already inverts; lens 2 NEVER flips again!
const NEIGHBOURS = [[66, -34], [-64, 38]];

export class SecondLensScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 520;
  static BEAT_STEP_MAP = MAP_3;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'Cutaway microscope tube on a bench: lens 1 already forms a small upside-down view in the field ring while lens 2 waits above. Dropping lens 2 magnifies the view and narrows the ring while keeping the same upside-down orientation.';
  static CONTROLS = [
    { type: 'button', id: 'drop', label: 'Drop lens 2 in' },
    { type: 'button', id: 'lift', label: 'Lift lens 2 out' },
  ];

  constructor(container, config) {
    super(container, config);
    this._t = 0;                         // 0 = lens 2 in holder, 1 = seated in tube
    this._target = 0;
    this._move = null;                   // { from, to, t }
    this.mode = 'drop';
  }

  noteRows() { return []; }

  narrParts() {
    const ly = lerp(HOLDER_Y, SEATED_Y, this._t);
    const R = lerp(FIELD.rWide, FIELD.rNarrow, this._t);
    return {
      'lens-first': [CX - 54, LENS1_Y - 26, 108, 52],
      'lens-second': [CX - 54, ly - 26, 108, 52],
      'field-ring': [FIELD.x - R - 16, FIELD.y - R - 16, (R + 16) * 2, (R + 16) * 2],
    };
  }

  _startMove(to) {
    this._target = to;
    this.mode = to === 1 ? 'lift' : 'drop';
    if (reducedMotion()) {
      this._t = to;
      this._move = null;
    } else {
      this._move = { from: this._t, to, t: 0 };
      this.animateFor(Math.round(MOVE_S * 1000) + 320);
    }
    this.requestUiUpdate?.();
  }

  enter(stage) {
    this._move = null;
    if (stage === 0) {
      // Beat 0: lens 1 seated (inverted wide view), lens 2 waiting in holder
      this._t = 0;
      this._target = 0;
      this.mode = 'drop';
      this.animateFor(250);
    } else if (stage === 1) {
      // Beat 1: smoothly animate lens 2 dropping into the tube (0.6 s)
      this._t = 0;
      this._startMove(1);
    } else {
      // Beat 2: settled two-lens view with gentle accent rim (distinct from beat 1)
      this._t = 1;
      this._target = 1;
      this.mode = 'lift';
      this.animateFor(250);
    }
    this.requestUiUpdate?.();
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (!v) return;
    if (id === 'drop' && this._target !== 1) this._startMove(1);
    else if (id === 'lift' && this._target !== 0) this._startMove(0);
    this.requestUiUpdate?.();
  }

  pointerDown(p) {
    if (this._move) return;
    const ly = lerp(HOLDER_Y, SEATED_Y, this._t);
    if (Math.hypot(p.x - CX, p.y - ly) < 46) {
      this._startMove(this._target === 0 ? 1 : 0);
    }
  }

  update(d) {
    const mv = this._move;
    if (!mv) return;
    mv.t += d;
    const u = Math.min(1, mv.t / MOVE_S);
    this._t = lerp(mv.from, mv.to, inOutSine(u));
    if (u >= 1) {
      this._t = mv.to;
      this._move = null;
    }
  }

  busy() { return this._move !== null; }

  testState() {
    const R = lerp(FIELD.rWide, FIELD.rNarrow, this._t);
    const sc = lerp(SCALE_WIDE, SCALE_NARROW, this._t);
    return {
      stage: this.stage,
      lensIn: Math.round(this._t * 100) / 100,
      ringR: Math.round(R),
      scale: Math.round(sc * 10) / 10,
      rot: FIXED_ROT,
      inverted: true,
      secondFlip: false,
    };
  }

  draw(ctx, c) {
    const T = TONES(c);
    const p = this._t;
    const ly = lerp(HOLDER_Y, SEATED_Y, p);

    drawLabBackdrop(ctx, c, 680, 520, {
      variant: 'bench',
      benchY: BENCH_Y,
      window: { x: 296, y: 26, w: 108, h: 92 },
      shelf: false,
      tileWall: true,
    });

    this._drawBaseAndTube(ctx, c, T);
    this._drawSlideAndSpecimen(ctx, c, T);
    this._drawLens(ctx, c, T, CX, LENS1_Y, 72, false);
    if (p < 0.98) this._drawHolder(ctx, c, T, 1 - p);
    this._drawLens(ctx, c, T, CX, ly, 72, this.stage === 2 && p > 0.8);
    this._drawEye(ctx, c, T);
    this._drawField(ctx, c, T);
    this._drawTags(ctx, c, T, ly);
  }

  _drawBaseAndTube(ctx, c, T) {
    // Bench base + lamp glow
    drawShadow(ctx, c, CX, BENCH_Y + 4, 72, 6, 0.55);
    quillBody(ctx, CX - 66, BENCH_Y - 38, 132, 38, 9, T.darkMetal, { lw: 2.4 });
    const lampPath = (g) => rr(g, CX - 20, BENCH_Y - 32, 40, 12, 5);
    softGlow(ctx, lampPath, T.lampGlow, 2.5);
    quillBody(ctx, CX - 20, BENCH_Y - 32, 40, 12, 5, T.lampGlow, { lw: 1.6 });

    // Cutaway tube interior
    ctx.save();
    rr(ctx, TUBE.x, TUBE.y, TUBE.w, TUBE.h, 8);
    ctx.fillStyle = alpha(darken(T.darkMetal, T.day ? 0.16 : 0.3), T.day ? 0.2 : 0.44);
    ctx.fill();
    ctx.restore();

    // Cutaway metal side walls
    quillBody(ctx, TUBE.x - 10, TUBE.y, 12, TUBE.h, 4, T.bodyMetal, { side: true, lw: 2 });
    quillBody(ctx, TUBE.x + TUBE.w - 2, TUBE.y, 12, TUBE.h, 4, T.bodyMetal, { side: true, lw: 2 });

    // Brass mouth & foot collars
    quillBody(ctx, TUBE.x - 14, TUBE.y - 6, TUBE.w + 28, 12, 4, T.brass, { lw: 2 });
    quillBody(ctx, TUBE.x - 14, TUBE.y + TUBE.h - 6, TUBE.w + 28, 12, 4, T.brass, { lw: 2 });
  }

  _drawSlideAndSpecimen(ctx, c, T) {
    // Stage & glass slide
    quillBody(ctx, CX - 62, STAGE_Y, 124, 11, 4, T.darkMetal, { lw: 2 });
    quillBody(ctx, CX - 38, STAGE_Y - 7, 76, 7, 2, T.glass, { lw: 1.5, fillAlpha: 0.85, rimCol: T.glassRim });

    // Small UPRIGHT specimen on slide (red head spot on LEFT so inverted view clearly shows head on RIGHT)
    ctx.save();
    ctx.translate(CX, STAGE_Y - 12);
    ellipse(ctx, 0, 0, 12, 5.5);
    ctx.fillStyle = T.specimenWarm;
    ctx.fill();
    ctx.strokeStyle = darken(T.specimenWarm, 0.38);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-6, -1, 2.8, 0, Math.PI * 2);
    ctx.fillStyle = c.bad;
    ctx.fill();
    ctx.restore();
  }

  _drawHolder(ctx, c, T, vis) {
    ctx.save();
    ctx.globalAlpha = vis;
    quillBody(ctx, CX - 48, 42, 96, 12, 4, T.brass, { lw: 2 });
    ctx.strokeStyle = T.darkMetal;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(CX - 38, 54); ctx.lineTo(CX - 38, HOLDER_Y + 6); ctx.lineTo(CX - 28, HOLDER_Y + 2);
    ctx.moveTo(CX + 38, 54); ctx.lineTo(CX + 38, HOLDER_Y + 6); ctx.lineTo(CX + 28, HOLDER_Y + 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawLens(ctx, c, T, x, y, span, glow) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 2);
    drawThinLens(ctx, c, 0, 0, span, { centerline: true, glow, labelSize: 26 });
    ctx.restore();
    // Brass edge rings
    quillBody(ctx, x - span / 2 - 7, y - 6, 9, 12, 3, T.brass, { lw: 1.6 });
    quillBody(ctx, x + span / 2 - 2, y - 6, 9, 12, 3, T.brass, { lw: 1.6 });
  }

  _drawEye(ctx, c, T) {
    // Sight link from tube mouth toward eye
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = alpha(c.labelMuted, 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(CX + 46, TUBE.y + 8);
    ctx.lineTo(EYE.x - EYE.r - 6, EYE.y + 10);
    ctx.stroke();
    ctx.restore();

    const sclera = T.day ? lighten(c.bgSurface, 0.55) : lighten(c.bgSurface, 0.78);
    quillDisc(ctx, EYE.x, EYE.y, EYE.r, sclera, { shade: 0.16, rim: 0.38, lw: 2.6 });
    quillDisc(ctx, EYE.x - 9, EYE.y + 8, 14, c.s1, { shade: 0.22, rim: 0.4, lw: 1.8 });
    ctx.beginPath();
    ctx.arc(EYE.x - 10, EYE.y + 9, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = darken(T.darkMetal, 0.45);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(EYE.x - 13, EYE.y + 4, 3, 0, Math.PI * 2);
    ctx.fillStyle = lighten(sclera, 0.75);
    ctx.fill();
  }

  _drawField(ctx, c, T) {
    const p = this._t;
    const R = lerp(FIELD.rWide, FIELD.rNarrow, p);
    const sc = lerp(SCALE_WIDE, SCALE_NARROW, p);
    const fieldBg = T.day ? lighten(c.bgSurface, 0.54) : lighten(c.bgSurface, 0.74);

    // Beat 1 ghost comparison ring showing how wide the single-lens field was
    if (this.stage === 1 && p > 0.15) {
      ctx.save();
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.arc(FIELD.x, FIELD.y, FIELD.rWide + 8, 0, Math.PI * 2);
      ctx.strokeStyle = alpha(c.labelMuted, 0.6 * p);
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }

    // Beat 2 gentle accent halo around the settled narrowed field ring (distinct from beat 1!)
    if (this.stage === 2) {
      softGlow(ctx, (g) => {
        g.beginPath();
        g.arc(FIELD.x, FIELD.y, R + 10, 0, Math.PI * 2);
      }, c.accent, 4);
    }

    drawScaleField(ctx, c, FIELD.x, FIELD.y, R, {
      showScaleBar: false,
      fieldBg,
      tone: this.stage === 2 ? darken(c.accent, 0.25) : T.darkMetal,
      drawInside: (g) => {
        // Neighbours slide outside the narrowed field ring as scale grows!
        for (const [nx, ny] of NEIGHBOURS) {
          this._drawOrganism(g, c, T, FIELD.x + nx * sc, FIELD.y + ny * sc, sc, FIXED_ROT, true);
        }
        // Hero organism: ALREADY inverted (FIXED_ROT = Math.PI) on Beat 0, stays Math.PI on Beat 1 & 2!
        this._drawOrganism(g, c, T, FIELD.x, FIELD.y, sc, FIXED_ROT, false);
      },
    });

    // Clear field status badge below ring (distinguishes beat 0 / beat 1 / beat 2 visually)
    const statusTxt = p < 0.5
      ? '1 lens · wide view'
      : (this.stage === 2 ? '2 lenses · same flip?' : '2 lenses · 2.2× wider');
    const statusBg = this.stage === 2 && p >= 0.5 ? c.accent : c.bgSurface;
    pill(ctx, c, statusTxt, FIELD.x, FIELD.y + FIELD.rWide + 38, {
      align: 'center',
      size: 26,
      bg: statusBg,
      ink: inkOn(c, statusBg),
    });
  }

  _drawOrganism(ctx, c, T, x, y, sc, rot, faint) {
    ctx.save();
    ctx.globalAlpha *= faint ? 0.45 : 1;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(sc, sc);

    // Flagellum tail pointing +x in local coords (-> left when inverted by Math.PI!)
    ctx.strokeStyle = darken(T.specimenWarm, 0.35);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.quadraticCurveTo(38, -11, 52, 4);
    ctx.stroke();

    // Quill-shaded teardrop body (NO face!)
    const bodyPath = (g) => ellipse(g, 0, 0, 23, 14);
    bodyPath(ctx);
    ctx.fillStyle = T.specimenWarm;
    ctx.fill();
    ctx.strokeStyle = darken(T.specimenWarm, 0.42);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Distinct asymmetric red eyespot marker on -x end (-> right when inverted by Math.PI!)
    ctx.beginPath();
    ctx.arc(-11, -2, 4.8, 0, Math.PI * 2);
    ctx.fillStyle = c.bad;
    ctx.fill();
    // Two internal granules
    ctx.fillStyle = darken(T.specimenWarm, 0.32);
    ctx.beginPath(); ctx.arc(3, 5, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(9, -4, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  _drawTags(ctx, c, T, ly) {
    // Lens 2 tag (top-left, tracks lens 2 cleanly)
    const l2Y = Math.max(66, Math.min(204, ly));
    const b2 = pill(ctx, c, 'Lens 2', 14, l2Y, { align: 'left', size: 26, bg: c.bgSurface, ink: c.label });
    leader(ctx, b2.x0 + b2.w + 4, l2Y, CX - 52, ly, alpha(c.labelMuted, 0.78), 2);

    // Lens 1 tag (mid-left)
    const b1 = pill(ctx, c, 'Lens 1', 14, LENS1_Y, { align: 'left', size: 26, bg: c.bgSurface, ink: c.label });
    leader(ctx, b1.x0 + b1.w + 4, LENS1_Y, CX - 52, LENS1_Y, alpha(c.labelMuted, 0.78), 2);

    // Specimen tag (bottom-left)
    const bs = pill(ctx, c, 'Specimen', 14, STAGE_Y + 6, { align: 'left', size: 26, bg: c.bgSurface, ink: c.label });
    leader(ctx, bs.x0 + bs.w + 4, STAGE_Y + 6, CX - 42, STAGE_Y - 6, alpha(c.labelMuted, 0.78), 2);

    // Eye tag (top-right, clear of eye disc)
    pill(ctx, c, 'Eye', EYE.x + EYE.r + 16, EYE.y, { align: 'left', size: 26, bg: c.bgSurface, ink: c.label });
  }
}
