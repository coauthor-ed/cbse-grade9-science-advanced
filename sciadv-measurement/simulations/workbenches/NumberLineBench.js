/**
 * NumberLineBench.js — Illustrated Real Number Line, Measurement & Road Odometer Lab (SimScene + SimLook + SimVehicles).
 *
 * Built for W=680 x H=520 using CoAuthor's real SimScene + SimLook + SimVehicles conventions:
 *   - Warm lab/workshop backdrop with BENCH_Y = 404, glossy cards, zero text collision,
 *     and a dedicated bottom control tray gated by `this._workbenchReadOnly`.
 *   - Six interactive illustrated modes:
 *       1. 'road-odometer'      -> Sunlit road with CoAuthor car driving +5 m out & -5 m back
 *                                  + dual live gauges (Odometer Distance vs Net Displacement).
 *       2. 'decimal-zoom'       -> Magnifying-glass 10x successive zoom lens [1, 2] -> [1.7, 1.8] -> [1.732, 1.733]
 *                                  with zoom-depth button & draggable marker.
 *       3. 'decimal-compare'    -> Live digit-expansion ticker comparing 1/3 = 0.33333... (repeating rational)
 *                                  vs sqrt(2) = 1.41421... (non-repeating irrational) with Digits slider (2..12).
 *       4. 'irrational-closure' -> Interactive combiner testing (2 + sqrt(3)) + (2 - sqrt(3)) = 4 and
 *                                  sqrt(2) * sqrt(2) = 2 showing irrationals are NOT closed!
 *       5. 'unit-ruler'         -> Illustrated brick wall (3.0 m) measured with wooden sticks (30..100 cm slider).
 *       6. 'unit-convert'       -> SI area converter (1 km^2 = 1,000,000 m^2) with visual 10x10 tile zoom.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  W, H, rr, drawBackdrop, drawFloor, drawShadow, pill, alpha, darken, lighten, mix,
  clamp, clamp01, lerp, font, inkOn, Burst,
} from 'simulations/base/kit/SimLook.js';
import { drawCar } from 'simulations/base/kit/SimVehicles.js';
import { emitObservation } from 'simulations/base/SceneWorlds.js';

const BENCH_Y = 404;
const TRAY_Y = 428;

const MINUS = '\u2212';
const TIMES = '\u00d7';
const SQRT = '\u221a';
const SUP2 = '\u00b2';

// Tactile lab palette
const TEAL = '#0f766e';
const TEAL_BRIGHT = '#14b8a6';
const AMBER = '#d97706';
const AMBER_BRIGHT = '#f59e0b';
const CORAL = '#e11d48';
const COBALT = '#2563eb';
const EMERALD = '#059669';
const WOOD = '#c2813e';
const BRICK = '#c2593f';

const PROBE_MODES = ['baseline', 'decimal-zoom', 'interval-ray'];

const PRESET_DATA = {
  explore: {
    label: 'explore',
    title: 'Road Odometer Lab: Distance vs Net Displacement',
    params: { probeMode: 'baseline', scenarioMode: 'road-odometer', outDist: 5, unit: 'm' },
  },
  compare: {
    label: 'compare',
    title: 'Round-Trip Road: 10 m Odometer vs 0 m Displacement',
    params: { probeMode: 'interval-ray', scenarioMode: 'road-odometer', outDist: 5, unit: 'm' },
  },
  'road-odometer': {
    label: 'road-odometer',
    title: 'Round-Trip Road: Odometer Distance vs Displacement',
    params: { probeMode: 'baseline', scenarioMode: 'road-odometer', outDist: 5, unit: 'm' },
  },
  'decimal-zoom': {
    label: 'decimal-zoom',
    title: 'Magnifying Glass: 10x Successive Decimal Zoom',
    params: { probeMode: 'baseline', scenarioMode: 'decimal-zoom', zoomDepth: 0, probeFrac: 0.5 },
  },
  'decimal-compare': {
    label: 'decimal-compare',
    title: 'Digit Ticker: Repeating 1/3 vs Irrational ' + SQRT + '2',
    params: { probeMode: 'baseline', scenarioMode: 'decimal-compare', digitsShown: 6 },
  },
  'irrational-closure': {
    label: 'irrational-closure',
    title: 'Irrational Combiner: Are Irrationals Closed?',
    params: { probeMode: 'baseline', scenarioMode: 'irrational-closure', pairIndex: 0 },
  },
  'unit-ruler': {
    label: 'unit-ruler',
    title: 'Brick Wall Measurement: Count ' + TIMES + ' Unit = Constant',
    params: { probeMode: 'baseline', scenarioMode: 'unit-ruler', stickCm: 50 },
  },
  'unit-convert': {
    label: 'unit-convert',
    title: 'SI Area Converter: Why 1 km' + SUP2 + ' = 1,000,000 m' + SUP2,
    params: { probeMode: 'baseline', scenarioMode: 'unit-convert', sideKm: 1, showGridZoom: true },
  },
};

const ZOOM_LEVELS = [
  { lo: 1.0, hi: 2.0, decimals: 1, label: 'Level 1: [1, 2]', nextRange: [1.7, 1.8], targetIdx: 7 },
  { lo: 1.7, hi: 1.8, decimals: 2, label: 'Level 2: [1.7, 1.8]', nextRange: [1.73, 1.74], targetIdx: 3 },
  { lo: 1.732, hi: 1.733, decimals: 4, label: 'Level 3: [1.732, 1.733]', nextRange: null, targetIdx: 5 },
];

const CLOSURE_PAIRS = [
  {
    id: 'sum-irr',
    btn: `(2+${SQRT}3) + (2${MINUS}${SQRT}3)`,
    left: `2 + ${SQRT}3`,
    leftSub: 'Irrational (~3.732)',
    op: '+',
    right: `2 ${MINUS} ${SQRT}3`,
    rightSub: 'Irrational (~0.268)',
    result: '4',
    resultVal: 4,
    isRational: true,
    note: `The +${SQRT}3 and ${MINUS}${SQRT}3 cancel out -> 4 is RATIONAL!`,
    verdict: 'NOT Closed under Addition!',
  },
  {
    id: 'prod-irr',
    btn: `${SQRT}2 ${TIMES} ${SQRT}2`,
    left: `${SQRT}2`,
    leftSub: 'Irrational (~1.414)',
    op: TIMES,
    right: `${SQRT}2`,
    rightSub: 'Irrational (~1.414)',
    result: '2',
    resultVal: 2,
    isRational: true,
    note: `${SQRT}2 ${TIMES} ${SQRT}2 = (${SQRT}2)${SUP2} = 2 -> 2 is RATIONAL!`,
    verdict: 'NOT Closed under Multiplication!',
  },
  {
    id: 'sum-rat',
    btn: '1/2 + 3/2 (Rational)',
    left: '1/2',
    leftSub: 'Rational (0.5)',
    op: '+',
    right: '3/2',
    rightSub: 'Rational (1.5)',
    result: '2',
    resultVal: 2,
    isRational: true,
    note: 'Rational + Rational always stays Rational (Closed in Q)!',
    verdict: 'Rationals ARE Closed!',
  },
];

function fmtSigned(v, unit = 'm') {
  const r = Math.round(v * 10) / 10;
  if (Math.abs(r) < 0.05) return `0.0 ${unit}`;
  return `${r > 0 ? '+' : MINUS}${Math.abs(r).toFixed(1)} ${unit}`;
}

function normalizeMode(raw, presetId) {
  const m = String(raw || presetId || 'road-odometer');
  if (['road-odometer', 'decimal-zoom', 'decimal-compare', 'irrational-closure', 'unit-ruler', 'unit-convert'].includes(m)) {
    return m;
  }
  return 'road-odometer';
}

export class NumberLineBench extends SimScene {
  static WORKBENCH_PRESETS = PRESET_DATA;
  static WIDTH = W;
  static HEIGHT = H;
  static CONTINUOUS = false;
  static DRAGGABLE = true;
  static ARIA_LABEL = 'Interactive number line, decimal zoom, irrational closure, brick wall measurement, SI area conversion, and road odometer laboratory.';
  static CONTROLS = [
    {
      type: 'segmented',
      id: 'probeMode',
      label: 'Line Mode',
      value: 'baseline',
      options: [
        { value: 'baseline', label: 'Setup' },
        { value: 'decimal-zoom', label: 'Zoom / Expand' },
        { value: 'interval-ray', label: 'Compare / Test' },
      ],
    },
  ];

  enter() {
    this._s = {
      scenarioMode: 'road-odometer',
      probeMode: 'baseline',
      scenarioTitle: null,
      hideSpoilers: false,
      // road-odometer
      outDist: 5,
      unit: 'm',
      tripU: 0.5, // 0 -> start 0m, 0.5 -> +5m, 1.0 -> back at 0m (10m total)
      playingRoad: false,
      celebratedRoundTrip: false,
      // decimal-zoom
      zoomDepth: 0, // 0, 1, 2
      probeFrac: 0.5,
      // decimal-compare
      digitsShown: 6,
      // irrational-closure
      pairIndex: 0,
      combinePulse: 0,
      // unit-ruler
      stickCm: 50, // 30..100 cm
      wallCm: 300, // 3.0 m
      // unit-convert
      sideKm: 1, // 1..4 km
      showGridZoom: true,
      // animation
      t: 0,
    };
    this._burst = new Burst();
    this._hitZones = [];
    this._dragging = null;
    this.animateFor(3000);
  }

  getControlValue(id) {
    if (id === 'probeMode') return this._s?.probeMode ?? 'baseline';
    return undefined;
  }

  setInteractiveControls(list) {
    this._interactiveControls = Array.isArray(list) ? list.map(String) : null;
    this.animateFor(400);
    this.requestUiUpdate?.();
  }

  applyPreset(presetId, preset) {
    if (!this._s) this.enter();
    const base = PRESET_DATA[presetId]?.params || {};
    const p = { ...base, ...(preset?.params || {}) };
    const mode = normalizeMode(p.scenarioMode, presetId);
    const s = this._s;

    s.scenarioMode = mode;
    s.probeMode = PROBE_MODES.includes(p.probeMode) ? p.probeMode : 'baseline';
    s.scenarioTitle = p.scenarioTitle || PRESET_DATA[presetId]?.title || null;
    s.hideSpoilers = Boolean((p.hideObsText || p.hideSpoilers) && !p.showReplay);
    s.playingRoad = false;
    s.celebratedRoundTrip = false;
    this._burst = new Burst();

    if (mode === 'road-odometer') {
      s.outDist = Number(p.outDist ?? 5) || 5;
      s.unit = String(p.unit || 'm');
      s.tripU = s.probeMode === 'interval-ray' ? 1.0 : 0.0;
      if (presetId === 'compare') {
        s.tripU = 0.0;
        s.playingRoad = true;
      }
    } else if (mode === 'decimal-zoom') {
      s.zoomDepth = clamp(Number(p.zoomDepth ?? (p.decimals >= 4 ? 2 : 0)), 0, 2);
      s.probeFrac = clamp01(Number(p.probeFrac ?? 0.5));
    } else if (mode === 'decimal-compare') {
      s.digitsShown = clamp(Number(p.digitsShown ?? (s.probeMode === 'baseline' ? 6 : 10)), 2, 12);
    } else if (mode === 'irrational-closure') {
      s.pairIndex = clamp(Number(p.pairIndex ?? 0), 0, CLOSURE_PAIRS.length - 1);
      s.combinePulse = 1;
    } else if (mode === 'unit-ruler') {
      s.stickCm = clamp(Number(p.stickCm ?? 50), 30, 100);
    } else if (mode === 'unit-convert') {
      s.sideKm = clamp(Number(p.sideKm ?? 1), 1, 4);
      s.showGridZoom = p.showGridZoom !== false;
    }

    this.animateFor(4500);
    this.requestUiUpdate?.();
  }

  onControlChange(id, value) {
    if (!this._s) this.enter();
    if (id !== 'probeMode' || !PROBE_MODES.includes(value)) return;
    const s = this._s;
    s.probeMode = value;

    if (s.scenarioMode === 'road-odometer') {
      if (value === 'baseline') {
        s.tripU = 0;
        s.playingRoad = false;
      } else if (value === 'decimal-zoom') {
        s.tripU = 0.5;
        s.playingRoad = false;
      } else {
        s.tripU = 0;
        s.playingRoad = true;
      }
    } else if (s.scenarioMode === 'decimal-zoom') {
      s.zoomDepth = value === 'baseline' ? 0 : value === 'decimal-zoom' ? 1 : 2;
    } else if (s.scenarioMode === 'decimal-compare') {
      s.digitsShown = value === 'baseline' ? 4 : value === 'decimal-zoom' ? 8 : 12;
    } else if (s.scenarioMode === 'irrational-closure') {
      s.pairIndex = value === 'baseline' ? 0 : value === 'decimal-zoom' ? 1 : 2;
      s.combinePulse = 1;
    } else if (s.scenarioMode === 'unit-ruler') {
      s.stickCm = value === 'baseline' ? 30 : value === 'decimal-zoom' ? 50 : 100;
    } else if (s.scenarioMode === 'unit-convert') {
      s.showGridZoom = value !== 'baseline';
    }

    this.animateFor(5500);
    if (!this._applyingEpisodeState) {
      emitObservation(this, { control: 'probeMode', value, source: 'learner' });
    }
  }

  _emitLearner(val = 'decimal-zoom') {
    this._s.probeMode = val;
    if (!this._applyingEpisodeState) {
      emitObservation(this, { control: 'probeMode', value: val, source: 'learner' });
    }
  }

  update(dt) {
    if (!this._s) return;
    const s = this._s;
    s.t += dt;
    this._burst.update(dt);
    if (s.combinePulse > 0) s.combinePulse = Math.max(0, s.combinePulse - dt * 1.8);

    if (s.scenarioMode === 'road-odometer' && s.playingRoad) {
      s.tripU = Math.min(1, s.tripU + dt * 0.28);
      if (s.tripU >= 1) {
        s.playingRoad = false;
        if (!s.celebratedRoundTrip) {
          s.celebratedRoundTrip = true;
          this._burst.fire(178, BENCH_Y - 54, [TEAL_BRIGHT, AMBER_BRIGHT, EMERALD], 18);
          this._burst.ring(178, BENCH_Y - 54, EMERALD, 60);
        }
      }
    }
  }

  busy() {
    if (!this._s) return false;
    return Boolean(this._s.playingRoad || this._burst.alive || this._dragging || this._s.combinePulse > 0 || this._s.t < 2.2);
  }

  pointerDown(pt) {
    if (this._workbenchReadOnly || !this._s) return;
    for (let i = this._hitZones.length - 1; i >= 0; i--) {
      const z = this._hitZones[i];
      if (pt.x >= z.x && pt.x <= z.x + z.w && pt.y >= z.y && pt.y <= z.y + z.h) {
        if (z.kind === 'slider') {
          this._dragging = z;
          this._applySlider(z, pt.x);
          this.animateFor(5000);
          return;
        }
        if (z.kind === 'button') {
          z.onClick();
          this.animateFor(5000);
          this.requestUiUpdate?.();
          return;
        }
      }
    }

    // Direct drag on zoomed number line rail
    if (this._s.scenarioMode === 'decimal-zoom' && pt.y >= 210 && pt.y <= 325 && pt.x >= 44 && pt.x <= W - 44) {
      this._dragging = { kind: 'zoom-rail', x: 68, w: W - 136 };
      this._s.probeFrac = Math.round(clamp01((pt.x - 68) / (W - 136)) * 10) / 10;
      this._emitLearner('decimal-zoom');
      this.animateFor(4000);
    }
  }

  pointerMove(pt) {
    if (!this._dragging || this._workbenchReadOnly) return;
    if (this._dragging.kind === 'slider') {
      this._applySlider(this._dragging, pt.x);
    } else if (this._dragging.kind === 'zoom-rail') {
      this._s.probeFrac = Math.round(clamp01((pt.x - 68) / (W - 136)) * 10) / 10;
    }
    this.animateFor(4000);
  }

  pointerUp() {
    this._dragging = null;
  }

  _applySlider(z, px) {
    const u = clamp01((px - z.x) / Math.max(1, z.w));
    const s = this._s;
    if (z.id === 'tripU') {
      s.playingRoad = false;
      s.tripU = Math.round(u * 40) / 40;
      if (s.tripU >= 0.98 && !s.celebratedRoundTrip) {
        s.celebratedRoundTrip = true;
        this._burst.fire(178, BENCH_Y - 54, [TEAL_BRIGHT, AMBER_BRIGHT, EMERALD], 18);
        this._burst.ring(178, BENCH_Y - 54, EMERALD, 60);
      } else if (s.tripU < 0.9) {
        s.celebratedRoundTrip = false;
      }
      this._emitLearner(s.tripU > 0.55 ? 'interval-ray' : 'decimal-zoom');
    } else if (z.id === 'probeFrac') {
      s.probeFrac = Math.round(u * 10) / 10;
      this._emitLearner('decimal-zoom');
    } else if (z.id === 'digits') {
      s.digitsShown = Math.round(lerp(2, 12, u));
      this._emitLearner('decimal-zoom');
    } else if (z.id === 'stickCm') {
      const snaps = [30, 50, 60, 75, 100];
      const raw = Math.round(lerp(30, 100, u) / 5) * 5;
      const near = snaps.find((v) => Math.abs(v - raw) <= 3);
      s.stickCm = clamp(near ?? raw, 30, 100);
      this._emitLearner('decimal-zoom');
    } else if (z.id === 'sideKm') {
      s.sideKm = clamp(Math.round(lerp(1, 4, u)), 1, 4);
      this._emitLearner('decimal-zoom');
    }
  }

  // -------------------------------------------------------------------------
  // Shared Lab Chrome & Bottom Control Tray
  // -------------------------------------------------------------------------

  _drawLabChrome(ctx, c, title, subtitle, { floor = true } = {}) {
    drawBackdrop(ctx, c, 'lab');
    if (floor) drawFloor(ctx, c, BENCH_Y, { seams: true });

    // Top title banner
    ctx.save();
    rr(ctx, 16, 10, W - 32, 46, 12);
    ctx.fillStyle = alpha(c.bgSurface, 0.92);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = font(c, 800, 15, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, 28, 15);
    if (subtitle) {
      ctx.font = font(c, 600, 11.4);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(subtitle, 28, 35);
    }
    ctx.restore();

    // Dedicated bottom control tray
    if (!this._workbenchReadOnly) {
      ctx.save();
      rr(ctx, 16, TRAY_Y, W - 32, H - TRAY_Y - 12, 12);
      ctx.fillStyle = alpha(c.raised, 0.78);
      ctx.fill();
      ctx.strokeStyle = alpha(c.stroke, 0.55);
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawButton(ctx, c, x, y, w, h, label, active, onClick, accentCol = TEAL) {
    if (this._workbenchReadOnly) return;
    this._hitZones.push({ kind: 'button', x, y, w, h, onClick });
    const bg = active ? accentCol : c.bgSurface;
    ctx.save();
    rr(ctx, x, y + 3, w, h, 10);
    ctx.fillStyle = active ? darken(accentCol, 0.28) : darken(c.stroke, 0.14);
    ctx.fill();
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = active ? darken(accentCol, 0.2) : c.stroke;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = font(c, 800, 12);
    ctx.fillStyle = active ? '#ffffff' : c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + w / 2, y + h / 2);
    ctx.restore();
  }

  _drawSlider(ctx, c, id, x, y, w, u, label, valueText, accentCol = TEAL) {
    if (this._workbenchReadOnly) return;
    this._hitZones.push({ kind: 'slider', id, x, y: y - 14, w, h: 36 });
    ctx.save();
    ctx.font = font(c, 800, 11.4);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText(label, x, y - 7);
    ctx.textAlign = 'right';
    ctx.fillStyle = darken(accentCol, 0.1);
    ctx.fillText(valueText, x + w, y - 7);

    rr(ctx, x, y, w, 10, 5);
    ctx.fillStyle = alpha(c.stroke, 0.42);
    ctx.fill();
    rr(ctx, x, y, Math.max(10, w * clamp01(u)), 10, 5);
    ctx.fillStyle = accentCol;
    ctx.fill();

    const kx = x + w * clamp01(u);
    ctx.beginPath();
    ctx.arc(kx, y + 5, 10.5, 0, Math.PI * 2);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  draw(ctx, c) {
    if (!this._s) this.enter();
    this._hitZones = [];

    switch (this._s.scenarioMode) {
      case 'decimal-zoom':
        this._drawDecimalZoom(ctx, c);
        break;
      case 'decimal-compare':
        this._drawDecimalCompare(ctx, c);
        break;
      case 'irrational-closure':
        this._drawIrrationalClosure(ctx, c);
        break;
      case 'unit-ruler':
        this._drawUnitRuler(ctx, c);
        break;
      case 'unit-convert':
        this._drawUnitConvert(ctx, c);
        break;
      case 'road-odometer':
      default:
        this._drawRoadOdometer(ctx, c);
        break;
    }

    this._burst.draw(ctx);
  }

  // -------------------------------------------------------------------------
  // 1. Road Odometer (default): Sunlit road + CoAuthor car + dual live gauges
  // -------------------------------------------------------------------------

  _drawRoadOdometer(ctx, c) {
    const s = this._s;
    const out = s.outDist; // 5 m
    const u = s.tripU;
    const goingOut = u <= 0.5;
    const disp = goingOut ? lerp(0, out, u * 2) : lerp(out, 0, (u - 0.5) * 2);
    const odo = u * (2 * out);

    this._drawLabChrome(
      ctx, c,
      s.scenarioTitle || 'Round-Trip Road: Odometer Distance vs Displacement',
      this._workbenchReadOnly
        ? 'Drive out +5 m and back -5 m to compare total path length against net displacement.'
        : 'Press Drive Out & Back or drag the slider — watch Odometer climb to 10 m while Displacement returns to 0 m!',
      { floor: false }
    );

    // Sunlit road viewport card (x=16..664, y=64..416)
    const vx = 16, vy = 64, vw = W - 32, vh = 352;
    ctx.save();
    rr(ctx, vx, vy, vw, vh, 14);
    const skyGrad = ctx.createLinearGradient(0, vy, 0, vy + 240);
    skyGrad.addColorStop(0, '#bae6fd');
    skyGrad.addColorStop(1, '#fef9c3');
    ctx.fillStyle = skyGrad;
    ctx.fill();
    ctx.clip();

    // Soft sunlit hills
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.ellipse(150, vy + 248, 220, 72, 0, Math.PI, 0);
    ctx.ellipse(490, vy + 252, 260, 82, 0, Math.PI, 0);
    ctx.fill();

    // Sun glow
    ctx.beginPath();
    ctx.arc(vx + vw - 68, vy + 52, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(vx + vw - 68, vy + 52, 38, 0, Math.PI * 2);
    ctx.fillStyle = alpha('#fde047', 0.28);
    ctx.fill();

    // Asphalt road band
    const roadY = vy + 236;
    ctx.fillStyle = '#475569';
    ctx.fillRect(vx, roadY, vw, 68);
    ctx.fillStyle = '#334155';
    ctx.fillRect(vx, roadY + 62, vw, 6);
    // Dashed lane line
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 14]);
    ctx.beginPath();
    ctx.moveTo(vx + 10, roadY + 32);
    ctx.lineTo(vx + vw - 10, roadY + 32);
    ctx.stroke();
    ctx.setLineDash([]);

    // Number-line scale bar underneath the road
    const scaleY = roadY + 86;
    const xStart = 128;
    const xEnd = 552;
    const toRoadX = (m) => lerp(xStart, xEnd, m / out);

    ctx.fillStyle = alpha(c.bgSurface, 0.94);
    ctx.fillRect(vx, roadY + 68, vw, 52);

    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(xStart - 24, scaleY);
    ctx.lineTo(xEnd + 24, scaleY);
    ctx.stroke();

    for (let m = 0; m <= out; m++) {
      const tx = toRoadX(m);
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, scaleY - 7);
      ctx.lineTo(tx, scaleY + 7);
      ctx.stroke();
      ctx.font = font(c, 800, 12);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${m} ${s.unit}`, tx, scaleY + 10);
    }

    // Start (0 m) & Turnaround (+5 m) flags
    const drawFlag = (fx, col, text) => {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(fx, roadY + 4);
      ctx.lineTo(fx, roadY - 56);
      ctx.stroke();
      rr(ctx, fx, roadY - 56, 62, 22, 5);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.font = font(c, 800, 11);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, fx + 31, roadY - 45);
    };
    drawFlag(xStart, EMERALD, 'START 0m');
    drawFlag(xEnd - 62, AMBER, 'TURN +5m');

    // Outbound (+5 m) & Return (-5 m) path ribbons above road
    const carX = toRoadX(disp);
    const outEndX = goingOut ? carX : xEnd;
    if (outEndX > xStart + 2) {
      ctx.strokeStyle = TEAL_BRIGHT;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xStart, roadY - 12);
      ctx.lineTo(outEndX, roadY - 12);
      ctx.stroke();
    }
    if (!goingOut && carX < xEnd - 2) {
      ctx.strokeStyle = CORAL;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(xEnd, roadY - 22);
      ctx.lineTo(carX, roadY - 22);
      ctx.stroke();
    }

    // Net displacement arrow on the scale bar
    if (Math.abs(carX - xStart) > 4) {
      ctx.strokeStyle = COBALT;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(xStart, scaleY - 1);
      ctx.lineTo(carX, scaleY - 1);
      ctx.stroke();
    }

    // CoAuthor Car from SimVehicles.js
    drawCar(ctx, c, {
      x: carX,
      y: roadY + 46,
      length: 108,
      tone: 1,
      flip: !goingOut,
      roll: odo * 2.2,
    });

    // Dual Live Gauge Cards at top of sunlit viewport
    const drawGauge = (gx, title, valStr, sub, col) => {
      rr(ctx, gx, vy + 14, 286, 86, 12);
      ctx.fillStyle = alpha(c.bgSurface, 0.94);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.font = font(c, 800, 11);
      ctx.fillStyle = col;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(title.toUpperCase(), gx + 14, vy + 24);

      ctx.font = font(c, 800, 24, true);
      ctx.fillStyle = c.label;
      ctx.fillText(valStr, gx + 14, vy + 42);

      ctx.font = font(c, 600, 11.2);
      ctx.fillStyle = c.labelMuted;
      ctx.fillText(sub, gx + 14, vy + 74);
    };

    drawGauge(
      vx + 18,
      'Odometer Distance (Scalar)',
      `${odo.toFixed(1)} ${s.unit}`,
      u >= 0.99 ? 'Full round trip: 5 m + 5 m = 10 m!' : (goingOut ? 'Outbound leg: adding path length' : 'Return leg: odometer keeps climbing!'),
      TEAL
    );
    drawGauge(
      vx + vw - 304,
      'Net Displacement (Vector)',
      fmtSigned(disp, s.unit),
      u >= 0.99 ? 'Back at START -> Net Displacement = 0!' : 'Straight-line shift from Start (0 m)',
      disp < 0.05 && u > 0.5 ? EMERALD : COBALT
    );

    ctx.restore();

    // Border around sunlit viewport
    rr(ctx, vx, vy, vw, vh, 14);
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Bottom control tray
    this._drawSlider(
      ctx, c, 'tripU', 28, TRAY_Y + 38, 356, u,
      'Trip Progress (0% Start -> 50% Turn -> 100% Back)',
      `${Math.round(u * 100)}%`,
      TEAL
    );
    this._drawButton(
      ctx, c, 404, TRAY_Y + 18, 152, 40,
      s.playingRoad ? 'Pause Drive' : 'Drive Out & Back',
      s.playingRoad,
      () => {
        if (!s.playingRoad && s.tripU >= 0.98) {
          s.tripU = 0;
          s.celebratedRoundTrip = false;
        }
        s.playingRoad = !s.playingRoad;
        this._emitLearner('interval-ray');
      },
      TEAL
    );
    this._drawButton(
      ctx, c, 566, TRAY_Y + 18, 86, 40,
      'Reset',
      false,
      () => {
        s.playingRoad = false;
        s.tripU = 0;
        s.celebratedRoundTrip = false;
        this._emitLearner('baseline');
      },
      AMBER
    );
  }

  // -------------------------------------------------------------------------
  // 2. Decimal Zoom: Magnifying-glass 10x successive zoom lens
  // -------------------------------------------------------------------------

  _drawDecimalZoom(ctx, c) {
    const s = this._s;
    const lv = ZOOM_LEVELS[s.zoomDepth] || ZOOM_LEVELS[0];
    const probeVal = lerp(lv.lo, lv.hi, s.probeFrac);

    this._drawLabChrome(
      ctx, c,
      s.scenarioTitle || 'Magnifying Glass: 10x Successive Decimal Zoom',
      this._workbenchReadOnly
        ? 'Zooming 10x reveals 10 new decimal subdivisions inside every interval.'
        : 'Tap Zoom In 10x to dive from [1, 2] -> [1.7, 1.8] -> [1.732, 1.733] and drag the marker!'
    );

    // Top Overview Rail Card
    rr(ctx, 24, 68, W - 48, 108, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.95);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.6);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    const x0 = 64, x1 = W - 64, yTop = 122;
    const span = lv.hi - lv.lo;
    const ovLo = lv.lo - span;
    const ovHi = lv.hi + span;

    ctx.save();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x0, yTop);
    ctx.lineTo(x1, yTop);
    ctx.stroke();

    for (let i = 0; i <= 3; i++) {
      const tx = lerp(x0, x1, i / 3);
      const tv = lerp(ovLo, ovHi, i / 3);
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, yTop - 8);
      ctx.lineTo(tx, yTop + 8);
      ctx.stroke();
      ctx.font = font(c, 700, 12);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(tv.toFixed(Math.max(1, lv.decimals - 1)), tx, yTop - 13);
    }

    // Brass Magnifying-Glass Loupe framing middle interval [lv.lo, lv.hi]
    const lx0 = lerp(x0, x1, 1 / 3);
    const lx1 = lerp(x0, x1, 2 / 3);
    const lcx = (lx0 + lx1) / 2;
    rr(ctx, lx0, yTop - 16, lx1 - lx0, 32, 8);
    ctx.fillStyle = alpha(AMBER_BRIGHT, 0.24);
    ctx.fill();
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Magnifier ring badge
    pill(ctx, c, `10x Lens: ${lv.label}`, lcx, 84, { bg: AMBER, ink: '#ffffff', size: 11.5 });

    // Glowing zoom funnel beams
    const zx0 = 68, zx1 = W - 68, zy = 266;
    ctx.fillStyle = alpha(AMBER_BRIGHT, 0.1);
    ctx.beginPath();
    ctx.moveTo(lx0, yTop + 16);
    ctx.lineTo(lx1, yTop + 16);
    ctx.lineTo(zx1, zy - 44);
    ctx.lineTo(zx0, zy - 44);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = alpha(AMBER, 0.55);
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(lx0, yTop + 16);
    ctx.lineTo(zx0, zy - 44);
    ctx.moveTo(lx1, yTop + 16);
    ctx.lineTo(zx1, zy - 44);
    ctx.stroke();
    ctx.setLineDash([]);

    // Magnified 10-subdivision Rail Card
    rr(ctx, 24, 210, W - 48, 178, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.strokeStyle = c.label;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(zx0, zy);
    ctx.lineTo(zx1, zy);
    ctx.stroke();

    for (let i = 0; i <= 10; i++) {
      const px = lerp(zx0, zx1, i / 10);
      const major = i === 0 || i === 5 || i === 10;
      ctx.strokeStyle = major ? TEAL : alpha(c.label, 0.55);
      ctx.lineWidth = major ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.moveTo(px, zy - (major ? 12 : 7));
      ctx.lineTo(px, zy + (major ? 12 : 7));
      ctx.stroke();
      if (i % 2 === 0 || i === 5) {
        ctx.font = font(c, major ? 800 : 600, 11.5);
        ctx.fillStyle = major ? c.label : c.labelMuted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(lerp(lv.lo, lv.hi, i / 10).toFixed(lv.decimals), px, zy + 17);
      }
    }

    // Draggable marker dot
    const mx = lerp(zx0, zx1, s.probeFrac);
    ctx.beginPath();
    ctx.arc(mx, zy, 15, 0, Math.PI * 2);
    ctx.fillStyle = alpha(TEAL_BRIGHT, 0.25);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx, zy, 10, 0, Math.PI * 2);
    ctx.fillStyle = TEAL;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.8;
    ctx.stroke();

    pill(ctx, c, `x = ${probeVal.toFixed(lv.decimals)}`, mx, zy - 26, { bg: TEAL, ink: '#ffffff', size: 12.5 });

    // Bottom insight strip inside card
    ctx.font = font(c, 700, 12.5);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const magText = s.zoomDepth === 0 ? '1x -> 10x Zoom' : s.zoomDepth === 1 ? '10x -> 100x Zoom' : '1000x Deep Zoom';
    ctx.fillText(`${magText}  |  Between any two real numbers lie infinitely many more numbers!`, W / 2, 358);
    ctx.restore();

    // Bottom tray
    this._drawSlider(ctx, c, 'probeFrac', 28, TRAY_Y + 38, 354, s.probeFrac, 'Drag Marker Along Zoomed Rail', probeVal.toFixed(lv.decimals), TEAL);
    this._drawButton(
      ctx, c, 404, TRAY_Y + 18, 152, 40,
      s.zoomDepth < 2 ? 'Zoom In 10x' : 'Reset to [1, 2]',
      s.zoomDepth === 2,
      () => {
        s.zoomDepth = (s.zoomDepth + 1) % 3;
        this._burst.fire(W / 2, zy, [AMBER_BRIGHT, TEAL_BRIGHT], 14);
        this._emitLearner(s.zoomDepth === 0 ? 'baseline' : s.zoomDepth === 1 ? 'decimal-zoom' : 'interval-ray');
      },
      AMBER
    );
    this._drawButton(
      ctx, c, 566, TRAY_Y + 18, 86, 40,
      `Lv ${s.zoomDepth + 1}/3`,
      true,
      () => {
        s.zoomDepth = (s.zoomDepth + 1) % 3;
        this._emitLearner('decimal-zoom');
      },
      TEAL
    );
  }

  // -------------------------------------------------------------------------
  // 3. Decimal Compare: Live digit-expansion ticker (1/3 vs sqrt(2))
  // -------------------------------------------------------------------------

  _drawDecimalCompare(ctx, c) {
    const s = this._s;
    const nDig = s.digitsShown;

    this._drawLabChrome(
      ctx, c,
      s.scenarioTitle || `Digit Expansion Ticker: 1/3 vs ${SQRT}2`,
      this._workbenchReadOnly
        ? 'Compare repeating rational digits against non-repeating irrational digits.'
        : 'Drag the Digits slider (2 to 12) — watch 1/3 lock into a green 3-3-3 loop while sqrt(2) never repeats!'
    );

    // Top real number line (0 to 2)
    rr(ctx, 24, 68, W - 48, 84, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.94);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.6);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const x0 = 64, x1 = W - 64, yLine = 114;
    const toX = (v) => lerp(x0, x1, v / 2);
    ctx.save();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x0, yLine);
    ctx.lineTo(x1, yLine);
    ctx.stroke();

    for (let v = 0; v <= 2; v += 0.5) {
      const tx = toX(v);
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(tx, yLine - 6);
      ctx.lineTo(tx, yLine + 6);
      ctx.stroke();
      ctx.font = font(c, 700, 11.5);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(String(v), tx, yLine + 10);
    }

    // Plot 1/3 and sqrt(2)
    const pA = toX(1 / 3), pB = toX(Math.SQRT2);
    ctx.beginPath();
    ctx.arc(pA, yLine, 8, 0, Math.PI * 2);
    ctx.fillStyle = EMERALD;
    ctx.fill();
    pill(ctx, c, '1/3 = 0.333...', pA, yLine - 22, { bg: EMERALD, ink: '#ffffff', size: 11 });

    ctx.beginPath();
    ctx.arc(pB, yLine, 8, 0, Math.PI * 2);
    ctx.fillStyle = AMBER;
    ctx.fill();
    pill(ctx, c, `${SQRT}2 = 1.4142...`, pB, yLine - 22, { bg: AMBER, ink: '#ffffff', size: 11 });
    ctx.restore();

    // Two glossy Digit Ticker Cards
    const drawTickerCard = (cx, title, prefix, digitsStr, col, badgeText, noteText) => {
      const cw = 308, ch = 224, cy = 168;
      ctx.save();
      rr(ctx, cx, cy, cw, ch, 14);
      ctx.fillStyle = alpha(c.bgSurface, 0.96);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.font = font(c, 800, 16, true);
      ctx.fillStyle = col;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(title, cx + 16, cy + 16);

      // Digit tiles row (2 rows of 6 boxes max)
      const shown = digitsStr.slice(0, nDig);
      ctx.font = font(c, 800, 20, true);
      ctx.fillStyle = c.label;
      ctx.fillText(prefix, cx + 16, cy + 54);

      const tileX0 = cx + 52;
      for (let i = 0; i < 12; i++) {
        const row = i < 6 ? 0 : 1;
        const colIdx = i % 6;
        const tx = tileX0 + colIdx * 38;
        const ty = cy + 48 + row * 40;
        const active = i < nDig;
        rr(ctx, tx, ty, 33, 33, 7);
        ctx.fillStyle = active ? alpha(col, 0.18) : alpha(c.raised, 0.45);
        ctx.fill();
        ctx.strokeStyle = active ? col : alpha(c.stroke, 0.35);
        ctx.lineWidth = active ? 2 : 1.2;
        ctx.stroke();

        if (active) {
          ctx.font = font(c, 800, 16, true);
          ctx.fillStyle = darken(col, 0.12);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(shown[i], tx + 16.5, ty + 17);
        }
      }

      // Status pill
      pill(ctx, c, badgeText, cx + cw / 2, cy + 158, { bg: col, ink: '#ffffff', size: 11.5 });

      ctx.font = font(c, 600, 11.4);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(noteText, cx + cw / 2, cy + 184);
      ctx.restore();
    };

    drawTickerCard(
      24,
      'Rational: 1/3',
      '0.',
      '333333333333',
      EMERALD,
      'Repeating Pattern (333...)',
      'Periodic block repeats forever -> Rational (p/q)'
    );
    drawTickerCard(
      348,
      `Irrational: ${SQRT}2`,
      '1.',
      '414213562373',
      AMBER,
      'Never Repeats (Irrational)',
      'Non-terminating, non-repeating -> Irrational'
    );

    // Bottom tray
    const u = (nDig - 2) / 10;
    this._drawSlider(ctx, c, 'digits', 28, TRAY_Y + 38, 430, u, 'Decimal Digits Revealed (2 to 12)', `${nDig} digits`, TEAL);
    this._drawButton(
      ctx, c, 480, TRAY_Y + 18, 172, 40,
      nDig === 12 ? 'All 12 Digits Shown' : 'Reveal All 12 Digits',
      nDig === 12,
      () => {
        s.digitsShown = 12;
        this._burst.fire(W / 2, 240, [EMERALD, AMBER_BRIGHT], 14);
        this._emitLearner('interval-ray');
      },
      EMERALD
    );
  }

  // -------------------------------------------------------------------------
  // 4. Irrational Closure: Interactive combiner testing sums & products
  // -------------------------------------------------------------------------

  _drawIrrationalClosure(ctx, c) {
    const s = this._s;
    const pair = CLOSURE_PAIRS[s.pairIndex] || CLOSURE_PAIRS[0];
    const isIrrTest = pair.id !== 'sum-rat';

    this._drawLabChrome(
      ctx, c,
      s.scenarioTitle || 'Irrational Combiner: Are Irrationals Closed?',
      this._workbenchReadOnly
        ? 'Combine two irrational numbers and inspect whether the output stays irrational.'
        : 'Switch pairs below — watch two irrationals combine into a clean rational integer!'
    );

    // Main Combiner Lab Stage Card
    rr(ctx, 24, 68, W - 48, 326, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Connecting glowing pipes: Left + Right -> Combiner Orb -> Result Capsule
    const yMid = 176;
    ctx.save();
    ctx.strokeStyle = alpha(TEAL_BRIGHT, 0.55);
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(188, yMid);
    ctx.lineTo(316, yMid);
    ctx.moveTo(356, yMid);
    ctx.lineTo(486, yMid);
    ctx.stroke();

    // Left Input Capsule
    const drawCapsule = (x, y, w, h, mainText, subText, col) => {
      rr(ctx, x, y, w, h, 14);
      ctx.fillStyle = alpha(col, 0.14);
      ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.font = font(c, 800, 20, true);
      ctx.fillStyle = c.label;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(mainText, x + w / 2, y + h * 0.42);
      ctx.font = font(c, 700, 11.2);
      ctx.fillStyle = darken(col, 0.1);
      ctx.fillText(subText, x + w / 2, y + h * 0.76);
    };

    const inCol = isIrrTest ? AMBER : EMERALD;
    drawCapsule(46, yMid - 44, 148, 88, pair.left, pair.leftSub, inCol);
    drawCapsule(264, yMid - 44, 148, 88, pair.right, pair.rightSub, inCol);

    // Operator badge between inputs
    ctx.beginPath();
    ctx.arc(229, yMid, 22, 0, Math.PI * 2);
    ctx.fillStyle = COBALT;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.font = font(c, 800, 22, true);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pair.op, 229, yMid + 1);

    // Equals badge
    ctx.beginPath();
    ctx.arc(447, yMid, 22, 0, Math.PI * 2);
    ctx.fillStyle = TEAL;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    ctx.font = font(c, 800, 22, true);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('=', 447, yMid + 1);

    // Output Result Capsule (Rational!)
    const pulse = s.combinePulse;
    if (pulse > 0.05) {
      rr(ctx, 480 - pulse * 6, yMid - 48 - pulse * 6, 154 + pulse * 12, 96 + pulse * 12, 16);
      ctx.fillStyle = alpha(EMERALD, pulse * 0.25);
      ctx.fill();
    }
    drawCapsule(482, yMid - 44, 150, 88, pair.result, 'RATIONAL (Integer!)', EMERALD);

    // Mini number line showing result lands squarely on an integer!
    const nx0 = 84, nx1 = W - 84, ny = 294;
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(nx0, ny);
    ctx.lineTo(nx1, ny);
    ctx.stroke();
    for (let i = 0; i <= 5; i++) {
      const tx = lerp(nx0, nx1, i / 5);
      ctx.strokeStyle = c.label;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx, ny - 7);
      ctx.lineTo(tx, ny + 7);
      ctx.stroke();
      ctx.font = font(c, 700, 12);
      ctx.fillStyle = c.labelMuted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(String(i), tx, ny + 10);
    }
    const rx = lerp(nx0, nx1, pair.resultVal / 5);
    ctx.beginPath();
    ctx.arc(rx, ny, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = EMERALD;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Verdict & explanation
    pill(ctx, c, pair.verdict, W / 2, 102, {
      bg: isIrrTest ? CORAL : EMERALD,
      ink: '#ffffff',
      size: 12.5,
    });
    ctx.font = font(c, 700, 13);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pair.note, W / 2, 356);
    ctx.restore();

    // Bottom tray: 3 pair switcher buttons
    const bw = 200;
    CLOSURE_PAIRS.forEach((pItem, idx) => {
      this._drawButton(
        ctx, c, 26 + idx * (bw + 14), TRAY_Y + 18, bw, 40,
        pItem.btn,
        s.pairIndex === idx,
        () => {
          s.pairIndex = idx;
          s.combinePulse = 1;
          this._burst.fire(557, yMid, [EMERALD, AMBER_BRIGHT], 14);
          this._emitLearner('interval-ray');
        },
        idx === 2 ? EMERALD : TEAL
      );
    });
  }

  // -------------------------------------------------------------------------
  // 5. Unit Ruler: Illustrated brick wall (3.0 m) + wooden measuring sticks
  // -------------------------------------------------------------------------

  _drawUnitRuler(ctx, c) {
    const s = this._s;
    const wallCm = s.wallCm; // 300 cm = 3.0 m
    const stickCm = s.stickCm;
    const count = wallCm / stickCm;
    const countStr = Number.isInteger(count) ? String(count) : count.toFixed(2);

    this._drawLabChrome(
      ctx, c,
      s.scenarioTitle || 'Brick Classroom Wall (3.0 m) & Wooden Measuring Sticks',
      this._workbenchReadOnly
        ? 'A shorter measuring stick needs more copies to span the same 3.0 m wall.'
        : 'Slide Stick Length (30 cm to 100 cm) — watch Count x Unit always equal 300 cm (3.0 m)!'
    );

    // Illustrated Brick Wall (x=54..626, width=572 px represents 300 cm)
    const wx = 54, wy = 88, ww = 572, wh = 128;
    ctx.save();
    drawShadow(ctx, c, wx + ww / 2, wy + wh + 6, ww * 0.48, 6);

    rr(ctx, wx, wy, ww, wh, 8);
    ctx.fillStyle = '#e7d5c0'; // mortar
    ctx.fill();
    ctx.clip();

    const rows = 5;
    const cols = 10;
    const bh = wh / rows;
    const bw = ww / cols;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const bx = wx + col * bw + offset;
        const by = wy + r * bh;
        const shade = (r + col) % 3 === 0 ? darken(BRICK, 0.08) : (r + col) % 2 === 0 ? lighten(BRICK, 0.06) : BRICK;
        rr(ctx, bx + 2, by + 2, bw - 4, bh - 4, 3);
        ctx.fillStyle = shade;
        ctx.fill();
      }
    }
    ctx.restore();

    rr(ctx, wx, wy, ww, wh, 8);
    ctx.strokeStyle = darken(BRICK, 0.35);
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Brass wall-width badge
    pill(ctx, c, 'Classroom Wall = 3.0 m (300 cm)', wx + ww / 2, wy + wh / 2, {
      bg: alpha(c.bgSurface, 0.94),
      ink: c.label,
      size: 13.5,
    });

    // Wooden measuring sticks laid end-to-end below the wall
    const sy = 242;
    const stickPx = (stickCm / wallCm) * ww;
    const fullSticks = Math.floor(count);
    const remFrac = count - fullSticks;

    ctx.save();
    for (let i = 0; i < fullSticks; i++) {
      const sx = wx + i * stickPx;
      const alt = i % 2 === 0 ? WOOD : lighten(WOOD, 0.14);
      rr(ctx, sx + 1, sy, stickPx - 2, 34, 6);
      ctx.fillStyle = alt;
      ctx.fill();
      ctx.strokeStyle = darken(WOOD, 0.32);
      ctx.lineWidth = 2;
      ctx.stroke();

      // Ruler tick notches
      ctx.strokeStyle = alpha('#ffffff', 0.6);
      ctx.lineWidth = 1.2;
      for (let k = 1; k < 4; k++) {
        const tx = sx + (stickPx * k) / 4;
        ctx.beginPath();
        ctx.moveTo(tx, sy + 2);
        ctx.lineTo(tx, sy + 9);
        ctx.stroke();
      }

      if (stickPx >= 46) {
        ctx.font = font(c, 800, 11.5);
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`#${i + 1}`, sx + stickPx / 2, sy + 20);
      }
    }

    if (remFrac > 0.02) {
      const sx = wx + fullSticks * stickPx;
      const rw = remFrac * stickPx;
      rr(ctx, sx + 1, sy, Math.max(6, rw - 2), 34, 6);
      ctx.fillStyle = alpha(AMBER_BRIGHT, 0.78);
      ctx.fill();
      ctx.strokeStyle = darken(AMBER, 0.25);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();

    // Live Equation Readout Card
    rr(ctx, 54, 298, ww, 84, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.save();
    ctx.font = font(c, 800, 20, true);
    ctx.fillStyle = TEAL;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${countStr} sticks  ${TIMES}  ${stickCm} cm  =  300 cm  (3.0 m)`, W / 2, 328);

    ctx.font = font(c, 700, 12.2);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('Smaller unit -> Bigger number!   Larger unit -> Smaller number!   Physical length stays invariant.', W / 2, 360);
    ctx.restore();

    // Bottom tray
    const u = (stickCm - 30) / 70;
    this._drawSlider(ctx, c, 'stickCm', 28, TRAY_Y + 38, 420, u, 'Wooden Stick Length (30 cm to 100 cm)', `${stickCm} cm (${countStr} sticks)`, WOOD);
    this._drawButton(
      ctx, c, 472, TRAY_Y + 18, 180, 40,
      stickCm === 100 ? 'Using 1 m (100 cm)' : 'Try 1 m Stick (100 cm)',
      stickCm === 100,
      () => {
        s.stickCm = 100;
        this._burst.fire(W / 2, sy + 17, [TEAL_BRIGHT, AMBER_BRIGHT], 14);
        this._emitLearner('interval-ray');
      },
      TEAL
    );
  }

  // -------------------------------------------------------------------------
  // 6. Unit Convert: SI Area Converter (1 km^2 = 1,000,000 m^2) with 10x10 grid
  // -------------------------------------------------------------------------

  _drawUnitConvert(ctx, c) {
    const s = this._s;
    const L = s.sideKm;
    const areaKm2 = L * L;
    const sideM = L * 1000;
    const areaM2 = sideM * sideM;

    this._drawLabChrome(
      ctx, c,
      s.scenarioTitle || `SI Area Converter: ${areaKm2} km${SUP2} = ${areaM2.toLocaleString('en-US')} m${SUP2}`,
      this._workbenchReadOnly
        ? 'Both sides scale by 1000 m, so area scales by 1000 x 1000 = 1,000,000!'
        : 'Adjust side length or toggle the 10x10 tile zoom to see why area squares the linear factor!'
    );

    // Left Visual Square with 10x10 Grid Tile Zoom
    const sqX = 56, sqY = 104, sqS = 248;
    ctx.save();
    drawShadow(ctx, c, sqX + sqS / 2, sqY + sqS + 8, sqS * 0.48, 6);

    rr(ctx, sqX, sqY, sqS, sqS, 10);
    ctx.fillStyle = alpha(TEAL_BRIGHT, 0.2);
    ctx.fill();

    // 10x10 subdivision grid
    if (s.showGridZoom) {
      const cell = sqS / 10;
      ctx.strokeStyle = alpha(TEAL, 0.45);
      ctx.lineWidth = 1.2;
      for (let i = 1; i < 10; i++) {
        ctx.beginPath();
        ctx.moveTo(sqX + i * cell, sqY);
        ctx.lineTo(sqX + i * cell, sqY + sqS);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(sqX, sqY + i * cell);
        ctx.lineTo(sqX + sqS, sqY + i * cell);
        ctx.stroke();
      }
      // Highlight top-right corner tile (100m x 100m)
      rr(ctx, sqX + 9 * cell, sqY, cell, cell, 3);
      ctx.fillStyle = AMBER_BRIGHT;
      ctx.fill();
      ctx.strokeStyle = darken(AMBER, 0.25);
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    rr(ctx, sqX, sqY, sqS, sqS, 10);
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Side dimension labels
    ctx.font = font(c, 800, 13);
    ctx.fillStyle = TEAL;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${L} km  =  ${sideM.toLocaleString('en-US')} m`, sqX + sqS / 2, sqY - 10);

    ctx.save();
    ctx.translate(sqX - 14, sqY + sqS / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${L} km = ${sideM.toLocaleString('en-US')} m`, 0, 0);
    ctx.restore();

    pill(ctx, c, `${areaKm2} km${SUP2}`, sqX + sqS / 2, sqY + sqS / 2, {
      bg: TEAL,
      ink: '#ffffff',
      size: 16,
    });
    ctx.restore();

    // Right Conversion Breakdown Card
    const cx = 342, cy = 74, cw = W - cx - 20, ch = 316;
    ctx.save();
    rr(ctx, cx, cy, cw, ch, 14);
    ctx.fillStyle = alpha(c.bgSurface, 0.96);
    ctx.fill();
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.font = font(c, 800, 11);
    ctx.fillStyle = TEAL;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('WHY AREA SQUARES THE FACTOR', cx + 18, cy + 16);

    ctx.font = font(c, 800, 17, true);
    ctx.fillStyle = c.label;
    ctx.fillText(`1 km = 1,000 m  (Linear)`, cx + 18, cy + 36);

    // Step 1 box
    rr(ctx, cx + 16, cy + 72, cw - 32, 86, 10);
    ctx.fillStyle = alpha(TEAL_BRIGHT, 0.12);
    ctx.fill();
    ctx.strokeStyle = alpha(TEAL, 0.45);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = font(c, 800, 13.5);
    ctx.fillStyle = TEAL;
    ctx.fillText(`Area = (${L} km) ${TIMES} (${L} km) = ${areaKm2} km${SUP2}`, cx + 26, cy + 84);
    ctx.font = font(c, 800, 13);
    ctx.fillStyle = c.label;
    ctx.fillText(`= (${sideM.toLocaleString('en-US')} m) ${TIMES} (${sideM.toLocaleString('en-US')} m)`, cx + 26, cy + 108);
    ctx.font = font(c, 800, 15, true);
    ctx.fillStyle = EMERALD;
    ctx.fillText(`= ${areaM2.toLocaleString('en-US')} m${SUP2}`, cx + 26, cy + 132);

    // Step 2 box: 10x10 grid note
    rr(ctx, cx + 16, cy + 172, cw - 32, 64, 10);
    ctx.fillStyle = alpha(AMBER_BRIGHT, 0.14);
    ctx.fill();
    ctx.strokeStyle = alpha(AMBER, 0.5);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = font(c, 800, 12.2);
    ctx.fillStyle = AMBER;
    ctx.fillText('10 x 10 Tile Zoom Insight', cx + 26, cy + 182);
    ctx.font = font(c, 600, 11.4);
    ctx.fillStyle = c.label;
    ctx.fillText(`100 tiles per grid -> 1000 ${TIMES} 1000 = 10^6 m${SUP2}!`, cx + 26, cy + 206);

    // Trap warning
    rr(ctx, cx + 16, cy + 248, cw - 32, 52, 10);
    ctx.fillStyle = alpha(CORAL, 0.12);
    ctx.fill();
    ctx.strokeStyle = alpha(CORAL, 0.45);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.font = font(c, 800, 11.8);
    ctx.fillStyle = CORAL;
    ctx.fillText(`Trap: 1 km${SUP2} is NOT 1,000 m${SUP2}!`, cx + 26, cy + 260);
    ctx.font = font(c, 600, 11);
    ctx.fillStyle = c.labelMuted;
    ctx.fillText('Both length AND width multiply by 1,000.', cx + 26, cy + 278);
    ctx.restore();

    // Bottom tray
    const u = (L - 1) / 3;
    this._drawSlider(ctx, c, 'sideKm', 28, TRAY_Y + 38, 390, u, 'Square Side Length (1 km to 4 km)', `${L} km (${areaKm2} km${SUP2})`, TEAL);
    this._drawButton(
      ctx, c, 442, TRAY_Y + 18, 210, 40,
      s.showGridZoom ? '10x10 Tile Grid: ON' : 'Show 10x10 Tile Grid',
      s.showGridZoom,
      () => {
        s.showGridZoom = !s.showGridZoom;
        if (s.showGridZoom) this._burst.fire(sqX + sqS - 14, sqY + 14, [AMBER_BRIGHT, TEAL_BRIGHT], 12);
        this._emitLearner('interval-ray');
      },
      AMBER
    );
  }
}

export default NumberLineBench;
