// GhostCellScene-highmag.js - L03 blk-l03-s01 & q-l03-t01 (setup):
// Calibrated 70 µm unstained cheek cell in brightfield across 400×..1,000× and 20..100% lamp.
// Uses SpecimenKit.drawCheekCell + cheekFieldBg + OpticsKit.drawScaleField (FIELD_R = 176).
// 400× -> view 200 µm (50 µm scale bar, cellR = 61.6 px);
// 1,000× -> view 80 µm (20 µm scale bar, cellR = 154.0 px < 176, exact 2.50× growth, 70.0 µm invariant).
// Zero "c-word" wording anywhere; zero hardcoded colour literals.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, lighten, inkOn, clamp, lerp, inOutSine, rr, pill, leader, font,
} from 'simulations/base/kit/SimLook.js';
import { TONES, drawLabBackdrop, drawScaleField } from '../shared/OpticsKit.js';
import { drawCheekCell, cheekFieldBg } from '../shared/SpecimenKit.js';

const CX = 340, CY = 160, FIELD_R = 130;
const CELL_UM = 70;
const VIEW_UM_AT_400 = 200; // viewUm = 80000 / mag -> 200 µm at 400×, 80 µm at 1,000×
// SpecimenKit single-cell rx = 0.48 * r * mag. Choosing cellMag(400) = 0.96 keeps 400..1000× inside [0.55, 2.6].
const CELL_REF_R = (FIELD_R * (CELL_UM / VIEW_UM_AT_400)) / (0.48 * 0.96);
const RING_400_R = FIELD_R * (CELL_UM / VIEW_UM_AT_400);
const TWEEN_S = 0.6;

const MAP_3 = [
  [{ idx: 0, dwellMs: null }],
  [{ idx: 1, dwellMs: null }],
  [{ idx: 2, dwellMs: null }],
];
const MAP_1 = [[{ idx: 0, dwellMs: null }]];

function fmtMag(m) {
  const n = Math.round(m);
  return n >= 1000 ? `${Math.floor(n / 1000)},${String(n % 1000).padStart(3, '0')}×` : `${n}×`;
}

export class GhostCellSceneHighmag extends SimScene {
  static WIDTH = 680;
  static HEIGHT = 350;
  static BEAT_STEP_MAP = MAP_3;
  static BEAT_MAPS = { 3: MAP_3, 1: MAP_1, [Number.MAX_SAFE_INTEGER]: MAP_1 };
  static NOTE_STAGE = -1;
  static CONTINUOUS = false;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'Brightfield microscope view of a faint unstained 70 µm cheek cell. Raise magnification from 400× to 1,000× or raise lamp brightness to see that neither reveals the hidden nucleus.';
  static CONTROLS = [
    { type: 'slider', id: 'mag', label: 'Magnification', min: 400, max: 1000, step: 100, value: 400, suffix: '×' },
    { type: 'slider', id: 'lamp', label: 'Lamp', min: 20, max: 100, step: 5, value: 60, suffix: '%' },
  ];
  static WORLDS = {
    'baseline-400x': { label: { en: '400× · 60% lamp' }, params: { mag: 400, lamp: 60 } },
    'max-mag': { label: { en: '1,000× · 60% lamp' }, params: { mag: 1000, lamp: 60 } },
    'max-lamp': { label: { en: '1,000× · 95% lamp' }, params: { mag: 1000, lamp: 95 } },
  };

  constructor(container, config) {
    super(container, config);
    this._mag = 400;
    this._magFrom = 400;
    this._magCur = 400;
    this._magTween = 1;

    this._lamp = 60;
    this._lampFrom = 60;
    this._lampCur = 60;
    this._lampTween = 1;

    this._intro = 0;
    this._worldSet = false;
  }

  _isSetupHost() {
    return this.hostRole === 'setup' || this.config?.hostRole === 'setup' || this.config?.role === 'setup';
  }

  noteRows() { return []; }

  narrParts() {
    const cellR = this._cellRadiusPx(this._magCur);
    return {
      'field-bg': [CX - FIELD_R, CY - FIELD_R, FIELD_R * 2, FIELD_R * 2],
      'cell-outline': [CX - cellR, CY - cellR * 0.78, cellR * 2, cellR * 1.56],
      'mag-dial': [16, 14, 176, 48],
      'lamp-dial': [468, 14, 196, 48],
    };
  }

