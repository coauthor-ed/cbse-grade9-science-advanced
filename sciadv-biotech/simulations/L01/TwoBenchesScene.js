// TwoBenchesScene.js - Dual role scene:
// 1) blk-l01-s02 (poe-predict@1, role: "setup"): Spoiler-free symmetrical kitchen & lab benches
//    (NO DNA gel plate, NO Traditional/Modern tags, NO 1973, NO gene-cut spoiler).
// 2) blk-l01-s03 (content-block@1, poeRole: "explain", 3 beats): Living bacteria active on both
//    benches -> external steering & selective breeding vs animated gene transfer into DNA loop ->
//    Traditional vs Modern (1973).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, rr, font, mix, alpha, lighten, darken, inkOn, clamp01, lerp, inOutSine,
  drawBackdrop, drawBench, drawShadow,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, isDay, bioPalette, cushionBody, focusGlow,
  drawBacterium, drawDnaStrand, drawPlasmidRing, drawRestrictionEnzyme,
  drawLigase, drawScaleBadge, drawProcessArrow, drawRicePlant,
} from '../shared/index.js';

const H = 430;
const BENCH_Y = 336;
const ANIM_B0 = 1.8;
const ANIM_B1 = 2.8;
const ANIM_B2 = 1.9;

const MAP_SETUP = [
  [{ idx: 0, dwellMs: null }],
];

const MAP_EXPLAIN = [
  [{ idx: 0, dwellMs: null }], // B0: living bacteria on both benches
  [{ idx: 1, dwellMs: null }], // B1: steering/breeding vs animated gene transfer into DNA loop
  [{ idx: 2, dwellMs: null }], // B2: Traditional vs Modern (1973)
];

