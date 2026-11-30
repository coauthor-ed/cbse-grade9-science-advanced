// FermenterPartsScene.js - L06 s03 (poeRole: explain):
// Shared-cast stainless fermenter with rotating impeller blades, rising sparger bubbles,
// flowing cooling-jacket chevrons, ONE Fig 10.9 sensor probe, named ports, live gauges,
// interactive 6-stage process strip, and WORLDS + breakIt support.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  mix, darken, inkOn, pill, drawBackdrop, drawFloor, drawCard,
  drawMeter, clamp01, lerp, inOutSine, rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc, focusGlow,
  drawFermenterTank, drawProcessArrow,
} from '../shared/index.js';

const W = 680;
const H = 336;
const FLOOR_Y = 236;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];

const STAGES = [
  '1 Prepare',
  '2 Sterilise',
  '3 Inoculum',
  '4 Grow',
  '5 Purify',
  '6 Treat waste',
];

const BEAT_DUR = [2.2, 2.2, 2.6];

// Layout constants for the 6-stage strip (2 rows x 3 cols -> big readable chips)
const STRIP_BOX = { x: 12, y: 246, w: 656, h: 82 };
function stageChipRect(idx) {
  const col = idx % 3;
  const row = Math.floor(idx / 3);
  const gapX = 10;
  const gapY = 6;
  const padX = 10;
  const padY = 6;
  const cw = (STRIP_BOX.w - padX * 2 - gapX * 2) / 3;
  const ch = 32;
  return {
    x: STRIP_BOX.x + padX + col * (cw + gapX),
    y: STRIP_BOX.y + padY + row * (ch + gapY),
    w: cw,
    h: ch,
  };
}

