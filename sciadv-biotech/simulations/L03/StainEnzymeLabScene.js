// StainEnzymeLabScene.js - L03 s01 socratic-episode@1 companion simulation:
// Interactive bio-enzyme stain wash bench: test Boiling 95 C, Amylase 35 C, and Protease 35 C
// on a dried egg-white stain, with dedicated coaching views for heat unfolding, pocket mismatch,
// non-living protein structure, and catalytic reuse. Tokens only (zero hardcoded colours).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, inkOn, pill, drawBackdrop, drawCard, drawShadow,
  clamp01, lerp, inOutSine, rr, font,
} from 'simulations/base/kit/SimLook.js';
import { dur, reducedMotion } from 'simulations/base/kit/SimAnim.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc, drawScaleBadge,
  drawCatalyticEnzyme, drawClothSwatch, drawProcessArrow,
} from '../shared/index.js';

const W = 680;
const H = 330;
const RUN = 1.45;
const TEMP_WARM = 35;
const TEMP_BOIL = 95;
const SCALE_LO = 20;
const SCALE_HI = 100;
const REUSE_CYCLE = 3.6;

const WASH_OPTIONS = [
  { value: 'Waiting', label: 'Ready' },
  { value: 'Boiling 95 \u00b0C', label: 'Boil 95 \u00b0C' },
  { value: 'Amylase 35 \u00b0C', label: 'Amylase' },
  { value: 'Protease 35 \u00b0C', label: 'Protease' },
];

const TEST_CARDS = [
  { value: 'Boiling 95 \u00b0C', title: 'Boiling 95 \u00b0C', sub: 'Protease + boiling water' },
  { value: 'Amylase 35 \u00b0C', title: 'Amylase 35 \u00b0C', sub: 'Starch enzyme + warm water' },
  { value: 'Protease 35 \u00b0C', title: 'Protease 35 \u00b0C', sub: 'Protein enzyme + warm water' },
];

