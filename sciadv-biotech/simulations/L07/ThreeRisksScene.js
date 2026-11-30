// ThreeRisksScene.js - L07 blk-l07-s03 (3-beat POE explain + WORLDS: unmanaged / biosafety-on)
// Canvas SimScene (680x420): 3 live biosafety panels — Resistance (refuge strip), Gene flow (border band),
// and Non-target organisms (border band protects butterfly caterpillar; bees ALWAYS shown safe; Bt NOT sprayed — Q-63b).
// CONTINUOUS = false; CONTROLS_IN_SIGHT = true; theme tokens ONLY; >= 25 design px text everywhere.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, alpha, lighten, darken, inkOn, pill, drawBackdrop, drawCard,
  clamp01, lerp, inOutSine, rr, font, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc, cushionPath,
  drawCottonPlant, drawCaterpillar,
} from '../shared/index.js';

const W = 680;
const H = 340;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

// Deterministic pollen grain paths for Panel 2 (Gene flow) and Panel 3 (Non-target)
const PANEL_POLLEN = (() => {
  const rng = mulberry32(73);
  const out = [];
  for (let i = 0; i < 8; i++) {
    out.push({
      sy: 0.34 + rng() * 0.24,
      ty: 0.38 + rng() * 0.34,
      lift: 18 + rng() * 16,
      delay: (i / 8) * 0.45,
      r: 3.6 + rng() * 1.4,
    });
  }
  return out;
})();

