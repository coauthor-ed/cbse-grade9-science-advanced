// StickyEndsScene.js - L05 blk-l05-s04 (3 beats + WORLDS same-enzyme / diff-enzyme):
// B0: Same restriction enzyme cuts insulin gene & plasmid leaving matching staggered
//     sticky-end overhangs (TTAA / AATT) waiting apart.
// B1: Matching overhangs glide together via A-T / G-C base pairing (pulsing H-bond ticks)
//     and DNA ligase closes the gene INSIDE the plasmid into ONE continuous sealed ring.
// B2: Cutting plasmid with a second enzyme leaves mismatched overhangs (CTAG vs TTAA)
//     that bounce apart while DNA ligase remains idle (syncs diff-enzyme world).
// Theme tokens only (zero #hex/rgb/rgba). CONTINUOUS = false; CONTROLS_IN_SIGHT = true.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  pill, alpha, clamp01, lerp, rr, font, inkOn, darken, inOutSine, drawCard,
} from 'simulations/base/kit/SimLook.js';
import { drawDepthField } from 'simulations/base/kit/SimAtom.js';
import {
  bioPalette, cushionBody, focusGlow, drawScaleBadge,
  drawDnaStrand, drawPlasmidRing, drawRestrictionEnzyme, drawLigase,
} from '../shared/index.js';

const W = 680;
const H = 420;

const MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

// Antiparallel EcoRI-style sticky ends:
// Top gene overhang: 3'-TTAA-5' (flanked by paired G-C on intact double strand)
// Bottom plasmid (same enzyme): 5'-AATT-3' -> T-A, T-A, A-T, A-T (4/4 complementary!)
// Bottom plasmid (second enzyme): 5'-CTAG-3' -> T!=C, T!=T, A!=A, A!=G (0/4 match!)
const GENE_BASES = ['T', 'T', 'A', 'A'];
const PLAS_MATCH = ['A', 'A', 'T', 'T'];
const PLAS_DIFF = ['C', 'T', 'A', 'G'];

const BASE_XS = [156, 204, 252, 300];
const TILE_W = 40;
const TILE_H = 38;

const easeOut3 = (t) => 1 - Math.pow(1 - clamp01(t), 3);

function baseColor(c, pal, ch) {
  if (ch === 'A' || ch === 'T') return c.s2;
  return c.s5;
}

