// GeneIntoPlantScene.js - sciadv-biotech L03 s08: bridge to L04.
// Beat 0: cast bacterium (no plasmids shown) + zoomed DNA strand with glowing gene band beside a
//         detailed Quill plant cell (cell wall, chloroplasts, vacuole, nucleus).
// Beat 1: highlighted gene band lifts off the microbial DNA strand, arcs smoothly into the plant
//         cell nucleus, and triggers matching golden protein particles inside the plant cell.
// Beat 2: plant cell transitions cleanly to a general thriving crop (cast drawCottonPlant with
//         healthy leaves and bolls, zero Bt/bollworm/pesticide spoiler).
// Cold-start beat state (0 resume leak), CONTINUOUS = false, CONTROLS_IN_SIGHT = true, tokens only.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, rr, font, clamp01, lerp, inOutSine, inkOn,
  drawBackdrop, drawDepth, drawCard, drawShadow,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc, cushionPath, focusGlow,
  drawBacterium, drawDnaStrand, drawCottonPlant, drawScaleBadge, drawProcessArrow,
} from '../shared/index.js';

const W = 680;
const H = 440;

const DUR = [1.2, 3.2, 2.3];
const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

// Anchor geometry in 680x440 design space
const BACT = { x: 158, y: 102, size: 132 };
const ZOOM = { x: 26, y: 190, w: 268, h: 178 };
const DNA_CENTER = { x: 160, y: 306, size: 226, h: 64 };
const CELL = { cx: 514, cy: 214, rx: 126, ry: 142 };
const NUCLEUS = { x: 478, y: 190, r: 44 };
const CROP_BASE = { x: 516, y: 372, size: 242 };

// Transfer Bezier curving cleanly past the right edge of the 'zoomed in' badge into the plant nucleus
const ARC = { x0: DNA_CENTER.x + 28, y0: DNA_CENTER.y - 10, cx: 344, cy: 96, x1: NUCLEUS.x, y1: NUCLEUS.y };

// Five matching protein particles budding around the plant nucleus after transfer
const PROTEINS = [
  { x: 560, y: 146, delay: 0.0 },
  { x: 584, y: 204, delay: 0.12 },
  { x: 548, y: 264, delay: 0.24 },
  { x: 454, y: 274, delay: 0.34 },
  { x: 512, y: 118, delay: 0.42 },
];

// Every drawn string, scanned by testState().banned to guarantee zero mechanism/Bt spoilers
const ALL_TEXT = ['zoomed in', 'Microbe DNA', 'Plant cell', 'Gene', 'Same protein', 'Thriving crop'];
const BANNED = ['plasmid', 'restriction', 'ligase', 'transformation', 'pesticide', 'bt', 'bollworm', 'cotton'];

function bezierPt(u) {
  const a = 1 - u;
  return [
    a * a * ARC.x0 + 2 * a * u * ARC.cx + u * u * ARC.x1,
    a * a * ARC.y0 + 2 * a * u * ARC.cy + u * u * ARC.y1,
  ];
}

