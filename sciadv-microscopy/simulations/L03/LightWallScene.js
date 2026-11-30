// LightWallScene.js - sciadv-microscopy L03 blk-l03-s07 (closing hook to L04).
// Grounded optical bench with circular ocular field (FR = 142) holding two bright points 0.2 µm apart:
//   - At 1,000×: r = 12 px, gap = 2.4 px, dx = 13.2 px -> outer-to-outer pair width bracket = 50.4 px (4*12 + 2.4).
//   - "0.2 µm apart" leader points cleanly to the centre seam (FX, FY).
//   - At 5,000×: r = 60 px, dx = 66 px, outer halo 1.25 * r = 75 px -> 66 + 75 = 141 px <= FR = 142 (zero clipping).
//   - Bottom strip compares an 88 px visible-light ripple against a 32 px 0.2 µm bracket (2.75× ratio).
// Motion: Beat 0 rests at 1,000×; Beat 1 animates 1,000× -> 5,000× (0.65 s) with 1,000× 50.4 px bracket;
// Beat 2 highlights the bottom wave-vs-gap strip (0.4 s accent pulse). Mag slider stays live on all beats.
// Tokens only: zero hardcoded colour literals, zero next-lesson terms, always µm.

import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  pill, rr, alpha, mix, lighten, darken, luma, inkOn, clamp, clamp01, lerp, inOutSine, font, drawCard,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { TONES, drawLabBackdrop, drawScaleField, softGlow } from '../shared/OpticsKit.js';

const FX = 204;
const FY = 188;
const FR = 142;                 // circular field radius, px
const DISC_1000 = 12;           // disc core radius at 1,000×, px
const SEAM = 0.2;               // seam gap as a fraction of disc radius (2.4 px at 1,000×)
const HALO_OUTER = 1.25;        // outer halo radius = 1.25 * r -> at 5,000×: 66 + 75 = 141 px <= FR = 142
const PAIR_WIDTH_1000 = 4 * DISC_1000 + DISC_1000 * SEAM; // exact 50.4 px outer-to-outer at 1,000×
const WAVE_PX = 88;             // one visible-light ripple in bottom strip, px
const GAP_PX = 32;              // 0.2 µm bracket in bottom strip, px (88 / 32 = 2.75×)

const CARD = { x: 380, y: 84, w: 282, h: 244 };
const STRIP = { x: 24, y: 358, w: 632, h: 112 };

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const fmtMag = (m) => `${Math.round(m).toLocaleString('en-US')}×`;

