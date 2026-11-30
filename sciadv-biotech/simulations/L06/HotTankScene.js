// HotTankScene.js - L06 s02 (poe-predict@1 setup):
// Spoiler-free cutaway of the sealed steel fermenter warming from 37.0 to 38.4 C.
// Neutral A/B/C/D part markers (A blades, B air ring, C dipped probe, D outer double wall)
// with zero part names, zero cooling highlight, connected pipes, and Replay control.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, mix, darken, lighten, drawBackdrop, drawFloor, drawCard,
  clamp01, lerp, inOutSine, rr, font,
} from 'simulations/base/kit/SimLook.js';
import {
  TAU, bioPalette, cushionBody, cushionDisc, drawFermenterTank,
} from '../shared/index.js';

const W = 600;
const H = 360;
const FLOOR_Y = 312;

const TEMP_START = 37.0;
const TEMP_END = 38.4;
const SAFE_TEMP = 37.0;
const SCALE_LO = 35.0;
const SCALE_HI = 40.0;
const ANIM_DUR = 2.4;

const BEAT_STEP_MAP = [
  [{ idx: 0, dwellMs: null }],
];

export class HotTankScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static VISUAL_PROFILE = 'rich';
  static SETTING = 'lab';
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static NOTE_STAGE = -1;
  static BEAT_STEP_MAP = BEAT_STEP_MAP;
  static BEAT_MAPS = {
    1: BEAT_STEP_MAP,
    [Number.MAX_SAFE_INTEGER]: BEAT_STEP_MAP,
  };
  static ARIA_LABEL = 'Spoiler-free sealed fermenter cutaway with neutral markers A, B, C, and D on four unnamed parts. Impeller blades turn while broth temperature climbs from 37.0 to 38.4 degrees Celsius above the safe line.';
  static CONTROLS = [
    { type: 'button', id: 'replay', label: 'Replay' },
  ];

  constructor(container, config) {
    super(container, config);
    this._animT = 0;
  }

  noteRows() { return []; }

  narrParts() {
    return {
      'tank-cutaway': [28, 36, 358, 286],
      'temp-readout': [402, 18, 184, 324],
    };
  }

  enter() {
    this._animT = 0;
    this.animateFor(ANIM_DUR * 1000 + 350);
  }

  update(d) {
    if (this._animT < ANIM_DUR) {
      this._animT = Math.min(ANIM_DUR, this._animT + d);
    }
  }

  busy() {
    return this._animT < ANIM_DUR;
  }

  _currentTemp() {
    const u = inOutSine(clamp01(this._animT / ANIM_DUR));
    return lerp(TEMP_START, TEMP_END, u);
  }

  testState() {
    const tempC = Math.round(this._currentTemp() * 10) / 10;
    return {
      setupMode: this.hostRole === 'setup',
      tempC,
      safeLineC: SAFE_TEMP,
      markers: ['A', 'B', 'C', 'D'],
      spoilerFree: true,
    };
  }

  draw(ctx, c) {
    const pal = bioPalette(c);
    const u = clamp01(this._animT / ANIM_DUR);
    const ease = inOutSine(u);
    const tempC = lerp(TEMP_START, TEMP_END, ease);

    drawBackdrop(ctx, c, 'lab', { t: 0 });
    drawFloor(ctx, c, FLOOR_Y);

    // Cast fermenter cutaway: neutral jacket (tempHot true warms jacket tint, coolantT static 0, NO highlightPart!)
    const tank = drawFermenterTank(ctx, 206, 184, 244, {
      spinAngle: ease * TAU * 3.0,
      bubbleT: u * 2.2,
      coolantT: 0,
      level: 0.74,
      turbidity: 0.52,
      tempHot: true,
      bubbles: true,
      highlightPart: null,
    }, c);

    // Neutral A/B/C/D part markers matching predict options a/b/c/d (identical neutral styling, zero spoilers)
    const p = tank.parts;
    const markers = [
      { id: 'A', bx: 58, by: 148, tx: p.impeller.x - 24, ty: p.impeller.y },
      { id: 'D', bx: 58, by: 238, tx: p.jacket.x, ty: p.jacket.y + 8 },
      { id: 'C', bx: 356, by: 204, tx: p.probe.x + 2, ty: p.probe.y },
      { id: 'B', bx: 356, by: 282, tx: p.sparger.x + 26, ty: p.sparger.y },
    ];

    for (const mk of markers) {
      this._drawNeutralMarker(ctx, c, mk);
    }

    // Right thermometer & digital temperature card (38.4 C visible above fold at 390px)
    this._drawTempCard(ctx, c, pal, tempC);
  }

  _drawNeutralMarker(ctx, c, mk) {
    ctx.save();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mk.bx, mk.by);
    ctx.lineTo(mk.tx, mk.ty);
    ctx.stroke();

    // Target dot
    ctx.fillStyle = c.label;
    ctx.beginPath();
    ctx.arc(mk.tx, mk.ty, 4.2, 0, TAU);
    ctx.fill();

    // Neutral circular badge (same neutral tone for A, B, C, D)
    const badgeFill = c.raised;
    ctx.fillStyle = badgeFill;
    ctx.beginPath();
    ctx.arc(mk.bx, mk.by, 21, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    ctx.font = font(c, 800, 26, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mk.id, mk.bx, mk.by + 1);
    ctx.restore();
  }

  _drawTempCard(ctx, c, pal, tempC) {
    const card = { x: 410, y: 24, w: 170, h: 312 };
    const hotFactor = clamp01((tempC - SAFE_TEMP) / (TEMP_END - SAFE_TEMP));
    const accentCol = mix(c.good, c.bad, hotFactor);
    drawCard(ctx, c, card.x, card.y, card.w, card.h, 1, { accent: accentCol });

    ctx.font = font(c, 700, 26, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Broth', card.x + card.w / 2, card.y + 30);

    // Chunky thermometer tube
    const tubeX = card.x + 88;
    const tubeY = card.y + 62;
    const tubeW = 34;
    const tubeH = 148;
    const bulbR = 23;
    const bulbCx = tubeX + tubeW / 2;
    const bulbCy = tubeY + tubeH + 6;

    // Tube shell
    cushionBody(ctx, tubeX, tubeY, tubeW, tubeH + 8, 17, c.track, { lw: 2.6, hi: false });

    // Mercury fill inside tube
    const fillFrac = clamp01((tempC - SCALE_LO) / (SCALE_HI - SCALE_LO));
    const fillH = Math.max(12, (tubeH - 12) * fillFrac);
    const fillY = tubeY + tubeH - fillH;
    const mercCol = mix(c.good, mix(pal.warm, c.bad, 0.5), hotFactor);

    ctx.save();
    rr(ctx, tubeX + 4, tubeY + 4, tubeW - 8, tubeH + 2, 13);
    ctx.clip();
    ctx.fillStyle = mercCol;
    ctx.fillRect(tubeX + 4, fillY, tubeW - 8, fillH + 10);
    ctx.fillStyle = alpha(lighten(mercCol, 0.45), 0.65);
    ctx.fillRect(tubeX + 7, fillY + 4, 6, Math.max(4, fillH - 6));
    ctx.restore();

    // Bulb at base
    cushionDisc(ctx, bulbCx, bulbCy, bulbR, mercCol, { lw: 2.6, rimCol: darken(mercCol, 0.4) });

    // Dashed 37 C safe line + crisp left tick label (no overlap)
    const safeFrac = clamp01((SAFE_TEMP - SCALE_LO) / (SCALE_HI - SCALE_LO));
    const safeY = tubeY + tubeH - (tubeH - 12) * safeFrac;
    ctx.save();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(tubeX - 10, safeY);
    ctx.lineTo(tubeX + tubeW + 10, safeY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.font = font(c, 700, 24, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('37\u00b0', tubeX - 14, safeY);

    // Big digital temperature reading (38.4 C)
    ctx.font = font(c, 800, 34, true);
    ctx.fillStyle = accentCol;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${tempC.toFixed(1)} \u00b0C`, card.x + card.w / 2, card.y + card.h - 32);
  }

  onControlChange(id) {
    if (!this._guard(id)) return;
    if (id === 'replay') {
      this._animT = 0;
      this.animateFor(ANIM_DUR * 1000 + 350);
      this.requestUiUpdate?.();
    }
  }
}
