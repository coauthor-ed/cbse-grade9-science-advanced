/**
 * MetalSheetUnitsScene - q-l02-p01, converting a rectangular metal sheet's measurements from CGS to MKS.
 * Given in CGS: length Lcm (cm), width Wcm (cm), mass mg (g).
 *   s1  area in MKS (m²): convert both sides to metres (divide each by 100) and multiply, or divide cm² by 10000.
 *       Traps: div100Area divides cm² by 100; div1000Area divides cm² by 1000.
 *   s2  mass in MKS (kg): divide grams by 1000 (kilo- = thousand).
 *       Traps: div100Mass divides by 100 (centi- factor); mul1000Mass multiplies by 1000 (inverted factor).
 *   s3  mass per square metre in MKS (kg/m²): divide mass in kg by area in m².
 *       Traps: areaDivMass divides area by mass; massTimesArea multiplies mass by area.
 * 3-zone responsive Quill layout:
 *   left hero board: MKS 1 m x 1 m inspection grid with beveled metal sheet + CGS-to-MKS mass balance tray
 *   right working card: rimmed notebook card with 3D numbered step badges ("really" row outlined dashed)
 *   bottom comparison strip: setup summary tiles (no answer leaks) -> active MKS verification meter with
 *       strictly clipped hatched --sim-bad overflow and dashed true/orig comparison track.
 */
import { SimScene } from 'simulations/base/kit/SimScene.js';
import {
  drawBackdrop, pill, chipSize, rr, font, alpha, inkOn,
  darken, lighten, mix, outBack, drawBadge, clamp01,
} from 'simulations/base/kit/SimLook.js';
import { reducedMotion } from 'simulations/base/kit/SimAnim.js';
import { stateKey, emitState } from 'simulations/base/SceneWorlds.js';

const TIMES = ' ' + String.fromCharCode(215) + ' ';
const DIV = ' ' + String.fromCharCode(247) + ' ';
const SQ = String.fromCharCode(178);
const M2 = 'm' + SQ;
const CM2 = 'cm' + SQ;
const KGM2 = 'kg/m' + SQ;
const STEPS = ['start', 's1', 's2', 's3', 'end'];
const RIGHT = { s1: 'convertThenMul', s2: 'div1000Mass', s3: 'massDivArea', end: 'massDivArea' };

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const r9 = (x) => (typeof x === 'number' ? Math.round(x * 1e9) / 1e9 : x);
const fmt = (x) => {
  if (x == null) return '?';
  const r = Math.round(Number(x) * 1e4) / 1e4;
  return String(Object.is(r, -0) ? 0 : r);
};
const fmtBig = (x) => {
  if (x == null) return '?';
  const n = Number(x);
  if (Math.abs(n) >= 1e6) return fmt(n / 1e6) + 'M';
  if (Math.abs(n) >= 1e4) return fmt(n / 1e3) + 'k';
  return fmt(n);
};
const easeOut = (x) => 1 - Math.pow(1 - x, 3);

export class MetalSheetUnitsScene extends SimScene {
  static CONTINUOUS = false;
  static SETTING = 'lab';
  static BEAT_STEP_MAP = [[{ idx: 0, dwellMs: null }]];
  static DRAGGABLE = false;
  static NOTE_STAGE = -1;
  static CONTROLS = [];
  static ARIA_LABEL = 'An MKS laboratory inspection bench on graph paper. The upper area displays a one-metre square grid holding a rectangular metal sheet with riveted corners and edge length labels. Below it sits a mass conversion tray comparing a CGS gram crate with stacked MKS kilogram weights. On the right, a working card lists the chosen conversion method step by step. When a method differs from the truth, a hatched overflow region and dashed outline marked really show the true measurement beside it. A meter bar at the bottom compares the claimed result against the true MKS value, and a what-if choice redraws the bench in the what-if colour with the original sheet shown as a dashed outline.';

  static METHODS = {
    div100Area: { step: 's1' },
    div1000Area: { step: 's1' },
    convertThenMul: { step: 's1' },
    div1000Mass: { step: 's2' },
    div100Mass: { step: 's2' },
    mul1000Mass: { step: 's2' },
    areaDivMass: { step: 's3' },
    massDivArea: { step: 's3' },
    massTimesArea: { step: 's3' },
  };

  static PARAMS = { Lcm: 250, Wcm: 80, mg: 8000, cmPerM: 100, gPerKg: 1000 };

  static UNITS = {
    Lm: 'm',
    Wm: 'm',
    areaCm2: CM2,
    cm2PerM2: CM2,
    area: M2,
    mass: 'kg',
    density: KGM2,
  };

  static LABELS = {
    Lm: 'length in MKS',
    Wm: 'width in MKS',
    areaCm2: 'area in CGS',
    cm2PerM2: 'cm² per m²',
    area: 'area in MKS',
    mass: 'mass in MKS',
    density: 'mass per square metre',
  };

  /**
   * Pure. No method: true MKS length, width, area, mass, and areal density.
   * method: what that method claims. from: { area, mass } supports ECF in final answer form.
   */
  static outcome(params = {}) {
    const p = { ...MetalSheetUnitsScene.PARAMS, ...(params || {}) };
    const method = typeof p.method === 'string' ? p.method : null;
    const from = isObj(p.from) ? p.from : {};
    const n = (k) => {
      const v = Number(p[k]);
      if (!Number.isFinite(v)) throw new Error('metal sheet outcome: param ' + k + ' is not a number');
      return v;
    };
    const Lcm = n('Lcm');
    const Wcm = n('Wcm');
    const mg = n('mg');
    const cmPerM = n('cmPerM');
    const gPerKg = n('gPerKg');
    if (!(Lcm > 0) || !(Wcm > 0) || !(mg > 0) || !(cmPerM > 0) || !(gPerKg > 0)) {
      throw new Error('metal sheet outcome: all dimensions and mass must be positive');
    }
    if (method && !MetalSheetUnitsScene.METHODS[method]) {
      throw new Error('metal sheet outcome: unknown method ' + method);
    }
    const fin = (k) => (
      from[k] !== null && from[k] !== '' && from[k] !== undefined && Number.isFinite(Number(from[k]))
        ? Number(from[k])
        : null
    );

    const t = {};
    t.Lm = Lcm / cmPerM;
    t.Wm = Wcm / cmPerM;
    t.areaCm2 = Lcm * Wcm;
    t.cm2PerM2 = cmPerM * cmPerM;
    t.area = t.Lm * t.Wm;

    const fa = fin('area');
    if (fa != null && fa > 0) t.area = fa;

    t.mass = mg / gPerKg;
    const fm = fin('mass');
    if (fm != null && fm > 0) t.mass = fm;

    t.density = t.mass / t.area;

    const c = { ...t };
    if (method === 'div100Area') {
      c.area = t.areaCm2 / cmPerM;
    } else if (method === 'div1000Area') {
      c.area = t.areaCm2 / gPerKg;
    } else if (method === 'div100Mass') {
      c.mass = mg / cmPerM;
    } else if (method === 'mul1000Mass') {
      c.mass = mg * gPerKg;
    } else if (method === 'areaDivMass') {
      c.density = t.area / t.mass;
    } else if (method === 'massTimesArea') {
      c.density = t.mass * t.area;
    }

    const out = {};
    for (const key of Object.keys(c)) out[key] = r9(c[key]);
    return out;
  }

  constructor(container, config) {
    super(container, config);
    this._msView = buildView(null);
    this._msT = this._msView.dur;
    this._msKey = null;
    this._msSent = true;
    this._msLay = null;
  }