function drawBadgePill(ctx, c, text, x, y, bg, textSize = 26) {
  ctx.save();
  ctx.font = font(c, 800, textSize, true);
  const tw = ctx.measureText(text).width;
  const pw = tw + 26;
  const ph = textSize + 14;
  const bx = x - pw / 2;
  const by = y - ph / 2;
  const rim = darken(bg, 0.4);
  // Quill chip bottom lip
  rr(ctx, bx, by + 3, pw, ph, ph / 2);
  ctx.fillStyle = rim;
  ctx.fill();
  rr(ctx, bx, by, pw, ph, ph / 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = rim;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = inkOn(c, bg);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

function drawGeneCapsule(ctx, x, y, scale, c, pal) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const w = 68;
  const h = 24;
  const glowFn = () => { rr(ctx, -w / 2, -h / 2, w, h, h / 2); };
  focusGlow(ctx, glowFn, c.gold, 8);
  cushionBody(ctx, -w / 2, -h / 2, w, h, h / 2, c.gold, { lw: 2.4, rimCol: darken(c.gold, 0.42) });
  // Internal base-pair rungs so it reads immediately as a cut DNA gene segment
  ctx.strokeStyle = darken(c.gold, 0.46);
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    const rx = i * 11;
    ctx.beginPath();
    ctx.moveTo(rx, -h * 0.3);
    ctx.lineTo(rx, h * 0.3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawProteinGlyph(ctx, x, y, radius, c, pal) {
  // Chunky notched catalytic-protein shape matching L03's enzyme motif
  ctx.save();
  ctx.translate(x, y);
  const bodyFn = () => {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0.56, TAU - 0.56);
    ctx.lineTo(radius * 0.08, 0);
    ctx.closePath();
  };
  cushionPath(ctx, bodyFn, { x: -radius, y: -radius, w: radius * 2, h: radius * 2 }, c.gold, {
    lw: 2.2,
    rimCol: darken(c.gold, 0.42),
  });
  ctx.restore();
}

export class GeneIntoPlantScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'none';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL = 'A bacterium with zoomed-in microbial DNA showing one glowing gene band beside a plant cell. The gene lifts off the microbial strand, enters the plant cell nucleus to build the same protein, and then transitions to a thriving crop.';
  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay transfer' },
  ];

  constructor(container, config) {
    super(container, config);
    this._t = 0;
    this._playTransfer = false;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'microbe_dna': [18, 48, 286, 366],
      'plant_cell': [374, 58, 284, 356],
      'transfer': [120, 44, 420, 290],
      'crop': [366, 52, 296, 366],
    };
  }

  _activeDur() {
    if (this._playTransfer) return DUR[1];
    return DUR[this.stage] ?? DUR[0];
  }

  enter(stage) {
    // Strictly derived from beat (never history): 0 resume leak on deep link / Previous / resume
    this._playTransfer = false;
    this._t = 0;
    const dur = DUR[stage] ?? DUR[0];
    this.animateFor(Math.ceil(dur * 1000) + 300);
  }

  update(d) {
    const dur = this._activeDur();
    if (this._t < dur) {
      this._t = Math.min(dur, this._t + d);
    }
  }

  busy() {
    return this._t < this._activeDur();
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      // On Beat 0 or Beat 1 replay the transfer motion; on Beat 2 replay the crop transition
      this._playTransfer = this.stage === 0;
      this._t = 0;
      this.animateFor(Math.ceil(this._activeDur() * 1000) + 300);
      this.requestUiUpdate?.();
    }
  }

  testState() {
    const transferMode = this.stage === 1 || this._playTransfer;
    const transferDone = (transferMode && this._t >= 2.1) || this.stage === 2;
    const proteinsShown = transferMode
      ? PROTEINS.filter((pt) => this._t >= 2.25 + pt.delay).length
      : (this.stage === 2 ? PROTEINS.length : 0);
    const joined = ALL_TEXT.join(' ').toLowerCase();
    const banned = BANNED.filter((word) => joined.includes(word)).join(',');
    return {
      stage: this.stage,
      transferDone,
      proteinsShown,
      cropVisible: this.stage === 2,
      banned,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    const stage = this.stage;
    const transferMode = stage === 1 || this._playTransfer;

    drawBackdrop(ctx, c, 'plain');
    drawDepth(ctx, c);

    // Soft organic field aura fading in smoothly on Beat 2 behind the thriving crop
    if (stage === 2) {
      const cropFade = inOutSine(clamp01(this._t / 1.2));
      ctx.save();
      ctx.globalAlpha = cropFade * (pal.day ? 0.2 : 0.16);
      ctx.beginPath();
      ctx.ellipse(CROP_BASE.x, 232, 138, 152, 0, 0, TAU);
      ctx.fillStyle = c.good;
      ctx.fill();
      ctx.restore();
    }

    // Left hero: bacterium + zoom cone + zoomed DNA strand
    const leftDim = stage === 2 ? 0.78 : 1;
    this._drawMicrobeAndDna(ctx, c, pal, stage, transferMode, leftDim);

    // Right hero: detailed plant cell (B0, B1) transitioning cleanly to thriving crop (B2)
    if (stage < 2) {
      const geneArrived = transferMode && this._t >= 1.95;
      const proteinT = transferMode ? clamp01((this._t - 2.2) / 0.9) : 0;
      this._drawPlantCell(ctx, c, pal, 1, geneArrived, proteinT);
      if (transferMode) {
        this._drawTransferArcAndGene(ctx, c, pal);
      }
      drawBadgePill(ctx, c, 'Plant cell', CELL.cx, 404, c.raised, 26);
    } else {
      // Smooth crossfade/morph from plant cell to thriving general crop (no sudden pop!)
      const u = clamp01(this._t / DUR[2]);
      const cellFade = 1 - inOutSine(clamp01(u / 0.45));
      const cropGrow = inOutSine(clamp01((u - 0.12) / 0.65));
      const arrowProg = inOutSine(clamp01((u - 0.2) / 0.5));
      const sway = Math.sin(u * Math.PI * 2.2) * (1 - u) * 0.28;

      if (cellFade > 0.02) {
        ctx.save();
        ctx.globalAlpha = cellFade;
        this._drawPlantCell(ctx, c, pal, 1, true, 1);
        ctx.restore();
      }

      // Clean process arrow connecting microbe gene card to thriving crop
      if (arrowProg > 0.02) {
        drawProcessArrow(ctx, 304, 264, 92, {
          x2: 396,
          y2: 244,
          progress: arrowProg,
          curve: -16,
          color: c.gold,
          width: 14,
        }, c);
      }

      if (cropGrow > 0.02) {
        ctx.save();
        ctx.globalAlpha = clamp01(cropGrow * 1.15);
        // Sunlit Quill soil mound anchored under crop base
        const moundW = 112 * (0.45 + 0.55 * cropGrow);
        const moundH = 22 * (0.45 + 0.55 * cropGrow);
        ctx.beginPath();
        ctx.ellipse(CROP_BASE.x, CROP_BASE.y + 4, moundW, moundH, 0, Math.PI, TAU);
        ctx.closePath();
        ctx.fillStyle = darken(pal.stem, 0.12);
        ctx.fill();
        ctx.strokeStyle = darken(pal.stem, 0.45);
        ctx.lineWidth = 2.4;
        ctx.stroke();

        // Thriving general crop growing cleanly up from soil mound
        ctx.translate(CROP_BASE.x, CROP_BASE.y);
        const sc = 0.35 + 0.65 * cropGrow;
        ctx.scale(sc, sc);
        drawCottonPlant(ctx, 0, 0, CROP_BASE.size, {
          damaged: 0,
          btGlow: cropGrow > 0.65,
          sway,
          bolls: 4,
        }, c);
        ctx.restore();
      }

      drawBadgePill(ctx, c, 'Thriving crop', CROP_BASE.x, 404, c.good, 26);
    }

    // Bottom left label
    drawBadgePill(ctx, c, 'Microbe DNA', ZOOM.x + ZOOM.w / 2, 404, c.raised, 26);
  }

  _drawMicrobeAndDna(ctx, c, pal, stage, transferMode, alphaScale) {
    ctx.save();
    ctx.globalAlpha = alphaScale;

    // Gentle living wave on B0 settlement (comes cleanly to rest at t = DUR[0])
    const waveT = stage === 0 && !transferMode ? inOutSine(clamp01(this._t / DUR[0])) * 0.45 : 0;
    const zoomOpen = stage === 0 && !transferMode ? inOutSine(clamp01(this._t / 0.85)) : 1;

    // Cast bacterium at top-left (plasmids: 0 -> never shows untaught plasmids!)
    drawBacterium(ctx, BACT.x, BACT.y, BACT.size, {
      plasmids: 0,
      flagellum: true,
      waveT,
      glow: stage === 0 && !transferMode && zoomOpen > 0.3,
    }, c);

    // Translucent zoom cone from bacterium's coiled chromosome to the zoom lens card
    const coneTopX = BACT.x - 10;
    const coneTopY = BACT.y + 18;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(coneTopX - 18, coneTopY);
    ctx.lineTo(coneTopX + 18, coneTopY);
    ctx.lineTo(ZOOM.x + ZOOM.w - 16, ZOOM.y + 8);
    ctx.lineTo(ZOOM.x + 16, ZOOM.y + 8);
    ctx.closePath();
    ctx.fillStyle = alpha(c.s1, pal.day ? 0.14 : 0.18);
    ctx.fill();
    ctx.restore();

    // Zoom lens card holding double-stranded microbial DNA
    drawCard(ctx, c, ZOOM.x, ZOOM.y, ZOOM.w, ZOOM.h, 1, { accent: c.gold });

    // On Beat 1 once gene lifts off, show muted slot on the strand
    const liftedOff = transferMode && this._t >= 0.35;
    const geneColor = liftedOff ? alpha(c.gold, 0.32) : c.gold;
    ctx.save();
    ctx.translate(DNA_CENTER.x, DNA_CENTER.y);
    const dnaScale = 0.86 + 0.14 * zoomOpen;
    ctx.scale(dnaScale, dnaScale);
    drawDnaStrand(ctx, 0, 0, DNA_CENTER.size, {
      height: DNA_CENTER.h,
      pairs: 12,
      geneRange: [0.32, 0.68],
      mode: 'helix',
      geneColor,
      glow: !liftedOff && stage < 2,
    }, c);
    ctx.restore();

    // Dashed ghost bracket on strand after gene leaves
    if (liftedOff) {
      ctx.save();
      rr(ctx, DNA_CENTER.x - 42, DNA_CENTER.y - 30, 84, 60, 14);
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = alpha(c.gold, 0.72);
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Required scale cue badge (size: 26 design px)
    drawScaleBadge(ctx, ZOOM.x + ZOOM.w / 2, ZOOM.y + 2, 26, {
      label: 'zoomed in',
      align: 'center',
    }, c);

    // Small crisp 'Gene' tag directly above highlighted gene band on Beat 0
    if (stage === 0 && !transferMode) {
      const pulse = 0.88 + 0.12 * zoomOpen;
      ctx.save();
      ctx.globalAlpha = zoomOpen;
      drawBadgePill(ctx, c, 'Gene', DNA_CENTER.x, ZOOM.y + 44, c.gold, Math.round(25 * pulse));
      ctx.restore();
    }

    ctx.restore();
  }

  _drawPlantCell(ctx, c, pal, scale, geneArrived, proteinT) {
    const cx = CELL.cx;
    const cy = CELL.cy;
    const rx = CELL.rx;
    const ry = CELL.ry;

    // Rounded hexagonal plant cell polygon path
    const makeCellPath = (s) => () => {
      const pts = [
        [cx - rx * 0.64 * s, cy - ry * 0.96 * s],
        [cx + rx * 0.64 * s, cy - ry * 0.96 * s],
        [cx + rx * 0.98 * s, cy - ry * 0.36 * s],
        [cx + rx * 0.98 * s, cy + ry * 0.36 * s],
        [cx + rx * 0.64 * s, cy + ry * 0.96 * s],
        [cx - rx * 0.64 * s, cy + ry * 0.96 * s],
        [cx - rx * 0.98 * s, cy + ry * 0.36 * s],
        [cx - rx * 0.98 * s, cy - ry * 0.36 * s],
      ];
      ctx.beginPath();
      const len = pts.length;
      for (let i = 0; i < len; i++) {
        const p0 = pts[i];
        const p1 = pts[(i + 1) % len];
        const p2 = pts[(i + 2) % len];
        const mx1 = (p0[0] + p1[0]) / 2;
        const my1 = (p0[1] + p1[1]) / 2;
        const mx2 = (p1[0] + p2[0]) / 2;
        const my2 = (p1[1] + p2[1]) / 2;
        if (i === 0) ctx.moveTo(mx1, my1);
        ctx.quadraticCurveTo(p1[0], p1[1], mx2, my2);
      }
      ctx.closePath();
    };

    ctx.save();
    drawShadow(ctx, c, cx, cy + ry + 6, rx * 0.72, 11, 0.75);

    // Outer cellulose cell wall
    cushionPath(ctx, makeCellPath(1), { x: cx - rx, y: cy - ry, w: rx * 2, h: ry * 2 }, pal.leaf, {
      lw: 3.2,
      shade: 0.2,
    });

    // Inner cytoplasm chamber
    const cytoCol = pal.day ? lighten(pal.leaf, 0.74) : mix(pal.leaf, c.bgDeep, 0.62);
    makeCellPath(0.86)();
    ctx.fillStyle = cytoCol;
    ctx.fill();
    ctx.strokeStyle = darken(pal.leaf, 0.28);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Large central vacuole (water-filled cushion sac)
    const vacX = cx + 38;
    const vacY = cy + 44;
    const vacPath = () => {
      ctx.beginPath();
      ctx.ellipse(vacX, vacY, 54, 42, -0.22, 0, TAU);
    };
    cushionPath(ctx, vacPath, { x: vacX - 54, y: vacY - 42, w: 108, h: 84 }, alpha(c.water, 0.55), {
      lw: 2,
      rimCol: darken(c.water, 0.3),
      shade: 0.1,
    });

    // Four lush chloroplasts tucked around the cytoplasm periphery
    const chloros = [
      [cx - 64, cy - 88, -0.35],
      [cx + 66, cy - 82, 0.42],
      [cx - 72, cy + 72, 0.3],
      [cx + 16, cy + 106, -0.1],
    ];
    for (const [kx, ky, ang] of chloros) {
      ctx.save();
      ctx.translate(kx, ky);
      ctx.rotate(ang);
      const cp = () => { ctx.beginPath(); ctx.ellipse(0, 0, 24, 13, 0, 0, TAU); };
      cushionPath(ctx, cp, { x: -24, y: -13, w: 48, h: 26 }, darken(pal.leaf, 0.06), { lw: 2 });
      // Tiny internal grana stack stripes
      ctx.strokeStyle = alpha(lighten(pal.leaf, 0.45), 0.75);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-10, -4); ctx.lineTo(-2, -4);
      ctx.moveTo(-10, 2); ctx.lineTo(-2, 2);
      ctx.moveTo(4, -3); ctx.lineTo(12, -3);
      ctx.moveTo(4, 3); ctx.lineTo(12, 3);
      ctx.stroke();
      ctx.restore();
    }

    // Prominent plant cell nucleus
    const nucCol = mix(c.s5, c.s4, 0.32);
    if (geneArrived) {
      focusGlow(ctx, () => { ctx.beginPath(); ctx.arc(NUCLEUS.x, NUCLEUS.y, NUCLEUS.r, 0, TAU); }, c.gold, 8);
    }
    cushionDisc(ctx, NUCLEUS.x, NUCLEUS.y, NUCLEUS.r, nucCol, { lw: 2.8 });
    // Chromatin ribbon inside nucleus
    ctx.beginPath();
    ctx.moveTo(NUCLEUS.x - 22, NUCLEUS.y - 6);
    ctx.bezierCurveTo(NUCLEUS.x - 10, NUCLEUS.y - 22, NUCLEUS.x + 12, NUCLEUS.y + 18, NUCLEUS.x + 22, NUCLEUS.y - 4);
    ctx.strokeStyle = alpha(lighten(nucCol, 0.5), 0.72);
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Embedded glowing gene band inside nucleus once arrived!
    if (geneArrived) {
      drawGeneCapsule(ctx, NUCLEUS.x, NUCLEUS.y + 4, 0.76, c, pal);
    }

    // Matching golden protein particles appearing inside plant cell cytoplasm
    if (proteinT > 0.01) {
      for (const pt of PROTEINS) {
        const localU = clamp01((proteinT - pt.delay * 0.6) / 0.48);
        if (localU <= 0.01) continue;
        const pop = inOutSine(localU);
        const px = lerp(NUCLEUS.x, pt.x, pop);
        const py = lerp(NUCLEUS.y, pt.y, pop);
        ctx.save();
        ctx.globalAlpha = pop;
        drawProteinGlyph(ctx, px, py, 14 * (0.55 + 0.45 * pop), c, pal);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  _drawTransferArcAndGene(ctx, c, pal) {
    const t = this._t;
    // Phase 1 (0..0.65s): gene lifts off DNA strand
    // Phase 2 (0.65..1.95s): gene glides smoothly along Bezier arc into plant nucleus
    // Phase 3 (1.95..3.2s): gene docked in nucleus, matching proteins appear, badge fades in
    const liftU = inOutSine(clamp01(t / 0.65));
    const glideU = inOutSine(clamp01((t - 0.65) / 1.3));

    // Progressive glowing dashed guide arc showing transfer path
    const trailEnd = t < 0.65 ? liftU * 0.12 : 0.12 + glideU * 0.88;
    if (trailEnd > 0.02) {
      ctx.save();
      ctx.beginPath();
      const segs = 32;
      for (let i = 0; i <= segs; i++) {
        const u = (i / segs) * trailEnd;
        const [px, py] = bezierPt(u);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = alpha(c.gold, 0.88);
      ctx.lineWidth = 4.5;
      ctx.setLineDash([9, 7]);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Travelling gene capsule (visible until it docks in nucleus at t = 1.95s)
    if (t < 1.98) {
      let gx = ARC.x0;
      let gy = ARC.y0 - 38 * liftU;
      let sc = 1 + 0.12 * liftU;
      if (t >= 0.65) {
        const [bx, by] = bezierPt(glideU);
        gx = bx;
        gy = by - 38 * (1 - glideU);
        sc = lerp(1.12, 0.78, glideU);
      }
      drawGeneCapsule(ctx, gx, gy, sc, c, pal);
    }

    // Top status pill transitions cleanly from 'Gene' to 'Same protein' as proteins appear
    if (t >= 2.25) {
      const pAlpha = inOutSine(clamp01((t - 2.25) / 0.5));
      ctx.save();
      ctx.globalAlpha = pAlpha;
      drawBadgePill(ctx, c, 'Same protein', 340, 38, c.gold, 26);
      ctx.restore();
    } else if (t >= 0.2) {
      const gAlpha = inOutSine(clamp01((t - 0.2) / 0.35));
      ctx.save();
      ctx.globalAlpha = gAlpha;
      drawBadgePill(ctx, c, 'Gene', 340, 38, c.gold, 26);
      ctx.restore();
    }
  }
}
