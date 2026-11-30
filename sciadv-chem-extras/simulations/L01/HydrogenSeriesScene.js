// HydrogenSeriesScene.js - Hydrogen's five spectral series on a zoomed per-series
// wavenumber ruler (cm^-1) and live Rydberg calculator (no orbits or energy levels yet).
// Shared cast: LabBackdrop('field') + SpectrumApparatus.wavelengthColor.
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  alpha, lighten, darken, rr, font, inkOn, clamp01, inOutSine, drawCard,
} from 'simulations/base/kit/SimLook.js';
import { drawLabBackdrop, isLightLab } from '../shared/LabBackdrop.js';
import { wavelengthColor } from '../shared/SpectrumApparatus.js';

const W = 680;
const H = 480;
const R_E = 109677; // cm^-1, Rydberg constant (wavenumber, not energy in joules)

const SERIES = [
  { name: 'Lyman',    region: 'UV',      low: 1, token: 's5', lines: 6 },
  { name: 'Balmer',   region: 'Visible', low: 2, token: 's6', lines: 6 },
  { name: 'Paschen',  region: 'IR',      low: 3, token: 's8', lines: 6 },
  { name: 'Brackett', region: 'IR',      low: 4, token: 's2', lines: 5 },
  { name: 'Pfund',    region: 'IR',      low: 5, token: 's4', lines: 5 },
];

const S_SERIES = 0;
const S_RULE = 1;
const S_CHECK = 2;

const DROP_DUR = 0.7;
const GLIDE_DUR = 0.5;
const PIN_DROP_DUR = 0.6;

// Geometry (680 x 480 design space)
const TAB_Y = 12;
const TAB_H = 72;
const TAB_GAP = 8;
const TAB_W = 122;
const TAB_X0 = Math.round((W - (SERIES.length * TAB_W + (SERIES.length - 1) * TAB_GAP)) / 2);

const RULER_CARD = { x: 20, y: 96, w: 640, h: 192 };
const SCREEN = { x: 36, y: 140, w: 608, h: 86 };
const CALC_CARD = { x: 20, y: 300, w: 640, h: 166 };

function wavenumber(low, high) {
  return Math.round(R_E * (1 / (low * low) - 1 / (high * high)));
}

function limitOf(low) {
  return Math.round(R_E / (low * low));
}

function seriesFor(low) {
  return SERIES.find((s) => s.low === low) || SERIES[1];
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const tmp = y;
    y = x % y;
    x = tmp;
  }
  return x || 1;
}