export class ThreeRisksScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'field';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = {
    3: BEAT_STEP_MAP,
    [Number.MAX_SAFE_INTEGER]: BEAT_STEP_MAP,
  };
  static ARIA_LABEL = 'Three biosafety panels for GM crops: Resistance slowed by an ordinary cotton refuge strip, Gene flow slowed by a border band of plants catching pollen, and Non-target butterfly caterpillars protected by the border band while bees stay safe. Bt crops are never sprayed.';
  static CONTROLS = [
    {
      type: 'segmented',
      id: 'borderBand',
      label: 'Border',
      options: [
        { value: 'off', label: 'Off' },
        { value: 'on', label: 'On' },
      ],
      value: 'off',
    },
    {
      type: 'segmented',
      id: 'refugeStrip',
      label: 'Refuge',
      options: [
        { value: 'off', label: 'Off' },
        { value: 'on', label: 'On' },
      ],
      value: 'off',
    },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];
  static WORLDS = {
    unmanaged: {
      label: { en: 'Unmanaged' },
      params: { border: 0, refuge: 0 },
    },
    'biosafety-on': {
      label: { en: 'Biosafety on' },
      params: { border: 1, refuge: 1 },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._border = 0;
    this._refuge = 0;
    this._fromBorder = 0;
    this._fromRefuge = 0;
    this._dispBorder = 0;
    this._dispRefuge = 0;
    this._animT = 0;
    this._animDur = 2.0;
    this._worldOverride = false;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'resistance-panel': [14, 46, 212, 212],
      'refuge-strip': [124, 90, 94, 128],
      'gene-flow-panel': [234, 46, 212, 212],
      'nontarget-panel': [454, 46, 212, 212],
      'border-band': [296, 90, 316, 128],
      'field-levers': [14, 266, 322, 66],
      'biosafety-gauges': [344, 266, 322, 66],
    };
  }

  _riskValues(borderFrac, refugeFrac) {
    const resistance = Math.round(lerp(88, 22, clamp01(refugeFrac)));
    const geneFlow = Math.round(lerp(85, 15, clamp01(borderFrac)));
    const nontarget = Math.round(lerp(80, 15, clamp01(borderFrac)));
    const overall = Math.round((resistance + geneFlow + nontarget) / 3);
    return { resistance, geneFlow, nontarget, overall };
  }

  _syncHostWorld(worldId) {
    if (this.currentWorld?.() !== worldId) {
      const params = ThreeRisksScene.WORLDS[worldId]?.params;
      this.worldChanged?.(worldId, params);
    }
  }

  enter(stage) {
    this._worldOverride = false;
    this._animT = 0;
    if (stage === 0) {
      // B0: spotlight Resistance panel in unmanaged state (generations climb to 88%)
      this._fromBorder = 0;
      this._fromRefuge = 0;
      this._border = 0;
      this._refuge = 0;
      this._dispBorder = 0;
      this._dispRefuge = 0;
      this._animDur = 2.0;
      this._syncHostWorld('unmanaged');
    } else if (stage === 1) {
      // B1: spotlight Gene flow & Non-target as border band rises to catch pollen
      this._fromBorder = 0;
      this._fromRefuge = 0;
      this._border = 1;
      this._refuge = 0;
      this._dispBorder = 0;
      this._dispRefuge = 0;
      this._animDur = 2.2;
    } else {
      // B2: all 3 panels live, animated unmanaged -> biosafety-on drop across all 3 gauges
      this._fromBorder = 0;
      this._fromRefuge = 0;
      this._border = 1;
      this._refuge = 1;
      this._dispBorder = 0;
      this._dispRefuge = 0;
      this._animDur = 2.2;
      this._syncHostWorld('biosafety-on');
    }
    this.animateFor(this._animDur * 1000 + 350);
    this.requestUiUpdate?.();
  }

  applyWorldParams(params, worldId) {
    if (!params && !worldId) return;
    this._worldOverride = true;
    this._fromBorder = this._dispBorder;
    this._fromRefuge = this._dispRefuge;
    if (params && params.border !== undefined) {
      this._border = Number(params.border) ? 1 : 0;
    } else if (worldId === 'biosafety-on') {
      this._border = 1;
    } else if (worldId === 'unmanaged') {
      this._border = 0;
    }
    if (params && params.refuge !== undefined) {
      this._refuge = Number(params.refuge) ? 1 : 0;
    } else if (worldId === 'biosafety-on') {
      this._refuge = 1;
    } else if (worldId === 'unmanaged') {
      this._refuge = 0;
    }
    this._animT = 0;
    this._animDur = 1.8;
    this.animateFor(2150);
    this.requestUiUpdate?.();
  }

  worldValues() {
    const r = this._riskValues(this._border, this._refuge);
    return {
      ...super.worldValues(),
      border: this._border,
      refuge: this._refuge,
      resistanceRisk: r.resistance,
      geneFlowRisk: r.geneFlow,
      nontargetRisk: r.nontarget,
      overallRisk: r.overall,
    };
  }

  getControlValue(id) {
    if (id === 'borderBand') return this._border ? 'on' : 'off';
    if (id === 'refugeStrip') return this._refuge ? 'on' : 'off';
    return super.getControlValue(id);
  }

  onControlChange(id, val) {
    if (!this._guard(id)) return;
    if (id === 'borderBand') {
      this._worldOverride = true;
      this._fromBorder = this._dispBorder;
      this._fromRefuge = this._dispRefuge;
      this._border = val === 'on' ? 1 : 0;
      this._animT = 0;
      this._animDur = 1.6;
      if (this._border === 0 && this._refuge === 0) this._syncHostWorld('unmanaged');
      else if (this._border === 1 && this._refuge === 1) this._syncHostWorld('biosafety-on');
      this.animateFor(1950);
      this.requestUiUpdate?.();
    } else if (id === 'refugeStrip') {
      this._worldOverride = true;
      this._fromBorder = this._dispBorder;
      this._fromRefuge = this._dispRefuge;
      this._refuge = val === 'on' ? 1 : 0;
      this._animT = 0;
      this._animDur = 1.6;
      if (this._border === 0 && this._refuge === 0) this._syncHostWorld('unmanaged');
      else if (this._border === 1 && this._refuge === 1) this._syncHostWorld('biosafety-on');
      this.animateFor(1950);
      this.requestUiUpdate?.();
    } else if (id === 'replay') {
      this._fromBorder = this._border ? 0 : 0;
      this._fromRefuge = this._refuge ? 0 : 0;
      this._dispBorder = 0;
      this._dispRefuge = 0;
      this._animT = 0;
      this._animDur = 2.0;
      this.animateFor(2350);
    }
  }

  update(dt) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + dt);
      const ease = inOutSine(clamp01(this._animT / Math.max(0.01, this._animDur)));
      this._dispBorder = lerp(this._fromBorder, this._border, ease);
      this._dispRefuge = lerp(this._fromRefuge, this._refuge, ease);
    } else {
      this._dispBorder = this._border;
      this._dispRefuge = this._refuge;
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  testState() {
    const r = this._riskValues(this._border, this._refuge);
    return {
      stage: this.stage,
      border: this._border,
      refuge: this._refuge,
      resistanceRisk: r.resistance,
      geneFlowRisk: r.geneFlow,
      nontargetRisk: r.nontarget,
      overallRisk: r.overall,
      btSprayed: false,
      beesSafe: true,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    const ease = inOutSine(u);
    const bVal = this._dispBorder;
    const rVal = this._dispRefuge;
    const risks = this._riskValues(bVal, rVal);

    drawBackdrop(ctx, c, 'field', { t: 0 });

    // Top bar: world mode pill + Q-63b "Bt: no spray" cue
    const modeLabel = (this._border && this._refuge)
      ? 'Biosafety on'
      : (!this._border && !this._refuge ? 'Unmanaged' : 'Mixed controls');
    const modeBg = (this._border && this._refuge) ? c.good : (!this._border && !this._refuge ? c.bad : c.gold);
    pill(ctx, c, modeLabel, 14, 22, {
      align: 'left',
      size: 25,
      bg: modeBg,
      ink: inkOn(c, modeBg),
      padX: 14,
      padY: 5,
    });

    pill(ctx, c, 'Bt: no spray', W - 14, 22, {
      align: 'right',
      size: 25,
      bg: c.bgSurface,
      ink: c.label,
      rim: c.stroke,
      padX: 14,
      padY: 5,
    });

    // Spotlight alphas by beat (if world toggled by user, light all 3 equally)
    const allLit = this._worldOverride || this.stage === 2;
    const alphaRes = allLit || this.stage === 0 ? 1 : 0.46;
    const alphaPol = allLit || this.stage === 1 ? 1 : 0.46;

    this._drawResistancePanel(ctx, c, pal, 14, 46, 212, 212, rVal, risks.resistance, u, ease, alphaRes, !allLit && this.stage === 0);
    this._drawGeneFlowPanel(ctx, c, pal, 234, 46, 212, 212, bVal, risks.geneFlow, u, ease, alphaPol, !allLit && this.stage === 1);
    this._drawNonTargetPanel(ctx, c, pal, 454, 46, 212, 212, bVal, risks.nontarget, u, ease, alphaPol, !allLit && this.stage === 1);

    // Bottom bar: field-levers status + combined biosafety-gauges card
    this._drawBottomBar(ctx, c, risks);
  }

  _drawPanelShell(ctx, c, x, y, w, h, title, titleBg, spotAlpha, accentRim) {
    ctx.save();
    ctx.globalAlpha = spotAlpha;
    drawCard(ctx, c, x, y, w, h, {
      r: 14,
      rim: accentRim ? c.s1 : c.stroke,
    });
    if (accentRim) {
      rr(ctx, x, y, w, h, 14);
      ctx.strokeStyle = c.s1;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    pill(ctx, c, title, x + w / 2, y + 21, {
      align: 'center',
      size: 25,
      bg: titleBg,
      ink: inkOn(c, titleBg),
      padX: 12,
      padY: 3,
    });
  }

  _drawPanelGauge(ctx, c, x, y, w, pct) {
    const col = pct >= 60 ? c.bad : (pct >= 35 ? c.gold : c.good);
    const barX = x + 12;
    const barY = y;
    const barW = w - 92;
    const barH = 18;

    rr(ctx, barX, barY, barW, barH, 9);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const fw = Math.max(12, (barW - 4) * (pct / 100));
    cushionBody(ctx, barX + 2, barY + 2, fw, barH - 4, 7, col, {
      shade: 0.16,
      rimCol: darken(col, 0.36),
      lw: 1.4,
    });

    ctx.font = font(c, 800, 25, true);
    ctx.fillStyle = col;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${pct}%`, x + w - 10, barY + barH / 2 + 1);
  }

  _drawResistancePanel(ctx, c, pal, x, y, w, h, refugeFrac, riskPct, u, ease, spotAlpha, accentRim) {
    this._drawPanelShell(ctx, c, x, y, w, h, 'Resistance', c.s6, spotAlpha, accentRim);

    const sx = x + 10;
    const sy = y + 44;
    const sw = w - 20;
    const sh = 128;

    // Field strip background
    rr(ctx, sx, sy, sw, sh, 10);
    ctx.fillStyle = pal.day ? mix(c.s8, c.bgSurface, 0.68) : mix(c.s8, c.bgDeep, 0.75);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Left: Bt cotton plant
    drawCottonPlant(ctx, sx + 48, sy + 86, 72, { damaged: false, btGlow: true, bolls: 2 }, c);

    // Right: Refuge strip (ordinary cotton patch grows in when refugeFrac > 0)
    const refX = sx + 104;
    const refW = 80;
    rr(ctx, refX, sy + 6, refW, 80, 8);
    ctx.fillStyle = alpha(pal.leaf, 0.1 + 0.22 * refugeFrac);
    ctx.fill();
    ctx.setLineDash(refugeFrac > 0.4 ? [] : [5, 4]);
    ctx.strokeStyle = refugeFrac > 0.4 ? c.good : c.labelMuted;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    if (refugeFrac > 0.12) {
      ctx.save();
      ctx.globalAlpha = spotAlpha * clamp01(refugeFrac);
      drawCottonPlant(ctx, refX + refW / 2, sy + 82, 60 * (0.65 + 0.35 * refugeFrac), {
        damaged: false,
        btGlow: false,
        bolls: 2,
      }, c);
      ctx.restore();
    }

    // Animated next-generation population dots at bottom of strip (10 dots: resistant ringed vs sensitive)
    // On B0 (refuge=0), resistant count smoothly climbs from 2 -> 9 over ease; with refuge=1, stays low at 2!
    const targetResDots = Math.round(lerp(9, 2, refugeFrac));
    const animResDots = this._refuge === 0 && this._fromRefuge === 0
      ? Math.round(lerp(2, targetResDots, ease))
      : targetResDots;

    // Small cast caterpillar sitting on Bt leaf
    drawCaterpillar(ctx, sx + 46, sy + 56, 40, { crawlT: ease * 1.6, sickT: 0, facing: 1 }, c);

    // 10 pest population beads in two neat rows inside bottom of strip
    for (let i = 0; i < 10; i++) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      const dx = sx + 28 + col * 34;
      const dy = sy + 98 + row * 18;
      const isRes = i < animResDots;
      const fillCol = isRes ? c.bad : c.good;
      cushionDisc(ctx, dx, dy, 6.4, fillCol, {
        shade: 0.16,
        rimCol: darken(fillCol, 0.42),
        lw: 1.6,
      });
      if (isRes) {
        ctx.beginPath();
        ctx.arc(dx, dy, 9.2, 0, TAU);
        ctx.strokeStyle = c.gold;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    this._drawPanelGauge(ctx, c, x, y + h - 30, w, riskPct);
    ctx.restore();
  }

  _drawBorderBand(ctx, c, pal, bx, sy, sh, borderFrac) {
    // Dashed guide when border is Off; lush dense plant barrier when On
    const bw = 28;
    const bh = sh - 16;
    const topY = sy + 8;

    rr(ctx, bx - bw / 2, topY, bw, bh, 8);
    ctx.fillStyle = alpha(pal.leaf, 0.08 + 0.36 * borderFrac);
    ctx.fill();
    ctx.setLineDash(borderFrac > 0.35 ? [] : [5, 4]);
    ctx.strokeStyle = borderFrac > 0.35 ? c.good : c.labelMuted;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);

    if (borderFrac > 0.08) {
      const hGrow = (bh - 12) * clamp01(borderFrac);
      const baseY = topY + bh - 6;
      const fillTop = baseY - hGrow;
      cushionBody(ctx, bx - bw / 2 + 3, fillTop, bw - 6, Math.max(8, hGrow), 7, pal.leaf, {
        shade: 0.18,
        rimCol: darken(pal.leaf, 0.42),
        lw: 1.8,
      });
      // Leaf tuft tops
      for (let i = 0; i < 3; i++) {
        const ty = fillTop + 8 + i * (hGrow * 0.28);
        if (ty < baseY - 6) {
          cushionDisc(ctx, bx + (i % 2 === 0 ? -4 : 4), ty, 6.2, lighten(pal.leaf, 0.15), {
            shade: 0.14,
            rimCol: darken(pal.leaf, 0.38),
            lw: 1.4,
          });
        }
      }
    }
  }

  _drawPollenAcross(ctx, c, sx, sy, sw, sh, borderFrac, u) {
    const midX = sx + sw * 0.52;
    for (const p of PANEL_POLLEN) {
      const localU = clamp01((u - p.delay) / 0.55);
      if (localU <= 0.01) continue;
      const t = inOutSine(localU);
      const startX = sx + 48;
      // When border band is active, pollen grains stop at the border band instead of reaching right side!
      const stopX = borderFrac > 0.45 ? midX - 10 : sx + sw - 34;
      const px = lerp(startX, stopX, t);
      const py = lerp(sy + sh * p.sy, sy + sh * p.ty, t) - Math.sin(t * Math.PI) * p.lift * (borderFrac > 0.45 ? 0.55 : 1);
      cushionDisc(ctx, px, py, p.r, c.gold, {
        shade: 0.12,
        rimCol: darken(c.gold, 0.45),
        lw: 1.4,
      });
    }
  }

  _drawGeneFlowPanel(ctx, c, pal, x, y, w, h, borderFrac, riskPct, u, ease, spotAlpha, accentRim) {
    this._drawPanelShell(ctx, c, x, y, w, h, 'Gene flow', c.s8, spotAlpha, accentRim);

    const sx = x + 10;
    const sy = y + 44;
    const sw = w - 20;
    const sh = 128;

    rr(ctx, sx, sy, sw, sh, 10);
    ctx.fillStyle = pal.day ? mix(c.s3, c.bgSurface, 0.78) : mix(c.s3, c.bgDeep, 0.8);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Left: GM crop plant
    drawCottonPlant(ctx, sx + 44, sy + 116, 76, { damaged: false, btGlow: false, bolls: 2 }, c);

    // Centre: Border band catching pollen
    this._drawBorderBand(ctx, c, pal, sx + sw * 0.52, sy, sh, borderFrac);

    // Right: Wild relative plant (lights up with gene ring only if pollen crosses!)
    const wx = sx + sw - 34;
    const wy = sy + 114;
    const hitT = (1 - borderFrac) * clamp01((u - 0.35) / 0.55);
    const wildCol = mix(pal.leaf, c.s6, hitT * 0.65);

    ctx.strokeStyle = darken(wildCol, 0.38);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx, wy - 52);
    ctx.stroke();

    for (const dir of [-1, 1]) {
      const fn = () => {
        ctx.beginPath();
        ctx.moveTo(wx, wy - 24);
        ctx.quadraticCurveTo(wx + dir * 18, wy - 38, wx + dir * 24, wy - 26);
        ctx.quadraticCurveTo(wx + dir * 14, wy - 14, wx, wy - 18);
        ctx.closePath();
      };
      cushionPath(ctx, fn, { x: dir > 0 ? wx : wx - 24, y: wy - 40, w: 24, h: 28 }, wildCol, { lw: 1.6 });
    }
    cushionDisc(ctx, wx, wy - 56, 9, hitT > 0.35 ? c.gold : mix(c.bgSurface, c.s2, 0.35), {
      shade: 0.14,
      rimCol: darken(c.gold, 0.42),
      lw: 1.8,
    });
    if (hitT > 0.35) {
      ctx.beginPath();
      ctx.arc(wx, wy - 56, 14, 0, TAU);
      ctx.strokeStyle = c.bad;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }

    // Animated pollen drifting left -> right (stopped by border band when On!)
    this._drawPollenAcross(ctx, c, sx, sy, sw, sh, borderFrac, u);

    this._drawPanelGauge(ctx, c, x, y + h - 30, w, riskPct);
    ctx.restore();
  }

  _drawNonTargetPanel(ctx, c, pal, x, y, w, h, borderFrac, riskPct, u, ease, spotAlpha, accentRim) {
    this._drawPanelShell(ctx, c, x, y, w, h, 'Non-target', c.s5, spotAlpha, accentRim);

    const sx = x + 10;
    const sy = y + 44;
    const sw = w - 20;
    const sh = 128;

    rr(ctx, sx, sy, sw, sh, 10);
    ctx.fillStyle = pal.day ? mix(c.water, c.bgSurface, 0.84) : mix(c.water, c.bgDeep, 0.82);
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Left: Bt cotton plant (NOT sprayed — built-in trait, pollen source)
    drawCottonPlant(ctx, sx + 42, sy + 116, 76, { damaged: false, btGlow: true, bolls: 2 }, c);

    // Centre: Border band catching Bt pollen
    this._drawBorderBand(ctx, c, pal, sx + sw * 0.52, sy, sh, borderFrac);

    // Top-right: Healthy flying bee ALWAYS safe (Q-63b: NEVER show Bt hurting bees!)
    const beeX = sx + sw - 34;
    const beeY = sy + 24 + Math.sin(ease * TAU) * 3;
    this._drawSafeBee(ctx, c, beeX, beeY);

    // Bottom-right: Wild host leaf + butterfly caterpillar (harmed by dusted pollen if border Off; safe if border On!)
    const hx = sx + sw - 36;
    const hy = sy + 102;
    const dustT = (1 - borderFrac) * clamp01((u - 0.35) / 0.55);

    // Broad wild host leaf
    const leafFn = () => {
      ctx.beginPath();
      ctx.ellipse(hx, hy, 26, 14, -0.2, 0, TAU);
    };
    cushionPath(ctx, leafFn, { x: hx - 26, y: hy - 14, w: 52, h: 28 }, pal.leaf, { lw: 1.8 });

    // Dusting grains on leaf when border is off
    if (dustT > 0.25) {
      for (const [dx, dy] of [[-12, -4], [8, 4], [14, -5]]) {
        cushionDisc(ctx, hx + dx, hy + dy, 3.2, c.gold, { shade: 0.1, rimCol: darken(c.gold, 0.4), lw: 1 });
      }
    }

    // Butterfly caterpillar on host leaf (sickT rises only when pollen dusts leaf!)
    drawCaterpillar(ctx, hx, hy - 9, 44, {
      crawlT: ease * 1.5,
      sickT: dustT * 0.85,
      facing: -1,
      angle: 0,
    }, c);

    // Animated pollen drifting left -> right (stopped by border band when On!)
    this._drawPollenAcross(ctx, c, sx, sy, sw, sh, borderFrac, u);

    this._drawPanelGauge(ctx, c, x, y + h - 30, w, riskPct);
    ctx.restore();
  }

  _drawSafeBee(ctx, c, x, y) {
    ctx.save();
    ctx.translate(x, y);
    // Soft green safe halo around bee
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, TAU);
    ctx.fillStyle = alpha(c.good, 0.22);
    ctx.fill();
    ctx.strokeStyle = c.good;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Wings
    ctx.fillStyle = alpha(c.bgSurface, 0.9);
    ctx.beginPath();
    ctx.ellipse(-3, -8, 6, 4, -0.4, 0, TAU);
    ctx.ellipse(4, -8, 6, 4, 0.4, 0, TAU);
    ctx.fill();

    // Striped bee body (tokens only)
    cushionBody(ctx, -11, -5, 22, 12, 6, c.gold, {
      shade: 0.14,
      rimCol: darken(c.gold, 0.5),
      lw: 1.6,
    });
    ctx.strokeStyle = darken(c.waste, 0.65);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-3, -4);
    ctx.lineTo(-3, 6);
    ctx.moveTo(4, -4);
    ctx.lineTo(4, 6);
    ctx.stroke();

    // Tiny green check tick at bottom-right of safe halo
    ctx.beginPath();
    ctx.arc(14, 12, 7.5, 0, TAU);
    ctx.fillStyle = c.good;
    ctx.fill();
    ctx.strokeStyle = inkOn(c, c.good);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(10.8, 12.2);
    ctx.lineTo(13.2, 14.6);
    ctx.lineTo(17.4, 9.8);
    ctx.stroke();
    ctx.restore();
  }

  _drawBottomBar(ctx, c, risks) {
    // Left card (focus.field-levers): active Border & Refuge summary pills
    drawCard(ctx, c, 14, 266, 322, 66, { r: 14 });
    const bBg = this._border ? c.good : c.raised;
    const rBg = this._refuge ? c.good : c.raised;
    pill(ctx, c, `Border: ${this._border ? 'On' : 'Off'}`, 94, 299, {
      align: 'center',
      size: 25,
      bg: bBg,
      ink: this._border ? inkOn(c, bBg) : c.label,
      rim: this._border ? darken(bBg, 0.3) : c.stroke,
      padX: 12,
      padY: 6,
    });
    pill(ctx, c, `Refuge: ${this._refuge ? 'On' : 'Off'}`, 254, 299, {
      align: 'center',
      size: 25,
      bg: rBg,
      ink: this._refuge ? inkOn(c, rBg) : c.label,
      rim: this._refuge ? darken(rBg, 0.3) : c.stroke,
      padX: 12,
      padY: 6,
    });

    // Right card (focus.biosafety-gauges): overall biosafety risk meter
    drawCard(ctx, c, 344, 266, 322, 66, { r: 14 });
    const overallCol = risks.overall >= 60 ? c.bad : (risks.overall >= 35 ? c.gold : c.good);
    const word = risks.overall >= 60 ? 'High' : (risks.overall >= 35 ? 'Mid' : 'Low');

    ctx.font = font(c, 700, 25);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Biosafety risk', 360, 285);

    ctx.font = font(c, 800, 25, true);
    ctx.fillStyle = overallCol;
    ctx.textAlign = 'right';
    ctx.fillText(`${word} ${risks.overall}%`, 650, 285);

    const bx = 360;
    const by = 304;
    const bw = 290;
    const bh = 18;
    rr(ctx, bx, by, bw, bh, 9);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const fw = Math.max(14, (bw - 4) * (risks.overall / 100));
    cushionBody(ctx, bx + 2, by + 2, fw, bh - 4, 7, overallCol, {
      shade: 0.16,
      rimCol: darken(overallCol, 0.38),
      lw: 1.5,
    });
  }
}
