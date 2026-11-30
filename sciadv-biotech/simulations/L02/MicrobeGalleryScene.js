// MicrobeGalleryScene.js - L02 blk-l02-s03 (3 beats):
// B0: Three Quill microbe panels at diagram scale — bacteria (rods, spheres, spirals),
// budding yeast (animating budT), and branching fungal hyphae (zero cartoon faces).
// B1: Family bridge highlighting yeast + fungi while softly dimming bacteria.
// B2: Warm sugar-water flask with visible 15-minute clock dial, rising CO2 bubbles,
// and growing froth cap + ethanol readout. Host controls: Run 15-min test / Reset.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, alpha, darken, lighten, inkOn, pill, drawBackdrop, drawFloor, drawCard,
  drawMeter, clamp01, lerp, inOutSine, rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc,
  drawBacterium, drawYeast, drawBubbles, drawScaleBadge,
} from '../shared/index.js';

const W = 680;
const H = 396;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const BEAT_DUR = [2.2, 1.8, 2.8];

export class MicrobeGalleryScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL = 'Three microbe groups at diagram scale — bacteria in rods, spheres, and spirals, budding yeast, and thread-forming fungi — plus a 15-minute warm sugar-water fermentation test showing rising carbon dioxide froth and ethanol.';

  static CONTROLS = [
    { type: 'button', id: 'runTest', label: 'Run 15-min test' },
    { type: 'button', id: 'reset', label: 'Reset' },
  ];

  constructor(container, config) {
    super(container, config);
    this._animT = 0;
    this._animDur = BEAT_DUR[0];
    this._testProg = 0; // 0..1 -> 0..15 min
    this._testMode = false; // true on Beat 2 or when learner runs test from earlier beat
    this._runningTest = false;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'bacteria': [14, 52, 208, 330],
      'yeast': [236, 52, 208, 330],
      'fungi': [458, 52, 208, 330],
      'froth': [46, 62, 294, 304],
      'clock': [384, 52, 282, 202],
    };
  }

  enter(stage) {
    this._animT = 0;
    this._animDur = BEAT_DUR[stage] ?? 2.2;
    if (stage === 2) {
      this._testMode = true;
      this._runningTest = true;
      this._testProg = 0;
    } else {
      this._testMode = false;
      this._runningTest = false;
      this._testProg = 0;
    }
    this.animateFor(this._animDur * 1000 + 350);
  }

  update(d) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + d);
      if (this._runningTest) {
        this._testProg = clamp01(this._animT / Math.max(0.01, this._animDur));
        if (this._animT >= this._animDur) {
          this._testProg = 1;
          this._runningTest = false;
        }
      }
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'runTest') {
      this._testMode = true;
      this._runningTest = true;
      this._testProg = 0;
      this._animT = 0;
      this._animDur = BEAT_DUR[2];
      this.animateFor(this._animDur * 1000 + 350);
    } else if (id === 'reset') {
      this._runningTest = false;
      this._testProg = 0;
      this._animT = this._animDur;
      if (this.stage < 2) this._testMode = false;
      this.animateFor(150);
    }
    this.requestUiUpdate?.();
  }

  testState() {
    return {
      stage: this.stage,
      testMode: this._testMode,
      minutes: Math.round(this._testProg * 15),
      frothLevel: Math.round(this._testProg * 100),
      co2Percent: Math.round(this._testProg * 100),
      ethanolPercent: Math.round(clamp01((this._testProg - 0.15) / 0.85) * 100),
      familyLinkVisible: this.stage === 1 && !this._testMode,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    drawBackdrop(ctx, c, 'lab', { t: 0 });

    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    const ease = inOutSine(u);

    if (this._testMode) {
      this._drawFermentationBench(ctx, c, pal, inOutSine(this._testProg));
    } else {
      this._drawMicrobeGallery(ctx, c, pal, u, ease);
    }
  }

  _drawMicrobeGallery(ctx, c, pal, u, ease) {
    const isLink = this.stage === 1;

    // Header strip
    const headText = isLink ? 'Yeast is a single-celled fungus' : 'Three microbe groups';
    const headBg = isLink ? (pal.day ? darken(c.accent, 0.18) : c.accent) : c.raised;
    pill(ctx, c, headText, 14, 24, {
      align: 'left',
      bg: headBg,
      ink: isLink ? inkOn(c, headBg) : c.label,
      size: 24,
    });

    drawScaleBadge(ctx, W - 14, 24, 22, {
      label: 'diagram scale',
      align: 'right',
    }, c);

    // Three equal panels: Bacteria | Yeast | Fungi
    const y0 = 56;
    const h = 324;
    const w = 208;
    const xs = [14, 236, 458];

    // Beat 1 soft family bridge embracing Yeast + Fungi panels
    if (isLink) {
      const bridgeAlpha = clamp01(ease);
      ctx.save();
      ctx.globalAlpha = bridgeAlpha;
      const bx = xs[1] - 6;
      const bw = xs[2] + w - xs[1] + 12;
      rr(ctx, bx, y0 - 6, bw, h + 12, 20);
      ctx.fillStyle = alpha(c.gold, pal.day ? 0.16 : 0.14);
      ctx.fill();
      ctx.strokeStyle = pal.day ? darken(c.gold, 0.2) : c.gold;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.restore();
    }

    // Panel 1: Bacteria (rods, spheres, spirals — dimmed on Beat 1)
    ctx.save();
    if (isLink) ctx.globalAlpha = lerp(1, 0.36, ease);
    drawCard(ctx, c, xs[0], y0, w, h, 1, { accent: !isLink ? pal.bacterium : undefined });
    this._drawBacteriaPanel(ctx, c, pal, xs[0], y0, w, h, u);
    ctx.restore();

    // Panel 2: Budding Yeast (animating budT)
    drawCard(ctx, c, xs[1], y0, w, h, 1, { accent: pal.yeast });
    const budT = isLink ? 0.78 : lerp(0.14, 0.88, ease);
    drawYeast(ctx, xs[1] + w / 2 - 8, y0 + 132, 118, { budT, glow: isLink }, c);
    this._drawPanelCaption(ctx, c, xs[1] + w / 2, y0, h, 'Yeast', 'Single cell', 'with bud');

    // Panel 3: Branching Fungal Hyphae
    drawCard(ctx, c, xs[2], y0, w, h, 1, { accent: c.s5 });
    const hyphaGrow = isLink ? 1 : lerp(0.45, 1, ease);
    this._drawFungalHyphae(ctx, c, pal, xs[2] + w / 2, y0 + 130, 154, hyphaGrow);
    this._drawPanelCaption(ctx, c, xs[2] + w / 2, y0, h, 'Fungi', 'Mat of fine', 'threads');

    // Beat 1 linking badge bridging panels 2 and 3 cleanly at the top center between them
    if (isLink && ease > 0.25) {
      const linkBg = pal.day ? darken(c.gold, 0.32) : c.gold;
      pill(ctx, c, 'Cousins', xs[1] + w + 7, y0 + 26, {
        align: 'center',
        bg: linkBg,
        ink: inkOn(c, linkBg),
        size: 24,
      });
    }
  }

  _drawBacteriaPanel(ctx, c, pal, x, y, w, h, u) {
    const cx = x + w / 2;

    // 1) Rod-shaped bacterium with gently waving flagellum
    drawBacterium(ctx, cx + 10, y + 66, 86, {
      plasmids: 1,
      flagellum: true,
      waveT: u * 2.2,
    }, c);

    // 2) Spheres (cocci cluster, zero faces!)
    const sphCol = mix(pal.bacterium, c.s7, 0.42);
    const sphShift = Math.sin(u * TAU) * 2.5;
    const spheres = [
      [x + 56, y + 148 + sphShift, 14],
      [x + 78, y + 136 - sphShift, 14],
      [x + 76, y + 162 + sphShift, 15],
      [x + 54, y + 172 - sphShift, 13],
    ];
    for (const [sx, sy, sr] of spheres) {
      cushionDisc(ctx, sx, sy, sr, sphCol, { lw: 2.2 });
    }

    // 3) Spiral (spirillum, chunky cushioned helix + flagellum, zero faces!)
    const spCol = mix(pal.bacterium, c.s3, 0.35);
    const spX0 = x + 114;
    const spY0 = y + 154;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) {
      const f = i / 24;
      const px = spX0 + f * 68;
      const py = spY0 + Math.sin(f * TAU * 1.9 + u * TAU) * 16;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = darken(spCol, 0.42);
    ctx.lineWidth = 14;
    ctx.stroke();
    ctx.strokeStyle = spCol;
    ctx.lineWidth = 9.5;
    ctx.stroke();
    ctx.strokeStyle = alpha(lighten(spCol, 0.46), 0.72);
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();

    this._drawPanelCaption(ctx, c, cx, y, h, 'Bacteria', 'Rods, spheres', 'and spirals');
  }

  _drawFungalHyphae(ctx, c, pal, cx, cy, span, grow) {
    const col = mix(c.s5, pal.yeast, 0.42);
    const rim = darken(col, 0.4);
    const hi = alpha(lighten(col, 0.46), 0.72);

    // Branching tubular hyphae network (drawn with dark rim, fill, highlight, septa, and tip buds)
    const branches = [
      [[cx - 64, cy + 48], [cx - 30, cy + 16], [cx + 4, cy - 8], [cx + 48, cy - 42]],
      [[cx - 30, cy + 16], [cx - 56, cy - 22], [cx - 64, cy - 52]],
      [[cx - 30, cy + 16], [cx + 12, cy + 36], [cx + 60, cy + 44]],
      [[cx + 4, cy - 8], [cx - 6, cy - 46], [cx + 10, cy - 64]],
      [[cx + 4, cy - 8], [cx + 44, cy + 4], [cx + 68, cy - 8]],
      [[cx + 12, cy + 36], [cx - 12, cy + 58]],
    ];

    const traceBranch = (pts) => {
      const segs = pts.length - 1;
      const total = segs * clamp01(grow);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 0; i < segs; i++) {
        const f = clamp01(total - i);
        if (f <= 0) break;
        const nx = lerp(pts[i][0], pts[i + 1][0], f);
        const ny = lerp(pts[i][1], pts[i + 1][1], f);
        ctx.lineTo(nx, ny);
      }
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const pts of branches) {
      traceBranch(pts);
      ctx.strokeStyle = rim;
      ctx.lineWidth = 14;
      ctx.stroke();

      traceBranch(pts);
      ctx.strokeStyle = col;
      ctx.lineWidth = 9.5;
      ctx.stroke();

      traceBranch(pts);
      ctx.strokeStyle = hi;
      ctx.lineWidth = 2.8;
      ctx.stroke();
    }

    // Septa cross-walls & rounded spore tips at grown ends
    const tips = [
      [cx + 48, cy - 42],
      [cx - 64, cy - 52],
      [cx + 60, cy + 44],
      [cx + 10, cy - 64],
      [cx + 68, cy - 8],
    ];
    if (grow > 0.72) {
      const tipScale = clamp01((grow - 0.72) / 0.28);
      for (const [tx, ty] of tips) {
        cushionDisc(ctx, tx, ty, 7.5 * tipScale, lighten(col, 0.14), { lw: 2, rimCol: rim });
      }
    }
    void span;
    ctx.restore();
  }

  _drawPanelCaption(ctx, c, cx, y0, h, title, line1, line2) {
    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, cx, y0 + h - 88);

    ctx.font = font(c, 600, 24);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText(line1, cx, y0 + h - 52);
    ctx.fillText(line2, cx, y0 + h - 24);
  }

  _drawFermentationBench(ctx, c, pal, prog) {
    drawFloor(ctx, c, 356);

    // Header strip
    pill(ctx, c, 'Warm sugar-water test', 14, 24, {
      align: 'left',
      bg: c.raised,
      ink: c.label,
      size: 24,
    });

    const mins = Math.round(prog * 15);
    const doneK = clamp01((prog - 0.8) / 0.2);
    const goodBg = pal.day ? darken(c.good, 0.24) : c.good;
    const statusBg = mix(c.raised, goodBg, doneK);
    pill(ctx, c, `${mins} / 15 min`, W - 14, 24, {
      align: 'right',
      bg: statusBg,
      ink: doneK > 0.5 ? inkOn(c, goodBg) : c.label,
      size: 24,
    });

    // Left: warm glass flask with yeast, rising bubbles, and growing CO2 froth cap
    this._drawFlask(ctx, c, pal, 188, 224, prog);

    // Right-top: visible 15-minute clock dial
    this._drawClockCard(ctx, c, pal, prog, mins);

    // Right-bottom: CO2 + ethanol fermentation readout card
    this._drawFermentReadout(ctx, c, pal, prog);
  }

  _drawFlask(ctx, c, pal, cx, cy, prog) {
    const neckW = 68;
    const baseW = 204;
    const topY = cy - 122;
    const neckBotY = cy - 58;
    const botY = cy + 126;

    const flaskPath = () => {
      ctx.beginPath();
      ctx.moveTo(cx - neckW / 2, topY);
      ctx.lineTo(cx + neckW / 2, topY);
      ctx.lineTo(cx + neckW / 2, neckBotY);
      ctx.quadraticCurveTo(cx + baseW * 0.56, cy + 28, cx + baseW / 2, botY - 22);
      ctx.quadraticCurveTo(cx + baseW / 2, botY, cx + baseW * 0.32, botY);
      ctx.lineTo(cx - baseW * 0.32, botY);
      ctx.quadraticCurveTo(cx - baseW / 2, botY, cx - baseW / 2, botY - 22);
      ctx.quadraticCurveTo(cx - baseW * 0.56, cy + 28, cx - neckW / 2, neckBotY);
      ctx.closePath();
    };

    // Subtle bench shadow under flask
    ctx.beginPath();
    ctx.ellipse(cx, botY + 6, baseW * 0.44, 10, 0, 0, TAU);
    ctx.fillStyle = alpha(c.stroke, 0.22);
    ctx.fill();

    // Translucent glass backing
    flaskPath();
    ctx.fillStyle = alpha(c.glass, pal.day ? 0.34 : 0.16);
    ctx.fill();

    // Clipped liquid, yeast, bubbles, and growing CO2 froth cap inside flask
    ctx.save();
    flaskPath();
    ctx.clip();

    const liqTopY = cy + 8;
    const liqCol = mix(pal.water, c.gold, 0.34);
    ctx.fillStyle = alpha(liqCol, 0.65);
    ctx.fillRect(cx - baseW, liqTopY, baseW * 2, botY - liqTopY + 10);

    // Lower shade in liquid
    ctx.fillStyle = alpha(darken(liqCol, 0.24), 0.38);
    ctx.fillRect(cx - baseW, cy + 68, baseW * 2, botY - cy);

    // Suspended working yeast cells inside warm sugar water
    const yeastSpots = [
      [cx - 46, botY - 38, 0.3],
      [cx + 38, botY - 46, -0.25],
      [cx - 8, botY - 26, 0.12],
      [cx + 52, botY - 22, 0.4],
    ];
    for (const [yx, yy, ang] of yeastSpots) {
      drawYeast(ctx, yx, yy - prog * 10, 26, { budT: 0.3 + prog * 0.5, angle: ang }, c);
    }

    // Rising CO2 bubbles through the warm sugar water
    if (prog > 0.03) {
      drawBubbles(ctx, {
        x: cx - 78,
        y: liqTopY - 6,
        w: 156,
        h: botY - liqTopY - 12,
      }, prog * 3.4, {
        count: 18,
        minR: 4,
        maxR: 9.5,
        foam: prog > 0.12,
        alpha: 0.92,
      }, c);
    }

    // Growing chunky CO2 froth cap rising smoothly above the liquid (zero 1-frame row pops!)
    const frothH = lerp(0, 74, prog);
    if (frothH > 2) {
      const frothTop = liqTopY - frothH;
      const foamCol = lighten(c.glass, pal.day ? 0.84 : 0.34);
      const foamRim = darken(pal.yeast, 0.28);

      // Solid creamy froth base rising smoothly
      ctx.fillStyle = foamCol;
      ctx.fillRect(cx - baseW, frothTop + 8, baseW * 2, frothH + 6);

      // Fixed 5 rows of foam bubbles that scale in smoothly as frothH reaches each row
      const totalRows = 5;
      for (let rIdx = 0; rIdx < totalRows; rIdx++) {
        const rowLift = (rIdx / (totalRows - 1)) * 68;
        const growK = clamp01((frothH - rowLift + 12) / 22);
        if (growK <= 0.04) continue;
        const fy = liqTopY - Math.min(frothH, rowLift);
        const spread = fy < neckBotY ? neckW * 0.44 : baseW * 0.42;
        const cols = fy < neckBotY ? 4 : 7;
        for (let k = 0; k < cols; k++) {
          const uCol = cols === 1 ? 0.5 : k / (cols - 1);
          const fx = cx - spread + uCol * spread * 2;
          const rad = (10 + ((k + rIdx) % 3) * 3) * growK;
          cushionDisc(ctx, fx, fy, rad, foamCol, {
            shade: 0.1,
            rimCol: alpha(foamRim, 0.55),
            lw: 1.6,
          });
        }
      }
    }

    ctx.restore();

    // Glass rim + specular streak
    flaskPath();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - neckW / 2 + 10, topY + 12);
    ctx.lineTo(cx - neckW / 2 + 10, neckBotY - 4);
    ctx.strokeStyle = alpha(lighten(c.glass, 0.85), 0.72);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Loose cover cap resting on top of the flask
    cushionBody(ctx, cx - neckW / 2 - 8, topY - 11, neckW + 16, 13, 6.5, pal.steel, { lw: 2.2 });

    // Gentle rising ethanol aroma wisps kept cleanly below the header pill
    if (prog > 0.35) {
      const wispAlpha = clamp01((prog - 0.35) / 0.45);
      ctx.save();
      ctx.globalAlpha = wispAlpha * 0.78;
      ctx.strokeStyle = c.s5;
      ctx.lineWidth = 2.8;
      ctx.lineCap = 'round';
      for (const ox of [-20, 0, 20]) {
        const lean = ox * 0.35;
        ctx.beginPath();
        ctx.moveTo(cx + ox, topY - 15);
        ctx.bezierCurveTo(
          cx + ox - 6 + lean * 0.4,
          topY - 22,
          cx + ox + 6 + lean * 0.8,
          topY - 28,
          cx + ox + lean,
          topY - 34,
        );
        ctx.stroke();
      }
      ctx.restore();
    }

    // Crisp CO2 froth pill tag smoothly fading in beside the rising cap
    const tagAlpha = clamp01((prog - 0.12) / 0.24);
    if (tagAlpha > 0.02) {
      ctx.save();
      ctx.globalAlpha = tagAlpha;
      const tagBg = pal.day ? c.bgSurface : c.raised;
      pill(ctx, c, 'CO\u2082 froth', cx + 124, cy - 38, {
        align: 'center',
        bg: tagBg,
        ink: c.label,
        size: 24,
      });
      ctx.restore();
    }
  }

  _drawClockCard(ctx, c, pal, prog, mins) {
    const card = { x: 384, y: 52, w: 282, h: 198 };
    drawCard(ctx, c, card.x, card.y, card.w, card.h, 1, { accent: c.accent });

    const cx = card.x + 96;
    const cy = card.y + card.h / 2;
    const r = 76;

    // Outer chunky clock bezel
    cushionDisc(ctx, cx, cy, r, c.raised, { lw: 3, rimCol: c.label, shade: 0.12 });

    // Inner dial face
    ctx.beginPath();
    ctx.arc(cx, cy, r - 8, 0, TAU);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();

    // Sweeping 0 -> 15 min sector wedge (12 o'clock clockwise to 3 o'clock)
    const startA = -Math.PI / 2;
    const sweepA = startA + prog * (Math.PI / 2);
    if (prog > 0.01) {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r - 10, startA, sweepA);
      ctx.closePath();
      ctx.fillStyle = alpha(c.accent, 0.34);
      ctx.fill();
    }

    // 12 crisp minute ticks around outer rim (clear of 0 and 15 digits)
    for (let i = 0; i < 12; i++) {
      const ang = -Math.PI / 2 + (i / 12) * TAU;
      const major = i % 3 === 0;
      const r0 = r - (major ? 16 : 13);
      const r1 = r - 9;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.strokeStyle = major ? c.label : c.labelMuted;
      ctx.lineWidth = major ? 3 : 2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    // Inset 0 and 15 markers clear of both rim ticks and shortened clock hand
    ctx.font = font(c, 700, 21, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0', cx, cy - 45);
    ctx.fillText('15', cx + 44, cy + 1);

    // Shortened sweeping clock hand stopping cleanly before the 0 / 15 digits
    const handLen = 29;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sweepA) * handLen, cy + Math.sin(sweepA) * handLen);
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Center pivot pin
    cushionDisc(ctx, cx, cy, 6.5, c.accent, { lw: 1.8 });

    // Big digital time readout beside the clock
    const tx = card.x + 226;
    ctx.font = font(c, 700, 24);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Timer', tx, cy - 30);

    ctx.font = font(c, 800, 32, true);
    ctx.fillStyle = c.label;
    ctx.fillText(`${mins}`, tx, cy + 4);

    ctx.font = font(c, 700, 24);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('min', tx, cy + 36);
    void pal;
  }

  _drawFermentReadout(ctx, c, pal, prog) {
    const card = { x: 384, y: 262, w: 282, h: 120 };
    const doneK = clamp01((prog - 0.78) / 0.22);
    drawCard(ctx, c, card.x, card.y, card.w, card.h, 1, {
      accent: mix(c.stroke, c.good, doneK),
    });

    const ethProg = clamp01((prog - 0.14) / 0.86);
    const rows = [
      { label: 'CO\u2082 gas', val: `${Math.round(prog * 100)}%`, ratio: prog, col: c.s3 },
      { label: 'Ethanol', val: `${Math.round(ethProg * 100)}%`, ratio: ethProg, col: c.s5 },
    ];

    rows.forEach((row, idx) => {
      const ry = card.y + 34 + idx * 54;
      ctx.font = font(c, 700, 24);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row.label, card.x + 14, ry - 8);

      ctx.font = font(c, 700, 22);
      ctx.fillStyle = pal.day ? darken(row.col, 0.22) : row.col;
      ctx.textAlign = 'right';
      ctx.fillText(row.val, card.x + card.w - 14, ry - 8);

      drawMeter(ctx, c, card.x + 14, ry + 10, card.w - 28, 12, row.ratio, { col: row.col });
    });
  }
}