export class TwoBenchesScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static IRIS = false;
  static NOTE_STAGE = -1;
  static BEAT_MAPS = {
    1: MAP_SETUP,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
    3: MAP_EXPLAIN,
  };
  static BEAT_STEP_MAP = MAP_EXPLAIN;
  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay' },
  ];
  static ARIA_LABEL = 'Side-by-side kitchen bench and laboratory bench. On the predict slide both benches appear symmetrically with living cells and no labels. On the explain slide, bacteria appear on both benches, then gene cutting and joining into a circular DNA loop animates on the lab bench to separate traditional from modern biotechnology.';

  async setup() {
    this._animElapsed = 0;
    this._animDur = 0;
    this._playCount = 0;
    await super.setup();
  }

  _isReducedMotion() {
    return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  _isSetupMount() {
    return (
      this.hostRole === 'setup'
      || this.beatCount === 1
      || this.beatCount === Number.MAX_SAFE_INTEGER
      || this.stage === Number.MAX_SAFE_INTEGER
    );
  }

  _stageClamped() {
    if (this._isSetupMount()) return 0;
    return Math.max(0, Math.min(2, this.stage | 0));
  }

  isControlHidden(id) {
    if (id === 'replay' && this._isSetupMount()) return true;
    return false;
  }

  _startAnim(durSec) {
    this._animDur = durSec;
    this._animElapsed = 0;
    if (this._isReducedMotion()) {
      this._animElapsed = durSec;
    } else {
      this.animateFor(durSec * 1000 + 350);
    }
  }

  enter() {
    if (this._isSetupMount()) {
      this._animDur = 0;
      this._animElapsed = 0;
      return;
    }
    const st = this._stageClamped();
    if (st === 0) this._startAnim(ANIM_B0);
    else if (st === 1) this._startAnim(ANIM_B1);
    else this._startAnim(ANIM_B2);
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      this._playCount += 1;
      const st = this._stageClamped();
      const dur = st === 1 ? ANIM_B1 : (st === 2 ? ANIM_B2 : ANIM_B0);
      this._startAnim(dur);
    }
  }

  update(dt) {
    if (this._animDur > 0 && this._animElapsed < this._animDur) {
      this._animElapsed = Math.min(this._animDur, this._animElapsed + dt);
    }
  }

  busy() {
    return this._animDur > 0 && this._animElapsed < this._animDur;
  }

  narrParts() {
    const setup = this._isSetupMount();
    const st = this._stageClamped();
    if (!setup && st === 1) {
      return {
        'kitchen-bench': [14, 16, 266, 398],
        'lab-bench': [292, 16, 374, 398],
        'gene-transfer': [296, 18, 368, 394],
      };
    }
    return {
      'kitchen-bench': [14, 16, 316, 398],
      'lab-bench': [350, 16, 316, 398],
      'gene-transfer': [358, 72, 300, 266],
    };
  }

  testState() {
    const setup = this._isSetupMount();
    const st = this._stageClamped();
    const progress = this._animDur > 0 ? Number(clamp01(this._animElapsed / this._animDur).toFixed(2)) : 1;
    return {
      setupMode: setup,
      spoilerFree: setup,
      stage: st,
      progress,
      showsGeneTransfer: !setup && st >= 1,
      shows1973: !setup && st === 2,
      playCount: this._playCount,
    };
  }

  _solidStyle(c, col) {
    const day = isDay(c);
    const bg = day ? darken(col, col === c.accent ? 0.1 : 0.34) : col;
    const fg = day ? c.bgSurface : inkOn(c, bg);
    return { bg, fg };
  }

  _drawScale(ctx, c, x, y) {
    const st = this._solidStyle(c, c.s1);
    return drawScaleBadge(ctx, x, y, 26, { label: 'zoomed in', align: 'center', bg: st.bg, ink: st.fg }, c);
  }

  _drawPill(ctx, c, text, cx, cy, bg, fg, px = 25, padX = 14, h = 38) {
    ctx.save();
    ctx.font = font(c, 700, px, true);
    const tw = ctx.measureText(text).width;
    const pw = tw + padX * 2;
    const x = cx - pw / 2;
    const y = cy - h / 2;
    rr(ctx, x, y, pw, h, h / 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = darken(bg, 0.34);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 1);
    ctx.restore();
  }

  _drawKitchenProps(ctx, c, pal, cx, baseY, scale = 1) {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);

    // Curd bowl (left)
    drawShadow(ctx, c, -62, 3, 46, 9, 0.7);
    const curdCol = mix(pal.riceWhite, c.gold, 0.28);
    ctx.beginPath();
    ctx.ellipse(-62, -40, 38, 12, 0, Math.PI, TAU);
    ctx.fillStyle = curdCol;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-104, -40);
    ctx.bezierCurveTo(-104, 4, -20, 4, -20, -40);
    ctx.closePath();
    ctx.fillStyle = pal.ceramic;
    ctx.fill();
    ctx.strokeStyle = darken(pal.ceramic, 0.42);
    ctx.lineWidth = 2.4;
    ctx.stroke();
    cushionBody(ctx, -108, -46, 92, 11, 5, lighten(pal.ceramic, 0.16), { lw: 2 });

    // Risen dough bowl (middle)
    const doughCol = mix(pal.riceWhite, c.s2, 0.24);
    const bowlB = mix(c.s5, c.s7, 0.35);
    drawShadow(ctx, c, 28, 3, 44, 9, 0.7);
    ctx.beginPath();
    ctx.ellipse(28, -36, 40, 34, 0, Math.PI, TAU);
    ctx.fillStyle = doughCol;
    ctx.fill();
    ctx.strokeStyle = darken(doughCol, 0.38);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -36);
    ctx.bezierCurveTo(-12, 4, 68, 4, 68, -36);
    ctx.closePath();
    ctx.fillStyle = bowlB;
    ctx.fill();
    ctx.strokeStyle = darken(bowlB, 0.42);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Small kanji jar (right)
    drawShadow(ctx, c, 102, 3, 28, 8, 0.65);
    rr(ctx, 78, -68, 48, 66, 12);
    ctx.fillStyle = alpha(c.glass, 0.38);
    ctx.fill();
    rr(ctx, 82, -52, 40, 46, 8);
    ctx.fillStyle = alpha(mix(c.s4, c.s6, 0.45), 0.78);
    ctx.fill();
    rr(ctx, 78, -68, 48, 66, 12);
    ctx.strokeStyle = darken(c.glass, 0.44);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    cushionBody(ctx, 83, -78, 38, 12, 5, pal.steel, { lw: 2 });
    ctx.restore();
  }

  _drawLabProps(ctx, c, pal, cx, baseY, scale = 1) {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);

    // Compact steel lab vessel (left)
    drawShadow(ctx, c, -40, 3, 52, 10, 0.72);
    cushionBody(ctx, -84, -110, 88, 108, 16, pal.steel, { side: true, lw: 2.5 });
    // Observation window showing warm broth
    rr(ctx, -64, -76, 48, 44, 10);
    ctx.fillStyle = mix(pal.broth, c.gold, 0.25);
    ctx.fill();
    ctx.strokeStyle = darken(pal.steel, 0.42);
    ctx.lineWidth = 2.2;
    ctx.stroke();
    // Lid + top port
    cushionBody(ctx, -68, -124, 56, 16, 7, darken(pal.steel, 0.14), { lw: 2.2 });
    cushionBody(ctx, -48, -138, 16, 16, 5, darken(pal.steel, 0.24), { lw: 2 });

    // Plain glass vial (unlabeled on s02 setup; clean insulin vial shape, NO DNA markings!)
    drawShadow(ctx, c, 66, 3, 30, 8, 0.68);
    rr(ctx, 40, -76, 52, 74, 12);
    ctx.fillStyle = alpha(c.glass, 0.36);
    ctx.fill();
    rr(ctx, 45, -48, 42, 42, 8);
    ctx.fillStyle = alpha(c.water, 0.52);
    ctx.fill();
    rr(ctx, 40, -76, 52, 74, 12);
    ctx.strokeStyle = darken(c.glass, 0.44);
    ctx.lineWidth = 2.4;
    ctx.stroke();
    // Specular streak
    ctx.fillStyle = alpha(lighten(c.glass, 0.7), 0.75);
    rr(ctx, 47, -68, 7, 54, 3);
    ctx.fill();
    // Metallic crimp cap
    cushionBody(ctx, 48, -92, 36, 18, 6, pal.steel, { lw: 2.2 });
    ctx.restore();
  }

  _drawPanelFrame(ctx, c, x, y, w, h, borderCol, fillTint) {
    rr(ctx, x, y, w, h, 20);
    ctx.fillStyle = fillTint;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 2.6;
    ctx.stroke();
  }

  _drawSetupView(ctx, c, pal) {
    // Symmetrical, 100% spoiler-free predict setup for blk-l01-s02
    const cardBg = c.bgSurface;
    const neutralBorder = darken(c.stroke, 0.12);

    this._drawPanelFrame(ctx, c, 18, 18, 310, 394, neutralBorder, cardBg);
    this._drawPanelFrame(ctx, c, 352, 18, 310, 394, neutralBorder, cardBg);

    // Symmetrical benches inside each card
    drawBench(ctx, c, 30, 316, BENCH_Y, { thick: 16, h: 64 });
    drawBench(ctx, c, 364, 650, BENCH_Y, { thick: 16, h: 64 });

    // Neutral headers (same style on both sides — zero hinting!)
    this._drawPill(ctx, c, 'Kitchen bench', 173, 54, c.bgDeep, c.label, 26, 16, 42);
    this._drawPill(ctx, c, 'Lab bench', 507, 54, c.bgDeep, c.label, 26, 16, 42);

    // Identical subtle "Living cells" pill on both sides
    const sharedBg = mix(c.s3, c.bgSurface, 0.78);
    this._drawPill(ctx, c, 'Living cells', 173, 114, sharedBg, c.label, 25, 14, 38);
    this._drawPill(ctx, c, 'Living cells', 507, 114, sharedBg, c.label, 25, 14, 38);

    // Vessels at rest
    this._drawKitchenProps(ctx, c, pal, 168, BENCH_Y, 0.92);
    this._drawLabProps(ctx, c, pal, 502, BENCH_Y, 0.94);

    // Short neutral product labels at bottom
    this._drawPill(ctx, c, 'Curd · Dough · Kanji', 173, 376, c.bgSurface, c.label, 25, 12, 38);
    this._drawPill(ctx, c, 'Vessel · Insulin vial', 507, 376, c.bgSurface, c.label, 25, 12, 38);
  }

  _drawExplainBeat0(ctx, c, pal, u) {
    // B0: Living bacteria active on both benches (shared definition of biotechnology)
    const cardBg = c.bgSurface;
    this._drawPanelFrame(ctx, c, 18, 18, 310, 394, c.s3, cardBg);
    this._drawPanelFrame(ctx, c, 352, 18, 310, 394, c.s3, cardBg);

    drawBench(ctx, c, 30, 316, BENCH_Y, { thick: 16, h: 64 });
    drawBench(ctx, c, 364, 650, BENCH_Y, { thick: 16, h: 64 });

    const greenSt = this._solidStyle(c, c.s3);
    this._drawPill(ctx, c, 'Kitchen bench', 173, 52, greenSt.bg, greenSt.fg, 26, 16, 42);
    this._drawPill(ctx, c, 'Lab bench', 507, 52, greenSt.bg, greenSt.fg, 26, 16, 42);

    // Zoomed active bacteria medallion on BOTH benches
    const wave = u * 3.2;
    const medBg = pal.day ? mix(c.s7, c.bgDeep, 0.84) : darken(c.bgDeep, 0.25);
    const drawMedallion = (mx, my) => {
      const glowA = inOutSine(u);
      if (glowA > 0.005) {
        ctx.save();
        ctx.globalAlpha = glowA;
        focusGlow(ctx, () => {
          ctx.beginPath();
          ctx.ellipse(mx, my, 92, 42, 0, 0, TAU);
        }, c.s3, 6);
        ctx.restore();
      }
      ctx.beginPath();
      ctx.ellipse(mx, my, 92, 42, 0, 0, TAU);
      ctx.fillStyle = medBg;
      ctx.fill();
      ctx.strokeStyle = c.s3;
      ctx.lineWidth = 2.8;
      ctx.stroke();
      drawBacterium(ctx, mx - 34, my - 4, 58, { angle: -0.18, plasmids: 1, waveT: wave }, c);
      drawBacterium(ctx, mx + 36, my + 8, 54, { angle: 0.22, plasmids: 1, waveT: wave + 1.2 }, c);
    };
    drawMedallion(173, 152);
    drawMedallion(507, 152);
    this._drawScale(ctx, c, 340, 102);

    // Vessels below
    this._drawKitchenProps(ctx, c, pal, 168, BENCH_Y, 0.82);
    this._drawLabProps(ctx, c, pal, 502, BENCH_Y, 0.84);

    // Unified takeaway banner on counter front
    this._drawPill(ctx, c, 'Living cells work', 173, 376, c.bgSurface, c.label, 25, 12, 38);
    this._drawPill(ctx, c, 'Living cells work', 507, 376, c.bgSurface, c.label, 25, 12, 38);
  }

  _drawExplainBeat1(ctx, c, pal, u) {
    // B1: Left = kitchen/farm steering + selective breeding; Right = hero animated gene transfer!
    const cardBg = c.bgSurface;
    this._drawPanelFrame(ctx, c, 16, 16, 260, 398, darken(c.s2, 0.12), cardBg);
    this._drawPanelFrame(ctx, c, 292, 16, 372, 398, c.accent, cardBg);

    // --- LEFT PANEL: Kitchen & farm (external steering + selective breeding) ---
    const steerSt = this._solidStyle(c, c.s2);
    this._drawPill(ctx, c, 'Steer & breed', 146, 48, steerSt.bg, steerSt.fg, 26, 16, 42);

    // Warmth & time steering icon card
    drawBench(ctx, c, 28, 264, 224, { thick: 12, h: 14 });
    this._drawKitchenProps(ctx, c, pal, 146, 224, 0.68);
    // Warmth wavy lines rising softly during animation
    const warmY = lerp(6, 0, inOutSine(u));
    ctx.save();
    ctx.strokeStyle = c.flame;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const wx = 104 + i * 42;
      ctx.beginPath();
      ctx.moveTo(wx, 124 + warmY);
      ctx.quadraticCurveTo(wx - 7, 112 + warmY, wx, 100 + warmY);
      ctx.stroke();
    }
    ctx.restore();

    // Selective breeding visual: two leafy rice sprigs -> taller fuller selected rice crop
    drawRicePlant(ctx, 64, 336, 66, { goldT: 0, stems: 2 }, c);
    drawRicePlant(ctx, 118, 336, 66, { goldT: 0.55, stems: 2 }, c);
    drawProcessArrow(ctx, 146, 304, 40, { progress: clamp01(u * 1.4), color: c.s3, width: 10 }, c);
    drawRicePlant(ctx, 222, 338, 82, { goldT: 1, stems: 3 }, c);

    this._drawPill(ctx, c, 'Warmth · Breeding', 146, 378, c.bgDeep, c.label, 25, 12, 38);

    // --- RIGHT PANEL: Hero animated Gene Transfer ---
    const modSt = this._solidStyle(c, c.accent);
    this._drawPill(ctx, c, 'Move a chosen gene', 478, 48, modSt.bg, modSt.fg, 26, 16, 42);
    this._drawScale(ctx, c, 478, 96);

    // Phase timings: cut (0..0.38) -> arrow + slide in (0.35..0.74) -> close loop (0.72..1.0)
    const cutT = inOutSine(clamp01(u / 0.38));
    const arrowT = inOutSine(clamp01((u - 0.32) / 0.34));
    const insertT = inOutSine(clamp01((u - 0.38) / 0.36));
    const sealT = inOutSine(clamp01((u - 0.72) / 0.28));

    // Donor DNA strand being cut on left of lab panel
    const dnaX = 378;
    const dnaY = 220;
    drawDnaStrand(ctx, dnaX, dnaY, 134, {
      height: 126,
      angle: Math.PI / 2,
      pairs: 8,
      geneRange: [0.3, 0.7],
      cutT,
      excise: false,
      mode: 'ladder',
      glow: u < 0.42,
    }, c);

    // Cutting jaws clamping on DNA during cut phase
    const jawAlpha = 1 - clamp01((u - 0.45) / 0.18);
    if (jawAlpha > 0.04) {
      ctx.save();
      ctx.globalAlpha = jawAlpha;
      drawRestrictionEnzyme(ctx, dnaX + 36, dnaY - 26, 48, { cutT, angle: -0.35, glow: u < 0.38 }, c);
      ctx.restore();
    }

    // Directional arrow from cut gene to bacterial DNA loop
    drawProcessArrow(ctx, 420, 220, 72, { progress: arrowT, color: pal.gene, width: 12 }, c);

    // Circular bacterial DNA loop receiving the gene and closing
    const ringX = 568;
    const ringY = 220;
    if (sealT > 0.01) {
      ctx.save();
      ctx.globalAlpha = sealT;
      focusGlow(ctx, () => {
        ctx.beginPath();
        ctx.arc(ringX, ringY, 64, 0, TAU);
      }, c.accent, 8);
      ctx.restore();
    }
    drawPlasmidRing(ctx, ringX, ringY, 124, {
      cutT: clamp01(cutT * 1.15),
      insertT,
      sealT,
      match: true,
      recombinant: sealT > 0.85,
      glow: insertT > 0.2,
    }, c);

    // Joining clasp closing the ring in phase 3
    if (sealT > 0.05) {
      drawLigase(ctx, ringX + 52, ringY - 44, 46, { sealT, angle: 0.3, glow: sealT < 0.95 }, c);
    }

    // L01-safe labels (NO "plasmid", "restriction", "ligase", "enzyme"!)
    this._drawPill(ctx, c, 'Cut gene', 376, 324, c.bgDeep, c.label, 25, 12, 36);
    this._drawPill(ctx, c, 'DNA loop', 568, 324, c.bgDeep, c.label, 25, 12, 36);
    this._drawPill(ctx, c, 'Gene joined inside loop', 478, 378, c.bgSurface, c.label, 25, 12, 38);
  }

  _drawExplainBeat2(ctx, c, pal, u) {
    // B2: Traditional (steer/breed natural cells) vs Modern (1973 deliberate gene transfer)
    const cardBg = c.bgSurface;
    const ease = inOutSine(u);
    this._drawPanelFrame(ctx, c, 18, 18, 310, 394, c.s3, cardBg);
    this._drawPanelFrame(ctx, c, 352, 18, 310, 394, c.accent, cardBg);

    // Top branch headers
    const tradSt = this._solidStyle(c, c.s3);
    const modSt = this._solidStyle(c, c.accent);
    this._drawPill(ctx, c, 'Traditional', 173, 52, tradSt.bg, tradSt.fg, 26, 18, 42);
    this._drawPill(ctx, c, 'Modern · 1973', 507, 52, modSt.bg, modSt.fg, 26, 18, 42);

    // Left: Natural cell + kitchen bench
    drawBench(ctx, c, 30, 316, BENCH_Y, { thick: 16, h: 64 });
    this._drawKitchenProps(ctx, c, pal, 168, BENCH_Y, 0.82);
    drawBacterium(ctx, 173, 172, 92, { angle: -0.08, plasmids: 1, recombinant: false, waveT: ease * 2.4 }, c);
    this._drawPill(ctx, c, 'Steer natural cells', 173, 376, c.bgSurface, c.label, 25, 12, 38);

    // Right: Recombinant DNA loop + lab bench
    drawBench(ctx, c, 364, 650, BENCH_Y, { thick: 16, h: 64 });
    this._drawLabProps(ctx, c, pal, 502, BENCH_Y, 0.8);
    if (ease > 0.01) {
      ctx.save();
      ctx.globalAlpha = ease;
      focusGlow(ctx, () => {
        ctx.beginPath();
        ctx.arc(507, 178, 45, 0, TAU);
      }, c.accent, 8);
      ctx.restore();
    }
    drawPlasmidRing(ctx, 507, 178, 90, {
      cutT: 1,
      insertT: lerp(0.55, 1, ease),
      sealT: ease,
      match: true,
      recombinant: true,
      glow: true,
    }, c);
    this._drawScale(ctx, c, 507, 99);
    this._drawPill(ctx, c, 'Move chosen genes', 507, 376, c.bgSurface, c.label, 25, 12, 38);
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    drawBackdrop(ctx, c, 'lab', { t: 0 });

    if (this._isSetupMount()) {
      this._drawSetupView(ctx, c, pal);
      return;
    }
    const st = this._stageClamped();
    const u = this._animDur > 0 ? clamp01(this._animElapsed / this._animDur) : 1;
    if (st === 0) this._drawExplainBeat0(ctx, c, pal, u);
    else if (st === 1) this._drawExplainBeat1(ctx, c, pal, u);
    else this._drawExplainBeat2(ctx, c, pal, u);
  }
}
