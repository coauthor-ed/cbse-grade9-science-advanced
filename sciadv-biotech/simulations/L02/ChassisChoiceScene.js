// ChassisChoiceScene.js - L02 blk-l02-s01 (poe-predict@1 setup):
// Spoiler-free stainless steel tank waiting for human insulin beside three equal-scale
// candidate cells (bacterium, budding yeast, human cell) with neutral face-down growth cards.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, darken, lighten, inkOn, pill, drawBackdrop, drawFloor, drawCard,
  rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc,
  drawFermenterTank, drawBacterium, drawYeast, drawScaleBadge,
} from '../shared/index.js';

const W = 620;
const H = 336;
const FLOOR_Y = 294;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
];

const CARDS = [
  { id: 'bacterium', label: 'Bacterium' },
  { id: 'yeast', label: 'Yeast' },
  { id: 'human', label: 'Human cell' },
];

export class ChassisChoiceScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = {
    1: BEAT_STEP_MAP,
    [Number.MAX_SAFE_INTEGER]: BEAT_STEP_MAP,
  };
  static ARIA_LABEL = 'An idle stainless steel tank labelled for human insulin standing beside three equal-scale candidate cells: a bacterium, a budding yeast, and a human cell, each with a neutral face-down growth card.';
  static CONTROLS = [];

  noteRows() { return []; }

  narrParts() {
    return {
      'tank': [12, 16, 176, 304],
      'cards': [198, 48, 412, 272],
    };
  }

  enter() {
    // Static spoiler-free setup mount; always lands at rest.
  }

  busy() { return false; }

  testState() {
    return {
      setupMode: this.hostRole === 'setup',
      candidates: CARDS.map((item) => item.label),
      spoilerFree: true,
      equalScale: true,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);

    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawFloor(ctx, c, FLOOR_Y);

    // Left: idle stainless steel tank ready to make human insulin
    drawFermenterTank(ctx, 96, 152, 186, {
      spinAngle: 0,
      bubbleT: 0,
      coolantT: 0,
      level: 0.16,
      turbidity: 0.08,
      bubbles: false,
      tempHot: false,
      highlightPart: null,
    }, c);

    const tagBg = pal.day ? darken(c.accent, 0.2) : c.accent;
    pill(ctx, c, 'Human insulin', 96, 294, {
      align: 'center',
      bg: tagBg,
      ink: inkOn(c, tagBg),
      size: 24,
    });

    // Top-right scale cue so learners know the three cells are drawn at diagram scale
    drawScaleBadge(ctx, W - 14, 24, 23, {
      label: 'diagram scale',
      align: 'right',
    }, c);

    // Right: three identical neutral candidate cards with face-down growth cards
    const startX = 198;
    const cardW = 132;
    const cardH = 262;
    const gap = 8;
    const cardY = 54;

    CARDS.forEach((item, idx) => {
      const cx = startX + idx * (cardW + gap);
      const midX = cx + cardW / 2;
      drawCard(ctx, c, cx, cardY, cardW, cardH);

      // Equal-scale specimen zone (y = 66..166)
      const cellY = cardY + 60;
      if (item.id === 'bacterium') {
        drawBacterium(ctx, midX + 6, cellY, 74, {
          plasmids: 1,
          flagellum: true,
          waveT: 0,
          angle: -0.18,
        }, c);
      } else if (item.id === 'yeast') {
        drawYeast(ctx, midX - 4, cellY + 2, 68, {
          budT: 0.48,
        }, c);
      } else {
        this._drawHumanCell(ctx, c, pal, midX, cellY, 31);
      }

      // Specimen name (large, crisp, neutral, comfortable margin inside card rim)
      ctx.font = font(c, 700, 23);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.label, midX, cardY + 134);

      // Neutral face-down growth card (identical across all three candidates, zero spoilers)
      const fcX = cx + 10;
      const fcY = cardY + 162;
      const fcW = cardW - 20;
      const fcH = 86;

      cushionBody(ctx, fcX, fcY, fcW, fcH, 12, c.raised, {
        lw: 2.2,
        rimCol: c.stroke,
        shade: 0.08,
        hi: false,
      });

      ctx.save();
      rr(ctx, fcX + 5, fcY + 5, fcW - 10, fcH - 10, 8);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.font = font(c, 800, 32, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', midX, fcY + 30);

      ctx.font = font(c, 700, 24);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText('Growth', midX, fcY + 62);
    });
  }

  _drawHumanCell(ctx, c, pal, x, y, r) {
    const bodyCol = mix(c.s4, c.s6, 0.42);
    const innerCol = lighten(bodyCol, pal.day ? 0.34 : 0.18);
    const nucCol = darken(mix(c.s5, bodyCol, 0.4), pal.day ? 0.16 : 0.12);

    cushionDisc(ctx, x, y, r, bodyCol, { lw: 2.4, shade: 0.18 });

    ctx.beginPath();
    ctx.arc(x, y, r * 0.78, 0, TAU);
    ctx.fillStyle = innerCol;
    ctx.fill();
    ctx.strokeStyle = darken(bodyCol, 0.26);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Nucleus + nucleolus (zero face)
    cushionDisc(ctx, x + r * 0.12, y - r * 0.05, r * 0.36, nucCol, { lw: 1.8 });
    ctx.beginPath();
    ctx.arc(x + r * 0.18, y - r * 0.08, r * 0.12, 0, TAU);
    ctx.fillStyle = darken(nucCol, 0.35);
    ctx.fill();
  }
}
