// OneCellToTankScene.js - L05 s07 (blk-l05-s07, closing bridge to L06):
// Proportional insulin scaling from 1 transformed rod-shaped E. coli cell to a 512-cell colony,
// then compared against a gram-scale patient supply vial (1,000,000 ug = 1 g).
// - B0: Deterministic 1 bacterium (cells: 1, NOT 2!) carrying its intracellular recombinant plasmid,
//   building a 0.001 ug trickle. Responds live if learner scrubs Generations slider.
// - B1: Generations slider (0..9 -> 1..512 cells, synced via getControlValue) animates smooth
//   continuous binary fission with cast drawMicrobeDivision & rod bacteria; insulin scales
//   PROPORTIONALLY (cells * 0.001 ug -> 0.512 ug at 512 cells — fixing the old logarithmic bug!).
// - B2: Compares collected & purified colony output (0.512 ug at 512 cells) against a 1,000,000 ug
//   (1 g) patient supply vial, revealing the massive ~2,000,000x scale gap motivating L06 tanks.
// Theme tokens only; CONTINUOUS = false; CONTROLS_IN_SIGHT = true; zero authoring footers.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, alpha, mix, lighten, darken, clamp01, lerp, inOutSine, outBack, rr, font, inkOn, leader,
} from 'simulations/base/kit/SimLook.js';
import { drawDepthField } from 'simulations/base/kit/SimAtom.js';
import { glassBox, drawGlass, drawGlassLiquid } from 'simulations/base/kit/SimGlass.js';
import {
  TAU, isDay, bioPalette, cushionBody, cushionDisc, focusGlow,
  drawBacterium, drawMicrobeDivision, drawScaleBadge,
} from '../shared/index.js';

const H = 430;
const UG_PER_CELL = 0.001;
const GRAM_UG = 1000000;
const GOLD_ANGLE = 2.399963229728653;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // B0: 1 transformed E. coli cell + recombinant plasmid -> 0.001 ug
  [{ idx: 1, dwellMs: null }], // B1: Generations 0..9 doubling (1 -> 512 cells) -> 0.512 ug proportional
  [{ idx: 2, dwellMs: null }], // B2: 0.512 ug colony vs 1,000,000 ug (1 g) patient vial scale gap
];

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function formatUg(val) {
  return `${val.toFixed(3)} \u00b5g`;
}

function formatRatio(insulinUg) {
  const ratio = GRAM_UG / Math.max(UG_PER_CELL, insulinUg);
  if (ratio >= 1000000000) return '~1 billion\u00d7';
  if (ratio >= 1000000) return `~${Math.round(ratio / 1000000)} million\u00d7`;
  return `~${Math.round(ratio / 1000)}k\u00d7`;
}