  applyState(state) {
    const v = buildView(state);
    this._msView = v;
    const play = !!state?.play && !reducedMotion() && v.dur > 0;
    this._msT = play ? 0 : v.dur;
    this._msKey = stateKey(state || {});
    this._msSent = false;
    if (!play) this._msSettle();
    this.animateFor?.(play ? v.dur * 1000 + 600 : 400);
  }

  busy() { return !!this._msView && this._msT < this._msView.dur; }

  heroPoint() {
    const l = this._msLay;
    if (l && l.heroX != null && l.heroY != null) return { x: l.heroX, y: l.heroY };
    return { x: 210, y: 200 };
  }

  update(d) {
    if (!this._msView || this._msT >= this._msView.dur) return;
    this._msT = Math.min(this._msView.dur, this._msT + d);
    if (this._msT >= this._msView.dur) this._msSettle();
  }

  _msSettle() {
    if (this._msSent || this._msKey == null) return;
    this._msSent = true;
    emitState(this, this._msKey);
  }

  _msLayout(v) {
    const shownW = this._canvas?.clientWidth || 680;
    const narrow = !!this.portrait || shownW < 460;
    const need = Math.ceil((13.0 * 680) / Math.max(200, shownW));
    const hasCol = pillsFor(v).length > 0;
    if (narrow) {
      const px = Math.min(24, Math.max(22, need));
      return {
        narrow, px, hasCol,
        board: { x: 12, y: 12, w: hasCol ? 358 : 656, h: 386 },
        col: { x: 380, y: 12, w: 288, h: 386 },
        strip: { x: 12, y: 408, w: 656, h: 98 },
      };
    }
    const px = Math.min(19, Math.max(15, need));
    return {
      narrow, px, hasCol,
      board: { x: 16, y: 14, w: hasCol ? 406 : 648, h: 384 },
      col: { x: 432, y: 14, w: 232, h: 384 },
      strip: { x: 16, y: 410, w: 648, h: 96 },
    };
  }

  draw(ctx, c) {
    const v = this._msView;
    const u = v.dur > 0 ? Math.min(1, this._msT / v.dur) : 1;
    const Ly = this._msLayout(v);
    this._msLay = Ly;
    drawBackdrop(ctx, c, 'dots');
    this._msBoard(ctx, c, v, Ly, u);
    this._msColumn(ctx, c, v, Ly, u);
    this._msStrip(ctx, c, v, Ly, u);
  }

  /** Hero board: MKS 1 m x 1 m sheet grid + CGS-to-MKS mass balance tray. */
  _msBoard(ctx, c, v, Ly, u) {
    const { P, truth: t, claim: cl, draw: dr, solved } = v;
    const B = Ly.board;
    const size = Ly.px;
    const playing = v.dur > 0 && u < 1;
    const popAt = (at) => (playing ? outBack(clamp01((u - at) / 0.25)) : 1);
    const chg = v.changed || {};
    const gh = v.ghost;
    const areaChg = !!(gh && Math.abs(t.area - gh.t.area) > 1e-6);
    const massChg = !!(gh && Math.abs(t.mass - gh.t.mass) > 1e-6);
    const densChg = !!(gh && Math.abs(t.density - gh.t.density) > 1e-6);

    sheet(ctx, c, B.x, B.y, B.w, B.h, 16, c.bgSurface);

    // Top legend bar: NEVER leak answers on setup (step === 'start' or method == null with solved === 0).
    const showAreaVal = solved >= 1 && !(v.method && v.mstep === 's1');
    const showMassVal = solved >= 2 && !(v.method && v.mstep !== 's3');
    const areaLabel = showAreaVal ? 'A = ' + fmt(t.area) + ' ' + M2 : 'CGS \u2192 MKS';
    const massLabel = showMassVal ? 'm = ' + fmt(t.mass) + ' kg' : '1 m = 100 cm';
    const ch = chipSize(ctx, c, 'Xy', size).h;

    const legItems = [
      { text: areaLabel, col: (showAreaVal && areaChg) ? c.s5ink : c.s1 },
      { text: massLabel, col: (showMassVal && massChg) ? c.s5ink : c.s2 },
    ];
    if (gh) legItems.push({ text: 'orig (dashed)', col: c.labelMuted, outline: true });

    let hx = B.x + 12, hy = B.y + 10 + ch / 2;
    const legRows = [];
    for (const it of legItems) {
      const w = chipSize(ctx, c, it.text, size).w;
      if (hx > B.x + 12 && hx + w > B.x + B.w - 12) { hx = B.x + 12; hy += ch + 6; }
      legRows.push({ ...it, x: hx, y: hy });
      hx += w + 8;
    }
    for (const it of legRows) {
      if (it.outline) outlineChip(ctx, c, it.text, it.x, it.y, size, it.col);
      else pill(ctx, c, it.text, it.x, it.y, { bg: it.col, size, align: 'left' });
    }

    // Graph-paper bench mat underneath the legend
    const matX = B.x + 10, matW = B.w - 20;
    const matY = hy + ch / 2 + 8;
    const matH = B.y + B.h - 10 - matY;

    ctx.save();
    rr(ctx, matX, matY, matW, matH, 12);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.65);
    ctx.stroke();
    ctx.restore();

    // Split mat vertically: upper MKS grid + metal sheet (~62%), lower mass conversion tray (~38%)
    const pad = 8;
    const gap = 8;
    const innerW = matW - pad * 2;
    const innerH = matH - pad * 2 - gap;
    const gridZoneH = Math.round(innerH * 0.63);
    const massZoneH = innerH - gridZoneH;
    const gx0 = matX + pad;
    const gy0 = matY + pad;
    const mx0 = matX + pad;
    const my0 = gy0 + gridZoneH + gap;

    const gHero = this._drawSheetGrid(ctx, c, {
      x: gx0, y: gy0, w: innerW, h: gridZoneH,
      size, narrow: Ly.narrow,
      P, t, cl, dr, v, gh, chg,
      areaChg, densChg, popAt, u, playing,
    });

    const mHero = this._drawMassTray(ctx, c, {
      x: mx0, y: my0, w: innerW, h: massZoneH,
      size, narrow: Ly.narrow,
      P, t, cl, dr, v, gh, chg,
      massChg, popAt, u, playing,
    });

