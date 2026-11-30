// CottonFieldScene.js - L04 blk-l04-s01 (3-beat explain) & blk-l04-s02 (poe-predict setup, neutral/spoiler-free).
// s01 B0: sunny cotton field with 3 healthy-looking cast plants & 1 highlighted marked boll (zero sun/label overlap).
// s01 B1: zoomed cutaway boll animating bollworm crawling/chewing as fibre hollows (damaged 0->1).
// s01 B2: chemical spray sweeps outer leaves and washes off while bollworm keeps chewing inside; cost climbs, helpers fall (zero Bt hint).
// s02 setup: neutral spoiler-free field with cotton leaf + healthy caterpillar, leaning knapsack sprayer, plain sealed Bt cotton seed packet.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, inkOn, pill, drawBackdrop, drawFloor, drawCard,
  drawMeter, drawShadow, clamp01, lerp, inOutSine, rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc, cushionPath, focusGlow,
  drawScaleBadge, drawCottonPlant, drawCaterpillar,
} from '../shared/index.js';

const W = 680;
const H = 420;
const FLOOR_Y = 336;

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const MAP_SETUP = [
  [{ idx: 3, dwellMs: null }],
];

const SPRAY_MAX = 6;
const COST_PER_ROUND = 1500;
const HELPERS_START = 6;

const SPRAY_DROPS = [
  [0.14, 0.24], [0.22, 0.36], [0.3, 0.2], [0.38, 0.32], [0.46, 0.26],
  [0.54, 0.38], [0.62, 0.22], [0.7, 0.34], [0.78, 0.28], [0.86, 0.38],
  [0.18, 0.48], [0.34, 0.46], [0.5, 0.5], [0.66, 0.44], [0.82, 0.48],
];

const HELPER_SPOTS = [
  [92, 132], [176, 108], [268, 128], [344, 112], [134, 174], [386, 166],
];

function formatInr(amount) {
  return `\u20b9 ${amount.toLocaleString('en-IN')}`;
}