export class OneCellToTankScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL = 'One transformed rod-shaped E. coli cell carrying a recombinant plasmid builds 0.001 micrograms of insulin, doubles through 9 generations to 512 cells producing 0.512 micrograms proportionally, and is compared to a 1-gram patient supply vial of 1,000,000 micrograms.';

  static CONTROLS = [
    {
      type: 'slider',
      id: 'generations',
      label: 'Generations',
      min: 0,
      max: 9,
      step: 1,
      value: 0,
      format: (v) => `${Math.round(v)} (${2 ** Math.round(v)} cells)`,
    },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._targetGen = 0;
    this._fromGen = 0;
    this._displayGen = 0;
    this._animElapsed = 0;
    this._animDur = 1;
    this._prog = 1;
    this._drawnRods = 1;
  }

  noteRows() { return []; }

  narrParts() {
    if (this.stage === 0) {
      return {
        'firstCell':    [44, 102, 344, 240],
        'plasmidCopy':  [216, 152, 134, 122],
        'colonyCount':  [412, 82, 248, 128],
        'insulinMeter': [412, 224, 248, 154],
        'gramVial':     [440, 86, 210, 300],
        'scaleGap':     [230, 178, 200, 150],
      };
    }
    if (this.stage === 1) {
      return {
        'firstCell':    [28, 76, 360, 326],
        'plasmidCopy':  [96, 146, 220, 190],
        'colonyCount':  [404, 78, 256, 132],
        'insulinMeter': [404, 224, 256, 178],
        'gramVial':     [440, 86, 210, 300],
        'scaleGap':     [230, 178, 200, 150],
      };
    }
    return {
      'firstCell':    [22, 92, 196, 250],
      'plasmidCopy':  [64, 154, 114, 120],
      'colonyCount':  [22, 92, 196, 250],
      'insulinMeter': [22, 260, 196, 138],
      'gramVial':     [446, 78, 214, 324],
      'scaleGap':     [226, 118, 212, 244],
    };
  }

  _startRun(durSec) {
    this._animDur = Math.max(0.01, durSec);
    this._animElapsed = 0;
    this._prog = 0;
    if (reducedMotion()) {
      this._animElapsed = this._animDur;
      this._prog = 1;
      this._displayGen = this._targetGen;
    } else {
      this.animateFor(this._animDur * 1000 + 350);
    }
  }

  enter(stage) {
    if (stage === 0) {
      this._fromGen = 0;
      this._targetGen = 0;
      this._displayGen = 0;
      this._startRun(1.25);
    } else if (stage === 1) {
      this._fromGen = 0;
      this._targetGen = 9;
      this._displayGen = 0;
      this._startRun(3.2);
    } else {
      this._fromGen = 9;
      this._targetGen = 9;
      this._displayGen = 9;
      this._startRun(1.55);
    }
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'generations') return this._targetGen;
    return super.getControlValue(id);
  }

  onControlChange(id, value) {
    if (id === 'generations') {
      const next = Math.max(0, Math.min(9, Math.round(Number(value) || 0)));
      this._fromGen = this._displayGen;
      this._targetGen = next;
      const span = Math.abs(this._targetGen - this._fromGen);
      this._startRun(Math.max(0.65, Math.min(1.6, 0.45 + span * 0.16)));
      this.requestUiUpdate?.();
    } else if (id === 'replay') {
      if (this.stage === 1) {
        this._fromGen = 0;
        this._displayGen = 0;
        this._startRun(Math.max(0.85, 0.45 + this._targetGen * 0.28));
      } else {
        this.enter(this.stage);
      }
      this.requestUiUpdate?.();
    }
  }

  update(dt) {
    if (this._animElapsed >= this._animDur) return;
    this._animElapsed = Math.min(this._animDur, this._animElapsed + dt);
    this._prog = clamp01(this._animElapsed / Math.max(0.01, this._animDur));
    if (this._fromGen !== this._targetGen) {
      this._displayGen = lerp(this._fromGen, this._targetGen, inOutSine(this._prog));
    } else {
      this._displayGen = this._targetGen;
    }
    if (this._animElapsed >= this._animDur) {
      this._prog = 1;
      this._displayGen = this._targetGen;
      this.requestUiUpdate?.();
    }
  }

  busy() {
    return this._animElapsed < this._animDur;
  }

  testState() {
    const gen = Math.round(this._displayGen);
    const cells = 2 ** gen;
    const insulinUg = Math.round(cells * UG_PER_CELL * 1000) / 1000;
    return {
      stage: this.stage,
      generations: this._targetGen,
      displayGen: gen,
      cells,
      insulinUg,
      gramUg: GRAM_UG,
      busy: this.busy(),
    };
  }

  _drawCardPanel(ctx, c, x, y, w, h, opts = {}) {
    const day = isDay(c);
    const bg = opts.bg ?? (day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.25));
    const rim = opts.rim ?? (day ? darken(c.stroke, 0.22) : lighten(c.stroke, 0.14));
    ctx.save();
    rr(ctx, x, y + 4, w, h, 16);
    ctx.fillStyle = alpha(darken(rim, 0.35), 0.26);
    ctx.fill();
    rr(ctx, x, y, w, h, 16);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  _drawPill(ctx, c, text, cx, cy, opts = {}) {
    const day = isDay(c);
    const px = opts.px ?? 25;
    const bg = opts.bg ?? (day ? c.bgSurface : mix(c.bgSurface, c.bgDeep, 0.22));
    const rim = opts.rim ?? darken(c.stroke, 0.24);
    const ink = opts.ink ?? (opts.solid ? inkOn(c, bg) : c.label);
    const baseFont = font(c, 800, px, Boolean(opts.display));
    const italicFont = `italic ${baseFont}`;
    const term = opts.italicTerm;
    const idx = term ? text.indexOf(term) : -1;
    const runs = idx >= 0
      ? [
          { t: text.slice(0, idx), f: baseFont },
          { t: term, f: italicFont },
          { t: text.slice(idx + term.length), f: baseFont },
        ].filter((r) => r.t.length > 0)
      : [{ t: text, f: baseFont }];

    ctx.save();
    let tw = 0;
    for (const run of runs) {
      ctx.font = run.f;
      run.w = ctx.measureText(run.t).width;
      tw += run.w;
    }
    const pw = tw + 24;
    const ph = px + 14;
    const x = cx - pw / 2;
    const y = cy - ph / 2;
    rr(ctx, x, y + 3, pw, ph, ph / 2);
    ctx.fillStyle = alpha(darken(rim, 0.35), 0.3);
    ctx.fill();
    rr(ctx, x, y, pw, ph, ph / 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';
    if (runs.length === 1) {
      ctx.font = runs[0].f;
      ctx.textAlign = 'center';
      ctx.fillText(runs[0].t, cx, cy + 1);
    } else {
      ctx.textAlign = 'left';
      let rx = cx - tw / 2;
      for (const run of runs) {
        ctx.font = run.f;
        ctx.fillText(run.t, rx, cy + 1);
        rx += run.w;
      }
    }
    ctx.restore();
    return { x, y, w: pw, h: ph };
  }

  _drawBrothDish(ctx, c, cx, cy, r) {
    const day = isDay(c);
    const pal = bioPalette(c);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, TAU);
    ctx.fillStyle = alpha(darken(c.stroke, 0.25), 0.22);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fillStyle = day ? mix(c.bgSurface, pal.broth, 0.24) : mix(c.bgDeep, pal.broth, 0.28);
    ctx.fill();
    ctx.strokeStyle = day ? darken(c.stroke, 0.16) : lighten(c.stroke, 0.14);
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 9, Math.PI * 1.12, Math.PI * 1.46);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.6), day ? 0.65 : 0.35);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }

  /** Smooth rod-shaped bacterium (never a sphere!) for dense 16..512 colonies, each carrying a plasmid mark. */
  _drawCompactRod(ctx, pal, x, y, len, angle, opacity = 1) {
    if (opacity <= 0.02 || len < 3) return;
    const wid = len * 0.44;
    const rad = wid * 0.5;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.translate(x, y);
    ctx.rotate(angle);
    rr(ctx, -len * 0.5, -rad, len, wid, rad);
    ctx.fillStyle = pal.bacterium;
    ctx.fill();
    ctx.strokeStyle = darken(pal.bacterium, 0.42);
    ctx.lineWidth = Math.max(1.1, wid * 0.15);
    ctx.stroke();
    // Intracellular recombinant plasmid ring inside every rod
    ctx.beginPath();
    ctx.arc(len * 0.16, 0, Math.max(1.6, wid * 0.22), 0, TAU);
    ctx.strokeStyle = pal.gene;
    ctx.lineWidth = Math.max(1.1, wid * 0.14);
    ctx.stroke();
    ctx.restore();
  }

  /** Continuous, pop-free rod-shaped colony renderer across dispGen = 0..9 (1..512 cells). */
  _drawColonyInDish(ctx, c, pal, cx, cy, dishR, dispGen) {
    const g = clamp01(dispGen / 9) * 9;
    const nCont = Math.pow(2, g);
    this._drawnRods = Math.round(nCont);

    // 0..1: smooth binary fission of 1 rod bacterium into 2 daughter rods via cast drawMicrobeDivision!
    if (g < 1) {
      if (g < 0.03) {
        drawBacterium(ctx, cx, cy, dishR * 1.18, {
          plasmids: 1,
          recombinant: true,
          flagellum: true,
          pili: true,
        }, c);
      } else {
        drawMicrobeDivision(ctx, cx, cy, dishR * 0.92, {
          splitT: g,
          plasmids: 1,
          recombinant: true,
          flagellum: true,
        }, c);
      }
      return;
    }

    // 1..9: continuous sunflower spiral of rod-shaped bacteria with smooth size & alpha fade-in (ZERO pops!)
    const maxR = dishR - 14;
    const totalToDraw = Math.min(512, Math.ceil(nCont));
    // Continuous rod length curve: ~115px at g=1 smoothly shrinking to ~12px at g=9
    const rodLen = Math.max(11.5, (dishR / 152) * 165 * Math.pow(2, -g * 0.42));

    for (let i = 0; i < totalToDraw; i++) {
      // Newly emerging daughters fade & scale smoothly in as nCont passes i
      const birth = clamp01(nCont - i);
      if (birth <= 0.02) continue;
      const frac = i / Math.max(1, nCont);
      const rad = nCont <= 2.2
        ? (i === 0 ? -maxR * 0.34 : maxR * 0.34)
        : maxR * Math.sqrt(Math.min(1, (i + 0.45) / nCont));
      const theta = nCont <= 2.2 ? 0 : i * GOLD_ANGLE;
      const rx = cx + Math.cos(theta) * rad;
      const ry = cy + Math.sin(theta) * rad;
      const orient = nCont <= 2.2 ? 0 : ((i * 0.87) % Math.PI) - Math.PI * 0.5;
      const len = rodLen * (0.45 + 0.55 * birth);

      if (totalToDraw <= 8) {
        ctx.save();
        ctx.globalAlpha = birth;
        drawBacterium(ctx, rx, ry, len, {
          plasmids: 1,
          recombinant: true,
          flagellum: totalToDraw <= 4,
          angle: orient * 0.3,
        }, c);
        ctx.restore();
      } else {
        this._drawCompactRod(ctx, pal, rx, ry, len, orient, birth);
      }
      void frac;
    }
  }

  _drawReadoutCards(ctx, c, pal, cells, insulinUg, trickleProg) {
    const day = isDay(c);
    const cardX = 408;
    const cardW = 252;

    // Top card: Colony count (focus.colonyCount)
    this._drawCardPanel(ctx, c, cardX, 78, cardW, 130);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 25);
    ctx.fillStyle = c.label;
    ctx.fillText('Colony count', cardX + 18, 108);

    ctx.font = font(c, 800, 38, true);
    ctx.fillStyle = day ? darken(pal.bacterium, 0.36) : lighten(pal.bacterium, 0.32);
    ctx.fillText(`${cells} ${cells === 1 ? 'cell' : 'cells'}`, cardX + 18, 154);

    ctx.font = font(c, 700, 25);
    ctx.fillStyle = c.labelMuted;
    const genInt = Math.round(Math.log2(Math.max(1, cells)));
    ctx.fillText(`Gen ${genInt} of 9`, cardX + 18, 190);
    ctx.restore();

    // Bottom card: Proportional Insulin meter (focus.insulinMeter)
    this._drawCardPanel(ctx, c, cardX, 224, cardW, 178);
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 25);
    ctx.fillStyle = c.label;
    ctx.fillText('Insulin yield', cardX + 18, 254);

    ctx.font = font(c, 800, 34, true);
    ctx.fillStyle = day ? darken(c.s1, 0.28) : lighten(c.s1, 0.24);
    ctx.fillText(formatUg(insulinUg), cardX + 18, 298);

    // Proportional fill bar (scales linearly 0..0.512 ug!)
    const barX = cardX + 18;
    const barY = 332;
    const barW = cardW - 36;
    const barH = 26;
    rr(ctx, barX, barY, barW, barH, 10);
    ctx.fillStyle = day ? mix(c.bgDeep, c.bgSurface, 0.55) : mix(c.bgDeep, c.stroke, 0.22);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke();

    const frac = clamp01(insulinUg / (512 * UG_PER_CELL));
    const fillW = Math.max(8, (barW - 4) * frac);
    cushionBody(ctx, barX + 2, barY + 2, fillW, barH - 4, 8, c.s1, {
      rimCol: darken(c.s1, 0.38),
      lw: 1.6,
    });

    ctx.font = font(c, 700, 25);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('0.001 \u00b5g / cell', cardX + 18, 380);
    ctx.restore();

    // Animated golden insulin trickle droplets flying from broth dish -> insulin card during run
    if (trickleProg > 0.02 && trickleProg < 0.98) {
      const count = cells === 1 ? 1 : 4;
      for (let i = 0; i < count; i++) {
        const u = clamp01((trickleProg * 1.4 - i * 0.16) % 1);
        const dx = lerp(322, cardX + 12, u);
        const dy = lerp(246, 298, u) - Math.sin(u * Math.PI) * 24;
        cushionDisc(ctx, dx, dy, 7, c.gold, { rimCol: darken(c.s1, 0.35), lw: 1.6 });
      }
    }
  }

  _drawBeat0(ctx, c, pal) {
    const day = isDay(c);
    const dishX = 204;
    const dishY = 232;
    const dishR = 148;
    this._drawBrothDish(ctx, c, dishX, dishY, dishR);

    // If learner scrubbed Generations slider on B0, show live colony; otherwise deterministic 1 bacterium!
    if (this._displayGen > 0.04) {
      this._drawColonyInDish(ctx, c, pal, dishX, dishY, dishR, this._displayGen);
      const genInt = Math.max(0, Math.min(9, Math.round(this._displayGen)));
      const cells = 2 ** genInt;
      this._drawReadoutCards(ctx, c, pal, cells, cells * UG_PER_CELL, this._prog);
      return;
    }

    // Deterministic 1 bacterium settling gently (NEVER 2 cells!)
    const settle = 0.92 + 0.08 * outBack(clamp01(this._prog * 1.4));
    ctx.save();
    ctx.translate(dishX, dishY);
    ctx.scale(settle, settle);
    ctx.translate(-dishX, -dishY);

    drawBacterium(ctx, dishX, dishY, 224, {
      plasmids: 1,
      recombinant: true,
      flagellum: true,
      pili: true,
      waveT: this._prog * 0.65,
    }, c);

    // Highlight glow around the intracellular recombinant plasmid
    const plasX = dishX + 42;
    const plasY = dishY - 5;
    const pulse = Math.sin(this._prog * Math.PI);
    focusGlow(ctx, () => {
      ctx.beginPath();
      ctx.arc(plasX, plasY, 20 + pulse * 5, 0, TAU);
    }, c.accent, 7);
    ctx.restore();

    // Crisp leader callout to intracellular plasmid
    const pBox = this._drawPill(ctx, c, 'Recombinant plasmid', 210, 86, {
      px: 25,
      display: true,
      bg: day ? darken(c.accent, 0.16) : c.accent,
      rim: darken(c.accent, 0.42),
      ink: day ? c.bgSurface : inkOn(c, c.accent),
    });
    leader(ctx, pBox.x + pBox.w * 0.56, pBox.y + pBox.h + 4, plasX, plasY - 22, c.label, 0.85, 0);

    // Caption pill below dish
    this._drawPill(ctx, c, '1 transformed E. coli', dishX, 396, { px: 25, italicTerm: 'E. coli' });

    // Right readout cards: exact 1 cell -> 0.001 ug
    this._drawReadoutCards(ctx, c, pal, 1, UG_PER_CELL, this._prog);
  }

  _drawBeat1(ctx, c, pal) {
    const dishX = 204;
    const dishY = 238;
    const dishR = 152;
    this._drawBrothDish(ctx, c, dishX, dishY, dishR);

    this._drawColonyInDish(ctx, c, pal, dishX, dishY, dishR, this._displayGen);

    const genInt = Math.max(0, Math.min(9, Math.round(this._displayGen)));
    const cells = 2 ** genInt;
    const insulinUg = cells * UG_PER_CELL;

    this._drawReadoutCards(ctx, c, pal, cells, insulinUg, this._prog);
  }

  _drawBeat2(ctx, c, pal) {
    const day = isDay(c);
    const sweep = inOutSine(this._prog);
    const genInt = Math.max(0, Math.min(9, Math.round(this._displayGen)));
    const cells = 2 ** genInt;
    const insulinUg = cells * UG_PER_CELL;

    // Left compact colony dish (512 rods at gen 9 -> 0.512 ug collected & purified)
    const dishX = 118;
    const dishY = 178;
    const dishR = 84;
    this._drawBrothDish(ctx, c, dishX, dishY, dishR);
    this._drawColonyInDish(ctx, c, pal, dishX, dishY, dishR, this._displayGen);

    // Left output readout card (focus.insulinMeter)
    this._drawCardPanel(ctx, c, 22, 276, 192, 128);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 25);
    ctx.fillStyle = c.label;
    ctx.fillText(`${cells} ${cells === 1 ? 'cell' : 'cells'}`, 118, 308);
    ctx.font = font(c, 800, 32, true);
    ctx.fillStyle = day ? darken(c.s1, 0.28) : lighten(c.s1, 0.24);
    ctx.fillText(formatUg(insulinUg), 118, 348);
    ctx.font = font(c, 700, 25);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('Purified', 118, 384);
    ctx.restore();

    // Right hero: Gram-scale patient supply vial (focus.gramVial) via kit SimGlass
    const vialCardX = 448;
    const vialCardW = 212;
    this._drawCardPanel(ctx, c, vialCardX, 74, vialCardW, 330);

    const bottle = glassBox('bottle', vialCardX + 58, 128, 96, 174, { neck: 0.44 });
    drawGlassLiquid(ctx, c, bottle, {
      level: 0.14 + 0.68 * sweep,
      color: mix(c.s1, c.gold, 0.35),
      meniscus: true,
    });
    drawGlass(ctx, c, bottle);

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 25);
    ctx.fillStyle = c.label;
    ctx.fillText('Supply vial', vialCardX + vialCardW / 2, 102);

    ctx.font = font(c, 800, 32, true);
    ctx.fillStyle = day ? darken(c.accent, 0.22) : lighten(c.accent, 0.18);
    ctx.fillText('1 g', vialCardX + vialCardW / 2, 334);

    ctx.font = font(c, 800, 25);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('1,000,000 \u00b5g', vialCardX + vialCardW / 2, 376);
    ctx.restore();

    // Center comparison: animated Scale Gap bridge (focus.scaleGap)
    const gapX = 228;
    const gapW = 206;
    this._drawCardPanel(ctx, c, gapX, 118, gapW, 240, {
      bg: day ? mix(c.bgSurface, c.warning, 0.1) : mix(c.bgSurface, c.bgDeep, 0.18),
      rim: day ? darken(c.warning, 0.26) : c.warning,
    });

    const trackX = gapX + 18;
    const trackW = gapW - 36;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = font(c, 800, 25);
    ctx.fillStyle = c.label;
    ctx.fillText('Scale gap', trackX, 150);

    // Colony sliver track
    rr(ctx, trackX, 180, trackW, 18, 6);
    ctx.fillStyle = alpha(c.stroke, 0.22);
    ctx.fill();
    rr(ctx, trackX, 180, 6, 18, 3);
    ctx.fillStyle = c.s1;
    ctx.fill();

    // Full gram bar sweeping across
    rr(ctx, trackX, 214, trackW, 24, 8);
    ctx.fillStyle = alpha(c.stroke, 0.22);
    ctx.fill();
    cushionBody(ctx, trackX, 214, Math.max(12, trackW * sweep), 24, 8, c.accent, {
      rimCol: darken(c.accent, 0.36),
      lw: 1.6,
    });

    ctx.textAlign = 'center';
    ctx.font = font(c, 800, 28, true);
    ctx.fillStyle = day ? darken(c.warning, 0.42) : lighten(c.warning, 0.25);
    ctx.fillText(formatRatio(insulinUg), gapX + gapW / 2, 284);

    ctx.font = font(c, 700, 25);
    ctx.fillStyle = c.label;
    ctx.fillText('more needed', gapX + gapW / 2, 322);
    ctx.restore();
  }

  draw(ctx, c) {
    const day = isDay(c);
    const pal = bioPalette(c);
    drawDepthField(ctx, c);

    // Zoomed-in badge top-left (26 design px -> >= 12px on 390 phone!)
    const scaleBg = day ? darken(c.s1, 0.34) : c.s1;
    const scaleInk = day ? c.bgSurface : inkOn(c, scaleBg);
    drawScaleBadge(ctx, 18, 26, 26, { label: 'zoomed in', align: 'left', bg: scaleBg, ink: scaleInk }, c);

    if (this.stage === 0) {
      this._drawBeat0(ctx, c, pal);
    } else if (this.stage === 1) {
      this._drawBeat1(ctx, c, pal);
    } else {
      this._drawBeat2(ctx, c, pal);
    }
  }
}
