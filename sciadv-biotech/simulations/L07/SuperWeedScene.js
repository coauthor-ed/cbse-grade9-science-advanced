// SuperWeedScene.js - L07 blk-l07-s01 (3-beat Canvas SimScene, pure pollen gene flow, zero s02 spoiler)
// B0 (Year 0): herbicide spray sweeps field; GM crop stays healthy while ordinary edge weeds clear to 100% killed.
// B1 (Year 0 -> 1): wind carries golden pollen arcs from GM crop flowers to closely related wild plant at boundary;
//                   hybrid seeds light up with the herbicide-tolerance gene-ring tag.
// B2 (Year 1 -> 5): hybrid descendants spread inward as super-weeds; Weeds killed drops 100% -> 28%, spray 1x -> 4x.
// CONTINUOUS = false; CONTROLS_IN_SIGHT = true; theme tokens ONLY; >= 26 design px text on 680x420.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, alpha, darken, inkOn, pill, drawBackdrop, drawCard,
  clamp01, lerp, inOutSine, rr, font, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc, cushionPath, focusGlow,
  drawCottonPlant,
} from '../shared/index.js';

const W = 680;
const H = 420;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

// Deterministic year model matching blk-l07-s01 prose exactly (Year 0: 100%, 1x; Year 5: 28%, 4x).
const YEAR_STATS = [
  { kill: 100, passes: 1, superCount: 0 },
  { kill: 95,  passes: 1, superCount: 1 },
  { kill: 78,  passes: 2, superCount: 4 },
  { kill: 58,  passes: 3, superCount: 8 },
  { kill: 42,  passes: 3, superCount: 13 },
  { kill: 28,  passes: 4, superCount: 18 },
];

// Precomputed field layout positions (left/centre GM crop rows, right wild boundary, inward super-weed spots)
const CROP_POS = [
  { x: 76,  y: 196, s: 88 },
  { x: 164, y: 196, s: 88 },
  { x: 252, y: 196, s: 88 },
  { x: 340, y: 196, s: 88 },
  { x: 112, y: 274, s: 96 },
  { x: 204, y: 274, s: 96 },
  { x: 296, y: 274, s: 96 },
  { x: 378, y: 274, s: 96 },
];

const EDGE_WEEDS = [
  { x: 472, y: 188, s: 56, hybrid: false },
  { x: 540, y: 196, s: 64, hybrid: true },  // closely related wild plant catching pollen in Year 1
  { x: 610, y: 190, s: 54, hybrid: false },
  { x: 492, y: 252, s: 58, hybrid: false },
  { x: 568, y: 262, s: 60, hybrid: false },
  { x: 626, y: 256, s: 54, hybrid: false },
];

// Inward super-weed invasion spots (sorted from boundary leftward into field gaps)
const SUPER_SPOTS = [
  { x: 540, y: 196, yr: 1.0, s: 66 },
  { x: 506, y: 220, yr: 1.5, s: 54 },
  { x: 584, y: 222, yr: 1.7, s: 54 },
  { x: 468, y: 202, yr: 2.0, s: 56 },
  { x: 454, y: 252, yr: 2.2, s: 56 },
  { x: 528, y: 270, yr: 2.5, s: 58 },
  { x: 608, y: 264, yr: 2.6, s: 54 },
  { x: 424, y: 212, yr: 2.9, s: 54 },
  { x: 416, y: 266, yr: 3.1, s: 56 },
  { x: 376, y: 212, yr: 3.3, s: 52 },
  { x: 334, y: 240, yr: 3.6, s: 54 },
  { x: 294, y: 216, yr: 3.9, s: 52 },
  { x: 254, y: 248, yr: 4.1, s: 54 },
  { x: 212, y: 218, yr: 4.3, s: 52 },
  { x: 170, y: 250, yr: 4.5, s: 54 },
  { x: 132, y: 220, yr: 4.7, s: 50 },
  { x: 348, y: 280, yr: 4.8, s: 52 },
  { x: 242, y: 282, yr: 4.95, s: 52 },
];

