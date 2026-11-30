// GhostCellScene.js - L02 blk-l02-s06: unstained transparent cheek cell at 100x/400x under lamp control.
// Uses SpecimenKit.drawCheekCell + cheekFieldBg + OpticsKit.drawScaleField.
// Brightening the lamp washes out cell and background together (contrast shrinks toward 0).
// Beat 0: 100x, lamp 60%; Beat 1: animates zoom 100x -> 400x (0.6 s); Beat 2: animates lamp 60% -> 100% (0.6 s).
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, lighten, inkOn, clamp, lerp, inOutSine, rr, pill, leader, font,
} from 'simulations/base/kit/SimLook.js';
import { TONES, drawLabBackdrop, drawScaleField } from '../shared/OpticsKit.js';
import { drawCheekCell, cheekFieldBg } from '../shared/SpecimenKit.js';

const CX = 340, CY = 166, FIELD_R = 136;
// Calibrated central field view: 400 µm across at 100×, 100 µm across at 400× (viewUm = 40000 / mag).
// Realistic human cheek epithelial cell = 70 µm wide across both views -> exact 4.00× screen growth!
const CELL_UM = 70;
const VIEW_UM_AT_100 = 400;
const CELL_REF_R = FIELD_R * (CELL_UM / VIEW_UM_AT_100) / (0.48 * 0.6); // maps mag 0.6..2.4 -> exact 70 µm
const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const TWEEN_S = 0.6;