export class CottonFieldScene extends SimScene {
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
    1: MAP_SETUP,
    0: MAP_SETUP,
    [Number.MAX_SAFE_INTEGER]: MAP_SETUP,
  };
  static ARIA_LABEL = 'Cotton field simulation showing healthy-looking cotton plants with a marked boll, a zoomed cutaway of a bollworm hollowing the white fibre inside, chemical spray raising season cost and killing helpful insects while missing the hidden bollworm, and a neutral predict setup with a caterpillar on a cotton leaf, a knapsack sprayer, and a plain Bt cotton seed packet.';
  static CONTROLS = [
    { type: 'button', id: 'openBoll', label: 'Open boll' },
    { type: 'slider', id: 'spray', label: 'Spray rounds', min: 0, max: SPRAY_MAX, step: 1, value: 4 },
  ];

  constructor(container, config) {
    super(container, config);
    this._animT = 0;
    this._animDur = 1.6;
    this._sprayRounds = 4;
    this._sprayFrom = 0;
    this._b0Opened = false;
    this._b0OpenT = 0;
  }

  noteRows() { return []; }

  _isSetup() {
    return this.hostRole === 'setup'
      || this.stage === 3
      || this.beatCount === 0
      || this.beatCount === 1
      || this.beatCount === Number.MAX_SAFE_INTEGER;
  }

  narrParts() {
    return {
      // s01 B0
      'cotton-plant': [38, 126, 466, 260],
      'marked-boll': [274, 86, 264, 134],
      // s01 B1
      'bollworm': [208, 118, 250, 178],
      'hollow-boll': [112, 86, 488, 286],
      // s01 B2
      'spray-dial': [450, 62, 210, 82],
      'cost-meter': [450, 152, 210, 112],
      'helpers-count': [450, 272, 210, 118],
      // s02 setup
      'setup-leaf': [144, 72, 256, 232],
      'sprayer': [430, 108, 214, 272],
      'seed-packet': [22, 246, 156, 156],
    };
  }

  isControlHidden(id) {
    if (this._isSetup()) return true;
    if (id === 'openBoll') return this.stage === 2;
    if (id === 'spray') return this.stage !== 2;
    return false;
  }

  getControlValue(id) {
    if (id === 'spray') return this._sprayRounds;
    return super.getControlValue(id);
  }

  enter(stage) {
    this._b0Opened = false;
    this._b0OpenT = 0;
    this._animT = 0;
    if (this.hostRole === 'setup' || stage === 3) {
      this._sprayRounds = 0;
      this._sprayFrom = 0;
      this._animDur = 0.01;
      this._animT = 0.01;
    } else if (stage === 0) {
      this._sprayRounds = 0;
      this._sprayFrom = 0;
      this._animDur = 1.6;
      this.animateFor(1950);
    } else if (stage === 1) {
      this._sprayRounds = 0;
      this._sprayFrom = 0;
      this._animDur = 1.9;
      this.animateFor(2250);
    } else {
      this._sprayRounds = 4;
      this._sprayFrom = 0;
      this._animDur = 2.0;
      this.animateFor(2350);
    }
    this.requestUiUpdate?.();
  }

  onControlChange(id, val) {
    if (!this._guard(id)) return;
    if (id === 'openBoll') {
      if (this.stage === 0) {
        this._b0Opened = true;
        this._b0OpenT = 0;
        this.animateFor(1650);
      } else if (this.stage === 1) {
        this._animT = 0;
        this._animDur = 1.9;
        this.animateFor(2250);
      }
      this.requestUiUpdate?.();
    } else if (id === 'spray') {
      const next = Math.max(0, Math.min(SPRAY_MAX, Math.round(Number(val) || 0)));
      this._sprayFrom = this._displayRounds();
      this._sprayRounds = next;
      this._animT = 0;
      this._animDur = 0.85;
      this.animateFor(1150);
      this.requestUiUpdate?.();
    }
  }

  pointerDown(px, py) {
    if (this._isSetup()) return;
    if (this.stage === 0) {
      const dist = Math.hypot(px - 332, py - 156);
      if (dist <= 56) {
        this._b0Opened = true;
        this._b0OpenT = 0;
        this.animateFor(1650);
        this.requestUiUpdate?.();
      }
    } else if (this.stage === 1) {
      if (px >= 90 && px <= 490 && py >= 80 && py <= 370) {
        this._animT = 0;
        this._animDur = 1.9;
        this.animateFor(2250);
      }
    }
  }

  update(dt) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + dt);
    }
    if (this._b0Opened && this._b0OpenT < 1.3) {
      this._b0OpenT = Math.min(1.3, this._b0OpenT + dt);
    }
  }

  busy() {
    return this._animT < this._animDur || (this._b0Opened && this._b0OpenT < 1.3);
  }

  _displayRounds() {
    if (this.stage !== 2) return 0;
    const u = inOutSine(clamp01(this._animT / Math.max(0.01, this._animDur)));
    return lerp(this._sprayFrom, this._sprayRounds, u);
  }

  testState() {
    const setup = this._isSetup();
    const rounds = setup ? 0 : Math.round(this._displayRounds());
    return {
      stage: this.stage,
      setupMode: setup,
      spoilerFree: setup,
      bollOpened: this.stage === 1 || this._b0Opened,
      sprayRounds: rounds,
      seasonCostInr: rounds * COST_PER_ROUND,
      helpersAlive: Math.max(0, HELPERS_START - rounds),
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    drawBackdrop(ctx, c, 'field', { t: 0 });
    if (this._isSetup()) {
      this._drawSetupScene(ctx, c, pal);
    } else if (this.stage === 0) {
      this._drawFieldStage(ctx, c, pal);
    } else if (this.stage === 1) {
      this._drawCutawayStage(ctx, c, pal);
    } else {
      this._drawSprayStage(ctx, c, pal);
    }
  }

  _drawSunAndSoil(ctx, c, pal, sunX, sunY, sunR) {
    // Warm sunlit disc placed clearly away from every label
    const sunCol = pal.day ? c.gold : mix(c.gold, c.glass, 0.35);
    ctx.save();
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR + 10, 0, TAU);
    ctx.fillStyle = alpha(sunCol, 0.2);
    ctx.fill();
    cushionDisc(ctx, sunX, sunY, sunR, sunCol, { lw: 2.2, shade: 0.12 });
    ctx.restore();

    // Soil floor with neat horizontal crop furrows
    drawFloor(ctx, c, FLOOR_Y);
    const soilDark = darken(mix(c.s8, c.bgDeep, pal.day ? 0.36 : 0.62), 0.22);
    ctx.save();
    ctx.strokeStyle = alpha(soilDark, 0.32);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const fy of [356, 378, 400]) {
      ctx.beginPath();
      ctx.moveTo(22, fy);
      ctx.lineTo(W - 22, fy);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawFieldStage(ctx, c, pal) {
    this._drawSunAndSoil(ctx, c, pal, 620, 52, 24);
    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    const sway = Math.sin(u * Math.PI * 2) * 0.45 * (1 - u);

    // Three healthy-looking cast cotton plants standing across the field
    drawCottonPlant(ctx, 134, 356, 212, { damaged: 0, btGlow: false, sway: sway * 0.85, bolls: 4 }, c);
    drawCottonPlant(ctx, 332, 362, 242, { damaged: 0, btGlow: false, sway, bolls: 4 }, c);
    drawCottonPlant(ctx, 534, 356, 206, { damaged: 0, btGlow: false, sway: sway * 0.75, bolls: 4 }, c);

    // Highlight ring on the centre plant's top boll (the marked boll)
    const mbX = 332 + sway * 242 * 0.06;
    const mbY = 362 - 242 * 0.84;
    const pulse = 1 + 0.1 * Math.sin(u * Math.PI * 3) * (1 - u);
    focusGlow(ctx, () => {
      ctx.beginPath();
      ctx.arc(mbX, mbY, 34 * pulse, 0, TAU);
    }, c.flame, 5);
    ctx.save();
    ctx.beginPath();
    ctx.arc(mbX, mbY, 34 * pulse, 0, TAU);
    ctx.strokeStyle = c.flame;
    ctx.lineWidth = 3.2;
    ctx.setLineDash([7, 5]);
    ctx.stroke();
    ctx.restore();

    // Leader line + clear high-contrast pills well away from the sun (x=620)
    ctx.save();
    ctx.strokeStyle = c.flame;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(mbX + 34, mbY - 10);
    ctx.lineTo(410, 108);
    ctx.stroke();
    ctx.restore();

    pill(ctx, c, 'Marked boll', 476, 108, {
      align: 'center',
      size: 26,
      bg: c.flame,
      ink: inkOn(c, c.flame),
    });

    pill(ctx, c, 'Cotton plant', 134, 72, {
      align: 'center',
      size: 26,
      bg: c.raised,
      ink: c.label,
    });

    // Optional interactive peek if learner tapped Open boll while still on B0
    if (this._b0Opened) {
      const ot = inOutSine(clamp01(this._b0OpenT / 0.85));
      ctx.save();
      ctx.globalAlpha = ot;
      const popX = 240;
      const popY = 178;
      drawCard(ctx, c, popX - 118, popY - 68, 236, 136, 1, { accent: c.bad });
      drawCaterpillar(ctx, popX, popY + 8, 126, { crawlT: ot * 1.4, sickT: 0, facing: -1 }, c);
      pill(ctx, c, 'Bollworm inside', popX, popY - 40, {
        align: 'center',
        size: 25,
        bg: c.bad,
        ink: inkOn(c, c.bad),
      });
      ctx.restore();
    }
  }

  _drawCutawayStage(ctx, c, pal) {
    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    const dmg = inOutSine(clamp01(u / 0.55)); // damaged 0 -> 1 over ~1.0 s
    const crawlT = u * 2.2;

    drawScaleBadge(ctx, 22, 28, 26, { label: 'Zoomed in' }, c);
    drawCard(ctx, c, 20, 56, 640, 344, 1, { accent: c.bad });

    const cx = 294;
    const cy = 232;
    const rad = 114;

    // Green pointed sepal bracts cradling the giant cut-open boll
    const bractCol = pal.leaf;
    for (const ang of [-0.95, -0.35, 0.35, 0.95]) {
      ctx.save();
      ctx.translate(cx, cy + rad * 0.72);
      ctx.rotate(ang);
      const bPath = () => {
        ctx.beginPath();
        ctx.moveTo(0, 12);
        ctx.quadraticCurveTo(-24, -18, -14, -68);
        ctx.lineTo(0, -84);
        ctx.lineTo(14, -68);
        ctx.quadraticCurveTo(24, -18, 0, 12);
        ctx.closePath();
      };
      cushionPath(ctx, bPath, { x: -24, y: -84, w: 48, h: 96 }, bractCol, { lw: 2.2 });
      ctx.restore();
    }

    // Fluffy cotton boll lobes darkening & hollowing as bollworm chews
    const bollCol = mix(pal.cotton, mix(c.s8, c.waste, 0.5), dmg * 0.65);
    const bollRim = mix(pal.cottonRim, darken(c.s8, 0.4), dmg * 0.6);
    const lobes = [
      [-58, 12, 68], [58, 12, 68], [0, -52, 74], [0, 34, 66],
    ];
    for (const [ox, oy, lr] of lobes) {
      cushionDisc(ctx, cx + ox, cy + oy, lr, bollCol, { lw: 2.5, shade: 0.15, rimCol: bollRim });
    }

    // Expanding hollowed dark cavity inside the boll
    const cavR = lerp(24, 66, dmg);
    const cavCol = darken(mix(c.s8, c.waste, 0.45), 0.52);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx + 8, cy + 4, cavR * 1.12, cavR * 0.86, -0.1, 0, TAU);
    ctx.fillStyle = cavCol;
    ctx.fill();
    ctx.strokeStyle = darken(c.s8, 0.58);
    ctx.lineWidth = 3;
    ctx.stroke();

    // Ragged chewed fibre shreds along cavity rim
    ctx.strokeStyle = mix(pal.cottonShade, c.s8, 0.55);
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + 0.25;
      const sx = cx + 8 + Math.cos(a) * cavR * 0.96;
      const sy = cy + 4 + Math.sin(a) * cavR * 0.72;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(a) * (10 + dmg * 8), sy + Math.sin(a) * (8 + dmg * 6));
      ctx.stroke();
    }
    ctx.restore();

    // Cast bollworm caterpillar crawling into cavity & chewing
    const wormX = lerp(cx + 76, cx + 10, inOutSine(clamp01(u / 0.65)));
    const wormY = cy + 6 + Math.sin(u * Math.PI * 4) * 3 * (1 - u);
    drawCaterpillar(ctx, wormX, wormY, 152, { crawlT, sickT: 0, facing: -1 }, c);

    // Clear non-overlapping pills (>= 26 design px)
    pill(ctx, c, 'Bollworm', 540, 126, {
      align: 'center',
      size: 26,
      bg: c.bad,
      ink: inkOn(c, c.bad),
    });
    pill(ctx, c, 'Hollowed boll', 536, 330, {
      align: 'center',
      size: 26,
      bg: c.raised,
      ink: c.label,
    });

    // Subtle leader lines from pills to subjects
    ctx.save();
    ctx.strokeStyle = alpha(c.bad, 0.8);
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(468, 132);
    ctx.lineTo(wormX + 46, wormY - 18);
    ctx.stroke();
    ctx.strokeStyle = alpha(c.stroke, 0.75);
    ctx.beginPath();
    ctx.moveTo(442, 326);
    ctx.lineTo(cx + 88, cy + 66);
    ctx.stroke();
    ctx.restore();
  }

  _drawSprayStage(ctx, c, pal) {
    this._drawSunAndSoil(ctx, c, pal, 392, 46, 20);
    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    const dispRounds = this._displayRounds();
    const roundsInt = Math.round(dispRounds);
    const frac = clamp01(dispRounds / SPRAY_MAX);

    // Field plants on left with spray damage still visible
    drawCottonPlant(ctx, 130, 356, 198, { damaged: 0.65, btGlow: false, sway: 0, bolls: 4 }, c);
    drawCottonPlant(ctx, 314, 358, 206, { damaged: 0.72, btGlow: false, sway: 0, bolls: 4 }, c);

    // Sweeping chemical spray mist across outer leaves, then washing off
    if (dispRounds > 0.15) {
      const sweepX = lerp(42, 404, inOutSine(clamp01(u / 0.65)));
      const mistAlpha = u < 0.7 ? Math.sin(clamp01(u / 0.7) * Math.PI) * 0.78 : Math.max(0.14, (1 - (u - 0.7) / 0.3) * 0.25);
      ctx.save();
      const mistCol = mix(c.water, c.s5, 0.45);
      ctx.fillStyle = alpha(mistCol, mistAlpha * 0.32);
      rr(ctx, 26, 98, Math.max(24, sweepX - 26), 192, 22);
      ctx.fill();
      for (const [dx, dy] of SPRAY_DROPS) {
        const px = 28 + dx * 370;
        const py = 96 + dy * 210 + u * 26;
        if (px <= sweepX + 18) {
          ctx.beginPath();
          ctx.arc(px, py, 4.2, 0, TAU);
          ctx.fillStyle = alpha(mistCol, mistAlpha);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Helpful insects (chunky ladybirds, no cartoon faces) dropping as spray increases
    const aliveCount = Math.max(0, HELPERS_START - roundsInt);
    for (let i = 0; i < HELPER_SPOTS.length; i++) {
      const [hx, hy] = HELPER_SPOTS[i];
      const alive = i < aliveCount;
      ctx.save();
      ctx.globalAlpha = alive ? 1 : 0.18;
      const bob = alive ? Math.sin(u * Math.PI * 2 + i) * 4 * (1 - u) : 14;
      this._drawLadybird(ctx, hx, hy + bob, 11, c);
      ctx.restore();
    }

    // Inset circle showing bollworm STILL chewing safely inside closed boll
    const insX = 114;
    const insY = 296;
    const insR = 64;
    ctx.save();
    cushionDisc(ctx, insX, insY, insR, c.bgSurface, { lw: 3, shade: 0.08, rimCol: c.bad });
    ctx.beginPath();
    ctx.arc(insX, insY, insR - 4, 0, TAU);
    ctx.clip();
    cushionDisc(ctx, insX, insY + 6, 48, mix(pal.cotton, c.s8, 0.55), { lw: 1.8 });
    drawCaterpillar(ctx, insX + 2, insY + 10, 90, { crawlT: u * 2.4, sickT: 0, facing: -1 }, c);
    ctx.restore();
    pill(ctx, c, 'Still inside', insX, insY + 78, {
      align: 'center',
      size: 25,
      bg: c.bad,
      ink: inkOn(c, c.bad),
    });

    // Right readout panel (spray-dial, cost-meter, helpers-count)
    const px = 446;
    const py = 28;
    const pw = 218;
    const ph = 368;
    drawCard(ctx, c, px, py, pw, ph, 1, { accent: c.s1 });

    // Spray count badge
    pill(ctx, c, `Spray: ${roundsInt} / ${SPRAY_MAX}`, px + pw / 2, py + 40, {
      align: 'center',
      size: 26,
      bg: c.s1,
      ink: inkOn(c, c.s1),
    });

    // Season cost meter
    ctx.font = font(c, 700, 25, false);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Season cost', px + 18, py + 114);

    drawMeter(ctx, c, px + 18, py + 138, pw - 36, 22, frac, {
      col: frac > 0.5 ? c.bad : c.flame,
    });

    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = frac > 0.5 ? c.bad : c.label;
    ctx.fillText(formatInr(roundsInt * COST_PER_ROUND), px + 18, py + 184);

    // Helpful insects meter
    const helperFrac = clamp01(aliveCount / HELPERS_START);
    ctx.font = font(c, 700, 25, false);
    ctx.fillStyle = c.label;
    ctx.fillText('Helpers alive', px + 18, py + 246);

    drawMeter(ctx, c, px + 18, py + 270, pw - 36, 22, helperFrac, {
      col: helperFrac > 0.5 ? c.good : c.bad,
    });

    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = helperFrac > 0.5 ? c.good : c.bad;
    ctx.fillText(`${aliveCount} / ${HELPERS_START}`, px + 18, py + 318);
  }

  _drawLadybird(ctx, x, y, r, c) {
    cushionDisc(ctx, x, y, r, c.bad, { lw: 1.8 });
    ctx.beginPath();
    ctx.arc(x - r * 0.72, y, r * 0.45, 0, TAU);
    ctx.fillStyle = darken(c.stroke, 0.3);
    ctx.fill();
    ctx.fillStyle = darken(c.stroke, 0.3);
    for (const [ox, oy] of [[-0.1, -0.35], [0.28, -0.2], [0.18, 0.3]]) {
      ctx.beginPath();
      ctx.arc(x + ox * r, y + oy * r, r * 0.18, 0, TAU);
      ctx.fill();
    }
  }

  _drawSetupScene(ctx, c, pal) {
    // 100% neutral, spoiler-free predict setup for blk-l04-s02
    this._drawSunAndSoil(ctx, c, pal, 622, 48, 22);

    // Background cotton plant (no btGlow, no damage hint)
    drawCottonPlant(ctx, 306, 352, 198, { damaged: 0, btGlow: false, sway: 0, bolls: 4 }, c);

    // Foreground cutaway cotton leaf + healthy caterpillar (setup-leaf)
    const lx = 172;
    const ly = 216;
    ctx.save();
    drawShadow(ctx, c, lx + 82, ly + 56, 84, 12, 0.55);
    const leafPath = () => {
      ctx.beginPath();
      ctx.moveTo(lx, ly + 8);
      ctx.bezierCurveTo(lx + 46, ly - 78, lx + 144, ly - 64, lx + 196, ly + 4);
      ctx.bezierCurveTo(lx + 144, ly + 66, lx + 46, ly + 74, lx, ly + 8);
      ctx.closePath();
    };
    cushionPath(ctx, leafPath, { x: lx, y: ly - 72, w: 196, h: 146 }, pal.leaf, { lw: 2.6 });
    ctx.beginPath();
    ctx.moveTo(lx + 14, ly + 8);
    ctx.lineTo(lx + 174, ly + 5);
    ctx.strokeStyle = alpha(lighten(pal.leaf, 0.44), 0.78);
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    drawCaterpillar(ctx, lx + 104, ly - 2, 126, { crawlT: 0.25, sickT: 0, facing: 1 }, c);
    pill(ctx, c, 'Cotton leaf', lx + 92, 92, {
      align: 'center',
      size: 26,
      bg: c.raised,
      ink: c.label,
    });

    // Leaning knapsack sprayer by the furrow (sprayer)
    this._drawKnapsackSprayer(ctx, 514, 244, c, pal);
    pill(ctx, c, 'Sprayer', 520, 126, {
      align: 'center',
      size: 26,
      bg: c.raised,
      ink: c.label,
    });

    // Plain sealed Bt cotton seed packet at field edge (seed-packet, zero glow/hint!)
    this._drawSeedPacket(ctx, 28, 260, 134, 134, c, pal);
  }

  _drawKnapsackSprayer(ctx, x, y, c, pal) {
    const tankCol = mix(c.water, c.glass, pal.day ? 0.3 : 0.45);
    const capCol = mix(c.s8, c.stroke, 0.35);
    ctx.save();
    drawShadow(ctx, c, x + 8, 344, 54, 10, 0.75);
    ctx.translate(x, y);
    ctx.rotate(-0.08);
    // Tank body
    cushionBody(ctx, -40, -56, 80, 126, 18, tankCol, { lw: 2.6 });
    // Top cap
    cushionBody(ctx, -16, -70, 32, 18, 6, capCol, { lw: 2.2 });
    // Shoulder strap loop
    ctx.strokeStyle = darken(c.s8, 0.25);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-40, -34);
    ctx.quadraticCurveTo(-62, 12, -38, 56);
    ctx.stroke();
    // Hose + spray wand resting idle on right
    ctx.strokeStyle = darken(c.stroke, 0.2);
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(40, 42);
    ctx.bezierCurveTo(68, 56, 74, 20, 68, -28);
    ctx.stroke();
    ctx.strokeStyle = pal.steel;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(68, -28);
    ctx.lineTo(84, -84);
    ctx.stroke();
    ctx.restore();
  }

  _drawSeedPacket(ctx, x, y, w, h, c, pal) {
    const paperCol = pal.day ? mix(c.s2, c.bgSurface, 0.56) : mix(c.s8, c.raised, 0.42);
    const rimCol = darken(paperCol, 0.42);
    ctx.save();
    drawShadow(ctx, c, x + w / 2, y + h + 4, w * 0.44, 9, 0.7);
    cushionBody(ctx, x, y, w, h, 10, paperCol, { lw: 2.5, shade: 0.12, rimCol });
    // Crimped top seal band
    ctx.fillStyle = alpha(darken(paperCol, 0.2), 0.45);
    ctx.fillRect(x + 4, y + 6, w - 8, 12);
    // Simple neutral cotton-boll emblem (no glow!)
    const ex = x + w / 2;
    const ey = y + 52;
    for (const [ox, oy] of [[-11, 2], [11, 2], [0, -9]]) {
      cushionDisc(ctx, ex + ox, ey + oy, 11, pal.cotton, { lw: 1.8, rimCol: pal.cottonRim });
    }
    // Plain printed label
    ctx.font = font(c, 800, 25, true);
    ctx.fillStyle = inkOn(c, paperCol);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Bt cotton', ex, y + 96);
    ctx.font = font(c, 700, 20, false);
    ctx.fillText('seeds', ex, y + 118);
    ctx.restore();
  }
}
