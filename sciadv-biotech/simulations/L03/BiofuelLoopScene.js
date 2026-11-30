// BiofuelLoopScene.js - L03 blk-l03-s06 (3 beats):
// Q-63b bio rule: TWO clearly separated biofuel stations:
//   (1) Fermentation tank (sugars/crop waste -> Ethanol + Biogas; NEVER "fermenter")
//   (2) Oil press + chem step (plant/algal oil -> Biodiesel; NEVER via fermentation tank!)
// B0: Two separated branches highlighted with fuel flow.
// B1: Animated glowing CO2 particles orbiting burner -> sunlit algae pond -> split return arrows,
//     lap counter ticking cleanly then resting.
// B2: Contrasts one-way fossil fuel pipe sending underground carbon upward out of frame.
// Zero resume leak (stage-pure enter()), CONTINUOUS = false, CONTROLS_IN_SIGHT = true, >=24px text.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, mix, darken, lighten, inkOn, pill, drawBackdrop, drawCard, drawSunbeam,
  clamp01, lerp, inOutSine, rr, font, mulberry32,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc, focusGlow, drawProcessArrow, drawBubbles,
} from '../shared/index.js';

const H = 430;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }], // B0: Two separated routes (Fermentation tank vs Oil press + chem)
  [{ idx: 1, dwellMs: null }], // B1: Algae CO2 carbon loop animates 1 lap -> rests
  [{ idx: 2, dwellMs: null }], // B2: One-way fossil fuel pipe beside completed loop
];

const TANK = { x: 118, y: 74, w: 144, h: 118 };     // Fermentation tank (Ethanol + Biogas)
const PRESS = { x: 300, y: 74, w: 158, h: 118 };    // Oil press + chem step (Biodiesel)
const ENGINE = { x: 266, y: 278, w: 146, h: 74 };   // Engine burner
const POND = { x: 102, y: 316, rx: 72, ry: 34 };    // Sunlit algae pond
const FOSSIL = { x: 478, y: 58, w: 186, h: 356 };   // Right fossil pipe card

const rng = mulberry32(19);
const ALGAE_PADS = Array.from({ length: 12 }, () => ({
  ang: rng() * TAU,
  dist: 0.18 + rng() * 0.62,
  r: 8 + rng() * 5,
}));

function quadPt(x0, y0, cx, cy, x1, y1, u) {
  const m = 1 - u;
  return {
    x: m * m * x0 + 2 * m * u * cx + u * u * x1,
    y: m * m * y0 + 2 * m * u * cy + u * u * y1,
  };
}