export class GhostCellScene extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 360;
  static BEAT_STEP_MAP = MAP_3;
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'Brightfield microscope view of a faint unstained cheek cell. Switch between 100× and 400× magnification or adjust lamp brightness to see that neither reveals inner structure.';
  static CONTROLS = [
    { type: 'segmented', id: 'mag', label: 'Magnification', options: ['100×', '400×'], value: '100×' },
    { type: 'slider', id: 'lamp', label: 'Lamp brightness', min: 20, max: 100, step: 5, value: 60, suffix: '%' },
  ];

  constructor(container, config) {
    super(container, config);
    this._mag = 100;
    this._magFrom = 100;
    this._magCur = 100;
    this._magTween = 1;

    this._lamp = 60;
    this._lampFrom = 60;
    this._lampCur = 60;
    this._lampTween = 1;

    this._intro = 0;
  }

  noteRows() { return []; }

  narrParts() {
    const cellR = this._cellRadiusPx();
    return {
      'cell-outline': [CX - cellR, CY - cellR * 0.78, cellR * 2, cellR * 1.56],
      'field-bg': [CX - FIELD_R, CY - FIELD_R, FIELD_R * 2, FIELD_R * 2],
      'mag-btn': [18, 16, 154, 48],
      'lamp-slider': [468, 16, 194, 48],
    };
  }

  // Exact mapping from slider 20..100% -> SpecimenKit brightfield lamp factor 0.55..1.65
  _lampFactor(pct) {
    return 0.55 + ((clamp(pct, 20, 100) - 20) / 80) * 1.1;
  }

  // Exact calibrated magnification inside SpecimenKit's [0.55, 2.6] range:
  // 100× -> 0.60, 400× -> 2.40 (exact 4.00× ratio on screen).
  _cellMag(m) {
    return 0.6 * (clamp(m, 100, 400) / 100);
  }

  // View width in µm (400 µm at 100×, 100 µm at 400× -> exact 1/M inverse scaling)
  _viewUm(m) {
    return (VIEW_UM_AT_100 * 100) / clamp(m, 100, 400);
  }

  _cellRadiusPx() {
    return Math.min(FIELD_R - 8, 0.48 * CELL_REF_R * this._cellMag(this._magCur));
  }

  enter(stage) {
    this._intro = 0;
    if (stage === 0) {
      this._mag = 100;
      this._magFrom = 100;
      this._magCur = 100;
      this._magTween = 1;
      this._lamp = 60;
      this._lampFrom = 60;
      this._lampCur = 60;
      this._lampTween = 1;
      this.animateFor(600);
    } else if (stage === 1) {
      // Smoothly animate 100x -> 400x zoom on beat land (0.6 s)
      this._mag = 400;
      this._magFrom = 100;
      this._magCur = 100;
      this._magTween = 0;
      this._lamp = 60;
      this._lampFrom = 60;
      this._lampCur = 60;
      this._lampTween = 1;
      this.animateFor(850);
    } else {
      // Smoothly animate lamp sweep 60% -> 95% on beat land (0.6 s), keeping 100% live for slider push
      this._mag = 400;
      this._magFrom = 400;
      this._magCur = 400;
      this._magTween = 1;
      this._lamp = 95;
      this._lampFrom = 60;
      this._lampCur = 60;
      this._lampTween = 0;
      this.animateFor(850);
    }
    this.requestUiUpdate?.();
  }

  getControlValue(id) {
    if (id === 'mag') return this._mag === 400 ? '400×' : '100×';
    if (id === 'lamp') return this._lamp;
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'mag') {
      const next = String(v).includes('400') ? 400 : 100;
      if (next !== this._mag) {
        this._magFrom = this._magCur;
        this._mag = next;
        this._magTween = 0;
        this.animateFor(850);
      }
    } else if (id === 'lamp') {
      const next = clamp(Number(v), 20, 100);
      if (Number.isFinite(next) && next !== this._lamp) {
        this._lampFrom = this._lampCur;
        this._lamp = next;
        this._lampTween = 0;
        this.animateFor(850);
      }
    }
    this.requestUiUpdate?.();
  }

  update(d) {
    if (this._intro < 1) {
      this._intro = Math.min(1, this._intro + d / 0.45);
    }
    if (this._magTween < 1) {
      this._magTween = Math.min(1, this._magTween + d / TWEEN_S);
      this._magCur = lerp(this._magFrom, this._mag, inOutSine(this._magTween));
    } else {
      this._magCur = this._mag;
    }
    if (this._lampTween < 1) {
      this._lampTween = Math.min(1, this._lampTween + d / TWEEN_S);
      this._lampCur = lerp(this._lampFrom, this._lamp, inOutSine(this._lampTween));
    } else {
      this._lampCur = this._lamp;
    }
  }

  busy() {
    return this._intro < 1 || this._magTween < 1 || this._lampTween < 1;
  }

  testState() {
    const lf = this._lampFactor(this._lamp);
    const wash = clamp(1 - (lf - 1) * 0.42, 0.45, 1.05);
    const viewUm = this._viewUm(this._mag);
    const cellWidthPx = 2 * 0.48 * CELL_REF_R * this._cellMag(this._mag);
    const cellUm = (cellWidthPx / (FIELD_R * 2)) * viewUm;
    return {
      stage: this.stage,
      mag: this._mag,
      lamp: this._lamp,
      lampFactor: Math.round(lf * 100) / 100,
      contrastWash: Math.round(wash * 100) / 100,
      viewUm: Math.round(viewUm),
      cellUm: Math.round(cellUm * 10) / 10,
      cellWidthPx: Math.round(cellWidthPx * 10) / 10,
    };
  }

  draw(ctx, c) {
    const T = TONES(c);
    const lf = this._lampFactor(this._lampCur);
    const fieldBg = cheekFieldBg(c, 'bright', lf);
    const fieldInk = inkOn(c, fieldBg);
    const cellMag = this._cellMag(this._magCur);

    drawLabBackdrop(ctx, c, 680, 360, { variant: 'optics', benchY: 326 });

    // Soft brightfield lamp glow ring behind eyepiece barrel (grows and brightens with lamp)
    const lampFrac = (this._lampCur - 20) / 80;
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, FIELD_R + 10 + 14 * lampFrac, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(lighten(T.lampGlow, 0.45), (0.1 + 0.48 * lampFrac) * inOutSine(this._intro));
    ctx.lineWidth = 12 + 12 * lampFrac;
    ctx.stroke();
    ctx.restore();

    // Circular microscope field of view via OpticsKit.drawScaleField + SpecimenKit.drawCheekCell
    const viewUm = this._viewUm(this._magCur);
    const fieldMm = viewUm / 1000;
    drawScaleField(ctx, c, CX, CY, FIELD_R, {
      fieldMm,
      showScaleBar: false,
      fieldBg,
      drawInside: (g) => {
        drawCheekCell(g, c, CX, CY, CELL_REF_R, {
          mode: 'bright',
          lamp: lf,
          mag: cellMag,
          cluster: false,
          drawField: false,
        });
        // Crisp 26 px calibrated scale bar: exact 1/4 of view diameter (68 px = 100 µm at 100×, 25 µm at 400×)
        const barW = FIELD_R * 0.5;
        const bx0 = CX - barW / 2;
        const by = CY + FIELD_R - 32;
        const scaleUm = Math.round(viewUm * (barW / (FIELD_R * 2)));
        const pillW = barW + 46;
        rr(g, CX - pillW / 2, by - 32, pillW, 44, 10);
        g.fillStyle = alpha(fieldBg, 0.86);
        g.fill();
        g.strokeStyle = alpha(fieldInk, 0.78);
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(bx0, by + 4); g.lineTo(bx0 + barW, by + 4);
        g.moveTo(bx0, by - 2); g.lineTo(bx0, by + 10);
        g.moveTo(bx0 + barW, by - 2); g.lineTo(bx0 + barW, by + 10);
        g.stroke();
        g.font = font(c, 700, 26, true);
        g.fillStyle = alpha(fieldInk, 0.85);
        g.textAlign = 'center';
        g.textBaseline = 'bottom';
        g.fillText(`${scaleUm} µm`, CX, by - 4);
      },
    });

    // Top-left magnification readout pill (focus.mag-btn)
    const magTxt = `${Math.round(this._magCur)}×`;
    const magBg = this._mag === 400 ? c.accent : c.bgSurface;
    pill(ctx, c, magTxt, 20, 42, { align: 'left', size: 28, bg: magBg, ink: inkOn(c, magBg) });

    // Top-right lamp readout pill (focus.lamp-slider)
    const lampTxt = `Lamp ${Math.round(this._lampCur)}%`;
    const lampBg = this._lamp >= 90 ? T.lampGlow : c.bgSurface;
    pill(ctx, c, lampTxt, 660, 42, { align: 'right', size: 28, bg: lampBg, ink: inkOn(c, lampBg) });

    // Faint cheek cell label on Beat 0 (pointing to cell outline, never over the centre)
    if (this.stage === 0) {
      const cellTop = CY - this._cellRadiusPx() * 0.65;
      pill(ctx, c, 'Cheek cell', 582, 134, { align: 'center', size: 28, bg: c.bgSurface, ink: c.label });
      leader(ctx, 500, 140, CX + this._cellRadiusPx() * 0.55, cellTop + 6, alpha(c.labelMuted, 0.75), 2.2);
    }

    // Bottom status pill summarizing zoom view width (400 µm at 100×, 100 µm at 400×)
    const fwTxt = `Zoom view ${Math.round(viewUm)} µm`;
    pill(ctx, c, fwTxt, CX, 338, { align: 'center', size: 26, bg: c.bgSurface, ink: c.label });
  }
}
