// RecombinantFlowScene.js - Dual-mode SEEKABLE recombinant insulin flow:
// - 3-beat prose mount (blk-l05-s03):
//   B0: Cut human gene + cut plasmid with same restriction enzyme -> matching sticky ends (Step 5 hidden).
//   B1: Gene slides cleanly INSIDE plasmid ring gap + DNA ligase seals continuous recombinant DNA circle.
//   B2: Transformation into E. coli (with zoomed-in scale badge) -> colony division -> collected & purified vial.
// - 5-step SEEKABLE Teach Quill mount (q-l05-e01, hostRole === 'setup', cardBeat 0..4):
//   0: Cut human gene | 1: Open plasmid with same enzyme | 2: DNA ligase seals recombinant ring |
//   3: Transform into E. coli | 4: Grow colony & collect/purify insulin vial.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, alpha, mix, darken, lighten, inkOn, pill, drawBackdrop, drawFloor, drawCard, drawShadow,
  clamp01, lerp, inOutSine, outBack, rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  bioPalette, cushionBody, cushionDisc,
  drawDnaStrand, drawPlasmidRing, drawRestrictionEnzyme, drawLigase,
  drawBacterium, drawMicrobeDivision, drawScaleBadge, drawProcessArrow,
} from '../shared/index.js';

const H = 440;
const FLOOR_Y = 398;

const BEAT_3 = [
  [{ idx: 0, dwellMs: null }], // B0: Cut gene & open plasmid with same restriction enzyme
  [{ idx: 1, dwellMs: null }], // B1: DNA ligase seals gene inside plasmid into recombinant DNA
  [{ idx: 2, dwellMs: null }], // B2: Transformation into E. coli -> colony -> purified vial
];

