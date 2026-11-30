// EscapeScene.js - L06 blk-l06-s08 (3 beats, BIO-FIXED): containment vs open world.
// NEVER streams fermenter bacteria onto Bt cotton or weeds!
// B0 (Inside containment): cast sealed steel fermenter sends purified medicine to a clean vial
//     while spent broth animates through a Stage 6 heat-steriliser where live green microbes
//     turn grey/inactive before exiting to the drain.
// B1 (Beyond the tank): clean split view separates sealed factory gauges left from the open
//     world right (healthy cast cotton plant + SimFigure farmer & scientist/patient, zero spill).
// B2 (Human choices): factory gauges dim while a balanced decision-scale emblem lights over
//     the open world, bridging cleanly into L07 Ethics.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, lighten, darken, inkOn, rr, font, drawFloor,
  clamp01, lerp, inOutSine, outBack,
} from 'simulations/base/kit/SimLook.js';
import {
  bioPalette, cushionBody, cushionDisc, focusGlow,
  drawFermenterTank, drawCottonPlant, drawBiotechPerson, drawProcessArrow,
} from '../shared/index.js';

const W = 680;
const H = 432;
const FLOOR_Y = 382;

const MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const S_INSIDE = 0;
const S_BEYOND = 1;
const S_SCALE = 2;

// Deterministic microbe dots moving through Stage 6 heat-steriliser (B0)
const WASTE_DOTS = [
  { offset: 0.05, dy: -8 },
  { offset: 0.22, dy: 6 },
  { offset: 0.40, dy: -4 },
  { offset: 0.58, dy: 8 },
  { offset: 0.76, dy: -6 },
  { offset: 0.90, dy: 4 },
];

// Deterministic clean product drops moving to purified vial (B0)
const MED_DROPS = [0.12, 0.36, 0.62, 0.86];