function fmtNum(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function rangeForSeries(low) {
  const first = wavenumber(low, low + 1);
  const lim = limitOf(low);
  const span = Math.max(100, lim - first);
  const minNu = Math.max(0, first - span * 0.16);
  const maxNu = lim + span * 0.08;
  return { minNu, maxNu, first, lim };
}

function lineColor(t, low, nu) {
  if (low === 2) {
    const nm = 1e7 / Math.max(1, nu);
    return wavelengthColor(t, nm);
  }
  const s = seriesFor(low);
  return t[s.token] ?? t.accent;
}

export class HydrogenSeriesScene extends SimScene {
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static NOTE_STAGE = -1;
  static CONTROLS_IN_SIGHT = true;
  static ARIA_LABEL = 'Hydrogen spectral lines on a zoomed per-series wavenumber ruler in cm-1. Five series tabs switch between Lyman, Balmer, Paschen, Brackett, and Pfund. Pickers for Lower n and Upper n compute the Rydberg wavenumber and glide a marker onto the matching spectral line.';
  static BEAT_STEP_MAP = [
    [{ idx: S_SERIES, dwellMs: null }],
    [{ idx: S_RULE, dwellMs: null }],
    [{ idx: S_CHECK, dwellMs: null }],
  ];
  static CONTROLS = [
    { type: 'segmented', id: 'nLow', label: 'Lower n', options: ['1', '2', '3', '4', '5'], value: '2' },
    { type: 'slider', id: 'nHigh', label: 'Upper n', min: 2, max: 8, step: 1, value: 3 },
  ];

  constructor(container, config) {
    super(container, config);
    this._nLow = 2;
    this._nHigh = 3;
    this._dropT = 1;       // 0..1 b0 line-by-line drop animation
    this._glideT = 1;      // 0..1 b1 pin glide + wavenumber count animation
    this._pinDropT = 1;    // 0..1 b2 pin drop onto Balmer red line
    this._fromNu = wavenumber(2, 3);
    this._toNu = wavenumber(2, 3);
    this._fromFrac = this._nuFrac(2, wavenumber(2, 3));
    this._toFrac = this._fromFrac;
    this._lastPinX = SCREEN.x + 120;
  }

  _nuFrac(low, nu) {
    const { minNu, maxNu } = rangeForSeries(low);
    return clamp01((nu - minNu) / Math.max(1, maxNu - minNu));
  }

  enter(stage) {
    // Always derive state cleanly from beat (cold-start / deep-link safe)
    this._nLow = 2;
    this._nHigh = stage === S_RULE ? 4 : 3;
    const target = wavenumber(this._nLow, this._nHigh);
    this._fromNu = target;
    this._toNu = target;
    this._toFrac = this._nuFrac(this._nLow, target);
    this._fromFrac = this._toFrac;

    if (stage === S_SERIES) {
      this._dropT = 0;
      this._glideT = 1;
      this._pinDropT = 1;
      this.animateFor(900);
    } else if (stage === S_RULE) {
      this._dropT = 1;
      this._fromNu = wavenumber(2, 3);
      this._fromFrac = this._nuFrac(2, this._fromNu);
      this._glideT = 0;
      this._pinDropT = 1;
      this.animateFor(700);
    } else {
      // S_CHECK: locked to Balmer n_low = 2, n_high = 3, pin drops onto first red line
      this._dropT = 1;
      this._glideT = 1;
      this._pinDropT = 0;
      this.animateFor(800);
    }
    this.requestUiUpdate?.();
  }

  busy() {
    return this._dropT < 1 || this._glideT < 1 || this._pinDropT < 1;
  }

  update(d) {
    if (this._dropT < 1) {
      this._dropT = Math.min(1, this._dropT + d / DROP_DUR);
    }
    if (this._glideT < 1) {
      this._glideT = Math.min(1, this._glideT + d / GLIDE_DUR);
    }
    if (this._pinDropT < 1) {
      this._pinDropT = Math.min(1, this._pinDropT + d / PIN_DROP_DUR);
    }
  }

  _selectPair(nextLow, nextHigh, reDrop = false) {
    const low = Math.max(1, Math.min(5, Math.round(nextLow)));
    const high = Math.max(low + 1, Math.min(8, Math.round(nextHigh)));
    const prevNu = this._currentNu();
    const prevFrac = this._currentFrac();
    const seriesChanged = low !== this._nLow;

    this._nLow = low;
    this._nHigh = high;
    const nextNu = wavenumber(low, high);
    this._toNu = nextNu;
    this._toFrac = this._nuFrac(low, nextNu);

    if (seriesChanged || reDrop) {
      this._dropT = 0;
      this._fromNu = prevNu;
      this._fromFrac = this._toFrac;
      this._glideT = this.stage === S_SERIES ? 1 : 0;
      this._pinDropT = this.stage === S_CHECK ? 0 : 1;
      this.animateFor(900);
    } else {
      this._fromNu = prevNu;
      this._fromFrac = prevFrac;
      this._glideT = 0;
      this._pinDropT = 1;
      this.animateFor(700);
    }
    this.requestUiUpdate?.();
  }

  _currentNu() {
    if (this._glideT >= 1) return this._toNu;
    const k = inOutSine(this._glideT);
    return Math.round(this._fromNu + (this._toNu - this._fromNu) * k);
  }

  _currentFrac() {
    if (this._glideT >= 1) return this._toFrac;
    const k = inOutSine(this._glideT);
    return this._fromFrac + (this._toFrac - this._fromFrac) * k;
  }

  isControlDisabled(id) {
    if (id === 'nHigh') return this.stage === S_SERIES;
    return false;
  }

  getControlValue(id) {
    if (id === 'nLow') return String(this._nLow);
    if (id === 'nHigh') return String(this._nHigh);
    return super.getControlValue(id);
  }

  onControlChange(id, v) {
    if (!this._guard(id)) return;
    const val = Number(v);
    if (!Number.isFinite(val)) return;
    if (id === 'nLow') {
      const low = Math.max(1, Math.min(5, Math.round(val)));
      const high = low === this._nLow ? this._nHigh : low + 1;
      this._selectPair(low, high, true);
    } else if (id === 'nHigh') {
      const high = Math.max(this._nLow + 1, Math.min(8, Math.round(val)));
      this._selectPair(this._nLow, high, false);
    }
  }

  pointerDown(p) {
    // Direct tap on any of the 5 series tabs at top
    if (p.y >= TAB_Y - 4 && p.y <= TAB_Y + TAB_H + 4) {
      for (let i = 0; i < SERIES.length; i++) {
        const tx = TAB_X0 + i * (TAB_W + TAB_GAP);
        if (p.x >= tx && p.x <= tx + TAB_W) {
          const s = SERIES[i];
          this._selectPair(s.low, s.low + 1, true);
          return true;
        }
      }
    }
    // Direct tap near a spectral line on the ruler selects that n_high
    if (p.x >= SCREEN.x && p.x <= SCREEN.x + SCREEN.w && p.y >= SCREEN.y - 12 && p.y <= SCREEN.y + SCREEN.h + 12) {
      const s = seriesFor(this._nLow);
      let bestH = this._nHigh;
      let bestDist = 36;
      for (let h = s.low + 1; h <= Math.min(8, s.low + s.lines); h++) {
        const lx = SCREEN.x + 14 + this._nuFrac(s.low, wavenumber(s.low, h)) * (SCREEN.w - 28);
        const dist = Math.abs(p.x - lx);
        if (dist < bestDist) {
          bestDist = dist;
          bestH = h;
        }
      }
      if (bestH !== this._nHigh) {
        this._selectPair(this._nLow, bestH, false);
        return true;
      }
    }
    return false;
  }

  narrParts() {
    const firstX = SCREEN.x + 14 + this._nuFrac(this._nLow, wavenumber(this._nLow, this._nLow + 1)) * (SCREEN.w - 28);
    return {
      'series-picker': [TAB_X0 - 8, TAB_Y - 6, W - (TAB_X0 - 8) * 2, TAB_H + 12],
      'series-ruler': [RULER_CARD.x - 4, RULER_CARD.y - 4, RULER_CARD.w + 8, RULER_CARD.h + 8],
      'balmer-bunch': [SCREEN.x + Math.round(SCREEN.w * 0.56), SCREEN.y - 10, Math.round(SCREEN.w * 0.44) + 10, SCREEN.h + 24],
      'rydberg-calc': [CALC_CARD.x - 4, CALC_CARD.y - 4, CALC_CARD.w + 8, CALC_CARD.h + 8],
      'balmer-first-line': [Math.max(20, Math.round(firstX - 52)), SCREEN.y - 26, 104, SCREEN.h + 46],
    };
  }

  draw(ctx, t) {
    const light = isLightLab(t);
    drawLabBackdrop(ctx, W, H, t, { mode: 'field', seed: 31 });

    const activeSeries = seriesFor(this._nLow);
    const { minNu, maxNu, lim } = rangeForSeries(this._nLow);
    const innerX = SCREEN.x + 14;
    const innerW = SCREEN.w - 28;
    const xOfNu = (nu) => innerX + clamp01((nu - minNu) / Math.max(1, maxNu - minNu)) * innerW;

    // 1. Top 5-Series Picker Strip
    for (let i = 0; i < SERIES.length; i++) {
      const s = SERIES[i];
      const tx = TAB_X0 + i * (TAB_W + TAB_GAP);
      const active = s.low === this._nLow;
      const accentCol = t[s.token] ?? t.accent;
      const fill = active ? accentCol : t.bgSurface;
      const rim = active ? darken(accentCol, 0.35) : t.stroke;

      // Chunky Quill lip shadow
      rr(ctx, tx, TAB_Y + 3, TAB_W, TAB_H, 12);
      ctx.fillStyle = darken(rim, 0.3);
      ctx.fill();

      rr(ctx, tx, TAB_Y, TAB_W, TAB_H, 12);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = rim;
      ctx.lineWidth = active ? 3 : 2.2;
      ctx.stroke();

      // Top colour strip on inactive tabs so colour + label both signal series
      if (!active) {
        rr(ctx, tx + 10, TAB_Y + 6, TAB_W - 20, 5, 3);
        ctx.fillStyle = accentCol;
        ctx.fill();
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = font(t, 700, 24, true);
      ctx.fillStyle = active ? inkOn(t, fill) : t.label;
      ctx.fillText(s.name, tx + TAB_W / 2, TAB_Y + 26);

      ctx.font = font(t, 700, 24, false);
      ctx.fillStyle = active ? alpha(inkOn(t, fill), 0.9) : t.labelMuted;
      ctx.fillText(s.region === 'Visible' ? 'Vis' : s.region, tx + TAB_W / 2, TAB_Y + 56);
    }

    // 2. Middle Zoomed Per-Series Spectroscope Ruler Card
    drawCard(ctx, t, RULER_CARD.x, RULER_CARD.y, RULER_CARD.w, RULER_CARD.h, 1, {});

    // Header row inside ruler card (series + region left, limit right)
    ctx.textBaseline = 'middle';
    ctx.font = font(t, 700, 24, true);
    ctx.textAlign = 'left';
    ctx.fillStyle = t.label;
    ctx.fillText(`${activeSeries.name} (${activeSeries.region})`, SCREEN.x, RULER_CARD.y + 24);

    ctx.textAlign = 'right';
    ctx.fillStyle = t.labelMuted;
    ctx.fillText(`Limit ${fmtNum(lim)} cm\u207B\u00B9`, SCREEN.x + SCREEN.w, RULER_CARD.y + 24);

    // Dark spectroscope housing
    const darkBg = light ? darken(t.label, 0.35) : darken(t.bgDeep, 0.45);
    const housingRim = darken(t.stroke, 0.2);
    rr(ctx, SCREEN.x, SCREEN.y + 3, SCREEN.w, SCREEN.h, 10);
    ctx.fillStyle = darken(housingRim, 0.35);
    ctx.fill();
    rr(ctx, SCREEN.x, SCREEN.y, SCREEN.w, SCREEN.h, 10);
    ctx.fillStyle = darkBg;
    ctx.fill();
    ctx.strokeStyle = housingRim;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Clip inner dark display area for spectral lines
    ctx.save();
    rr(ctx, SCREEN.x + 4, SCREEN.y + 4, SCREEN.w - 8, SCREEN.h - 8, 7);
    ctx.clip();

    // Dashed series limit line
    const limX = xOfNu(lim);
    ctx.strokeStyle = alpha(t.labelMuted, 0.75);
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(limX, SCREEN.y + 6);
    ctx.lineTo(limX, SCREEN.y + SCREEN.h - 6);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw series lines (staggered drop-in animation on b0 / series change)
    const count = activeSeries.lines;
    for (let i = 0; i < count; i++) {
      const high = activeSeries.low + 1 + i;
      const nu = wavenumber(activeSeries.low, high);
      const lx = xOfNu(nu);
      const startU = count > 1 ? (i / count) * 0.62 : 0;
      const vis = clamp01((this._dropT - startU) / 0.38);
      if (vis <= 0.01) continue;

      const dropEase = inOutSine(vis);
      const lineTop = SCREEN.y + 8 - (1 - dropEase) * 44;
      const lineBot = lineTop + (SCREEN.h - 16);
      const col = lighten(lineColor(t, activeSeries.low, nu), 0.14);
      const isSelected = high === this._nHigh && this.stage >= S_RULE;

      // Soft spectral bloom
      ctx.strokeStyle = alpha(col, (isSelected ? 0.58 : 0.34) * vis);
      ctx.lineWidth = isSelected ? 15 : 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx, lineTop);
      ctx.lineTo(lx, lineBot);
      ctx.stroke();

      // Bright crisp line core
      ctx.strokeStyle = alpha(lighten(col, 0.3), 0.96 * vis);
      ctx.lineWidth = isSelected ? 5 : 3.4;
      ctx.stroke();
    }
    ctx.restore();

    // 3 clean wavenumber tick labels under dark screen (24px, never colliding)
    const tickY = SCREEN.y + SCREEN.h + 26;
    const firstNu = wavenumber(this._nLow, this._nLow + 1);
    const midNu = Math.round((firstNu + lim) * 0.5);
    ctx.font = font(t, 700, 24, false);
    ctx.fillStyle = t.labelMuted;
    ctx.textBaseline = 'middle';

    ctx.textAlign = 'left';
    ctx.fillText(fmtNum(firstNu), SCREEN.x, tickY);

    ctx.textAlign = 'center';
    ctx.fillText(fmtNum(midNu), SCREEN.x + SCREEN.w * 0.52, tickY);

    ctx.textAlign = 'right';
    ctx.fillText(`${fmtNum(lim)} cm\u207B\u00B9`, SCREEN.x + SCREEN.w, tickY);

    // Drop-pin marker on b1 (glides smoothly) and b2 (drops onto Balmer first red line)
    if (this.stage >= S_RULE) {
      const pinX = innerX + this._currentFrac() * innerW;
      this._lastPinX = pinX;
      const dropOff = this.stage === S_CHECK ? (1 - inOutSine(this._pinDropT)) * 34 : 0;
      const pinTipY = SCREEN.y + 6 - dropOff;
      const pinCol = this.stage === S_CHECK
        ? lineColor(t, this._nLow, wavenumber(this._nLow, this._nHigh))
        : (t.annot ?? t.accent);

      // Glowing vertical alignment beam through selected line
      if (this._pinDropT > 0.7 || this.stage === S_RULE) {
        ctx.save();
        ctx.strokeStyle = alpha(pinCol, 0.32);
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(pinX, SCREEN.y + 6);
        ctx.lineTo(pinX, SCREEN.y + SCREEN.h - 6);
        ctx.stroke();
        ctx.restore();
      }

      // Chunky Quill drop-pin triangle pointing down at the spectral line
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pinX, pinTipY + 12);
      ctx.lineTo(pinX - 11, pinTipY - 8);
      ctx.lineTo(pinX + 11, pinTipY - 8);
      ctx.closePath();
      ctx.fillStyle = pinCol;
      ctx.fill();
      ctx.strokeStyle = darken(pinCol, 0.38);
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    }

    // 3. Bottom Card: Crowding view (b0) OR Rydberg Wavenumber Calculator (b1 & b2)
    drawCard(ctx, t, CALC_CARD.x, CALC_CARD.y, CALC_CARD.w, CALC_CARD.h, 1, {});
    const cx = CALC_CARD.x + 22;

    if (this.stage === S_SERIES) {
      // Beat 0: No orbits, no formula yet — pure visual crowding summary
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = font(t, 700, 26, true);
      ctx.fillStyle = t.label;
      ctx.fillText(`${activeSeries.name} series: lower n = ${this._nLow}`, cx, CALC_CARD.y + 42);

      ctx.font = font(t, 600, 24, false);
      ctx.fillStyle = t.labelMuted;
      ctx.fillText(
        `upper n = ${this._nLow + 1}, ${this._nLow + 2}, ${this._nLow + 3}, ...  lines crowd toward limit`,
        cx,
        CALC_CARD.y + 92,
      );

      ctx.font = font(t, 700, 24, true);
      ctx.fillStyle = t.accent;
      ctx.fillText('Tap any series above to compare', cx, CALC_CARD.y + 134);
    } else {
      // Beats 1 & 2: Rydberg wavenumber calculator (exact arithmetic, animated readout)
      const a = this._nLow * this._nLow;
      const b = this._nHigh * this._nHigh;
      const numRaw = b - a;
      const denRaw = a * b;
      const g = gcd(numRaw, denRaw);
      const numSimp = numRaw / g;
      const denSimp = denRaw / g;
      const shownNu = this._currentNu();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      // Row 1: Formula header with Rₑ = 109,677 cm^-1
      ctx.font = font(t, 700, 24, true);
      ctx.fillStyle = t.labelMuted;
      ctx.fillText('R\u2091 = 109,677 cm\u207B\u00B9', cx, CALC_CARD.y + 30);

      ctx.textAlign = 'right';
      ctx.fillStyle = t.accent;
      ctx.fillText(`n\u2081 = ${this._nLow},  n\u2082 = ${this._nHigh}`, CALC_CARD.x + CALC_CARD.w - 22, CALC_CARD.y + 30);

      // Row 2: Exact fraction step
      ctx.textAlign = 'left';
      ctx.font = font(t, 700, 25, false);
      ctx.fillStyle = t.label;
      const fracText = g > 1
        ? `1/${a} \u2212 1/${b} = ${numSimp}/${denSimp}`
        : `1/${a} \u2212 1/${b} = ${numRaw}/${denRaw}`;
      ctx.fillText(fracText, cx, CALC_CARD.y + 78);

      // Row 3: Multiplication & highlighted wavenumber result
      ctx.font = font(t, 700, 26, true);
      ctx.fillStyle = t.label;
      const eqPrefix = `${numSimp}/${denSimp} \u00D7 109,677 = `;
      ctx.fillText(eqPrefix, cx, CALC_CARD.y + 128);

      const prefixW = ctx.measureText(eqPrefix).width;
      const valText = `${fmtNum(shownNu)} cm\u207B\u00B9`;
      const badgeW = Math.min(240, ctx.measureText(valText).width + 26);
      const badgeH = 40;
      const badgeX = Math.min(CALC_CARD.x + CALC_CARD.w - badgeW - 18, cx + prefixW + 4);
      const badgeY = CALC_CARD.y + 128 - badgeH / 2;
      const badgeFill = this.stage === S_CHECK ? lineColor(t, this._nLow, this._toNu) : (t.annot ?? t.accent);

      rr(ctx, badgeX, badgeY + 2.5, badgeW, badgeH, 10);
      ctx.fillStyle = darken(badgeFill, 0.35);
      ctx.fill();
      rr(ctx, badgeX, badgeY, badgeW, badgeH, 10);
      ctx.fillStyle = badgeFill;
      ctx.fill();
      ctx.strokeStyle = darken(badgeFill, 0.3);
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = inkOn(t, badgeFill);
      ctx.fillText(valText, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);
    }
  }

  testState() {
    return {
      stage: this.stage,
      series: seriesFor(this._nLow).name,
      nLow: this._nLow,
      nHigh: this._nHigh,
      wavenumber: wavenumber(this._nLow, this._nHigh),
      limit: limitOf(this._nLow),
    };
  }
}