// Seeded pollen arc definitions (GM crop flower -> wild relative at x:540, y:162)
const POLLEN_ARCS = (() => {
  const rng = mulberry32(41);
  const srcs = [
    { x: 340, y: 124 },
    { x: 252, y: 124 },
    { x: 378, y: 192 },
    { x: 296, y: 192 },
  ];
  const out = [];
  for (let i = 0; i < 14; i++) {
    const src = srcs[i % srcs.length];
    out.push({
      sx: src.x + (rng() - 0.5) * 18,
      sy: src.y + (rng() - 0.5) * 12,
      tx: 534 + (rng() - 0.5) * 26,
      ty: 152 + (rng() - 0.5) * 24,
      lift: 42 + rng() * 38,
      delay: (i / 14) * 0.42,
      r: 4.4 + rng() * 2.2,
    });
  }
  return out;
})();

function statsAt(yr) {
  const clamped = Math.max(0, Math.min(5, yr));
  const lo = Math.floor(clamped);
  const hi = Math.min(5, lo + 1);
  const f = clamped - lo;
  const a = YEAR_STATS[lo];
  const b = YEAR_STATS[hi];
  return {
    kill: Math.round(lerp(a.kill, b.kill, f)),
    passes: f < 0.5 ? a.passes : b.passes,
    superCount: Math.round(lerp(a.superCount, b.superCount, f)),
  };
}