export class EscapeScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static BEAT_STEP_MAP = MAP;
  static ARIA_LABEL = 'Containment inside a steel fermenter versus the open world beyond factory walls. Beat 0 shows the sealed fermenter purifying medicine into a clean vial while spent broth passes through a heat steriliser where live microbes become inactive before draining. Beat 1 separates the sealed factory from an open cotton field and community with zero bacterial spill. Beat 2 dims the factory gauges and highlights a balanced decision scale over the open world.';
  static CONTROLS = [
    {
      type: 'segmented',
      id: 'view',
      label: 'View',
      options: [
        { value: 'inside', label: 'Inside containment' },
        { value: 'beyond', label: 'Beyond the tank' },
      ],
      value: 'inside',
    },
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._view = 'inside';     // 'inside' | 'beyond'
    this._showScale = false;
    this._animT = 0;
    this._animDur = 2.4;
  }

  enter(stage) {
    this._animT = 0;
    if (stage === S_INSIDE) {
      this._view = 'inside';
      this._showScale = false;
      this._animDur = 2.4;
    } else if (stage === S_BEYOND) {
      this._view = 'beyond';
      this._showScale = false;
      this._animDur = 2.0;
    } else {
      this._view = 'beyond';
      this._showScale = true;
      this._animDur = 2.0;
    }
    this.animateFor(Math.round((this._animDur + 0.35) * 1000));
    this.requestUiUpdate?.();
  }

  _setView(v) {
    this._view = v === 'beyond' ? 'beyond' : 'inside';
    this._showScale = this._view === 'beyond' && this.stage === S_SCALE;
    this._animT = 0;
    this._animDur = this._view === 'inside' ? 2.4 : 2.0;
    this.animateFor(Math.round((this._animDur + 0.35) * 1000));
    this.requestUiUpdate?.();
  }

  _replay() {
    this._animT = 0;
    this.animateFor(Math.round((this._animDur + 0.35) * 1000));
  }

  update(dt) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + dt);
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  getControlValue(id) {
    if (id === 'view') return this._view;
    return super.getControlValue(id);
  }

  onControlChange(id, value) {
    if (id === 'view') {
      this._setView(value === 'beyond' ? 'beyond' : 'inside');
    } else if (id === 'replay') {
      this._replay();
    }
  }

  narrParts() {
    if (this._view === 'inside') {
      return {
        'sealed-tank': [28, 32, 224, 344],
        'waste-treat': [274, 214, 392, 168],
        'boundary-line': null,
        'outside-world': null,
        'decision-scale': null,
      };
    }
    return {
      'sealed-tank': [20, 62, 222, 324],
      'waste-treat': null,
      'boundary-line': [246, 20, 92, 372],
      'outside-world': [338, 128, 330, 266],
      'decision-scale': this._showScale ? [406, 30, 210, 152] : null,
    };
  }

  testState() {
    return {
      stage: this.stage,
      view: this._view,
      showScale: this._showScale,
      progress: Math.round(clamp01(this._animT / this._animDur) * 100) / 100,
      zeroBacterialSpill: true,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    const u = clamp01(this._animT / this._animDur);

    if (this._view === 'inside') {
      this._drawInsideView(ctx, c, pal, u);
    } else {
      this._drawBeyondView(ctx, c, pal, u);
    }
  }

  _drawInsideView(ctx, c, pal, u) {
    // Clean lab/factory interior backdrop (deterministic, zero age leak)
    ctx.fillStyle = pal.day ? mix(c.bgSurface, c.s1, 0.06) : c.bgDeep;
    ctx.fillRect(0, 0, W, H);
    drawFloor(ctx, c, FLOOR_Y);

    // Subtle steel containment enclosure outline around tank
    ctx.save();
    ctx.strokeStyle = alpha(c.s1, 0.35);
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    rr(ctx, 26, 26, 224, 360, 16);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Cast sealed steel fermenter on left (smooth deterministic spin + bubbles during u: 0..1)
    const tank = drawFermenterTank(ctx, 138, 224, 246, {
      spinAngle: u * Math.PI * 4,
      bubbleT: u * 2.2,
      coolantT: u * 1.6,
      level: 0.72,
      turbidity: 0.45,
      bubbles: true,
    }, c);

    // Sealed filter badge above tank
    const sealedCol = mix(c.s3, c.bgSurface, 0.72);
    cushionBody(ctx, 44, 34, 188, 36, 10, sealedCol, { lw: 2, shade: 0.08 });
    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = inkOn(c, sealedCol);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Sealed tank', 138, 53);

    // === TOP BRANCH: Purified medicine -> clean vial ===
    const medY = 122;
    const pipeX0 = tank.bounds.x + tank.bounds.w + 4;
    const vialX = 548;
    drawProcessArrow(ctx, pipeX0, medY, 156, {
      x2: vialX - 72,
      y2: medY,
      color: c.s1,
      width: 7,
      progress: clamp01(u * 1.4),
    }, c);

    // Clean drops traveling along top product line
    for (const off of MED_DROPS) {
      const p = clamp01((u * 1.35 - off * 0.65) / 0.55);
      if (p > 0.02 && p < 0.98) {
        const dx = lerp(pipeX0 + 8, vialX - 80, inOutSine(p));
        cushionDisc(ctx, dx, medY, 6, lighten(c.s1, 0.15), { lw: 1.8 });
      }
    }

    // Clean purified medicine vial
    this._drawMedicineVial(ctx, c, pal, vialX, medY, clamp01(u * 1.15));

    // === BOTTOM BRANCH: Spent broth -> Stage 6 Heat-Steriliser -> Safe Drain ===
    const wasteY = 294;
    const unitX = 308;
    const unitW = 144;
    const unitH = 82;
    const drainX = 602;

    // Pipe from tank outlet to heat steriliser
    ctx.strokeStyle = darken(pal.steel, 0.35);
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tank.parts.outlet.x, tank.parts.outlet.y);
    ctx.lineTo(tank.parts.outlet.x, wasteY);
    ctx.lineTo(unitX, wasteY);
    ctx.stroke();

    // Pipe from heat steriliser to drain
    ctx.beginPath();
    ctx.moveTo(unitX + unitW, wasteY);
    ctx.lineTo(drainX - 30, wasteY);
    ctx.stroke();

    // Inner pipe channel
    ctx.strokeStyle = mix(pal.broth, c.bgDeep, 0.35);
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(tank.parts.outlet.x, tank.parts.outlet.y);
    ctx.lineTo(tank.parts.outlet.x, wasteY);
    ctx.lineTo(drainX - 30, wasteY);
    ctx.stroke();

    // Stage 6 Heat-Steriliser Chamber
    const heatGlow = 0.45 + 0.55 * Math.sin(u * Math.PI * 3);
    focusGlow(ctx, () => {
      rr(ctx, unitX, wasteY - unitH / 2, unitW, unitH, 14);
    }, pal.warm, 8 + heatGlow * 4);
    cushionBody(ctx, unitX, wasteY - unitH / 2, unitW, unitH, 14,
      mix(pal.warm, c.bgSurface, pal.day ? 0.52 : 0.65), { lw: 2.6, shade: 0.12 });

    // Glowing heating coils inside steriliser
    ctx.strokeStyle = pal.warm;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const cx = unitX + 24 + k * 32;
      ctx.moveTo(cx, wasteY - 28);
      ctx.lineTo(cx, wasteY + 28);
    }
    ctx.stroke();

    // Heat steriliser label above unit
    const heatLabelBg = mix(pal.warm, c.bgSurface, 0.72);
    cushionBody(ctx, unitX - 18, wasteY - unitH / 2 - 42, unitW + 36, 36, 10,
      heatLabelBg, { lw: 2, shade: 0.08 });
    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = inkOn(c, heatLabelBg);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Heat 121 \u00b0C', unitX + unitW / 2, wasteY - unitH / 2 - 23);

    // Animated waste microbes: LIVE GREEN before/entering steriliser -> GREY/INACTIVE leaving to drain!
    const startX = tank.bounds.x + tank.bounds.w - 6;
    const endX = drainX - 24;
    const inactiveCol = mix(c.labelMuted, c.bgSurface, 0.25);
    for (const d of WASTE_DOTS) {
      // Advance smoothly during u: 0..1; settle spaced nicely along the sterilised pipe
      const travel = clamp01(d.offset * 0.52 + u * 0.55);
      const dx = lerp(startX, endX, travel);
      // Inactivation happens inside the heat chamber (unitX + 20 .. unitX + unitW - 14)
      const killT = clamp01((dx - (unitX + 18)) / (unitW - 36));
      const dotCol = mix(pal.bacterium, inactiveCol, killT);
      const r = lerp(7.5, 5.5, killT);
      cushionDisc(ctx, dx, wasteY + d.dy * (1 - 0.5 * killT), r, dotCol, {
        lw: 1.8,
        rimCol: darken(dotCol, 0.35),
      });
    }

    // Drain grate on bottom-right
    this._drawSafeDrain(ctx, c, pal, drainX, wasteY);

    // Short bottom label well clear of Heat 121 C box corner
    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('Inactive to drain', W - 18, wasteY + 46);
  }

  _drawMedicineVial(ctx, c, pal, cx, cy, fillFrac) {
    // Vial glass body
    const vw = 68;
    const vh = 96;
    const vx = cx - vw / 2;
    const vy = cy - vh / 2 + 6;

    // Neck & cap
    cushionBody(ctx, cx - 20, vy - 18, 40, 20, 6, pal.steel, { lw: 2.2 });
    cushionBody(ctx, cx - 24, vy - 28, 48, 14, 5, c.s1, { lw: 2.2 });

    // Glass body
    cushionBody(ctx, vx, vy, vw, vh, 14, mix(c.glass, c.bgSurface, 0.55), { lw: 2.6, shade: 0.08 });

    // Clean purified liquid filling inside
    const liqH = Math.max(12, (vh - 14) * (0.25 + 0.6 * fillFrac));
    const liqY = vy + vh - 6 - liqH;
    ctx.fillStyle = alpha(c.s1, 0.72);
    rr(ctx, vx + 6, liqY, vw - 12, liqH, 10);
    ctx.fill();

    // Label below vial
    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = pal.day ? darken(c.s1, 0.38) : lighten(c.s1, 0.32);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Pure medicine', cx, vy + vh + 10);
  }

  _drawSafeDrain(ctx, c, pal, cx, cy) {
    const w = 74;
    const h = 44;
    cushionBody(ctx, cx - w / 2, cy - h / 2, w, h, 10, pal.steel, { lw: 2.4 });
    ctx.fillStyle = darken(pal.steel, 0.45);
    for (let k = 0; k < 4; k++) {
      rr(ctx, cx - w / 2 + 10 + k * 15, cy - 12, 8, 24, 3);
      ctx.fill();
    }
  }

  _drawBeyondView(ctx, c, pal, u) {
    const splitX = 290;
    const dimFactory = this._showScale ? lerp(1, 0.34, inOutSine(clamp01(u * 1.1))) : 1;

    // Left half backdrop: cool sealed factory wall
    ctx.fillStyle = pal.day ? mix(c.bgSurface, pal.steel, 0.16) : mix(c.bgDeep, pal.steel, 0.12);
    ctx.fillRect(0, 0, splitX, H);

    // Right half backdrop: open daylight/night sky + soft earth
    ctx.fillStyle = pal.day ? mix(c.bgSurface, c.water, 0.14) : mix(c.bgDeep, c.s7, 0.12);
    ctx.fillRect(splitX, 0, W - splitX, FLOOR_Y);
    ctx.fillStyle = pal.day ? mix(pal.leaf, c.bgSurface, 0.72) : mix(pal.leaf, c.bgDeep, 0.72);
    ctx.fillRect(splitX, FLOOR_Y, W - splitX, H - FLOOR_Y);
    drawFloor(ctx, c, FLOOR_Y);

    // === LEFT HALF: Sealed factory tank + green gauges (dims on B2!) ===
    ctx.save();
    ctx.globalAlpha = dimFactory;
    drawFermenterTank(ctx, 134, 246, 214, {
      spinAngle: u * Math.PI * 2.5,
      bubbleT: u * 1.4,
      coolantT: u * 1.1,
      level: 0.7,
      turbidity: 0.4,
      bubbles: true,
    }, c);

    // Sealed gauges pill strip above tank
    const gCol = mix(c.s3, c.bgSurface, 0.72);
    cushionBody(ctx, 26, 36, 214, 42, 12, gCol, { lw: 2.2, shade: 0.08 });
    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = inkOn(c, gCol);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('37 \u00b0C  \u2022  Sterile', 133, 58);

    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Sealed factory', 134, FLOOR_Y + 12);
    ctx.restore();

    // === CENTER: Factory boundary wall ===
    const wallSlide = this._showScale ? 1 : inOutSine(clamp01(u * 1.35));
    const wallTop = lerp(FLOOR_Y, 24, wallSlide);
    ctx.save();
    // Solid architectural boundary pillar
    cushionBody(ctx, splitX - 8, wallTop, 16, FLOOR_Y - wallTop + 8, 6, darken(pal.steel, 0.15), { lw: 2.4 });
    // Dashed upper guard line
    ctx.strokeStyle = alpha(c.label, 0.45);
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.moveTo(splitX, 18);
    ctx.lineTo(splitX, FLOOR_Y + 42);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // === RIGHT HALF: Open world (healthy Bt cotton + SimFigure farmer & scientist/patient) ===
    const popK = this._showScale ? 1 : outBack(clamp01((u - 0.12) / 0.55), 0.7);
    const sway = this._showScale ? 0 : Math.sin(u * Math.PI * 2) * 0.45 * (1 - u);

    // Healthy cast cotton plant (ZERO bacteria anywhere!)
    ctx.save();
    ctx.translate(392, FLOOR_Y);
    ctx.scale(popK, popK);
    drawCottonPlant(ctx, 0, 0, 168, { damaged: false, btGlow: false, sway, bolls: 4 }, c);
    ctx.restore();

    // Cast people via SimFigure (farmer beside field + scientist/patient)
    if (popK > 0.15) {
      drawBiotechPerson(ctx, 502, FLOOR_Y, 152, { role: 'farmer', pose: 'stand', facing: -1, i: 0 }, c);
      drawBiotechPerson(ctx, 606, FLOOR_Y, 152, { role: 'scientist', pose: 'stand', facing: -1, i: 1 }, c);
    }

    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Open field & society', 494, FLOOR_Y + 12);

    // === BEAT 2: Balanced decision-scale emblem lighting over the open world ===
    if (this._showScale) {
      const scaleK = outBack(clamp01((u - 0.1) / 0.65), 0.8);
      const tilt = Math.sin(u * Math.PI * 2.5) * 0.22 * (1 - u); // rocks gently to level balance at u = 1
      this._drawDecisionScale(ctx, c, pal, 506, 114, scaleK, tilt);
    }
  }

  _drawDecisionScale(ctx, c, pal, cx, cy, k, tilt) {
    if (k <= 0.02) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(k, k);

    // Soft glowing halo behind the scale emblem
    focusGlow(ctx, () => {
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
    }, c.gold, 14);

    // Medallion backing
    cushionDisc(ctx, 0, 0, 60, pal.day ? mix(c.gold, c.bgSurface, 0.72) : mix(c.gold, c.bgDeep, 0.65), {
      lw: 3,
      rimCol: c.gold,
    });

    // Central pillar & base
    const ink = pal.day ? darken(c.s8, 0.42) : lighten(c.gold, 0.35);
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.lineTo(0, 32);
    ctx.moveTo(-22, 32);
    ctx.lineTo(22, 32);
    ctx.stroke();

    // Tilting balance beam + hanging pans
    ctx.save();
    ctx.translate(0, -24);
    ctx.rotate(tilt);
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.lineTo(40, 0);
    ctx.stroke();

    for (const sx of [-36, 36]) {
      ctx.save();
      ctx.translate(sx, 0);
      ctx.rotate(-tilt); // pans hang vertically!
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-12, 24);
      ctx.moveTo(0, 0);
      ctx.lineTo(12, 24);
      ctx.stroke();
      ctx.fillStyle = c.gold;
      ctx.beginPath();
      ctx.arc(0, 24, 13, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Pivot cap
    cushionDisc(ctx, 0, -24, 6, c.gold, { lw: 2 });

    // Concise emblem pill below medallion (high-contrast inkOn in both light and dark modes)
    const pillBg = pal.day ? darken(c.s8, 0.26) : c.gold;
    cushionBody(ctx, -96, 46, 192, 36, 10, pillBg, { lw: 2.2, shade: 0.1, hi: false });
    ctx.font = font(c, 800, 24, true);
    ctx.fillStyle = inkOn(c, pillBg);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Human choices', 0, 65);

    ctx.restore();
  }
}