export class BiofuelLoopScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'field';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = { 3: BEAT_STEP_MAP };
  static ARIA_LABEL = 'A renewable biofuel carbon loop with two separate routes — a fermentation tank making ethanol and biogas, and an oil press plus chemical step making biodiesel — feeding an engine whose carbon dioxide feeds a sunlit algae pond returning sugars and oil, contrasted beside a one-way fossil fuel pipe.';

  static CONTROLS = [
    { type: 'button', id: 'runLoop', label: 'Run one lap' },
    { type: 'button', id: 'runFossil', label: 'Run fossil' },
    { type: 'button', id: 'reset', label: 'Reset' },
  ];

  constructor(container, config) {
    super(container, config);
    this._laps = 0;
    this._mode = 'routes'; // 'routes' | 'loop' | 'fossil'
    this._animT = 0;
    this._animDur = 0;
    this._lapTicked = false;
    this._fossilDone = false;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'routes': [108, 66, 358, 178],
      'tank': [TANK.x - 6, TANK.y - 6, TANK.w + 12, TANK.h + 52],
      'press': [PRESS.x - 6, PRESS.y - 6, PRESS.w + 12, PRESS.h + 52],
      'loop': [14, 58, 454, 356],
      'co2': [124, 294, 186, 114],
      'fossil': [FOSSIL.x, FOSSIL.y, FOSSIL.w, FOSSIL.h],
    };
  }

  _startAnim(mode, durSec) {
    this._mode = mode;
    this._animT = 0;
    this._animDur = Math.max(0.01, durSec);
    this._lapTicked = false;
    if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this._animT = this._animDur;
      if (mode === 'loop') {
        this._laps += 1;
        this._lapTicked = true;
      } else if (mode === 'fossil') {
        this._fossilDone = true;
      }
    } else {
      this.animateFor(this._animDur * 1000 + 350);
    }
  }

  // Stage-pure enter() -> zero resume leak!
  enter(stage) {
    if (stage === 0) {
      this._laps = 0;
      this._fossilDone = false;
      this._startAnim('routes', 2.2);
    } else if (stage === 1) {
      this._laps = 0;
      this._fossilDone = false;
      this._startAnim('loop', 3.4);
    } else {
      this._laps = 1;
      this._fossilDone = false;
      this._startAnim('fossil', 2.4);
    }
    this.requestUiUpdate?.();
  }

  update(dt) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + dt);
      const u = clamp01(this._animT / Math.max(0.01, this._animDur));
      if (this._mode === 'loop' && !this._lapTicked && u >= 0.94) {
        this._lapTicked = true;
        this._laps = Math.min(9, this._laps + 1);
      }
      if (this._mode === 'fossil' && u >= 0.92) {
        this._fossilDone = true;
      }
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'runLoop') {
      this._startAnim('loop', 3.4);
    } else if (id === 'runFossil') {
      this._fossilDone = false;
      this._startAnim('fossil', 2.4);
    } else if (id === 'reset') {
      this._laps = 0;
      this._fossilDone = false;
      this._mode = 'routes';
      this._animT = this._animDur;
      this.animateFor(150);
    }
    this.requestUiUpdate?.();
  }

  // ---- Drawing ---------------------------------------------------------------

  draw(ctx, c) {
    const pal = bioPalette(c);
    const u = this._animDur > 0 ? clamp01(this._animT / this._animDur) : 1;

    drawBackdrop(ctx, c, 'field', { t: 0 });
    drawSunbeam(ctx, c, 24, 152, 8, 196, 56, 360, pal.day ? 0.42 : 0.24);

    this._drawHeader(ctx, c, pal);
    this._drawBiofuelLoop(ctx, c, pal, u);
    this._drawFossilCard(ctx, c, pal, u);
  }

  _drawHeader(ctx, c, pal) {
    const title = this.stage === 2
      ? 'Loop vs one-way fossil'
      : (this.stage === 1 ? 'Carbon loops via algae' : 'Two biofuel routes');
    const bg = this.stage === 2
      ? (pal.day ? darken(c.bad, 0.12) : c.bad)
      : (this.stage === 1 ? (pal.day ? darken(c.good, 0.14) : c.good) : (pal.day ? darken(c.accent, 0.16) : c.accent));
    pill(ctx, c, title, 16, 26, { align: 'left', bg, ink: inkOn(c, bg), size: 25 });

    pill(ctx, c, `Laps: ${this._laps}`, W - 16, 26, {
      align: 'right',
      bg: c.bgSurface,
      ink: c.label,
      size: 25,
    });
  }

  _drawBiofuelLoop(ctx, c, pal, u) {
    const isRoutes = this._mode === 'routes';
    const isLoop = this._mode === 'loop';
    const fuelFlowU = isRoutes ? inOutSine(u) : (isLoop ? clamp01(u / 0.28) : 1);
    const burnActive = isLoop && u >= 0.2 && u <= 0.44;
    const co2U = isLoop ? clamp01((u - 0.3) / 0.36) : 0;
    const returnU = isLoop ? clamp01((u - 0.64) / 0.34) : 0;
    const pondGrowth = Math.min(4, this._laps + (isLoop && u > 0.62 ? 1 : 0));

    // Left panel framing the renewable loop
    drawCard(ctx, c, 14, 58, 454, 356, 1, { accent: c.good });

    // 1. Return arrows from Algae Pond -> Fermentation (sugars) & Oil Press (algal oil)
    // Sugars path: pond top-left -> tank left
    drawProcessArrow(ctx, POND.x - 18, POND.y - 34, 140, {
      x2: TANK.x - 4,
      y2: TANK.y + 52,
      curve: 46,
      color: c.good,
      width: 9,
      progress: 1,
    }, c);

    // Algal oil path: pond top -> rises between stations -> Oil Press left (NEVER touches fermentation tank!)
    drawProcessArrow(ctx, POND.x + 36, POND.y - 30, 180, {
      x2: PRESS.x + 6,
      y2: PRESS.y + 92,
      curve: -22,
      color: c.gold,
      width: 9,
      progress: 1,
    }, c);

    // 2. Fuel pipes down into Engine (clearly separated!)
    // Tank -> Engine (Ethanol & Biogas)
    drawProcessArrow(ctx, TANK.x + TANK.w * 0.52, TANK.y + TANK.h + 4, 80, {
      x2: ENGINE.x + 28,
      y2: ENGINE.y - 6,
      curve: 10,
      color: c.s3,
      width: 9,
      progress: 1,
    }, c);

    // Oil Press -> Engine (Biodiesel — completely separate!)
    drawProcessArrow(ctx, PRESS.x + PRESS.w * 0.56, PRESS.y + PRESS.h + 4, 80, {
      x2: ENGINE.x + ENGINE.w - 22,
      y2: ENGINE.y - 6,
      curve: -10,
      color: c.s2,
      width: 9,
      progress: 1,
    }, c);

    // 3. CO2 return curve from Engine -> Sunlit Algae Pond
    const co2GlowActive = isLoop && u >= 0.28 && u <= 0.7;
    if (co2GlowActive) {
      focusGlow(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(ENGINE.x + 6, ENGINE.y + ENGINE.h * 0.65);
        ctx.quadraticCurveTo(222, 398, POND.x + POND.rx - 4, POND.y + 18);
      }, c.s7, 10);
    }
    drawProcessArrow(ctx, ENGINE.x + 6, ENGINE.y + ENGINE.h * 0.65, 110, {
      x2: POND.x + POND.rx - 4,
      y2: POND.y + 18,
      curve: -36,
      color: c.s7,
      width: 10,
      progress: 1,
    }, c);

    // 4. Station 1: Fermentation Tank (sugars -> Ethanol & Biogas)
    this._drawFermentationTank(ctx, c, pal, isRoutes ? u : (isLoop ? u : 0));

    // 5. Station 2: Oil Press + Chemical Step (algal/plant oil -> Biodiesel)
    this._drawOilPress(ctx, c, pal, isRoutes ? u : (isLoop ? u : 0));

    // 6. Sunlit Algae Pond
    this._drawAlgaePond(ctx, c, pal, pondGrowth);

    // 7. Engine Burner
    this._drawEngine(ctx, c, pal, burnActive, u);

    // 8. Animated flowing fuel / CO2 / biomass particles
    if (isRoutes || (isLoop && fuelFlowU < 1)) {
      const p1 = quadPt(TANK.x + TANK.w * 0.52, TANK.y + TANK.h + 6, 206, 232, ENGINE.x + 28, ENGINE.y - 4, fuelFlowU);
      const p2 = quadPt(PRESS.x + PRESS.w * 0.56, PRESS.y + PRESS.h + 6, 392, 234, ENGINE.x + ENGINE.w - 22, ENGINE.y - 4, fuelFlowU);
      cushionDisc(ctx, p1.x, p1.y, 9, c.s3, { lw: 2 });
      cushionDisc(ctx, p2.x, p2.y, 9, c.s2, { lw: 2 });
    }

    if (isLoop && co2U > 0 && co2U < 1) {
      for (let i = 0; i < 3; i++) {
        const pu = clamp01(co2U - i * 0.1);
        if (pu <= 0) continue;
        const pt = quadPt(ENGINE.x + 6, ENGINE.y + ENGINE.h * 0.65, 222, 394, POND.x + POND.rx - 4, POND.y + 18, inOutSine(pu));
        focusGlow(ctx, () => {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 8, 0, TAU);
        }, c.s7, 6);
        cushionDisc(ctx, pt.x, pt.y, 8, c.s7, { lw: 2 });
      }
    }

    if (isLoop && returnU > 0 && returnU < 1) {
      const ru = inOutSine(returnU);
      // Sugars -> Fermentation tank
      const sp = quadPt(POND.x - 18, POND.y - 34, 42, 186, TANK.x - 4, TANK.y + 52, ru);
      cushionDisc(ctx, sp.x, sp.y, 8.5, c.good, { lw: 2 });
      // Algal oil -> Oil press
      const op = quadPt(POND.x + 36, POND.y - 30, 214, 202, PRESS.x + 6, PRESS.y + 92, ru);
      cushionDisc(ctx, op.x, op.y, 8.5, c.gold, { lw: 2 });
    }

    // Crisp non-overlapping route pills
    const ethBg = pal.day ? darken(c.s3, 0.16) : c.s3;
    pill(ctx, c, 'Ethanol + Biogas', TANK.x + TANK.w / 2, TANK.y + TANK.h + 26, {
      align: 'center',
      bg: ethBg,
      ink: inkOn(c, ethBg),
      size: 21,
    });

    const bioBg = pal.day ? darken(c.s2, 0.18) : c.s2;
    pill(ctx, c, 'Biodiesel', PRESS.x + PRESS.w / 2, PRESS.y + PRESS.h + 26, {
      align: 'center',
      bg: bioBg,
      ink: inkOn(c, bioBg),
      size: 22,
    });

    const co2Bg = pal.day ? darken(c.s7, 0.16) : c.s7;
    pill(ctx, c, 'CO\u2082', 222, 386, {
      align: 'center',
      bg: co2Bg,
      ink: inkOn(c, co2Bg),
      size: 23,
    });
  }

  _drawFermentationTank(ctx, c, pal, animU) {
    const { x, y, w, h } = TANK;
    const bodyCol = pal.day ? c.s1 : mix(c.s1, c.raised, 0.2);

    // Top dome
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + 18, w * 0.44, 16, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = lighten(bodyCol, 0.16);
    ctx.fill();
    ctx.strokeStyle = darken(bodyCol, 0.4);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Main vessel
    cushionBody(ctx, x + 8, y + 16, w - 16, h - 18, 14, bodyCol, { lw: 2.5 });

    // Inner broth window with subtle bubbles during active flow
    const winX = x + 22;
    const winY = y + 36;
    const winW = w - 44;
    const winH = 38;
    rr(ctx, winX, winY, winW, winH, 8);
    ctx.fillStyle = pal.broth;
    ctx.fill();
    ctx.strokeStyle = darken(pal.broth, 0.4);
    ctx.lineWidth = 2;
    ctx.stroke();
    drawBubbles(ctx, { x: winX + 4, y: winY + 2, w: winW - 8, h: winH - 4 }, animU, {
      count: 5, seed: 29, minR: 2.5, maxR: 4.5,
    }, c);

    // Bold station title in high-contrast plate (NEVER "fermenter"!)
    pill(ctx, c, 'Fermentation', x + w / 2, y + h - 18, {
      align: 'center',
      bg: c.bgSurface,
      ink: c.label,
      size: 21,
    });
  }

  _drawOilPress(ctx, c, pal, animU) {
    const { x, y, w, h } = PRESS;
    const bodyCol = pal.day ? darken(mix(c.s8, c.s2, 0.45), 0.24) : darken(mix(c.s8, c.s2, 0.38), 0.18);
    cushionBody(ctx, x, y + 12, w, h - 14, 14, bodyCol, { lw: 2.5 });

    // Press roller wheel on left + reactor flask icon on right
    const wx = x + 38;
    const wy = y + 48;
    cushionDisc(ctx, wx, wy, 17, darken(bodyCol, 0.22), { lw: 2.2 });
    const spokeA = animU * Math.PI * 2;
    ctx.strokeStyle = inkOn(c, bodyCol);
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(wx - Math.cos(spokeA) * 10, wy - Math.sin(spokeA) * 10);
    ctx.lineTo(wx + Math.cos(spokeA) * 10, wy + Math.sin(spokeA) * 10);
    ctx.stroke();

    // Plus sign & oil drop flask
    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = inkOn(c, bodyCol);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('+', x + 76, wy);

    const fx = x + 114;
    ctx.beginPath();
    ctx.moveTo(fx, wy - 16);
    ctx.quadraticCurveTo(fx + 16, wy + 2, fx, wy + 16);
    ctx.quadraticCurveTo(fx - 16, wy + 2, fx, wy - 16);
    ctx.closePath();
    ctx.fillStyle = c.gold;
    ctx.fill();
    ctx.strokeStyle = darken(c.gold, 0.42);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Two-line crisp label
    ctx.font = font(c, 800, 21, true);
    ctx.fillStyle = inkOn(c, bodyCol);
    ctx.fillText('Oil press +', x + w / 2, y + h - 30);
    ctx.fillText('chem step', x + w / 2, y + h - 10);
  }

  _drawAlgaePond(ctx, c, pal, growth) {
    const { x, y, rx, ry } = POND;
    // Water basin
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fillStyle = pal.water;
    ctx.fill();
    ctx.strokeStyle = darken(pal.water, 0.42);
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // Growing algae pads
    const padCount = Math.min(ALGAE_PADS.length, 4 + growth * 2);
    for (let i = 0; i < padCount; i++) {
      const p = ALGAE_PADS[i];
      const px = x + Math.cos(p.ang) * rx * p.dist;
      const py = y + Math.sin(p.ang) * ry * p.dist;
      const pr = p.r + growth * 0.7;
      ctx.beginPath();
      ctx.ellipse(px, py, pr, pr * 0.62, 0, 0, TAU);
      ctx.fillStyle = pal.leaf;
      ctx.fill();
      ctx.strokeStyle = darken(pal.leaf, 0.42);
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    pill(ctx, c, 'Algae pond', x, y + ry + 20, {
      align: 'center',
      bg: c.bgSurface,
      ink: c.label,
      size: 23,
    });
  }

  _drawEngine(ctx, c, pal, burnActive, animU) {
    const { x, y, w, h } = ENGINE;
    const engCol = pal.day ? c.s4 : mix(c.s4, c.raised, 0.16);
    cushionBody(ctx, x, y, w, h, 12, engCol, { lw: 2.5 });

    // Flywheel on right end
    const fx = x + w - 24;
    const fy = y + h / 2;
    cushionDisc(ctx, fx, fy, 16, darken(engCol, 0.2), { lw: 2 });
    const ang = burnActive ? animU * TAU * 4 : 0.6;
    ctx.strokeStyle = inkOn(c, engCol);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(fx - Math.cos(ang) * 9, fy - Math.sin(ang) * 9);
    ctx.lineTo(fx + Math.cos(ang) * 9, fy + Math.sin(ang) * 9);
    ctx.stroke();

    // Warm flame puff while burning
    if (burnActive) {
      ctx.beginPath();
      ctx.moveTo(x + 22, y + 6);
      ctx.quadraticCurveTo(x + 10, y - 16, x + 22, y - 28);
      ctx.quadraticCurveTo(x + 34, y - 16, x + 22, y + 6);
      ctx.fillStyle = c.flame;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 22, y - 10, 5, 0, TAU);
      ctx.fillStyle = lighten(c.flame, 0.42);
      ctx.fill();
    }

    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = inkOn(c, engCol);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Engine', x + (w - 34) / 2, y + h / 2 + 1);
  }

  _drawFossilCard(ctx, c, pal, u) {
    const isLit = this.stage === 2 || this._mode === 'fossil' || this._fossilDone;
    const fCol = pal.day ? darken(c.bad, 0.1) : c.bad;
    const cx = FOSSIL.x + FOSSIL.w / 2;

    ctx.save();
    ctx.globalAlpha = isLit ? 1 : 0.45;
    drawCard(ctx, c, FOSSIL.x, FOSSIL.y, FOSSIL.w, FOSSIL.h, 1, {
      accent: isLit ? c.bad : c.waste,
    });

    // Top title pill
    pill(ctx, c, 'Fossil fuel', cx, FOSSIL.y + 24, {
      align: 'center',
      bg: fCol,
      ink: inkOn(c, fCol),
      size: 24,
    });

    // Upward one-way CO2 arrow leaving out the top of the pipe
    drawProcessArrow(ctx, cx, 266, 152, {
      x2: cx,
      y2: 112,
      color: fCol,
      width: 12,
      progress: 1,
    }, c);

    // Animated escaping smoke puffs during fossil run
    if (this._mode === 'fossil' && u > 0.25 && u < 0.98) {
      const pu = clamp01((u - 0.25) / 0.72);
      const py = lerp(252, 86, pu);
      const puffA = pu > 0.75 ? (1 - pu) / 0.25 : 0.9;
      ctx.save();
      ctx.globalAlpha = puffA * (isLit ? 1 : 0.45);
      cushionDisc(ctx, cx - 10, py + 4, 10, c.waste, { lw: 1.6, hi: false });
      cushionDisc(ctx, cx + 10, py - 4, 11, c.waste, { lw: 1.6, hi: false });
      cushionDisc(ctx, cx, py - 12, 8, c.waste, { lw: 1.6, hi: false });
      ctx.restore();
    }

    // One-way CO2 label cleanly centred beside/over mid-shaft (zero overlap with Fossil fuel pill!)
    pill(ctx, c, this._fossilDone ? 'No return' : 'CO\u2082 out', cx, 194, {
      align: 'center',
      bg: c.bgSurface,
      ink: c.label,
      size: 23,
    });

    // Burner block
    const burnCol = pal.day ? c.s4 : mix(c.s4, c.raised, 0.2);
    cushionBody(ctx, cx - 54, 270, 108, 44, 10, burnCol, { lw: 2.2 });
    if (this._mode === 'fossil' && u >= 0.15 && u <= 0.48) {
      ctx.beginPath();
      ctx.arc(cx, 262, 10, 0, TAU);
      ctx.fillStyle = c.flame;
      ctx.fill();
    }
    ctx.font = font(c, 800, 22, true);
    ctx.fillStyle = inkOn(c, burnCol);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Burner', cx, 293);

    // Pipe up from underground store
    cushionBody(ctx, cx - 8, 314, 16, 26, 4, pal.steel, { lw: 1.8 });

    // Underground coal/oil store at bottom
    const ugCol = pal.day ? darken(c.waste, 0.25) : mix(c.waste, c.bgDeep, 0.22);
    cushionBody(ctx, FOSSIL.x + 14, 338, FOSSIL.w - 28, 60, 10, ugCol, { lw: 2.4 });
    ctx.font = font(c, 800, 22, true);
    ctx.fillStyle = inkOn(c, ugCol);
    ctx.fillText('Underground', cx, 369);
    ctx.restore();
  }

  testState() {
    return {
      stage: this.stage,
      laps: this._laps,
      mode: this._mode,
      tankLabel: 'Fermentation',
      hasFermenter: false,
      ethanolFeed: 'tank',
      biogasFeed: 'tank',
      biodieselFeed: 'press',
      fossilDone: this._fossilDone,
      fossilReturns: false,
    };
  }
}