export class SuperWeedScene extends SimScene {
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
  static ARIA_LABEL = 'Herbicide-tolerant GM crop field over five seasons: Year 0 spray clears 100% of ordinary edge weeds while the crop stays healthy; Year 1 wind carries golden pollen from GM crop flowers to a closely related wild plant forming hybrid seeds; by Year 5 resistant super-weeds spread inward as weed kill rate drops to 28% and spray passes rise to 4.';
  static CONTROLS = [
    { type: 'slider', id: 'year', label: 'Year', min: 0, max: 5, step: 1, value: 0 },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._targetYear = 0;
    this._fromYear = 0;
    this._dispYear = 0;
    this._animT = 0;
    this._animDur = 2.0;
    this._animKind = 'spray'; // 'spray' | 'pollen' | 'spread'
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'gm-crop': [18, 60, 386, 236],
      'edge-weeds': [414, 60, 248, 236],
      'pollen-drift': [236, 54, 286, 138],
      'hybrid-weed': [468, 108, 152, 136],
      'super-weed': [108, 154, 536, 142],
      'kill-meter': [346, 306, 318, 102],
    };
  }

  enter(stage) {
    this._animT = 0;
    if (stage === 0) {
      this._fromYear = 0;
      this._targetYear = 0;
      this._dispYear = 0;
      this._animKind = 'spray';
      this._animDur = 2.0;
    } else if (stage === 1) {
      this._fromYear = 0;
      this._targetYear = 1;
      this._dispYear = 0;
      this._animKind = 'pollen';
      this._animDur = 2.2;
    } else {
      this._fromYear = 1;
      this._targetYear = 5;
      this._dispYear = 1;
      this._animKind = 'spread';
      this._animDur = 2.4;
    }
    this.animateFor(this._animDur * 1000 + 350);
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'year') return Math.round(this._targetYear);
    return super.getControlValue(id);
  }

  onControlChange(id, val) {
    if (!this._guard(id)) return;
    if (id === 'year') {
      const nextYr = Math.max(0, Math.min(5, Math.round(Number(val) || 0)));
      this._fromYear = this._dispYear;
      this._targetYear = nextYr;
      this._animT = 0;
      if (nextYr === 0) {
        this._animKind = 'spray';
        this._animDur = 1.6;
      } else if (nextYr === 1 && this._fromYear < 1) {
        this._animKind = 'pollen';
        this._animDur = 1.8;
      } else {
        this._animKind = 'spread';
        this._animDur = 1.4;
      }
      this.animateFor(this._animDur * 1000 + 300);
      this.requestUiUpdate?.();
    } else if (id === 'replay') {
      this._animT = 0;
      if (this._targetYear === 0) {
        this._fromYear = 0;
        this._animKind = 'spray';
        this._animDur = 2.0;
      } else if (this._targetYear === 1) {
        this._fromYear = 0;
        this._dispYear = 0;
        this._animKind = 'pollen';
        this._animDur = 2.2;
      } else {
        this._fromYear = 1;
        this._dispYear = 1;
        this._animKind = 'spread';
        this._animDur = 2.2;
      }
      this.animateFor(this._animDur * 1000 + 350);
    }
  }

  update(dt) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + dt);
      const ease = inOutSine(clamp01(this._animT / Math.max(0.01, this._animDur)));
      this._dispYear = lerp(this._fromYear, this._targetYear, ease);
    } else {
      this._dispYear = this._targetYear;
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  testState() {
    const st = statsAt(this._dispYear);
    return {
      stage: this.stage,
      year: Math.round(this._dispYear * 10) / 10,
      targetYear: this._targetYear,
      killPct: st.kill,
      passes: st.passes,
      superCount: st.superCount,
      cropIntact: true,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    const ease = inOutSine(u);
    const yr = this._dispYear;
    const st = statsAt(yr);

    drawBackdrop(ctx, c, 'field', { t: 0 });

    // Field soil bed (left GM crop field + right wild edge boundary)
    this._drawFieldBed(ctx, c, pal);

    // Spray boom progress (sweeps during Year 0 spray and during Year 1->5 spread passes)
    let boomX = -999;
    let sprayActive = false;
    if (this._animKind === 'spray') {
      const su = clamp01(u / 0.82);
      if (su > 0 && su < 0.99) {
        sprayActive = true;
        boomX = lerp(38, 646, inOutSine(su));
      }
    } else if (this._animKind === 'spread' && u < 0.92 && this._targetYear >= 2) {
      const sweepPhase = (u * 3) % 1;
      sprayActive = true;
      boomX = lerp(48, 636, inOutSine(sweepPhase));
    }

    // Back row of GM crops (always healthy and untouched by herbicide)
    for (let i = 0; i < 4; i++) {
      const cp = CROP_POS[i];
      drawCottonPlant(ctx, cp.x, cp.y, cp.s, { damaged: false, btGlow: false, bolls: 3 }, c);
      this._drawCropBlossom(ctx, cp.x + 12, cp.y - cp.s * 0.64, c, yr >= 0.15 && yr <= 1.8);
    }

    // Ordinary wild edge weeds (cleared smoothly behind spray boom in Year 0; hybrid plant stays in Year 1+)
    const sprayCleared = this._animKind === 'spray' ? clamp01((u - 0.15) / 0.7) : (yr < 0.4 ? 1 : 0.85);
    for (const wd of EDGE_WEEDS) {
      if (wd.hybrid && yr >= 0.45) {
        // Drawn as the hybrid plant below
        continue;
      }
      const passed = sprayActive ? clamp01((boomX - (wd.x - 30)) / 60) : sprayCleared;
      const fade = this._animKind === 'spray' ? (1 - passed) : (yr < 0.5 ? 0.08 : 0.16);
      this._drawWildPlant(ctx, wd.x, wd.y, wd.s, {
        resistant: false,
        alive: fade,
        seedGlow: 0,
      }, c, pal);
    }

    // Front row of GM crops
    for (let i = 4; i < CROP_POS.length; i++) {
      const cp = CROP_POS[i];
      drawCottonPlant(ctx, cp.x, cp.y, cp.s, { damaged: false, btGlow: false, bolls: 3 }, c);
      this._drawCropBlossom(ctx, cp.x + 10, cp.y - cp.s * 0.62, c, yr >= 0.15 && yr <= 1.8);
    }

    // Hybrid wild plant (Year 1) and inward-spreading super-weeds (Years 1 -> 5)
    if (yr >= 0.35 || this._animKind === 'pollen') {
      const hybridGrow = this._animKind === 'pollen' ? 1 : clamp01((yr - 0.35) / 0.4);
      const seedGlow = this._animKind === 'pollen'
        ? clamp01((u - 0.55) / 0.35)
        : clamp01((yr - 0.55) / 0.45);
      this._drawWildPlant(ctx, 540, 196, 66, {
        resistant: seedGlow > 0.1,
        alive: Math.max(0.75, hybridGrow),
        seedGlow,
      }, c, pal);
    }

    for (let i = 1; i < SUPER_SPOTS.length; i++) {
      const sp = SUPER_SPOTS[i];
      if (yr >= sp.yr - 0.35) {
        const pop = clamp01((yr - (sp.yr - 0.35)) / 0.45);
        this._drawWildPlant(ctx, sp.x, sp.y, sp.s * (0.45 + 0.55 * pop), {
          resistant: true,
          alive: pop,
          seedGlow: pop,
        }, c, pal);
      }
    }

    // Golden drifting pollen arcs during Year 0 -> 1 transition (and gentle trace at Year 1 rest)
    if (this._animKind === 'pollen' || (yr > 0.15 && yr <= 1.35)) {
      const pollenProgress = this._animKind === 'pollen' ? u : 1;
      this._drawPollenDrift(ctx, c, pollenProgress, this._animKind === 'pollen');
    }

    // Sweeping spray bar + droplets
    if (sprayActive) {
      this._drawSprayBoom(ctx, c, boomX);
    }

    // Clean top status bar (2 pills max, >= 26 design px, inkOn contrast)
    const yrLabel = `Year ${Math.round(yr)}`;
    pill(ctx, c, yrLabel, 18, 28, {
      align: 'left',
      size: 26,
      bg: c.s1,
      ink: inkOn(c, c.s1),
      padX: 16,
      padY: 8,
    });

    const phaseText = yr < 0.5
      ? 'Herbicide spray'
      : (yr < 1.6 ? 'Pollen gene flow' : 'Super-weed spread');
    const phaseBg = yr < 0.5 ? c.good : (yr < 1.6 ? c.gold : c.bad);
    pill(ctx, c, phaseText, W - 18, 28, {
      align: 'right',
      size: 26,
      bg: phaseBg,
      ink: inkOn(c, phaseBg),
      padX: 16,
      padY: 8,
    });

    // Subtle zone tags on soil edge (<= 2 short labels, size 25)
    pill(ctx, c, 'GM crop', 180, 74, {
      align: 'center',
      size: 25,
      bg: c.bgSurface,
      ink: c.label,
      rim: c.stroke,
      padX: 14,
      padY: 5,
    });
    const edgeLabel = yr < 0.5 ? 'Edge weeds' : (yr < 1.6 ? 'Hybrid weed' : 'Super-weeds');
    const edgeBg = yr >= 0.6 ? mix(c.gold, c.bgSurface, 0.72) : c.bgSurface;
    pill(ctx, c, edgeLabel, 540, 74, {
      align: 'center',
      size: 25,
      bg: edgeBg,
      ink: inkOn(c, edgeBg),
      rim: yr >= 0.6 ? darken(c.gold, 0.25) : c.stroke,
      padX: 14,
      padY: 5,
    });

    // Bottom telemetry cards
    this._drawTelemetry(ctx, c, yr, st, ease);
  }

  _drawFieldBed(ctx, c, pal) {
    const soilCrop = pal.day ? mix(c.s8, c.bgSurface, 0.58) : mix(c.s8, c.bgDeep, 0.72);
    const soilEdge = pal.day ? mix(c.s3, c.s8, 0.42) : mix(c.s3, c.bgDeep, 0.72);

    // Main crop field soil panel
    cushionBody(ctx, 18, 122, 396, 174, 16, soilCrop, {
      shade: 0.14,
      rimCol: darken(soilCrop, 0.35),
      lw: 2.2,
    });
    // Furrow stripes
    ctx.save();
    rr(ctx, 18, 122, 396, 174, 16);
    ctx.clip();
    ctx.strokeStyle = alpha(darken(soilCrop, 0.32), 0.32);
    ctx.lineWidth = 4;
    for (const fy of [162, 206, 250, 286]) {
      ctx.beginPath();
      ctx.moveTo(24, fy);
      ctx.lineTo(408, fy);
      ctx.stroke();
    }
    ctx.restore();

    // Wild boundary strip on the right
    cushionBody(ctx, 422, 122, 240, 174, 16, soilEdge, {
      shade: 0.16,
      rimCol: darken(soilEdge, 0.38),
      lw: 2.2,
    });

    // Dashed field boundary divider
    ctx.save();
    ctx.setLineDash([7, 6]);
    ctx.strokeStyle = c.labelMuted;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(418, 126);
    ctx.lineTo(418, 292);
    ctx.stroke();
    ctx.restore();
  }

  _drawCropBlossom(ctx, x, y, c, highlight) {
    ctx.save();
    if (highlight) {
      focusGlow(ctx, () => {
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, TAU);
      }, c.gold, 8);
    }
    cushionDisc(ctx, x, y, 6.2, c.gold, {
      shade: 0.15,
      rimCol: darken(c.gold, 0.42),
      lw: 1.8,
    });
    ctx.restore();
  }

  _drawWildPlant(ctx, x, y, size, opts, c, pal) {
    const alive = clamp01(opts.alive ?? 1);
    const resistant = Boolean(opts.resistant);
    const seedGlow = clamp01(opts.seedGlow ?? 0);

    ctx.save();
    ctx.translate(x, y);

    if (alive < 0.22) {
      // Cleared dry stub after Year 0 spray
      ctx.globalAlpha = 0.52;
      ctx.strokeStyle = darken(c.waste, 0.28);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-8, -11);
      ctx.moveTo(0, 0);
      ctx.lineTo(9, -9);
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.globalAlpha = Math.max(0.25, alive);
    const leafCol = resistant
      ? mix(c.s6, c.s4, 0.35)
      : mix(pal.leaf, c.waste, 0.22);
    const stemCol = darken(leafCol, 0.36);

    // Stem
    ctx.strokeStyle = stemCol;
    ctx.lineWidth = Math.max(3.5, size * 0.085);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -size * 0.76);
    ctx.stroke();

    // Jagged/pointed wild-relative leaves (distinct silhouette from broad cotton leaves)
    const leafPairs = [
      { y: -size * 0.28, dir: -1, len: size * 0.38 },
      { y: -size * 0.24, dir: 1,  len: size * 0.38 },
      { y: -size * 0.54, dir: -1, len: size * 0.32 },
      { y: -size * 0.50, dir: 1,  len: size * 0.32 },
    ];
    for (const lf of leafPairs) {
      const fn = () => {
        ctx.beginPath();
        ctx.moveTo(0, lf.y);
        ctx.quadraticCurveTo(lf.dir * lf.len * 0.55, lf.y - size * 0.18, lf.dir * lf.len, lf.y - size * 0.08);
        ctx.quadraticCurveTo(lf.dir * lf.len * 0.45, lf.y + size * 0.14, 0, lf.y + size * 0.04);
        ctx.closePath();
      };
      cushionPath(ctx, fn, {
        x: lf.dir > 0 ? 0 : -lf.len,
        y: lf.y - size * 0.2,
        w: lf.len,
        h: size * 0.34,
      }, leafCol, { lw: 1.8 });
    }

    // Flower / seed head at top
    const topY = -size * 0.82;
    if (resistant && seedGlow > 0.05) {
      focusGlow(ctx, () => {
        ctx.beginPath();
        ctx.arc(0, topY, size * 0.22, 0, TAU);
      }, c.gold, 8);
      cushionDisc(ctx, 0, topY, size * 0.17, c.gold, {
        shade: 0.16,
        rimCol: darken(c.gold, 0.46),
        lw: 2,
      });
      // Golden gene-ring tag around the hybrid/super-weed seed head
      ctx.beginPath();
      ctx.arc(0, topY, size * 0.25, 0, TAU);
      ctx.strokeStyle = c.gold;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else {
      cushionDisc(ctx, 0, topY, size * 0.14, mix(c.bgSurface, c.s2, 0.35), {
        shade: 0.14,
        rimCol: darken(leafCol, 0.42),
        lw: 1.8,
      });
    }

    ctx.restore();
  }

  _drawPollenDrift(ctx, c, progress, animating) {
    ctx.save();
    // Subtle curved wind guide arc across boundary
    ctx.beginPath();
    ctx.moveTo(342, 126);
    ctx.quadraticCurveTo(440, 74, 536, 146);
    ctx.strokeStyle = alpha(c.gold, 0.55);
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const arc of POLLEN_ARCS) {
      const localU = animating
        ? clamp01((progress - arc.delay) / 0.52)
        : 0.65 + (arc.delay * 0.7);
      if (localU <= 0.01) continue;
      const t = animating ? inOutSine(localU) : clamp01(localU);
      const px = lerp(arc.sx, arc.tx, t);
      const py = lerp(arc.sy, arc.ty, t) - Math.sin(t * Math.PI) * arc.lift;
      const fade = animating ? Math.sin(Math.min(1, t) * Math.PI * 0.88 + 0.12) : 0.85;
      ctx.globalAlpha = clamp01(fade);
      cushionDisc(ctx, px, py, arc.r, c.gold, {
        shade: 0.12,
        rimCol: darken(c.gold, 0.45),
        lw: 1.4,
      });
    }
    ctx.restore();
  }

  _drawSprayBoom(ctx, c, boomX) {
    ctx.save();
    // Vertical spray boom bar spanning field height
    cushionBody(ctx, boomX - 5, 114, 10, 184, 5, c.s1, {
      side: true,
      rimCol: darken(c.s1, 0.42),
      lw: 2,
    });
    // Fine mist droplets trailing behind boom
    for (let i = 0; i < 9; i++) {
      const dy = 132 + i * 19;
      const dx = boomX - 12 - (i % 3) * 8;
      ctx.beginPath();
      ctx.arc(dx, dy, 3.6, 0, TAU);
      ctx.fillStyle = alpha(c.water, 0.78);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawTelemetry(ctx, c, yr, st) {
    // Left card: field state summary
    drawCard(ctx, c, 18, 308, 316, 98, { r: 14 });
    ctx.font = font(c, 700, 25);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('GM crop:', 34, 338);

    pill(ctx, c, 'Safe', 164, 338, {
      align: 'left',
      size: 25,
      bg: c.good,
      ink: inkOn(c, c.good),
      padX: 12,
      padY: 4,
    });

    ctx.font = font(c, 700, 25);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('Spray passes:', 34, 380);

    const passBg = st.passes >= 3 ? c.bad : (st.passes >= 2 ? c.gold : c.good);
    pill(ctx, c, `${st.passes}x`, 220, 380, {
      align: 'left',
      size: 25,
      bg: passBg,
      ink: inkOn(c, passBg),
      padX: 14,
      padY: 4,
    });

    // Right card (focus.kill-meter): Weeds killed bar + bold %
    drawCard(ctx, c, 348, 308, 314, 98, { r: 14 });
    ctx.font = font(c, 700, 25);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Weeds killed', 364, 336);

    const killCol = st.kill >= 85 ? c.good : (st.kill >= 50 ? c.gold : c.bad);
    ctx.font = font(c, 800, 28, true);
    ctx.fillStyle = killCol;
    ctx.textAlign = 'right';
    ctx.fillText(`${st.kill}%`, 646, 336);

    // Animated kill-rate meter bar
    const bx = 364;
    const by = 364;
    const bw = 282;
    const bh = 24;
    rr(ctx, bx, by, bw, bh, 12);
    ctx.fillStyle = c.bgDeep;
    ctx.fill();
    ctx.strokeStyle = c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    const fillW = Math.max(16, (bw - 4) * (st.kill / 100));
    cushionBody(ctx, bx + 2, by + 2, fillW, bh - 4, 10, killCol, {
      shade: 0.16,
      rimCol: darken(killCol, 0.38),
      lw: 1.6,
    });
  }
}