  // Exact mapping: slider 20..100% -> SpecimenKit brightfield lamp factor 0.55..1.65
  // 60% -> lf 1.10 (wash 0.958), 95% -> lf 1.581 (wash 0.756), 100% -> lf 1.65 (wash 0.727)
  _lampFactor(pct) {
    return 0.55 + ((clamp(pct, 20, 100) - 20) / 80) * 1.1;
  }

  // Exact calibrated cellMag inside SpecimenKit [0.55, 2.6]: 400× -> 0.96, 1,000× -> 2.40
  _cellMag(m) {
    return 0.96 * (clamp(m, 400, 1000) / 400);
  }

  _viewUm(m) {
    return (VIEW_UM_AT_400 * 400) / clamp(m, 400, 1000);
  }

  _cellRadiusPx(m) {
    return Math.min(FIELD_R - 8, 0.48 * CELL_REF_R * this._cellMag(m));
  }

  enter(stage) {
    this._intro = 0;
    const W = this.constructor.WORLDS;
    if (this._isSetupHost()) {
      if (!this._worldSet) {
        this._mag = 400;
        this._magFrom = 400;
        this._magCur = 400;
        this._magTween = 1;
        this._lamp = 60;
        this._lampFrom = 60;
        this._lampCur = 60;
        this._lampTween = 1;
      }
      this.animateFor(600);
      this.requestUiUpdate?.();
      return;
    }

    if (stage === 0) {
      this._mag = 400;
      this._magFrom = 400;
      this._magCur = 400;
      this._magTween = 1;
      this._lamp = 60;
      this._lampFrom = 60;
      this._lampCur = 60;
      this._lampTween = 1;
      this.worldChanged?.('baseline-400x', W['baseline-400x'].params, 'beat');
      this.animateFor(600);
    } else if (stage === 1) {
      // Smoothly animate 400× -> 1,000× zoom on beat land (0.6 s) with dashed 400× comparison ring
      this._mag = 1000;
      this._magFrom = 400;
      this._magCur = 400;
      this._magTween = 0;
      this._lamp = 60;
      this._lampFrom = 60;
      this._lampCur = 60;
      this._lampTween = 1;
      this.worldChanged?.('max-mag', W['max-mag'].params, 'beat');
      this.animateFor(850);
    } else {
      // Beat 2: keep 1,000×, smoothly animate lamp 60% -> 95% (0.6 s), keeping 100% live for slider push
      this._mag = 1000;
      this._magFrom = 1000;
      this._magCur = 1000;
      this._magTween = 1;
      this._lamp = 95;
      this._lampFrom = 60;
      this._lampCur = 60;
      this._lampTween = 0;
      this.worldChanged?.('max-lamp', W['max-lamp'].params, 'beat');
      this.animateFor(850);
    }
    this.requestUiUpdate?.();
  }

  setWorld(id, opts = {}) {
    const W = this.constructor.WORLDS;
    if (!W || !W[id]) return false;
    this._worldSet = true;
    const ok = super.setWorld(id, opts);
    this.animateFor(850);
    return ok;
  }

  applyWorldParams(rest) {
    if (rest.mag != null) this.onControlChange('mag', rest.mag);
    if (rest.lamp != null) this.onControlChange('lamp', rest.lamp);
  }

