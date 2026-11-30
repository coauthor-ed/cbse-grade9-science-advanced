// ResistanceSetupScene.js - L07 blk-l07-s02 (poe-predict@1 setup) & blk-l07-d01 (1-beat detour).
// Spoiler-free Canvas SimScene (620x360): cast drawCottonPlant + 3 ringed surviving bollworm larvae
// (cast drawCaterpillar) beside faint empty leaf spots, paired with a neutral "Next season: ?" card.
// Zero cause wording, zero resistance/selection/DNA/training hints, >= 25 design px text everywhere.
// CONTINUOUS = false; CONTROLS_IN_SIGHT = true; handles hostRole === 'setup', MAX_SAFE_INTEGER, and 1/2-beat detours.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, darken, inkOn, pill, drawBackdrop, drawCard,
  clamp01, inOutSine, rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, focusGlow, drawCottonPlant, drawCaterpillar,
} from '../shared/index.js';

const W = 620;
const H = 360;
const ANIM_DUR = 1.8;

const MAP_1 = [
  [{ idx: 0, dwellMs: null }],
];

const MAP_2 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
];

// 3 ringed surviving larvae on intact Bt cotton leaves
const SURVIVORS = [
  { x: 112, y: 174, size: 78, facing: 1,  angle: -0.14 },
  { x: 242, y: 146, size: 80, facing: -1, angle: 0.12 },
  { x: 306, y: 244, size: 78, facing: 1,  angle: -0.08 },
];

// 6 faint empty spots where other larvae did not survive (non-gory, neutral)
const EMPTY_SPOTS = [
  { x: 76,  y: 254 },
  { x: 158, y: 266 },
  { x: 178, y: 136 },
  { x: 222, y: 228 },
  { x: 332, y: 154 },
  { x: 96,  y: 122 },
];

export class ResistanceSetupScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'field';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP_1;
  static BEAT_MAPS = {
    1: MAP_1,
    2: MAP_2,
    [Number.MAX_SAFE_INTEGER]: MAP_1,
  };
  static ARIA_LABEL = 'Bt cotton field setup showing two Bt cotton plants with three ringed surviving bollworm larvae beside six empty leaf spots, and a neutral Next season question-mark card.';
  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._animT = 0;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'survivor-larvae': [16, 56, 382, 288],
      'next-season': [412, 56, 192, 288],
    };
  }

  enter() {
    this._animT = 0;
    this.animateFor(ANIM_DUR * 1000 + 350);
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      this._animT = 0;
      this.animateFor(ANIM_DUR * 1000 + 350);
    }
  }

  update(dt) {
    if (this._animT < ANIM_DUR) {
      this._animT = Math.min(ANIM_DUR, this._animT + dt);
    }
  }

  busy() {
    return this._animT < ANIM_DUR;
  }

  testState() {
    return {
      setupMode: this.hostRole === 'setup',
      alive: SURVIVORS.length,
      emptySpots: EMPTY_SPOTS.length,
      nextSeasonOpen: true,
      spoilerFree: true,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    const u = clamp01(this._animT / ANIM_DUR);
    const ease = inOutSine(u);

    drawBackdrop(ctx, c, 'field', { t: 0 });

    // Top neutral title pill (no cause words)
    pill(ctx, c, 'Bt cotton leaves', 16, 28, {
      align: 'left',
      size: 26,
      bg: c.bgSurface,
      ink: c.label,
      rim: c.stroke,
      padX: 16,
      padY: 6,
    });

    // Left hero field card (focus.survivor-larvae)
    drawCard(ctx, c, 16, 56, 382, 288, { r: 16 });
    ctx.save();
    rr(ctx, 18, 58, 378, 284, 15);
    ctx.clip();

    // Soft earthy ground strip inside the field card
    ctx.fillStyle = alpha(pal.leaf, pal.day ? 0.1 : 0.14);
    ctx.fillRect(18, 280, 378, 62);

    // Two cast Bt cotton plants filling the field panel
    drawCottonPlant(ctx, 134, 314, 212, { damaged: false, btGlow: true, bolls: 3 }, c);
    drawCottonPlant(ctx, 294, 316, 206, { damaged: false, btGlow: true, bolls: 3 }, c);

    // Faint empty spots where other larvae did not survive
    const emptyAlpha = 0.35 + 0.35 * ease;
    for (const sp of EMPTY_SPOTS) {
      ctx.save();
      ctx.globalAlpha = emptyAlpha;
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = c.labelMuted;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, 17, 10, -0.2, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // 3 ringed surviving caterpillars (cast drawCaterpillar, gentle crawl settling to rest)
    const crawlPhase = ease * 1.4;
    const ringAlpha = clamp01(u / 0.55);
    for (let i = 0; i < SURVIVORS.length; i++) {
      const sv = SURVIVORS[i];
      const dx = Math.sin(ease * Math.PI) * 5 * sv.facing;
      const cx = sv.x + dx;
      const cy = sv.y;

      // Crisp ring around each surviving larva (neutral accent ring, no verdict colour)
      ctx.save();
      ctx.globalAlpha = ringAlpha;
      focusGlow(ctx, () => {
        ctx.beginPath();
        ctx.ellipse(cx, cy, 40, 24, 0, 0, TAU);
      }, c.s1, 6);
      ctx.strokeStyle = c.s1;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 40, 24, 0, 0, TAU);
      ctx.stroke();
      ctx.restore();

      drawCaterpillar(ctx, cx, cy, sv.size, {
        crawlT: crawlPhase + i * 0.4,
        sickT: 0,
        facing: sv.facing,
        angle: sv.angle,
      }, c);
    }

    ctx.restore();

    // Right column: This season count card + neutral Next season ? card (focus.next-season)
    drawCard(ctx, c, 412, 56, 192, 104, { r: 16 });
    ctx.font = font(c, 700, 25);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('This season', 508, 86);

    pill(ctx, c, '3 alive', 508, 128, {
      align: 'center',
      size: 26,
      bg: c.s1,
      ink: inkOn(c, c.s1),
      padX: 18,
      padY: 6,
    });

    // Neutral Next season card (dashed border, large neutral "?", zero outcome hint)
    const detourTakeaway = this.hostRole !== 'setup' && this.stage === 1;
    ctx.save();
    rr(ctx, 412, 174, 192, 170, 16);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.setLineDash(detourTakeaway ? [] : [8, 6]);
    ctx.strokeStyle = detourTakeaway ? c.s1 : darken(c.stroke, 0.18);
    ctx.lineWidth = detourTakeaway ? 3.5 : 3;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = font(c, 700, 25);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Next season', 508, 210);

    // Subtle neutral question badge
    const qScale = 1 + Math.sin(ease * Math.PI) * 0.06;
    ctx.translate(508, 282);
    ctx.scale(qScale, qScale);
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, TAU);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.font = font(c, 800, 44, true);
    ctx.fillStyle = c.label;
    ctx.fillText('?', 0, 2);
    ctx.restore();
  }
}
