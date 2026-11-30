// EnzymeLockScene.js - L03 s02 (3-beat explain) & L03 d01 (1-beat denatured detour):
// Cast catalytic enzymes cleaving cloth stains without being used up, 3-enzyme shape family
// (protease/amylase/lipase), and irreversible boiling heat unfolding (95 C) with warm-fit/denatured WORLDS.
// CONTINUOUS = false; host Replay only (host world bar switches warm-fit / denatured).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, inkOn, pill, drawBackdrop, drawCard,
  clamp01, lerp, inOutSine, rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc, drawScaleBadge,
  drawCatalyticEnzyme, drawClothSwatch,
} from '../shared/index.js';

const W = 680;
const H = 400;

const TEMP_WARM = 35;
const TEMP_BOIL = 95;
const SCALE_LO = 20;
const SCALE_HI = 100;

const ANIM_DUR = [2.6, 2.6, 2.8, 2.4];

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const MAP_2 = [
  [{ idx: 3, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const MAP_1 = [
  [{ idx: 2, dwellMs: null }],
];

const FAMILY = [
  { kind: 'protease', name: 'Protease', target: 'Protein', colKey: 'protease', delay: 0.0 },
  { kind: 'amylase', name: 'Amylase', target: 'Starch', colKey: 'amylase', delay: 0.55 },
  { kind: 'lipase', name: 'Lipase', target: 'Fat & oil', colKey: 'lipase', delay: 1.1 },
];

export class EnzymeLockScene extends SimScene {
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
    2: MAP_2,
    1: MAP_1,
  };
  static ARIA_LABEL = 'Zoomed-in bio-enzyme simulation: protease grips and breaks a protein stain on cloth without being used up, three enzyme shapes match protein, starch, and fat, and boiling heat at 95 degrees Celsius permanently unfolds the enzyme pocket so stains bounce off.';
  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay' },
  ];
  static WORLDS = {
    'warm-fit': {
      label: { en: 'Warm (35 \u00b0C)' },
      params: { tempC: TEMP_WARM },
    },
    'denatured': {
      label: { en: 'Boiling (95 \u00b0C)' },
      params: { tempC: TEMP_BOIL },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._animT = 0;
    this._animDur = ANIM_DUR[0];
    this._tempC = TEMP_WARM;
    this._worldOverride = null;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'enzyme': [24, 58, 250, 304],
      'stain': [284, 58, 224, 304],
      'family': [14, 56, 652, 326],
      'thermometer': [518, 52, 148, 324],
      'unfolded': [24, 58, 484, 304],
    };
  }

  _syncHostWorld(worldId) {
    if (this.currentWorld?.() !== worldId) {
      this.worldChanged?.(worldId, { tempC: worldId === 'denatured' ? TEMP_BOIL : TEMP_WARM });
    }
  }

  _effectiveDenatured() {
    if (this._worldOverride === 'denatured') return true;
    if (this._worldOverride === 'warm-fit') return false;
    return this.stage === 2 || this.stage === 3;
  }

  enter(stage) {
    this._worldOverride = null;
    const denatured = stage === 2 || stage === 3;
    this._tempC = denatured ? TEMP_BOIL : TEMP_WARM;
    this._syncHostWorld(denatured ? 'denatured' : 'warm-fit');
    this._animDur = ANIM_DUR[stage] ?? 2.6;
    this._animT = 0;
    this.animateFor(Math.ceil(this._animDur * 1000) + 350);
  }

  applyWorldParams(params, worldId) {
    if (!params) return;
    if (params.tempC !== undefined) {
      this._tempC = Number(params.tempC);
      this._worldOverride = this._tempC >= 70 ? 'denatured' : 'warm-fit';
    } else if (worldId === 'denatured' || worldId === 'warm-fit') {
      this._worldOverride = worldId;
      this._tempC = worldId === 'denatured' ? TEMP_BOIL : TEMP_WARM;
    }
    this._animDur = this._effectiveDenatured() ? 2.8 : 2.6;
    this._animT = 0;
    this.animateFor(Math.ceil(this._animDur * 1000) + 350);
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      tempC: this._effectiveDenatured() ? TEMP_BOIL : TEMP_WARM,
    };
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      this._animT = 0;
      this.animateFor(Math.ceil(this._animDur * 1000) + 350);
      this.requestUiUpdate?.();
    }
  }

  update(d) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + d);
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  _displayTemp() {
    if (!this._effectiveDenatured()) return TEMP_WARM;
    const ramp = inOutSine(clamp01(this._animT / 1.35));
    return lerp(TEMP_WARM, TEMP_BOIL, ramp);
  }

  _unfoldFrac() {
    if (!this._effectiveDenatured()) return 0;
    return inOutSine(clamp01((this._animT - 0.5) / 1.15));
  }

  _breakFrac() {
    if (this._effectiveDenatured()) return 0;
    return inOutSine(clamp01((this._animT - 0.35) / 1.35));
  }

  testState() {
    const denat = this._effectiveDenatured();
    return {
      stage: this.stage,
      world: denat ? 'denatured' : 'warm-fit',
      tempC: Math.round(this._displayTemp()),
      unfolded: this._unfoldFrac() > 0.5,
      refolded: false,
      stainBroken: this._breakFrac() > 0.7,
      familyCount: FAMILY.length,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    drawBackdrop(ctx, c, 'lab', { t: 0 });
    this._drawMicroField(ctx, c);

    // Mandatory scale cue for molecules
    drawScaleBadge(ctx, 18, 28, 22, { label: 'Zoomed in' }, c);

    if (this.stage === 1 && !this._effectiveDenatured()) {
      this._drawFamilyStage(ctx, c, pal);
    } else if (this._effectiveDenatured()) {
      this._drawDenaturedStage(ctx, c, pal);
    } else {
      this._drawWarmCatalysisStage(ctx, c, pal);
    }
  }

  _drawMicroField(ctx, c) {
    // Quiet microscopic depth rings (static, zero CONTINUOUS loop)
    const rings = [
      { x: 112, y: 118, r: 62 },
      { x: 356, y: 88, r: 44 },
      { x: 468, y: 296, r: 58 },
      { x: 224, y: 318, r: 38 },
    ];
    ctx.save();
    ctx.strokeStyle = alpha(c.stroke, 0.14);
    ctx.lineWidth = 2;
    for (const rg of rings) {
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawWarmCatalysisStage(ctx, c, pal) {
    const t = this._animT;
    const workT = inOutSine(clamp01(t / 2.25));
    const resetT = inOutSine(clamp01((t - 1.55) / 0.85));
    const breakT = this._breakFrac();

    // Smooth cross-fade top status pill (no 1-frame pop)
    pill(ctx, c, 'Protein helper', 356, 28, {
      align: 'center',
      size: 25,
      bg: c.raised,
      ink: c.label,
      alpha: 1 - resetT,
    });
    if (resetT > 0.02) {
      pill(ctx, c, 'Intact \u00b7 reusable', 356, 28, {
        align: 'center',
        size: 25,
        bg: c.good,
        ink: inkOn(c, c.good),
        alpha: resetT,
      });
    }

    // Hero card framing enzyme + cloth swatch
    drawCard(ctx, c, 18, 56, 488, 318, 1, { accent: c.good });

    // Protease enzyme cleaving protein substrate and ending with pocket intact (no abrupt toggle)
    const enzX = lerp(146, 174, Math.sin(workT * Math.PI));
    drawCatalyticEnzyme(ctx, enzX, 198, 162, {
      kind: 'protease',
      workT,
      unfoldT: 0,
      showSubstrate: true,
      glow: resetT > 0.35 || (workT > 0.25 && workT < 0.85),
    }, c);

    // Cloth swatch with protein stain breaking into soluble fragments
    drawClothSwatch(ctx, 390, 198, 174, {
      height: 126,
      stainKind: 'protein',
      breakT,
    }, c);

    // Bottom crisp labels (>= 26 design px)
    pill(ctx, c, 'Protease', 152, 332, {
      align: 'center',
      size: 26,
      bg: pal.protease,
      ink: inkOn(c, pal.protease),
    });

    const stainClean = breakT > 0.72;
    pill(ctx, c, stainClean ? 'Rinses clean' : 'Protein stain', 390, 332, {
      align: 'center',
      size: 26,
      bg: stainClean ? c.good : c.raised,
      ink: stainClean ? inkOn(c, c.good) : c.label,
    });

    // Right thermometer card at 35 C
    this._drawThermometerCard(ctx, c, pal, TEMP_WARM, false);
  }

  _drawFamilyStage(ctx, c, pal) {
    pill(ctx, c, '3 shapes \u00b7 3 targets', 410, 28, {
      align: 'center',
      size: 25,
      bg: c.raised,
      ink: c.label,
    });

    const t = this._animT;
    const cardW = 204;
    const gap = 16;
    const startX = 18;

    for (let i = 0; i < FAMILY.length; i++) {
      const item = FAMILY[i];
      const cx = startX + i * (cardW + gap) + cardW / 2;
      const col = pal[item.colKey];
      const localU = inOutSine(clamp01((t - item.delay) / 1.3));
      const active = localU > 0.08 && localU < 0.96;

      drawCard(ctx, c, startX + i * (cardW + gap), 58, cardW, 318, 1, { accent: col });

      // Enzyme with distinct pocket cleaving its matching substrate
      drawCatalyticEnzyme(ctx, cx - 22, 178, 118, {
        kind: item.kind,
        workT: localU,
        unfoldT: 0,
        showSubstrate: true,
        glow: active,
      }, c);

      // Enzyme name pill (high contrast inkOn)
      pill(ctx, c, item.name, cx, 284, {
        align: 'center',
        size: 26,
        bg: col,
        ink: inkOn(c, col),
      });

      // Matching substrate target pill
      pill(ctx, c, item.target, cx, 338, {
        align: 'center',
        size: 25,
        bg: c.raised,
        ink: c.label,
      });
    }
  }

  _drawDenaturedStage(ctx, c, pal) {
    const t = this._animT;
    const tempC = this._displayTemp();
    const unfoldT = this._unfoldFrac();
    const denatured = unfoldT > 0.5;

    // Non-living protein molecule badge (serves both blk-l03-s02 b2 and blk-l03-d01 detour!)
    const badgeText = this.stage === 3 ? 'No cell \u00b7 no DNA' : 'Protein \u00b7 not alive';
    pill(ctx, c, badgeText, 356, 28, {
      align: 'center',
      size: 25,
      bg: c.raised,
      ink: c.label,
    });

    drawCard(ctx, c, 18, 56, 488, 318, 1, { accent: denatured ? c.bad : pal.warm });

    // Unfolding protease (pocket unravels permanently into ribbon)
    drawCatalyticEnzyme(ctx, 154, 198, 158, {
      kind: 'protease',
      workT: 0,
      unfoldT,
      showSubstrate: false,
      glow: false,
    }, c);

    // Cloth swatch with unbroken protein stain
    drawClothSwatch(ctx, 392, 198, 172, {
      height: 126,
      stainKind: 'protein',
      breakT: 0,
    }, c);

    // Bouncing protein fragment attempting to fit after unfolding (t: 1.55 -> 2.75 s)
    if (t > 1.45) {
      const bU = clamp01((t - 1.45) / 1.2);
      const approach = bU < 0.45 ? inOutSine(bU / 0.45) : 1 - inOutSine((bU - 0.45) / 0.55);
      const bx = lerp(322, 232, approach);
      const by = 186 - Math.sin(bU * Math.PI) * 26;
      cushionDisc(ctx, bx, by, 14, pal.stainProtein, { lw: 2.2 });
      cushionDisc(ctx, bx + 15, by + 6, 12, pal.stainProtein, { lw: 2.2 });
    }

    // Crisp bottom pills (>= 25-26 design px)
    pill(ctx, c, denatured ? 'Unfolded \u00b7 no fit' : 'Heating up', 156, 332, {
      align: 'center',
      size: 25,
      bg: denatured ? c.bad : pal.warm,
      ink: inkOn(c, denatured ? c.bad : pal.warm),
    });

    pill(ctx, c, 'Stain stays', 392, 332, {
      align: 'center',
      size: 26,
      bg: c.raised,
      ink: c.label,
    });

    // Right thermometer card rising to 95 C
    this._drawThermometerCard(ctx, c, pal, tempC, true);
  }

  _drawThermometerCard(ctx, c, pal, tempC, isHot) {
    const card = { x: 520, y: 56, w: 144, h: 318 };
    const hotFrac = clamp01((tempC - TEMP_WARM) / (TEMP_BOIL - TEMP_WARM));
    const accentCol = mix(c.good, c.bad, hotFrac);
    drawCard(ctx, c, card.x, card.y, card.w, card.h, 1, { accent: accentCol });

    ctx.font = font(c, 700, 26, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isHot ? 'Boiling' : 'Warm', card.x + card.w / 2, card.y + 30);

    // Thermometer tube
    const tubeX = card.x + 68;
    const tubeY = card.y + 60;
    const tubeW = 32;
    const tubeH = 152;
    const bulbR = 22;

    cushionBody(ctx, tubeX, tubeY, tubeW, tubeH + 8, 16, c.track, { lw: 2.4, hi: false });

    const fillFrac = clamp01((tempC - SCALE_LO) / (SCALE_HI - SCALE_LO));
    const fillH = Math.max(14, (tubeH - 12) * fillFrac);
    const fillY = tubeY + tubeH - fillH;
    const mercCol = mix(c.good, c.bad, hotFrac);

    ctx.save();
    rr(ctx, tubeX + 4, tubeY + 4, tubeW - 8, tubeH + 2, 12);
    ctx.clip();
    ctx.fillStyle = mercCol;
    ctx.fillRect(tubeX + 4, fillY, tubeW - 8, fillH + 10);
    ctx.fillStyle = alpha(lighten(mercCol, 0.45), 0.65);
    ctx.fillRect(tubeX + 7, fillY + 4, 6, Math.max(4, fillH - 6));
    ctx.restore();

    cushionDisc(ctx, tubeX + tubeW / 2, tubeY + tubeH + 8, bulbR, mercCol, {
      lw: 2.4,
      rimCol: darken(mercCol, 0.4),
    });

    // Reference ticks (35° and 95°) on left of tube
    const drawTick = (deg) => {
      const frac = clamp01((deg - SCALE_LO) / (SCALE_HI - SCALE_LO));
      const ty = tubeY + tubeH - (tubeH - 12) * frac;
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(tubeX - 8, ty);
      ctx.lineTo(tubeX + 2, ty);
      ctx.stroke();

      ctx.font = font(c, 700, 24, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${deg}\u00b0`, tubeX - 11, ty);
    };
    drawTick(95);
    drawTick(35);

    // Big temperature readout at bottom of card
    ctx.font = font(c, 800, 32, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(tempC)} \u00b0C`, card.x + card.w / 2, card.y + card.h - 26);
  }
}