  getControlValue(id) {
    if (id === 'mag') return this._mag;
    if (id === 'lamp') return this._lamp;
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    if (id === 'mag') {
      const num = parseInt(String(v).replace(/[^0-9]/g, ''), 10);
      const next = Number.isFinite(num) ? clamp(num, 400, 1000) : 400;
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
    const cellR = this._cellRadiusPx(this._mag);
    const cellUm = ((cellR * 2) / (FIELD_R * 2)) * viewUm;
    return {
      stage: this.stage,
      mag: this._mag,
      lamp: this._lamp,
      lampFactor: Math.round(lf * 1000) / 1000,
      edgeWash: Math.round(wash * 1000) / 1000,
      viewUm: Math.round(viewUm),
      cellR: Math.round(cellR * 10) / 10,
      cellUm: Math.round(cellUm * 10) / 10,
      nucleusVisible: false,
    };
  }

  draw(ctx, c) {
    const T = TONES(c);
    const lf = this._lampFactor(this._lampCur);
    const fieldBg = cheekFieldBg(c, 'bright', lf);
    const fieldInk = inkOn(c, fieldBg);
    const cellMag = this._cellMag(this._magCur);
    const viewUm = this._viewUm(this._magCur);

    drawLabBackdrop(ctx, c, 680, 350, { variant: 'optics', benchY: 316 });

    // Soft brightfield lamp glow ring behind eyepiece barrel (expands and brightens with lamp)
    const lampFrac = (this._lampCur - 20) / 80;
    ctx.save();
    ctx.beginPath();
    ctx.arc(CX, CY, FIELD_R + 10 + 14 * lampFrac, 0, Math.PI * 2);
    ctx.strokeStyle = alpha(lighten(T.lampGlow, 0.45), (0.1 + 0.48 * lampFrac) * inOutSine(this._intro));
    ctx.lineWidth = 12 + 12 * lampFrac;
    ctx.stroke();
    ctx.restore();

    // Circular microscope field via OpticsKit.drawScaleField + SpecimenKit.drawCheekCell
    drawScaleField(ctx, c, CX, CY, FIELD_R, {
      fieldMm: viewUm / 1000,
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

        // Beat 1: dashed 400× comparison ring showing exact 2.50× growth
        if (this.stage === 1 && !this._isSetupHost()) {
          g.save();
          g.setLineDash([7, 6]);
          g.beginPath();
          g.arc(CX, CY, RING_400_R, 0, Math.PI * 2);
          g.strokeStyle = alpha(fieldInk, 0.56);
          g.lineWidth = 2.4;
          g.stroke();
          g.restore();
        }

        // Crisp 28 px calibrated scale bar: exact 1/4 of view diameter (50 µm at 400×, 20 µm at 1,000×)
        const barW = FIELD_R * 0.5;
        const bx0 = CX - barW / 2;
        const by = CY + FIELD_R - 30;
        const scaleUm = Math.round(viewUm * (barW / (FIELD_R * 2)));
        const pillW = barW + 52;
        rr(g, CX - pillW / 2, by - 34, pillW, 46, 10);
        g.fillStyle = alpha(fieldBg, 0.88);
        g.fill();
        g.strokeStyle = alpha(fieldInk, 0.78);
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(bx0, by + 4); g.lineTo(bx0 + barW, by + 4);
        g.moveTo(bx0, by - 2); g.lineTo(bx0, by + 10);
        g.moveTo(bx0 + barW, by - 2); g.lineTo(bx0 + barW, by + 10);
        g.stroke();
        g.font = font(c, 700, 28, true);
        g.fillStyle = alpha(fieldInk, 0.86);
        g.textAlign = 'center';
        g.textBaseline = 'bottom';
        g.fillText(`${scaleUm} µm`, CX, by - 4);
      },
    });

    // Top-left magnification readout pill (focus.mag-dial)
    const magBg = this._mag >= 1000 ? c.accent : c.bgSurface;
    pill(ctx, c, fmtMag(this._magCur), 20, 42, { align: 'left', size: 28, bg: magBg, ink: inkOn(c, magBg) });

    // Top-right lamp readout pill (focus.lamp-dial)
    const lampBg = this._lamp >= 90 ? T.lampGlow : c.bgSurface;
    pill(ctx, c, `Lamp ${Math.round(this._lampCur)}%`, 660, 42, { align: 'right', size: 28, bg: lampBg, ink: inkOn(c, lampBg) });

    // Contextual callout outside upper-right of bezel (zero collision with field or top pills)
    if (this.stage === 0) {
      const cellR = this._cellRadiusPx(this._magCur);
      pill(ctx, c, 'Cheek cell', 584, 130, { align: 'center', size: 28, bg: c.bgSurface, ink: c.label });
      leader(ctx, 504, 134, CX + cellR * 0.65, CY - cellR * 0.52, alpha(c.labelMuted, 0.78), 2.2);
    } else if (this.stage === 1 && !this._isSetupHost()) {
      pill(ctx, c, '400× size', 586, 130, { align: 'center', size: 28, bg: c.bgSurface, ink: c.label });
      leader(ctx, 512, 134, CX + RING_400_R * 0.76, CY - RING_400_R * 0.6, alpha(c.labelMuted, 0.78), 2.2);
    }

    // Bottom status pill: calibrated zoom view width (200 µm at 400× -> 80 µm at 1,000×)
    pill(ctx, c, `Zoom view ${Math.round(viewUm)} µm`, CX, 328, { align: 'center', size: 28, bg: c.bgSurface, ink: c.label });
  }
}
