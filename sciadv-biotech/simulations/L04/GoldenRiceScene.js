// GoldenRiceScene.js - L04 blk-l04-s04 (3-beat explain):
// B0: cast drawRicePlant + white & golden drawRiceBowl + Vitamin A meter.
// B1: zoomed grain animating 2 genes -> cast drawCatalyticEnzyme (workT 0->1) -> golden beta-carotene pigment (NOT a protein!)
//     filling drawRicePlant & drawRiceBowl (goldT 0->1).
// B2: Bowls/day (1-4) slider updates Vitamin A bar (white stays 0%, golden climbs steadily).
// CONTINUOUS = false; host controls only (Seed, Bowls/day, Replay). Q-63b locked.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, darken, inkOn, pill, drawBackdrop, drawFloor, drawCard,
  drawMeter, clamp01, lerp, inOutSine, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionDisc, cushionPath,
  drawScaleBadge, drawProcessArrow, drawDnaStrand, drawCatalyticEnzyme,
  drawRicePlant, drawRiceBowl,
} from '../shared/index.js';

const W = 680;
const H = 420;

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const MAX_BOWLS = 4;

export class GoldenRiceScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'field';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = {
    3: MAP_3,
  };
  static ARIA_LABEL = 'Golden Rice simulation comparing white rice with zero vitamin A against golden rice, showing a zoomed-in pathway where two added genes make enzymes that build golden beta-carotene pigment (not a protein), and a bowls-per-day dial showing golden rice raising daily vitamin A while white rice stays at zero.';
  static CONTROLS = [
    {
      type: 'segmented',
      id: 'seed',
      label: 'Seed',
      options: [
        { value: 'white', label: 'White' },
        { value: 'golden', label: 'Golden' },
      ],
      value: 'golden',
    },
    { type: 'slider', id: 'bowls', label: 'Bowls/day', min: 1, max: MAX_BOWLS, step: 1, value: 3 },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._seed = 'golden';
    this._bowls = 3;
    this._bowlsFrom = 1;
    this._animT = 0;
    this._animDur = 1.9;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      // B0
      'white-bowl': [16, 20, 224, 278],
      'golden-bowl': [254, 20, 224, 278],
      // B1
      'two-genes': [24, 64, 184, 186],
      'enzyme-step': [256, 64, 174, 186],
      'beta-carotene': [476, 64, 180, 186],
      // B2
      'diet-dial': [16, 20, 314, 380],
      'vitA-bar': [346, 20, 318, 380],
    };
  }

  isControlHidden(id) {
    if (id === 'bowls') return this.stage !== 2;
    return false;
  }

  getControlValue(id) {
    if (id === 'seed') return this._seed;
    if (id === 'bowls') return this._bowls;
    return super.getControlValue(id);
  }

  enter(stage) {
    this._seed = 'golden';
    this._animT = 0;
    if (stage === 0) {
      this._bowls = 3;
      this._bowlsFrom = 3;
      this._animDur = 1.8;
      this.animateFor(2150);
    } else if (stage === 1) {
      this._bowls = 3;
      this._bowlsFrom = 3;
      this._animDur = 2.1;
      this.animateFor(2450);
    } else {
      this._bowls = 3;
      this._bowlsFrom = 1;
      this._animDur = 1.8;
      this.animateFor(2150);
    }
    this.requestUiUpdate?.();
  }

  onControlChange(id, val) {
    if (!this._guard(id)) return;
    if (id === 'seed') {
      this._seed = val === 'white' ? 'white' : 'golden';
      this._bowlsFrom = this._bowls;
      this._animT = 0;
      this._animDur = this.stage === 1 ? 2.0 : 1.2;
      this.animateFor(Math.ceil(this._animDur * 1000) + 350);
      this.requestUiUpdate?.();
    } else if (id === 'bowls') {
      const next = Math.max(1, Math.min(MAX_BOWLS, Math.round(Number(val) || 1)));
      this._bowlsFrom = this._displayBowls();
      this._bowls = next;
      this._animT = 0;
      this._animDur = 0.75;
      this.animateFor(1050);
      this.requestUiUpdate?.();
    } else if (id === 'replay') {
      this._bowlsFrom = this.stage === 2 ? 1 : this._bowls;
      this._animT = 0;
      this._animDur = this.stage === 1 ? 2.1 : 1.8;
      this.animateFor(Math.ceil(this._animDur * 1000) + 350);
      this.requestUiUpdate?.();
    }
  }

  update(dt) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + dt);
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  _displayBowls() {
    if (this.stage !== 2) return this._bowls;
    const u = inOutSine(clamp01(this._animT / Math.max(0.01, this._animDur)));
    return lerp(this._bowlsFrom, this._bowls, u);
  }

  testState() {
    const isGolden = this._seed === 'golden';
    const bowls = Math.round(this._displayBowls());
    return {
      stage: this.stage,
      seed: this._seed,
      bowlsPerDay: bowls,
      whiteVitAPct: 0,
      goldenVitAPct: Math.round((bowls / MAX_BOWLS) * 100),
      activeVitAPct: isGolden ? Math.round((bowls / MAX_BOWLS) * 100) : 0,
      betaCaroteneIsPigment: true,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    drawBackdrop(ctx, c, 'field', { t: 0 });
    if (this.stage === 0) {
      this._drawBowlsStage(ctx, c, pal);
    } else if (this.stage === 1) {
      this._drawPathwayStage(ctx, c, pal);
    } else {
      this._drawDietStage(ctx, c, pal);
    }
  }

  _drawBowlsStage(ctx, c, pal) {
    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    const goldReveal = inOutSine(clamp01(u / 0.75));
    const sway = Math.sin(u * Math.PI * 2) * 0.38 * (1 - u);
    const isGolden = this._seed === 'golden';
    const rightGold = isGolden ? goldReveal : 0;

    drawFloor(ctx, c, 326);

    // Left card: plain white rice bowl (white-bowl)
    drawCard(ctx, c, 16, 20, 224, 276, 1, {});
    drawRiceBowl(ctx, 128, 152, 152, { goldT: 0, steamT: u * 1.4 }, c);
    pill(ctx, c, 'White rice', 128, 232, {
      align: 'center',
      size: 26,
      bg: c.raised,
      ink: c.label,
    });
    ctx.font = font(c, 700, 25, false);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Vitamin A: 0%', 128, 274);

    // Center card: Golden Rice bowl (golden-bowl)
    drawCard(ctx, c, 254, 20, 224, 276, 1, { accent: c.gold });
    drawRiceBowl(ctx, 366, 152, 152, { goldT: rightGold, steamT: u * 1.4 + 0.3 }, c);
    pill(ctx, c, isGolden ? 'Golden rice' : 'White seed', 366, 232, {
      align: 'center',
      size: 26,
      bg: isGolden ? c.gold : c.raised,
      ink: isGolden ? inkOn(c, c.gold) : c.label,
    });
    ctx.font = font(c, 700, 25, false);
    ctx.fillStyle = isGolden ? c.good : c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isGolden ? 'Vitamin A: Rich' : 'Vitamin A: 0%', 366, 274);

    // Right card: cast rice plant shifting white -> golden (centered inside card with margin)
    drawCard(ctx, c, 492, 20, 172, 276, 1, { accent: pal.leaf });
    drawRicePlant(ctx, 563, 274, 172, { goldT: rightGold, sway, stems: 3 }, c);

    // Bottom compact Vitamin A bar comparison strip
    drawCard(ctx, c, 16, 312, 648, 88, 1, {});
    ctx.font = font(c, 700, 25, false);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('White', 34, 340);
    drawMeter(ctx, c, 134, 329, 172, 22, 0, { col: c.waste });

    ctx.font = font(c, 700, 25, false);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Golden', 334, 340);
    drawMeter(ctx, c, 444, 329, 198, 22, isGolden ? goldReveal * 0.75 : 0, { col: c.gold });

    ctx.font = font(c, 700, 24, false);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.fillText('Daily vitamin A from staple rice', W / 2, 378);
  }

  _drawPathwayStage(ctx, c, pal) {
    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    const isGolden = this._seed === 'golden';
    const step1 = isGolden ? inOutSine(clamp01(u / 0.34)) : 0;
    const workT = isGolden ? inOutSine(clamp01((u - 0.16) / 0.56)) : 0;
    const step2 = isGolden ? inOutSine(clamp01((u - 0.44) / 0.34)) : 0;
    const goldT = isGolden ? inOutSine(clamp01((u - 0.52) / 0.45)) : 0;

    drawScaleBadge(ctx, 18, 28, 26, { label: 'Zoomed in' }, c);

    // Explicit Q-63b clarity badge
    pill(ctx, c, 'Pigment · not a protein', 452, 28, {
      align: 'center',
      size: 26,
      bg: c.raised,
      ink: c.label,
    });

    // Top pathway card: 2 genes -> Enzymes -> Beta-carotene (pigment)
    drawCard(ctx, c, 16, 58, 648, 194, 1, { accent: isGolden ? c.gold : c.stroke });

    // 1. Two genes (two-genes)
    drawDnaStrand(ctx, 114, 132, 146, {
      height: 40,
      pairs: 7,
      geneRange: isGolden ? [0.18, 0.82] : [0, 0],
      mode: 'helix',
      glow: isGolden,
    }, c);
    pill(ctx, c, isGolden ? '2 genes' : 'No added gene', 114, 212, {
      align: 'center',
      size: 25,
      bg: isGolden ? c.s1 : c.raised,
      ink: isGolden ? inkOn(c, c.s1) : c.label,
    });

    // Arrow 1 -> Enzymes
    drawProcessArrow(ctx, 200, 132, 58, {
      progress: isGolden ? Math.max(0.15, step1) : 0.15,
      color: isGolden ? c.s1 : c.stroke,
      width: 12,
    }, c);

    // 2. Catalytic enzymes built by the two genes (enzyme-step)
    drawCatalyticEnzyme(ctx, 342, 132, 100, {
      kind: 'amylase',
      workT,
      unfoldT: 0,
      showSubstrate: isGolden,
      glow: isGolden && workT > 0.15,
    }, c);
    pill(ctx, c, 'Enzymes', 342, 212, {
      align: 'center',
      size: 25,
      bg: isGolden ? c.s5 : c.raised,
      ink: isGolden ? inkOn(c, c.s5) : c.label,
    });

    // Arrow 2 -> Beta-carotene pigment
    drawProcessArrow(ctx, 424, 132, 58, {
      progress: isGolden ? Math.max(0.15, step2) : 0.15,
      color: isGolden ? c.gold : c.stroke,
      width: 12,
    }, c);

    // 3. Zoomed grain filling with golden beta-carotene pigment (beta-carotene)
    const gx = 566;
    const gy = 132;
    const grainCol = mix(pal.riceWhite, pal.riceGold, goldT);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(-0.22);
    const grainPath = () => {
      ctx.beginPath();
      ctx.ellipse(0, 0, 56, 30, 0, 0, TAU);
    };
    cushionPath(ctx, grainPath, { x: -56, y: -30, w: 112, h: 60 }, grainCol, { lw: 2.8, rim: 0.42 });
    // Tiny pigment droplets appearing inside grain
    if (goldT > 0.08) {
      ctx.globalAlpha = goldT;
      for (const [dx, dy, dr] of [[-24, -4, 7], [-4, 6, 8], [18, -5, 7], [30, 5, 6]]) {
        cushionDisc(ctx, dx, dy, dr, c.gold, { lw: 1.4 });
      }
    }
    ctx.restore();
    pill(ctx, c, 'Beta-carotene', 566, 212, {
      align: 'center',
      size: 25,
      bg: isGolden ? c.gold : c.raised,
      ink: isGolden ? inkOn(c, c.gold) : c.label,
    });

    // Bottom result card: cast rice plant & bowl turning golden together
    drawCard(ctx, c, 16, 266, 648, 136, 1, { accent: isGolden ? c.gold : c.stroke });
    const sway = Math.sin(u * Math.PI * 2) * 0.3 * (1 - u);
    drawRicePlant(ctx, 118, 390, 116, { goldT, sway, stems: 3 }, c);

    drawProcessArrow(ctx, 186, 336, 78, {
      progress: Math.max(0.2, goldT),
      color: isGolden ? c.gold : c.stroke,
      width: 12,
    }, c);

    drawRiceBowl(ctx, 344, 340, 124, { goldT, steamT: u * 1.2 }, c);

    pill(ctx, c, isGolden ? 'Pigment \u2192 Vit A' : 'Plain white grain', 540, 336, {
      align: 'center',
      size: 25,
      bg: isGolden ? c.good : c.raised,
      ink: isGolden ? inkOn(c, c.good) : c.label,
    });
  }

  _drawDietStage(ctx, c, pal) {
    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    const dispBowls = this._displayBowls();
    const bowlsInt = Math.round(dispBowls);
    const isGolden = this._seed === 'golden';
    const goldenFrac = clamp01(dispBowls / MAX_BOWLS);
    const goldenPct = Math.round(goldenFrac * 100);

    // Left card: daily bowls visual (diet-dial)
    drawCard(ctx, c, 16, 20, 314, 380, 1, { accent: isGolden ? c.gold : c.s1 });

    pill(ctx, c, `${bowlsInt} ${bowlsInt === 1 ? 'bowl' : 'bowls'} / day`, 173, 56, {
      align: 'center',
      size: 26,
      bg: c.s1,
      ink: inkOn(c, c.s1),
    });

    // Hero rice bowl reflecting selected seed
    drawRiceBowl(ctx, 173, 188, 172, {
      goldT: isGolden ? 1 : 0,
      steamT: u * 1.4,
    }, c);

    // 4 daily meal indicators showing active bowl count
    for (let i = 0; i < MAX_BOWLS; i++) {
      const mx = 74 + i * 66;
      const my = 294;
      const lit = i < bowlsInt;
      const fill = lit ? (isGolden ? c.gold : c.s1) : c.raised;
      cushionDisc(ctx, mx, my, 20, fill, {
        lw: 2.2,
        rimCol: lit ? darken(fill, 0.42) : c.stroke,
      });
      ctx.font = font(c, 800, 24, true);
      ctx.fillStyle = lit ? inkOn(c, fill) : c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), mx, my + 1);
    }

    pill(ctx, c, isGolden ? 'Golden seed' : 'White seed', 173, 360, {
      align: 'center',
      size: 26,
      bg: isGolden ? c.gold : c.raised,
      ink: isGolden ? inkOn(c, c.gold) : c.label,
    });

    // Right card: Vitamin A comparison bars (vitA-bar)
    drawCard(ctx, c, 346, 20, 318, 380, 1, { accent: c.good });

    pill(ctx, c, 'Daily Vitamin A', 505, 56, {
      align: 'center',
      size: 26,
      bg: c.raised,
      ink: c.label,
    });

    // White rice meter (always stays 0% regardless of bowls/day!)
    const wx = 368;
    ctx.font = font(c, 700, 25, false);
    ctx.fillStyle = !isGolden ? c.label : c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('White rice', wx, 120);
    ctx.textAlign = 'right';
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = c.bad;
    ctx.fillText('0%', 642, 120);
    drawMeter(ctx, c, wx, 144, 274, 24, 0, { col: c.waste });

    // Golden rice meter (climbs steadily 25% -> 100% with bowls/day)
    ctx.font = font(c, 700, 25, false);
    ctx.fillStyle = isGolden ? c.label : c.labelMuted;
    ctx.textAlign = 'left';
    ctx.fillText('Golden rice', wx, 214);
    ctx.textAlign = 'right';
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = c.good;
    ctx.fillText(`${goldenPct}%`, 642, 214);
    drawMeter(ctx, c, wx, 238, 274, 24, goldenFrac, { col: c.gold });

    // Small golden rice plant accent + Biofortified tag
    drawRicePlant(ctx, 412, 376, 86, { goldT: isGolden ? 1 : 0.25, sway: 0, stems: 2 }, c);
    pill(ctx, c, isGolden ? 'Biofortified' : 'Needs vit A', 554, 340, {
      align: 'center',
      size: 26,
      bg: isGolden ? c.good : c.bad,
      ink: inkOn(c, isGolden ? c.good : c.bad),
    });
  }
}