export class StickyEndsScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Zoomed-in restriction cut on an insulin gene and bacterial plasmid. With the same enzyme, matching TTAA and AATT sticky ends base-pair and DNA ligase seals the gene inside one continuous ring; with a second enzyme, mismatched CTAG overhangs bounce apart while ligase stays idle.';
  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay' },
  ];
  static WORLDS = {
    'same-enzyme': {
      label: { en: 'Same enzyme' },
      params: { match: true },
    },
    'diff-enzyme': {
      label: { en: 'Two enzymes' },
      params: { match: false },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._match = true;
    this._viewMode = 'apart'; // 'apart' (B0) | 'seal' (B1) | 'mismatch' (B2 / diff-enzyme)
    this._animT = 0;
    this._animDur = 1.7;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'geneEnd': [22, 68, 336, 130],
      'plasmidEnd': [22, 248, 336, 150],
      'basePairs': [22, 148, 336, 156],
      'sealedRing': [384, 72, 274, 326],
      'mismatch': [22, 134, 336, 194],
      'ligaseIdle': [540, 266, 120, 128],
    };
  }

  _syncHostWorld(worldId) {
    if (this.currentWorld?.() !== worldId) {
      const params = StickyEndsScene.WORLDS[worldId]?.params;
      this.worldChanged?.(worldId, params);
    }
  }

  enter(stage) {
    this._animT = 0;
    if (stage === 0) {
      this._match = true;
      this._viewMode = 'apart';
      this._animDur = 1.65;
      this._syncHostWorld('same-enzyme');
    } else if (stage === 1) {
      this._match = true;
      this._viewMode = 'seal';
      this._animDur = 2.05;
      this._syncHostWorld('same-enzyme');
    } else {
      this._match = false;
      this._viewMode = 'mismatch';
      this._animDur = 1.85;
      this._syncHostWorld('diff-enzyme');
    }
    this.animateFor(Math.round(this._animDur * 1000) + 350);
    this.requestUiUpdate?.();
  }

  applyWorldParams(params, worldId) {
    if (!params && !worldId) return;
    let nextMatch = this._match;
    if (params && params.match !== undefined) {
      nextMatch = Boolean(params.match);
    } else if (worldId === 'diff-enzyme') {
      nextMatch = false;
    } else if (worldId === 'same-enzyme') {
      nextMatch = true;
    }
    this._match = nextMatch;
    if (!nextMatch) {
      this._viewMode = 'mismatch';
      this._animDur = 1.85;
    } else {
      this._viewMode = this.stage === 0 ? 'apart' : 'seal';
      this._animDur = this._viewMode === 'seal' ? 2.05 : 1.65;
    }
    this._animT = 0;
    this.animateFor(Math.round(this._animDur * 1000) + 350);
    this.requestUiUpdate?.();
  }

  worldValues() {
    const done = this._animT >= this._animDur - 0.02;
    const sealed = this._viewMode === 'seal' && this._match && done;
    return {
      ...super.worldValues(),
      match: this._match,
      mode: this._viewMode,
      sealed,
    };
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      this._animT = 0;
      this.animateFor(Math.round(this._animDur * 1000) + 350);
      this.requestUiUpdate?.();
    }
  }

  pointerDown(p) {
    if (p.x < 18 || p.x > 662 || p.y < 64 || p.y > 402) return false;
    this._animT = 0;
    this.animateFor(Math.round(this._animDur * 1000) + 350);
    return true;
  }

  update(dt) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + dt);
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  testState() {
    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    const pairs = this._viewMode === 'seal' && u > 0.55 ? 4 : 0;
    const sealed = this._viewMode === 'seal' && u >= 0.98;
    const apart = this._viewMode === 'apart' || this._viewMode === 'mismatch';
    return {
      stage: this.stage,
      mode: this._viewMode,
      match: this._match,
      world: this._match ? 'same-enzyme' : 'diff-enzyme',
      pairs,
      matched: this._viewMode === 'seal' && pairs === 4,
      apart,
      noMatch: this._viewMode === 'mismatch',
      sealed,
      closed: sealed,
      ligaseIdle: this._viewMode === 'mismatch',
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    drawDepthField(ctx, c);

    // Top row: Zoomed-in cue badge (left) + single concise world/beat status pill (right)
    drawScaleBadge(ctx, 18, 28, 26, { label: 'Zoomed in' }, c);

    const prog = clamp01(this._animT / Math.max(0.01, this._animDur));
    let topText = 'Same enzyme';
    let topBg = c.s1;
    if (this._viewMode === 'seal') {
      topText = prog > 0.82 ? 'Sealed ring' : 'Base pairing';
      topBg = prog > 0.82 ? c.good : c.s3;
    } else if (this._viewMode === 'mismatch') {
      topText = 'Two enzymes';
      topBg = c.bad;
    }
    pill(ctx, c, topText, 662, 28, {
      size: 25,
      align: 'right',
      bg: topBg,
      ink: inkOn(c, topBg),
    });

    this._drawOverhangPanel(ctx, c, pal, prog);
    this._drawRingPanel(ctx, c, pal, prog);
  }

  _drawBaseTile(ctx, c, pal, ch, cx, cy, isMismatch) {
    const bg = baseColor(c, pal, ch);
    const rim = isMismatch ? c.bad : darken(bg, 0.42);
    cushionBody(ctx, cx - TILE_W / 2, cy - TILE_H / 2, TILE_W, TILE_H, 10, bg, {
      lw: isMismatch ? 3.2 : 2.4,
      rimCol: rim,
    });
    ctx.save();
    ctx.fillStyle = inkOn(c, bg);
    ctx.font = font(c, 800, 26, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, cx, cy + 1);
    ctx.restore();
  }

  _drawOverhangPanel(ctx, c, pal, prog) {
    const px = 18, py = 64, pw = 344, ph = 338;
    const panelAccent = this._viewMode === 'mismatch'
      ? c.bad
      : this._viewMode === 'seal' ? c.good : pal.gene;
    drawCard(ctx, c, px, py, pw, ph, 1, { accent: panelAccent });

    const mode = this._viewMode;
    const plasBases = mode === 'mismatch' ? PLAS_DIFF : PLAS_MATCH;

    // Smooth vertical trajectories for gene overhang (top) and plasmid overhang (bottom)
    let geneY = 154;
    let plasY = 302;
    let bondProg = 0;
    let clashProg = 0;
    let cutOpen = 1;

    if (mode === 'apart') {
      // B0: enzyme cuts & matching overhangs gently open apart and rest separated
      const sep = easeOut3(clamp01(prog / 0.72));
      cutOpen = sep;
      geneY = lerp(180, 152, sep);
      plasY = lerp(276, 304, sep);
    } else if (mode === 'seal') {
      // B1: matching overhangs smoothly glide together, then A-T pairing ticks pulse
      const dock = inOutSine(clamp01(prog / 0.44));
      geneY = lerp(152, 188, dock);
      plasY = lerp(304, 262, dock);
      bondProg = clamp01((prog - 0.36) / 0.38);
    } else {
      // B2 / diff-enzyme: overhangs approach, clash with X sparks, and bounce apart
      const approach = inOutSine(clamp01(prog / 0.34));
      const bounce = inOutSine(clamp01((prog - 0.48) / 0.44));
      geneY = lerp(152, 174, approach) - lerp(0, 24, bounce);
      plasY = lerp(304, 282, approach) + lerp(0, 24, bounce);
      clashProg = clamp01((prog - 0.28) / 0.32);
    }

    // Subtle focus glow behind base-pairing band when docking/sealing
    if (mode === 'seal' && bondProg > 0.08) {
      focusGlow(ctx, () => {
        rr(ctx, 128, geneY - 22, 198, (plasY - geneY) + 44, 16);
      }, c.good, 6);
    }

    // Left intact gene double-strand flank (cast drawDnaStrand in ladder mode, clear of G tile)
    drawDnaStrand(ctx, 58, geneY - 6, 54, {
      mode: 'ladder',
      height: 50,
      pairs: 2,
      cutT: 0,
      geneRange: [0, 1],
      geneColor: pal.gene,
    }, c);

    // Flank G-C reference letters subtly anchored inside the intact edge (shows G-C alongside A-T)
    ctx.save();
    ctx.font = font(c, 800, 25, true);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const flankBg = c.s5;
    cushionBody(ctx, 106 - 17, geneY - 22, 34, 34, 8, flankBg, { lw: 2 });
    ctx.fillStyle = inkOn(c, flankBg);
    ctx.fillText('G', 106, geneY - 4);
    ctx.restore();

    // Gene top backbone bar extending over the 4 exposed TTAA bases
    const geneBackY = geneY - 34;
    cushionBody(ctx, 108, geneBackY, 220, 13, 6, pal.gene, { lw: 2.2 });

    // Plasmid bottom backbone bar running under the 4 exposed plasmid bases to right edge
    const plasBackY = plasY + 21;
    const plasCol = mode === 'mismatch' ? c.s4 : pal.plasmid;
    cushionBody(ctx, 130, plasBackY, 214, 13, 6, plasCol, { lw: 2.2 });

    // Flanking C base on plasmid shoulder opposite G when docked (completing G-C pair!)
    if (mode !== 'mismatch') {
      ctx.save();
      const flankBgC = c.s5;
      cushionBody(ctx, 106 - 17, plasY - 12, 34, 34, 8, flankBgC, { lw: 2 });
      ctx.fillStyle = inkOn(c, flankBgC);
      ctx.font = font(c, 800, 25, true);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('C', 106, plasY + 6);
      ctx.restore();
    }

    // Hydrogen-bond pairing ticks (B1) OR dotted waiting guides (B0) OR clash X marks (B2)
    for (let i = 0; i < 4; i++) {
      const bx = BASE_XS[i];
      // Vertical stems linking tiles to their backbones
      ctx.strokeStyle = darken(pal.gene, 0.35);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bx, geneBackY + 12);
      ctx.lineTo(bx, geneY - TILE_H / 2 + 2);
      ctx.stroke();

      ctx.strokeStyle = darken(plasCol, 0.35);
      ctx.beginPath();
      ctx.moveTo(bx, plasY + TILE_H / 2 - 2);
      ctx.lineTo(bx, plasBackY + 2);
      ctx.stroke();

      const gapTop = geneY + TILE_H / 2 + 3;
      const gapBot = plasY - TILE_H / 2 - 3;

      if (mode === 'apart') {
        // Soft vertical alignment dots showing complementary letters face each other while apart
        ctx.save();
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = alpha(c.labelMuted, 0.42 * cutOpen);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(bx, gapTop + 6);
        ctx.lineTo(bx, gapBot - 6);
        ctx.stroke();
        ctx.restore();
      } else if (mode === 'seal' && bondProg > 0.02) {
        // Pulsing hydrogen-bond pairing ticks across each A-T pair
        const colProg = clamp01((bondProg - i * 0.14) / 0.45);
        if (colProg > 0.02) {
          const midY = (gapTop + gapBot) / 2;
          const pulse = 1 + 0.18 * Math.sin(prog * Math.PI * 4 - i * 0.8);
          ctx.save();
          ctx.strokeStyle = c.good;
          ctx.lineWidth = 3.2 * pulse;
          ctx.lineCap = 'round';
          for (const dx of [-8, 0, 8]) {
            const halfSpan = Math.max(4, (gapBot - gapTop) * 0.38 * colProg);
            ctx.beginPath();
            ctx.moveTo(bx + dx, midY - halfSpan);
            ctx.lineTo(bx + dx, midY + halfSpan);
            ctx.stroke();
          }
          ctx.restore();
        }
      } else if (mode === 'mismatch' && clashProg > 0.05) {
        // Red X mismatch marks cleanly above the "No match" pill (zero overlap across all 4 bases)
        const clashY = gapTop + 26;
        const r = 8 * clamp01(clashProg);
        ctx.save();
        ctx.strokeStyle = c.bad;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bx - r, clashY - r);
        ctx.lineTo(bx + r, clashY + r);
        ctx.moveTo(bx + r, clashY - r);
        ctx.lineTo(bx - r, clashY + r);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Also draw G-C H-bond ticks on the flanking shoulder during B1 seal!
    if (mode === 'seal' && bondProg > 0.2) {
      const midY = (geneY + 12 + plasY - 12) / 2;
      ctx.save();
      ctx.strokeStyle = c.good;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (const dx of [-7, 0, 7]) {
        ctx.beginPath();
        ctx.moveTo(106 + dx, midY - 10);
        ctx.lineTo(106 + dx, midY + 10);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw the 4 gene base tiles and 4 plasmid base tiles
    for (let i = 0; i < 4; i++) {
      this._drawBaseTile(ctx, c, pal, GENE_BASES[i], BASE_XS[i], geneY, false);
      this._drawBaseTile(ctx, c, pal, plasBases[i], BASE_XS[i], plasY, mode === 'mismatch');
    }

    // Subtle animated restriction jaws opening the cut in early B0
    if (mode === 'apart' && prog < 0.78) {
      const jawAlpha = 1 - clamp01((prog - 0.5) / 0.28);
      ctx.save();
      ctx.globalAlpha *= jawAlpha;
      drawRestrictionEnzyme(ctx, 228, 228, 66, { cutT: clamp01(prog / 0.45), angle: -0.25 }, c);
      ctx.restore();
    }

    // Clear pills inside the overhang panel (zero overlap, >= 25px, inkOn contrast)
    const topLabel = mode === 'mismatch' ? 'Enzyme 1 end' : mode === 'seal' ? 'Matched ends' : 'Gene end';
    pill(ctx, c, topLabel, px + pw / 2, 88, {
      size: 25,
      align: 'center',
      bg: pal.gene,
      ink: inkOn(c, pal.gene),
    });

    if (mode === 'mismatch' && prog > 0.42) {
      const nmAlpha = clamp01((prog - 0.42) / 0.25);
      pill(ctx, c, 'No match', px + pw / 2, 248, {
        size: 25,
        align: 'center',
        bg: c.bad,
        ink: inkOn(c, c.bad),
        alpha: nmAlpha,
      });
    }

    const botLabel = mode === 'mismatch'
      ? 'Enzyme 2 end'
      : mode === 'seal' ? 'A–T / G–C pairs' : 'Plasmid end';
    const botBg = mode === 'mismatch' ? c.s4 : mode === 'seal' ? c.good : pal.plasmid;
    pill(ctx, c, botLabel, px + pw / 2, 374, {
      size: 25,
      align: 'center',
      bg: botBg,
      ink: inkOn(c, botBg),
    });
  }

  _drawRingPanel(ctx, c, pal, prog) {
    const px = 378, py = 64, pw = 284, ph = 338;
    const mode = this._viewMode;
    const panelAccent = mode === 'mismatch' ? c.bad : mode === 'seal' ? c.good : pal.plasmid;
    drawCard(ctx, c, px, py, pw, ph, 1, { accent: panelAccent });

    const rcx = 520;
    const rcy = 238;
    const ringSize = 186;

    let cutT = 1;
    let insertT = 0.16;
    let sealT = 0;
    let recomb = false;

    if (mode === 'apart') {
      // B0: plasmid opens its gap while cut gene hovers clearly apart above the mouth
      cutT = lerp(0.28, 1, easeOut3(clamp01(prog / 0.65)));
      insertT = 0.15;
      sealT = 0;
    } else if (mode === 'seal') {
      // B1: gene slides smoothly INSIDE the plasmid gap, then ligase seals one continuous circle
      cutT = 1;
      insertT = lerp(0.15, 1, inOutSine(clamp01(prog / 0.48)));
      sealT = inOutSine(clamp01((prog - 0.48) / 0.44));
      recomb = sealT >= 0.99;
    } else {
      // B2 / diff-enzyme: gene tries to dock into mismatched gap and bounces back out!
      cutT = 1;
      const push = inOutSine(clamp01(prog / 0.42));
      const recoil = inOutSine(clamp01((prog - 0.46) / 0.44));
      insertT = lerp(0.16, 0.78, push) - lerp(0, 0.56, recoil);
      sealT = 0;
    }

    const ring = drawPlasmidRing(ctx, rcx, rcy, ringSize, {
      cutT,
      insertT,
      sealT,
      match: mode !== 'mismatch',
      recombinant: recomb,
      ringColor: mode === 'mismatch' ? c.s4 : pal.plasmid,
      geneColor: pal.gene,
      glow: mode === 'seal' && sealT > 0.3,
    }, c);

    // Enzyme actors synced cleanly to each beat
    if (mode === 'apart') {
      const clampT = clamp01(prog / 0.55);
      const jawX = lerp(rcx, 608, easeOut3(clamp01((prog - 0.45) / 0.55)));
      const jawY = lerp(ring.top.y - 2, 114, easeOut3(clamp01((prog - 0.45) / 0.55)));
      drawRestrictionEnzyme(ctx, jawX, jawY, 56, { cutT: clampT, angle: 0.45 }, c);
    } else if (mode === 'seal') {
      // DNA ligase glides across left lip -> right lip closing the seam, then parks cleanly
      let lx = 608;
      let ly = 120;
      let clasp = 0.15;
      if (prog > 0.42 && prog < 0.72) {
        const u = inOutSine((prog - 0.42) / 0.3);
        lx = lerp(608, ring.leftLip.x - 2, u);
        ly = lerp(120, ring.leftLip.y - 6, u);
        clasp = lerp(0.15, 0.95, u);
      } else if (prog >= 0.72 && prog < 0.92) {
        const u = inOutSine((prog - 0.72) / 0.2);
        lx = lerp(ring.leftLip.x - 2, ring.rightLip.x + 2, u);
        ly = lerp(ring.leftLip.y - 6, ring.rightLip.y - 6, u);
        clasp = 1;
      } else if (prog >= 0.92) {
        const u = easeOut3((prog - 0.92) / 0.08);
        lx = lerp(ring.rightLip.x + 2, 608, u);
        ly = lerp(ring.rightLip.y - 6, 122, u);
        clasp = 0.85;
      }
      drawLigase(ctx, lx, ly, 58, { sealT: clasp, angle: 0.4, glow: sealT > 0.15 && sealT < 0.95 }, c);
    } else {
      // B2 / diff-enzyme: DNA ligase sits visibly idle in the lower-right corner, clear of ring
      ctx.save();
      ctx.globalAlpha = 0.76;
      drawLigase(ctx, 616, 314, 52, { sealT: 0, angle: -0.4 }, c);
      ctx.restore();
    }

    // Bottom status pill inside right panel (size 25, inkOn contrast)
    const ringLabel = mode === 'mismatch'
      ? 'Ligase idle'
      : mode === 'seal' ? 'One sealed ring' : 'Open plasmid';
    const ringBg = mode === 'mismatch' ? c.s6 : mode === 'seal' ? c.good : pal.plasmid;
    pill(ctx, c, ringLabel, px + pw / 2, 374, {
      size: 25,
      align: 'center',
      bg: ringBg,
      ink: inkOn(c, ringBg),
    });
  }
}