    if (v.mstep === 's2' || (!v.method && v.shown === 's2')) {
      Ly.heroX = mHero.x;
      Ly.heroY = mHero.y;
    } else {
      Ly.heroX = gHero.x;
      Ly.heroY = gHero.y;
    }
  }

  /** Upper hero zone: 1 m x 1 m MKS grid with tactile metal sheet, overflow trap hatches, and unit-square weights. */
  _drawSheetGrid(ctx, c, o) {
    const { x, y, w, h, size, narrow, P, t, cl, dr, v, gh, chg, areaChg, densChg, popAt } = o;
    const isS1Trap = dr === 'div100Area' || dr === 'div1000Area';
    const isS3 = dr === 'massDivArea' || dr === 'areaDivMass' || dr === 'massTimesArea' || (!v.method && v.solved >= 3);
    const isSetup = !v.method && v.solved === 0;
    const showMksDims = !isSetup;

    // Recessed grid card
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isS1Trap ? c.bad : (v.mstep === 's1' || isS3 ? darken(c.s1, 0.1) : alpha(c.stroke, 0.75));
    ctx.stroke();

    // Dynamic margins so axis tick labels and callout pills never collide
    const tickSize = Math.max(12, size - 4);
    ctx.save();
    ctx.font = font(c, 700, tickSize);
    const leftTickW = Math.ceil(ctx.measureText('1 m').width);
    ctx.restore();

    const padL = leftTickW + 14;
    const padR = 14;
    const padT = Math.max(26, tickSize + 14);
    const padB = Math.max(24, tickSize + 10);
    const plotX = x + padL;
    const plotY = y + padT;
    const plotW = Math.max(80, w - padL - padR);
    const plotH = Math.max(54, h - padT - padB);

    const maxLm = Math.max(t.Lm, gh ? gh.t.Lm : 0, 3.2);
    const maxWm = Math.max(t.Wm, gh ? gh.t.Wm : 0, 1.2);
    const cols = Math.max(4, Math.ceil(maxLm + 0.3));
    const rows = Math.max(2, Math.ceil(maxWm + 0.3));

    const cell = Math.min(plotW / cols, plotH / rows);
    const gridW = cell * cols;
    const gridH = cell * rows;
    const ox = plotX + Math.floor((plotW - gridW) / 2);
    const oy = plotY + Math.floor((plotH - gridH) / 2);

    // Draw minor 20 cm sub-grid (5x5 subdivisions per 1 m square) and major 1 m x 1 m grid
    ctx.save();
    ctx.fillStyle = c.raised;
    ctx.fillRect(ox, oy, gridW, gridH);
    ctx.strokeStyle = alpha(c.stroke, 0.14);
    ctx.lineWidth = 2;
    ctx.beginPath();
    const sub = cell / 5;
    for (let i = 1; i < cols * 5; i++) {
      const gx = ox + i * sub;
      ctx.moveTo(gx, oy); ctx.lineTo(gx, oy + gridH);
    }
    for (let j = 1; j < rows * 5; j++) {
      const gy = oy + j * sub;
      ctx.moveTo(ox, gy); ctx.lineTo(ox + gridW, gy);
    }
    ctx.stroke();

    ctx.strokeStyle = alpha(c.stroke, 0.55);
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= cols; i++) {
      const gx = ox + i * cell;
      ctx.moveTo(gx, oy); ctx.lineTo(gx, oy + gridH);
    }
    for (let j = 0; j <= rows; j++) {
      const gy = oy + j * cell;
      ctx.moveTo(ox, gy); ctx.lineTo(ox + gridW, gy);
    }
    ctx.stroke();
    ctx.restore();

    // Axis ticks (cleanly outside the grid)
    ctx.save();
    ctx.font = font(c, 700, tickSize);
    ctx.fillStyle = c.labelMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i <= cols; i++) {
      const gx = ox + i * cell;
      const lbl = i === 0 ? '0' : (i === cols ? i + ' m' : String(i));
      ctx.fillText(lbl, gx, oy + gridH + 4);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let j = 0; j <= rows; j++) {
      const gy = oy + j * cell;
      const lbl = j === 0 ? '0' : j + ' m';
      ctx.fillText(lbl, ox - 5, gy);
    }
    ctx.restore();

    // Metal sheet pixel rectangle on the MKS grid
    const sw = t.Lm * cell;
    const sh = t.Wm * cell;
    const popS = popAt(0.18);
    const ghostS = v.wrong ? popAt(0.55) : 1;
    const sheetCol = (gh && (chg.Lcm || chg.Wcm || areaChg)) ? c.s5ink : c.s1;

    // Step 1 traps: claimed area bursts far beyond the true plate -> strictly clipped hatched --sim-bad overflow!
    if (isS1Trap) {
      const ovW = Math.min(gridW, sw + (gridW - sw) * 0.92);
      const ovH = Math.min(gridH, sh + (gridH - sh) * 0.92);
      ctx.save();
      rr(ctx, ox, oy, ovW, ovH, 6);
      ctx.fillStyle = alpha(c.bad, 0.22);
      ctx.fill();
      hatch(ctx, alpha(c.bad, 0.65), ox, oy, ovW, ovH, 9);
      rr(ctx, ox, oy, ovW, ovH, 6);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.bad;
      ctx.stroke();
      ctx.restore();

      // True metal sheet drawn as dashed --sim-label outline inside the overflow
      ctx.save();
      ctx.globalAlpha *= ghostS;
      rr(ctx, ox, oy, sw, sh, 5);
      ctx.fillStyle = alpha(c.bgSurface, 0.88);
      ctx.fill();
      ctx.setLineDash([7, 4]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.label;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else {
      // Tactile beveled metal sheet (with 3D cushion lip + corner rivets)
      ctx.save();
      const cx0 = ox + sw / 2, cy0 = oy + sh / 2;
      if (v.mstep === 's1' && popS !== 1) {
        ctx.translate(cx0, cy0);
        ctx.scale(popS, popS);
        ctx.translate(-cx0, -cy0);
      }
      rr(ctx, ox, oy + 3, sw, sh, 6);
      ctx.fillStyle = darken(sheetCol, 0.35);
      ctx.fill();
      rr(ctx, ox, oy, sw, sh, 6);
      ctx.fillStyle = mix(c.bgSurface, sheetCol, 0.32);
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = darken(sheetCol, 0.25);
      ctx.stroke();

      // Internal 1 m grid cuts on the metal sheet so students see m² squares
      ctx.strokeStyle = alpha(darken(sheetCol, 0.3), 0.45);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let gx = ox + cell; gx < ox + sw - 2; gx += cell) {
        ctx.moveTo(gx, oy + 2); ctx.lineTo(gx, oy + sh - 2);
      }
      for (let gy = oy + cell; gy < oy + sh - 2; gy += cell) {
        ctx.moveTo(ox + 2, gy); ctx.lineTo(ox + sw - 2, gy);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Corner rivets
      const rv = 4.5;
      const rivets = [
        [ox + rv + 2, oy + rv + 2],
        [ox + sw - rv - 2, oy + rv + 2],
        [ox + rv + 2, oy + sh - rv - 2],
        [ox + sw - rv - 2, oy + sh - rv - 2],
      ];
      ctx.fillStyle = darken(sheetCol, 0.35);
      for (const [rx, ry] of rivets) {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Step 3 trap visual overlay on the sheet
      if (dr === 'massTimesArea') {
        ctx.save();
        rr(ctx, ox, oy, sw, sh, 6);
        hatch(ctx, alpha(c.bad, 0.6), ox, oy, sw, sh, 8);
        rr(ctx, ox, oy, sw, sh, 6);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = c.bad;
        ctx.stroke();
        ctx.restore();
      } else if (dr === 'areaDivMass') {
        const tinyW = Math.max(14, sw * 0.16);
        ctx.save();
        rr(ctx, ox + tinyW, oy, sw - tinyW, sh, 4);
        hatch(ctx, alpha(c.bad, 0.5), ox + tinyW, oy, sw - tinyW, sh, 9);
        rr(ctx, ox, oy, sw, sh, 6);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = c.bad;
        ctx.stroke();
        ctx.restore();
      }
    }

    // What-If original sheet dashed ghost outline on the exact same MKS grid
    if (gh && (chg.Lcm || chg.Wcm)) {
      const gw = gh.t.Lm * cell;
      const ghPx = gh.t.Wm * cell;
      ctx.save();
      rr(ctx, ox, oy, gw, ghPx, 5);
      ctx.setLineDash([7, 4]);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = c.label;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Top dimension callout pill (drawn LAST with solid backing so it never collides with ticks)
    const dimSz = Math.max(12, size - 3);
    const dimText = showMksDims
      ? fmt(t.Lm) + ' m' + TIMES + fmt(t.Wm) + ' m'
      : fmt(P.Lcm) + ' cm' + TIMES + fmt(P.Wcm) + ' cm';
    const dimBg = (gh && (chg.Lcm || chg.Wcm)) ? c.s5ink : alpha(c.bgSurface, 0.94);
    const dimPillX = Math.min(x + w - 8, ox + sw / 2);
    solidTag(ctx, c, dimText, Math.max(x + 8, dimPillX), y + Math.round(padT * 0.52), dimSz, {
      bg: dimBg,
      border: (gh && (chg.Lcm || chg.Wcm)) ? darken(c.s5ink, 0.3) : c.stroke,
      ink: (gh && (chg.Lcm || chg.Wcm)) ? inkOn(c, c.s5ink) : c.label,
      center: true,
      maxX: x + w - 6,
      minX: x + 6,
    });

    // Active result callout pill on the sheet (drawn LAST, highest z-order)
    const tagCX = ox + Math.min(gridW - 44, Math.max(54, sw / 2));
    const tagCY = oy + sh / 2;
    if (isS1Trap) {
      const claimTxt = fmtBig(cl.area) + ' ' + M2;
      const realTxt = 'really ' + fmt(t.area) + ' ' + M2;
      const maxStackSz = Math.max(12, Math.floor((gridH - 28) / 2));
      const claimSz = Math.min(size - 2, maxStackSz);
      const realSz = Math.min(dimSz, maxStackSz);
      const m1 = measureTag(ctx, c, claimTxt, claimSz);
      const m2 = measureTag(ctx, c, realTxt, realSz);
      const availW = gridW - 12;
      if (!narrow && m1.w + m2.w + 10 <= availW) {
        // Side-by-side: dashed true pill inside/left, claimed bad pill to its right with >= 10px gap
        const realCX = ox + 6 + m2.w / 2;
        const claimCX = ox + gridW - 6 - m1.w / 2;
        const midY = oy + gridH * 0.5;
        solidTag(ctx, c, claimTxt, claimCX, midY - 2, claimSz, {
          bg: c.bad, border: darken(c.bad, 0.35), ink: inkOn(c, c.bad), center: true, tilt: -0.05,
          minX: ox + 4, maxX: ox + gridW - 4,
        });
        solidTag(ctx, c, realTxt, realCX, midY + 2, realSz, {
          bg: alpha(c.bgSurface, 0.96), border: c.label, ink: c.label, center: true, dashed: true,
          minX: ox + 4, maxX: ox + gridW - 4,
        });
      } else {
        // Stacked vertically with guaranteed >= 8px gap between claimedBot and reallyTop
        const gapY = 8;
        const totH = m1.h + gapY + m2.h;
        const topY = oy + Math.max(4, (gridH - totH) / 2);
        const cy1 = topY + m1.h / 2;
        const cy2 = topY + m1.h + gapY + m2.h / 2;
        const cx = ox + gridW / 2;
        solidTag(ctx, c, claimTxt, cx, cy1, claimSz, {
          bg: c.bad, border: darken(c.bad, 0.35), ink: inkOn(c, c.bad), center: true, tilt: -0.04,
          minX: ox + 4, maxX: ox + gridW - 4,
        });
        solidTag(ctx, c, realTxt, cx, cy2, realSz, {
          bg: alpha(c.bgSurface, 0.96), border: c.label, ink: c.label, center: true, dashed: true,
          minX: ox + 4, maxX: ox + gridW - 4,
        });
      }
    } else if (dr === 'convertThenMul' || (!v.method && v.solved === 1)) {
      solidTag(ctx, c, fmt(t.area) + ' ' + M2, tagCX, tagCY, size - 1, {
        bg: areaChg ? c.s5ink : c.s3,
        border: darken(areaChg ? c.s5ink : c.s3, 0.35),
        ink: inkOn(c, areaChg ? c.s5ink : c.s3),
        center: true, minX: ox + 4, maxX: ox + gridW - 4,
      });
    } else if (isS3) {
      const isBadS3 = dr === 'areaDivMass' || dr === 'massTimesArea';
      const valTxt = fmt(isBadS3 ? cl.density : t.density) + ' ' + KGM2;
      const badgeBg = isBadS3 ? c.bad : (densChg ? c.s5ink : c.s3);
      if (isBadS3) {
        const realTxt = 'really ' + fmt(t.density) + ' ' + KGM2;
        const maxStackSz = Math.max(12, Math.floor((gridH - 28) / 2));
        const claimSz = Math.min(size - 2, maxStackSz);
        const realSz = Math.min(dimSz, maxStackSz);
        const m1 = measureTag(ctx, c, valTxt, claimSz);
        const m2 = measureTag(ctx, c, realTxt, realSz);
        const gapY = 8;
        const totH = m1.h + gapY + m2.h;
        const topY = oy + Math.max(4, (gridH - totH) / 2);
        const cx = ox + gridW / 2;
        solidTag(ctx, c, valTxt, cx, topY + m1.h / 2, claimSz, {
          bg: badgeBg, border: darken(badgeBg, 0.35), ink: inkOn(c, badgeBg),
          center: true, tilt: -0.04, minX: ox + 4, maxX: ox + gridW - 4,
        });
        solidTag(ctx, c, realTxt, cx, topY + m1.h + gapY + m2.h / 2, realSz, {
          bg: alpha(c.bgSurface, 0.96), border: c.label, ink: c.label, center: true, dashed: true,
          minX: ox + 4, maxX: ox + gridW - 4,
        });
      } else {
        solidTag(ctx, c, valTxt, tagCX, tagCY, size - 1, {
          bg: badgeBg, border: darken(badgeBg, 0.35), ink: inkOn(c, badgeBg),
          center: true, minX: ox + 4, maxX: ox + gridW - 4,
        });
      }
    } else if (isSetup && !narrow) {
      solidTag(ctx, c, 'metal sheet', tagCX, tagCY, dimSz, {
        bg: alpha(c.bgSurface, 0.92), border: c.stroke, ink: c.labelMuted, center: true,
        minX: ox + 4, maxX: ox + gridW - 4,
      });
    }

    return { x: tagCX, y: tagCY };
  }

  /** Lower hero zone: tactile CGS gram crate -> MKS brass kilogram weight tray. */
  _drawMassTray(ctx, c, o) {
    const { x, y, w, h, size, P, t, cl, dr, v, gh, chg, massChg, popAt } = o;
    const isS2Trap = dr === 'div100Mass' || dr === 'mul1000Mass';
    const isS2Active = v.mstep === 's2' || (!v.method && v.shown === 's2');
    const showMass = v.solved >= 2 || isS2Active;
    const popS = popAt(0.24);
    const smallSz = Math.max(12, size - 2);

    rr(ctx, x, y + 3, w, h - 3, 10);
    ctx.fillStyle = mix(c.bgSurface, isS2Trap ? c.bad : c.stroke, 0.4);
    ctx.fill();
    rr(ctx, x, y, w, h - 2, 10);
    ctx.fillStyle = isS2Active ? mix(c.bgSurface, isS2Trap ? c.bad : c.s2, 0.08) : c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isS2Trap ? c.bad : (isS2Active ? darken(c.s2, 0.15) : alpha(c.stroke, 0.8));
    ctx.stroke();

    // Left: CGS mass crate
    const crateW = Math.min(118, Math.floor(w * 0.34));
    const crateH = Math.min(h - 18, 52);
    const cx0 = x + 10;
    const cy0 = y + Math.floor((h - crateH) / 2);
    const crateBg = (gh && chg.mg) ? c.s5ink : c.s2;

    rr(ctx, cx0, cy0 + 3, crateW, crateH, 8);
    ctx.fillStyle = darken(crateBg, 0.35);
    ctx.fill();
    rr(ctx, cx0, cy0, crateW, crateH, 8);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(crateBg, 0.25);
    ctx.stroke();

    ctx.font = font(c, 800, smallSz, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fmt(P.mg) + ' g', cx0 + crateW / 2, cy0 + crateH * 0.38);
    ctx.font = font(c, 700, Math.max(11, smallSz - 3));
    ctx.fillStyle = c.label;
    ctx.fillText('CGS mass', cx0 + crateW / 2, cy0 + crateH * 0.75);

    // Center conversion arrow
    const arrowX1 = cx0 + crateW + 8;
    const arrowX2 = arrowX1 + Math.min(28, Math.max(16, w * 0.08));
    const midY = y + h / 2;
    ctx.save();
    ctx.strokeStyle = isS2Trap ? c.bad : c.labelMuted;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(arrowX1, midY);
    ctx.lineTo(arrowX2, midY);
    ctx.lineTo(arrowX2 - 6, midY - 5);
    ctx.moveTo(arrowX2, midY);
    ctx.lineTo(arrowX2 - 6, midY + 5);
    ctx.stroke();
    ctx.restore();

    // Right: MKS kilogram weights shelf + value tag
    const rx0 = arrowX2 + 10;
    const rw = Math.max(80, x + w - 10 - rx0);
    const shelfY = y + h - 12;

    // Shelf ledge
    rr(ctx, rx0, shelfY, rw, 4, 2);
    ctx.fillStyle = mix(c.bgSurface, c.stroke, 0.65);
    ctx.fill();

    if (!showMass) {
      // Setup / Step 1: mystery dashed tag (ZERO answer leaks)
      solidTag(ctx, c, '? kg (MKS)', rx0 + rw / 2, midY - 2, smallSz, {
        bg: c.bgSurface, border: c.stroke, ink: c.labelMuted, center: true, dashed: true,
        minX: rx0, maxX: rx0 + rw,
      });
      return { x: rx0 + rw / 2, y: midY };
    }

    if (isS2Trap) {
      // Hatched --sim-bad overload block + non-overlapping claimed & "really X kg" tags
      const ovH = Math.max(44, h - 18);
      const ovY = shelfY - ovH;
      ctx.save();
      rr(ctx, rx0 + 2, ovY, rw - 4, ovH, 7);
      ctx.fillStyle = alpha(c.bad, 0.22);
      ctx.fill();
      hatch(ctx, alpha(c.bad, 0.65), rx0 + 2, ovY, rw - 4, ovH, 8);
      rr(ctx, rx0 + 2, ovY, rw - 4, ovH, 7);
      ctx.lineWidth = 2;
      ctx.strokeStyle = c.bad;
      ctx.stroke();
      ctx.restore();

      const claimTxt = fmtBig(cl.mass) + ' kg';
      const realTxt = 'really ' + fmt(t.mass) + ' kg';
      const cSz = Math.max(12, smallSz - 1);
      const rSz = Math.max(11, smallSz - 2);
      const m1 = measureTag(ctx, c, claimTxt, cSz);
      const m2 = measureTag(ctx, c, realTxt, rSz);
      if (m1.w + m2.w + 8 <= rw - 8) {
        // Side-by-side with >= 8px horizontal clearance
        const pairW = m1.w + 8 + m2.w;
        const startX = rx0 + (rw - pairW) / 2;
        const cy = ovY + ovH / 2;
        solidTag(ctx, c, claimTxt, startX + m1.w / 2, cy, cSz, {
          bg: c.bad, border: darken(c.bad, 0.35), ink: inkOn(c, c.bad), center: true, tilt: -0.04,
          minX: rx0 + 2, maxX: rx0 + rw - 2,
        });
        solidTag(ctx, c, realTxt, startX + m1.w + 8 + m2.w / 2, cy, rSz, {
          bg: alpha(c.bgSurface, 0.96), border: c.label, ink: c.label, center: true, dashed: true,
          minX: rx0 + 2, maxX: rx0 + rw - 2,
        });
      } else {
        // Stacked vertically with guaranteed >= 6px gap between claimedBot and reallyTop
        const gapY = 6;
        const maxSz = Math.max(11, Math.floor((ovH - gapY - 20) / 2));
        const s1 = Math.min(cSz, maxSz);
        const s2 = Math.min(rSz, maxSz);
        const sm1 = measureTag(ctx, c, claimTxt, s1);
        const sm2 = measureTag(ctx, c, realTxt, s2);
        const totH = sm1.h + gapY + sm2.h;
        const topY = ovY + Math.max(2, (ovH - totH) / 2);
        const cx = rx0 + rw / 2;
        solidTag(ctx, c, claimTxt, cx, topY + sm1.h / 2, s1, {
          bg: c.bad, border: darken(c.bad, 0.35), ink: inkOn(c, c.bad), center: true, tilt: -0.04,
          minX: rx0 + 2, maxX: rx0 + rw - 2,
        });
        solidTag(ctx, c, realTxt, cx, topY + sm1.h + gapY + sm2.h / 2, s2, {
          bg: alpha(c.bgSurface, 0.96), border: c.label, ink: c.label, center: true, dashed: true,
          minX: rx0 + 2, maxX: rx0 + rw - 2,
        });
      }
      return { x: rx0 + rw / 2, y: midY };
    }

    // Valid MKS mass: chunky brass 1 kg weight tokens standing on the shelf + clean answer tag
    const nWeights = Math.min(10, Math.max(1, Math.round(t.mass)));
    const wtCol = massChg ? c.s5ink : c.s2;
    const tagTxt = fmt(t.mass) + ' kg';
    const tagW = chipSize(ctx, c, tagTxt, smallSz).w + 4;
    const wtAreaW = Math.max(24, rw - tagW - 10);
    const wtGap = 3;
    const wtW = Math.min(18, Math.max(8, Math.floor((wtAreaW - (nWeights - 1) * wtGap) / nWeights)));
    const wtH = Math.min(34, h - 24);

    for (let i = 0; i < nWeights; i++) {
      const wx = rx0 + 2 + i * (wtW + wtGap);
      const wy = shelfY - wtH;
      ctx.save();
      if (isS2Active && popS !== 1) {
        ctx.translate(wx + wtW / 2, shelfY);
        ctx.scale(1, Math.max(0.1, popS));
        ctx.translate(-(wx + wtW / 2), -shelfY);
      }
      rr(ctx, wx, wy, wtW, wtH, 4);
      ctx.fillStyle = wtCol;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = darken(wtCol, 0.35);
      ctx.stroke();
      // Weight handle knob
      rr(ctx, wx + wtW * 0.25, wy - 4, wtW * 0.5, 4, 2);
      ctx.fillStyle = darken(wtCol, 0.25);
      ctx.fill();
      ctx.restore();
    }

    const ansBg = massChg ? c.s5ink : c.s3;
    solidTag(ctx, c, tagTxt, rx0 + rw - tagW / 2, midY - 2, smallSz, {
      bg: ansBg, border: darken(ansBg, 0.35), ink: inkOn(c, ansBg), center: true,
      minX: rx0, maxX: rx0 + rw,
    });
    return { x: rx0 + rw / 2, y: midY };
  }

  /** Working card (right column): rimmed notebook card with 3D numbered step badges. */
  _msColumn(ctx, c, v, Ly, u) {
    let items = pillsFor(v);
    if (!items.length) return;
    const { x, y: cy0, w: cw, h: chh } = Ly.col;
    const size = Ly.px, lineH = size + 5, gap = 8;
    const tabH = size + 16;
    const accent = v.cmp && !v.cmp.method ? c.s5ink : (v.wrong ? c.bad : c.s3);
    sheet(ctx, c, x, cy0, cw, chh, 16, c.bgSurface);

    ctx.save();
    rr(ctx, x, cy0, cw, tabH, 16);
    ctx.clip();
    ctx.fillStyle = mix(c.bgSurface, accent, 0.22);
    ctx.fillRect(x, cy0, cw, tabH);
    ctx.fillStyle = accent;
    ctx.fillRect(x, cy0 + tabH - 4, cw, 4);
    ctx.restore();
    ctx.font = font(c, 800, size, true);
    ctx.fillStyle = c.label;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('working', x + 14, cy0 + tabH / 2);

    const bub = Math.round(size * 0.56);
    const textX = x + 12 + bub * 2 + 8;
    const textW = x + cw - 10 - textX;
    ctx.save();
    ctx.font = font(c, 700, size);
    for (const it of items) {
      it.lines = wrap(ctx, it.t, textW);
      it.h = (it.lines.length - 1) * lineH + size + 12;
    }
    ctx.restore();

    const y0 = cy0 + tabH + 10, lim = cy0 + chh - 10;
    const total = (list) => list.reduce((s, it) => s + it.h + gap, 0) - gap;
    while (items.length > 1 && total(items) > lim - y0) {
      const low = Math.min(...items.map((it) => it.prio));
      let idxDrop = -1;
      for (let j = items.length - 1; j >= 0; j--) if (items[j].prio === low) { idxDrop = j; break; }
      items = items.filter((_, j) => j !== idxDrop);
    }
    let y = y0, num = 0;
    const n = items.length, playing = v.dur > 0 && u < 1;
    items.forEach((it, i) => {
      const a = playing ? clamp01((u - (0.18 + (0.58 * i) / n)) / 0.14) : 1;
      if (it.k !== 'really') num += 1;
      if (a > 0) workLine(ctx, c, it, num, x + 8, y, cw - 16, textX, size, lineH, bub, a);
      y += it.h + gap;
    });
  }

  /** Bottom comparison strip: setup summary tiles (no leaks) OR MKS verification meter bar. */
  _msStrip(ctx, c, v, Ly, u) {
    const S = Ly.strip;
    const size = Ly.px;
    const { P } = v;

    // Setup: 3 rimmed lab-sheet tiles showing ONLY CGS givens (zero answer leaks).
    if (!v.method && v.solved === 0) {
      const gap = 10;
      const tileW = Math.floor((S.w - gap * 2) / 3);
      const tileH = S.h - 6;
      const cards = [
        { title: 'Length (CGS)', val: fmt(P.Lcm) + ' cm', col: c.s1 },
        { title: 'Width (CGS)', val: fmt(P.Wcm) + ' cm', col: c.s1 },
        { title: 'Mass (CGS)', val: fmt(P.mg) + ' g', col: c.s2 },
      ];
      cards.forEach((cd, i) => {
        const cx0 = S.x + i * (tileW + gap);
        sheet(ctx, c, cx0, S.y, tileW, tileH, 14, mix(c.bgSurface, cd.col, 0.08));
        ctx.font = font(c, 700, Math.max(13, size - 2));
        ctx.fillStyle = c.label;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cd.title, cx0 + tileW / 2, S.y + tileH * 0.33);
        ctx.font = font(c, 800, size + 1, true);
        ctx.fillStyle = c.label;
        ctx.fillText(cd.val, cx0 + tileW / 2, S.y + tileH * 0.72);
      });
      return;
    }

    // Active step / solved / what-if: rimmed MKS Verification Meter
    const M = meterOf(v, c);
    const playing = v.dur > 0 && u < 1;
    const grow = playing ? easeOut(clamp01((u - 0.38) / 0.4)) : 1;
    const ghostA = playing ? clamp01((u - 0.62) / 0.24) : 1;

    sheet(ctx, c, S.x, S.y, S.w, S.h - 6, 14, c.bgSurface);

    const hy = S.y + 8 + size * 0.55;
    ctx.font = font(c, 800, size);
    ctx.textBaseline = 'middle';
    const rightCol = M.rightBad ? c.bad : (M.rightCmp ? c.s5ink : c.label);
    const rw = M.rightText ? ctx.measureText(M.rightText).width : 0;
    if (M.rightText) {
      ctx.fillStyle = rightCol;
      ctx.textAlign = 'right';
      ctx.fillText(M.rightText, S.x + S.w - 14, hy);
    }
    const maxLeftW = S.w - 28 - (rw ? rw + 14 : 0);
    let leftTxt = M.leftText;
    if (ctx.measureText(leftTxt).width > maxLeftW && M.leftShort) leftTxt = M.leftShort;
    ctx.fillStyle = M.leftBad ? c.bad : c.label;
    ctx.textAlign = 'left';
    ctx.fillText(leftTxt, S.x + 14, hy);

    const bx = S.x + 14, bw = S.w - 28;
    const hasGhost = M.ghostRatio != null;
    const by = S.y + (hasGhost ? 42 : 47);
    const bh = hasGhost ? 24 : 28;

    // Recessed track
    rr(ctx, bx, by, bw, bh, 8);
    ctx.fillStyle = c.raised;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = alpha(c.stroke, 0.7);
    ctx.stroke();

    // Active bar
    const fillW = Math.max(4, bw * clamp01(M.fillRatio) * grow);
    ctx.save();
    rr(ctx, bx, by + 2, fillW, bh, 7);
    ctx.fillStyle = darken(M.barCol, 0.35);
    ctx.fill();
    rr(ctx, bx, by, fillW, bh - 2, 7);
    ctx.fillStyle = M.barCol;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = darken(M.barCol, 0.35);
    ctx.stroke();
    ctx.restore();

    // Strictly clipped hatched --sim-bad overflow past the true goalpost
    if (M.overflow && fillW > bw * M.capRatio + 2) {
      const xo = bx + bw * M.capRatio;
      const xe = bx + fillW;
      ctx.save();
      rr(ctx, xo, by, xe - xo, bh - 2, 6);
      ctx.clip();
      ctx.fillStyle = alpha(c.bad, 0.35);
      ctx.fillRect(xo, by, xe - xo, bh);
      hatch(ctx, darken(c.bad, 0.25), xo, by, xe - xo, bh, 8);
      ctx.restore();
    }

    // Dashed ghost track underneath for truth (on traps) or orig world (on what-if)
    if (hasGhost && ghostA > 0.02) {
      ctx.save();
      ctx.globalAlpha *= ghostA;
      const gw = Math.max(6, bw * clamp01(M.ghostRatio));
      dashRect(ctx, M.ghostMuted ? c.labelMuted : c.label, bx, by + bh + 4, gw, 10);
      ctx.restore();
    }

    // Target goalpost pin
    const xm = bx + bw * clamp01(M.capRatio);
    ctx.save();
    ctx.strokeStyle = c.label;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(xm, by - 4);
    ctx.lineTo(xm, by + bh + (hasGhost ? 15 : 4));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(xm, by - 5, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.label;
    ctx.fill();
    ctx.restore();

    if (M.overflow && grow > 0.7) {
      drawBadge(ctx, c, 'cross', xm, by + bh / 2, 10, c.bad);
    }
  }
}

/** Rimmed sheet / card: solid cushion lip below, flat body, darker rim, top-left highlight. */
function sheet(ctx, c, x, y, w, h, r, fill) {
  ctx.save();
  rr(ctx, x, y + 4, w, h, r);
  ctx.fillStyle = mix(fill, c.stroke, 0.55);
  ctx.fill();
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = mix(fill, c.stroke, 0.85);
  ctx.stroke();
  ctx.strokeStyle = alpha(lighten(fill, 0.6), 0.75);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x + r + 2, y + r + 2, Math.max(2, r - 4), Math.PI * 1.05, Math.PI * 1.5);
  ctx.lineTo(x + Math.min(w * 0.3, 110), y + 6);
  ctx.stroke();
  ctx.restore();
}

/** Dashed outline chip for 'orig (dashed)' legend tags. */
function outlineChip(ctx, c, text, x, y, size, col) {
  const { w, h } = chipSize(ctx, c, text, size);
  ctx.save();
  rr(ctx, x, y - h / 2, w, h, h / 2);
  ctx.fillStyle = c.bgSurface;
  ctx.fill();
  ctx.setLineDash([7, 4]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = col;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = font(c, 800, size);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 1);
  ctx.restore();
}

/** Measures a solidTag pill's width and height at the given font size. */
function measureTag(ctx, c, text, size) {
  ctx.save();
  ctx.font = font(c, 800, size, true);
  const tw = ctx.measureText(text).width;
  ctx.restore();
  return { w: Math.ceil(tw + 16), h: size + 10 };
}

/** Solid-backed pill tag with clamping so it never clips outside its container. */
function solidTag(ctx, c, text, cx, cy, size, opt = {}) {
  ctx.save();
  ctx.font = font(c, 800, size, true);
  const tw = ctx.measureText(text).width;
  const h = size + 10;
  const w = Math.ceil(tw + 16);
  let x0 = opt.center ? cx - w / 2 : cx;
  if (opt.minX != null && x0 < opt.minX) x0 = opt.minX;
  if (opt.maxX != null && x0 + w > opt.maxX) x0 = opt.maxX - w;
  const midX = x0 + w / 2;

  ctx.translate(midX, cy);
  if (opt.tilt) ctx.rotate(opt.tilt);
  rr(ctx, -w / 2, -h / 2, w, h, h / 2);
  ctx.fillStyle = opt.bg || alpha(c.bgSurface, 0.94);
  ctx.fill();
  if (opt.dashed) ctx.setLineDash([6, 4]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = opt.border || c.stroke;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = opt.ink || c.label;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 0, 1);
  ctx.restore();
}

/** One numbered line inside the working notebook card ("really" row outlined dashed). */
function workLine(ctx, c, it, num, x, y, w, textX, size, lineH, bub, a) {
  const kc = { s1: c.s1, s2: c.s2, lawn: c.s3, bad: c.bad, muted: c.stroke, cmp: c.s5ink }[it.k] || c.stroke;
  ctx.save();
  ctx.globalAlpha *= a;
  if (it.k === 'lawn' || it.k === 'cmp') {
    rr(ctx, x, y, w, it.h, 10);
    ctx.fillStyle = mix(c.bgSurface, kc, 0.2);
    ctx.fill();
  } else if (it.k === 'really') {
    rr(ctx, x, y, w, it.h, 10);
    ctx.fillStyle = c.bgSurface;
    ctx.fill();
    ctx.setLineDash([7, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.label;
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const bx = x + 4 + bub, by = y + 6 + size / 2;
  if (it.k === 'really') {
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = c.label;
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(4, bub - 2), 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.beginPath();
    ctx.arc(bx, by + 2.5, bub, 0, Math.PI * 2);
    ctx.fillStyle = darken(kc, 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, bub, 0, Math.PI * 2);
    ctx.fillStyle = kc;
    ctx.fill();
    ctx.font = font(c, 800, size, true);
    ctx.fillStyle = inkOn(c, kc);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(num), bx, by + 1);
  }
  ctx.font = font(c, 700, size);
  ctx.fillStyle = c.label;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  it.lines.forEach((l, i) => ctx.fillText(l, textX, by + i * lineH + 1));
  ctx.restore();
}

/** Bottom meter bar specification across steps 1, 2, 3, and what-if. */
function meterOf(v, c) {
  const { P, truth: t, claim: cl, method, mstep, solved, ghost: gh } = v;

  // Step 1: Area in m²
  if ((method && mstep === 's1') || (!method && solved === 1)) {
    if (!v.wrong) {
      return {
        capRatio: 0.72, fillRatio: 0.72, barCol: c.s1, overflow: false,
        leftText: fmt(t.Lm) + ' m' + TIMES + fmt(t.Wm) + ' m = ' + fmt(t.area) + ' ' + M2,
        leftShort: 'Area = ' + fmt(t.area) + ' ' + M2,
        rightText: 'MKS area = ' + fmt(t.area) + ' ' + M2,
      };
    }
    const factor = Math.round(cl.area / t.area);
    return {
      capRatio: 0.36, fillRatio: 0.96, barCol: c.bad, overflow: true,
      ghostRatio: 0.36, ghostMuted: false,
      leftText: 'Claimed ' + fmtBig(cl.area) + ' ' + M2 + ' (' + fmt(factor) + TIMES + 'too big)',
      leftShort: 'Claimed ' + fmtBig(cl.area) + ' ' + M2,
      leftBad: true,
      rightText: 'really ' + fmt(t.area) + ' ' + M2,
      rightBad: true,
    };
  }

  // Step 2: Mass in kg
  if ((method && mstep === 's2') || (!method && solved === 2)) {
    if (!v.wrong) {
      return {
        capRatio: 0.72, fillRatio: 0.72, barCol: c.s2, overflow: false,
        leftText: fmt(P.mg) + ' g' + DIV + '1000 = ' + fmt(t.mass) + ' kg',
        leftShort: 'Mass = ' + fmt(t.mass) + ' kg',
        rightText: 'MKS mass = ' + fmt(t.mass) + ' kg',
      };
    }
    return {
      capRatio: 0.34, fillRatio: 0.96, barCol: c.bad, overflow: true,
      ghostRatio: 0.34, ghostMuted: false,
      leftText: 'Claimed ' + fmtBig(cl.mass) + ' kg',
      leftShort: fmtBig(cl.mass) + ' kg',
      leftBad: true,
      rightText: 'really ' + fmt(t.mass) + ' kg',
      rightBad: true,
    };
  }

  // Step 3 / end / what-if: Mass per square metre (kg/m²)
  const densChg = !!(gh && Math.abs(t.density - gh.t.density) > 1e-6);
  if (!v.wrong) {
    const maxV = Math.max(t.density, gh ? gh.t.density : 0, 1) * 1.15;
    return {
      capRatio: t.density / maxV,
      fillRatio: t.density / maxV,
      barCol: densChg ? c.s5ink : c.s3,
      overflow: false,
      ghostRatio: gh ? gh.t.density / maxV : null,
      ghostMuted: true,
      leftText: fmt(t.mass) + ' kg' + DIV + fmt(t.area) + ' ' + M2 + ' = ' + fmt(t.density) + ' ' + KGM2,
      leftShort: fmt(t.density) + ' ' + KGM2,
      rightText: gh ? 'orig ' + fmt(gh.t.density) + ' ' + KGM2 : 'MKS = ' + fmt(t.density) + ' ' + KGM2,
      rightCmp: densChg,
    };
  }

  if (method === 'areaDivMass') {
    const capR = 0.72;
    const claimR = Math.max(0.06, capR * (cl.density / t.density));
    return {
      capRatio: capR, fillRatio: claimR, barCol: c.bad, overflow: false,
      ghostRatio: capR, ghostMuted: false,
      leftText: fmt(t.area) + DIV + fmt(t.mass) + ' = ' + fmt(cl.density) + ' (inverted)',
      leftShort: 'Claimed ' + fmt(cl.density),
      leftBad: true,
      rightText: 'really ' + fmt(t.density) + ' ' + KGM2,
      rightBad: true,
    };
  }

  // massTimesArea
  return {
    capRatio: 0.38, fillRatio: 0.94, barCol: c.bad, overflow: true,
    ghostRatio: 0.38, ghostMuted: false,
    leftText: fmt(t.mass) + TIMES + fmt(t.area) + ' = ' + fmt(cl.density),
    leftShort: 'Claimed ' + fmt(cl.density),
    leftBad: true,
    rightText: 'really ' + fmt(t.density) + ' ' + KGM2,
    rightBad: true,
  };
}

function pillsFor(v) {
  const { P, truth: t, claim: cl, draw: dr } = v;
  const out = [];
  const add = (text, k, prio = 2) => out.push({ t: text, k, prio });

  if (v.cmp && !v.cmp.method && v.shown === 'end') {
    add('what if: A = ' + fmt(t.area) + ' ' + M2, 'cmp', 9);
    add('what if: m = ' + fmt(t.mass) + ' kg', 'cmp', 9);
  }

  switch (dr) {
    case 'convertThenMul':
      add(fmt(P.Lcm) + ' cm' + DIV + '100 = ' + fmt(t.Lm) + ' m', 's1');
      add(fmt(P.Wcm) + ' cm' + DIV + '100 = ' + fmt(t.Wm) + ' m', 's1');
      add('A = ' + fmt(t.Lm) + TIMES + fmt(t.Wm) + ' = ' + fmt(t.area) + ' ' + M2, 'lawn', 3);
      break;
    case 'div100Area':
      add(fmt(P.Lcm) + TIMES + fmt(P.Wcm) + ' = ' + fmt(t.areaCm2) + ' ' + CM2, 'muted');
      add(fmt(t.areaCm2) + DIV + '100 = ' + fmtBig(cl.area) + ' ' + M2, 'bad');
      add('really 1 ' + M2 + ' = 10000 ' + CM2 + ', A = ' + fmt(t.area) + ' ' + M2, 'really', 2);
      break;
    case 'div1000Area':
      add(fmt(P.Lcm) + TIMES + fmt(P.Wcm) + ' = ' + fmt(t.areaCm2) + ' ' + CM2, 'muted');
      add(fmt(t.areaCm2) + DIV + '1000 = ' + fmtBig(cl.area) + ' ' + M2, 'bad');
      add('really 100' + TIMES + '100 = 10000, A = ' + fmt(t.area) + ' ' + M2, 'really', 2);
      break;
    case 'div1000Mass':
      add('kilo- = 1000, so 1 kg = 1000 g', 'muted');
      add('m = ' + fmt(P.mg) + DIV + '1000 = ' + fmt(t.mass) + ' kg', 'lawn', 3);
      break;
    case 'div100Mass':
      add('m = ' + fmt(P.mg) + DIV + '100 = ' + fmtBig(cl.mass) + ' kg', 'bad');
      add('100 is centi-, not kilo-', 'bad');
      add('really divide by 1000: m = ' + fmt(t.mass) + ' kg', 'really', 2);
      break;
    case 'mul1000Mass':
      add('m = ' + fmt(P.mg) + TIMES + '1000 = ' + fmtBig(cl.mass) + ' kg', 'bad');
      add('kg is larger than g', 'bad');
      add('really divide by 1000: m = ' + fmt(t.mass) + ' kg', 'really', 2);
      break;
    case 'massDivArea':
      add('mass = ' + fmt(t.mass) + ' kg, area = ' + fmt(t.area) + ' ' + M2, 'muted');
      add(fmt(t.mass) + DIV + fmt(t.area) + ' = ' + fmt(t.density) + ' ' + KGM2, 'lawn', 3);
      break;
    case 'areaDivMass':
      add(fmt(t.area) + DIV + fmt(t.mass) + ' = ' + fmt(cl.density) + ' ' + M2 + '/kg', 'bad');
      add('inverted: area per kg', 'bad');
      add('really mass' + DIV + 'area = ' + fmt(t.density) + ' ' + KGM2, 'really', 2);
      break;
    case 'massTimesArea':
      add(fmt(t.mass) + TIMES + fmt(t.area) + ' = ' + fmt(cl.density) + ' kg' + TIMES + M2, 'bad');
      add('multiplied instead of sharing', 'bad');
      add('really ' + fmt(t.mass) + DIV + fmt(t.area) + ' = ' + fmt(t.density) + ' ' + KGM2, 'really', 2);
      break;
    default:
      break;
  }
  return out;
}

function wrap(ctx, text, maxW) {
  const words = String(text).split(' ');
  const lines = [];
  let cur = '';
  for (const wd of words) {
    const tryL = cur ? cur + ' ' + wd : wd;
    if (cur && ctx.measureText(tryL).width > maxW) { lines.push(cur); cur = wd; } else cur = tryL;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Strictly clipped diagonal hatch (clears path before restore so caller strokes never leak). */
function hatch(ctx, col, x, y, w, h, gap = 8) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = col;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let s = -h; s < w + h; s += gap) {
    ctx.moveTo(x + s, y + h);
    ctx.lineTo(x + s + h, y);
  }
  ctx.stroke();
  ctx.beginPath();
  ctx.restore();
}

function dashRect(ctx, col, x, y, w, h) {
  ctx.save();
  ctx.setLineDash([7, 5]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = col;
  rr(ctx, x, y, w, h, 4);
  ctx.stroke();
  ctx.restore();
}

function worldOf(params) {
  const P = { ...MetalSheetUnitsScene.PARAMS };
  if (isObj(params)) {
    for (const k of Object.keys(MetalSheetUnitsScene.PARAMS)) {
      if (Number.isFinite(Number(params[k]))) P[k] = Number(params[k]);
    }
  }
  return P;
}

function safe(p) { try { return MetalSheetUnitsScene.outcome(p); } catch (e) { return null; } }
const idx = (s) => STEPS.indexOf(s);

function buildView(S) {
  const st = isObj(S) ? S : {};
  let P = worldOf(st.params);
  let truth = safe(P);
  if (!truth) { P = worldOf(null); truth = safe(P); }
  const upTo = STEPS.includes(st.upTo) ? st.upTo : 'start';
  const method = isObj(st.run) && MetalSheetUnitsScene.METHODS[st.run.method] ? st.run.method : null;
  const mstep = method ? MetalSheetUnitsScene.METHODS[method].step : null;
  const shown = mstep || ({ start: null, s1: null, s2: 's1', s3: 's2', end: 'end' })[upTo];
  const solved = Math.max(0, method ? Math.min(idx(upTo) - 1, idx(mstep) - 1) : idx(upTo) - 1);
  const draw = method || (shown ? RIGHT[shown] : null);
  const wrong = !!method && !['convertThenMul', 'div1000Mass', 'massDivArea'].includes(method);

  let cmp = null, ghost = null, changed = {};
  const cs = isObj(st.compare) ? st.compare : null;
  const cstep = shown || 's1';
  if (cs && MetalSheetUnitsScene.METHODS[cs.method]) {
    const cl = safe({ ...P, method: cs.method });
    if (cl) cmp = { method: cs.method, P, t: cl, step: MetalSheetUnitsScene.METHODS[cs.method].step };
  } else if (cs && isObj(cs.params)) {
    const Pc = worldOf({ ...P, ...cs.params });
    const tc = safe(Pc);
    if (tc) {
      ghost = { P, t: truth };
      for (const k of Object.keys(Pc)) if (Pc[k] !== P[k]) changed[k] = true;
      P = Pc; truth = tc;
      cmp = { method: null, P: Pc, t: tc, step: cstep };
    }
  }
  const claim = method ? safe({ ...P, method }) || truth : truth;
  const dur = method ? 1.4 : 0;
  return { P, truth, upTo, method, mstep, shown, solved, draw, claim, wrong, cmp, ghost, changed, dur };
}