export class StainEnzymeLabScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static ARIA_LABEL = 'Interactive stain wash bench comparing boiling 95 degree Celsius water, warm amylase, and warm protease on a dried egg-white cloth stain.';
  static CONTROLS = [
    {
      type: 'segmented',
      id: 'wash',
      label: 'Test',
      options: WASH_OPTIONS,
    },
  ];

  static EPISODE_STATES = {
    'setup-initial': {
      ariaLabel: 'A dried egg-white stain on white cloth beside three untested wash options: boiling 95 degrees Celsius, warm amylase, and warm protease.',
      interactiveControls: [],
      params: { wash: 'Waiting', view: 'bench' },
      observations: {},
    },
    'observe-wash': {
      ariaLabel: 'Interactive stain wash bench. Test boiling 95 degrees Celsius, warm amylase, and warm protease on the dried egg-white stain.',
      interactiveControls: ['wash'],
      params: { wash: 'Waiting', view: 'lab' },
      observations: {
        wash: {
          'Waiting': { en: 'Reset the stain wash bench to the starting egg-white swatch.' },
          'Boiling 95 \u00b0C': { en: 'At 95 \u00b0C, protease unfolded into a loose ribbon and the egg-white stain stayed stuck.' },
          'Amylase 35 \u00b0C': { en: 'Warm amylase had the wrong pocket shape for protein, so the egg-white stain stayed stuck.' },
          'Protease 35 \u00b0C': { en: 'Warm protease kept its folded pocket intact, cut the egg-white stain clean, and detached reusable.' },
        },
      },
    },
    'coach-boiling': {
      ariaLabel: 'Boiling water test bench. Run boiling 95 degrees Celsius to watch the folded protease pocket unravel so the egg-white stain stays unbroken.',
      interactiveControls: ['wash'],
      params: { wash: 'Waiting', view: 'denature' },
      observations: {
        wash: {
          'Waiting': { en: 'Reset the boiling test bench to the starting swatch.' },
          'Boiling 95 \u00b0C': { en: 'Boiling heat at 95 \u00b0C unfolded the protease pocket so the egg-white stain stayed unbroken.' },
          'Amylase 35 \u00b0C': { en: 'Warm amylase has a starch pocket, so the egg-white stain stayed unbroken.' },
          'Protease 35 \u00b0C': { en: 'Warm protease at 35 \u00b0C kept its pocket folded and lifted the egg-white stain cleanly.' },
        },
      },
    },
    'coach-mismatch': {
      ariaLabel: 'Enzyme shape test bench. Run warm amylase to see why a starch-shaped pocket cannot grip an egg-white protein stain.',
      interactiveControls: ['wash'],
      params: { wash: 'Waiting', view: 'mismatch' },
      observations: {
        wash: {
          'Waiting': { en: 'Reset the enzyme shape bench to the starting swatch.' },
          'Boiling 95 \u00b0C': { en: 'Boiling 95 \u00b0C water unfolded protease, leaving the egg-white stain stuck.' },
          'Amylase 35 \u00b0C': { en: 'Amylase stayed folded at 35 \u00b0C, yet its starch pocket could not grip the egg-white protein.' },
          'Protease 35 \u00b0C': { en: 'Protease matched the egg-white protein pocket at 35 \u00b0C and rinsed the stain clean.' },
        },
      },
    },
    'coach-not-alive': {
      ariaLabel: 'Comparison between a living bacterium with a cell wall and DNA, and a non-living folded protease protein molecule that unfolds at 95 degrees Celsius.',
      interactiveControls: [],
      params: { wash: 'Boiling 95 \u00b0C', view: 'not-alive' },
      observations: {},
    },
    'coach-reusable': {
      ariaLabel: 'Catalytic reuse diagram showing one intact protease molecule cutting a first protein strand, detaching unchanged, and cutting a second strand.',
      interactiveControls: [],
      params: { wash: 'Protease 35 \u00b0C', view: 'reusable' },
      observations: {},
    },
    'summary-complete': {
      ariaLabel: 'Summary of all three wash tests: warm protease fits and cleans while remaining reusable, boiling 95 degrees Celsius unfolds the pocket, and warm amylase has the wrong pocket shape.',
      interactiveControls: [],
      params: { wash: 'Protease 35 \u00b0C', view: 'summary' },
      observations: {},
    },
  };

  constructor(container, config) {
    super(container, config);
    this._wash = 'Waiting';
    this._view = 'bench';
    this._animT = RUN;
    this._loopT = 0;
    this._hitRects = [];
  }

  noteRows() { return []; }

  enter() {
    this._animT = RUN;
    this._loopT = 0;
  }

  applyWorldParams(p) {
    if (!p) return;
    if (p.view !== undefined) this._view = String(p.view);
    if (p.wash !== undefined) this._wash = String(p.wash);
    const calm = reducedMotion() || dur(RUN) <= 0;
    this._animT = this._wash === 'Waiting' ? 0 : (calm ? RUN : RUN);
    this._loopT = 0;
    if (this._view === 'reusable' && !calm) {
      this.animateFor?.(18000);
    }
    this.requestUiUpdate?.();
  }

  worldValues() {
    return { wash: this._wash, view: this._view };
  }

  getControlValue(id) {
    return id === 'wash' ? this._wash : super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._applyingEpisodeState && !this._guard(id)) return;
    if (id === 'wash') {
      this._wash = String(v);
      const calm = reducedMotion() || dur(RUN) <= 0;
      if (this._applyingEpisodeState || calm) {
        this._animT = this._wash === 'Waiting' ? 0 : RUN;
      } else {
        this._animT = 0;
        this.animateFor(Math.ceil(RUN * 1000) + 250);
        this.recordObservation('wash', this._wash);
      }
      if (!this._applyingEpisodeState && calm) {
        this.recordObservation('wash', this._wash);
      }
      this.requestUiUpdate?.();
    }
  }

  pointerDown(p) {
    if (!p || !this._guard('wash')) return false;
    for (const r of this._hitRects) {
      if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h) {
        this._wash = r.value;
        const calm = reducedMotion() || dur(RUN) <= 0;
        this._animT = calm ? RUN : 0;
        if (!calm) this.animateFor(Math.ceil(RUN * 1000) + 250);
        this.recordObservation('wash', this._wash);
        this.requestUiUpdate?.();
        return true;
      }
    }
    return false;
  }

  update(d) {
    if (this._animT < RUN) {
      this._animT = Math.min(RUN, this._animT + d);
    }
    if (this._view === 'reusable' && !reducedMotion()) {
      this._loopT = (this._loopT + d) % REUSE_CYCLE;
    }
  }

  _displayTemp() {
    if (this._wash !== 'Boiling 95 \u00b0C') return TEMP_WARM;
    const ramp = inOutSine(clamp01(this._animT / (RUN * 0.65)));
    return lerp(TEMP_WARM, TEMP_BOIL, ramp);
  }

  _unfoldFrac() {
    if (this._wash !== 'Boiling 95 \u00b0C') return 0;
    return inOutSine(clamp01((this._animT - 0.18) / (RUN - 0.25)));
  }

  busy() {
    return this._animT < RUN;
  }

  testState() {
    return {
      wash: this._wash,
      view: this._view,
      tempC: Math.round(this._displayTemp()),
      unfolded: this._unfoldFrac() > 0.5,
      settled: this._animT >= RUN,
      interactive: this._guard('wash'),
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    this._hitRects = [];
    drawBackdrop(ctx, c, 'lab', { t: 0 });
    this._drawSubtleRings(ctx, c);

    if (this._view === 'not-alive') {
      this._drawNotAliveView(ctx, c, pal);
    } else if (this._view === 'reusable') {
      this._drawReusableView(ctx, c, pal);
    } else if (this._view === 'summary') {
      this._drawSummaryView(ctx, c, pal);
    } else if (this._wash === 'Waiting') {
      this._drawWaitingBench(ctx, c, pal);
    } else if (this._wash === 'Boiling 95 \u00b0C') {
      this._drawBoilingResult(ctx, c, pal);
    } else if (this._wash === 'Amylase 35 \u00b0C') {
      this._drawAmylaseResult(ctx, c, pal);
    } else {
      this._drawProteaseResult(ctx, c, pal);
    }
  }

  _drawSubtleRings(ctx, c) {
    const rings = [
      { x: 96, y: 86, r: 48 },
      { x: 344, y: 66, r: 36 },
      { x: 562, y: 268, r: 44 },
    ];
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.12);
    ctx.lineWidth = 2;
    for (const rg of rings) {
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawWaitingBench(ctx, c, pal) {
    const interactive = this._guard('wash');
    // Left cloth swatch card (neutral, spoiler-free)
    drawCard(ctx, c, 18, 22, 316, 286, 1, {});
    pill(ctx, c, 'Dried egg-white stain', 176, 52, {
      align: 'center', size: 22, bg: c.raised, ink: c.label,
    });
    drawClothSwatch(ctx, 176, 168, 176, {
      height: 122, stainKind: 'protein', breakT: 0,
    }, c);
    pill(ctx, c, 'White cotton swatch', 176, 274, {
      align: 'center', size: 20, bg: c.bgSurface, ink: c.labelMuted,
    });

    // Right 3 neutral test cards (zero colour spoilers; clickable when interactive)
    const cardX = 352;
    const cardW = 310;
    const cardH = 74;
    const startY = 38;
    const gap = 14;

    if (interactive) {
      pill(ctx, c, 'Tap a wash test below', cardX + cardW / 2, 20, {
        align: 'center', size: 18, bg: c.accent, ink: inkOn(c, c.accent),
      });
    } else {
      pill(ctx, c, 'Three wash choices', cardX + cardW / 2, 20, {
        align: 'center', size: 18, bg: c.raised, ink: c.label,
      });
    }

    for (let i = 0; i < TEST_CARDS.length; i++) {
      const item = TEST_CARDS[i];
      const cy = startY + i * (cardH + gap);
      drawCard(ctx, c, cardX, cy, cardW, cardH, 1, interactive ? { accent: c.accent } : {});
      // Neutral badge circle A/B/C (no spoilers)
      const badgeCol = interactive ? c.accent : mix(c.stroke, c.raised, 0.45);
      cushionDisc(ctx, cardX + 34, cy + cardH / 2, 18, badgeCol, { lw: 2 });
      ctx.font = font(c, 800, 20, true);
      ctx.fillStyle = inkOn(c, badgeCol);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String.fromCharCode(65 + i), cardX + 34, cy + cardH / 2 + 1);

      ctx.textAlign = 'left';
      ctx.font = font(c, 800, 22, true);
      ctx.fillStyle = inkOn(c, c.bgSurface);
      ctx.fillText(item.title, cardX + 64, cy + 27);

      ctx.font = font(c, 600, 17, false);
      ctx.fillStyle = inkOn(c, c.bgSurface);
      ctx.fillText(item.sub, cardX + 64, cy + 52);

      if (interactive) {
        this._hitRects.push({ x: cardX, y: cy, w: cardW, h: cardH, value: item.value });
      }
    }
    void pal;
  }

  _drawBoilingResult(ctx, c, pal) {
    const tempC = this._displayTemp();
    const unfoldT = this._unfoldFrac();
    const denatured = unfoldT > 0.5;
    drawScaleBadge(ctx, 18, 26, 20, { label: 'Zoomed in' }, c);
    pill(ctx, c, 'Protein \u00b7 not alive', 340, 26, {
      align: 'center', size: 22, bg: c.raised, ink: c.label,
    });

    drawCard(ctx, c, 18, 52, 496, 262, 1, { accent: denatured ? c.bad : pal.warm });

    // Unfolding protease
    drawCatalyticEnzyme(ctx, 146, 168, 142, {
      kind: 'protease', workT: 0, unfoldT, showSubstrate: false, glow: false,
    }, c);

    // Egg-white stain stays completely unbroken
    drawClothSwatch(ctx, 386, 168, 162, {
      height: 112, stainKind: 'protein', breakT: 0,
    }, c);

    // Bouncing protein piece attempting to fit after unfolding starts
    if (this._animT > 0.45) {
      const bU = clamp01((this._animT - 0.45) / (RUN - 0.45));
      const bounce = Math.sin(bU * Math.PI);
      const bx = lerp(300, 228, bounce);
      const by = 158 - bounce * 20;
      cushionDisc(ctx, bx, by, 12, pal.stainProtein, { lw: 2 });
      cushionDisc(ctx, bx + 13, by + 5, 10, pal.stainProtein, { lw: 2 });
    }

    pill(ctx, c, denatured ? 'Unfolded \u00b7 no fit' : 'Heating up', 146, 280, {
      align: 'center', size: 22, bg: denatured ? c.bad : pal.warm,
      ink: inkOn(c, denatured ? c.bad : pal.warm),
    });
    pill(ctx, c, 'Stain stays', 386, 280, {
      align: 'center', size: 22, bg: c.raised, ink: c.label,
    });

    this._drawCompactThermometer(ctx, c, tempC, true);
  }

  _drawAmylaseResult(ctx, c, pal) {
    const u = inOutSine(clamp01(this._animT / RUN));
    drawScaleBadge(ctx, 18, 26, 20, { label: 'Zoomed in' }, c);
    pill(ctx, c, 'Starch pocket vs protein stain', 356, 26, {
      align: 'center', size: 22, bg: c.raised, ink: c.label,
    });

    drawCard(ctx, c, 18, 52, 496, 262, 1, { accent: pal.amylase });

    // Intact amylase enzyme (wrong shape for egg white)
    const enzX = lerp(144, 170, Math.sin(u * Math.PI));
    drawCatalyticEnzyme(ctx, enzX, 168, 142, {
      kind: 'amylase', workT: 0, unfoldT: 0, showSubstrate: false, glow: false,
    }, c);

    // Egg-white stain stays unbroken
    drawClothSwatch(ctx, 386, 168, 162, {
      height: 112, stainKind: 'protein', breakT: 0,
    }, c);

    pill(ctx, c, 'Amylase \u00b7 wrong fit', 148, 280, {
      align: 'center', size: 22, bg: pal.amylase, ink: inkOn(c, pal.amylase),
    });
    pill(ctx, c, 'Stain stays', 386, 280, {
      align: 'center', size: 22, bg: c.raised, ink: c.label,
    });

    this._drawCompactThermometer(ctx, c, 35, false);
  }

  _drawProteaseResult(ctx, c, pal) {
    const u = inOutSine(clamp01(this._animT / RUN));
    const breakT = inOutSine(clamp01((this._animT - 0.2) / (RUN - 0.2)));
    drawScaleBadge(ctx, 18, 26, 20, { label: 'Zoomed in' }, c);
    pill(ctx, c, 'Intact \u00b7 reusable', 340, 26, {
      align: 'center', size: 22, bg: c.good, ink: inkOn(c, c.good),
    });

    drawCard(ctx, c, 18, 52, 496, 262, 1, { accent: c.good });

    const enzX = lerp(142, 168, Math.sin(u * Math.PI));
    drawCatalyticEnzyme(ctx, enzX, 168, 142, {
      kind: 'protease', workT: u, unfoldT: 0, showSubstrate: true, glow: u > 0.2,
    }, c);

    drawClothSwatch(ctx, 386, 168, 162, {
      height: 112, stainKind: 'protein', breakT,
    }, c);

    pill(ctx, c, 'Protease fits', 146, 280, {
      align: 'center', size: 22, bg: pal.protease, ink: inkOn(c, pal.protease),
    });
    pill(ctx, c, 'Rinses clean', 386, 280, {
      align: 'center', size: 22, bg: c.good, ink: inkOn(c, c.good),
    });

    this._drawCompactThermometer(ctx, c, 35, false);
  }

  _drawCompactThermometer(ctx, c, tempC, isHot) {
    const card = { x: 528, y: 52, w: 134, h: 262 };
    const hotFrac = clamp01((tempC - TEMP_WARM) / (TEMP_BOIL - TEMP_WARM));
    const col = mix(c.good, c.bad, hotFrac);
    drawCard(ctx, c, card.x, card.y, card.w, card.h, 1, { accent: col });

    ctx.font = font(c, 700, 22, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const head = isHot ? (hotFrac > 0.5 ? 'Boiling' : 'Heating') : 'Warm';
    ctx.fillText(head, card.x + card.w / 2, card.y + 26);

    const tubeX = card.x + 68;
    const tubeY = card.y + 48;
    const tubeW = 28;
    const tubeH = 124;
    cushionBody(ctx, tubeX, tubeY, tubeW, tubeH + 6, 14, c.track, { lw: 2.2, hi: false });

    const fillFrac = clamp01((tempC - SCALE_LO) / (SCALE_HI - SCALE_LO));
    const fillH = Math.max(14, (tubeH - 10) * fillFrac);
    const fillY = tubeY + tubeH - fillH;
    ctx.save();
    rr(ctx, tubeX + 4, tubeY + 4, tubeW - 8, tubeH, 10);
    ctx.clip();
    ctx.fillStyle = col;
    ctx.fillRect(tubeX + 4, fillY, tubeW - 8, fillH + 8);
    ctx.fillStyle = alpha(lighten(col, 0.45), 0.65);
    ctx.fillRect(tubeX + 7, fillY + 4, 5, Math.max(4, fillH - 6));
    ctx.restore();

    cushionDisc(ctx, tubeX + tubeW / 2, tubeY + tubeH + 8, 18, col, {
      lw: 2.2, rimCol: darken(col, 0.4),
    });

    const drawTick = (deg) => {
      const frac = clamp01((deg - SCALE_LO) / (SCALE_HI - SCALE_LO));
      const ty = tubeY + tubeH - (tubeH - 10) * frac;
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(tubeX - 7, ty);
      ctx.lineTo(tubeX + 1, ty);
      ctx.stroke();

      ctx.font = font(c, 700, 17, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${deg}\u00b0`, tubeX - 10, ty);
    };
    drawTick(95);
    drawTick(35);

    ctx.font = font(c, 800, 28, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(tempC)} \u00b0C`, card.x + card.w / 2, card.y + card.h - 24);
  }

  _drawNotAliveView(ctx, c, pal) {
    pill(ctx, c, 'Living microbe vs non-living enzyme', W / 2, 24, {
      align: 'center', size: 22, bg: c.raised, ink: c.label,
    });

    // Left: Living bacterium
    drawCard(ctx, c, 20, 50, 310, 264, 1, { accent: pal.bacterium });
    // Simple rod cell with DNA loop
    cushionBody(ctx, 104, 92, 142, 74, 37, pal.bacterium, { lw: 2.6 });
    cushionBody(ctx, 118, 104, 114, 50, 25, pal.bacteriumInner, { lw: 2 });
    ctx.strokeStyle = pal.chromosome;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(175, 129, 30, 14, 0.2, 0, TAU);
    ctx.stroke();

    pill(ctx, c, 'Living bacterium', 175, 208, {
      align: 'center', size: 22, bg: pal.bacterium, ink: inkOn(c, pal.bacterium),
    });
    ctx.font = font(c, 600, 18, false);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Has cell wall & DNA', 175, 252);
    ctx.fillText('Grows and divides', 175, 278);

    // Right: Folded protein enzyme
    drawCard(ctx, c, 350, 50, 310, 264, 1, { accent: pal.protease });
    drawCatalyticEnzyme(ctx, 444, 128, 104, {
      kind: 'protease', workT: 0, unfoldT: 0, showSubstrate: false,
    }, c);
    drawProcessArrow(ctx, 496, 128, 44, { color: c.bad, width: 10 }, c);
    drawCatalyticEnzyme(ctx, 594, 128, 96, {
      kind: 'protease', workT: 0, unfoldT: 1, showSubstrate: false,
    }, c);

    pill(ctx, c, 'Enzyme molecule', 505, 208, {
      align: 'center', size: 22, bg: pal.protease, ink: inkOn(c, pal.protease),
    });
    ctx.font = font(c, 600, 18, false);
    ctx.fillStyle = c.label;
    ctx.fillText('No cell wall, no DNA', 505, 252);
    ctx.fillText('Unfolds in 95 \u00b0C heat', 505, 278);
  }

  _drawReusableView(ctx, c, pal) {
    pill(ctx, c, 'One protease cuts again and again', W / 2, 24, {
      align: 'center', size: 22, bg: c.good, ink: inkOn(c, c.good),
    });

    const calm = reducedMotion() || dur(RUN) <= 0;
    const seg = REUSE_CYCLE / 3;
    const activeIdx = calm ? 1 : Math.floor(this._loopT / seg) % 3;
    const localU = calm ? 0.65 : inOutSine(clamp01((this._loopT - activeIdx * seg) / seg));

    const cardW = 198;
    const gap = 22;
    const startX = 21;
    const steps = [
      {
        title: '1. Grips & cuts',
        workT: activeIdx === 0 ? lerp(0.12, 0.68, localU) : 0.58,
        badge: 'Breaks stain 1',
      },
      {
        title: '2. Detaches intact',
        workT: activeIdx === 1 ? lerp(0.72, 1.0, localU) : 1.0,
        badge: 'Shape unchanged',
      },
      {
        title: '3. Cuts next strand',
        workT: activeIdx === 2 ? lerp(0.08, 0.72, localU) : 0.45,
        badge: 'Not used up',
      },
    ];

    for (let i = 0; i < steps.length; i++) {
      const sx = startX + i * (cardW + gap);
      const isAct = i === activeIdx;
      const accent = isAct ? c.good : pal.protease;
      drawCard(ctx, c, sx, 54, cardW, 258, 1, { accent });
      ctx.font = font(c, 800, 20, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(steps[i].title, sx + cardW / 2, 82);

      const bobDx = isAct && !calm ? Math.sin(localU * Math.PI) * 8 : 0;
      drawCatalyticEnzyme(ctx, sx + cardW / 2 - 14 + bobDx, 170, 108, {
        kind: 'protease', workT: steps[i].workT, unfoldT: 0, showSubstrate: true, glow: isAct || i === 1,
      }, c);

      pill(ctx, c, steps[i].badge, sx + cardW / 2, 274, {
        align: 'center', size: 19, bg: isAct || i === 2 ? c.good : c.raised,
        ink: isAct || i === 2 ? inkOn(c, c.good) : c.label,
      });

      if (i < 2) {
        drawProcessArrow(ctx, sx + cardW - 2, 174, gap + 4, {
          color: activeIdx === i ? c.good : c.accent, width: 10,
        }, c);
      }
    }
  }

  _drawSummaryView(ctx, c, pal) {
    pill(ctx, c, 'Right shape + warm water cleans the stain', W / 2, 24, {
      align: 'center', size: 22, bg: c.good, ink: inkOn(c, c.good),
    });

    const cardW = 204;
    const gap = 16;
    const startX = 18;
    const cards = [
      {
        title: 'Protease 35 \u00b0C',
        accent: c.good,
        kind: 'protease',
        unfoldT: 0,
        workT: 0.9,
        badge: 'Fits \u00b7 clean',
        badgeBg: c.good,
      },
      {
        title: 'Boiling 95 \u00b0C',
        accent: c.bad,
        kind: 'protease',
        unfoldT: 1,
        workT: 0,
        badge: 'Unfolded \u00b7 fails',
        badgeBg: c.bad,
      },
      {
        title: 'Amylase 35 \u00b0C',
        accent: pal.amylase,
        kind: 'amylase',
        unfoldT: 0,
        workT: 0,
        badge: 'Wrong pocket',
        badgeBg: pal.amylase,
      },
    ];

    for (let i = 0; i < cards.length; i++) {
      const item = cards[i];
      const cx = startX + i * (cardW + gap);
      drawCard(ctx, c, cx, 54, cardW, 258, 1, { accent: item.accent });
      ctx.font = font(c, 800, 21, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.title, cx + cardW / 2, 82);

      drawCatalyticEnzyme(ctx, cx + cardW / 2 - (item.workT > 0 ? 14 : 0), 170, 108, {
        kind: item.kind,
        workT: item.workT,
        unfoldT: item.unfoldT,
        showSubstrate: item.workT > 0,
        glow: item.workT > 0,
      }, c);

      pill(ctx, c, item.badge, cx + cardW / 2, 274, {
        align: 'center', size: 20, bg: item.badgeBg, ink: inkOn(c, item.badgeBg),
      });
    }
    void drawShadow;
  }
}