export class FermenterPartsScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static ARIA_LABEL = 'Interactive fermenter showing cooling jacket, rotating impeller, air sparger, single sensor probe, named ports, live temperature, oxygen and pH readouts, and six fermentation stages.';

  static CONTROLS = [
    { type: 'slider', id: 'tempC', label: 'Temp (\u00b0C)', min: 25, max: 52, step: 1, value: 37 },
    {
      type: 'segmented',
      id: 'air',
      label: 'Air',
      options: [
        { value: '0', label: 'Off' },
        { value: '1', label: 'On' },
      ],
      value: '1',
    },
    {
      type: 'segmented',
      id: 'rpm',
      label: 'Stir',
      options: [
        { value: '0', label: 'Off' },
        { value: '200', label: '200' },
      ],
      value: '200',
    },
  ];

  static WORLDS = {
    'balanced-log': {
      label: { en: 'Safe' },
      params: { tempC: 37, air: 1, rpm: 200 },
    },
    'overheated': {
      label: { en: 'Hot' },
      params: { tempC: 48, air: 1, rpm: 200 },
    },
    'no-air-unstirred': {
      label: { en: 'No air' },
      params: { tempC: 37, air: 0, rpm: 0 },
    },
  };

  constructor(container, config) {
    super(container, config);
    this._tempC = 37;
    this._air = 1;
    this._rpm = 200;
    this._procStage = 3; // 0..5 (4 Grow)
    this._animT = 0;
    this._animDur = BEAT_DUR[0];
    this._userTouched = false;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'cooling-jacket': [8, 108, 192, 122],
      'impeller': [8, 46, 268, 134],
      'sparger': [8, 178, 268, 58],
      'sensor-probe': [256, 118, 210, 76],
      'ports': [132, 22, 224, 214],
      'stage-strip': [8, 242, 664, 90],
    };
  }

  enter(stage) {
    this._animT = 0;
    this._animDur = BEAT_DUR[stage] ?? 2.2;
    this._userTouched = false;
    this._tempC = 37;
    this._air = 1;
    this._rpm = 200;
    this._procStage = stage === 2 ? 3 : 3;
    this.animateFor(this._animDur * 1000 + 350);
  }

  update(d) {
    if (this._animT < this._animDur) {
      this._animT = Math.min(this._animDur, this._animT + d);
    }
  }

  busy() {
    return this._animT < this._animDur;
  }

  applyWorldParams(params) {
    if (!params) return;
    if (params.tempC !== undefined) this._tempC = Number(params.tempC);
    if (params.air !== undefined) this._air = Number(params.air) ? 1 : 0;
    if (params.rpm !== undefined) this._rpm = Number(params.rpm);
    this._userTouched = true;
    this._animT = 0;
    this._animDur = 1.4;
    this.animateFor(1700);
    this.requestUiUpdate?.();
  }

  worldValues() {
    return {
      tempC: this._tempC,
      air: this._air ? 1 : 0,
      rpm: this._rpm,
    };
  }

  getControlValue(id) {
    if (id === 'tempC') return String(this._tempC);
    if (id === 'air') return this._air ? '1' : '0';
    if (id === 'rpm') return this._rpm >= 150 ? '200' : '0';
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'tempC') {
      this._tempC = Math.max(25, Math.min(52, Math.round(Number(v))));
      this._userTouched = true;
      this._animT = 0;
      this._animDur = 1.1;
      this.animateFor(1350);
    } else if (id === 'air') {
      this._air = Number(v) ? 1 : 0;
      this._userTouched = true;
      this._animT = 0;
      this._animDur = 1.2;
      this.animateFor(1450);
    } else if (id === 'rpm') {
      this._rpm = Math.max(0, Math.min(300, Math.round(Number(v))));
      this._userTouched = true;
      this._animT = 0;
      this._animDur = 1.2;
      this.animateFor(1450);
    } else if (id === 'nextStage') {
      this._procStage = (this._procStage + 1) % STAGES.length;
      this._userTouched = true;
      this._animT = 0;
      this._animDur = 1.4;
      this.animateFor(1650);
    }
    this.requestUiUpdate?.();
  }

  pointerDown(pt) {
    for (let i = 0; i < STAGES.length; i++) {
      const r = stageChipRect(i);
      if (pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h) {
        this._procStage = i;
        this._userTouched = true;
        this._animT = 0;
        this._animDur = 1.4;
        this.animateFor(1650);
        this.requestUiUpdate?.();
        return;
      }
    }
  }

  _liveReadings() {
    const u = clamp01(this._animT / Math.max(0.01, this._animDur));
    const ease = inOutSine(u);

    let shownTemp = this._tempC;
    let shownO2 = this._air ? (this._rpm >= 120 ? 82 : 52) : 18;
    let shownPh = 7.0;
    let stagePos = this._procStage;

    if (!this._userTouched) {
      if (this.stage === 0) {
        // B0: cooling jacket cools Temp 42 -> 37 C while impeller turns
        shownTemp = lerp(42, 37, ease);
      } else if (this.stage === 1) {
        // B1: sparger lifts O2 30 -> 82%, single probe watches pH restore 5.8 -> 7.0
        shownO2 = lerp(30, 82, ease);
        shownPh = lerp(5.8, 7.0, ease);
      } else if (this.stage === 2) {
        // B2: smooth continuous sweep from stage 0 (Prepare) -> stage 3 (Grow)
        stagePos = inOutSine(u) * 3;
      }
    }

    const activeStage = Math.round(stagePos);
    const inLog = shownTemp >= 35 && shownTemp <= 39 && this._air === 1 && this._rpm >= 150 && this._rpm <= 250;
    return { u, ease, shownTemp, shownO2, shownPh, activeStage, stagePos, inLog };
  }

  testState() {
    const lr = this._liveReadings();
    return {
      stage: this.stage,
      tempC: this._tempC,
      air: this._air,
      rpm: this._rpm,
      procStage: lr.activeStage,
      inLogPhase: lr.inLog,
      shownTemp: Math.round(lr.shownTemp * 10) / 10,
      shownO2: Math.round(lr.shownO2),
      shownPh: Math.round(lr.shownPh * 10) / 10,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    const lr = this._liveReadings();
    const { u, ease, shownTemp, stagePos, activeStage } = lr;

    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawFloor(ctx, c, FLOOR_Y);

    // Smooth tank parameters driven by model state (zero 1-frame boolean jumps mid-animation)
    const rpmNorm = this._rpm / 200;
    const steriliseK = (this.stage === 2 && !this._userTouched)
      ? Math.max(0, 1 - Math.abs(stagePos - 1) * 1.6)
      : (activeStage === 1 && this._userTouched ? 1 : 0);
    const inocK = (this.stage === 2 && !this._userTouched)
      ? Math.max(0, 1 - Math.abs(stagePos - 2) * 1.6)
      : (activeStage === 2 && this._userTouched ? 1 : 0);
    const isPurify = activeStage === 4 && this._userTouched;
    const isWaste = activeStage === 5 && this._userTouched;

    let level = 0.74;
    if (this.stage === 2 && !this._userTouched) {
      level = lerp(0.46, 0.74, clamp01(stagePos / 2.2));
    } else if (activeStage === 0 && this._userTouched) {
      level = lerp(0.36, 0.72, ease);
    } else if (isPurify) {
      level = lerp(0.74, 0.42, ease);
    } else if (isWaste) {
      level = 0.24;
    }

    const spinAngle = (this._rpm > 0 ? ease * TAU * (1.8 + rpmNorm * 1.4) : 0);
    const bubbleT = this._air ? u * 2.4 : 0;
    const coolantT = u * 2.4;
    const hotBlend = clamp01((shownTemp - 37.5) / 8) + steriliseK * 0.45;
    const brothColor = mix(pal.broth, pal.warm, clamp01(hotBlend) * 0.42);
    const highlightPart = this.stage === 0 ? 'jacket'
      : (this.stage === 1 ? 'sparger' : (isPurify ? 'outlet' : null));

    const tank = drawFermenterTank(ctx, 214, 144, 186, {
      spinAngle,
      bubbleT,
      coolantT,
      level,
      turbidity: lerp(0.24, 0.54, clamp01(stagePos / 3)),
      brothColor,
      bubbles: this._air === 1 && !isWaste,
      tempHot: this._userTouched && shownTemp > 39.5,
      highlightPart,
    }, c);

    const p = tank.parts;

    // Smooth stage-specific visual action
    if (steriliseK > 0.04) {
      focusGlow(ctx, () => {
        rr(ctx, tank.bounds.x + 12, tank.bounds.y + 34, tank.bounds.w - 24, tank.bounds.h - 60, 18);
      }, pal.warm, 6 * steriliseK);
    }
    if (inocK > 0.05) {
      const dropY = lerp(p.inlet.y - 14, p.inlet.y + 24, (u * 2.5) % 1);
      cushionDisc(ctx, p.inlet.x, dropY, 5.5 * inocK, pal.bacterium, { lw: 1.5 });
    }
    if (this.stage === 1 && !this._userTouched && u < 0.95) {
      // Base dose pulse at acid/base inlet restoring pH 5.8 -> 7.0 + glowing single sensor probe
      const doseX = lerp(p.acidInlet.x + 12, p.acidInlet.x - 16, u);
      cushionDisc(ctx, doseX, p.acidInlet.y, 5, c.s5, { lw: 1.5 });
      focusGlow(ctx, () => {
        ctx.beginPath();
        ctx.arc(p.probe.x, p.probe.y, 12, 0, TAU);
      }, c.accent, 5 * Math.sin(Math.PI * u));
    }

    // Flow arrows at named ports on B1 (or Purify/Prepare/Waste)
    if (this.stage === 1 || (this._userTouched && (activeStage === 0 || isPurify || isWaste))) {
      const flowProg = clamp01(0.35 + 0.65 * ease);
      drawProcessArrow(ctx, p.inlet.x, p.inlet.y - 26, 26, {
        x2: p.inlet.x, y2: p.inlet.y - 2, color: c.s3, width: 4.5, progress: flowProg,
      }, c);
      drawProcessArrow(ctx, p.exhaust.x, p.exhaust.y - 2, 26, {
        x2: p.exhaust.x, y2: p.exhaust.y - 26, color: pal.water, width: 4.5, progress: flowProg,
      }, c);
      drawProcessArrow(ctx, p.outlet.x, p.outlet.y + 8, 22, {
        x2: p.outlet.x, y2: p.outlet.y + 28, color: c.s2, width: 4.5, progress: flowProg,
      }, c);
    }

    // Per-beat callout labels (<= 4 per beat at rest, >= 24px design font, zero overlap!)
    this._drawBeatLabels(ctx, c, p);

    // Live readout card on the right
    this._drawReadoutCard(ctx, c, pal, lr);

    // Interactive 6-stage process strip along the bottom
    this._drawStageStrip(ctx, c, stagePos);
  }

  _drawCallout(ctx, c, text, x, y, tx, ty, align = 'center') {
    ctx.save();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    ctx.fillStyle = c.label;
    ctx.beginPath();
    ctx.arc(tx, ty, 3.8, 0, TAU);
    ctx.fill();

    pill(ctx, c, text, x, y, {
      align,
      bg: c.bgSurface,
      ink: c.label,
      size: 27,
    });
    ctx.restore();
  }

  _drawBeatLabels(ctx, c, p) {
    if (this.stage === 0) {
      // B0: cooling jacket + motor + impeller (3 crisp labels, clear of tank & card)
      this._drawCallout(ctx, c, 'Motor', 68, 52, p.motor.x - 16, p.motor.y);
      this._drawCallout(ctx, c, 'Impeller', 66, 124, p.impeller.x - 20, p.impeller.y);
      this._drawCallout(ctx, c, 'Cooling jacket', 10, 206, p.jacket.x, p.jacket.y + 6, 'left');
    } else if (this.stage === 1) {
      // B1: sparger, single sensor probe, and named doors (<= 4 concise labels, zero overlap)
      this._drawCallout(ctx, c, 'Inlet', 64, 48, p.inlet.x - 6, p.inlet.y);
      this._drawCallout(ctx, c, 'Exhaust', 366, 48, p.exhaust.x + 6, p.exhaust.y);
      this._drawCallout(ctx, c, 'Sensor probe', 462, 134, p.probe.x + 4, p.probe.y - 2, 'right');
      this._drawCallout(ctx, c, 'Sparger', 66, 208, p.sparger.x - 20, p.sparger.y);
    } else {
      // B2: minimal vessel anchor while 6-stage strip is the hero
      this._drawCallout(ctx, c, 'Nutrient in', 78, 54, p.inlet.x - 6, p.inlet.y);
      this._drawCallout(ctx, c, 'Product out', 368, 214, p.outlet.x + 8, p.outlet.y);
    }
  }

  _drawReadoutCard(ctx, c, pal, lr) {
    const card = { x: 472, y: 8, w: 196, h: 230 };
    const hotK = clamp01((lr.shownTemp - 38.2) / 3.5);
    const lowK = lr.shownTemp < 35 ? clamp01((35 - lr.shownTemp) / 4) : 0;
    const baseCol = (this._air === 0 || this._rpm < 150) ? c.warning : c.good;
    const statusCol = hotK > 0 ? mix(baseCol, c.bad, hotK) : (lowK > 0 ? mix(baseCol, pal.water, lowK) : baseCol);
    drawCard(ctx, c, card.x, card.y, card.w, card.h, 1, { accent: statusCol });

    ctx.font = font(c, 700, 27, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Live tank', card.x + card.w / 2, card.y + 22);

    const tempCol = hotK > 0 ? mix(c.good, c.bad, hotK) : (lowK > 0 ? mix(c.good, pal.water, lowK) : c.good);
    const o2Col = mix(c.warning, c.good, clamp01((lr.shownO2 - 35) / 35));
    const phCol = mix(c.good, c.warning, clamp01((Math.abs(lr.shownPh - 7.0) - 0.15) / 0.8));

    const rows = [
      {
        label: 'Temp',
        val: `${Math.round(lr.shownTemp)} \u00b0C`,
        ratio: clamp01((lr.shownTemp - 25) / 27),
        col: tempCol,
      },
      {
        label: 'O\u2082',
        val: `${Math.round(lr.shownO2)}%`,
        ratio: clamp01(lr.shownO2 / 100),
        col: o2Col,
      },
      {
        label: 'pH',
        val: lr.shownPh.toFixed(1),
        ratio: clamp01((lr.shownPh - 4) / 6),
        col: phCol,
      },
    ];

    rows.forEach((row, idx) => {
      const ry = card.y + 56 + idx * 45;
      ctx.font = font(c, 700, 26);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'left';
      ctx.fillText(row.label, card.x + 12, ry - 9);

      ctx.font = font(c, 700, 26, true);
      ctx.fillStyle = pal.day ? darken(row.col, 0.2) : row.col;
      ctx.textAlign = 'right';
      ctx.fillText(row.val, card.x + card.w - 12, ry - 9);

      drawMeter(ctx, c, card.x + 12, ry + 7, card.w - 24, 10, row.ratio, { col: row.col });
    });

    const statusLabel = lr.inLog ? 'Steady growth'
      : (this._userTouched && lr.shownTemp > 39 ? 'Overheated'
        : (lr.shownTemp > 39 ? 'Cooling...'
          : (lr.shownTemp < 35 ? 'Too cold'
            : (this._air === 0 ? 'No air' : 'Low stir'))));

    const pillBg = pal.day ? darken(statusCol, 0.24) : statusCol;
    pill(ctx, c, statusLabel, card.x + card.w / 2, card.y + card.h - 22, {
      align: 'center',
      bg: pillBg,
      ink: inkOn(c, pillBg),
      size: 25,
    });
  }

  _drawStageStrip(ctx, c, stagePos) {
    drawCard(ctx, c, STRIP_BOX.x, STRIP_BOX.y, STRIP_BOX.w, STRIP_BOX.h, 1, {
      accent: this.stage === 2 ? c.accent : undefined,
    });

    const day = bioPalette(c).day;
    const activeTone = day ? darken(c.accent, 0.18) : c.accent;
    const doneBg = mix(c.good, c.bgSurface, 0.72);
    for (let i = 0; i < STAGES.length; i++) {
      const r = stageChipRect(i);
      const dist = Math.abs(stagePos - i);
      const activeK = clamp01(1 - dist);
      const doneK = clamp01(stagePos - i);
      const baseFill = mix(c.raised, doneBg, doneK);
      const fill = mix(baseFill, activeTone, activeK);
      const rim = mix(mix(c.stroke, c.good, doneK), darken(activeTone, 0.3), activeK);

      cushionBody(ctx, r.x, r.y, r.w, r.h, 10, fill, {
        lw: lerp(1.8, 2.6, activeK),
        rimCol: rim,
        hi: activeK > 0.5,
      });

      ctx.font = font(c, 700, 26);
      ctx.fillStyle = activeK > 0.55 ? inkOn(c, activeTone) : c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(STAGES[i], r.x + r.w / 2, r.y + r.h / 2 + 1);
    }
  }
}
