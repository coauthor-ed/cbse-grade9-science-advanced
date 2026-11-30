// BacteriumBlueprintScene.js - L01 s07 (closing bridge to L02):
// Zoomed-in cast rod bacterium on a quiet microscopic depth field (drawScaleBadge("zoomed in"),
// zero false true-scale claim, never prints "plasmid").
// B0: coiled main chromosome highlighted (no premature drop or clock).
// B1: 2 small extra DNA loops inside cytoplasm highlighted with subtle self-copying pulse +
//     interactive tap or host Focus selector (Chromosome / Extra loops).
// B2: 20-minute division clock ticks 0 -> 20 min as drawMicrobeDivision smoothly splits 1 -> 2
//     daughter rods copying both chromosome and extra loops, ending cleanly at rest.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, clamp01, inOutSine, inkOn, rr, font, leader,
} from 'simulations/base/kit/SimLook.js';
import { drawDepthField } from 'simulations/base/kit/SimAtom.js';
import {
  TAU, isDay, bioPalette, cushionDisc, focusGlow,
  drawBacterium, drawMicrobeDivision, drawScaleBadge,
} from '../shared/index.js';

const W = 680;
const H = 430;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const BEAT_2 = [
  [{ idx: 1, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
];

const CELL_CX = 350;
const CELL_CY = 240;
const CELL_SIZE = 356;

// Geometry matching microbesAndDna.js drawSingleRod (wid = size * 0.46, inset = wid * 0.14)
const CELL_WID = CELL_SIZE * 0.46;
const CELL_INSET = CELL_WID * 0.14;
const INNER_W = CELL_SIZE - CELL_INSET * 2;
const INNER_H = CELL_WID - CELL_INSET * 2;
const CHROM_POS = { x: CELL_CX - INNER_W * 0.12, y: CELL_CY, rx: INNER_W * 0.29, ry: INNER_H * 0.4 };
const LOOP_SPOTS = [
  { x: CELL_CX + INNER_W * 0.24, y: CELL_CY - INNER_H * 0.06, r: Math.min(INNER_H * 0.24, INNER_W * 0.12) },
  { x: CELL_CX + INNER_W * 0.14, y: CELL_CY + INNER_H * 0.2, r: Math.min(INNER_H * 0.24, INNER_W * 0.12) },
];

const CLOCK = { x: 518, y: 70, r: 44 };
const DIV_CX = 340;
const DIV_CY = 252;
const DIV_SIZE = 200;

export class BacteriumBlueprintScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = {
    3: BEAT_STEP_MAP,
    2: BEAT_2,
    [Number.MAX_SAFE_INTEGER]: BEAT_STEP_MAP,
  };
  static ARIA_LABEL = 'Zoomed-in rod bacterium showing its coiled main chromosome, two small extra DNA loops inside the cell, and a 20-minute division into two daughter cells.';

  static CONTROLS = [
    {
      type: 'segmented',
      id: 'focusPart',
      label: 'Focus',
      options: [
        { value: 'chromosome', label: 'Chromosome' },
        { value: 'loops', label: 'Extra loops' },
      ],
      value: 'chromosome',
    },
    { type: 'button', id: 'divide', label: 'Divide (20 min)' },
  ];

  constructor(container, config) {
    super(container, config);
    this._focus = 'chromosome'; // 'chromosome' | 'loops'
    this._loopZoom = false;     // true when learner explicitly inspects Extra loops
    this._divMode = false;      // true on beat 2 or when Divide replay triggered
    this._animT = 0;
    this._animDur = 0.8;
    this._splitT = 0;           // 0..1 binary fission progress
    this._copyPulse = 0;        // 0..1 extra-loop self-copy pulse on beat 1
    this._zoomT = 1;            // 0..1 gentle entrance settle
  }

  noteRows() { return []; }

  narrParts() {
    if (this._divMode) {
      return {
        'main-chromosome': [110, 194, 150, 128],
        'extra-loops': [420, 194, 150, 128],
        'division-clock': [468, 22, 196, 108],
        'daughter-cells': [56, 176, 568, 170],
      };
    }
    return {
      'main-chromosome': [198, 168, 214, 144],
      'extra-loops': [378, 196, 134, 110],
      'division-clock': [468, 22, 196, 108],
      'daughter-cells': [120, 152, 460, 178],
    };
  }

  enter(stage) {
    const reduced = !!this.reducedMotion?.();
    this._loopZoom = false;
    if (stage === 0) {
      this._focus = 'chromosome';
      this._divMode = false;
      this._splitT = 0;
      this._copyPulse = 0;
      this._animDur = 0.75;
      this._animT = reduced ? this._animDur : 0;
      this._zoomT = reduced ? 1 : 0;
    } else if (stage === 1) {
      this._focus = 'loops';
      this._divMode = false;
      this._splitT = 0;
      this._animDur = 1.25;
      this._animT = reduced ? this._animDur : 0;
      this._copyPulse = reduced ? 1 : 0;
      this._zoomT = 1;
    } else {
      this._focus = 'loops';
      this._divMode = true;
      this._animDur = 2.4;
      this._animT = reduced ? this._animDur : 0;
      this._splitT = reduced ? 1 : 0;
      this._copyPulse = 0;
      this._zoomT = 1;
    }
    if (!reduced) {
      this.animateFor(this._animDur * 1000 + 350);
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._animT >= this._animDur) return;
    this._animT = Math.min(this._animDur, this._animT + d);
    const u = clamp01(this._animT / this._animDur);
    if (this._divMode) {
      this._splitT = inOutSine(u);
    } else if (this.stage === 1 && this._focus === 'loops') {
      this._copyPulse = u;
    } else {
      this._zoomT = inOutSine(u);
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  getControlValue(id) {
    if (id === 'focusPart') return this._focus;
    return super.getControlValue(id);
  }

  onControlChange(id, value) {
    if (id === 'focusPart') {
      const next = value === 'loops' ? 'loops' : 'chromosome';
      this._loopZoom = next === 'loops' && this._focus === 'loops' ? !this._loopZoom : next === 'loops';
      this._focus = next;
      this._divMode = false;
      this._splitT = 0;
      this._animDur = 0.65;
      this._animT = this.reducedMotion?.() ? this._animDur : 0;
      this._copyPulse = this._focus === 'loops' ? (this.reducedMotion?.() ? 1 : 0) : 0;
      this._zoomT = 1;
      this.animateFor(900);
    } else if (id === 'divide') {
      this._startDivision();
    }
  }

  _startDivision() {
    this._divMode = true;
    const reduced = !!this.reducedMotion?.();
    this._animDur = 2.4;
    this._animT = reduced ? this._animDur : 0;
    this._splitT = reduced ? 1 : 0;
    if (!reduced) {
      this.animateFor(this._animDur * 1000 + 350);
    }
  }

  pointerDown(p) {
    if (this._divMode) {
      // Tapping the clock or daughter cells replays the 20-minute division
      if (Math.hypot(p.x - CLOCK.x, p.y - CLOCK.y) <= CLOCK.r + 24) {
        this._startDivision();
      }
      return;
    }
    // Tap inside bacterium: right side selects Extra loops, left side selects Main chromosome
    const dLoops = Math.min(
      Math.hypot(p.x - LOOP_SPOTS[0].x, p.y - LOOP_SPOTS[0].y),
      Math.hypot(p.x - LOOP_SPOTS[1].x, p.y - LOOP_SPOTS[1].y),
    );
    if (dLoops <= 68) {
      this.onControlChange('focusPart', 'loops');
      this.requestUiUpdate?.();
      return;
    }
    if (Math.hypot(p.x - CHROM_POS.x, p.y - CHROM_POS.y) <= 102) {
      this.onControlChange('focusPart', 'chromosome');
      this.requestUiUpdate?.();
    }
  }

  _drawPill(ctx, c, text, cx, cy, opts = {}) {
    const px = opts.px ?? 22;
    const bg = opts.bg ?? (isDay(c) ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.25));
    const rim = opts.rim ?? darken(c.stroke, 0.22);
    const ink = opts.ink ?? (opts.solid ? inkOn(c, bg) : c.label);
    ctx.save();
    ctx.font = font(c, 800, px, Boolean(opts.display));
    const tw = ctx.measureText(text).width;
    const pw = tw + 26;
    const ph = px + 16;
    const x = cx - pw / 2;
    const y = cy - ph / 2;
    rr(ctx, x, y + 3, pw, ph, ph / 2);
    ctx.fillStyle = alpha(darken(rim, 0.3), 0.35);
    ctx.fill();
    rr(ctx, x, y, pw, ph, ph / 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 1);
    ctx.restore();
    return { x, y, w: pw, h: ph };
  }

  draw(ctx, c) {
    const day = isDay(c);
    const pal = bioPalette(c);
    drawDepthField(ctx, c);

    // Subtle circular microscope viewing vignette
    ctx.save();
    const fieldR = 250;
    ctx.beginPath();
    ctx.arc(W * 0.5, H * 0.54, fieldR, 0, TAU);
    ctx.fillStyle = alpha(day ? c.bgSurface : c.bgDeep, day ? 0.38 : 0.28);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.36);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    // Always show zoomed-in scale badge (26 design px, crisp light/dark contrast!)
    const scaleBg = day ? darken(c.s1, 0.34) : c.s1;
    const scaleInk = day ? c.bgSurface : inkOn(c, scaleBg);
    drawScaleBadge(ctx, 18, 26, 26, { label: 'zoomed in', align: 'left', bg: scaleBg, ink: scaleInk }, c);

    if (this._divMode) {
      this._drawDivisionView(ctx, c, pal);
    } else {
      this._drawSingleCellView(ctx, c, pal);
    }
  }

  _drawSingleCellView(ctx, c, pal) {
    const day = isDay(c);
    const sc = (0.94 + 0.06 * this._zoomT) * (this._loopZoom ? 1.07 : 1);
    const focusChrom = this._focus === 'chromosome';
    const focusLoops = this._focus === 'loops';

    ctx.save();
    ctx.translate(CELL_CX, CELL_CY);
    ctx.scale(sc, sc);
    ctx.translate(-CELL_CX, -CELL_CY);

    // Hero shared-cast rod bacterium with 2 extra DNA loops INSIDE cytoplasm
    drawBacterium(ctx, CELL_CX, CELL_CY, CELL_SIZE, {
      plasmids: 2,
      flagellum: true,
      pili: true,
      waveT: this._zoomT * 0.4,
    }, c);

    // Highlight ring on active part (chromosome OR 2 extra loops)
    if (focusChrom) {
      focusGlow(ctx, () => {
        ctx.beginPath();
        ctx.ellipse(CHROM_POS.x, CHROM_POS.y, CHROM_POS.rx, CHROM_POS.ry, 0, 0, TAU);
      }, c.accent, 8);
      ctx.save();
      ctx.setLineDash([7, 5]);
      ctx.strokeStyle = day ? darken(c.accent, 0.25) : lighten(c.accent, 0.15);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(CHROM_POS.x, CHROM_POS.y, CHROM_POS.rx, CHROM_POS.ry, 0, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (focusLoops) {
      // Highlight glow + animated self-copying ring beside each extra DNA loop
      const pulse = Math.sin(this._copyPulse * Math.PI);
      const sep = this._copyPulse > 0.05 ? 18 * inOutSine(Math.min(1, this._copyPulse * 1.4)) * (1 - 0.35 * Math.max(0, (this._copyPulse - 0.7) / 0.3)) : 0;
      for (let i = 0; i < LOOP_SPOTS.length; i++) {
        const sp = LOOP_SPOTS[i];
        focusGlow(ctx, () => {
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r + 7 + pulse * 4, 0, TAU);
        }, c.accent, 7);

        // Crisp highlighted extra loop ring
        ctx.save();
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, TAU);
        ctx.strokeStyle = darken(pal.plasmid, 0.38);
        ctx.lineWidth = 6.5;
        ctx.stroke();
        ctx.strokeStyle = pal.plasmid;
        ctx.lineWidth = 4;
        ctx.stroke();

        // Emerging self-copied loop during beat 1 animation (stays inside cytoplasm!)
        if (sep > 1.5) {
          const cx2 = sp.x + (i === 0 ? -sep * 0.9 : sep * 0.85);
          const cy2 = sp.y + (i === 0 ? -sep * 0.55 : -sep * 0.5);
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.arc(cx2, cy2, sp.r * 0.82, 0, TAU);
          ctx.strokeStyle = darken(c.accent, 0.32);
          ctx.lineWidth = 5;
          ctx.stroke();
          ctx.strokeStyle = c.accent;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.restore();

    // Clean callout labels (<= 2 labels, >= 25 design px -> >= 12px on 390px phone!)
    if (focusChrom) {
      const box = this._drawPill(ctx, c, 'Main chromosome', 258, 86, {
        px: 26,
        display: true,
        bg: day ? darken(c.accent, 0.16) : c.accent,
        rim: darken(c.accent, 0.4),
        ink: day ? c.bgSurface : inkOn(c, c.accent),
      });
      leader(ctx, box.x + box.w * 0.55, box.y + box.h + 4, CHROM_POS.x, CHROM_POS.y - CHROM_POS.ry - 6, c.label, 0.85, 0);

      this._drawPill(ctx, c, 'Single rod bacterium', 340, 386, { px: 26 });
    } else {
      const box = this._drawPill(ctx, c, '2 extra DNA loops', 462, 86, {
        px: 26,
        display: true,
        bg: day ? darken(c.accent, 0.16) : c.accent,
        rim: darken(c.accent, 0.4),
        ink: day ? c.bgSurface : inkOn(c, c.accent),
      });
      leader(ctx, box.x + box.w * 0.45, box.y + box.h + 4, LOOP_SPOTS[0].x, LOOP_SPOTS[0].y - LOOP_SPOTS[0].r - 8, c.label, 0.85, 0);

      this._drawPill(ctx, c, this._loopZoom ? 'Self-copying, smaller than chromosome' : 'Inside cell, separate from chromosome', 340, 386, { px: 25 });
    }
  }

  _drawDivisionView(ctx, c, pal) {
    const day = isDay(c);
    const t = this._splitT;

    // 20-minute division clock card (top-right, zero text overlap!)
    this._drawClockCard(ctx, c, t);

    // Animated binary fission using shared cast drawMicrobeDivision (copies chromosome + 2 extra loops)
    const res = drawMicrobeDivision(ctx, DIV_CX, DIV_CY, DIV_SIZE, {
      splitT: Math.max(0.01, t),
      plasmids: 2,
      flagellum: true,
    }, c);

    // Stage badge below dividing bacterium (>= 25 design px for crisp 390 readability)
    const stageText = t < 0.35
      ? '1 cell copying its DNA'
      : t < 0.74
        ? 'Pinching into two halves'
        : '2 daughter cells (both get copies)';
    const badgeBg = t >= 0.74
      ? (day ? darken(c.good, 0.34) : c.good)
      : (day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.25));
    const badgeInk = t >= 0.74
      ? (day ? c.bgSurface : inkOn(c, badgeBg))
      : c.label;
    this._drawPill(ctx, c, stageText, W * 0.5, 384, {
      px: 25,
      display: t >= 0.74,
      bg: badgeBg,
      rim: t >= 0.74 ? darken(c.good, 0.45) : darken(c.stroke, 0.22),
      ink: badgeInk,
    });

    // When fully split, highlight both daughter cells cleanly
    if (t >= 0.76 && res) {
      const a = clamp01((t - 0.76) / 0.2);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = font(c, 800, 26, true);
      ctx.fillStyle = day ? darken(pal.bacterium, 0.42) : lighten(pal.bacterium, 0.35);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Cell 1', res.leftX, DIV_CY - 68);
      ctx.fillText('Cell 2', res.rightX, DIV_CY - 68);
      ctx.restore();
    }
  }

  _drawClockCard(ctx, c, progress) {
    const day = isDay(c);
    const cardX = 456, cardY = 18, cardW = 208, cardH = 104;
    const fill = day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.25);
    const rim = day ? darken(c.stroke, 0.2) : lighten(c.stroke, 0.14);

    ctx.save();
    rr(ctx, cardX, cardY, cardW, cardH, 16);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Analog clock face on left of card
    const cx = cardX + 46;
    const cy = cardY + cardH / 2;
    const r = 34;
    cushionDisc(ctx, cx, cy, r, day ? lighten(c.bgSurface, 0.2) : mix(c.bgDeep, c.stroke, 0.25), {
      rimCol: rim, lw: 2.4, shade: 0.1,
    });

    // Swept 20-minute sector (0 -> 120 deg of dial)
    const sweep = progress * (TAU / 3);
    if (sweep > 0.02) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r - 5, -Math.PI / 2, -Math.PI / 2 + sweep);
      ctx.closePath();
      ctx.fillStyle = alpha(c.accent, 0.32);
      ctx.fill();
    }

    // 4 cardinal ticks
    ctx.strokeStyle = alpha(c.label, 0.65);
    ctx.lineWidth = 2;
    for (let k = 0; k < 4; k++) {
      const a = -Math.PI / 2 + k * (Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
      ctx.lineTo(cx + Math.cos(a) * (r - 11), cy + Math.sin(a) * (r - 11));
      ctx.stroke();
    }

    // Sweeping minute hand
    const handAng = -Math.PI / 2 + sweep;
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(handAng) * (r - 12), cy + Math.sin(handAng) * (r - 12));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, TAU);
    ctx.fillStyle = c.label;
    ctx.fill();

    // Digital minutes readout + cell count on right of card (zero overlap!)
    const mins = Math.round(progress * 20);
    const cells = progress >= 0.74 ? 2 : 1;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = c.label;
    ctx.fillText(`${mins} min`, cardX + 92, cardY + 36);

    ctx.font = font(c, 800, 25);
    ctx.fillStyle = cells === 2
      ? (day ? darken(c.good, 0.32) : lighten(c.good, 0.25))
      : (day ? darken(c.s1, 0.28) : lighten(c.s1, 0.25));
    ctx.fillText(cells === 1 ? '1 cell' : '2 cells', cardX + 92, cardY + 72);
    ctx.restore();
  }

  testState() {
    return {
      stage: this.stage,
      focus: this._focus,
      divMode: this._divMode,
      splitT: Math.round(this._splitT * 100) / 100,
      cells: this._divMode && this._splitT >= 0.74 ? 2 : 1,
      busy: this.busy(),
    };
  }
}