const BEAT_5 = [
  [{ idx: 0, dwellMs: null }], // Step 1: Cut human insulin gene
  [{ idx: 1, dwellMs: null }], // Step 2: Open plasmid with same enzyme
  [{ idx: 2, dwellMs: null }], // Step 3: DNA ligase seals recombinant ring
  [{ idx: 3, dwellMs: null }], // Step 4: Transformation into E. coli
  [{ idx: 4, dwellMs: null }], // Step 5: Colony division & purified insulin vial
];

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export class RecombinantFlowScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static SEEKABLE = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_3;
  static BEAT_MAPS = {
    3: BEAT_3,
    5: BEAT_5,
    1: BEAT_5,
    [Number.MAX_SAFE_INTEGER]: BEAT_5,
  };
  static ARIA_LABEL = 'Step-by-step recombinant insulin pathway: one restriction enzyme cuts the human insulin gene and opens a bacterial plasmid, DNA ligase seals the gene inside the plasmid ring, the recombinant plasmid enters E. coli, dividing bacteria form a colony, and human insulin is collected and purified into vials.';

  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._prog = 0;
    this._animElapsed = 0;
    this._animDur = 0;
    this._fiveStepMode = false;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'gene':        [20, 140, 298, 250],
      'plasmid':     [362, 140, 298, 250],
      'cutter':      [112, 74, 456, 114],
      'stickyEnds':  [226, 224, 228, 128],
      'ligase':      [404, 102, 246, 132],
      'recombinant': [188, 118, 304, 292],
      'ecoli':       [18, 212, 200, 198],
      'colony':      [230, 82, 226, 328],
      'vial':        [468, 82, 194, 328],
    };
  }

  _isFiveStep() {
    return this.hostRole === 'setup' || this.beatCount === 5 || this._fiveStepMode || this.stage >= 3;
  }

  // SEEKABLE hook for q-l05-e01 cardBeat 0..4 (NEVER clamps setup to beat 0!)
  narrationSeek(beat) {
    const raw = Number.isFinite(Number(beat)) ? Math.trunc(Number(beat)) : 0;
    const fiveStep = this.hostRole === 'setup' || raw >= 3 || this._fiveStepMode;
    this._fiveStepMode = fiveStep;
    const b = Math.max(0, Math.min(fiveStep ? 4 : 2, raw));
    super.onBeatChange(b, fiveStep ? 5 : 3);
  }

  seek(beat, _ms) {
    this.narrationSeek(beat);
  }

  _startRun(durSec) {
    this._animDur = Math.max(0.01, durSec);
    this._animElapsed = 0;
    this._prog = 0;
    if (reducedMotion()) {
      this._animElapsed = this._animDur;
      this._prog = 1;
    } else {
      this.animateFor(this._animDur * 1000 + 300);
    }
  }

  enter(stage) {
    const five = this._isFiveStep();
    const dur = five ? 1.8 : stage === 2 ? 2.4 : 2.0;
    this._startRun(dur);
    this.requestUiUpdate?.();
  }

  update(dt) {
    if (this._animElapsed < this._animDur) {
      this._animElapsed = Math.min(this._animDur, this._animElapsed + dt);
      this._prog = clamp01(this._animElapsed / Math.max(0.01, this._animDur));
      if (this._animElapsed >= this._animDur) {
        this._prog = 1;
        this.requestUiUpdate?.();
      }
    }
  }

  busy() {
    return this._animElapsed < this._animDur;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      const dur = this._isFiveStep() ? 1.8 : this.stage === 2 ? 2.4 : 2.0;
      this._startRun(dur);
      this.requestUiUpdate?.();
    }
  }

  testState() {
    const five = this._isFiveStep();
    return {
      mode: five ? 'five-step' : 'three-beat',
      hostRole: this.hostRole ?? 'explain',
      stage: this.stage,
      progress: Number(this._prog.toFixed(2)),
      step5HiddenOnB0: this.stage === 0,
      geneInsideRing: true,
    };
  }

  // ---- Drawing ---------------------------------------------------------------

  draw(ctx, c) {
    const pal = bioPalette(c);
    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawFloor(ctx, c, FLOOR_Y);

    if (this._isFiveStep()) {
      this._drawFiveStep(ctx, c, pal, this.stage);
    } else if (this.stage === 0) {
      this._drawBeat0CutBoth(ctx, c, pal);
    } else if (this.stage === 1) {
      this._drawBeat1SealRing(ctx, c, pal, false);
    } else {
      this._drawBeat2TransformColonyVial(ctx, c, pal);
    }
  }

  _drawItalicPill(ctx, c, text, x, y, o = {}) {
    const size = o.size ?? 25;
    const bg = o.bg ?? c.accent;
    const ink = o.ink ?? inkOn(c, bg);
    const term = o.italicTerm ?? 'E. coli';
    const baseFont = font(c, 800, size);
    const italicFont = `italic ${baseFont}`;
    const idx = text.indexOf(term);
    const runs = idx >= 0
      ? [
          { t: text.slice(0, idx), f: baseFont },
          { t: term, f: italicFont },
          { t: text.slice(idx + term.length), f: baseFont },
        ].filter((r) => r.t.length > 0)
      : [{ t: text, f: italicFont }];

    ctx.save();
    let tw = 0;
    for (const run of runs) {
      ctx.font = run.f;
      run.w = ctx.measureText(run.t).width;
      tw += run.w;
    }
    const w = tw + 26;
    const h = size + 14;
    const x0 = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2;
    const y0 = y - h / 2;
    const cr = h / 2;
    rr(ctx, x0, y0 + 4, w, h, cr);
    ctx.fillStyle = darken(bg, 0.38);
    ctx.fill();
    rr(ctx, x0, y0, w, h, cr);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let rx = x0 + (w - tw) / 2;
    for (const run of runs) {
      ctx.font = run.f;
      ctx.fillText(run.t, rx, y + 1);
      rx += run.w;
    }
    ctx.restore();
  }

  _drawTopBar(ctx, c, title, bg, showZoomBadge = true) {
    if (title.includes('E. coli')) {
      this._drawItalicPill(ctx, c, title, 20, 30, {
        align: 'left', size: 25, bg, ink: inkOn(c, bg), italicTerm: 'E. coli',
      });
    } else {
      pill(ctx, c, title, 20, 30, {
        align: 'left', size: 25, bg, ink: inkOn(c, bg),
      });
    }
    if (showZoomBadge) {
      drawScaleBadge(ctx, W - 20, 30, 26, { label: 'zoomed in', align: 'right' }, c);
    }
  }

  _drawInsulinVial(ctx, x, y, w, h, fillT, c) {
    const capH = h * 0.16;
    const neckW = w * 0.54;
    const neckH = h * 0.12;
    const bodyY = y + capH + neckH;
    const bodyH = h - capH - neckH;
    const glassCol = mix(c.glass, c.bgSurface, 0.42);
    const rimCol = darken(c.water, 0.36);

    cushionBody(ctx, x + (w - neckW) / 2 - 3, y, neckW + 6, capH, 5, mix(c.waste, c.glass, 0.42), { lw: 2.2 });
    cushionBody(ctx, x + (w - neckW) / 2, y + capH - 1, neckW, neckH + 3, 4, glassCol, { lw: 2, rimCol });
    cushionBody(ctx, x, bodyY, w, bodyH, 12, glassCol, { lw: 2.5, shade: 0.1, rimCol });

    const f = clamp01(fillT);
    if (f > 0.02) {
      const pad = 5;
      const maxLh = bodyH - pad * 2 - 4;
      const lh = Math.max(8, maxLh * f);
      const ly = bodyY + bodyH - pad - lh;
      cushionBody(ctx, x + pad, ly, w - pad * 2, lh, 8, c.s7, { lw: 1.8, shade: 0.16 });
    }
    // Glass sheen
    ctx.fillStyle = alpha(lighten(c.glass, 0.72), 0.75);
    rr(ctx, x + 8, bodyY + 8, Math.max(4, w * 0.13), bodyH - 18, 3);
    ctx.fill();
  }

  // ---- 3-Beat Prose Mode (blk-l05-s03) ---------------------------------------

  _drawBeat0CutBoth(ctx, c, pal) {
    const cutT = inOutSine(clamp01(this._prog / 0.85));
    this._drawTopBar(ctx, c, 'Same enzyme cuts both', pal.restriction, true);

    // Left panel: Human DNA strip + excised insulin gene
    const leftCard = { x: 20, y: 66, w: 300, h: 350 };
    drawShadow(ctx, c, leftCard.x + leftCard.w / 2, FLOOR_Y + 6, 134, 8, 0.65);
    drawCard(ctx, c, leftCard.x, leftCard.y, leftCard.w, leftCard.h, 1, { r: 16 });

    drawDnaStrand(ctx, 170, 244, 196, {
      height: 56,
      mode: 'ladder',
      pairs: 10,
      geneRange: [0.3, 0.7],
      excise: true,
      cutT,
      glow: cutT > 0.6,
    }, c);

    // Restriction enzyme clamping above human gene cut
    const clampLift = (1 - cutT) * 18;
    drawRestrictionEnzyme(ctx, 170, 146 - clampLift, 78, {
      cutT,
      angle: Math.PI / 2,
      glow: cutT > 0.2 && cutT < 0.85,
    }, c);

    pill(ctx, c, 'Insulin gene', 170, 380, {
      align: 'center', size: 25, bg: pal.gene, ink: inkOn(c, pal.gene),
    });

    // Right panel: Bacterial plasmid opened by the SAME restriction enzyme
    const rightCard = { x: 360, y: 66, w: 300, h: 350 };
    drawShadow(ctx, c, rightCard.x + rightCard.w / 2, FLOOR_Y + 6, 134, 8, 0.65);
    drawCard(ctx, c, rightCard.x, rightCard.y, rightCard.w, rightCard.h, 1, { r: 16 });

    drawPlasmidRing(ctx, 510, 266, 168, {
      cutT,
      insertT: 0,
      sealT: 0,
      glow: cutT > 0.5,
    }, c);

    // Identical restriction enzyme clamping the plasmid's top gap
    drawRestrictionEnzyme(ctx, 510, 146 - clampLift, 78, {
      cutT,
      angle: Math.PI / 2,
      glow: cutT > 0.2 && cutT < 0.85,
    }, c);

    pill(ctx, c, 'Plasmid', 510, 380, {
      align: 'center', size: 25, bg: pal.plasmid, ink: inkOn(c, pal.plasmid),
    });

    // Center bridge: Same enzyme tag + Matching sticky ends callout
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = darken(pal.restriction, 0.2);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(212, 118);
    ctx.lineTo(468, 118);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    pill(ctx, c, 'Same enzyme', W / 2, 100, {
      align: 'center', size: 25, bg: pal.restriction, ink: inkOn(c, pal.restriction),
    });

    if (cutT > 0.35) {
      const sAlpha = clamp01((cutT - 0.35) / 0.4);
      ctx.save();
      ctx.globalAlpha = sAlpha;
      pill(ctx, c, 'Sticky ends', W / 2, 316, {
        align: 'center', size: 25, bg: c.s8, ink: inkOn(c, c.s8),
      });
      ctx.restore();
    }
  }

  _drawBeat1SealRing(ctx, c, pal, isStep3) {
    const insertT = inOutSine(clamp01(this._prog / 0.48));
    const sealT = inOutSine(clamp01((this._prog - 0.46) / 0.5));
    const headerTitle = isStep3 ? 'Step 3 of 5: Seal ring' : 'DNA ligase seals one ring';
    this._drawTopBar(ctx, c, headerTitle, pal.ligase, true);

    const card = { x: 24, y: 66, w: 632, h: 350 };
    drawShadow(ctx, c, card.x + card.w / 2, FLOOR_Y + 6, 286, 9, 0.65);
    drawCard(ctx, c, card.x, card.y, card.w, card.h, 1, { r: 18 });

    // Hero plasmid ring: donor gene glides down INTO the top circular gap (NEVER crossing middle!)
    const ring = drawPlasmidRing(ctx, 316, 250, 212, {
      cutT: 1,
      insertT,
      sealT,
      match: true,
      glow: sealT > 0.72,
    }, c);

    // DNA ligase clasps moving in smoothly onto the splice seam during sealT
    const ligApproach = inOutSine(clamp01((this._prog - 0.36) / 0.34));
    const ligX = lerp(522, ring.rightLip.x + 28, ligApproach);
    const ligY = lerp(146, ring.rightLip.y - 6, ligApproach);
    drawLigase(ctx, ligX, ligY, 86, {
      sealT,
      angle: Math.PI * 0.85,
      glow: sealT > 0.15 && sealT < 0.92,
    }, c);

    pill(ctx, c, 'DNA ligase', 540, 152, {
      align: 'center', size: 25, bg: pal.ligase, ink: inkOn(c, pal.ligase),
    });

    const ringLabel = sealT > 0.75 ? 'Recombinant DNA' : 'Gene joins ring';
    const ringBg = sealT > 0.75 ? pal.gene : pal.plasmid;
    pill(ctx, c, ringLabel, 316, 386, {
      align: 'center', size: 26, bg: ringBg, ink: inkOn(c, ringBg),
    });
  }

  _drawBeat2TransformColonyVial(ctx, c, pal) {
    const enterT = inOutSine(clamp01(this._prog / 0.36));
    const divT = inOutSine(clamp01((this._prog - 0.3) / 0.42));
    const fillT = inOutSine(clamp01((this._prog - 0.56) / 0.44));

    this._drawTopBar(ctx, c, 'Transform, divide & purify', pal.bacterium, false);

    // Column 1: Transformation into E. coli (with explicit zoomed-in scale badge!)
    const col1 = { x: 18, y: 66, w: 198, h: 350 };
    drawShadow(ctx, c, col1.x + col1.w / 2, FLOOR_Y + 6, 86, 7, 0.6);
    drawCard(ctx, c, col1.x, col1.y, col1.w, col1.h, 1, { r: 16 });

    const cx1 = col1.x + col1.w / 2;
    drawPlasmidRing(ctx, cx1, 114, 62, { recombinant: true, glow: enterT < 0.6 }, c);
    drawScaleBadge(ctx, cx1, 168, 26, { label: 'zoomed in', align: 'center' }, c);
    drawProcessArrow(ctx, cx1, 198, 54, {
      angle: Math.PI / 2, progress: Math.max(0.15, enterT), color: pal.gene, width: 12,
    }, c);

    // Moving recombinant plasmid dot crossing into E. coli during enterT
    if (enterT > 0.05 && enterT < 0.92) {
      const py = lerp(202, 294, enterT);
      cushionDisc(ctx, cx1, py, 9, pal.gene, { lw: 2 });
    }
    drawBacterium(ctx, cx1, 304, 144, {
      plasmids: enterT > 0.55 ? 1 : 0,
      recombinant: true,
      flagellum: true,
      waveT: this._prog * 1.6,
      glow: enterT > 0.4 && enterT < 0.85,
    }, c);
    this._drawItalicPill(ctx, c, 'E. coli', cx1, 386, {
      align: 'center', size: 25, bg: pal.bacterium, ink: inkOn(c, pal.bacterium), italicTerm: 'E. coli',
    });

    // Column 2: Colony division (every daughter inherits recombinant plasmid!)
    const col2 = { x: 230, y: 66, w: 224, h: 350 };
    drawShadow(ctx, c, col2.x + col2.w / 2, FLOOR_Y + 6, 98, 7, 0.6);
    drawCard(ctx, c, col2.x, col2.y, col2.w, col2.h, 1, { r: 16 });

    const cx2 = col2.x + col2.w / 2;
    drawMicrobeDivision(ctx, cx2, 148, 92, {
      splitT: divT,
      plasmids: 1,
      recombinant: true,
      flagellum: false,
      glow: divT > 0.15 && divT < 0.9,
    }, c);

    // Growing daughter cells below once division progresses
    if (divT > 0.32) {
      const dAlpha = clamp01((divT - 0.32) / 0.45);
      const dScale = 0.6 + 0.4 * outBack(dAlpha, 0.8);
      ctx.save();
      ctx.globalAlpha = dAlpha;
      const daughters = [
        [cx2 - 52, 246, -0.14],
        [cx2 + 48, 250, 0.18],
        [cx2 - 46, 318, 0.12],
        [cx2 + 50, 316, -0.16],
      ];
      for (const [dx, dy, ang] of daughters) {
        drawBacterium(ctx, dx, dy, 84 * dScale, {
          plasmids: 1, recombinant: true, flagellum: false, angle: ang,
        }, c);
      }
      ctx.restore();
    }
    pill(ctx, c, 'Colony', cx2, 386, {
      align: 'center', size: 25, bg: c.s3, ink: inkOn(c, c.s3),
    });

    // Column 3: Collected & purified insulin vial
    const col3 = { x: 468, y: 66, w: 194, h: 350 };
    drawShadow(ctx, c, col3.x + col3.w / 2, FLOOR_Y + 6, 84, 7, 0.6);
    drawCard(ctx, c, col3.x, col3.y, col3.w, col3.h, 1, { r: 16 });

    const cx3 = col3.x + col3.w / 2;
    drawProcessArrow(ctx, 444, 224, 52, {
      angle: 0, progress: Math.max(0.15, fillT), color: c.s7, width: 12,
    }, c);

    // Purified protein beads collecting into the vial
    if (fillT > 0.08 && fillT < 0.96) {
      for (let i = 0; i < 4; i++) {
        const u = clamp01((fillT * 1.4 - i * 0.16) % 1);
        const bx = cx3 - 14 + (i % 3) * 14;
        const by = lerp(110, 210, u);
        cushionDisc(ctx, bx, by, 6, c.s7, { lw: 1.6 });
      }
    }

    this._drawInsulinVial(ctx, cx3 - 42, 166, 84, 174, 0.12 + 0.78 * fillT, c);
    pill(ctx, c, 'Purified vial', cx3, 386, {
      align: 'center', size: 25, bg: c.s7, ink: inkOn(c, c.s7),
    });
  }

  // ---- 5-Step SEEKABLE Teach Quill Mode (q-l05-e01 cardBeat 0..4) ------------

  _drawFiveStep(ctx, c, pal, idx) {
    if (idx === 0) {
      // Step 1: Cut human insulin gene
      const cutT = inOutSine(clamp01(this._prog / 0.9));
      this._drawTopBar(ctx, c, 'Step 1 of 5: Cut gene', pal.restriction, true);
      drawShadow(ctx, c, W / 2, FLOOR_Y + 6, 280, 9, 0.65);
      drawCard(ctx, c, 24, 66, 632, 350, 1, { r: 18 });

      drawDnaStrand(ctx, W / 2, 260, 420, {
        height: 82, mode: 'ladder', pairs: 14, geneRange: [0.3, 0.7], excise: true, cutT, glow: cutT > 0.55,
      }, c);
      drawRestrictionEnzyme(ctx, W / 2, 146 - (1 - cutT) * 20, 96, {
        cutT, angle: Math.PI / 2, glow: true,
      }, c);
      pill(ctx, c, 'Human insulin gene', W / 2, 382, {
        align: 'center', size: 26, bg: pal.gene, ink: inkOn(c, pal.gene),
      });
    } else if (idx === 1) {
      // Step 2: Open plasmid with SAME restriction enzyme
      const cutT = inOutSine(clamp01(this._prog / 0.9));
      this._drawTopBar(ctx, c, 'Step 2 of 5: Open plasmid', pal.restriction, true);
      drawShadow(ctx, c, W / 2, FLOOR_Y + 6, 280, 9, 0.65);
      drawCard(ctx, c, 24, 66, 632, 350, 1, { r: 18 });

      drawPlasmidRing(ctx, W / 2, 266, 198, { cutT, insertT: 0, sealT: 0, glow: cutT > 0.5 }, c);
      drawRestrictionEnzyme(ctx, W / 2, 134 - (1 - cutT) * 18, 92, {
        cutT, angle: Math.PI / 2, glow: true,
      }, c);
      pill(ctx, c, 'Same enzyme -> sticky ends', W / 2, 386, {
        align: 'center', size: 25, bg: pal.plasmid, ink: inkOn(c, pal.plasmid),
      });
    } else if (idx === 2) {
      // Step 3: DNA ligase seals gene inside plasmid into continuous recombinant ring
      this._drawBeat1SealRing(ctx, c, pal, true);
    } else if (idx === 3) {
      // Step 4: Transform recombinant plasmid into E. coli
      const moveT = inOutSine(clamp01(this._prog / 0.9));
      this._drawTopBar(ctx, c, 'Step 4 of 5: Transform E. coli', pal.bacterium, false);
      drawShadow(ctx, c, W / 2, FLOOR_Y + 6, 280, 9, 0.65);
      drawCard(ctx, c, 24, 66, 632, 350, 1, { r: 18 });

      // Left zoomed-in recombinant plasmid + scale badge
      drawPlasmidRing(ctx, 152, 212, 124, { recombinant: true, glow: moveT < 0.65 }, c);
      drawScaleBadge(ctx, 152, 314, 26, { label: 'zoomed in', align: 'center' }, c);

      // Process arrow guiding plasmid into E. coli
      drawProcessArrow(ctx, 232, 224, 112, {
        angle: 0, progress: Math.max(0.15, moveT), color: pal.gene, width: 16,
      }, c);
      if (moveT > 0.08 && moveT < 0.92) {
        cushionDisc(ctx, lerp(236, 466, moveT), 224, 11, pal.gene, { lw: 2.2 });
      }

      // Hero E. coli bacterium receiving recombinant plasmid inside cytoplasm
      drawBacterium(ctx, 492, 228, 224, {
        plasmids: moveT > 0.55 ? 1 : 0,
        recombinant: true,
        flagellum: true,
        waveT: this._prog * 2,
        glow: moveT > 0.55,
      }, c);

      this._drawItalicPill(ctx, c, 'Recombinant plasmid inside E. coli', W / 2, 384, {
        align: 'center', size: 25, bg: pal.bacterium, ink: inkOn(c, pal.bacterium), italicTerm: 'E. coli',
      });
    } else {
      // Step 5: Grow colony & collect/purify insulin vial
      const divT = inOutSine(clamp01(this._prog / 0.58));
      const fillT = inOutSine(clamp01((this._prog - 0.35) / 0.65));
      this._drawTopBar(ctx, c, 'Step 5 of 5: Colony & vial', c.s7, false);
      drawShadow(ctx, c, W / 2, FLOOR_Y + 6, 280, 9, 0.65);
      drawCard(ctx, c, 24, 66, 632, 350, 1, { r: 18 });

      // Left: dividing E. coli colony with inherited recombinant plasmids
      drawMicrobeDivision(ctx, 204, 154, 118, {
        splitT: divT, plasmids: 1, recombinant: true, flagellum: false, glow: true,
      }, c);
      if (divT > 0.25) {
        const dA = clamp01((divT - 0.25) / 0.45);
        ctx.save();
        ctx.globalAlpha = dA;
        drawBacterium(ctx, 134, 274, 108, { plasmids: 1, recombinant: true, flagellum: false, angle: -0.1 }, c);
        drawBacterium(ctx, 272, 282, 108, { plasmids: 1, recombinant: true, flagellum: false, angle: 0.14 }, c);
        ctx.restore();
      }
      pill(ctx, c, 'Dividing colony', 204, 382, {
        align: 'center', size: 25, bg: c.s3, ink: inkOn(c, c.s3),
      });

      // Center arrow -> Right gleaming purified vial
      drawProcessArrow(ctx, 352, 224, 86, {
        angle: 0, progress: Math.max(0.2, fillT), color: c.s7, width: 14,
      }, c);
      this._drawInsulinVial(ctx, 488, 128, 104, 210, 0.14 + 0.78 * fillT, c);
      pill(ctx, c, 'Collected & purified', 540, 382, {
        align: 'center', size: 25, bg: c.s7, ink: inkOn(c, c.s7),
      });
    }
  }
}