// Two bright optical discs with proportional soft blur (outer radius strictly 1.25 * r).
function drawOpticalDisc(ctx, col, x, y, r) {
  const outerR = r * HALO_OUTER;
  const g = ctx.createRadialGradient(x, y, r * 0.25, x, y, outerR);
  g.addColorStop(0, lighten(col, 0.35));
  g.addColorStop(0.68, col);
  g.addColorStop(0.82, alpha(col, 0.55));
  g.addColorStop(0.92, alpha(col, 0.22));
  g.addColorStop(1, alpha(col, 0));
  ctx.beginPath();
  ctx.arc(x, y, outerR, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
}

export class LightWallScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 520;
  static BEAT_STEP_MAP = MAP_3;
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'A microscope field of view holds two bright points 0.2 µm apart with a thin dark seam between them. Raising magnification from 1,000× to 5,000× enlarges the discs and blur together without sharpening the seam; below the field a repeating ripple of visible light stays 2.75 times wider than the 0.2 µm gap.';
  static CONTROLS = [
    { type: 'slider', id: 'mag', label: 'Magnification', min: 500, max: 5500, step: 100, value: 1000, suffix: '×' },
  ];

  constructor(container, config) {
    super(container, config);
    this._mag = 1000;
    this._magFrom = 1000;
    this._magCur = 1000;
    this._magTween = 1;
    this._intro = 0;
    this._stripPulse = 0;
    this._stripAnimating = false;
  }

  noteRows() { return []; }

  narrParts() {
    const { r, dx } = this._pair(this._magCur);
    const halfW = Math.min(FR - 6, dx + r * HALO_OUTER);
    const halfH = Math.min(FR - 6, r * HALO_OUTER);
    return {
      'disc-pair': [FX - halfW - 6, FY - halfH - 6, (halfW + 6) * 2, (halfH + 6) * 2],
      'gap-tag': [376, 22, 224, 48],
      'mag-dial': [CARD.x, CARD.y, CARD.w, 134],
      'width-bracket': [FX - 56, FY + 76, 112, 56],
      'light-wave': [236, STRIP.y + 8, 404, 62],
      'wave-gap': [256, STRIP.y + 66, 168, 40],
    };
  }

  enter(stage) {
    this._stripAnimating = false;
    if (stage === 0) {
      this._mag = 1000;
      this._magFrom = 1000;
      this._magCur = 1000;
      this._magTween = 1;
      this._stripPulse = 0;
      this._intro = reducedMotion() ? 1 : 0;
      this.animateFor(550);
    } else if (stage === 1) {
      // Animate smooth 1,000× -> 5,000× zoom (0.65 s) keeping discs merged while 50.4 px reference bracket stays clear
      this._intro = 1;
      this._stripPulse = 0;
      this._mag = 5000;
      this._magFrom = 1000;
      if (reducedMotion()) {
        this._magCur = 5000;
        this._magTween = 1;
      } else {
        this._magCur = 1000;
        this._magTween = 0;
        this.animateFor(900);
      }
    } else {
      // Beat 2: rests at 5,000× and runs 0.4 s accent highlight pulse on bottom wave-vs-gap strip
      this._intro = 1;
      this._mag = 5000;
      this._magFrom = 5000;
      this._magCur = 5000;
      this._magTween = 1;
      if (reducedMotion()) {
        this._stripPulse = 1;
        this._stripAnimating = false;
      } else {
        this._stripPulse = 0;
        this._stripAnimating = true;
        this.animateFor(700);
      }
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._intro < 1) {
      this._intro = Math.min(1, this._intro + d / 0.4);
    }
    if (this._magTween < 1) {
      this._magTween = Math.min(1, this._magTween + d / 0.65);
      this._magCur = lerp(this._magFrom, this._mag, inOutSine(this._magTween));
    } else {
      this._magCur = this._mag;
    }
    if (this._stripAnimating) {
      this._stripPulse = Math.min(1, this._stripPulse + d / 0.4);
      if (this._stripPulse >= 1) {
        this._stripPulse = 1;
        this._stripAnimating = false;
      }
    }
  }

  busy() {
    return this._intro < 1 || this._magTween < 1 || this._stripAnimating;
  }

  getControlValue(id) {
    return id === 'mag' ? this._mag : super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'mag') {
      const next = clamp(Number(v), 500, 5500);
      if (Number.isFinite(next)) {
        this._mag = next;
        this._magFrom = next;
        this._magCur = next;
        this._magTween = 1;
        this.animateFor(350);
      }
    }
    this.requestUiUpdate?.();
  }

  _pair(mag = this._magCur) {
    const k = mag / 1000;
    const r = DISC_1000 * k;
    const gap = DISC_1000 * SEAM * k;
    const dx = r + gap / 2;
    return { r, gap, dx, outerExtent: dx + r * HALO_OUTER };
  }

  testState() {
    const p = this._pair(this._mag);
    return {
      stage: this.stage,
      mag: this._mag,
      discR: Math.round(p.r * 100) / 100,
      dx: Math.round(p.dx * 100) / 100,
      outerHaloExtent: Math.round(p.outerExtent * 100) / 100,
      fieldR: FR,
      bracket1000Px: Math.round(PAIR_WIDTH_1000 * 10) / 10,
      gapUm: 0.2,
      wavePx: WAVE_PX,
      gapPx: GAP_PX,
      waveRatio: Math.round((WAVE_PX / GAP_PX) * 100) / 100,
    };
  }

  _drawField(ctx, c, T) {
    const { r, dx } = this._pair(this._magCur);
    const dark = luma(c.bgDeep) < 0.5;
    const fieldBg = dark ? mix(c.bgDeep, c.stroke, 0.22) : darken(mix(c.waste, c.bgDeep, 0.35), 0.55);
    const discCol = lighten(T.lampGlow, 0.22);
    const fieldInk = inkOn(c, fieldBg);

    drawScaleField(ctx, c, FX, FY, FR, {
      showScaleBar: false,
      fieldBg,
      tone: T.darkMetal,
      drawInside: (g) => {
        drawOpticalDisc(g, discCol, FX - dx, FY, r);
        drawOpticalDisc(g, discCol, FX + dx, FY, r);

        // Beat 1: exact 50.4 px outer-to-outer 1,000× reference bracket (4 * 12 + 2.4) below the pair
        if (this.stage === 1) {
          const halfB = PAIR_WIDTH_1000 / 2; // 25.2 px -> total 50.4 px
          const by = FY + 88;
          g.save();
          g.strokeStyle = alpha(fieldInk, 0.92);
          g.lineWidth = 2.6;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(FX - halfB, by - 8);
          g.lineTo(FX - halfB, by);
          g.lineTo(FX + halfB, by);
          g.lineTo(FX + halfB, by - 8);
          g.stroke();

          g.font = font(c, 700, 26, true);
          g.fillStyle = alpha(fieldInk, 0.92);
          g.textAlign = 'center';
          g.textBaseline = 'top';
          g.fillText('1,000×', FX, by + 6);
          g.restore();
        }
      },
    });
  }

  _drawGapLeader(ctx, c) {
    // "0.2 µm apart" pill top-right with crisp elbow leader pointing strictly to centre seam (FX, FY)
    const tag = pill(ctx, c, '0.2 µm apart', 380, 48, {
      bg: c.s4,
      ink: inkOn(c, c.s4),
      size: 26,
      align: 'left',
    });

    const startX = tag.x0 - 4;
    const elbowY = 48;
    const tipY = FY - 6;

    ctx.save();
    // Subtle contrast backing so vertical drop reads crisply across bezel & dark field
    ctx.beginPath();
    ctx.moveTo(startX, elbowY);
    ctx.lineTo(FX, elbowY);
    ctx.lineTo(FX, tipY);
    ctx.strokeStyle = alpha(c.bgDeep, 0.72);
    ctx.lineWidth = 5.4;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(startX, elbowY);
    ctx.lineTo(FX, elbowY);
    ctx.lineTo(FX, tipY);
    ctx.strokeStyle = c.s4;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Arrowhead pointing cleanly to the exact centre seam (FX, FY)
    ctx.beginPath();
    ctx.moveTo(FX, FY);
    ctx.lineTo(FX - 6, FY - 11);
    ctx.lineTo(FX + 6, FY - 11);
    ctx.closePath();
    ctx.fillStyle = c.s4;
    ctx.fill();
    ctx.restore();
  }

  _drawReadoutCard(ctx, c) {
    drawCard(ctx, c, CARD.x, CARD.y, CARD.w, CARD.h, 1, { accent: c.s2 });

    const padX = CARD.x + 18;
    const innerW = CARD.w - 36;
    const frac = clamp01((this._magCur - 500) / 5000);

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    // Magnification label & value on separate lines (zero "magnification1000x" text collision!)
    ctx.font = font(c, 700, 26, true);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('Magnification', padX, CARD.y + 14);

    ctx.font = font(c, 800, 34, true);
    ctx.fillStyle = c.accent;
    ctx.fillText(fmtMag(this._magCur), padX, CARD.y + 48);

    // Live magnification meter bar
    const my = CARD.y + 96;
    const mh = 12;
    rr(ctx, padX, my, innerW, mh, 6);
    ctx.fillStyle = mix(c.bgDeep, c.stroke, 0.3);
    ctx.fill();
    rr(ctx, padX, my, Math.max(12, innerW * frac), mh, 6);
    ctx.fillStyle = c.accent;
    ctx.fill();

    // Subtle divider
    ctx.beginPath();
    ctx.moveTo(padX, CARD.y + 124);
    ctx.lineTo(CARD.x + CARD.w - 18, CARD.y + 124);
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Fixed specimen-space gap readout (always µm)
    ctx.font = font(c, 700, 26, true);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('Gap on slide', padX, CARD.y + 140);

    ctx.font = font(c, 800, 34, true);
    ctx.fillStyle = c.s4;
    ctx.fillText('0.2 µm', padX, CARD.y + 174);
    ctx.restore();
  }

  _drawWaveStrip(ctx, c, T) {
    const sx = STRIP.x;
    const sy = STRIP.y;
    const sw = STRIP.w;
    const sh = STRIP.h;
    const pulse = this.stage >= 2 ? inOutSine(clamp01(this._stripPulse)) : 0;

    drawCard(ctx, c, sx, sy, sw, sh, 1, { accent: this.stage >= 2 ? c.accent : c.stroke });

    // Beat 2: crisp animated accent rim & soft highlight glow settling cleanly at rest
    if (this.stage >= 2 && pulse > 0.01) {
      const expand = (1 - pulse) * 6;
      const rimPath = (g) => rr(g, sx - 2 - expand, sy - 2 - expand, sw + 4 + expand * 2, sh + 4 + expand * 2, 14);
      softGlow(ctx, rimPath, c.accent, 3);
      ctx.save();
      rimPath(ctx);
      ctx.strokeStyle = alpha(c.accent, 0.35 + 0.65 * pulse);
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
    }

    // Left pill (>= 26 px, plain visible-light label)
    const tagBg = this.stage >= 2 ? c.accent : c.bgSurface;
    const tagInk = this.stage >= 2 ? inkOn(c, c.accent) : c.label;
    pill(ctx, c, 'Visible light', sx + 16, sy + 56, {
      bg: tagBg,
      ink: tagInk,
      size: 26,
      align: 'left',
    });

    // Repeating visible-light ripple: exact 88 px cycle (x = 240..636)
    const x0 = 244;
    const x1 = sx + sw - 22;
    const midY = sy + 44;
    const amp = 14;
    const cycleX = 264; // highlighted single 88 px ripple aligned with the 32 px 0.2 µm bracket

    ctx.save();
    // Subtle 88 px span guide above one full ripple
    const spanW = WAVE_PX * (this.stage >= 2 ? (0.4 + 0.6 * pulse) : 1);
    ctx.strokeStyle = alpha(T.lampGlow, this.stage >= 2 ? 0.92 : 0.55);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cycleX, sy + 20);
    ctx.lineTo(cycleX, sy + 14);
    ctx.lineTo(cycleX + spanW, sy + 14);
    ctx.lineTo(cycleX + spanW, sy + 20);
    ctx.stroke();

    // Smooth repeating golden sine wave (88 px period)
    ctx.beginPath();
    for (let x = 0; x <= x1 - x0; x += 2) {
      const y = midY - amp * Math.sin(((x0 + x - cycleX) / WAVE_PX) * Math.PI * 2);
      if (x === 0) ctx.moveTo(x0, y);
      else ctx.lineTo(x0 + x, y);
    }
    ctx.strokeStyle = T.lampGlow;
    ctx.lineWidth = 4.2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    // Exact 32 px 0.2 µm bracket directly under the start of the 88 px ripple (88 / 32 = 2.75×)
    const by = sy + 88;
    const brCol = this.stage >= 2 ? c.s4 : c.label;
    ctx.strokeStyle = brCol;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cycleX, by - 10);
    ctx.lineTo(cycleX, by);
    ctx.lineTo(cycleX + GAP_PX, by);
    ctx.lineTo(cycleX + GAP_PX, by - 10);
    ctx.stroke();

    ctx.font = font(c, 700, 26, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('0.2 µm gap', cycleX + GAP_PX + 14, by - 4);
    ctx.restore();
  }

  draw(ctx, c) {
    const T = TONES(c);
    drawLabBackdrop(ctx, c, 680, 520, { variant: 'optics', benchY: 484 });
    this._drawField(ctx, c, T);
    this._drawGapLeader(ctx, c);
    this._drawReadoutCard(ctx, c);
    this._drawWaveStrip(ctx, c, T);
  }
}
